'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    PresenterPodcastRecommendations,
    RoomRecommendation,
    RECOMMENDATIONS_LABEL,
} from '@/types/rooms';
import {
    getPresenterRecommendationsAction,
    trackRecommendationClickAction,
} from '@/app/actions/room-recommendations-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ClipboardList, ShoppingBag, LinkIcon, ExternalLink, ChevronRight } from 'lucide-react';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface PresenterRecommendationsProps {
    userId: string;
    title?: string;
    /** Render nothing (not even a heading) when the person has no recommendations */
    hideWhenEmpty?: boolean;
}

function ItemChip({ rec, onOpen }: { rec: RoomRecommendation; onOpen: (r: RoomRecommendation) => void }) {
    const isProduct = rec.kind === 'product';
    return (
        <button
            type="button"
            onClick={() => onOpen(rec)}
            className="flex items-center gap-2 rounded-lg border p-2 text-left hover:border-primary/50 hover:bg-muted/40 transition-colors w-full"
        >
            <div className="h-9 w-9 rounded-md bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                {rec.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={rec.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                ) : isProduct ? (
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                ) : (
                    <LinkIcon className="h-4 w-4 text-muted-foreground" />
                )}
            </div>
            <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium truncate">{rec.title}</span>
                {isProduct && typeof rec.price === 'number' && (
                    <span className="block text-xs text-muted-foreground">${rec.price}</span>
                )}
            </span>
            {isProduct ? <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> : <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
        </button>
    );
}

export function PresenterRecommendations({ userId, title, hideWhenEmpty }: PresenterRecommendationsProps) {
    const t = useTranslations('room.recs');
    const router = useRouter();
    const [groups, setGroups] = useState<PresenterPodcastRecommendations[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        getPresenterRecommendationsAction(userId)
            .then(g => { if (!cancelled) setGroups(g); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [userId]);

    const handleOpen = (rec: RoomRecommendation) => {
        getIdTokenOrThrow().then(t => trackRecommendationClickAction(t, rec.roomId, rec.id)).catch(() => {});
        if (rec.url.startsWith('/')) {
            router.push(rec.url);
        } else {
            const ok = window.confirm(`This opens an external link in a new tab:\n${rec.url}`);
            if (ok) window.open(rec.url, '_blank', 'noopener,noreferrer');
        }
    };

    if (loading) {
        return (
            <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-24 w-full rounded-xl" />
            </div>
        );
    }

    if (groups.length === 0) {
        if (hideWhenEmpty) return null;
        return (
            <div className="text-center py-8 text-muted-foreground rounded-xl border border-dashed">
                <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">{t('noneShared')}</p>
            </div>
        );
    }

    const total = groups.reduce((n, g) => n + g.items.length, 0);

    return (
        <section className="space-y-3">
            <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                <h2 className="text-lg font-semibold">{title || `${RECOMMENDATIONS_LABEL} from podcasts`}</h2>
                <Badge variant="secondary">{total}</Badge>
            </div>

            <div className="space-y-4">
                {groups.map(group => (
                    <div key={group.roomId} className="rounded-xl border p-3">
                        <Link
                            href={`/rooms/${group.roomId}`}
                            className="flex items-center justify-between gap-2 mb-2 group"
                        >
                            <span className="min-w-0">
                                <span className="block text-sm font-medium truncate group-hover:text-primary transition-colors">
                                    {group.roomTitle || 'Podcast'}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {group.latestAt.toLocaleDateString()} · {group.items.length} item{group.items.length === 1 ? '' : 's'}
                                </span>
                            </span>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs shrink-0">
                                Recap <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                        </Link>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {group.items.map(rec => (
                                <ItemChip key={rec.id} rec={rec} onOpen={handleOpen} />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
