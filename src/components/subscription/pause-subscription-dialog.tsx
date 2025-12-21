'use client';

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
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { useSubscription } from '@/context/subscription-context';
import { Loader2, PauseCircle, ChevronRight, Calendar, Play } from 'lucide-react';
import { pauseSubscriptionAction, resumeSubscriptionAction } from '@/app/actions/subscription-actions';
import { addDays, format } from 'date-fns';

interface PauseSubscriptionDialogProps {
    userId: string;
    children?: React.ReactNode;
}

export function PauseSubscriptionDialog({ userId, children }: PauseSubscriptionDialogProps) {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [pauseDuration, setPauseDuration] = useState<'7' | '14' | '30'>('14');
    const { toast } = useToast();
    const { subscription, refreshSubscription } = useSubscription();

    const isPaused = subscription?.status === 'paused';

    const handlePause = async () => {
        setIsLoading(true);
        try {
            const pauseUntil = addDays(new Date(), parseInt(pauseDuration));
            const result = await pauseSubscriptionAction(userId, pauseUntil);

            if (result.success) {
                toast({
                    title: '⏸️ Subscription Paused',
                    description: `Your subscription is paused until ${format(pauseUntil, 'MMMM d, yyyy')}.`,
                });
                refreshSubscription();
                setOpen(false);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error || 'Failed to pause subscription.' });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to pause subscription.' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleResume = async () => {
        setIsLoading(true);
        try {
            const result = await resumeSubscriptionAction(userId);

            if (result.success) {
                toast({
                    title: '▶️ Subscription Resumed',
                    description: 'Your subscription is now active again.',
                });
                refreshSubscription();
                setOpen(false);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error || 'Failed to resume subscription.' });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to resume subscription.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="outline" className="justify-between">
                        <span className="flex items-center gap-2">
                            {isPaused ? <Play className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
                            {isPaused ? 'Resume Subscription' : 'Pause Subscription'}
                        </span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {isPaused ? <Play className="h-5 w-5" /> : <PauseCircle className="h-5 w-5" />}
                        {isPaused ? 'Resume Subscription' : 'Pause Subscription'}
                    </DialogTitle>
                    <DialogDescription>
                        {isPaused
                            ? 'Resume your subscription to regain access to all features.'
                            : 'Take a break without losing your plan. Your subscription will resume automatically.'
                        }
                    </DialogDescription>
                </DialogHeader>

                {isPaused ? (
                    <div className="py-4">
                        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                            <p className="text-sm text-amber-600 dark:text-amber-400">
                                Your subscription is currently paused
                                {subscription?.pauseUntil && (
                                    <> until <strong>{format(new Date(subscription.pauseUntil), 'MMMM d, yyyy')}</strong></>
                                )}
                            </p>
                        </div>
                        <p className="text-sm text-muted-foreground mt-4">
                            Click resume to restore full access immediately.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4 py-4">
                        <div>
                            <Label className="text-base">How long would you like to pause?</Label>
                            <RadioGroup
                                value={pauseDuration}
                                onValueChange={(v) => setPauseDuration(v as '7' | '14' | '30')}
                                className="mt-3 space-y-2"
                            >
                                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                                    <RadioGroupItem value="7" id="pause-7" />
                                    <Label htmlFor="pause-7" className="flex-1 cursor-pointer">
                                        <span className="font-medium">1 Week</span>
                                        <span className="text-muted-foreground ml-2">Quick break</span>
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                                    <RadioGroupItem value="14" id="pause-14" />
                                    <Label htmlFor="pause-14" className="flex-1 cursor-pointer">
                                        <span className="font-medium">2 Weeks</span>
                                        <span className="text-muted-foreground ml-2">Recommended</span>
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                                    <RadioGroupItem value="30" id="pause-30" />
                                    <Label htmlFor="pause-30" className="flex-1 cursor-pointer">
                                        <span className="font-medium">1 Month</span>
                                        <span className="text-muted-foreground ml-2">Extended break</span>
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>

                        <div className="p-3 rounded-lg bg-muted/50 flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                Your subscription will resume on <strong>{format(addDays(new Date(), parseInt(pauseDuration)), 'MMMM d, yyyy')}</strong>
                            </p>
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={isPaused ? handleResume : handlePause}
                        disabled={isLoading}
                        className={isPaused ? 'bg-green-600 hover:bg-green-700' : ''}
                    >
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isPaused ? 'Resume Now' : 'Pause Subscription'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
