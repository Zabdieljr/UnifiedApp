'use server';

import { getStorageDiagnostics, type StorageDiagnosticsResult } from '@/lib/storage/diagnostics';
import { requirePermission } from '@/lib/security/require-auth';

/** Storage diagnostics for the /media admin page (lists bucket files), Media permission only. */
export async function getStorageDiagnosticsAction(idToken: string): Promise<StorageDiagnosticsResult> {
    const caller = await requirePermission(idToken, 'Media', 'view');
    if ('error' in caller) return { checks: [], files: null, error: caller.error };
    return getStorageDiagnostics();
}
