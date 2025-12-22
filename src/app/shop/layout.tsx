
'use client';

import Header from '@/components/layout/header';
import Chatbot from '@/components/shop/chatbot';
import { Suspense } from 'react';
import { AffiliateRefHandler } from './_components/affiliate-ref-handler';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { CartProvider } from '@/lib/shop/cart-context';
import { FavoritesProvider } from '@/lib/shop/favorites-context';
import { doc } from 'firebase/firestore';
import type { SiteConfig } from '@/components/shop/studio/studio-provider';

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const firestore = useFirestore();

  // Fetch site config from Firestore
  const siteConfigRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'site_config', 'global') : null),
    [firestore]
  );
  const { data: siteConfig } = useDoc<SiteConfig>(siteConfigRef);

  return (
    <CartProvider>
      <FavoritesProvider>
        <div className="flex flex-col min-h-screen bg-background text-foreground">
          <Suspense fallback={null}>
            <AffiliateRefHandler />
          </Suspense>
          <Header config={siteConfig?.header} />
          <main className="flex-grow">{children}</main>
          {user && <Chatbot />}
        </div>
      </FavoritesProvider>
    </CartProvider>
  );
}

