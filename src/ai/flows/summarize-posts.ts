// SECURITY: deliberately NOT a 'use server' module: unused; was a public paid-AI endpoint.
// Do not import this file from client components.

/**
 * @fileOverview Summarizes posts from a given wall to quickly understand trending topics.
 *
 * - summarizePosts - A function to summarize posts.
 * - SummarizePostsInput - Input type for summarizePosts.
 * - SummarizePostsOutput - Output type for summarizePosts.
 */

import {ai} from '../genkit';
import {z} from 'zod';

const SummarizePostsInputSchema = z.object({
  wallName: z.string().describe('The name of the wall to summarize.'),
  posts: z.array(z.string()).describe('An array of post contents from the wall.'),
});
export type SummarizePostsInput = z.infer<typeof SummarizePostsInputSchema>;

const SummarizePostsOutputSchema = z.object({
  summary: z.string().describe('A summary of the posts from the wall.'),
});
export type SummarizePostsOutput = z.infer<typeof SummarizePostsOutputSchema>;

export async function summarizePosts(input: SummarizePostsInput): Promise<SummarizePostsOutput> {
  return summarizePostsFlow(input);
}

const summarizePostsPrompt = ai.definePrompt({
  name: 'summarizePostsPrompt',
  input: {schema: SummarizePostsInputSchema},
  output: {schema: SummarizePostsOutputSchema},
  model: 'gemini-1.5-flash',
  prompt: `You are an expert community moderator, skilled at distilling key insights from user posts.

  Summarize the following posts from the {{wallName}} wall, identifying the most talked about issues and topics.  Provide a concise summary that captures the essence of the discussion.

  Posts:
  {{#each posts}}
  - {{{this}}}
  {{/each}}
  `,
});

const summarizePostsFlow = ai.defineFlow(
  {
    name: 'summarizePostsFlow',
    inputSchema: SummarizePostsInputSchema,
    outputSchema: SummarizePostsOutputSchema,
  },
  async input => {
    const {output} = await summarizePostsPrompt(input);
    return output!;
  }
);

