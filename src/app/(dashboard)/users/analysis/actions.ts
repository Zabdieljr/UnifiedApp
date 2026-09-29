
'use server';

import { adminDb } from "@/lib/firebase/admin-app";
import { analyzeUserActivityFlow, updateUserWithAnalysis, AnalyzeUserActivityInput } from "@/ai/flows/analyze-user-activity";
import { revalidatePath } from "next/cache";
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export async function analyzeUserActivityAction(idToken: string, userId: string) {
  const caller = await requirePermission(idToken, 'UserAnalysis', 'view');
  if ('error' in caller) return { error: caller.error };
  if (!userId) {
    return { error: 'User ID must be provided.' };
  }

  try {
    const userDocRef = adminDb.collection('users').doc(userId);
    const userDoc = await userDocRef.get();

    if (!userDoc.exists) {
      return { error: `User with ID "${userId}" not found.` };
    }
    const userData = userDoc.data();
    const userRole = userData?.role || 'Unknown';

    // Fetch the last 30 days of activity
    const activitySnapshot = await userDocRef
        .collection('activityLog')
        .orderBy('timestamp', 'desc')
        .limit(100) // Limit to the last 100 activities for performance
        .get();

    const activityLog = activitySnapshot.docs.map(doc => doc.data()) as AnalyzeUserActivityInput['activityLog'];

    // Call the Genkit flow
    const analysis = await analyzeUserActivityFlow({
      userId,
      userRole,
      activityLog,
    });

    // Update the user's tags and role suggestion in Firestore
    await updateUserWithAnalysis(userId, analysis);

    revalidatePath('/users');
    revalidatePath(`/users/analysis`);

    return { analysis };
  } catch (error: any) {
    console.error("Error during user activity analysis:", error);
    return { error: error.message || 'An unknown error occurred during analysis.' };
  }
}

