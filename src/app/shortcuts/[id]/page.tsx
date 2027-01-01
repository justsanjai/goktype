import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShortcutTrainer } from '@/components/course/ShortcutTrainer';
import { SHORTCUT_SETS, shortcutSet } from '@/lib/course/shortcuts';

export const generateStaticParams = () => SHORTCUT_SETS.map((s) => ({ id: s.id }));

export async function generateMetadata({ params }: PageProps<'/shortcuts/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const set = shortcutSet(id);
  return set ? { title: `${set.title} shortcuts`, description: set.text, alternates: { canonical: `/shortcuts/${id}` } } : {};
}

export default async function Page({ params }: PageProps<'/shortcuts/[id]'>) {
  const { id } = await params;
  if (!shortcutSet(id)) notFound();
  return <ShortcutTrainer key={id} id={id} />;
}
