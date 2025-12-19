'use client';

import { CourseWizard } from '@/components/academy/course-wizard';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function CreateCoursePage() {
    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <Link
                        href="/academy/studio"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Studio
                    </Link>
                </div>

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold">Create New Course</h1>
                    <p className="text-muted-foreground">Fill in the details to create your course</p>
                </div>

                {/* Wizard */}
                <CourseWizard />
            </div>
        </RoleBasedGuard>
    );
}
