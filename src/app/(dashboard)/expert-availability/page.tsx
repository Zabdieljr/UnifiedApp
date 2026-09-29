'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { AvailabilitySlot, DateOverride, VacationPeriod } from '@/types/video-consultation';
import {
    getExpertAvailabilityAction,
    setExpertAvailabilityAction,
    addDateOverrideAction,
    removeDateOverrideAction,
    addVacationPeriodAction,
    removeVacationPeriodAction,
    toggleAcceptingBookingsAction,
    updateBufferTimeAction
} from '@/app/actions/availability-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, parseISO, isAfter, isBefore } from 'date-fns';
import {
    Calendar,
    Clock,
    Save,
    RefreshCw,
    Plus,
    Trash2,
    CheckCircle,
    AlertCircle,
    CalendarOff,
    Palmtree,
    Power,
    X,
    CalendarDays,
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

    // Enhanced scheduling state
    const [bufferMinutes, setBufferMinutes] = useState(15);
    const [acceptingBookings, setAcceptingBookings] = useState(true);
    const [dateOverrides, setDateOverrides] = useState<DateOverride[]>([]);
    const [vacationPeriods, setVacationPeriods] = useState<VacationPeriod[]>([]);
    const [timezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

    // Dialog states
    const [showDateBlockerDialog, setShowDateBlockerDialog] = useState(false);
    const [showVacationDialog, setShowVacationDialog] = useState(false);
    const [selectedBlockDate, setSelectedBlockDate] = useState<Date | undefined>();
    const [blockReason, setBlockReason] = useState('');
    const [vacationStart, setVacationStart] = useState<Date | undefined>();
    const [vacationEnd, setVacationEnd] = useState<Date | undefined>();
    const [vacationReason, setVacationReason] = useState('');

    useEffect(() => {
        async function load() {
            if (!user) return;

            try {
                const result = await getExpertAvailabilityAction(user.uid);

                // Load availability
                if (result.availability && result.availability.length > 0) {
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

                // Load enhanced settings
                setBufferMinutes(result.bufferMinutes || 15);
                setAcceptingBookings(result.acceptingBookings !== false);
                setDateOverrides(result.dateOverrides || []);
                setVacationPeriods(result.vacationPeriods || []);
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
            if (day.slots.length <= 1) return day;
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
            const flatSlots: AvailabilitySlot[] = availability.flatMap(day =>
                day.slots.map(slot => ({
                    dayOfWeek: day.dayOfWeek,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    isAvailable: day.isAvailable,
                }))
            );

            const result = await setExpertAvailabilityAction(await getIdTokenOrThrow(), flatSlots, bufferMinutes);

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

    const handleToggleBookings = async () => {
        if (!user) return;
        const newValue = !acceptingBookings;
        setAcceptingBookings(newValue);

        const result = await toggleAcceptingBookingsAction(await getIdTokenOrThrow(), newValue);
        if (!result.success) {
            setAcceptingBookings(!newValue); // Revert
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        } else {
            toast({
                title: newValue ? 'Bookings Enabled' : 'Bookings Paused',
                description: newValue
                    ? 'Clients can now book consultations with you.'
                    : 'New bookings are paused. Existing bookings are unaffected.'
            });
        }
    };

    const handleAddDateBlock = async () => {
        if (!user || !selectedBlockDate) return;

        const dateStr = format(selectedBlockDate, 'yyyy-MM-dd');
        const override: DateOverride = {
            date: dateStr,
            isBlocked: true,
            reason: blockReason || undefined
        };

        const result = await addDateOverrideAction(await getIdTokenOrThrow(), override);
        if (result.success) {
            setDateOverrides(prev => [...prev.filter(d => d.date !== dateStr), override]);
            setShowDateBlockerDialog(false);
            setSelectedBlockDate(undefined);
            setBlockReason('');
            toast({ title: 'Date Blocked', description: `${format(selectedBlockDate, 'MMM d, yyyy')} is now blocked.` });
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };

    const handleRemoveDateBlock = async (date: string) => {
        if (!user) return;

        const result = await removeDateOverrideAction(await getIdTokenOrThrow(), date);
        if (result.success) {
            setDateOverrides(prev => prev.filter(d => d.date !== date));
            toast({ title: 'Block Removed', description: 'Date is now available again.' });
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };

    const handleAddVacation = async () => {
        if (!user || !vacationStart || !vacationEnd) return;

        if (isBefore(vacationEnd, vacationStart)) {
            toast({ title: 'Invalid Dates', description: 'End date must be after start date.', variant: 'destructive' });
            return;
        }

        const result = await addVacationPeriodAction(await getIdTokenOrThrow(), {
            startDate: format(vacationStart, 'yyyy-MM-dd'),
            endDate: format(vacationEnd, 'yyyy-MM-dd'),
            reason: vacationReason || undefined,
            isActive: true
        });

        if (result.success && result.vacationId) {
            const newVacation: VacationPeriod = {
                id: result.vacationId,
                startDate: format(vacationStart, 'yyyy-MM-dd'),
                endDate: format(vacationEnd, 'yyyy-MM-dd'),
                reason: vacationReason || undefined,
                isActive: true,
                createdAt: new Date()
            };
            setVacationPeriods(prev => [...prev, newVacation]);
            setShowVacationDialog(false);
            setVacationStart(undefined);
            setVacationEnd(undefined);
            setVacationReason('');
            toast({ title: 'Vacation Scheduled', description: `Time off from ${format(vacationStart, 'MMM d')} to ${format(vacationEnd, 'MMM d, yyyy')}` });
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };

    const handleRemoveVacation = async (vacationId: string) => {
        if (!user) return;

        const result = await removeVacationPeriodAction(await getIdTokenOrThrow(), vacationId);
        if (result.success) {
            setVacationPeriods(prev => prev.filter(v => v.id !== vacationId));
            toast({ title: 'Vacation Removed' });
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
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
                        Manage your schedule, time off, and booking preferences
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

            {/* Accepting Bookings Toggle */}
            <Card className={cn(
                "border-2 transition-colors",
                acceptingBookings ? "border-green-500/30 bg-green-500/5" : "border-orange-500/30 bg-orange-500/5"
            )}>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "p-2 rounded-full",
                                acceptingBookings ? "bg-green-500/20" : "bg-orange-500/20"
                            )}>
                                <Power className={cn(
                                    "h-5 w-5",
                                    acceptingBookings ? "text-green-500" : "text-orange-500"
                                )} />
                            </div>
                            <div>
                                <p className="font-medium">
                                    {acceptingBookings ? 'Accepting Bookings' : 'Bookings Paused'}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {acceptingBookings
                                        ? 'Clients can book new consultations with you'
                                        : 'New bookings are paused. Existing appointments are unaffected.'
                                    }
                                </p>
                            </div>
                        </div>
                        <Switch
                            checked={acceptingBookings}
                            onCheckedChange={handleToggleBookings}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Timezone & Buffer Info */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between flex-wrap gap-4">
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

            {/* Date Overrides & Vacation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Blocked Dates */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                            <CalendarOff className="h-4 w-4 text-red-500" />
                            Blocked Dates
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Block specific days you&apos;re unavailable
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {dateOverrides.filter(d => d.isBlocked).length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                No blocked dates
                            </p>
                        ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {dateOverrides.filter(d => d.isBlocked).map(override => (
                                    <div key={override.date} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg">
                                        <div>
                                            <p className="text-sm font-medium">{format(parseISO(override.date), 'MMM d, yyyy')}</p>
                                            {override.reason && <p className="text-xs text-muted-foreground">{override.reason}</p>}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={() => handleRemoveDateBlock(override.date)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <Dialog open={showDateBlockerDialog} onOpenChange={setShowDateBlockerDialog}>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="w-full gap-1">
                                    <Plus className="h-3 w-3" />
                                    Block a Date
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Block a Date</DialogTitle>
                                    <DialogDescription>
                                        Select a date to mark as unavailable
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                    <CalendarComponent
                                        mode="single"
                                        selected={selectedBlockDate}
                                        onSelect={setSelectedBlockDate}
                                        disabled={(date) => isBefore(date, new Date())}
                                        className="rounded-md border mx-auto"
                                    />
                                    <div className="space-y-2">
                                        <Label>Reason (optional)</Label>
                                        <Input
                                            placeholder="e.g., Personal appointment"
                                            value={blockReason}
                                            onChange={(e) => setBlockReason(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button onClick={handleAddDateBlock} disabled={!selectedBlockDate}>
                                        Block Date
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>

                {/* Vacation Periods */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                            <Palmtree className="h-4 w-4 text-orange-500" />
                            Vacation Mode
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Schedule extended time off
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {vacationPeriods.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                No vacations scheduled
                            </p>
                        ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {vacationPeriods.map(vacation => (
                                    <div key={vacation.id} className="flex items-center justify-between p-2 bg-orange-500/10 rounded-lg">
                                        <div>
                                            <p className="text-sm font-medium">
                                                {format(parseISO(vacation.startDate), 'MMM d')} - {format(parseISO(vacation.endDate), 'MMM d, yyyy')}
                                            </p>
                                            {vacation.reason && <p className="text-xs text-muted-foreground">{vacation.reason}</p>}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={() => vacation.id && handleRemoveVacation(vacation.id)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <Dialog open={showVacationDialog} onOpenChange={setShowVacationDialog}>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="w-full gap-1">
                                    <Plus className="h-3 w-3" />
                                    Add Time Off
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Schedule Time Off</DialogTitle>
                                    <DialogDescription>
                                        Block a range of dates for vacation or personal time
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Start Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                                                        <CalendarDays className="mr-2 h-4 w-4" />
                                                        {vacationStart ? format(vacationStart, 'MMM d, yyyy') : 'Pick a date'}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0">
                                                    <CalendarComponent
                                                        mode="single"
                                                        selected={vacationStart}
                                                        onSelect={setVacationStart}
                                                        disabled={(date) => isBefore(date, new Date())}
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>End Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                                                        <CalendarDays className="mr-2 h-4 w-4" />
                                                        {vacationEnd ? format(vacationEnd, 'MMM d, yyyy') : 'Pick a date'}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0">
                                                    <CalendarComponent
                                                        mode="single"
                                                        selected={vacationEnd}
                                                        onSelect={setVacationEnd}
                                                        disabled={(date) => vacationStart ? isBefore(date, vacationStart) : isBefore(date, new Date())}
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Reason (optional)</Label>
                                        <Input
                                            placeholder="e.g., Summer vacation"
                                            value={vacationReason}
                                            onChange={(e) => setVacationReason(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button onClick={handleAddVacation} disabled={!vacationStart || !vacationEnd}>
                                        Schedule Time Off
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>
            </div>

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
                    <div className="flex items-center gap-4 text-sm flex-wrap">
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
