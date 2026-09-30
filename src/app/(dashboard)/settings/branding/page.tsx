'use client';

import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { useBrand } from '@/context/brand-context';
import { ThemeEditor } from '@/components/branding/theme-editor';
import { LogoUploader } from '@/components/branding/logo-uploader';
import { TerminologyEditor } from '@/components/branding/terminology-editor';
import { TypographyEditor } from '@/components/branding/typography-editor';
import { IdentityEditor } from '@/components/branding/identity-editor';
import { LoginPageEditor } from '@/components/branding/login-page-editor';
import { ModulesEditor } from '@/components/branding/modules-editor';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
    Palette,
    Sparkles,
    ArrowLeft,
    Save,
    Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

function BrandingPageContent() {
    const { brand, isLoading, error, isDirty, saveBrand } = useBrand();
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleSaveAll = async () => {
        setIsSaving(true);
        try {
            await saveBrand();
            toast({
                title: '✨ Brand saved!',
                description: 'Your branding changes have been applied.',
            });
        } catch (err) {
            toast({
                variant: 'destructive',
                title: 'Save failed',
                description: 'Could not save your branding changes.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="space-y-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-96" />
                </div>
                <Skeleton className="h-[400px] w-full" />
                <Skeleton className="h-[200px] w-full" />
                <Skeleton className="h-[300px] w-full" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <p className="text-destructive">{error}</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/settings">Back to Settings</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Hero Header */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 p-8 text-white">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                </div>

                <div className="relative">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" asChild>
                                <Link href="/settings">
                                    <ArrowLeft className="h-5 w-5" />
                                </Link>
                            </Button>
                            <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                <Palette className="h-6 w-6" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold">Brand Studio</h1>
                                <p className="text-white/80">
                                    Create a unique visual identity for your community
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {isDirty && (
                                <Badge className="bg-white/20 text-white border-white/30">
                                    Unsaved changes
                                </Badge>
                            )}
                            <Button
                                onClick={handleSaveAll}
                                disabled={!isDirty || isSaving}
                                className="bg-white text-purple-700 hover:bg-white/90"
                            >
                                {isSaving ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Save className="h-4 w-4 mr-2" />
                                )}
                                Save All Changes
                            </Button>
                        </div>
                    </div>

                    {/* Feature highlights */}
                    <div className="flex flex-wrap gap-3 mt-6">
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <Sparkles className="h-4 w-4" />
                            <span className="text-sm">Theme Presets</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <Palette className="h-4 w-4" />
                            <span className="text-sm">Custom Colors</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <span className="text-sm">🖼️ Logo Upload</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <span className="text-sm">✍️ Custom Labels</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content sections */}
            <div className="grid gap-8 lg:grid-cols-[1fr,300px]">
                <div className="space-y-8">
                    {/* Identity Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-foreground/80">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs text-primary">1</span>
                            Brand Identity
                        </div>
                        <IdentityEditor />
                        <LogoUploader />
                    </div>

                    {/* Visual Style Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-foreground/80">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs text-primary">2</span>
                            Visual Style
                        </div>
                        <ThemeEditor />
                        <TypographyEditor />
                    </div>

                    {/* Terminology Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-foreground/80">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs text-primary">3</span>
                            Language
                        </div>
                        <TerminologyEditor />
                    </div>

                    {/* Login Page Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-foreground/80">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs text-primary">4</span>
                            Login Page
                        </div>
                        <LoginPageEditor />
                    </div>

                    {/* Industry Packs Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-foreground/80">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs text-primary">5</span>
                            Industry Packs
                        </div>
                        <ModulesEditor />
                    </div>
                </div>

                {/* Sidebar / Quick Nav (Optional, for now just empty or could hold helper tips) */}
                <div className="hidden lg:block space-y-6">
                    <div className="sticky top-6">
                        <div className="rounded-xl border bg-card p-6 space-y-4">
                            <h3 className="font-semibold">Quick Tips</h3>
                            <ul className="space-y-3 text-sm text-muted-foreground">
                                <li className="flex gap-2">
                                    <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                                    Use the Magic Wand in Theme Editor to auto-generate colors from your primary brand color.
                                </li>
                                <li className="flex gap-2">
                                    <Palette className="h-4 w-4 shrink-0 text-violet-500" />
                                    Check both Light and Dark modes to ensure your colors work everywhere.
                                </li>
                                <li className="flex gap-2">
                                    <Loader2 className="h-4 w-4 shrink-0 text-blue-500" />
                                    Don't forget to save your changes!
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Floating save button (visible when scrolling) */}
            {isDirty && (
                <div className="fixed bottom-6 right-6 z-50">
                    <Button
                        onClick={handleSaveAll}
                        disabled={isSaving}
                        size="lg"
                        className="shadow-lg"
                    >
                        {isSaving ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4 mr-2" />
                        )}
                        Save Changes
                    </Button>
                </div>
            )}
        </div>
    );
}

export default function BrandingPage() {
    return (
        <RoleBasedGuard feature="Branding" requiredPermission="view">
            <BrandingPageContent />
        </RoleBasedGuard>
    );
}
