import type { Metadata } from 'next';
import { PracticeHub } from '@/components/course/PracticeHub';

export const metadata: Metadata = {
  title: 'Typing practice for developers',
  description: 'Short drills built from your own slow keys: letter pairs, keywords, symbol combos and real lines of code.',
  alternates: { canonical: '/practice' },
};

export default function Page() {
  return <PracticeHub />;
}
