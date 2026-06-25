# CineCouch

A private, no-signup YouTube watch-party web app for up to 4 people. Create a room, share a link, pick a temporary display name, and watch together with synchronized playback and live chat.

## Features

- **Frictionless rooms** — no accounts, link-only access, max 4 participants
- **Synchronized YouTube playback** — anyone can play, pause, or seek; server-authoritative sync with drift correction
- **Live chat** — room-scoped messages, sanitized and ephemeral
- **Temporary identities** — display names and avatars per room; session restore on refresh
- **Host transfer** — if the host leaves, role passes to the oldest remaining participant
- **Ephemeral lifecycle** — empty rooms are deleted after 15 minutes of inactivity

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express, Socket.IO, TypeScript |
| Shared | Zod validation, playback sync helpers, YouTube URL parsing |
| Storage | In-memory room store (abstracted for future Redis swap) |

## Local development

### Prerequisites

- Node.js 20+
- npm 10+

### Setup

```bash
# Install dependencies
npm install

# Copy environment files
cp .env.example .env
cp frontend/.env.local.example frontend/.env.local

# Build shared package (required before first run)
npm run build -w shared
```

### Run

```bash
# Start backend (port 4001) + frontend (port 3000)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run server + frontend in development |
| `npm run build` | Build all packages |
| `npm run start` | Start production builds |
| `npm test` | Run unit tests (shared + server) |

## Architecture

### Room state model

The server owns canonical room state:

- Participants (ephemeral, room-scoped, with session tokens for reconnect)
- Playback state (video ID, play/pause, position, server timestamp)
- Chat messages (in-memory, capped per room)
- Host metadata and lifecycle timestamps

Socket handlers delegate to `RoomService`; the in-memory `RoomStore` can be replaced with Redis later without changing business logic.

### Playback synchronization

1. Any participant action (play/pause/seek) updates server playback state with position + `lastUpdatedAt`.
2. `getEffectivePlaybackPosition()` computes live position: if playing, `position + (now - lastUpdatedAt)`.
3. Late joiners receive a room snapshot and seek to the effective position.
4. Clients apply drift correction when local time differs by >1.25s from canonical state.
5. A sync guard suppresses feedback loops from programmatic player updates.

### Idle room cleanup

When the last participant leaves or disconnects, `emptySince` is set. A periodic job deletes rooms that remain empty for 15 minutes. Rejoining before expiry clears `emptySince` and keeps the room alive.

## Privacy by design

- **No signup or permanent profiles** — display names exist only for the current room session
- **Ephemeral room state** — chat and playback data live in memory, not a long-term database
- **Automatic deletion** — empty rooms are removed after 15 minutes
- **Minimal retention** — no analytics pipeline, no public room directory, no cross-room data sharing
- **Link-only access** — rooms are reachable only via unguessable room IDs

## Environment variables

See [`.env.example`](.env.example) and [`frontend/.env.local.example`](frontend/.env.local.example).

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4001` | API + Socket.IO server port |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Allowed CORS origin(s); comma-separated for multiple |
| `ROOM_EMPTY_TIMEOUT_MS` | `900000` | Empty room TTL (15 min) |
| `ROOM_CLEANUP_INTERVAL_MS` | `60000` | Expired-room scan interval |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4001` | Frontend REST base URL |
| `NEXT_PUBLIC_SOCKET_URL` | `http://localhost:4001` | Socket.IO URL |

## Deployment

**CineCouch cannot run entirely on Vercel.** The realtime backend is a long-lived Express + Socket.IO process with in-memory room state and a periodic cleanup timer. Vercel serverless functions do not support this model.

### Recommended split

| Component | Host | Why |
|-----------|------|-----|
| `frontend/` | **Vercel** | Next.js 15 static/SSR app — no custom server |
| `server/` | **Railway, Render, Fly.io, or similar** | Persistent Node process for WebSockets + in-memory rooms |

See [`DEPLOYMENT_AUDIT.md`](DEPLOYMENT_AUDIT.md) for the full pre-launch audit.

### Vercel (frontend)

1. Import the repo in Vercel.
2. Set **Root Directory** to `frontend`.
3. `frontend/vercel.json` installs workspace deps from the monorepo root and builds `shared` first.
4. Set environment variables in Vercel:
   - `NEXT_PUBLIC_API_URL` → public HTTPS URL of your backend
   - `NEXT_PUBLIC_SOCKET_URL` → same backend URL (Socket.IO on same host)
5. Deploy.

### Backend (realtime server)

1. Deploy `server/` as a Node service (`npm run build -w shared && npm run build -w server`, start `node dist/server.js` from `server/`).
2. Set `CLIENT_ORIGIN` to your Vercel production URL (comma-separate preview URLs if needed).
3. Expose `PORT`; platform provides HTTPS/WSS termination.
4. Use `/health` for health checks.

### Production checklist (short)

- [ ] Backend deployed on a persistent host (not Vercel)
- [ ] `CLIENT_ORIGIN` matches frontend URL exactly (`https://…`)
- [ ] `NEXT_PUBLIC_*` URLs point to backend, not `localhost`
- [ ] Single backend instance for MVP (in-memory store is not multi-instance safe)
- [ ] Room creation rate limit acceptable for your traffic

## Project structure

```
cinecouch/
├── frontend/          # Next.js app
├── server/            # Express + Socket.IO API
├── shared/            # Types, validation, playback helpers
└── package.json       # npm workspaces root
```

## Future improvements

- Redis-backed room store for horizontal scaling
- Optional WebRTC face cam (architecture stub included in room UI)
- Video queue / playlist support
- Message reactions and typing indicators
- Stronger reconnect resilience and optional room passwords

## Engineering decisions

- **Split architecture** — Next.js frontend + dedicated Socket.IO server keeps real-time logic isolated and deployable separately.
- **Everyone controls playback** — host role is metadata for future features; sync is not host-gated in this MVP.
- **Session tokens in sessionStorage** — lightweight reconnect without building an auth system.
- **15-minute empty timeout** — configurable via `ROOM_EMPTY_TIMEOUT_MS`.
