// Shared setup for the security-rules tests (run with `npm run test:rules`).
// Uses a "demo-" project id, so the emulators never touch a real Firebase project.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';

export const PROJECT_ID = 'demo-beza-rules';

export function startTestEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    database: { rules: readFileSync('database.rules.json', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
}

// Custom claims as role-actions sets them.
export const CLAIMS = {
  admin: { role: 'Admin', isAdmin: true },
  advisor: { role: 'Advisor', isAdvisor: true },
  member: { role: 'Farmer' },
  editor: { role: 'Community Admin' },
} as const;
