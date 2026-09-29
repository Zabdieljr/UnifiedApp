'use client';

/**
 * Payment Gateway Settings
 * Admin page to configure and switch between payment gateways
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
    CreditCard,
    Zap,
    Shield,
    CheckCircle2,
    XCircle,
    Loader2,
    ArrowLeft,
    RefreshCw,
    Settings,
    AlertTriangle,
    ExternalLink,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUser, useRole } from '@/firebase';
import { PaymentGateway, PaymentConfig, DEFAULT_PAYMENT_CONFIG } from '@/types/payment-config';
import {
    getPaymentConfigAction,
    setActiveGatewayAction,
    toggleGatewayAction,
} from '@/app/actions/subscription-actions';
import Link from 'next/link';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface GatewayCardProps {
    gateway: PaymentGateway;
    name: string;
    description: string;
    icon: React.ReactNode;
    enabled: boolean;
    isActive: boolean;
    testMode: boolean;
    onToggleEnabled: (enabled: boolean) => void;
    onSetActive: () => void;
    isLoading: boolean;
}

function GatewayCard({
    gateway,
    name,
    description,
    icon,
    enabled,
    isActive,
    testMode,
    onToggleEnabled,
    onSetActive,
    isLoading,
}: GatewayCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
        >
            <Card className={cn(
                "relative overflow-hidden transition-all",
                isActive && "ring-2 ring-green-500/50 bg-green-500/5"
            )}>
                {isActive && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-emerald-500" />
                )}
                <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "p-3 rounded-xl",
                                gateway === 'stripe'
                                    ? "bg-indigo-500/10 text-indigo-500"
                                    : "bg-blue-500/10 text-blue-500"
                            )}>
                                {icon}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-lg">{name}</h3>
                                    {isActive && (
                                        <Badge className="bg-green-500 text-white">Active</Badge>
                                    )}
                                    {testMode && (
                                        <Badge variant="outline" className="text-amber-500 border-amber-500">
                                            Test Mode
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">{description}</p>
                            </div>
                        </div>
                        <Switch
                            checked={enabled}
                            onCheckedChange={onToggleEnabled}
                            disabled={isLoading || isActive}
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex-1">
                            <p className="text-xs text-muted-foreground">
                                {enabled ? (
                                    <span className="flex items-center gap-1 text-green-500">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Gateway enabled and ready
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 text-muted-foreground">
                                        <XCircle className="h-3 w-3" />
                                        Gateway disabled
                                    </span>
                                )}
                            </p>
                        </div>
                        {enabled && !isActive && (
                            <Button
                                size="sm"
                                onClick={onSetActive}
                                disabled={isLoading}
                                className="gap-2"
                            >
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Zap className="h-4 w-4" />
                                )}
                                Set as Active
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

export default function PaymentSettingsPage() {
    const { toast } = useToast();
    const { user } = useUser();
    const { userRole } = useRole();
    const [config, setConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Check if user is admin
    const isAdmin = userRole === 'Admin';

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const result = await getPaymentConfigAction();
            setConfig(result);
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to load payment configuration',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleGateway = async (gateway: PaymentGateway, enabled: boolean) => {
        if (!user) return;
        setActionLoading(true);

        const result = await toggleGatewayAction(await getIdTokenOrThrow(), gateway, enabled);

        if (result.success) {
            toast({
                title: `${gateway.toUpperCase()} ${enabled ? 'Enabled' : 'Disabled'}`,
                description: `The ${gateway.toUpperCase()} gateway has been ${enabled ? 'enabled' : 'disabled'}.`,
            });
            loadConfig();
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.error || 'Failed to update gateway',
            });
        }

        setActionLoading(false);
    };

    const handleSetActive = async (gateway: PaymentGateway) => {
        if (!user) return;
        setActionLoading(true);

        const result = await setActiveGatewayAction(await getIdTokenOrThrow(), gateway);

        if (result.success) {
            toast({
                title: 'Gateway Switched!',
                description: `${gateway.toUpperCase()} is now the active payment gateway.`,
            });
            loadConfig();
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.error || 'Failed to switch gateway',
            });
        }

        setActionLoading(false);
    };

    if (!isAdmin) {
        return (
            <div className="flex items-center justify-center h-[50vh]">
                <Card className="max-w-md">
                    <CardContent className="p-8 text-center">
                        <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <h2 className="text-xl font-semibold mb-2">Admin Access Required</h2>
                        <p className="text-muted-foreground">
                            You need admin privileges to access payment settings.
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/subscription/studio">
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Settings className="h-6 w-6" />
                            Payment Gateway Settings
                        </h1>
                        <p className="text-muted-foreground">
                            Configure and switch between payment gateways
                        </p>
                    </div>
                </div>
                <Button variant="outline" onClick={loadConfig} disabled={isLoading}>
                    <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                    Refresh
                </Button>
            </div>

            {/* Active Gateway Banner */}
            <Alert className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <AlertTitle className="text-green-600">Active Gateway: {config.activeGateway.toUpperCase()}</AlertTitle>
                <AlertDescription className="text-green-600/80">
                    All new subscriptions will be processed through {config.activeGateway === 'stripe' ? 'Stripe' : 'NMI'}.
                </AlertDescription>
            </Alert>

            {/* Gateway Cards */}
            <div className="grid gap-6 md:grid-cols-2">
                <GatewayCard
                    gateway="stripe"
                    name="Stripe"
                    description="Industry-leading payment processor with global reach"
                    icon={<CreditCard className="h-6 w-6" />}
                    enabled={config.stripe.enabled}
                    isActive={config.activeGateway === 'stripe'}
                    testMode={config.stripe.testMode}
                    onToggleEnabled={(enabled) => handleToggleGateway('stripe', enabled)}
                    onSetActive={() => handleSetActive('stripe')}
                    isLoading={actionLoading}
                />

                <GatewayCard
                    gateway="nmi"
                    name="NMI Gateway"
                    description="Network Merchants payment gateway with recurring billing"
                    icon={<Shield className="h-6 w-6" />}
                    enabled={config.nmi.enabled}
                    isActive={config.activeGateway === 'nmi'}
                    testMode={config.nmi.testMode}
                    onToggleEnabled={(enabled) => handleToggleGateway('nmi', enabled)}
                    onSetActive={() => handleSetActive('nmi')}
                    isLoading={actionLoading}
                />
            </div>

            <Separator />

            {/* Environment Variables Status */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Environment Configuration</CardTitle>
                    <CardDescription>
                        Check if required API keys are configured
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                        {/* Stripe Keys */}
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Stripe</h4>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 text-sm">
                                    {process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? (
                                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    ) : (
                                        <XCircle className="h-4 w-4 text-red-500" />
                                    )}
                                    <span>Publishable Key</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                                    <span className="text-muted-foreground">Secret Key (server-side only)</span>
                                </div>
                            </div>
                        </div>

                        {/* NMI Keys */}
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">NMI</h4>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 text-sm">
                                    {process.env.NEXT_PUBLIC_NMI_PUBLIC_KEY ? (
                                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    ) : (
                                        <XCircle className="h-4 w-4 text-red-500" />
                                    )}
                                    <span>Tokenization Key</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                                    <span className="text-muted-foreground">Security Key (server-side only)</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 p-3 bg-muted rounded-lg">
                        <p className="text-xs text-muted-foreground">
                            <strong>Note:</strong> Server-side keys (STRIPE_SECRET_KEY, NMI_SECURITY_KEY)
                            cannot be verified from the browser for security reasons.
                            Ensure they are properly configured in your environment variables.
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Help Links */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Documentation</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-3 md:grid-cols-2">
                        <a
                            href="https://stripe.com/docs"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 p-3 rounded-lg border hover:bg-muted transition-colors"
                        >
                            <CreditCard className="h-5 w-5 text-indigo-500" />
                            <span className="flex-1">Stripe Documentation</span>
                            <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        </a>
                        <a
                            href="https://docs.nmi.com/docs/device-sdks-apis"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 p-3 rounded-lg border hover:bg-muted transition-colors"
                        >
                            <Shield className="h-5 w-5 text-blue-500" />
                            <span className="flex-1">NMI Gateway Documentation</span>
                            <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        </a>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
