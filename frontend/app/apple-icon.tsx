import { ImageResponse } from 'next/og';

// Image metadata
export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

// Image generation
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #FF6B9D 0%, #C44569 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        {/* Two Irys mascots hugging */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 100,
            position: 'relative',
          }}
        >
          {/* Left mascot */}
          <div
            style={{
              position: 'absolute',
              left: '-10px',
              transform: 'rotate(-10deg)',
            }}
          >
            🐙
          </div>
          {/* Right mascot */}
          <div
            style={{
              position: 'absolute',
              right: '-10px',
              transform: 'rotate(10deg) scaleX(-1)',
            }}
          >
            🐙
          </div>
          {/* Heart in the middle */}
          <div
            style={{
              position: 'absolute',
              fontSize: 60,
              zIndex: 10,
            }}
          >
            💕
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

