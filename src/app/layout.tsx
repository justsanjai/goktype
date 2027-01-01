import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, National_Park } from 'next/font/google';
import './globals.css';
import { getThemeBootScript } from '@/lib/constants/themes';
import { SETTINGS_KEY } from '@/lib/storage/localStorage';

// Cut like the lettering routed into signs, and into the keycaps of older keyboards.
const display = National_Park({
  variable: '--font-display-face',
  subsets: ['latin'],
  display: 'swap',
});

const mono = JetBrains_Mono({
  variable: '--font-mono-face',
  subsets: ['latin'],
  display: 'swap',
});

const siteUrl = 'https://typing.gokgok.in';

export const viewport: Viewport = {
  themeColor: '#ffd21e',
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Goktype: Learn to type like a programmer',
    template: '%s | Goktype',
  },
  description:
    'A free touch typing course for developers. Start with two keys, follow the animated hands, and work up to brackets, operators and real code in 15 languages and tools.',
  applicationName: 'Goktype',
  authors: [{ name: 'Sanjai Gandhi', url: 'https://github.com/justsanjai' }],
  generator: 'Next.js',
  keywords: [
    'learn touch typing',
    'typing course for programmers',
    'typing practice for developers',
    'code typing practice',
    'typing test',
    'speed typing test',
    'wpm test',
    'touch typing practice',
    'finger position typing trainer',
    'mechanical keyboard sounds typing',
    'holy panda typing sound',
    'goktype',
    'gokgok.in typing',
    'words per minute test',
    'free online typing practice',
    'developer typing test',
  ],
  creator: 'Sanjai Gandhi',
  publisher: 'gokgok.in',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Goktype: Learn to type like a programmer',
    description:
      'A free touch typing course for developers. Start with two keys, follow the animated hands, and work up to brackets, operators and real code in 15 languages and tools.',
    url: siteUrl,
    siteName: 'Goktype',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Goktype: Learn to type like a programmer',
    description:
      'A free touch typing course for developers. Start with two keys, follow the animated hands, and work up to brackets, operators and real code in 15 languages and tools.',
    creator: '@SANJAI_GANDHI_0',
  },
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Schema.org Structured Data
  const jsonLdWebapp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Goktype',
    url: siteUrl,
    description:
      'A free touch typing course for developers. Start with two keys, follow the animated hands, and work up to brackets, operators and real code in 15 languages and tools.',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript',
    inLanguage: 'en',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    author: {
      '@type': 'Person',
      name: 'Sanjai Gandhi',
      url: 'https://github.com/justsanjai',
    },
  };

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How is WPM calculated on Goktype?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'WPM is calculated using the international standard: (All Correct Keystrokes / 5) / (Elapsed Time in Minutes). One word is defined as 5 characters.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does Goktype show which finger to use?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Every lesson shows a keyboard with a pair of hands on it. The finger for the next key moves to that key, and the opposite little finger holds Shift when it is needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does Goktype have mechanical keyboard sounds?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! Goktype features Web Audio API sound synthesis for Holy Panda (Thock), Cherry MX Blue (Clicky), Cherry MX Brown (Tactile), vintage typewriter, and 8-bit beeps.',
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeBootScript(SETTINGS_KEY) }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebapp) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg-color)] text-[var(--text-color)]">
        {children}
      </body>
    </html>
  );
}
