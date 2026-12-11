# AGENTS.md

Chrome MV3 extension that syncs a page's `<video>` play/pause/seek between
friends, peer to peer over WebRTC. Keep it small and dependency-free apart
from Trystero.

## Files

- `manifest.json`: content script on all URLs and frames; popup action.
- `content.js`: all sync logic. Only the frame that has a `<video>` answers
  popup messages (`join`, `leave`, `status`).
- `popup.html`, `popup.js`: room code box; polls `status` every second.
- `trystero.mjs`: vendored Trystero 0.27.0 bundle (esm.sh, default Nostr
  strategy). Loaded with dynamic `import()` via `web_accessible_resources`.
  Do not edit; re-vendor to upgrade. Note 0.27 API: `room.makeAction(name)`
  returns an object with `send()` / `onMessage()`; `room.onUserJoin`.

## How sync works

- Room: `joinRoom({appId: 'watch-together-ext', password: room,
  identity: 'none', maxUsers: 8}, room)`. `identity: 'none'` so two tabs in
  one browser count as two users (needed for testing).
- Local `play`/`pause`/`seeked` (captured on `document`) send
  `{type: 'sync', paused, t}`. Receivers seek if more than 1 s off, then
  play/pause.
- After applying a remote event, local events are ignored for 1 s to avoid
  echo loops.
- On join, peers exchange `{type: 'hello', joinedAt, paused, t}`; the later
  joiner adopts the earlier one's position.

## Testing

No build step or tests. Load unpacked at `chrome://extensions`, reload the
video page, then open the same page in two tabs and join both to one room.
Target site so far: playboxtv.in (plain `<video>` in the top frame; direct
`currentTime`/`play()`/`pause()` work).

## Conventions

Linux kernel style commits: `area: imperative summary` (≤ 72 chars), blank
line, wrapped body explaining why.
