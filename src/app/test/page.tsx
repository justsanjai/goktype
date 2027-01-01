import type { Metadata } from 'next';
import { TestView } from '@/components/TestView';

export const metadata: Metadata = {
  title: 'Typing test',
  description: 'Test your typing speed by time, words or quotes, with WPM, accuracy, consistency and personal bests.',
  alternates: { canonical: '/test' },
};

export default function Page() {
  return <TestView />;
}
