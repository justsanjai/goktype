import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="32" height="32" viewBox="0 0 40 40">
            <rect x="2" y="4" width="36" height="34" rx="10" fill="#8a5a0c" />
            <rect x="2" y="2" width="36" height="32" rx="10" fill="#ffb020" />
            <path d="M22.5 13.5h-5a4.5 4.5 0 0 0 0 9h5v-9Zm0 9v1.5a4 4 0 0 1-4 4h-3" fill="none" stroke="#0b0c10" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="26.5" y="11" width="3" height="14" rx="1.5" fill="#0b0c10" />
          </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
