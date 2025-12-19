
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle, ArrowLeft, Trash2, Pen, Copy, Eye } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import type { PromoCode } from '@/lib/products';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { DiscountFormDialog } from './_components/discount-form-dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { GiftCardPreviewDialog } from './_components/gift-card-preview-dialog';


export default function AdminDiscountsPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [editingPromoCode, setEditingPromoCode] = useState<PromoCode | null>(null);
  const [previewingGiftCard, setPreviewingGiftCard] = useState<PromoCode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromoCode | null>(null);

  const firestore = useFirestore();
  const { toast } = useToast();

  const discountsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'discounts') : null),
    [firestore]
  );
  const { data: promoCodes, isLoading } = useCollection<PromoCode>(discountsQuery);

  const handleCreate = () => {
    setEditingPromoCode(null);
    setIsFormOpen(true);
  };

  const handleEdit = (promoCode: PromoCode) => {
    setEditingPromoCode(promoCode);
    setIsFormOpen(true);
  };

  const handlePreview = (giftCard: PromoCode) => {
    setPreviewingGiftCard(giftCard);
    setIsPreviewOpen(true);
  }

  const handleDelete = () => {
    if (!deleteTarget || !firestore) return;
    const docRef = doc(firestore, 'discounts', deleteTarget.id);
    deleteDocumentNonBlocking(docRef);
    toast({
      title: 'Code Deleted',
      description: `Code "${deleteTarget.code}" has been removed.`,
    })
    setDeleteTarget(null);
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Code Copied!', description: 'The gift card code has been copied to your clipboard.' });
  }

  const renderTable = (codes: PromoCode[], type: 'discount' | 'gift_card') => (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Value / Balance</TableHead>
            {type === 'gift_card' && <TableHead>Valid Thru</TableHead>}
            <TableHead>Status</TableHead>
            <TableHead className="w-12 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && Array.from({ length: 3 }).map((_, i) => (
            <TableRow key={i}>
              <TableCell><Skeleton className="h-5 w-32" /></TableCell>
              <TableCell><Skeleton className="h-5 w-16" /></TableCell>
              {type === 'gift_card' && <TableCell><Skeleton className="h-5 w-12" /></TableCell>}
              <TableCell><Skeleton className="h-6 w-20" /></TableCell>
              <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
            </TableRow>
          ))}
          {!isLoading && codes && codes.length > 0 ? (
            codes.map((promo) => (
              <TableRow key={promo.id}>
                <TableCell className="font-medium font-mono text-sm">
                  <div className="flex items-center gap-2">
                    <span>{promo.code}</span>
                    {type === 'gift_card' && (
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={() => handleCopyToClipboard(promo.code)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {promo.type === 'percentage'
                    ? `${promo.value}%`
                    : `$${(type === 'gift_card' ? promo.balance : promo.value)?.toFixed(2)}`
                  }
                  {type === 'gift_card' && <span className="text-xs text-muted-foreground"> / ${promo.initialValue?.toFixed(2)}</span>}
                </TableCell>
                {type === 'gift_card' && <TableCell>{promo.validThru}</TableCell>}
                <TableCell>
                  <Badge variant={promo.status === 'active' ? 'default' : 'secondary'} className={cn(promo.status === 'active' && 'bg-green-600')}>
                    {promo.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    {type === 'gift_card' && (
                      <Button variant="ghost" size="icon" onClick={() => handlePreview(promo)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(promo)}>
                      <Pen className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(promo)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            !isLoading && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  No {type === 'discount' ? 'discount codes' : 'gift cards'} found.
                </TableCell>
              </TableRow>
            )
          )}
        </TableBody>
      </Table>
    </div>
  );

  const discountCodes = promoCodes?.filter(p => p.promoType === 'discount') || [];
  const giftCards = promoCodes?.filter(p => p.promoType === 'gift_card') || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className='flex items-center gap-4'>
          <Button asChild variant="outline" size="icon">
            <Link href="/shop/admin">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Admin</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Discounts & Gift Cards</h1>
            <p className="text-muted-foreground">
              Manage your discount codes and gift cards.
            </p>
          </div>
        </div>
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Code
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <Tabs defaultValue="discounts">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="discounts">Discount Codes</TabsTrigger>
              <TabsTrigger value="gift_cards">Gift Cards</TabsTrigger>
            </TabsList>
            <TabsContent value="discounts" className="mt-6">
              {renderTable(discountCodes, 'discount')}
            </TabsContent>
            <TabsContent value="gift_cards" className="mt-6">
              {renderTable(giftCards, 'gift_card')}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <DiscountFormDialog
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        discount={editingPromoCode}
      />

      <GiftCardPreviewDialog
        isOpen={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        discount={previewingGiftCard}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the code "{deleteTarget?.code}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
