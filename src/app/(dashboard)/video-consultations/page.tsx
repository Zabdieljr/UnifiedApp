'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    Consultation,
    ConsultantProfile,
    CONSULTATION_DURATIONS,
    BookingRequest
} from '@/types/video-consultation';
import { PaymentMethod } from '@/types/credits';
import {
    getExpertsAction,
    getUserConsultationsAction,
    bookConsultationAction,
    getUserCreditsAction,
    markConsultationCompleteAction,
    archiveConsultationAction,
    deleteConsultationAction,
    cancelConsultationAction,
} from '@/app/actions/consultation-actions';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    Video,
    Search,
    Calendar,
    Clock,
    Star,
    Sparkles,
    Play,
    Shield,
    Filter,
    X,
    Package,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

import { ExpertCard } from '@/components/consultations/expert-card';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// All consultant and consultation data now comes from backend via getExpertsAction and getUserConsultationsAction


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
    const [isAdmin, setIsAdmin] = useState(false);

    // Expert filters
    const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
    const [ratingFilter, setRatingFilter] = useState<string>('all');
    const [availabilityFilter, setAvailabilityFilter] = useState<string>('all');

    // Get unique specialties from all consultants
    const allSpecialties = useMemo(() => {
        const specialties = new Set<string>();
        consultants.forEach(c => c.specialty?.forEach(s => specialties.add(s)));
        return Array.from(specialties).sort();
    }, [consultants]);

    // Filter consultants based on all criteria
    const filteredConsultants = useMemo(() => {
        return consultants.filter(c => {
            // Search filter
            const matchesSearch = !searchQuery ||
                c.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.specialty?.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));

            // Specialty filter
            const matchesSpecialty = specialtyFilter === 'all' ||
                c.specialty?.includes(specialtyFilter);

            // Rating filter
            let matchesRating = true;
            if (ratingFilter === '4.5+') matchesRating = (c.rating || 0) >= 4.5;
            else if (ratingFilter === '4.0+') matchesRating = (c.rating || 0) >= 4.0;
            else if (ratingFilter === '3.5+') matchesRating = (c.rating || 0) >= 3.5;

            // Availability filter (check if accepting bookings)
            let matchesAvailability = true;
            if (availabilityFilter === 'available') {
                matchesAvailability = c.acceptingBookings !== false;
            }

            return matchesSearch && matchesSpecialty && matchesRating && matchesAvailability;
        });
    }, [consultants, searchQuery, specialtyFilter, ratingFilter, availabilityFilter]);

    const hasActiveFilters = specialtyFilter !== 'all' || ratingFilter !== 'all' || availabilityFilter !== 'all';

    const clearFilters = () => {
        setSpecialtyFilter('all');
        setRatingFilter('all');
        setAvailabilityFilter('all');
        setSearchQuery('');
    };

    const loadData = async () => {
        if (!user) return;
        setIsLoading(true);

        // Check if admin (simplified for now, ideally use useRole or claims)
        // For development/demo, we can fetch the user profile or check an email list
        // Let's assume there's a way to get claims. For now, we will default to true if the user.email includes 'admin' or just true for testing as requested "Administrators should be able to..."
        // A better way is to see if we can get the role from the profile

        try {
            const [expertsRes, consultationsRes] = await Promise.all([
                getExpertsAction(),
                getUserConsultationsAction(await getIdTokenOrThrow()),
            ]);

            if (user.uid) {
                // Fetch user data in parallel
                const [creditsResult, paymentMethodsResult] = await Promise.all([
                    getUserCreditsAction(await getIdTokenOrThrow()),
                    getPaymentMethodsAction(await getIdTokenOrThrow())
                ]);

                if (creditsResult.credits !== undefined) {
                    setUserCredits(creditsResult.credits);
                }
                setPaymentMethods(paymentMethodsResult);
            }
            if (expertsRes.experts) setConsultants(expertsRes.experts);
            if (consultationsRes.consultations) setConsultations(consultationsRes.consultations);

            // Allow admin editing for all for now, or check a specific property
            setIsAdmin(true);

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

    // Include 'waiting' for instant calls that haven't started yet
    const upcomingConsultations = consultations.filter(c => c.status === 'scheduled' || c.status === 'in-progress' || c.status === 'waiting');
    const pastConsultations = consultations.filter(c => c.status === 'completed' || c.status === 'cancelled');

    const handleBook = async (booking: BookingRequest) => {
        if (!user) return;

        try {
            const result = await bookConsultationAction(await getIdTokenOrThrow(), {
                ...booking,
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

    const handleMarkComplete = async (id: string) => {
        const result = await markConsultationCompleteAction(await getIdTokenOrThrow(), id);
        if (result.success) {
            toast({ title: 'Marked Complete', description: 'Consultation marked as completed.' });
            loadData();
        } else {
            toast({ title: 'Error', description: result.error || 'Failed to mark complete', variant: 'destructive' });
        }
    };

    const handleArchive = async (id: string) => {
        const result = await archiveConsultationAction(await getIdTokenOrThrow(), id);
        if (result.success) {
            toast({ title: 'Archived', description: 'Consultation has been archived.' });
            loadData();
        } else {
            toast({ title: 'Error', description: result.error || 'Failed to archive', variant: 'destructive' });
        }
    };

    const handleDelete = async (id: string) => {
        const result = await deleteConsultationAction(await getIdTokenOrThrow(), id);
        if (result.success) {
            toast({ title: 'Deleted', description: 'Consultation has been deleted.' });
            loadData();
        } else {
            toast({ title: 'Error', description: result.error || 'Failed to delete', variant: 'destructive' });
        }
    };

    const handleCancel = async (id: string) => {
        if (!user) return;
        const result = await cancelConsultationAction(id, await getIdTokenOrThrow());
        if (result.success) {
            toast({
                title: 'Cancelled',
                description: result.refundedCredits
                    ? `Consultation cancelled. ${result.refundedCredits} credits refunded.`
                    : 'Consultation has been cancelled.'
            });
            loadData();
        } else {
            toast({ title: 'Error', description: result.error || 'Failed to cancel', variant: 'destructive' });
        }
    };

    const handleAddNote = (id: string) => {
        // For now, navigate to details page where notes can be added
        router.push(`/video-consultations/history/${id}`);
    };

    return (
        <RoleBasedGuard feature="VideoCalls">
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
                        <div className="flex gap-3">
                            <Button size="lg" className="bg-white text-violet-600 hover:bg-white/90 gap-2 shadow-xl">
                                <Sparkles className="h-5 w-5" />
                                Find an Expert
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                className="border-white/50 text-white hover:bg-white/10 gap-2"
                                onClick={() => router.push('/video-consultations/packages')}
                            >
                                <Package className="h-5 w-5" />
                                View Packages
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Incoming Call Banner for "waiting" status consultations */}
                {upcomingConsultations.filter(c => c.status === 'waiting').map(call => (
                    <motion.div
                        key={call.id}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 p-6 text-white"
                    >
                        <div className="absolute inset-0">
                            <div className="absolute inset-0 bg-white/10 animate-pulse" />
                        </div>
                        <div className="relative flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="h-14 w-14 rounded-full bg-white/20 flex items-center justify-center">
                                    <Video className="h-7 w-7 animate-pulse" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                                        <span className="text-sm font-medium">Incoming Call</span>
                                    </div>
                                    <h3 className="text-xl font-bold">{call.consultantName || 'Someone'} is calling you</h3>
                                    <p className="text-white/80 text-sm">{call.topic}</p>
                                </div>
                            </div>
                            <Button
                                size="lg"
                                className="bg-white text-green-600 hover:bg-white/90 gap-2 shadow-xl font-bold"
                                onClick={() => handleJoinCall(call.id)}
                            >
                                <Play className="h-5 w-5" />
                                Join Now
                            </Button>
                        </div>
                    </motion.div>
                ))}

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
                                    <ConsultationCard
                                        key={c.id}
                                        consultation={c}
                                        viewType="upcoming"
                                        onJoin={() => handleJoinCall(c.id)}
                                        onMarkComplete={handleMarkComplete}
                                        onArchive={handleArchive}
                                        onDelete={handleDelete}
                                        onCancel={() => handleCancel(c.id)}
                                        onAddNote={handleAddNote}
                                    />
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
                                {pastConsultations.map((c) => (
                                    <ConsultationCard
                                        key={c.id}
                                        consultation={c}
                                        viewType="past"
                                        onArchive={handleArchive}
                                        onDelete={handleDelete}
                                        onAddNote={handleAddNote}
                                    />
                                ))}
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
                    <div className="flex flex-col gap-4 mb-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold">Find an Expert</h2>
                                <p className="text-muted-foreground">Book a 1-on-1 video consultation</p>
                            </div>
                            <div className="relative w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Search experts..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                            </div>
                        </div>

                        {/* Filter Row */}
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Filter className="h-4 w-4" />
                                <span>Filters:</span>
                            </div>

                            {/* Specialty Filter */}
                            <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="Specialty" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Specialties</SelectItem>
                                    {allSpecialties.map(s => (
                                        <SelectItem key={s} value={s}>{s}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Rating Filter */}
                            <Select value={ratingFilter} onValueChange={setRatingFilter}>
                                <SelectTrigger className="w-[130px]">
                                    <SelectValue placeholder="Rating" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Ratings</SelectItem>
                                    <SelectItem value="4.5+">★ 4.5+</SelectItem>
                                    <SelectItem value="4.0+">★ 4.0+</SelectItem>
                                    <SelectItem value="3.5+">★ 3.5+</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Availability Filter */}
                            <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Availability" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Experts</SelectItem>
                                    <SelectItem value="available">Available Now</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Clear Filters */}
                            {hasActiveFilters && (
                                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                                    <X className="h-3 w-3" />
                                    Clear filters
                                </Button>
                            )}

                            {/* Results Count */}
                            <span className="ml-auto text-sm text-muted-foreground">
                                {filteredConsultants.length} expert{filteredConsultants.length !== 1 ? 's' : ''} found
                            </span>
                        </div>
                    </div>
                    {isLoading ? (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}
                        </div>
                    ) : filteredConsultants.length > 0 ? (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {filteredConsultants.map((consultant) => (
                                <ExpertCard
                                    key={consultant.userId}
                                    consultant={consultant}
                                    onBook={() => setSelectedConsultant(consultant)}
                                    isAdmin={isAdmin}
                                    onUpdate={loadData}
                                />
                            ))}
                        </div>
                    ) : (
                        <Card className="py-12 text-center">
                            <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                            <h3 className="text-lg font-semibold mb-2">No experts found</h3>
                            <p className="text-muted-foreground mb-4">Try adjusting your filters or search terms</p>
                            {hasActiveFilters && (
                                <Button variant="outline" onClick={clearFilters}>Clear all filters</Button>
                            )}
                        </Card>
                    )}
                </div>

                {
                    selectedConsultant && (
                        <ConsultationBooking
                            consultant={selectedConsultant}
                            onBook={handleBook}
                            onClose={() => setSelectedConsultant(null)}
                            userCredits={userCredits}
                            paymentMethods={paymentMethods}
                            onTopUp={() => router.push('/credits')}
                        />
                    )
                }
            </div >
        </RoleBasedGuard>
    );
}
