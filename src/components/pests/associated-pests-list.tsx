'use client';

import { useState } from 'react';
import { Bug, Copy, FilePenLine, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pest, clonePestAction } from '@/app/actions/pest-actions';
import { useToast } from '@/hooks/use-toast';
import { EditPestDialog } from '@/components/edit-pest-dialog';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface AssociatedPestsListProps {
    pests: Pest[];
    contentId?: string;
    pestTypes: string[];
    categories: string[];
    onPestCloned: (newPestId: string) => void;
    onPestRemoved: (pestId: string) => void;
    onPestUpdated: () => void;
}

export function AssociatedPestsList({
    pests,
    contentId,
    pestTypes,
    categories,
    onPestCloned,
    onPestRemoved,
    onPestUpdated,
}: AssociatedPestsListProps) {
    const { toast } = useToast();
    const [cloningId, setCloningId] = useState<string | null>(null);

    const handleClone = async (pestId: string) => {
        setCloningId(pestId);
        try {
            const result = await clonePestAction(await getIdTokenOrThrow(), pestId, contentId);
            if (result.success && result.newPestId) {
                toast({
                    title: 'Pest Cloned',
                    description: contentId
                        ? 'The pest has been cloned and linked to this content.'
                        : 'The pest has been cloned. It will be linked when you save.',
                });
                onPestCloned(result.newPestId);
            } else {
                toast({
                    title: 'Error Cloning Pest',
                    description: result.error || 'An unknown error occurred.',
                    variant: 'destructive',
                });
            }
        } finally {
            setCloningId(null);
        }
    };

    if (pests.length === 0) {
        return (
            <div className="text-center text-muted-foreground py-4">
                No pests associated. Search and add pests below.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {pests.map((pest) => {
                const isCloned = pest.isClone === true;
                const isGlobal = !isCloned;
                const isCloning = cloningId === pest.id;

                return (
                    <div
                        key={pest.id}
                        className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <Bug className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="font-medium text-sm">{pest.scientificName}</p>
                                <p className="text-xs text-muted-foreground">{pest.type}</p>
                            </div>
                            {isCloned && (
                                <Badge
                                    variant="secondary"
                                    className="bg-green-500/20 text-green-600 hover:bg-green-500/30"
                                    title="This is your editable copy"
                                >
                                    Editable Copy
                                </Badge>
                            )}
                            {isGlobal && (
                                <Badge
                                    variant="secondary"
                                    className="bg-blue-500/20 text-blue-600 hover:bg-blue-500/30"
                                    title="This is the global template - clone to edit"
                                >
                                    Template
                                </Badge>
                            )}
                        </div>
                        <div className="flex items-center gap-1">
                            {isCloned ? (
                                // Cloned pest - can edit
                                <EditPestDialog
                                    pest={pest}
                                    pestTypes={pestTypes}
                                    categories={categories}
                                />
                            ) : (
                                // Global pest - show clone button
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    title="Clone this pest for this content"
                                    onClick={() => handleClone(pest.id)}
                                    disabled={isCloning}
                                >
                                    {isCloning ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Copy className="h-4 w-4" />
                                    )}
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                title="Remove from content"
                                onClick={() => onPestRemoved(pest.id)}
                            >
                                <XCircle className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

