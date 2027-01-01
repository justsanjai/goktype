import type { Metadata } from 'next';
import { ProgressView } from '@/components/course/ProgressView';

export const metadata: Metadata = {
  title: 'Your progress',
  robots: { index: false },
};

export default function Page() {
  return <ProgressView />;
}
