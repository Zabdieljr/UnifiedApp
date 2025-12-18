
'use client';

import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { SubtopicsTable } from '@/components/subtopics/subtopics-table';
import { getSubTopics, type SubTopic } from '@/app/actions/subtopic-actions';
import { AddSubtopicDialog } from '@/components/subtopics/add-subtopic-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';


export default function SubTopicsPage() {
    const params = useParams();
    const router = useRouter();
    const topicId = params.topicId as string;
    
    const [subTopics, setSubTopics] = useState<SubTopic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSubTopics = useCallback(async () => {
        if (!topicId) return;
        setLoading(true);
        setError(null);
        try {
          const result = await getSubTopics(topicId);
          if (result.error) {
              setError(result.error);
          } else if (result.subTopics) {
              setSubTopics(result.subTopics);
          }
        } catch (err: any) {
          setError(err.message || "An unexpected error occurred.")
        } finally {
          setLoading(false);
        }
    }, [topicId]);

    useEffect(() => {
        fetchSubTopics();
    }, [fetchSubTopics]);


    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/topics">Main Topics</Link>
                    </Button>
                    <Button variant="secondary" disabled>Sub-Topics</Button>
                </div>
                <div className="flex items-center gap-2">
                    <Button asChild>
                        <Link href="/topics/categories">Manage Categories</Link>
                    </Button>
                    <AddSubtopicDialog 
                      topicId={topicId} 
                      onSubtopicAdded={fetchSubTopics}
                      triggerButton={<Button>Add Sub-Topic</Button>}
                    />
                </div>
            </div>
            
            <div className="border rounded-lg">
                {loading ? (
                    <div className="space-y-2 p-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className="flex items-center justify-between p-2">
                              <Skeleton className="h-5 w-1/3" />
                              <Skeleton className="h-8 w-24" />
                          </div>
                      ))}
                    </div>
                ) : error ? (
                    <Alert variant="destructive" className="m-4">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Error Loading Sub-topics</AlertTitle>
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                ) : (
                    <SubtopicsTable 
                        subTopics={subTopics} 
                        topicId={topicId}
                        onActionComplete={fetchSubTopics}
                    />
                )}
            </div>
        </div>
    );
}
