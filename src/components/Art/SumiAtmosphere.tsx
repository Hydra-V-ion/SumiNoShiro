import React from 'react';

const PETALS = [
  { left: '6%', dur: '11s', delay: '0s', isInk: false, size: 10 },
  { left: '18%', dur: '14s', delay: '-4s', isInk: true, size: 7 },
  { left: '31%', dur: '10s', delay: '-2s', isInk: false, size: 11 },
  { left: '47%', dur: '13s', delay: '-7s', isInk: false, size: 9 },
  { left: '62%', dur: '12s', delay: '-1s', isInk: true, size: 8 },
  { left: '76%', dur: '15s', delay: '-5s', isInk: false, size: 11 },
  { left: '89%', dur: '11.5s', delay: '-8s', isInk: false, size: 10 },
];

export const SumiAtmosphere: React.FC = () => {
  return (
    <>
      {/* Global SVG Filter #sumi-brush for organic hand-brushed borders */}
      <svg className="fixed w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="sumi-brush" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="2.4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Continuous falling vermilion cherry petals & ink droplets */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-30" aria-hidden="true">
        {PETALS.map((p, idx) => (
          <div
            key={idx}
            className="absolute top-0 animate-petal"
            style={
              {
                left: p.left,
                '--dur': p.dur,
                '--delay': p.delay,
              } as React.CSSProperties
            }
          >
            {p.isInk ? (
              <div
                style={{ width: p.size, height: p.size }}
                className="rounded-full bg-[#161616]/25"
              />
            ) : (
              <svg width={p.size + 4} height={p.size + 4} viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 1 C12 4, 14 9, 8 15 C2 9, 4 4, 8 1 Z"
                  fill="#C81D25"
                  fillOpacity="0.58"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
    </>
  );
};
