'use client';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/firebase';
import { checkConsentAction, submitConsentAction } from '@/app/actions/consent-actions';

/**
 * Hook for checking and managing user consent to a specific disclaimer.
 *
 * Usage:
 * ```tsx
 * const { disclaimer, hasConsented, submitConsent, isLoading } = useDisclaimer('platform-tos');
 * ```
 */
export function useDisclaimer(slug: string) {
    const { user } = useUser();
    const [isLoading, setIsLoading] = useState(true);
    const [hasConsented, setHasConsented] = useState(false);
    const [disclaimer, setDisclaimer] = useState<{
        disclaimerId: string;
        currentVersion: number;
        publicTitle: string;
        content: string;
        isRequired: boolean;
        displayType: string;
    } | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Check consent status
    useEffect(() => {
        if (!user || !slug) {
            setIsLoading(false);
            return;
        }

        let cancelled = false;

        const checkConsent = async () => {
            setIsLoading(true);
            try {
                const idToken = await user.getIdToken();
                const result = await checkConsentAction(idToken, slug);

                if (cancelled) return;

                if (result.error) {
                    setError(result.error);
                    setHasConsented(false);
                } else if (result.disclaimerNotFound) {
                    // No active disclaimer — treat as consented
                    setHasConsented(true);
                    setDisclaimer(null);
                } else {
                    setHasConsented(result.hasConsented ?? false);
                    if (result.disclaimerId) {
                        setDisclaimer({
                            disclaimerId: result.disclaimerId,
                            currentVersion: result.currentVersion!,
                            publicTitle: result.publicTitle!,
                            content: result.content!,
                            isRequired: result.isRequired!,
                            displayType: result.displayType!,
                        });
                    }
                }
            } catch (err: any) {
                if (!cancelled) {
                    setError(err.message || 'Failed to check consent');
                    setHasConsented(false);
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        checkConsent();

        return () => {
            cancelled = true;
        };
    }, [user, slug]);

    // Submit consent
    const submitConsent = useCallback(async () => {
        if (!user || !disclaimer) return { success: false, error: 'No user or disclaimer' };

        try {
            const idToken = await user.getIdToken();
            const result = await submitConsentAction(
                idToken,
                disclaimer.disclaimerId,
                slug,
                disclaimer.currentVersion,
            );

            if (result.error) {
                setError(result.error);
                return { success: false, error: result.error };
            }

            setHasConsented(true);
            return { success: true };
        } catch (err: any) {
            const errorMsg = err.message || 'Failed to submit consent';
            setError(errorMsg);
            return { success: false, error: errorMsg };
        }
    }, [user, disclaimer, slug]);

    return {
        /** The disclaimer definition (null if no active disclaimer for this slug) */
        disclaimer,
        /** Whether the user has agreed to the CURRENT version */
        hasConsented,
        /** Call this to record the user's agreement */
        submitConsent,
        /** Loading state */
        isLoading,
        /** Error message, if any */
        error,
    };
}
