'use server';

/**
 * @fileOverview This flow allows administrators to upload a document to the knowledge base and answer customer questions.
 * @input KnowledgeBaseInput - The input schema for uploading knowledge base content.
 * @output KnowledgeBaseOutput - The output schema after processing the knowledge base content.
 * @function processKnowledgeBase - Processes the uploaded knowledge base document.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

const KnowledgeBaseInputSchema = z.object({
  documentContent: z
    .string()
    .describe(
      'The content of the document to be used as the knowledge base for the chatbot.'
    ),
});

export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;

const KnowledgeBaseOutputSchema = z.object({
  success: z.boolean().describe('Indicates whether the knowledge base upload was successful.'),
  message: z.string().describe('A message providing details about the upload process.'),
});

export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;

export async function processKnowledgeBase(idToken: string, input: KnowledgeBaseInput): Promise<KnowledgeBaseOutput> {
  const caller = await requireRole(idToken, ['Admin']);
  if ('error' in caller) throw new Error(caller.error);
  return knowledgeBaseFlow(input);
}

const knowledgeBasePrompt = ai.definePrompt({
  name: 'knowledgeBasePrompt',
  input: {schema: KnowledgeBaseInputSchema},
  output: {schema: KnowledgeBaseOutputSchema},
  prompt: `You are an AI assistant that processes knowledge base documents for an e-commerce shop.

  Assess the knowledge base document, and return a success boolean and message confirming the success or failure of processing the document.
  Document Content: {{{documentContent}}}`,
});

const knowledgeBaseFlow = ai.defineFlow(
  {
    name: 'knowledgeBaseFlow',
    inputSchema: KnowledgeBaseInputSchema,
    outputSchema: KnowledgeBaseOutputSchema,
  },
  async input => {
    try {
      const {output} = await knowledgeBasePrompt(input);
      return output!;
    } catch (error: any) {
      console.error('Error processing knowledge base:', error);
      return {
        success: false,
        message: `Knowledge base processing failed: ${error.message || 'Unknown error'}`,
      };
    }
  }
);
