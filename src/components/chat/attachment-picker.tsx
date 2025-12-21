'use client';

import { useState } from 'react';
import {
    Paperclip,
    Image as ImageIcon,
    FileText,
    Mic,
    Video
} from 'lucide-react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AttachmentPickerProps {
    onSelect: (type: 'image' | 'video' | 'document' | 'audio') => void;
    disabled?: boolean;
}

export function AttachmentPicker({ onSelect, disabled }: AttachmentPickerProps) {
    const [isOpen, setIsOpen] = useState(false);

    const options = [
        { type: 'image', icon: ImageIcon, label: 'Image', color: 'text-purple-500', delay: 0 },
        { type: 'video', icon: Video, label: 'Video', color: 'text-rose-500', delay: 0.05 },
        { type: 'document', icon: FileText, label: 'Document', color: 'text-blue-500', delay: 0.1 },
        { type: 'audio', icon: Mic, label: 'Voice', color: 'text-amber-500', delay: 0.15 },
    ] as const;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0 rounded-full transition-colors"
                >
                    <Paperclip className="h-5 w-5" />
                    <span className="sr-only">Attach file</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-48 p-2 bg-background/80 backdrop-blur-xl border-border/50 shadow-2xl rounded-2xl"
            >
                <div className="grid gap-1">
                    <AnimatePresence>
                        {isOpen && options.map((opt) => (
                            <motion.button
                                key={opt.type}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ delay: opt.delay }}
                                onClick={() => {
                                    onSelect(opt.type);
                                    setIsOpen(false);
                                }}
                                className={cn(
                                    "flex items-center gap-3 w-full px-3 py-2 text-sm font-medium rounded-xl",
                                    "hover:bg-muted/50 transition-colors group",
                                    "focus:outline-none focus:bg-muted"
                                )}
                            >
                                <div className={cn(
                                    "p-1.5 rounded-lg bg-background/50 ring-1 ring-border/50 shadow-sm group-hover:scale-110 transition-transform",
                                    opt.color
                                )}>
                                    <opt.icon className="h-4 w-4" />
                                </div>
                                <span className="text-foreground/80 group-hover:text-foreground">
                                    {opt.label}
                                </span>
                            </motion.button>
                        ))}
                    </AnimatePresence>
                </div>
            </PopoverContent>
        </Popover>
    );
}
