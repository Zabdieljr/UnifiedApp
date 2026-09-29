'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Search,
    Command,
    Users,
    FileText,
    Video,
    Radio,
    GraduationCap,
    MessageSquare,
    ShoppingBag,
    Coins,
    Settings,
    ArrowRight,
    Clock,
    TrendingUp,
    Sparkles,
    X,
    Hash,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Search result types
type SearchCategory = 'all' | 'users' | 'posts' | 'courses' | 'streams' | 'products' | 'pages';

interface SearchResult {
    id: string;
    type: SearchCategory;
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    imageUrl?: string;
    url: string;
    badge?: string;
}

// Quick actions
const QUICK_ACTIONS: SearchResult[] = [
    { id: 'go-live', type: 'pages', title: 'Go Live', subtitle: 'Start streaming', icon: <Radio className="h-4 w-4" />, url: '/live/studio' },
    { id: 'book-call', type: 'pages', title: 'Book a Call', subtitle: 'Video consultation', icon: <Video className="h-4 w-4" />, url: '/video-consultations' },
    { id: 'buy-credits', type: 'pages', title: 'Buy Credits', subtitle: 'Top up your wallet', icon: <Coins className="h-4 w-4" />, url: '/credits' },
    { id: 'settings', type: 'pages', title: 'Settings', subtitle: 'Account preferences', icon: <Settings className="h-4 w-4" />, url: '/settings' },
];

// Generate mock search results
function generateMockResults(query: string): SearchResult[] {
    if (!query.trim()) return [];

    const results: SearchResult[] = [];
    const q = query.toLowerCase();

    // Users
    const users = ['Sarah Chen', 'Alex Rivera', 'Marcus Johnson', 'Emily Rodriguez', 'Michael Park'];
    users.filter(u => u.toLowerCase().includes(q)).forEach((name, i) => {
        results.push({
            id: `user-${i}`,
            type: 'users',
            title: name,
            subtitle: '@' + name.toLowerCase().replace(' ', ''),
            url: `/profile/${name.toLowerCase().replace(' ', '-')}`,
        });
    });

    // Posts
    const posts = ['How to grow tomatoes', 'Best practices for React', 'Live streaming tips', 'Credit system guide'];
    posts.filter(p => p.toLowerCase().includes(q)).forEach((title, i) => {
        results.push({
            id: `post-${i}`,
            type: 'posts',
            title,
            subtitle: '3 days ago',
            icon: <FileText className="h-4 w-4" />,
            url: '/community',
        });
    });

    // Courses
    const courses = ['Advanced React Patterns', 'Node.js Masterclass', 'TypeScript Fundamentals', 'CSS Grid Complete Guide'];
    courses.filter(c => c.toLowerCase().includes(q)).forEach((title, i) => {
        results.push({
            id: `course-${i}`,
            type: 'courses',
            title,
            subtitle: '12 lessons',
            icon: <GraduationCap className="h-4 w-4" />,
            url: '/academy',
            badge: i === 0 ? 'Popular' : undefined,
        });
    });

    // Streams
    const streams = ['Live coding session', 'AMA with experts', 'Tech talk Friday'];
    streams.filter(s => s.toLowerCase().includes(q)).forEach((title, i) => {
        results.push({
            id: `stream-${i}`,
            type: 'streams',
            title,
            subtitle: 'Starting soon',
            icon: <Radio className="h-4 w-4" />,
            url: '/live',
            badge: i === 0 ? 'LIVE' : undefined,
        });
    });

    // Products
    const products = ['Premium Seeds Pack', 'Organic Fertilizer', 'Garden Tools Set'];
    products.filter(p => p.toLowerCase().includes(q)).forEach((title, i) => {
        results.push({
            id: `product-${i}`,
            type: 'products',
            title,
            subtitle: '$29.99',
            icon: <ShoppingBag className="h-4 w-4" />,
            url: '/shop',
        });
    });

    return results;
}

// Result item component
function ResultItem({
    result,
    isSelected,
    onSelect,
}: {
    result: SearchResult;
    isSelected: boolean;
    onSelect: () => void;
}) {
    const getCategoryIcon = () => {
        switch (result.type) {
            case 'users': return <Users className="h-4 w-4" />;
            case 'posts': return <FileText className="h-4 w-4" />;
            case 'courses': return <GraduationCap className="h-4 w-4" />;
            case 'streams': return <Radio className="h-4 w-4" />;
            case 'products': return <ShoppingBag className="h-4 w-4" />;
            default: return <FileText className="h-4 w-4" />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={onSelect}
            className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all",
                isSelected
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
            )}
        >
            {/* Icon/Avatar */}
            {result.type === 'users' ? (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={result.imageUrl} />
                    <AvatarFallback className="text-xs">
                        {result.title.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                </Avatar>
            ) : (
                <div className={cn(
                    "h-8 w-8 rounded-lg flex items-center justify-center",
                    isSelected ? "bg-primary-foreground/20" : "bg-muted"
                )}>
                    {result.icon || getCategoryIcon()}
                </div>
            )}

            {/* Content */}
            <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{result.title}</p>
                {result.subtitle && (
                    <p className={cn(
                        "text-xs truncate",
                        isSelected ? "text-primary-foreground/70" : "text-muted-foreground"
                    )}>
                        {result.subtitle}
                    </p>
                )}
            </div>

            {/* Badge */}
            {result.badge && (
                <Badge
                    variant={result.badge === 'LIVE' ? 'destructive' : 'secondary'}
                    className="text-xs"
                >
                    {result.badge}
                </Badge>
            )}

            {/* Arrow */}
            <ArrowRight className={cn(
                "h-4 w-4 opacity-0 transition-opacity",
                isSelected && "opacity-100"
            )} />
        </motion.div>
    );
}

// Category filter
function CategoryFilter({
    selected,
    onChange,
}: {
    selected: SearchCategory;
    onChange: (cat: SearchCategory) => void;
}) {
    const categories: { id: SearchCategory; label: string; icon: React.ReactNode }[] = [
        { id: 'all', label: 'All', icon: <Sparkles className="h-3 w-3" /> },
        { id: 'users', label: 'Users', icon: <Users className="h-3 w-3" /> },
        { id: 'posts', label: 'Posts', icon: <FileText className="h-3 w-3" /> },
        { id: 'courses', label: 'Courses', icon: <GraduationCap className="h-3 w-3" /> },
        { id: 'streams', label: 'Streams', icon: <Radio className="h-3 w-3" /> },
        { id: 'products', label: 'Products', icon: <ShoppingBag className="h-3 w-3" /> },
    ];

    return (
        <div className="flex gap-1 p-2 border-b overflow-x-auto">
            {categories.map(cat => (
                <Button
                    key={cat.id}
                    size="sm"
                    variant={selected === cat.id ? 'secondary' : 'ghost'}
                    onClick={() => onChange(cat.id)}
                    className="h-7 text-xs gap-1 shrink-0"
                >
                    {cat.icon}
                    {cat.label}
                </Button>
            ))}
        </div>
    );
}

// Main command palette component
export function CommandPalette() {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<SearchCategory>('all');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [recentSearches, setRecentSearches] = useState<string[]>([
        'react', 'streaming', 'credits'
    ]);
    const inputRef = useRef<HTMLInputElement>(null);

    // Search state
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (!query.trim()) {
                setResults([]);
                return;
            }

            setIsLoading(true);
            try {
                // Import dynamically if needed or just use the imported action
                const { globalSearchAction } = await import('@/app/actions/search-actions');
                const { results: searchResults } = await globalSearchAction(await getIdTokenOrThrow(), query);

                // Filter by category if needed (client side for now, or move to server)
                const filtered = category === 'all'
                    ? searchResults
                    : searchResults.filter(r => r.type === category);

                setResults(filtered);
            } catch (err) {
                console.error(err);
                setResults([]);
            } finally {
                setIsLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, category]);

    // Keyboard shortcut to open
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Focus input when opened
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
        } else {
            setQuery('');
            setCategory('all');
            setSelectedIndex(0);
        }
    }, [isOpen]);

    // Reset selection when results change
    useEffect(() => {
        setSelectedIndex(0);
    }, [results.length]);

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const items = query ? results : QUICK_ACTIONS;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex(i => (i + 1) % items.length);
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex(i => (i - 1 + items.length) % items.length);
                break;
            case 'Enter':
                e.preventDefault();
                if (items[selectedIndex]) {
                    handleSelect(items[selectedIndex]);
                }
                break;
            case 'Escape':
                setIsOpen(false);
                break;
        }
    };

    const handleSelect = (result: SearchResult) => {
        // Add to recent searches
        if (query && !recentSearches.includes(query)) {
            setRecentSearches(prev => [query, ...prev.slice(0, 4)]);
        }
        router.push(result.url);
        setIsOpen(false);
    };

    const clearRecent = (search: string) => {
        setRecentSearches(prev => prev.filter(s => s !== search));
    };

    return (
        <>
            {/* Trigger button */}
            <Button
                variant="outline"
                onClick={() => setIsOpen(true)}
                className="relative w-full max-w-sm justify-start text-muted-foreground gap-2"
            >
                <Search className="h-4 w-4" />
                <span>Search...</span>
                <kbd className="absolute right-2 hidden md:inline-flex h-5 items-center gap-0.5 rounded border px-1.5 font-mono text-[10px] text-muted-foreground">
                    <span className="text-xs">⌘</span>K
                </kbd>
            </Button>

            {/* Dialog */}
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
                    {/* Search input */}
                    <div className="flex items-center gap-2 px-4 py-3 border-b">
                        <Search className="h-5 w-5 text-muted-foreground shrink-0" />
                        <Input
                            ref={inputRef}
                            placeholder="Search users, posts, courses, streams..."
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="border-0 focus-visible:ring-0 px-0 text-base placeholder:text-muted-foreground/50"
                        />
                        {query && (
                            <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setQuery('')}
                                className="h-6 w-6 shrink-0"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    {/* Category filters */}
                    {query && <CategoryFilter selected={category} onChange={setCategory} />}

                    {/* Results */}
                    <ScrollArea className="max-h-[400px]">
                        <div className="p-2">
                            {query ? (
                                results.length > 0 ? (
                                    <div className="space-y-1">
                                        {results.map((result, i) => (
                                            <ResultItem
                                                key={result.id}
                                                result={result}
                                                isSelected={i === selectedIndex}
                                                onSelect={() => handleSelect(result)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-muted-foreground">
                                        <Search className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>No results for "{query}"</p>
                                    </div>
                                )
                            ) : (
                                <>
                                    {/* Recent searches */}
                                    {recentSearches.length > 0 && (
                                        <div className="mb-4">
                                            <p className="text-xs font-medium text-muted-foreground px-2 mb-2 flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                Recent
                                            </p>
                                            <div className="flex flex-wrap gap-1 px-2">
                                                {recentSearches.map(search => (
                                                    <Badge
                                                        key={search}
                                                        variant="secondary"
                                                        className="cursor-pointer hover:bg-muted gap-1"
                                                        onClick={() => setQuery(search)}
                                                    >
                                                        {search}
                                                        <X
                                                            className="h-3 w-3 hover:text-destructive"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                clearRecent(search);
                                                            }}
                                                        />
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Quick actions */}
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground px-2 mb-2 flex items-center gap-1">
                                            <TrendingUp className="h-3 w-3" />
                                            Quick Actions
                                        </p>
                                        <div className="space-y-1">
                                            {QUICK_ACTIONS.map((action, i) => (
                                                <ResultItem
                                                    key={action.id}
                                                    result={action}
                                                    isSelected={i === selectedIndex}
                                                    onSelect={() => handleSelect(action)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </ScrollArea>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-4 py-2 border-t bg-muted/30 text-xs text-muted-foreground">
                        <div className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                                <kbd className="px-1.5 py-0.5 rounded border bg-background">↑↓</kbd>
                                Navigate
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="px-1.5 py-0.5 rounded border bg-background">↵</kbd>
                                Select
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="px-1.5 py-0.5 rounded border bg-background">esc</kbd>
                                Close
                            </span>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
