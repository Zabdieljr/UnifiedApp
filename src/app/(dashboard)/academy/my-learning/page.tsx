'use client';

// Force dynamic rendering to prevent Firebase auth errors during static build
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CourseCard } from '@/components/academy/course-card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Loader2, GraduationCap } from 'lucide-react';
import { Course, Enrollment } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';
import { Progress } from '@/components/ui/progress';

export default function MyLearningPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useFirebase();

    useEffect(() => {
        const fetchData = async () => {
            if (!user) {
                setLoading(false);
                return;
            }

            try {
                // Fetch user enrollments
                const userEnrollments = await academyService.getUserEnrollments(user.uid);
                setEnrollments(userEnrollments);

                // Fetch all courses, then filter to enrolled ones
                const allCourses = await academyService.getCourses();
                const enrolledCourseIds = userEnrollments.map(e => e.courseId);
                const enrolledCourses = allCourses.filter(c => enrolledCourseIds.includes(c.id));
                setCourses(enrolledCourses);
            } catch (error) {
                console.error('[MyLearningPage] Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user]);

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <GraduationCap className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Sign In Required</h2>
                    <p className="text-muted-foreground mb-6">Please sign in to view your learning progress.</p>
                    <Link href="/login">
                        <Button>Sign In</Button>
                    </Link>
                </div>
            </div>
        );
    }

    const completedCourses = enrollments.filter(e => e.isCompleted).length;
    const inProgressCourses = enrollments.filter(e => !e.isCompleted && e.progress > 0).length;
    const totalProgress = enrollments.length > 0
        ? enrollments.reduce((acc, e) => acc + e.progress, 0) / enrollments.length
        : 0;

    return (
        <div className="min-h-screen p-6 space-y-8">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Link href="/academy" className="text-muted-foreground hover:text-primary transition-colors">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                    <h1 className="text-3xl font-bold">My Learning</h1>
                    <p className="text-muted-foreground">Track your progress and continue learning</p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-6 border border-primary/20"
                >
                    <BookOpen className="w-8 h-8 text-primary mb-3" />
                    <p className="text-3xl font-bold">{courses.length}</p>
                    <p className="text-sm text-muted-foreground">Enrolled Courses</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 rounded-2xl p-6 border border-amber-500/20"
                >
                    <Loader2 className="w-8 h-8 text-amber-500 mb-3" />
                    <p className="text-3xl font-bold">{inProgressCourses}</p>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-green-500/10 to-green-500/5 rounded-2xl p-6 border border-green-500/20"
                >
                    <GraduationCap className="w-8 h-8 text-green-500 mb-3" />
                    <p className="text-3xl font-bold">{completedCourses}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                </motion.div>
            </div>

            {/* Overall Progress */}
            {enrollments.length > 0 && (
                <div className="bg-muted/30 rounded-xl p-6 border border-border/50">
                    <div className="flex justify-between items-center mb-3">
                        <span className="font-medium">Overall Progress</span>
                        <span className="text-sm text-muted-foreground">{Math.round(totalProgress)}%</span>
                    </div>
                    <Progress value={totalProgress} className="h-3" />
                </div>
            )}

            {/* Course Grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                </div>
            ) : courses.length === 0 ? (
                <div className="text-center py-20 border rounded-xl border-dashed">
                    <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No Courses Yet</h3>
                    <p className="text-muted-foreground mb-6">Start learning by enrolling in a course.</p>
                    <Link href="/academy">
                        <Button>Browse Courses</Button>
                    </Link>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Completed Courses Section */}
                    {enrollments.filter(e => e.isCompleted).length > 0 && (
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold flex items-center gap-2">
                                <GraduationCap className="w-5 h-5 text-green-500" />
                                Completed Courses
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {courses
                                    .filter(c => enrollments.find(e => e.courseId === c.id)?.isCompleted)
                                    .map((course, index) => {
                                        const enrollment = enrollments.find(e => e.courseId === course.id);
                                        return (
                                            <motion.div
                                                key={course.id}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.1 }}
                                                className="relative"
                                            >
                                                <div className="absolute -top-2 -right-2 z-10">
                                                    <span className="inline-flex items-center gap-1 bg-green-500 text-white text-xs font-medium px-2 py-1 rounded-full">
                                                        <GraduationCap className="w-3 h-3" /> Completed
                                                    </span>
                                                </div>
                                                <CourseCard
                                                    course={course}
                                                    priority={index < 4}
                                                    progress={100}
                                                />
                                                <Link href={`/academy/${course.id}`}>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="w-full mt-2 gap-2 border-green-500/50 text-green-600 hover:bg-green-500/10"
                                                    >
                                                        <GraduationCap className="w-4 h-4" />
                                                        View Certificate
                                                    </Button>
                                                </Link>
                                            </motion.div>
                                        );
                                    })}
                            </div>
                        </div>
                    )}

                    {/* In Progress Courses Section */}
                    {enrollments.filter(e => !e.isCompleted).length > 0 && (
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold">Continue Learning</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {courses
                                    .filter(c => !enrollments.find(e => e.courseId === c.id)?.isCompleted)
                                    .map((course, index) => (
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
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
