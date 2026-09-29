

'use client';

import { useState } from 'react';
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
import { List } from 'lucide-react';
import { Button } from '../ui/button';
import { DeleteTopicDialog } from './delete-topic-dialog';
import { Switch } from '@/components/ui/switch';
import Link from 'next/link';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { updateTopicStatusAction } from '@/app/actions/topic-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface TopicsTableProps {
  topics: Topic[];
}

export function TopicsTable({ topics }: TopicsTableProps) {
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


  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Image</TableHead>
          <TableHead>Nombre</TableHead>
          <TableHead>Categoria</TableHead>
          <TableHead className="text-right">OPTIONS</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {topics.length > 0 ? (
          topics.map((topic) => (
            <TableRow key={topic.id}>
              <TableCell>
                <Image
                  src={topic.coverImageUrl || 'https://picsum.photos/seed/placeholder/200/100'}
                  alt={topic.title}
                  width={100}
                  height={50}
                  className="w-[100px] h-auto rounded-md object-cover"
                  data-ai-hint="agriculture topic"
                />
              </TableCell>
              <TableCell className="font-medium">{topic.title}</TableCell>
              <TableCell>{topic.category}</TableCell>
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
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={4} className="h-24 text-center">
              No topics found. Click "Agregar" to create one.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

