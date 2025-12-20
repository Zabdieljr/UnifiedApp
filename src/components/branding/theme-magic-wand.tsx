'use client';

import { useState } from 'react';
import { useBrand } from '@/context/brand-context';
import { ColorPalette } from '@/types/branding';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Wand2,
    Sparkles,
    Palette,
    RefreshCw,
    Check
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface ThemeMagicWandProps {
    onApply: (colors: Partial<ColorPalette>) => void;
}

// Convert hex to HSL
function hexToHsl(hex: string): { h: number; s: number; l: number } {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }

    return { h: h * 360, s: s * 100, l: l * 100 };
}

// Convert HSL to hex
function hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

// Generate a complete color palette from a single color
function generatePaletteFromColor(baseColor: string, isDark: boolean = false): Partial<ColorPalette> {
    const { h, s, l } = hexToHsl(baseColor);

    if (isDark) {
        return {
            primary: baseColor,
            primaryForeground: '#FFFFFF',
            secondary: hslToHex(h, Math.max(s - 20, 10), 15),
            secondaryForeground: hslToHex(h, Math.min(s + 10, 100), 90),
            accent: hslToHex((h + 30) % 360, s, l),
            accentForeground: '#FFFFFF',
            background: hslToHex(h, Math.max(s - 30, 5), 8),
            foreground: '#F8FAFC',
            muted: hslToHex(h, Math.max(s - 25, 10), 15),
            mutedForeground: hslToHex(h, Math.max(s - 20, 20), 60),
            card: hslToHex(h, Math.max(s - 25, 10), 12),
            cardForeground: '#F8FAFC',
            border: hslToHex(h, Math.max(s - 20, 15), 20),
            destructive: '#EF4444',
            destructiveForeground: '#FFFFFF',
        };
    }

    return {
        primary: baseColor,
        primaryForeground: '#FFFFFF',
        secondary: hslToHex(h, Math.min(s + 10, 40), 95),
        secondaryForeground: hslToHex(h, s, 20),
        accent: hslToHex((h + 30) % 360, s, l),
        accentForeground: hslToHex(h, s, 15),
        background: hslToHex(h, Math.min(s, 20), 98),
        foreground: hslToHex(h, Math.max(s - 20, 10), 10),
        muted: hslToHex(h, Math.min(s, 30), 93),
        mutedForeground: hslToHex(h, Math.max(s - 15, 15), 45),
        card: '#FFFFFF',
        cardForeground: hslToHex(h, Math.max(s - 20, 10), 10),
        border: hslToHex(h, Math.min(s, 25), 88),
        destructive: '#EF4444',
        destructiveForeground: '#FFFFFF',
    };
}

// Preview swatch component
function ColorSwatch({ color, label }: { color: string; label: string }) {
    return (
        <div className="flex items-center gap-2">
            <div
                className="h-6 w-6 rounded-md border shadow-sm"
                style={{ backgroundColor: color }}
            />
            <span className="text-xs text-muted-foreground">{label}</span>
        </div>
    );
}

export function ThemeMagicWand({ onApply }: ThemeMagicWandProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [baseColor, setBaseColor] = useState('#8B5CF6');
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [generatedPalette, setGeneratedPalette] = useState<Partial<ColorPalette> | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const handleGenerate = () => {
        setIsGenerating(true);

        // Simulate AI thinking with a small delay for effect
        setTimeout(() => {
            const palette = generatePaletteFromColor(baseColor, isDarkMode);
            setGeneratedPalette(palette);
            setIsGenerating(false);
        }, 800);
    };

    const handleApply = () => {
        if (generatedPalette) {
            onApply(generatedPalette);
            setShowSuccess(true);
            setTimeout(() => {
                setShowSuccess(false);
                setIsOpen(false);
                setGeneratedPalette(null);
            }, 1200);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    className="gap-2 bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-violet-500/30 hover:border-violet-500/50"
                >
                    <Wand2 className="h-4 w-4 text-violet-500" />
                    Magic Wand
                    <Sparkles className="h-3 w-3 text-pink-500" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
                            <Wand2 className="h-4 w-4 text-white" />
                        </div>
                        Theme Magic Wand
                    </DialogTitle>
                    <DialogDescription>
                        Generate a complete color palette from a single brand color
                    </DialogDescription>
                </DialogHeader>

                <AnimatePresence mode="wait">
                    {showSuccess ? (
                        <motion.div
                            key="success"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="py-12 flex flex-col items-center justify-center"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 200 }}
                                className="h-16 w-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mb-4"
                            >
                                <Check className="h-8 w-8 text-white" />
                            </motion.div>
                            <p className="text-lg font-semibold">Theme Applied! ✨</p>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="space-y-6 py-4"
                        >
                            {/* Color picker */}
                            <div className="space-y-3">
                                <Label>Your Brand Color</Label>
                                <div className="flex gap-3">
                                    <div className="relative">
                                        <input
                                            type="color"
                                            value={baseColor}
                                            onChange={(e) => {
                                                setBaseColor(e.target.value);
                                                setGeneratedPalette(null);
                                            }}
                                            className="h-12 w-12 cursor-pointer rounded-xl border-2 border-border overflow-hidden"
                                            style={{ padding: 0 }}
                                        />
                                    </div>
                                    <Input
                                        value={baseColor}
                                        onChange={(e) => {
                                            setBaseColor(e.target.value);
                                            setGeneratedPalette(null);
                                        }}
                                        placeholder="#8B5CF6"
                                        className="flex-1 font-mono"
                                    />
                                </div>
                            </div>

                            {/* Mode toggle */}
                            <div className="flex gap-2">
                                <Button
                                    variant={!isDarkMode ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => {
                                        setIsDarkMode(false);
                                        setGeneratedPalette(null);
                                    }}
                                    className="flex-1"
                                >
                                    ☀️ Light Mode
                                </Button>
                                <Button
                                    variant={isDarkMode ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => {
                                        setIsDarkMode(true);
                                        setGeneratedPalette(null);
                                    }}
                                    className="flex-1"
                                >
                                    🌙 Dark Mode
                                </Button>
                            </div>

                            {/* Generate button */}
                            <Button
                                onClick={handleGenerate}
                                disabled={isGenerating}
                                className="w-full bg-gradient-to-r from-violet-500 to-pink-500 hover:from-violet-600 hover:to-pink-600"
                            >
                                {isGenerating ? (
                                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Sparkles className="h-4 w-4 mr-2" />
                                )}
                                {isGenerating ? 'Generating Magic...' : 'Generate Palette'}
                            </Button>

                            {/* Generated palette preview */}
                            {generatedPalette && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="space-y-3"
                                >
                                    <Label className="flex items-center gap-2">
                                        <Palette className="h-4 w-4" />
                                        Generated Palette
                                    </Label>

                                    {/* Visual preview */}
                                    <div
                                        className="rounded-xl overflow-hidden border"
                                        style={{ backgroundColor: generatedPalette.background }}
                                    >
                                        <div
                                            className="h-8 w-full"
                                            style={{ backgroundColor: generatedPalette.primary }}
                                        />
                                        <div className="p-4 space-y-2">
                                            <div
                                                className="h-3 w-24 rounded"
                                                style={{ backgroundColor: generatedPalette.foreground }}
                                            />
                                            <div
                                                className="h-2 w-32 rounded"
                                                style={{ backgroundColor: generatedPalette.mutedForeground }}
                                            />
                                            <div className="flex gap-2 mt-3">
                                                <div
                                                    className="h-8 w-16 rounded"
                                                    style={{ backgroundColor: generatedPalette.secondary }}
                                                />
                                                <div
                                                    className="h-8 w-16 rounded"
                                                    style={{ backgroundColor: generatedPalette.accent }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Color swatches */}
                                    <div className="grid grid-cols-3 gap-2">
                                        <ColorSwatch color={generatedPalette.primary || ''} label="Primary" />
                                        <ColorSwatch color={generatedPalette.secondary || ''} label="Secondary" />
                                        <ColorSwatch color={generatedPalette.accent || ''} label="Accent" />
                                        <ColorSwatch color={generatedPalette.background || ''} label="Background" />
                                        <ColorSwatch color={generatedPalette.foreground || ''} label="Foreground" />
                                        <ColorSwatch color={generatedPalette.muted || ''} label="Muted" />
                                    </div>
                                </motion.div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {!showSuccess && generatedPalette && (
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setGeneratedPalette(null)}>
                            Regenerate
                        </Button>
                        <Button
                            onClick={handleApply}
                            className="bg-gradient-to-r from-violet-500 to-pink-500 hover:from-violet-600 hover:to-pink-600"
                        >
                            <Check className="h-4 w-4 mr-2" />
                            Apply Theme
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
