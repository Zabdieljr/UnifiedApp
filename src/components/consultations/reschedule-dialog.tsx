'use client';

import { useState, useEffect } from 'react';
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
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { rescheduleConsultationAction } from '@/app/actions/consultation-actions';
import { getAvailableSlotsAction } from '@/app/actions/availability-actions';
import { Loader2, Calendar as CalendarIcon, Clock, ArrowRight, RefreshCw } from 'lucide-react';
import { format, isBefore, startOfDay } from 'date-fns';

interface RescheduleDialogProps {
    isOpen: boolean;
    onClose: () => void;
    consultationId: string;
    userId: string;
    consultantId: string;
    currentScheduledAt: Date;
    duration: number;
    topic: string;
}

export function RescheduleDialog({
    isOpen,
    onClose,
    consultationId,
    userId,
    consultantId,
    currentScheduledAt,
    duration,
    topic
}: RescheduleDialogProps) {
    const router = useRouter();
    const { toast } = useToast();

    const [selectedDate, setSelectedDate] = useState<Date | undefined>();
    const [selectedTime, setSelectedTime] = useState<string>('');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);
    const [availableSlots, setAvailableSlots] = useState<{ time: string; isAvailable: boolean }[]>([]);

    // Fetch available slots when date changes
    useEffect(() => {
        async function fetchSlots() {
            if (!selectedDate || !consultantId) return;

            setIsLoadingSlots(true);
            setSelectedTime('');

            try {
                const slots = await getAvailableSlotsAction(consultantId, selectedDate, duration);
                setAvailableSlots(slots);
            } catch (error) {
                console.error('Error fetching slots:', error);
                setAvailableSlots([]);
            } finally {
                setIsLoadingSlots(false);
            }
        }

        fetchSlots();
    }, [selectedDate, consultantId, duration]);

    const handleReschedule = async () => {
        if (!selectedDate || !selectedTime) {
            toast({
                title: 'Missing Information',
                description: 'Please select a new date and time.',
                variant: 'destructive'
            });
            return;
        }

        // Combine date and time
        const [hours, minutes] = selectedTime.split(':').map(Number);
        const newScheduledAt = new Date(selectedDate);
        newScheduledAt.setHours(hours, minutes, 0, 0);

        setIsSubmitting(true);
        try {
            const result = await rescheduleConsultationAction(
                consultationId,
                await getIdTokenOrThrow(),
                newScheduledAt,
                reason || undefined
            );

            if (result.success) {
                toast({
                    title: 'Consultation Rescheduled',
                    description: `Your session has been moved to ${format(newScheduledAt, 'EEEE, MMM d \'at\' h:mm a')}.`
                });
                onClose();
                router.refresh();
            } else {
                toast({
                    title: 'Error',
                    description: result.error || 'Failed to reschedule consultation',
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

    const availableTimeSlots = availableSlots.filter(s => s.isAvailable);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CalendarIcon className="h-5 w-5 text-violet-500" />
                        Reschedule Consultation
                    </DialogTitle>
                    <DialogDescription>
                        Select a new date and time for your consultation.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Current Session Info */}
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground mb-1">Current booking</p>
                        <div className="flex items-center gap-2 font-medium">
                            <Clock className="h-4 w-4" />
                            {format(currentScheduledAt, 'EEEE, MMMM d, yyyy \'at\' h:mm a')}
                        </div>
                        <Badge variant="outline" className="mt-2">{topic}</Badge>
                    </div>

                    {/* Date Selection */}
                    <div className="space-y-2">
                        <Label>Select New Date</Label>
                        <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            disabled={(date) => isBefore(date, startOfDay(new Date()))}
                            className="rounded-md border mx-auto"
                        />
                    </div>

                    {/* Time Selection */}
                    {selectedDate && (
                        <div className="space-y-2">
                            <Label>Select New Time</Label>
                            {isLoadingSlots ? (
                                <div className="flex items-center justify-center p-4">
                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                    <span className="ml-2 text-muted-foreground">Loading available times...</span>
                                </div>
                            ) : availableTimeSlots.length === 0 ? (
                                <div className="p-4 text-center text-muted-foreground border rounded-lg">
                                    No available times on this date. Please select another day.
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                                    {availableTimeSlots.map((slot) => (
                                        <Button
                                            key={slot.time}
                                            variant={selectedTime === slot.time ? "default" : "outline"}
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => setSelectedTime(slot.time)}
                                        >
                                            {slot.time}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* New Time Summary */}
                    {selectedDate && selectedTime && (
                        <div className="p-4 bg-violet-500/10 border border-violet-500/30 rounded-lg">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    {format(currentScheduledAt, 'MMM d, h:mm a')}
                                </span>
                                <ArrowRight className="h-4 w-4 text-violet-500" />
                                <span className="font-medium text-violet-600">
                                    {format(selectedDate, 'MMM d')}, {selectedTime}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Reason Input */}
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason for rescheduling (optional)</Label>
                        <Textarea
                            id="reason"
                            placeholder="Let the other party know why you're rescheduling..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleReschedule}
                        disabled={!selectedDate || !selectedTime || isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Rescheduling...
                            </>
                        ) : (
                            <>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Confirm Reschedule
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
