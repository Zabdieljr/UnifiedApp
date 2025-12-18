
'use client';

import { useMemo, useState } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import Link from 'next/link';

import type { Topic } from '@/app/actions/topic-actions';
import type { Content } from '@/app/actions';
import { AddTopicDialog } from '@/components/topics/add-topic-dialog';
import { TopicsTable } from '@/components/topics/topics-table';
import { ClonedTopicsTable } from '@/components/topics/cloned-topics-table';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookText, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

export default function TopicsPage() {
  const firestore = useFirestore();

  const topicsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'topics'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const contentsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'contents'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: topics, isLoading } = useCollection<Topic>(topicsCollectionRef);
  const { data: contents } = useCollection<Content>(contentsCollectionRef);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'main' | 'cloned'>('main');

  // Separate main topics from cloned topics
  const mainTopics = useMemo(() => {
    if (!topics) return [];
    return topics.filter(topic => !topic.isClone);
  }, [topics]);

  const clonedTopics = useMemo(() => {
    if (!topics) return [];
    return topics.filter(topic => topic.isClone === true);
  }, [topics]);

  const displayedTopics = viewMode === 'main' ? mainTopics : clonedTopics;

  const filteredTopics = useMemo(() => {
    return displayedTopics.filter(topic => {
      const matchesSearch = topic.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || topic.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [displayedTopics, searchQuery, categoryFilter]);

  const topicCategories = useMemo(() => {
    if (!topics) return [];
    return [...new Set(topics.map(c => c.category).filter(Boolean))];
  }, [topics]);

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {viewMode === 'main' ? (
                  <BookText className="h-8 w-8" />
                ) : (
                  <Copy className="h-8 w-8" />
                )}
                <CardTitle className="text-2xl">
                  {viewMode === 'main' ? 'Main Topics' : 'Cloned Topics'}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {/* Toggle Button */}
                <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                  <Button
                    size="sm"
                    variant={viewMode === 'main' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('main')}
                  >
                    Main Topics
                  </Button>
                  <Button
                    size="sm"
                    variant={viewMode === 'cloned' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('cloned')}
                  >
                    Cloned Topics ({clonedTopics.length})
                  </Button>
                </div>
                {viewMode === 'main' && (
                  <>
                    <Button size="sm" asChild>
                      <Link href="/topics/categories">Manage Categories</Link>
                    </Button>
                    <AddTopicDialog />
                  </>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor='search'>Busqueda</Label>
                <Input
                  id='search'
                  placeholder='Buscar...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las Categorías</SelectItem>
                    {topicCategories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center space-x-4 p-2">
                    <Skeleton className="h-[50px] w-[100px] rounded-md" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-1/4" />
                    </div>
                    <div className="flex-1">
                      <Skeleton className="h-5 w-1/3" />
                    </div>
                    <div className="flex-1 text-right">
                      <Skeleton className="h-8 w-24 ml-auto" />
                    </div>
                  </div>
                ))}
              </div>
            ) : viewMode === 'main' ? (
              <TopicsTable topics={filteredTopics} />
            ) : (
              <ClonedTopicsTable
                topics={filteredTopics}
                allTopics={topics || []}
                contents={contents || []}
              />
            )}
          </CardContent>
        </Card>

      </div>
    </RoleBasedGuard>
  );
}

