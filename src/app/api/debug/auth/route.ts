
import { NextResponse } from 'next/server';
import { getApps, cert, applicationDefault, initializeApp, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Force dynamic to ensure it runs on the server at request time
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const secretKey = request.url.split('?key=')[1];
    if (secretKey !== 'debug123') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const logs: string[] = [];
    const log = (msg: string) => logs.push(msg);

    log("--- Credential Debugger ---");

    // 1. Check Env Var
    const envVar = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    log(`FIREBASE_SERVICE_ACCOUNT_JSON present: ${!!envVar}`);
    if (envVar) {
        log(`Length: ${envVar.length}`);
        log(`First 10 chars: ${envVar.substring(0, 10)}...`);
    }

    // 2. Initialize Admin (Separate scope to avoid conflicts with global singleton if possible, or just peek)
    let app: App;
    let serviceAccountEmail = "unknown";

    try {
        if (envVar) {
            const sa = JSON.parse(envVar);
            serviceAccountEmail = sa.client_email;
            log(`Parsed JSON. Email: ${sa.client_email}`);
            log(`Project ID from JSON: ${sa.project_id}`);
        } else {
            log("No JSON. Using ADC.");
        }
    } catch (e: any) {
        log(`JSON Parse Error: ${e.message}`);
    }

    // 3. Test Connectivity
    // We'll use a local app instance to avoid messing with global state strictly for this test
    // Or just try to use the global one if it's already init

    return NextResponse.json({
        timestamp: new Date().toISOString(),
        logs
    });
}
