
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { format, isPast, isToday } from 'date-fns';
import { ListTodo, Check, AlertTriangle, User } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Task {
  id: string;
  title: string;
  dueDate: { seconds: number; nanoseconds: number; };
  isCompleted: boolean;
  relatedUserId: string;
  advisorId: string;
}

const getDueDateVariant = (dueDate: Date) => {
    if (isPast(dueDate) && !isToday(dueDate)) return 'destructive';
    if (isToday(dueDate)) return 'default';
    return 'secondary';
};

export function ClientTasksList({ userId }: { userId: string }) {
  const firestore = useFirestore();
  const { user } = useUser();
   
  const tasksForUserQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'advisors', user.uid, 'tasks'), 
        where('relatedUserId', '==', userId),
        orderBy('dueDate', 'asc')
    );
  }, [firestore, user, userId]);


  const { data: tasks, isLoading, error } = useCollection<Task>(tasksForUserQuery);
  
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4 p-4 border rounded-md">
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
            <AlertTitle>Error Loading Tasks</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
        </Alert>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
        <div className="text-center py-12 text-muted-foreground">
            <ListTodo className="mx-auto h-12 w-12" />
            <p className="mt-4">No tasks found for this client.</p>
            <p className="text-xs mt-1">Only tasks assigned to the currently logged-in advisor are shown here.</p>
        </div>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => {
          const dueDate = new Date(task.dueDate.seconds * 1000);
          return (
            <div key={task.id} className="flex items-start gap-4 rounded-md border p-4">
                <div className="flex-1">
                    <p className="font-medium">{task.title}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                        <Badge variant={getDueDateVariant(dueDate)}>
                            Due: {format(dueDate, 'PPP')}
                        </Badge>
                    </div>
                </div>
                 <Button variant="outline" size="sm" disabled={task.isCompleted}>
                    {task.isCompleted ? <Check className="mr-2 h-4 w-4" /> : null}
                    {task.isCompleted ? 'Completed' : 'Mark as Done'}
                 </Button>
            </div>
          )
      })}
    </div>
  );
}

