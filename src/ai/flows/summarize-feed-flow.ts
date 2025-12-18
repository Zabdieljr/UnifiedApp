
'use server';

/**
 * @fileOverview Summarizes posts from a given topic to quickly understand trending conversations.
 *
 * - summarizeFeedFlow - A function to summarize posts.
 * - SummarizeFeedInput - Input type for summarizeFeedFlow.
 * - SummarizeFeedOutput - Output type for summarizeFeedFlow.
 */

import { ai } from '../genkit';
import { z } from 'zod';

const SummarizeFeedInputSchema = z.object({
  topicId: z.string().describe('The ID of the topic to summarize. "all" for all topics.'),
  posts: z.array(z.string()).describe('An array of post contents from the feed.'),
});
export type SummarizeFeedInput = z.infer<typeof SummarizeFeedInputSchema>;

const SummarizeFeedOutputSchema = z.object({
  summary: z.string().describe('A summary of the posts from the feed.'),
});
export type SummarizeFeedOutput = z.infer<typeof SummarizeFeedOutputSchema>;

const summarizePostsPrompt = ai.definePrompt({
  name: 'summarizeFeedPrompt',
  input: { schema: SummarizeFeedInputSchema },
  output: { schema: SummarizeFeedOutputSchema },
  model: 'gemini-1.5-flash',
  prompt: `You are an expert community moderator, skilled at distilling key insights from user posts.

  Summarize the following posts, identifying the most talked about issues and topics.  Provide a concise summary that captures the essence of the discussion. If there are conflicting viewpoints, please highlight them.

  Topic ID: {{topicId}}

  Posts:
  {{#each posts}}
  - {{{this}}}
  {{/each}}
  `,
});

export const summarizeFeedFlow = ai.defineFlow(
  {
    name: 'summarizeFeedFlow',
    inputSchema: SummarizeFeedInputSchema,
    outputSchema: SummarizeFeedOutputSchema,
  },
  async (input) => {
    if (input.posts.length === 0) {
      return { summary: 'There are no posts to summarize for this topic.' };
    }
    const { output } = await summarizePostsPrompt(input);
    return output!;
  }
);

