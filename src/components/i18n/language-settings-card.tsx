'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle, ChevronRight, Languages, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { LOCALES, LOCALE_NAMES, type Locale, type TranslationMode } from '@/i18n/config';
import { getLanguagePreferencesAction, saveLanguagePreferencesAction } from '@/app/actions/language-actions';

// Shown right after switching, in the NEW language (the page text still has the old one)
const SWITCHED: Record<Locale, string> = { en: 'The app is now in English.', es: 'La app ahora está en español.' };

/** Settings: the member's language and what to do with posts in other languages. */
export function LanguageSettingsCard({ isAdmin }: { isAdmin?: boolean }) {
    const t = useTranslations('language');
    const locale = useLocale() as Locale;
    const router = useRouter();
    const { toast } = useToast();
    const [mode, setMode] = useState<TranslationMode>('button');
    const [saving, setSaving] = useState<'language' | 'mode' | null>(null);

    useEffect(() => {
        let cancelled = false;
        getIdTokenOrThrow()
            .then(token => getLanguagePreferencesAction(token))
            .then(result => { if (!cancelled && result.prefs) setMode(result.prefs.translationMode); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, []);

    const chooseLanguage = async (language: Locale) => {
        if (language === locale) return;
        setSaving('language');
        const result = await saveLanguagePreferencesAction(await getIdTokenOrThrow(), { language }).catch(() => ({ success: false }));
        setSaving(null);
        if (!result.success) {
            toast({ variant: 'destructive', title: t('saveError') });
            return;
        }
        toast({ title: SWITCHED[language] });
        router.refresh();
    };

    const chooseMode = async (value: TranslationMode) => {
        const previous = mode;
        setMode(value);
        setSaving('mode');
        const result = await saveLanguagePreferencesAction(await getIdTokenOrThrow(), { translationMode: value }).catch(() => ({ success: false }));
        setSaving(null);
        if (!result.success) {
            setMode(previous);
            toast({ variant: 'destructive', title: t('saveError') });
            return;
        }
        toast({ title: t('saved'), duration: 1500 });
    };

    const modes: { value: TranslationMode; label: string; hint: string }[] = [
        { value: 'button', label: t('modeButton'), hint: t('modeButtonHint') },
        { value: 'auto', label: t('modeAuto'), hint: t('modeAutoHint') },
        { value: 'off', label: t('modeOff'), hint: t('modeOffHint') },
    ];

    return (
        <Card className="mt-6 border-0 shadow-xl bg-card/50 backdrop-blur" data-testid="language-settings">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500">
                        <Languages className="h-5 w-5 text-white" />
                    </div>
                    {t('title')}
                    {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                </CardTitle>
                <CardDescription>{t('description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <RadioGroup
                    value={locale}
                    onValueChange={(v) => chooseLanguage(v as Locale)}
                    className="grid grid-cols-2 gap-4"
                    aria-label={t('title')}
                >
                    {LOCALES.map(l => (
                        <Label
                            key={l}
                            htmlFor={`lang-${l}`}
                            className={cn(
                                'relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition-all',
                                locale === l ? 'border-primary bg-primary/5' : 'border-muted hover:border-primary/50'
                            )}
                        >
                            <RadioGroupItem value={l} id={`lang-${l}`} className="sr-only" disabled={!!saving} />
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-bold uppercase text-muted-foreground">{l}</span>
                            <span className="font-semibold">{LOCALE_NAMES[l]}</span>
                            {locale === l && <CheckCircle className="ml-auto h-5 w-5 text-primary" />}
                        </Label>
                    ))}
                </RadioGroup>

                <div className="space-y-2">
                    <p className="font-medium">{t('translationsTitle')}</p>
                    <p className="text-sm text-muted-foreground">{t('translationsDescription')}</p>
                    <RadioGroup
                        value={mode}
                        onValueChange={(v) => chooseMode(v as TranslationMode)}
                        className="grid gap-3 sm:grid-cols-3"
                        aria-label={t('translationsTitle')}
                    >
                        {modes.map(m => (
                            <Label
                                key={m.value}
                                htmlFor={`tmode-${m.value}`}
                                className={cn(
                                    'relative cursor-pointer rounded-2xl border-2 p-4 transition-all',
                                    mode === m.value ? 'border-primary bg-primary/5' : 'border-muted hover:border-primary/50'
                                )}
                            >
                                <RadioGroupItem value={m.value} id={`tmode-${m.value}`} className="sr-only" disabled={!!saving} />
                                <span className="block font-semibold">{m.label}</span>
                                <span className="block text-xs text-muted-foreground">{m.hint}</span>
                            </Label>
                        ))}
                    </RadioGroup>
                </div>

                {isAdmin && (
                    <Link href="/admin/translations" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                        {t('reviewLink')} <ChevronRight className="h-4 w-4" />
                    </Link>
                )}
            </CardContent>
        </Card>
    );
}
