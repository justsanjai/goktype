import type { Metadata } from 'next';
import { FingerGuide } from '@/components/course/FingerGuide';

export const metadata: Metadata = {
  title: 'Which finger presses which key?',
  description: 'Press any key and watch the right finger reach for it. Includes Shift, numbers and every symbol you need for code.',
  alternates: { canonical: '/fingers' },
};

export default function Page() {
  return <FingerGuide />;
}
