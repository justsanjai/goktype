import type { Metadata } from 'next';
import { StartCheck } from '@/components/course/StartCheck';

export const metadata: Metadata = {
  title: 'Find your starting point',
  description: 'Type four short texts and skip the lessons you do not need.',
  alternates: { canonical: '/start' },
};

export default function Page() {
  return <StartCheck />;
}
