
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { getAdviceAction, type FormState } from '../actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2, Sparkles, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { marked } from 'marked';
import { withIdToken } from '@/firebase/id-token';

// Adds the caller's ID token to the FormData (the server action verifies it)
const getAdviceWithToken = withIdToken<FormState>(getAdviceAction);

function SubmitButton() {
    // Note: useFormStatus is not used here because we are in a parent component
    // that has access to the `isPending` state from `useActionState`.
    // This is a simple button, and its disabled state will be controlled by the form.
    return (
        <Button type="submit" className="w-full">
            <Wand2 className="mr-2 h-4 w-4" />
            Get Advice
        </Button>
    );
}


export function ConsultantForm() {
    const [state, formAction, isPending] = useActionState<FormState, FormData>(getAdviceWithToken, { message: '' });
    const adviceCardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (state.message === 'Success!' && adviceCardRef.current) {
            adviceCardRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [state]);

    return (
        <div className="space-y-8">
            <Card>
                <form action={formAction}>
                    <CardHeader>
                        <CardTitle>AI Farming Consultant</CardTitle>
                        <CardDescription>Fill out the form below to get expert farming advice.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {state.message === 'Error: Please check the fields.' && state.issues && (
                            <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Validation Error</AlertTitle>
                                <AlertDescription>
                                    <ul className="list-disc pl-5">
                                        {state.issues.map((issue, i) => <li key={i}>{issue}</li>)}
                                    </ul>
                                </AlertDescription>
                            </Alert>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="region">Region</Label>
                                <Input id="region" name="region" placeholder="e.g., Cundinamarca, Colombia" defaultValue={state.fields?.region} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="cropType">Crop Type</Label>
                                <Input id="cropType" name="cropType" placeholder="e.g., Coffee, Potato" defaultValue={state.fields?.cropType} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="query">Your Question</Label>
                            <Textarea
                                id="query"
                                name="query"
                                placeholder="e.g., What is the best way to control coffee rust fungus in a high-altitude environment?"
                                rows={5}
                                defaultValue={state.fields?.query}
                            />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" className="w-full" disabled={isPending}>
                            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                            Get Advice
                        </Button>
                    </CardFooter>
                </form>
            </Card>

            {isPending && (
                <Card>
                    <CardContent className="p-6 flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 h-64">
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        <p className="font-medium">Our AI is analyzing your request...</p>
                        <p className="text-sm">This may take a moment. Please wait.</p>
                    </CardContent>
                </Card>
            )}

            {state.message === 'Success!' && state.advice && (
                <Card ref={adviceCardRef} className="bg-primary/5">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Sparkles className="text-primary" /> Here is your advice
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div
                            className="prose prose-sm dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: marked(state.advice) as string }}
                        />
                    </CardContent>
                </Card>
            )}

            {state.message.startsWith('Error:') && state.message !== 'Error: Please check the fields.' && (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>An Error Occurred</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                </Alert>
            )}
        </div>
    );
}

