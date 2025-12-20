
'use client';

import { useMemo } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientsTable, UserData } from '@/components/crm/clients-table';
import { Users, Database, AlertTriangle, Loader, CheckCircle } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '@/components/ui/table';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function ClientsList({ userList, isLoading, error }: { userList: UserData[] | null; isLoading: boolean, error: Error | null }) {
    if (isLoading) {
        return (
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Client Name</TableHead>
                        <TableHead>Farm Location</TableHead>
                        <TableHead>Main Crops</TableHead>
                        <TableHead>Last Contact</TableHead>
                        <TableHead>
                            <span className="sr-only">Actions</span>
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                            <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                            <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                            <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                            <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                            <TableCell className="text-right">
                                <Skeleton className="h-8 w-24 ml-auto" />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        )
    }

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Data Fetching Error</AlertTitle>
                <AlertDescription>{error.message || 'An unknown error occurred while fetching client data.'}</AlertDescription>
            </Alert>
        );
    }

    return <ClientsTable users={userList || []} />;
}


export default function CrmPage() {
    const { user: currentUser, isUserLoading, userRole, isRoleLoading } = useUser();
    const firestore = useFirestore();

    const canViewUsers = !isRoleLoading && (userRole === 'Admin' || userRole === 'Advisor');

    const allUsersCollectionRef = useMemoFirebase(() => {
        if (!firestore || !canViewUsers) return null;
        return collection(firestore, 'users');
    }, [firestore, canViewUsers]);

    const { data: allUsers, isLoading: areAllUsersLoading, error: allUsersError } = useCollection<UserData>(allUsersCollectionRef);

    const myClientsQuery = useMemoFirebase(() => {
        if (!firestore || !currentUser || !canViewUsers) return null;
        return query(collection(firestore, 'users'), where('assignedAdvisorId', '==', currentUser.uid));
    }, [firestore, currentUser, canViewUsers]);

    const { data: myClients, isLoading: areMyClientsLoading, error: myClientsError } = useCollection<UserData>(myClientsQuery);

    const isLoading = isUserLoading || areAllUsersLoading;
    const error = allUsersError;

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Users className="h-8 w-8" />
                    <div>
                        <h1 className="text-2xl font-bold">Client Management</h1>
                        <p className="text-muted-foreground">
                            View, manage, and track interactions with all clients.
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">DB Status</CardTitle>
                            {firestore ? <CheckCircle className="h-4 w-4 text-green-500" /> : <AlertTriangle className="h-4 w-4 text-destructive" />}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{firestore ? 'Connected' : 'Error'}</div>
                            <p className="text-xs text-muted-foreground">Firestore connection status</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Data Fetching</CardTitle>
                            {isLoading ? <Loader className="h-4 w-4 text-muted-foreground animate-spin" /> : <CheckCircle className="h-4 w-4 text-green-500" />}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{isLoading ? 'Loading...' : 'Idle'}</div>
                            <p className="text-xs text-muted-foreground">Status of client data fetch</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{allUsers ? allUsers.length : '0'}</div>
                            <p className="text-xs text-muted-foreground">Total users loaded from DB</p>
                        </CardContent>
                    </Card>
                    <Card className={error ? 'border-destructive' : ''}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Errors</CardTitle>
                            <AlertTriangle className={`h-4 w-4 ${error ? 'text-destructive' : 'text-muted-foreground'}`} />
                        </CardHeader>
                        <CardContent>
                            <div className={`text-2xl font-bold ${error ? 'text-destructive' : ''}`}>{error ? 'Yes' : 'None'}</div>
                            <p className="text-xs text-muted-foreground">Data fetching errors</p>
                        </CardContent>
                    </Card>
                </div>


                <Tabs defaultValue="all-clients">
                    <TabsList>
                        <TabsTrigger value="all-clients">All Clients</TabsTrigger>
                        <TabsTrigger value="my-clients">My Clients</TabsTrigger>
                    </TabsList>
                    <TabsContent value="all-clients">
                        <Card>
                            <CardHeader>
                                <CardTitle>All Clients</CardTitle>
                                <CardDescription>A complete list of all users in the system.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ClientsList userList={allUsers} isLoading={isLoading} error={error} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="my-clients">
                        <Card>
                            <CardHeader>
                                <CardTitle>My Clients</CardTitle>
                                <CardDescription>A list of clients assigned to you.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ClientsList userList={myClients} isLoading={areMyClientsLoading} error={myClientsError} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </RoleBasedGuard>
    );
}

