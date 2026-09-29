'use client';

import { useState, useEffect } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Plus, Trash2, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AvailabilitySlot, AvailabilityException } from '@/types/video-consultation';
import { getConsultantAvailabilityAction, updateConsultantAvailabilityAction, addAvailabilityExceptionAction } from '@/app/actions/availability-actions';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

const DAYS_OF_WEEK = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

interface AvailabilityManagerProps {
    userId: string;
    isAdmin?: boolean;
}

export function AvailabilityManager({ userId, isAdmin = false }: AvailabilityManagerProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Schedule State
    const [timezone, setTimezone] = useState('UTC');
    const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
    const [exceptions, setExceptions] = useState<AvailabilityException[]>([]);

    // New Exception State
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [isExceptionOpen, setIsExceptionOpen] = useState(false);

    useEffect(() => {
        if (!userId) return;

        async function loadData() {
            try {
                const data = await getConsultantAvailabilityAction(userId);
                if (data) {
                    setAvailability(data.availability);
                    setExceptions(data.availabilityExceptions);
                    setTimezone(data.timezone);
                } else {
                    // Initialize default M-F 9-5
                    setAvailability([1, 2, 3, 4, 5].map(day => ({
                        dayOfWeek: day,
                        startTime: '09:00',
                        endTime: '17:00',
                        isAvailable: true
                    })));
                }
            } catch (error) {
                console.error('Failed to load availability:', error);
                toast({ variant: 'destructive', title: 'Error', description: 'Failed to load availability settings' });
            } finally {
                setIsLoading(false);
            }
        }

        loadData();
    }, [userId, toast]);

    const handleSaveSchedule = async () => {
        if (!userId) return;
        setIsSaving(true);
        try {
            const result = await updateConsultantAvailabilityAction(await getIdTokenOrThrow(), availability, timezone);
            if (result.success) {
                toast({ title: 'Schedule Saved', description: 'Your availability has been updated.' });
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to save schedule' });
        } finally {
            setIsSaving(false);
        }
    };

    const toggleDay = (dayIndex: number) => {
        setAvailability(prev => {
            const existing = prev.find(s => s.dayOfWeek === dayIndex);
            if (existing) {
                // Toggle
                return prev.map(s => s.dayOfWeek === dayIndex ? { ...s, isAvailable: !s.isAvailable } : s);
            } else {
                // Add default
                return [...prev, { dayOfWeek: dayIndex, startTime: '09:00', endTime: '17:00', isAvailable: true }];
            }
        });
    };

    const updateTime = (dayIndex: number, field: 'startTime' | 'endTime', value: string) => {
        setAvailability(prev => prev.map(s =>
            s.dayOfWeek === dayIndex ? { ...s, [field]: value } : s
        ));
    };

    const getSlot = (dayIndex: number) => availability.find(s => s.dayOfWeek === dayIndex);

    const handleAddException = async () => {
        if (!userId || !selectedDate) return;

        // Default to day off for simplicity, can expand UI later
        const newException: AvailabilityException = {
            date: selectedDate,
            isAvailable: false,
            reason: 'Time off'
        };

        const result = await addAvailabilityExceptionAction(await getIdTokenOrThrow(), newException);
        if (result.success) {
            setExceptions(prev => [...prev, newException]);
            setIsExceptionOpen(false);
            setSelectedDate(undefined);
            toast({ title: 'Exception Added', description: 'Date blocked successfully.' });
        } else {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to add exception' });
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-48"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
                {/* Weekly Schedule */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary" />
                            Weekly Schedule
                        </CardTitle>
                        <CardDescription>Set standard recurring hours.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="mb-4">
                            <Label className="text-sm text-muted-foreground mb-1.5 block">Timezone</Label>
                            <Select value={timezone} onValueChange={setTimezone}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select timezone" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="UTC">UTC (Coordinated Universal Time)</SelectItem>
                                    <SelectItem value="America/New_York">Eastern Time (US & Canada)</SelectItem>
                                    <SelectItem value="America/Los_Angeles">Pacific Time (US & Canada)</SelectItem>
                                    <SelectItem value="Europe/London">London</SelectItem>
                                    {/* Add more as needed */}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-4">
                            {DAYS_OF_WEEK.map((day, index) => {
                                const slot = getSlot(index);
                                const isAvailable = slot?.isAvailable || false;

                                return (
                                    <div key={day} className="flex items-center gap-4 p-3 rounded-lg border bg-muted/20">
                                        <div className="w-28 flex items-center gap-2">
                                            <Switch
                                                checked={isAvailable}
                                                onCheckedChange={() => toggleDay(index)}
                                            />
                                            <span className={cn("text-sm font-medium", !isAvailable && "text-muted-foreground")}>
                                                {day}
                                            </span>
                                        </div>

                                        {isAvailable ? (
                                            <div className="flex items-center gap-2 flex-1">
                                                <Input
                                                    type="time"
                                                    className="w-24 h-8"
                                                    value={slot?.startTime || '09:00'}
                                                    onChange={(e) => updateTime(index, 'startTime', e.target.value)}
                                                />
                                                <span className="text-muted-foreground">-</span>
                                                <Input
                                                    type="time"
                                                    className="w-24 h-8"
                                                    value={slot?.endTime || '17:00'}
                                                    onChange={(e) => updateTime(index, 'endTime', e.target.value)}
                                                />
                                            </div>
                                        ) : (
                                            <div className="flex-1 text-sm text-muted-foreground italic">
                                                Unavailable
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="pt-4 flex justify-end">
                            <Button onClick={handleSaveSchedule} disabled={isSaving} className="gap-2">
                                {isSaving && <Loader2 className="animate-spin h-4 w-4" />}
                                <Save className="h-4 w-4" />
                                Save Schedule
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Exceptions & Time Off */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CalendarIcon className="h-5 w-5 text-primary" />
                                Date Overrides
                            </CardTitle>
                            <CardDescription>Block dates or add extra hours.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Popover open={isExceptionOpen} onOpenChange={setIsExceptionOpen}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add Date Override
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={setSelectedDate}
                                        initialFocus
                                    />
                                    {selectedDate && (
                                        <div className="p-3 border-t">
                                            <Button size="sm" className="w-full" onClick={handleAddException}>
                                                Block {format(selectedDate, 'MMM d')}
                                            </Button>
                                        </div>
                                    )}
                                </PopoverContent>
                            </Popover>

                            <div className="space-y-2 mt-4">
                                {exceptions.length === 0 && (
                                    <p className="text-sm text-muted-foreground text-center py-4">
                                        No overrides set.
                                    </p>
                                )}
                                {exceptions.map((ex, i) => (
                                    <div key={i} className="flex items-center justify-between p-2 rounded-md border bg-background text-sm">
                                        <div className="flex items-center gap-2">
                                            <Badge variant={ex.isAvailable ? 'default' : 'destructive'}>
                                                {ex.isAvailable ? 'Extra' : 'Off'}
                                            </Badge>
                                            <span>{format(ex.date, 'MMM d, yyyy')}</span>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive">
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
