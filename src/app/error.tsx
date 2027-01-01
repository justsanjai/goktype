'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/Shell';

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Shell>
      <div className="wrap grid flex-1 place-content-center justify-items-center gap-8 py-16 text-center">
        <div>
          <h1 className="title-lg">This page stopped working</h1>
          <p className="lead mt-3">Your progress is saved in this browser, so nothing is lost.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={retry} className="btn-primary btn-lg">
            Try again
          </button>
          <Link href="/" className="btn-quiet btn-lg">
            Go to the course
          </Link>
        </div>
      </div>
    </Shell>
  );
}
