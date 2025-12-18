

'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Line,
  LineChart,
  Legend,
  Tooltip,
} from 'recharts';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

const activityData = [
    { name: 'Jan', Plagas: 40, Temas: 24 },
    { name: 'Feb', Plagas: 30, Temas: 13 },
    { name: 'Mar', Plagas: 20, Temas: 98 },
    { name: 'Apr', Plagas: 27, Temas: 39 },
    { name: 'May', Plagas: 18, Temas: 48 },
    { name: 'Jun', Plagas: 23, Temas: 38 },
    { name: 'Jul', Plagas: 34, Temas: 43 },
];

const asesoriasData = [
    { name: 'Agrícola', value: 60, fill: 'hsl(var(--chart-1))' },
    { name: 'Nutrición', value: 20, fill: 'hsl(var(--chart-3))'  },
    { name: 'Agua y Riego', value: 20, fill: 'hsl(var(--chart-2))'  },
];

interface DashboardClientProps {
  totalUsers: number;
  userGrowthData: { month: string; users: number }[];
}

export function DashboardClient({ totalUsers, userGrowthData }: DashboardClientProps) {
  return (
    <div className='space-y-6'>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>User Growth</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ChartContainer config={{}} className="h-[250px] w-full">
                <LineChart data={userGrowthData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" tickFormatter={(value) => value.slice(0, 3)} />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="users" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
            </ChartContainer>
            <p className="text-center text-sm text-muted-foreground mt-4">Total users: {totalUsers}</p>
          </CardContent>
        </Card>
        
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Plagas vs Temas Activity</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ChartContainer config={{}} className="h-[250px] w-full">
                <LineChart data={activityData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" tickFormatter={(value) => value.slice(0, 3)} />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Legend iconType="plainline" />
                    <Line type="monotone" dataKey="Plagas" stroke="#ef4444" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Temas" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

       <Card>
          <CardHeader>
            <CardTitle>Asesorías by Category</CardTitle>
          </CardHeader>
          <CardContent>
             <ChartContainer config={{}} className="h-[300px] w-full">
                <PieChart>
                    <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                    <Pie
                        data={asesoriasData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={120}
                        labelLine={false}
                        paddingAngle={5}
                    >
                    {asesoriasData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                    </Pie>
                    <Legend wrapperStyle={{paddingTop: '20px'}} />
                </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
    </div>
  );
}

