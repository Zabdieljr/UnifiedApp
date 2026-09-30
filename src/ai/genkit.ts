/**
 * @fileoverview This file initializes the Genkit AI platform and configures the plugins.
 * It exports a singleton `ai` object that can be used throughout the application
 * to define and run AI flows.
 */
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Initialize Genkit and configure the Google AI plugin.
// The API key is sourced from the `GEMINI_API_KEY` environment variable.
// Default model: the "latest Flash" alias, so Google's model retirements don't break the app
// (gemini-1.5-flash and gemini-2.5-flash were retired). Flows use it unless they pick a model.
export const DEFAULT_MODEL = googleAI.model('gemini-flash-latest');

export const ai = genkit({
  plugins: [googleAI()],
  model: DEFAULT_MODEL,
});

