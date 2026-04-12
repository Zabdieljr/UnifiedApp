'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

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

export async function getInvestorListAction(): Promise<{ investors?: InvestorUser[]; error?: string }> {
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

export async function getInvestorProfileAction(userId: string): Promise<{ profile?: InvestorProfile; error?: string }> {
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
    userId: string,
    payment: InvestorPayment
): Promise<{ success?: boolean; error?: string }> {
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
    userId: string,
    paymentId: string
): Promise<{ success?: boolean; error?: string }> {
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
    userId: string,
    meta: Partial<Pick<InvestorProfile, 'investorName' | 'shareValueCOP' | 'investmentStartDate' | 'certificateNumber' | 'buyerNIT' | 'notarizedDocumentURL'>>
): Promise<{ success?: boolean; error?: string }> {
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

export async function getHubSettingsAction(): Promise<{ settings?: HubSettings; error?: string }> {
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
    phases: ProjectPhase[]
): Promise<{ success?: boolean; error?: string }> {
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
    terms: InvestmentTerm[]
): Promise<{ success?: boolean; error?: string }> {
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
    authorizedShares: number
): Promise<{ success?: boolean; error?: string }> {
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
    settings: Pick<HubSettings, 'companyName' | 'companyNIT' | 'companyTagline' | 'certificateBodyText' | 'representativeName' | 'representativeTitle' | 'representativeCC' | 'secretaryName' | 'secretaryCC'>
): Promise<{ success?: boolean; error?: string }> {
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

// ─── Investor Broadcasts ──────────────────────────────────────────────────────

export async function getBroadcastsAction(): Promise<{ broadcasts?: InvestorBroadcast[]; error?: string }> {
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
    broadcast: Omit<InvestorBroadcast, 'publishedAt'> & { publishedAt?: string }
): Promise<{ success?: boolean; error?: string }> {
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
    id: string
): Promise<{ success?: boolean; error?: string }> {
    try {
        await adminDb.collection('investorBroadcasts').doc(id).delete();
        revalidatePath('/investors');
        revalidatePath('/admin/investors');
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}
