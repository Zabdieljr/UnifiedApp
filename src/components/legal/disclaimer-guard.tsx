'use client';

/**
 * DisclaimerGuard — A blocking gate component.
 *
 * Wraps children and shows a modal if the user has NOT yet agreed
 * to the current version of the specified disclaimer.
 *
 * Usage:
 * ```tsx
 * <DisclaimerGuard slug="platform-tos">
 *   <DashboardContent />
 * </DisclaimerGuard>
 * ```
 */

import { useState } from 'react';
import { useDisclaimer } from '@/hooks/use-disclaimer';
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

interface DisclaimerGuardProps {
    /** The slug of the disclaimer to check (e.g., 'platform-tos') */
    slug: string;
    /** Content to render once consent is confirmed */
    children: React.ReactNode;
    /** Optional: Show a loading skeleton instead of a spinner */
    loadingFallback?: React.ReactNode;
}

export function DisclaimerGuard({
    slug,
    children,
    loadingFallback,
}: DisclaimerGuardProps) {
    const { disclaimer, hasConsented, submitConsent, isLoading } = useDisclaimer(slug);
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Loading state
    if (isLoading) {
        return loadingFallback || (
            <div className="flex items-center justify-center min-h-[200px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    // Already consented or no active disclaimer
    if (hasConsented || !disclaimer) {
        return <>{children}</>;
    }

    // Show the consent modal
    const handleAgree = async () => {
        setIsSubmitting(true);
        const result = await submitConsent();
        setIsSubmitting(false);

        if (result.success) {
            toast({
                title: 'Agreement Recorded',
                description: `You have agreed to ${disclaimer.publicTitle}.`,
            });
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Failed to record your agreement.',
                variant: 'destructive',
            });
        }
    };

    // Parse markdown content to HTML
    const contentHtml = marked.parse(disclaimer.content || '', { async: false }) as string;

    return (
        <>
            {/* Render children but hidden behind the dialog */}
            <div className="pointer-events-none opacity-30 blur-sm select-none">
                {children}
            </div>

            <Dialog open={true} onOpenChange={() => { /* Prevent closing */ }}>
                <DialogContent
                    className="sm:max-w-[600px] max-h-[85vh] flex flex-col"
                    onPointerDownOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => e.preventDefault()}
                >
                    <DialogHeader>
                        <div className="flex items-center gap-2 mb-1">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg">
                                    {disclaimer.publicTitle}
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Version {disclaimer.currentVersion} — Please review and accept to continue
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
                        <p className="text-xs text-muted-foreground text-center sm:text-left">
                            By clicking "I Agree", you acknowledge that you've read and accept these terms.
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
