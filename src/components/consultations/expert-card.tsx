'use client';

import { useState } from 'react';
import { ConsultantProfile } from '@/types/video-consultation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Video, Shield, Star, Edit, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { ConsultantAdminDialog } from './consultant-admin-dialog';

interface ExpertCardProps {
    consultant: ConsultantProfile;
    onBook: () => void;
    isAdmin?: boolean;
    onUpdate?: () => void;
}

export function ExpertCard({ consultant, onBook, isAdmin = false, onUpdate }: ExpertCardProps) {
    const [showAdminDialog, setShowAdminDialog] = useState(false);

    const getInitials = (name?: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?';

    return (
        <>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }} className="relative group">
                {/* Admin Management Trigger */}
                {isAdmin && (
                    <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                            variant="secondary"
                            size="icon"
                            className="h-8 w-8 rounded-full shadow-lg bg-white/90 hover:bg-white"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowAdminDialog(true);
                            }}
                        >
                            <Settings className="h-4 w-4 text-slate-700" />
                        </Button>
                    </div>
                )}

                <Card className="h-full hover:shadow-lg transition-all overflow-hidden border-2 border-transparent hover:border-primary/5">
                    <CardContent className="p-5">
                        <div className="flex items-start gap-4 mb-4">
                            <Avatar className="h-14 w-14 ring-2 ring-background shadow">
                                <AvatarImage src={consultant.photoURL} />
                                <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-lg">
                                    {getInitials(consultant.displayName)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-semibold truncate">{consultant.displayName}</h4>
                                    {consultant.badges.includes('verified') && <Shield className="h-4 w-4 text-blue-500 shrink-0" />}
                                </div>
                                <p className="text-sm text-muted-foreground">{consultant.title}</p>
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2 h-10">{consultant.bio}</p>
                        <div className="flex flex-wrap gap-1.5 mb-4 h-12 overflow-hidden content-start">
                            {consultant.specialty.slice(0, 3).map((spec) => (
                                <Badge key={spec} variant="secondary" className="text-xs bg-slate-100 text-slate-600 hover:bg-slate-200">{spec}</Badge>
                            ))}
                        </div>
                        <div className="flex items-center justify-between text-sm mb-4 pt-2 border-t">
                            <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                                <span className="font-medium">{consultant.rating}</span>
                                <span className="text-muted-foreground">({consultant.totalConsultations})</span>
                            </div>
                            {consultant.hourlyRate && <div className="font-semibold text-primary">${consultant.hourlyRate}/hr</div>}
                        </div>
                        <Button onClick={onBook} className="w-full gap-2 font-medium bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg transition-all">
                            <Video className="h-4 w-4" />
                            Book Consultation
                        </Button>
                    </CardContent>
                </Card>
            </motion.div>

            {/* Admin Dialog */}
            {isAdmin && (
                <ConsultantAdminDialog
                    consultant={consultant}
                    open={showAdminDialog}
                    onClose={() => setShowAdminDialog(false)}
                    onUpdate={onUpdate}
                />
            )}
        </>
    );
}
