'use server';

import { reEngageUserFlow } from '@/ai/flows/re-engage-user';
import { z } from 'zod';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

const formSchema = z.object({
  userName: z.string().min(1),
  userTopics: z.string().min(1),
});

export async function generateReEngagementMessageAction(idToken: string, values: z.infer<typeof formSchema>) {
  const caller = await requirePermission(idToken, 'Engagement', 'edit');
  if ('error' in caller) return { error: caller.error };
  const validatedFields = formSchema.safeParse(values);
  if (!validatedFields.success) {
    return { error: 'Invalid data provided.' };
  }

  const { userName, userTopics } = validatedFields.data;

  try {
    const result = await reEngageUserFlow({
        userName,
        userTopics,
    });
    return { message: result.message };
  } catch (error: any) {
    console.error('Error in re-engagement flow:', error);
    return { error: error.message || 'An unknown error occurred while generating the message.' };
  }
}

