
'use server';

import { getPestTypesAction } from '@/app/actions';
import { DeletePestTypeButton } from '@/components/delete-pest-type-button';
import { PestTypeDialog } from '@/components/pest-type-dialog';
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
import { Bug } from 'lucide-react';
import Link from 'next/link';
import { SeedPestTypesButton } from '@/components/seed-pest-types-button';

export interface PestType {
  id: string;
  name: string;
  description?: string;
}

export default async function PestTypesPage() {
  const { pestTypes, error } = await getPestTypesAction();

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
            <div className='flex items-center gap-4'>
                <Link href="/pests">
                    <Button variant="outline">
                        &larr; Back to Pests
                    </Button>
                </Link>
                <h1 className="text-2xl font-bold">Manage Pest Types</h1>
            </div>
            <PestTypeDialog />
        </div>

      {pestTypes && pestTypes.length === 0 && !error && (
        <SeedPestTypesButton />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Existing Pest Types</CardTitle>
          <CardDescription>
            Here are the pest types currently defined in your system.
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
              {pestTypes && pestTypes.length > 0 ? (
                pestTypes.map((type) => (
                  <TableRow key={type.id}>
                    <TableCell className="font-medium">{type.name}</TableCell>
                    <TableCell>{type.description || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <PestTypeDialog pestType={type} />
                        <DeletePestTypeButton pestTypeId={type.id} pestTypeName={type.name} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center">
                    No pest types found. Click the seed button to add sample data.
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

