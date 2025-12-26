'use client';

import { useBrand } from '@/context/brand-context';
import { FONT_OPTIONS, BORDER_RADIUS_OPTIONS } from '@/types/branding';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Type, Check, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface TypographyEditorProps {
    className?: string;
}

export function TypographyEditor({ className }: TypographyEditorProps) {
    const { brand, updateTypography, updateShape, resetToDefault, isDirty, saveBrand } = useBrand();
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
                            <Type className="h-5 w-5" />
                            Typography & Shapes
                        </CardTitle>
                        <CardDescription>
                            Customize fonts and UI element shapes
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        {isDirty && (
                            <Badge variant="secondary" className="text-xs">
                                Unsaved changes
                            </Badge>
                        )}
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
            <CardContent className="space-y-8">
                {/* Font Selection */}
                <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Font Family</Label>
                            <Select
                                value={brand.theme.typography.fontFamily}
                                onValueChange={(value) => updateTypography({ fontFamily: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a font" />
                                </SelectTrigger>
                                <SelectContent>
                                    {FONT_OPTIONS.map((font) => (
                                        <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                                            {font.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">Applies to headings and body text</p>
                        </div>

                        <div className="space-y-2">
                            <Label>Base Font Size ({brand.theme.typography.baseFontSize}px)</Label>
                            <div className="flex items-center gap-4">
                                <Slider
                                    value={[brand.theme.typography.baseFontSize]}
                                    min={12}
                                    max={20}
                                    step={1}
                                    onValueChange={([val]) => updateTypography({ baseFontSize: val })}
                                    className="flex-1"
                                />
                                <span className="w-8 text-sm text-right">{brand.theme.typography.baseFontSize}</span>
                            </div>
                        </div>
                    </div>

                    {/* Preview */}
                    <div className="p-6 rounded-xl border bg-card text-card-foreground shadow-sm" style={{
                        fontFamily: brand.theme.typography.fontFamily,
                    }}>
                        <h3 className="text-2xl font-bold mb-2">Typography Preview</h3>
                        <p className="text-lg mb-4 text-muted-foreground">The quick brown fox jumps over the lazy dog.</p>
                        <p className="text-sm leading-relaxed opactiy-80">
                            This is how your body text will look. Good typography makes your community content readable and engaging.
                            Choose a font that matches your brand's personality, whether it's modern, classic, or playful.
                        </p>
                    </div>
                </div>

                <div className="h-px bg-border my-6" />

                {/* Shape Selection */}
                <div className="space-y-4">
                    <h4 className="font-medium text-sm">Corner Radius</h4>
                    <div className="flex flex-wrap gap-3">
                        {BORDER_RADIUS_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => updateShape({ borderRadius: option.value as any })}
                                className={cn(
                                    "flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all hover:border-primary/50",
                                    brand.theme.shape.borderRadius === option.value
                                        ? "border-primary bg-primary/5"
                                        : "border-transparent bg-muted"
                                )}
                            >
                                <div
                                    className="w-12 h-12 border-2 border-foreground/20 bg-background"
                                    style={{ borderRadius: option.css }}
                                />
                                <span className="text-xs font-medium">{option.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
