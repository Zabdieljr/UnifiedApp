'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
    RoomRecommendation,
    RECOMMENDATION_MAX_TITLE_LENGTH,
    RECOMMENDATION_MAX_NOTE_LENGTH,
} from '@/types/rooms';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ExternalLink, ShoppingBag, LinkIcon, Pencil, Trash2, Check, X, ClipboardList } from 'lucide-react';

interface RoomRecommendationsPanelProps {
    recommendations: RoomRecommendation[];
    canManage: boolean; // host or moderator
    onAddClick: () => void;
    onOpen: (rec: RoomRecommendation) => void;
    onRemove: (recId: string) => void;
    onEdit: (recId: string, patch: { title?: string; url?: string; note?: string }) => void;
}

function RecCard({ rec, canManage, onOpen, onRemove, onEdit }: {
    rec: RoomRecommendation;
    canManage: boolean;
    onOpen: (rec: RoomRecommendation) => void;
    onRemove: (recId: string) => void;
    onEdit: (recId: string, patch: { title?: string; url?: string; note?: string }) => void;
}) {
    const t = useTranslations('room.recs');
    const tc = useTranslations('common');
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState(rec.title);
    const [url, setUrl] = useState(rec.url);
    const [note, setNote] = useState(rec.note ?? '');

    const isProduct = rec.kind === 'product';

    const saveEdit = () => {
        onEdit(rec.id, {
            title: title.trim() || rec.title,
            // product URLs are derived from the catalog — only links are editable
            url: isProduct ? undefined : (url.trim() || rec.url),
            note: note.trim(),
        });
        setEditing(false);
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="rounded-xl border p-3 bg-background"
        >
            <div className="flex gap-3">
                {/* Thumbnail */}
                <div className="h-14 w-14 rounded-lg bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                    {rec.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={rec.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                    ) : isProduct ? (
                        <ShoppingBag className="h-6 w-6 text-muted-foreground" />
                    ) : (
                        <LinkIcon className="h-6 w-6 text-muted-foreground" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    {editing ? (
                        <div className="space-y-1.5">
                            <Input value={title} maxLength={RECOMMENDATION_MAX_TITLE_LENGTH} onChange={(e) => setTitle(e.target.value)} className="h-8 text-sm" placeholder={t('title')} />
                            {!isProduct && (
                                <Input value={url} onChange={(e) => setUrl(e.target.value)} className="h-8 text-sm" placeholder="https://…" />
                            )}
                            <Input value={note} maxLength={RECOMMENDATION_MAX_NOTE_LENGTH} onChange={(e) => setNote(e.target.value)} className="h-8 text-sm" placeholder={t('note')} />
                            <div className="flex gap-1">
                                <Button size="sm" className="h-7 gap-1 text-xs" onClick={saveEdit}><Check className="h-3.5 w-3.5" /> {tc('save')}</Button>
                                <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={() => setEditing(false)}><X className="h-3.5 w-3.5" /> {tc('cancel')}</Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium leading-snug line-clamp-2">{rec.title}</p>
                                {isProduct && typeof rec.price === 'number' && (
                                    <span className="text-sm font-semibold shrink-0">${rec.price}</span>
                                )}
                            </div>
                            {rec.note && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{rec.note}</p>}
                            <div className="flex items-center gap-1.5 mt-1.5">
                                <Badge variant="secondary" className="text-[10px] gap-1 h-5">
                                    {isProduct ? <ShoppingBag className="h-3 w-3" /> : <LinkIcon className="h-3 w-3" />}
                                    {isProduct ? t('product') : t('link')}
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">by {rec.pinnedByName}</span>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {!editing && (
                <div className="flex items-center gap-2 mt-2">
                    <Button size="sm" className="h-8 flex-1 gap-1.5" onClick={() => onOpen(rec)}>
                        {isProduct ? <ShoppingBag className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                        {isProduct ? t('viewProduct') : t('openLink')}
                    </Button>
                    {canManage && (
                        <>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={() => setEditing(true)}>
                                <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => onRemove(rec.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </>
                    )}
                </div>
            )}
        </motion.div>
    );
}

export function RoomRecommendationsPanel({
    recommendations,
    canManage,
    onAddClick,
    onOpen,
    onRemove,
    onEdit,
}: RoomRecommendationsPanelProps) {
    const t = useTranslations('room.recs');
    const sorted = [...recommendations].sort(
        (a, b) => (b.pinnedAt?.getTime() ?? 0) - (a.pinnedAt?.getTime() ?? 0),
    );

    return (
        <div className="flex flex-col h-[calc(100vh-80px)]">
            {canManage && (
                <div className="p-4 border-b shrink-0">
                    <Button className="w-full gap-2" onClick={onAddClick}>
                        <Plus className="h-4 w-4" />
                        {t('add')}
                    </Button>
                </div>
            )}

            <div className="flex-1 overflow-y-auto p-4">
                {sorted.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                        <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-40" />
                        <p className="text-sm font-medium">{t('nothingPinned')}</p>
                        <p className="text-xs mt-1">
                            {canManage ? t('addHint') : t('hostHasnt')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <AnimatePresence initial={false}>
                            {sorted.map(rec => (
                                <RecCard
                                    key={rec.id}
                                    rec={rec}
                                    canManage={canManage}
                                    onOpen={onOpen}
                                    onRemove={onRemove}
                                    onEdit={onEdit}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            <p className="px-4 py-2 text-[11px] text-muted-foreground border-t shrink-0">
                {t('disclaimer')}
            </p>
        </div>
    );
}
