'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Upload,
    FileText,
    X,
    Loader2,
    ArrowLeft,
    Sparkles,
    Palette,
    BookOpen,
    Clock,
    User,
    Lock,
    DollarSign,
    CheckCircle2,
    Save,
    Globe,
    Plus
} from 'lucide-react';
import {
    LIBRARY_CATEGORIES,
    LibraryCategory,
    LibraryDocument,
    GRADIENT_PRESETS,
    GradientPreset,
    HeroEffect,
    CardEffect,
    AccessType,
    HERO_EFFECTS,
    CARD_EFFECTS,
    ACCESS_TYPES,
    SUPPORTED_LANGUAGES
} from '@/types/library';
import { getLibraryDocument, updateLibraryDocument, UpdateDocumentData } from '@/app/actions/library-actions';
import { getRolesAction } from '@/app/actions/role-actions';
import { Role } from '@/app/actions/role-constants';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { storage } from '@/firebase';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { ImageUpload } from '@/components/academy/library/image-upload';
import { getIdTokenOrThrow } from '@/firebase/id-token';

export default function EditDocumentPage() {
    const router = useRouter();
    const params = useParams();
    const documentId = params.documentId as string;
    const { toast } = useToast();
    const { user } = useFirebase();

    // Loading state
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // === Core Fields ===
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<LibraryCategory>('Guides');
    const [language, setLanguage] = useState('English');
    const [customLanguages, setCustomLanguages] = useState<string[]>([]);
    const [isAddingLanguage, setIsAddingLanguage] = useState(false);
    const [newLanguageInput, setNewLanguageInput] = useState('');
    const [tagline, setTagline] = useState('');
    const [longDescription, setLongDescription] = useState('');
    const [author, setAuthor] = useState('');
    const [pageCount, setPageCount] = useState('');
    const [readingTime, setReadingTime] = useState('');
    const [highlightsText, setHighlightsText] = useState('');

    // === Visual Customization ===
    const [thumbnailUrl, setThumbnailUrl] = useState('');
    const [heroImageUrl, setHeroImageUrl] = useState('');
    const [heroStyle, setHeroStyle] = useState<'gradient' | 'image'>('gradient');
    const [gradientPreset, setGradientPreset] = useState<GradientPreset>('ocean');
    const [heroEffect, setHeroEffect] = useState<HeroEffect>('none');
    const [cardEffect, setCardEffect] = useState<CardEffect>('none');

    // === Access & Pricing ===
    const [accessType, setAccessType] = useState<AccessType>('free');
    const [price, setPrice] = useState('');
    const [requiredSubscription, setRequiredSubscription] = useState('sprout');
    const [allowedRoles, setAllowedRoles] = useState<string[]>([]);
    const [showTeaser, setShowTeaser] = useState(true);

    // === Role Selection ===
    const [availableRoles, setAvailableRoles] = useState<Role[]>([]);

    // Tab/step state
    const [currentStep, setCurrentStep] = useState(0);

    // Load document and roles on mount
    useEffect(() => {
        loadDocument();
        loadRoles();
    }, [documentId]);

    const loadDocument = async () => {
        try {
            const doc = await getLibraryDocument(documentId);
            if (!doc) {
                setError('Document not found');
                return;
            }

            // Populate fields
            setTitle(doc.title || '');
            setDescription(doc.description || '');
            setCategory(doc.category || 'Guides');
            setLanguage(doc.language || 'English');
            setTagline(doc.tagline || '');
            setLongDescription(doc.longDescription || '');
            setAuthor(doc.author || '');
            setPageCount(doc.pageCount?.toString() || '');
            setReadingTime(doc.readingTime?.toString() || '');
            setHighlightsText(doc.highlights?.join('\n') || '');

            // Visual
            setThumbnailUrl(doc.thumbnailUrl || '');
            setHeroImageUrl(doc.heroImageUrl || '');
            setHeroStyle(doc.heroStyle || 'gradient');
            setGradientPreset(doc.gradientPreset || 'ocean');
            setHeroEffect(doc.heroEffect || 'none');
            setCardEffect(doc.cardEffect || 'none');

            // Access
            setAccessType(doc.accessType || 'free');
            setPrice(doc.price ? (doc.price / 100).toString() : '');
            setRequiredSubscription(doc.requiredSubscription || 'sprout');
            setAllowedRoles(doc.allowedRoles || []);
            setShowTeaser(doc.showTeaser ?? true);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const loadRoles = async () => {
        try {
            const result = await getRolesAction();
            if (result.roles) {
                setAvailableRoles(result.roles);
            }
        } catch (error) {
            console.error('[EditDocument] Error fetching roles:', error);
        }
    };

    const handleSave = async () => {
        if (!title.trim()) {
            toast({
                title: "Missing Information",
                description: "Please provide a title.",
                variant: "destructive"
            });
            return;
        }

        setSaving(true);
        try {
            const highlights = highlightsText
                .split('\n')
                .map(h => h.trim())
                .filter(h => h.length > 0);

            const updates: UpdateDocumentData = {
                title: title.trim(),
                description: description.trim(),
                longDescription: longDescription.trim(),
                tagline: tagline.trim(),
                language,
                category,
                author: author.trim(),
                pageCount: pageCount ? parseInt(pageCount) : undefined,
                readingTime: readingTime ? parseInt(readingTime) : undefined,
                highlights: highlights.length > 0 ? highlights : undefined,
                // Visual
                thumbnailUrl: thumbnailUrl || undefined,
                heroImageUrl: heroImageUrl || undefined,
                heroStyle,
                gradientPreset,
                heroEffect,
                cardEffect,
                // Access
                accessType,
                price: price ? parseFloat(price) * 100 : undefined,
                requiredSubscription: accessType === 'subscription' ? requiredSubscription : undefined,
                allowedRoles: accessType === 'role' ? allowedRoles : undefined,
                showTeaser,
            };

            const result = await updateLibraryDocument(await getIdTokenOrThrow(), documentId, updates);

            if ('error' in result) {
                throw new Error(result.error);
            }

            toast({
                title: "✅ Saved!",
                description: "Your changes have been saved."
            });

            router.push('/academy/library/studio');
        } catch (error: any) {
            console.error('[EditDocument] Save error:', error);
            toast({
                title: "Save Failed",
                description: error.message || "Could not save changes.",
                variant: "destructive"
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                    <p className="text-muted-foreground">Loading document...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center space-y-4">
                    <div className="text-destructive text-lg font-medium">{error}</div>
                    <Link href="/academy/library/studio">
                        <Button variant="outline" className="rounded-full">
                            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Studio
                        </Button>
                    </Link>
                </div>
            </div>
        );
    }

    const steps = [
        { label: 'Content', icon: '📝' },
        { label: 'Design', icon: '🎨' },
        { label: 'Access', icon: '🔐' }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
            {/* Header */}
            <div className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
                <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/academy/library/studio">
                            <Button variant="ghost" size="icon" className="rounded-full">
                                <ArrowLeft className="w-5 h-5" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold">Edit Document</h1>
                            <p className="text-sm text-muted-foreground truncate max-w-[300px]">{title}</p>
                        </div>
                    </div>
                    <Button
                        onClick={handleSave}
                        disabled={saving}
                        className="rounded-full px-6 gap-2"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Changes
                    </Button>
                </div>
            </div>

            {/* Step Indicator */}
            <div className="max-w-5xl mx-auto px-6 py-6">
                <div className="flex items-center justify-center gap-4 mb-8">
                    {steps.map((step, index) => (
                        <button
                            key={step.label}
                            onClick={() => setCurrentStep(index)}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 rounded-full transition-all",
                                currentStep === index
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted hover:bg-muted/80"
                            )}
                        >
                            <span>{step.icon}</span>
                            <span className="font-medium">{step.label}</span>
                        </button>
                    ))}
                </div>

                {/* Step Content */}
                <AnimatePresence mode="wait">
                    {/* Step 1: Content */}
                    {currentStep === 0 && (
                        <motion.div
                            key="content"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="p-6 space-y-4">
                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Label>Title *</Label>
                                        <Input
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="Document title"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Category</Label>
                                        <Select value={category} onValueChange={(v) => setCategory(v as LibraryCategory)}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {LIBRARY_CATEGORIES.map(cat => (
                                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-1.5">
                                            <Globe className="w-3.5 h-3.5" />
                                            Language
                                        </Label>
                                        {isAddingLanguage ? (
                                            <div className="flex gap-2">
                                                <Input
                                                    placeholder="e.g., French"
                                                    value={newLanguageInput}
                                                    onChange={(e) => setNewLanguageInput(e.target.value)}
                                                    className="flex-1"
                                                    autoFocus
                                                />
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => {
                                                        if (newLanguageInput.trim()) {
                                                            const newLang = newLanguageInput.trim();
                                                            if (!customLanguages.includes(newLang) && !SUPPORTED_LANGUAGES.includes(newLang as any)) {
                                                                setCustomLanguages([...customLanguages, newLang]);
                                                            }
                                                            setLanguage(newLang);
                                                            setNewLanguageInput('');
                                                            setIsAddingLanguage(false);
                                                        }
                                                    }}
                                                >
                                                    <CheckCircle2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => {
                                                        setIsAddingLanguage(false);
                                                        setNewLanguageInput('');
                                                    }}
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <Select value={language} onValueChange={setLanguage}>
                                                    <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {[...SUPPORTED_LANGUAGES, ...customLanguages].map(lang => (
                                                            <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => setIsAddingLanguage(true)}
                                                    title="Add new language"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Tagline</Label>
                                    <Input
                                        value={tagline}
                                        onChange={(e) => setTagline(e.target.value)}
                                        placeholder="A catchy one-liner..."
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Short Description</Label>
                                    <Textarea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Brief description for cards"
                                        rows={2}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Long Description</Label>
                                    <Textarea
                                        value={longDescription}
                                        onChange={(e) => setLongDescription(e.target.value)}
                                        placeholder="Detailed description for landing page"
                                        rows={4}
                                    />
                                </div>

                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Label>Author</Label>
                                        <Input
                                            value={author}
                                            onChange={(e) => setAuthor(e.target.value)}
                                            placeholder="Author name"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Page Count</Label>
                                        <Input
                                            type="number"
                                            value={pageCount}
                                            onChange={(e) => setPageCount(e.target.value)}
                                            placeholder="e.g., 24"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Reading Time (min)</Label>
                                        <Input
                                            type="number"
                                            value={readingTime}
                                            onChange={(e) => setReadingTime(e.target.value)}
                                            placeholder="e.g., 15"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Key Highlights (one per line)</Label>
                                    <Textarea
                                        value={highlightsText}
                                        onChange={(e) => setHighlightsText(e.target.value)}
                                        placeholder="What readers will learn..."
                                        rows={4}
                                    />
                                </div>
                            </Card>

                            <div className="flex justify-end">
                                <Button onClick={() => setCurrentStep(1)} className="rounded-full px-6">
                                    Next: Design <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                                </Button>
                            </div>
                        </motion.div>
                    )}

                    {/* Step 2: Design */}
                    {currentStep === 1 && (
                        <motion.div
                            key="design"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="p-6 space-y-6">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <Palette className="w-5 h-5 text-primary" />
                                    Visual Design
                                </h3>

                                {/* Image Uploads */}
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Card Thumbnail</Label>
                                        <ImageUpload
                                            value={thumbnailUrl}
                                            onChange={setThumbnailUrl}
                                            storagePath="thumbnails"
                                            aspectRatio="4/3"
                                            placeholder="Upload thumbnail"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Hero Background</Label>
                                        <ImageUpload
                                            value={heroImageUrl}
                                            onChange={(url) => {
                                                setHeroImageUrl(url);
                                                if (url) setHeroStyle('image');
                                                else setHeroStyle('gradient');
                                            }}
                                            storagePath="heroes"
                                            aspectRatio="16/9"
                                            placeholder="Upload hero image"
                                        />
                                    </div>
                                </div>

                                <Separator />

                                {/* Gradient Presets */}
                                <div className="space-y-3">
                                    <Label>Hero Gradient</Label>
                                    <div className="grid grid-cols-4 gap-3">
                                        {Object.entries(GRADIENT_PRESETS).map(([key, preset]) => {
                                            const p = preset as { from: string; via: string; to: string; label: string };
                                            return (
                                                <button
                                                    key={key}
                                                    onClick={() => setGradientPreset(key as GradientPreset)}
                                                    className={cn(
                                                        "relative h-20 rounded-xl overflow-hidden transition-all",
                                                        gradientPreset === key ? "ring-2 ring-primary ring-offset-2" : "hover:scale-105"
                                                    )}
                                                    style={{
                                                        background: `linear-gradient(135deg, ${p.from}, ${p.via}, ${p.to})`
                                                    }}
                                                >
                                                    <span className="absolute bottom-2 left-2 text-xs font-medium text-white drop-shadow-lg">
                                                        {p.label}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <Separator />

                                {/* Hero Effects */}
                                <div className="space-y-3">
                                    <Label>Hero Animation</Label>
                                    <RadioGroup value={heroEffect} onValueChange={(v) => setHeroEffect(v as HeroEffect)} className="grid grid-cols-5 gap-3">
                                        {HERO_EFFECTS.map(effect => (
                                            <div key={effect.value}>
                                                <RadioGroupItem value={effect.value} id={`hero-${effect.value}`} className="peer sr-only" />
                                                <Label
                                                    htmlFor={`hero-${effect.value}`}
                                                    className={cn(
                                                        "flex flex-col items-center gap-1 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                        "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                                                    )}
                                                >
                                                    <span className="text-xl">{effect.icon}</span>
                                                    <span className="text-xs font-medium">{effect.label}</span>
                                                </Label>
                                            </div>
                                        ))}
                                    </RadioGroup>
                                </div>

                                <Separator />

                                {/* Card Effects */}
                                <div className="space-y-3">
                                    <Label>Card Hover Effect</Label>
                                    <RadioGroup value={cardEffect} onValueChange={(v) => setCardEffect(v as CardEffect)} className="grid grid-cols-4 gap-3">
                                        {CARD_EFFECTS.map(effect => (
                                            <div key={effect.value}>
                                                <RadioGroupItem value={effect.value} id={`card-${effect.value}`} className="peer sr-only" />
                                                <Label
                                                    htmlFor={`card-${effect.value}`}
                                                    className={cn(
                                                        "flex flex-col items-center gap-1 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                        "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                                                    )}
                                                >
                                                    <span className="text-xl">{effect.icon}</span>
                                                    <span className="text-xs font-medium">{effect.label}</span>
                                                </Label>
                                            </div>
                                        ))}
                                    </RadioGroup>
                                </div>
                            </Card>

                            <div className="flex justify-between">
                                <Button variant="outline" onClick={() => setCurrentStep(0)} className="rounded-full px-6">
                                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                                </Button>
                                <Button onClick={() => setCurrentStep(2)} className="rounded-full px-6">
                                    Next: Access <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                                </Button>
                            </div>
                        </motion.div>
                    )}

                    {/* Step 3: Access */}
                    {currentStep === 2 && (
                        <motion.div
                            key="access"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="p-6 space-y-6">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <Lock className="w-5 h-5 text-primary" />
                                    Access & Pricing
                                </h3>

                                {/* Access Type */}
                                <div className="space-y-3">
                                    <Label>Access Type</Label>
                                    <RadioGroup value={accessType} onValueChange={(v) => setAccessType(v as AccessType)} className="grid grid-cols-2 gap-3">
                                        {ACCESS_TYPES.map(type => (
                                            <div key={type.value}>
                                                <RadioGroupItem value={type.value} id={`access-${type.value}`} className="peer sr-only" />
                                                <Label
                                                    htmlFor={`access-${type.value}`}
                                                    className={cn(
                                                        "flex items-center gap-3 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                        "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                                                    )}
                                                >
                                                    <span className="text-2xl">{type.icon}</span>
                                                    <div>
                                                        <span className="font-medium block">{type.label}</span>
                                                        <span className="text-xs text-muted-foreground">{type.description}</span>
                                                    </div>
                                                </Label>
                                            </div>
                                        ))}
                                    </RadioGroup>
                                </div>

                                {/* Price (for paid) */}
                                {accessType === 'paid' && (
                                    <div className="space-y-2">
                                        <Label>Price (USD)</Label>
                                        <div className="relative max-w-xs">
                                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="9.99"
                                                value={price}
                                                onChange={(e) => setPrice(e.target.value)}
                                                className="pl-9"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Subscription Tier (for subscription) */}
                                {accessType === 'subscription' && (
                                    <div className="space-y-3">
                                        <Label>Minimum Subscription Tier</Label>
                                        <div className="grid grid-cols-4 gap-3">
                                            {[
                                                { id: 'seed', name: 'Free', icon: '⭐' },
                                                { id: 'sprout', name: 'Pro', icon: '⚡' },
                                                { id: 'bloom', name: 'Business', icon: '💼' },
                                                { id: 'harvest', name: 'Enterprise', icon: '🏢' },
                                            ].map(tier => (
                                                <button
                                                    key={tier.id}
                                                    type="button"
                                                    onClick={() => setRequiredSubscription(tier.id)}
                                                    className={cn(
                                                        "flex flex-col items-center gap-1 rounded-xl border-2 p-3 transition-all",
                                                        requiredSubscription === tier.id
                                                            ? "border-primary bg-primary/5"
                                                            : "border-border hover:border-primary/50"
                                                    )}
                                                >
                                                    <span className="text-2xl">{tier.icon}</span>
                                                    <span className="font-medium text-sm">{tier.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Role Selection (for role-based) */}
                                {accessType === 'role' && (
                                    <div className="space-y-3">
                                        <Label>Allowed Roles</Label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {availableRoles
                                                .filter(role => role.name !== 'pending')
                                                .map(role => (
                                                    <button
                                                        key={role.id || role.name}
                                                        type="button"
                                                        onClick={() => {
                                                            if (allowedRoles.includes(role.name)) {
                                                                setAllowedRoles(allowedRoles.filter(r => r !== role.name));
                                                            } else {
                                                                setAllowedRoles([...allowedRoles, role.name]);
                                                            }
                                                        }}
                                                        className={cn(
                                                            "flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-sm",
                                                            allowedRoles.includes(role.name)
                                                                ? "border-primary bg-primary/10"
                                                                : "border-border hover:border-primary/50"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "w-4 h-4 rounded border-2 flex items-center justify-center",
                                                            allowedRoles.includes(role.name)
                                                                ? "bg-primary border-primary"
                                                                : "border-muted-foreground"
                                                        )}>
                                                            {allowedRoles.includes(role.name) && (
                                                                <CheckCircle2 className="w-3 h-3 text-primary-foreground" />
                                                            )}
                                                        </div>
                                                        <span className="font-medium">{role.name}</span>
                                                    </button>
                                                ))}
                                        </div>
                                    </div>
                                )}

                                <Separator />

                                {/* Teaser Toggle */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <Label>Show Preview to Non-Authorized Users</Label>
                                        <p className="text-sm text-muted-foreground">Display a blurred preview with "Get Access" button</p>
                                    </div>
                                    <Switch checked={showTeaser} onCheckedChange={setShowTeaser} />
                                </div>
                            </Card>

                            <div className="flex justify-between">
                                <Button variant="outline" onClick={() => setCurrentStep(1)} className="rounded-full px-6">
                                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                                </Button>
                                <Button onClick={handleSave} disabled={saving} className="rounded-full px-6 gap-2">
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Save Changes
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
