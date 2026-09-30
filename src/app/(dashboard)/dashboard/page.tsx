
'use client';

import {
  Users,
  CheckCircle,
  Activity,
  FileText,
  Bug,
  Radio,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { DashboardClient } from '@/components/dashboard-client';
import { MoonPhaseCard } from '@/components/moon-phase-card';
import { MyTasksWidget } from '@/components/dashboard/my-tasks-widget';
import { ContinueLearning } from '@/components/academy/continue-learning';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { useUser } from '@/firebase';
import { useState, useEffect, useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';
import { UserData } from '@/components/users-table';
import { Content } from '@/app/actions';
import { Pest } from '@/app/actions';
import { Skeleton } from '@/components/ui/skeleton';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';


// Mock data for initial display
const initialStats = {
  totalUsers: 1125,
  userGrowthData: [
    { month: 'Jan', users: 100 }, { month: 'Feb', users: 150 },
    { month: 'Mar', users: 220 }, { month: 'Apr', users: 300 },
    { month: 'May', users: 450 }, { month: 'Jun', users: 600 },
    { month: 'Jul', users: 800 }, { month: 'Aug', users: 950 },
    { month: 'Sep', users: 1125 },
  ]
};

const initialBehaviorData = [
  { name: 'Normal User', value: 70, fill: 'hsl(var(--chart-1))' },
  { name: 'Power User', value: 20, fill: 'hsl(var(--chart-2))' },
  { name: 'At-Risk', value: 10, fill: 'hsl(var(--chart-5))' },
];


export default function DashboardPage() {
  const { userRole, isRoleLoading } = useUser();
  const firestore = useFirestore();
  const { brand } = useBrand();
  const agriculture = isAgricultureEnabled(brand);
  const [stats, setStats] = useState(initialStats);
  const [behaviorData, setBehaviorData] = useState(initialBehaviorData);
  const [activitiesToday, setActivitiesToday] = useState(0);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const canViewAllUsers = !isRoleLoading && (userRole === 'Admin' || userRole === 'Advisor');

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore || !canViewAllUsers) return null;
    return collection(firestore, 'users');
  }, [firestore, canViewAllUsers]);

  const contentsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'contents');
  }, [firestore]);

  // Agriculture pack: pest reports. Otherwise the card shows live rooms.
  const pestsCollectionRef = useMemoFirebase(() => {
    if (!firestore || !agriculture) return null;
    return collection(firestore, 'pests');
  }, [firestore, agriculture]);

  const roomsCollectionRef = useMemoFirebase(() => {
    if (!firestore || agriculture) return null;
    return collection(firestore, 'rooms');
  }, [firestore, agriculture]);

  const { data: users, isLoading: usersLoading } = useCollection<UserData>(usersCollectionRef);
  const { data: contents, isLoading: contentsLoading } = useCollection<Content>(contentsCollectionRef);
  const { data: pests, isLoading: pestsLoading } = useCollection<Pest>(pestsCollectionRef);
  const { data: rooms, isLoading: roomsLoading } = useCollection(roomsCollectionRef);

  useEffect(() => {
    const fetchActivities = async () => {
      if (!firestore || !users) {
        // Wait for firestore and the initial user list to be available
        return;
      }

      setActivitiesLoading(true);

      const twentyFourHoursAgo = Timestamp.fromMillis(Date.now() - 24 * 60 * 60 * 1000);

      // This is not perfectly performant for huge user bases, but fine for many apps.
      // A more scalable solution would use a separate top-level collection for recent activities.
      let totalActivities = 0;
      for (const user of users) {
        const activitySubcollectionRef = collection(firestore, `users/${user.uid}/activityLog`);
        const recentActivityQuery = query(activitySubcollectionRef, where('timestamp', '>=', twentyFourHoursAgo));
        const activitySnapshot = await getCountFromServer(recentActivityQuery);
        totalActivities += activitySnapshot.data().count;
      }

      setActivitiesToday(totalActivities);
      setActivitiesLoading(false);
    }
    fetchActivities();
  }, [firestore, users]);


  useEffect(() => {
    if (users && users.length > 0) {
      const powerUsers = users.filter(u => u.tags?.includes('Power User')).length;
      const atRiskUsers = users.filter(u => u.tags?.includes('At-Risk')).length;
      const normalUsers = users.length - powerUsers - atRiskUsers;

      if (powerUsers > 0 || atRiskUsers > 0 || normalUsers > 0) {
        setBehaviorData([
          { name: 'Normal User', value: normalUsers, fill: 'hsl(var(--chart-1))' },
          { name: 'Power User', value: powerUsers, fill: 'hsl(var(--chart-2))' },
          { name: 'At-Risk', value: atRiskUsers, fill: 'hsl(var(--chart-5))' },
        ]);
      } else if (users.length > 0) {
        setBehaviorData([
          { name: 'Normal User', value: users.length, fill: 'hsl(var(--chart-1))' },
          { name: 'Power User', value: 0, fill: 'hsl(var(--chart-2))' },
          { name: 'At-Risk', value: 0, fill: 'hsl(var(--chart-5))' },
        ]);
      }
    }
  }, [users]);


  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Member', 'Sponsor', 'Moderator']}>
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your dashboard</p>
        </div>

        {/* Continue Learning Widget - shows only if user has enrolled courses */}
        <ContinueLearning />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-6 w-6 text-primary" />
            </CardHeader>
            <CardContent>
              {usersLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{users ? users.length : '0'}</div>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Contents</CardTitle>
              <FileText className="h-6 w-6 text-green-500" />
            </CardHeader>
            <CardContent>
              {contentsLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{contents ? contents.length : '0'}</div>}
            </CardContent>
          </Card>
          {agriculture ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pest Reports</CardTitle>
                <Bug className="h-6 w-6 text-destructive" />
              </CardHeader>
              <CardContent>
                {pestsLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{pests ? pests.length : '0'}</div>}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Live Rooms</CardTitle>
                <Radio className="h-6 w-6 text-violet-500" />
              </CardHeader>
              <CardContent>
                {roomsLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{rooms ? rooms.length : '0'}</div>}
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Activities Today</CardTitle>
              <Activity className="h-6 w-6 text-yellow-500" />
            </CardHeader>
            <CardContent>
              {activitiesLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{activitiesToday}</div>}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={agriculture ? 'lg:col-span-2 space-y-6' : 'lg:col-span-3 space-y-6'}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  User Behavior Insights
                </CardTitle>
                <CardDescription>Real-time classification of user engagement.</CardDescription>
              </CardHeader>
              <CardContent>
                {usersLoading ? <Skeleton className="h-[300px] w-full" /> : (
                  <ChartContainer config={{}} className="h-[300px] w-full">
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                      <Pie data={behaviorData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={80} outerRadius={120} labelLine={false} paddingAngle={5}>
                        {behaviorData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    </PieChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
            <DashboardClient totalUsers={stats.totalUsers} userGrowthData={stats.userGrowthData} />
            {userRole === 'Advisor' && <MyTasksWidget />}
          </div>
          {agriculture && (
            <div className="lg:col-span-1">
              <MoonPhaseCard />
            </div>
          )}
        </div>

      </div>
    </RoleBasedGuard>
  );
}

