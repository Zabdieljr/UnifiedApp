
'use server';

import { getTopicCategoriesAction, TopicCategory } from '@/app/actions/topic-category-actions';
import { DeleteTopicCategoryButton } from '@/components/topics/delete-topic-category-button';
import { TopicCategoryDialog } from '@/components/topics/topic-category-dialog';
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
import { BookText } from 'lucide-react';
import Link from 'next/link';
import { SeedTopicCategoriesButton } from '@/components/topics/seed-topic-categories-button';

export default async function TopicCategoriesPage() {
  const { topicCategories, error } = await getTopicCategoriesAction();

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
            <div className='flex items-center gap-4'>
                <Link href="/topics">
                    <Button variant="outline">
                        &larr; Back to Topics
                    </Button>
                </Link>
                <h1 className="text-2xl font-bold">Manage Topic Categories</h1>
            </div>
            <TopicCategoryDialog />
        </div>

      {topicCategories && topicCategories.length === 0 && !error && (
        <SeedTopicCategoriesButton />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Existing Topic Categories</CardTitle>
          <CardDescription>
            Here are the topic categories currently defined in your system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <p className="text-destructive">{error}</p>}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topicCategories && topicCategories.length > 0 ? (
                topicCategories.map((category: TopicCategory) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>{category.description || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <TopicCategoryDialog topicCategory={category} />
                        <DeleteTopicCategoryButton categoryId={category.id} categoryName={category.name} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center">
                    No topic categories found.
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

