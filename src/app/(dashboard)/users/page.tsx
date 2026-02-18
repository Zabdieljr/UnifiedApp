

'use server';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddUserDialog } from '@/components/add-user-dialog';
import { UserData } from '@/components/users-table';
import { UsersTableWithFilters } from '@/components/users-table-with-filters';
import { adminAuth, adminDb } from '@/firebase/admin';
import { format } from 'date-fns';
import { UserRecord } from 'firebase-admin/auth';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Users, UserCheck, UserX, Clock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

async function getAllAuthUsers(nextPageToken?: string): Promise<UserRecord[]> {
  const listUsersResult = await adminAuth.listUsers(1000, nextPageToken);
  const users = listUsersResult.users;
  if (listUsersResult.pageToken) {
    const nextPageUsers = await getAllAuthUsers(listUsersResult.pageToken);
    users.push(...nextPageUsers);
  }
  return users;
}

async function getUsers(): Promise<UserData[]> {
  try {
    // 1. Fetch Firestore Users (Primary Source)
    // We know this works because other parts of the app use it.
    const usersSnapshot = await adminDb.collection('users').get();

    if (usersSnapshot.empty) {
      console.log("Firestore users collection is empty.");
      // If DB is empty, we can't show much.
    }

    // 2. Try Fetching Auth Users (Enrichment)
    // This might fail if ADC permissions are missing, but we shouldn't block the UI.
    let authUsersMap = new Map<string, UserRecord>();
    try {
      const authUsers = await getAllAuthUsers();
      authUsers.forEach(u => authUsersMap.set(u.uid, u));
    } catch (authError) {
      console.error("Warning: Failed to fetch Auth users. Displaying Firestore data only.", authError);
    }

    // 3. Map Firestore Users to UserData
    const users: UserData[] = usersSnapshot.docs.map(doc => {
      const data = doc.data();
      const authUser = authUsersMap.get(doc.id);

      return {
        id: doc.id,
        uid: doc.id,
        displayName: data.displayName || data.name || authUser?.displayName || 'N/A',
        email: data.email || authUser?.email || 'N/A',
        role: data.role || 'pending',
        // Use Auth metadata if available, otherwise "Unknown"
        lastSignInTime: authUser?.metadata?.lastSignInTime
          ? format(new Date(authUser.metadata.lastSignInTime), 'PPP')
          : 'Unknown',
        disabled: authUser?.disabled ?? data.disabled ?? false,
        hasAuthRecord: !!authUser,
        // Include avatar if available in Firestore
        avatarUrl: data.photoURL || authUser?.photoURL,
      };
    });

    return users;
  } catch (error) {
    console.error("Critical Error fetching users from Firestore:", error);
    return [];
  }
}

export default async function UsersPage() {
  const users = await getUsers();

  const totalUsers = users.length;
  const adminUsers = users.filter(u => u.role === 'Admin').length;
  const pendingUsers = users.filter(u => u.role === 'pending').length;
  const enabledUsers = users.filter(u => !u.disabled).length;

  const pendingUsersList = users.filter(u => u.role === 'pending');

  return (
    <RoleBasedGuard allowedRoles={['Admin']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            <p className="text-muted-foreground">
              View, manage, and approve all users in the system.
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <Button asChild variant="outline">
              <Link href="/users/roles">
                <Shield className="mr-2 h-4 w-4" />
                Manage Roles
              </Link>
            </Button>
            <AddUserDialog />
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalUsers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Administrators</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminUsers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Enabled Users</CardTitle>
              <UserCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{enabledUsers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">{pendingUsers}</div>
            </CardContent>
          </Card>
        </div>


        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All Users</TabsTrigger>
            <TabsTrigger value="pending">
              Pending
              {pendingUsers > 0 && <span className="ml-2 inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-xs font-medium text-white">{pendingUsers}</span>}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="all">
            <Card>
              <CardHeader>
                <CardTitle>All System Users</CardTitle>
                <CardDescription>A complete list of all registered users.</CardDescription>
              </CardHeader>
              <CardContent>
                <UsersTableWithFilters users={users} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle>Pending Approval</CardTitle>
                <CardDescription>These users have registered but require an admin to assign a role and enable them.</CardDescription>
              </CardHeader>
              <CardContent>
                <UsersTableWithFilters users={pendingUsersList} showExport={false} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </RoleBasedGuard>
  );
}

