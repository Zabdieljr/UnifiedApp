'use client';

/**
 * ConsentGate — Global consent enforcement.
 *
 * Checks ALL required active disclaimers and shows a blocking modal
 * for each one the user hasn't consented to. Non-dismissable.
 *
 * Usage (in layout.tsx):
 * ```tsx
 * <ConsentGate>
 *   <PermissionGate>{children}</PermissionGate>
 * </ConsentGate>
 * ```
 */

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/firebase';
import { getActiveDisclaimersAction } from '@/app/actions/disclaimer-actions';
import { checkMultipleConsentsAction, submitConsentAction } from '@/app/actions/consent-actions';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, ShieldCheck, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { marked } from 'marked';

interface PendingDisclaimer {
    id: string;
    slug: string;
    publicTitle: string;
    content: string;
    version: number;
}

export function ConsentGate({ children }: { children: React.ReactNode }) {
    const { user } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [pendingDisclaimers, setPendingDisclaimers] = useState<PendingDisclaimer[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch all required disclaimers and check consent
    useEffect(() => {
        if (!user) {
            setIsLoading(false);
            return;
        }

        let cancelled = false;

        const checkAllConsents = async () => {
            setIsLoading(true);
            try {
                // Get all active disclaimers
                const { disclaimers, error: fetchError } = await getActiveDisclaimersAction();
                if (fetchError || !disclaimers) {
                    if (!cancelled) setIsLoading(false);
                    return;
                }

                // Filter to only required disclaimers
                const required = disclaimers.filter(d => d.isRequired);
                if (required.length === 0) {
                    if (!cancelled) {
                        setPendingDisclaimers([]);
                        setIsLoading(false);
                    }
                    return;
                }

                // Check consent for all required disclaimers
                const idToken = await user.getIdToken();
                const slugs = required.map(d => d.slug);
                const { results, error: checkError } = await checkMultipleConsentsAction(idToken, slugs);

                if (checkError || !results) {
                    if (!cancelled) setIsLoading(false);
                    return;
                }

                // Build list of disclaimers needing consent
                const unconsented: PendingDisclaimer[] = [];
                for (const disclaimer of required) {
                    const consent = results[disclaimer.slug];
                    if (consent && !consent.hasConsented) {
                        unconsented.push({
                            id: disclaimer.id!,
                            slug: disclaimer.slug,
                            publicTitle: disclaimer.publicTitle,
                            content: disclaimer.content,
                            version: disclaimer.version,
                        });
                    }
                }

                if (!cancelled) {
                    setPendingDisclaimers(unconsented);
                    setIsLoading(false);
                }
            } catch (err) {
                console.error('[ConsentGate] Error checking consents:', err);
                if (!cancelled) setIsLoading(false);
            }
        };

        checkAllConsents();
        return () => { cancelled = true; };
    }, [user]);

    // Handle agreeing to the current (first) pending disclaimer
    const handleAgree = useCallback(async () => {
        if (!user || pendingDisclaimers.length === 0) return;

        const current = pendingDisclaimers[0];
        setIsSubmitting(true);

        try {
            const idToken = await user.getIdToken();
            const result = await submitConsentAction(
                idToken,
                current.id,
                current.slug,
                current.version,
            );

            if (result.error) {
                toast({
                    title: 'Error',
                    description: result.error,
                    variant: 'destructive',
                });
            } else {
                toast({
                    title: 'Agreement Recorded',
                    description: `You have agreed to ${current.publicTitle}.`,
                });

                // Remove from pending list — next one will show automatically
                setPendingDisclaimers(prev => prev.slice(1));
            }
        } catch (err: any) {
            toast({
                title: 'Error',
                description: err.message || 'Failed to record agreement.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    }, [user, pendingDisclaimers, toast]);

    // Loading state — show spinner
    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[200px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    // No pending disclaimers — render children normally
    if (pendingDisclaimers.length === 0) {
        return <>{children}</>;
    }

    // Show blocking modal for the first pending disclaimer
    const current = pendingDisclaimers[0];
    const contentHtml = marked.parse(current.content || '', { async: false }) as string;
    const remaining = pendingDisclaimers.length - 1;

    return (
        <>
            {/* Blur children behind the modal */}
            <div className="pointer-events-none opacity-20 blur-sm select-none">
                {children}
            </div>

            <Dialog open={true} onOpenChange={() => { /* Prevent closing */ }}>
                <DialogContent
                    className="sm:max-w-[600px] max-h-[85vh] flex flex-col"
                    onPointerDownOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => e.preventDefault()}
                >
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-1">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg">
                                    {current.publicTitle}
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Version {current.version} — Please review and accept to continue
                                    {remaining > 0 && ` (${remaining} more after this)`}
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <ScrollArea className="flex-1 max-h-[50vh] border rounded-xl p-4 bg-muted/30">
                        <div
                            className="prose prose-sm dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: contentHtml }}
                        />
                    </ScrollArea>

                    <DialogFooter className="flex-col gap-2 sm:flex-row">
                        <p className="text-xs text-muted-foreground text-center sm:text-left flex-1">
                            By clicking &quot;I Agree&quot;, you acknowledge that you&apos;ve read and accept these terms.
                        </p>
                        <Button
                            onClick={handleAgree}
                            disabled={isSubmitting}
                            className="min-w-[140px]"
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                                <ShieldCheck className="h-4 w-4 mr-2" />
                            )}
                            I Agree
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
