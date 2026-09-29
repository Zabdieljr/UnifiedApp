'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Shield, AlertTriangle, AlertCircle, Eye, Filter } from 'lucide-react';
import { getSecurityLogsAction, getSecurityStatsAction, SecurityLogEntry } from '@/app/actions/security-actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const SEVERITY_COLORS = {
    INFO: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    WARNING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const CATEGORY_ICONS = {
    AUTH: '🔐',
    ACCESS: '🚪',
    DATA: '📊',
    SECURITY: '🛡️',
};

export function AuditLogViewer() {
    const [logs, setLogs] = useState<SecurityLogEntry[]>([]);
    const [stats, setStats] = useState<Awaited<ReturnType<typeof getSecurityStatsAction>> | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'CRITICAL' | 'WARNING' | 'INFO'>('all');

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [logsResult, statsResult] = await Promise.all([
                getSecurityLogsAction(await getIdTokenOrThrow(), undefined, 100),
                getSecurityStatsAction(await getIdTokenOrThrow()),
            ]);
            setLogs(logsResult.logs);
            setStats(statsResult);
            setIsLoading(false);
        }
        fetchData();
    }, []);

    const filteredLogs = filter === 'all'
        ? logs
        : logs.filter(log => log.severity === filter);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription>Total Events</CardDescription>
                        <CardTitle className="text-2xl">{stats?.totalEvents || 0}</CardTitle>
                    </CardHeader>
                </Card>
                <Card className="border-red-200 dark:border-red-800">
                    <CardHeader className="pb-2">
                        <CardDescription className="flex items-center gap-1">
                            <AlertCircle className="h-3 w-3 text-red-500" />
                            Critical
                        </CardDescription>
                        <CardTitle className="text-2xl text-red-600">{stats?.criticalCount || 0}</CardTitle>
                    </CardHeader>
                </Card>
                <Card className="border-yellow-200 dark:border-yellow-800">
                    <CardHeader className="pb-2">
                        <CardDescription className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-yellow-500" />
                            Warnings
                        </CardDescription>
                        <CardTitle className="text-2xl text-yellow-600">{stats?.warningCount || 0}</CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription>Categories</CardDescription>
                        <div className="flex gap-1 flex-wrap mt-1">
                            {Object.entries(stats?.byCategory || {}).map(([cat, count]) => (
                                <Badge key={cat} variant="secondary" className="text-xs">
                                    {CATEGORY_ICONS[cat as keyof typeof CATEGORY_ICONS]} {count}
                                </Badge>
                            ))}
                        </div>
                    </CardHeader>
                </Card>
            </div>

            {/* Logs Table */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Shield className="h-5 w-5" />
                            Audit Log
                        </CardTitle>
                        <CardDescription>Immutable security event history</CardDescription>
                    </div>
                    <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
                        <SelectTrigger className="w-32">
                            <Filter className="h-4 w-4 mr-2" />
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="CRITICAL">Critical</SelectItem>
                            <SelectItem value="WARNING">Warning</SelectItem>
                            <SelectItem value="INFO">Info</SelectItem>
                        </SelectContent>
                    </Select>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[400px]">
                        {filteredLogs.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No security events recorded yet.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredLogs.map((log) => (
                                    <div
                                        key={log.id}
                                        className={cn(
                                            "p-3 rounded-lg border flex items-start justify-between gap-4",
                                            log.severity === 'CRITICAL' && "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900",
                                            log.severity === 'WARNING' && "bg-yellow-50/50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-900",
                                        )}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-lg">{CATEGORY_ICONS[log.category]}</span>
                                                <span className="font-mono text-sm font-medium">{log.action}</span>
                                                <Badge className={cn("text-xs", SEVERITY_COLORS[log.severity])}>
                                                    {log.severity}
                                                </Badge>
                                                <Badge variant={log.success ? "default" : "destructive"} className="text-xs">
                                                    {log.success ? '✓' : '✗'}
                                                </Badge>
                                            </div>
                                            <div className="text-xs text-muted-foreground flex gap-4">
                                                {log.userId && <span>User: <code>{log.userId.slice(0, 8)}...</code></span>}
                                                {log.targetUserId && <span>Target: <code>{log.targetUserId.slice(0, 8)}...</code></span>}
                                                <span>{log.timestamp.toLocaleString()}</span>
                                            </div>
                                        </div>
                                        {log.metadata && (
                                            <button
                                                className="text-muted-foreground hover:text-foreground"
                                                title={JSON.stringify(log.metadata, null, 2)}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    );
}
