
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle, Database } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { seedContentCategoriesAction, seedContentTypesAction } from '@/app/actions/content-meta-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface SeedContentMetaButtonProps {
    type: 'category' | 'type';
}

export function SeedContentMetaButton({ type }: SeedContentMetaButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const typeName = type === 'category' ? 'Categories' : 'Types';

  const handleSeed = async () => {
    setIsSeeding(true);
    setError(null);
    try {
      const action = type === 'category' ? seedContentCategoriesAction : seedContentTypesAction;
      const result = await action(await getIdTokenOrThrow());
      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Database Seeded',
          description: result.message || `Sample content ${typeName.toLowerCase()} have been added.`,
        });
        router.refresh();
      }
    } catch (e: any) {
      setError('An unexpected error occurred during seeding.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <Card className="bg-secondary">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Your Content {typeName} Database is Empty
        </CardTitle>
        <CardDescription>
            Would you like to add some sample content {typeName.toLowerCase()} to get started?
        </CardDescription>
      </CardHeader>
      <CardContent>
         {error && (
            <Alert variant="destructive" className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Seeding Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}
        <Button onClick={handleSeed} disabled={isSeeding}>
          {isSeeding ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Seeding...
            </>
          ) : (
            `Seed Sample ${typeName}`
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

