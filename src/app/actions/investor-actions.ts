'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

// ─── Shared Types ─────────────────────────────────────────────────────────────

export interface InvestorPayment {
    id: string;
    date: string;           // ISO date string "YYYY-MM-DD"
    shares: number;
    amountCOP: number;
    status: 'confirmed' | 'pending' | 'processing';
    description: string;
}

export interface InvestorProfile {
    investorName: string;
    sharesOwned: number;
    shareValueCOP: number;
    investmentStartDate: string;
    certificateNumber: string;
    payments: InvestorPayment[];
    buyerNIT?: string;
    notarizedDocumentURL?: string;
}

export interface InvestorUser {
    uid: string;
    displayName: string;
    email: string;
    photoURL?: string;
    sharesOwned: number;
}

export interface ProjectPhase {
    id: string;
    track: 'frontend' | 'mobile';
    phase: string;
    description: string;
    status: 'complete' | 'active' | 'upcoming';
    completedAt?: string;
    eta?: string;
    sortOrder: number;
}

export interface InvestmentTerm {
    id: string;
    title: string;
    body: string;
}

export interface HubSettings {
    projectPhases: ProjectPhase[];
    terms: InvestmentTerm[];
    authorizedShares?: number;
    updatedAt?: string;
    // Certificate document settings (global)
    companyName?: string;
    companyNIT?: string;
    companyTagline?: string;
    certificateBodyText?: string;
    representativeName?: string;
    representativeTitle?: string;
    representativeCC?: string;
    secretaryName?: string;
    secretaryCC?: string;
}

export interface InvestorBroadcast {
    id: string;
    title: string;
    body: string;
    category: 'milestone' | 'update' | 'financial' | 'alert';
    publishedAt: string; // ISO string
    pinned: boolean;
}

// ─── Investor User List ────────────────────────────────────────────────────────

export async function getInvestorListAction(idToken: string): Promise<{ investors?: InvestorUser[]; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'view');
    if ('error' in caller) return { error: caller.error };
    try {
        // Get all users with Investor role from Firestore
        const usersSnap = await adminDb.collection('users').where('role', '==', 'Investor').get();
        const investors: InvestorUser[] = [];

        for (const userDoc of usersSnap.docs) {
            const data = userDoc.data();
            // Try to load their profile for share count
            const profileSnap = await adminDb.collection('investorProfiles').doc(userDoc.id).get();
            const profileData = profileSnap.data();

            investors.push({
                uid: userDoc.id,
                displayName: data.displayName || data.email || 'Unknown',
                email: data.email || '',
                photoURL: data.photoURL,
                sharesOwned: profileData?.sharesOwned ?? 0,
            });
        }

        return { investors };
    } catch (error: any) {
        console.error('getInvestorListAction error:', error);
        return { error: error.message };
    }
}

// ─── Investor Profile ──────────────────────────────────────────────────────────

export async function getInvestorProfileAction(idToken: string, userId: string): Promise<{ profile?: InvestorProfile; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (caller.uid !== userId) {
        const staff = await requirePermission(idToken, 'Billing', 'view');
        if ('error' in staff) return { error: staff.error };
    }
    try {
        const snap = await adminDb.collection('investorProfiles').doc(userId).get();
        if (!snap.exists) {
            // Build a default profile from the user doc
            const userSnap = await adminDb.collection('users').doc(userId).get();
            const userData = userSnap.data();
            return {
                profile: {
                    investorName: userData?.displayName || 'Investor',
                    sharesOwned: 0,
                    shareValueCOP: 500_000,
                    investmentStartDate: new Date().toISOString().split('T')[0],
                    certificateNumber: `PSN-${new Date().getFullYear()}-001`,
                    payments: [],
                },
            };
        }
        return { profile: snap.data() as InvestorProfile };
    } catch (error: any) {
        console.error('getInvestorProfileAction error:', error);
        return { error: error.message };
    }
}

// ─── Payment Management ────────────────────────────────────────────────────────

export async function savePaymentAction(
    idToken: string,
    userId: string,
    payment: InvestorPayment
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const ref = adminDb.collection('investorProfiles').doc(userId);
        const snap = await ref.get();

        const existing = snap.exists ? (snap.data() as InvestorProfile) : null;
        let payments: InvestorPayment[] = existing?.payments ?? [];

        // Upsert: replace if ID matches, otherwise prepend
        const idx = payments.findIndex(p => p.id === payment.id);
        if (idx >= 0) {
            payments = payments.map(p => (p.id === payment.id ? payment : p));
        } else {
            payments = [payment, ...payments];
        }

        // Recalculate total shares from confirmed payments
        const sharesOwned = payments
            .filter(p => p.status === 'confirmed')
            .reduce((sum, p) => sum + p.shares, 0);

        await ref.set(
            {
                investorName: existing?.investorName ?? 'Investor',
                shareValueCOP: existing?.shareValueCOP ?? 500_000,
                investmentStartDate: existing?.investmentStartDate ?? payment.date,
                certificateNumber: existing?.certificateNumber ?? `PSN-${new Date().getFullYear()}-001`,
                payments,
                sharesOwned,
            },
            { merge: true }
        );

        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        console.error('savePaymentAction error:', error);
        return { error: error.message };
    }
}

export async function deletePaymentAction(
    idToken: string,
    userId: string,
    paymentId: string
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const ref = adminDb.collection('investorProfiles').doc(userId);
        const snap = await ref.get();
        if (!snap.exists) return { error: 'Profile not found' };

        const data = snap.data() as InvestorProfile;
        const payments = data.payments.filter(p => p.id !== paymentId);
        const sharesOwned = payments
            .filter(p => p.status === 'confirmed')
            .reduce((sum, p) => sum + p.shares, 0);

        await ref.update({ payments, sharesOwned });
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        console.error('deletePaymentAction error:', error);
        return { error: error.message };
    }
}

export async function updateInvestorMetaAction(
    idToken: string,
    userId: string,
    meta: Partial<Pick<InvestorProfile, 'investorName' | 'shareValueCOP' | 'investmentStartDate' | 'certificateNumber' | 'buyerNIT' | 'notarizedDocumentURL'>>
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('investorProfiles').doc(userId).set(meta, { merge: true });
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── Global Hub Settings ───────────────────────────────────────────────────────

export async function getHubSettingsAction(idToken: string): Promise<{ settings?: HubSettings; error?: string }> {
    const caller = await requirePermission(idToken, 'InvestorsHub', 'view');
    if ('error' in caller) return { error: caller.error };
    try {
        const snap = await adminDb.collection('settings').doc('investors_hub').get();
        if (!snap.exists) return { settings: undefined };
        const data = snap.data()!;
        return {
            settings: {
                projectPhases: data.projectPhases ?? [],
                terms: data.terms ?? [],
                authorizedShares: data.authorizedShares ?? undefined,
                updatedAt: data.updatedAt?.toDate?.()?.toISOString() ?? undefined,
                companyName: data.companyName ?? undefined,
                companyNIT: data.companyNIT ?? undefined,
                companyTagline: data.companyTagline ?? undefined,
                certificateBodyText: data.certificateBodyText ?? undefined,
                representativeName: data.representativeName ?? undefined,
                representativeTitle: data.representativeTitle ?? undefined,
                representativeCC: data.representativeCC ?? undefined,
                secretaryName: data.secretaryName ?? undefined,
                secretaryCC: data.secretaryCC ?? undefined,
            },
        };
    } catch (error: any) {
        console.error('getHubSettingsAction error:', error);
        return { error: error.message };
    }
}

export async function saveProjectPhasesAction(
    idToken: string,
    phases: ProjectPhase[]
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('settings').doc('investors_hub').set(
            { projectPhases: phases, updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
        );
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

export async function saveTermsAction(
    idToken: string,
    terms: InvestmentTerm[]
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('settings').doc('investors_hub').set(
            { terms, updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
        );
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── Cap Table ────────────────────────────────────────────────────────────────

export async function saveHubCapAction(
    idToken: string,
    authorizedShares: number
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('settings').doc('investors_hub').set(
            { authorizedShares, updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
        );
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── Certificate Global Settings ─────────────────────────────────────────────

export async function saveCertificateSettingsAction(
    idToken: string,
    settings: Pick<HubSettings, 'companyName' | 'companyNIT' | 'companyTagline' | 'certificateBodyText' | 'representativeName' | 'representativeTitle' | 'representativeCC' | 'secretaryName' | 'secretaryCC'>
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('settings').doc('investors_hub').set(
            { ...settings, updatedAt: FieldValue.serverTimestamp() },
            { merge: true }
        );
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── App Releases ─────────────────────────────────────────────────────────────

export interface AppRelease {
    id: string;
    version: string;         // "2.4.1"
    buildNumber?: string;    // "241"
    platform: 'android' | 'ios' | 'both';
    releaseDate: string;     // ISO date string "YYYY-MM-DD"
    summary: string;         // Short "What's new" description
    changelog: string;       // Full release notes (multiline)
    downloadURL?: string;    // APK / IPA download link
    isLatest: boolean;
}

export async function getAppReleasesAction(idToken: string): Promise<{ releases?: AppRelease[]; error?: string }> {
    const caller = await requirePermission(idToken, 'InvestorsHub', 'view');
    if ('error' in caller) return { error: caller.error };
    try {
        const snap = await adminDb
            .collection('appReleases')
            .orderBy('releaseDate', 'desc')
            .limit(20)
            .get();

        const releases: AppRelease[] = snap.docs.map(doc => {
            const d = doc.data();
            return {
                id: doc.id,
                version: d.version ?? '',
                buildNumber: d.buildNumber,
                platform: d.platform ?? 'android',
                releaseDate: d.releaseDate ?? new Date().toISOString().split('T')[0],
                summary: d.summary ?? '',
                changelog: d.changelog ?? '',
                downloadURL: d.downloadURL,
                isLatest: d.isLatest ?? false,
            };
        });

        return { releases };
    } catch (error: any) {
        console.error('getAppReleasesAction error:', error);
        return { error: error.message };
    }
}

export async function saveAppReleaseAction(
    idToken: string,
    release: Omit<AppRelease, 'id'> & { id?: string }
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const ref = release.id
            ? adminDb.collection('appReleases').doc(release.id)
            : adminDb.collection('appReleases').doc();

        const payload = {
            version: release.version,
            buildNumber: release.buildNumber ?? null,
            platform: release.platform,
            releaseDate: release.releaseDate,
            summary: release.summary,
            changelog: release.changelog,
            downloadURL: release.downloadURL ?? null,
            isLatest: release.isLatest,
            updatedAt: FieldValue.serverTimestamp(),
        };

        // If marking as latest, unset isLatest on all other docs first
        if (release.isLatest) {
            const batch = adminDb.batch();
            const prevLatest = await adminDb.collection('appReleases').where('isLatest', '==', true).get();
            prevLatest.docs.forEach(d => { if (d.id !== ref.id) batch.update(d.ref, { isLatest: false }); });
            batch.set(ref, payload, { merge: true });
            await batch.commit();
        } else {
            await ref.set(payload, { merge: true });
        }

        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

export async function deleteAppReleaseAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('appReleases').doc(id).delete();
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── Investor Broadcasts ──────────────────────────────────────────────────────

export async function getBroadcastsAction(idToken: string): Promise<{ broadcasts?: InvestorBroadcast[]; error?: string }> {
    const caller = await requirePermission(idToken, 'InvestorsHub', 'view');
    if ('error' in caller) return { error: caller.error };
    try {
        const snap = await adminDb
            .collection('investorBroadcasts')
            .orderBy('publishedAt', 'desc')
            .limit(50)
            .get();

        const broadcasts: InvestorBroadcast[] = snap.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                body: data.body,
                category: data.category,
                publishedAt: data.publishedAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
                pinned: data.pinned ?? false,
            };
        });

        return { broadcasts };
    } catch (error: any) {
        console.error('getBroadcastsAction error:', error);
        return { error: error.message };
    }
}

export async function saveBroadcastAction(
    idToken: string,
    broadcast: Omit<InvestorBroadcast, 'publishedAt'> & { publishedAt?: string }
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const ref = broadcast.id
            ? adminDb.collection('investorBroadcasts').doc(broadcast.id)
            : adminDb.collection('investorBroadcasts').doc();

        await ref.set({
            title: broadcast.title,
            body: broadcast.body,
            category: broadcast.category,
            pinned: broadcast.pinned,
            publishedAt: broadcast.publishedAt
                ? new Date(broadcast.publishedAt)
                : FieldValue.serverTimestamp(),
        }, { merge: true });

        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

export async function deleteBroadcastAction(
    idToken: string,
    id: string
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection('investorBroadcasts').doc(id).delete();
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}
