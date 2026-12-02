import { ImageResponse } from 'next/og';

// Route segment config
export const runtime = 'edge';

// Image metadata
export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

// Apple Touch Icon generation
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 72,
          background: 'linear-gradient(135deg, #6366f1, #9333ea, #ec4899)',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '40px',
          color: 'white',
          fontWeight: 900,
          fontFamily: 'system-ui, sans-serif',
          letterSpacing: '-2px',
        }}
      >
        LR
      </div>
    ),
    {
      ...size,
    }
  );
}
