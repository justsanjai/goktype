import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonPlayer } from '@/components/course/LessonPlayer';
import { ReviewPlayer } from '@/components/course/ReviewPlayer';
import { LESSONS, lessonById } from '@/lib/course/curriculum';

export function generateStaticParams() {
  return [...LESSONS.map((l) => ({ id: l.id })), { id: 'review' }];
}

export async function generateMetadata({ params }: PageProps<'/lesson/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson) return { title: 'Practice', robots: { index: false } };
  return {
    title: `Lesson ${lesson.number}: ${lesson.title}`,
    description: lesson.tip,
    alternates: { canonical: `/lesson/${id}` },
  };
}

export default async function Page({ params }: PageProps<'/lesson/[id]'>) {
  const { id } = await params;
  if (id === 'review') return <ReviewPlayer />;
  const lesson = lessonById(id);
  if (!lesson) notFound();
  return <LessonPlayer key={id} lesson={lesson} />;
}
