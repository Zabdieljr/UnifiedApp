
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { FirebaseClientProvider } from '@/firebase';
import { ThemeProvider } from '@/components/theme-provider';
import { BrandProvider } from '@/context/brand-context';
import { FontLoader } from '@/components/branding/font-loader';
import { PwaProvider } from '@/components/pwa/pwa-provider';
import { UpdateNotice } from '@/components/pwa/update-notice';
import { getBrandBasics } from '@/lib/brand/server-brand';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { LanguageSuggestion } from '@/components/i18n/language-suggestion';

// Title and description follow the brand (Branding settings), so every white-label brand shows
// its own name in the browser tab and in link previews.
export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandBasics();
  return {
    title: brand.name,
    description: brand.tagline,
    applicationName: brand.name,
    // Installed app on iPhone/iPad (Add to Home Screen): full screen, brand icon and title
    appleWebApp: { capable: true, title: brand.name, statusBarStyle: 'default' },
    icons: { apple: '/app-icon/180' },
    formatDetection: { telephone: false },
  };
}

// Phones: fit the screen edge to edge (notch-aware) and color the status bar with the brand
export async function generateViewport(): Promise<Viewport> {
  const brand = await getBrandBasics();
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: brand.primary,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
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
          <NextIntlClientProvider>
          <FirebaseClientProvider>
            <BrandProvider>
              <FontLoader />
              <PwaProvider />
              <UpdateNotice />
              <LanguageSuggestion />
              {children}
            </BrandProvider>
          </FirebaseClientProvider>
          </NextIntlClientProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

