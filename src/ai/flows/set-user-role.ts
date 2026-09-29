
'use server';
/**
 * @fileOverview A Genkit flow for securely setting a user's custom role claim.
 * This should only be callable by an administrator.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { adminAuth } from '@/firebase/admin';
import { getFirestore } from 'firebase-admin/firestore';
import type { Affiliate } from '@/lib/products';
import { randomBytes } from 'crypto';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

// Initialize Firestore through the admin SDK
const adminDb = getFirestore();

// Define the input schema for the flow
const SetUserRoleInputSchema = z.object({
  userId: z.string().describe('The UID of the user to modify.'),
  email: z.string().email().describe('The email of the user to modify.'),
  role: z.enum(['admin', 'affiliate', 'user']).describe('The role to assign to the user.'),
  requestingUserId: z.string().optional().describe('The UID of the user making the request.'),
});
export type SetUserRoleInput = z.infer<typeof SetUserRoleInputSchema>;

// Define the output schema for the flow
const SetUserRoleOutputSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});
export type SetUserRoleOutput = z.infer<typeof SetUserRoleOutputSchema>;

// This is the designated "super user" who can self-approve their admin status.
const SUPER_USER_UID = "ixvua8js8ebzijiz1wk2whrrv3m2";

// Export a wrapper function that can be called from server components
export async function setUserRole(idToken: string, input: Omit<SetUserRoleInput, 'requestingUserId'>): Promise<SetUserRoleOutput> {
  // SECURITY: only a verified main-app Admin may change roles. requestingUserId used to come from
  // the browser (forgeable); it is now always the verified caller.
  const caller = await requireRole(idToken, ['Admin']);
  if ('error' in caller) return { success: false, message: caller.error };
  return setUserRoleFlow({ ...input, requestingUserId: caller.uid });
}

// Helper to generate a unique affiliate code
const generateAffiliateCode = () => {
  return randomBytes(4).toString('hex').toUpperCase();
}

// Define the main Genkit flow
export const setUserRoleFlow = ai.defineFlow(
  {
    name: 'setUserRoleFlow',
    inputSchema: SetUserRoleInputSchema,
    outputSchema: SetUserRoleOutputSchema,
  },
  async (input) => {
    try {
      const { userId, role, email, requestingUserId } = input;

      let isAuthorized = false;

      // Super-user bootstrap: If the request is for the designated super user to become an admin, allow it.
      if (userId.toLowerCase() === SUPER_USER_UID && role === 'admin') {
        console.log(`Super user bootstrap: Granting admin role to ${email}`);
        isAuthorized = true;
      } else if (requestingUserId) {
        // Security Check: Verify that the user making the request is an admin.
        const requestingUser = await adminAuth.getUser(requestingUserId);
        if (['admin', 'Admin'].includes(requestingUser.customClaims?.['role'])) {
          isAuthorized = true;
        }
      }

      if (!isAuthorized) {
        throw new Error('Unauthorized: You must be an administrator to set user roles.');
      }

      // Get existing claims to avoid overwriting them
      const { customClaims } = await adminAuth.getUser(userId);

      // Set the new custom claim
      await adminAuth.setCustomUserClaims(userId, {
        ...customClaims,
        role: role === 'user' ? null : role, // Set role to null to remove it
      });

      // If the user is being made an affiliate, create an affiliate document for them
      if (role === 'affiliate') {
        const affiliateRef = adminDb.collection('affiliates').doc(userId);
        const affiliateDoc = await affiliateRef.get();

        // Only create if it doesn't exist to avoid overwriting existing data
        if (!affiliateDoc.exists) {
          const newAffiliateData: Affiliate = {
            id: userId,
            affiliateCode: generateAffiliateCode(),
            referrals: 0,
            commissionEarned: 0,
            pendingCommission: 0,
            totalPaid: 0,
            conversionRate: 0,
            payoutHistory: [],
          };
          await affiliateRef.set(newAffiliateData);
        }
      }

      return {
        success: true,
        message: `Successfully set role '${role}' for user ${userId}.`,
      };
    } catch (error: any) {
      console.error('Failed to set custom user claim:', error.message);
      return {
        success: false,
        message: error.message || 'An unknown error occurred.',
      };
    }
  }
);
