# Live Rooms WebRTC Audio Issues

## Goal Description
Investigate and resolve the issues where Live Rooms participants cannot hear each other, and invited speakers cannot transmit audio.

## Root Cause Analysis

Based on the investigation, I found three critical flaws in the current `use-room-audio.ts` WebRTC implementation:

### 1. Detached HTMLAudioElements (Safari / iOS Blocker)
The remote audio was being attached to a newly created HTML `Audio` element in memory (`new Audio()`), but this element was **never attached to the DOM**. 
- **The Bug:** Safari/iOS and strict browsers will garbage collect detached audio elements or suspend them under autoplay policies.
- **The Fix:** Audio elements must be appended to the DOM (`document.body.appendChild(el)`) and explicitly call `.play()` with a `.catch(...)` to handle autoplay policy rejections without crashing.

### 2. Missing SDP Renegotiation (The "Invited Speaker" Bug)
When a user joins as a Listener, they establish receive-only peer connections with all speakers. If they are later invited to become a Speaker, the `isSpeaker` flag flips to true, and the code was simply calling `pc.addTrack(track)`.
- **The Bug:** WebRTC requires an SDP renegotiation (a new Offer/Answer exchange) whenever a track is added after the initial connection. Because renegotiation wasn't implemented, the new microphone track was never actually sent to anyone else.
- **The Fix:** Pre-negotiate a two-way audio transceiver (`pc.addTransceiver('audio', { direction: 'sendrecv' })`) immediately when creating the `RTCPeerConnection`. When a listener is promoted, we simply use `Sender.replaceTrack(audioTrack)`. This allows the track to flow over the already-negotiated connection without needing a new Offer/Answer cycle.

### 3. Track Cleanup on Demotion
When a Speaker is demoted to a Listener, their microphone was stopped locally, but the track wasn't explicitly removed from the active peer connections.
- **The Fix:** Call `sender.replaceTrack(null)` when a user is demoted, ensuring the connection cleanly transmits silence instead of holding a dead track.

## Proposed Changes

### `src/hooks/use-room-audio.ts`
- **[MODIFY]** `use-room-audio.ts`: 
  - Add `el.style.display = 'none'` and `document.body.appendChild(el)` in `attachRemoteAudio`.
  - Add `el.play().catch(...)` to handle autoplay blocking smoothly.
  - Implement cleanup `audio.remove()` in `closePeer`.
  - Swap `pc.addTrack` with `pc.addTransceiver('audio', { direction: 'sendrecv' })` during initial connection.
  - Update the "promotion" hook to map over existing connections and execute `audioSender.replaceTrack(audioTrack)` instead of adding new tracks.
  - Clear out the audio track `sender.replaceTrack(null)` when demoted.

## Verification Plan
1. **Autoplay Test:** Join a room from Safari (iOS) and confirm incoming audio plays correctly upon user join.
2. **Promotion Test:** Join as a Listener, then get promoted to Speaker. Verify that your microphone audio is now successfully transmitting to others without needing to refresh the page.
3. **Demotion Test:** Get demoted to Listener and confirm audio transmission stops instantly.
