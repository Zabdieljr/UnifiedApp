'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CourseCard } from './course-card';
import { Course } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { Sparkles, TrendingUp, BookOpen, Loader2 } from 'lucide-react';

interface CourseRecommendationsProps {
    currentCourseId?: string;
    userId?: string;
    maxItems?: number;
}

export function CourseRecommendations({
    currentCourseId,
    userId,
    maxItems = 3
}: CourseRecommendationsProps) {
    const [recommendations, setRecommendations] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadRecommendations();
    }, [currentCourseId, userId]);

    const loadRecommendations = async () => {
        setLoading(true);
        try {
            const allCourses = await academyService.getCourses();

            // Filter out current course and get random selection
            // In a real app, this would use ML-based recommendations
            const filtered = allCourses
                .filter(c => c.id !== currentCourseId)
                .sort(() => Math.random() - 0.5)
                .slice(0, maxItems);

            setRecommendations(filtered);
        } catch (error) {
            console.error('Error loading recommendations:', error);
        }
        setLoading(false);
    };

    if (loading) {
        return (
            <Card className="border-border/50">
                <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </CardContent>
            </Card>
        );
    }

    if (recommendations.length === 0) return null;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold">Recommended for You</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendations.map((course, index) => (
                    <motion.div
                        key={course.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <CourseCard course={course} />
                    </motion.div>
                ))}
            </div>
        </div>
    );
}

// "Students Also Took" Section
interface StudentsAlsoTookProps {
    courseId: string;
    maxItems?: number;
}

export function StudentsAlsoTook({ courseId, maxItems = 4 }: StudentsAlsoTookProps) {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadRelatedCourses();
    }, [courseId]);

    const loadRelatedCourses = async () => {
        setLoading(true);
        try {
            const allCourses = await academyService.getCourses();
            const currentCourse = allCourses.find(c => c.id === courseId);

            if (!currentCourse) {
                setLoading(false);
                return;
            }

            // Find courses with similar level or category
            const related = allCourses
                .filter(c =>
                    c.id !== courseId &&
                    (c.level === currentCourse.level ||
                        c.category === currentCourse.category)
                )
                .slice(0, maxItems);

            setCourses(related);
        } catch (error) {
            console.error('Error loading related courses:', error);
        }
        setLoading(false);
    };

    if (loading || courses.length === 0) return null;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-bold">Students Also Took</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {courses.map((course, index) => (
                    <motion.div
                        key={course.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <CourseCard course={course} />
                    </motion.div>
                ))}
            </div>
        </div>
    );
}

// Popular Courses Section
interface PopularCoursesProps {
    maxItems?: number;
}

export function PopularCourses({ maxItems = 4 }: PopularCoursesProps) {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadPopularCourses();
    }, []);

    const loadPopularCourses = async () => {
        setLoading(true);
        try {
            const allCourses = await academyService.getCourses();
            // Sort by enrollment count or rating (mock for now)
            const popular = allCourses.slice(0, maxItems);
            setCourses(popular);
        } catch (error) {
            console.error('Error loading popular courses:', error);
        }
        setLoading(false);
    };

    if (loading || courses.length === 0) return null;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-bold">Trending Now</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {courses.map((course, index) => (
                    <motion.div
                        key={course.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <CourseCard course={course} />
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
