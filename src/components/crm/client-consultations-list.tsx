
'use client';

import { useMemo } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MessageSquare, Calendar, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Consultation } from '@/app/(dashboard)/consultations/page';

const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'destructive';
      case 'answered': return 'default';
      case 'closed': return 'secondary';
      default: return 'outline';
    }
}

const formatDate = (date: { seconds: number; nanoseconds: number; } | Date) => {
    if (!date) return 'N/A';
    const d = date instanceof Date ? date : new Date(date.seconds * 1000);
    return format(d, 'PPP');
};

export function ClientConsultationsList({ userId }: { userId: string }) {
  const firestore = useFirestore();
  
  const consultationsQuery = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return query(
        collection(firestore, `consultations`), 
        where('userId', '==', userId), 
        orderBy('date', 'desc')
    );
  }, [firestore, userId]);

  const { data: consultations, isLoading, error } = useCollection<Consultation>(consultationsQuery);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
        <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error Loading Consultations</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
        </Alert>
    );
  }

  if (!consultations || consultations.length === 0) {
    return (
        <div className="text-center py-12 text-muted-foreground">
            <MessageSquare className="mx-auto h-12 w-12" />
            <p className="mt-4">This client has not submitted any consultations.</p>
        </div>
    );
  }

  return (
    <div className="space-y-4">
      {consultations.map((consultation) => (
        <div key={consultation.id} className="flex items-start gap-4 rounded-md border p-4">
          <div className="flex-1">
            <div className="flex items-center justify-between">
                <Badge variant={getStatusVariant(consultation.status)}>{consultation.status.toUpperCase()}</Badge>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(consultation.date)}
                </p>
            </div>
            <p className="mt-2 text-sm font-medium">{consultation.question}</p>
            {consultation.assigned && (
                <p className="text-xs text-muted-foreground mt-1">Assigned to: {consultation.assigned}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

