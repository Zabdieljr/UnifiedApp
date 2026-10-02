import { describe, expect, it } from 'vitest';
import { cameraRequest, shapeMatches, wantsUpright } from './stream-camera';

describe('wantsUpright', () => {
    it('follows the chosen shape', () => {
        expect(wantsUpright('vertical', { width: 1920, height: 1080 })).toBe(true);
        expect(wantsUpright('horizontal', { width: 390, height: 844 })).toBe(false);
    });
    it('auto follows how the device is held', () => {
        expect(wantsUpright('auto', { width: 390, height: 844 })).toBe(true);
        expect(wantsUpright('auto', { width: 1280, height: 720 })).toBe(false);
    });
});

describe('cameraRequest', () => {
    it('asks for a tall picture when upright', () => {
        expect(cameraRequest(true, false)).toMatchObject({ width: { ideal: 720 }, height: { ideal: 1280 } });
        expect(cameraRequest(false, false)).toMatchObject({ width: { ideal: 1280 }, height: { ideal: 720 } });
    });
    it('flips the request for browsers that read it sideways (Android Chrome)', () => {
        expect(cameraRequest(true, true)).toMatchObject({ width: { ideal: 1280 }, height: { ideal: 720 } });
        expect(cameraRequest(false, true)).toMatchObject({ width: { ideal: 720 }, height: { ideal: 1280 } });
    });
    it('never asks the browser to crop', () => {
        const req = cameraRequest(true, false) as Record<string, unknown>;
        expect(req.aspectRatio).toBeUndefined();
        expect(req.resizeMode).toBeUndefined();
    });
});

describe('shapeMatches', () => {
    it('checks the picture against the wanted shape', () => {
        expect(shapeMatches(true, 720, 1280)).toBe(true);
        expect(shapeMatches(true, 1280, 720)).toBe(false);
        expect(shapeMatches(false, 1280, 720)).toBe(true);
        expect(shapeMatches(false, 720, 960)).toBe(false);
    });
    it('treats unknown or square sizes as a match (nothing to fix)', () => {
        expect(shapeMatches(true, 0, 0)).toBe(true);
        expect(shapeMatches(false, 720, 720)).toBe(true);
    });
});
