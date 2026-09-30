import { NextRequest, NextResponse } from 'next/server';

/**
 * PDF Proxy API Route
 * Fetches PDFs from Firebase Storage server-side to bypass CORS restrictions
 */
export async function GET(request: NextRequest) {
    const url = request.nextUrl.searchParams.get('url');

    if (!url) {
        return NextResponse.json({ error: 'Missing URL parameter' }, { status: 400 });
    }

    try {
        // SECURITY: only proxy Firebase Storage over HTTPS. Match the parsed hostname exactly;
        // a substring check let `https://evil.example/?firebasestorage.googleapis.com` through.
        let parsed: URL;
        try {
            parsed = new URL(url);
        } catch {
            return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
        }
        const allowedHosts = ['firebasestorage.googleapis.com', 'storage.googleapis.com'];
        if (parsed.protocol !== 'https:' || !allowedHosts.includes(parsed.hostname)) {
            return NextResponse.json({ error: 'Invalid URL source' }, { status: 403 });
        }

        // Fetch the PDF from Firebase Storage
        const response = await fetch(url);

        if (!response.ok) {
            return NextResponse.json(
                { error: 'Failed to fetch document' },
                { status: response.status }
            );
        }

        // Get the PDF data
        const pdfData = await response.arrayBuffer();

        // Return the PDF with proper headers
        return new NextResponse(pdfData, {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': 'inline',
                'Cache-Control': 'private, max-age=900', // never in shared caches (paid PDFs)
            },
        });
    } catch (error) {
        console.error('[PDF Proxy] Error:', error);
        return NextResponse.json(
            { error: 'Failed to proxy document' },
            { status: 500 }
        );
    }
}
