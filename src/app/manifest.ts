import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Goktype: Learn to type like a programmer',
    short_name: 'Goktype',
    description:
      'A touch typing course for developers, with animated hands and real code.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffd21e',
    theme_color: '#ffd21e',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
