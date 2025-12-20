'use client';

import { useBrand } from '@/context/brand-context';
import { CustomTerminology } from '@/types/branding';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Type,
    Users,
    FileText,
    Users2,
    GraduationCap,
    ShoppingBag,
    RotateCcw,
    Lightbulb,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface TerminologyEditorProps {
    className?: string;
}

const terminologyFields: {
    key: keyof CustomTerminology;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
    suggestions: string[];
}[] = [
        {
            key: 'members',
            label: 'Members',
            icon: Users,
            description: 'What you call the people in your community',
            suggestions: ['Members', 'Tribe', 'Family', 'Crew', 'Squad', 'Community'],
        },
        {
            key: 'posts',
            label: 'Posts',
            icon: FileText,
            description: 'What you call shared content and updates',
            suggestions: ['Posts', 'Stories', 'Updates', 'Shares', 'Thoughts', 'Notes'],
        },
        {
            key: 'community',
            label: 'Community',
            icon: Users2,
            description: 'What you call the main gathering space',
            suggestions: ['Community', 'Hub', 'Space', 'Forum', 'Circle', 'Village'],
        },
        {
            key: 'courses',
            label: 'Courses',
            icon: GraduationCap,
            description: 'What you call your educational content',
            suggestions: ['Academy', 'Courses', 'Learning', 'Classes', 'Workshops', 'Training'],
        },
        {
            key: 'shop',
            label: 'Shop',
            icon: ShoppingBag,
            description: 'What you call your marketplace',
            suggestions: ['Shop', 'Store', 'Marketplace', 'Boutique', 'Market', 'Goods'],
        },
    ];

function TerminologyField({
    field,
    value,
    onChange,
}: {
    field: typeof terminologyFields[0];
    value: string;
    onChange: (value: string) => void;
}) {
    const [showSuggestions, setShowSuggestions] = useState(false);
    const Icon = field.icon;

    return (
        <div className="space-y-3 p-4 rounded-xl border bg-card/50 hover:bg-card transition-colors">
            <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <Label className="font-medium">{field.label}</Label>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => setShowSuggestions(!showSuggestions)}
                        >
                            <Lightbulb className="h-3 w-3 mr-1" />
                            Ideas
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{field.description}</p>
                    <Input
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={field.label}
                        className="h-9"
                    />

                    {/* Suggestions */}
                    {showSuggestions && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {field.suggestions.map((suggestion) => (
                                <Badge
                                    key={suggestion}
                                    variant={value === suggestion ? 'default' : 'outline'}
                                    className="cursor-pointer hover:bg-primary/10 transition-colors"
                                    onClick={() => {
                                        onChange(suggestion);
                                        setShowSuggestions(false);
                                    }}
                                >
                                    {suggestion}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export function TerminologyEditor({ className }: TerminologyEditorProps) {
    const { brand, updateBrand, isDirty, saveBrand, resetToDefault } = useBrand();
    const [isSaving, setIsSaving] = useState(false);

    const terminology = brand.terminology;

    const handleChange = (key: keyof CustomTerminology, value: string) => {
        updateBrand({
            terminology: {
                ...terminology,
                [key]: value,
            },
        });
    };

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
                            Custom Terminology
                        </CardTitle>
                        <CardDescription>
                            Personalize the language used throughout your community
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
            <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                    {terminologyFields.map((field) => (
                        <TerminologyField
                            key={field.key}
                            field={field}
                            value={terminology[field.key]}
                            onChange={(value) => handleChange(field.key, value)}
                        />
                    ))}
                </div>

                {/* Preview */}
                <div className="mt-6 p-4 rounded-xl bg-muted/50 border">
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <Lightbulb className="h-4 w-4" />
                        Preview
                    </h4>
                    <p className="text-sm text-muted-foreground">
                        "Welcome to our <span className="font-medium text-foreground">{terminology.community}</span>!
                        Connect with other <span className="font-medium text-foreground">{terminology.members.toLowerCase()}</span>,
                        share your <span className="font-medium text-foreground">{terminology.posts.toLowerCase()}</span>,
                        browse our <span className="font-medium text-foreground">{terminology.shop}</span>,
                        and learn in the <span className="font-medium text-foreground">{terminology.courses}</span>."
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
