
"use server";

import { aiChatFarmingAdvice } from "@/ai/flows/ai-chat-farming-advice";
import { z } from "zod";
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';

const AiChatFarmingAdviceInputSchema = z.object({
  region: z.string().min(3, { message: "Region must be at least 3 characters." }),
  cropType: z.string().min(3, { message: "Crop type must be at least 3 characters." }),
  query: z.string().min(10, { message: "Query must be at least 10 characters." }),
});

export type FormState = {
  message: string;
  advice?: string;
  fields?: {
    region: string;
    cropType: string;
    query: string;
  };
  issues?: string[];
};

export async function getAdviceAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const caller = await requirePermission(formData.get('idToken') as string, 'AI', 'view');
  if ('error' in caller) return { message: caller.error };
  const limited = await checkActionLimit('ai', caller.uid);
  if (limited) return { message: limited };
  const validatedFields = AiChatFarmingAdviceInputSchema.safeParse({
    region: formData.get("region"),
    cropType: formData.get("cropType"),
    query: formData.get("query"),
  });

  const fields = {
    region: formData.get("region")?.toString() ?? "",
    cropType: formData.get("cropType")?.toString() ?? "",
    query: formData.get("query")?.toString() ?? "",
  };

  if (!validatedFields.success) {
    const issues = validatedFields.error.flatten().fieldErrors;
    return {
      message: "Error: Please check the fields.",
      issues: Object.values(issues).flat(),
      fields,
    };
  }

  try {
    const result = await aiChatFarmingAdvice(validatedFields.data);
    return {
      message: "Success!",
      advice: result.advice,
    };
  } catch (error) {
    console.error("AI Advice Error:", error);
    return {
      message: `Error: ${
        error instanceof Error ? error.message : "An unknown error occurred while getting advice."
      }`,
      fields,
    };
  }
}

