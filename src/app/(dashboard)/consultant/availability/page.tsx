'use client';

import { useUser } from '@/firebase';
import { AvailabilityManager } from '@/components/consultations/availability-manager';

export default function AvailabilityPage() {
    const { user } = useUser();

    if (!user) return null;

    return (
        <div className="container max-w-4xl py-8 space-y-8">
            <div>
                <h1 className="text-3xl font-bold mb-2">Availability Settings</h1>
                <p className="text-muted-foreground">Manage your weekly schedule and time off.</p>
            </div>

            <AvailabilityManager userId={user.uid} />
        </div>
    );
}
