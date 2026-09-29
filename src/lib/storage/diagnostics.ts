// SECURITY: server-only helper, deliberately NOT a 'use server' module. As a server action it
// let anyone list files in the Storage bucket. The /media page calls it during server render.

import { adminStorage, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';

export interface DiagnosticCheck {
    name: string;
    success: boolean;
    details?: any;
}

export interface StorageDiagnosticsResult {
    checks: DiagnosticCheck[];
    files: any[] | null;
    error: string | null;
    errorCode?: string | null;
}

export async function getStorageDiagnostics(): Promise<StorageDiagnosticsResult> {
    const checks: DiagnosticCheck[] = [];

    if (!isFirebaseAdminInitialized) {
        return { checks, files: null, error: 'Firebase Admin SDK is not initialized on the server.', errorCode: 'SDK_INIT_FAILED' };
    }
    checks.push({ name: 'Firebase Admin SDK Initialized', success: true });

    const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
    if (!bucketName) {
        checks.push({ name: 'Storage Bucket Configured', success: false, details: { bucketName: 'Not Set' } });
        return { checks, files: null, error: 'FIREBASE_STORAGE_BUCKET environment variable is not set.', errorCode: 'ENV_VAR_MISSING' };
    }
    checks.push({ name: 'Storage Bucket Configured', success: true, details: { bucketName } });

    try {
        const [exists] = await adminStorage.exists();
        checks.push({ name: 'Bucket Accessibility', success: exists, details: { bucketName } });
        if (!exists) {
            return {
                checks,
                files: null,
                error: "The configured storage bucket does not exist or is not accessible.",
                errorCode: 'BUCKET_NOT_FOUND',
            };
        }

        const [files] = await adminStorage.getFiles({ maxResults: 10, autoPaginate: false });

        const fileDetails = await Promise.all(
            files.map(async (file: any) => {
                const [metadata] = await file.getMetadata();
                const [signedUrl] = await file.getSignedUrl({
                    action: 'read',
                    expires: '03-09-2491',
                });
                return {
                    name: file.name,
                    size: metadata.size,
                    updated: metadata.updated,
                    url: signedUrl,
                    contentType: metadata.contentType,
                };
            })
        );
        return { checks, files: fileDetails, error: null };

    } catch (error: any) {
        console.error('Error during storage diagnostics:', error);
        checks.push({ name: 'Bucket Accessibility', success: false, details: { errorMessage: error.message } });
        return {
            checks,
            files: null,
            error: `Failed to diagnose storage: ${error.message}`,
            errorCode: 'DIAGNOSTIC_FAILED'
        };
    }
}
