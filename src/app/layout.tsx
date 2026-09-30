
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { FirebaseClientProvider } from '@/firebase';
import { ThemeProvider } from '@/components/theme-provider';
import { BrandProvider } from '@/context/brand-context';
import { FontLoader } from '@/components/branding/font-loader';

// Title and description follow the brand (Branding settings), so every white-label brand shows
// its own name in the browser tab and in link previews.
export async function generateMetadata(): Promise<Metadata> {
  const fallback: Metadata = {
    title: 'Community',
    description: 'Community, live events, learning and more in one app',
  };
  try {
    const { adminDb } = await import('@/firebase/admin');
    const identity = (await adminDb.doc('settings/brand').get()).data()?.identity;
    if (!identity?.name) return fallback;
    return {
      title: identity.name,
      description: identity.tagline || fallback.description,
      ...(identity.faviconUrl ? { icons: { icon: identity.faviconUrl } } : {}),
    };
  } catch {
    return fallback;
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseClientProvider>
            <BrandProvider>
              <FontLoader />
              {children}
            </BrandProvider>
          </FirebaseClientProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

