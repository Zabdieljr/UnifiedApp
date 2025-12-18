
'use server';

import { getContentCategoriesAction, ContentCategory } from '@/app/actions/content-meta-actions';
import { DeleteContentMetaButton } from '@/components/contents/delete-content-meta-button';
import { ContentMetaDialog } from '@/components/contents/content-meta-dialog';
import { SeedContentMetaButton } from '@/components/contents/seed-content-meta-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Link from 'next/link';

export default async function ContentCategoriesPage() {
  const { categories, error } = await getContentCategoriesAction();

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
            <div className='flex items-center gap-4'>
                <Link href="/contents">
                    <Button variant="outline">
                        &larr; Back to Contents
                    </Button>
                </Link>
                <h1 className="text-2xl font-bold">Manage Content Categories</h1>
            </div>
            <div className='flex items-center gap-2'>
              {categories && categories.length > 0 && !error && (
                <SeedContentMetaButton type="category" />
              )}
              <ContentMetaDialog type="category" />
            </div>
        </div>

      {categories && categories.length === 0 && !error && (
        <Card className="mt-6">
            <CardHeader>
                <CardTitle>No Categories Found</CardTitle>
                <CardDescription>Your content needs categories. You can seed sample data to get started.</CardDescription>
            </CardHeader>
            <CardContent>
                <SeedContentMetaButton type="category" />
            </CardContent>
        </Card>
      )}

      {categories && categories.length > 0 && (
        <Card>
            <CardHeader>
            <CardTitle>Existing Content Categories</CardTitle>
            <CardDescription>
                Here are the content categories currently defined in your system.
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
                {categories.map((category: ContentCategory) => (
                    <TableRow key={category.id}>
                        <TableCell className="font-medium">{category.name}</TableCell>
                        <TableCell>{category.description || 'N/A'}</TableCell>
                        <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                            <ContentMetaDialog type="category" item={category} />
                            <DeleteContentMetaButton type="category" itemId={category.id} itemName={category.name} />
                        </div>
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      )}
    </div>
  );
}

