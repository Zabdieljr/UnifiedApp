'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { getConsultationByIdAction } from '@/app/actions/consultation-actions';
import { Consultation } from '@/types/video-consultation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
    ArrowLeft,
    Calendar,
    Clock,
    Star,
    Video,
    FileText,
    Download,
    User,
    CreditCard,
    Timer,
    MessageSquare,
    Sparkles,
    PlayCircle,
    CheckCircle2,
    XCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function ConsultationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();
    const [consultation, setConsultation] = useState<Consultation | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function load() {
            if (!user) return;
            try {
                const { consultation: data, error } = await getConsultationByIdAction(await getIdTokenOrThrow(), id);
                if (error || !data) {
                    toast({ title: 'Not Found', description: 'Consultation not found', variant: 'destructive' });
                    router.push('/video-consultations');
                    return;
                }
                setConsultation(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [id, user, router, toast]);

    const formatDuration = (seconds?: number) => {
        if (!seconds) return 'N/A';
        const mins = Math.floor(seconds / 60);
        const hrs = Math.floor(mins / 60);
        if (hrs > 0) {
            return `${hrs}h ${mins % 60}m`;
        }
        return `${mins} minutes`;
    };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    if (isLoading) {
        return (
            <div className="max-w-4xl mx-auto space-y-6 p-6">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64" />
                <Skeleton className="h-48" />
            </div>
        );
    }

    if (!consultation || !user) return null;

    const isClient = user.uid === consultation.clientId;
    const counterpartName = isClient ? consultation.consultantName : consultation.clientName;
    const counterpartPhoto = isClient ? consultation.consultantPhotoURL : consultation.clientPhotoURL;
    const isCompleted = consultation.status === 'completed';
    const isCancelled = consultation.status === 'cancelled';
    const isInProgress = consultation.status === 'in-progress' || consultation.status === 'waiting';
    const isScheduled = consultation.status === 'scheduled';

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.push('/video-consultations')}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold">Session Details</h1>
                    <p className="text-muted-foreground">View your consultation history</p>
                </div>
            </div>

            {/* Status Banner */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                    "rounded-xl p-4 flex items-center justify-between",
                    isCompleted && "bg-green-500/10 border border-green-500/30",
                    isCancelled && "bg-red-500/10 border border-red-500/30",
                    isScheduled && "bg-violet-500/10 border border-violet-500/30",
                    isInProgress && "bg-blue-500/10 border border-blue-500/30"
                )}
            >
                <div className="flex items-center gap-3">
                    {isCompleted ? (
                        <CheckCircle2 className="h-6 w-6 text-green-500" />
                    ) : isCancelled ? (
                        <XCircle className="h-6 w-6 text-red-500" />
                    ) : isInProgress ? (
                        <Video className="h-6 w-6 text-blue-500" />
                    ) : (
                        <Calendar className="h-6 w-6 text-violet-500" />
                    )}
                    <div>
                        <p className={cn(
                            "font-semibold",
                            isCompleted && "text-green-600",
                            isCancelled && "text-red-600",
                            isScheduled && "text-violet-600",
                            isInProgress && "text-blue-600"
                        )}>
                            {isCompleted ? 'Session Completed' :
                                isCancelled ? 'Session Cancelled' :
                                    isInProgress ? 'Session In Progress' :
                                        'Session Scheduled'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {consultation.scheduledAt ? format(new Date(consultation.scheduledAt), 'EEEE, MMMM d, yyyy') : 'N/A'}
                        </p>
                    </div>
                </div>
                {isCompleted && consultation.recordingUrl && (
                    <Button variant="outline" className="gap-2">
                        <PlayCircle className="h-4 w-4" />
                        Watch Recording
                    </Button>
                )}
            </motion.div>

            {/* Main Content */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Left Column - Session Info */}
                <div className="md:col-span-2 space-y-6">
                    {/* Topic & Description */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="h-5 w-5 text-violet-500" />
                                {consultation.topic}
                            </CardTitle>
                            {consultation.description && (
                                <CardDescription>{consultation.description}</CardDescription>
                            )}
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Time Details */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        {consultation.scheduledAt ? format(new Date(consultation.scheduledAt), 'MMM d, yyyy') : 'N/A'}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        {consultation.scheduledAt ? format(new Date(consultation.scheduledAt), 'h:mm a') : 'N/A'}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Timer className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        Booked: {consultation.duration || consultation.durationMinutes || 30} min
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Video className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        Actual: {formatDuration(consultation.actualDurationSeconds)}
                                    </span>
                                </div>
                            </div>

                            <Separator />

                            {/* AI Summary */}
                            {consultation.aiSummary && (
                                <div className="p-4 rounded-lg bg-violet-500/10 border border-violet-500/20">
                                    <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 font-medium mb-2">
                                        <Sparkles className="h-4 w-4" />
                                        AI Summary
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {consultation.aiSummary}
                                    </p>
                                </div>
                            )}

                            {/* Action Items */}
                            {consultation.actionItems && consultation.actionItems.length > 0 && (
                                <div>
                                    <h4 className="font-medium mb-2">Action Items</h4>
                                    <ul className="space-y-2">
                                        {consultation.actionItems.map((item, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm">
                                                <div className="h-5 w-5 rounded-full bg-violet-500/20 flex items-center justify-center text-xs text-violet-600">
                                                    {i + 1}
                                                </div>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Rating & Feedback */}
                    {(consultation.clientRating || consultation.rating) && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Star className="h-5 w-5 text-amber-500" />
                                    Session Rating
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-2">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <Star
                                            key={i}
                                            className={cn(
                                                "h-6 w-6",
                                                i < (consultation.clientRating || consultation.rating || 0)
                                                    ? "text-amber-500 fill-amber-500"
                                                    : "text-muted-foreground/30"
                                            )}
                                        />
                                    ))}
                                    <span className="ml-2 text-lg font-semibold">
                                        {consultation.clientRating || consultation.rating}/5
                                    </span>
                                </div>
                                {consultation.clientFeedback && (
                                    <div className="p-4 rounded-lg bg-muted/50 border-l-4 border-amber-500">
                                        <p className="text-muted-foreground italic">
                                            &ldquo;{consultation.clientFeedback}&rdquo;
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Right Column - Participant & Billing */}
                <div className="space-y-6">
                    {/* Participant */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {isClient ? 'Expert' : 'Client'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-3">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={counterpartPhoto} />
                                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {getInitials(counterpartName)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold">{counterpartName}</p>
                                    <Badge variant="secondary" className="text-xs">
                                        {isClient ? 'Consultant' : 'Client'}
                                    </Badge>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Billing */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                Billing Summary
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Package</span>
                                <span className="font-medium">{consultation.packageType || `${consultation.duration} min`}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Credits Used</span>
                                <span className="font-medium text-violet-600">
                                    {consultation.creditsCost || consultation.cost || 0} credits
                                </span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Payment Status</span>
                                <Badge variant="secondary" className={cn(
                                    "text-xs",
                                    consultation.paymentStatus === 'paid' && "bg-green-500/20 text-green-600",
                                    consultation.paymentStatus === 'refunded' && "bg-amber-500/20 text-amber-600"
                                )}>
                                    {consultation.paymentStatus || 'paid'}
                                </Badge>
                            </div>
                            <Separator />
                            <Button
                                variant="outline"
                                className="w-full gap-2"
                                size="sm"
                                onClick={async () => {
                                    const { generateInvoice } = await import('@/lib/invoice-generator');
                                    generateInvoice(consultation);
                                }}
                            >
                                <Download className="h-4 w-4" />
                                Download Invoice
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Notes */}
                    {consultation.clientNotes && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                    <MessageSquare className="h-4 w-4" />
                                    Pre-Session Notes
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">{consultation.clientNotes}</p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
