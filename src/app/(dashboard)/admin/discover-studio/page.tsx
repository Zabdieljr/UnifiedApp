'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase';
import { motion, AnimatePresence } from 'framer-motion';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import {
    Compass,
    Plus,
    Trash2,
    Save,
    Loader2,
    RefreshCw,
    Play,
    Mic,
    FileText,
    Image as ImageIcon,
    BookOpen,
    X,
    Pencil,
    Bot,
    Eye,
    CheckCircle2,
    Clock,
    Upload,
    Link2,
    Layers,
    ChevronDown,
    Sparkles,
    Users,
    GraduationCap,
    Video,
    ShoppingBag,
    Zap,
} from 'lucide-react';
import {
    getDiscoverContentAction,
    saveDiscoverContentAction,
    updateContentStatusAction,
    deleteDiscoverContentAction,
    type DiscoverContent,
    type ContentCategory,
    type ContentType,
    type ContentStatus,
} from '@/app/actions/discover-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// ─── Meta maps ────────────────────────────────────────────────────────────────

const TYPE_META: Record<ContentType, { label: string; icon: React.ElementType; color: string }> = {
    video:    { label: 'Video',    icon: Play,     color: 'text-violet-400' },
    podcast:  { label: 'Podcast',  icon: Mic,      color: 'text-rose-400'   },
    tutorial: { label: 'Tutorial', icon: BookOpen, color: 'text-amber-400'  },
    image:    { label: 'Image',    icon: ImageIcon, color: 'text-sky-400'   },
    article:  { label: 'Article',  icon: FileText, color: 'text-emerald-400'},
};

const CATEGORY_META: Record<ContentCategory, { label: string; icon: React.ElementType; color: string; bg: string }> = {
    community: { label: 'Community', icon: Users,         color: 'text-violet-400', bg: 'bg-violet-500/10' },
    academy:   { label: 'Academy',   icon: GraduationCap, color: 'text-amber-400',  bg: 'bg-amber-500/10'  },
    experts:   { label: 'Experts',   icon: Video,         color: 'text-emerald-400',bg: 'bg-emerald-500/10'},
    ai:        { label: 'AI Edge',   icon: Bot,           color: 'text-sky-400',    bg: 'bg-sky-500/10'    },
    core:      { label: 'The Core',  icon: ShoppingBag,   color: 'text-rose-400',   bg: 'bg-rose-500/10'   },
};

const STATUS_META: Record<ContentStatus, { label: string; icon: React.ElementType; color: string; bg: string }> = {
    draft:     { label: 'Draft',     icon: Clock,        color: 'text-muted-foreground', bg: 'bg-muted/50'           },
    review:    { label: 'In Review', icon: Eye,          color: 'text-amber-500',        bg: 'bg-amber-500/10'       },
    published: { label: 'Published', icon: CheckCircle2, color: 'text-emerald-500',      bg: 'bg-emerald-500/10'     },
};

const EMPTY_ITEM: Omit<DiscoverContent, 'id' | 'createdAt' | 'updatedAt'> = {
    title: '',
    category: 'community',
    type: 'article',
    status: 'draft',
    description: '',
    mediaURL: '',
    thumbnailURL: '',
    tags: [],
    isAIGenerated: false,
};

// ─── Content Form ─────────────────────────────────────────────────────────────

function ContentForm({
    initial,
    onSave,
    onCancel,
}: {
    initial: Partial<DiscoverContent> & { id?: string };
    onSave: () => void;
    onCancel: () => void;
}) {
    const { toast } = useToast();
    const [form, setForm] = useState({ ...EMPTY_ITEM, ...initial });
    const [tagInput, setTagInput] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const set = (k: keyof typeof form, v: any) => setForm(f => ({ ...f, [k]: v }));

    const handleAddTag = () => {
        const t = tagInput.trim().toLowerCase();
        if (t && !form.tags.includes(t)) set('tags', [...form.tags, t]);
        setTagInput('');
    };

    const handleSave = async () => {
        if (!form.title.trim()) {
            toast({ variant: 'destructive', title: 'Title is required' });
            return;
        }
        setIsSaving(true);
        const res = await saveDiscoverContentAction(await getIdTokenOrThrow(), { ...form, id: initial.id });
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: initial.id ? 'Content updated' : 'Content created' });
            onSave();
        }
        setIsSaving(false);
    };

    return (
        <Card className="border-primary/20">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Layers className="h-4 w-4 text-primary" />
                        {initial.id ? 'Edit Content' : 'New Content'}
                    </CardTitle>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
                        <X className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Row 1 */}
                <div className="space-y-1.5">
                    <Label className="text-xs">Title *</Label>
                    <Input
                        value={form.title}
                        onChange={e => set('title', e.target.value)}
                        placeholder="Content title"
                        className="text-sm"
                    />
                </div>

                {/* Row 2: type / category / status */}
                <div className="grid sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Type</Label>
                        <Select value={form.type} onValueChange={v => set('type', v as ContentType)}>
                            <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {(Object.keys(TYPE_META) as ContentType[]).map(t => (
                                    <SelectItem key={t} value={t}>{TYPE_META[t].label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Category</Label>
                        <Select value={form.category} onValueChange={v => set('category', v as ContentCategory)}>
                            <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {(Object.keys(CATEGORY_META) as ContentCategory[]).map(c => (
                                    <SelectItem key={c} value={c}>{CATEGORY_META[c].label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Status</Label>
                        <Select value={form.status} onValueChange={v => set('status', v as ContentStatus)}>
                            <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="review">In Review</SelectItem>
                                <SelectItem value="published">Published</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                    <Label className="text-xs">Description</Label>
                    <Textarea
                        value={form.description}
                        onChange={e => set('description', e.target.value)}
                        placeholder="Short description shown to users"
                        rows={3}
                        className="text-sm"
                    />
                </div>

                {/* URLs */}
                <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Media URL</Label>
                        <div className="relative">
                            <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                value={form.mediaURL ?? ''}
                                onChange={e => set('mediaURL', e.target.value)}
                                placeholder="https://..."
                                className="text-xs pl-8"
                            />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Thumbnail URL</Label>
                        <div className="relative">
                            <ImageIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                value={form.thumbnailURL ?? ''}
                                onChange={e => set('thumbnailURL', e.target.value)}
                                placeholder="https://..."
                                className="text-xs pl-8"
                            />
                        </div>
                    </div>
                </div>

                {/* Tags */}
                <div className="space-y-1.5">
                    <Label className="text-xs">Tags</Label>
                    <div className="flex gap-2">
                        <Input
                            value={tagInput}
                            onChange={e => setTagInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                            placeholder="Type a tag and press Enter"
                            className="text-xs"
                        />
                        <Button type="button" variant="outline" size="sm" onClick={handleAddTag}>Add</Button>
                    </div>
                    {form.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {form.tags.map(tag => (
                                <Badge key={tag} variant="secondary" className="text-[10px] gap-1">
                                    {tag}
                                    <button onClick={() => set('tags', form.tags.filter(t => t !== tag))}>
                                        <X className="h-2.5 w-2.5" />
                                    </button>
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>

                {/* AI Generated toggle */}
                <div className="flex items-center gap-3">
                    <input
                        type="checkbox"
                        id="aiGen"
                        checked={form.isAIGenerated}
                        onChange={e => set('isAIGenerated', e.target.checked)}
                        className="rounded border-border"
                    />
                    <Label htmlFor="aiGen" className="text-xs cursor-pointer flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3 text-violet-500" />
                        Mark as AI-generated content
                    </Label>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
                    <Button size="sm" onClick={handleSave} disabled={isSaving}>
                        {isSaving
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                            : <Save className="h-3.5 w-3.5 mr-1.5" />
                        }
                        {initial.id ? 'Save Changes' : 'Create'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// ─── Content Card ─────────────────────────────────────────────────────────────

function ContentCard({
    item,
    onEdit,
    onDelete,
    onStatusChange,
}: {
    item: DiscoverContent;
    onEdit: (item: DiscoverContent) => void;
    onDelete: (id: string) => void;
    onStatusChange: (id: string, status: ContentStatus) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const TypeIcon  = TYPE_META[item.type].icon;
    const CatIcon   = CATEGORY_META[item.category].icon;
    const StatIcon  = STATUS_META[item.status].icon;
    const catMeta   = CATEGORY_META[item.category];
    const statusMeta = STATUS_META[item.status];

    return (
        <div className="rounded-xl border bg-card overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3">
                {/* Type icon */}
                <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <TypeIcon className={cn('h-4 w-4', TYPE_META[item.type].color)} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold truncate max-w-[260px]">{item.title}</span>
                        {item.isAIGenerated && (
                            <Badge className="bg-violet-500/10 text-violet-500 border-violet-500/20 text-[10px] gap-0.5">
                                <Sparkles className="h-2.5 w-2.5" />AI
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <div className={cn('flex items-center gap-1 text-[10px] rounded-full px-2 py-0.5', catMeta.bg, catMeta.color)}>
                            <CatIcon className="h-2.5 w-2.5" />
                            {catMeta.label}
                        </div>
                        <div className={cn('flex items-center gap-1 text-[10px] rounded-full px-2 py-0.5', statusMeta.bg, statusMeta.color)}>
                            <StatIcon className="h-2.5 w-2.5" />
                            {statusMeta.label}
                        </div>
                        {item.updatedAt && (
                            <span className="text-[10px] text-muted-foreground">
                                {format(new Date(item.updatedAt), 'MMM d, yyyy')}
                            </span>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Quick status cycle */}
                    <Select
                        value={item.status}
                        onValueChange={v => onStatusChange(item.id, v as ContentStatus)}
                    >
                        <SelectTrigger className="h-7 w-[100px] text-[10px] border-border">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="review">In Review</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpanded(e => !e)}>
                        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                        onClick={() => onDelete(item.id)}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>

            {/* Expanded detail */}
            {expanded && (
                <div className="px-4 pb-4 border-t bg-muted/10 pt-3 space-y-2">
                    {item.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                    )}
                    {item.mediaURL && (
                        <a href={item.mediaURL} target="_blank" rel="noopener noreferrer"
                            className="text-xs text-primary flex items-center gap-1.5 hover:underline">
                            <Link2 className="h-3 w-3" /> Media URL
                        </a>
                    )}
                    {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {item.tags.map(t => (
                                <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                            ))}
                        </div>
                    )}
                    {item.aiPayload && (
                        <div className="rounded-lg bg-violet-500/5 border border-violet-500/10 p-2">
                            <p className="text-[10px] font-semibold text-violet-500 mb-1">AI Payload</p>
                            <p className="text-[10px] text-muted-foreground font-mono break-all">{item.aiPayload}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── Pipeline Tab ─────────────────────────────────────────────────────────────

function PipelineTab() {
    const { toast } = useToast();
    const [items, setItems] = useState<DiscoverContent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<ContentStatus | 'all'>('all');
    const [filterCategory, setFilterCategory] = useState<ContentCategory | 'all'>('all');
    const [editing, setEditing] = useState<DiscoverContent | 'new' | null>(null);

    const load = useCallback(async () => {
        setIsLoading(true);
        const res = await getDiscoverContentAction(undefined, await getIdTokenOrThrow());
        if (res.items) setItems(res.items);
        setIsLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleDelete = async (id: string) => {
        const res = await deleteDiscoverContentAction(await getIdTokenOrThrow(), id);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Deleted' });
            setItems(i => i.filter(x => x.id !== id));
        }
    };

    const handleStatusChange = async (id: string, status: ContentStatus) => {
        const res = await updateContentStatusAction(await getIdTokenOrThrow(), id, status);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            setItems(prev => prev.map(x => x.id === id ? { ...x, status } : x));
        }
    };

    const filtered = items.filter(item => {
        if (filterStatus   !== 'all' && item.status   !== filterStatus)   return false;
        if (filterCategory !== 'all' && item.category !== filterCategory) return false;
        return true;
    });

    // Status counts
    const counts = {
        all:       items.length,
        draft:     items.filter(i => i.status === 'draft').length,
        review:    items.filter(i => i.status === 'review').length,
        published: items.filter(i => i.status === 'published').length,
    };

    return (
        <div className="space-y-6">
            {/* Summary pills */}
            <div className="flex flex-wrap gap-2">
                {(['all', 'draft', 'review', 'published'] as const).map(s => (
                    <button
                        key={s}
                        onClick={() => setFilterStatus(s)}
                        className={cn(
                            'flex items-center gap-1.5 text-xs rounded-full px-3 py-1.5 border transition-colors',
                            filterStatus === s
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {s === 'all' ? 'All' : STATUS_META[s].label}
                        <span className={cn(
                            'rounded-full px-1.5 py-0.5 text-[9px] font-bold',
                            filterStatus === s ? 'bg-white/20' : 'bg-muted'
                        )}>
                            {counts[s]}
                        </span>
                    </button>
                ))}
            </div>

            {/* Form */}
            <AnimatePresence mode="wait">
                {editing && (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                    >
                        <ContentForm
                            initial={editing === 'new' ? {} : editing}
                            onSave={() => { setEditing(null); load(); }}
                            onCancel={() => setEditing(null)}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* List header */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                            <CardTitle className="text-base">Content Pipeline</CardTitle>
                            {/* Category filter */}
                            <Select value={filterCategory} onValueChange={v => setFilterCategory(v as any)}>
                                <SelectTrigger className="h-7 w-[120px] text-[10px]">
                                    <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Categories</SelectItem>
                                    {(Object.keys(CATEGORY_META) as ContentCategory[]).map(c => (
                                        <SelectItem key={c} value={c}>{CATEGORY_META[c].label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={load} disabled={isLoading}>
                                <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isLoading && 'animate-spin')} />
                                Refresh
                            </Button>
                            <Button size="sm" onClick={() => setEditing('new')} disabled={!!editing}>
                                <Plus className="h-3.5 w-3.5 mr-1.5" />
                                Add Content
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                            {items.length === 0
                                ? 'No content yet. Click "Add Content" to create the first piece.'
                                : 'No items match the current filters.'}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {filtered.map((item, i) => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                >
                                    <ContentCard
                                        item={item}
                                        onEdit={item => setEditing(item)}
                                        onDelete={handleDelete}
                                        onStatusChange={handleStatusChange}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Asset Manager Tab ────────────────────────────────────────────────────────

interface StagedAsset {
    id: string;
    name: string;
    previewUrl: string;    // blob URL for local preview
    downloadUrl?: string;  // Firebase Storage permanent URL (set after upload completes)
    type: string;
    status: 'uploading' | 'done' | 'error';
    progress: number;
}

function AssetManagerTab() {
    const { toast } = useToast();
    const [isDragging, setIsDragging] = useState(false);
    const [urlInput, setUrlInput] = useState('');
    const [assetType, setAssetType] = useState<'video' | 'image' | 'audio'>('video');
    const [assets, setAssets] = useState<StagedAsset[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const uploadFile = useCallback((file: File) => {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const previewUrl = URL.createObjectURL(file);
        const fileType = file.type.split('/')[0];
        const path = `discover_assets/${id}_${file.name}`;

        const newAsset: StagedAsset = { id, name: file.name, previewUrl, type: fileType, status: 'uploading', progress: 0 };
        setAssets(prev => [...prev, newAsset]);

        const sRef = storageRef(storage, path);
        const task = uploadBytesResumable(sRef, file);

        task.on(
            'state_changed',
            snapshot => {
                const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                setAssets(prev => prev.map(a => a.id === id ? { ...a, progress: pct } : a));
            },
            _err => {
                setAssets(prev => prev.map(a => a.id === id ? { ...a, status: 'error' } : a));
                toast({ variant: 'destructive', title: `Upload failed: ${file.name}` });
            },
            async () => {
                const downloadUrl = await getDownloadURL(task.snapshot.ref);
                setAssets(prev => prev.map(a => a.id === id ? { ...a, status: 'done', progress: 100, downloadUrl } : a));
                toast({ title: `Uploaded: ${file.name}`, description: 'URL ready to copy.' });
            }
        );
    }, [toast]);

    const handleFiles = (files: File[]) => files.forEach(uploadFile);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(Array.from(e.dataTransfer.files));
    };

    const handleUrlAdd = () => {
        if (!urlInput.trim()) return;
        const id = Date.now().toString();
        setAssets(prev => [...prev, {
            id, name: urlInput.split('/').pop() || 'asset',
            previewUrl: urlInput, downloadUrl: urlInput,
            type: assetType, status: 'done', progress: 100,
        }]);
        setUrlInput('');
        toast({ title: 'URL added' });
    };

    const handleCopy = async (asset: StagedAsset) => {
        const url = asset.downloadUrl ?? asset.previewUrl;
        await navigator.clipboard.writeText(url).catch(() => {});
        setCopiedId(asset.id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Upload className="h-4 w-4 text-primary" />
                        Visual Asset Manager
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Drag and drop files to upload directly to Firebase Storage, or paste an external URL. Copy the permanent URL to paste into a content item.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Drop zone */}
                    <div
                        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileRef.current?.click()}
                        className={cn(
                            'relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer',
                            'flex flex-col items-center justify-center py-14 px-8 text-center',
                            isDragging
                                ? 'border-primary bg-primary/5 scale-[1.01]'
                                : 'border-border hover:border-primary/40 hover:bg-muted/20'
                        )}
                    >
                        <input
                            ref={fileRef}
                            type="file"
                            multiple
                            accept="video/*,image/*,audio/*"
                            className="hidden"
                            onChange={e => { handleFiles(Array.from(e.target.files || [])); e.target.value = ''; }}
                        />
                        <motion.div
                            animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
                            className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4"
                        >
                            <Upload className={cn('h-6 w-6', isDragging ? 'text-primary' : 'text-muted-foreground')} />
                        </motion.div>
                        <p className="text-sm font-medium mb-1">
                            {isDragging ? 'Drop to upload' : 'Drag videos, images, or audio files'}
                        </p>
                        <p className="text-xs text-muted-foreground">Files upload directly to Firebase Storage · or click to browse</p>
                    </div>

                    {/* URL input */}
                    <div className="flex gap-2">
                        <Select value={assetType} onValueChange={v => setAssetType(v as any)}>
                            <SelectTrigger className="w-[110px] text-xs flex-shrink-0"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="video">Video</SelectItem>
                                <SelectItem value="image">Image</SelectItem>
                                <SelectItem value="audio">Audio</SelectItem>
                            </SelectContent>
                        </Select>
                        <Input
                            value={urlInput}
                            onChange={e => setUrlInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleUrlAdd()}
                            placeholder="Paste external URL (YouTube, Vimeo, S3, CDN…)"
                            className="text-xs"
                        />
                        <Button variant="outline" size="sm" onClick={handleUrlAdd} className="flex-shrink-0">
                            <Link2 className="h-3.5 w-3.5 mr-1.5" />Add
                        </Button>
                    </div>

                    {/* Asset grid */}
                    {assets.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Assets ({assets.length})
                            </p>
                            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {assets.map(asset => (
                                    <div key={asset.id} className="rounded-xl border bg-muted/20 overflow-hidden">
                                        {/* Preview */}
                                        <div className="aspect-video bg-muted flex items-center justify-center relative overflow-hidden">
                                            {asset.type === 'image' ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={asset.previewUrl} alt={asset.name} className="w-full h-full object-cover" />
                                            ) : asset.type === 'video' ? (
                                                <Play className="h-8 w-8 text-muted-foreground/40" />
                                            ) : (
                                                <Mic className="h-8 w-8 text-muted-foreground/40" />
                                            )}
                                            {/* Upload progress overlay */}
                                            {asset.status === 'uploading' && (
                                                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
                                                    <Loader2 className="h-5 w-5 text-white animate-spin" />
                                                    <span className="text-[10px] text-white font-mono">{asset.progress}%</span>
                                                    <div className="w-3/4 h-1 bg-white/20 rounded-full overflow-hidden">
                                                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${asset.progress}%` }} />
                                                    </div>
                                                </div>
                                            )}
                                            {asset.status === 'error' && (
                                                <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                                                    <span className="text-[10px] text-red-400">Upload failed</span>
                                                </div>
                                            )}
                                        </div>
                                        {/* Footer */}
                                        <div className="p-2 space-y-1.5">
                                            <p className="text-[10px] text-muted-foreground truncate">{asset.name}</p>
                                            {asset.status === 'done' && asset.downloadUrl && (
                                                <div className="flex items-center gap-1.5">
                                                    <code className="text-[9px] text-muted-foreground truncate flex-1 bg-muted rounded px-1.5 py-0.5">
                                                        {asset.downloadUrl.length > 40
                                                            ? `…${asset.downloadUrl.slice(-36)}`
                                                            : asset.downloadUrl}
                                                    </code>
                                                    <button
                                                        onClick={() => handleCopy(asset)}
                                                        className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                                                        title="Copy URL"
                                                    >
                                                        {copiedId === asset.id
                                                            ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                                            : <Link2 className="h-3.5 w-3.5" />
                                                        }
                                                    </button>
                                                    <button
                                                        onClick={() => setAssets(prev => prev.filter(a => a.id !== asset.id))}
                                                        className="flex-shrink-0 text-muted-foreground hover:text-destructive transition-colors"
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

// ─── AI Hub Tab ───────────────────────────────────────────────────────────────

function AIHubTab() {
    const { toast } = useToast();
    const [items, setItems] = useState<DiscoverContent[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        setIsLoading(true);
        const res = await getDiscoverContentAction({ isAIGenerated: true });
        if (res.items) setItems(res.items);
        setIsLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleApprove = async (id: string) => {
        const res = await updateContentStatusAction(await getIdTokenOrThrow(), id, 'published');
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Content published' });
            setItems(prev => prev.map(x => x.id === id ? { ...x, status: 'published' } : x));
        }
    };

    const handleReject = async (id: string) => {
        const res = await deleteDiscoverContentAction(await getIdTokenOrThrow(), id);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Content rejected and removed' });
            setItems(prev => prev.filter(x => x.id !== id));
        }
    };

    const pending = items.filter(i => i.status === 'review');
    const processed = items.filter(i => i.status !== 'review');

    return (
        <div className="space-y-6">
            {/* Header card */}
            <Card className="bg-gradient-to-br from-violet-500/5 to-transparent border-violet-500/20">
                <CardContent className="py-5 flex items-start gap-4">
                    <div className="h-11 w-11 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                        <Bot className="h-5 w-5 text-violet-500" />
                    </div>
                    <div>
                        <p className="font-semibold text-sm">AI Integration Hub</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            Review and approve AI-generated content payloads before they are published to the Discover Hub.
                            External AI agents push content here via <code className="text-[10px] bg-muted px-1 rounded">ingestAIPayloadAction</code>.
                        </p>
                    </div>
                    <div className="ml-auto flex-shrink-0 text-right">
                        <p className="text-2xl font-bold text-violet-500">{pending.length}</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Pending</p>
                    </div>
                </CardContent>
            </Card>

            {/* Pending review */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Eye className="h-4 w-4 text-amber-500" />
                        Awaiting Review
                        {pending.length > 0 && (
                            <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] ml-1">
                                {pending.length}
                            </Badge>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : pending.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                            No AI content pending review. Push assets via <code className="text-[10px] bg-muted px-1 rounded">ingestAIPayloadAction</code>.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {pending.map((item, i) => {
                                const TypeIcon = TYPE_META[item.type].icon;
                                const catMeta  = CATEGORY_META[item.category];
                                return (
                                    <motion.div
                                        key={item.id}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="rounded-xl border bg-card p-4"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                <TypeIcon className={cn('h-4 w-4', TYPE_META[item.type].color)} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-sm font-semibold">{item.title}</span>
                                                    <Badge className={cn('text-[10px]', catMeta.bg, catMeta.color, 'border-0')}>
                                                        {catMeta.label}
                                                    </Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground mb-2">{item.description}</p>
                                                {item.aiPayload && (
                                                    <div className="rounded-lg bg-muted/40 p-2 mb-2">
                                                        <p className="text-[9px] font-mono text-muted-foreground break-all line-clamp-2">{item.aiPayload}</p>
                                                    </div>
                                                )}
                                                {item.mediaURL && (
                                                    <a href={item.mediaURL} target="_blank" rel="noopener noreferrer"
                                                        className="text-[10px] text-primary flex items-center gap-1 hover:underline mb-2">
                                                        <Link2 className="h-2.5 w-2.5" /> Preview Media
                                                    </a>
                                                )}
                                                <div className="flex items-center gap-2">
                                                    <Button size="sm" className="h-7 text-xs" onClick={() => handleApprove(item.id)}>
                                                        <CheckCircle2 className="h-3 w-3 mr-1" />Approve & Publish
                                                    </Button>
                                                    <Button
                                                        variant="outline" size="sm" className="h-7 text-xs text-red-500 hover:text-red-600 border-red-500/20 hover:bg-red-500/5"
                                                        onClick={() => handleReject(item.id)}
                                                    >
                                                        <X className="h-3 w-3 mr-1" />Reject
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Processed */}
            {processed.length > 0 && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            Previously Processed AI Content ({processed.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {processed.map(item => (
                                <div key={item.id} className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                                    <span className="flex-1 truncate">{item.title}</span>
                                    <Badge className={cn('text-[10px]', STATUS_META[item.status].bg, STATUS_META[item.status].color, 'border-0')}>
                                        {STATUS_META[item.status].label}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function DiscoverStudioContent() {
    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            {/* Header */}
            <motion.div
                className="flex items-center gap-4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-md shadow-violet-500/20">
                    <Compass className="h-5 w-5 text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold">Discover Studio</h1>
                    <p className="text-sm text-muted-foreground">Manage public-facing content, media assets, and AI payloads</p>
                </div>
            </motion.div>

            {/* Tabs */}
            <Tabs defaultValue="pipeline">
                <TabsList className="grid grid-cols-3 w-full max-w-md">
                    <TabsTrigger value="pipeline" className="flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />Content Pipeline
                    </TabsTrigger>
                    <TabsTrigger value="assets" className="flex items-center gap-1.5">
                        <Upload className="h-3.5 w-3.5" />Asset Manager
                    </TabsTrigger>
                    <TabsTrigger value="ai" className="flex items-center gap-1.5">
                        <Bot className="h-3.5 w-3.5" />AI Hub
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="pipeline" className="mt-6">
                    <PipelineTab />
                </TabsContent>
                <TabsContent value="assets" className="mt-6">
                    <AssetManagerTab />
                </TabsContent>
                <TabsContent value="ai" className="mt-6">
                    <AIHubTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}

export default function DiscoverStudioPage() {
    return (
        <RoleBasedGuard feature="Billing">
            <div className="container mx-auto py-8">
                <DiscoverStudioContent />
            </div>
        </RoleBasedGuard>
    );
}
