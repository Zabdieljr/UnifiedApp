// Opening the camera for a Live Stream in the shape the host wants (upright or wide), without
// cropping. Some browsers (Android Chrome) apply width/height to the camera sensor's own
// sideways orientation before rotating the picture, so asking for "tall" returns wide. We
// measure what we actually got and, if it's the wrong shape, ask again with the request flipped,
// then remember that this device needs the flip.

export type StreamLayout = 'auto' | 'vertical' | 'horizontal';

const FLIP_KEY = 'stream-camera-flip';

/** True when the stream should be upright: Vertical, or Auto on a device held upright. */
export function wantsUpright(layout: StreamLayout, screen: { width: number; height: number }): boolean {
    return layout === 'vertical' || (layout === 'auto' && screen.height > screen.width);
}

/** The camera request for a shape. `flip` swaps width/height (for browsers that read them sideways). */
export function cameraRequest(upright: boolean, flip: boolean): MediaTrackConstraints {
    const tall = flip ? !upright : upright;
    return { facingMode: 'user', width: { ideal: tall ? 720 : 1280 }, height: { ideal: tall ? 1280 : 720 } };
}

/** Whether a picture of this size has the wanted shape (unknown size counts as a match). */
export function shapeMatches(upright: boolean, width: number, height: number): boolean {
    if (!width || !height || width === height) return true;
    return upright ? height > width : width > height;
}

function readFlip(): boolean {
    try { return localStorage.getItem(FLIP_KEY) === '1'; } catch { return false; }
}

function saveFlip(flip: boolean) {
    try { localStorage.setItem(FLIP_KEY, flip ? '1' : '0'); } catch { /* private mode */ }
}

/** The picture size as viewers will see it (after the browser's rotation). */
async function measure(stream: MediaStream): Promise<{ width: number; height: number }> {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    try {
        await Promise.race([
            new Promise<void>(resolve => {
                if (video.videoWidth) return resolve();
                video.onloadedmetadata = () => resolve();
                video.play().catch(() => {});
            }),
            new Promise<void>(resolve => setTimeout(resolve, 3000)),
        ]);
        return { width: video.videoWidth, height: video.videoHeight };
    } finally {
        video.srcObject = null;
    }
}

/**
 * Opens the front camera in the wanted shape (video only). Never crops: if the camera can only
 * produce the other shape, that's what you get.
 */
export async function openStreamCamera(layout: StreamLayout): Promise<MediaStream> {
    const upright = wantsUpright(layout, { width: window.innerWidth, height: window.innerHeight });
    const remembered = readFlip();
    const first = await navigator.mediaDevices.getUserMedia({ video: cameraRequest(upright, remembered) });
    const size = await measure(first);
    if (shapeMatches(upright, size.width, size.height)) return first;

    // Wrong shape: this browser reads the request sideways. Try the other way round.
    first.getTracks().forEach(t => t.stop());
    const second = await navigator.mediaDevices.getUserMedia({ video: cameraRequest(upright, !remembered) });
    const size2 = await measure(second);
    if (shapeMatches(upright, size2.width, size2.height)) saveFlip(!remembered);
    return second;
}
