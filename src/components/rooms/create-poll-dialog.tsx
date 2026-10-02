'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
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
import { Plus, X, BarChart3, Loader2 } from 'lucide-react';
import {
    POLL_MIN_OPTIONS,
    POLL_MAX_OPTIONS,
    POLL_MAX_QUESTION_LENGTH,
    POLL_MAX_OPTION_LENGTH,
} from '@/types/rooms';

interface CreatePollDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreate: (question: string, options: string[]) => Promise<void> | void;
}

export function CreatePollDialog({ open, onOpenChange, onCreate }: CreatePollDialogProps) {
    const t = useTranslations('room.polls');
    const tc = useTranslations('common');
    const [question, setQuestion] = useState('');
    const [options, setOptions] = useState<string[]>(['', '']);
    const [submitting, setSubmitting] = useState(false);

    const reset = () => {
        setQuestion('');
        setOptions(['', '']);
        setSubmitting(false);
    };

    const setOption = (index: number, value: string) => {
        setOptions(prev => prev.map((o, i) => (i === index ? value : o)));
    };

    const addOption = () => {
        setOptions(prev => (prev.length < POLL_MAX_OPTIONS ? [...prev, ''] : prev));
    };

    const removeOption = (index: number) => {
        setOptions(prev => (prev.length > POLL_MIN_OPTIONS ? prev.filter((_, i) => i !== index) : prev));
    };

    const filledOptions = options.map(o => o.trim()).filter(Boolean);
    const canSubmit = question.trim().length > 0 && filledOptions.length >= POLL_MIN_OPTIONS && !submitting;

    const handleSubmit = async () => {
        if (!canSubmit) return;
        setSubmitting(true);
        try {
            await onCreate(question.trim(), filledOptions);
            reset();
            onOpenChange(false);
        } catch {
            setSubmitting(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                if (!o) reset();
                onOpenChange(o);
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        {t('dialogTitle')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('dialogBody')}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label htmlFor="poll-question">{t('question')}</Label>
                        <Input
                            id="poll-question"
                            placeholder={t('questionPlaceholder')}
                            value={question}
                            maxLength={POLL_MAX_QUESTION_LENGTH}
                            onChange={(e) => setQuestion(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>{t('options')}</Label>
                        <div className="space-y-2">
                            {options.map((opt, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <Input
                                        placeholder={t('option', { n: i + 1 })}
                                        value={opt}
                                        maxLength={POLL_MAX_OPTION_LENGTH}
                                        onChange={(e) => setOption(i, e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && canSubmit) handleSubmit();
                                        }}
                                    />
                                    {options.length > POLL_MIN_OPTIONS && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="shrink-0 h-9 w-9 text-muted-foreground"
                                            onClick={() => removeOption(i)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {options.length < POLL_MAX_OPTIONS && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="gap-1 text-muted-foreground"
                                onClick={addOption}
                            >
                                <Plus className="h-4 w-4" />
                                {t('addOption')}
                            </Button>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                        {tc('cancel')}
                    </Button>
                    <Button onClick={handleSubmit} disabled={!canSubmit}>
                        {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        {t('launch')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
