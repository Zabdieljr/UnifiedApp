
// Server-side AI flow for detecting security threats
// Note: Cannot use 'use server' because this file exports Zod schemas

/**
 * @fileOverview AI flow for detecting potential security threats based on user login activity.
 *
 * - detectSecurityThreatsFlow - The main Genkit flow for analysis.
 * - writeSecurityLog - A function to write analysis results to Firestore.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import admin, { adminDb } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { googleAI } from '@genkit-ai/google-genai';

const ActivityLogEntrySchema = z.object({
  eventType: z.string(),
  timestamp: z.object({ _seconds: z.number(), _nanoseconds: z.number() }),
});

export const DetectThreatsInputSchema = z.object({
  userId: z.string(),
  activityLog: z.array(ActivityLogEntrySchema),
});
export type DetectThreatsInput = z.infer<typeof DetectThreatsInputSchema>;


const DetectThreatsOutputSchema = z.object({
  isThreat: z.boolean().describe('Whether a potential security threat is detected.'),
  threatType: z.enum(['None', 'Excessive Logins', 'Unusual Time', 'Other']).describe('The type of threat detected.'),
  justification: z.string().describe('A brief justification for the threat assessment.'),
  recommendedAction: z.enum(['None', 'Monitor User', 'Temporarily Lock Account', 'Force Password Reset']).describe('A recommended action for an administrator.'),
});
export type DetectThreatsOutput = z.infer<typeof DetectThreatsOutputSchema>;

const analysisPrompt = ai.definePrompt({
  name: 'detectSecurityThreatsPrompt',
  input: { schema: DetectThreatsInputSchema },
  output: { schema: DetectThreatsOutputSchema },
  model: 'gemini-1.5-flash',
  prompt: `You are a security analyst for an online platform. Your task is to analyze a user's recent login activity to detect potential security threats.

  Analyze the following login events for User ID: {{userId}}
  - Look for an unusually high number of logins in a short period (e.g., more than 5 logins within an hour).
  - Look for logins at odd hours (e.g., between 1 AM and 5 AM local time), assuming a standard 9-5 user.

  Activity Log (most recent first):
  {{#each activityLog}}
  - Event: {{eventType}}, Timestamp (seconds): {{timestamp._seconds}}
  {{/each}}

  Based on the activity, determine if there is a threat.
  - If a threat is detected, set 'isThreat' to true, specify the 'threatType', provide a 'justification', and suggest a 'recommendedAction'.
  - If no threat is found, set 'isThreat' to false and all other fields to 'None'.`,
});

export const detectSecurityThreatsFlow = ai.defineFlow(
  {
    name: 'detectSecurityThreatsFlow',
    inputSchema: DetectThreatsInputSchema,
    outputSchema: DetectThreatsOutputSchema,
  },
  async (input) => {
    const loginActivities = input.activityLog.filter(log => log.eventType === 'login');
    if (loginActivities.length < 2) {
      return {
        isThreat: false,
        threatType: 'None',
        justification: 'Not enough login data to perform an analysis.',
        recommendedAction: 'None',
      } as DetectThreatsOutput;
    }

    // Pass only login activities to the prompt
    const { output } = await analysisPrompt({ ...input, activityLog: loginActivities });
    return output as DetectThreatsOutput;
  }
);

export async function writeSecurityLog(userId: string, analysis: DetectThreatsOutput) {
  if (!userId) {
    throw new Error("User ID is required to write a security log.");
  }
  if (!analysis.isThreat) {
    return { success: true, message: "No threat detected, no log written." };
  }

  const logEntry = {
    analysis,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    status: 'new', // 'new', 'reviewed', 'resolved'
  };
  await adminDb.collection('users').doc(userId).collection('securityLog').add(logEntry);

  // Optionally update a flag on the main user document
  await adminDb.collection('users').doc(userId).update({
    securityFlag: true
  });

  revalidatePath(`/users/security`);
  return { success: true, logEntry };
}

