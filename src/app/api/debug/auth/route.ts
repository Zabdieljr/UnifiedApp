
import { NextResponse } from 'next/server';
import { getApps, cert, applicationDefault, initializeApp, App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Force dynamic to ensure it runs on the server at request time
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const secretKey = request.url.split('?key=')[1];
    if (secretKey !== 'debug123') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const logs: string[] = [];
    const log = (msg: string) => logs.push(msg);

    log("--- Credential Debugger v2 ---");

    const envVar = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    log(`FIREBASE_SERVICE_ACCOUNT_JSON present: ${!!envVar}`);

    let app: App;

    try {
        let credential;
        if (envVar) {
            const sa = JSON.parse(envVar);
            log(`Parsed JSON. Email: ${sa.client_email}`);
            credential = cert(sa);
        } else {
            log("No JSON. Using ADC.");
            credential = applicationDefault();
        }

        // Use a unique name to avoid conflicts
        const appName = `debug-app-${Date.now()}`;
        app = initializeApp({ credential }, appName);
        log(`Initialized temporary admin app: ${appName}`);

        // TEST FIRESTORE
        if (app) {
            const db = getFirestore(app);
            log("Attempting Firestore Read (listCollections)...");
            const collections = await db.listCollections();
            log(`Success! Found ${collections.length} collections.`);
            log("Firestore Permissions: OK");
        }

    } catch (e: any) {
        log(`Test Failed: ${e.message}`);
        if (e.message.includes("insufficient permission") || e.message.includes("PERMISSION_DENIED")) {
            log("DIAGNOSIS: IAM Role 'Cloud Datastore Owner' is missing or not propagated yet.");
        }
    }

    return NextResponse.json({
        timestamp: new Date().toISOString(),
        logs
    });
}
