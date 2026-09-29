
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Heart } from 'lucide-react';
import { AddSponsorDialog } from '@/components/add-sponsor-dialog';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { EditSponsorDialog } from '@/components/edit-sponsor-dialog';
import { DeleteSponsorDialog } from '@/components/delete-sponsor-dialog';
import { Sponsor } from '@/lib/sponsors-data';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { updateSponsorStatusAction } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const SponsorStatusToggle = ({ sponsor }: { sponsor: Sponsor }) => {
    const { toast } = useToast();
    const [isToggling, setIsToggling] = useState(false);

    const handleToggle = async (newStatus: 'Active' | 'Inactive') => {
        setIsToggling(true);
        const result = await updateSponsorStatusAction(await getIdTokenOrThrow(), sponsor.id, newStatus);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Status Updated', description: `${sponsor.name} is now ${newStatus}.` });
        }
        setIsToggling(false);
    };

    return (
        <div className="flex items-center space-x-2">
            <Switch
                id={`status-${sponsor.id}`}
                checked={sponsor.status === 'Active'}
                onCheckedChange={(checked) => handleToggle(checked ? 'Active' : 'Inactive')}
                disabled={isToggling}
            />
            <Badge variant={sponsor.status === 'Active' ? 'default' : 'outline'}>
                {sponsor.status}
            </Badge>
        </div>
    );
};


export default function SponsorsPage() {
  const firestore = useFirestore();
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSponsors = useCallback(() => {
    if (!firestore) return;
    setIsLoading(true);
    const sponsorsQuery = query(collection(firestore, 'sponsors'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(sponsorsQuery, (snapshot) => {
      const sponsorsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Sponsor));
      setSponsors(sponsorsData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching sponsors:", error);
      setIsLoading(false);
    });

    return unsubscribe;
  }, [firestore]);

  useEffect(() => {
    const unsubscribe = fetchSponsors();
    return () => unsubscribe?.();
  }, [fetchSponsors]);

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Sponsor']}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Heart className="h-8 w-8 text-pink-500" />
              <div>
                  <CardTitle>Sponsors</CardTitle>
                  <CardDescription>
                  Manage your content sponsors and branding.
                  </CardDescription>
              </div>
            </div>
            <AddSponsorDialog onSponsorAdded={fetchSponsors} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Logo</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Skeleton className="h-[50px] w-[100px] rounded-md" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                ))
              ) : sponsors.length > 0 ? (
                sponsors.map((sponsor) => (
                  <TableRow key={sponsor.id}>
                    <TableCell>
                      <Image
                        src={sponsor.logoUrl || 'https://placehold.co/200x100/e2e8f0/e2e8f0'}
                        alt={`${sponsor.name} logo`}
                        width={100}
                        height={50}
                        className="aspect-video rounded-md object-contain"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{sponsor.name}</TableCell>
                    <TableCell>
                      <div className='text-sm'>
                          <p>{sponsor.contactEmail || 'No email'}</p>
                          <p className="text-muted-foreground">{sponsor.contactPhone || 'No phone'}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <SponsorStatusToggle sponsor={sponsor} />
                    </TableCell>
                    <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                            <EditSponsorDialog sponsor={sponsor} onSponsorUpdated={fetchSponsors} />
                            <DeleteSponsorDialog sponsorId={sponsor.id} sponsorName={sponsor.name} />
                        </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No sponsors found. Click "Add Sponsor" to create one.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </RoleBasedGuard>
  );
}

