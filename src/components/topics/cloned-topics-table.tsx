

'use client';

import { useMemo } from 'react';
import type { Topic } from '@/app/actions/topic-actions';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { EditTopicDialog } from './edit-topic-dialog';
import { FilePenLine, ExternalLink, List } from 'lucide-react';
import { Button } from '../ui/button';
import { DeleteTopicDialog } from './delete-topic-dialog';
import { Switch } from '@/components/ui/switch';
import Link from 'next/link';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { updateTopicStatusAction } from '@/app/actions/topic-actions';
import { Badge } from '@/components/ui/badge';
import { ContentFormDialog } from '@/components/content-form-dialog';
import type { Content } from '@/app/actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ClonedTopicsTableProps {
    topics: Topic[];
    allTopics: Topic[];
    contents: Content[];
}

export function ClonedTopicsTable({ topics, allTopics, contents }: ClonedTopicsTableProps) {
    const { toast } = useToast();

    const handleStatusChange = async (topicId: string, currentStatus: 'Published' | 'Draft') => {
        const newStatus = currentStatus === 'Published' ? 'Draft' : 'Published';
        const result = await updateTopicStatusAction(await getIdTokenOrThrow(), topicId, newStatus);

        if (result.error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.error,
            });
        } else {
            toast({
                title: 'Status Updated',
                description: `Topic status changed to ${newStatus}.`,
            });
        }
    };

    // Get original topic title by ID
    const getOriginalTopicTitle = (originalTopicRef?: string) => {
        if (!originalTopicRef) return 'Unknown';
        const original = allTopics.find(t => t.id === originalTopicRef);
        return original?.title || 'Deleted Topic';
    };

    // Get content names for a cloned topic
    const getContentInfo = (contentRefs?: string[]) => {
        if (!contentRefs || contentRefs.length === 0) {
            return { display: 'Not linked', contents: [] };
        }

        const linkedContents = contents.filter(c => contentRefs.includes(c.id));
        if (linkedContents.length === 0) {
            return { display: 'Not linked', contents: [] };
        }

        const firstName = linkedContents[0]?.scientificName || linkedContents[0]?.title || 'Content';
        const remaining = linkedContents.length - 1;

        return {
            display: remaining > 0 ? `${firstName} (+${remaining} more)` : firstName,
            contents: linkedContents,
        };
    };

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Original Topic</TableHead>
                    <TableHead>Used In Content</TableHead>
                    <TableHead className="text-right">OPTIONS</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {topics.length > 0 ? (
                    topics.map((topic) => {
                        const contentInfo = getContentInfo(topic.contentRefs);
                        return (
                            <TableRow key={topic.id}>
                                <TableCell>
                                    <Image
                                        src={topic.coverImageUrl || 'https://picsum.photos/seed/placeholder/200/100'}
                                        alt={topic.title}
                                        width={100}
                                        height={50}
                                        className="w-[100px] h-auto rounded-md object-cover"
                                        data-ai-hint="cloned topic"
                                    />
                                </TableCell>
                                <TableCell className="font-medium">
                                    {topic.title}
                                    <Badge variant="outline" className="ml-2 text-xs">Clone</Badge>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {getOriginalTopicTitle(topic.originalTopicRef)}
                                </TableCell>
                                <TableCell>
                                    {contentInfo.contents.length > 0 ? (
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm">{contentInfo.display}</span>
                                            {contentInfo.contents[0] && (
                                                <div className="flex gap-1">
                                                    <ContentFormDialog content={contentInfo.contents[0]}>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6" title="Edit Content">
                                                            <FilePenLine className="h-3 w-3" />
                                                        </Button>
                                                    </ContentFormDialog>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6" asChild title="View Content">
                                                        <Link href={`/contents`}>
                                                            <ExternalLink className="h-3 w-3" />
                                                        </Link>
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground text-sm">Not linked</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end items-center gap-2">
                                        <EditTopicDialog topic={topic} />
                                        <Button variant="ghost" size="icon" asChild>
                                            <Link href={`/topics/${topic.id}`}>
                                                <List className="h-4 w-4" />
                                            </Link>
                                        </Button>
                                        <DeleteTopicDialog topicId={topic.id} topicTitle={topic.title} />
                                        <div className="flex items-center space-x-2">
                                            <Switch
                                                id={`status-switch-${topic.id}`}
                                                checked={topic.status === 'Published'}
                                                onCheckedChange={() => handleStatusChange(topic.id, topic.status)}
                                            />
                                        </div>
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No cloned topics found. Clone a topic from the Content Form to see it here.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
}

