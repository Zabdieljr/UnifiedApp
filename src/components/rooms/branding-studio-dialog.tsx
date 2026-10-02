'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { Loader2, ImagePlus, X, Check, Radio, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { RoomBranding, BRANDING_ACCENT_PRESETS, isHexColor } from '@/types/rooms';

interface BrandingStudioDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    roomId: string;
    userId: string;
    branding?: RoomBranding;
    onSave: (branding: RoomBranding, saveAsIdentity: boolean) => Promise<void>;
    onClear: () => Promise<void>;
}

export function BrandingStudioDialog({ open, onOpenChange, roomId, userId, branding, onSave, onClear }: BrandingStudioDialogProps) {
    const t = useTranslations('room.tools');
    const tc = useTranslations('common');
    const { toast } = useToast();
    const [accent, setAccent] = useState(branding?.accentColor || BRANDING_ACCENT_PRESETS[0]);
    const [logoUrl, setLogoUrl] = useState(branding?.logoUrl || '');
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveAsIdentity, setSaveAsIdentity] = useState(false);

    // Sync form when (re)opened
    useEffect(() => {
        if (open) {
            setAccent(branding?.accentColor || BRANDING_ACCENT_PRESETS[0]);
            setLogoUrl(branding?.logoUrl || '');
            setSaveAsIdentity(false);
        }
    }, [open, branding?.accentColor, branding?.logoUrl]);

    const handleLogo = async (file: File) => {
        if (!file.type.startsWith('image/')) return;
        setUploading(true);
        try {
            const safe = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const storageRef = ref(storage, `rooms/${roomId}/branding/${Date.now()}_${safe}`);
            await uploadBytes(storageRef, file, { contentType: file.type, customMetadata: { uploadedBy: userId } });
            setLogoUrl(await getDownloadURL(storageRef));
        } catch (e) {
            console.error('[BrandingStudio] logo upload failed', e);
            toast({ title: t('logoFailed'), variant: 'destructive' });
        } finally {
            setUploading(false);
        }
    };

    const handleSave = async () => {
        if (!isHexColor(accent)) {
            toast({ title: t('validColor'), variant: 'destructive' });
            return;
        }
        setSaving(true);
        try {
            await onSave({ accentColor: accent, logoUrl: logoUrl || undefined }, saveAsIdentity);
            onOpenChange(false);
        } catch {
            setSaving(false);
        }
    };

    const handleClear = async () => {
        setSaving(true);
        try {
            await onClear();
            onOpenChange(false);
        } catch {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('brandingTitle')}</DialogTitle>
                    <DialogDescription>{t('brandingBody')}</DialogDescription>
                </DialogHeader>

                {/* Live preview */}
                <div className="rounded-xl border p-4 flex items-center gap-3" style={{ background: `${accent}0d` }}>
                    <div
                        className="h-12 w-12 rounded-full overflow-hidden flex items-center justify-center text-white shrink-0"
                        style={{ background: accent, boxShadow: `0 0 0 3px ${accent}` }}
                    >
                        {logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={logoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                            <Crown className="h-5 w-5" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: `${accent}22`, color: accent }}>
                                <Radio className="h-3 w-3" /> Live
                            </span>
                        </div>
                        <p className="text-sm font-semibold mt-1">{t('yourStudio')}</p>
                    </div>
                </div>

                <div className="space-y-4 py-1">
                    {/* Accent */}
                    <div className="space-y-2">
                        <Label className="text-xs">{t('accent')}</Label>
                        <div className="flex flex-wrap items-center gap-2">
                            {BRANDING_ACCENT_PRESETS.map(c => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setAccent(c)}
                                    className={cn('h-8 w-8 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110', accent.toLowerCase() === c.toLowerCase() ? 'border-foreground' : 'border-transparent')}
                                    style={{ background: c }}
                                    aria-label={c}
                                >
                                    {accent.toLowerCase() === c.toLowerCase() && <Check className="h-4 w-4 text-white" />}
                                </button>
                            ))}
                            {/* Custom */}
                            <label className="h-8 w-8 rounded-full border-2 border-dashed border-muted-foreground/40 flex items-center justify-center cursor-pointer overflow-hidden" style={{ background: accent }}>
                                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="opacity-0 w-0 h-0" />
                                <ImagePlus className="h-3.5 w-3.5 text-white/80" />
                            </label>
                            <Input value={accent} onChange={(e) => setAccent(e.target.value)} className="h-8 w-24 text-xs font-mono" />
                        </div>
                    </div>

                    {/* Logo */}
                    <div className="space-y-2">
                        <Label className="text-xs">{t('logo')}</Label>
                        <div className="flex items-center gap-2">
                            {logoUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={logoUrl} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                            )}
                            <Button type="button" variant="outline" size="sm" className="gap-2" disabled={uploading} asChild>
                                <label className="cursor-pointer">
                                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                                    {logoUrl ? t('replace') : t('upload')}
                                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleLogo(f); }} />
                                </label>
                            </Button>
                            {logoUrl && (
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setLogoUrl('')}>
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Save as reusable identity */}
                <label className="flex items-start gap-2 rounded-lg border p-3 cursor-pointer">
                    <Checkbox checked={saveAsIdentity} onCheckedChange={(v) => setSaveAsIdentity(v === true)} className="mt-0.5" />
                    <span className="text-sm">
                        <span className="font-medium">{t('saveIdentity')}</span>
                        <span className="block text-xs text-muted-foreground">{t('saveIdentityHint')}</span>
                    </span>
                </label>

                <DialogFooter className="gap-2 sm:justify-between">
                    <Button variant="ghost" onClick={handleClear} disabled={saving} className="text-muted-foreground">
                        {t('resetBranding')}
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>{tc('cancel')}</Button>
                        <Button onClick={handleSave} disabled={saving || uploading}>
                            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            {t('applyBranding')}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
