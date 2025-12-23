'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { format, addMinutes } from 'date-fns';
import {
    Check,
    Calendar,
    Clock,
    Video,
    Mail,
    Bell,
    Copy,
    ExternalLink,
    Sparkles,
    ArrowRight,
} from 'lucide-react';

interface BookingConfirmationProps {
    isOpen: boolean;
    onClose: () => void;
    booking: {
        id: string;
        consultantName: string;
        consultantPhoto?: string;
        scheduledAt: Date;
        duration: number;
        topic: string;
        creditsCost: number;
        remainingCredits: number;
    };
}

export function BookingConfirmation({
    isOpen,
    onClose,
    booking,
}: BookingConfirmationProps) {
    const [showConfetti, setShowConfetti] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setShowConfetti(true);
            const timer = setTimeout(() => setShowConfetti(false), 2000);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const endTime = addMinutes(booking.scheduledAt, booking.duration);
    const meetingUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/video-consultations/${booking.id}`;

    const handleCopyLink = async () => {
        await navigator.clipboard.writeText(meetingUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const handleAddToCalendar = () => {
        // Generate Google Calendar link
        const startDate = booking.scheduledAt.toISOString().replace(/-|:|\.\d\d\d/g, '');
        const endDate = endTime.toISOString().replace(/-|:|\.\d\d\d/g, '');
        const title = encodeURIComponent(`Video Consultation with ${booking.consultantName}`);
        const details = encodeURIComponent(`Topic: ${booking.topic}\n\nJoin: ${meetingUrl}`);

        const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${details}`;
        window.open(calendarUrl, '_blank');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-lg mx-4"
            >
                {/* Confetti Effect */}
                <AnimatePresence>
                    {showConfetti && (
                        <div className="absolute inset-0 pointer-events-none overflow-hidden">
                            {Array.from({ length: 40 }).map((_, i) => (
                                <motion.div
                                    key={i}
                                    className="absolute h-2 w-2 rounded-full"
                                    style={{
                                        backgroundColor: ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6'][i % 5],
                                        left: '50%',
                                        top: '20%',
                                    }}
                                    initial={{ scale: 0 }}
                                    animate={{
                                        scale: [0, 1, 1],
                                        x: (Math.random() - 0.5) * 400,
                                        y: (Math.random() - 0.5) * 400,
                                        opacity: [1, 1, 0],
                                        rotate: Math.random() * 360,
                                    }}
                                    transition={{
                                        duration: 1.5,
                                        delay: Math.random() * 0.3,
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </AnimatePresence>

                <Card className="overflow-hidden">
                    {/* Success Header */}
                    <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-center text-white">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                            className="h-16 w-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-4"
                        >
                            <Check className="h-8 w-8" />
                        </motion.div>
                        <h2 className="text-2xl font-bold mb-1">Booking Confirmed! 🎉</h2>
                        <p className="text-white/80">Your session has been scheduled</p>
                    </div>

                    <CardContent className="p-6 space-y-6">
                        {/* Consultant Info */}
                        <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                            <Avatar className="h-14 w-14 ring-2 ring-violet-500/20">
                                <AvatarImage src={booking.consultantPhoto} />
                                <AvatarFallback className="bg-violet-500 text-white">
                                    {getInitials(booking.consultantName)}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <h3 className="font-semibold text-lg">{booking.consultantName}</h3>
                                <p className="text-sm text-muted-foreground">{booking.topic}</p>
                            </div>
                        </div>

                        {/* Session Details */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl bg-muted/30 border">
                                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                    <Calendar className="h-4 w-4" />
                                    <span className="text-xs">Date</span>
                                </div>
                                <p className="font-medium">{format(booking.scheduledAt, 'EEEE')}</p>
                                <p className="text-sm text-muted-foreground">{format(booking.scheduledAt, 'MMMM d, yyyy')}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-muted/30 border">
                                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                    <Clock className="h-4 w-4" />
                                    <span className="text-xs">Time</span>
                                </div>
                                <p className="font-medium">{format(booking.scheduledAt, 'h:mm a')}</p>
                                <p className="text-sm text-muted-foreground">{booking.duration} minutes</p>
                            </div>
                        </div>

                        {/* Credits Summary */}
                        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">Credits Deducted</p>
                                    <p className="text-xl font-bold text-violet-600">-{booking.creditsCost}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-muted-foreground">New Balance</p>
                                    <p className="text-xl font-bold">{booking.remainingCredits.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        {/* Notifications */}
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-sm">
                            <Mail className="h-4 w-4 text-green-500" />
                            <span>Confirmation email sent</span>
                            <Bell className="h-4 w-4 text-green-500 ml-auto" />
                            <span>Reminder set</span>
                        </div>

                        {/* Actions */}
                        <div className="space-y-3">
                            <Button
                                variant="outline"
                                className="w-full gap-2"
                                onClick={handleAddToCalendar}
                            >
                                <Calendar className="h-4 w-4" />
                                Add to Google Calendar
                                <ExternalLink className="h-3 w-3 ml-auto" />
                            </Button>

                            <Button
                                variant="outline"
                                className="w-full gap-2"
                                onClick={handleCopyLink}
                            >
                                {copied ? (
                                    <>
                                        <Check className="h-4 w-4 text-green-500" />
                                        Copied!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="h-4 w-4" />
                                        Copy Meeting Link
                                    </>
                                )}
                            </Button>

                            <Link href="/video-consultations" className="block">
                                <Button className="w-full gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700">
                                    View My Consultations
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </Link>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
