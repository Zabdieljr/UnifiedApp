'use client';

import { useState, use, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ProgressRing } from '@/components/academy/progress-ring';
import { ConfettiCelebration } from '@/components/academy/confetti-celebration';
import { CourseReviews } from '@/components/academy/course-reviews';
import { StudentsAlsoTook } from '@/components/academy/course-recommendations';
import { Course, Enrollment } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';
import {
    ArrowLeft,
    Play,
    Clock,
    Users,
    Star,
    CheckCircle2,
    Lock,
    Sparkles,
    GraduationCap,
    Loader2,
    Award,
    Shield
} from 'lucide-react';

export default function CourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const { user } = useFirebase();

    const [course, setCourse] = useState<Course | null>(null);
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            const courseData = await academyService.getCourseById(courseId);
            setCourse(courseData);

            if (user && courseData) {
                const enrollmentData = await academyService.getEnrollment(user.uid, courseId);
                setEnrollment(enrollmentData);
            }
            setLoading(false);
        };
        loadData();
    }, [courseId, user]);

    const handleEnroll = async () => {
        if (!user || !course) return;

        // Free courses - enroll directly
        if (course.price === 0) {
            setEnrolling(true);
            const success = await academyService.enrollUser(user.uid, course.id);

            if (success) {
                setShowConfetti(true);
                setTimeout(() => {
                    window.location.href = `/academy/${course.id}`;
                }, 1500);
            }
            setEnrolling(false);
            return;
        }

        // Paid courses - redirect to checkout page
        window.location.href = `/academy/${course.id}/checkout`;
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (!course) {
        return <div className="flex h-screen items-center justify-center">Course not found</div>;
    }

    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const isEnrolled = !!enrollment;

    return (
        <div className="min-h-screen bg-background">
            <ConfettiCelebration trigger={showConfetti} type="fireworks" />

            {/* Hero Section */}
            <div className="relative h-[60vh] overflow-hidden">
                {/* Background Image */}
                <div className="absolute inset-0">
                    <Image
                        src={course.thumbnailUrl}
                        alt={course.title}
                        fill
                        className="object-cover"
                        priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/20" />
                </div>

                {/* Content */}
                <div className="relative h-full container mx-auto px-6 flex flex-col justify-end pb-12">
                    <Link
                        href="/academy"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Academy
                    </Link>

                    <div className="flex items-center gap-2 mb-4">
                        <Badge variant="secondary" className="bg-primary/20 text-primary">
                            {course.level}
                        </Badge>
                        {course.price === 0 && (
                            <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
                                Free
                            </Badge>
                        )}
                        <Badge variant="outline" className="gap-1">
                            <Award className="w-3 h-3" />
                            Certificate
                        </Badge>
                    </div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-6xl font-bold mb-4 max-w-3xl"
                    >
                        {course.title}
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-lg text-muted-foreground max-w-2xl mb-6"
                    >
                        {course.description}
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground"
                    >
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            {course.duration}
                        </div>
                        <div className="flex items-center gap-2">
                            <GraduationCap className="w-4 h-4" />
                            {totalLessons} lessons
                        </div>
                        <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-green-500" />
                            30-day guarantee
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Main Content */}
            <div className="container mx-auto px-6 py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                    {/* Left Column - Curriculum */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* What You'll Learn */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6"
                        >
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-primary" />
                                What You'll Learn
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {[
                                    'Master core concepts from scratch',
                                    'Build real-world projects',
                                    'Earn a completion certificate',
                                    'Join our learning community',
                                    'Get lifetime access to updates',
                                    'Ask questions anytime'
                                ].map((item, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.4 + i * 0.05 }}
                                        className="flex items-center gap-2 text-muted-foreground"
                                    >
                                        <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                                        {item}
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Curriculum */}
                        <div>
                            <h2 className="text-xl font-bold mb-4">Course Curriculum</h2>
                            <Accordion type="single" collapsible className="space-y-2">
                                {course.modules.map((module, index) => (
                                    <AccordionItem
                                        key={module.id}
                                        value={module.id}
                                        className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl overflow-hidden"
                                    >
                                        <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                            <div className="flex items-center gap-3 text-left">
                                                <span className="text-sm font-medium text-muted-foreground">
                                                    {String(index + 1).padStart(2, '0')}
                                                </span>
                                                <span className="font-medium">{module.title}</span>
                                                <Badge variant="outline" className="ml-2">
                                                    {module.lessons.length} lessons
                                                </Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="px-4 pb-4">
                                            <div className="space-y-2 pt-2">
                                                {module.lessons.map((lesson, li) => (
                                                    <div
                                                        key={lesson.id}
                                                        className="flex items-center justify-between p-3 rounded-lg bg-background/50"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            {lesson.isFree || isEnrolled ? (
                                                                <Play className="w-4 h-4 text-primary" />
                                                            ) : (
                                                                <Lock className="w-4 h-4 text-muted-foreground" />
                                                            )}
                                                            <span className="text-sm">{lesson.title}</span>
                                                            {lesson.isFree && !isEnrolled && (
                                                                <Badge variant="outline" className="text-xs">Preview</Badge>
                                                            )}
                                                        </div>
                                                        <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </div>

                        {/* Reviews Section */}
                        <CourseReviews courseId={courseId} courseTitle={course.title} />

                        {/* Students Also Took */}
                        <StudentsAlsoTook courseId={courseId} maxItems={2} />
                    </div>

                    {/* Right Column - Enrollment Card */}
                    <div className="lg:col-span-1">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="sticky top-24 bg-card border border-border/50 rounded-2xl overflow-hidden shadow-xl"
                        >
                            {/* Instructor */}
                            <div className="p-6 border-b border-border/50">
                                <div className="flex items-center gap-4">
                                    <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-primary">
                                        <Image
                                            src={course.instructor.avatarUrl || '/placeholder-user.jpg'}
                                            alt={course.instructor.name}
                                            fill
                                            className="object-cover"
                                        />
                                    </div>
                                    <div>
                                        <p className="font-medium">{course.instructor.name}</p>
                                        <p className="text-sm text-muted-foreground">Instructor</p>
                                    </div>
                                </div>
                            </div>

                            {/* Price & CTA */}
                            <div className="p-6 space-y-4">
                                {isEnrolled ? (
                                    <>
                                        <div className="flex items-center justify-center mb-4">
                                            <ProgressRing
                                                progress={enrollment?.progress || 0}
                                                size={100}
                                            />
                                        </div>
                                        <Link href={`/academy/${course.id}`}>
                                            <Button className="w-full h-12 text-lg rounded-xl" size="lg">
                                                <Play className="w-5 h-5 mr-2" />
                                                Continue Learning
                                            </Button>
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        <div className="text-center">
                                            {course.price === 0 ? (
                                                <p className="text-3xl font-bold text-green-500">Free</p>
                                            ) : (
                                                <div>
                                                    <p className="text-3xl font-bold">${course.price}</p>
                                                    <p className="text-xs text-muted-foreground">One-time payment</p>
                                                </div>
                                            )}
                                        </div>
                                        <Button
                                            className="w-full h-12 text-lg rounded-xl relative overflow-hidden group"
                                            size="lg"
                                            onClick={handleEnroll}
                                            disabled={enrolling || !user}
                                        >
                                            {enrolling ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                <>
                                                    <span className="relative z-10">
                                                        {course.price === 0 ? 'Enroll for Free' : 'Get Full Access'}
                                                    </span>
                                                    <motion.div
                                                        className="absolute inset-0 bg-gradient-to-r from-primary via-purple-500 to-primary"
                                                        initial={{ x: '-100%' }}
                                                        whileHover={{ x: '100%' }}
                                                        transition={{ duration: 0.5 }}
                                                    />
                                                </>
                                            )}
                                        </Button>
                                        {!user && (
                                            <p className="text-xs text-center text-muted-foreground">
                                                Please sign in to enroll
                                            </p>
                                        )}

                                        {/* Trust Badges */}
                                        <div className="pt-4 border-t border-border/50 space-y-2">
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Shield className="w-4 h-4 text-green-500" />
                                                30-day money-back guarantee
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Award className="w-4 h-4 text-yellow-500" />
                                                Certificate of completion
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Clock className="w-4 h-4 text-blue-500" />
                                                Lifetime access
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
}

