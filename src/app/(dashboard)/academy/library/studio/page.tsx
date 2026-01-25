'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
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
    Library,
    Trash2,
    Eye,
    MoreVertical,
    Palette,
    BookOpen,
    Clock,
    User,
    Image as ImageIcon,
    Lock,
    DollarSign,
    Wand2,
    CheckCircle2,
    Globe,
    Plus,
    Search,
    Filter,
    SortDesc,
    CalendarRange,
    Type
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { createLibraryDocument, getLibraryDocuments, deleteLibraryDocument, CreateDocumentData } from '@/app/actions/library-actions';
import { getRolesAction } from '@/app/actions/role-actions';
import { Role } from '@/app/actions/role-constants';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { storage } from '@/firebase';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ImageUpload } from '@/components/academy/library/image-upload';

export default function LibraryStudioPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useFirebase();

    // === Core Fields ===
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<LibraryCategory | string>('Guides');
    const [customCategories, setCustomCategories] = useState<string[]>([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryInput, setNewCategoryInput] = useState('');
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
    const [showTeaser, setShowTeaser] = useState(true);

    // === Upload State ===
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState('');
    const [currentStep, setCurrentStep] = useState(0);

    // === Library Management ===
    const [documents, setDocuments] = useState<LibraryDocument[]>([]);
    const [filteredDocs, setFilteredDocs] = useState<LibraryDocument[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(true);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [documentToDelete, setDocumentToDelete] = useState<LibraryDocument | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'alpha'>('newest');
    const [filterMyDocs, setFilterMyDocs] = useState(false);

    // === Role Selection ===
    const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
    const [allowedRoles, setAllowedRoles] = useState<string[]>([]);

    useEffect(() => {
        fetchDocuments();
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        try {
            const result = await getRolesAction();
            if (result.roles) {
                setAvailableRoles(result.roles);
            }
        } catch (error) {
            console.error('[LibraryStudio] Error fetching roles:', error);
        }
    };

    const fetchDocuments = async () => {
        setLoadingDocs(true);
        try {
            const data = await getLibraryDocuments();
            setDocuments(data);
            setFilteredDocs(data);
        } catch (error) {
            console.error('[LibraryStudio] Error:', error);
        } finally {
            setLoadingDocs(false);
        }
    };

    // Handle Filtering & Sorting
    useEffect(() => {
        let result = [...documents];

        // 1. Filter by Search
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase();
            result = result.filter(doc =>
                doc.title.toLowerCase().includes(lowerQuery) ||
                doc.category?.toLowerCase().includes(lowerQuery)
            );
        }

        // 2. Filter by "My Documents"
        if (filterMyDocs && user) {
            result = result.filter(doc => doc.createdBy === user.uid);
        }

        // 3. Sort
        result.sort((a, b) => {
            switch (sortBy) {
                case 'newest':
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                case 'oldest':
                    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                case 'alpha':
                    return a.title.localeCompare(b.title);
                default:
                    return 0;
            }
        });

        setFilteredDocs(result);
    }, [documents, searchQuery, sortBy, filterMyDocs, user]);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const pdfFile = acceptedFiles.find(f => f.type === 'application/pdf');
        if (pdfFile) {
            setFile(pdfFile);
            if (!title) {
                const nameWithoutExt = pdfFile.name.replace(/\.pdf$/i, '');
                setTitle(nameWithoutExt.replace(/[-_]/g, ' '));
            }
        } else {
            toast({
                title: "Invalid File",
                description: "Please upload a PDF file.",
                variant: "destructive"
            });
        }
    }, [title, toast]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 1,
        multiple: false
    });

    const resetForm = () => {
        setFile(null);
        setTitle('');
        setDescription('');
        setCategory('Guides');
        setLanguage('English');
        setIsAddingLanguage(false);
        setNewLanguageInput('');
        setTagline('');
        setLongDescription('');
        setAuthor('');
        setPageCount('');
        setReadingTime('');
        setHighlightsText('');
        setThumbnailUrl('');
        setHeroImageUrl('');
        setHeroStyle('gradient');
        setGradientPreset('ocean');
        setHeroEffect('none');
        setCardEffect('none');
        setAccessType('free');
        setPrice('');
        setRequiredSubscription('sprout');
        setAllowedRoles([]);
        setShowTeaser(true);
        setCurrentStep(0);
    };

    const handleUpload = async () => {
        if (!file || !title.trim() || !user) {
            toast({
                title: "Missing Information",
                description: "Please provide a file and title.",
                variant: "destructive"
            });
            return;
        }

        setUploading(true);
        try {
            setUploadProgress('Uploading document...');
            const timestamp = Date.now();
            const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const storagePath = `library/documents/${timestamp}_${safeFileName}`;
            const storageRef = ref(storage, storagePath);

            await uploadBytes(storageRef, file, {
                contentType: 'application/pdf',
                customMetadata: { uploadedBy: user.uid, originalName: file.name }
            });

            const downloadUrl = await getDownloadURL(storageRef);

            // Parse highlights
            const highlights = highlightsText
                .split('\n')
                .map(h => h.trim())
                .filter(h => h.length > 0);

            setUploadProgress('Creating landing page...');

            const metadata: CreateDocumentData = {
                title: title.trim(),
                url: downloadUrl,
                description: description.trim(),
                longDescription: longDescription.trim(),
                tagline: tagline.trim(),
                language,
                category,
                author: author.trim(),
                pageCount: pageCount ? parseInt(pageCount) : undefined,
                readingTime: readingTime ? parseInt(readingTime) : undefined,
                highlights: highlights.length > 0 ? highlights : undefined,
                fileSize: file.size,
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

            const result = await createLibraryDocument(metadata, user.uid);

            if ('error' in result) {
                throw new Error(result.error);
            }

            toast({
                title: "🎉 Published!",
                description: "Your document landing page is live."
            });

            resetForm();
            await fetchDocuments();
        } catch (error: any) {
            console.error('[LibraryStudio] Upload error:', error);
            toast({
                title: "Upload Failed",
                description: error.message || "Could not upload the document.",
                variant: "destructive"
            });
        } finally {
            setUploading(false);
            setUploadProgress('');
        }
    };

    const handleDelete = async () => {
        if (!documentToDelete) return;
        setDeleting(true);
        try {
            const result = await deleteLibraryDocument(documentToDelete.id);
            if ('error' in result) {
                throw new Error(result.error);
            }
            toast({ title: "Deleted", description: "Document removed from library." });
            setDeleteDialogOpen(false);
            setDocumentToDelete(null);
            await fetchDocuments();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Could not delete document.",
                variant: "destructive"
            });
        } finally {
            setDeleting(false);
        }
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '';
        const mb = bytes / (1024 * 1024);
        return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
    };

    const steps = [
        { id: 'content', label: 'Content', icon: FileText },
        { id: 'design', label: 'Design', icon: Palette },
        { id: 'access', label: 'Access', icon: Lock },
    ];

    return (
        <div className="min-h-screen p-6 space-y-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between"
            >
                <div className="flex items-center gap-4">
                    <Link href="/academy/library">
                        <Button variant="ghost" size="icon" className="rounded-full">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Wand2 className="w-6 h-6 text-primary" />
                            Document Studio
                        </h1>
                        <p className="text-muted-foreground">Design stunning landing pages for your documents</p>
                    </div>
                </div>
            </motion.div>

            {/* Main Tabs */}
            <Tabs defaultValue="create" className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger value="create" className="gap-2">
                        <Sparkles className="w-4 h-4" />
                        Create New
                    </TabsTrigger>
                    <TabsTrigger value="library" className="gap-2">
                        <Library className="w-4 h-4" />
                        Library ({documents.length})
                    </TabsTrigger>
                </TabsList>

                {/* === CREATE TAB === */}
                <TabsContent value="create" className="mt-8">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Step Indicator */}
                        <div className="flex justify-center">
                            <div className="flex items-center gap-2">
                                {steps.map((step, index) => (
                                    <div key={step.id} className="flex items-center">
                                        <button
                                            onClick={() => setCurrentStep(index)}
                                            className={cn(
                                                "flex items-center gap-2 px-4 py-2 rounded-full transition-all",
                                                currentStep === index
                                                    ? "bg-primary text-primary-foreground"
                                                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                                            )}
                                        >
                                            <step.icon className="w-4 h-4" />
                                            <span className="font-medium">{step.label}</span>
                                        </button>
                                        {index < steps.length - 1 && (
                                            <div className="w-8 h-px bg-border mx-2" />
                                        )}
                                    </div>
                                ))}
                            </div>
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
                                    <Card className="p-6 space-y-6">
                                        <h3 className="text-lg font-semibold flex items-center gap-2">
                                            <Upload className="w-5 h-5 text-primary" />
                                            Upload Document
                                        </h3>

                                        <div className="bg-muted/50 p-4 rounded-lg border border-border text-sm text-muted-foreground space-y-1">
                                            <p><span className="font-medium text-foreground">File Format:</span> PDF only.</p>
                                            <p><span className="font-medium text-foreground">Recommendation:</span> Optimize your PDF for web viewing (compress images). Files under 10MB load faster.</p>
                                        </div>

                                        {/* Dropzone */}
                                        <div
                                            {...getRootProps()}
                                            className={cn(
                                                "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all",
                                                isDragActive ? "border-primary bg-primary/5" :
                                                    file ? "border-green-500/50 bg-green-500/5" :
                                                        "border-border hover:border-primary/50"
                                            )}
                                        >
                                            <input {...getInputProps()} />
                                            {file ? (
                                                <div className="flex items-center justify-center gap-4">
                                                    <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                                                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="font-medium">{file.name}</p>
                                                        <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                                                    </div>
                                                    <Button variant="ghost" size="icon" className="ml-auto" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                                                        <Upload className="w-7 h-7 text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-lg">
                                                            {isDragActive ? "Drop your PDF here" : "Drag & drop a PDF"}
                                                        </p>
                                                        <p className="text-sm text-muted-foreground">or click to browse</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <Separator />

                                        {/* Basic Info */}
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Title *</Label>
                                                <Input placeholder="Document title" value={title} onChange={(e) => setTitle(e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Tagline</Label>
                                                <Input placeholder="A compelling one-liner" value={tagline} onChange={(e) => setTagline(e.target.value)} />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Short Description</Label>
                                            <Textarea placeholder="Brief summary for card previews..." value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[80px]" />
                                        </div>

                                        <div className="grid md:grid-cols-4 gap-4">
                                            <div className="space-y-2">
                                                <Label className="flex items-center gap-1.5">
                                                    <BookOpen className="w-3.5 h-3.5" />
                                                    Category
                                                </Label>
                                                {isAddingCategory ? (
                                                    <div className="flex gap-2">
                                                        <Input
                                                            placeholder="e.g., Tutorials"
                                                            value={newCategoryInput}
                                                            onChange={(e) => setNewCategoryInput(e.target.value)}
                                                            className="flex-1"
                                                            autoFocus
                                                        />
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="outline"
                                                            onClick={() => {
                                                                if (newCategoryInput.trim()) {
                                                                    const newCat = newCategoryInput.trim();
                                                                    if (!customCategories.includes(newCat) && !LIBRARY_CATEGORIES.includes(newCat as any)) {
                                                                        setCustomCategories([...customCategories, newCat]);
                                                                    }
                                                                    setCategory(newCat);
                                                                    setNewCategoryInput('');
                                                                    setIsAddingCategory(false);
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
                                                                setIsAddingCategory(false);
                                                                setNewCategoryInput('');
                                                            }}
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <div className="flex gap-2">
                                                        <Select value={category} onValueChange={setCategory}>
                                                            <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                                                            <SelectContent>
                                                                {[...LIBRARY_CATEGORIES, ...customCategories].map(cat => (
                                                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="outline"
                                                            onClick={() => setIsAddingCategory(true)}
                                                            title="Add new category"
                                                        >
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                )}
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
                                            <div className="space-y-2">
                                                <Label>Author</Label>
                                                <Input placeholder="Author name" value={author} onChange={(e) => setAuthor(e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Pages</Label>
                                                <Input type="number" placeholder="e.g., 24" value={pageCount} onChange={(e) => setPageCount(e.target.value)} />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Extended Description</Label>
                                            <Textarea placeholder="Detailed description for the landing page..." value={longDescription} onChange={(e) => setLongDescription(e.target.value)} className="min-h-[100px]" />
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Key Highlights</Label>
                                            <Textarea
                                                placeholder="Enter each highlight on a new line:&#10;✓ Learn the fundamentals&#10;✓ Practical examples"
                                                value={highlightsText}
                                                onChange={(e) => setHighlightsText(e.target.value)}
                                                className="min-h-[100px] font-mono text-sm"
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
                                            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg space-y-2 text-sm">
                                                <h4 className="font-medium text-blue-500 flex items-center gap-2">
                                                    <Sparkles className="w-4 h-4" />
                                                    Design Guidelines
                                                </h4>
                                                <div className="grid md:grid-cols-2 gap-4 text-muted-foreground">
                                                    <div>
                                                        <span className="font-medium text-foreground block mb-1">Card Thumbnail</span>
                                                        <p>Aspect Ratio: <span className="text-foreground">4:3</span></p>
                                                        <p>Recommended: <span className="text-foreground">800x600px</span></p>
                                                        <p className="text-xs mt-1 opacity-80">Used in the library grid view.</p>
                                                    </div>
                                                    <div>
                                                        <span className="font-medium text-foreground block mb-1">Hero Background</span>
                                                        <p>Aspect Ratio: <span className="text-foreground">16:9</span></p>
                                                        <p>Recommended: <span className="text-foreground">1920x1080px</span></p>
                                                        <p className="text-xs mt-1 opacity-80">Keep faces and text near the center-top safe zone.</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Image Uploads */}
                                            <div className="grid md:grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <Label>Card Thumbnail</Label>
                                                    <p className="text-xs text-muted-foreground mb-2">
                                                        Shown on library cards. Uses gradient if empty.
                                                    </p>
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
                                                    <p className="text-xs text-muted-foreground mb-2">
                                                        Landing page hero. Uses gradient if empty.
                                                    </p>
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
                                                <div className="flex items-center justify-between">
                                                    <Label>Hero Gradient</Label>
                                                    {heroImageUrl && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            Using image instead
                                                        </Badge>
                                                    )}
                                                </div>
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
                                                                {gradientPreset === key && (
                                                                    <div className="absolute top-2 right-2">
                                                                        <CheckCircle2 className="w-5 h-5 text-white drop-shadow-lg" />
                                                                    </div>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            <Separator />

                                            {/* Hero Effects */}
                                            <div className="space-y-3">
                                                <Label>Hero Animation</Label>
                                                <RadioGroup value={heroEffect} onValueChange={(v) => setHeroEffect(v as HeroEffect)} className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                                    {HERO_EFFECTS.map(effect => (
                                                        <div key={effect.value}>
                                                            <RadioGroupItem value={effect.value} id={`hero-${effect.value}`} className="peer sr-only" />
                                                            <Label
                                                                htmlFor={`hero-${effect.value}`}
                                                                className={cn(
                                                                    "flex flex-col items-center gap-1 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                                    "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5",
                                                                    "hover:border-primary/50"
                                                                )}
                                                            >
                                                                <span className="font-medium">{effect.label}</span>
                                                                <span className="text-xs text-muted-foreground text-center">{effect.description}</span>
                                                            </Label>
                                                        </div>
                                                    ))}
                                                </RadioGroup>
                                            </div>

                                            <Separator />

                                            {/* Card Effects */}
                                            <div className="space-y-3">
                                                <Label>Card Hover Effect</Label>
                                                <RadioGroup value={cardEffect} onValueChange={(v) => setCardEffect(v as CardEffect)} className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                    {CARD_EFFECTS.map(effect => (
                                                        <div key={effect.value}>
                                                            <RadioGroupItem value={effect.value} id={`card-${effect.value}`} className="peer sr-only" />
                                                            <Label
                                                                htmlFor={`card-${effect.value}`}
                                                                className={cn(
                                                                    "flex flex-col items-center gap-1 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                                    "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5",
                                                                    "hover:border-primary/50"
                                                                )}
                                                            >
                                                                <span className="font-medium">{effect.label}</span>
                                                                <span className="text-xs text-muted-foreground">{effect.description}</span>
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
                                            <Label>Who can access this document?</Label>
                                            <RadioGroup value={accessType} onValueChange={(v) => setAccessType(v as AccessType)} className="grid md:grid-cols-2 gap-3">
                                                {ACCESS_TYPES.map(type => (
                                                    <div key={type.value}>
                                                        <RadioGroupItem value={type.value} id={`access-${type.value}`} className="peer sr-only" />
                                                        <Label
                                                            htmlFor={`access-${type.value}`}
                                                            className={cn(
                                                                "flex items-center gap-3 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                                                "peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5",
                                                                "hover:border-primary/50"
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
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                className="space-y-2"
                                            >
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
                                            </motion.div>
                                        )}

                                        {/* Subscription Tier (for subscription) */}
                                        {accessType === 'subscription' && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                className="space-y-3"
                                            >
                                                <Label>Minimum Subscription Tier</Label>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                    {[
                                                        { id: 'seed', name: 'Seed', icon: '🌱', desc: 'Free tier' },
                                                        { id: 'sprout', name: 'Sprout', icon: '🌿', desc: '$9.99/mo' },
                                                        { id: 'bloom', name: 'Bloom', icon: '🌺', desc: '$29.99/mo' },
                                                        { id: 'harvest', name: 'Harvest', icon: '🌳', desc: '$99.99/mo' },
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
                                                            <span className="text-xs text-muted-foreground">{tier.desc}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    Users with this tier or higher can access this document.
                                                </p>
                                            </motion.div>
                                        )}

                                        {/* Role Selection (for role-based) */}
                                        {accessType === 'role' && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                className="space-y-3"
                                            >
                                                <Label>Allowed Roles</Label>
                                                <p className="text-xs text-muted-foreground mb-2">
                                                    Select which roles can access this document. Leave empty for all authenticated users.
                                                </p>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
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
                                                                    "flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-left transition-all text-sm",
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
                                                {allowedRoles.length > 0 && (
                                                    <p className="text-xs text-muted-foreground">
                                                        Selected: {allowedRoles.join(', ')}
                                                    </p>
                                                )}
                                            </motion.div>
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

                                    {/* Publish Button */}
                                    <div className="flex justify-between">
                                        <Button variant="outline" onClick={() => setCurrentStep(1)} className="rounded-full px-6">
                                            <ArrowLeft className="w-4 h-4 mr-2" /> Back
                                        </Button>
                                        <Button
                                            onClick={handleUpload}
                                            disabled={!file || !title.trim() || uploading}
                                            className="rounded-full px-8 h-12 text-base font-medium"
                                            size="lg"
                                        >
                                            {uploading ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    {uploadProgress || 'Publishing...'}
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles className="w-4 h-4 mr-2" />
                                                    Publish to Library
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </TabsContent>

                {/* === LIBRARY TAB === */}
                <TabsContent value="library" className="mt-6">
                    <div className="flex flex-col md:flex-row gap-4 mb-6">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search documents..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                                <SelectTrigger className="w-[180px]">
                                    <SortDesc className="w-4 h-4 mr-2" />
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="newest">Newest First</SelectItem>
                                    <SelectItem value="oldest">Oldest First</SelectItem>
                                    <SelectItem value="alpha">Alphabetical</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button
                                variant={filterMyDocs ? "secondary" : "outline"}
                                onClick={() => setFilterMyDocs(!filterMyDocs)}
                                className="gap-2"
                            >
                                <User className="w-4 h-4" />
                                My Docs
                            </Button>
                        </div>
                    </div>

                    {loadingDocs ? (
                        <div className="flex justify-center py-20">
                            <Loader2 className="w-10 h-10 animate-spin text-primary" />
                        </div>
                    ) : filteredDocs.length === 0 ? (
                        <div className="text-center py-20 border rounded-xl border-dashed">
                            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold">No Documents Found</h3>
                            <p className="text-muted-foreground">Try adjusting your search or filters.</p>
                            {searchQuery || filterMyDocs ? (
                                <Button variant="link" onClick={() => { setSearchQuery(''); setFilterMyDocs(false); }}>
                                    Clear Filters
                                </Button>
                            ) : (
                                <p className="text-muted-foreground">Create your first document to get started.</p>
                            )}
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredDocs.map((doc, index) => (
                                <motion.div
                                    key={doc.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                >
                                    <Card className="p-4 hover:border-primary/30 transition-colors">
                                        <div className="flex items-start gap-3">
                                            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                <FileText className="w-6 h-6 text-primary" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-medium truncate">{doc.title}</h4>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 flex-wrap">
                                                    <Badge variant="outline" className="text-[10px]">{doc.category}</Badge>
                                                    <Badge variant={doc.accessType === 'free' ? 'secondary' : 'default'} className="text-[10px]">
                                                        {doc.accessType === 'free' ? '🆓 Free' : doc.accessType === 'paid' ? '💰 Paid' : '🔐 Restricted'}
                                                    </Badge>
                                                    {doc.createdAt && (
                                                        <span>{formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}</span>
                                                    )}
                                                </div>
                                            </div>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="shrink-0">
                                                        <MoreVertical className="w-4 h-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/academy/library/${doc.id}`}>
                                                            <Eye className="w-4 h-4 mr-2" />
                                                            View
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/academy/library/studio/edit/${doc.id}`}>
                                                            <Palette className="w-4 h-4 mr-2" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        className="text-destructive focus:text-destructive"
                                                        onClick={() => { setDocumentToDelete(doc); setDeleteDialogOpen(true); }}
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </Card>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Delete Dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Document</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete "{documentToDelete?.title}"? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                            {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
