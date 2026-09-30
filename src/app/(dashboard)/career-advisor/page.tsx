'use client';

import { Card, CardContent } from '@/components/ui/card';
import { AgentChat } from '@/components/agents/agent-chat';

export default function CareerAdvisorPage() {
    return (
        <div className="mx-auto max-w-3xl space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Career Advisor</h1>
                <p className="text-sm text-muted-foreground">
                    Quick, private career guidance from our AI advisor. A few questions per day and per week.
                </p>
            </div>
            <Card>
                <CardContent className="p-4 sm:p-6">
                    <AgentChat agentId="recruiting" />
                </CardContent>
            </Card>
        </div>
    );
}
