/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== 'production';

// What the browser may load. Anything not listed is blocked, which limits the damage of an injected script.
const csp = [
  "default-src 'self'",
  // Next.js adds small inline scripts; dev mode also needs eval for fast refresh.
  // 'wasm-unsafe-eval' lets the receipt OCR engine compile its WebAssembly; it does not allow JS eval.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // *.r2.cloudflarestorage.com: payment receipts open through a short-lived signed link to the private bucket.
  "img-src 'self' data: blob: https://images.unsplash.com https://*.r2.dev https://*.r2.cloudflarestorage.com",
  // Trip and landing videos may be pasted links to any https host.
  "media-src 'self' blob: https:",
  "font-src 'self'",
  // Direct uploads go to R2 through presigned links.
  `connect-src 'self' https://*.r2.cloudflarestorage.com${isDev ? ' ws: wss:' : ''}`,
  "frame-src 'none'",
  // No other site may show these pages in a frame (stops clickjacking on admin pages).
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Browsers remember to use HTTPS only. Production only, so localhost keeps working over http.
  ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    // Only hosts we serve photos from. A wildcard here would let anyone use our image optimizer
    // as a free proxy (and is part of several Next.js security advisories).
    // When R2 gets a custom domain, add it here.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.r2.dev',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // Old URLs. Answered before any page or function runs (307, so nothing is cached for good).
  async redirects() {
    return [
      // Payments live on the merged "Bookings & payments" page (ADR-017). Old links land on the review tab.
      { source: '/admin/payments', destination: '/admin/bookings?tab=review', permanent: false },
      // Login and sign-up are a side panel on the landing page. The query passes through, so
      // /login?next=/my-bookings opens the panel and goes there after logging in (the landing page
      // checks `next` with safeNext before using it).
      { source: '/login', destination: '/?auth=login', permanent: false },
      { source: '/register', destination: '/?auth=signup', permanent: false },
      // Booking happens in a dialog on the trip page. Old /book links land there with it open.
      { source: '/book/:id', destination: '/adventures/:id?book=1', permanent: false },
    ];
  },
}

module.exports = nextConfig
