'use client';

import { useState } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { cancelConsultationAction } from '@/app/actions/consultation-actions';
import { Loader2, AlertTriangle, Clock, BadgeDollarSign } from 'lucide-react';
import { format, differenceInHours } from 'date-fns';

interface CancelDialogProps {
    isOpen: boolean;
    onClose: () => void;
    consultationId: string;
    userId: string;
    scheduledAt: Date;
    topic: string;
    creditsCost?: number;
}

export function CancelDialog({
    isOpen,
    onClose,
    consultationId,
    userId,
    scheduledAt,
    topic,
    creditsCost = 0
}: CancelDialogProps) {
    const router = useRouter();
    const { toast } = useToast();
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Calculate refund percentage based on timing
    const hoursUntilSession = differenceInHours(scheduledAt, new Date());
    let refundPercentage = 0;
    let refundMessage = '';

    if (hoursUntilSession > 24) {
        refundPercentage = 100;
        refundMessage = 'Full refund available';
    } else if (hoursUntilSession > 2) {
        refundPercentage = 50;
        refundMessage = '50% refund available (less than 24 hours notice)';
    } else {
        refundPercentage = 0;
        refundMessage = 'No refund available (less than 2 hours notice)';
    }

    const estimatedRefund = Math.floor(creditsCost * (refundPercentage / 100));

    const handleCancel = async () => {
        if (!consultationId || !userId) return;

        setIsSubmitting(true);
        try {
            const result = await cancelConsultationAction(
                consultationId,
                await getIdTokenOrThrow(),
                reason || undefined,
                true
            );

            if (result.success) {
                toast({
                    title: 'Consultation Cancelled',
                    description: result.refundedCredits
                        ? `You received a refund of ${result.refundedCredits} credits.`
                        : 'Your consultation has been cancelled.',
                });
                onClose();
                router.refresh();
            } else {
                toast({
                    title: 'Error',
                    description: result.error || 'Failed to cancel consultation',
                    variant: 'destructive'
                });
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'An unexpected error occurred',
                variant: 'destructive'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-red-600">
                        <AlertTriangle className="h-5 w-5" />
                        Cancel Consultation
                    </DialogTitle>
                    <DialogDescription>
                        Are you sure you want to cancel this consultation?
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Session Details */}
                    <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                        <p className="font-medium">{topic}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            {format(scheduledAt, 'EEEE, MMMM d, yyyy \'at\' h:mm a')}
                        </div>
                    </div>

                    {/* Refund Info */}
                    {creditsCost > 0 && (
                        <Alert className={refundPercentage === 100 ? 'border-green-500/50 bg-green-500/10' : refundPercentage > 0 ? 'border-amber-500/50 bg-amber-500/10' : 'border-red-500/50 bg-red-500/10'}>
                            <BadgeDollarSign className="h-4 w-4" />
                            <AlertDescription>
                                <p className="font-medium">{refundMessage}</p>
                                {refundPercentage > 0 && (
                                    <p className="text-sm mt-1">
                                        You will receive <strong>{estimatedRefund} credits</strong> back.
                                    </p>
                                )}
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Reason Input */}
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason for cancellation (optional)</Label>
                        <Textarea
                            id="reason"
                            placeholder="Let the other party know why you're cancelling..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={3}
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Keep Consultation
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleCancel}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Cancelling...
                            </>
                        ) : (
                            'Yes, Cancel'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
