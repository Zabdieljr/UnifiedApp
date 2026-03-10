'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Check, X, Lock, Unlock, Info, Save, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
    PLATFORM_FEATURES,
    FEATURE_CATEGORIES,
    SubscriptionTierId,
    PlatformFeature,
    FeatureId,
    canAccessFeature,
} from '@/types/subscription';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

interface FeatureAssignmentEditorProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tierId: SubscriptionTierId;
    tierName: string;
    /** Plans loaded from Firestore — used for display (icons, names) */
    plans?: Array<{ id: string; name: string; icon?: string }>;
    onSave?: (features: FeatureId[]) => void;
}

export function FeatureAssignmentEditor({
    open,
    onOpenChange,
    tierId,
    tierName,
    plans = [],
    onSave,
}: FeatureAssignmentEditorProps) {
    const { toast } = useToast();
    const [expandedCategories, setExpandedCategories] = useState<string[]>(
        Object.keys(FEATURE_CATEGORIES)
    );

    // Build initial assigned features based on tier level
    const getDefaultFeatures = (): FeatureId[] => {
        return PLATFORM_FEATURES
            .filter(f => canAccessFeature(tierId, f.requiredTier))
            .map(f => f.id);
    };

    const [assignedFeatures, setAssignedFeatures] = useState<FeatureId[]>(getDefaultFeatures());

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev =>
            prev.includes(category)
                ? prev.filter(c => c !== category)
                : [...prev, category]
        );
    };

    const toggleFeature = (featureId: FeatureId) => {
        setAssignedFeatures(prev =>
            prev.includes(featureId)
                ? prev.filter(f => f !== featureId)
                : [...prev, featureId]
        );
    };

    const selectAllInCategory = (category: string) => {
        const categoryFeatures = PLATFORM_FEATURES
            .filter(f => f.category === category)
            .map(f => f.id);
        setAssignedFeatures(prev => [...new Set([...prev, ...categoryFeatures])]);
    };

    const deselectAllInCategory = (category: string) => {
        const categoryFeatures = PLATFORM_FEATURES
            .filter(f => f.category === category)
            .map(f => f.id);
        setAssignedFeatures(prev => prev.filter(f => !categoryFeatures.includes(f)));
    };

    // Group features by category
    const groupedFeatures = PLATFORM_FEATURES.reduce((acc, feature) => {
        if (!acc[feature.category]) acc[feature.category] = [];
        acc[feature.category].push(feature);
        return acc;
    }, {} as Record<string, PlatformFeature[]>);

    const handleSave = () => {
        onSave?.(assignedFeatures);
        toast({
            title: 'Features updated',
            description: `${assignedFeatures.length} features assigned to ${tierName}`,
        });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[85vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
                            {plans.find(t => t.id === tierId)?.icon || '📦'}
                        </div>
                        Edit {tierName} Features
                    </DialogTitle>
                    <DialogDescription>
                        Select which features are available for {tierName} subscribers.
                        Features from lower tiers are inherited automatically.
                    </DialogDescription>
                </DialogHeader>

                <TooltipProvider>
                    <ScrollArea className="h-[50vh] pr-4">
                        <div className="space-y-4">
                            {Object.entries(groupedFeatures).map(([category, features]) => {
                                const categoryInfo = FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES];
                                const isExpanded = expandedCategories.includes(category);
                                const assignedCount = features.filter(f => assignedFeatures.includes(f.id)).length;
                                const allAssigned = assignedCount === features.length;

                                return (
                                    <Card key={category}>
                                        <CardHeader
                                            className="py-3 cursor-pointer hover:bg-muted/50 transition-colors"
                                            onClick={() => toggleCategory(category)}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg">{categoryInfo?.icon}</span>
                                                    <CardTitle className="text-base">
                                                        {categoryInfo?.name || category}
                                                    </CardTitle>
                                                    <Badge variant="secondary" className="text-xs">
                                                        {assignedCount}/{features.length}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            allAssigned
                                                                ? deselectAllInCategory(category)
                                                                : selectAllInCategory(category);
                                                        }}
                                                    >
                                                        {allAssigned ? 'Deselect All' : 'Select All'}
                                                    </Button>
                                                    {isExpanded ? (
                                                        <ChevronUp className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronDown className="h-4 w-4" />
                                                    )}
                                                </div>
                                            </div>
                                        </CardHeader>

                                        <AnimatePresence>
                                            {isExpanded && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                >
                                                    <CardContent className="pt-0 pb-4">
                                                        <div className="grid gap-3 md:grid-cols-2">
                                                            {features.map(feature => {
                                                                const isAssigned = assignedFeatures.includes(feature.id);
                                                                const isInheritedFromLower = canAccessFeature(tierId, feature.requiredTier) && feature.requiredTier !== tierId;

                                                                return (
                                                                    <div
                                                                        key={feature.id}
                                                                        className={cn(
                                                                            "flex items-start gap-3 p-3 rounded-lg border transition-all",
                                                                            isAssigned
                                                                                ? "bg-green-500/5 border-green-500/30"
                                                                                : "hover:bg-muted/50"
                                                                        )}
                                                                    >
                                                                        <Checkbox
                                                                            id={feature.id}
                                                                            checked={isAssigned}
                                                                            onCheckedChange={() => toggleFeature(feature.id)}
                                                                            className="mt-0.5"
                                                                        />
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className="flex items-center gap-2">
                                                                                <Label
                                                                                    htmlFor={feature.id}
                                                                                    className="font-medium cursor-pointer"
                                                                                >
                                                                                    {feature.name}
                                                                                </Label>
                                                                                {isInheritedFromLower && (
                                                                                    <Badge variant="outline" className="text-xs">
                                                                                        Inherited
                                                                                    </Badge>
                                                                                )}
                                                                            </div>
                                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                                {feature.description}
                                                                            </p>
                                                                        </div>
                                                                        <Tooltip>
                                                                            <TooltipTrigger>
                                                                                <Info className="h-4 w-4 text-muted-foreground" />
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>Default tier: {plans.find(t => t.id === feature.requiredTier)?.name || feature.requiredTier}</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </CardContent>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </Card>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </TooltipProvider>

                <Separator />

                <DialogFooter className="flex items-center justify-between sm:justify-between">
                    <div className="text-sm text-muted-foreground">
                        {assignedFeatures.length} features selected
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSave}
                            className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600"
                        >
                            <Save className="h-4 w-4" />
                            Save Changes
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// Quick feature badge for cards
export function FeatureCountBadge({
    tierId,
    onClick
}: {
    tierId: SubscriptionTierId;
    onClick?: () => void;
}) {
    const count = PLATFORM_FEATURES.filter(f => canAccessFeature(tierId, f.requiredTier)).length;

    return (
        <Badge
            variant="secondary"
            className="cursor-pointer hover:bg-muted"
            onClick={onClick}
        >
            {count} features
        </Badge>
    );
}
