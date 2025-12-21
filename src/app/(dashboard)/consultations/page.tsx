
'use client';

import { useMemo } from 'react';
import { collection, orderBy, query } from 'firebase/firestore';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase';
import {
  Card,
  CardContent,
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, PlusCircle, Lock } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { EditConsultationDialog } from '@/components/edit-consultation-dialog';
import { CreateFollowUpTaskDialog } from '@/components/crm/create-follow-up-task-dialog';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { useSubscription } from '@/context/subscription-context';


export interface Consultation {
  id: string;
  question: string;
  user: string;
  userId?: string; // Add userId to link to user document
  category: string;
  status: 'pending' | 'answered' | 'closed';
  sponsor?: string;
  date: { seconds: number; nanoseconds: number; } | Date; // Firestore timestamp
  assigned?: string;
  advisorId?: string;
}

export default function ConsultationsPage() {
  const firestore = useFirestore();
  const { user: currentUser, userRole, isRoleLoading, isUserLoading } = useUser();
  const { canUseFeature } = useSubscription();

  // Check subscription access for video consultations
  const canAccessVideoConsultations = canUseFeature('video_consultations');

  const consultationsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    // Fetch all consultations, filtering will happen on the client
    return query(collection(firestore, 'consultations'), orderBy('date', 'desc'));
  }, [firestore]);

  const { data: allConsultations, isLoading } = useCollection<Consultation>(consultationsCollectionRef);

  const consultations = useMemo(() => {
    if (!allConsultations || !currentUser || !userRole) {
      return [];
    }
    if (userRole === 'Admin' || userRole === 'Advisor') {
      return allConsultations;
    }
    if (userRole === 'Farmer') {
      return allConsultations.filter(c => c.userId === currentUser.uid);
    }
    return [];
  }, [allConsultations, currentUser, userRole]);

  const formatDate = (date: { seconds: number; nanoseconds: number; } | Date) => {
    if (!date) return 'N/A';
    if (date instanceof Date) {
      return format(date, 'PPP');
    }
    return format(new Date(date.seconds * 1000), 'PPP');
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'destructive';
      case 'answered': return 'default';
      case 'closed': return 'secondary';
      default: return 'outline';
    }
  }

  const showCreateButton = userRole === 'Admin' || userRole === 'Advisor';
  const pageIsLoading = isUserLoading || isRoleLoading || isLoading;

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <MessageSquare className="h-8 w-8" />
                <CardTitle className="text-2xl">ASESORÍAS</CardTitle>
              </div>
              {showCreateButton && (
                <Button size="sm" className="gap-1" asChild>
                  <Link href="/consultations/create">
                    <PlusCircle className="h-4 w-4" />
                    CREATE
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PREGUNTA</TableHead>
                    <TableHead>USUARIO</TableHead>
                    <TableHead>CATEGORÍA</TableHead>
                    <TableHead>ESTADO</TableHead>
                    <TableHead>SPONSOR</TableHead>
                    <TableHead>FECHA</TableHead>
                    <TableHead>ASIGNADO</TableHead>
                    <TableHead className="text-right">ACCIONES</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageIsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : consultations && consultations.length > 0 ? (
                    consultations.map((consultation: Consultation) => (
                      <TableRow key={consultation.id}>
                        <TableCell className="font-medium truncate max-w-xs">
                          {consultation.question}
                        </TableCell>
                        <TableCell>{consultation.user}</TableCell>
                        <TableCell>{consultation.category}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(consultation.status)}>{consultation.status?.toUpperCase()}</Badge>
                        </TableCell>
                        <TableCell>{consultation.sponsor || 'N/A'}</TableCell>
                        <TableCell>{formatDate(consultation.date)}</TableCell>
                        <TableCell>{consultation.assigned || 'N/A'}</TableCell>
                        <TableCell className="text-right">
                          <div className='flex justify-end items-center gap-1'>
                            <CreateFollowUpTaskDialog consultation={consultation} />
                            <EditConsultationDialog consultation={consultation} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center">
                        No consultations found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

