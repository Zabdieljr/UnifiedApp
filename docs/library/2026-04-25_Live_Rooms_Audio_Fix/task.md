# Task List: Live Rooms WebRTC Audio Stabilization

- [x] Investigate Live Rooms audio issues via architecture deep-dive and log reviews.
- [x] Identify root cause of total audio failure (detached HTMLAudioElement & mobile Autoplay constraints).
- [x] Identify root cause of missing audio for "invited speakers" (Track injection causing silent failures without SDP renegotiation).
- [x] Draft the architectural strategy in `plan.md`.
- [ ] Enforce DOM attachment for remote Audio elements (`document.body.appendChild`) to bypass GC constraints.
- [ ] Incorporate an explicit `.play().catch(...)` to intercept Safari/Chrome Autoplay interventions.
- [ ] Restructure RTCPeerConnection to pre-negotiate audio lines using `pc.addTransceiver('audio', { direction: 'sendrecv' })`.
- [ ] Update Speaker promotion logic to utilize `sender.replaceTrack(audioTrack)` instead of disruptive new tracks.
- [ ] Update Listener demotion logic to cleanly sever connections with `sender.replaceTrack(null)`.
- [ ] (Pending) Test End-state from a physical mobile device behind strict NAT.
- [ ] (Pending) Finalize documentation in `walkthrough.md`.
