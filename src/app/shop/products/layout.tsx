
'use client';

import Header from '@/components/layout/header';
import Chatbot from '@/components/shop/chatbot';
import { useUser } from '@/firebase';

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">{children}</main>
      {user && <Chatbot />}
    </div>
  );
}

