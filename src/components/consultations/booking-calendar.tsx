'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Calendar,
    Globe,
    Check,
} from 'lucide-react';
import { format, addDays, startOfDay, isSameDay, isToday, isBefore, addMinutes, parse, setHours, setMinutes } from 'date-fns';
import { AvailabilitySlot } from '@/types/video-consultation';

interface TimeSlot {
    time: string; // "09:00"
    available: boolean;
}

interface BookingCalendarProps {
    availability: AvailabilitySlot[];
    bookedSlots?: Array<{ date: Date; time: string; duration: number }>;
    selectedDuration: number; // minutes
    selectedDate: Date | null;
    selectedTime: string | null;
    onDateSelect: (date: Date) => void;
    onTimeSelect: (time: string) => void;
    timezone?: string;
    bufferMinutes?: number;
    className?: string;
}

export function BookingCalendar({
    availability,
    bookedSlots = [],
    selectedDuration,
    selectedDate,
    selectedTime,
    onDateSelect,
    onTimeSelect,
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone,
    bufferMinutes = 15,
    className,
}: BookingCalendarProps) {
    const [weekOffset, setWeekOffset] = useState(0);

    // Generate next 7 days from current week offset
    const weekDays = useMemo(() => {
        const today = startOfDay(new Date());
        return Array.from({ length: 7 }, (_, i) => addDays(today, weekOffset * 7 + i));
    }, [weekOffset]);

    // Check if a day has any available slots
    const isDayAvailable = (date: Date): boolean => {
        const dayOfWeek = date.getDay();
        return availability.some(slot => slot.dayOfWeek === dayOfWeek && slot.isAvailable);
    };

    // Generate time slots for a given day
    const getTimeSlotsForDay = (date: Date): TimeSlot[] => {
        const dayOfWeek = date.getDay();
        const dayAvailability = availability.find(slot => slot.dayOfWeek === dayOfWeek && slot.isAvailable);

        if (!dayAvailability) return [];

        const slots: TimeSlot[] = [];
        const startHour = parseInt(dayAvailability.startTime.split(':')[0], 10);
        const startMin = parseInt(dayAvailability.startTime.split(':')[1], 10);
        const endHour = parseInt(dayAvailability.endTime.split(':')[0], 10);
        const endMin = parseInt(dayAvailability.endTime.split(':')[1], 10);

        // Generate 30-minute slots
        let currentTime = setMinutes(setHours(date, startHour), startMin);
        const endTime = setMinutes(setHours(date, endHour), endMin);

        while (isBefore(currentTime, endTime)) {
            const timeStr = format(currentTime, 'HH:mm');
            const slotEndTime = addMinutes(currentTime, selectedDuration);

            // Check if slot is available (not booked, fits within availability, not in past)
            const isBooked = bookedSlots.some(booked =>
                isSameDay(booked.date, date) && booked.time === timeStr
            );

            const fitsInWindow = !isBefore(endTime, slotEndTime);
            const isPast = isBefore(currentTime, new Date());

            slots.push({
                time: timeStr,
                available: !isBooked && fitsInWindow && !isPast,
            });

            currentTime = addMinutes(currentTime, 30); // 30-min intervals
        }

        return slots;
    };

    const timeSlots = selectedDate ? getTimeSlotsForDay(selectedDate) : [];

    return (
        <div className={cn("space-y-6", className)}>
            {/* Timezone Indicator */}
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Globe className="h-4 w-4" />
                <span>Times shown in {timezone}</span>
            </div>

            {/* Date Picker */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-medium flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-violet-500" />
                            Select a Date
                        </CardTitle>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setWeekOffset(Math.max(0, weekOffset - 1))}
                                disabled={weekOffset === 0}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setWeekOffset(weekOffset + 1)}
                                disabled={weekOffset >= 4} // Max 4 weeks ahead
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-7 gap-2">
                        {weekDays.map((day) => {
                            const available = isDayAvailable(day);
                            const isPast = isBefore(startOfDay(day), startOfDay(new Date()));
                            const isSelected = selectedDate && isSameDay(day, selectedDate);
                            const isDisabled = !available || isPast;

                            return (
                                <motion.button
                                    key={day.toISOString()}
                                    whileHover={!isDisabled ? { scale: 1.05 } : undefined}
                                    whileTap={!isDisabled ? { scale: 0.95 } : undefined}
                                    onClick={() => !isDisabled && onDateSelect(day)}
                                    disabled={isDisabled}
                                    className={cn(
                                        "relative flex flex-col items-center p-3 rounded-lg transition-all",
                                        isSelected
                                            ? "bg-violet-500 text-white shadow-lg"
                                            : available && !isPast
                                                ? "bg-muted hover:bg-muted/80"
                                                : "bg-muted/30 text-muted-foreground cursor-not-allowed",
                                        isToday(day) && !isSelected && "ring-2 ring-violet-500/50"
                                    )}
                                >
                                    <span className="text-xs font-medium">{format(day, 'EEE')}</span>
                                    <span className={cn(
                                        "text-lg font-bold",
                                        isSelected ? "text-white" : ""
                                    )}>
                                        {format(day, 'd')}
                                    </span>
                                    {isToday(day) && (
                                        <span className="text-xs">Today</span>
                                    )}
                                    {isSelected && (
                                        <motion.div
                                            layoutId="selected-date"
                                            className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-white"
                                        />
                                    )}
                                </motion.button>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Time Slots */}
            <AnimatePresence>
                {selectedDate && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                    >
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-medium flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-violet-500" />
                                    Available Times
                                    {selectedDate && (
                                        <Badge variant="secondary" className="ml-2">
                                            {format(selectedDate, 'EEEE, MMM d')}
                                        </Badge>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {timeSlots.length > 0 ? (
                                    <ScrollArea className="h-64 pr-4">
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                                            {timeSlots.map((slot) => {
                                                const isSelected = selectedTime === slot.time;

                                                return (
                                                    <motion.button
                                                        key={slot.time}
                                                        whileHover={slot.available ? { scale: 1.05 } : undefined}
                                                        whileTap={slot.available ? { scale: 0.95 } : undefined}
                                                        onClick={() => slot.available && onTimeSelect(slot.time)}
                                                        disabled={!slot.available}
                                                        className={cn(
                                                            "relative py-3 px-4 rounded-lg text-sm font-medium transition-all",
                                                            isSelected
                                                                ? "bg-violet-500 text-white shadow-md"
                                                                : slot.available
                                                                    ? "bg-muted hover:bg-violet-500/20 hover:text-violet-600"
                                                                    : "bg-muted/30 text-muted-foreground/50 cursor-not-allowed line-through"
                                                        )}
                                                    >
                                                        {slot.time}
                                                        {isSelected && (
                                                            <motion.div
                                                                initial={{ scale: 0 }}
                                                                animate={{ scale: 1 }}
                                                                className="absolute -top-1 -right-1"
                                                            >
                                                                <div className="h-4 w-4 rounded-full bg-green-500 flex items-center justify-center">
                                                                    <Check className="h-2.5 w-2.5 text-white" />
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </ScrollArea>
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                        <p>No available slots for this date</p>
                                        <p className="text-sm mt-1">Try selecting another day</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Selection Summary */}
            <AnimatePresence>
                {selectedDate && selectedTime && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-center p-4 rounded-lg bg-green-500/10 border border-green-500/20"
                    >
                        <p className="text-sm">
                            <span className="font-medium text-green-600">✓ Selected: </span>
                            {format(selectedDate, 'EEEE, MMMM d, yyyy')} at {selectedTime}
                            <span className="text-muted-foreground"> ({selectedDuration} min session)</span>
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
