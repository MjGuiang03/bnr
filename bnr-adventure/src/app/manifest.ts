import type { MetadataRoute } from 'next';

// Web app manifest. iPhone and iPad need it, opened from the Home Screen, to receive push notifications.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Biyahe ni Ray',
    short_name: 'Biyahe ni Ray',
    description: 'Mountain, island and heritage adventures across the Philippines.',
    start_url: '/home',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f5f3',
    theme_color: '#183a2b',
    icons: [{ src: '/logo.png', sizes: '256x256', type: 'image/png', purpose: 'any' }],
  };
}
