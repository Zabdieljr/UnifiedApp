'use client';

import { useState, useEffect } from 'react';
import { CreditWallet, CreditTransaction, formatCredits, getTransactionColor } from '@/types/credits';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Coins,
    Plus,
    ArrowUpRight,
    ArrowDownRight,
    Gift,
    Sparkles,
    Clock,
    ChevronRight,
    TrendingUp,
    History,
    Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CreditWalletDisplayProps {
    wallet: CreditWallet;
    transactions: CreditTransaction[];
    onTopUp: () => void;
    onViewHistory: () => void;
    compact?: boolean;
}

// Animated counter for credits
function AnimatedCredits({ value, className }: { value: number; className?: string }) {
    const [displayValue, setDisplayValue] = useState(value);

    useEffect(() => {
        const duration = 1000;
        const steps = 30;
        const increment = (value - displayValue) / steps;

        if (Math.abs(value - displayValue) < 1) {
            setDisplayValue(value);
            return;
        }

        let step = 0;
        const timer = setInterval(() => {
            step++;
            if (step >= steps) {
                setDisplayValue(value);
                clearInterval(timer);
            } else {
                setDisplayValue(prev => prev + increment);
            }
        }, duration / steps);

        return () => clearInterval(timer);
    }, [value, displayValue]);

    return (
        <span className={className}>{Math.round(displayValue).toLocaleString()}</span>
    );
}

// Glowing orb effect
function GlowingOrb() {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
            <motion.div
                className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-gradient-to-br from-violet-500/30 to-purple-500/30 blur-3xl"
                animate={{
                    scale: [1, 1.2, 1],
                    rotate: [0, 90, 0],
                }}
                transition={{ duration: 8, repeat: Infinity }}
            />
            <motion.div
                className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-gradient-to-br from-blue-500/20 to-cyan-500/20 blur-2xl"
                animate={{
                    scale: [1.2, 1, 1.2],
                    rotate: [0, -90, 0],
                }}
                transition={{ duration: 6, repeat: Infinity }}
            />
        </div>
    );
}

// Single transaction row
function TransactionRow({ transaction }: { transaction: CreditTransaction }) {
    const isCredit = transaction.amount > 0;
    const color = getTransactionColor(transaction.type);

    const getIcon = () => {
        switch (transaction.type) {
            case 'purchase': return <Plus className="h-4 w-4" />;
            case 'consultation': return <Zap className="h-4 w-4" />;
            case 'bonus': return <Sparkles className="h-4 w-4" />;
            case 'gift-received': return <Gift className="h-4 w-4" />;
            case 'gift-sent': return <Gift className="h-4 w-4" />;
            case 'refund': return <ArrowDownRight className="h-4 w-4" />;
            case 'subscription': return <TrendingUp className="h-4 w-4" />;
            default: return <Coins className="h-4 w-4" />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 py-3"
        >
            <div
                className="h-10 w-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${color}15`, color }}
            >
                {getIcon()}
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{transaction.description}</p>
                <p className="text-xs text-muted-foreground">
                    {new Date(transaction.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                    })}
                </p>
            </div>
            <div className="text-right">
                <p className={cn(
                    "font-semibold",
                    isCredit ? "text-green-500" : "text-red-500"
                )}>
                    {isCredit ? '+' : ''}{transaction.amount}
                </p>
                <p className="text-xs text-muted-foreground">
                    Bal: {transaction.balance}
                </p>
            </div>
        </motion.div>
    );
}

export function CreditWalletDisplay({
    wallet,
    transactions,
    onTopUp,
    onViewHistory,
    compact = false,
}: CreditWalletDisplayProps) {
    const recentTransactions = transactions.slice(0, compact ? 3 : 5);

    if (compact) {
        return (
            <Card className="bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 border-0 text-white overflow-hidden">
                <GlowingOrb />
                <CardContent className="relative p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                <Coins className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-white/70 text-xs">Your Balance</p>
                                <p className="text-2xl font-bold">
                                    <AnimatedCredits value={wallet.balance} />
                                    <span className="text-sm ml-1 text-white/70">credits</span>
                                </p>
                            </div>
                        </div>
                        <Button
                            size="sm"
                            onClick={onTopUp}
                            className="bg-white text-violet-600 hover:bg-white/90 gap-1"
                        >
                            <Plus className="h-4 w-4" />
                            Top Up
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="overflow-hidden">
            {/* Balance Section */}
            <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white p-6">
                <GlowingOrb />
                <div className="relative">
                    <div className="flex items-start justify-between mb-6">
                        <div>
                            <p className="text-white/70 text-sm mb-1">Available Credits</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-5xl font-bold">
                                    <AnimatedCredits value={wallet.balance} />
                                </span>
                                <span className="text-white/70">credits</span>
                            </div>
                        </div>
                        <Button
                            onClick={onTopUp}
                            className="bg-white text-violet-600 hover:bg-white/90 gap-2 shadow-xl"
                        >
                            <Plus className="h-4 w-4" />
                            Top Up
                        </Button>
                    </div>

                    {/* Stats row */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
                            <p className="text-white/70 text-xs mb-1">Total Earned</p>
                            <p className="font-semibold">{formatCredits(wallet.lifetimeEarned)}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
                            <p className="text-white/70 text-xs mb-1">Total Spent</p>
                            <p className="font-semibold">{formatCredits(wallet.lifetimeSpent)}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
                            <p className="text-white/70 text-xs mb-1">Bonus Credits</p>
                            <p className="font-semibold flex items-center gap-1">
                                <Sparkles className="h-3 w-3" />
                                {wallet.bonusCredits}
                            </p>
                        </div>
                    </div>

                    {/* Expiring credits warning */}
                    {wallet.expiringCredits > 0 && wallet.expiringDate && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-4 p-3 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center gap-2"
                        >
                            <Clock className="h-4 w-4 text-amber-300" />
                            <p className="text-sm">
                                <span className="font-semibold">{wallet.expiringCredits} credits</span> expiring on{' '}
                                {new Date(wallet.expiringDate).toLocaleDateString()}
                            </p>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Recent Transactions */}
            <CardContent className="p-0">
                <div className="px-6 py-4 flex items-center justify-between border-b">
                    <h4 className="font-semibold flex items-center gap-2">
                        <History className="h-4 w-4 text-muted-foreground" />
                        Recent Activity
                    </h4>
                    <Button variant="ghost" size="sm" onClick={onViewHistory} className="gap-1">
                        View All
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                <ScrollArea className="h-[300px] px-6">
                    {recentTransactions.length > 0 ? (
                        <div className="divide-y">
                            <AnimatePresence>
                                {recentTransactions.map((tx, i) => (
                                    <TransactionRow key={tx.id} transaction={tx} />
                                ))}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <div className="py-12 text-center">
                            <Coins className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
                            <p className="text-muted-foreground">No transactions yet</p>
                            <Button variant="link" onClick={onTopUp} className="mt-2">
                                Get your first credits
                            </Button>
                        </div>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

// Mini wallet display for headers/sidebars
export function MiniWalletDisplay({
    balance,
    onTopUp,
    onClick,
}: {
    balance: number;
    onTopUp: () => void;
    onClick?: () => void;
}) {
    return (
        <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 hover:border-violet-500/40 transition-all cursor-pointer"
        >
            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Coins className="h-3 w-3 text-white" />
            </div>
            <span className="font-semibold text-sm">
                <AnimatedCredits value={balance} />
            </span>
            <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                    e.stopPropagation();
                    onTopUp();
                }}
                className="h-6 px-2 text-xs"
            >
                <Plus className="h-3 w-3" />
            </Button>
        </motion.button>
    );
}
