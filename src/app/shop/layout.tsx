
'use client';

import Header from '@/components/layout/header';
import Chatbot from '@/components/shop/chatbot';
import { Suspense } from 'react';
import { AffiliateRefHandler } from './_components/affiliate-ref-handler';
import { useUser } from '@/firebase';
import { CartProvider } from '@/lib/shop/cart-context';

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();

  return (
    <CartProvider>
      <div className="flex flex-col min-h-screen bg-background text-foreground">
        <Suspense fallback={null}>
          <AffiliateRefHandler />
        </Suspense>
        <Header />
        <main className="flex-grow">{children}</main>
        {user && <Chatbot />}
      </div>
    </CartProvider>
  );
}

