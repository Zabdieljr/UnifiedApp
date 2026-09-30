import { describe, expect, it } from 'vitest';
import { parseStorageDownloadUrl } from './download-url';

describe('parseStorageDownloadUrl', () => {
    it('extracts bucket and decoded path from a download URL', () => {
        const url = 'https://firebasestorage.googleapis.com/v0/b/beza-nexus.firebasestorage.app/o/library%2Fdocuments%2F1700000000000_Guide%20v2.pdf?alt=media&token=abc-123';
        expect(parseStorageDownloadUrl(url)).toEqual({
            bucket: 'beza-nexus.firebasestorage.app',
            path: 'library/documents/1700000000000_Guide v2.pdf',
        });
    });

    it('rejects other hosts, plain http, and malformed input', () => {
        expect(parseStorageDownloadUrl('https://evil.example/v0/b/x/o/y')).toBeNull();
        expect(parseStorageDownloadUrl('http://firebasestorage.googleapis.com/v0/b/x/o/y')).toBeNull();
        expect(parseStorageDownloadUrl('https://firebasestorage.googleapis.com/other')).toBeNull();
        expect(parseStorageDownloadUrl('not a url')).toBeNull();
    });

    it('rejects path traversal', () => {
        expect(parseStorageDownloadUrl('https://firebasestorage.googleapis.com/v0/b/x/o/library%2F..%2Fsecret')).toBeNull();
    });
});
