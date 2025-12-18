
'use client';

import * as React from 'react';
import { useEffect, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { getAllTopicsWithSubtopicsAction } from '@/app/actions';
import { Topic, SubTopicWithChildren } from '@/app/actions/topic-actions';
import { Leaf, Sprout, Wheat, Droplet, Fish, ChevronRight } from 'lucide-react';

const topicIcons: { [key: string]: React.ElementType } = {
  default: Leaf,
  'agua y riego': Droplet,
  nutrición: Sprout,
  'planta o cultivo': Wheat,
  piscícola: Fish,
};

type TopicNode = (Topic | SubTopicWithChildren) & { children?: SubTopicWithChildren[] };

// Function to find a topic and its path in the tree
const findTopicAndPath = (tree: TopicNode[], topicId: string): TopicNode[] | null => {
  for (const topic of tree) {
    if (topic.id === topicId) {
      return [topic];
    }
    const children = 'subTopics' in topic ? topic.subTopics : topic.children;
    if (children) {
      const path = findTopicAndPath(children, topicId);
      if (path) {
        return [topic, ...path];
      }
    }
  }
  return null;
};

export function TopicBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [topicTree, setTopicTree] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState<TopicNode[]>([]);

  const selectedTopicId = searchParams.get('topic');

  useEffect(() => {
    async function fetchTopics() {
      setIsLoading(true);
      const result = await getAllTopicsWithSubtopicsAction();
      if (result.topics) {
        setTopicTree(result.topics);
      }
      setIsLoading(false);
    }
    fetchTopics();
  }, []);

  useEffect(() => {
    if (!selectedTopicId || selectedTopicId === 'all') {
      setCurrentPath([]);
      return;
    }
    if (topicTree.length > 0) {
      const path = findTopicAndPath(topicTree, selectedTopicId);
      setCurrentPath(path || []);
    }
  }, [selectedTopicId, topicTree]);
  
  const handleTopicSelect = (topicId: string | null) => {
    const params = new URLSearchParams(window.location.search);
    if (!topicId || topicId === 'all') {
        params.delete('topic');
    } else {
        params.set('topic', topicId);
    }
    router.push(`/community?${params.toString()}`);
  };

  const currentTopic = currentPath.length > 0 ? currentPath[currentPath.length - 1] : null;
  const childrenOfCurrent = useMemo(() => {
    if (!currentTopic) return topicTree;
    const children = 'subTopics' in currentTopic ? currentTopic.subTopics : currentTopic.children;
    return children || [];
  }, [currentTopic, topicTree]);


  if (isLoading) {
    return (
        <div className="flex space-x-4">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-36" />
        </div>
    );
  }

  return (
    <ScrollArea className="w-full whitespace-nowrap rounded-md border">
        <div className="flex w-max items-center space-x-2 p-2">
            {/* Breadcrumbs */}
            <Button
                variant={!selectedTopicId || selectedTopicId === 'all' ? 'default' : 'ghost'}
                onClick={() => handleTopicSelect('all')}
                className="text-sm"
            >
                All Topics
            </Button>
            {currentPath.map((topic, index) => (
                <React.Fragment key={topic.id}>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Button
                         variant={index === currentPath.length - 1 ? 'default' : 'ghost'}
                         onClick={() => handleTopicSelect(topic.id)}
                         className="text-sm"
                    >
                       {'title' in topic ? topic.title : topic.name}
                    </Button>
                </React.Fragment>
            ))}
            
            {/* Divider if there are children to show */}
            {currentPath.length > 0 && childrenOfCurrent.length > 0 && (
                <div className="h-6 w-px bg-border mx-2" />
            )}

            {/* Child topic buttons */}
            {childrenOfCurrent.map(topic => {
                const title = 'title' in topic ? topic.title : topic.name;
                const Icon = topicIcons[title.toLowerCase()] || topicIcons.default;
                return (
                    <Button
                        key={topic.id}
                        variant={'outline'}
                        onClick={() => handleTopicSelect(topic.id)}
                        className="text-sm"
                    >
                         <Icon className="mr-2 h-4 w-4" />
                        {title}
                    </Button>
                )
            })}
        </div>
        <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

