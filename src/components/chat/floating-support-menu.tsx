'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import {
    MessageSquare,
    Link2,
    GraduationCap,
    UserPlus,
    X,
    Sparkles,
    Circle,
} from 'lucide-react';
import { useChatStore } from '@/hooks/use-chat-store';
import { useUser } from '@/firebase';
import { useTotalUnreadCount } from '@/hooks/use-total-unread-count';
import { usePermissions } from '@/hooks/use-permissions';
import { ChatWidget } from './chat-widget';
import { ContactDialog } from './contact-dialog';
import { usePathname, useRouter } from 'next/navigation';
import { isImmersiveRoute } from '@/lib/immersive-route';
import { useToast } from '@/hooks/use-toast';
import { useGuidedTour } from '@/hooks/use-guided-tour';
import { cn } from '@/lib/utils';
import { getSupportAvailabilityAction, type SupportAgentStatus } from '@/app/actions/agent-availability-actions';

interface MenuItem {
    id: string;
    label: string;
    description: string;
    icon: React.ReactNode;
    onClick: () => void;
    hidden?: boolean;
    color: string;
    statusIndicator?: 'online' | 'offline' | 'busy';
}

export function FloatingSupportMenu() {
    const { user } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const { isChatOpen, openChat, closeChat } = useChatStore();
    const totalUnreadCount = useTotalUnreadCount(user?.uid);
    const { hasPermission, isLoading } = usePermissions();
    const pathname = usePathname();
    const t = useTranslations('support');

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isContactOpen, setIsContactOpen] = useState(false);
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [supportStatus, setSupportStatus] = useState<SupportAgentStatus | null>(null);

    const canUseChatBox = hasPermission('ChatBox', 'view');

    // Fetch support availability status
    useEffect(() => {
        const fetchStatus = async () => {
            const result = await getSupportAvailabilityAction();
            setSupportStatus(result.status);
        };
        fetchStatus();
        // Refresh every 30 seconds
        const interval = setInterval(fetchStatus, 30000);
        return () => clearInterval(interval);
    }, []);

    // Guided tour integration
    const { startTour } = useGuidedTour({
        onComplete: () => {
            toast({
                title: t('tourDone'),
                description: t('tourDoneBody'),
            });
        },
    });

    const handleChatOnline = () => {
        setIsMenuOpen(false);
        openChat();
    };

    const handleContactUs = () => {
        setIsMenuOpen(false);
        setIsContactOpen(true);
    };

    const handleGuidedTour = () => {
        setIsMenuOpen(false);
        // Small delay to let menu close animation finish
        setTimeout(() => {
            startTour();
        }, 300);
    };

    const handleRegister = () => {
        setIsMenuOpen(false);
        if (user) {
            router.push('/dashboard');
        } else {
            router.push('/register');
        }
    };

    const menuItems: MenuItem[] = [
        {
            id: 'chat',
            label: supportStatus?.isOnline ? t('chatOnline') : t('chatOffline'),
            description: supportStatus?.isOnline
                ? t('available', { name: supportStatus.agentName || t('supportName') })
                : t('leaveMessage'),
            icon: <MessageSquare className="h-5 w-5" />,
            onClick: handleChatOnline,
            hidden: !canUseChatBox,
            color: 'emerald',
            statusIndicator: supportStatus?.isOnline ? 'online' : 'offline',
        },
        {
            id: 'contact',
            label: t('contact'),
            description: t('contactBody'),
            icon: <Link2 className="h-5 w-5" />,
            onClick: handleContactUs,
            color: 'blue',
        },
        {
            id: 'tour',
            label: t('tour'),
            description: t('tourBody'),
            icon: <GraduationCap className="h-5 w-5" />,
            onClick: handleGuidedTour,
            color: 'purple',
        },
        {
            id: 'register',
            label: user ? t('dashboard') : t('register'),
            description: user ? t('dashboardBody') : t('registerBody'),
            icon: <UserPlus className="h-5 w-5" />,
            onClick: handleRegister,
            color: 'orange',
        },
    ];

    const visibleMenuItems = menuItems.filter(item => !item.hidden);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isMenuOpen) return;

            switch (e.key) {
                case 'Escape':
                    setIsMenuOpen(false);
                    setFocusedIndex(-1);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    setFocusedIndex(prev =>
                        prev <= 0 ? visibleMenuItems.length - 1 : prev - 1
                    );
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    setFocusedIndex(prev =>
                        prev >= visibleMenuItems.length - 1 ? 0 : prev + 1
                    );
                    break;
                case 'Enter':
                    if (focusedIndex >= 0) {
                        visibleMenuItems[focusedIndex].onClick();
                    }
                    break;
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isMenuOpen, focusedIndex, visibleMenuItems]);

    // Reset focus when menu closes
    useEffect(() => {
        if (!isMenuOpen) {
            setFocusedIndex(-1);
        }
    }, [isMenuOpen]);

    // Animation variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.08,
                delayChildren: 0.05,
            },
        },
        exit: {
            opacity: 0,
            transition: {
                staggerChildren: 0.05,
                staggerDirection: -1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20, scale: 0.8 },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { type: 'spring', stiffness: 300, damping: 24 },
        },
        exit: {
            opacity: 0,
            y: 10,
            scale: 0.8,
            transition: { duration: 0.15 },
        },
    };

    const fabVariants = {
        closed: { rotate: 0 },
        open: { rotate: 45 },
    };

    const getColorClasses = (color: string) => {
        const colors: Record<string, string> = {
            emerald: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/50',
            blue: 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/50',
            purple: 'text-purple-600 bg-purple-50 dark:bg-purple-900/30 group-hover:bg-purple-100 dark:group-hover:bg-purple-900/50',
            orange: 'text-orange-600 bg-orange-50 dark:bg-orange-900/30 group-hover:bg-orange-100 dark:group-hover:bg-orange-900/50',
        };
        return colors[color] || colors.emerald;
    };

    // Hidden inside rooms/streams so it never covers the room controls (Leave / End)
    if (isLoading || isImmersiveRoute(pathname)) return null;

    return (
        <TooltipProvider delayDuration={300}>
            {/* Chat Widget Overlay */}
            <AnimatePresence>
                {isChatOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 50, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="fixed bottom-[calc(10rem+env(safe-area-inset-bottom))] md:bottom-24 right-4 z-50 w-[calc(100vw-2rem)] h-[calc(100dvh-14rem)] md:h-[calc(100vh-8rem)] sm:w-[700px] sm:h-[600px] bg-card/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                    >
                        <ChatWidget onClose={closeChat} />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Contact Dialog */}
            <ContactDialog open={isContactOpen} onOpenChange={setIsContactOpen} />

            {/* Floating Support Menu */}
            <div
                className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-4 right-4 z-50 flex flex-col items-end gap-3"
                data-tour="support-menu"
            >
                {/* Menu Items */}
                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            variants={containerVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            className="flex flex-col items-end gap-2"
                            role="menu"
                            aria-label={t('options')}
                        >
                            {visibleMenuItems.map((item, index) => (
                                <Tooltip key={item.id}>
                                    <TooltipTrigger asChild>
                                        <motion.button
                                            variants={itemVariants}
                                            onClick={item.onClick}
                                            className={cn(
                                                "flex items-center gap-3 rounded-full pl-5 pr-4 py-3 shadow-lg cursor-pointer transition-all",
                                                // Glassmorphism effect
                                                "bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl",
                                                "border border-white/30 dark:border-zinc-700/50",
                                                "hover:shadow-xl hover:bg-white/90 dark:hover:bg-zinc-900/90",
                                                // Focus state
                                                focusedIndex === index && "ring-2 ring-emerald-500 ring-offset-2",
                                                "group"
                                            )}
                                            whileHover={{ scale: 1.02, x: -4 }}
                                            whileTap={{ scale: 0.98 }}
                                            role="menuitem"
                                            tabIndex={isMenuOpen ? 0 : -1}
                                            onFocus={() => setFocusedIndex(index)}
                                        >
                                            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                                {item.label}
                                            </span>
                                            <div className={cn(
                                                "h-10 w-10 rounded-full flex items-center justify-center transition-colors relative",
                                                getColorClasses(item.color)
                                            )}>
                                                {item.icon}
                                                {/* Online/Offline status indicator */}
                                                {item.statusIndicator && (
                                                    <span className={cn(
                                                        "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-900",
                                                        item.statusIndicator === 'online' && "bg-emerald-500 animate-pulse",
                                                        item.statusIndicator === 'offline' && "bg-zinc-400",
                                                        item.statusIndicator === 'busy' && "bg-amber-500"
                                                    )} />
                                                )}
                                            </div>
                                        </motion.button>
                                    </TooltipTrigger>
                                    <TooltipContent side="left" className="max-w-[200px]">
                                        <p>{item.description}</p>
                                    </TooltipContent>
                                </Tooltip>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main FAB */}
                <motion.div className="relative">
                    {/* Pulse ring animation when closed */}
                    {!isMenuOpen && !isChatOpen && (
                        <motion.div
                            className="absolute inset-0 rounded-full bg-emerald-500/30"
                            animate={{
                                scale: [1, 1.2, 1],
                                opacity: [0.5, 0, 0.5],
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: 'easeInOut',
                            }}
                        />
                    )}

                    <motion.div
                        animate={
                            totalUnreadCount > 0 && !isMenuOpen && !isChatOpen
                                ? {
                                    y: ['0%', '-8%', '0%'],
                                    transition: {
                                        duration: 1.5,
                                        repeat: Infinity,
                                        ease: 'easeInOut',
                                    },
                                }
                                : {}
                        }
                    >
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    size="icon"
                                    className={cn(
                                        "rounded-full w-14 h-14 shadow-lg text-white relative overflow-hidden",
                                        // Gradient background
                                        "bg-gradient-to-br from-emerald-500 to-emerald-700",
                                        "hover:from-emerald-600 hover:to-emerald-800",
                                        // Glassmorphism glow
                                        "before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-t before:from-white/0 before:to-white/20"
                                    )}
                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                    aria-label={isMenuOpen ? t('closeMenu') : t('openMenu')}
                                    aria-expanded={isMenuOpen}
                                    aria-haspopup="menu"
                                >
                                    <motion.div
                                        variants={fabVariants}
                                        animate={isMenuOpen ? 'open' : 'closed'}
                                        transition={{ duration: 0.2 }}
                                        className="relative z-10"
                                    >
                                        {isMenuOpen ? (
                                            <X className="h-6 w-6" />
                                        ) : (
                                            <Sparkles className="h-6 w-6" />
                                        )}
                                    </motion.div>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="left">
                                <p>{isMenuOpen ? t('closeMenu') : t('needHelp')}</p>
                            </TooltipContent>
                        </Tooltip>
                    </motion.div>

                    {/* Unread Badge */}
                    <AnimatePresence>
                        {totalUnreadCount > 0 && !isMenuOpen && !isChatOpen && (
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                            >
                                <Badge className="absolute -top-1 -right-1 h-6 min-w-6 flex items-center justify-center pointer-events-none bg-red-500 text-white border-2 border-white dark:border-zinc-900 shadow-lg">
                                    {totalUnreadCount > 9 ? '9+' : totalUnreadCount}
                                </Badge>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </TooltipProvider>
    );
}
