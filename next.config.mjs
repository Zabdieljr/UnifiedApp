// Unique stamp per build. Installed apps compare it with /api/version to offer "Update".
// (Not used as `deploymentId`: `next start` re-reads this file and would get a different value.)
// The build loads this file in several processes; the first one sets the stamp and the
// others (started later) inherit it, so every part of the build uses the same value.
process.env.APP_BUILD_STAMP ||= new Date().toISOString().replace(/[^0-9]/g, '');
const APP_VERSION = process.env.APP_BUILD_STAMP;

import createNextIntlPlugin from 'next-intl/plugin';

// Translations (English / Spanish): see src/i18n/request.ts
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  env: {
    NEXT_PUBLIC_APP_VERSION: APP_VERSION,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
        port: '',
        pathname: `/**`,
      },
      {
        protocol: 'https',
        hostname: 'www.agricorp.com',
        port: '',
        pathname: `/**`,
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'encrypted-tbn0.gstatic.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.youtube.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        port: '',
        pathname: '/**',
      },
      {
        // Academy seed data uses GitHub avatar URLs (e.g. https://github.com/shadcn.png)
        protocol: 'https',
        hostname: 'github.com',
        port: '',
        pathname: '/**',
      }
    ],
  },
  async headers() {
    return [
      // Service worker: always revalidate so app updates reach installed apps immediately
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'unsafe-none',
          },
          // ============================================
          // SECURITY HEADERS
          // ============================================
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN', // Prevents clickjacking
          },
          {
            // HSTS: Force HTTPS for 1 year, include subdomains
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff', // Prevents MIME type sniffing
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block', // Legacy XSS protection (still useful for older browsers)
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(self)', // Restrict powerful features
          },
          {
            // Allow popups (Google Sign-In) to communicate back to the opener
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          // Content-Security-Policy: ENFORCED
          // Monitor console for violations and adjust as needed
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.youtube.com https://www.google.com https://www.gstatic.com https://*.firebaseio.com https://apis.google.com https://accounts.google.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https: http:",
              "font-src 'self' https://fonts.gstatic.com",
              "frame-src 'self' https://js.stripe.com https://www.youtube.com https://www.google.com https://accounts.google.com https://*.firebaseapp.com",
              "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://firebasestorage.googleapis.com https://api.stripe.com https://www.youtube.com https://*.google.com https://accounts.google.com https://apis.google.com",
              "media-src 'self' blob: https://firebasestorage.googleapis.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "upgrade-insecure-requests",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
