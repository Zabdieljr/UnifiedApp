/**
 * @fileoverview This file initializes the Genkit AI platform and configures the plugins.
 * It exports a singleton `ai` object that can be used throughout the application
 * to define and run AI flows.
 */
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Initialize Genkit and configure the Google AI plugin.
// The API key is sourced from the `GEMINI_API_KEY` environment variable.
// Default model: the "latest Flash-Lite" alias. Aliases follow Google's current model, so
// retirements don't break the app (gemini-1.5-flash and gemini-2.5-flash were retired), and Lite
// is fast, cheap and far less often "overloaded" than Flash. Flows use it unless they pick a model.
export const DEFAULT_MODEL = googleAI.model('gemini-flash-lite-latest');

/** Models tried in order by generateWithFallback when one is busy or rate-limited (fast first). */
export const FALLBACK_MODELS = [
  googleAI.model('gemini-flash-lite-latest'),
  googleAI.model('gemini-3.5-flash-lite'),
  googleAI.model('gemini-flash-latest'),
];

/** True for errors worth retrying on another model (overloaded, rate-limited, model retired). */
export function isRetryableAiError(error: unknown): boolean {
  const m = String((error as any)?.message || error);
  return /(503|429|404)|UNAVAILABLE|high demand|overloaded|rate limit|no longer available/i.test(m);
}

/** ai.generate with automatic fallback across FALLBACK_MODELS. */
export async function generateWithFallback<T extends Parameters<typeof ai.generate>[0]>(options: T) {
  let lastError: unknown;
  for (const model of FALLBACK_MODELS) {
    try {
      return await ai.generate({ ...(options as any), model });
    } catch (error) {
      lastError = error;
      if (!isRetryableAiError(error)) throw error;
    }
  }
  throw lastError;
}

export const ai = genkit({
  plugins: [googleAI()],
  model: DEFAULT_MODEL,
});

