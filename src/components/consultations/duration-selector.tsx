'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
    Clock,
    Zap,
    Star,
    Crown,
    Sparkles,
    Check,
    CreditCard,
    Coins,
} from 'lucide-react';

interface DurationPackage {
    id: string;
    name: string;
    duration: number; // minutes
    credits: number;
    usdPrice: number;
    icon: React.ElementType;
    popular?: boolean;
    description: string;
    color: string;
}

const DURATION_PACKAGES: DurationPackage[] = [
    {
        id: '15min',
        name: 'Quick Call',
        duration: 15,
        credits: 15,
        usdPrice: 15,
        icon: Zap,
        description: 'Perfect for quick questions',
        color: 'from-cyan-500 to-blue-500',
    },
    {
        id: '30min',
        name: 'Standard',
        duration: 30,
        credits: 25,
        usdPrice: 25,
        icon: Clock,
        popular: true,
        description: 'Most popular option',
        color: 'from-violet-500 to-purple-500',
    },
    {
        id: '45min',
        name: 'Extended',
        duration: 45,
        credits: 35,
        usdPrice: 35,
        icon: Star,
        description: 'For in-depth discussions',
        color: 'from-amber-500 to-orange-500',
    },
    {
        id: '60min',
        name: 'Full Session',
        duration: 60,
        credits: 50,
        usdPrice: 50,
        icon: Crown,
        description: 'Complete deep-dive session',
        color: 'from-emerald-500 to-green-500',
    },
    {
        id: '120min',
        name: 'Premium',
        duration: 120,
        credits: 90,
        usdPrice: 90,
        icon: Sparkles,
        description: 'Best value for complex topics',
        color: 'from-rose-500 to-pink-500',
    },
];

interface DurationSelectorProps {
    selectedDuration: string | null;
    onSelect: (packageId: string, duration: number, credits: number) => void;
    userCredits?: number;
    expertHourlyRate?: number;
    className?: string;
}

export function DurationSelector({
    selectedDuration,
    onSelect,
    userCredits = 0,
    expertHourlyRate,
    className,
}: DurationSelectorProps) {
    const [paymentMethod, setPaymentMethod] = useState<'credits' | 'card'>('credits');

    // Calculate dynamic pricing if expert has hourly rate
    const getPackagePrice = (pkg: DurationPackage) => {
        if (expertHourlyRate) {
            return Math.round((expertHourlyRate / 60) * pkg.duration);
        }
        return pkg.credits;
    };

    return (
        <div className={cn("space-y-6", className)}>
            {/* Payment Method Toggle */}
            <div className="flex justify-center">
                <div className="inline-flex rounded-lg bg-muted p-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPaymentMethod('credits')}
                        className={cn(
                            "gap-2 rounded-md px-4",
                            paymentMethod === 'credits' && "bg-background shadow-sm"
                        )}
                    >
                        <Coins className="h-4 w-4" />
                        Credits
                        {userCredits > 0 && (
                            <Badge variant="secondary" className="ml-1 text-xs">
                                {userCredits} available
                            </Badge>
                        )}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPaymentMethod('card')}
                        className={cn(
                            "gap-2 rounded-md px-4",
                            paymentMethod === 'card' && "bg-background shadow-sm"
                        )}
                    >
                        <CreditCard className="h-4 w-4" />
                        Card
                    </Button>
                </div>
            </div>

            {/* Package Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {DURATION_PACKAGES.map((pkg) => {
                    const price = getPackagePrice(pkg);
                    const canAfford = paymentMethod === 'card' || userCredits >= price;
                    const isSelected = selectedDuration === pkg.id;
                    const Icon = pkg.icon;

                    return (
                        <motion.div
                            key={pkg.id}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            <Card
                                className={cn(
                                    "relative cursor-pointer transition-all overflow-hidden",
                                    isSelected
                                        ? "ring-2 ring-violet-500 shadow-lg shadow-violet-500/20"
                                        : "hover:shadow-md",
                                    !canAfford && "opacity-50 cursor-not-allowed"
                                )}
                                onClick={() => canAfford && onSelect(pkg.id, pkg.duration, price)}
                            >
                                {/* Popular Badge */}
                                {pkg.popular && (
                                    <div className="absolute top-0 right-0">
                                        <div className="bg-violet-500 text-white text-xs font-medium px-2 py-0.5 rounded-bl-lg">
                                            Popular
                                        </div>
                                    </div>
                                )}

                                {/* Selected Check */}
                                <AnimatePresence>
                                    {isSelected && (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            exit={{ scale: 0 }}
                                            className="absolute top-2 left-2"
                                        >
                                            <div className="h-6 w-6 rounded-full bg-violet-500 flex items-center justify-center">
                                                <Check className="h-4 w-4 text-white" />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <CardContent className="pt-6 pb-4 text-center">
                                    {/* Icon */}
                                    <div className={cn(
                                        "h-12 w-12 rounded-xl mx-auto mb-3 flex items-center justify-center bg-gradient-to-br",
                                        pkg.color
                                    )}>
                                        <Icon className="h-6 w-6 text-white" />
                                    </div>

                                    {/* Name */}
                                    <h4 className="font-semibold mb-1">{pkg.name}</h4>

                                    {/* Duration */}
                                    <p className="text-2xl font-bold mb-1">
                                        {pkg.duration}
                                        <span className="text-sm font-normal text-muted-foreground ml-1">min</span>
                                    </p>

                                    {/* Price */}
                                    <div className="flex items-center justify-center gap-1 text-muted-foreground">
                                        {paymentMethod === 'credits' ? (
                                            <>
                                                <Coins className="h-3 w-3" />
                                                <span className="text-sm">{price} credits</span>
                                            </>
                                        ) : (
                                            <span className="text-sm">${pkg.usdPrice}</span>
                                        )}
                                    </div>

                                    {/* Description */}
                                    <p className="text-xs text-muted-foreground mt-2 line-clamp-1">
                                        {pkg.description}
                                    </p>

                                    {/* Not enough credits warning */}
                                    {!canAfford && paymentMethod === 'credits' && (
                                        <Badge variant="destructive" className="mt-2 text-xs">
                                            Need {price - userCredits} more
                                        </Badge>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    );
                })}
            </div>

            {/* Selected Summary */}
            <AnimatePresence>
                {selectedDuration && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-center p-4 rounded-lg bg-violet-500/10 border border-violet-500/20"
                    >
                        <p className="text-sm text-muted-foreground">
                            Selected: <span className="font-medium text-foreground">
                                {DURATION_PACKAGES.find(p => p.id === selectedDuration)?.name}
                            </span>
                            {' • '}
                            {DURATION_PACKAGES.find(p => p.id === selectedDuration)?.duration} minutes
                            {' • '}
                            {paymentMethod === 'credits'
                                ? `${getPackagePrice(DURATION_PACKAGES.find(p => p.id === selectedDuration)!)} credits`
                                : `$${DURATION_PACKAGES.find(p => p.id === selectedDuration)?.usdPrice}`
                            }
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// Export the packages for use elsewhere
export { DURATION_PACKAGES };
export type { DurationPackage };
