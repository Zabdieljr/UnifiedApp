
'use client';

import { MoonPhaseCard } from '@/components/moon-phase-card';
import { MoonPhaseCalendarCard } from '@/components/moon-phase-calendar-card';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

export default function MoonPhasePage() {
  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer']}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <MoonPhaseCard />
          </div>
          <div className="lg:col-span-2">
            <MoonPhaseCalendarCard />
          </div>
        </div>
      </div>
    </RoleBasedGuard>
  );
}

