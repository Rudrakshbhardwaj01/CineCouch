# CineCouch Deployment Audit

**Audit date:** 2026-06-25  
**Scope:** Pre-deployment readiness for Vercel + production launch  
**Repository:** npm workspaces monorepo (`shared`, `server`, `frontend`)

---

## 1. Executive summary

**CineCouch is not safe to deploy as a single all-on-Vercel application.** The product is architecturally split: a Next.js 15 frontend (Vercel-compatible) and a standalone Express + Socket.IO backend with **in-memory room state** and a **persistent `setInterval` cleanup job** (not Vercel-compatible).

**Verdict:** The frontend can go on Vercel **after configuration**. The realtime backend **must** run on a persistent Node host (Railway, Render, Fly.io, etc.). MVP launch is realistic with this split, but only on **one backend instance** until Redis or another shared store is added.

**Biggest risks:**

1. **Platform mismatch** — deploying `server/` to Vercel will fail or appear to work briefly then break (no durable WebSockets, no shared memory).
2. **In-memory state** — server restart or horizontal scaling splits rooms across instances; users in the same room could see different state.
3. **CORS / env wiring** — `CLIENT_ORIGIN` and `NEXT_PUBLIC_*` must match production URLs exactly; misconfiguration is the most likely launch-day failure.
4. **No socket rate limits** — chat/playback abuse is only partially mitigated (Zod + caps); no per-socket flood protection.
5. **Disconnected participants retain slots in memory** — capacity is enforced on *connected* count only (by design), but stale participant records accumulate until room expiry.

**Build status at audit time:** `npm test` and `npm run build` pass for all workspaces.

---

## 2. Vercel deployment verdict

### **C) Frontend can go on Vercel, but the realtime backend should not**

| Layer | Vercel? | Evidence |
|-------|---------|----------|
| `frontend/` (Next.js 15 App Router) | **Yes** | Standard `next build` / `next start`; no custom server; no API routes; client sockets connect to external URL (`frontend/lib/config.ts`) |
| `server/` (Express + Socket.IO) | **No** | Long-lived `httpServer.listen()` + Socket.IO in `server/src/server.ts`; in-memory `InMemoryRoomStore`; `setInterval` cleanup |
| `shared/` | N/A (library) | Built as dependency of both packages |

**Why not all-on-Vercel:**

```12:26:server/src/server.ts
const app = express();
const httpServer = createServer(app);
// ...
const roomStore = new InMemoryRoomStore();
const io = new Server(httpServer, { /* ... */ });
```

```65:74:server/src/server.ts
const cleanupTimer = setInterval(() => {
  const deleted = roomService.cleanupExpiredRooms();
  // ...
}, config.roomCleanupIntervalMs);
```

Vercel serverless/edge functions are short-lived, not designed for:
- Persistent WebSocket/Socket.IO servers
- Process-global `Map` room storage
- Background interval timers tied to process lifetime

The root `npm run start` runs **both** server and frontend via `concurrently` — this is for local/production-on-one-machine only, not a Vercel start command.

---

## 3. Hard blockers

These **must** be resolved before a real public launch:

| # | Blocker | Why |
|---|---------|-----|
| 1 | **Deploy backend off Vercel** | Socket.IO + in-memory rooms require a persistent Node process |
| 2 | **Set production env vars** | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` → backend HTTPS URL; `CLIENT_ORIGIN` → Vercel frontend URL |
| 3 | **Vercel Root Directory = `frontend`** | Next app is not at repo root; without this, Vercel won't detect the project |
| 4 | **Build `shared` before frontend on Vercel** | `frontend` depends on `@cinecouch/shared`; `frontend/vercel.json` handles this |
| 5 | **Run single backend instance for MVP** | `InMemoryRoomStore` is not shared across instances (`server/src/rooms/room-store.ts`) |
| 6 | **HTTPS/WSS end-to-end** | Socket client uses `NEXT_PUBLIC_SOCKET_URL`; must be `https://` in production for secure pages |

**Not hard blockers but commonly mistaken for ready:**
- Missing `vercel.json` at repo root — addressed by `frontend/vercel.json`
- No Redis — acceptable for MVP on one instance; not acceptable for multi-instance

---

## 4. Important production risks

| Risk | Severity | Detail |
|------|----------|--------|
| Server restart wipes all rooms | High | All state in `Map`; no persistence |
| Multi-instance deployment | High | Rooms created on instance A invisible on instance B; Socket.IO rooms don't cross processes without Redis adapter |
| `CLIENT_ORIGIN` single-env typo | High | CORS rejects all API/socket calls; comma-separated list now supported (`server/src/config.ts`) |
| Vercel preview deployments | Medium | Each preview URL needs to be added to `CLIENT_ORIGIN` manually |
| No chat/socket rate limiting | Medium | Room creation limited (20/min); chat/reactions/playback are not |
| Disconnected users in participant list | Low | Reconnect via `sessionToken` works; disconnected users don't count toward capacity but remain in array |
| Helmet CSP disabled | Low | `contentSecurityPolicy: false` in `server/src/server.ts` — likely for YouTube iframe; document and tighten later |
| YouTube API / iframe third-party dependency | Low | Playback depends on Google; outage is external |
| `dotenv` path assumes monorepo layout | Low | `server/src/config.ts` loads `../../.env`; PaaS env vars are the production source of truth |

---

## 5. Security and privacy findings

### Strengths

| Area | Implementation |
|------|----------------|
| Room ID entropy | 12-char `nanoid` custom alphabet (~62^12) — `server/src/rooms/room-service.ts` |
| Room creation rate limit | 20/min — `server/src/server.ts` |
| Socket payload validation | Zod schemas in `shared/src/validation.ts`; parsed in `server/src/socket/handlers.ts` |
| Server-authoritative playback | All mutations via `RoomService` — `server/src/rooms/room-service.ts` |
| Session tokens server-only | Stripped in `toPublicParticipant()` — `shared/src/types.ts` |
| YouTube URL validation | Server-side `extractYouTubeVideoId()` — only 11-char IDs accepted |
| Chat XSS (client) | `escapeHtml()` before `dangerouslySetInnerHTML` — `frontend/components/room/chat-panel.tsx` |
| JSON body size cap | 16kb — `server/src/server.ts` |
| No secrets in `NEXT_PUBLIC_*` | Only API/socket URLs — `frontend/lib/config.ts` |
| `.env` gitignored | `.gitignore` excludes `.env`, `.env.local` |

### Findings (with severity)

| Severity | Finding | Location |
|----------|---------|----------|
| **Medium** | Chat sanitized by trim/slice only server-side; angle brackets now stripped (audit fix) | `shared/src/sanitize.ts` |
| **Medium** | No per-socket rate limit on `chat:send` — spam/abuse possible | `server/src/socket/handlers.ts` |
| **Low** | Display name `sanitizeDisplayName` only trims/slices; join path uses Zod regex | `shared/src/sanitize.ts`, `shared/src/validation.ts` |
| **Low** | Reactions accept any 1–8 char string; rendered as text (generally safe) | `shared/src/validation.ts` |
| **Low** | `GET /api/rooms/:roomId` is public (by design); no auth on room snapshot | `server/src/server.ts` |
| **Info** | Session tokens in `sessionStorage` — XSS on frontend could steal session | `frontend/lib/room/session.ts` |
| **Info** | No structured logging audit; dev `console.log` on server start only when `isDev` | `server/src/server.ts` |

### Privacy alignment

| Claim | Status |
|-------|--------|
| Ephemeral rooms | **Met** — in-memory only, deleted on empty timeout |
| No signup | **Met** |
| No database persistence | **Met** |
| Chat deleted with room | **Met** — `store.delete(roomId)` removes entire room |
| Minimal retention | **Met** — no analytics pipeline in repo |

---

## 6. Realtime / room-state findings

### Architecture

```
Browser
  ├─ REST  → POST/GET /api/rooms     (create, snapshot)
  └─ Socket.IO → room:*, playback:*, chat:*, reaction:*
         ↓
RoomService (authoritative)
         ↓
InMemoryRoomStore (Map<string, Room>)
```

### Verified behaviors

| Behavior | Status | Notes |
|----------|--------|-------|
| Room create | OK | `POST /api/rooms` → `createRoom()` |
| Join / room full | OK | Max 4 connected; tested in `server/src/rooms/room-service.test.ts` |
| Session reconnect | OK | `room:reconnect` + `sessionToken`; client auto-reconnect in `room-context.tsx` |
| Host transfer | OK | Oldest connected by `joinedAt` — `server/src/rooms/room-helpers.ts`; tested |
| Empty room marking | OK | `markRoomEmpty()` on last disconnect/leave |
| 15-min expiry | OK | `shouldDeleteEmptyRoom()` + `setInterval` cleanup |
| Rejoin clears empty timer | OK | `markRoomActive()` clears `emptySince` |
| Playback model | OK | `videoId`, `status`, `positionSeconds`, `lastUpdatedAt` |
| Late join sync | OK | `room:state` on join + `getEffectivePlaybackPosition()` in shared |
| Drift correction | OK | Client `DRIFT_THRESHOLD_SECONDS` (1.25s) in `use-youtube-player.ts` |
| Sync guard (feedback loop) | OK | Programmatic player updates guarded in YouTube hook |
| Everyone controls playback | By design | No host gate on play/pause/seek |

### Issues / limitations

| Issue | Severity | Detail |
|-------|----------|--------|
| In-memory only | **Blocker for scale** | Not a logic bug; deployment constraint |
| Socket room binding hardened (audit) | Fixed | `socketInRoom()` type guard ensures `data.roomId === payload.roomId` for playback/chat/leave/reactions |
| Race on simultaneous playback | Low | Last write wins; server is authoritative; acceptable for MVP |
| Refresh without session token | Low | Creates new participant if room not full; session in `sessionStorage` usually prevents this |
| `room:leave` returns `room: null` when empty | Info | Clients still in room until expiry job runs; `room:expired` emitted on cleanup |

---

## 7. Build / config / environment findings

### Monorepo scripts (`package.json` root)

| Script | Purpose |
|--------|---------|
| `npm run dev` | Builds shared, runs server + frontend concurrently |
| `npm run build` | shared → server → frontend |
| `npm run start` | Production server + frontend (local/VPS only) |
| `npm test` | shared + server vitest |

### Frontend (Vercel)

- **Framework:** Next.js 15 App Router
- **No** `app/api/` routes — all backend calls go to external server
- **`next.config.ts`:** transpiles `@cinecouch/shared`
- **`frontend/vercel.json`:** monorepo-aware install/build (added in audit)
- **Client-only boundaries:** room UI uses `"use client"` appropriately; landing uses `Suspense` for `useSearchParams`

### Environment variables

| Variable | Scope | Required in prod |
|----------|-------|----------------|
| `NEXT_PUBLIC_API_URL` | Public (client) | Yes |
| `NEXT_PUBLIC_SOCKET_URL` | Public (client) | Yes |
| `CLIENT_ORIGIN` | Server only | Yes |
| `PORT` | Server only | Yes (platform-provided) |
| `NODE_ENV` | Server | `production` |
| `ROOM_EMPTY_TIMEOUT_MS` | Server | Optional (default 15m) |
| `ROOM_CLEANUP_INTERVAL_MS` | Server | Optional (default 60s) |
| `MAX_PARTICIPANTS_PER_ROOM` | Server | Optional (default 4) |
| `MAX_CHAT_MESSAGES` | Server | Optional (default 200) |

**No server secrets are exposed via `NEXT_PUBLIC_*`.** Production misconfiguration warning added in `frontend/lib/config.ts` if URLs still point to localhost.

### Documentation

- `.env.example` — expanded with deployment notes (audit)
- `README.md` — deployment section added (audit)
- `frontend/.env.local.example` — present for local frontend vars

### Not present (acceptable gaps)

- `vercel.json` at repo root (not needed if Root Directory = `frontend`)
- Dockerfile / CI workflows
- Socket.IO Redis adapter
- Structured observability (Sentry, etc.)

---

## 8. Changes made during this audit

| File | Change |
|------|--------|
| `shared/src/validation.ts` | Added `roomIdSchema` (12-char alphanumeric); applied to all socket/API payloads |
| `shared/src/types.ts` | Added `ROOM_ID_LENGTH = 12` |
| `shared/src/sanitize.ts` | Strip `<` `>` from chat text server-side (defense in depth) |
| `server/src/config.ts` | `CLIENT_ORIGIN` supports comma-separated multiple origins |
| `server/src/server.ts` | CORS uses `clientOrigins[]`; `GET /api/rooms/:roomId` validates room ID format |
| `server/src/socket/handlers.ts` | `socketInRoom()` type guard; room ID must match socket session for playback/chat/leave/reactions |
| `frontend/lib/config.ts` | Production console warning if `NEXT_PUBLIC_*` still localhost |
| `frontend/vercel.json` | Monorepo install/build commands for Vercel |
| `.env.example` | Expanded documentation and production examples |
| `README.md` | Deployment section + link to this audit |
| `DEPLOYMENT_AUDIT.md` | This report |

---

## 9. Recommended deployment architecture

### MVP (recommended now)

```
┌─────────────────────────┐         HTTPS REST + WSS
│  Vercel                 │ ───────────────────────────────┐
│  frontend/ (Next.js)    │                                │
│  Root Directory: frontend│                               ▼
└─────────────────────────┘         ┌──────────────────────────────┐
                                    │  Railway / Render / Fly.io   │
                                    │  server/ (Node 20+)          │
                                    │  1 instance only             │
                                    │  InMemoryRoomStore           │
                                    └──────────────────────────────┘
```

**Env wiring:**

| Where | Variables |
|-------|-----------|
| Vercel | `NEXT_PUBLIC_API_URL=https://api.yourdomain.com`, `NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com` |
| Backend | `CLIENT_ORIGIN=https://your-app.vercel.app`, `NODE_ENV=production`, `PORT` from platform |

### Scale path (post-MVP)

```
Vercel (frontend)
       ↓
Load-balanced Node server(s)
       ↓
Redis (room store + @socket.io/redis-adapter)
```

Required before running **more than one** backend instance.

### Do not do

- Deploy `server/` to Vercel Serverless Functions
- Run multiple backend replicas without shared state
- Use `npm run start` from repo root as Vercel start command

---

## 10. Concrete pre-launch checklist

### P0 — Must do before launch

- [ ] Deploy `server/` to persistent Node host (Railway/Render/Fly/etc.)
- [ ] Deploy `frontend/` to Vercel with Root Directory = `frontend`
- [ ] Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` on Vercel to backend HTTPS URL
- [ ] Set `CLIENT_ORIGIN` on backend to exact Vercel production URL (`https://…`, no trailing slash mismatch)
- [ ] Confirm `GET https://<backend>/health` returns `{ ok: true }`
- [ ] End-to-end test: create room → join 2 browsers → chat → load YouTube → play/pause/seek → refresh reconnect → host leave → room empty expiry
- [ ] Run **one** backend instance only

### P1 — Should do before or immediately after launch

- [ ] Add Vercel preview URL(s) to `CLIENT_ORIGIN` if testing previews
- [ ] Configure backend health check on `/health`
- [ ] Verify WSS works through platform proxy (Socket.IO upgrade)
- [ ] Confirm `.env` is not committed (only `.env.example`)
- [ ] Smoke-test room creation rate limit under normal use

### P2 — Post-launch improvements

- [ ] Redis-backed `RoomStore` + Socket.IO Redis adapter for horizontal scale
- [ ] Socket event rate limiting (chat, reactions)
- [ ] Tighten CSP where compatible with YouTube iframe
- [ ] CI: `npm test && npm run build` on PR
- [ ] Optional: Sentry / structured logging (avoid logging chat content)
- [ ] Optional: purge disconnected participants after TTL

---

## 11. Nice-to-have improvements after launch

- Dynamic CORS for `*.vercel.app` preview pattern (with caution)
- Server-side HTML entity encoding for chat (redundant with client escape, but belt-and-suspenders)
- Room password / invite-only mode
- Metrics: active rooms, connections, cleanup deletions
- Load testing for 4-user sync latency
- Dockerfile for reproducible backend deploys

---

## Appendix: Key file reference

| Concern | Path |
|---------|------|
| Server entry | `server/src/server.ts` |
| Socket handlers | `server/src/socket/handlers.ts` |
| Room business logic | `server/src/rooms/room-service.ts` |
| In-memory store | `server/src/rooms/room-store.ts` |
| Room lifecycle helpers | `server/src/rooms/room-helpers.ts` |
| Validation schemas | `shared/src/validation.ts` |
| Sanitization | `shared/src/sanitize.ts` |
| Playback math | `shared/src/playback.ts` |
| Frontend socket client | `frontend/lib/socket/client.ts` |
| Room React state | `frontend/lib/room/room-context.tsx` |
| YouTube sync hook | `frontend/lib/youtube/use-youtube-player.ts` |
| Public env config | `frontend/lib/config.ts` |
| Vercel build config | `frontend/vercel.json` |

---

*This audit reflects the repository state at the time of inspection. Re-run build (`npm run build`) and tests (`npm test`) after any further changes before deploying.*
