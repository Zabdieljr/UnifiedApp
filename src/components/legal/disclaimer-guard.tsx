'use client';

/**
 * DisclaimerGuard — A blocking gate component.
 *
 * Wraps children and shows a modal if the user has NOT yet agreed
 * to the current version of the specified disclaimer.
 * The "I Agree" button is disabled until the user scrolls to the bottom.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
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
import { Loader2, ShieldCheck, FileText, ChevronDown } from 'lucide-react';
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
    const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Reset scroll state when disclaimer changes & check if content is short
    useEffect(() => {
        setHasScrolledToBottom(false);
        requestAnimationFrame(() => {
            const el = scrollRef.current;
            if (el && el.scrollHeight <= el.clientHeight + 2) {
                setHasScrolledToBottom(true);
            }
        });
    }, [disclaimer?.publicTitle]);

    // Scroll detection handler
    const handleScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 20;
        if (isAtBottom) {
            setHasScrolledToBottom(true);
        }
    }, []);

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

    const contentHtml = marked.parse(disclaimer.content || '', { async: false }) as string;

    return (
        <>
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

                    {/* Native scrollable div with scroll detection */}
                    <div className="relative">
                        <div
                            ref={scrollRef}
                            onScroll={handleScroll}
                            className="overflow-y-auto max-h-[50vh] border rounded-xl p-4 bg-muted/30"
                        >
                            <div
                                className="prose prose-sm dark:prose-invert max-w-none"
                                dangerouslySetInnerHTML={{ __html: contentHtml }}
                            />
                        </div>

                        {/* Scroll hint */}
                        {!hasScrolledToBottom && (
                            <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center pb-2 pt-8 bg-gradient-to-t from-muted/80 to-transparent rounded-b-xl pointer-events-none">
                                <ChevronDown className="h-5 w-5 text-muted-foreground animate-bounce" />
                                <span className="text-xs text-muted-foreground">Scroll to read all</span>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="flex-col gap-2 sm:flex-row">
                        <p className="text-xs text-muted-foreground text-center sm:text-left flex-1">
                            {hasScrolledToBottom
                                ? 'By clicking "I Agree", you acknowledge that you\'ve read and accept these terms.'
                                : 'Please scroll to the bottom to enable the agree button.'}
                        </p>
                        <Button
                            onClick={handleAgree}
                            disabled={isSubmitting || !hasScrolledToBottom}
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
