'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CourseCard } from '@/components/academy/course-card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Filter, Sparkles, Loader2, Database, Clapperboard, Lock, BookOpen } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Course, Enrollment } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { seedAcademyData } from '@/lib/seed-academy';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useSubscription } from '@/context/subscription-context';
import { Badge } from '@/components/ui/badge';
import { usePermissions } from '@/hooks/use-permissions';

export default function AcademyPage() {
    const t = useTranslations('academy');
    const tc = useTranslations('common');
    const tl = useTranslations('academy.levels');
    const [courses, setCourses] = useState<Course[]>([]);
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [loading, setLoading] = useState(true);
    const [seeding, setSeeding] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [levelFilter, setLevelFilter] = useState('all');
    const { toast } = useToast();
    const { canUseFeature } = useSubscription();
    const { user } = useFirebase();

    // Permission check
    const { hasPermission } = usePermissions();
    const canAccessStudio = hasPermission('Academy', 'edit');

    // Check subscription access for premium courses
    const canAccessPremiumCourses = canUseFeature('premium_courses');

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const data = await academyService.getCourses();
            setCourses(data);

            // Fetch user enrollments if logged in
            if (user) {
                const userEnrollments = await academyService.getUserEnrollments(user.uid);
                setEnrollments(userEnrollments);
            }
        } catch (error) {
            console.error('[AcademyPage] Error fetching courses:', error);
            toast({
                title: tc('error'),
                description: t('loadFailed'),
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, [user]);


    const handleSeed = async () => {
        setSeeding(true);
        try {
            await seedAcademyData();
            toast({ title: tc('success'), description: t('seeded') });
            await fetchCourses();
        } catch (e: any) {
            console.error(e);
            toast({
                title: tc('error'),
                description: e.message || t('seedFailed'),
                variant: "destructive"
            });
        } finally {
            setSeeding(false);
        }
    };

    // Extract unique categories from courses
    const categories = ['all', ...new Set(courses.map(c => c.category).filter(Boolean))] as string[];
    const levels = ['all', 'Beginner', 'Intermediate', 'Advanced'];

    const filteredCourses = courses.filter(course => {
        const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            course.description.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesTab = activeTab === 'all' ||
            (activeTab === 'free' && course.price === 0) ||
            (activeTab === 'paid' && course.price > 0);
        const matchesCategory = categoryFilter === 'all' || course.category === categoryFilter;
        const matchesLevel = levelFilter === 'all' || course.level === levelFilter;
        return matchesSearch && matchesTab && matchesCategory && matchesLevel;
    });

    return (
        <div className="min-h-screen bg-transparent p-6 space-y-8">
            {/* Hero Section */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/10 p-8 md:p-12 mb-8"
            >
                <div className="relative z-10 max-w-2xl space-y-4">
                    <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                        <Sparkles className="mr-2 h-3.5 w-3.5" />
                        {t('badge')}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70">
                        {t('heroTitle')}
                    </h1>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                        {t('heroBody')}
                    </p>
                    <div className="flex flex-wrap gap-4 pt-4">
                        <Button size="lg" className="rounded-full px-8 shadow-lg shadow-primary/20">
                            {t('getStarted')}
                        </Button>
                        <Link href="/academy/my-learning">
                            <Button variant="outline" size="lg" className="rounded-full px-8">
                                {t('myLearning')}
                            </Button>
                        </Link>

                        {/* Only show Studio button if user has permission */}
                        {canAccessStudio && (
                            <Link href="/academy/studio">
                                <Button variant="outline" size="lg" className="rounded-full px-8 gap-2 border-primary/50 text-primary hover:bg-primary/10">
                                    <Clapperboard className="w-4 h-4" />
                                    {t('studio')}
                                </Button>
                            </Link>
                        )}

                        {/* Document Library - A distinct knowledge repository */}
                        <Link href="/academy/library">
                            <Button variant="outline" size="lg" className="rounded-full px-8 gap-2 border-indigo-500/50 text-indigo-500 hover:bg-indigo-500/10 hover:border-indigo-400">
                                <BookOpen className="w-4 h-4" />
                                {t('library')}
                            </Button>
                        </Link>
                    </div>
                </div>
                {/* Decorative pulsing gradient */}
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
            </motion.div>

            {/* Controls */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between sticky top-0 py-4 bg-background/80 backdrop-blur-lg z-20 -mx-6 px-6 border-b border-border/40" data-tour="course-catalog">
                <Tabs defaultValue="all" className="w-full md:w-auto" onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-3 md:w-[400px]">
                        <TabsTrigger value="all">{t('allCourses')}</TabsTrigger>
                        <TabsTrigger value="free">{t('free')}</TabsTrigger>
                        <TabsTrigger value="paid">{t('premium')}</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('search')}
                        className="pl-9 bg-secondary/50 border-transparent focus:border-primary/50 transition-all rounded-full"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Category Filter */}
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full md:w-[160px] rounded-full bg-secondary/50 border-transparent">
                        <SelectValue placeholder={t('category')} />
                    </SelectTrigger>
                    <SelectContent>
                        {categories.map(cat => (
                            <SelectItem key={cat} value={cat}>
                                {cat === 'all' ? t('allCategories') : cat}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Level Filter */}
                <Select value={levelFilter} onValueChange={setLevelFilter}>
                    <SelectTrigger className="w-full md:w-[140px] rounded-full bg-secondary/50 border-transparent">
                        <SelectValue placeholder={t('level')} />
                    </SelectTrigger>
                    <SelectContent>
                        {levels.map(lvl => (
                            <SelectItem key={lvl} value={lvl}>
                                {lvl === 'all' ? t('allLevels') : (tl.has(lvl) ? tl(lvl) : lvl)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                </div>
            ) : courses.length === 0 ? (
                <div className="text-center py-20 border rounded-xl border-dashed">
                    <Database className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">{t('noCourses')}</h3>
                    <p className="text-muted-foreground mb-6">{t('empty')}</p>
                    <Button onClick={handleSeed} disabled={seeding}>
                        {seeding && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {t('initDemo')}
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20" data-tour="course-grid">
                    {filteredCourses.map((course, index) => (
                        <motion.div
                            key={course.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <CourseCard
                                course={course}
                                priority={index < 4}
                                progress={enrollments.find(e => e.courseId === course.id)?.progress}
                            />
                        </motion.div>
                    ))}
                </div>
            )}

        </div>
    );
}
