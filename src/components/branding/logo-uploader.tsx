'use client';

import { useState, useRef, useCallback } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useFirebase } from '@/firebase';
import { useBrand } from '@/context/brand-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
    Upload,
    X,
    Image as ImageIcon,
    Loader2,
    Check,
    Sun,
    Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface LogoUploaderProps {
    className?: string;
}

function LogoUploadZone({
    label,
    description,
    currentUrl,
    onUpload,
    onRemove,
    variant = 'light',
}: {
    label: string;
    description: string;
    currentUrl?: string;
    onUpload: (url: string) => void;
    onRemove: () => void;
    variant?: 'light' | 'dark';
}) {
    const { firebaseApp } = useFirebase();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const { toast } = useToast();

    const handleFile = useCallback(async (file: File) => {
        if (!file.type.startsWith('image/')) {
            toast({
                variant: 'destructive',
                title: 'Invalid file type',
                description: 'Please upload an image file (PNG, JPG, SVG)',
            });
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            toast({
                variant: 'destructive',
                title: 'File too large',
                description: 'Please upload an image smaller than 2MB',
            });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const { getStorage } = await import('firebase/storage');
            const storage = getStorage(firebaseApp);
            const fileName = `brand/logo-${variant}-${Date.now()}.${file.name.split('.').pop()}`;
            const storageRef = ref(storage, fileName);

            const uploadTask = uploadBytesResumable(storageRef, file);

            uploadTask.on(
                'state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    setUploadProgress(progress);
                },
                (error) => {
                    console.error('Upload error:', error);
                    toast({
                        variant: 'destructive',
                        title: 'Upload failed',
                        description: 'Failed to upload logo. Please try again.',
                    });
                    setIsUploading(false);
                },
                async () => {
                    const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
                    onUpload(downloadUrl);
                    setIsUploading(false);
                    setUploadProgress(0);
                    toast({
                        title: 'Logo uploaded',
                        description: 'Your logo has been uploaded successfully.',
                    });
                }
            );
        } catch (error) {
            console.error('Upload error:', error);
            toast({
                variant: 'destructive',
                title: 'Upload failed',
                description: 'An error occurred while uploading.',
            });
            setIsUploading(false);
        }
    }, [firebaseApp, onUpload, toast, variant]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const file = e.dataTransfer.files[0];
        if (file) {
            handleFile(file);
        }
    }, [handleFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFile(file);
        }
    }, [handleFile]);

    const bgClass = variant === 'dark'
        ? 'bg-neutral-900 border-neutral-700'
        : 'bg-neutral-100 border-neutral-300';

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div>
                    <label className="text-sm font-medium flex items-center gap-2">
                        {variant === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                        {label}
                    </label>
                    <p className="text-xs text-muted-foreground">{description}</p>
                </div>
                {currentUrl && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onRemove}
                        className="text-destructive hover:text-destructive"
                    >
                        <X className="h-4 w-4 mr-1" />
                        Remove
                    </Button>
                )}
            </div>

            <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => inputRef.current?.click()}
                className={cn(
                    "relative rounded-xl border-2 border-dashed cursor-pointer transition-all duration-300",
                    bgClass,
                    isDragging && "border-primary scale-[1.02]",
                    currentUrl ? "h-24" : "h-32",
                    "flex items-center justify-center overflow-hidden"
                )}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleChange}
                    className="hidden"
                />

                {isUploading ? (
                    <div className="flex flex-col items-center gap-2 p-4 w-full">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <Progress value={uploadProgress} className="w-full max-w-xs h-2" />
                        <span className="text-xs text-muted-foreground">
                            Uploading... {Math.round(uploadProgress)}%
                        </span>
                    </div>
                ) : currentUrl ? (
                    <div className="relative w-full h-full flex items-center justify-center p-4">
                        <Image
                            src={currentUrl}
                            alt="Logo"
                            fill
                            className="object-contain p-4"
                        />
                        <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                            <Upload className="h-6 w-6 text-white" />
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 p-4">
                        <div className={cn(
                            "h-12 w-12 rounded-full flex items-center justify-center",
                            variant === 'dark' ? 'bg-neutral-800' : 'bg-white'
                        )}>
                            <ImageIcon className={cn(
                                "h-6 w-6",
                                variant === 'dark' ? 'text-neutral-400' : 'text-neutral-500'
                            )} />
                        </div>
                        <div className="text-center">
                            <p className={cn(
                                "text-sm font-medium",
                                variant === 'dark' ? 'text-neutral-300' : 'text-neutral-700'
                            )}>
                                Drop your logo here
                            </p>
                            <p className={cn(
                                "text-xs",
                                variant === 'dark' ? 'text-neutral-500' : 'text-neutral-500'
                            )}>
                                PNG, JPG, SVG up to 2MB
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export function LogoUploader({ className }: LogoUploaderProps) {
    const { brand, updateBrand, isDirty, saveBrand } = useBrand();
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await saveBrand();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card className={cn("", className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <ImageIcon className="h-5 w-5" />
                            Logo & Brand Assets
                        </CardTitle>
                        <CardDescription>
                            Upload your community's logo for light and dark modes
                        </CardDescription>
                    </div>
                    {isDirty && (
                        <Button
                            size="sm"
                            onClick={handleSave}
                            disabled={isSaving}
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid gap-6 sm:grid-cols-2">
                    <LogoUploadZone
                        label="Light Mode Logo"
                        description="Used on light backgrounds"
                        variant="light"
                        currentUrl={brand.identity.logoUrl}
                        onUpload={(url) => updateBrand({
                            identity: { ...brand.identity, logoUrl: url }
                        })}
                        onRemove={() => updateBrand({
                            identity: { ...brand.identity, logoUrl: undefined }
                        })}
                    />
                    <LogoUploadZone
                        label="Dark Mode Logo"
                        description="Used on dark backgrounds"
                        variant="dark"
                        currentUrl={brand.identity.logoDarkUrl}
                        onUpload={(url) => updateBrand({
                            identity: { ...brand.identity, logoDarkUrl: url }
                        })}
                        onRemove={() => updateBrand({
                            identity: { ...brand.identity, logoDarkUrl: undefined }
                        })}
                    />
                </div>
            </CardContent>
        </Card>
    );
}
