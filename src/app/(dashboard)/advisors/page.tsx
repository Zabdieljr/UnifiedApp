
'use client';

import { useMemo } from 'react';
import { collection } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AddAdvisorDialog } from '@/components/add-advisor-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

// Define the shape of the advisor data coming from Firestore
export interface Advisor {
  id: string;
  name: string;
  categories: string[];
  status: 'Active' | 'Inactive';
  sponsors: string[];
  clients: number;
  avatarUrl?: string;
}

export default function AdvisorsPage() {
  const firestore = useFirestore();
  const advisorsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'advisors');
  }, [firestore]);

  const { data: advisors, isLoading } = useCollection<Advisor>(advisorsCollectionRef);

  return (
    <RoleBasedGuard allowedRoles={['Admin']}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Advisor Directory</CardTitle>
              <CardDescription>
                Manage your agricultural advisors and view their details.
              </CardDescription>
            </div>
            <AddAdvisorDialog />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-[100px] sm:table-cell">
                  <span className="sr-only">Avatar</span>
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Categories</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sponsors</TableHead>
                <TableHead className="text-right">Clients</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell className="hidden sm:table-cell">
                      <Skeleton className="h-10 w-10 rounded-full" />
                    </TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : advisors && advisors.length > 0 ? (
                  advisors.map((advisor) => (
                  <TableRow key={advisor.id}>
                    <TableCell className="hidden sm:table-cell">
                      <Avatar>
                        <AvatarImage src={advisor.avatarUrl} alt={advisor.name} />
                        <AvatarFallback>{advisor.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">{advisor.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {advisor.categories?.map((cat) => (
                          <Badge key={cat} variant="secondary">
                            {cat}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={advisor.status === 'Active' ? 'default' : 'outline'}>
                        {advisor.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {advisor.sponsors?.length > 0 ? advisor.sponsors.join(', ') : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">{advisor.clients}</TableCell>
                  </TableRow>
                ))
              ) : (
                  <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                          No advisors found. Click "Add Advisor" to get started.
                      </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </RoleBasedGuard>
  );
}

