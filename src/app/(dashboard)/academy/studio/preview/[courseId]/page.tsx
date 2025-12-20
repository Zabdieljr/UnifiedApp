'use client';

import { useState, useEffect, use } from 'react';
import { CoursePreviewStudio } from '@/components/academy/course-preview-studio';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Course } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import Link from 'next/link';
import { ArrowLeft, Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CoursePreviewPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCourse = async () => {
            const data = await academyService.getCourseById(courseId);
            setCourse(data);
            setLoading(false);
        };
        loadCourse();
    }, [courseId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!course) {
        return (
            <div className="flex flex-col items-center justify-center h-screen">
                <h2 className="text-xl font-bold mb-2">Course Not Found</h2>
                <Link href="/academy/studio" className="text-primary hover:underline">
                    Back to Studio
                </Link>
            </div>
        );
    }

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <Link
                        href="/academy/studio"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Studio
                    </Link>

                    <Link href={`/academy/studio/edit/${courseId}`}>
                        <Button variant="outline" className="gap-2">
                            <Pencil className="w-4 h-4" />
                            Edit Course
                        </Button>
                    </Link>
                </div>

                {/* Preview Studio */}
                <CoursePreviewStudio course={course} />
            </div>
        </RoleBasedGuard>
    );
}
