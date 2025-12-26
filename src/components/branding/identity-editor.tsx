'use client';

import { useBrand } from '@/context/brand-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Text, LayoutTemplate } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface IdentityEditorProps {
    className?: string;
}

export function IdentityEditor({ className }: IdentityEditorProps) {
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
                            <LayoutTemplate className="h-5 w-5" />
                            Brand Identity
                        </CardTitle>
                        <CardDescription>
                            Set your community's name and core info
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
            <CardContent className="space-y-6">
                <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="community-name">Community Name</Label>
                            <div className="relative">
                                <Text className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="community-name"
                                    value={brand.identity.name}
                                    onChange={(e) => updateBrand({
                                        identity: { ...brand.identity, name: e.target.value }
                                    })}
                                    className="pl-9"
                                    placeholder="My Community"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">Appears in page titles and navigation</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="tagline">Tagline</Label>
                            <Input
                                id="tagline"
                                value={brand.identity.tagline || ''}
                                onChange={(e) => updateBrand({
                                    identity: { ...brand.identity, tagline: e.target.value }
                                })}
                                placeholder="Connect, share, and grow together"
                            />
                            <p className="text-xs text-muted-foreground">A short description of your community</p>
                        </div>
                    </div>

                    {/* Simple Header Preview */}
                    <div className="rounded-xl border bg-card overflow-hidden">
                        <div className="bg-muted px-4 py-2 border-b flex items-center gap-1.5">
                            <div className="h-2.5 w-2.5 rounded-full bg-red-400/20" />
                            <div className="h-2.5 w-2.5 rounded-full bg-amber-400/20" />
                            <div className="h-2.5 w-2.5 rounded-full bg-green-400/20" />
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex items-center gap-3 border-b pb-4">
                                <div className="h-8 w-8 rounded bg-primary/20 shrink-0" />
                                <div>
                                    <h4 className="font-bold leading-none">{brand.identity.name || 'Community Name'}</h4>
                                    {brand.identity.tagline && (
                                        <p className="text-xs text-muted-foreground mt-1">{brand.identity.tagline}</p>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div className="h-2 w-3/4 bg-muted rounded" />
                                <div className="h-2 w-1/2 bg-muted rounded" />
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
