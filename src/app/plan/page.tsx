import type { Metadata } from 'next';
import { PlanView } from '@/components/course/PlanView';

export const metadata: Metadata = {
  title: '7-day plan to 60 words a minute',
  description: 'A day-by-day typing plan: the right fingers first, then brackets, operators and daily speed work on real code.',
  alternates: { canonical: '/plan' },
};

export default function Page() {
  return <PlanView />;
}
