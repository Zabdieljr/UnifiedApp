'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { AvailabilitySlot } from '@/types/video-consultation';
import {
    getExpertAvailabilityAction,
    setExpertAvailabilityAction
} from '@/app/actions/availability-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
    Calendar,
    Clock,
    Save,
    RefreshCw,
    Plus,
    Trash2,
    CheckCircle,
    AlertCircle,
} from 'lucide-react';

const DAYS_OF_WEEK = [
    { value: 0, label: 'Sunday', short: 'Sun' },
    { value: 1, label: 'Monday', short: 'Mon' },
    { value: 2, label: 'Tuesday', short: 'Tue' },
    { value: 3, label: 'Wednesday', short: 'Wed' },
    { value: 4, label: 'Thursday', short: 'Thu' },
    { value: 5, label: 'Friday', short: 'Fri' },
    { value: 6, label: 'Saturday', short: 'Sat' },
];

const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return [
        { value: `${hour}:00`, label: `${hour}:00` },
        { value: `${hour}:30`, label: `${hour}:30` },
    ];
}).flat();

interface DayAvailability {
    dayOfWeek: number;
    isAvailable: boolean;
    slots: Array<{ startTime: string; endTime: string }>;
}

export default function ExpertAvailabilityPage() {
    const { user } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const [availability, setAvailability] = useState<DayAvailability[]>(
        DAYS_OF_WEEK.map(day => ({
            dayOfWeek: day.value,
            isAvailable: day.value >= 1 && day.value <= 5, // Default: Mon-Fri
            slots: [{ startTime: '09:00', endTime: '17:00' }],
        }))
    );

    // Buffer time between sessions
    const [bufferMinutes, setBufferMinutes] = useState(15);
    const [timezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

    useEffect(() => {
        async function load() {
            if (!user) return;

            try {
                const result = await getExpertAvailabilityAction(user.uid);
                if (result.availability && result.availability.length > 0) {
                    // Convert flat slots to grouped by day
                    const grouped = DAYS_OF_WEEK.map(day => {
                        const daySlots = result.availability.filter(
                            (s: AvailabilitySlot) => s.dayOfWeek === day.value
                        );
                        return {
                            dayOfWeek: day.value,
                            isAvailable: daySlots.some((s: AvailabilitySlot) => s.isAvailable),
                            slots: daySlots.length > 0
                                ? daySlots.map((s: AvailabilitySlot) => ({ startTime: s.startTime, endTime: s.endTime }))
                                : [{ startTime: '09:00', endTime: '17:00' }],
                        };
                    });
                    setAvailability(grouped);
                }
            } catch (error) {
                console.error('Error loading availability:', error);
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user]);

    const toggleDay = (dayOfWeek: number) => {
        setAvailability(prev => prev.map(day =>
            day.dayOfWeek === dayOfWeek
                ? { ...day, isAvailable: !day.isAvailable }
                : day
        ));
        setHasChanges(true);
    };

    const updateSlot = (dayOfWeek: number, slotIndex: number, field: 'startTime' | 'endTime', value: string) => {
        setAvailability(prev => prev.map(day => {
            if (day.dayOfWeek !== dayOfWeek) return day;
            const newSlots = [...day.slots];
            newSlots[slotIndex] = { ...newSlots[slotIndex], [field]: value };
            return { ...day, slots: newSlots };
        }));
        setHasChanges(true);
    };

    const addSlot = (dayOfWeek: number) => {
        setAvailability(prev => prev.map(day => {
            if (day.dayOfWeek !== dayOfWeek) return day;
            return {
                ...day,
                slots: [...day.slots, { startTime: '12:00', endTime: '17:00' }],
            };
        }));
        setHasChanges(true);
    };

    const removeSlot = (dayOfWeek: number, slotIndex: number) => {
        setAvailability(prev => prev.map(day => {
            if (day.dayOfWeek !== dayOfWeek) return day;
            if (day.slots.length <= 1) return day; // Keep at least one slot
            return {
                ...day,
                slots: day.slots.filter((_, i) => i !== slotIndex),
            };
        }));
        setHasChanges(true);
    };

    const handleSave = async () => {
        if (!user) return;

        setIsSaving(true);
        try {
            // Flatten availability for storage
            const flatSlots: AvailabilitySlot[] = availability.flatMap(day =>
                day.slots.map(slot => ({
                    dayOfWeek: day.dayOfWeek,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    isAvailable: day.isAvailable,
                }))
            );

            const result = await setExpertAvailabilityAction(user.uid, flatSlots, bufferMinutes);

            if (result.success) {
                toast({ title: 'Saved!', description: 'Your availability has been updated.' });
                setHasChanges(false);
            } else {
                toast({ title: 'Error', description: result.error || 'Failed to save', variant: 'destructive' });
            }
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to save availability', variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="max-w-4xl mx-auto space-y-6 p-6">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-96" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Calendar className="h-6 w-6 text-violet-500" />
                        Availability Settings
                    </h1>
                    <p className="text-muted-foreground">
                        Set your weekly schedule for video consultations
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {hasChanges && (
                        <Badge variant="secondary" className="gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Unsaved changes
                        </Badge>
                    )}
                    <Button
                        onClick={handleSave}
                        disabled={!hasChanges || isSaving}
                        className="gap-2"
                    >
                        {isSaving ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        Save Changes
                    </Button>
                </div>
            </div>

            {/* Timezone Info */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Your timezone:</span>
                            <Badge variant="outline">{timezone}</Badge>
                        </div>
                        <div className="flex items-center gap-4">
                            <Label htmlFor="buffer" className="text-sm text-muted-foreground">Buffer between sessions:</Label>
                            <Select
                                value={bufferMinutes.toString()}
                                onValueChange={(v) => { setBufferMinutes(parseInt(v)); setHasChanges(true); }}
                            >
                                <SelectTrigger className="w-24">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="0">None</SelectItem>
                                    <SelectItem value="5">5 min</SelectItem>
                                    <SelectItem value="10">10 min</SelectItem>
                                    <SelectItem value="15">15 min</SelectItem>
                                    <SelectItem value="30">30 min</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Weekly Schedule */}
            <Card>
                <CardHeader>
                    <CardTitle>Weekly Schedule</CardTitle>
                    <CardDescription>
                        Toggle days on/off and set your available hours
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {DAYS_OF_WEEK.map(day => {
                        const dayAvail = availability.find(a => a.dayOfWeek === day.value)!;

                        return (
                            <motion.div
                                key={day.value}
                                layout
                                className={cn(
                                    "p-4 rounded-lg border transition-colors",
                                    dayAvail.isAvailable ? "bg-muted/30" : "bg-muted/10 opacity-60"
                                )}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <Switch
                                            checked={dayAvail.isAvailable}
                                            onCheckedChange={() => toggleDay(day.value)}
                                        />
                                        <span className={cn(
                                            "font-medium",
                                            dayAvail.isAvailable ? "" : "text-muted-foreground"
                                        )}>
                                            {day.label}
                                        </span>
                                        {dayAvail.isAvailable && (
                                            <Badge variant="secondary" className="text-xs">
                                                {dayAvail.slots.length} slot{dayAvail.slots.length > 1 ? 's' : ''}
                                            </Badge>
                                        )}
                                    </div>
                                    {dayAvail.isAvailable && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => addSlot(day.value)}
                                            className="gap-1 text-xs"
                                        >
                                            <Plus className="h-3 w-3" />
                                            Add slot
                                        </Button>
                                    )}
                                </div>

                                {dayAvail.isAvailable && (
                                    <div className="space-y-2 pl-10">
                                        {dayAvail.slots.map((slot, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <Select
                                                    value={slot.startTime}
                                                    onValueChange={(v) => updateSlot(day.value, idx, 'startTime', v)}
                                                >
                                                    <SelectTrigger className="w-24 h-8">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {TIME_OPTIONS.map(t => (
                                                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <span className="text-muted-foreground">to</span>
                                                <Select
                                                    value={slot.endTime}
                                                    onValueChange={(v) => updateSlot(day.value, idx, 'endTime', v)}
                                                >
                                                    <SelectTrigger className="w-24 h-8">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {TIME_OPTIONS.map(t => (
                                                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                {dayAvail.slots.length > 1 && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => removeSlot(day.value, idx)}
                                                        className="h-8 w-8 text-muted-foreground hover:text-red-500"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        );
                    })}
                </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center gap-4 text-sm">
                        <span className="text-muted-foreground">Quick actions:</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setAvailability(prev => prev.map(day => ({
                                    ...day,
                                    isAvailable: day.dayOfWeek >= 1 && day.dayOfWeek <= 5,
                                    slots: [{ startTime: '09:00', endTime: '17:00' }],
                                })));
                                setHasChanges(true);
                            }}
                        >
                            Weekdays 9-5
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setAvailability(prev => prev.map(day => ({
                                    ...day,
                                    isAvailable: true,
                                    slots: [{ startTime: '10:00', endTime: '20:00' }],
                                })));
                                setHasChanges(true);
                            }}
                        >
                            All days 10-8
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setAvailability(prev => prev.map(day => ({
                                    ...day,
                                    isAvailable: false,
                                })));
                                setHasChanges(true);
                            }}
                        >
                            Clear all
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
