'use client';

import { useState } from 'react';
import { MemberProfile } from '@/types/member-directory';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Send,
    Sparkles,
    Wand2,
    MessageCircle,
    Zap,
    Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface QuickIntroProps {
    member: MemberProfile;
    isOpen: boolean;
    onClose: () => void;
    onSend: (message: string) => Promise<void>;
    currentUserName?: string;
}

// AI-generated conversation starters based on shared interests
const generateConversationStarters = (member: MemberProfile, currentUserName?: string): string[] => {
    const name = member.displayName?.split(' ')[0] || 'there';
    const starters = [
        `Hey ${name}! 👋 I noticed you're part of the community and wanted to say hi!`,
        `Hi ${name}! Your profile caught my eye – would love to connect and learn more about your journey!`,
        `Hello ${name}! Always great to meet fellow community members. Looking forward to connecting! ✨`,
    ];

    // Add expertise-specific starters
    if (member.expertise && member.expertise.length > 0) {
        const expertise = member.expertise[0];
        starters.push(
            `Hey ${name}! I see you're into ${expertise} – that's awesome! Would love to chat about it sometime. 🙌`
        );
    }

    // Add location-specific starter
    if (member.location) {
        starters.push(
            `Hi ${name}! Noticed you're from ${member.location} – great to connect with someone from there! 🌍`
        );
    }

    return starters;
};

// Animated message bubble
function AnimatedBubble({ children, delay }: { children: React.ReactNode; delay: number }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ delay, type: 'spring', stiffness: 200 }}
        >
            {children}
        </motion.div>
    );
}

export function QuickIntro({
    member,
    isOpen,
    onClose,
    onSend,
    currentUserName,
}: QuickIntroProps) {
    const [selectedStarter, setSelectedStarter] = useState<number | null>(null);
    const [customMessage, setCustomMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const starters = generateConversationStarters(member, currentUserName);

    const handleSend = async () => {
        const message = selectedStarter !== null
            ? starters[selectedStarter]
            : customMessage;

        if (!message.trim()) return;

        setIsSending(true);
        try {
            await onSend(message);
            setShowSuccess(true);
            setTimeout(() => {
                setShowSuccess(false);
                onClose();
                setSelectedStarter(null);
                setCustomMessage('');
            }, 1500);
        } finally {
            setIsSending(false);
        }
    };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                            <Zap className="h-4 w-4 text-white" />
                        </div>
                        Quick Intro
                    </DialogTitle>
                    <DialogDescription>
                        Send a friendly hello to start the conversation
                    </DialogDescription>
                </DialogHeader>

                <AnimatePresence mode="wait">
                    {showSuccess ? (
                        <motion.div
                            key="success"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="py-12 flex flex-col items-center justify-center"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                                className="h-16 w-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mb-4"
                            >
                                <Send className="h-8 w-8 text-white" />
                            </motion.div>
                            <p className="text-lg font-semibold">Message Sent! 🎉</p>
                            <p className="text-sm text-muted-foreground">
                                {member.displayName} will see your message soon
                            </p>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="space-y-4"
                        >
                            {/* Recipient preview */}
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={member.photoURL} />
                                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {getInitials(member.displayName)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{member.displayName}</p>
                                    <p className="text-sm text-muted-foreground">{member.role}</p>
                                </div>
                                {member.isOnline && (
                                    <Badge variant="secondary" className="ml-auto bg-green-500/20 text-green-600 border-green-500/30">
                                        Online
                                    </Badge>
                                )}
                            </div>

                            {/* Magic suggestions */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Wand2 className="h-4 w-4" />
                                    <span>Pick a conversation starter</span>
                                </div>
                                <div className="space-y-2">
                                    {starters.slice(0, 3).map((starter, index) => (
                                        <AnimatedBubble key={index} delay={index * 0.1}>
                                            <button
                                                onClick={() => {
                                                    setSelectedStarter(index);
                                                    setCustomMessage('');
                                                }}
                                                className={cn(
                                                    "w-full p-3 rounded-xl text-left text-sm transition-all",
                                                    "border-2 hover:border-primary/50",
                                                    selectedStarter === index
                                                        ? "border-primary bg-primary/5 shadow-lg"
                                                        : "border-muted bg-card"
                                                )}
                                            >
                                                {starter}
                                            </button>
                                        </AnimatedBubble>
                                    ))}
                                </div>
                            </div>

                            {/* Custom message option */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <MessageCircle className="h-4 w-4" />
                                    <span>Or write your own</span>
                                </div>
                                <Textarea
                                    placeholder="Type a custom message..."
                                    value={customMessage}
                                    onChange={(e) => {
                                        setCustomMessage(e.target.value);
                                        setSelectedStarter(null);
                                    }}
                                    className="resize-none"
                                    rows={3}
                                />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {!showSuccess && (
                    <DialogFooter>
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSend}
                            disabled={isSending || (selectedStarter === null && !customMessage.trim())}
                            className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                        >
                            {isSending ? (
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                                <Send className="h-4 w-4 mr-2" />
                            )}
                            Send Intro
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
