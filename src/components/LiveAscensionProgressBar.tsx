import React from 'react';

interface LiveAscensionProgressBarProps {
  percentage: number;
  primaryColor?: string;
  secondaryColor?: string;
  barClassName?: string;
  heightClass?: string;
  isLight?: boolean;
  reducedMotion?: boolean;
  intense?: boolean;
  markers?: Array<{ pct: number; label: string; highlight?: boolean }>;
}

const STREAM_PARTICLES = [
  { delay: '0s', top: '22%', dx: '12px', dy: '-14px', size: 4 },
  { delay: '0.35s', top: '65%', dx: '16px', dy: '12px', size: 3 },
  { delay: '0.7s', top: '40%', dx: '20px', dy: '-8px', size: 4.5 },
  { delay: '1.05s', top: '55%', dx: '10px', dy: '-16px', size: 3.5 },
];

const TRACK_SPARKS = [
  { delay: '0s', top: '25%', left: '12%' },
  { delay: '0.55s', top: '60%', left: '42%' },
  { delay: '1.1s', top: '38%', left: '70%' },
];

export const LiveAscensionProgressBar: React.FC<LiveAscensionProgressBarProps> = ({
  percentage,
  primaryColor = '#f59e0b',
  secondaryColor = '#fde68a',
  barClassName,
  heightClass = 'h-3.5',
  isLight = false,
  reducedMotion = false,
  intense = false,
  markers,
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const fillWidth = clamped > 0 ? Math.max(clamped, 2.5) : 0;

  return (
    <div className="relative w-full py-1">
      {/* Main Track */}
      <div
        className={`w-full ${heightClass} rounded-full overflow-hidden border relative ${
          isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
        }`}
      >
        {/* Filled Energy Bar */}
        {fillWidth > 0 && (
          <div
            className={`h-full rounded-full transition-all duration-500 relative overflow-hidden ${
              barClassName || ''
            }`}
            style={{
              width: `${fillWidth}%`,
              ...(barClassName
                ? {}
                : {
                    background: `linear-gradient(90deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
                  }),
              boxShadow: `0 0 12px ${primaryColor}66`,
            }}
          >
            {/* Live Continuous Flowing Stream */}
            {!reducedMotion && (
              <div
                className="absolute inset-0 w-1/2 pointer-events-none animate-ascension-stream"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)',
                }}
              />
            )}

            {/* Internal Traveling Energy Sparks */}
            {!reducedMotion &&
              intense &&
              TRACK_SPARKS.map((spark, i) => (
                <span
                  key={i}
                  className="absolute w-1.5 h-1.5 rounded-full pointer-events-none animate-ascension-track-spark"
                  style={{
                    top: spark.top,
                    left: spark.left,
                    backgroundColor: '#ffffff',
                    boxShadow: `0 0 6px ${secondaryColor}`,
                    animationDelay: spark.delay,
                  }}
                />
              ))}
          </div>
        )}

        {/* Optional Threshold Markers (e.g. 60% S-Rank / 90% National) */}
        {markers?.map((m) => (
          <div
            key={m.label}
            className={`absolute top-0 bottom-0 w-0.5 pointer-events-none ${
              m.highlight
                ? 'bg-amber-300/75'
                : isLight
                ? 'bg-stone-400/50'
                : 'bg-white/35'
            }`}
            style={{ left: `${m.pct}%` }}
            title={m.label}
          />
        ))}
      </div>

      {/* Live Glowing Head Node + Emitted Particles at Progress Edge */}
      {!reducedMotion && intense && fillWidth > 1 && (
        <div
          className="absolute top-1/2 -translate-y-1/2 pointer-events-none z-10"
          style={{ left: `calc(${Math.min(fillWidth, 99)}% - 5px)` }}
        >
          {/* Pulsing Core Orb */}
          <span
            className="block w-3 h-3 rounded-full animate-ascension-tip"
            style={{
              backgroundColor: secondaryColor,
              boxShadow: `0 0 10px ${primaryColor}, 0 0 18px ${secondaryColor}`,
            }}
          />

          {/* Emitted Sparks */}
          {STREAM_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="absolute rounded-full animate-ascension-particle"
              style={
                {
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  top: p.top,
                  left: '2px',
                  backgroundColor: idx % 2 === 0 ? secondaryColor : '#ffffff',
                  boxShadow: `0 0 6px ${primaryColor}`,
                  animationDelay: p.delay,
                  '--px-drift': p.dx,
                  '--py-drift': p.dy,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
