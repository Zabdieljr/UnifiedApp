// SECURITY: deliberately NOT a 'use server' module: only the User Analysis server action calls it (it writes user data).
// Do not import this file from client components.

/**
 * @fileOverview AI flow for analyzing user activity to classify behavior and suggest roles.
 * 
 * - analyzeUserActivity - A function that handles the user activity analysis.
 * - AnalyzeUserActivityInput - The input type for the analysis function.
 * - AnalyzeUserActivityOutput - The return type for the analysis function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { adminDb } from '@/lib/firebase/admin-app';
import { googleAI } from '@genkit-ai/google-genai';

const ActivityLogEntrySchema = z.object({
  eventType: z.string(),
  timestamp: z.object({
    _seconds: z.number(),
    _nanoseconds: z.number(),
  }),
  details: z.object({
    topicId: z.string().optional(),
  }).optional(),
});

const AnalyzeUserActivityInputSchema = z.object({
  userId: z.string(),
  userRole: z.string(),
  activityLog: z.array(ActivityLogEntrySchema),
});
export type AnalyzeUserActivityInput = z.infer<typeof AnalyzeUserActivityInputSchema>;

const AnalyzeUserActivityOutputSchema = z.object({
  classification: z.enum(['Power User', 'Normal User', 'At-Risk']),
  justification: z.string().describe('A brief justification for the classification.'),
  suggestedRole: z.enum(['Member', 'Advisor', 'Sponsor', 'Moderator']).optional().describe('A suggested role for a pending user.'),
  suggestionReason: z.string().optional().describe('A brief reason for the role suggestion.'),
  primaryInterest: z.string().optional().describe('The topic ID the user interacts with most.'),
});
export type AnalyzeUserActivityOutput = z.infer<typeof AnalyzeUserActivityOutputSchema>;

const analysisPrompt = ai.definePrompt({
  name: 'analyzeUserActivityPrompt',
  input: { schema: AnalyzeUserActivityInputSchema },
  output: { schema: AnalyzeUserActivityOutputSchema },
  model: 'gemini-1.5-flash',
  prompt: `You are a user behavior analyst for an agricultural community platform. You will perform three tasks.
  
  TASK 1: CLASSIFY USER BEHAVIOR
  Analyze a user's activity over the past 30 days and classify them.
  - 'Power User': Very active, posts frequently, engages with others.
  - 'Normal User': Logs in and participates occasionally.
  - 'At-Risk': Has shown a significant decline in activity or has been inactive.

  User's Current Role: {{userRole}}
  
  Activity Log (most recent first):
  {{#each activityLog}}
  - Event: {{eventType}}, Topic: {{details.topicId}}, Time: {{timestamp._seconds}}
  {{/each}}
  
  Based on the frequency and recency of logins and posts, classify this user and provide a short justification.
  
  TASK 2: SUGGEST ROLE (if pending)
  If the user's current role is 'pending', suggest a primary role. 
  - If they view CRM pages or look at advisor lists, suggest 'Advisor'.
  - If they view sponsor pages, suggest 'Sponsor'.
  - If they mostly post and comment, suggest 'Moderator'.
  - Otherwise, default to 'Member'.
  Provide a one-sentence reason for your role suggestion. If the user's role is not 'pending', do not suggest a role.
  
  TASK 3: DETERMINE PRIMARY INTEREST
  Based on the 'Topic' in the activity log, determine which topic ID the user interacts with the most. Return only that single topic ID for the 'primaryInterest' field. If there's not enough data, leave it blank.
  `,
});

export const analyzeUserActivityFlow = ai.defineFlow(
  {
    name: 'analyzeUserActivityFlow',
    inputSchema: AnalyzeUserActivityInputSchema,
    outputSchema: AnalyzeUserActivityOutputSchema,
  },
  async (input) => {
    if (input.activityLog.length === 0) {
      return {
        classification: 'At-Risk',
        justification: 'User has no recorded activity in the last 30 days.',
        suggestedRole: 'Member',
        suggestionReason: 'No activity to suggest a different role.',
        primaryInterest: '',
      } as AnalyzeUserActivityOutput;
    }

    const { output } = await analysisPrompt(input);
    return output! as AnalyzeUserActivityOutput;
  }
);

export async function updateUserWithAnalysis(userId: string, analysis: AnalyzeUserActivityOutput) {
    if (!userId) {
        throw new Error("User ID is required to update tags.");
    }

    const userRef = adminDb.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User not found in Firestore.");
    }
    
    const existingTags = userDoc.data()?.tags || [];
    const behaviorTags = ['Power User', 'Normal User', 'At-Risk'];
    
    // Remove any existing behavior tags
    const filteredTags = existingTags.filter((tag: string) => !behaviorTags.includes(tag));
    
    // Add the new classification tag
    const newTags = [...filteredTags, analysis.classification];

    const dataToUpdate: Record<string, any> = { tags: newTags };

    if (analysis.suggestedRole) {
        dataToUpdate.suggestedRole = analysis.suggestedRole;
        dataToUpdate.suggestionReason = analysis.suggestionReason;
    }
    
    if (analysis.primaryInterest) {
        dataToUpdate.primaryInterest = analysis.primaryInterest;
    }


    await userRef.update(dataToUpdate);

    return { success: true, updatedData: dataToUpdate };
}

