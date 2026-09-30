
'use server';

import { summarizeFeedFlow } from '@/ai/flows/summarize-feed-flow';
import admin, { isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import type { Query } from 'firebase-admin/firestore';
import { z } from 'zod';
import { Post } from '@/components/community/post-card';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';

const SummaryFormSchema = z.object({
  topicId: z.string().default('all'),
});

export type FormState = {
  message: string;
  summary?: string;
  fields?: {
    topicId: string;
  };
  issues?: string[];
};

async function getPostsForTopic(topicId: string): Promise<Post[]> {
  if (!isFirebaseAdminInitialized) {
    throw new Error('Firebase not initialized.');
  }
  const db = admin.firestore();
  let query: Query = db.collection('posts');

  if (topicId !== 'all') {
    // This query finds posts where the topicId is in the hierarchical path.
    query = query.where('topicPath', 'array-contains', topicId);
  }

  // Firestore doesn't allow ordering by a different field than the array-contains query.
  // We'll fetch and sort in memory. For large datasets, a more complex solution would be needed.
  const snapshot = await query.limit(50).get();

  if (snapshot.empty) {
    return [];
  }

  const posts = snapshot.docs.filter(doc => doc.get('hidden') !== true).map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as Post[];

  // Sort by creation date descending
  return posts.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);
}

export async function getSummaryAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const caller = await requirePermission(formData.get('idToken') as string, 'AI', 'view');
  if ('error' in caller) return { message: caller.error };
  const limited = await checkActionLimit('ai', caller.uid);
  if (limited) return { message: limited };
  const validatedFields = SummaryFormSchema.safeParse({
    topicId: formData.get('topicId'),
  });

  const fields = {
    topicId: formData.get('topicId')?.toString() ?? 'all',
  };

  if (!validatedFields.success) {
    const issues = validatedFields.error.flatten().fieldErrors;
    return {
      message: 'Error: Please check the fields.',
      issues: Object.values(issues).flat(),
      fields,
    };
  }
  
  const { topicId } = validatedFields.data;

  try {
    const posts = await getPostsForTopic(topicId);
    
    if (posts.length === 0) {
      return {
        message: 'Success!',
        summary: 'There are no posts in this topic to summarize.',
      };
    }
    
    const postContents = posts.map(p => p.content || '').filter(Boolean);
    const result = await summarizeFeedFlow({
      topicId: topicId,
      posts: postContents,
    });
    
    return {
      message: 'Success!',
      summary: result.summary,
    };

  } catch (error) {
    console.error('AI Summary Error:', error);
    return {
      message: `Error: ${
        error instanceof Error ? error.message : 'An unknown error occurred while generating the summary.'
      }`,
      fields,
    };
  }
}

