
'use server';

import { getContentTypesAction, ContentType } from '@/app/actions/content-meta-actions';
import { DeleteContentMetaButton } from '@/components/contents/delete-content-meta-button';
import { ContentMetaDialog } from '@/components/contents/content-meta-dialog';
import { SeedContentMetaButton } from '@/components/contents/seed-content-meta-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Link from 'next/link';

export default async function ContentTypesPage() {
  const { types, error } = await getContentTypesAction();

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
            <div className='flex items-center gap-4'>
                <Link href="/contents">
                    <Button variant="outline">
                        &larr; Back to Contents
                    </Button>
                </Link>
                <h1 className="text-2xl font-bold">Manage Content Types</h1>
            </div>
            <div className='flex items-center gap-2'>
              {types && types.length > 0 && !error && (
                <SeedContentMetaButton type="type" />
              )}
              <ContentMetaDialog type="type" />
            </div>
        </div>

      {types && types.length === 0 && !error && (
         <Card className="mt-6">
            <CardHeader>
                <CardTitle>No Content Types Found</CardTitle>
                <CardDescription>Your content needs types. You can seed sample data to get started.</CardDescription>
            </CardHeader>
            <CardContent>
                <SeedContentMetaButton type="type" />
            </CardContent>
        </Card>
      )}
      
      {types && types.length > 0 && (
        <Card>
            <CardHeader>
            <CardTitle>Existing Content Types</CardTitle>
            <CardDescription>
                Here are the content types currently defined in your system.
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
                {types.map((type: ContentType) => (
                    <TableRow key={type.id}>
                        <TableCell className="font-medium">{type.name}</TableCell>
                        <TableCell>{type.description || 'N/A'}</TableCell>
                        <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                            <ContentMetaDialog type="type" item={type} />
                            <DeleteContentMetaButton type="type" itemId={type.id} itemName={type.name} />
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

