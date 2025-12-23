'use client';

import { useState } from 'react';
import { Consultation, STATUS_CONFIG, getTimeUntilConsultation, formatConsultationTime, formatConsultationDate, canJoinConsultation } from '@/types/video-consultation';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
    Video,
    Clock,
    Calendar,
    MessageSquare,
    Star,
    MoreHorizontal,
    ChevronRight,
    Play,
    FileText,
    Sparkles,
    CheckCircle,
    XCircle,
    Archive,
    Trash2,
    StickyNote,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface ConsultationCardProps {
    consultation: Consultation;
    viewType: 'upcoming' | 'past';
    onJoin?: () => void;
    onCancel?: () => void;
    onReschedule?: () => void;
    onViewSummary?: () => void;
    onMarkComplete?: (id: string) => void;
    onArchive?: (id: string) => void;
    onDelete?: (id: string) => void;
    onAddNote?: (id: string) => void;
}

export function ConsultationCard({
    consultation,
    viewType,
    onJoin,
    onCancel,
    onReschedule,
    onViewSummary,
    onMarkComplete,
    onArchive,
    onDelete,
    onAddNote,
}: ConsultationCardProps) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    const status = STATUS_CONFIG[consultation.status];
    const canJoin = canJoinConsultation(consultation);
    const timeUntil = getTimeUntilConsultation(consultation.scheduledAt);
    const isUpcoming = viewType === 'upcoming';
    const isLive = consultation.status === 'in-progress';
    const isWaiting = consultation.status === 'waiting';

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };


    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.2 }}
        >
            <Card className={cn(
                "overflow-hidden transition-all",
                isLive && "ring-2 ring-green-500 shadow-lg shadow-green-500/20",
                isWaiting && "ring-2 ring-amber-500 shadow-lg shadow-amber-500/20"
            )}>
                <CardContent className="p-0">
                    {/* Status bar */}
                    {isLive && (
                        <div className="bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2 flex items-center justify-between text-white">
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute h-full w-full rounded-full bg-white opacity-75" />
                                    <span className="relative rounded-full h-2 w-2 bg-white" />
                                </span>
                                <span className="text-sm font-medium">Live Now</span>
                            </div>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={onJoin}
                                className="bg-white text-green-600 hover:bg-white/90"
                            >
                                <Play className="h-3 w-3 mr-1" />
                                Join
                            </Button>
                        </div>
                    )}

                    <div className="p-5">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-12 w-12 ring-2 ring-background shadow">
                                    <AvatarImage src={isUpcoming ? consultation.consultantPhotoURL : consultation.clientPhotoURL} />
                                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {getInitials(isUpcoming ? consultation.consultantName : consultation.clientName)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <h4 className="font-semibold">
                                        {isUpcoming ? consultation.consultantName : consultation.clientName}
                                    </h4>
                                    <Badge
                                        variant="secondary"
                                        style={{
                                            backgroundColor: status.bgColor,
                                            color: status.color
                                        }}
                                        className="text-xs mt-1"
                                    >
                                        {status.label}
                                    </Badge>
                                </div>
                            </div>

                            {!isLive && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48">
                                        {/* Mark as Complete (for waiting/scheduled) */}
                                        {(consultation.status === 'waiting' || consultation.status === 'scheduled') && onMarkComplete && (
                                            <DropdownMenuItem onClick={() => onMarkComplete(consultation.id)}>
                                                <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                                                Mark as Complete
                                            </DropdownMenuItem>
                                        )}

                                        {/* Cancel (for waiting/scheduled) */}
                                        {(consultation.status === 'waiting' || consultation.status === 'scheduled') && onCancel && (
                                            <DropdownMenuItem onClick={() => onCancel()}>
                                                <XCircle className="h-4 w-4 mr-2 text-amber-500" />
                                                Cancel Session
                                            </DropdownMenuItem>
                                        )}

                                        {/* Add Note */}
                                        {onAddNote && (
                                            <DropdownMenuItem onClick={() => onAddNote(consultation.id)}>
                                                <StickyNote className="h-4 w-4 mr-2 text-blue-500" />
                                                Add Note
                                            </DropdownMenuItem>
                                        )}

                                        {/* View Details */}
                                        <DropdownMenuItem asChild>
                                            <Link href={`/video-consultations/history/${consultation.id}`}>
                                                <FileText className="h-4 w-4 mr-2" />
                                                View Details
                                            </Link>
                                        </DropdownMenuItem>

                                        <DropdownMenuSeparator />

                                        {/* Archive */}
                                        {onArchive && (
                                            <DropdownMenuItem onClick={() => onArchive(consultation.id)}>
                                                <Archive className="h-4 w-4 mr-2 text-muted-foreground" />
                                                Archive
                                            </DropdownMenuItem>
                                        )}

                                        {/* Delete */}
                                        {onDelete && (
                                            <DropdownMenuItem
                                                onClick={() => setShowDeleteDialog(true)}
                                                className="text-red-500 focus:text-red-500"
                                            >
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Delete
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>

                        {/* Topic */}
                        <h3 className="font-medium text-lg mb-2 line-clamp-2">
                            {consultation.topic}
                        </h3>

                        {/* Time info */}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                            <div className="flex items-center gap-1.5">
                                <Calendar className="h-4 w-4" />
                                <span>{formatConsultationDate(consultation.scheduledAt)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Clock className="h-4 w-4" />
                                <span>{formatConsultationTime(consultation.scheduledAt)}</span>
                            </div>
                            <Badge variant="outline" className="text-xs">
                                {consultation.duration} min
                            </Badge>
                        </div>

                        {/* AI Summary (for past consultations) */}
                        {!isUpcoming && consultation.aiSummary && (
                            <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/20 mb-4">
                                <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 text-sm font-medium mb-1">
                                    <Sparkles className="h-4 w-4" />
                                    AI Summary
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                    {consultation.aiSummary}
                                </p>
                            </div>
                        )}

                        {/* Session Stats & Rating (for past consultations) */}
                        {!isUpcoming && (
                            <div className="flex items-center justify-between mb-4 p-3 rounded-lg bg-muted/50">
                                <div className="flex items-center gap-4">
                                    {/* Actual Duration */}
                                    {consultation.actualDurationSeconds && (
                                        <div className="text-sm">
                                            <span className="text-muted-foreground">Duration: </span>
                                            <span className="font-medium">
                                                {Math.floor(consultation.actualDurationSeconds / 60)} min
                                            </span>
                                        </div>
                                    )}

                                    {/* Credits Spent */}
                                    {consultation.creditsCost && (
                                        <div className="text-sm">
                                            <span className="text-muted-foreground">Cost: </span>
                                            <span className="font-medium text-violet-600">{consultation.creditsCost} credits</span>
                                        </div>
                                    )}
                                </div>

                                {/* Rating */}
                                {(consultation.clientRating || consultation.rating) && (
                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <Star
                                                key={i}
                                                className={cn(
                                                    "h-4 w-4",
                                                    i < (consultation.clientRating || consultation.rating || 0)
                                                        ? "text-amber-500 fill-amber-500"
                                                        : "text-muted-foreground/30"
                                                )}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Client Feedback (for past consultations) */}
                        {!isUpcoming && consultation.clientFeedback && (
                            <div className="mb-4 p-3 rounded-lg bg-muted/30 border-l-2 border-amber-500">
                                <p className="text-sm text-muted-foreground italic line-clamp-2">
                                    &ldquo;{consultation.clientFeedback}&rdquo;
                                </p>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-3 border-t">
                            {isUpcoming ? (
                                <>
                                    <span className="text-sm text-muted-foreground">
                                        Starts {timeUntil}
                                    </span>
                                    {canJoin ? (
                                        <Button
                                            onClick={onJoin}
                                            className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                                        >
                                            <Video className="h-4 w-4 mr-2" />
                                            Join Now
                                        </Button>
                                    ) : consultation.status === 'scheduled' ? (
                                        <div className="flex gap-2">
                                            <Button variant="outline" size="sm" onClick={onReschedule}>
                                                Reschedule
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={onCancel} className="text-red-500 hover:text-red-600">
                                                Cancel
                                            </Button>
                                        </div>
                                    ) : null}
                                </>
                            ) : (
                                <>
                                    {consultation.recordingUrl && (
                                        <Button variant="outline" size="sm" className="gap-1">
                                            <Play className="h-3 w-3" />
                                            Watch Recording
                                        </Button>
                                    )}
                                    <Link href={`/video-consultations/history/${consultation.id}`}>
                                        <Button variant="ghost" size="sm" className="gap-1 ml-auto">
                                            <FileText className="h-3 w-3" />
                                            View Details
                                            <ChevronRight className="h-3 w-3" />
                                        </Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Consultation?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete this consultation record. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                onDelete?.(consultation.id);
                                setShowDeleteDialog(false);
                            }}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </motion.div>
    );
}

