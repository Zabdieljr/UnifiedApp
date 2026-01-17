'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Upload, X, Loader2, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import Image from 'next/image';
import { useFirebase } from '@/firebase/provider';

interface ImageUploadProps {
    /** Current image URL (if any) */
    value?: string;
    /** Callback when image is uploaded */
    onChange: (url: string) => void;
    /** Storage path prefix (e.g., 'thumbnails' or 'heroes') */
    storagePath?: string;
    /** Aspect ratio for preview (e.g., '4/3', '16/9', '1/1') */
    aspectRatio?: string;
    /** Placeholder text */
    placeholder?: string;
    /** Max file size in MB */
    maxSizeMB?: number;
    /** Whether upload is disabled */
    disabled?: boolean;
    /** Additional className */
    className?: string;
}

/**
 * Reusable Image Upload Component
 * 
 * Features:
 * - Drag & drop upload
 * - Image preview
 * - Upload to Firebase Storage
 * - Progress indicator
 * - File type & size validation
 */
export function ImageUpload({
    value,
    onChange,
    storagePath = 'images',
    aspectRatio = '4/3',
    placeholder = 'Upload an image',
    maxSizeMB = 5,
    disabled = false,
    className
}: ImageUploadProps) {
    const { user } = useFirebase();
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file || !user) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            setError('Please upload an image file');
            return;
        }

        // Validate file size
        const sizeMB = file.size / (1024 * 1024);
        if (sizeMB > maxSizeMB) {
            setError(`File too large. Maximum ${maxSizeMB}MB allowed.`);
            return;
        }

        setError(null);
        setUploading(true);

        try {
            const timestamp = Date.now();
            const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const fullPath = `library/images/${storagePath}/${timestamp}_${safeFileName}`;
            const storageRef = ref(storage, fullPath);

            await uploadBytes(storageRef, file, {
                contentType: file.type,
                customMetadata: {
                    uploadedBy: user.uid
                }
            });

            const downloadUrl = await getDownloadURL(storageRef);
            onChange(downloadUrl);
        } catch (err: any) {
            console.error('[ImageUpload] Error:', err);
            setError('Failed to upload image');
        } finally {
            setUploading(false);
        }
    }, [user, onChange, storagePath, maxSizeMB]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
        },
        maxFiles: 1,
        multiple: false,
        disabled: disabled || uploading
    });

    const handleRemove = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange('');
    };

    return (
        <div className={className}>
            <div
                {...getRootProps()}
                className={cn(
                    "relative rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden",
                    isDragActive ? "border-primary bg-primary/5" :
                        value ? "border-transparent" :
                            error ? "border-destructive bg-destructive/5" :
                                "border-border hover:border-primary/50 hover:bg-muted/30",
                    disabled && "opacity-50 cursor-not-allowed",
                    `aspect-[${aspectRatio}]`
                )}
                style={{ aspectRatio }}
            >
                <input {...getInputProps()} />

                {/* Image Preview */}
                {value && !uploading && (
                    <>
                        <Image
                            src={value}
                            alt="Preview"
                            fill
                            className="object-cover"
                        />
                        {/* Overlay with remove button */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                className="rounded-full"
                                onClick={handleRemove}
                            >
                                <X className="w-4 h-4 mr-1" />
                                Remove
                            </Button>
                        </div>
                        {/* Success indicator */}
                        <div className="absolute top-2 right-2">
                            <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                                <CheckCircle2 className="w-4 h-4 text-white" />
                            </div>
                        </div>
                    </>
                )}

                {/* Upload State */}
                {uploading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/50 backdrop-blur-sm">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                        <span className="text-sm text-muted-foreground">Uploading...</span>
                    </div>
                )}

                {/* Empty State */}
                {!value && !uploading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                        <div className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors",
                            isDragActive ? "bg-primary/20" : "bg-muted"
                        )}>
                            <ImageIcon className={cn(
                                "w-6 h-6",
                                isDragActive ? "text-primary" : "text-muted-foreground"
                            )} />
                        </div>
                        <p className="font-medium text-sm">
                            {isDragActive ? 'Drop image here' : placeholder}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            PNG, JPG, WebP up to {maxSizeMB}MB
                        </p>
                    </div>
                )}
            </div>

            {/* Error Message */}
            {error && (
                <p className="text-xs text-destructive mt-2">{error}</p>
            )}
        </div>
    );
}
