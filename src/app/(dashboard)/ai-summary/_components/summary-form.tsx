
'use client';

import { useActionState, useEffect, useRef, useState, useMemo } from 'react';
import { getSummaryAction, type FormState } from '../actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2, Sparkles, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { marked } from 'marked';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { getAllTopicsWithSubtopicsAction } from '@/app/actions';
import { Topic, SubTopicWithChildren } from '@/app/actions/topic-actions';
import { withIdToken } from '@/firebase/id-token';

// Adds the caller's ID token to the FormData (the server action verifies it)
const getSummaryWithToken = withIdToken<FormState>(getSummaryAction);

const formSchema = z.object({
    topicId: z.string().default('all'),
});

const SummaryResultCard = ({ summary }: { summary: string }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [summary]);

    return (
        <Card ref={cardRef} className="bg-primary/5">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="text-primary" /> Here is your summary
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div
                    className="prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: marked(summary) as string }}
                />
            </CardContent>
        </Card>
    );
};


export function SummaryForm() {
    const [state, formAction, isPending] = useActionState<FormState, FormData>(getSummaryWithToken, { message: '' });
    const [topicTree, setTopicTree] = useState<(Topic & { subTopics?: SubTopicWithChildren[] })[]>([]);
    const [isLoadingTopics, setIsLoadingTopics] = useState(true);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            topicId: 'all',
        },
    });

    // When the form action completes, reset the topic selection if it was successful.
    useEffect(() => {
        if (state.message === 'Success!') {
            form.reset({ topicId: 'all' });
        }
    }, [state, form]);

    useEffect(() => {
        async function fetchTopics() {
            setIsLoadingTopics(true);
            const result = await getAllTopicsWithSubtopicsAction();
            if (result.topics) {
                setTopicTree(result.topics);
            }
            setIsLoadingTopics(false);
        }
        fetchTopics();
    }, []);

    const flattenedTopics = useMemo(() => {
        const topics: { id: string; title: string }[] = [{ id: 'all', title: 'All Topics' }];

        const traverse = (node: Topic | SubTopicWithChildren, prefix = '') => {
            const title = 'title' in node ? node.title : node.name;
            topics.push({ id: node.id, title: `${prefix}${title}` });

            const children = 'subTopics' in node ? node.subTopics : ('children' in node ? node.children : []);
            if (children) {
                children.forEach(child => traverse(child, `${prefix}- `));
            }
        };

        topicTree.forEach(topic => traverse(topic));
        return topics;
    }, [topicTree]);


    return (
        <div className="space-y-8">
            <Card>
                <Form {...form}>
                    <form action={formAction}>
                        <CardHeader>
                            <CardTitle>AI Feed Summary</CardTitle>
                            <CardDescription>Select a topic and generate an AI-powered summary of the feed.</CardDescription>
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
                            <FormField
                                control={form.control}
                                name="topicId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Topic</FormLabel>
                                        {/* This hidden input ensures the selected value is submitted with the form */}
                                        <input type="hidden" {...field} />
                                        <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingTopics}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a topic..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {isLoadingTopics ? (
                                                    <SelectItem value="loading" disabled>Loading topics...</SelectItem>
                                                ) : (
                                                    flattenedTopics.map(topic => (
                                                        <SelectItem key={topic.id} value={topic.id}>{topic.title}</SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" className="w-full" disabled={isPending || isLoadingTopics}>
                                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                                Summarize Feed
                            </Button>
                        </CardFooter>
                    </form>
                </Form>
            </Card>

            {isPending && (
                <Card>
                    <CardContent className="p-6 flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 h-64">
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        <p className="font-medium">Our AI is reading the feed and summarizing...</p>
                        <p className="text-sm">This may take a moment. Please wait.</p>
                    </CardContent>
                </Card>
            )}

            {state.message === 'Success!' && state.summary && (
                <SummaryResultCard summary={state.summary} />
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

