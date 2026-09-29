

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Check, X, Shield, Users, User, Clock, Key } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { setUserRole } from '@/ai/flows/set-user-role';
import { collection, query, where, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { formatDistanceToNow } from 'date-fns';
import { getIdTokenOrThrow } from '@/firebase/id-token';

type RoleRequest = {
  id: string;
  uid: string;
  email: string;
  role: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: { seconds: number, nanoseconds: number };
  processedAt?: any;
  processedBy?: string;
};

export default function AdminRolesPage() {
  const firestore = useFirestore();
  const { user: adminUser } = useUser();
  const { toast } = useToast();

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const requestsQuery = useMemoFirebase(
    () => firestore
      ? query(collection(firestore, 'role_requests'), where('status', '==', 'pending'))
      : null,
    [firestore, refreshKey]
  );

  const { data: requests, isLoading } = useCollection<RoleRequest>(requestsQuery);

  const handleRequest = async (request: RoleRequest, newStatus: 'approved' | 'rejected') => {
    if (!adminUser || !firestore) return;
    setProcessingId(request.uid);

    try {
      if (newStatus === 'approved') {
        const roleResult = await setUserRole(await getIdTokenOrThrow(), {
          userId: request.uid,
          email: request.email,
          role: request.role as 'admin' | 'affiliate' | 'user',
        });

        if (!roleResult.success) {
          throw new Error(roleResult.message || 'Failed to set user role.');
        }
      }

      const requestRef = doc(firestore, 'role_requests', request.uid);

      await updateDoc(requestRef, {
        status: newStatus,
        processedAt: serverTimestamp(),
        processedBy: adminUser.uid,
      });

      toast({
        title: `Request ${newStatus}`,
        description: `The role request for ${request.email} has been ${newStatus}.`,
      });

      // Trigger a re-fetch of the pending requests list
      setRefreshKey(prev => prev + 1);

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Action Failed',
        description: error.message || `Could not ${newStatus} the request.`,
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className='flex items-center gap-4'>
          <Button asChild variant="outline" size="icon">
            <Link href="/shop/admin">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Admin</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Role Management</h1>
            <p className="text-muted-foreground">
              Approve or reject requests for elevated user roles.
            </p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Admin Requests</CardTitle>
          <CardDescription>A list of all users who have requested the admin role.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><Users className="inline-block mr-2" />Email</TableHead>
                  <TableHead><Clock className="inline-block mr-2" />Requested</TableHead>
                  <TableHead className="text-right"><Key className="inline-block mr-2" />Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))}
                {!isLoading && requests && requests.length > 0 ? (
                  requests.map((request) => (
                    <TableRow key={request.uid}>
                      <TableCell className="font-medium">{request.email}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDistanceToNow(new Date(request.createdAt.seconds * 1000), { addSuffix: true })}
                      </TableCell>
                      <TableCell className="text-right">
                        {processingId === request.uid ? <Loader2 className="h-5 w-5 animate-spin ml-auto" /> : (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => handleRequest(request, 'approved')}>
                              <Check className="mr-2 h-4 w-4" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRequest(request, 'rejected')}>
                              <X className="mr-2 h-4 w-4" /> Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  !isLoading && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No pending role requests.
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Role Information</CardTitle>
          <CardDescription>A summary of what each role can do within the application.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Admin</p>
              <p>Full access to all administrative panels, including user management, product editing, and content updates.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
              <Users className="h-5 w-5 text-secondary-foreground" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Affiliate</p>
              <p>Access to the affiliate dashboard to track referrals and commissions. No access to admin panels.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
              <User className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-foreground">User</p>
              <p>Standard customer account with access to profile, order history, and shopping cart. This is the default role.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
