'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Course } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import {
    GraduationCap,
    Play,
    ChevronLeft,
    ChevronRight,
    Star,
    Users,
    Clock,
    Sparkles,
    ArrowRight,
    Flame,
    Crown,
    Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSubscription } from '@/context/subscription-context';
import { useToast } from '@/hooks/use-toast';

interface FeaturedAcademySpotlightProps {
    maxCourses?: number;
}

export function FeaturedAcademySpotlight({ maxCourses = 5 }: FeaturedAcademySpotlightProps) {
    const [courses, setCourses] = useState<Course[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isHovered, setIsHovered] = useState(false);
    const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
    const { canUseFeature } = useSubscription();
    const { toast } = useToast();
    const t = useTranslations('spotlight');
    const tc = useTranslations('common');
    const tl = useTranslations('academy.levels');

    // Check if user can access premium courses
    const canAccessPremiumCourses = canUseFeature('premium_courses');

    useEffect(() => {
        const loadCourses = async () => {
            const data = await academyService.getCourses();
            setCourses(data.slice(0, maxCourses));
            setLoading(false);
        };
        loadCourses();
    }, [maxCourses]);

    // Auto-rotate carousel
    useEffect(() => {
        if (!isHovered && courses.length > 1) {
            autoPlayRef.current = setInterval(() => {
                setActiveIndex(prev => (prev + 1) % courses.length);
            }, 5000);
        }
        return () => {
            if (autoPlayRef.current) clearInterval(autoPlayRef.current);
        };
    }, [courses.length, isHovered]);

    const goNext = () => setActiveIndex(prev => (prev + 1) % courses.length);
    const goPrev = () => setActiveIndex(prev => (prev - 1 + courses.length) % courses.length);

    if (loading) {
        return (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-background to-purple-500/5 border border-border/50 p-8">
                <div className="flex items-center justify-center h-64">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                        <GraduationCap className="w-12 h-12 text-primary/50" />
                        <div className="h-4 w-32 bg-muted rounded" />
                    </div>
                </div>
            </div>
        );
    }

    if (courses.length === 0) return null;

    const activeCourse = courses[activeIndex];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-background to-purple-500/10 border border-border/50"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between p-6 pb-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-purple-500">
                        <GraduationCap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg flex items-center gap-2">
                            {t('academy')}
                            <Sparkles className="w-4 h-4 text-yellow-500" />
                        </h2>
                        <p className="text-xs text-muted-foreground">{t('academyTag')}</p>
                    </div>
                </div>
                <Link href="/academy">
                    <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-primary">
                        {tc('viewAll')}
                        <ArrowRight className="w-4 h-4" />
                    </Button>
                </Link>
            </div>

            {/* Main Content */}
            <div className="relative p-6">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeCourse.id}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.3 }}
                        className="flex flex-col md:flex-row gap-6"
                    >
                        {/* Course Image */}
                        <Link
                            href={`/academy/${activeCourse.id}/details`}
                            className="relative w-full md:w-72 aspect-video rounded-xl overflow-hidden group shrink-0"
                        >
                            <Image
                                src={activeCourse.thumbnailUrl}
                                alt={activeCourse.title}
                                fill
                                priority={true}
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                                className="object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                            {/* Play Button */}
                            <motion.div
                                className="absolute inset-0 flex items-center justify-center"
                                initial={{ scale: 0.8, opacity: 0 }}
                                whileHover={{ scale: 1, opacity: 1 }}
                            >
                                <div className="w-14 h-14 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-2xl">
                                    <Play className="w-6 h-6 text-primary ml-1" fill="currentColor" />
                                </div>
                            </motion.div>

                            {/* Badges */}
                            <div className="absolute top-3 left-3 flex gap-2">
                                {activeCourse.price === 0 && (
                                    <Badge className="bg-green-500 text-white border-0">
                                        {t('free')}
                                    </Badge>
                                )}
                                <Badge variant="secondary" className="bg-black/50 backdrop-blur-sm text-white border-0">
                                    {activeCourse.level && tl.has(activeCourse.level) ? tl(activeCourse.level) : activeCourse.level}
                                </Badge>
                            </div>

                            {/* Trending Badge */}
                            <div className="absolute bottom-3 left-3">
                                <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white border-0 gap-1">
                                    <Flame className="w-3 h-3" />
                                    {t('trending')}
                                </Badge>
                            </div>
                        </Link>

                        {/* Course Info */}
                        <div className="flex-1 flex flex-col">
                            <Link href={`/academy/${activeCourse.id}/details`}>
                                <h3 className="text-xl font-bold hover:text-primary transition-colors line-clamp-2">
                                    {activeCourse.title}
                                </h3>
                            </Link>

                            <p className="text-muted-foreground text-sm mt-2 line-clamp-2">
                                {activeCourse.description}
                            </p>

                            {/* Stats */}
                            <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                    <span className="font-medium text-foreground">4.9</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Users className="w-4 h-4" />
                                    <span>{t('enrolled')}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    <span>{activeCourse.duration}</span>
                                </div>
                            </div>

                            {/* Instructor */}
                            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border/50">
                                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-border">
                                    <Image
                                        src={activeCourse.instructor.avatarUrl || '/placeholder-user.jpg'}
                                        alt={activeCourse.instructor.name}
                                        fill
                                        sizes="32px"
                                        className="object-cover"
                                    />
                                </div>
                                <div>
                                    <p className="text-sm font-medium">{activeCourse.instructor.name}</p>
                                    <p className="text-xs text-muted-foreground">{t('instructor')}</p>
                                </div>
                            </div>

                            {/* CTA */}
                            <div className="mt-auto pt-4">
                                {activeCourse.price === 0 || canAccessPremiumCourses ? (
                                    <Link href={`/academy/${activeCourse.id}/details`}>
                                        <Button className="w-full md:w-auto gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90">
                                            {t('startLearning')}
                                            <ArrowRight className="w-4 h-4" />
                                        </Button>
                                    </Link>
                                ) : (
                                    <Link href="/pricing">
                                        <Button className="w-full md:w-auto gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600">
                                            <Crown className="w-4 h-4" />
                                            {t('upgradeAccess')}
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Navigation Dots */}
            {courses.length > 1 && (
                <div className="flex items-center justify-center gap-2 pb-6">
                    {courses.map((_, idx) => (
                        <button
                            key={idx}
                            onClick={() => setActiveIndex(idx)}
                            className={`h-2 rounded-full transition-all duration-300 ${idx === activeIndex
                                ? 'w-8 bg-primary'
                                : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Navigation Arrows */}
            {courses.length > 1 && isHovered && (
                <>
                    <motion.button
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        onClick={goPrev}
                        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 hover:bg-background shadow-lg"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        onClick={goNext}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 hover:bg-background shadow-lg"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </motion.button>
                </>
            )}

            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/20 to-transparent rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-3xl pointer-events-none" />
        </motion.div>
    );
}
