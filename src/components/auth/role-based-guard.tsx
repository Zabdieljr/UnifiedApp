
'use client';

import React from 'react';
import { useRole } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Lock } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

interface RoleBasedGuardProps {
  allowedRoles: string[];
  children: React.ReactNode;
}

export function RoleBasedGuard({ allowedRoles, children }: RoleBasedGuardProps) {
  const { userRole, isRoleLoading } = useRole();

  if (isRoleLoading) {
    return (
        <Card>
            <CardHeader>
                <Skeleton className='h-8 w-1/2' />
                <Skeleton className='h-4 w-3/4' />
            </CardHeader>
            <CardContent>
                <Skeleton className='h-48 w-full' />
            </CardContent>
        </Card>
    );
  }

  const isAuthorized = userRole && allowedRoles.includes(userRole);

  if (!isAuthorized) {
    return (
      <Card className="text-center">
        <CardHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <Lock className="h-6 w-6 text-destructive" />
            </div>
          <CardTitle className="mt-4">Access Denied</CardTitle>
          <CardDescription>
            You do not have permission to view this page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Your current role is <span className='font-semibold text-foreground'>{userRole || 'not assigned'}</span>, but this page requires one of the following roles: {allowedRoles.join(', ')}.
          </p>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}

