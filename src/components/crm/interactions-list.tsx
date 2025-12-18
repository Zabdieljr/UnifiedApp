
'use client';

import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { format } from 'date-fns';
import { MessageSquare, Phone, Users, StickyNote, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface Interaction {
  id: string;
  type: 'Consultation' | 'Call' | 'Meeting' | 'Note';
  date: { seconds: number; nanoseconds: number; } | Date;
  summary: string;
}

const iconMap = {
  Consultation: <MessageSquare className="h-5 w-5 text-blue-500" />,
  Call: <Phone className="h-5 w-5 text-green-500" />,
  Meeting: <Users className="h-5 w-5 text-purple-500" />,
  Note: <StickyNote className="h-5 w-5 text-yellow-500" />,
};

const formatDate = (date: { seconds: number; nanoseconds: number; } | Date) => {
    if (!date) return 'N/A';
    const d = date instanceof Date ? date : new Date(date.seconds * 1000);
    return format(d, 'PPP p');
};

export function InteractionsList({ userId }: { userId: string }) {
  const firestore = useFirestore();
  const interactionsCollectionRef = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return query(collection(firestore, `users/${userId}/interactions`), orderBy('date', 'desc'));
  }, [firestore, userId]);

  const { data: interactions, isLoading, error } = useCollection<Interaction>(interactionsCollectionRef);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
        <Alert variant="destructive">
            <AlertTitle>Error Loading Interactions</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
        </Alert>
    );
  }

  if (!interactions || interactions.length === 0) {
    return (
        <div className="text-center py-12 text-muted-foreground">
            <MessageSquare className="mx-auto h-12 w-12" />
            <p className="mt-4">No interactions have been logged for this client yet.</p>
        </div>
    );
  }

  return (
    <div className="space-y-6">
      {interactions.map((interaction) => (
        <div key={interaction.id} className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
            {iconMap[interaction.type] || <StickyNote className="h-5 w-5 text-muted-foreground" />}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{interaction.type}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(interaction.date)}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">{interaction.summary}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

