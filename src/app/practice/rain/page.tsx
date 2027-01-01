import type { Metadata } from 'next';
import { WordRain } from '@/components/course/WordRain';

export const metadata: Metadata = {
  title: 'Word rain, a typing game',
  description: 'Type programming words before they land. The words lean towards the keys you miss.',
  alternates: { canonical: '/practice/rain' },
};

export default function Page() {
  return <WordRain />;
}
