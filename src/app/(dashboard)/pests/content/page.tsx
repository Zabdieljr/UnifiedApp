'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { PestTopic, getPestTopicsAction, deletePestTopicAction } from '@/app/actions';
import { PestTopicDialog } from '@/components/pest-topic-dialog';
import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import { getIdTokenOrThrow } from '@/firebase/id-token';

export default function PestContentPage() {
    const [topics, setTopics] = useState<PestTopic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTopics = useCallback(async () => {
        setLoading(true);
        const { topics: fetchedTopics, error } = await getPestTopicsAction();
        if (fetchedTopics) {
            setTopics(fetchedTopics);
        }
        if (error) {
            setError(error);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        loadTopics();
    }, [loadTopics]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className='flex items-center gap-4'>
                    <Link href="/pests">
                        <Button variant="outline">
                            &larr; Back to Pests
                        </Button>
                    </Link>
                    <h1 className="text-2xl font-bold">Pest Topics</h1>
                </div>
                <PestTopicDialog onSaved={loadTopics} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Pest Topics</CardTitle>
                    <CardDescription>
                        Manage the standard content sections (topics) used for pest details.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {error && <p className="text-destructive mb-4">{error}</p>}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Icon</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Translation Key</TableHead>
                                <TableHead className="text-right">Options</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        Loading topics...
                                    </TableCell>
                                </TableRow>
                            ) : topics.length > 0 ? (
                                topics.map((topic) => (
                                    <TableRow key={topic.id}>
                                        <TableCell>
                                            {topic.imageUrl ? (
                                                <div className="relative h-10 w-10">
                                                    <Image
                                                        src={topic.imageUrl}
                                                        alt={topic.name}
                                                        fill
                                                        className="object-contain"
                                                        sizes="40px"
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground text-xs">No Icon</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-medium">{topic.name}</TableCell>
                                        <TableCell>{topic.translationKey}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <PestTopicDialog topic={topic} onSaved={loadTopics} />
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive hover:text-destructive/90"
                                                    onClick={async () => {
                                                        if (confirm('Are you sure you want to delete this topic?')) {
                                                            await deletePestTopicAction(await getIdTokenOrThrow(), topic.id);
                                                            loadTopics();
                                                        }
                                                    }}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No topics found. Create one above.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

