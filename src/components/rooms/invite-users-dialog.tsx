'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, UserPlus, Check, Users, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface User {
    id: string;
    name: string;
    displayName?: string;
    photoURL?: string;
    avatarUrl?: string;
    role?: string;
}

interface InviteUsersDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onInvite: (userId: string) => Promise<void>;
    invitedUsers: string[];
    roomTitle: string;
}

export function InviteUsersDialog({
    open,
    onOpenChange,
    onInvite,
    invitedUsers,
    roomTitle,
}: InviteUsersDialogProps) {
    const t = useTranslations('room.tools');
    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [invitingUser, setInvitingUser] = useState<string | null>(null);
    const [justInvited, setJustInvited] = useState<Set<string>>(new Set());

    // Fetch users when dialog opens or search changes
    useEffect(() => {
        if (!open) return;

        const fetchUsers = async () => {
            setIsLoading(true);
            try {
                // Fetch users from the API
                const response = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}&limit=20`);
                if (response.ok) {
                    const data = await response.json();
                    setUsers(data.users || []);
                } else {
                    // Fallback: try to fetch from Firestore directly via an action
                    setUsers([]);
                }
            } catch (error) {
                console.error('Error fetching users:', error);
                setUsers([]);
            }
            setIsLoading(false);
        };

        const debounce = setTimeout(fetchUsers, 300);
        return () => clearTimeout(debounce);
    }, [open, searchQuery]);

    const handleInvite = useCallback(async (userId: string) => {
        setInvitingUser(userId);
        try {
            await onInvite(userId);
            setJustInvited(prev => new Set(prev).add(userId));
        } catch (error) {
            console.error('Error inviting user:', error);
        }
        setInvitingUser(null);
    }, [onInvite]);

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const isUserInvited = (userId: string) => {
        return invitedUsers.includes(userId) || justInvited.has(userId);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                            <UserPlus className="h-4 w-4 text-white" />
                        </div>
                        {t('inviteTitle')}
                    </DialogTitle>
                    <DialogDescription>
                        Invite community members to join "{roomTitle}"
                    </DialogDescription>
                </DialogHeader>

                {/* Search Input */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('searchMembers')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>

                {/* User List */}
                <ScrollArea className="h-[300px] pr-4">
                    {isLoading ? (
                        <div className="space-y-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-3">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <div className="flex-1">
                                        <Skeleton className="h-4 w-32 mb-1" />
                                        <Skeleton className="h-3 w-20" />
                                    </div>
                                    <Skeleton className="h-8 w-20" />
                                </div>
                            ))}
                        </div>
                    ) : users.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                            <Users className="h-12 w-12 text-muted-foreground/50 mb-3" />
                            <p className="text-muted-foreground">
                                {searchQuery
                                    ? t('noMatch')
                                    : t('noMembers')}
                            </p>
                        </div>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            <div className="space-y-2">
                                {users.map((user) => {
                                    const invited = isUserInvited(user.id);
                                    const isInviting = invitingUser === user.id;
                                    const userName = user.name || user.displayName || t('unknownUser');
                                    const userPhoto = user.photoURL || user.avatarUrl;

                                    return (
                                        <motion.div
                                            key={user.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className={cn(
                                                "flex items-center gap-3 p-3 rounded-lg transition-colors",
                                                invited
                                                    ? "bg-green-500/10"
                                                    : "hover:bg-muted"
                                            )}
                                        >
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage src={userPhoto} />
                                                <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-sm">
                                                    {getInitials(userName)}
                                                </AvatarFallback>
                                            </Avatar>

                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium truncate">{userName}</p>
                                                {user.role && (
                                                    <Badge variant="secondary" className="text-xs">
                                                        {user.role}
                                                    </Badge>
                                                )}
                                            </div>

                                            {invited ? (
                                                <Badge className="bg-green-500 text-white gap-1">
                                                    <Check className="h-3 w-3" />
                                                    {t('invited')}
                                                </Badge>
                                            ) : (
                                                <Button
                                                    size="sm"
                                                    onClick={() => handleInvite(user.id)}
                                                    disabled={isInviting}
                                                    className="gap-1"
                                                >
                                                    {isInviting ? (
                                                        <motion.div
                                                            animate={{ rotate: 360 }}
                                                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                                            className="h-4 w-4 border-2 border-white border-t-transparent rounded-full"
                                                        />
                                                    ) : (
                                                        <>
                                                            <UserPlus className="h-4 w-4" />
                                                            {t('invite')}
                                                        </>
                                                    )}
                                                </Button>
                                            )}
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </AnimatePresence>
                    )}
                </ScrollArea>

                {/* Footer */}
                <div className="flex justify-between items-center pt-2 border-t">
                    <p className="text-sm text-muted-foreground">
                        {justInvited.size > 0 && `${justInvited.size} new invite(s) sent`}
                    </p>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t('done')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
