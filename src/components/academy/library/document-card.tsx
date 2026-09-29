'use client';

import { useState, useEffect } from 'react';
import { LibraryDocument, getGradientPreset, CardEffect } from '@/types/library';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, FileText, Clock, Eye, Bookmark, Lock, DollarSign, Globe } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useFirebase } from '@/firebase/provider';
import { addBookmarkAction, removeBookmarkAction, getBookmarksAction, isBookmarkedAction } from '@/app/actions/bookmark-actions';
import { useToast } from '@/hooks/use-toast';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface DocumentCardProps {
    document: LibraryDocument;
    priority?: boolean;
}

/**
 * Premium Document Card - "Bookstore" Aesthetic
 * Now with dynamic gradients from presets, card effects, and access badges
 */
export function DocumentCard({ document, priority = false }: DocumentCardProps) {
    const { user } = useFirebase();
    const { toast } = useToast();
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [bookmarkDocId, setBookmarkDocId] = useState<string | null>(null);
    const [isBookmarkLoading, setIsBookmarkLoading] = useState(false);

    const documentUrl = `/academy/library/${document.id}`;

    useEffect(() => {
        if (!user) return;
        getIdTokenOrThrow().then(t => isBookmarkedAction(t, documentUrl)).then(setIsBookmarked).catch(() => {});
    }, [user, documentUrl]);

    const handleBookmarkToggle = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user || isBookmarkLoading) return;

        setIsBookmarkLoading(true);
        try {
            if (isBookmarked) {
                let docId = bookmarkDocId;
                if (!docId) {
                    const bookmarks = await getBookmarksAction(await getIdTokenOrThrow());
                    const match = bookmarks.find(b => b.url === documentUrl);
                    docId = match?.id ?? null;
                }
                if (!docId) {
                    toast({ variant: 'destructive', title: 'Error', description: 'Could not find bookmark.' });
                    return;
                }
                const result = await removeBookmarkAction(await getIdTokenOrThrow(), docId);
                if (result.success) {
                    setIsBookmarked(false);
                    setBookmarkDocId(null);
                    toast({ title: 'Bookmark removed' });
                } else {
                    toast({ variant: 'destructive', title: 'Error', description: result.error });
                }
            } else {
                const result = await addBookmarkAction(await getIdTokenOrThrow(), {
                    type: 'post',
                    title: document.title,
                    subtitle: document.description,
                    imageUrl: document.thumbnailUrl,
                    url: documentUrl,
                });
                if (result.success) {
                    setIsBookmarked(true);
                    setBookmarkDocId(result.bookmarkId ?? null);
                    toast({ title: 'Bookmarked!', description: 'Saved to your bookmarks.' });
                } else {
                    toast({ variant: 'destructive', title: 'Error', description: result.error });
                }
            }
        } finally {
            setIsBookmarkLoading(false);
        }
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '';
        const mb = bytes / (1024 * 1024);
        return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
    };

    const formatPrice = (priceInCents?: number) => {
        if (!priceInCents) return 'Free';
        return `$${(priceInCents / 100).toFixed(2)}`;
    };

    // Get gradient from preset
    const getGradientStyle = () => {
        const preset = getGradientPreset(document.gradientPreset);
        return `linear-gradient(135deg, ${preset.from}33, ${preset.via}22, ${preset.to}11)`;
    };

    const getCategoryIcon = (category?: string) => {
        const icons: Record<string, string> = {
            'Guides': '📖', 'Research': '🔬', 'Manuals': '📋', 'Templates': '📄',
            'Reports': '📊', 'Courses': '🎓', 'Ebooks': '📚', 'Other': '📁',
        };
        return icons[category || 'Other'] || '📄';
    };

    const getAccessBadge = () => {
        switch (document.accessType) {
            case 'free':
                return <Badge className="bg-emerald-500/90 text-white border-0">Free</Badge>;
            case 'paid':
                return <Badge className="bg-amber-500/90 text-white border-0">{formatPrice(document.price)}</Badge>;
            case 'subscription':
                return <Badge className="bg-purple-500/90 text-white border-0">🔄 Sub</Badge>;
            case 'role':
                return <Badge className="bg-blue-500/90 text-white border-0"><Lock className="w-3 h-3" /></Badge>;
            default:
                return <Badge className="bg-emerald-500/90 text-white border-0">Free</Badge>;
        }
    };

    // Card effect classes
    const getCardEffectClass = () => {
        switch (document.cardEffect) {
            case 'glow':
                return 'hover:shadow-[0_0_30px_rgba(var(--primary),0.3)]';
            case 'shimmer':
                return 'overflow-hidden before:absolute before:inset-0 before:-translate-x-full hover:before:translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent before:transition-transform before:duration-1000';
            case 'float':
                return '';
            default:
                return '';
        }
    };

    const getHoverAnimation = () => {
        if (document.cardEffect === 'float') {
            return { y: -8, transition: { type: 'spring', stiffness: 200 } };
        }
        return { y: -5, transition: { type: 'spring', stiffness: 300 } };
    };

    return (
        <motion.div
            whileHover={getHoverAnimation()}
        >
            <Link href={`/academy/library/${document.id}`}>
                <Card className={cn(
                    "relative h-full overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 group",
                    getCardEffectClass()
                )}>
                    {/* Visual Header - Book Cover Style */}
                    <div
                        className="relative aspect-[4/3] overflow-hidden"
                        style={{ background: document.thumbnailUrl ? undefined : getGradientStyle() }}
                    >
                        {document.thumbnailUrl ? (
                            <Image
                                src={document.thumbnailUrl}
                                alt={document.title}
                                fill
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                priority={priority}
                            />
                        ) : (
                            /* Document Preview Placeholder */
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
                                <div className="text-6xl mb-3 group-hover:scale-110 transition-transform duration-300">
                                    {getCategoryIcon(document.category)}
                                </div>
                                <div className="w-16 h-1 bg-gradient-to-r from-transparent via-foreground/20 to-transparent rounded-full" />
                            </div>
                        )}

                        {/* Hover overlay with "Read" action */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <div className="flex items-center gap-2 bg-white/90 text-black px-4 py-2 rounded-full font-medium text-sm shadow-lg scale-90 group-hover:scale-100 transition-transform">
                                <Eye className="w-4 h-4" />
                                {document.accessType === 'free' ? 'Read Now' : 'View Details'}
                            </div>
                        </div>

                        {/* Category badge */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <Badge
                                variant="secondary"
                                className="bg-black/50 text-white backdrop-blur-md border-0 text-xs"
                            >
                                {document.category || 'Document'}
                            </Badge>
                            {document.language && (
                                <Badge
                                    variant="secondary"
                                    className="bg-black/50 text-white backdrop-blur-md border-0 text-xs flex items-center gap-1"
                                >
                                    <Globe className="w-3 h-3" />
                                    {document.language}
                                </Badge>
                            )}
                        </div>

                        {/* Access badge */}
                        <div className="absolute top-3 right-3">
                            {getAccessBadge()}
                        </div>
                    </div>

                    <CardHeader className="p-4 pb-2">
                        <h3 className="font-bold text-lg leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                            {document.title}
                        </h3>
                        {document.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {document.description}
                            </p>
                        )}
                    </CardHeader>

                    <CardContent className="p-4 pt-0">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                            <div className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {document.pageCount && document.pageCount > 0 ? `${document.pageCount} pages` : 'PDF'}
                            </div>
                            {document.readingTime && document.readingTime > 0 && (
                                <div className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {document.readingTime} min
                                </div>
                            )}
                            {document.viewCount && document.viewCount > 0 && (
                                <div className="flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    {document.viewCount}
                                </div>
                            )}
                        </div>
                    </CardContent>

                    <CardFooter className="p-4 pt-0 flex items-center justify-between border-t border-border/50 mt-auto pt-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {document.author ? (
                                <>
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span className="truncate max-w-[100px]">{document.author}</span>
                                </>
                            ) : (
                                <>
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>
                                        {document.createdAt
                                            ? formatDistanceToNow(new Date(document.createdAt), { addSuffix: true })
                                            : 'Recently added'}
                                    </span>
                                </>
                            )}
                        </div>
                        <button
                            onClick={handleBookmarkToggle}
                            disabled={isBookmarkLoading}
                            className="p-1 rounded-md hover:bg-muted transition-colors disabled:opacity-50"
                            aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
                        >
                            <Bookmark
                                className={cn(
                                    "w-4 h-4 transition-colors",
                                    isBookmarked
                                        ? "fill-primary text-primary"
                                        : "text-muted-foreground/50 group-hover:text-primary"
                                )}
                            />
                        </button>
                    </CardFooter>
                </Card>
            </Link>
        </motion.div>
    );
}
