
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Bug, PlusCircle, Copy, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  getAllPestsAction,
  Pest,
} from '@/app/actions/pest-actions';
import {
  deletePestAction,
  seedPestsAction,
  getPestTypesAction,
  getAllContentsAction,
  Content,
} from '@/app/actions';
import { SeedPestsButton } from '@/components/seed-pests-button';
import { EditPestDialog } from '@/components/edit-pest-dialog';
import { DeletePestDialog } from '@/components/delete-pest-dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';



export default function PestsPage() {
  const [pests, setPests] = useState<Pest[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cloneFilter, setCloneFilter] = useState('all'); // 'all', 'global', 'clones'

  const loadData = useCallback(async () => {
    setLoading(true);
    const [pestResult, contentResult] = await Promise.all([
      getAllPestsAction(),
      getAllContentsAction(),
    ]);
    if (pestResult.pests) {
      setPests(pestResult.pests);
    }
    if (contentResult.contents) {
      setContents(contentResult.contents);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Helper to resolve content IDs to names
  const resolveContentName = (contentId: string): string => {
    const content = contents.find(c => c.id === contentId);
    return content?.scientificName || content?.title || contentId;
  };

  const filteredPests = useMemo(() => {
    return pests.filter(pest => {
      const matchesSearch = pest.scientificName.toLowerCase().includes(searchQuery.toLowerCase()) || pest.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || pest.category === categoryFilter;
      const matchesType = typeFilter === 'all' || pest.type === typeFilter;
      const matchesClone = cloneFilter === 'all' ||
        (cloneFilter === 'global' && !pest.isClone) ||
        (cloneFilter === 'clones' && pest.isClone);
      return matchesSearch && matchesCategory && matchesType && matchesClone;
    });
  }, [pests, searchQuery, categoryFilter, typeFilter, cloneFilter]);

  const pestTypes = useMemo(() => [...new Set(pests.map(p => p.type))], [pests]);
  const categories = useMemo(() => [...new Set(pests.map(p => p.category))], [pests]);

  // Stats
  const globalCount = pests.filter(p => !p.isClone).length;
  const cloneCount = pests.filter(p => p.isClone).length;

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Bug className="h-8 w-8" />
                <div>
                  <CardTitle className="text-2xl">Pests</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {globalCount} global templates • {cloneCount} clones
                  </p>
                </div>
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={cloneFilter} onValueChange={setCloneFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Pests</SelectItem>
                    <SelectItem value="global">Global Templates Only</SelectItem>
                    <SelectItem value="clones">Clones Only</SelectItem>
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
                  <TableHead>Status</TableHead>
                  <TableHead>Linked Content</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      Loading pests...
                    </TableCell>
                  </TableRow>
                ) : filteredPests.length > 0 ? (
                  filteredPests.map((pest: Pest) => (
                    <TableRow key={pest.id}>
                      <TableCell className="font-medium">
                        {pest.scientificName}
                      </TableCell>
                      <TableCell>
                        {pest.isClone ? (
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 gap-1">
                            <Copy className="h-3 w-3" />
                            Clone
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-blue-500/20 text-blue-400 gap-1">
                            <Globe className="h-3 w-3" />
                            Global
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {pest.isClone && pest.contentRefs && pest.contentRefs.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {pest.contentRefs.map((ref, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {resolveContentName(ref)}
                              </Badge>
                            ))}
                          </div>
                        ) : pest.isClone ? (
                          <span className="text-xs text-muted-foreground italic">Unlinked</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>{pest.category}</TableCell>
                      <TableCell>{pest.type}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <EditPestDialog pest={pest} pestTypes={pestTypes} categories={categories} />
                          <DeletePestDialog pestId={pest.id} pestName={pest.scientificName} onPestDeleted={loadData} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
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

