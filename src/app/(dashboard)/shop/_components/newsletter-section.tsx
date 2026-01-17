'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Mail, Sparkles } from 'lucide-react';

export type NewsletterConfig = {
    enabled: boolean;
    title: string;
    subtitle: string;
    buttonText: string;
    bgStyle: 'gradient' | 'solid' | 'transparent';
};

interface NewsletterSectionProps {
    studioMode?: boolean;
    config?: NewsletterConfig;
}

const defaultConfig: NewsletterConfig = {
    enabled: true,
    title: 'Stay in the Loop',
    subtitle: 'Subscribe to our newsletter for exclusive offers, wellness tips, and new product announcements.',
    buttonText: 'Subscribe',
    bgStyle: 'gradient',
};

const bgStyles = {
    'gradient': 'bg-gradient-to-r from-violet-100 via-purple-50 to-pink-100 dark:from-violet-950/50 dark:via-purple-900/30 dark:to-pink-950/50',
    'solid': 'bg-muted',
    'transparent': 'bg-transparent border-y',
};

export function NewsletterSection({ studioMode = false, config }: NewsletterSectionProps) {
    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);
    const data = { ...defaultConfig, ...config };

    if (!data.enabled && !studioMode) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (studioMode) return;
        // In production, this would call an API
        setSubscribed(true);
        setEmail('');
    };

    return (
        <section className={cn("py-16 transition-colors", bgStyles[data.bgStyle])}>
            <div className="container mx-auto px-4">
                <div className="max-w-2xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-6">
                        <Sparkles className="h-4 w-4" />
                        Newsletter
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-bold font-headline mb-4">
                        {data.title}
                    </h2>
                    <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
                        {data.subtitle}
                    </p>
                    {!studioMode && (
                        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                            <div className="relative flex-1">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10"
                                    required
                                    disabled={subscribed}
                                />
                            </div>
                            <Button type="submit" disabled={subscribed} className="shrink-0">
                                {subscribed ? '✓ Subscribed!' : data.buttonText}
                            </Button>
                        </form>
                    )}
                    {studioMode && (
                        <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                            <div className="relative flex-1">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Enter your email" className="pl-10" disabled />
                            </div>
                            <Button disabled className="shrink-0">{data.buttonText}</Button>
                        </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-4">
                        No spam, unsubscribe anytime.
                    </p>
                </div>
            </div>
        </section>
    );
}

