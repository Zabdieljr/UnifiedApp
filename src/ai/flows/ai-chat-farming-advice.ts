// SECURITY: deliberately NOT a 'use server' module: only the AI Consultant server action calls it.
// Do not import this file from client components.

/**
 * @fileOverview AI chatbot providing farming advice based on region and crop types.
 *
 * - aiChatFarmingAdvice - A function that handles the AI chat for farming advice.
 * - AiChatFarmingAdviceInput - The input type for the aiChatFarmingAdvice function.
 * - AiChatFarmingAdviceOutput - The return type for the aiChatFarmingAdvice function.
 */

import {ai} from '../genkit';
import { googleAI } from '@genkit-ai/google-genai';
import {z} from 'zod';

const AiChatFarmingAdviceInputSchema = z.object({
  region: z.string().describe('The region where the farming is taking place.'),
  cropType: z.string().describe('The type of crop being farmed.'),
  query: z.string().describe('The user query about crop management, pest control, and sustainable practices.'),
});
export type AiChatFarmingAdviceInput = z.infer<typeof AiChatFarmingAdviceInputSchema>;

const AiChatFarmingAdviceOutputSchema = z.object({
  advice: z.string().describe('Personalized advice on crop management, pest control, and sustainable practices.'),
});
export type AiChatFarmingAdviceOutput = z.infer<typeof AiChatFarmingAdviceOutputSchema>;

export async function aiChatFarmingAdvice(input: AiChatFarmingAdviceInput): Promise<AiChatFarmingAdviceOutput> {
  return aiChatFarmingAdviceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiChatFarmingAdvicePrompt',
  input: {schema: AiChatFarmingAdviceInputSchema},
  output: {schema: AiChatFarmingAdviceOutputSchema},
  model: 'gemini-1.5-flash',
  prompt: `You are an expert agricultural consultant providing advice to farmers.

You will provide personalized advice on crop management, pest control, and sustainable practices based on the farmer's region and crop type.

Region: {{{region}}}
Crop Type: {{{cropType}}}

Farmer Query: {{{query}}}

Advice:`,
});

const aiChatFarmingAdviceFlow = ai.defineFlow(
  {
    name: 'aiChatFarmingAdviceFlow',
    inputSchema: AiChatFarmingAdviceInputSchema,
    outputSchema: AiChatFarmingAdviceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

