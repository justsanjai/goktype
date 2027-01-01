import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SnippetPlayer } from '@/components/course/CodePlayer';
import { LANGUAGES, languageById } from '@/lib/course/snippets';

export const generateStaticParams = () => LANGUAGES.flatMap((l) => l.snippets.map((s) => ({ lang: l.id, id: s.id })));

const find = (lang: string, id: string) => languageById(lang)?.snippets.find((s) => s.id === id);

export async function generateMetadata({ params }: PageProps<'/code/[lang]/[id]'>): Promise<Metadata> {
  const { lang, id } = await params;
  const snippet = find(lang, id);
  return snippet ? { title: `${snippet.title}, ${languageById(lang)!.title}`, robots: { index: false } } : {};
}

export default async function Page({ params }: PageProps<'/code/[lang]/[id]'>) {
  const { lang, id } = await params;
  if (!find(lang, id)) notFound();
  return <SnippetPlayer key={`${lang}/${id}`} lang={lang} id={id} />;
}
