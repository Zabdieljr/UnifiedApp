'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
    DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, Play, Maximize2, Download } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface MediaViewerProps {
    src: string;
    type: 'image' | 'video';
    alt?: string;
    className?: string;
}

export function MediaViewer({ src, type, alt, className }: MediaViewerProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <div className={cn(
                    "relative group cursor-pointer overflow-hidden rounded-xl border bg-muted/20",
                    "hover:ring-2 hover:ring-primary/20 transition-all",
                    className
                )}>
                    {type === 'image' ? (
                        <Image
                            src={src}
                            alt={alt || 'Media content'}
                            fill
                            sizes="(max-width: 768px) 100vw, 300px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-black/5">
                            <video src={src} className="w-full h-full object-cover opacity-80" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                                <div className="h-12 w-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 shadow-lg">
                                    <Play className="h-5 w-5 text-white ml-1" fill="currentColor" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                        <span className="text-white/90 text-xs font-medium truncate max-w-[80%]">{alt}</span>
                        <Maximize2 className="h-4 w-4 text-white/90" />
                    </div>
                </div>
            </DialogTrigger>

            <DialogContent className="max-w-5xl h-[90vh] p-0 bg-zinc-950/95 backdrop-blur-xl border-white/10 overflow-hidden shadow-2xl">
                <DialogHeader className="sr-only">
                    <DialogTitle>Media Viewer</DialogTitle>
                    <DialogDescription>{alt}</DialogDescription>
                </DialogHeader>

                <div className="relative w-full h-full flex items-center justify-center">
                    {/* Toolbar */}
                    <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <p className="text-white/80 font-medium text-sm ml-2">{alt}</p>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 rounded-full" asChild>
                                <a href={src} download target="_blank" rel="noopener noreferrer">
                                    <Download className="h-5 w-5" />
                                </a>
                            </Button>
                            <DialogClose asChild>
                                <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 rounded-full">
                                    <X className="h-5 w-5" />
                                </Button>
                            </DialogClose>
                        </div>
                    </div>

                    {type === 'image' ? (
                        <div className="relative w-full h-full p-8 md:p-12">
                            <Image
                                src={src}
                                alt={alt || ''}
                                fill
                                sizes="100vw"
                                className="object-contain"
                                quality={100}
                            />
                        </div>
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-black">
                            <video
                                src={src}
                                controls
                                autoPlay
                                playsInline
                                className="max-w-full max-h-full"
                            />
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
