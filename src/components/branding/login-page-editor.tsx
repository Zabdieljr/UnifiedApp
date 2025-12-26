'use client';

import { useBrand } from '@/context/brand-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { LogIn, Layout, Image as ImageIcon, Sparkles, Upload, Loader2, X, Info, CheckCircle2, AlertCircle, Zap, Move, ZoomIn, Waves, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useRef, useCallback } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

interface LoginPageEditorProps {
    className?: string;
}

const LAYOUT_OPTIONS = [
    { value: 'centered', label: 'Centered', description: 'Form in center' },
    { value: 'split-left', label: 'Split Left', description: 'Banner left' },
    { value: 'split-right', label: 'Split Right', description: 'Banner right' },
] as const;

const BACKGROUND_OPTIONS = [
    { value: 'gradient', label: 'Gradient', icon: Sparkles },
    { value: 'image', label: 'Image', icon: ImageIcon },
] as const;

const ANIMATION_OPTIONS = [
    { value: 'none', label: 'None', description: 'No animation', icon: X },
    { value: 'floating', label: 'Floating', description: 'Floating shapes', icon: Move },
    { value: 'pulse', label: 'Pulse', description: 'Gentle pulse glow', icon: Zap },
    { value: 'kenburns', label: 'Ken Burns', description: 'Slow zoom effect', icon: ZoomIn },
    { value: 'shimmer', label: 'Shimmer', description: 'Sweeping light', icon: Waves },
    { value: 'particles', label: 'Particles', description: 'Rising particles', icon: CircleDot },
] as const;

const LOGO_SIZE_OPTIONS = [
    { value: 'small', label: 'Small', size: '48px' },
    { value: 'medium', label: 'Medium', size: '80px' },
    { value: 'large', label: 'Large', size: '112px' },
    { value: 'xlarge', label: 'X-Large', size: '144px' },
] as const;

const LOGO_ANIMATION_OPTIONS = [
    { value: 'none', label: 'None' },
    { value: 'bounce', label: 'Bounce' },
    { value: 'pulse', label: 'Pulse' },
    { value: 'spin', label: 'Spin' },
    { value: 'float', label: 'Float' },
] as const;

const IMAGE_FIT_OPTIONS = [
    { value: 'cover', label: 'Cover', description: 'Fill entire area (may crop)' },
    { value: 'contain', label: 'Contain', description: 'Show full image (may letterbox)' },
    { value: 'fill', label: 'Stretch', description: 'Stretch to fill' },
] as const;

const IMAGE_POSITION_OPTIONS = [
    { value: 'center', label: 'Center' },
    { value: 'top', label: 'Top' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
] as const;

export function LoginPageEditor({ className }: LoginPageEditorProps) {
    const { brand, updateBrand, isDirty, saveBrand } = useBrand();
    const { firebaseApp } = useFirebase();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const loginPage = brand.loginPage;

    const updateLoginPage = (updates: Partial<typeof loginPage>) => {
        updateBrand({
            loginPage: { ...loginPage, ...updates },
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await saveBrand();
            toast({ title: 'Login page saved!', description: 'Your changes are now live.' });
        } catch {
            toast({ variant: 'destructive', title: 'Save failed', description: 'Could not save changes.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleImageUpload = useCallback(async (file: File) => {
        // Validate file type - only allow common image formats
        const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            toast({
                variant: 'destructive',
                title: 'Invalid file type',
                description: 'Please upload a PNG, JPG, or WebP image.'
            });
            return;
        }

        // Validate file size - max 5MB
        if (file.size > 5 * 1024 * 1024) {
            toast({
                variant: 'destructive',
                title: 'File too large',
                description: 'Maximum file size is 5MB. Please compress your image.'
            });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const { getStorage } = await import('firebase/storage');
            const storage = getStorage(firebaseApp);
            const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png';
            const fileName = `brand/login-banner-${Date.now()}.${fileExt}`;
            const storageRef = ref(storage, fileName);

            const uploadTask = uploadBytesResumable(storageRef, file);

            uploadTask.on(
                'state_changed',
                (snapshot) => {
                    setUploadProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                },
                (error) => {
                    console.error('Upload error:', error);
                    toast({ variant: 'destructive', title: 'Upload failed', description: 'Please try again.' });
                    setIsUploading(false);
                },
                async () => {
                    const url = await getDownloadURL(uploadTask.snapshot.ref);
                    updateLoginPage({ backgroundImage: url, backgroundType: 'image' });
                    setIsUploading(false);
                    toast({
                        title: '✅ Banner uploaded!',
                        description: 'Your login page banner is ready. Remember to save!'
                    });
                }
            );
        } catch (error) {
            console.error('Upload error:', error);
            setIsUploading(false);
            toast({ variant: 'destructive', title: 'Upload error', description: 'Something went wrong.' });
        }
    }, [firebaseApp, toast, updateLoginPage]);

    return (
        <Card className={cn("", className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <LogIn className="h-5 w-5" />
                            Login Page
                        </CardTitle>
                        <CardDescription>
                            Customize your login page appearance
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        {isDirty && <Badge variant="secondary">Unsaved</Badge>}
                        <Button size="sm" onClick={handleSave} disabled={!isDirty || isSaving}>
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-8">
                {/* Layout Selection */}
                <div className="space-y-3">
                    <Label className="text-base font-medium">Layout</Label>
                    <div className="grid grid-cols-3 gap-3">
                        {LAYOUT_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => updateLoginPage({ layout: option.value })}
                                className={cn(
                                    "p-4 rounded-xl border-2 transition-all text-left",
                                    loginPage.layout === option.value
                                        ? "border-primary bg-primary/5"
                                        : "border-muted hover:border-primary/50"
                                )}
                            >
                                <Layout className="h-5 w-5 mb-2 text-muted-foreground" />
                                <p className="font-medium text-sm">{option.label}</p>
                                <p className="text-xs text-muted-foreground">{option.description}</p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Background Type */}
                <div className="space-y-3">
                    <Label className="text-base font-medium">Background</Label>
                    <div className="flex gap-3">
                        {BACKGROUND_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => updateLoginPage({ backgroundType: option.value })}
                                className={cn(
                                    "flex items-center gap-2 px-4 py-2 rounded-xl border-2 transition-all",
                                    loginPage.backgroundType === option.value
                                        ? "border-primary bg-primary/5"
                                        : "border-muted hover:border-primary/50"
                                )}
                            >
                                <option.icon className="h-4 w-4" />
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Animation Selection */}
                <div className="space-y-3">
                    <Label className="text-base font-medium">Animation Effect</Label>
                    <p className="text-xs text-muted-foreground">Add visual flair to your login page</p>
                    <div className="grid grid-cols-3 gap-2">
                        {ANIMATION_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => updateLoginPage({ animationType: option.value })}
                                className={cn(
                                    "p-3 rounded-xl border-2 transition-all text-left",
                                    loginPage.animationType === option.value
                                        ? "border-primary bg-primary/5"
                                        : "border-muted hover:border-primary/50"
                                )}
                            >
                                <option.icon className="h-4 w-4 mb-1 text-muted-foreground" />
                                <p className="font-medium text-xs">{option.label}</p>
                                <p className="text-[10px] text-muted-foreground">{option.description}</p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Gradient Colors */}
                {loginPage.backgroundType === 'gradient' && (
                    <div className="space-y-3">
                        <Label className="text-base font-medium">Gradient Colors</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">From</Label>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={loginPage.gradientFrom || '#8B5CF6'}
                                        onChange={(e) => updateLoginPage({ gradientFrom: e.target.value })}
                                        className="w-12 h-10 rounded cursor-pointer"
                                    />
                                    <Input
                                        value={loginPage.gradientFrom || '#8B5CF6'}
                                        onChange={(e) => updateLoginPage({ gradientFrom: e.target.value })}
                                        className="font-mono"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">To</Label>
                                <div className="flex gap-2">
                                    <input
                                        type="color"
                                        value={loginPage.gradientTo || '#D8B4FE'}
                                        onChange={(e) => updateLoginPage({ gradientTo: e.target.value })}
                                        className="w-12 h-10 rounded cursor-pointer"
                                    />
                                    <Input
                                        value={loginPage.gradientTo || '#D8B4FE'}
                                        onChange={(e) => updateLoginPage({ gradientTo: e.target.value })}
                                        className="font-mono"
                                    />
                                </div>
                            </div>
                        </div>
                        {/* Gradient Preview */}
                        <div
                            className="h-16 rounded-xl"
                            style={{
                                background: `linear-gradient(135deg, ${loginPage.gradientFrom || '#8B5CF6'}, ${loginPage.gradientTo || '#D8B4FE'})`
                            }}
                        />
                    </div>
                )}

                {/* Banner Image Upload */}
                {loginPage.backgroundType === 'image' && (
                    <div className="space-y-3">
                        <Label className="text-base font-medium">Banner Image</Label>

                        {/* Image Guidelines Info Box */}
                        <div className="rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/50 p-4 space-y-2">
                            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                                <Info className="h-4 w-4" />
                                <span className="font-medium text-sm">Image Requirements</span>
                            </div>
                            <ul className="text-xs text-blue-600 dark:text-blue-400 space-y-1 ml-6">
                                <li className="flex items-center gap-1.5">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span><strong>Format:</strong> PNG, JPG, or WebP</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span><strong>Max size:</strong> 5MB</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span><strong>Recommended:</strong> 1920×1080px (16:9 ratio)</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <AlertCircle className="h-3 w-3" />
                                    <span><strong>Tip:</strong> Use high-contrast images for readability</span>
                                </li>
                            </ul>
                        </div>

                        <div
                            className={cn(
                                "relative h-48 rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden",
                                "hover:border-primary/50 flex items-center justify-center",
                                loginPage.backgroundImage ? "border-transparent" : "border-muted"
                            )}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".png,.jpg,.jpeg,.webp"
                                className="hidden"
                                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                            />

                            {isUploading ? (
                                <div className="text-center">
                                    <Loader2 className="h-10 w-10 animate-spin mx-auto mb-3 text-primary" />
                                    <p className="text-sm font-medium">{Math.round(uploadProgress)}%</p>
                                    <p className="text-xs text-muted-foreground">Uploading...</p>
                                </div>
                            ) : loginPage.backgroundImage ? (
                                <>
                                    <Image
                                        src={loginPage.backgroundImage}
                                        alt="Login banner"
                                        fill
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                        <Upload className="h-6 w-6 text-white" />
                                        <p className="text-white text-sm font-medium">Click to change</p>
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            updateLoginPage({ backgroundImage: undefined });
                                        }}
                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white hover:bg-red-500 transition-colors"
                                        title="Remove image"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </>
                            ) : (
                                <div className="text-center p-6">
                                    <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-muted flex items-center justify-center">
                                        <Upload className="h-8 w-8 text-muted-foreground" />
                                    </div>
                                    <p className="text-sm font-medium">Click to upload banner image</p>
                                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG, or WebP • Max 5MB</p>
                                </div>
                            )}
                        </div>

                        {/* Show Branding on Image Toggle */}
                        <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-medium">Show Branding on Image</Label>
                                <p className="text-xs text-muted-foreground">Display logo & name over the banner</p>
                            </div>
                            <Switch
                                checked={loginPage.showBrandingOnImage || false}
                                onCheckedChange={(checked) => updateLoginPage({ showBrandingOnImage: checked })}
                            />
                        </div>

                        {/* Overlay Opacity */}
                        <div className="space-y-3">
                            <Label className="text-sm font-medium">Image Overlay ({loginPage.overlayOpacity || 0}%)</Label>
                            <Slider
                                value={[loginPage.overlayOpacity || 0]}
                                min={0}
                                max={80}
                                step={5}
                                onValueChange={([val]) => updateLoginPage({ overlayOpacity: val })}
                            />
                            <p className="text-xs text-muted-foreground">Darken the image for better text readability</p>
                        </div>

                        {/* Image Fit & Position Controls */}
                        <div className="space-y-4 pt-4 border-t">
                            <Label className="text-base font-medium">Image Fitting</Label>

                            {/* Live Preview Box */}
                            {loginPage.backgroundImage && (
                                <div className="relative h-48 bg-muted rounded-xl overflow-hidden border-2 border-dashed border-primary/30">
                                    <div
                                        className="absolute inset-0 flex items-center justify-center"
                                        style={{
                                            backgroundColor: loginPage.gradientFrom || '#8B5CF6',
                                            transform: `scale(${(loginPage.imageScale || 100) / 100})`,
                                        }}
                                    >
                                        <Image
                                            src={loginPage.backgroundImage}
                                            alt="Preview"
                                            fill
                                            style={{
                                                objectFit: loginPage.imageFit || 'contain',
                                                objectPosition: loginPage.imagePosition || 'center',
                                            }}
                                        />
                                    </div>
                                    <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                                        Preview
                                    </div>
                                </div>
                            )}

                            {/* Fit Type Selector */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Fit Mode</Label>
                                <div className="grid grid-cols-3 gap-2">
                                    {IMAGE_FIT_OPTIONS.map((option) => (
                                        <button
                                            key={option.value}
                                            onClick={() => updateLoginPage({ imageFit: option.value })}
                                            className={cn(
                                                "p-3 rounded-lg border-2 transition-all text-center",
                                                loginPage.imageFit === option.value || (!loginPage.imageFit && option.value === 'contain')
                                                    ? "border-primary bg-primary/5"
                                                    : "border-muted hover:border-primary/50"
                                            )}
                                        >
                                            <p className="text-sm font-medium">{option.label}</p>
                                            <p className="text-[10px] text-muted-foreground">{option.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Position Selector */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Image Position</Label>
                                <div className="grid grid-cols-5 gap-2">
                                    {IMAGE_POSITION_OPTIONS.map((option) => (
                                        <button
                                            key={option.value}
                                            onClick={() => updateLoginPage({ imagePosition: option.value })}
                                            className={cn(
                                                "p-2 rounded-lg border-2 transition-all text-center",
                                                loginPage.imagePosition === option.value || (!loginPage.imagePosition && option.value === 'center')
                                                    ? "border-primary bg-primary/5"
                                                    : "border-muted hover:border-primary/50"
                                            )}
                                        >
                                            <p className="text-xs font-medium">{option.label}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Zoom/Scale Slider */}
                            <div className="space-y-3">
                                <Label className="text-sm font-medium">Zoom Level ({loginPage.imageScale || 100}%)</Label>
                                <Slider
                                    value={[loginPage.imageScale || 100]}
                                    min={50}
                                    max={200}
                                    step={5}
                                    onValueChange={([val]) => updateLoginPage({ imageScale: val })}
                                />
                                <p className="text-xs text-muted-foreground">Scale the image up or down to fit better</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Logo Display Section */}
                <div className="space-y-4 rounded-xl border p-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base font-medium">Show Logo on Form</Label>
                            <p className="text-xs text-muted-foreground">Display your brand logo above the login form</p>
                        </div>
                        <Switch
                            checked={loginPage.showFormLogo !== false}
                            onCheckedChange={(checked) => updateLoginPage({ showFormLogo: checked })}
                        />
                    </div>

                    {loginPage.showFormLogo !== false && (
                        <div className="space-y-4 pt-2 border-t">
                            {/* Logo Size */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Logo Size</Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {LOGO_SIZE_OPTIONS.map((option) => (
                                        <button
                                            key={option.value}
                                            onClick={() => updateLoginPage({ logoSize: option.value })}
                                            className={cn(
                                                "p-2 rounded-lg border-2 transition-all text-center",
                                                loginPage.logoSize === option.value
                                                    ? "border-primary bg-primary/5"
                                                    : "border-muted hover:border-primary/50"
                                            )}
                                        >
                                            <p className="text-xs font-medium">{option.label}</p>
                                            <p className="text-[10px] text-muted-foreground">{option.size}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Logo Animation */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Logo Animation</Label>
                                <div className="grid grid-cols-5 gap-2">
                                    {LOGO_ANIMATION_OPTIONS.map((option) => (
                                        <button
                                            key={option.value}
                                            onClick={() => updateLoginPage({ logoAnimation: option.value })}
                                            className={cn(
                                                "p-2 rounded-lg border-2 transition-all text-center",
                                                loginPage.logoAnimation === option.value
                                                    ? "border-primary bg-primary/5"
                                                    : "border-muted hover:border-primary/50"
                                            )}
                                        >
                                            <p className="text-xs font-medium">{option.label}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Tagline Toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                    <div className="space-y-0.5">
                        <Label className="text-base font-medium">Show Tagline</Label>
                        <p className="text-sm text-muted-foreground">Display your community tagline</p>
                    </div>
                    <Switch
                        checked={loginPage.showTagline}
                        onCheckedChange={(checked) => updateLoginPage({ showTagline: checked })}
                    />
                </div>

                {/* Welcome Text */}
                <div className="space-y-2">
                    <Label className="text-base font-medium">Welcome Text</Label>
                    <Input
                        value={loginPage.welcomeText || ''}
                        onChange={(e) => updateLoginPage({ welcomeText: e.target.value })}
                        placeholder="Welcome Back"
                    />
                    <p className="text-xs text-muted-foreground">Displayed above the login form</p>
                </div>
            </CardContent>
        </Card>
    );
}
