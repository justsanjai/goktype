import type { Metadata } from 'next';
import { CourseHome } from '@/components/course/CourseHome';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Page() {
  return <CourseHome />;
}
