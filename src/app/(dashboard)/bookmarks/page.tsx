'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Bookmark,
    BookmarkCheck,
    Search,
    Filter,
    Trash2,
    ExternalLink,
    FolderPlus,
    MoreVertical,
    FileText,
    Video,
    Radio,
    GraduationCap,
    ShoppingBag,
    Users,
    Clock,
    Grid,
    List,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';
import {
    getBookmarksAction,
    removeBookmarkAction,
    getBookmarkFoldersAction,
    BookmarkItem,
    BookmarkFolder,
    BookmarkType,
} from '@/app/actions/bookmark-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';


// Type icons and colors
const TYPE_CONFIG: Record<BookmarkType, { icon: React.ReactNode; color: string; label: string }> = {
    post: { icon: <FileText className="h-4 w-4" />, color: '#3B82F6', label: 'Posts' },
    course: { icon: <GraduationCap className="h-4 w-4" />, color: '#8B5CF6', label: 'Courses' },
    stream: { icon: <Radio className="h-4 w-4" />, color: '#EF4444', label: 'Streams' },
    product: { icon: <ShoppingBag className="h-4 w-4" />, color: '#10B981', label: 'Products' },
    user: { icon: <Users className="h-4 w-4" />, color: '#F59E0B', label: 'People' },
    consultation: { icon: <Video className="h-4 w-4" />, color: '#EC4899', label: 'Consultations' },
};

// Bookmark card component
function BookmarkCard({
    bookmark,
    viewMode,
    onRemove,
}: {
    bookmark: BookmarkItem;
    viewMode: 'grid' | 'list';
    onRemove: (id: string) => void;
}) {
    const config = TYPE_CONFIG[bookmark.type];

    if (viewMode === 'list') {
        return (
            <motion.div
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-4 p-4 rounded-xl border hover:bg-muted/50 transition-colors group"
            >
                <div
                    className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${config.color}20` }}
                >
                    <div style={{ color: config.color }}>{config.icon}</div>
                </div>

                <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{bookmark.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{bookmark.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {format(bookmark.savedAt, 'MMM d')}
                </div>

                <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <Button size="icon" variant="ghost" asChild>
                        <Link href={bookmark.url}>
                            <ExternalLink className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => onRemove(bookmark.id)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
        >
            <Card className="group hover:shadow-lg transition-all overflow-hidden">
                <div
                    className="h-2"
                    style={{ backgroundColor: config.color }}
                />
                <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                        <div
                            className="h-10 w-10 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: `${config.color}20` }}
                        >
                            <div style={{ color: config.color }}>{config.icon}</div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                            {config.label}
                        </Badge>
                    </div>

                    <h3 className="font-semibold line-clamp-2 mb-1">{bookmark.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{bookmark.subtitle}</p>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(bookmark.savedAt, 'MMM d, yyyy')}
                        </span>

                        <div className="flex gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                            <Button size="sm" variant="ghost" asChild>
                                <Link href={bookmark.url}>Open</Link>
                            </Button>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive"
                                onClick={() => onRemove(bookmark.id)}
                            >
                                <Trash2 className="h-3 w-3" />
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

export default function BookmarksPage() {
    const { toast } = useToast();
    const [user, setUser] = useState<User | null>(null);
    const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
    const [folders, setFolders] = useState<BookmarkFolder[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState<BookmarkType | 'all'>('all');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

    // Listen to auth state
    useEffect(() => {
        initializeFirebase();
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, (authUser) => {
            setUser(authUser);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        async function loadData() {
            if (!user?.uid) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            try {
                const [bookmarksData, foldersData] = await Promise.all([
                    getBookmarksAction(await getIdTokenOrThrow()),
                    getBookmarkFoldersAction(await getIdTokenOrThrow()),
                ]);
                setBookmarks(bookmarksData);
                setFolders(foldersData);
            } catch (error) {
                console.error('Failed to load bookmarks:', error);
                toast({ variant: 'destructive', title: 'Error', description: 'Failed to load bookmarks' });
            } finally {
                setIsLoading(false);
            }
        }
        loadData();
    }, [user?.uid, toast]);

    const handleRemove = async (id: string) => {
        if (!user?.uid) return;

        // Optimistic update
        setBookmarks(prev => prev.filter(b => b.id !== id));

        const result = await removeBookmarkAction(await getIdTokenOrThrow(), id);
        if (result.success) {
            toast({ title: 'Bookmark removed' });
        } else {
            // Reload on failure
            const data = await getBookmarksAction(await getIdTokenOrThrow());
            setBookmarks(data);
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const filteredBookmarks = bookmarks.filter(b => {
        if (searchQuery && !b.title.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false;
        }
        if (selectedType !== 'all' && b.type !== selectedType) {
            return false;
        }
        return true;
    });

    // Group by type for counts
    const typeCounts = bookmarks.reduce((acc, b) => {
        acc[b.type] = (acc[b.type] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return (
        <RoleBasedGuard feature="Bookmarks">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                                <Bookmark className="h-5 w-5 text-white" />
                            </div>
                            Bookmarks
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            {bookmarks.length} saved items
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search bookmarks..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="pl-10 w-64"
                            />
                        </div>
                        <div className="flex border rounded-lg p-1">
                            <Button
                                size="icon"
                                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                                onClick={() => setViewMode('grid')}
                                className="h-8 w-8"
                            >
                                <Grid className="h-4 w-4" />
                            </Button>
                            <Button
                                size="icon"
                                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                                onClick={() => setViewMode('list')}
                                className="h-8 w-8"
                            >
                                <List className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Type filters */}
                <div className="flex gap-2 flex-wrap">
                    <Button
                        size="sm"
                        variant={selectedType === 'all' ? 'default' : 'outline'}
                        onClick={() => setSelectedType('all')}
                        className="gap-1"
                    >
                        All
                        <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                            {bookmarks.length}
                        </Badge>
                    </Button>
                    {Object.entries(TYPE_CONFIG).map(([type, config]) => {
                        const count = typeCounts[type] || 0;
                        if (count === 0) return null;
                        return (
                            <Button
                                key={type}
                                size="sm"
                                variant={selectedType === type ? 'default' : 'outline'}
                                onClick={() => setSelectedType(type as BookmarkType)}
                                className="gap-1"
                            >
                                {config.icon}
                                {config.label}
                                <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                                    {count}
                                </Badge>
                            </Button>
                        );
                    })}
                </div>

                {/* Bookmarks grid/list */}
                {isLoading ? (
                    <div className={cn(
                        viewMode === 'grid'
                            ? "grid gap-4 md:grid-cols-2 lg:grid-cols-3"
                            : "space-y-2"
                    )}>
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />
                        ))}
                    </div>
                ) : filteredBookmarks.length > 0 ? (
                    <AnimatePresence mode="popLayout">
                        <motion.div
                            layout
                            className={cn(
                                viewMode === 'grid'
                                    ? "grid gap-4 md:grid-cols-2 lg:grid-cols-3"
                                    : "space-y-2"
                            )}
                        >
                            {filteredBookmarks.map(bookmark => (
                                <BookmarkCard
                                    key={bookmark.id}
                                    bookmark={bookmark}
                                    viewMode={viewMode}
                                    onRemove={handleRemove}
                                />
                            ))}
                        </motion.div>
                    </AnimatePresence>
                ) : (
                    <Card className="py-16 text-center">
                        <BookmarkCheck className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
                        <h3 className="text-lg font-medium mb-2">No bookmarks found</h3>
                        <p className="text-muted-foreground">
                            {searchQuery
                                ? `No results for "${searchQuery}"`
                                : 'Start saving items to access them later'}
                        </p>
                    </Card>
                )}
            </div>
        </RoleBasedGuard>
    );
}
