
'use client';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '../ui/button';
import Link from 'next/link';
import { format } from 'date-fns';
import type { UserRecord } from 'firebase-admin/auth';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';

export interface UserData extends Partial<UserRecord> {
  id: string; // Ensure id is always present
  uid: string;
  role?: 'Admin' | 'Member' | 'Advisor' | 'Moderator' | 'Sponsor' | 'pending';
  lastSignInTime?: string;
  farmName?: string;
  farmLocation?: string;
  mainCrops?: string[];
  city?: string;
  country?: string;
  assignedAdvisorId?: string;
  lastContactDate?: { seconds: number; nanoseconds: number } | string;
}

interface ClientsTableProps {
  users: UserData[];
}

export function ClientsTable({ users }: ClientsTableProps) {
  const { brand } = useBrand();
  const agriculture = isAgricultureEnabled(brand);
    const formatDate = (date: { seconds: number; nanoseconds: number } | string | undefined) => {
        if (!date) return 'N/A';
        if (typeof date === 'string') return date;
        if (typeof date === 'object' && date.seconds) {
            return format(new Date(date.seconds * 1000), 'PPP');
        }
        return 'N/A';
    };


  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Client Name</TableHead>
          <TableHead>{agriculture ? 'Farm Location' : 'Location'}</TableHead>
          {agriculture && <TableHead>Main Crops</TableHead>}
          <TableHead>Last Contact</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.length > 0 ? (
          users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.displayName}</TableCell>
              <TableCell>
                {agriculture
                  ? user.farmLocation || 'N/A'
                  : [user.city, user.country].filter(Boolean).join(', ') || 'N/A'}
              </TableCell>
              {agriculture && (
                <TableCell>
                  {user.mainCrops && user.mainCrops.length > 0
                    ? user.mainCrops.join(', ')
                    : 'N/A'
                  }
                </TableCell>
              )}
              <TableCell>
                {formatDate(user.lastContactDate)}
              </TableCell>
              <TableCell className="text-right">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/crm/${user.uid}`}>
                    View Details
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={5} className="h-24 text-center">
              No clients found.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

