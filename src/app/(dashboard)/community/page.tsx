
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { NewPostForm } from '@/components/community/new-post-form';
import { PostCard, type Post } from '@/components/community/post-card';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { MessageSquare, Search } from 'lucide-react';
import { TopicBrowser } from '@/components/community/topic-browser';
import { useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';

export default function CommunityPage() {
  const firestore = useFirestore();
  const searchParams = useSearchParams();
  const selectedTopic = searchParams.get('topic');
  const highlightedPostId = searchParams.get('post');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch all recent posts, and we will filter on the client
  const postsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'posts'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: posts, isLoading } = useCollection<Post>(postsQuery);

  useEffect(() => {
    if (highlightedPostId && posts) {
      const element = document.querySelector(`[data-post-id="${highlightedPostId}"]`);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('animate-flash');
          setTimeout(() => element.classList.remove('animate-flash'), 2000);
        }, 100);
      }
    }
  }, [highlightedPostId, posts]);


  const filteredPosts = useMemo(() => {
    if (!posts) return [];

    let topicFilteredPosts = posts;

    // 1. Filter by selected topic
    if (selectedTopic && selectedTopic !== 'all') {
      topicFilteredPosts = posts.filter(post =>
        post.topicPath?.includes(selectedTopic)
      );
    }

    // 2. Filter by search query
    if (!searchQuery) {
      return topicFilteredPosts;
    }

    return topicFilteredPosts.filter(post =>
      post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.authorName.toLowerCase().includes(searchQuery.toLowerCase())
    );

  }, [posts, selectedTopic, searchQuery]);

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer', 'Moderator']}>
      <div className="space-y-6">
        <TopicBrowser />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search community posts..."
            className="w-full pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="space-y-6">
          <Card>
            <CardContent className="p-4">
              <NewPostForm />
            </CardContent>
          </Card>

          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : filteredPosts && filteredPosts.length > 0 ? (
            filteredPosts.map((post, index) => <PostCard key={post.id} post={post} priority={index < 2} />)
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground">
                <MessageSquare className="mx-auto h-12 w-12" />
                <p className="mt-4">No posts found.</p>
                <p className="text-sm">{searchQuery ? 'Try a different search term.' : (selectedTopic ? 'Be the first to post in this topic!' : 'Be the first to share something!')}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </RoleBasedGuard>
  );
}

