
'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Edit, MessageSquare, ListTodo, Loader2 } from 'lucide-react';
import { ClientDetailsHeader } from '@/components/crm/client-details-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InteractionsList } from '@/components/crm/interactions-list';
import { LogInteractionDialog } from '@/components/crm/log-interaction-dialog';
import { EditClientButtonWrapper } from '@/components/crm/edit-client-button-wrapper';
import { ClientConsultationsList } from '@/components/crm/client-consultations-list';
import { ClientTasksList } from '@/components/crm/client-tasks-list';
import { UserData } from '@/components/users-table';
import { Skeleton } from '@/components/ui/skeleton';

export default function ClientDetailsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return doc(firestore, 'users', userId);
  }, [firestore, userId]);
  
  const { data: user, isLoading, error } = useDoc<UserData>(userDocRef);

  if (isLoading) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-96 w-full" />
        </div>
    );
  }

  if (error) {
    return <div>Error: {error.message}</div>
  }

  if (!user) {
    return <div>User not found.</div>;
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
            <Button variant="outline" asChild>
                <Link href="/crm">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Clients
                </Link>
            </Button>
            <div className='flex items-center gap-2'>
                <EditClientButtonWrapper user={user} />
                <LogInteractionDialog userId={user.uid} />
            </div>
        </div>

        <ClientDetailsHeader user={user} />

        <Tabs defaultValue="interactions">
            <TabsList>
                <TabsTrigger value="interactions">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Interactions
                </TabsTrigger>
                <TabsTrigger value="consultations">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Consultations
                </TabsTrigger>
                <TabsTrigger value="tasks">
                    <ListTodo className="mr-2 h-4 w-4" />
                    Tasks
                </TabsTrigger>
            </TabsList>
            <TabsContent value="interactions">
                <Card>
                    <CardHeader>
                        <CardTitle>Interaction History</CardTitle>
                        <CardDescription>A log of all communications and notes for this client.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <InteractionsList userId={user.uid} />
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="consultations">
                <Card>
                    <CardHeader>
                        <CardTitle>Consultation History</CardTitle>
                         <CardDescription>
                            All formal consultation requests submitted by this client.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ClientConsultationsList userId={user.uid} />
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="tasks">
                <Card>
                     <CardHeader>
                        <CardTitle>Associated Tasks</CardTitle>
                        <CardDescription>
                            Tasks for advisors related to this client.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                       <ClientTasksList userId={user.uid} />
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
    </div>
  );
}
