'use client';

import { useState, useMemo, useEffect } from 'react';
import { ConsultantProfile, AvailabilitySlot, CONSULTATION_DURATIONS, BookingRequest } from '@/types/video-consultation';
import { calculateCreditCost, CREDIT_RATES, PaymentMethod } from '@/types/credits';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { PaymentMethodSelector } from '@/components/credits/checkout-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Star,
    Clock,
    Video,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    MessageSquare,
    Shield,
    Coins,
    AlertCircle,
    Plus,
    Check,
    Loader2,
    CreditCard,
    Lock,
} from 'lucide-react';
import { StripePaymentForm } from '../subscription/stripe-payment-form';
import { getAvailableSlotsAction } from '@/app/actions/availability-actions';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, addDays, setHours, setMinutes } from 'date-fns';
import Link from 'next/link';

interface ConsultationBookingProps {
    consultant: ConsultantProfile;
    onBook: (booking: BookingRequest) => Promise<void>;
    onClose: () => void;
    userCredits?: number;
    onTopUp?: () => void;
    paymentMethods?: PaymentMethod[];
}

// Time slot button
function TimeSlot({
    time,
    isAvailable,
    isSelected,
    onClick,
}: {
    time: string;
    isAvailable: boolean;
    isSelected: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            disabled={!isAvailable}
            className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                isAvailable
                    ? isSelected
                        ? "bg-primary text-primary-foreground shadow-lg scale-105"
                        : "bg-muted hover:bg-muted/80"
                    : "bg-muted/50 text-muted-foreground/50 cursor-not-allowed"
            )}
        >
            {time}
        </button>
    );
}

// Consultant header
function ConsultantHeader({ consultant }: { consultant: ConsultantProfile }) {
    return (
        <div className="flex items-start gap-4 p-6 bg-gradient-to-br from-violet-600/10 via-purple-600/10 to-indigo-600/10 rounded-2xl">
            <Avatar className="h-20 w-20 ring-4 ring-white shadow-lg">
                <AvatarImage src={consultant.photoURL} />
                <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-2xl">
                    {consultant.displayName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">{consultant.displayName}</h3>
                    {consultant.badges.includes('verified') && (
                        <Shield className="h-4 w-4 text-blue-500" />
                    )}
                </div>
                <p className="text-muted-foreground text-sm mb-2">{consultant.title}</p>

                <div className="flex items-center gap-3 text-sm">
                    <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                        <span className="font-medium">{consultant.rating.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Video className="h-4 w-4" />
                        <span>{consultant.totalConsultations} sessions</span>
                    </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                    {consultant.specialty.map((spec) => (
                        <Badge key={spec} variant="secondary" className="text-xs">
                            {spec}
                        </Badge>
                    ))}
                </div>
            </div>

            {/* Credit rate instead of hourly */}
            <div className="text-right">
                <div className="flex items-center gap-1 text-2xl font-bold text-primary">
                    <Coins className="h-5 w-5" />
                    {CREDIT_RATES.minuteRate}
                </div>
                <div className="text-xs text-muted-foreground">credits/min</div>
            </div>
        </div>
    );
}

// Step indicator
function StepIndicator({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
    return (
        <div className="flex items-center justify-center gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
                <motion.div
                    key={i}
                    initial={false}
                    animate={{
                        width: i === currentStep - 1 ? 24 : 8,
                        backgroundColor: i < currentStep ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                    }}
                    className="h-2 rounded-full"
                />
            ))}
        </div>
    );
}

// Credit cost display component
function CreditCostDisplay({
    creditCost,
    userCredits,
    onTopUp,
}: {
    creditCost: number;
    userCredits: number;
    onTopUp?: () => void;
}) {
    const hasEnough = userCredits >= creditCost;
    const shortage = creditCost - userCredits;

    return (
        <div className={cn(
            "p-4 rounded-xl border-2 transition-all",
            hasEnough
                ? "bg-green-500/10 border-green-500/30"
                : "bg-amber-500/10 border-amber-500/30"
        )}>
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className={cn(
                        "h-10 w-10 rounded-xl flex items-center justify-center",
                        hasEnough ? "bg-green-500/20" : "bg-amber-500/20"
                    )}>
                        <Coins className={cn(
                            "h-5 w-5",
                            hasEnough ? "text-green-500" : "text-amber-500"
                        )} />
                    </div>
                    <div>
                        <p className="font-medium">Session Cost</p>
                        <p className="text-sm text-muted-foreground">
                            {CREDIT_RATES.minuteRate} credits × session duration
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-bold">{creditCost}</p>
                    <p className="text-xs text-muted-foreground">credits</p>
                </div>
            </div>

            {/* Balance display */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-background/50 mb-3">
                <span className="text-sm text-muted-foreground">Your Balance</span>
                <span className="font-semibold">{userCredits.toLocaleString()} credits</span>
            </div>

            {hasEnough ? (
                <div className="flex items-center gap-2 text-green-600 text-sm">
                    <Check className="h-4 w-4" />
                    <span>You have enough credits!</span>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-amber-600 text-sm">
                        <AlertCircle className="h-4 w-4" />
                        <span>You need {shortage} more credits</span>
                    </div>
                    {onTopUp && (
                        <Button
                            onClick={onTopUp}
                            variant="outline"
                            className="w-full gap-2 border-amber-500/30 hover:bg-amber-500/10"
                        >
                            <Plus className="h-4 w-4" />
                            Top Up Credits
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

export function ConsultationBooking({
    consultant,
    onBook,
    onClose,
    userCredits = 245, // Default for demo
    onTopUp,
    paymentMethods = [],
}: ConsultationBookingProps) {
    const [step, setStep] = useState(1);
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [duration, setDuration] = useState(30);
    const [topic, setTopic] = useState('');
    const [description, setDescription] = useState('');
    const [isBooking, setIsBooking] = useState(false);
    const [bookingComplete, setBookingComplete] = useState(false);

    // Availability State
    const [availableSlots, setAvailableSlots] = useState<{ time: string, isAvailable: boolean }[]>([]);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);

    // Payment state
    const [paymentMethod, setPaymentMethod] = useState<'credits' | 'card'>('credits');
    const [selectedCardId, setSelectedCardId] = useState<string>(
        paymentMethods.find(m => m.isDefault)?.id || 'new'
    );

    // Calculate credit cost based on duration
    const creditCost = calculateCreditCost(duration);
    const hasEnoughCredits = userCredits >= creditCost;

    // Calculate dollar cost (approximate conversion for display)
    const dollarCost = (creditCost / 10).toFixed(2); // Example rate: 10 credits = $1

    // Fetch available slots from backend
    useEffect(() => {
        async function fetchSlots() {
            if (!selectedDate) {
                setAvailableSlots([]);
                return;
            }

            setIsLoadingSlots(true);
            try {
                // Fetch slots for this consultant and date
                const slots = await getAvailableSlotsAction(
                    consultant.userId,
                    selectedDate,
                    duration
                );

                // If action returns null/undefined or empty, we handle it
                setAvailableSlots(slots || []);
            } catch (error) {
                console.error('Error fetching slots:', error);
                setAvailableSlots([]);
            } finally {
                setIsLoadingSlots(false);
            }
        }

        fetchSlots();
    }, [selectedDate, duration, consultant.userId]);

    const handleNext = () => {
        if (step < 3) setStep(step + 1);
    };

    const handleBack = () => {
        if (step > 1) setStep(step - 1);
    };

    const handleBook = async () => {
        if (!selectedDate || !selectedTime) return;

        // Validation for payment
        if (paymentMethod === 'credits' && !hasEnoughCredits) return;
        if (paymentMethod === 'credits' && !hasEnoughCredits) return;

        // If using existing card, validation is just having an ID
        // If using new card, validation is handled by the inline Stripe form
        if (paymentMethod === 'card' && selectedCardId !== 'new' && !selectedCardId) return;

        // If trying to book with 'new' card via main button, stop (should use form button)
        if (paymentMethod === 'card' && selectedCardId === 'new') return;

        setIsBooking(true);

        const [hours, mins] = selectedTime.split(':').map(Number);
        const scheduledAt = setMinutes(setHours(selectedDate, hours), mins);

        try {
            // Call the actual booking action
            await onBook({
                consultantId: consultant.userId,
                scheduledAt,
                duration,
                type: 'one-on-one',
                topic,
                description,
                clientNotes: description,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                paymentMethod,
                paymentDetails: paymentMethod === 'card' ? {
                    paymentMethodId: selectedCardId
                } : undefined
            });

            // Only show success after booking completes
            setBookingComplete(true);
        } catch (error) {
            console.error('Booking failed:', error);
            // Error handling is done by the parent component via toast
        } finally {
            setIsBooking(false);
        }
    };

    const handleNewCardPayment = async (paymentMethodId: string): Promise<true | string> => {
        // Trigger booking with the new payment method ID
        await handleBookWithPayment(paymentMethodId);
        return true;
    };

    const handleBookWithPayment = async (newPaymentMethodId?: string) => {
        setIsBooking(true);
        console.log('Booking with payment method:', newPaymentMethodId || selectedCardId);

        if (!selectedDate || !selectedTime) {
            setIsBooking(false);
            return;
        }

        const [hours, mins] = selectedTime.split(':').map(Number);
        const scheduledAt = setMinutes(setHours(selectedDate, hours), mins);

        try {
            // Call the actual booking action
            await onBook({
                consultantId: consultant.userId,
                scheduledAt,
                duration,
                type: 'one-on-one',
                topic,
                description,
                clientNotes: description,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                paymentMethod,
                paymentDetails: paymentMethod === 'card' ? {
                    paymentMethodId: newPaymentMethodId || selectedCardId
                } : undefined
            });

            // Only show success after booking completes
            setBookingComplete(true);
        } catch (error) {
            console.error('Booking failed:', error);
        } finally {
            setIsBooking(false);
        }
    };

    const canProceed = () => {
        switch (step) {
            case 1: return selectedDate && selectedTime;
            case 2: return duration > 0;
            case 3:
                if (topic.trim().length === 0) return false;
                if (paymentMethod === 'credits') return hasEnoughCredits;
                if (paymentMethod === 'card') return !!selectedCardId;
                return false;
            default: return false;
        }
    };

    // Booking success screen
    if (bookingComplete) {
        const scheduledDate = selectedDate && selectedTime
            ? setMinutes(setHours(selectedDate, parseInt(selectedTime.split(':')[0])), parseInt(selectedTime.split(':')[1]))
            : new Date();

        const handleAddToCalendar = () => {
            const endDate = new Date(scheduledDate.getTime() + duration * 60000);
            const startStr = scheduledDate.toISOString().replace(/-|:|\.\d\d\d/g, '');
            const endStr = endDate.toISOString().replace(/-|:|\.\d\d\d/g, '');
            const title = encodeURIComponent(`Video Consultation with ${consultant.displayName}`);
            const details = encodeURIComponent(`Topic: ${topic}\n\nJoin link will be sent before the session.`);
            const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startStr}/${endStr}&details=${details}`;
            window.open(calendarUrl, '_blank');
        };

        return (
            <Dialog open onOpenChange={() => onClose()}>
                <DialogContent className="max-w-md text-center">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 200 }}
                        className="py-6"
                    >
                        {/* Confetti particles */}
                        <div className="absolute inset-0 pointer-events-none overflow-hidden">
                            {Array.from({ length: 30 }).map((_, i) => (
                                <motion.div
                                    key={i}
                                    className="absolute h-2 w-2 rounded-full"
                                    style={{
                                        backgroundColor: ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B'][i % 4],
                                        left: '50%',
                                        top: '30%',
                                    }}
                                    initial={{ scale: 0 }}
                                    animate={{
                                        scale: [0, 1, 1],
                                        x: (Math.random() - 0.5) * 300,
                                        y: (Math.random() - 0.5) * 300,
                                        opacity: [1, 1, 0],
                                    }}
                                    transition={{
                                        duration: 1.5,
                                        delay: Math.random() * 0.3,
                                    }}
                                />
                            ))}
                        </div>

                        <div className="h-20 w-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2 }}
                            >
                                <Check className="h-10 w-10 text-green-500" />
                            </motion.div>
                        </div>

                        <h2 className="text-2xl font-bold mb-2">Booking Confirmed! 🎉</h2>
                        <p className="text-muted-foreground mb-4">
                            Your session with {consultant.displayName} is scheduled
                        </p>

                        <div className="p-4 rounded-xl bg-muted/50 text-left space-y-2 mb-6">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Date</span>
                                <span className="font-medium">
                                    {selectedDate && format(selectedDate, 'EEEE, MMM d')}
                                </span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Time</span>
                                <span className="font-medium">{selectedTime}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Duration</span>
                                <span className="font-medium">{duration} minutes</span>
                            </div>
                            <div className="flex justify-between text-sm pt-2 border-t">
                                <span className="text-muted-foreground">Credits Deducted</span>
                                <span className="font-medium text-violet-600 flex items-center gap-1">
                                    <Coins className="h-3 w-3" />
                                    -{creditCost}
                                </span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">New Balance</span>
                                <span className="font-medium">
                                    {(userCredits - creditCost).toLocaleString()} credits
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Button
                                variant="outline"
                                onClick={handleAddToCalendar}
                                className="w-full gap-2"
                            >
                                <CalendarIcon className="h-4 w-4" />
                                Add to Google Calendar
                            </Button>
                            <Link href="/video-consultations" className="block">
                                <Button className="w-full">
                                    View My Consultations
                                </Button>
                            </Link>
                        </div>
                    </motion.div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open onOpenChange={() => onClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0">
                <div className="p-6 border-b">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                                <Video className="h-4 w-4 text-white" />
                            </div>
                            Book a Consultation
                        </DialogTitle>
                        <DialogDescription>
                            Schedule a live video session with {consultant.displayName}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4">
                        <ConsultantHeader consultant={consultant} />
                    </div>
                </div>

                <ScrollArea className="max-h-[400px]">
                    <div className="p-6">
                        <AnimatePresence mode="wait">
                            {/* Step 1: Date & Time */}
                            {step === 1 && (
                                <motion.div
                                    key="step1"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-6"
                                >
                                    <div>
                                        <h4 className="font-medium mb-3 flex items-center gap-2">
                                            <CalendarIcon className="h-4 w-4 text-primary" />
                                            Select a Date
                                        </h4>
                                        <Calendar
                                            mode="single"
                                            selected={selectedDate}
                                            onSelect={setSelectedDate}
                                            disabled={(date) => date < new Date() || date > addDays(new Date(), 30)}
                                            className="rounded-xl border"
                                        />
                                    </div>

                                    {selectedDate && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                        >
                                            <h4 className="font-medium mb-3 flex items-center gap-2">
                                                <Clock className="h-4 w-4 text-primary" />
                                                Available Times on {format(selectedDate, 'EEEE, MMM d')}
                                            </h4>
                                            <div className="grid grid-cols-3 gap-3">
                                                {isLoadingSlots ? (
                                                    <div className="col-span-3 py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
                                                        <Loader2 className="h-6 w-6 animate-spin" />
                                                        <span className="text-sm">Checking availability...</span>
                                                    </div>
                                                ) : availableSlots.length === 0 ? (
                                                    <div className="col-span-3 py-8 text-center text-muted-foreground">
                                                        No available slots on this date.
                                                    </div>
                                                ) : (
                                                    availableSlots.map(({ time, isAvailable }) => (
                                                        <TimeSlot
                                                            key={time}
                                                            time={time}
                                                            isAvailable={isAvailable}
                                                            isSelected={selectedTime === time}
                                                            onClick={() => setSelectedTime(time)}
                                                        />
                                                    ))
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </motion.div>
                            )}

                            {/* Step 2: Duration with Credit Cost */}
                            {step === 2 && (
                                <motion.div
                                    key="step2"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-6"
                                >
                                    <h4 className="font-medium flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-primary" />
                                        Session Duration
                                    </h4>

                                    <RadioGroup
                                        value={duration.toString()}
                                        onValueChange={(v) => setDuration(parseInt(v))}
                                        className="grid grid-cols-2 gap-4"
                                    >
                                        {CONSULTATION_DURATIONS.map((opt) => {
                                            const cost = calculateCreditCost(opt.value);
                                            return (
                                                <div key={opt.value}>
                                                    <RadioGroupItem
                                                        value={opt.value.toString()}
                                                        id={`duration-${opt.value}`}
                                                        className="sr-only peer"
                                                    />
                                                    <Label
                                                        htmlFor={`duration-${opt.value}`}
                                                        className={cn(
                                                            "flex flex-col items-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all",
                                                            "hover:bg-muted peer-aria-checked:border-primary peer-aria-checked:bg-primary/10"
                                                        )}
                                                    >
                                                        <span className="text-2xl font-bold">{opt.label}</span>
                                                        <span className="text-sm text-muted-foreground">{opt.description}</span>
                                                        <span className="flex items-center gap-1 text-primary font-semibold">
                                                            <Coins className="h-4 w-4" />
                                                            {cost} credits
                                                        </span>
                                                    </Label>
                                                </div>
                                            );
                                        })}
                                    </RadioGroup>
                                </motion.div>
                            )}

                            {/* Step 3: Topic & Details with Credit Check */}
                            {step === 3 && (
                                <motion.div
                                    key="step3"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-6"
                                >
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="topic" className="flex items-center gap-2">
                                                <MessageSquare className="h-4 w-4 text-primary" />
                                                What would you like to discuss?
                                            </Label>
                                            <Input
                                                id="topic"
                                                placeholder="e.g., Career advice, Technical review, etc."
                                                value={topic}
                                                onChange={(e) => setTopic(e.target.value)}
                                                className="h-12"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="description" className="flex items-center gap-2">
                                                <Sparkles className="h-4 w-4 text-primary" />
                                                Preparation Notes (optional)
                                            </Label>
                                            <Textarea
                                                id="description"
                                                placeholder="Share any background info, questions you want to cover, or materials you'd like reviewed..."
                                                value={description}
                                                onChange={(e) => setDescription(e.target.value)}
                                                rows={4}
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                These notes will be shared with the expert before your session.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Payment Section */}
                                    <div className="space-y-4 pt-2">
                                        <Label>Payment Method</Label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div
                                                onClick={() => setPaymentMethod('credits')}
                                                className={cn(
                                                    "p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3",
                                                    paymentMethod === 'credits'
                                                        ? "border-primary bg-primary/5"
                                                        : "border-muted hover:border-muted-foreground/50"
                                                )}
                                            >
                                                <div className={cn(
                                                    "h-10 w-10 rounded-lg flex items-center justify-center transition-colors",
                                                    paymentMethod === 'credits' ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                                )}>
                                                    <Coins className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">Credits</p>
                                                    <p className="text-xs text-muted-foreground">{creditCost} credits</p>
                                                </div>
                                            </div>

                                            <div
                                                onClick={() => setPaymentMethod('card')}
                                                className={cn(
                                                    "p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3",
                                                    paymentMethod === 'card'
                                                        ? "border-primary bg-primary/5"
                                                        : "border-muted hover:border-muted-foreground/50"
                                                )}
                                            >
                                                <div className={cn(
                                                    "h-10 w-10 rounded-lg flex items-center justify-center transition-colors",
                                                    paymentMethod === 'card' ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                                )}>
                                                    <CreditCard className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">Card</p>
                                                    <p className="text-xs text-muted-foreground">${dollarCost}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <AnimatePresence mode="wait">
                                            {paymentMethod === 'credits' ? (
                                                <motion.div
                                                    key="credits"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                >
                                                    <CreditCostDisplay
                                                        creditCost={creditCost}
                                                        userCredits={userCredits}
                                                        onTopUp={onTopUp}
                                                    />
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    key="card"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="space-y-4 p-4 border rounded-xl bg-muted/30"
                                                >
                                                    <div className="flex justify-between items-center mb-2">
                                                        <Label>Select Card</Label>
                                                        <Badge variant="outline" className="gap-1 bg-background">
                                                            <Shield className="h-3 w-3" />
                                                            Secure Payment
                                                        </Badge>
                                                    </div>
                                                    <PaymentMethodSelector
                                                        methods={paymentMethods}
                                                        selectedId={selectedCardId}
                                                        onSelect={setSelectedCardId}
                                                    />

                                                    {/* Inline Stripe Form for New Card */}
                                                    {selectedCardId === 'new' && (
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            className="mt-4 pt-4 border-t"
                                                        >
                                                            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                                                                <Lock className="h-3 w-3" />
                                                                <span>Enter card details securely</span>
                                                            </div>
                                                            <StripePaymentForm
                                                                amount={creditCost * 10}
                                                                onSuccess={handleNewCardPayment}
                                                            />
                                                        </motion.div>
                                                    )}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {/* Summary */}
                                    <div className="p-4 rounded-xl bg-muted/50 space-y-2">
                                        <h4 className="font-medium text-sm">Booking Summary</h4>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Date</span>
                                            <span>{selectedDate && format(selectedDate, 'EEEE, MMM d, yyyy')}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Time</span>
                                            <span>{selectedTime}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Duration</span>
                                            <span>{CONSULTATION_DURATIONS.find(d => d.value === duration)?.label}</span>
                                        </div>
                                        <div className="flex justify-between text-sm font-medium pt-2 border-t">
                                            <span>Total Cost</span>
                                            <span className="text-primary flex items-center gap-1">
                                                {paymentMethod === 'credits' ? (
                                                    <>
                                                        <Coins className="h-4 w-4" />
                                                        {creditCost} credits
                                                    </>
                                                ) : (
                                                    <>
                                                        <CreditCard className="h-4 w-4" />
                                                        ${dollarCost}
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </ScrollArea>

                <div className="p-6 border-t bg-muted/30">
                    <StepIndicator currentStep={step} totalSteps={3} />

                    <div className="flex justify-between mt-4">
                        <Button
                            variant="ghost"
                            onClick={step === 1 ? onClose : handleBack}
                        >
                            {step === 1 ? 'Cancel' : (
                                <>
                                    <ChevronLeft className="h-4 w-4 mr-1" />
                                    Back
                                </>
                            )}
                        </Button>

                        {step < 3 ? (
                            <Button
                                onClick={handleNext}
                                disabled={!canProceed()}
                            >
                                Next
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        ) : (
                            // Only show main Pay button if NOT adding a new card
                            (paymentMethod !== 'card' || selectedCardId !== 'new') && (
                                <Button
                                    onClick={() => handleBookWithPayment()}
                                    disabled={!canProceed() || isBooking}
                                    className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-2"
                                >
                                    {isBooking ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Booking...
                                        </>
                                    ) : (
                                        paymentMethod === 'credits' ? (
                                            <>
                                                <Coins className="h-4 w-4" />
                                                Pay {creditCost} Credits
                                            </>
                                        ) : (
                                            <>
                                                <CreditCard className="h-4 w-4" />
                                                Pay ${dollarCost}
                                            </>
                                        )
                                    )}
                                </Button>
                            )
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog >
    );
}
