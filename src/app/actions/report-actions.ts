'use server';

/**
 * Content Report Server Actions
 *
 * Handles user-submitted content reports for Trust & Safety.
 * Reports are stored in `/reports/{id}` collection.
 *
 * BACKWARD COMPAT: Exports `getReportsAction`, `Report`, and
 * `updateReportStatusAction(reportId, status)` for the existing
 * community/reports page (server component).
 *
 * NEW: Exports `submitReportAction` for user-submitted reports.
 */

import { adminDb, adminAuth } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';

// ============================================
// Types
// ============================================

/** Legacy Report type used by community/reports page */
export interface Report {
  id: string;
  type: string;
  reason: string;
  reporterId: string;
  reportedUserId: string;
  postId: string;
  commentId?: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt: any;
}

/** Extended report type for the new Trust & Safety system */
export interface ContentReport {
  id: string;
  reporterUid: string;
  reporterEmail: string;
  contentType: 'post' | 'comment' | 'message' | 'profile' | 'product' | 'other';
  contentId: string;
  contentOwnerId?: string;
  reason: 'spam' | 'harassment' | 'misinformation' | 'inappropriate' | 'copyright' | 'other';
  description: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  createdAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  resolution?: string;
}

// ============================================
// LEGACY ACTIONS (community/reports page)
// ============================================

/**
 * Get all reports — called from server component (no idToken needed).
 * Used by /community/reports page.
 */
export async function getReportsAction(idToken: string): Promise<{ reports?: Report[]; error?: string }> {
  const caller = await requirePermission(idToken, 'Moderation', 'view');
  if ('error' in caller) return { error: caller.error };
  try {
    const snapshot = await adminDb
      .collection('reports')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get();

    // Plain objects only: Firestore Timestamps can't be sent to the browser from a server action
    const reports = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: { seconds: data.createdAt?.seconds ?? 0 },
        ...(data.updatedAt ? { updatedAt: { seconds: data.updatedAt.seconds ?? 0 } } : {}),
      };
    }) as Report[];

    return { reports };
  } catch (error: any) {
    console.error('[getReportsAction] Error:', error);
    return { error: error.message || 'Failed to fetch reports' };
  }
}

/**
 * Create a report — called from the community ReportDialog.
 * Legacy function used by /components/community/report-dialog.tsx.
 */
export async function createReportAction(data: {
  idToken: string;
  type: 'post' | 'comment';
  contentId: string;
  postId: string;
  reportedUserId: string;
  reason: string;
  customReason?: string;
}): Promise<{ success?: boolean; error?: string }> {
  try {
    const decoded = await adminAuth.verifyIdToken(data.idToken);
    const limited = await checkActionLimit('report', decoded.uid);
    if (limited) return { error: limited };

    const report = {
      type: data.type,
      reason: data.reason === 'Other' ? data.customReason || data.reason : data.reason,
      reporterId: decoded.uid,
      reportedUserId: data.reportedUserId,
      postId: data.postId,
      contentId: data.contentId,
      status: 'new',
      createdAt: FieldValue.serverTimestamp(),
    };

    await adminDb.collection('reports').add(report);

    revalidatePath('/community/reports');
    return { success: true };
  } catch (error: any) {
    console.error('[createReportAction] Error:', error);
    return { error: error.message || 'Failed to create report' };
  }
}

/**
 * Update report status — called from client component (no idToken).
 * Used by community/reports UpdateReportStatusButton.
 *
 * Overloaded: supports both (reportId, status) and (idToken, reportId, status, resolution).
 */
export async function updateReportStatusAction(
  reportIdOrToken: string,
  statusOrReportId: string,
  resolutionOrStatus?: string,
  resolution?: string
): Promise<{ success?: boolean; error?: string }> {
  try {
    // Detect calling convention:
    // Legacy: (reportId, status) — 2 args
    // New:    (idToken, reportId, status, resolution?) — 3-4 args
    let reportId: string;
    let status: string;
    let resolveText: string | undefined;

    if (resolutionOrStatus && (resolutionOrStatus === 'pending' || resolutionOrStatus === 'reviewing' ||
      resolutionOrStatus === 'resolved' || resolutionOrStatus === 'dismissed' ||
      resolutionOrStatus === 'new' || resolutionOrStatus === 'reviewed')) {
      // New calling convention: (idToken, reportId, status, resolution?)
      // Verify the token
      await adminAuth.verifyIdToken(reportIdOrToken);
      reportId = statusOrReportId;
      status = resolutionOrStatus;
      resolveText = resolution;
    } else {
      // Legacy calling convention: (reportId, status)
      reportId = reportIdOrToken;
      status = statusOrReportId;
      resolveText = resolutionOrStatus;
    }

    const updateData: Record<string, any> = {
      status,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (resolveText) {
      updateData.resolution = resolveText;
      updateData.reviewedAt = FieldValue.serverTimestamp();
    }

    await adminDb.doc(`reports/${reportId}`).update(updateData);

    revalidatePath('/community/reports');
    return { success: true };
  } catch (error: any) {
    console.error('[updateReportStatusAction] Error:', error);
    return { error: error.message || 'Failed to update report' };
  }
}

// ============================================
// NEW ACTIONS (Trust & Safety system)
// ============================================

/**
 * Submit a content report — called from client with idToken.
 */
export async function submitReportAction(
  idToken: string,
  data: {
    contentType: ContentReport['contentType'];
    contentId: string;
    contentOwnerId?: string;
    reason: ContentReport['reason'];
    description: string;
  }
) {
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const limited = await checkActionLimit('report', decoded.uid);
    if (limited) return { error: limited };
    const headerStore = await headers();

    const report = {
      // Fields for new system
      reporterUid: decoded.uid,
      reporterEmail: decoded.email || '',
      contentType: data.contentType,
      contentId: data.contentId,
      contentOwnerId: data.contentOwnerId || null,
      description: data.description,
      status: 'pending',
      // Fields for legacy compatibility
      type: data.contentType,
      reason: data.reason,
      reporterId: decoded.uid,
      reportedUserId: data.contentOwnerId || '',
      postId: data.contentId,
      // Timestamps
      createdAt: FieldValue.serverTimestamp(),
      // Audit metadata
      metadata: {
        ip: headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
        userAgent: headerStore.get('user-agent') || 'unknown',
      },
    };

    const docRef = await adminDb.collection('reports').add(report);

    return { success: true, reportId: docRef.id };
  } catch (error: any) {
    console.error('[submitReportAction] Error:', error);
    return { error: error.message || 'Failed to submit report' };
  }
}

/**
 * Get pending reports — admin only, called from client with idToken.
 */
export async function getPendingReportsAction(idToken: string) {
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const claims = decoded as any;
    const isAdmin = claims.isAdmin === true || claims.role === 'Admin';
    if (!isAdmin) {
      const userDoc = await adminDb.doc(`users/${decoded.uid}`).get();
      if (!userDoc.exists || userDoc.data()?.role !== 'Admin') {
        return { error: 'Unauthorized' };
      }
    }

    const snapshot = await adminDb
      .collection('reports')
      .where('status', 'in', ['pending', 'reviewing', 'new'])
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    const reports = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date(),
    })) as ContentReport[];

    return { reports };
  } catch (error: any) {
    console.error('[getPendingReportsAction] Error:', error);
    return { error: error.message || 'Failed to fetch reports' };
  }
}
