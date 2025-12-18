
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
}

export function MyTasksWidget() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const tasksCollectionRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, `advisors/${user.uid}/tasks`),
      where('isCompleted', '==', false),
      orderBy('dueDate', 'asc')
    );
  }, [firestore, user?.uid]);

  const { data: tasks, isLoading, error } = useCollection<Task>(tasksCollectionRef);

  const upcomingTasks = useMemo(() => tasks?.slice(0, 5) || [], [tasks]);

  const getDueDateVariant = (dueDate: Date) => {
    if (isPast(dueDate) && !isToday(dueDate)) return 'destructive';
    if (isToday(dueDate)) return 'default';
    return 'secondary';
  };

  const renderContent = () => {
    if (isUserLoading || (isLoading && !tasks)) {
      return (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-5 w-5 rounded-full" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/4" />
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

    if (!user) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p>Please log in to see your tasks.</p>
            </div>
        );
    }
    
    if (tasks && tasks.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Check className="mx-auto h-12 w-12 text-green-500" />
          <p className="mt-4">You have no upcoming tasks. Great job!</p>
        </div>
      );
    }

    return (
        <div className="space-y-4">
        {upcomingTasks.map((task) => {
            const dueDate = new Date(task.dueDate.seconds * 1000);
            return (
            <div key={task.id} className="flex items-start gap-4">
                <div className="flex-1">
                <p className="font-medium">{task.title}</p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <Badge variant={getDueDateVariant(dueDate)}>
                        Due: {format(dueDate, 'PPP')}
                    </Badge>
                     <Button variant="link" size="sm" className="p-0 h-auto" asChild>
                        <Link href={`/crm/${task.relatedUserId}`}>
                            <User className="mr-1.5 h-3 w-3" />
                            View Client
                        </Link>
                    </Button>
                </div>
                </div>
                <Button variant="outline" size="sm">Mark as Done</Button>
            </div>
            );
        })}
        </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <ListTodo className="h-6 w-6 text-primary" />
            My Upcoming Tasks
        </CardTitle>
        <CardDescription>
            Your next 5 tasks. Mark them as done when completed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {renderContent()}
      </CardContent>
    </Card>
  );
}

