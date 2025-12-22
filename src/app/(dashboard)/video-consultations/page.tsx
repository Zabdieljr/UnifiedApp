'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    Consultation,
    ConsultantProfile,
    CONSULTATION_DURATIONS,
    BookingRequest
} from '@/types/video-consultation';
import { PaymentMethod } from '@/types/credits';
import { getExpertsAction, getUserConsultationsAction, bookConsultationAction, getUserCreditsAction } from '@/app/actions/consultation-actions';
import { getPaymentMethodsAction } from '@/app/actions/credit-actions';
import { ConsultationCard } from '@/components/consultations/consultation-card';
import { ConsultationBooking } from '@/components/consultations/consultation-booking';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Video,
    Search,
    Calendar,
    Clock,
    Star,
    Sparkles,
    Play,
    Shield,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// Mock consultants
function generateMockConsultants(): ConsultantProfile[] {
    return [
        {
            userId: 'consultant-1',
            displayName: 'Dr. Sarah Chen',
            photoURL: undefined,
            title: 'Senior Business Advisor',
            specialty: ['Strategy', 'Leadership', 'Scaling'],
            bio: 'Former Fortune 500 executive with 15+ years helping startups grow.',
            rating: 4.9,
            totalConsultations: 342,
            hourlyRate: 150,
            availability: [
                { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true },
                { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', isAvailable: true },
                { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', isAvailable: true },
                { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', isAvailable: true },
                { dayOfWeek: 5, startTime: '09:00', endTime: '15:00', isAvailable: true },
            ],
            badges: ['verified', 'top-rated', 'fast-responder'],
            responseTime: 'Usually responds within 2 hours',
        },
        {
            userId: 'consultant-2',
            displayName: 'Marcus Johnson',
            photoURL: undefined,
            title: 'Technical Architect',
            specialty: ['System Design', 'Cloud', 'DevOps'],
            bio: 'Ex-Google engineer specializing in scalable architecture.',
            rating: 4.8,
            totalConsultations: 187,
            hourlyRate: 200,
            availability: [
                { dayOfWeek: 1, startTime: '10:00', endTime: '18:00', isAvailable: true },
                { dayOfWeek: 3, startTime: '10:00', endTime: '18:00', isAvailable: true },
                { dayOfWeek: 5, startTime: '10:00', endTime: '16:00', isAvailable: true },
            ],
            badges: ['verified', 'expert'],
            responseTime: 'Usually responds within 4 hours',
        },
        {
            userId: 'consultant-3',
            displayName: 'Emily Rodriguez',
            photoURL: undefined,
            title: 'Marketing Strategist',
            specialty: ['Growth', 'Branding', 'Social Media'],
            bio: 'Helped 50+ startups achieve product-market fit.',
            rating: 4.7,
            totalConsultations: 256,
            hourlyRate: 120,
            availability: [
                { dayOfWeek: 2, startTime: '08:00', endTime: '16:00', isAvailable: true },
                { dayOfWeek: 4, startTime: '08:00', endTime: '16:00', isAvailable: true },
            ],
            badges: ['verified'],
            responseTime: 'Usually responds within 1 hour',
        },
    ];
}

// Mock consultations
function generateMockConsultations(): Consultation[] {
    const now = new Date();
    return [
        {
            id: 'consult-1',
            type: 'one-on-one',
            status: 'scheduled',
            consultantId: 'consultant-2',
            consultantName: 'Marcus Johnson',
            clientId: 'current-user',
            clientName: 'You',
            participants: [],
            scheduledAt: new Date(now.getTime() + 2 * 60 * 60000),
            duration: 45,
            timezone: 'America/New_York',
            topic: 'Architecture Review for New Feature',
            isRecordingEnabled: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            peakParticipants: 0,
            handsRaisedCount: 0,
            reactionsCount: 0,
        },
        {
            id: 'consult-2',
            type: 'one-on-one',
            status: 'completed',
            consultantId: 'consultant-3',
            consultantName: 'Emily Rodriguez',
            clientId: 'current-user',
            clientName: 'You',
            participants: [],
            scheduledAt: new Date(now.getTime() - 24 * 60 * 60000),
            duration: 30,
            timezone: 'America/New_York',
            topic: 'Brand Positioning Workshop',
            startedAt: new Date(now.getTime() - 24 * 60 * 60000),
            endedAt: new Date(now.getTime() - 24 * 60 * 60000 + 30 * 60000),
            actualDuration: 32,
            isRecordingEnabled: true,
            recordingUrl: '/recordings/consult-2.mp4',
            aiSummary: 'Discussed brand positioning for the new product launch. Key decisions: focus on premium segment, emphasize sustainability...',
            actionItems: ['Update brand guidelines', 'Create new tagline options'],
            rating: 5,
            createdAt: new Date(),
            updatedAt: new Date(),
            peakParticipants: 2,
            handsRaisedCount: 0,
            reactionsCount: 0,
        },
    ];
}

// Consultant card
function ConsultantCard({ consultant, onBook }: { consultant: ConsultantProfile; onBook: () => void }) {
    const getInitials = (name?: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?';

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }}>
            <Card className="h-full hover:shadow-lg transition-all">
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
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{consultant.bio}</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                        {consultant.specialty.slice(0, 3).map((spec) => (
                            <Badge key={spec} variant="secondary" className="text-xs">{spec}</Badge>
                        ))}
                    </div>
                    <div className="flex items-center justify-between text-sm mb-4">
                        <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                            <span className="font-medium">{consultant.rating}</span>
                            <span className="text-muted-foreground">({consultant.totalConsultations})</span>
                        </div>
                        {consultant.hourlyRate && <div className="font-semibold text-primary">${consultant.hourlyRate}/hr</div>}
                    </div>
                    <Button onClick={onBook} className="w-full gap-2">
                        <Video className="h-4 w-4" />
                        Book Consultation
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );
}

export default function VideoConsultationsPage() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();
    const [consultants, setConsultants] = useState<ConsultantProfile[]>([]);
    const [consultations, setConsultations] = useState<Consultation[]>([]);
    const [userCredits, setUserCredits] = useState<number>(0);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedConsultant, setSelectedConsultant] = useState<ConsultantProfile | null>(null);

    const loadData = async () => {
        if (!user) return;
        setIsLoading(true);

        try {
            const [expertsRes, consultationsRes] = await Promise.all([
                getExpertsAction(),
                getUserConsultationsAction(user.uid),
            ]);

            if (user.uid) {
                // Fetch user data in parallel
                const [creditsResult, paymentMethodsResult] = await Promise.all([
                    getUserCreditsAction(user.uid),
                    getPaymentMethodsAction(user.uid)
                ]);

                if (creditsResult.credits !== undefined) {
                    setUserCredits(creditsResult.credits);
                }
                setPaymentMethods(paymentMethodsResult);
            }
            if (expertsRes.experts) setConsultants(expertsRes.experts);
            if (consultationsRes.consultations) setConsultations(consultationsRes.consultations);

        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Failed to load data', variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [user]);

    const upcomingConsultations = consultations.filter(c => c.status === 'scheduled' || c.status === 'in-progress');
    const pastConsultations = consultations.filter(c => c.status === 'completed' || c.status === 'cancelled');

    const handleBook = async (booking: BookingRequest) => {
        if (!user) return;

        try {
            const result = await bookConsultationAction({
                ...booking,
                userId: user.uid,
                userName: user.displayName || 'User',
            });

            if (result.success) {
                toast({ title: 'Consultation Booked! 🎉', description: 'You\'ll receive a confirmation email shortly.' });
                setSelectedConsultant(null);
                loadData(); // Refresh list
            } else {
                toast({ title: 'Error', description: result.error || 'Failed to book', variant: 'destructive' });
            }
        } catch (error) {
            toast({ title: 'Error', description: 'Something went wrong', variant: 'destructive' });
        }
    };

    const handleJoinCall = (id: string) => router.push(`/video-consultations/${id}`);

    return (
        <div className="space-y-8">
            {/* Hero */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-8 text-white">
                <div className="absolute inset-0 opacity-20">
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                </div>
                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                <Video className="h-6 w-6" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold">Video Consultations</h1>
                                <p className="text-white/80">Connect 1-on-1 with experts via live video</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 mt-4">
                            {upcomingConsultations.length > 0 && (
                                <Badge className="bg-white/20 text-white border-white/30 gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {upcomingConsultations.length} Upcoming
                                </Badge>
                            )}
                        </div>
                    </div>
                    <Button size="lg" className="bg-white text-violet-600 hover:bg-white/90 gap-2 shadow-xl">
                        <Sparkles className="h-5 w-5" />
                        Find an Expert
                    </Button>
                </div>
            </div>

            {/* My Consultations */}
            <Tabs defaultValue="upcoming" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="upcoming" className="gap-2">
                        <Calendar className="h-4 w-4" />
                        Upcoming ({upcomingConsultations.length})
                    </TabsTrigger>
                    <TabsTrigger value="past" className="gap-2">
                        <Clock className="h-4 w-4" />
                        Past ({pastConsultations.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="upcoming" className="space-y-4">
                    {isLoading ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            {[1, 2].map((i) => <Skeleton key={i} className="h-48" />)}
                        </div>
                    ) : upcomingConsultations.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            {upcomingConsultations.map((c) => (
                                <ConsultationCard key={c.id} consultation={c} viewType="upcoming" onJoin={() => handleJoinCall(c.id)} />
                            ))}
                        </div>
                    ) : (
                        <Card className="py-12 text-center">
                            <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                            <h3 className="text-lg font-semibold mb-2">No upcoming consultations</h3>
                            <p className="text-muted-foreground mb-4">Book a session with an expert below</p>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="past" className="space-y-4">
                    {pastConsultations.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            {pastConsultations.map((c) => <ConsultationCard key={c.id} consultation={c} viewType="past" />)}
                        </div>
                    ) : (
                        <Card className="py-12 text-center">
                            <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                            <h3 className="text-lg font-semibold mb-2">No past consultations</h3>
                            <p className="text-muted-foreground">Your completed sessions will appear here</p>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>

            {/* Browse Experts */}
            <div>
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-2xl font-bold">Find an Expert</h2>
                        <p className="text-muted-foreground">Book a 1-on-1 video consultation</p>
                    </div>
                    <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search experts..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                    </div>
                </div>
                {isLoading ? (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {consultants
                            .filter(c => !searchQuery || c.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || c.specialty.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())))
                            .map((consultant) => (
                                <ConsultantCard key={consultant.userId} consultant={consultant} onBook={() => setSelectedConsultant(consultant)} />
                            ))}
                    </div>
                )}
            </div>

            {selectedConsultant && (
                <ConsultationBooking
                    consultant={selectedConsultant}
                    onBook={handleBook}
                    onClose={() => setSelectedConsultant(null)}
                    userCredits={userCredits}
                    paymentMethods={paymentMethods}
                    onTopUp={() => router.push('/credits')}
                />
            )}
        </div>
    );
}
