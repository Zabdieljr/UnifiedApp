'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import { AgentChat } from '@/components/agents/agent-chat';

export default function CareerAdvisorPage() {
    const t = useTranslations('advisor');
    return (
        <div className="mx-auto max-w-3xl space-y-4">
            <div>
                <h1 className="text-2xl font-bold">{t('title')}</h1>
                <p className="text-sm text-muted-foreground">{t('intro')}</p>
            </div>
            <Card>
                <CardContent className="p-4 sm:p-6">
                    <AgentChat agentId="recruiting" />
                </CardContent>
            </Card>
        </div>
    );
}
