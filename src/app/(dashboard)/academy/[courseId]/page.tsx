'use client';

import { useState, useEffect, use, useMemo, useRef } from 'react';
import { AcademyVideoPlayer } from '@/components/academy/academy-video-player';
import { AcademySidebar } from '@/components/academy/academy-sidebar';
import { ConfettiCelebration, triggerConfetti } from '@/components/academy/confetti-celebration';
import { CertificateGenerator } from '@/components/academy/certificate-generator';
import { LessonNotes } from '@/components/academy/lesson-notes';
import { Course, Lesson } from '@/types/academy';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, ChevronRight, FileText, Download, Loader2, Award, Zap } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';

export default function CoursePlayerPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const { user } = useFirebase();

    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentLessonId, setCurrentLessonId] = useState<string>('');
    const [completedLessons, setCompletedLessons] = useState<string[]>([]);
    const [showCelebration, setShowCelebration] = useState(false);
    const [showCertificate, setShowCertificate] = useState(false);
    const [videoTime, setVideoTime] = useState(0);
    const [xpEarned, setXpEarned] = useState<number | null>(null);

    // Flatten all lessons for navigation
    const allLessons = useMemo(() => {
        if (!course) return [];
        return course.modules.flatMap(m => m.lessons);
    }, [course]);

    const currentLessonIndex = allLessons.findIndex(l => l.id === currentLessonId);
    const hasNextLesson = currentLessonIndex < allLessons.length - 1;
    const nextLesson = hasNextLesson ? allLessons[currentLessonIndex + 1] : null;

    useEffect(() => {
        const loadCourse = async () => {
            const data = await academyService.getCourseById(courseId);
            if (data) {
                setCourse(data);
                if (data.modules.length > 0 && data.modules[0].lessons.length > 0) {
                    setCurrentLessonId(data.modules[0].lessons[0].id);
                }
            }
            setLoading(false);
        };
        loadCourse();
    }, [courseId]);

    const handleLessonComplete = () => {
        if (!completedLessons.includes(currentLessonId)) {
            const newCompleted = [...completedLessons, currentLessonId];
            setCompletedLessons(newCompleted);

            // Show XP earned animation
            setXpEarned(25);
            setTimeout(() => setXpEarned(null), 2500);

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

    if (loading) {
        return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;
    }

    if (!course) {
        return <div className="flex h-screen items-center justify-center">Course not found</div>;
    }

    const currentModule = course.modules.find(m => m.lessons.some(l => l.id === currentLessonId));
    const currentLesson = currentModule?.lessons.find(l => l.id === currentLessonId);

    if (!currentLesson) return <div>Lesson not found</div>;

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-60px)] overflow-hidden bg-background">
            {/* XP Earned Popup */}
            <AnimatePresence>
                {xpEarned && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed bottom-24 right-6 z-50 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2"
                    >
                        <Zap className="w-5 h-5" />
                        +{xpEarned} XP
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-y-auto">
                <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto w-full">
                    {/* Breadcrumb / Back */}
                    <Link href="/academy" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-2 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Academy
                    </Link>

                    {/* Video Player */}
                    <motion.div
                        layoutId="video-player-container"
                        className="w-full"
                    >
                        {currentLesson.type === 'video' ? (
                            <AcademyVideoPlayer
                                url={currentLesson.url}
                                title={currentLesson.title}
                                onComplete={handleLessonComplete}
                                onNextLesson={handleNextLesson}
                                hasNextLesson={hasNextLesson}
                            />
                        ) : (
                            <div className="aspect-video bg-muted rounded-xl border border-border flex flex-col items-center justify-center p-12 text-center">
                                <FileText className="w-16 h-16 text-muted-foreground mb-4" />
                                <h3 className="text-xl font-bold">{currentLesson.title}</h3>
                                <p className="text-muted-foreground mb-6">This is a reading material lesson.</p>
                                <Button onClick={handleLessonComplete}>
                                    <Download className="w-4 h-4 mr-2" />
                                    Download & Complete
                                </Button>
                            </div>
                        )}
                    </motion.div>

                    {/* Lesson Info */}
                    <div className="space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <h1 className="text-2xl font-bold">{currentLesson.title}</h1>
                                <p className="text-muted-foreground text-sm mt-1">
                                    Module: {currentModule?.title}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={handleLessonComplete}
                                    variant={completedLessons.includes(currentLessonId) ? "secondary" : "default"}
                                    className={completedLessons.includes(currentLessonId) ? "bg-green-500/10 text-green-500 hover:bg-green-500/20" : ""}
                                >
                                    {completedLessons.includes(currentLessonId) ? "Completed" : "Mark as Complete"}
                                </Button>
                                {hasNextLesson && (
                                    <Button variant="outline" onClick={handleNextLesson}>
                                        Next Lesson
                                        <ChevronRight className="w-4 h-4 ml-1" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        <Separator />

                        <div className="prose dark:prose-invert max-w-none">
                            <h3>About this lesson</h3>
                            <p className="text-muted-foreground">
                                {currentLesson.description || 'Learn the key concepts in this comprehensive lesson designed to build your skills step by step.'}
                            </p>
                        </div>

                        {/* Lesson Notes */}
                        {user && (
                            <LessonNotes
                                userId={user.uid}
                                courseId={courseId}
                                lessonId={currentLessonId}
                                lessonTitle={currentLesson.title}
                                videoTimestamp={videoTime}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-96 border-l border-border/50 h-[400px] lg:h-auto shrink-0 z-10 bg-card">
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
                                <div className="flex items-center gap-2 text-primary">
                                    <Award className="w-6 h-6" />
                                    <h2 className="text-2xl font-bold">Congratulations!</h2>
                                </div>
                                <Button variant="ghost" onClick={() => setShowCertificate(false)}>
                                    Close
                                </Button>
                            </div>
                            <CertificateGenerator
                                course={course}
                                userName={user.displayName || user.email || 'Student'}
                                completedDate={new Date()}
                                certificateId={`CERT-${courseId.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`}
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
