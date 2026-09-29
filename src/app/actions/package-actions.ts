'use server';

import { adminDb } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
    UserPackage,
    ConsultationPackageTier,
    CONSULTATION_PACKAGES,
    getPackageById,
    PackageSessionUsage
} from '@/types/consultation-packages';
import { createNotificationAction } from '@/lib/notifications/create-notification';
import { addDays } from 'date-fns';
import { requireUser } from '@/lib/security/require-auth';

/**
 * Get all available packages
 */
export async function getAvailablePackagesAction(): Promise<ConsultationPackageTier[]> {
    return CONSULTATION_PACKAGES;
}

/**
 * Get user's purchased packages
 */
export async function getUserPackagesAction(
    idToken: string
): Promise<{ packages: UserPackage[]; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { packages: [], error: caller.error };
    return fetchUserPackages(caller.uid);
}

async function fetchUserPackages(
    userId: string
): Promise<{ packages: UserPackage[]; error?: string }> {
    try {
        if (!userId) {
            return { packages: [], error: 'User ID required' };
        }

        const snapshot = await adminDb.collection('user_packages')
            .where('userId', '==', userId)
            .orderBy('purchasedAt', 'desc')
            .get();

        const packages = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                userId: data.userId,
                packageTierId: data.packageTierId,
                packageName: data.packageName,
                totalSessions: data.totalSessions,
                remainingSessions: data.remainingSessions,
                durationMinutes: data.durationMinutes,
                purchasedAt: data.purchasedAt?.toDate() || new Date(),
                expiresAt: data.expiresAt?.toDate() || new Date(),
                status: data.status,
                sessionsUsed: data.sessionsUsed || [],
                creditsPaid: data.creditsPaid,
            } as UserPackage;
        });

        // Update expired packages
        const now = new Date();
        for (const pkg of packages) {
            if (pkg.status === 'active' && pkg.expiresAt < now) {
                await adminDb.collection('user_packages').doc(pkg.id).update({
                    status: 'expired'
                });
                pkg.status = 'expired';
            }
        }

        return { packages };
    } catch (error: any) {
        console.error('[getUserPackages] Error:', error);
        return { packages: [], error: error.message };
    }
}

/**
 * Get user's active packages that can be used for booking
 */
export async function getActivePackagesAction(
    idToken: string
): Promise<{ packages: UserPackage[]; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { packages: [], error: caller.error };
    return fetchActivePackages(caller.uid);
}

async function fetchActivePackages(
    userId: string
): Promise<{ packages: UserPackage[]; error?: string }> {
    try {
        const result = await fetchUserPackages(userId);
        if (result.error) return result;

        const activePackages = result.packages.filter(
            pkg => pkg.status === 'active' && pkg.remainingSessions > 0
        );

        return { packages: activePackages };
    } catch (error: any) {
        console.error('[getActivePackages] Error:', error);
        return { packages: [], error: error.message };
    }
}

/**
 * Purchase a consultation package
 */
export async function purchasePackageAction(
    idToken: string,
    userName: string,
    packageId: string
): Promise<{ success: boolean; packageDocId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const packageTier = getPackageById(packageId);
        if (!packageTier) {
            return { success: false, error: 'Package not found' };
        }

        // Get user's current credits
        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const userData = userDoc.data()!;
        const currentCredits = userData.credits || 0;

        if (currentCredits < packageTier.creditsCost) {
            return {
                success: false,
                error: `Insufficient credits. You need ${packageTier.creditsCost} credits but have ${currentCredits}.`
            };
        }

        // Calculate expiration date
        const purchasedAt = new Date();
        const expiresAt = addDays(purchasedAt, packageTier.expirationDays || 90);

        // Create package record and deduct credits in transaction
        const packageDocRef = adminDb.collection('user_packages').doc();

        await adminDb.runTransaction(async (t) => {
            // Deduct credits
            t.update(userRef, {
                credits: FieldValue.increment(-packageTier.creditsCost)
            });

            // Create package record
            t.set(packageDocRef, {
                userId,
                packageTierId: packageTier.id,
                packageName: packageTier.name,
                totalSessions: packageTier.sessionsCount,
                remainingSessions: packageTier.sessionsCount,
                durationMinutes: packageTier.durationMinutes,
                purchasedAt: Timestamp.fromDate(purchasedAt),
                expiresAt: Timestamp.fromDate(expiresAt),
                status: 'active',
                sessionsUsed: [],
                creditsPaid: packageTier.creditsCost,
            });
        });

        // Send notification
        createNotificationAction({
            userId,
            type: 'credit_earned',
            priority: 'medium',
            title: 'Package Purchased! 🎉',
            message: `You bought the ${packageTier.name} with ${packageTier.sessionsCount} sessions. ${packageTier.creditsCost} credits deducted.`,
            actionUrl: '/video-consultations/packages',
        }).catch(console.error);

        revalidatePath('/video-consultations');
        return { success: true, packageDocId: packageDocRef.id };

    } catch (error: any) {
        console.error('[purchasePackage] Error:', error);
        return { success: false, error: error.message || 'Failed to purchase package' };
    }
}

/**
 * Use a session from a package for a consultation
 */
export async function usePackageSessionAction(
    idToken: string,
    packageId: string,
    consultationId: string,
    expertId: string,
    expertName: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };

    try {
        const packageRef = adminDb.collection('user_packages').doc(packageId);
        const packageDoc = await packageRef.get();

        if (!packageDoc.exists) {
            return { success: false, error: 'Package not found' };
        }

        const packageData = packageDoc.data()!;

        // SECURITY: only the package owner (or an Admin) can spend its sessions
        if (packageData.userId !== caller.uid && caller.role !== 'Admin') {
            return { success: false, error: 'Permission denied.' };
        }

        if (packageData.status !== 'active') {
            return { success: false, error: 'Package is not active' };
        }

        if (packageData.remainingSessions <= 0) {
            return { success: false, error: 'No sessions remaining in package' };
        }

        const expiresAt = packageData.expiresAt?.toDate();
        if (expiresAt && expiresAt < new Date()) {
            await packageRef.update({ status: 'expired' });
            return { success: false, error: 'Package has expired' };
        }

        const sessionUsage: PackageSessionUsage = {
            consultationId,
            usedAt: new Date(),
            expertId,
            expertName,
        };

        const newRemaining = packageData.remainingSessions - 1;

        await packageRef.update({
            remainingSessions: FieldValue.increment(-1),
            sessionsUsed: FieldValue.arrayUnion(sessionUsage),
            status: newRemaining === 0 ? 'exhausted' : 'active',
        });

        return { success: true };

    } catch (error: any) {
        console.error('[usePackageSession] Error:', error);
        return { success: false, error: error.message || 'Failed to use package session' };
    }
}

/**
 * Check if user can use a package for a specific duration
 */
export async function canUsePackageAction(
    idToken: string,
    durationMinutes: number
): Promise<{ canUse: boolean; matchingPackages: UserPackage[] }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { canUse: false, matchingPackages: [] };
    const userId = caller.uid;
    try {
        const result = await fetchActivePackages(userId);
        if (result.error) return { canUse: false, matchingPackages: [] };

        // Find packages that match or exceed the requested duration
        const matchingPackages = result.packages.filter(
            pkg => pkg.durationMinutes >= durationMinutes && pkg.remainingSessions > 0
        );

        return {
            canUse: matchingPackages.length > 0,
            matchingPackages,
        };

    } catch (error) {
        console.error('[canUsePackage] Error:', error);
        return { canUse: false, matchingPackages: [] };
    }
}

/**
 * Get package usage statistics for a user
 */
export async function getPackageStatsAction(
    idToken: string
): Promise<{
    totalPackagesPurchased: number;
    totalSessionsUsed: number;
    totalSessionsRemaining: number;
    totalCreditsSaved: number;
}> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { totalPackagesPurchased: 0, totalSessionsUsed: 0, totalSessionsRemaining: 0, totalCreditsSaved: 0 };
    const userId = caller.uid;
    try {
        const result = await fetchUserPackages(userId);

        let totalPackagesPurchased = 0;
        let totalSessionsUsed = 0;
        let totalSessionsRemaining = 0;
        let totalCreditsSaved = 0;

        for (const pkg of result.packages) {
            totalPackagesPurchased++;
            totalSessionsUsed += pkg.sessionsUsed.length;

            if (pkg.status === 'active') {
                totalSessionsRemaining += pkg.remainingSessions;
            }

            // Calculate savings (individual cost - package cost)
            const packageTier = getPackageById(pkg.packageTierId);
            if (packageTier) {
                const creditPerMinute = 2;
                const individualCost = pkg.totalSessions * pkg.durationMinutes * creditPerMinute;
                totalCreditsSaved += (individualCost - pkg.creditsPaid);
            }
        }

        return {
            totalPackagesPurchased,
            totalSessionsUsed,
            totalSessionsRemaining,
            totalCreditsSaved,
        };

    } catch (error) {
        console.error('[getPackageStats] Error:', error);
        return {
            totalPackagesPurchased: 0,
            totalSessionsUsed: 0,
            totalSessionsRemaining: 0,
            totalCreditsSaved: 0,
        };
    }
}
