'use client';

import { useState } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { ConsultantProfile } from '@/types/video-consultation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AvailabilityManager } from './availability-manager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, User as UserIcon, Calendar, BarChart } from 'lucide-react';
import { updateConsultantProfileAction } from '@/app/actions/consultation-actions'; // We need to create this
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ConsultantReports } from './consultant-reports';

interface ConsultantAdminDialogProps {
    consultant: ConsultantProfile;
    open: boolean;
    onClose: () => void;
    onUpdate?: () => void;
}

export function ConsultantAdminDialog({ consultant: initialData, open, onClose, onUpdate }: ConsultantAdminDialogProps) {
    const { toast } = useToast();
    const [consultant, setConsultant] = useState(initialData);
    const [isSaving, setIsSaving] = useState(false);

    const handleSaveProfile = async () => {
        setIsSaving(true);
        try {
            const result = await updateConsultantProfileAction(await getIdTokenOrThrow(), consultant.userId, consultant);
            if (result.success) {
                toast({ title: 'Profile Updated', description: 'Consultant details saved.' });
                if (onUpdate) onUpdate();
                onClose();
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to update profile' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Manage Consultant: {initialData.displayName}</DialogTitle>
                    <DialogDescription>Full control over profile, schedule, and reports.</DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="profile" className="flex-1 flex flex-col overflow-hidden">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="profile" className="gap-2"><UserIcon className="h-4 w-4" /> Profile</TabsTrigger>
                        <TabsTrigger value="schedule" className="gap-2"><Calendar className="h-4 w-4" /> Schedule</TabsTrigger>
                        <TabsTrigger value="reports" className="gap-2"><BarChart className="h-4 w-4" /> Reports</TabsTrigger>
                    </TabsList>

                    {/* Profile Tab */}
                    <TabsContent value="profile" className="flex-1 overflow-auto mt-4 px-1">
                        <ScrollArea className="h-[500px] pr-4">
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Display Name</Label>
                                        <Input
                                            value={consultant.displayName}
                                            onChange={(e) => setConsultant({ ...consultant, displayName: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Title</Label>
                                        <Input
                                            value={consultant.title}
                                            onChange={(e) => setConsultant({ ...consultant, title: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Bio</Label>
                                    <Textarea
                                        className="h-32"
                                        value={consultant.bio}
                                        onChange={(e) => setConsultant({ ...consultant, bio: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Hourly Rate ($)</Label>
                                        <Input
                                            type="number"
                                            value={consultant.hourlyRate}
                                            onChange={(e) => setConsultant({ ...consultant, hourlyRate: Number(e.target.value) })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Response Time</Label>
                                        <Input
                                            value={consultant.responseTime}
                                            onChange={(e) => setConsultant({ ...consultant, responseTime: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Specialties (comma separated)</Label>
                                    <Input
                                        value={consultant.specialty.join(', ')}
                                        onChange={(e) => setConsultant({ ...consultant, specialty: e.target.value.split(',').map(s => s.trim()) })}
                                    />
                                </div>

                                <Button onClick={handleSaveProfile} disabled={isSaving} className="w-full">
                                    {isSaving ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                                    Save Profile Changes
                                </Button>
                            </div>
                        </ScrollArea>
                    </TabsContent>

                    {/* Schedule Tab */}
                    <TabsContent value="schedule" className="flex-1 overflow-auto mt-4">
                        <ScrollArea className="h-[500px] pr-4">
                            <AvailabilityManager userId={consultant.userId} isAdmin={true} />
                        </ScrollArea>
                    </TabsContent>

                    {/* Reports Tab */}
                    <TabsContent value="reports" className="flex-1 mt-4">
                        <div className="h-full overflow-y-auto px-1">
                            <ConsultantReports userId={consultant.userId} />
                        </div>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
