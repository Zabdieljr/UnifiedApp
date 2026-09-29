
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { processKnowledgeBase } from '@/ai/flows/admin-uploads-knowledge-base';
import { Loader2, FileText, ShoppingBag, Tag, LayoutDashboard, ArrowLeft, ShieldCheck, DollarSign, Package, TrendingUp, AlertTriangle, Users } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Order, Product } from '@/lib/shop/products';

import { useUser } from '@/firebase/auth/use-user';
import { RouteGuard } from '@/components/auth/route-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const DEFAULT_KNOWLEDGE_BASE = `
Premium Select Naturals is a family-owned American company dedicated to providing the highest quality natural products.

When you mention a product that has a link, please format it as a clickable Markdown link.

- Our flagship product is Humic/Fulvic Minerals, which can be found at /products/humic-fulvic-minerals
- Other products include Formula H-7 (/products/formula-h7), Silver Mouth Spray (/products/silver-mouth-spray), and Black Seed Oil (/products/black-seed-oil).
- Shipping is free on all orders over $100. For orders under $100, standard shipping is $5.
- We have a 60-day money-back guarantee. Please contact customer support for assistance.
- Our products are cruelty-free and made with ethically sourced ingredients.
`;


export default function AdminPage() {
  const [knowledgeBase, setKnowledgeBase] = useState(() => {
    // Lazy initialization for useState to prevent race conditions with useEffect
    if (typeof window !== 'undefined') {
      try {
        const storedKb = localStorage.getItem('aetheria_knowledge_base');
        return storedKb || DEFAULT_KNOWLEDGE_BASE;
      } catch (error) {
        console.error("Failed to load from localStorage during init", error);
        return DEFAULT_KNOWLEDGE_BASE;
      }
    }
    return DEFAULT_KNOWLEDGE_BASE;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const result = await processKnowledgeBase(await getIdTokenOrThrow(), { documentContent: knowledgeBase });
      if (result.success) {
        localStorage.setItem('aetheria_knowledge_base', knowledgeBase);
        toast({
          title: 'Knowledge Base Updated',
          description: 'The chatbot will now use the new information.',
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error.message || 'Could not update the knowledge base.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const { user } = useUser();
  const [isRepairing, setIsRepairing] = useState(false);
  const firestore = useFirestore();

  // Dashboard Metrics
  const ordersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'orders') : null, [firestore]);
  const productsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'products') : null, [firestore]);
  const { data: orders } = useCollection<Order>(ordersQuery);
  const { data: products } = useCollection<Product>(productsQuery);

  const metrics = {
    totalOrders: orders?.length || 0,
    totalRevenue: orders?.reduce((sum, o) => sum + o.totalAmount, 0) || 0,
    lowStockProducts: products?.filter(p => p.stockQuantity <= 5).length || 0,
    activeProducts: products?.filter(p => p.status === 'active').length || 0,
  };

  const handleRepairPermissions = async () => {
    if (!user) return;
    setIsRepairing(true);
    try {
      const { setUserRole } = await import('@/ai/flows/set-user-role');
      const result = await setUserRole(await getIdTokenOrThrow(), {
        userId: user.uid,
        email: user.email || '',
        role: 'admin'
      });

      if (result.success) {
        toast({
          title: "Permissions Repaired",
          description: "Your Admin role has been restored. Please LOG OUT and LOG BACK IN.",
          duration: 6000
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Repair Failed",
        description: error.message
      });
    } finally {
      setIsRepairing(false);
    }
  };

  if (!isClient) {
    return null;
  }

  return (
    <RouteGuard feature="Users" action="view">
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="icon">
            <Link href="/shop">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Profile</span>
            </Link>
          </Button>
        </div>

        {user?.uid === "iXvua8JS8ebzijIz1WK2whrrV3m2" && (
          <Card className="border-yellow-500 bg-yellow-500/10 mb-8">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-yellow-600" />
                <div>
                  <h3 className="font-bold text-yellow-700 dark:text-yellow-400">Permissions Diagnostics</h3>
                  <p className="text-sm text-yellow-600/80">If you are seeing "Permission Denied" errors, your admin account claims might be missing.</p>
                </div>
              </div>
              <Button onClick={handleRepairPermissions} disabled={isRepairing} variant="default" className="bg-yellow-600 hover:bg-yellow-700 text-white border-none">
                {isRepairing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                Repair Admin Permissions
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Sales Overview Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalOrders}</div>
              <p className="text-xs text-muted-foreground">All time orders</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${metrics.totalRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Lifetime revenue</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.activeProducts}</div>
              <p className="text-xs text-muted-foreground">In your catalog</p>
            </CardContent>
          </Card>
          <Card className={metrics.lowStockProducts > 0 ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/20' : ''}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alert</CardTitle>
              <AlertTriangle className={`h-4 w-4 ${metrics.lowStockProducts > 0 ? 'text-orange-500' : 'text-muted-foreground'}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${metrics.lowStockProducts > 0 ? 'text-orange-600' : ''}`}>
                {metrics.lowStockProducts}
              </div>
              <p className="text-xs text-muted-foreground">Products with ≤5 units</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Content Management</CardTitle>
            <CardDescription>
              Manage editable content across your website, such as the homepage hero section.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <Link href="/shop/admin/studio">
              <Button className="bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                ✨ Aetheria Studio
              </Button>
            </Link>
            <Link href="/shop/admin/content">
              <Button variant="outline">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Manage Homepage
              </Button>
            </Link>
          </CardContent>

        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Shop Management</CardTitle>
            <CardDescription>
              Manage products, categories, discounts, and other store settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <Link href="/shop/admin/orders">
              <Button>
                <div className="mr-2 h-4 w-4 relative">
                  <ShoppingBag className="h-4 w-4" />
                  <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                </div>
                Manage Orders
              </Button>
            </Link>
            <Link href="/shop/admin/shop">
              <Button variant="outline">
                <ShoppingBag className="mr-2 h-4 w-4" />
                Manage Products
              </Button>
            </Link>
            <Link href="/shop/admin/shop/categories">
              <Button variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                Manage Categories
              </Button>
            </Link>
            <Link href="/shop/admin/shop/discounts">
              <Button variant="outline">
                <Tag className="mr-2 h-4 w-4" />
                Manage Codes & Cards
              </Button>
            </Link>
            <Link href="/shop/admin/transactions">
              <Button variant="outline">
                <DollarSign className="mr-2 h-4 w-4" />
                Transactions
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chatbot Management</CardTitle>
            <CardDescription>
              This content is used by the AI chatbot to answer customer questions.
              Update the text below and save your changes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={knowledgeBase}
              onChange={(e) => setKnowledgeBase(e.target.value)}
              rows={10}
              className="font-mono text-sm"
              placeholder="Enter knowledge base content here..."
            />
            <Button onClick={handleSave} disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? 'Saving...' : 'Save Knowledge Base'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </RouteGuard>
  );
}
