'use client';

import { useState } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cancelSubscriptionAction } from '@/app/actions/subscription-actions';
import { useSubscription } from '@/context/subscription-context';
import { Loader2, AlertCircle, ChevronRight } from 'lucide-react';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const CANCEL_REASONS = [
    { value: 'too_expensive', label: 'Too expensive' },
    { value: 'not_using', label: 'Not using it enough' },
    { value: 'missing_features', label: 'Missing features I need' },
    { value: 'found_alternative', label: 'Found a better alternative' },
    { value: 'temporary', label: 'Just need a break' },
    { value: 'other', label: 'Other reason' },
];

interface CancelSubscriptionDialogProps {
    userId: string;
    children?: React.ReactNode;
}

export function CancelSubscriptionDialog({ userId, children }: CancelSubscriptionDialogProps) {
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [otherReason, setOtherReason] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const { refreshSubscription } = useSubscription();

    const handleCancel = async () => {
        if (!reason) {
            toast({ variant: 'destructive', title: 'Please select a reason' });
            return;
        }

        setIsLoading(true);
        try {
            const finalReason = reason === 'other' ? otherReason : reason;
            const result = await cancelSubscriptionAction(await getIdTokenOrThrow(), finalReason);

            if (result.success) {
                toast({
                    title: 'Subscription Cancelled',
                    description: 'Your subscription will remain active until the end of your billing period.',
                });
                refreshSubscription();
                setOpen(false);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to cancel subscription.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                {children || (
                    <Button variant="outline" className="justify-between text-destructive hover:text-destructive">
                        <span className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />
                            Cancel Subscription
                        </span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                )}
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Cancel Subscription?</AlertDialogTitle>
                    <AlertDialogDescription>
                        We're sorry to see you go. Your subscription will remain active until the end of your current billing period.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="space-y-4 py-4">
                    <Label>Why are you cancelling?</Label>
                    <RadioGroup value={reason} onValueChange={setReason}>
                        {CANCEL_REASONS.map((item) => (
                            <div key={item.value} className="flex items-center space-x-2">
                                <RadioGroupItem value={item.value} id={item.value} />
                                <Label htmlFor={item.value} className="font-normal cursor-pointer">
                                    {item.label}
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>

                    {reason === 'other' && (
                        <Textarea
                            placeholder="Please tell us more..."
                            value={otherReason}
                            onChange={(e) => setOtherReason(e.target.value)}
                            className="mt-2"
                        />
                    )}
                </div>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isLoading}>Keep Subscription</AlertDialogCancel>
                    <Button
                        variant="destructive"
                        onClick={handleCancel}
                        disabled={isLoading || !reason}
                    >
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Confirm Cancellation
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
