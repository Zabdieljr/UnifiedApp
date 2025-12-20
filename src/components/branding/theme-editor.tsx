'use client';

import { useState } from 'react';
import { useBrand } from '@/context/brand-context';
import { ColorPalette, BRAND_PRESETS } from '@/types/branding';
import { ThemeMagicWand } from '@/components/branding/theme-magic-wand';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Palette,
    Check,
    RotateCcw,
    Sparkles,
    Eye,
    Sun,
    Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ThemeEditorProps {
    className?: string;
}

// Color input component with preview
function ColorInput({
    label,
    value,
    onChange,
    description,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    description?: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <div className="relative">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-10 w-10 cursor-pointer rounded-lg border-2 border-border overflow-hidden"
                    style={{ padding: 0 }}
                />
            </div>
            <div className="flex-1 min-w-0">
                <Label className="text-sm font-medium">{label}</Label>
                {description && (
                    <p className="text-xs text-muted-foreground truncate">{description}</p>
                )}
            </div>
            <Input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-24 h-8 text-xs font-mono"
                placeholder="#000000"
            />
        </div>
    );
}

// Preset card component
function PresetCard({
    name,
    colors,
    isActive,
    onClick
}: {
    name: string;
    colors: Partial<ColorPalette>;
    isActive: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "group relative overflow-hidden rounded-xl p-1 transition-all duration-300",
                "hover:scale-105 hover:shadow-lg",
                isActive && "ring-2 ring-primary ring-offset-2"
            )}
        >
            <div
                className="h-24 w-full rounded-lg flex flex-col"
                style={{ backgroundColor: colors.background }}
            >
                {/* Simulated UI */}
                <div
                    className="h-4 w-full"
                    style={{ backgroundColor: colors.primary }}
                />
                <div className="flex-1 p-2 space-y-1">
                    <div
                        className="h-2 w-12 rounded"
                        style={{ backgroundColor: colors.foreground, opacity: 0.8 }}
                    />
                    <div
                        className="h-2 w-16 rounded"
                        style={{ backgroundColor: colors.muted }}
                    />
                    <div
                        className="h-3 w-10 rounded"
                        style={{ backgroundColor: colors.secondary }}
                    />
                </div>
            </div>
            <p className="text-xs font-medium mt-2 text-center">{name}</p>
            {isActive && (
                <div className="absolute top-2 right-2">
                    <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                    </div>
                </div>
            )}
        </button>
    );
}

export function ThemeEditor({ className }: ThemeEditorProps) {
    const { brand, updateColors, updateTheme, applyPreset, resetToDefault, isDirty, saveBrand } = useBrand();
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('presets');

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await saveBrand();
        } finally {
            setIsSaving(false);
        }
    };

    const handleMagicWandApply = (colors: Partial<ColorPalette>) => {
        Object.entries(colors).forEach(([key, value]) => {
            if (value) {
                updateColors({ [key]: value });
            }
        });
    };

    const colorGroups = {
        brand: [
            { key: 'primary', label: 'Primary', description: 'Main brand color' },
            { key: 'primaryForeground', label: 'Primary Text', description: 'Text on primary' },
            { key: 'secondary', label: 'Secondary', description: 'Secondary brand color' },
            { key: 'secondaryForeground', label: 'Secondary Text', description: 'Text on secondary' },
            { key: 'accent', label: 'Accent', description: 'Accent highlights' },
            { key: 'accentForeground', label: 'Accent Text', description: 'Text on accent' },
        ],
        ui: [
            { key: 'background', label: 'Background', description: 'Page background' },
            { key: 'foreground', label: 'Foreground', description: 'Main text color' },
            { key: 'card', label: 'Card', description: 'Card background' },
            { key: 'cardForeground', label: 'Card Text', description: 'Card text color' },
            { key: 'muted', label: 'Muted', description: 'Muted backgrounds' },
            { key: 'mutedForeground', label: 'Muted Text', description: 'Muted text' },
            { key: 'border', label: 'Border', description: 'Border color' },
        ],
        status: [
            { key: 'destructive', label: 'Destructive', description: 'Error/danger color' },
            { key: 'destructiveForeground', label: 'Destructive Text', description: 'Text on destructive' },
        ],
    };

    return (
        <Card className={cn("", className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Palette className="h-5 w-5" />
                            Theme Editor
                        </CardTitle>
                        <CardDescription>
                            Customize your community's visual identity
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        {isDirty && (
                            <Badge variant="secondary" className="text-xs">
                                Unsaved changes
                            </Badge>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={resetToDefault}
                        >
                            <RotateCcw className="h-4 w-4 mr-1" />
                            Reset
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleSave}
                            disabled={!isDirty || isSaving}
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="mb-6">
                        <TabsTrigger value="presets" className="gap-2">
                            <Sparkles className="h-4 w-4" />
                            Presets
                        </TabsTrigger>
                        <TabsTrigger value="colors" className="gap-2">
                            <Palette className="h-4 w-4" />
                            Colors
                        </TabsTrigger>
                        <TabsTrigger value="preview" className="gap-2">
                            <Eye className="h-4 w-4" />
                            Preview
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="presets">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Choose a preset theme as a starting point, or use the Magic Wand to generate one from your brand color.
                                </p>
                                <ThemeMagicWand onApply={handleMagicWandApply} />
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {Object.entries(BRAND_PRESETS).map(([key, preset]) => (
                                    <PresetCard
                                        key={key}
                                        name={preset.name || key}
                                        colors={preset.colors || {}}
                                        isActive={brand.theme.name === preset.name}
                                        onClick={() => applyPreset(key)}
                                    />
                                ))}
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="colors">
                        <div className="space-y-8">
                            {/* Mode toggle */}
                            <div className="flex items-center gap-4">
                                <Label>Theme Mode</Label>
                                <div className="flex gap-2">
                                    {(['light', 'dark', 'system'] as const).map((mode) => (
                                        <Button
                                            key={mode}
                                            variant={brand.theme.mode === mode ? 'default' : 'outline'}
                                            size="sm"
                                            onClick={() => updateTheme({ mode })}
                                            className="gap-2"
                                        >
                                            {mode === 'light' && <Sun className="h-4 w-4" />}
                                            {mode === 'dark' && <Moon className="h-4 w-4" />}
                                            {mode === 'system' && '🖥️'}
                                            {mode.charAt(0).toUpperCase() + mode.slice(1)}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            {/* Brand colors */}
                            <div className="space-y-4">
                                <h4 className="font-medium">Brand Colors</h4>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {colorGroups.brand.map(({ key, label, description }) => (
                                        <ColorInput
                                            key={key}
                                            label={label}
                                            description={description}
                                            value={brand.theme.colors[key as keyof ColorPalette]}
                                            onChange={(value) => updateColors({ [key]: value })}
                                        />
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            {/* UI colors */}
                            <div className="space-y-4">
                                <h4 className="font-medium">UI Colors</h4>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {colorGroups.ui.map(({ key, label, description }) => (
                                        <ColorInput
                                            key={key}
                                            label={label}
                                            description={description}
                                            value={brand.theme.colors[key as keyof ColorPalette]}
                                            onChange={(value) => updateColors({ [key]: value })}
                                        />
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            {/* Status colors */}
                            <div className="space-y-4">
                                <h4 className="font-medium">Status Colors</h4>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {colorGroups.status.map(({ key, label, description }) => (
                                        <ColorInput
                                            key={key}
                                            label={label}
                                            description={description}
                                            value={brand.theme.colors[key as keyof ColorPalette]}
                                            onChange={(value) => updateColors({ [key]: value })}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="preview">
                        <div className="space-y-6">
                            <p className="text-sm text-muted-foreground">
                                Preview how your theme looks with common UI elements.
                            </p>

                            {/* Preview card */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Sample Card</CardTitle>
                                    <CardDescription>This is how cards will look</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex gap-2 flex-wrap">
                                        <Button>Primary Button</Button>
                                        <Button variant="secondary">Secondary</Button>
                                        <Button variant="outline">Outline</Button>
                                        <Button variant="destructive">Destructive</Button>
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                        <Badge>Default Badge</Badge>
                                        <Badge variant="secondary">Secondary</Badge>
                                        <Badge variant="outline">Outline</Badge>
                                        <Badge variant="destructive">Destructive</Badge>
                                    </div>
                                    <div className="p-4 rounded-lg bg-muted">
                                        <p className="text-muted-foreground text-sm">
                                            This is muted content with muted foreground text.
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
