'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ProgressRing } from '@/components/academy/progress-ring';
import { Course, Enrollment } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';
import { Play, BookOpen, ArrowRight } from 'lucide-react';

interface ContinueLearningProps {
    className?: string;
}

interface EnrolledCourse {
    course: Course;
    enrollment: Enrollment;
}

export function ContinueLearning({ className = '' }: ContinueLearningProps) {
    const { user } = useFirebase();
    const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadEnrollments = async () => {
            if (!user) {
                setLoading(false);
                return;
            }

            // Fetch all courses and check enrollments
            const courses = await academyService.getCourses();
            const enrollments: EnrolledCourse[] = [];

            for (const course of courses) {
                const enrollment = await academyService.getEnrollment(user.uid, course.id);
                if (enrollment) {
                    enrollments.push({ course, enrollment });
                }
            }

            setEnrolledCourses(enrollments);
            setLoading(false);
        };

        loadEnrollments();
    }, [user]);

    if (loading || enrolledCourses.length === 0) {
        return null; // Don't show widget if no enrollments
    }

    // Get the most recently accessed course
    const currentCourse = enrolledCourses.sort((a, b) => {
        const dateA = a.enrollment.lastAccessedAt?.toDate?.() || new Date(0);
        const dateB = b.enrollment.lastAccessedAt?.toDate?.() || new Date(0);
        return dateB.getTime() - dateA.getTime();
    })[0];

    if (!currentCourse || currentCourse.enrollment.isCompleted) {
        return null;
    }

    const { course, enrollment } = currentCourse;

    // Find next lesson
    let nextLessonTitle = 'Start learning';
    for (const module of course.modules) {
        for (const lesson of module.lessons) {
            if (!enrollment.completedLessons.includes(lesson.id)) {
                nextLessonTitle = lesson.title;
                break;
            }
        }
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-gradient-to-r from-primary/10 via-purple-500/10 to-primary/10 border border-primary/20 rounded-2xl overflow-hidden ${className}`}
        >
            <div className="flex flex-col md:flex-row items-center gap-6 p-6">
                {/* Course Thumbnail */}
                <div className="relative w-full md:w-40 h-24 md:h-24 rounded-xl overflow-hidden shrink-0">
                    <Image
                        src={course.thumbnailUrl}
                        alt={course.title}
                        fill
                        className="object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Play className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>

                {/* Info */}
                <div className="flex-1 text-center md:text-left">
                    <p className="text-sm text-primary font-medium mb-1 flex items-center justify-center md:justify-start gap-2">
                        <BookOpen className="w-4 h-4" />
                        Continue Learning
                    </p>
                    <h3 className="font-bold text-lg mb-1">{course.title}</h3>
                    <p className="text-sm text-muted-foreground">
                        Next: {nextLessonTitle}
                    </p>
                </div>

                {/* Progress & CTA */}
                <div className="flex items-center gap-4">
                    <ProgressRing
                        progress={enrollment.progress}
                        size={60}
                        strokeWidth={4}
                        showPercentage={false}
                    />
                    <Link href={`/academy/${course.id}`}>
                        <Button className="gap-2 rounded-full px-6">
                            Resume
                            <ArrowRight className="w-4 h-4" />
                        </Button>
                    </Link>
                </div>
            </div>
        </motion.div>
    );
}
