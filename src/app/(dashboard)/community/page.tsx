
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, orderBy, query, getCountFromServer, where } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { NewPostForm } from '@/components/community/new-post-form';
import { PostCard, type Post } from '@/components/community/post-card';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import {
  MessageSquare,
  Search,
  Users,
  TrendingUp,
  Sparkles,
  PenLine,
  Heart,
  LayoutGrid,
  LayoutList,
  EyeOff,
  Eye as EyeIcon
} from 'lucide-react';
import { TopicBrowser } from '@/components/community/topic-browser';
import { TrendingSidebar } from '@/components/community/trending-sidebar';
import { FeaturedAcademySpotlight } from '@/components/academy/featured-academy-spotlight';
import { ShopSpotlight } from '@/components/shop/shop-spotlight';
import { useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/context/subscription-context';
import { Badge } from '@/components/ui/badge';
import { Crown, Lock } from 'lucide-react';
import { usePermissions } from '@/hooks/use-permissions';

import Link from 'next/link';

// Community stats type
interface CommunityStats {
  totalPosts: number;
  totalUsers: number;
  todayPosts: number;
}

// Stat card component
function StatCard({
  icon: Icon,
  label,
  value,
  gradient
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  gradient: string;
}) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-xl p-4 transition-all duration-300",
      "hover:scale-[1.02] hover:shadow-lg",
      "bg-gradient-to-br backdrop-blur-sm border border-white/10",
      gradient
    )}>
      <div className="absolute top-0 right-0 w-20 h-20 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="relative z-10">
        <Icon className="h-5 w-5 text-white/80 mb-2" />
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-white/70">{label}</p>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { canUseFeature } = useSubscription();
  const { hasCommunityAction } = usePermissions(); // Add usePermissions hook
  const searchParams = useSearchParams();
  const selectedTopic = searchParams.get('topic');
  const highlightedPostId = searchParams.get('post');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'compact'>('card');
  const [stats, setStats] = useState<CommunityStats>({ totalPosts: 0, totalUsers: 0, todayPosts: 0 });
  const [showNewPostForm, setShowNewPostForm] = useState(false);
  const [showSpotlights, setShowSpotlights] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('community_show_spotlights') !== 'false';
    }
    return true;
  });

  const toggleSpotlights = () => {
    setShowSpotlights(prev => {
      const next = !prev;
      localStorage.setItem('community_show_spotlights', String(next));
      return next;
    });
  };

  // Check subscription features OR role permissions
  // Users can post if their plan allows it OR their role explicitly allows it
  const canCreatePosts = canUseFeature('create_posts') || hasCommunityAction('post');
  const canPostComments = canUseFeature('post_comments') || hasCommunityAction('comment');

  // Fetch community stats
  useEffect(() => {
    async function fetchStats() {
      if (!firestore) return;
      try {
        const [allPostsSnapshot, hiddenPostsSnapshot] = await Promise.all([
          getCountFromServer(collection(firestore, 'posts')),
          getCountFromServer(query(collection(firestore, 'posts'), where('hidden', '==', true))),
        ]);
        const postsSnapshot = { data: () => ({ count: allPostsSnapshot.data().count - hiddenPostsSnapshot.data().count }) };
        const usersSnapshot = await getCountFromServer(collection(firestore, 'users'));
        setStats({
          totalPosts: postsSnapshot.data().count,
          totalUsers: usersSnapshot.data().count,
          todayPosts: Math.floor(postsSnapshot.data().count * 0.1) // Approximate today's posts
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      }
    }
    fetchStats();
  }, [firestore]);

  // Fetch all recent posts
  const postsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'posts'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: allPosts, isLoading } = useCollection<Post>(postsQuery);
  const posts = useMemo(() => allPosts?.filter(p => !p.hidden) ?? null, [allPosts]);

  // Scroll to highlighted post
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

  // Filter posts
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

  // Calculate engagement for trending
  const trendingPosts = useMemo(() => {
    if (!posts) return [];
    return [...posts]
      .sort((a, b) => {
        const aEngagement = (a.likedBy?.length || 0) + (a.commentsCount || 0) + (a.reshareCount || 0);
        const bEngagement = (b.likedBy?.length || 0) + (b.commentsCount || 0) + (b.reshareCount || 0);
        return bEngagement - aEngagement;
      })
      .slice(0, 3);
  }, [posts]);

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Member', 'Moderator', 'Regular']}>
      <div className="space-y-6">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 p-6 md:p-8">
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-1/2 -right-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-1/2 -left-1/4 w-80 h-80 bg-purple-400/20 rounded-full blur-3xl animate-pulse delay-1000" />
            <div className="absolute top-1/4 left-1/2 w-64 h-64 bg-indigo-400/10 rounded-full blur-2xl animate-bounce-slow" />
          </div>

          <div className="relative z-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
                  <Sparkles className="h-8 w-8 animate-pulse" />
                  Community Hub
                </h1>
                <p className="text-white/80 text-lg">
                  Connect, share, and grow together
                </p>
              </div>

              {/* Quick action button - subscription aware */}
              {canCreatePosts ? (
                <Button
                  onClick={() => setShowNewPostForm(!showNewPostForm)}
                  size="lg"
                  className="bg-white text-purple-700 hover:bg-white/90 shadow-lg hover:shadow-xl transition-all duration-300"
                  data-tour="create-post"
                >
                  <PenLine className="mr-2 h-5 w-5" />
                  Create Post
                </Button>
              ) : (
                <Link href="/pricing">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="bg-white/20 text-white hover:bg-white/30 shadow-lg transition-all duration-300 gap-2"
                  >
                    <Lock className="h-4 w-4" />
                    Upgrade to Post
                    <Badge className="bg-amber-500 text-white ml-1">Pro+</Badge>
                  </Button>
                </Link>
              )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard
                icon={MessageSquare}
                label="Total Posts"
                value={stats.totalPosts}
                gradient="from-pink-500/80 to-rose-500/80"
              />
              <StatCard
                icon={Users}
                label="Community Members"
                value={stats.totalUsers}
                gradient="from-blue-500/80 to-cyan-500/80"
              />
              <StatCard
                icon={TrendingUp}
                label="Today's Activity"
                value={stats.todayPosts}
                gradient="from-emerald-500/80 to-teal-500/80"
              />
              <StatCard
                icon={Heart}
                label="Engagement Rate"
                value="94%"
                gradient="from-orange-500/80 to-amber-500/80"
              />
            </div>
          </div>
        </div>

        {/* Expandable New Post Form */}
        <div className={cn(
          "transition-all duration-500 ease-in-out overflow-hidden",
          showNewPostForm ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        )}>
          <Card className="border-2 border-dashed border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/50 to-indigo-50/50 dark:from-purple-950/20 dark:to-indigo-950/20">
            <CardContent className="p-4 md:p-6">
              <NewPostForm onPostSubmit={() => setShowNewPostForm(false)} />
            </CardContent>
          </Card>
        </div>

        {/* Topic Browser with Sticky Action Button */}
        <div data-tour="topic-browser">
          <TopicBrowser
            action={
              canCreatePosts ? (
                <Button
                  onClick={() => setShowNewPostForm(!showNewPostForm)}
                  size="sm"
                  className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md hover:shadow-lg transition-all"
                >
                  <PenLine className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Post</span>
                </Button>
              ) : (
                <Link href="/pricing">
                  <Button size="sm" variant="outline" className="gap-2">
                    <Lock className="h-4 w-4" />
                    <span className="hidden sm:inline">Upgrade</span>
                  </Button>
                </Link>
              )
            }
          />
        </div>

        {/* Spotlights Row - Academy on Left, Shop on Right */}
        <div>
          <div className="flex items-center justify-end mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleSpotlights}
              className="text-xs text-muted-foreground gap-1.5"
            >
              {showSpotlights ? (
                <><EyeOff className="h-3.5 w-3.5" />Hide Spotlights</>
              ) : (
                <><EyeIcon className="h-3.5 w-3.5" />Show Spotlights</>
              )}
            </Button>
          </div>
          <div className={cn(
            "grid grid-cols-1 lg:grid-cols-2 gap-6 transition-all duration-500 overflow-hidden",
            showSpotlights ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"
          )}>
            <FeaturedAcademySpotlight maxCourses={5} />
            <ShopSpotlight maxProducts={5} />
          </div>
        </div>

        {/* Search and View Toggle */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1" data-tour="community-search">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search posts, authors, topics..."
              className="w-full pl-10 h-11 bg-background/80 backdrop-blur-sm border-muted-foreground/20 focus:border-purple-500 transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex gap-1 p-1 bg-muted rounded-lg">
            <Button
              variant={viewMode === 'card' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('card')}
              className="gap-2"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Cards</span>
            </Button>
            <Button
              variant={viewMode === 'compact' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('compact')}
              className="gap-2"
            >
              <LayoutList className="h-4 w-4" />
              <span className="hidden sm:inline">Compact</span>
            </Button>
          </div>
        </div>

        {/* Main Content with Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          {/* Posts Feed */}
          <div className={cn(
            viewMode === 'card' ? "space-y-4" : "space-y-2"
          )} data-tour="post-feed">
            {isLoading ? (
              // Premium skeleton loading
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="overflow-hidden bg-background/60 backdrop-blur-sm border-muted-foreground/10">
                  <CardContent className="p-4 md:p-6">
                    <div className="flex gap-4">
                      <Skeleton className="h-12 w-12 rounded-full shrink-0" />
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-32 w-full rounded-lg" />
                        <div className="flex gap-4">
                          <Skeleton className="h-8 w-16" />
                          <Skeleton className="h-8 w-16" />
                          <Skeleton className="h-8 w-16" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : filteredPosts && filteredPosts.length > 0 ? (
              filteredPosts.map((post, index) => (
                <PostCard
                  key={post.id}
                  post={post}
                  priority={index < 2}
                />
              ))
            ) : (
              // Empty state with premium styling
              <Card className="overflow-hidden bg-gradient-to-br from-background to-muted/30 border-dashed border-2">
                <CardContent className="p-8 md:p-12 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 flex items-center justify-center">
                    <MessageSquare className="h-10 w-10 text-purple-500" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No posts found</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    {searchQuery
                      ? 'Try adjusting your search terms or explore different topics.'
                      : selectedTopic
                        ? 'Be the first to start a conversation in this topic!'
                        : 'The community is waiting for your first post!'}
                  </p>
                  {canCreatePosts ? (
                    <Button
                      onClick={() => setShowNewPostForm(true)}
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                    >
                      <PenLine className="mr-2 h-4 w-4" />
                      Create the First Post
                    </Button>
                  ) : (
                    <Link href="/pricing">
                      <Button className="gap-2">
                        <Crown className="h-4 w-4" />
                        Upgrade to Create Posts
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Trending Sidebar - visible on large screens */}
          <aside className="hidden lg:block" data-tour="trending-sidebar">
            <div className="sticky top-4">
              <TrendingSidebar />
            </div>
          </aside>
        </div>
      </div>
    </RoleBasedGuard>
  );
}
