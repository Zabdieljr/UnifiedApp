
'use server';
/**
 * @fileOverview An AI agent that answers customer inquiries using a knowledge base.
 *
 * - answerCustomerInquiry - A function that answers customer inquiries.
 * - AnswerCustomerInquiryInput - The input type for the answerCustomerInquiry function.
 * - AnswerCustomerInquiryOutput - The return type for the answerCustomerInquiry function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';

const AnswerCustomerInquiryInputSchema = z.object({
  question: z.string().describe('The customer inquiry.'),
  knowledgeBase: z.string().describe('The knowledge base to use to answer the question.'),
});
export type AnswerCustomerInquiryInput = z.infer<typeof AnswerCustomerInquiryInputSchema>;

const AnswerCustomerInquiryOutputSchema = z.object({
  answer: z.string().describe('The answer to the customer inquiry.'),
});
export type AnswerCustomerInquiryOutput = z.infer<typeof AnswerCustomerInquiryOutputSchema>;

export async function answerCustomerInquiry(idToken: string, input: AnswerCustomerInquiryInput): Promise<AnswerCustomerInquiryOutput> {
  // SECURITY: runs a paid model; signed-in users only
  const caller = await requireUser(idToken);
  if ('error' in caller) throw new Error(caller.error);
  const limited = await checkActionLimit('ai', caller.uid);
  if (limited) throw new Error(limited);
  return answerCustomerInquiryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'answerCustomerInquiryPrompt',
  input: {schema: AnswerCustomerInquiryInputSchema},
  output: {schema: AnswerCustomerInquiryOutputSchema},
  prompt: `You are a customer service chatbot for an e-commerce shop. Use the following knowledge base to answer the customer inquiry. When you mention a product that has a link in the knowledge base, you MUST format it as a clickable Markdown link, like this: [Product Name](/products/product-id).\n\nKnowledge Base:\n{{knowledgeBase}}\n\nCustomer Inquiry:\n{{question}}`,
});

const answerCustomerInquiryFlow = ai.defineFlow(
  {
    name: 'answerCustomerInquiryFlow',
    inputSchema: AnswerCustomerInquiryInputSchema,
    outputSchema: AnswerCustomerInquiryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
