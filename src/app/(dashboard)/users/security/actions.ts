
'use server';

import { adminDb } from "@/lib/firebase/admin-app";
import { detectSecurityThreatsFlow, writeSecurityLog } from "@/ai/flows/detect-security-threats";
import type { DetectThreatsInput } from "@/ai/flows/detect-security-threats";
import { revalidatePath } from "next/cache";
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export async function analyzeSecurityAction(idToken: string, userId: string) {
  const caller = await requirePermission(idToken, 'SecurityCenter', 'view');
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

    // Fetch the last 30 days of activity
    const activitySnapshot = await userDocRef
      .collection('activityLog')
      .orderBy('timestamp', 'desc')
      .limit(100)
      .get();

    // Correctly cast the data to the expected type.
    const activityLog = activitySnapshot.docs.map(doc => doc.data()) as DetectThreatsInput['activityLog'];

    // Call the Genkit flow
    const analysis = await detectSecurityThreatsFlow({
      userId,
      activityLog,
    });

    // Write a log entry to Firestore IF a threat is detected
    await writeSecurityLog(userId, analysis);

    revalidatePath('/users');
    revalidatePath(`/users/security`);

    return { analysis };
  } catch (error: any) {
    console.error("Error during user security analysis:", error);
    return { error: error.message || 'An unknown error occurred during analysis.' };
  }
}

