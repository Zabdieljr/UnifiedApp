
'use client';

import Chatbot from '@/components/shop/chatbot';
import { CartSidebar } from '@/components/shop/cart-sidebar';
import { Suspense } from 'react';
import { AffiliateRefHandler } from './_components/affiliate-ref-handler';
import { useUser } from '@/firebase';

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();

  return (
    <>
      <Suspense fallback={null}>
        <AffiliateRefHandler />
      </Suspense>
      <div className="flex gap-6">
        <div className="flex-1 min-w-0">
          {children}
        </div>
        <CartSidebar />
      </div>
      {user && <Chatbot />}
    </>
  );
}
