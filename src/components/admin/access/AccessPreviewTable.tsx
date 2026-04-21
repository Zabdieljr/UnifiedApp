'use client';

import { FoundUser } from '@/lib/firebase/access';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserCheck, UserX, Mail } from 'lucide-react';

interface AccessPreviewTableProps {
    found: FoundUser[];
    notFound: string[];
}

export function AccessPreviewTable({ found, notFound }: AccessPreviewTableProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Existing app users */}
            <div className="rounded-xl border bg-card">
                <div className="flex items-center gap-2 p-4 border-b">
                    <UserCheck className="h-4 w-4 text-green-500" />
                    <span className="font-medium text-sm">App Users</span>
                    <Badge variant="secondary" className="ml-auto bg-green-500/10 text-green-600">
                        {found.length}
                    </Badge>
                </div>
                <ScrollArea className="h-64">
                    <div className="p-2 space-y-1">
                        {found.length === 0 && (
                            <p className="text-center text-xs text-muted-foreground py-8">None found</p>
                        )}
                        {found.map(u => (
                            <div key={u.uid} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted/50">
                                <Avatar className="h-7 w-7 shrink-0">
                                    <AvatarFallback className="text-xs">
                                        {u.displayName.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium truncate">{u.displayName}</p>
                                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </div>

            {/* Emails with no account */}
            <div className="rounded-xl border bg-card">
                <div className="flex items-center gap-2 p-4 border-b">
                    <UserX className="h-4 w-4 text-amber-500" />
                    <span className="font-medium text-sm">No Account</span>
                    <Badge variant="secondary" className="ml-auto bg-amber-500/10 text-amber-600">
                        {notFound.length}
                    </Badge>
                </div>
                <ScrollArea className="h-64">
                    <div className="p-2 space-y-1">
                        {notFound.length === 0 && (
                            <p className="text-center text-xs text-muted-foreground py-8">All emails matched</p>
                        )}
                        {notFound.map(email => (
                            <div key={email} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted/50">
                                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                                <p className="text-sm text-muted-foreground truncate">{email}</p>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                {notFound.length > 0 && (
                    <p className="px-4 pb-3 text-xs text-muted-foreground">
                        These buyers have no app account yet. Send them an invite link separately.
                    </p>
                )}
            </div>
        </div>
    );
}
