import { ImageResponse } from 'next/og';

export const alt = 'GokType — Minimalist Speed Typing Test & EdClub Finger Trainer';
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0b0c10',
          backgroundImage:
            'radial-gradient(circle at 50% 25%, rgba(255, 176, 32, 0.18) 0%, transparent 65%)',
          fontFamily: 'monospace',
          color: '#eceef2',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', marginBottom: 28, filter: 'drop-shadow(0 12px 40px rgba(255,176,32,0.35))' }}>
          <svg width="104" height="104" viewBox="0 0 40 40">
            <rect x="2" y="4" width="36" height="34" rx="10" fill="#8a5a0c" />
            <rect x="2" y="2" width="36" height="32" rx="10" fill="#ffb020" />
            <path d="M22.5 13.5h-5a4.5 4.5 0 0 0 0 9h5v-9Zm0 9v1.5a4 4 0 0 1-4 4h-3" fill="none" stroke="#0b0c10" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="26.5" y="11" width="3" height="14" rx="1.5" fill="#0b0c10" />
          </svg>
        </div>

        {/* Title */}
        <div
          style={{
            display: 'flex',
            fontSize: 76,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            marginBottom: 16,
            alignItems: 'baseline',
          }}
        >
          <span>gok</span>
          <span style={{ color: '#ffb020', marginLeft: 4 }}>type</span>

        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: 26,
            color: '#94a3b8',
            textAlign: 'center',
            maxWidth: 860,
            lineHeight: 1.4,
            marginBottom: 36,
          }}
        >
          Type with intent. A calm, fast typing test with live analytics and real keyboard sounds.
        </div>

        {/* Feature Pills */}
        <div
          style={{
            display: 'flex',
            gap: 16,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              backgroundColor: '#14161c',
              border: '1px solid rgba(255, 176, 32, 0.4)',
              color: '#ffb020',
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            typing.gokgok.in
          </div>
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              backgroundColor: '#14161c',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#eceef2',
              fontSize: 18,
            }}
          >
            Authentic Typewriter & Mechanical Audio
          </div>
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              backgroundColor: '#14161c',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#94a3b8',
              fontSize: 18,
            }}
          >
            by justsanjai
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
