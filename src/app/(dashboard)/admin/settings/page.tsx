'use client';

/**
 * Admin Settings Page
 *
 * Route: /admin/settings
 * Role: Admin only
 *
 * Features:
 * - Toggle subscription upgrades on/off
 * - Future: More admin settings
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    Settings,
    CreditCard,
    Loader2,
    ShieldCheck,
    AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import {
    getPaymentConfigAction,
    setUpgradesEnabledAction,
} from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

export default function AdminSettingsPage() {
    const { user } = useUser();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(true);
    const [upgradesEnabled, setUpgradesEnabled] = useState(true);
    const [isToggling, setIsToggling] = useState(false);

    // Fetch current settings
    useEffect(() => {
        async function fetchSettings() {
            try {
                const config = await getPaymentConfigAction();
                setUpgradesEnabled(config.upgradesEnabled);
            } catch (error) {
                console.error('Failed to fetch settings:', error);
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: 'Failed to load settings',
                });
            } finally {
                setIsLoading(false);
            }
        }
        fetchSettings();
    }, [toast]);

    const handleToggleUpgrades = async (enabled: boolean) => {
        if (!user) return;

        setIsToggling(true);
        try {
            const result = await setUpgradesEnabledAction(await getIdTokenOrThrow(), enabled);
            if (result.success) {
                setUpgradesEnabled(enabled);
                toast({
                    title: enabled ? 'Upgrades Enabled' : 'Upgrades Disabled',
                    description: enabled
                        ? 'Users can now upgrade their subscriptions.'
                        : 'Subscription upgrades are now hidden from users.',
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.error || 'Failed to update setting',
                });
            }
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'Failed to update setting',
            });
        } finally {
            setIsToggling(false);
        }
    };

    return (
        <RoleBasedGuard feature="Users">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center">
                        <Settings className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Admin Settings</h1>
                        <p className="text-muted-foreground">
                            Configure global application settings
                        </p>
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {/* Subscription Settings */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CreditCard className="h-5 w-5" />
                                        Subscription Settings
                                    </CardTitle>
                                    <CardDescription>
                                        Control subscription-related features
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Upgrades Toggle */}
                                    <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">
                                                    Subscription Upgrades
                                                </span>
                                                {upgradesEnabled ? (
                                                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                                        <ShieldCheck className="h-3 w-3 mr-1" />
                                                        Enabled
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                                                        <AlertTriangle className="h-3 w-3 mr-1" />
                                                        Disabled
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                {upgradesEnabled
                                                    ? 'Users can upgrade their subscription plans.'
                                                    : 'Upgrade buttons are hidden from users.'}
                                            </p>
                                        </div>
                                        <Switch
                                            checked={upgradesEnabled}
                                            onCheckedChange={handleToggleUpgrades}
                                            disabled={isToggling}
                                        />
                                    </div>

                                    <Separator />

                                    {/* Info */}
                                    <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
                                        <p className="font-medium mb-2">What happens when upgrades are disabled?</p>
                                        <ul className="list-disc list-inside space-y-1">
                                            <li>Upgrade buttons are hidden on all pages</li>
                                            <li>Checkout page redirects to subscription page</li>
                                            <li>Upgrade modals will not appear</li>
                                            <li>Existing subscriptions are not affected</li>
                                        </ul>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                )}
            </div>
        </RoleBasedGuard>
    );
}
