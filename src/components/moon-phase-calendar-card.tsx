'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Calendar, RefreshCw, Loader2 } from 'lucide-react';
import { getMoonPhaseAction } from '@/app/actions';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export function MoonPhaseCalendarCard() {
    const [calendarHtml, setCalendarHtml] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const { auth } = initializeFirebase();
    const { toast } = useToast();

    const fetchMoonData = useCallback(async (isManualRefresh = false) => {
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
            if (result.data?.calendar) {
                setCalendarHtml(result.data.calendar);
                if (isManualRefresh) {
                    toast({ title: "Calendar Updated", description: "The lunar calendar has been refreshed." });
                }
            }
        } catch (error: any) {
            console.error("Error fetching moon data:", error);
            setError(error.message || "Failed to fetch moon phase data.");
        } finally {
            setLoading(false);
        }
    }, [auth, toast]);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            fetchMoonData();
        });
        return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [auth]);


    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-6 w-6 text-primary" />
                        <CardTitle>Lunar Calendar</CardTitle>
                    </div>
                     <Button variant="outline" size="icon" onClick={() => fetchMoonData(true)} disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        <span className="sr-only">Refresh Calendar</span>
                    </Button>
                </div>
                <CardDescription>Monthly view of the moon phases.</CardDescription>
            </CardHeader>
            <CardContent>
                {error && !loading ? (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                ) : null}
                
                {loading ? (
                    <div className="space-y-4 p-4">
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-48 w-full" />
                    </div>
                ) : calendarHtml ? (
                    <div 
                        className="lunar-calendar-container"
                        dangerouslySetInnerHTML={{ __html: calendarHtml }}
                    />
                ) : (
                     !error && <div className="text-center text-muted-foreground py-10">Could not load calendar data.</div>
                )}
            </CardContent>
        </Card>
    );
}

