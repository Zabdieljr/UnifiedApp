'use client';

import { useState, useEffect, use, useMemo } from 'react';
import { AcademyVideoPlayer } from '@/components/academy/academy-video-player';
import { AcademySidebar } from '@/components/academy/academy-sidebar';
import { ConfettiCelebration, triggerConfetti } from '@/components/academy/confetti-celebration';
import { CertificateGenerator } from '@/components/academy/certificate-generator';
import { LessonNotes } from '@/components/academy/lesson-notes';
import { CourseReviews } from '@/components/academy/course-reviews';
import { Course, Lesson, Enrollment } from '@/types/academy';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    ArrowLeft,
    ChevronRight,
    FileText,
    Download,
    Loader2,
    Award,
    Zap,
    CheckCircle2,
    BookOpen,
    Clock,
    Target,
    Trophy,
    Play,
    Flame,
    Star,
    MessageSquare,
    Bookmark,
    Share2,
    Headphones,
    Video,
    Lock
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';

// Parse duration string (e.g., "10:30" or "1:05:30") to seconds
function parseDuration(duration: string): number {
    if (!duration) return 600; // default 10 minutes
    const parts = duration.split(':').map(Number);
    if (parts.length === 2) {
        return (parts[0] * 60) + parts[1];
    } else if (parts.length === 3) {
        return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
    }
    const mins = parseInt(duration);
    return isNaN(mins) ? 600 : mins * 60;
}

export default function CoursePlayerPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const { user } = useFirebase();

    const [course, setCourse] = useState<Course | null>(null);
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentLessonId, setCurrentLessonId] = useState<string>('');
    const [completedLessons, setCompletedLessons] = useState<string[]>([]);
    const [showCelebration, setShowCelebration] = useState(false);
    const [showCertificate, setShowCertificate] = useState(false);
    const [certificateId, setCertificateId] = useState<string | null>(null);
    const [videoTime, setVideoTime] = useState(0);
    const [xpEarned, setXpEarned] = useState<number | null>(null);
    const [streak, setStreak] = useState(0);
    const [activeTab, setActiveTab] = useState('overview');

    // Flatten all lessons for navigation
    const allLessons = useMemo(() => {
        if (!course) return [];
        return course.modules.flatMap(m => m.lessons);
    }, [course]);

    const currentLessonIndex = allLessons.findIndex(l => l.id === currentLessonId);
    const hasNextLesson = currentLessonIndex < allLessons.length - 1;
    const hasPreviousLesson = currentLessonIndex > 0;
    const nextLesson = hasNextLesson ? allLessons[currentLessonIndex + 1] : null;
    const previousLesson = hasPreviousLesson ? allLessons[currentLessonIndex - 1] : null;
    const progress = allLessons.length > 0 ? (completedLessons.length / allLessons.length) * 100 : 0;

    useEffect(() => {
        const loadCourse = async () => {
            const data = await academyService.getCourseById(courseId);
            if (data) {
                setCourse(data);
                if (data.modules.length > 0 && data.modules[0].lessons.length > 0) {
                    setCurrentLessonId(data.modules[0].lessons[0].id);
                }

                // Check enrollment and load saved progress
                if (user) {
                    const enrollmentData = await academyService.getEnrollment(user.uid, courseId);
                    if (enrollmentData) {
                        setEnrollment(enrollmentData);
                        setCompletedLessons(enrollmentData.completedLessons || []);
                        if (enrollmentData.certificateId) {
                            setCertificateId(enrollmentData.certificateId);
                        }
                    }
                }
            }
            setLoading(false);
        };
        loadCourse();
    }, [courseId, user]);

    const handleLessonComplete = async () => {
        if (!completedLessons.includes(currentLessonId)) {
            const newCompleted = [...completedLessons, currentLessonId];
            setCompletedLessons(newCompleted);
            setStreak(prev => prev + 1);

            // Persist to Firestore
            if (user) {
                const result = await academyService.markLessonComplete(
                    user.uid,
                    courseId,
                    currentLessonId,
                    allLessons.length
                );

                // Store certificate ID if newly generated
                if (result.certificateId) {
                    setCertificateId(result.certificateId);
                }
            }

            // Check if course is now complete
            if (newCompleted.length === allLessons.length && allLessons.length > 0) {
                setShowCelebration(true);
                triggerConfetti('fireworks');
                setTimeout(() => setShowCertificate(true), 2000);
            }
        }
    };

    const handleNextLesson = () => {
        if (nextLesson) {
            setCurrentLessonId(nextLesson.id);
            setVideoTime(0);
        }
    };

    const handlePreviousLesson = () => {
        if (previousLesson) {
            setCurrentLessonId(previousLesson.id);
            setVideoTime(0);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary" />
                    <p className="mt-4 text-muted-foreground">Loading your lesson...</p>
                </div>
            </div>
        );
    }

    if (!course) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-center">
                    <BookOpen className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Course Not Found</h2>
                    <p className="text-muted-foreground mb-6">This course may have been removed or doesn't exist.</p>
                    <Link href="/academy">
                        <Button>Back to Academy</Button>
                    </Link>
                </div>
            </div>
        );
    }

    // Block access to paid courses without enrollment
    if (course.price > 0 && !enrollment) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-center max-w-md">
                    <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-6">
                        <Lock className="w-10 h-10 text-amber-500" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Purchase Required</h2>
                    <p className="text-muted-foreground mb-6">
                        This is a premium course. Purchase access to start learning.
                    </p>
                    <div className="flex gap-3 justify-center">
                        <Link href="/academy">
                            <Button variant="outline">Back to Academy</Button>
                        </Link>
                        <Link href={`/academy/${courseId}/checkout`}>
                            <Button className="bg-gradient-to-r from-violet-600 to-purple-600">
                                Purchase Course - ${course.price}
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const currentModule = course.modules.find(m => m.lessons.some(l => l.id === currentLessonId));
    const currentLesson = currentModule?.lessons.find(l => l.id === currentLessonId);

    if (!currentLesson) return <div>Lesson not found</div>;

    const LessonIcon = currentLesson.type === 'video' ? Video : currentLesson.type === 'audio' ? Headphones : FileText;

    return (
        <div className="flex flex-col lg:flex-row min-h-[calc(100vh-60px)] bg-gradient-to-b from-background to-background/95">
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-y-auto">
                <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
                    {/* Header with progress */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <Link
                            href="/academy"
                            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors w-fit"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            Back to Academy
                        </Link>

                        {/* Progress Stats */}
                        <div className="flex items-center gap-4 bg-muted/30 rounded-full px-4 py-2">
                            <div className="flex items-center gap-2">
                                <Progress value={progress} className="w-24 h-2" />
                                <span className="text-sm font-medium">{Math.round(progress)}%</span>
                            </div>
                            <Separator orientation="vertical" className="h-4" />
                            <div className="flex items-center gap-1 text-sm">
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                <span>{completedLessons.length}/{allLessons.length}</span>
                            </div>
                            {streak > 0 && (
                                <>
                                    <Separator orientation="vertical" className="h-4" />
                                    <div className="flex items-center gap-1 text-sm text-orange-500">
                                        <Flame className="w-4 h-4" />
                                        <span>{streak}</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Video Player */}
                    <motion.div layoutId="video-player-container" className="w-full">
                        {currentLesson.type === 'video' ? (
                            <AcademyVideoPlayer
                                url={currentLesson.url}
                                title={currentLesson.title}
                                onComplete={handleLessonComplete}
                                onNextLesson={handleNextLesson}
                                onPreviousLesson={handlePreviousLesson}
                                hasNextLesson={hasNextLesson}
                                hasPreviousLesson={hasPreviousLesson}
                                lessonNumber={currentLessonIndex + 1}
                                totalLessons={allLessons.length}
                                estimatedDuration={parseDuration(currentLesson.duration || '')}
                            />
                        ) : currentLesson.type === 'audio' ? (
                            <div className="aspect-video bg-gradient-to-br from-primary/20 to-purple-500/20 rounded-2xl border border-border flex flex-col items-center justify-center p-12 text-center">
                                <motion.div
                                    animate={{ scale: [1, 1.1, 1] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mb-6"
                                >
                                    <Headphones className="w-12 h-12 text-primary" />
                                </motion.div>
                                <h3 className="text-2xl font-bold mb-2">{currentLesson.title}</h3>
                                <p className="text-muted-foreground mb-6">Audio lesson • {currentLesson.duration}</p>
                                <audio controls className="w-full max-w-md" src={currentLesson.url}>
                                    Your browser does not support audio.
                                </audio>
                                <Button className="mt-6" onClick={handleLessonComplete}>
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    Mark as Complete
                                </Button>
                            </div>
                        ) : (
                            <div className="aspect-video bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-2xl border border-border flex flex-col items-center justify-center p-12 text-center">
                                <FileText className="w-20 h-20 text-blue-500 mb-6" />
                                <h3 className="text-2xl font-bold mb-2">{currentLesson.title}</h3>
                                <p className="text-muted-foreground mb-6">Reading material • {currentLesson.duration}</p>
                                <div className="flex gap-3">
                                    <Button variant="outline">
                                        <Download className="w-4 h-4 mr-2" />
                                        Download PDF
                                    </Button>
                                    <Button onClick={handleLessonComplete}>
                                        <CheckCircle2 className="w-4 h-4 mr-2" />
                                        Mark as Complete
                                    </Button>
                                </div>
                            </div>
                        )}
                    </motion.div>

                    {/* Lesson Info Card */}
                    <Card className="border-border/50 overflow-hidden">
                        <CardContent className="p-0">
                            {/* Lesson Header */}
                            <div className="p-6 bg-gradient-to-r from-muted/50 to-muted/30">
                                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Badge variant="outline" className="gap-1">
                                                <LessonIcon className="w-3 h-3" />
                                                {currentLesson.type}
                                            </Badge>
                                            <Badge variant="secondary">{currentModule?.title}</Badge>
                                            {currentLesson.isFree && (
                                                <Badge className="bg-green-500/20 text-green-500">Free Preview</Badge>
                                            )}
                                        </div>
                                        <h1 className="text-2xl md:text-3xl font-bold mb-2">{currentLesson.title}</h1>
                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-4 h-4" />
                                                {currentLesson.duration}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Target className="w-4 h-4" />
                                                Lesson {currentLessonIndex + 1} of {allLessons.length}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button
                                            onClick={handleLessonComplete}
                                            variant={completedLessons.includes(currentLessonId) ? "secondary" : "default"}
                                            className={completedLessons.includes(currentLessonId)
                                                ? "bg-green-500/10 text-green-500 hover:bg-green-500/20 gap-2"
                                                : "gap-2"
                                            }
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            {completedLessons.includes(currentLessonId) ? "Completed" : "Mark Complete"}
                                        </Button>
                                        {hasNextLesson && (
                                            <Button variant="outline" onClick={handleNextLesson} className="gap-1">
                                                Next
                                                <ChevronRight className="w-4 h-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Tabs */}
                            <div className="border-t border-border/50">
                                <Tabs value={activeTab} onValueChange={setActiveTab}>
                                    <TabsList className="w-full justify-start h-auto p-0 bg-transparent border-b border-border/50 rounded-none">
                                        <TabsTrigger
                                            value="overview"
                                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-6"
                                        >
                                            <BookOpen className="w-4 h-4 mr-2" />
                                            Overview
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="notes"
                                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-6"
                                        >
                                            <MessageSquare className="w-4 h-4 mr-2" />
                                            Notes
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="resources"
                                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-6"
                                        >
                                            <Download className="w-4 h-4 mr-2" />
                                            Resources
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="reviews"
                                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-6"
                                        >
                                            <Star className="w-4 h-4 mr-2" />
                                            Reviews
                                        </TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="overview" className="p-6 m-0">
                                        <div className="prose dark:prose-invert max-w-none">
                                            <h3>About this lesson</h3>
                                            <p className="text-muted-foreground leading-relaxed">
                                                {currentLesson.description ||
                                                    'In this comprehensive lesson, you\'ll learn key concepts and practical skills that build upon previous material. Take your time to absorb the content, and don\'t hesitate to rewatch sections that need more attention.'
                                                }
                                            </p>

                                            <h4>What you'll learn</h4>
                                            <ul className="space-y-2">
                                                <li className="flex items-start gap-2">
                                                    <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                                    <span>Core concepts and foundational knowledge</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                                    <span>Practical application and real-world examples</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                                    <span>Best practices and professional techniques</span>
                                                </li>
                                            </ul>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="notes" className="p-6 m-0">
                                        {user ? (
                                            <LessonNotes
                                                userId={user.uid}
                                                courseId={courseId}
                                                lessonId={currentLessonId}
                                                lessonTitle={currentLesson.title}
                                                videoTimestamp={videoTime}
                                            />
                                        ) : (
                                            <div className="text-center py-8">
                                                <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                                                <p className="text-muted-foreground">Sign in to take notes</p>
                                            </div>
                                        )}
                                    </TabsContent>

                                    <TabsContent value="resources" className="p-6 m-0">
                                        <div className="space-y-4">
                                            <p className="text-muted-foreground mb-6">
                                                Downloadable resources for this lesson:
                                            </p>
                                            <div className="grid gap-3">
                                                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border/50">
                                                    <div className="flex items-center gap-3">
                                                        <FileText className="w-8 h-8 text-blue-500" />
                                                        <div>
                                                            <p className="font-medium">Lesson Slides</p>
                                                            <p className="text-sm text-muted-foreground">PDF • 2.4 MB</p>
                                                        </div>
                                                    </div>
                                                    <Button variant="outline" size="sm">
                                                        <Download className="w-4 h-4 mr-2" />
                                                        Download
                                                    </Button>
                                                </div>
                                                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border/50">
                                                    <div className="flex items-center gap-3">
                                                        <FileText className="w-8 h-8 text-green-500" />
                                                        <div>
                                                            <p className="font-medium">Cheat Sheet</p>
                                                            <p className="text-sm text-muted-foreground">PDF • 1.1 MB</p>
                                                        </div>
                                                    </div>
                                                    <Button variant="outline" size="sm">
                                                        <Download className="w-4 h-4 mr-2" />
                                                        Download
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="reviews" className="p-6 m-0">
                                        <CourseReviews
                                            courseId={courseId}
                                            courseTitle={course.title}
                                        />
                                    </TabsContent>
                                </Tabs>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <div className="flex items-center justify-center gap-4 py-4">
                        <Button variant="ghost" size="sm" className="gap-2">
                            <Bookmark className="w-4 h-4" />
                            Bookmark
                        </Button>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <Share2 className="w-4 h-4" />
                            Share
                        </Button>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <Star className="w-4 h-4" />
                            Rate
                        </Button>
                    </div>
                </div>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-[380px] border-l border-border/30 h-[400px] lg:h-auto shrink-0 z-10 bg-card/50 backdrop-blur-sm">
                <AcademySidebar
                    course={course}
                    currentLessonId={currentLessonId}
                    completedLessonIds={completedLessons}
                    onSelectLesson={setCurrentLessonId}
                />
            </div>

            {/* Certificate Modal */}
            <AnimatePresence>
                {showCertificate && user && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-background/80 backdrop-blur-md z-50 flex items-center justify-center p-6 overflow-y-auto"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="w-full max-w-4xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                                        <Trophy className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold">Congratulations!</h2>
                                        <p className="text-muted-foreground">You've completed the course</p>
                                    </div>
                                </div>
                                <Button variant="ghost" onClick={() => setShowCertificate(false)}>
                                    Close
                                </Button>
                            </div>
                            <CertificateGenerator
                                course={course}
                                userName={user.displayName || user.email || 'Student'}
                                completedDate={enrollment?.completedAt?.toDate?.() || new Date()}
                                certificateId={certificateId || `CERT-${courseId.slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`}
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
