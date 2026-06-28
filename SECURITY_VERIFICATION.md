# CineCouch WebRTC Security Verification Audit

**Audit date:** 2026-06-29  
**Scope:** Implemented WebRTC feature (frontend `lib/webrtc/`, server signaling handlers, shared schemas)  
**Method:** Static code review with repository-wide search; no assumptions without file evidence.

---

## Executive Summary

CineCouch’s WebRTC implementation **does not send camera frames or microphone audio to the backend**. Media stays in the browser and travels peer-to-peer via `RTCPeerConnection`. The backend relays **signaling only** (SDP strings, ICE candidate strings, boolean media-state flags).

Room isolation for signaling is **enforced server-side** using socket-bound identity (`socket.data.participantId`, `socket.data.roomId`) and a room-participant lookup before relaying to a target `socketId`. Clients cannot supply their own sender identity or target arbitrary socket IDs.

**Gaps found (pre-fix):** no signaling rate limits, no `pagehide` media cleanup, Zod schemas accepted unknown extra fields, unbounded `sessionToken` length. **Safe fixes were applied during this audit** (see Modified Files).

**Remaining risks** are mostly operational (HTTPS/WSS deployment, optional TURN, Helmet CSP disabled on API) and low-severity deception (spoofed `webrtc:media-state` UI flags). No critical path was found that exposes live media to the server or allows cross-room WebRTC hijacking without joining the target room.

**Security score:** **78 / 100** (post-fix)

**Final verdict:** **SAFE AFTER MINOR FIXES** (see end of document)

---

## Verified Security Properties

| Property | Evidence | Severity if violated |
|----------|----------|-------------------|
| Video/audio never uploaded to Express | No `MediaStream`/`Blob`/`Buffer` usage in `server/`; repo-wide grep | Critical |
| Socket.IO carries signaling strings only, not media frames | `signaling-service.ts` emits `sdp`, `candidate` strings; no binary | Critical |
| Sender identity bound to socket session | `handlers.ts` `relaySignaling` sets `fromParticipantId: data.participantId` from `socket.data`, not client payload | Critical |
| Cross-room signaling blocked | `socketInRoom(data, parsed.roomId)` + `resolveSignalingTarget` looks up participants only in `parsed.roomId` | Critical |
| Target socket resolved server-side | `resolveSignalingTarget` returns `target.socketId` from room store; client never supplies socket IDs | High |
| `sessionToken` required to restore identity | `room-service.ts` `reconnectRoom` — `findParticipantBySessionToken` | High |
| Host claim requires one-time `creatorToken` | `room-service.ts` lines 117–120, 136–138 | High |
| Secrets stripped from public API | `toPublicParticipant` omits `sessionToken`, `socketId` (`shared/src/types.ts`) | High |
| getUserMedia only on user gesture | `webcam-controls.tsx` buttons → `toggleCamera`/`toggleMic`; no getUserMedia in mount effects | High |
| Peer connections cleaned on leave | `peer-connection-manager.ts` `removePeer` closes PC, stops remote tracks | Medium |
| SDP/ICE size capped | `shared/src/webrtc.ts` `MAX_SDP_LENGTH=16384`, `MAX_ICE_CANDIDATE_LENGTH=2048` | Medium |
| Chat XSS mitigated | `chat-panel.tsx` `escapeHtml(msg.text)` before `dangerouslySetInnerHTML` | Medium |

---

## Failed / Partial Security Properties (Before or After Fix)

| Property | Status | Severity | Evidence |
|----------|--------|----------|----------|
| Signaling rate limiting | **Fixed in audit** | High (was) | No limit before; added `allowSignaling` in `handlers.ts` |
| `pagehide` media cleanup | **Fixed in audit** | Medium (was) | No handler before; added in `webrtc-context.tsx` |
| Zod strict signaling schemas | **Fixed in audit** | Low | `.strict()` added in `shared/src/webrtc.ts` |
| `sessionToken` max length | **Fixed in audit** | Low | `max(64)` in `validation.ts` |
| Tracks stopped on camera off | **Partial (by design)** | Informational | `disableCamera()` sets `track.enabled=false`, does not `stop()` — avoids renegotiation (`media-manager.ts` 156–164) |
| Helmet CSP on API | **Not fixed** | Medium | `server.ts` line 29: `helmet({ contentSecurityPolicy: false })` |
| HTTPS/WSS enforced in code | **Not enforced** | Medium (ops) | `config.ts` / `client.ts` use env URLs; no TLS check |
| TURN from environment | **Not implemented** | Informational | Only public STUN in `config.ts` |
| Media-state authenticity | **Not verified server-side** | Low | Client declares `cameraEnabled`/`micMuted`; UI-only trust |
| Signaling replay protection | **Absent** | Low | No nonce/TTL on SDP/ICE messages |
| Next.js CSP headers | **Not configured** | Medium | `next.config.ts` has no `headers()` CSP |

---

## 1. Media Never Reaches the Backend

### Search results

| Pattern | Server hits | Frontend hits |
|---------|-------------|---------------|
| `getUserMedia` | 0 | `media-manager.ts:106` only |
| `MediaStream` | 0 | `media-manager.ts`, `peer-connection-manager.ts`, `webrtc-context.tsx`, `video-tile.tsx`, `types.ts` |
| `MediaRecorder` | 0 | 0 |
| `Blob` / `ArrayBuffer` / `Uint8Array` / `Buffer` | 0 in app code | 0 |
| `FormData` / `ReadableStream` | 0 | 0 |

### Express & REST

- `server/src/server.ts`: routes are `GET /health`, `POST /api/rooms` (returns `{ roomId, creatorToken }`), `GET /api/rooms/:roomId` (returns `PublicRoom` JSON).
- Body parser: `express.json({ limit: "16kb" })` — JSON only, no multipart.
- `frontend/lib/api/rooms.ts`: `fetch` POST/GET for room metadata only.

### Socket.IO

WebRTC-related client emits (`signaling-service.ts`):

- `webrtc:offer` — `{ roomId, targetParticipantId, sdp: string }`
- `webrtc:answer` — same shape
- `webrtc:ice-candidate` — `{ candidate: string, sdpMid?, sdpMLineIndex? }`
- `webrtc:media-state` — `{ roomId, cameraEnabled, micMuted }` booleans
- `webrtc:reconnect` — `{ roomId }`

**Conclusion:** SDP and ICE are **signaling metadata** (text), not encoded media. No code path serializes video frames or audio samples for the backend. **Media cannot reach the backend** given the current codebase.

---

## 2. Signaling-Only Socket.IO Events

### Client → Server

| Event | Payload (validated) | Validation | Destination | Can carry media? |
|-------|---------------------|------------|-------------|------------------|
| `room:join` | `roomId`, `displayName`, optional tokens | `joinRoomSchema` | `RoomService.joinRoom` | No |
| `room:reconnect` | `roomId`, `sessionToken` | `reconnectRoomSchema` | `RoomService.reconnectRoom` | No |
| `room:leave` | `roomId` | `leaveRoomSchema` | `RoomService.leaveRoom` | No |
| `playback:set-video` | `roomId`, `url` | `setVideoSchema` | Room broadcast | No |
| `playback:play/pause/seek` | `roomId`, `positionSeconds` | `playbackActionSchema` | Room broadcast | No |
| `chat:send` | `roomId`, `text` | `chatMessageSchema` | Room broadcast | No |
| `reaction:send` | `roomId`, `emoji` | `reactionSchema` | Room broadcast | No |
| `webrtc:offer` | `roomId`, `targetParticipantId`, `sdp` | `webrtcOfferSchema` | Target socket via `relaySignaling` | No (SDP text) |
| `webrtc:answer` | same | `webrtcAnswerSchema` | Target socket | No |
| `webrtc:ice-candidate` | `roomId`, `targetParticipantId`, `candidate`, … | `webrtcIceCandidateSchema` | Target socket | No |
| `webrtc:media-state` | `roomId`, `cameraEnabled`, `micMuted` | `webrtcMediaStateSchema` | Room except sender | No |
| `webrtc:reconnect` | `roomId` | `webrtcReconnectSchema` | Room except sender | No |

### Server → Client (WebRTC-related)

| Event | Payload | Media? |
|-------|---------|--------|
| `webrtc:offer` | parsed fields + `fromParticipantId` (server-set) | No |
| `webrtc:answer` | same | No |
| `webrtc:ice-candidate` | same | No |
| `webrtc:media-state` | `participantId`, booleans | No |
| `webrtc:peer-reconnected` | `participantId` | No |

**Conclusion:** Only signaling and UI state flags traverse Socket.IO. No media frames.

---

## 3. Room Isolation Audit

| Attack | Prevented? | Evidence |
|--------|------------|----------|
| SDP offer to another room | **Yes** | `relaySignaling` → `socketInRoom(data, parsed.roomId)` (`handlers.ts` 31–35, 72). Attacker’s `socket.data.roomId` must equal payload `roomId`. |
| ICE candidates cross-room | **Yes** | Same `relaySignaling` path. |
| Spoof sender `participantId` | **Yes** | Relay uses `data.participantId` from socket session set at join/reconnect (`handlers.ts` 112–114, 156–158, 84). Not taken from payload. |
| Spoof `roomId` while in different room | **Yes** | `socketInRoom` mismatch → silent return. |
| Target arbitrary `socketId` | **Yes** | Client sends `targetParticipantId` only; server resolves `target.socketId` via `resolveSignalingTarget` (42–58). |
| Replay signaling | **Partially** | No replay cache; stale SDP may fail at `setRemoteDescription` on peer. No cryptographic binding. **Low** |
| Join as host without creator token | **Yes** | `canClaimHost` requires `room.creatorToken === creatorToken` and unconsumed token (`room-service.ts` 117–120). |
| Become another participant | **Yes** (without token) | New join gets new `nanoid(16)` ID; reconnect requires valid `sessionToken` (`reconnectRoom` 161–164). |
| Signal participants in room without joining | **No** | Must complete `room:join` / `room:reconnect` to populate `socket.data`. |

**Exploit note:** An attacker who **legitimately joins** a room can signal all connected participants in that room. This is required for mesh WebRTC and is not a cross-room breach.

---

## 4. Validation Audit

### WebRTC schemas (`shared/src/webrtc.ts`)

| Field | Validated | Limits |
|-------|-----------|--------|
| `roomId` | `roomIdSchema` — 12 chars, alphanumeric | Yes |
| `targetParticipantId` | `participantIdSchema` — regex, max 32 | Yes |
| `sdp` | string min 1, max 16384 | Yes |
| `candidate` | string min 1, max 2048 | Yes |
| `sdpMid` | max 64, optional | Yes |
| `sdpMLineIndex` | int 0–16, optional | Yes |
| `cameraEnabled` / `micMuted` | boolean | Yes |
| Unknown fields | **Rejected** (post-fix `.strict()`) | Yes |

### Gaps

- ICE candidate **format** not validated (only length) — browser rejects invalid candidates. **Informational**
- SDP content not semantically validated — `RTCPeerConnection` enforces on peer. **Informational**

### Join/session tokens (post-fix)

- `sessionToken`: `min(1).max(64)` in `joinRoomSchema` / `reconnectRoomSchema`

---

## 5. Logging Audit

| Location | What is logged | Sensitive data? |
|----------|----------------|-----------------|
| `server/src/server.ts` | Port / shutdown (dev only) | No |
| `frontend/lib/config.ts` | localhost warning in production build | No |
| `scripts/free-port.js` | Port freed | No |

**No logging of:** SDP, ICE, device labels, session tokens, room secrets, or participant media.

WebRTC modules use empty `catch` blocks and no `console.log` for signaling payloads.

---

## 6. Media Lifecycle Audit

| Requirement | Met? | Evidence |
|-------------|------|----------|
| getUserMedia after user interaction | **Yes** | Only via `toggleCamera` / `toggleMic` / device `<select>` onChange (`webcam-controls.tsx` → `media-manager.ts`) |
| Not on app/room load | **Yes** | `WebRTCProvider` init calls `enumerateDevices` only (`device-manager.ts`); no getUserMedia in mount |
| Tracks stopped on leave | **Yes** | `mediaManager.dispose()` → `track.stop()` (`media-manager.ts` 244–247); triggered on provider unmount / `disposeWebRTC` |
| Tracks stopped on page unload | **Yes (post-fix)** | `pagehide` → `disposeWebRTC()` (`webrtc-context.tsx`) |
| Tracks stopped when disabling camera | **No** | `disableCamera()` sets `enabled=false` only (156–164) — intentional to avoid renegotiation |
| Device switch stops old tracks | **Yes** | `acquireMedia()` stops prior tracks (108–110) |
| MediaStreams released | **Yes** | `dispose()` nulls stream after `stop()` |
| Room expired cleanup | **Yes (post-fix)** | `roomError.code === "ROOM_EXPIRED"` → `disposeWebRTC()` |

---

## 7. Peer Connection Audit

| Requirement | Met? | Evidence |
|-------------|------|----------|
| PCs eventually close | **Yes** | `removePeer` → `pc.close()` (272); `dispose` → `removeAllPeers` (309–311) |
| ICE restart before recreate | **Yes** | `attemptIceRestart` up to 2 tries, then `removePeer` + `connectToPeer` (231–253) |
| Duplicate peer prevention | **Yes** | `connectToPeer` returns if `peers.has(id)` (136); mesh capped at 3 remotes |
| Cleanup on leave | **Yes** | `room:participant-left` → `removePeer` (`webrtc-context.tsx` 275) |
| Cleanup on reconnect | **Yes** | `handlePeerReconnected` removes then re-offers (256–260) |
| Cleanup on room destroy | **Partial** | Server emits `room:expired`; client disposes WebRTC post-fix; server does not track PCs (N/A) |

---

## 8. Browser Permission Audit

| Trigger | getUserMedia called? |
|---------|---------------------|
| App load | No |
| Room page load / join | No |
| WebRTCProvider init | No — only `enumerateDevices` |
| CAM ON button | Yes — `enableCamera()` → `acquireMedia()` |
| MIC ON button | Yes — `unmuteMic()` → `acquireMedia()` |
| Camera/mic dropdown change | Yes only if stream already exists or camera enabled (`setCamera` / `setMicrophone`) |

**Note:** `buildConstraints()` always requests audio when `acquireMedia()` runs (`media-manager.ts` 85–90), so enabling camera also prompts for microphone permission.

---

## 9. TURN/STUN Audit

**File:** `frontend/lib/webrtc/config.ts`

```ts
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];
```

| Check | Result |
|-------|--------|
| Public STUN | Yes — Google STUN |
| TURN configured | **No** |
| TURN from env | **No** |
| Hardcoded TURN credentials | **None** |

Symmetric NAT / strict firewall users may fail to connect; this is availability, not a media leak.

---

## 10. XSS Audit

| Surface | Rendering | Safe? |
|---------|-----------|-------|
| Chat body | `escapeHtml` + `dangerouslySetInnerHTML` (`chat-panel.tsx` 109) | Yes |
| Chat sender name | React text `{msg.senderDisplayName}` | Yes (auto-escape) |
| Participant names | React text (`participant-list.tsx`, `video-tile.tsx`) | Yes |
| Room ID | React text (`room-header.tsx`) | Yes |
| Device labels | `<option>{cam.label}</option>` (`webcam-controls.tsx`) | Yes |
| Reactions | React text overlay | Yes |

Display names validated server-side: `displayNameSchema` regex + `sanitizeDisplayName`.

---

## 11. CSP and CORS

| Control | Implementation | Assessment |
|---------|----------------|------------|
| CORS | `config.clientOrigins` from `CLIENT_ORIGIN` env; applied to Express + Socket.IO (`server.ts` 20–24, 31–34) | Good — not wildcard by default |
| Helmet | Enabled but **CSP disabled** (`server.ts` 29) | Weak |
| Next.js CSP | Not set (`next.config.ts`) | Weak |
| HTTPS enforcement | Not in application code; depends on Render/Vercel | Ops responsibility |
| WSS | Socket client uses `NEXT_PUBLIC_SOCKET_URL` (`client.ts`) | Ops must set `wss://` |

---

## 12. Resource Exhaustion Audit

| Attack | Pre-fix | Post-fix |
|--------|---------|----------|
| Spam offers/ICE | Unbounded | **120 events / 10s per socket** (`allowSignaling` in `handlers.ts`) |
| Infinite PeerConnections | Bounded by max 3 peers (`MAX_PARTICIPANTS=4`) | Same |
| Reconnect storms | `webrtc:reconnect` on each socket reconnect | Rate-limited |
| Memory from SDP | Capped 16KB per message | Same |
| Chat/reaction spam | No socket rate limit (pre-existing) | Out of WebRTC scope |

**Remaining:** Determined attacker can still send 120 signaling messages per 10s; acceptable for 4-peer mesh but not zero-cost.

---

## 13. Privacy Table

| Data Item | Browser Only | Sent to Backend | Stored Server-Side | Logged |
|-----------|--------------|-----------------|-------------------|--------|
| Camera frames | Yes (P2P WebRTC) | **No** | No | No |
| Microphone audio | Yes (P2P WebRTC) | **No** | No | No |
| SDP | Yes (peer + transient relay) | **Transient relay** | No | No |
| ICE candidates | Yes (peer + transient relay) | **Transient relay** | No | No |
| Device labels | Yes | **No** | No | No |
| Participant name | Yes | Yes (join/chat) | In-memory room | No |
| Room ID | Yes | Yes | In-memory room | No |
| Socket ID | Server assigns | Internal only | In-memory participant | No |
| Session token | sessionStorage | Yes (join/reconnect) | In-memory participant | No |
| Creator token | sessionStorage | Once at join | Consumed then null | No |
| Chat text | Yes | Yes | In-memory (max 200 msgs) | No |
| IP address | — | TCP layer (not logged in app) | No | No |
| Camera deviceId selection | Yes | **No** | No | No |
| Mic deviceId selection | Yes | **No** | No | No |
| cameraEnabled / micMuted flags | Yes | Yes (broadcast) | No | No |

---

## 14. Penetration Review

| Attack | Impact | Likelihood | Mitigation | Remaining risk |
|--------|--------|------------|------------|----------------|
| Cross-room WebRTC signaling | High | Low | `socketInRoom` + room participant lookup | Low |
| Steal session via XSS | Impersonate participant | Low–Med | Chat escaped; no CSP on frontend | Medium if XSS introduced elsewhere |
| SDP spam DoS | CPU/bandwidth on server relay | Medium | Rate limit (post-fix) | Low–Medium |
| Fake media-state UI | Misleading mute/cam badges | Low | None server-side | Low (UI deception only) |
| Malicious SDP to peer | Browser exploit / connection fail | Low | Browser SDP parser | Low |
| Room ID guessing | Join private watch party | Low | 12-char nanoid alphabet | Low (62^12 space) |
| MITM on signaling | SDP tampering | High if HTTP WS | Deploy HTTPS/WSS | Ops-dependent |
| NAT failure without TURN | Calls fail | Medium | Add optional TURN | Availability only |

---

## 15. Automatic Fixes Applied

| File | Change |
|------|--------|
| `shared/src/webrtc.ts` | `.strict()` on all WebRTC Zod schemas |
| `shared/src/validation.ts` | `sessionToken` / `creatorToken` `max(64)` |
| `server/src/socket/handlers.ts` | `allowSignaling()` rate limit (120/10s) on all `webrtc:*` handlers |
| `frontend/lib/webrtc/webrtc-context.tsx` | `pagehide` cleanup; `ROOM_EXPIRED` disposal; centralized `disposeWebRTC()` |

---

## Attack Surface

1. **Socket.IO signaling plane** — SDP/ICE relay (authenticated by room membership)
2. **Browser WebRTC stack** — peer SDP handling
3. **sessionStorage** — `sessionToken`, `creatorToken` (XSS-sensitive)
4. **Chat/display names** — stored and rendered
5. **Public STUN** — metadata leakage to Google STUN (standard WebRTC)
6. **REST** — room create/fetch (rate-limited create only)

---

## Threat Model

- **Adversary:** Internet user who can create/join rooms, open devtools, craft socket payloads, spam signaling.
- **Out of scope:** Nation-state MITM, compromised TURN operator, browser zero-days, physical access.
- **Assets:** Live A/V privacy, room access control, session integrity, server availability.

---

## Severity Table

| ID | Finding | Severity | Status |
|----|---------|----------|--------|
| F-01 | Media uploaded to backend | — | Not present |
| F-02 | Cross-room signaling | — | Prevented |
| F-03 | Signaling flood DoS | High | **Mitigated** (rate limit) |
| F-04 | No pagehide media cleanup | Medium | **Fixed** |
| F-05 | Helmet CSP disabled | Medium | Open |
| F-06 | No Next.js CSP | Medium | Open |
| F-07 | Media-state spoofing | Low | Open (UI only) |
| F-08 | No TURN / env config | Informational | Open |
| F-09 | Camera off uses `enabled=false` not `stop()` | Informational | By design |
| F-10 | SDP traverses server (signaling) | Informational | Inherent to mesh |

---

## Modified Files

- `shared/src/webrtc.ts`
- `shared/src/validation.ts`
- `server/src/socket/handlers.ts`
- `frontend/lib/webrtc/webrtc-context.tsx`
- `SECURITY_VERIFICATION.md` (this document)

---

## Security Score: 78 / 100

**Breakdown (approximate):**

- Media isolation: 20/20
- Signaling authZ: 18/20
- Input validation: 14/15
- Lifecycle/cleanup: 13/15 (post-fix)
- Transport/deployment hardening: 8/15 (CSP, HTTPS not enforced in code)
- Abuse resistance: 10/15 (rate limit added; no TURN abuse surface)

---

## Final Verdict

**SAFE AFTER MINOR FIXES**

Rationale: Inspected code confirms live media does not reach the backend; room-scoped signaling is enforced with server-side identity binding. Critical WebRTC privacy properties hold. Remaining items (CSP, HTTPS/WSS deployment, optional TURN, media-state UI trust) are minor hardening and operational concerns, not evidence that media is exposed server-side or that cross-room hijacking is currently possible.
