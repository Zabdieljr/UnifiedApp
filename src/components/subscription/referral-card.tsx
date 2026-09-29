'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getReferralStatsAction, ReferralStats } from '@/app/actions/subscription-actions';
import { Gift, Copy, Users, Award, Trophy, Check, Share2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ReferralCardProps {
    userId: string;
}

export function ReferralCard({ userId }: ReferralCardProps) {
    const [stats, setStats] = useState<ReferralStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        async function fetchStats() {
            if (!userId) return;
            setIsLoading(true);
            try {
                const data = await getReferralStatsAction(await getIdTokenOrThrow());
                setStats(data);
            } catch (error) {
                console.error('Failed to fetch referral stats:', error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchStats();
    }, [userId]);

    const handleCopy = () => {
        if (stats?.referralCode) {
            navigator.clipboard.writeText(`${window.location.origin}/signup?ref=${stats.referralCode}`);
            setCopied(true);
            toast({ title: '📋 Copied!', description: 'Referral link copied to clipboard.' });
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleShare = async () => {
        if (stats?.referralCode && navigator.share) {
            try {
                await navigator.share({
                    title: 'Join me on the platform!',
                    text: 'Use my referral code to get started.',
                    url: `${window.location.origin}/signup?ref=${stats.referralCode}`,
                });
            } catch (e) {
                // User cancelled share
            }
        }
    };

    const tierConfig = {
        bronze: { color: 'from-amber-600 to-amber-700', icon: '🥉', next: 5 },
        silver: { color: 'from-gray-400 to-gray-500', icon: '🥈', next: 10 },
        gold: { color: 'from-yellow-400 to-yellow-500', icon: '🥇', next: null },
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-4 w-60" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-20 w-full" />
                </CardContent>
            </Card>
        );
    }

    if (!stats) return null;

    const config = tierConfig[stats.rewardsTier];

    return (
        <Card className="overflow-hidden">
            <div className={cn("h-1 bg-gradient-to-r", config.color)} />
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Gift className="h-5 w-5 text-violet-500" />
                            Refer & Earn
                        </CardTitle>
                        <CardDescription>Share your link and earn rewards</CardDescription>
                    </div>
                    <Badge className={cn("bg-gradient-to-r text-white", config.color)}>
                        {config.icon} {stats.rewardsTier.charAt(0).toUpperCase() + stats.rewardsTier.slice(1)}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Referral Link */}
                <div className="flex gap-2">
                    <Input
                        readOnly
                        value={`${typeof window !== 'undefined' ? window.location.origin : ''}/signup?ref=${stats.referralCode}`}
                        className="font-mono text-sm"
                    />
                    <Button variant="secondary" size="icon" onClick={handleCopy}>
                        {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                    {typeof navigator !== 'undefined' && 'share' in navigator && (
                        <Button variant="outline" size="icon" onClick={handleShare}>
                            <Share2 className="h-4 w-4" />
                        </Button>
                    )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3">
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 rounded-lg bg-muted/50 text-center"
                    >
                        <Users className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                        <p className="text-2xl font-bold">{stats.successfulReferrals}</p>
                        <p className="text-xs text-muted-foreground">Referrals</p>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="p-3 rounded-lg bg-muted/50 text-center"
                    >
                        <Award className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                        <p className="text-2xl font-bold">{stats.creditsEarned}</p>
                        <p className="text-xs text-muted-foreground">Credits Earned</p>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="p-3 rounded-lg bg-muted/50 text-center"
                    >
                        <Trophy className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                        <p className="text-2xl font-bold">{stats.pendingReferrals}</p>
                        <p className="text-xs text-muted-foreground">Pending</p>
                    </motion.div>
                </div>

                {/* Progress to next tier */}
                {config.next && (
                    <div className="p-3 rounded-lg border bg-muted/30">
                        <p className="text-sm text-muted-foreground">
                            <strong>{config.next - stats.successfulReferrals}</strong> more referrals to reach{' '}
                            {stats.rewardsTier === 'bronze' ? 'Silver 🥈' : 'Gold 🥇'}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
