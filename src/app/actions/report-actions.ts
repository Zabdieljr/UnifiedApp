
'use server';

import admin, { adminDb } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { adminAuth } from '@/lib/firebase/admin-app';
import { z } from 'zod';


export interface Report {
  id: string;
  type: 'post' | 'comment';
  contentId: string;
  postId: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  customReason?: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt: { seconds: number; nanoseconds: number };
}

export async function getReportsAction(): Promise<{ reports?: Report[]; error?: string }> {
  try {
    const reportsSnapshot = await adminDb.collection('reports').orderBy('createdAt', 'desc').get();
    if (reportsSnapshot.empty) {
      return { reports: [] };
    }
    const reports: Report[] = reportsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Report));
    return { reports };
  } catch (error: any) {
    console.error('Error fetching reports:', error);
    return { error: `Failed to fetch reports: ${error.message}` };
  }
}

export async function updateReportStatusAction(
  reportId: string,
  status: 'new' | 'reviewed' | 'resolved'
): Promise<{ success?: boolean; error?: string }> {
  if (!reportId || !status) {
    return { error: 'Report ID and status are required.' };
  }
  try {
    await adminDb.collection('reports').doc(reportId).update({ status });
    revalidatePath('/community/reports');
    return { success: true };
  } catch (error: any) {
    console.error(`Error updating report status for ${reportId}:`, error);
    return { error: 'Failed to update report status.' };
  }
}

const reportSchema = z.object({
  idToken: z.string(),
  type: z.enum(['post', 'comment']),
  contentId: z.string(),
  postId: z.string(),
  reportedUserId: z.string(),
  reason: z.string(),
  customReason: z.string().optional(),
});

export async function createReportAction(values: z.infer<typeof reportSchema>) {
    const validatedFields = reportSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: 'Invalid report data provided.' };
    }

    const { idToken, ...reportData } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const reporterId = decodedToken.uid;
        
        const newReport = {
            ...reportData,
            reporterId,
            status: 'new' as const,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await adminDb.collection('reports').add(newReport);
        revalidatePath('/community/reports');
        return { success: true };
    } catch (error: any) {
        console.error('Error creating report:', error);
        return { error: 'Failed to submit report.' };
    }
}

