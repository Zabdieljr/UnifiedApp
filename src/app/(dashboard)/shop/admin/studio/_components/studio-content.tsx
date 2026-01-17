'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, addDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { StudioProvider, useStudio, type SiteConfig, type FeatureItem } from '@/components/shop/studio/studio-provider';
import { StudioSection } from '@/components/shop/studio/studio-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Progress } from '@/components/ui/progress';
import {
    Monitor, Tablet, Smartphone, Save, Loader2, ArrowLeft, PanelTop, PanelBottom, Plus, Trash2, GripVertical, Home, Image as ImageIcon, MessageSquareQuote, Sparkles, ChevronDown, ChevronUp, Leaf, Sun, Droplets, Mountain, Eye, Upload, GripHorizontal, ShoppingBag, Megaphone, Palette, BookMarked, Download, Star, Shield, Truck, Zap, Heart, Mail, Copy, X,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { HeroSection } from '@/app/(dashboard)/shop/_components/hero-section';
import { FeatureSection } from '@/app/(dashboard)/shop/_components/feature-section';
import { TestimonialsSection } from '@/app/(dashboard)/shop/_components/testimonials-section';
import { CTABanner } from '@/app/(dashboard)/shop/_components/cta-banner';
import { NewsletterSection } from '@/app/(dashboard)/shop/_components/newsletter-section';

type DeviceType = 'desktop' | 'tablet' | 'mobile';

const deviceWidths: Record<DeviceType, string> = { desktop: '100%', tablet: '768px', mobile: '375px' };
const iconOptions = [
    { value: 'Leaf', icon: Leaf },
    { value: 'Sun', icon: Sun },
    { value: 'Droplets', icon: Droplets },
    { value: 'Mountain', icon: Mountain },
    { value: 'Star', icon: Star },
    { value: 'Shield', icon: Shield },
    { value: 'Truck', icon: Truck },
    { value: 'Zap', icon: Zap },
    { value: 'Heart', icon: Heart },
];

function FeatureItemEditor({ item, onUpdate, onRemove, onUpload }: { item: FeatureItem; onUpdate: (updates: Partial<FeatureItem>) => void; onRemove: () => void; onUpload: (file: File) => Promise<string> }) {
    const [isOpen, setIsOpen] = useState(false);
    const [uploading, setUploading] = useState(false);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const url = await onUpload(file);
            onUpdate({ imageUrl: url });
        } catch (error) {
            console.error('Upload failed', error);
        }
        setUploading(false);
    };

    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen} className="border rounded-lg p-2 bg-background">
            <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                    <span className="text-sm font-medium">{item.type === 'feature' ? item.title : 'Image Card'}</span>
                    <span className="text-xs text-muted-foreground capitalize">({item.type})</span>
                </div>
                <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} />
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3 space-y-3">
                <div className="space-y-2">
                    <Label className="text-xs">Type</Label>
                    <Select value={item.type} onValueChange={(value: 'feature' | 'image') => onUpdate({ type: value })}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="feature">Feature Card</SelectItem>
                            <SelectItem value="image">Image Card</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                {item.type === 'feature' && (
                    <>
                        <div className="space-y-2">
                            <Label className="text-xs">Title</Label>
                            <Input value={item.title || ''} onChange={(e) => onUpdate({ title: e.target.value })} placeholder="Feature title" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Description</Label>
                            <Textarea value={item.description || ''} onChange={(e) => onUpdate({ description: e.target.value })} placeholder="Feature description" rows={2} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Icon</Label>
                            <Select value={item.icon || 'Leaf'} onValueChange={(value) => onUpdate({ icon: value })}>
                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {iconOptions.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            <div className="flex items-center gap-2"><opt.icon className="h-4 w-4" />{opt.value}</div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-2">
                                <Label className="text-xs">Variant</Label>
                                <Select value={item.style?.variant || 'solid'} onValueChange={(v: any) => onUpdate({ style: { ...item.style, variant: v } as any })}>
                                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="solid">Solid</SelectItem>
                                        <SelectItem value="glass">Glass</SelectItem>
                                        <SelectItem value="outline">Outline</SelectItem>
                                        <SelectItem value="gradient">Gradient</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Theme</Label>
                                <Select value={item.style?.colorTheme || 'default'} onValueChange={(v: any) => onUpdate({ style: { ...item.style, colorTheme: v } as any })}>
                                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="default">Default</SelectItem>
                                        <SelectItem value="primary">Primary</SelectItem>
                                        <SelectItem value="dark">Dark</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Hover Effect</Label>
                            <Select value={item.style?.hoverEffect || 'lift'} onValueChange={(v: any) => onUpdate({ style: { ...item.style, hoverEffect: v } as any })}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    <SelectItem value="lift">Lift</SelectItem>
                                    <SelectItem value="scale">Scale</SelectItem>
                                    <SelectItem value="glow">Glow</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </>
                )}
                {item.type === 'image' && (
                    <div className="space-y-2">
                        <Label className="text-xs">Image</Label>
                        <div className="flex items-center gap-2">
                            <Input value={item.imageUrl || ''} onChange={(e) => onUpdate({ imageUrl: e.target.value })} placeholder="/images/example.jpg" className="flex-1" />
                            <label className="cursor-pointer">
                                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
                                <Button variant="outline" size="icon" asChild disabled={uploading}>
                                    <span>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</span>
                                </Button>
                            </label>
                        </div>
                        <Separator className="my-2" />
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-2">
                                <Label className="text-xs">Aspect</Label>
                                <Select value={item.imageStyle?.aspectRatio || 'square'} onValueChange={(v: any) => onUpdate({ imageStyle: { ...item.imageStyle, aspectRatio: v } as any })}>
                                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="square">Square</SelectItem>
                                        <SelectItem value="portrait">Portrait</SelectItem>
                                        <SelectItem value="wide">Wide</SelectItem>
                                        <SelectItem value="video">Video</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Overlay</Label>
                                <Select value={item.imageStyle?.overlay || 'none'} onValueChange={(v: any) => onUpdate({ imageStyle: { ...item.imageStyle, overlay: v } as any })}>
                                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        <SelectItem value="dark">Dark</SelectItem>
                                        <SelectItem value="gradient">Gradient</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Hover Effect</Label>
                            <Select value={item.imageStyle?.hoverEffect || 'zoom'} onValueChange={(v: any) => onUpdate({ imageStyle: { ...item.imageStyle, hoverEffect: v } as any })}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="zoom">Zoom</SelectItem>
                                    <SelectItem value="grayscale">Grayscale</SelectItem>
                                    <SelectItem value="reveal">Reveal</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
                <Button variant="destructive" size="sm" className="w-full" onClick={onRemove}><Trash2 className="h-4 w-4 mr-2" />Remove Card</Button>
            </CollapsibleContent>
        </Collapsible>
    );
}

function StudioContentInner() {
    const { config, updateHeader, updateFooter, updateHomepage, updateFeatures, updateFeatureItem, addFeatureItem, removeFeatureItem, isDirty, resetConfig, getConfig } = useStudio();
    const [device, setDevice] = useState<DeviceType>('desktop');
    const [isSaving, setIsSaving] = useState(false);
    const [justPublished, setJustPublished] = useState(false);
    const [activeSection, setActiveSection] = useState<string>('homepage');
    const [heroImageUploading, setHeroImageUploading] = useState(false);
    const [heroImageProgress, setHeroImageProgress] = useState(0);
    const [sidebarWidth, setSidebarWidth] = useState(380);
    const [isResizing, setIsResizing] = useState(false);
    const [presetName, setPresetName] = useState('');
    const [showSavePreset, setShowSavePreset] = useState(false);
    const [savingPreset, setSavingPreset] = useState(false);

    const previewScrollRef = useRef<HTMLDivElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);
    const heroRef = useRef<HTMLDivElement>(null);
    const featuresRef = useRef<HTMLDivElement>(null);
    const testimonialsRef = useRef<HTMLDivElement>(null);
    const footerRef = useRef<HTMLDivElement>(null);

    const firestore = useFirestore();
    const { toast } = useToast();

    const siteConfigRef = useMemoFirebase(() => (firestore ? doc(firestore, 'site_config', 'global') : null), [firestore]);
    const { data: savedConfigData, isLoading } = useDoc<SiteConfig>(siteConfigRef);

    // Presets collection
    type Preset = { id: string; name: string; config: SiteConfig; createdAt: Timestamp };
    const presetsCollectionRef = useMemoFirebase(() => (firestore ? collection(firestore, 'studio_presets') : null), [firestore]);
    const { data: presets } = useCollection<Preset>(presetsCollectionRef);

    useEffect(() => { if (savedConfigData) resetConfig(savedConfigData); }, [savedConfigData, resetConfig]);

    const handleSavePreset = async () => {
        if (!firestore || !presetName.trim()) return;
        setSavingPreset(true);
        try {
            await addDoc(collection(firestore, 'studio_presets'), { name: presetName.trim(), config: getConfig(), createdAt: Timestamp.now() });
            toast({ title: '✅ Preset Saved!' });
            setPresetName('');
            setShowSavePreset(false);
        } catch (error) {
            toast({ title: 'Failed to save preset', variant: 'destructive' });
        }
        setSavingPreset(false);
    };

    const handleLoadPreset = (preset: Preset) => {
        resetConfig(preset.config);
        toast({ title: `Loaded: ${preset.name}` });
    };

    const handleDeletePreset = async (presetId: string) => {
        if (!firestore) return;
        try {
            await deleteDoc(doc(firestore, 'studio_presets', presetId));
            toast({ title: 'Preset deleted' });
        } catch (error) {
            toast({ title: 'Failed to delete', variant: 'destructive' });
        }
    };

    const scrollToSection = useCallback((sectionId: string) => {
        const refMap: Record<string, React.RefObject<HTMLDivElement | null>> = { header: headerRef, homepage: heroRef, features: featuresRef, testimonials: testimonialsRef, footer: footerRef };
        refMap[sectionId]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);

    const handleAccordionChange = (value: string) => { setActiveSection(value); if (value) setTimeout(() => scrollToSection(value), 100); };
    const handleSectionSelect = (sectionId: string) => {
        const accordionMap: Record<string, string> = { header: 'header', hero: 'homepage', features: 'features', testimonials: 'homepage', footer: 'footer' };
        setActiveSection(accordionMap[sectionId] || sectionId);
    };

    const handlePublish = async () => {
        if (!firestore) return;
        setIsSaving(true);
        setDocumentNonBlocking(doc(firestore, 'site_config', 'global'), getConfig(), { merge: true });
        toast({ title: '✨ Published!', description: 'Your site changes are now live.' });
        setTimeout(() => { setIsSaving(false); setJustPublished(true); resetConfig(getConfig()); }, 1000);
    };

    const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setHeroImageUploading(true);
        setHeroImageProgress(0);
        try {
            const storage = getStorage();
            const storageRef = ref(storage, `studio/hero/${Date.now()}-${file.name}`);
            const uploadTask = uploadBytesResumable(storageRef, file);
            uploadTask.on('state_changed', (snapshot) => {
                setHeroImageProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            }, (error) => {
                toast({ title: 'Upload Failed', description: error.message, variant: 'destructive' });
                setHeroImageUploading(false);
            }, async () => {
                const url = await getDownloadURL(uploadTask.snapshot.ref);
                updateHomepage({ hero: { ...config.homepage.hero, imageUrl: url } });
                toast({ title: '✅ Image Uploaded!' });
                setHeroImageUploading(false);
            });
        } catch (error) {
            toast({ title: 'Upload Failed', variant: 'destructive' });
            setHeroImageUploading(false);
        }
    };

    const addNavLink = () => updateHeader({ navLinks: [...config.header.navLinks, { id: Date.now().toString(), label: 'New Link', href: '/' }] });
    const removeNavLink = (id: string) => updateHeader({ navLinks: config.header.navLinks.filter((l) => l.id !== id) });
    const updateNavLink = (id: string, field: 'label' | 'href', value: string) => updateHeader({ navLinks: config.header.navLinks.map((l) => (l.id === id ? { ...l, [field]: value } : l)) });

    // Sidebar resize handlers
    const handleMouseDown = useCallback(() => {
        setIsResizing(true);
    }, []);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing) return;
            const newWidth = Math.min(Math.max(300, e.clientX), 550);
            setSidebarWidth(newWidth);
        };
        const handleMouseUp = () => setIsResizing(false);
        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    if (isLoading) return <div className="fixed inset-0 flex items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

    return (
        <div className={cn("fixed inset-0 flex bg-muted/30 z-50", isResizing && "select-none cursor-col-resize")}>
            <aside className="bg-background border-r flex flex-col z-50 shrink-0 relative" style={{ width: sidebarWidth }}>
                {/* Resize Handle */}
                <div
                    onMouseDown={handleMouseDown}
                    className="absolute -right-1 top-0 bottom-0 w-3 cursor-col-resize z-[60] hover:bg-primary/30 transition-colors group flex items-center justify-center"
                    style={{ touchAction: 'none' }}
                >
                    <div className="w-1 h-16 bg-border/50 group-hover:bg-primary rounded-full transition-colors" />
                </div>
                <div className="p-4 border-b flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon"><Link href="/shop/admin"><ArrowLeft className="h-4 w-4" /></Link></Button>
                        <div><h1 className="text-lg font-bold font-headline">Aetheria Studio</h1><p className="text-xs text-muted-foreground">Visual Editor</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Presets Dropdown */}
                        <Select onValueChange={(v) => { const p = presets?.find(pr => pr.id === v); if (p) handleLoadPreset(p); }}>
                            <SelectTrigger className="w-[140px] h-9"><BookMarked className="h-4 w-4 mr-2" /><SelectValue placeholder="Presets" /></SelectTrigger>
                            <SelectContent>
                                {(!presets || presets.length === 0) && <SelectItem value="_" disabled>No saved presets</SelectItem>}
                                {presets?.map(p => (
                                    <div key={p.id} className="flex items-center justify-between pr-2">
                                        <SelectItem value={p.id}>{p.name}</SelectItem>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleDeletePreset(p.id); }}><Trash2 className="h-3 w-3" /></Button>
                                    </div>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" size="sm" onClick={() => setShowSavePreset(!showSavePreset)}><Plus className="h-4 w-4" /></Button>
                        <Button onClick={handlePublish} disabled={!isDirty || isSaving} size="sm">
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Publish
                        </Button>
                        <Button asChild variant="outline" size="sm" disabled={!justPublished && isDirty}>
                            <Link href="/" target="_blank"><Eye className="mr-2 h-4 w-4" />Preview</Link>
                        </Button>
                    </div>
                </div>
                {/* Save Preset Dialog */}
                {showSavePreset && (
                    <div className="p-3 border-b flex items-center gap-2 bg-muted/50">
                        <Input value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="Preset name..." className="flex-1" />
                        <Button size="sm" onClick={handleSavePreset} disabled={!presetName.trim() || savingPreset}>
                            {savingPreset ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setShowSavePreset(false)}>Cancel</Button>
                    </div>
                )}

                <ScrollArea className="flex-1">
                    <div className="p-4">
                        <Accordion type="single" collapsible value={activeSection} onValueChange={handleAccordionChange}>
                            {/* Homepage */}
                            <AccordionItem value="homepage">
                                <AccordionTrigger className="hover:no-underline"><div className="flex items-center gap-2"><Home className="h-4 w-4 text-violet-500" />Homepage</div></AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-2">
                                    <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-2 text-sm font-medium"><ImageIcon className="h-4 w-4" />Hero Section</div>
                                        <div className="space-y-2"><Label className="text-xs">Title</Label><Input value={config.homepage.hero.title} onChange={(e) => updateHomepage({ hero: { ...config.homepage.hero, title: e.target.value } })} /></div>
                                        <div className="space-y-2"><Label className="text-xs">Subtitle</Label><Textarea value={config.homepage.hero.subtitle} onChange={(e) => updateHomepage({ hero: { ...config.homepage.hero, subtitle: e.target.value } })} rows={2} /></div>
                                        <div className="space-y-2"><Label className="text-xs">Overlay: {config.homepage.hero.overlayOpacity}%</Label><Slider value={[config.homepage.hero.overlayOpacity]} onValueChange={([v]) => updateHomepage({ hero: { ...config.homepage.hero, overlayOpacity: v } })} max={100} step={5} /></div>
                                        <Separator />
                                        <div className="space-y-2">
                                            <Label className="text-xs">Background Image</Label>
                                            {config.homepage.hero.imageUrl ? (
                                                <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
                                                    <div className="h-8 w-8 relative rounded overflow-hidden flex-shrink-0 border bg-background">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img src={config.homepage.hero.imageUrl} alt="Hero" className="object-cover h-full w-full" />
                                                    </div>
                                                    <div className="flex-1" />
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(config.homepage.hero.imageUrl || '');
                                                            toast({ title: 'Copied to clipboard' });
                                                        }}
                                                    >
                                                        <Copy className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                                        onClick={() => updateHomepage({ hero: { ...config.homepage.hero, imageUrl: '' } })}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        value={config.homepage.hero.imageUrl || ''}
                                                        onChange={(e) => updateHomepage({ hero: { ...config.homepage.hero, imageUrl: e.target.value } })}
                                                        placeholder="/images/hero.jpg or paste URL"
                                                        className="flex-1"
                                                    />
                                                    <label className="cursor-pointer">
                                                        <input type="file" accept="image/*" className="hidden" onChange={handleHeroImageUpload} disabled={heroImageUploading} />
                                                        <Button variant="outline" size="icon" asChild disabled={heroImageUploading}>
                                                            <span>{heroImageUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</span>
                                                        </Button>
                                                    </label>
                                                </div>
                                            )}
                                            {heroImageUploading && <Progress value={heroImageProgress} className="h-2" />}
                                        </div>
                                        <Separator />
                                        {/* Title Position */}
                                        <div className="space-y-2">
                                            <Label className="text-xs">Title Position</Label>
                                            <Select value={config.homepage.hero.titlePosition || 'center'} onValueChange={(v) => updateHomepage({ hero: { ...config.homepage.hero, titlePosition: v as any } })}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="top-left">↖ Top Left</SelectItem>
                                                    <SelectItem value="top-center">↑ Top Center</SelectItem>
                                                    <SelectItem value="top-right">↗ Top Right</SelectItem>
                                                    <SelectItem value="center-left">← Center Left</SelectItem>
                                                    <SelectItem value="center">⊙ Center</SelectItem>
                                                    <SelectItem value="center-right">→ Center Right</SelectItem>
                                                    <SelectItem value="bottom-left">↙ Bottom Left</SelectItem>
                                                    <SelectItem value="bottom-center">↓ Bottom Center</SelectItem>
                                                    <SelectItem value="bottom-right">↘ Bottom Right</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        {/* Edge Padding - only show when not centered */}
                                        {(config.homepage.hero.titlePosition && config.homepage.hero.titlePosition !== 'center') && (
                                            <div className="space-y-2">
                                                <Label className="text-xs">Edge Padding: {config.homepage.hero.edgePadding || 40}px</Label>
                                                <Slider value={[config.homepage.hero.edgePadding || 40]} onValueChange={([v]) => updateHomepage({ hero: { ...config.homepage.hero, edgePadding: v } })} min={10} max={150} step={10} />
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <Label className="text-xs">Text Effect</Label>
                                            <Select value={config.homepage.hero.textEffect || 'shadow'} onValueChange={(v) => updateHomepage({ hero: { ...config.homepage.hero, textEffect: v as any } })}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">None</SelectItem>
                                                    <SelectItem value="shadow">Drop Shadow</SelectItem>
                                                    <SelectItem value="glow">Purple Glow</SelectItem>
                                                    <SelectItem value="gradient">Gradient Text</SelectItem>
                                                    <SelectItem value="underline">Underline Accent</SelectItem>
                                                    <SelectItem value="bounce">Bounce Animation</SelectItem>
                                                    <SelectItem value="typewriter">Typewriter</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        {/* Image Effect */}
                                        <div className="space-y-2">
                                            <Label className="text-xs">Image Effect</Label>
                                            <Select value={config.homepage.hero.imageEffect || 'none'} onValueChange={(v) => updateHomepage({ hero: { ...config.homepage.hero, imageEffect: v as any } })}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">None</SelectItem>
                                                    <SelectItem value="zoom">Zoom on Hover</SelectItem>
                                                    <SelectItem value="blur">Subtle Blur</SelectItem>
                                                    <SelectItem value="ken-burns">Ken Burns (Slow Pan)</SelectItem>
                                                    <SelectItem value="grayscale">Grayscale → Color</SelectItem>
                                                    <SelectItem value="sepia">Sepia → Color</SelectItem>
                                                    <SelectItem value="vignette">Vignette</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <Separator />
                                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-2"><MessageSquareQuote className="h-4 w-4 text-amber-500" /><span className="text-sm">Testimonials</span></div>
                                        <Switch checked={config.homepage.testimonials.enabled} onCheckedChange={(c) => updateHomepage({ testimonials: { ...config.homepage.testimonials, enabled: c } })} />
                                    </div>
                                    {config.homepage.testimonials.enabled && <div className="p-3 bg-muted/50 rounded-lg"><Label className="text-xs">Section Title</Label><Input value={config.homepage.testimonials.sectionTitle} onChange={(e) => updateHomepage({ testimonials: { ...config.homepage.testimonials, sectionTitle: e.target.value } })} className="mt-1" /></div>}
                                    <Separator />
                                    {/* Featured Products */}
                                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-blue-500" /><span className="text-sm">Featured Products</span></div>
                                        <Switch checked={config.homepage.featuredProducts?.enabled ?? true} onCheckedChange={(c) => updateHomepage({ featuredProducts: { ...config.homepage.featuredProducts, enabled: c } as any })} />
                                    </div>
                                    {config.homepage.featuredProducts?.enabled && (
                                        <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                                            <div className="space-y-2"><Label className="text-xs">Section Title</Label><Input value={config.homepage.featuredProducts?.sectionTitle || ''} onChange={(e) => updateHomepage({ featuredProducts: { ...config.homepage.featuredProducts, sectionTitle: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Subtitle</Label><Input value={config.homepage.featuredProducts?.subtitle || ''} onChange={(e) => updateHomepage({ featuredProducts: { ...config.homepage.featuredProducts, subtitle: e.target.value } as any })} /></div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Max Products</Label>
                                                <Select value={String(config.homepage.featuredProducts?.maxProducts || 4)} onValueChange={(v) => updateHomepage({ featuredProducts: { ...config.homepage.featuredProducts, maxProducts: Number(v) } as any })}>
                                                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="4">4 Products</SelectItem>
                                                        <SelectItem value="6">6 Products</SelectItem>
                                                        <SelectItem value="8">8 Products</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    )}
                                    <Separator />
                                    {/* CTA Banner */}
                                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-2"><Megaphone className="h-4 w-4 text-pink-500" /><span className="text-sm">CTA Banner</span></div>
                                        <Switch checked={config.homepage.ctaBanner?.enabled ?? true} onCheckedChange={(c) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, enabled: c } as any })} />
                                    </div>
                                    {config.homepage.ctaBanner?.enabled && (
                                        <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                                            <div className="space-y-2"><Label className="text-xs">Title</Label><Input value={config.homepage.ctaBanner?.title || ''} onChange={(e) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, title: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Subtitle</Label><Input value={config.homepage.ctaBanner?.subtitle || ''} onChange={(e) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, subtitle: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Button Text</Label><Input value={config.homepage.ctaBanner?.buttonText || ''} onChange={(e) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, buttonText: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Button Link</Label><Input value={config.homepage.ctaBanner?.buttonLink || ''} onChange={(e) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, buttonLink: e.target.value } as any })} /></div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Background Style</Label>
                                                <Select value={config.homepage.ctaBanner?.bgStyle || 'gradient-purple'} onValueChange={(v) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, bgStyle: v } as any })}>
                                                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="gradient-purple">🟣 Purple Gradient</SelectItem>
                                                        <SelectItem value="gradient-blue">🔵 Blue Gradient</SelectItem>
                                                        <SelectItem value="gradient-green">🟢 Green Gradient</SelectItem>
                                                        <SelectItem value="solid-dark">⚫ Solid Dark</SelectItem>
                                                        <SelectItem value="solid-primary">🟣 Solid Primary</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Position</Label>
                                                <Select value={config.homepage.ctaBanner?.position || 'after-products'} onValueChange={(v) => updateHomepage({ ctaBanner: { ...config.homepage.ctaBanner, position: v } as any })}>
                                                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="after-hero">After Hero</SelectItem>
                                                        <SelectItem value="after-products">After Featured Products</SelectItem>
                                                        <SelectItem value="before-footer">Before Footer</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    )}
                                    <Separator />
                                    {/* Newsletter */}
                                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-purple-500" /><span className="text-sm">Newsletter</span></div>
                                        <Switch checked={config.homepage.newsletter?.enabled ?? true} onCheckedChange={(c) => updateHomepage({ newsletter: { ...config.homepage.newsletter, enabled: c } as any })} />
                                    </div>
                                    {config.homepage.newsletter?.enabled && (
                                        <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                                            <div className="space-y-2"><Label className="text-xs">Title</Label><Input value={config.homepage.newsletter?.title || ''} onChange={(e) => updateHomepage({ newsletter: { ...config.homepage.newsletter, title: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Subtitle</Label><Input value={config.homepage.newsletter?.subtitle || ''} onChange={(e) => updateHomepage({ newsletter: { ...config.homepage.newsletter, subtitle: e.target.value } as any })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Button Text</Label><Input value={config.homepage.newsletter?.buttonText || ''} onChange={(e) => updateHomepage({ newsletter: { ...config.homepage.newsletter, buttonText: e.target.value } as any })} /></div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Background Style</Label>
                                                <Select value={config.homepage.newsletter?.bgStyle || 'gradient'} onValueChange={(v) => updateHomepage({ newsletter: { ...config.homepage.newsletter, bgStyle: v } as any })}>
                                                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="gradient">Gradient</SelectItem>
                                                        <SelectItem value="solid">Solid</SelectItem>
                                                        <SelectItem value="transparent">Transparent</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    )}
                                </AccordionContent>
                            </AccordionItem>

                            {/* Features */}
                            <AccordionItem value="features">
                                <AccordionTrigger className="hover:no-underline"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-emerald-500" />Features Section</div></AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-2">
                                    <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                        <Label>Enabled</Label>
                                        <Switch checked={config.homepage.features.enabled} onCheckedChange={(c) => updateFeatures({ enabled: c })} />
                                    </div>
                                    {config.homepage.features.enabled && (
                                        <>
                                            <div className="space-y-2"><Label className="text-xs">Section Title</Label><Input value={config.homepage.features.title} onChange={(e) => updateFeatures({ title: e.target.value })} /></div>
                                            <div className="space-y-2"><Label className="text-xs">Subtitle</Label><Textarea value={config.homepage.features.subtitle} onChange={(e) => updateFeatures({ subtitle: e.target.value })} rows={2} /></div>
                                            <Separator />
                                            <div className="grid grid-cols-2 gap-2">
                                                <div className="space-y-2">
                                                    <Label className="text-xs">Layout</Label>
                                                    <Select value={config.homepage.features.layout || 'grid'} onValueChange={(v: any) => updateFeatures({ layout: v })}>
                                                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="grid">Grid</SelectItem>
                                                            <SelectItem value="alternating">Alternating</SelectItem>
                                                            <SelectItem value="bento">Bento Grid</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                {config.homepage.features.layout === 'grid' && (
                                                    <div className="space-y-2">
                                                        <Label className="text-xs">Columns</Label>
                                                        <Select value={String(config.homepage.features.columns || 3)} onValueChange={(v) => updateFeatures({ columns: Number(v) as any })}>
                                                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="2">2 Columns</SelectItem>
                                                                <SelectItem value="3">3 Columns</SelectItem>
                                                                <SelectItem value="4">4 Columns</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                )}
                                            </div>
                                            {config.homepage.features.layout === 'grid' && (
                                                <div className="space-y-2">
                                                    <Label className="text-xs">Gap Size</Label>
                                                    <Select value={config.homepage.features.gap || 'md'} onValueChange={(v: any) => updateFeatures({ gap: v })}>
                                                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="sm">Small</SelectItem>
                                                            <SelectItem value="md">Medium</SelectItem>
                                                            <SelectItem value="lg">Large</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            )}
                                            <Separator />
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between"><Label className="text-sm font-medium">Cards ({config.homepage.features.items.length})</Label>
                                                    <div className="flex gap-1">
                                                        <Button variant="outline" size="sm" onClick={() => addFeatureItem('feature')}><Plus className="h-3 w-3 mr-1" />Feature</Button>
                                                        <Button variant="outline" size="sm" onClick={() => addFeatureItem('image')}><ImageIcon className="h-3 w-3 mr-1" />Image</Button>
                                                    </div>
                                                </div>
                                                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                                    {config.homepage.features.items.map((item) => (
                                                        <FeatureItemEditor
                                                            key={item.id}
                                                            item={item}
                                                            onUpdate={(u) => updateFeatureItem(item.id, u)}
                                                            onRemove={() => removeFeatureItem(item.id)}
                                                            onUpload={async (file) => {
                                                                const storage = getStorage();
                                                                const storageRef = ref(storage, `studio/features/${Date.now()}-${file.name}`);
                                                                const uploadTask = uploadBytesResumable(storageRef, file);
                                                                return new Promise((resolve, reject) => {
                                                                    uploadTask.on('state_changed',
                                                                        null,
                                                                        (error) => {
                                                                            toast({ title: 'Upload Failed', description: error.message, variant: 'destructive' });
                                                                            reject(error);
                                                                        },
                                                                        async () => {
                                                                            const url = await getDownloadURL(uploadTask.snapshot.ref);
                                                                            toast({ title: '✅ Image Uploaded!' });
                                                                            resolve(url);
                                                                        }
                                                                    );
                                                                });
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </AccordionContent>
                            </AccordionItem>

                            {/* Header */}
                            <AccordionItem value="header">
                                <AccordionTrigger className="hover:no-underline"><div className="flex items-center gap-2"><PanelTop className="h-4 w-4 text-primary" />Header</div></AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-2">
                                    <div className="space-y-2"><Label>Site Name</Label><Input value={config.header.siteName} onChange={(e) => updateHeader({ siteName: e.target.value })} /></div>
                                    <Separator />
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between"><Label>Nav Links</Label><Button variant="ghost" size="sm" onClick={addNavLink}><Plus className="h-4 w-4" /></Button></div>
                                        {config.header.navLinks.map((link) => (
                                            <div key={link.id} className="flex items-center gap-2 bg-muted/50 p-2 rounded-md">
                                                <Input value={link.label} onChange={(e) => updateNavLink(link.id, 'label', e.target.value)} className="flex-1" />
                                                <Input value={link.href} onChange={(e) => updateNavLink(link.id, 'href', e.target.value)} className="flex-1" />
                                                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => removeNavLink(link.id)}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        ))}
                                    </div>
                                    <Separator />
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between"><Label>Announcement Bar</Label><Switch checked={config.header.announcementBar.enabled} onCheckedChange={(c) => updateHeader({ announcementBar: { ...config.header.announcementBar, enabled: c } })} /></div>
                                        {config.header.announcementBar.enabled && <Input value={config.header.announcementBar.text} onChange={(e) => updateHeader({ announcementBar: { ...config.header.announcementBar, text: e.target.value } })} placeholder="🎉 Free shipping!" />}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>

                            {/* Footer */}
                            <AccordionItem value="footer">
                                <AccordionTrigger className="hover:no-underline"><div className="flex items-center gap-2"><PanelBottom className="h-4 w-4 text-primary" />Footer</div></AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-2">
                                    <div className="space-y-2"><Label>Tagline</Label><Input value={config.footer.tagline} onChange={(e) => updateFooter({ tagline: e.target.value })} /></div>
                                    <div className="space-y-2"><Label>Copyright</Label><Input value={config.footer.copyright} onChange={(e) => updateFooter({ copyright: e.target.value })} /><p className="text-xs text-muted-foreground">{'{year}'} = current year</p></div>
                                    <Separator />
                                    <div className="space-y-2"><Label>Social Links</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Input value={config.footer.socials.instagram} onChange={(e) => updateFooter({ socials: { ...config.footer.socials, instagram: e.target.value } })} placeholder="Instagram" />
                                            <Input value={config.footer.socials.facebook} onChange={(e) => updateFooter({ socials: { ...config.footer.socials, facebook: e.target.value } })} placeholder="Facebook" />
                                            <Input value={config.footer.socials.youtube} onChange={(e) => updateFooter({ socials: { ...config.footer.socials, youtube: e.target.value } })} placeholder="YouTube" />
                                            <Input value={config.footer.socials.github} onChange={(e) => updateFooter({ socials: { ...config.footer.socials, github: e.target.value } })} placeholder="GitHub" />
                                        </div>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </div>
                </ScrollArea>
            </aside>

            <main className="flex-1 flex flex-col">
                <div className="h-12 bg-background border-b flex items-center justify-between px-4">
                    <Button variant="ghost" size="sm" onClick={() => previewScrollRef.current?.scrollBy({ top: -300, behavior: 'smooth' })}>
                        <ChevronUp className="h-4 w-4 mr-1" />Scroll Up
                    </Button>
                    <div className="flex items-center gap-1 bg-muted rounded-md p-1">
                        {(['desktop', 'tablet', 'mobile'] as DeviceType[]).map((d) => (
                            <Button key={d} variant={device === d ? 'secondary' : 'ghost'} size="icon" className="h-8 w-8" onClick={() => setDevice(d)}>
                                {d === 'desktop' ? <Monitor className="h-4 w-4" /> : d === 'tablet' ? <Tablet className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                            </Button>
                        ))}
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => previewScrollRef.current?.scrollBy({ top: 300, behavior: 'smooth' })}>
                        Scroll Down<ChevronDown className="h-4 w-4 ml-1" />
                    </Button>
                </div>

                <div className="flex-1 relative">
                    <div ref={previewScrollRef} className="absolute inset-0 overflow-y-auto bg-muted/50 p-8">
                        <div className="flex justify-center">
                            <div className={cn('bg-background shadow-2xl rounded-lg overflow-hidden transition-all duration-300', device !== 'desktop' && 'border')} style={{ width: deviceWidths[device], maxWidth: '100%' }}>
                                <div ref={headerRef}><StudioSection sectionId="header" activeSection={activeSection} onSelect={handleSectionSelect} label="Header">
                                    {config.header.announcementBar.enabled && config.header.announcementBar.text && <div className="bg-primary text-primary-foreground text-center py-2 text-sm">{config.header.announcementBar.text}</div>}
                                    <Header studioMode config={config.header} />
                                </StudioSection></div>

                                <div ref={heroRef}><StudioSection sectionId="hero" activeSection={activeSection === 'homepage' ? 'hero' : ''} onSelect={handleSectionSelect} label="Hero">
                                    <div className="container mx-auto py-8 px-4"><HeroSection studioMode config={config.homepage.hero} /></div>
                                </StudioSection></div>

                                {/* CTA Banner - after-hero position */}
                                {config.homepage.ctaBanner?.enabled && config.homepage.ctaBanner?.position === 'after-hero' && (
                                    <StudioSection sectionId="cta" activeSection="" onSelect={handleSectionSelect} label="CTA Banner">
                                        <CTABanner studioMode config={config.homepage.ctaBanner} />
                                    </StudioSection>
                                )}

                                {/* Featured Products Placeholder */}
                                {config.homepage.featuredProducts?.enabled && (
                                    <StudioSection sectionId="featured" activeSection="" onSelect={handleSectionSelect} label="Featured Products">
                                        <section className="container mx-auto px-4 py-12">
                                            <div className="text-center mb-8">
                                                <h2 className="text-3xl font-bold font-headline">{config.homepage.featuredProducts?.sectionTitle || 'Featured Collection'}</h2>
                                                {config.homepage.featuredProducts?.subtitle && <p className="text-muted-foreground mt-2">{config.homepage.featuredProducts.subtitle}</p>}
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {Array.from({ length: config.homepage.featuredProducts?.maxProducts || 4 }).map((_, i) => (
                                                    <div key={i} className="bg-muted rounded-lg h-48 flex items-center justify-center text-muted-foreground text-sm">
                                                        Product {i + 1}
                                                    </div>
                                                ))}
                                            </div>
                                        </section>
                                    </StudioSection>
                                )}

                                {/* CTA Banner - after-products position */}
                                {config.homepage.ctaBanner?.enabled && config.homepage.ctaBanner?.position === 'after-products' && (
                                    <StudioSection sectionId="cta" activeSection="" onSelect={handleSectionSelect} label="CTA Banner">
                                        <CTABanner studioMode config={config.homepage.ctaBanner} />
                                    </StudioSection>
                                )}

                                {config.homepage.features.enabled && (
                                    <div ref={featuresRef}><StudioSection sectionId="features" activeSection={activeSection} onSelect={handleSectionSelect} label="Features">
                                        <FeatureSection studioMode config={config.homepage.features} />
                                    </StudioSection></div>
                                )}

                                {config.homepage.testimonials.enabled && (
                                    <div ref={testimonialsRef}><StudioSection sectionId="testimonials" activeSection={activeSection === 'homepage' ? '' : ''} onSelect={handleSectionSelect} label="Testimonials">
                                        <div className="container mx-auto px-4"><TestimonialsSection studioMode config={config.homepage.testimonials} /></div>
                                    </StudioSection></div>
                                )}

                                {/* CTA Banner - before-footer position */}
                                {config.homepage.ctaBanner?.enabled && config.homepage.ctaBanner?.position === 'before-footer' && (
                                    <StudioSection sectionId="cta" activeSection="" onSelect={handleSectionSelect} label="CTA Banner">
                                        <CTABanner studioMode config={config.homepage.ctaBanner} />
                                    </StudioSection>
                                )}

                                {/* Newsletter */}
                                <StudioSection sectionId="newsletter" activeSection={activeSection} onSelect={handleSectionSelect} label="Newsletter">
                                    <NewsletterSection studioMode config={config.homepage.newsletter} />
                                </StudioSection>

                                <div ref={footerRef}><StudioSection sectionId="footer" activeSection={activeSection} onSelect={handleSectionSelect} label="Footer">
                                    <Footer studioMode config={config.footer} />
                                </StudioSection></div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function StudioContent() {
    return <StudioProvider><StudioContentInner /></StudioProvider>;
}
