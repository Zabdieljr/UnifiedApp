
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { adminDb } from '@/lib/firebase/admin-app';
import type { Query } from 'firebase-admin/firestore';

const ReEngageUserInputSchema = z.object({
  userName: z.string().describe("The name of the user to re-engage."),
  userTopics: z.string().describe("A comma-separated list of topics the user is interested in, e.g., 'Coffee, Pest Control'."),
});

const ReEngageUserOutputSchema = z.object({
  message: z.string().describe("The personalized re-engagement message to send to the user."),
});

// Tool: Get Popular Posts
const getPopularPosts = ai.defineTool(
  {
    name: 'getPopularPosts',
    description: 'Retrieves a list of recent and popular posts from the community feed, optionally filtered by topics.',
    inputSchema: z.object({
      topics: z.array(z.string()).describe("An array of topic IDs to filter posts by."),
    }),
    outputSchema: z.array(
      z.object({
        content: z.string(),
        authorName: z.string(),
        likes: z.number(),
      })
    ),
  },
  async (input) => {
    let query: Query = adminDb.collection('posts');
    
    // If topics are provided, use a 'where-in' query for efficiency.
    // Firestore allows 'array-contains-any' for filtering documents where an array field contains any of the provided values.
    if (input.topics && input.topics.length > 0) {
      query = query.where('topicPath', 'array-contains-any', input.topics);
    }
    
    const snapshot = await query.orderBy('createdAt', 'desc').limit(20).get();
    
    let posts = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            content: data.content,
            authorName: data.authorName,
            likes: (data.likedBy || []).length,
        };
    });

    // Sort by likes descending to find the most popular
    return posts.sort((a, b) => b.likes - a.likes).slice(0, 3);
  }
);


const reEngagementPrompt = ai.definePrompt({
  name: 'reEngagementPrompt',
  input: { schema: ReEngageUserInputSchema },
  output: { schema: ReEngageUserOutputSchema },
  tools: [getPopularPosts],
  prompt: `You are an expert community manager. Your goal is to re-engage a user named {{userName}}.

The user is interested in the following topics: {{userTopics}}.

1. Use the 'getPopularPosts' tool to find 1-2 recent, popular posts related to the user's topics of interest.
2. Draft a friendly, concise, and personalized notification message for {{userName}}.
3. In the message, mention a specific, interesting post you found and encourage them to join the conversation.
4. Keep the tone encouraging and not pushy. Start with "Hi {{userName}}!".`,
});

export const reEngageUserFlow = ai.defineFlow(
  {
    name: 'reEngageUserFlow',
    inputSchema: ReEngageUserInputSchema,
    outputSchema: ReEngageUserOutputSchema,
  },
  async (input) => {
    const { output } = await reEngagementPrompt(input);
    return output!;
  }
);

