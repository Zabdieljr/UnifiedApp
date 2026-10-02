
'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { getAllTopicsWithSubtopicsAction } from '@/app/actions';
import { Topic, SubTopicWithChildren } from '@/app/actions/topic-actions';
import {
  Hash,
  Sprout,
  Wheat,
  Droplet,
  Fish,
  ChevronRight,
  Sparkles,
  Home
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Topic icons with gradient colors
const topicConfig: { [key: string]: { icon: React.ElementType; gradient: string } } = {
  default: { icon: Hash, gradient: 'from-green-500 to-emerald-500' },
  'agua y riego': { icon: Droplet, gradient: 'from-blue-500 to-cyan-500' },
  'nutrición': { icon: Sprout, gradient: 'from-amber-500 to-yellow-500' },
  'planta o cultivo': { icon: Wheat, gradient: 'from-orange-500 to-red-500' },
  'piscícola': { icon: Fish, gradient: 'from-indigo-500 to-purple-500' },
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

// Topic pill component with gradient styling
function TopicPill({
  topic,
  isSelected,
  onClick,
  showIcon = true,
  variant = 'child'
}: {
  topic: TopicNode;
  isSelected: boolean;
  onClick: () => void;
  showIcon?: boolean;
  variant?: 'breadcrumb' | 'child';
}) {
  const title = 'title' in topic ? topic.title : topic.name;
  const config = topicConfig[title.toLowerCase()] || topicConfig.default;
  const Icon = config.icon;

  // Note: Post count per topic would require additional server query
  // For now, we hide the badge to avoid misleading users with fake data

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm transition-all duration-300",
        "hover:scale-105 hover:shadow-lg active:scale-95",
        variant === 'breadcrumb'
          ? isSelected
            ? "bg-gradient-to-r from-primary to-purple-600 text-white shadow-md"
            : "bg-muted/80 text-muted-foreground hover:bg-muted"
          : isSelected
            ? `bg-gradient-to-r ${config.gradient} text-white shadow-md`
            : "bg-background/80 border border-muted-foreground/20 hover:border-primary/40 hover:bg-muted/50"
      )}
    >
      {showIcon && (
        <Icon className={cn(
          "h-4 w-4 transition-transform duration-300",
          "group-hover:rotate-12",
          !isSelected && variant === 'child' && "text-muted-foreground group-hover:text-primary"
        )} />
      )}
      <span className="truncate max-w-[120px]">{title}</span>
      {/* Post count badge - hidden until real data is available */}
    </button>
  );
}

export function TopicBrowser({ action }: { action?: React.ReactNode }) {
  const t = useTranslations('community.topics');
  const router = useRouter();
  const searchParams = useSearchParams();
  const [topicTree, setTopicTree] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState<TopicNode[]>([]);

  const selectedTopicId = searchParams.get('topic');

  useEffect(() => {
    async function fetchTopics() {
      setIsLoading(true);
      try {
        const result = await getAllTopicsWithSubtopicsAction();
        if (result.error) {
          console.error('[TopicBrowser] Error fetching topics:', result.error);
        } else if (result.topics) {
          setTopicTree(result.topics);
        }
      } catch (error) {
        console.error('[TopicBrowser] Failed to fetch topics:', error);
      } finally {
        setIsLoading(false);
      }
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
      <div className="flex gap-3 p-3 bg-muted/30 rounded-xl">
        <Skeleton className="h-10 w-28 rounded-full" />
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton className="h-10 w-32 rounded-full" />
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
    );
  }

  return (
    <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-muted-foreground/10 -mx-4 px-4 py-3 md:-mx-6 md:px-6 flex items-center justify-between gap-4">
      <ScrollArea className="flex-1">
        <div className="flex items-center gap-2">
          {/* Home / All Topics button */}
          <button
            onClick={() => handleTopicSelect('all')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm transition-all duration-300 shrink-0",
              "hover:scale-105 active:scale-95",
              !selectedTopicId || selectedTopicId === 'all'
                ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md"
                : "bg-muted/80 text-muted-foreground hover:bg-muted"
            )}
          >
            <Sparkles className="h-4 w-4" />
            <span>{t('all')}</span>
          </button>

          {/* Breadcrumb path */}
          {currentPath.map((topic, index) => (
            <React.Fragment key={topic.id}>
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              <TopicPill
                topic={topic}
                isSelected={index === currentPath.length - 1}
                onClick={() => handleTopicSelect(topic.id)}
                showIcon={index === currentPath.length - 1}
                variant="breadcrumb"
              />
            </React.Fragment>
          ))}

          {/* Divider */}
          {currentPath.length > 0 && childrenOfCurrent.length > 0 && (
            <div className="h-6 w-px bg-gradient-to-b from-transparent via-muted-foreground/30 to-transparent mx-2 shrink-0" />
          )}

          {/* Child topics — limit to MAX_VISIBLE, overflow in dropdown */}
          {(() => {
            const MAX_VISIBLE = 4;
            const visibleTopics = childrenOfCurrent.slice(0, MAX_VISIBLE);
            const overflowTopics = childrenOfCurrent.slice(MAX_VISIBLE);
            return (
              <>
                {visibleTopics.map((topic) => (
                  <TopicPill
                    key={topic.id}
                    topic={topic}
                    isSelected={false}
                    onClick={() => handleTopicSelect(topic.id)}
                    variant="child"
                  />
                ))}
                {overflowTopics.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className={cn(
                        "flex items-center gap-1.5 px-4 py-2 rounded-full font-medium text-sm transition-all duration-300 shrink-0",
                        "bg-background/80 border border-muted-foreground/20",
                        "hover:scale-105 hover:border-primary/40 hover:bg-muted/50 active:scale-95"
                      )}>
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                        {t('more', { count: overflowTopics.length })}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-[160px]">
                      {overflowTopics.map((topic) => {
                        const title = 'title' in topic ? topic.title : topic.name;
                        return (
                          <DropdownMenuItem
                            key={topic.id}
                            onClick={() => handleTopicSelect(topic.id)}
                            className="cursor-pointer"
                          >
                            {title}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </>
            );
          })()}
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>
      {action && (
        <div className="shrink-0">
          {action}
        </div>
      )}
    </div>
  );
}
