
'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { User, Mail, MapPin, Wheat, Milestone, CalendarDays } from 'lucide-react';
import type { UserData } from '../users-table';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';

interface ClientDetailsHeaderProps {
  user: UserData;
}

const InfoItem = ({ icon, label, value }: { icon: React.ReactNode, label: string, value?: string | string[] }) => {
    if (!value || (Array.isArray(value) && value.length === 0)) return null;

    const displayValue = Array.isArray(value) ? (
        <div className="flex flex-wrap gap-2">
            {value.map((item, index) => <Badge key={index} variant="secondary">{item}</Badge>)}
        </div>
    ) : (
        <span className="font-medium">{value}</span>
    );
    
    return (
        <div className="flex items-start gap-3">
            <div className="text-muted-foreground mt-0.5">{icon}</div>
            <div className='flex flex-col'>
                <span className="text-xs text-muted-foreground">{label}</span>
                {displayValue}
            </div>
        </div>
    );
};

export function ClientDetailsHeader({ user }: ClientDetailsHeaderProps) {
    const { brand } = useBrand();
    const agriculture = isAgricultureEnabled(brand);
    const getInitials = (name: string) => {
        const names = name.split(' ');
        if (names.length > 1) return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
        return name.substring(0, 2).toUpperCase();
    };

    return (
        <Card>
            <CardContent className="p-6">
                <div className="flex flex-col md:flex-row items-start gap-6">
                    <Avatar className="h-24 w-24 border">
                        <AvatarImage src={user.photoURL} alt={user.displayName} />
                        <AvatarFallback className="text-3xl">{user.displayName ? getInitials(user.displayName) : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1">
                        <div className='flex items-center gap-4'>
                            <h1 className="text-2xl font-bold">{user.displayName}</h1>
                            <Badge variant={user.role === 'Admin' ? 'destructive' : 'secondary'}>{user.role}</Badge>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-2">
                           <Mail className="h-4 w-4" /> {user.email}
                        </p>
                         <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                            <InfoItem icon={<User className="h-4 w-4" />} label="Assigned Advisor" value={user.assignedAdvisorId || 'Unassigned'} />
                             <InfoItem icon={<CalendarDays className="h-4 w-4" />} label="Last Contact" value={user.lastContactDate as string | undefined} />
                            {agriculture ? (
                                <>
                                    <InfoItem icon={<Milestone className="h-4 w-4" />} label="Farm Name" value={user.farmName || 'N/A'} />
                                    <InfoItem icon={<MapPin className="h-4 w-4" />} label="Farm Location" value={user.farmLocation || 'N/A'} />
                                    <InfoItem icon={<Wheat className="h-4 w-4" />} label="Main Crops" value={user.mainCrops} />
                                </>
                            ) : (
                                <InfoItem icon={<MapPin className="h-4 w-4" />} label="Location" value={[user.city, user.country].filter(Boolean).join(', ') || 'N/A'} />
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

