import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LanguageView } from '@/components/course/LanguageView';
import { LANGUAGES, languageById } from '@/lib/course/snippets';

export const generateStaticParams = () => LANGUAGES.map((l) => ({ lang: l.id }));

export async function generateMetadata({ params }: PageProps<'/code/[lang]'>): Promise<Metadata> {
  const language = languageById((await params).lang);
  if (!language) return {};
  return {
    title: `${language.title} typing practice`,
    description: `Real ${language.title} to type: ${language.snippets
      .slice(0, 4)
      .map((s) => s.title.toLowerCase())
      .join(', ')} and more. Race your own best speed.`,
    alternates: { canonical: `/code/${language.id}` },
  };
}

export default async function Page({ params }: PageProps<'/code/[lang]'>) {
  const { lang } = await params;
  if (!languageById(lang)) notFound();
  return <LanguageView key={lang} id={lang} />;
}
