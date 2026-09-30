import { describe, expect, it } from 'vitest';
import { isAgricultureEnabled, isAgricultureRoute } from './packs';

describe('agriculture pack', () => {
    it('is off unless the brand turns it on', () => {
        expect(isAgricultureEnabled(undefined)).toBe(false);
        expect(isAgricultureEnabled({})).toBe(false);
        expect(isAgricultureEnabled({ modules: {} })).toBe(false);
        expect(isAgricultureEnabled({ modules: { agriculture: false } })).toBe(false);
        expect(isAgricultureEnabled({ modules: { agriculture: true } })).toBe(true);
    });

    it('matches its pages and sub-pages only', () => {
        expect(isAgricultureRoute('/pests')).toBe(true);
        expect(isAgricultureRoute('/pests/types')).toBe(true);
        expect(isAgricultureRoute('/pest-identification')).toBe(true);
        expect(isAgricultureRoute('/moon-phase')).toBe(true);
        expect(isAgricultureRoute('/ai-consultant')).toBe(true);
        expect(isAgricultureRoute('/ai-summary')).toBe(false);
        expect(isAgricultureRoute('/community')).toBe(false);
        expect(isAgricultureRoute('/pestsx')).toBe(false);
    });
});
