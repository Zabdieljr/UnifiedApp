'use client';

/**
 * ReportButton — Trust & Safety
 *
 * Drop-in report button for any content type.
 * Opens a dialog for the user to select a reason and describe the issue.
 *
 * Usage:
 *   <ReportButton contentType="post" contentId={postId} contentOwnerId={authorId} />
 */

import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Flag, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { submitReportAction, type ContentReport } from '@/app/actions/report-actions';

interface ReportButtonProps {
    contentType: ContentReport['contentType'];
    contentId: string;
    contentOwnerId?: string;
    /** Render as icon-only (default) or full button */
    variant?: 'icon' | 'full';
    className?: string;
}

const REASON_LABELS: Record<ContentReport['reason'], string> = {
    spam: 'Spam or Scam',
    harassment: 'Harassment or Bullying',
    misinformation: 'Misinformation',
    inappropriate: 'Inappropriate Content',
    copyright: 'Copyright Violation',
    other: 'Other',
};

export function ReportButton({
    contentType,
    contentId,
    contentOwnerId,
    variant = 'icon',
    className,
}: ReportButtonProps) {
    const { user } = useUser();
    const { toast } = useToast();

    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState<ContentReport['reason'] | ''>('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async () => {
        if (!user || !reason) return;
        setIsSubmitting(true);

        try {
            const idToken = await user.getIdToken();
            const result = await submitReportAction(idToken, {
                contentType,
                contentId,
                contentOwnerId,
                reason,
                description,
            });

            if (result.error) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
            } else {
                setSubmitted(true);
                toast({
                    title: 'Report Submitted',
                    description: 'Thank you. Our team will review this shortly.',
                });
                // Auto-close after brief delay
                setTimeout(() => {
                    setOpen(false);
                    setSubmitted(false);
                    setReason('');
                    setDescription('');
                }, 2000);
            }
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {variant === 'icon' ? (
                    <Button variant="ghost" size="icon" className={`h-8 w-8 text-muted-foreground hover:text-destructive ${className}`}>
                        <Flag className="h-4 w-4" />
                    </Button>
                ) : (
                    <Button variant="ghost" size="sm" className={`text-muted-foreground hover:text-destructive ${className}`}>
                        <Flag className="h-3.5 w-3.5 mr-1.5" />
                        Report
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[440px]">
                {submitted ? (
                    <div className="flex flex-col items-center justify-center py-8 gap-3">
                        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                        <h3 className="text-lg font-semibold">Report Received</h3>
                        <p className="text-sm text-muted-foreground text-center">
                            Our moderation team will review this content shortly.
                        </p>
                    </div>
                ) : (
                    <>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Flag className="h-5 w-5 text-destructive" />
                                Report Content
                            </DialogTitle>
                            <DialogDescription>
                                Help us keep the community safe. Select a reason and provide details.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-2">
                            <div>
                                <Label>Reason</Label>
                                <Select value={reason} onValueChange={v => setReason(v as ContentReport['reason'])}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a reason..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(REASON_LABELS).map(([key, label]) => (
                                            <SelectItem key={key} value={key}>{label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Details (optional)</Label>
                                <Textarea
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="Describe what you observed..."
                                    rows={3}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button
                                variant="destructive"
                                onClick={handleSubmit}
                                disabled={!reason || isSubmitting}
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Flag className="h-4 w-4 mr-2" />}
                                Submit Report
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
