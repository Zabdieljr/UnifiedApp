'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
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
type Translate = (key: string, values?: Record<string, string>) => string;

const generateConversationStarters = (member: MemberProfile, t: Translate, currentUserName?: string): string[] => {
    const name = member.displayName?.split(' ')[0] || t('there');
    const starters = [t('starter1', { name }), t('starter2', { name }), t('starter3', { name })];

    // Add expertise-specific starters
    if (member.expertise && member.expertise.length > 0) {
        const expertise = member.expertise[0];
        starters.push(t('starterExpertise', { name, expertise }));
    }

    // Add location-specific starter
    if (member.location) {
        starters.push(t('starterLocation', { name, location: member.location }));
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
    const t = useTranslations('members.card');
    const tc = useTranslations('common');
    const [selectedStarter, setSelectedStarter] = useState<number | null>(null);
    const [customMessage, setCustomMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const starters = generateConversationStarters(member, t as Translate, currentUserName);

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
                        {t('introTitle')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('introBody')}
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
                            <p className="text-lg font-semibold">{t('sentTitle')}</p>
                            <p className="text-sm text-muted-foreground">
                                {t('sentBody', { name: member.displayName })}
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
                                        {t('online')}
                                    </Badge>
                                )}
                            </div>

                            {/* Magic suggestions */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Wand2 className="h-4 w-4" />
                                    <span>{t('pickStarter')}</span>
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
                                    <span>{t('writeOwn')}</span>
                                </div>
                                <Textarea
                                    placeholder={t('customPlaceholder')}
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
                            {tc('cancel')}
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
                            {t('sendIntro')}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
