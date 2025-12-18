
import { PestIdentificationForm } from '@/components/pest-identification-form';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

export default function PestIdentificationPage() {
  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer']}>
      <div>
        <PestIdentificationForm />
      </div>
    </RoleBasedGuard>
  );
}

