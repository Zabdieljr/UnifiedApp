'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, AlertTriangle, ShieldAlert, Clock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SecurityAlert {
    id: string;
    type: 'LOCKOUT' | 'THREAT_DETECTED' | 'ANOMALY';
    severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
    userId?: string;
    message: string;
    createdAt: Date;
    read: boolean;
}

async function fetchAlerts(): Promise<SecurityAlert[]> {
    // Fetch from Firestore on client side
    const { collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
    const { initializeFirebase } = await import('@/firebase');
    const { db } = initializeFirebase();

    const q = query(
        collection(db, 'security_alerts'),
        orderBy('createdAt', 'desc'),
        limit(10)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            type: data.type,
            severity: data.severity,
            userId: data.userId,
            message: data.message,
            createdAt: data.createdAt?.toDate() || new Date(),
            read: data.read || false,
        };
    });
}

const SEVERITY_STYLES = {
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const TYPE_ICONS = {
    LOCKOUT: '🔒',
    THREAT_DETECTED: '⚠️',
    ANOMALY: '🔍',
};

export function SecurityAlertsFeed() {
    const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const refresh = async () => {
        setIsLoading(true);
        try {
            const data = await fetchAlerts();
            setAlerts(data);
        } catch (error) {
            console.error('Failed to fetch alerts:', error);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        refresh();
        // Poll every 30 seconds for new alerts
        const interval = setInterval(refresh, 30000);
        return () => clearInterval(interval);
    }, []);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Bell className="h-4 w-4" />
                        Security Alerts
                    </CardTitle>
                    <CardDescription>Real-time threat notifications</CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={refresh} disabled={isLoading}>
                    <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                </Button>
            </CardHeader>
            <CardContent>
                {alerts.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground">
                        <ShieldAlert className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No security alerts</p>
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                        {alerts.map((alert) => (
                            <div
                                key={alert.id}
                                className={cn(
                                    "p-3 rounded-lg border",
                                    !alert.read && "border-l-4",
                                    alert.severity === 'CRITICAL' && "border-l-red-500 bg-red-50/50 dark:bg-red-950/20",
                                    alert.severity === 'HIGH' && "border-l-orange-500 bg-orange-50/50 dark:bg-orange-950/20",
                                    alert.severity === 'MEDIUM' && "border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20",
                                )}
                            >
                                <div className="flex items-start gap-2">
                                    <span className="text-lg">{TYPE_ICONS[alert.type]}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Badge className={cn("text-xs", SEVERITY_STYLES[alert.severity])}>
                                                {alert.severity}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                {alert.createdAt.toLocaleTimeString()}
                                            </span>
                                        </div>
                                        <p className="text-sm truncate">{alert.message}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
