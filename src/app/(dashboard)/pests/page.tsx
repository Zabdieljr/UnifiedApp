
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Bug, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Pest,
  getAllPestsAction,
  deletePestAction,
  seedPestsAction,
  getPestTypesAction
} from '@/app/actions';
import { SeedPestsButton } from '@/components/seed-pests-button';
import { EditPestDialog } from '@/components/edit-pest-dialog';
import { DeletePestDialog } from '@/components/delete-pest-dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';



export default function PestsPage() {
  const [pests, setPests] = useState<Pest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const loadPests = useCallback(async () => {
    setLoading(true);
    const { pests: fetchedPests, error } = await getAllPestsAction();
    if (fetchedPests) {
      setPests(fetchedPests);
    }
    if (error) {
      console.error(error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPests();
  }, [loadPests]);

  const filteredPests = useMemo(() => {
    return pests.filter(pest => {
      const matchesSearch = pest.scientificName.toLowerCase().includes(searchQuery.toLowerCase()) || pest.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || pest.category === categoryFilter;
      const matchesType = typeFilter === 'all' || pest.type === typeFilter;
      return matchesSearch && matchesCategory && matchesType;
    });
  }, [pests, searchQuery, categoryFilter, typeFilter]);

  const pestTypes = useMemo(() => [...new Set(pests.map(p => p.type))], [pests]);
  const categories = useMemo(() => [...new Set(pests.map(p => p.category))], [pests]);

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Bug className="h-8 w-8" />
                <CardTitle className="text-2xl">Pests</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" asChild>
                  <Link href="/pests/types">Pest Types</Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/pests/content">Pest Topics</Link>
                </Button>
                <Button size="sm" className="gap-1" asChild>
                  <Link href="/pests/create">
                    <PlusCircle className="h-4 w-4" />
                    Create
                  </Link>
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <Input id="search" placeholder="Search by name or description..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pest Type</Label>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {pestTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {pests.length === 0 && !loading && (
          <SeedPestsButton />
        )}

        <Card>
          <CardHeader className="p-6 pb-4">
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scientific Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Loading pests...
                    </TableCell>
                  </TableRow>
                ) : filteredPests.length > 0 ? (
                  filteredPests.map((pest: Pest) => (
                    <TableRow key={pest.id}>
                      <TableCell className="font-medium">
                        {pest.scientificName}
                      </TableCell>
                      <TableCell>{pest.description}</TableCell>
                      <TableCell>{pest.category}</TableCell>
                      <TableCell>{pest.type}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <EditPestDialog pest={pest} pestTypes={pestTypes} categories={categories} />
                          <DeletePestDialog pestId={pest.id} pestName={pest.scientificName} onPestDeleted={loadPests} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No pests found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

