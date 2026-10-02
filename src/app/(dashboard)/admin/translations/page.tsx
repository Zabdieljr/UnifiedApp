'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Languages, Loader2, RotateCcw, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import {
    getTranslationReviewAction,
    saveTranslationCorrectionAction,
    type TranslationRow,
} from '@/app/actions/language-actions';

// Owner review of the AI-drafted Spanish: every English line next to its Spanish. A correction
// is saved to Firestore and shows in the app within about a minute (no deploy needed).

function Row({ row, onSaved }: { row: TranslationRow; onSaved: (key: string, correction: string | null) => void }) {
    const { toast } = useToast();
    const current = row.correction ?? row.spanish;
    const [text, setText] = useState(current);
    const [saving, setSaving] = useState(false);
    const dirty = text.trim() !== current.trim();

    const save = async (value: string | null) => {
        setSaving(true);
        const result = await saveTranslationCorrectionAction(await getIdTokenOrThrow(), row.key, value).catch(() => ({ success: false, error: undefined }));
        setSaving(false);
        if (!result.success) {
            toast({ variant: 'destructive', title: 'Could not save', description: result.error });
            return;
        }
        onSaved(row.key, value);
        if (value === null) setText(row.spanish);
        toast({ title: value === null ? 'Back to the original Spanish' : 'Saved. Live within a minute.', duration: 2000 });
    };

    return (
        <li className="grid gap-2 py-3 md:grid-cols-2 md:gap-4" data-testid="translation-row">
            <div className="min-w-0">
                <p className="text-sm">{row.english}</p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{row.key}</p>
            </div>
            <div className="min-w-0 space-y-1.5">
                <Textarea value={text} onChange={e => setText(e.target.value)} rows={Math.min(4, Math.ceil(text.length / 60) || 1)} className="min-h-0 resize-y text-sm" aria-label={`Spanish for: ${row.english}`} />
                <div className="flex flex-wrap items-center gap-2">
                    {row.correction !== null && <Badge variant="secondary">Corrected</Badge>}
                    {dirty && (
                        <Button size="sm" className="h-7 gap-1" onClick={() => save(text)} disabled={saving || !text.trim()}>
                            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save
                        </Button>
                    )}
                    {row.correction !== null && !dirty && (
                        <Button size="sm" variant="ghost" className="h-7 gap-1" onClick={() => save(null)} disabled={saving}>
                            <RotateCcw className="h-3.5 w-3.5" /> Undo correction
                        </Button>
                    )}
                </div>
            </div>
        </li>
    );
}

function TranslationReview() {
    const { toast } = useToast();
    const [rows, setRows] = useState<TranslationRow[] | null>(null);
    const [query, setQuery] = useState('');

    const load = useCallback(async () => {
        const result = await getTranslationReviewAction(await getIdTokenOrThrow()).catch(() => ({ error: 'Could not load translations', rows: undefined }));
        if (result.error) toast({ variant: 'destructive', title: result.error });
        setRows(result.rows ?? []);
    }, [toast]);

    useEffect(() => {
        const timer = setTimeout(load, 0);
        return () => clearTimeout(timer);
    }, [load]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!rows) return [];
        if (!q) return rows;
        return rows.filter(r => [r.english, r.spanish, r.correction ?? '', r.key].some(v => v.toLowerCase().includes(q)));
    }, [rows, query]);

    const onSaved = (key: string, correction: string | null) =>
        setRows(list => list?.map(r => (r.key === key ? { ...r, correction } : r)) ?? null);

    const corrected = rows?.filter(r => r.correction !== null).length ?? 0;

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 p-3 text-white"><Languages className="h-6 w-6" /></div>
                <div>
                    <h1 className="text-2xl font-bold">Spanish translations</h1>
                    <p className="text-sm text-muted-foreground">Every English line and its Spanish. Fix anything that doesn&apos;t sound right; it goes live in about a minute.</p>
                </div>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <CardTitle className="text-lg">English → Español</CardTitle>
                            <CardDescription>
                                {rows ? `${rows.length} lines · ${corrected} corrected` : 'Loading…'}
                            </CardDescription>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search a word…" className="pl-8" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {!rows ? (
                        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
                    ) : (
                        <ul className="divide-y">
                            {visible.map(row => <Row key={row.key} row={row} onSaved={onSaved} />)}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default function TranslationsPage() {
    return (
        <RoleBasedGuard allowedRoles={['Admin']}>
            <TranslationReview />
        </RoleBasedGuard>
    );
}
