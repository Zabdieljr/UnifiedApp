'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Video, Phone, Search, Loader2, Sparkles, Check, X } from 'lucide-react';
import { useUser } from '@/firebase';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { useToast } from '@/hooks/use-toast';
import { createInstantCallAction, getUsersForCallAction } from '@/app/actions/consultation-actions';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface UserItem {
    id: string;
    name: string;
    photoURL?: string;
}

export default function InstantCallPage() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();

    const [users, setUsers] = useState<UserItem[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isCalling, setIsCalling] = useState(false);

    // Fetch users on mount
    useEffect(() => {
        async function load() {
            const { users: fetchedUsers } = await getUsersForCallAction(await getIdTokenOrThrow());
            // Filter out the current user
            const otherUsers = fetchedUsers.filter(u => u.id !== user?.uid);
            setUsers(otherUsers);
            setFilteredUsers(otherUsers);
            setIsLoading(false);
        }
        if (user) load();
    }, [user]);

    // Filter users by search
    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredUsers(users);
        } else {
            const q = searchQuery.toLowerCase();
            setFilteredUsers(users.filter(u => u.name.toLowerCase().includes(q)));
        }
    }, [searchQuery, users]);

    const handleCall = async () => {
        if (!selectedUser || !user) return;

        setIsCalling(true);

        try {
            const result = await createInstantCallAction(await getIdTokenOrThrow(), {
                hostName: user.displayName || 'Host',
                guestId: selectedUser.id,
                guestName: selectedUser.name,
                topic: 'Instant Call'
            });

            if (result.success && result.consultationId) {
                toast({
                    title: '📞 Calling...',
                    description: `Connecting with ${selectedUser.name}`,
                });
                router.push(`/video-consultations/${result.consultationId}`);
            } else {
                toast({
                    title: 'Error',
                    description: result.error || 'Failed to initiate call',
                    variant: 'destructive'
                });
                setIsCalling(false);
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Something went wrong',
                variant: 'destructive'
            });
            setIsCalling(false);
        }
    };

    if (isCalling) {
        return (
            <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center space-y-6"
                >
                    <div className="relative mx-auto">
                        <Avatar className="h-32 w-32 ring-4 ring-primary/30">
                            <AvatarImage src={selectedUser?.photoURL} />
                            <AvatarFallback className="text-4xl bg-primary/20 text-primary">
                                {selectedUser?.name?.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <motion.div
                            className="absolute inset-0 rounded-full border-4 border-primary"
                            animate={{ scale: [1, 1.2, 1], opacity: [1, 0, 1] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                        />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold">Calling {selectedUser?.name}...</h2>
                        <p className="text-muted-foreground">Waiting for them to join</p>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '0ms' }} />
                        <div className="h-2 w-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '150ms' }} />
                        <div className="h-2 w-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '300ms' }} />
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center p-4">
            <Card className="w-full max-w-lg border-0 shadow-2xl bg-gradient-to-b from-card to-background overflow-hidden">
                <CardHeader className="text-center pb-2 relative">
                    <div className="absolute top-4 right-4">
                        <Badge variant="outline" className="gap-1 bg-primary/10 text-primary border-primary/30">
                            <Sparkles className="h-3 w-3" />
                            Instant
                        </Badge>
                    </div>
                    <div className="mx-auto h-16 w-16 bg-gradient-to-br from-primary to-violet-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                        <Phone className="h-8 w-8 text-white" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Start a Call</CardTitle>
                    <CardDescription>
                        Pick someone and call them instantly
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search users..."
                            className="pl-10 bg-secondary/50 border-0 focus-visible:ring-primary/50"
                        />
                    </div>

                    {/* User List */}
                    <ScrollArea className="h-64 rounded-xl border bg-secondary/30 p-2">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                                No users found
                            </div>
                        ) : (
                            <div className="space-y-1">
                                <AnimatePresence>
                                    {filteredUsers.map((u, i) => (
                                        <motion.button
                                            key={u.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.03 }}
                                            onClick={() => setSelectedUser(selectedUser?.id === u.id ? null : u)}
                                            className={cn(
                                                "w-full flex items-center gap-3 p-3 rounded-lg transition-all text-left",
                                                selectedUser?.id === u.id
                                                    ? "bg-primary text-primary-foreground"
                                                    : "hover:bg-secondary"
                                            )}
                                        >
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage src={u.photoURL} />
                                                <AvatarFallback>{u.name?.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium flex-1 truncate">{u.name}</span>
                                            {selectedUser?.id === u.id && (
                                                <Check className="h-4 w-4" />
                                            )}
                                        </motion.button>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </ScrollArea>

                    {/* Call Button */}
                    <Button
                        className="w-full h-14 text-lg font-semibold gap-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg"
                        disabled={!selectedUser}
                        onClick={handleCall}
                    >
                        <Phone className="h-5 w-5" />
                        {selectedUser ? `Call ${selectedUser.name}` : 'Select a user to call'}
                    </Button>

                    {/* Footer */}
                    <div className="pt-2 text-center text-xs text-muted-foreground">
                        <p>The person you call will receive a notification to join</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
