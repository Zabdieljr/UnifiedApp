
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { FilePenLine, PlusCircle, BookText } from 'lucide-react';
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
import { collection, orderBy, query } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import Image from 'next/image';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DeleteContentDialog } from '@/components/delete-content-dialog';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { ContentFormDialog } from '@/components/content-form-dialog';
import {
  Content,
} from '@/app/actions';
import { getAllPestsAction, Pest } from '@/app/actions/pest-actions';
import { Topic } from '@/app/actions/topic-actions';


export default function ContentsPage() {
  const firestore = useFirestore();
  const contentsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'contents'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const topicsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'topics'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: contents, isLoading: isLoadingContents, error } = useCollection<Content>(contentsCollectionRef);
  const { data: topics, isLoading: isLoadingTopics } = useCollection<Topic>(topicsCollectionRef);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [allPests, setAllPests] = useState<Pest[]>([]);

  // Fetch all pests for ID-to-name resolution
  useEffect(() => {
    getAllPestsAction().then(result => {
      if (result.pests) setAllPests(result.pests);
    });
  }, []);

  // Helper to resolve pest identifier (ID or name) to display name
  const resolvePestName = (identifier: string): string => {
    const pest = allPests.find(p => p.id === identifier || p.scientificName === identifier);
    return pest?.scientificName || identifier;
  };

  const filteredContents = useMemo(() => {
    if (!contents) return [];
    return contents.filter(content => {
      const nameToSearch = content.scientificName || content.title || '';
      const matchesSearch = nameToSearch.toLowerCase().includes(searchQuery.toLowerCase()) || content.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || content.category === categoryFilter;
      const matchesType = typeFilter === 'all' || content.contentType === typeFilter;
      return matchesSearch && matchesCategory && matchesType;
    });
  }, [contents, searchQuery, categoryFilter, typeFilter]);

  const mainContents = useMemo(() => filteredContents.filter(c => c.contentType !== 'Topic'), [filteredContents]);
  // topicContents is replaced by 'topics' fetched directly

  const categories = useMemo(() => {
    if (!contents) return [];
    return [...new Set(contents.map(c => c.category).filter(Boolean))];
  }, [contents]);

  const contentTypes = useMemo(() => {
    if (!contents) return [];
    // Exclude 'Topic' from the filter dropdown
    return [...new Set(contents.map(c => c.contentType).filter(c => c && c !== 'Topic'))];
  }, [contents]);

  const formatDate = (date: { seconds: number; nanoseconds: number; } | Date | string) => {
    if (!date) return 'N/A';
    if (typeof date === 'string') return date; // Already formatted (e.g., from Topic)
    if (date instanceof Date) {
      return format(date, 'PPP');
    }
    return format(new Date(date.seconds * 1000), 'PPP');
  };


  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <FilePenLine className="h-8 w-8" />
                <CardTitle className="text-2xl">CONTENTS</CardTitle>
              </div>
              <div className='flex items-center gap-2'>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/contents/categories">Manage Categories</Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/contents/types">Manage Types</Link>
                </Button>
                <ContentFormDialog>
                  <Button size="sm" className="gap-1">
                    <PlusCircle className="h-4 w-4" />
                    CREATE
                  </Button>
                </ContentFormDialog>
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
                <Label htmlFor="search-input">Search</Label>
                <Input
                  id="search-input"
                  placeholder="Search by name or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter} disabled={categories.length === 0}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Content Type</Label>
                <Select value={typeFilter} onValueChange={setTypeFilter} disabled={contentTypes.length === 0}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {contentTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Content Items</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden w-[100px] sm:table-cell">
                      Image
                    </TableHead>
                    <TableHead>Scientific Name</TableHead>
                    <TableHead>Family</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Pests</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingContents ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell className="hidden sm:table-cell"><Skeleton className="h-16 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : mainContents.length > 0 ? (
                    mainContents.map((content: Content) => (
                      <TableRow key={content.id}>
                        <TableCell className="hidden sm:table-cell">
                          {content.coverImageUrl ? (
                            <Image
                              src={content.coverImageUrl}
                              alt={content.scientificName}
                              width={64}
                              height={64}
                              className="aspect-square rounded-md object-cover"
                            />
                          ) : (
                            <div className="h-16 w-16 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">
                              No Image
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {content.scientificName}
                        </TableCell>
                        <TableCell>{content.family}</TableCell>
                        <TableCell>{content.category}</TableCell>
                        <TableCell>{content.contentType}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {content.pests && content.pests.length > 0 ? (
                              content.pests.map(pest => (
                                <Badge key={pest} variant="secondary">{resolvePestName(pest)}</Badge>
                              ))
                            ) : (
                              <span className="text-xs text-muted-foreground">N/A</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(content.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <ContentFormDialog content={content}>
                              <Button variant="ghost" size="icon">
                                <FilePenLine className="h-4 w-4" />
                              </Button>
                            </ContentFormDialog>
                            <DeleteContentDialog contentId={content.id} contentName={content.scientificName} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center">
                        No main content found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <BookText className="h-8 w-8" />
              <CardTitle>Topic Content Stubs</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden w-[100px] sm:table-cell">Image</TableHead>
                    <TableHead>Topic Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingTopics ? (
                    Array.from({ length: 2 }).map((_, i) => (
                      <TableRow key={`topic-skel-${i}`}>
                        <TableCell className="hidden sm:table-cell"><Skeleton className="h-16 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : topics && topics.length > 0 ? (
                    topics.map((topic: Topic) => (
                      <TableRow key={topic.id}>
                        <TableCell className="hidden sm:table-cell">
                          {topic.coverImageUrl || true ? (
                            <img
                              src={topic.coverImageUrl || 'https://picsum.photos/seed/placeholder/200/100'}
                              alt={topic.title}
                              className="h-16 w-16 rounded-md object-cover aspect-square"
                            />
                          ) : (
                            <div className="h-16 w-16 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">
                              No Image
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {topic.title}
                        </TableCell>
                        <TableCell>{topic.category}</TableCell>
                        <TableCell>{formatDate(topic.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" asChild>
                              <Link href={`/topics/${topic.id}`}>
                                <FilePenLine className="h-4 w-4" />
                              </Link>
                            </Button>
                            {/* Topics are managed in the Topics page, no delete action here for now or redirect */}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        No topic-based content found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

