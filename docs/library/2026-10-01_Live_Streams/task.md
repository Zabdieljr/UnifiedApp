# Live Streams — Tasks
Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

- [x] Types + server actions (format, list streams); `createRoomAction` trims the title and drops undefined fields
- [x] Studio: real preview, mic level, real device checks, Go Live
- [x] Room page: stream stage (host camera big) + host camera/mic start from the Studio choices
- [x] `/live/[id]` redirects to `/rooms/[id]`; streams hidden from the Live Rooms list
- [x] Video bitrate cap (600 kbps per viewer)
- [x] **Engine bug fixed:** the answering side's mic/camera never sent (see plan)
- [x] E2E `e2e/live-stream.spec.ts`: fake camera goes live, viewer finds it and receives video, host sees "1 watching"
- [x] lint · unit 60/60 · build · E2E 66/66
- [x] PR + CI (round 1)
- [x] Round 1 merged (#171)
- [x] Round 2: End stream, auto-end, phone controls, recap, hearts, screen shape
- [?] Round 2 merge (owner pre-approved)
