'use client';

import { PackageStore } from '@/components/consultations/package-store';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';

export default function ConsultationPackagesPage() {
    return (
        <RoleBasedGuard feature="Consultations">
            <div className="container py-8 max-w-7xl mx-auto">
                <div className="mb-6">
                    <Link href="/video-consultations">
                        <Button variant="ghost" size="sm" className="gap-2 mb-4">
                            <ChevronLeft className="h-4 w-4" />
                            Back to Consultations
                        </Button>
                    </Link>
                </div>
                <PackageStore />
            </div>
        </RoleBasedGuard>
    );
}
