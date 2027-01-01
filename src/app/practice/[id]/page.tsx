import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PracticePlayer } from '@/components/course/PracticePlayer';
import { PRACTICE, PRACTICE_IDS, isPracticeId } from '@/lib/course/practice';

export const generateStaticParams = () => PRACTICE_IDS.map((id) => ({ id }));

export async function generateMetadata({ params }: PageProps<'/practice/[id]'>): Promise<Metadata> {
  const { id } = await params;
  return { title: isPracticeId(id) ? PRACTICE[id] : undefined, robots: { index: false } };
}

export default async function Page({ params }: PageProps<'/practice/[id]'>) {
  const { id } = await params;
  if (!isPracticeId(id)) notFound();
  return <PracticePlayer key={id} id={id} />;
}
