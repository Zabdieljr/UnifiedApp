'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Moon, RefreshCw, Loader2 } from 'lucide-react';
import { MoonIcon } from './moon-icon';
import { getMoonPhaseAction, type MoonAPIResponse } from '@/app/actions';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';

export function MoonPhaseCard() {
    const [moonData, setMoonData] = useState<MoonAPIResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const { auth } = initializeFirebase();
    const { toast } = useToast();

    const fetchMoonPhase = useCallback(async (isManualRefresh = false) => {
        setLoading(true);
        setError(null);
        
        try {
            const user = auth.currentUser;
            let idToken: string | undefined;
            if (user) {
                idToken = await user.getIdToken();
            }
            
            const result = await getMoonPhaseAction(idToken);
            
            if (result.error) {
                setError(result.error);
            }
            if (result.data) {
                setMoonData(result.data);
                 if (isManualRefresh) {
                    toast({ title: "Moon Phase Updated", description: "The current moon phase has been refreshed." });
                }
            }
        } catch (error: any) {
            console.error("Error fetching moon phase:", error);
            setError(error.message || "Failed to fetch moon phase data.");
        } finally {
            setLoading(false);
        }
    }, [auth, toast]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            fetchMoonPhase();
        });
        return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [auth]);


    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Moon className="h-6 w-6 text-primary" />
                        <CardTitle>Current Moon Phase</CardTitle>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => fetchMoonPhase(true)} disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        <span className="sr-only">Refresh</span>
                    </Button>
                </div>
                <CardDescription>
                    Current lunar phase. Click refresh to update.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="space-y-4 text-center">
                        <Skeleton className="h-8 w-3/4 mx-auto" />
                        <div className="flex justify-center py-4">
                            <Skeleton className="h-24 w-24 rounded-full" />
                        </div>
                    </div>
                ) : error ? (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                ) : moonData ? (
                    <div className="space-y-4 text-center">
                        <h3 className="text-2xl font-bold text-primary">{moonData.phaseName}</h3>
                        <div className="flex justify-center py-4">
                            <MoonIcon emoji={moonData.emoji} className="h-24 w-24" />
                        </div>
                    </div>
                ) : (
                     <div className="text-center text-muted-foreground py-10">Could not load moon data.</div>
                )}
            </CardContent>
        </Card>
    );
}

