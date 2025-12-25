'use client';

import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AlertTriangle, UserMinus, Ban } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ModerationReason, MODERATION_REASONS } from '@/types/rooms';

interface KickUserDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onKick: (reason: ModerationReason, customNote?: string, ban?: boolean) => Promise<void>;
    userName: string;
    userPhoto?: string;
}

export function KickUserDialog({
    open,
    onOpenChange,
    onKick,
    userName,
    userPhoto,
}: KickUserDialogProps) {
    const [reason, setReason] = useState<ModerationReason>('disruptive_behavior');
    const [customNote, setCustomNote] = useState('');
    const [banFromRoom, setBanFromRoom] = useState(false);
    const [isKicking, setIsKicking] = useState(false);

    const handleKick = async () => {
        setIsKicking(true);
        try {
            await onKick(reason, customNote.trim() || undefined, banFromRoom);
            // Reset state
            setReason('disruptive_behavior');
            setCustomNote('');
            setBanFromRoom(false);
            onOpenChange(false);
        } catch (error) {
            console.error('Error kicking user:', error);
        }
        setIsKicking(false);
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-destructive">
                        <AlertTriangle className="h-5 w-5" />
                        Remove Participant
                    </DialogTitle>
                    <DialogDescription>
                        Remove this user from the room. This action will be logged.
                    </DialogDescription>
                </DialogHeader>

                {/* User Info */}
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={userPhoto} />
                        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                            {getInitials(userName)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-medium">{userName}</p>
                        <p className="text-sm text-muted-foreground">Will be removed from the room</p>
                    </div>
                </div>

                {/* Reason Selection */}
                <div className="space-y-3">
                    <Label>Reason for removal</Label>
                    <RadioGroup value={reason} onValueChange={(v) => setReason(v as ModerationReason)}>
                        <div className="grid grid-cols-2 gap-2">
                            {MODERATION_REASONS.map((r) => (
                                <div key={r.value}>
                                    <RadioGroupItem
                                        value={r.value}
                                        id={r.value}
                                        className="sr-only peer"
                                    />
                                    <Label
                                        htmlFor={r.value}
                                        className={cn(
                                            "flex items-center justify-center p-3 rounded-lg border-2 cursor-pointer transition-all text-sm",
                                            "hover:bg-muted peer-aria-checked:border-primary peer-aria-checked:bg-primary/10"
                                        )}
                                    >
                                        {r.label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </RadioGroup>
                </div>

                {/* Custom Note */}
                <div className="space-y-2">
                    <Label htmlFor="note">Additional notes (optional)</Label>
                    <Textarea
                        id="note"
                        placeholder="Add context about this moderation action..."
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        rows={2}
                    />
                </div>

                {/* Ban Option */}
                <div className="flex items-center justify-between p-3 rounded-lg border bg-destructive/5 border-destructive/20">
                    <div className="flex items-center gap-3">
                        <Ban className="h-5 w-5 text-destructive" />
                        <div>
                            <p className="font-medium text-sm">Ban from room</p>
                            <p className="text-xs text-muted-foreground">
                                Prevent this user from rejoining
                            </p>
                        </div>
                    </div>
                    <Switch
                        checked={banFromRoom}
                        onCheckedChange={setBanFromRoom}
                    />
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleKick}
                        disabled={isKicking}
                        className="gap-2"
                    >
                        {isKicking ? (
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="h-4 w-4 border-2 border-white border-t-transparent rounded-full"
                            />
                        ) : (
                            <>
                                <UserMinus className="h-4 w-4" />
                                {banFromRoom ? 'Remove & Ban' : 'Remove'}
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
