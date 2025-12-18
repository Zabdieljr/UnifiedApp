

import { ai } from '../genkit';
import { z } from 'zod';


export const IdentifyPestInputSchema = z.object({
    image: z.string().optional(), // Base64 string
    description: z.string().optional(),
    additionalDetails: z.string().optional(),
});
export type IdentifyPestInput = z.infer<typeof IdentifyPestInputSchema>;

export const IdentifyPestOutputSchema = z.object({
    name: z.string(),
    scientificName: z.string().optional(),
    confidence: z.number(),
    description: z.string(),
    treatment: z.array(z.string()),
    prevention: z.array(z.string()),
    warning: z.string().optional(),
});
export type IdentifyPestOutput = z.infer<typeof IdentifyPestOutputSchema>;

export const identifyPestFlow = ai.defineFlow(
    {
        name: 'identifyPestFlow',
        inputSchema: IdentifyPestInputSchema,
        outputSchema: IdentifyPestOutputSchema,
    },
    async (input) => {
        const promptText = `
      You are an expert agricultural consultant and entomologist. Your goal is to identify a crop pest based on an image and/or a description.
      
      Input provided:
      ${input.description ? `Description: ${input.description}` : ''}
      ${input.additionalDetails ? `Additional Details: ${input.additionalDetails}` : ''}
      ${input.image ? 'An image has been provided.' : ''}

      Analyze the input and identify the pest. If you are not sure or if the input is not a pest, provide your best guess but indicate low confidence.
      
      Return a JSON object with the following fields:
      - name: Common name of the pest.
      - scientificName: Scientific name (if applicable).
      - confidence: Your confidence level (0-100).
      - description: A brief description of the pest and why you identified it as such.
      - treatment: A list of recommended organic and chemical treatments.
      - prevention: A list of preventative measures.
      - warning: Any safety warnings or urgent actions needed.
    `;

        // Construct request with multimodal input if image is present
        let prompt: any = [{ text: promptText }];

        if (input.image) {
            prompt.push({ media: { url: input.image } });
        }

        const { output } = await ai.generate({
            model: 'gemini-1.5-flash',
            prompt: prompt,
            output: {
                schema: IdentifyPestOutputSchema
            },
            config: {
                temperature: 0.4,
            }
        });

        if (!output) {
            throw new Error("Failed to generate pest identification.");
        }

        return output;
    }
);

export async function identifyPest(input: IdentifyPestInput): Promise<IdentifyPestOutput> {
    return identifyPestFlow(input);
}

