import { NextResponse } from 'next/server';

// The version of the deployed app (a stamp set at build time in next.config.mjs).
// Open or installed apps compare it with the version they loaded to offer "Update".
export const dynamic = 'force-dynamic';

export function GET() {
    return NextResponse.json(
        { version: process.env.NEXT_PUBLIC_APP_VERSION ?? null },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } },
    );
}
