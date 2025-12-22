'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Smile, Plus } from 'lucide-react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useState } from 'react';
import { cn } from '@/lib/utils';

// Curated set of minimalist reactions
const REACTIONS = [
    { label: 'Love', emoji: '❤️', color: 'text-rose-500' },
    { label: 'Like', emoji: '👍', color: 'text-emerald-500' },
    { label: 'Haha', emoji: '😂', color: 'text-amber-500' },
    { label: 'Wow', emoji: '😮', color: 'text-purple-500' },
    { label: 'Sad', emoji: '😢', color: 'text-blue-500' },
    { label: 'Angry', emoji: '😠', color: 'text-orange-500' },
];

interface ReactionPickerProps {
    onSelect: (emoji: string) => void;
    children?: React.ReactNode;
    className?: string;
}

export function ReactionPicker({ onSelect, children, className }: ReactionPickerProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                {children || (
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn("h-6 w-6 rounded-full text-muted-foreground hover:text-foreground", className)}
                    >
                        <Smile className="h-4 w-4" />
                    </Button>
                )}
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="center"
                className="w-auto p-1.5 rounded-full border border-border/50 bg-background/80 backdrop-blur-xl shadow-xl flex items-center gap-1"
            >
                <div className="flex items-center gap-1">
                    {REACTIONS.map((reaction, index) => (
                        <motion.button
                            key={reaction.label}
                            whileHover={{ scale: 1.2, y: -2 }}
                            whileTap={{ scale: 0.9 }}
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.03, type: 'spring' }}
                            onClick={() => {
                                onSelect(reaction.emoji);
                                setIsOpen(false);
                            }}
                            className={cn(
                                "h-8 w-8 flex items-center justify-center text-lg rounded-full hover:bg-muted/50 transition-colors relative group",
                                // reaction.color // Optional: Apply color on hover vs always
                            )}
                            title={reaction.label}
                        >
                            {reaction.emoji}
                        </motion.button>
                    ))}
                    <div className="w-px h-6 bg-border mx-1" />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full hover:bg-muted/50"
                        title="More"
                    >
                        <Plus className="h-4 w-4 text-muted-foreground" />
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
