'use client';

/**
 * Admin Billing Dashboard
 *
 * Route: /admin/billing
 * Role: Admin only
 *
 * Features:
 * - Active user count (real-time from Firestore)
 * - Estimated monthly cost calculator
 * - Billing guide with cost breakdown
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Users,
    DollarSign,
    TrendingUp,
    Calculator,
    HelpCircle,
    Loader2,
    RefreshCw,
    Receipt,
    UserCheck,
    UserX,
    Info,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import {
    getActiveUserCountAction,
    getUserCountsByRoleAction,
} from '@/app/actions/billing-actions';

// ============================================
// Main Page
// ============================================

export default function AdminBillingPage() {
    const { user } = useUser();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(true);
    const [activeCount, setActiveCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});

    // Pricing config — editable in this view for estimation
    const [pricePerUser, setPricePerUser] = useState(5);
    const [baseFee, setBaseFee] = useState(0);

    const fetchData = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const idToken = await user.getIdToken();
            const [countResult, roleResult] = await Promise.all([
                getActiveUserCountAction(idToken),
                getUserCountsByRoleAction(idToken),
            ]);

            if (countResult.error) {
                toast({ title: 'Error', description: countResult.error, variant: 'destructive' });
            } else {
                setActiveCount(countResult.activeCount ?? 0);
                setTotalCount(countResult.totalCount ?? 0);
            }

            if (roleResult.roleCounts) {
                setRoleCounts(roleResult.roleCounts);
            }
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }, [user, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const estimatedMonthly = baseFee + (activeCount * pricePerUser);
    const estimatedDaily = estimatedMonthly / 30;

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
                <div>
                    <h1 className="text-2xl font-bold tracking-tight font-headline flex items-center gap-2">
                        <Receipt className="h-6 w-6 text-primary" />
                        Billing Overview
                    </h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Monitor active members and estimated costs
                    </p>
                </div>
                <Button variant="outline" onClick={fetchData} disabled={isLoading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </motion.div>

            {/* Stat Cards */}
            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Active Members</CardTitle>
                                    <UserCheck className="h-4 w-4 text-emerald-500" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{activeCount}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Non-pending, non-archived users
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Accounts</CardTitle>
                                    <Users className="h-4 w-4 text-blue-500" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{totalCount}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Including pending & archived
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                            <Card className="border-primary/20 bg-primary/5">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Est. Monthly</CardTitle>
                                    <DollarSign className="h-4 w-4 text-primary" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold text-primary">
                                        ${estimatedMonthly.toFixed(2)}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        ${pricePerUser}/user + ${baseFee} base
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Est. Daily</CardTitle>
                                    <TrendingUp className="h-4 w-4 text-amber-500" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">${estimatedDaily.toFixed(2)}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Based on current members
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    {/* Role Breakdown + Cost Calculator */}
                    <div className="grid gap-4 md:grid-cols-2">
                        {/* Role Breakdown */}
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                            <Card className="h-full">
                                <CardHeader>
                                    <CardTitle className="text-sm flex items-center gap-2">
                                        <Users className="h-4 w-4" />
                                        Members by Role
                                    </CardTitle>
                                    <CardDescription>Breakdown of your community</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {Object.entries(roleCounts)
                                        .sort(([, a], [, b]) => b - a)
                                        .map(([role, count]) => (
                                            <div key={role} className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant={role === 'pending' ? 'outline' : 'secondary'} className="text-xs capitalize">
                                                        {role === 'pending' ? <UserX className="h-3 w-3 mr-1" /> : null}
                                                        {role}
                                                    </Badge>
                                                </div>
                                                <span className="font-mono text-sm font-medium">{count}</span>
                                            </div>
                                        ))}
                                    {Object.keys(roleCounts).length === 0 && (
                                        <p className="text-sm text-muted-foreground">No user data available</p>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>

                        {/* Cost Calculator */}
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                            <Card className="h-full">
                                <CardHeader>
                                    <CardTitle className="text-sm flex items-center gap-2">
                                        <Calculator className="h-4 w-4" />
                                        Cost Calculator
                                    </CardTitle>
                                    <CardDescription>Adjust pricing to estimate costs</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <Label htmlFor="pricePerUser">Price Per Active User ($)</Label>
                                        <Input
                                            id="pricePerUser"
                                            type="number"
                                            min={0}
                                            step={0.01}
                                            value={pricePerUser}
                                            onChange={e => setPricePerUser(parseFloat(e.target.value) || 0)}
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="baseFee">Base Monthly Fee ($)</Label>
                                        <Input
                                            id="baseFee"
                                            type="number"
                                            min={0}
                                            step={0.01}
                                            value={baseFee}
                                            onChange={e => setBaseFee(parseFloat(e.target.value) || 0)}
                                        />
                                    </div>

                                    <div className="border-t pt-4 space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Base fee</span>
                                            <span>${baseFee.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">{activeCount} users × ${pricePerUser.toFixed(2)}</span>
                                            <span>${(activeCount * pricePerUser).toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between font-bold border-t pt-2">
                                            <span>Estimated Monthly Total</span>
                                            <span className="text-primary">${estimatedMonthly.toFixed(2)}</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    {/* Billing Guide */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                        <Card className="border-blue-200/50 bg-blue-50/30 dark:border-blue-900/30 dark:bg-blue-950/10">
                            <CardContent className="flex items-start gap-4 pt-6">
                                <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-medium text-sm mb-2">How Billing Works</h4>
                                    <ul className="text-sm text-muted-foreground space-y-1.5 list-disc list-inside">
                                        <li><strong>Adding a user</strong> increases your next month's charge by the per-user rate.</li>
                                        <li><strong>Archiving a user</strong> removes them from the active count immediately.</li>
                                        <li><strong>Pending users</strong> (awaiting approval) are <em>not</em> counted toward billing.</li>
                                        <li>Your invoice is calculated on the <strong>1st of each month</strong> based on the active user count at that time.</li>
                                    </ul>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </>
            )}
        </div>
    );
}
