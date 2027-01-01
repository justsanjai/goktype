import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Page not found' };

const CAPS: [char: string, state?: 'current'][] = [['4'], ['0', 'current'], ['4']];

export default function NotFound() {
  return (
    <Shell>
      <div className="wrap grid flex-1 place-content-center justify-items-center gap-8 py-16 text-center">
        <p aria-hidden="true" className="flex gap-3">
          {CAPS.map(([char, state], i) => (
            <span key={i} className="cap !h-24 !w-24 !rounded-3xl !text-4xl" data-state={state}>
              {char}
            </span>
          ))}
        </p>
        <div>
          <h1 className="title-lg">There is no page here</h1>
          <p className="lead mt-3">The address may have a typo in it. It happens to everyone.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary btn-lg">
            Go to the course
          </Link>
          <Link href="/practice" className="btn-quiet btn-lg">
            Practice
          </Link>
        </div>
      </div>
    </Shell>
  );
}
