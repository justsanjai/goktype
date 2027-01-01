import type { Metadata } from 'next';
import { OwnCodePlayer } from '@/components/course/CodePlayer';

export const metadata: Metadata = { title: 'Your own code', robots: { index: false } };

export default function Page() {
  return <OwnCodePlayer />;
}
