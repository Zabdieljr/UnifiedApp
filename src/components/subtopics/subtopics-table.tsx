

'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, Image as ImageIcon, CornerDownRight, GitFork, EyeOff, Circle } from 'lucide-react';
import { EditSubtopicDialog } from './edit-subtopic-dialog';
import { DeleteSubtopicDialog } from './delete-subtopic-dialog';
import { AddSubtopicDialog } from './add-subtopic-dialog';
import { useMemo, useState } from 'react';
import type { SubTopic } from '@/app/actions/subtopic-actions';
import Image from 'next/image';
import { updateSubTopicStatusAction } from '@/app/actions/subtopic-actions';
import { useToast } from '@/hooks/use-toast';
import { SubtopicGalleryDialog } from './subtopic-gallery-dialog';
import { Switch } from '@/components/ui/switch';

interface SubtopicsTableProps {
  subTopics: SubTopic[];
  topicId: string;
  onActionComplete: () => void;
}

const StatusToggleButton = ({ subTopic, topicId, onActionComplete }: { subTopic: SubTopic, topicId: string, onActionComplete: () => void }) => {
    const { toast } = useToast();
    const [isToggling, setIsToggling] = useState(false);

    const handleToggle = async () => {
        setIsToggling(true);
        const newStatus = subTopic.status === 'Published' ? 'Draft' : 'Published';
        const result = await updateSubTopicStatusAction(topicId, subTopic.id, newStatus);
        
        if (result.error) {
            toast({
                variant: 'destructive',
                title: 'Error updating status',
                description: result.error,
            });
        } else {
            toast({
                title: 'Status Updated',
                description: `"${subTopic.name}" is now ${newStatus.toLowerCase()}.`,
            });
            onActionComplete();
        }
        setIsToggling(false);
    };

    const isPublished = subTopic.status === 'Published';
    
    return (
        <Switch
            checked={isPublished}
            onCheckedChange={handleToggle}
            disabled={isToggling}
            aria-label="Toggle topic status"
        />
    );
};

const buildTree = (items: SubTopic[]): (SubTopic & { children: (SubTopic & { children: any[] })[] })[] => {
    const tree: (SubTopic & { children: any[] })[] = [];
    const map: { [key: string]: SubTopic & { children: any[] } } = {};

    items.forEach(item => {
        map[item.id] = { ...item, children: [] };
    });

    items.forEach(item => {
        if (item.parentId && map[item.parentId]) {
            map[item.parentId].children.push(map[item.id]);
        } else {
            tree.push(map[item.id]);
        }
    });
    
    Object.values(map).forEach(node => {
        node.children.sort((a, b) => a.order - b.order);
    });
    
    tree.sort((a,b) => a.order - b.order);

    return tree;
};


const TreeRow = ({ node, topicId, onActionComplete, level = 0 }: { node: SubTopic & { children: any[] }, topicId: string, onActionComplete: () => void, level: number }) => {
  return (
    <>
      <TableRow>
        <TableCell>
            <Image
                src={node.coverImageUrl || 'https://picsum.photos/seed/subtopic-placeholder/200/100'}
                alt={node.name}
                width={100}
                height={50}
                className="w-[100px] rounded-md object-cover"
                data-ai-hint="topic placeholder"
            />
        </TableCell>
        <TableCell className="font-medium">
          <div className="flex items-center gap-2" style={{ paddingLeft: `${level * 1.5}rem` }}>
            {level > 0 && (
                node.isContent ? (
                    <CornerDownRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                    <Circle className="h-2 w-2 text-muted-foreground fill-current" />
                )
            )}
            {node.name}
          </div>
        </TableCell>
        <TableCell className="text-right">
          <div className="flex justify-end items-center gap-1">
            {level < 3 && ( 
              <AddSubtopicDialog 
                  topicId={topicId} 
                  parentId={node.id} 
                  onSubtopicAdded={onActionComplete}
                  triggerButton={
                      <Button variant="ghost" size="icon" title="Add child">
                          <GitFork className="h-4 w-4" />
                      </Button>
                  }
              />
            )}
            <EditSubtopicDialog 
              topicId={topicId} 
              subTopic={node}
              onSubtopicUpdated={onActionComplete} 
            />
            <SubtopicGalleryDialog 
              topicId={topicId} 
              subTopic={node} 
              onActionComplete={onActionComplete} 
            />
            <DeleteSubtopicDialog 
              topicId={topicId}
              subTopicId={node.id}
              subTopicName={node.name}
              onSubtopicDeleted={onActionComplete}
            />
             <StatusToggleButton subTopic={node} topicId={topicId} onActionComplete={onActionComplete} />
          </div>
        </TableCell>
      </TableRow>
      {node.children.map(child => (
        <TreeRow key={child.id} node={child} topicId={topicId} onActionComplete={onActionComplete} level={level + 1} />
      ))}
    </>
  );
};


export function SubtopicsTable({ subTopics, topicId, onActionComplete }: SubtopicsTableProps) {

  const topicTree = useMemo(() => buildTree(subTopics), [subTopics]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[120px]">Image</TableHead>
          <TableHead>Name</TableHead>
          <TableHead className="text-right">OPTIONS</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {topicTree.length > 0 ? (
          topicTree.map((node) => (
            <TreeRow key={node.id} node={node} topicId={topicId} onActionComplete={onActionComplete} level={0} />
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={3} className="h-24 text-center">
              No sub-topics found. Click "Add Sub-Topic" to create one.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

    

