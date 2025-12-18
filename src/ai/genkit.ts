/**
 * @fileoverview This file initializes the Genkit AI platform and configures the plugins.
 * It exports a singleton `ai` object that can be used throughout the application
 * to define and run AI flows.
 */
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Initialize Genkit and configure the Google AI plugin.
// The API key is sourced from the `GEMINI_API_KEY` environment variable.
export const ai = genkit({
  plugins: [googleAI()],
});

