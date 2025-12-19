
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle, FileText, Tag, Loader2, Database, Trash2, ArrowLeft, Package } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, getDocs } from 'firebase/firestore';
import type { Product } from '@/lib/products';
import { getSeedProducts, categories, features, testimonials, heroContent } from '@/lib/seed';
import { setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { ProductTable } from './_components/product-table';
import { ProductFormDialog } from './_components/product-form-dialog';
import { UpdateStockDialog } from './_components/update-stock-dialog';
import { IngredientsFormDialog } from './_components/ingredients-form-dialog';
import { InfoBoxFormDialog } from './_components/info-box-form-dialog';
import Link from 'next/link';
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


export default function AdminShopPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [isIngredientsDialogOpen, setIsIngredientsDialogOpen] = useState(false);
  const [isInfoBoxDialogOpen, setIsInfoBoxDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [purgeAlert, setPurgeAlert] = useState<boolean>(false);

  const firestore = useFirestore();
  const { toast } = useToast();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading } = useCollection<Product>(productsQuery);

  const handleCreate = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const handleEditStock = (product: Product) => {
    setEditingProduct(product);
    setIsStockDialogOpen(true);
  };

  const handleEditIngredients = (product: Product) => {
    setEditingProduct(product);
    setIsIngredientsDialogOpen(true);
  };

  const handleEditInfoBox = (product: Product) => {
    setEditingProduct(product);
    setIsInfoBoxDialogOpen(true);
  };

  const handleSeedDatabase = () => {
    if (!firestore) {
      toast({ variant: "destructive", title: "Firestore not available." });
      return;
    }
    setIsSeeding(true);
    try {
      // Seed products
      const productsCollectionRef = collection(firestore, 'products');
      const seedProducts = getSeedProducts();
      seedProducts.forEach(item => {
        const docRef = doc(productsCollectionRef, item.id);
        setDocumentNonBlocking(docRef, item, { merge: true });
      });

      // Seed categories
      const categoriesCollectionRef = collection(firestore, 'categories');
      categories.forEach(item => {
        const docRef = doc(categoriesCollectionRef, item.id);
        setDocumentNonBlocking(docRef, item, { merge: true });
      });

      // Seed features
      const featuresCollectionRef = collection(firestore, 'features');
      features.forEach(item => {
        const docRef = doc(featuresCollectionRef, item.id);
        setDocumentNonBlocking(docRef, item, { merge: true });
      });

      // Seed testimonials
      const testimonialsCollectionRef = collection(firestore, 'testimonials');
      testimonials.forEach(item => {
        const docRef = doc(testimonialsCollectionRef, item.id);
        setDocumentNonBlocking(docRef, item, { merge: true });
      });

      // Seed homepage content
      const homepageContentRef = doc(firestore, 'homepage_content', 'hero-section');
      setDocumentNonBlocking(homepageContentRef, heroContent(), { merge: true });

      toast({
        title: 'Database Seeding Initiated',
        description: `Default products, categories, and content are being added.`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Database Seeding Failed",
        description: error.message || `Could not seed database.`,
      });
    } finally {
      setTimeout(() => setIsSeeding(false), 1000);
    }
  }

  const handlePurgeProducts = async () => {
    setPurgeAlert(false);
    setIsPurging(true);
    try {
      if (!firestore) throw new Error("Firestore is not initialized.");

      const ref = collection(firestore, 'products');
      const querySnapshot = await getDocs(ref);

      if (querySnapshot.empty) {
        toast({
          title: `No Products to Purge`,
          description: `The products collection is already empty.`,
        });
        setIsPurging(false);
        return;
      }

      querySnapshot.forEach(docSnapshot => {
        deleteDocumentNonBlocking(docSnapshot.ref);
      });

      toast({
        title: `Products Purge Initiated`,
        description: `${querySnapshot.size} products are being deleted.`,
      });

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: `Products Purge Failed`,
        description: error.message || "An unexpected error occurred during purging.",
      });
    } finally {
      setTimeout(() => setIsPurging(false), 1000);
    }
  };


  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="icon">
            <Link href="/shop/admin">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Admin</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <span className="mr-2">Back to Site</span>
              <Package className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Shop Management</h1>
            <p className="text-muted-foreground">
              Manage all aspects of your e-commerce store.
            </p>
          </div>
        </div>
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Product
        </Button>
      </div>

      <Accordion type="single" collapsible>
        <AccordionItem value="item-1">
          <AccordionTrigger>Database Tools</AccordionTrigger>
          <AccordionContent>
            <Card className="border-none shadow-none">
              <CardHeader className="p-2">
                <CardDescription>
                  Use these tools to populate your database with sample data or clear existing collections.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-2 flex flex-wrap gap-4">
                <Button variant="outline" onClick={handleSeedDatabase} disabled={isSeeding}>
                  {isSeeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
                  {isSeeding ? 'Seeding...' : 'Seed Database'}
                </Button>
                <Button variant="destructive" onClick={() => setPurgeAlert(true)} disabled={isPurging}>
                  {isPurging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  {isPurging ? 'Purging...' : 'Purge Products'}
                </Button>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>


      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <CardTitle>All Products</CardTitle>
            <CardDescription>
              A list of all products currently available in your shop.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ProductTable
            products={products}
            isLoading={isLoading}
            onEdit={handleEdit}
            onEditStock={handleEditStock}
            onEditIngredients={handleEditIngredients}
            onEditInfoBox={handleEditInfoBox}
          />
        </CardContent>
      </Card>

      <ProductFormDialog
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        product={editingProduct}
      />

      <UpdateStockDialog
        isOpen={isStockDialogOpen}
        onOpenChange={setIsStockDialogOpen}
        product={editingProduct}
      />

      <IngredientsFormDialog
        isOpen={isIngredientsDialogOpen}
        onOpenChange={setIsIngredientsDialogOpen}
        product={editingProduct}
      />

      <InfoBoxFormDialog
        isOpen={isInfoBoxDialogOpen}
        onOpenChange={setIsInfoBoxDialogOpen}
        product={editingProduct}
      />

      <AlertDialog open={purgeAlert} onOpenChange={setPurgeAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all products from the database. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePurgeProducts} className="bg-destructive hover:bg-destructive/90">
              {isPurging && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Purge
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
