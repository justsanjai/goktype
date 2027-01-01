import type { Metadata } from 'next';
import { OwnCodeView } from '@/components/course/OwnCodeView';

export const metadata: Metadata = {
  title: 'Practise typing your own code',
  description: 'Paste a file you work on and practise typing it, in short steps, with your best speed to race. It stays in your browser.',
  alternates: { canonical: '/code/own' },
};

export default function Page() {
  return <OwnCodeView />;
}
