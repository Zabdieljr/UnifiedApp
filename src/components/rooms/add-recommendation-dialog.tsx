'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { db, storage } from '@/firebase';
import { collection, getDocs, query, where, limit as fsLimit } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Search, Loader2, ImagePlus, Check, PackageSearch } from 'lucide-react';
import {
    PinRecommendationPayload,
    RECOMMENDATION_MAX_TITLE_LENGTH,
    RECOMMENDATION_MAX_NOTE_LENGTH,
} from '@/types/rooms';

interface ProductLite {
    id: string;
    name: string;
    price: number;
    image?: string;
}

interface AddRecommendationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    roomId: string;
    userId: string;
    onPin: (payload: PinRecommendationPayload) => Promise<void>;
}

export function AddRecommendationDialog({ open, onOpenChange, roomId, userId, onPin }: AddRecommendationDialogProps) {
    const t = useTranslations('room.recs');
    const tc = useTranslations('common');
    const [tab, setTab] = useState<'product' | 'link'>('product');
    const [submitting, setSubmitting] = useState(false);

    // ── Product tab ──
    const [products, setProducts] = useState<ProductLite[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [productNote, setProductNote] = useState('');

    // ── Link tab ──
    const [url, setUrl] = useState('');
    const [title, setTitle] = useState('');
    const [thumbnailUrl, setThumbnailUrl] = useState('');
    const [linkNote, setLinkNote] = useState('');
    const [uploading, setUploading] = useState(false);

    // Load the catalog once when the product tab is first opened
    useEffect(() => {
        if (!open || tab !== 'product' || products.length > 0 || loadingProducts) return;
        setLoadingProducts(true);
        (async () => {
            try {
                const snap = await getDocs(query(
                    collection(db, 'products'),
                    where('status', '==', 'active'),
                    fsLimit(200),
                ));
                setProducts(snap.docs.map(d => {
                    const p = d.data();
                    return { id: d.id, name: p.name || 'Product', price: p.price ?? 0, image: p.image };
                }));
            } catch (e) {
                console.error('[AddRecommendation] product load failed', e);
            } finally {
                setLoadingProducts(false);
            }
        })();
    }, [open, tab, products.length, loadingProducts]);

    const reset = () => {
        setSelectedId(null);
        setProductNote('');
        setSearch('');
        setUrl('');
        setTitle('');
        setThumbnailUrl('');
        setLinkNote('');
        setSubmitting(false);
    };

    const close = (o: boolean) => {
        if (!o) reset();
        onOpenChange(o);
    };

    const filtered = search.trim()
        ? products.filter(p => p.name.toLowerCase().includes(search.trim().toLowerCase()))
        : products;

    const handleUploadThumb = async (file: File) => {
        if (!file.type.startsWith('image/')) return;
        setUploading(true);
        try {
            const safe = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const path = `rooms/${roomId}/recommendations/${Date.now()}_${safe}`;
            const storageRef = ref(storage, path);
            await uploadBytes(storageRef, file, { contentType: file.type, customMetadata: { uploadedBy: userId } });
            setThumbnailUrl(await getDownloadURL(storageRef));
        } catch (e) {
            console.error('[AddRecommendation] thumbnail upload failed', e);
        } finally {
            setUploading(false);
        }
    };

    const canSubmit = tab === 'product'
        ? Boolean(selectedId) && !submitting
        : url.trim().length > 0 && title.trim().length > 0 && !submitting && !uploading;

    const handleSubmit = async () => {
        if (!canSubmit) return;
        setSubmitting(true);
        try {
            const payload: PinRecommendationPayload = tab === 'product'
                ? { kind: 'product', productId: selectedId!, note: productNote.trim() || undefined }
                : { kind: 'link', url: url.trim(), title: title.trim(), thumbnailUrl: thumbnailUrl.trim() || undefined, note: linkNote.trim() || undefined };
            await onPin(payload);
            reset();
            onOpenChange(false);
        } catch {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('add')}</DialogTitle>
                    <DialogDescription>{t('dialogBody')}</DialogDescription>
                </DialogHeader>

                <Tabs value={tab} onValueChange={(v) => setTab(v as 'product' | 'link')}>
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="product">{t('fromShop')}</TabsTrigger>
                        <TabsTrigger value="link">{t('customLink')}</TabsTrigger>
                    </TabsList>

                    {/* From shop */}
                    <TabsContent value="product" className="space-y-3 pt-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('searchProducts')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>

                        <ScrollArea className="h-56 rounded-lg border">
                            {loadingProducts ? (
                                <div className="flex items-center justify-center h-56 text-muted-foreground">
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                </div>
                            ) : filtered.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-56 text-muted-foreground text-sm gap-2">
                                    <PackageSearch className="h-8 w-8 opacity-40" />
                                    {t('noProducts')}
                                </div>
                            ) : (
                                <div className="p-1">
                                    {filtered.map(p => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => setSelectedId(p.id)}
                                            className={cn(
                                                'w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-muted transition-colors',
                                                selectedId === p.id && 'bg-primary/10 ring-1 ring-primary',
                                            )}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={p.image || ''}
                                                alt=""
                                                className="h-10 w-10 rounded-md object-cover bg-muted shrink-0"
                                            />
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-sm font-medium truncate">{p.name}</span>
                                                <span className="block text-xs text-muted-foreground">${p.price}</span>
                                            </span>
                                            {selectedId === p.id && <Check className="h-4 w-4 text-primary shrink-0" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>

                        <div className="space-y-1.5">
                            <Label htmlFor="product-note" className="text-xs">{t('noteOptional')}</Label>
                            <Input
                                id="product-note"
                                placeholder={t('why')}
                                value={productNote}
                                maxLength={RECOMMENDATION_MAX_NOTE_LENGTH}
                                onChange={(e) => setProductNote(e.target.value)}
                            />
                        </div>
                    </TabsContent>

                    {/* Custom link */}
                    <TabsContent value="link" className="space-y-3 pt-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="link-url" className="text-xs">{t('linkUrl')}</Label>
                            <Input id="link-url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="link-title" className="text-xs">{t('title')}</Label>
                            <Input
                                id="link-title"
                                placeholder={t('whatIsIt')}
                                value={title}
                                maxLength={RECOMMENDATION_MAX_TITLE_LENGTH}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">{t('thumbnail')}</Label>
                            <div className="flex items-center gap-2">
                                <Input placeholder={t('imageUrl')} value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} />
                                <Button type="button" variant="outline" size="icon" className="shrink-0" disabled={uploading} asChild>
                                    <label className="cursor-pointer">
                                        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleUploadThumb(f); }}
                                        />
                                    </label>
                                </Button>
                            </div>
                            {thumbnailUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={thumbnailUrl} alt="" className="h-16 w-16 rounded-md object-cover border mt-1" />
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="link-note" className="text-xs">{t('noteOptional')}</Label>
                            <Textarea
                                id="link-note"
                                placeholder={t('why')}
                                value={linkNote}
                                maxLength={RECOMMENDATION_MAX_NOTE_LENGTH}
                                rows={2}
                                onChange={(e) => setLinkNote(e.target.value)}
                            />
                        </div>
                    </TabsContent>
                </Tabs>

                <DialogFooter>
                    <Button variant="outline" onClick={() => close(false)} disabled={submitting}>{tc('cancel')}</Button>
                    <Button onClick={handleSubmit} disabled={!canSubmit}>
                        {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        {t('pin')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
