import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GokType: Learn to type like a programmer',
    short_name: 'GokType',
    description:
      'A touch typing course for developers, with animated hands and real code.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f4f7',
    theme_color: '#f3f4f7',
    icons: [
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
