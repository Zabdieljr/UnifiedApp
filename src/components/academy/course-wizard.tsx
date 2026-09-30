'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { ModuleBuilder } from './module-builder';
import { CoursePreviewStudio } from './course-preview-studio';
import { Course, Module, Lesson } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import {
    ChevronLeft,
    ChevronRight,
    Check,
    Sparkles,
    BookOpen,
    DollarSign,
    Eye,
    Loader2,
    Upload,
    X,
    Rocket,
    Save,
    Wand2,
    Cloud,
    CheckCircle2,
    AlertCircle,
    Zap,
    Target,
    Trophy,
    Clock,
    Users,
    ImageIcon,
    Info,
    Camera
} from 'lucide-react';

interface CourseWizardProps {
    initialCourse?: Partial<Course>;
    onSave?: (course: Course) => void;
}

const STEPS = [
    { id: 1, title: 'Basic Info', icon: Sparkles, description: 'Course details' },
    { id: 2, title: 'Curriculum', icon: BookOpen, description: 'Modules & lessons' },
    { id: 3, title: 'Pricing', icon: DollarSign, description: 'Price & settings' },
    { id: 4, title: 'Review', icon: Eye, description: 'Preview & publish' },
];

const AI_SUGGESTIONS = [
    "Learn from industry experts",
    "Hands-on practical exercises",
    "Lifetime access with updates",
    "Certificate upon completion"
];

export function CourseWizard({ initialCourse, onSave }: CourseWizardProps) {
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(1);
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
    const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
    const avatarInputRef = useRef<HTMLInputElement | null>(null);

    // Handle file upload for thumbnail
    const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setThumbnailUrl(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle file upload for avatar
    const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setInstructorAvatar(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Course data
    const [title, setTitle] = useState(initialCourse?.title || '');
    const [description, setDescription] = useState(initialCourse?.description || '');
    const [thumbnailUrl, setThumbnailUrl] = useState(initialCourse?.thumbnailUrl || '');
    const [instructorName, setInstructorName] = useState(initialCourse?.instructor?.name || '');
    const [instructorAvatar, setInstructorAvatar] = useState(initialCourse?.instructor?.avatarUrl || '');
    const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(initialCourse?.level || 'Beginner');
    const [category, setCategory] = useState(initialCourse?.category || '');
    const [duration, setDuration] = useState(initialCourse?.duration || '');
    const [price, setPrice] = useState(initialCourse?.price || 0);
    const [isFree, setIsFree] = useState(initialCourse?.price === 0);
    const [tags, setTags] = useState<string[]>(initialCourse?.tags || []);
    const [tagInput, setTagInput] = useState('');
    const [modules, setModules] = useState<Module[]>(initialCourse?.modules || []);
    const [isPublished, setIsPublished] = useState(initialCourse?.isPublished || false);

    // Auto-save simulation
    useEffect(() => {
        if (title || description) {
            setAutoSaveStatus('saving');
            if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = setTimeout(() => {
                setAutoSaveStatus('saved');
                setTimeout(() => setAutoSaveStatus('idle'), 2000);
            }, 1500);
        }
        return () => {
            if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
        };
    }, [title, description, modules, price, level, category]);

    // Progress calculation
    const calculateProgress = useCallback(() => {
        let points = 0;
        if (title.length >= 3) points += 20;
        if (description.length >= 10) points += 20;
        if (modules.length > 0) points += 25;
        if (modules.some(m => m.lessons.length > 0)) points += 25;
        if (category) points += 10;
        return Math.min(points, 100);
    }, [title, description, modules, category]);

    const canProceed = useCallback(() => {
        switch (currentStep) {
            case 1: return title.length >= 3 && description.length >= 10;
            case 2: return modules.length > 0 && modules.every(m => m.lessons.length > 0);
            case 3: return true;
            case 4: return true;
            default: return false;
        }
    }, [currentStep, title, description, modules]);

    const nextStep = () => {
        if (currentStep < 4 && canProceed()) {
            setCurrentStep(prev => prev + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const addTag = () => {
        if (tagInput && !tags.includes(tagInput)) {
            setTags([...tags, tagInput]);
            setTagInput('');
        }
    };

    const removeTag = (tag: string) => {
        setTags(tags.filter(t => t !== tag));
    };

    const applyAISuggestion = () => {
        if (!description.includes(AI_SUGGESTIONS[0])) {
            setDescription(prev => prev + (prev ? '\n\n' : '') + AI_SUGGESTIONS.map(s => `✓ ${s}`).join('\n'));
        }
    };

    const buildCourse = (): Omit<Course, 'id' | 'createdAt' | 'updatedAt'> => ({
        title,
        description,
        thumbnailUrl: thumbnailUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800',
        instructor: { name: instructorName || 'Instructor', avatarUrl: instructorAvatar },
        price: isFree ? 0 : price,
        currency: 'USD',
        level,
        category,
        duration: duration || `${modules.reduce((acc, m) => acc + m.lessons.length, 0) * 10} min`,
        tags,
        isPublished,
        modules
    });

    const handleSave = async (publish: boolean = false) => {
        setSaving(true);
        if (publish) setPublishing(true);
        try {
            const courseData = buildCourse();
            courseData.isPublished = publish;
            await academyService.createCourse(courseData);
            router.push('/academy/studio');
        } catch (error) {
            console.error('Error saving course:', error);
        }
        setSaving(false);
        setPublishing(false);
    };

    const handleCancel = () => {
        router.push('/academy/studio');
    };

    const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);

    return (
        <TooltipProvider>
            <div className="max-w-5xl mx-auto">
                {/* Top Bar with Auto-save and Cancel */}
                <div className="flex items-center justify-between mb-6 p-4 rounded-xl bg-gradient-to-r from-muted/50 to-muted/30 backdrop-blur-sm border border-border/50">
                    <div className="flex items-center gap-4">
                        {/* Auto-save indicator */}
                        <AnimatePresence mode="wait">
                            {autoSaveStatus === 'saving' && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    className="flex items-center gap-2 text-sm text-muted-foreground"
                                >
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Saving...</span>
                                </motion.div>
                            )}
                            {autoSaveStatus === 'saved' && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    className="flex items-center gap-2 text-sm text-green-500"
                                >
                                    <Cloud className="w-4 h-4" />
                                    <span>Draft saved</span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Progress indicator */}
                        <div className="hidden sm:flex items-center gap-2">
                            <Progress value={calculateProgress()} className="w-24 h-2" />
                            <span className="text-xs text-muted-foreground">{calculateProgress()}% complete</span>
                        </div>
                    </div>

                    {/* Cancel Button */}
                    <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" className="text-muted-foreground hover:text-destructive gap-2">
                                <X className="w-4 h-4" />
                                Cancel
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="sm:max-w-md">
                            <AlertDialogHeader>
                                <AlertDialogTitle className="flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5 text-destructive" />
                                    Discard changes?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    You have unsaved changes. Are you sure you want to leave? Your progress will be lost.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Keep Editing</AlertDialogCancel>
                                <AlertDialogAction onClick={handleCancel} className="bg-destructive hover:bg-destructive/90">
                                    Discard & Leave
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>

                {/* Progress Steps - Steve Jobs Style */}
                <div className="mb-8 relative">
                    {/* Connecting Line */}
                    <div className="absolute top-6 left-0 right-0 h-0.5 bg-muted-foreground/20 hidden sm:block" />
                    <motion.div
                        className="absolute top-6 left-0 h-0.5 bg-gradient-to-r from-primary to-purple-500 hidden sm:block origin-left"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: (currentStep - 1) / 3 }}
                        transition={{ duration: 0.5, ease: "easeInOut" }}
                    />

                    <div className="flex items-center justify-between relative z-10">
                        {STEPS.map((step, index) => (
                            <motion.div
                                key={step.id}
                                className="flex flex-col items-center"
                                whileHover={{ scale: 1.05 }}
                            >
                                <motion.div
                                    className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-500 ${currentStep > step.id
                                        ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-500 text-white shadow-lg shadow-green-500/30'
                                        : currentStep === step.id
                                            ? 'bg-gradient-to-br from-primary to-purple-600 border-primary text-white shadow-lg shadow-primary/30'
                                            : 'bg-background border-muted-foreground/30 text-muted-foreground'
                                        }`}
                                    animate={currentStep === step.id ? {
                                        boxShadow: ['0 0 0 0 rgba(139, 92, 246, 0.4)', '0 0 0 10px rgba(139, 92, 246, 0)', '0 0 0 0 rgba(139, 92, 246, 0)']
                                    } : {}}
                                    transition={{ duration: 1.5, repeat: currentStep === step.id ? Infinity : 0 }}
                                >
                                    {currentStep > step.id ? (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ type: "spring", stiffness: 500 }}
                                        >
                                            <Check className="w-5 h-5" />
                                        </motion.div>
                                    ) : (
                                        <step.icon className="w-5 h-5" />
                                    )}
                                </motion.div>
                                <div className="mt-2 text-center">
                                    <p className={`text-sm font-medium ${currentStep >= step.id ? 'text-foreground' : 'text-muted-foreground'}`}>
                                        {step.title}
                                    </p>
                                    <p className="text-xs text-muted-foreground hidden sm:block">{step.description}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Step Content */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentStep}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                        {/* Step 1: Basic Info */}
                        {currentStep === 1 && (
                            <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 backdrop-blur-sm overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 pointer-events-none" />
                                <CardContent className="p-6 space-y-6 relative">
                                    {/* Course Stats Preview */}
                                    <div className="grid grid-cols-4 gap-3 p-4 bg-muted/30 rounded-xl border border-border/50">
                                        <div className="text-center">
                                            <Target className="w-5 h-5 mx-auto text-primary mb-1" />
                                            <p className="text-xs text-muted-foreground">Modules</p>
                                            <p className="font-bold">{modules.length}</p>
                                        </div>
                                        <div className="text-center">
                                            <BookOpen className="w-5 h-5 mx-auto text-purple-500 mb-1" />
                                            <p className="text-xs text-muted-foreground">Lessons</p>
                                            <p className="font-bold">{totalLessons}</p>
                                        </div>
                                        <div className="text-center">
                                            <Clock className="w-5 h-5 mx-auto text-blue-500 mb-1" />
                                            <p className="text-xs text-muted-foreground">Duration</p>
                                            <p className="font-bold">{duration || '—'}</p>
                                        </div>
                                        <div className="text-center">
                                            <Trophy className="w-5 h-5 mx-auto text-yellow-500 mb-1" />
                                            <p className="text-xs text-muted-foreground">Level</p>
                                            <p className="font-bold">{level.slice(0, 3)}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="title" className="text-base font-medium flex items-center gap-2">
                                            Course Title
                                            <Badge variant="destructive" className="text-xs">Required</Badge>
                                        </Label>
                                        <Input
                                            id="title"
                                            placeholder="e.g., Mastering the Essentials"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            className="h-14 text-lg bg-background/50 border-border/50 focus:border-primary transition-colors"
                                        />
                                        {title.length > 0 && title.length < 3 && (
                                            <p className="text-xs text-destructive">Title must be at least 3 characters</p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="description" className="text-base font-medium">
                                                Description <Badge variant="destructive" className="text-xs">Required</Badge>
                                            </Label>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="gap-1 text-primary hover:text-primary"
                                                        onClick={applyAISuggestion}
                                                    >
                                                        <Wand2 className="w-4 h-4" />
                                                        AI Enhance
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Add AI-suggested selling points</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </div>
                                        <Textarea
                                            id="description"
                                            placeholder="What will students learn? Why should they take this course?"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            rows={5}
                                            className="bg-background/50 border-border/50 focus:border-primary transition-colors resize-none"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Thumbnail Section */}
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <Label htmlFor="thumbnail" className="text-base font-medium">Course Thumbnail</Label>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <div className="flex items-center gap-1 text-xs text-muted-foreground cursor-help">
                                                            <Info className="w-3 h-3" />
                                                            <span>Image specs</span>
                                                        </div>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="left" className="max-w-xs">
                                                        <div className="space-y-1 text-xs">
                                                            <p className="font-medium">Recommended specs:</p>
                                                            <p>• Size: 1280×720 px (16:9)</p>
                                                            <p>• Format: JPG, PNG, or WebP</p>
                                                            <p>• Max size: 2MB</p>
                                                            <p>• High quality, clear subject</p>
                                                        </div>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </div>
                                            <div className="flex gap-2">
                                                <Input
                                                    id="thumbnail"
                                                    placeholder="https://..."
                                                    value={thumbnailUrl}
                                                    onChange={(e) => setThumbnailUrl(e.target.value)}
                                                    className="bg-background/50"
                                                />
                                                <input
                                                    type="file"
                                                    ref={thumbnailInputRef}
                                                    onChange={handleThumbnailUpload}
                                                    accept="image/jpeg,image/png,image/webp"
                                                    className="hidden"
                                                />
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() => thumbnailInputRef.current?.click()}
                                                        >
                                                            <Upload className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Upload image</TooltipContent>
                                                </Tooltip>
                                            </div>
                                            {/* Image specs badge */}
                                            <div className="flex flex-wrap gap-2 text-xs">
                                                <Badge variant="outline" className="gap-1">
                                                    <ImageIcon className="w-3 h-3" />
                                                    1280×720 (16:9)
                                                </Badge>
                                                <Badge variant="outline">PNG, JPG, WebP</Badge>
                                                <Badge variant="outline">Max 2MB</Badge>
                                            </div>
                                            {thumbnailUrl ? (
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.9 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    className="relative w-full aspect-video rounded-xl overflow-hidden border border-border shadow-lg group"
                                                >
                                                    <img src={thumbnailUrl} alt="Thumbnail" className="object-cover w-full h-full" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity gap-1"
                                                        onClick={() => setThumbnailUrl('')}
                                                    >
                                                        <X className="w-3 h-3" />
                                                        Remove
                                                    </Button>
                                                </motion.div>
                                            ) : (
                                                <div
                                                    className="w-full aspect-video rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                                                    onClick={() => thumbnailInputRef.current?.click()}
                                                >
                                                    <ImageIcon className="w-10 h-10 text-muted-foreground/50" />
                                                    <p className="text-sm text-muted-foreground">Click to upload thumbnail</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label className="text-base font-medium">Level</Label>
                                                <Select value={level} onValueChange={(v) => setLevel(v as typeof level)}>
                                                    <SelectTrigger className="bg-background/50">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="Beginner">🔰 Beginner</SelectItem>
                                                        <SelectItem value="Intermediate">📘 Intermediate</SelectItem>
                                                        <SelectItem value="Advanced">🏆 Advanced</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="instructor" className="text-base font-medium">Instructor Name</Label>
                                                <Input
                                                    id="instructor"
                                                    placeholder="Your name"
                                                    value={instructorName}
                                                    onChange={(e) => setInstructorName(e.target.value)}
                                                    className="bg-background/50"
                                                />
                                            </div>

                                            {/* Instructor Avatar */}
                                            <div className="space-y-2">
                                                <Label className="text-base font-medium">Instructor Avatar</Label>
                                                <div className="flex items-center gap-4">
                                                    <div
                                                        className="relative w-16 h-16 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden group"
                                                        onClick={() => avatarInputRef.current?.click()}
                                                    >
                                                        {instructorAvatar ? (
                                                            <>
                                                                <img src={instructorAvatar} alt="Avatar" className="w-full h-full object-cover" />
                                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                    <Camera className="w-5 h-5 text-white" />
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <Camera className="w-6 h-6 text-muted-foreground/50" />
                                                        )}
                                                    </div>
                                                    <input
                                                        type="file"
                                                        ref={avatarInputRef}
                                                        onChange={handleAvatarUpload}
                                                        accept="image/jpeg,image/png,image/webp"
                                                        className="hidden"
                                                    />
                                                    <div className="flex-1">
                                                        <Input
                                                            placeholder="Or paste avatar URL..."
                                                            value={instructorAvatar}
                                                            onChange={(e) => setInstructorAvatar(e.target.value)}
                                                            className="bg-background/50 text-sm"
                                                        />
                                                        <p className="text-xs text-muted-foreground mt-1">256×256 px recommended</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-base font-medium">Tags</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                placeholder="Add a tag (press Enter)"
                                                value={tagInput}
                                                onChange={(e) => setTagInput(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && addTag()}
                                                className="bg-background/50"
                                            />
                                            <Button onClick={addTag} variant="outline">Add</Button>
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {tags.map(tag => (
                                                <motion.div
                                                    key={tag}
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    exit={{ scale: 0 }}
                                                >
                                                    <Badge variant="secondary" className="gap-1 px-3 py-1">
                                                        {tag}
                                                        <X className="w-3 h-3 cursor-pointer hover:text-destructive" onClick={() => removeTag(tag)} />
                                                    </Badge>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Step 2: Curriculum */}
                        {currentStep === 2 && (
                            <ModuleBuilder modules={modules} onChange={setModules} />
                        )}

                        {/* Step 3: Pricing */}
                        {currentStep === 3 && (
                            <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 backdrop-blur-sm">
                                <CardContent className="p-6 space-y-6">
                                    <motion.div
                                        className={`flex items-center justify-between p-6 rounded-2xl border-2 transition-all duration-300 ${isFree
                                            ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/50'
                                            : 'bg-muted/30 border-border/50'
                                            }`}
                                        whileHover={{ scale: 1.01 }}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isFree ? 'bg-green-500/20' : 'bg-muted'}`}>
                                                {isFree ? <Zap className="w-6 h-6 text-green-500" /> : <DollarSign className="w-6 h-6 text-muted-foreground" />}
                                            </div>
                                            <div>
                                                <p className="font-bold text-lg">Free Course</p>
                                                <p className="text-sm text-muted-foreground">Make this course available for free to everyone</p>
                                            </div>
                                        </div>
                                        <Switch checked={isFree} onCheckedChange={setIsFree} />
                                    </motion.div>

                                    <AnimatePresence>
                                        {!isFree && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="space-y-2"
                                            >
                                                <Label className="text-base font-medium">Price (USD)</Label>
                                                <div className="relative">
                                                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground" />
                                                    <Input
                                                        type="number"
                                                        placeholder="29.99"
                                                        value={price}
                                                        onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                                                        className="pl-12 h-14 text-2xl font-bold bg-background/50"
                                                    />
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    <div className="space-y-2">
                                        <Label className="text-base font-medium">Category</Label>
                                        <Select value={category} onValueChange={setCategory}>
                                            <SelectTrigger className="bg-background/50">
                                                <SelectValue placeholder="Select category" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="trades">🛠️ Skilled Trades</SelectItem>
                                                <SelectItem value="safety">🦺 Safety & Compliance</SelectItem>
                                                <SelectItem value="technology">💻 Technology</SelectItem>
                                                <SelectItem value="business">📈 Business</SelectItem>
                                                <SelectItem value="design">🎨 Design</SelectItem>
                                                <SelectItem value="marketing">📣 Marketing</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-base font-medium">Estimated Duration</Label>
                                        <Input
                                            placeholder="e.g., 4 hours"
                                            value={duration}
                                            onChange={(e) => setDuration(e.target.value)}
                                            className="bg-background/50"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Step 4: Review */}
                        {currentStep === 4 && (
                            <div className="space-y-6">
                                <CoursePreviewStudio course={buildCourse() as Course} />

                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                >
                                    <Card className="border-2 border-primary/50 bg-gradient-to-r from-primary/10 via-purple-500/10 to-primary/10 overflow-hidden relative">
                                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-purple-500/5" />
                                        <CardContent className="p-6 relative">
                                            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                                                <div className="flex items-center gap-4">
                                                    <motion.div
                                                        className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center"
                                                        animate={{ rotate: [0, 10, -10, 0] }}
                                                        transition={{ duration: 2, repeat: Infinity }}
                                                    >
                                                        <Rocket className="w-7 h-7 text-white" />
                                                    </motion.div>
                                                    <div>
                                                        <h3 className="text-xl font-bold">Ready to Launch?</h3>
                                                        <p className="text-sm text-muted-foreground">
                                                            Your course looks amazing! Save it or publish to the world.
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex gap-3">
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => handleSave(false)}
                                                        disabled={saving}
                                                        className="gap-2"
                                                    >
                                                        {saving && !publishing && <Loader2 className="w-4 h-4 animate-spin" />}
                                                        <Save className="w-4 h-4" />
                                                        Save Draft
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleSave(true)}
                                                        disabled={saving}
                                                        className="gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 shadow-lg shadow-primary/30"
                                                    >
                                                        {publishing && <Loader2 className="w-4 h-4 animate-spin" />}
                                                        <Rocket className="w-4 h-4" />
                                                        Publish Course
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>

                {/* Navigation */}
                <div className="flex justify-between mt-8">
                    <Button
                        variant="outline"
                        onClick={prevStep}
                        disabled={currentStep === 1}
                        className="gap-2"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        Previous
                    </Button>

                    {currentStep < 4 && (
                        <Button
                            onClick={nextStep}
                            disabled={!canProceed()}
                            className="gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
                        >
                            Next
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>
        </TooltipProvider>
    );
}
