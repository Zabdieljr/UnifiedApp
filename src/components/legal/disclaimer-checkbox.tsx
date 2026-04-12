'use client';

/**
 * DisclaimerCheckbox — An inline form checkbox for legal agreements.
 *
 * Designed for registration and checkout forms. The checkbox must be
 * checked before the form can submit.
 *
 * Usage:
 * ```tsx
 * <DisclaimerCheckbox
 *   slug="platform-tos"
 *   onConsentChange={(agreed) => setCanSubmit(agreed)}
 * />
 * ```
 */

import { useState, useEffect, useCallback } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ExternalLink, Loader2 } from 'lucide-react';
import { getDisclaimerBySlugAction } from '@/app/actions/disclaimer-actions';
import { marked } from 'marked';

interface DisclaimerCheckboxProps {
    /** The slug of the disclaimer to display */
    slug: string;
    /** Callback when consent state changes */
    onConsentChange: (agreed: boolean) => void;
    /** Optional custom label text. Uses disclaimer publicTitle by default. */
    label?: string;
    /** If true, show the checkbox as required (red asterisk) */
    required?: boolean;
    /** Custom class for the wrapper */
    className?: string;
}

export function DisclaimerCheckbox({
    slug,
    onConsentChange,
    label,
    required = true,
    className = '',
}: DisclaimerCheckboxProps) {
    const [checked, setChecked] = useState(false);
    const [disclaimer, setDisclaimer] = useState<{
        publicTitle: string;
        content: string;
        version: number;
    } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);

    // Load the disclaimer text
    useEffect(() => {
        const load = async () => {
            try {
                const result = await getDisclaimerBySlugAction(slug);
                if (result.disclaimer) {
                    setDisclaimer({
                        publicTitle: result.disclaimer.publicTitle,
                        content: result.disclaimer.content,
                        version: result.disclaimer.version,
                    });
                }
            } catch {
                // Silently fail — checkbox just won't show the link
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [slug]);

    const handleChange = useCallback(
        (value: boolean) => {
            setChecked(value);
            onConsentChange(value);
        },
        [onConsentChange],
    );

    if (isLoading) {
        return (
            <div className={`flex items-center gap-2 ${className}`}>
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Loading terms…</span>
            </div>
        );
    }

    if (!disclaimer) {
        // No active disclaimer for this slug — don't block
        return null;
    }

    const displayLabel = label || `I agree to the ${disclaimer.publicTitle}`;
    const contentHtml = marked.parse(disclaimer.content || '', { async: false }) as string;

    return (
        <div className={`flex items-start gap-3 ${className}`}>
            <Checkbox
                id={`disclaimer-${slug}`}
                checked={checked}
                onCheckedChange={(value) => handleChange(value === true)}
                className="mt-0.5"
            />
            <div className="flex flex-col gap-1">
                <Label
                    htmlFor={`disclaimer-${slug}`}
                    className="text-sm font-normal leading-snug cursor-pointer"
                >
                    {displayLabel}
                    {required && <span className="text-destructive ml-0.5">*</span>}
                </Label>

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                        <Button
                            variant="link"
                            className="h-auto p-0 text-xs text-primary justify-start"
                        >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Read {disclaimer.publicTitle}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
                        <DialogHeader>
                            <DialogTitle>
                                {disclaimer.publicTitle}
                                <span className="text-xs text-muted-foreground ml-2 font-normal">
                                    v{disclaimer.version}
                                </span>
                            </DialogTitle>
                        </DialogHeader>
                        <ScrollArea className="flex-1 max-h-[60vh] border rounded-xl p-4 bg-muted/30">
                            <div
                                className="prose prose-sm dark:prose-invert max-w-none"
                                dangerouslySetInnerHTML={{ __html: contentHtml }}
                            />
                        </ScrollArea>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
