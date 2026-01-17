
'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Pen, Trash2, ToggleLeft, ToggleRight, Warehouse, ExternalLink, Leaf, Info } from 'lucide-react';
import type { Product, Category } from '@/lib/products';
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
import { deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';


interface ProductTableProps {
  products: Product[] | null;
  isLoading: boolean;
  onEdit: (product: Product) => void;
  onEditStock: (product: Product) => void;
  onEditIngredients: (product: Product) => void;
  onEditInfoBox: (product: Product) => void;
}

export function ProductTable({
  products,
  isLoading,
  onEdit,
  onEditStock,
  onEditIngredients,
  onEditInfoBox,
}: ProductTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'categories') : null, [firestore]);
  const { data: categories } = useCollection<Category>(categoriesQuery);

  const categoryMap = useMemo(() => {
    if (!categories) return {};
    return categories.reduce((acc, category) => {
      acc[category.id] = category.name;
      return acc;
    }, {} as Record<string, string>);
  }, [categories]);

  const handleDelete = () => {
    if (!deleteTarget || !firestore) return;
    const docRef = doc(firestore, 'products', deleteTarget.id);
    deleteDocumentNonBlocking(docRef);
    toast({
      title: 'Product Deleted',
      description: `${deleteTarget.name} has been removed.`,
    })
    setDeleteTarget(null);
  };

  const handleToggleStatus = (product: Product) => {
    if (!firestore) return;
    const newStatus = product.status === 'active' ? 'draft' : 'active';
    const docRef = doc(firestore, 'products', product.id);
    updateDocumentNonBlocking(docRef, { status: newStatus });
    toast({
      title: 'Product Status Updated',
      description: `${product.name} is now ${newStatus}.`,
    })
  }

  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);

  const handleSelectAll = (checked: boolean) => {
    if (checked && products) {
      setSelectedProducts(products.map(p => p.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleSelectOne = (checked: boolean, productId: string) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, productId]);
    } else {
      setSelectedProducts(prev => prev.filter(id => id !== productId));
    }
  };

  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  const handleBulkDelete = async () => {
    if (!firestore || selectedProducts.length === 0) return;
    setBulkActionLoading(true);
    try {
      // In a real app we might want to batch these or use a cloud function
      // For now, simpler map is okay for small batches
      await Promise.all(selectedProducts.map(id => {
        const docRef = doc(firestore, 'products', id);
        return deleteDocumentNonBlocking(docRef);
      }));
      toast({
        title: "Bulk Delete Successful",
        description: `Deleted ${selectedProducts.length} products.`,
      });
      setSelectedProducts([]);
    } catch (error) {
      console.error("Bulk delete failed", error);
      toast({
        variant: "destructive",
        title: "Bulk Delete Failed",
        description: "Some products could not be deleted."
      })
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkStatus = async (status: 'active' | 'draft') => {
    if (!firestore || selectedProducts.length === 0) return;
    setBulkActionLoading(true);
    try {
      await Promise.all(selectedProducts.map(id => {
        const docRef = doc(firestore, 'products', id);
        return updateDocumentNonBlocking(docRef, { status });
      }));
      toast({
        title: "Bulk Status Updated",
        description: `Updated status to ${status} for ${selectedProducts.length} products.`,
      });
      setSelectedProducts([]);
    } catch (error) {
      console.error("Bulk status update failed", error);
      toast({
        variant: "destructive",
        title: "Bulk Update Failed",
        description: "Some products could not be updated."
      })
    } finally {
      setBulkActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Skeleton className="h-4 w-4" />
              </TableHead>
              <TableHead className="w-[300px]">Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="w-12">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="h-4 w-4" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-48" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-6 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-24" />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton className="h-5 w-16 ml-auto" />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton className="h-5 w-12 ml-auto" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-8 w-8 ml-auto" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <>
      {selectedProducts.length > 0 && (
        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border mb-4">
          <span className="font-medium text-sm">{selectedProducts.length} selected</span>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('active')} disabled={bulkActionLoading}>
              Set Active
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('draft')} disabled={bulkActionLoading}>
              Set Draft
            </Button>
            <Button variant="destructive" size="sm" onClick={handleBulkDelete} disabled={bulkActionLoading}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Selected
            </Button>
          </div>
        </div>
      )}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={!!(products && products.length > 0 && selectedProducts.length === products.length)}
                  onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead className="w-[300px]">Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products && products.length > 0 ? (
              products.map((product) => (
                <TableRow key={product.id} data-state={selectedProducts.includes(product.id) && "selected"}>
                  <TableCell>
                    <Checkbox
                      checked={selectedProducts.includes(product.id)}
                      onCheckedChange={(checked) => handleSelectOne(checked as boolean, product.id)}
                      aria-label="Select row"
                    />
                  </TableCell>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                  <TableCell>
                    <Badge variant={product.status === 'active' ? 'default' : 'secondary'} className={cn(product.status === 'active' && 'bg-green-600')}>
                      {product.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{categoryMap[product.categoryId] || product.categoryId}</TableCell>
                  <TableCell className="text-right">
                    ${product.price.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {product.stockQuantity ?? 'N/A'}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem asChild>
                          <Link href={`/shop/products/${product.id}`}>
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Preview
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(product)}>
                          <Pen className="mr-2 h-4 w-4" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEditStock(product)}>
                          <Warehouse className="mr-2 h-4 w-4" />
                          Update Stock
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEditIngredients(product)}>
                          <Leaf className="mr-2 h-4 w-4" />
                          Manage Ingredients
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEditInfoBox(product)}>
                          <Info className="mr-2 h-4 w-4" />
                          Manage Info Box
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleToggleStatus(product)}>
                          {product.status === 'active' ? (
                            <ToggleLeft className="mr-2 h-4 w-4" />
                          ) : (
                            <ToggleRight className="mr-2 h-4 w-4" />
                          )}
                          <span>{product.status === 'active' ? 'Set as Draft' : 'Set as Active'}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive focus:bg-destructive/10"
                          onClick={() => setDeleteTarget(product)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-24 text-center text-muted-foreground"
                >
                  No products found. Try seeding the database or creating a new
                  product.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <AlertDialog open={!!deleteTarget} onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the product "{deleteTarget?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

