import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseLesson } from '@/components/course/LessonPlayer';
import { LESSONS, lessonById } from '@/lib/course/curriculum';

export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<'/lesson/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson) return {};
  return {
    title: `Lesson ${lesson.number}: ${lesson.title}`,
    description: lesson.tip,
    alternates: { canonical: `/lesson/${id}` },
  };
}

export default async function Page({ params }: PageProps<'/lesson/[id]'>) {
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson) notFound();
  return <CourseLesson key={id} lesson={lesson} />;
}
