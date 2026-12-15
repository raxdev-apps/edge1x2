import React, { useMemo } from 'react';
import { clubHue, clubInitials, getClubColors } from '../lib/clubCrests';

export const BackgroundFx: React.FC = () => {
  const candles = useMemo(() => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let y = 860;
    const items: { x: number; hi: number; lo: number; top: number; h: number; up: boolean }[] = [];
    for (let i = 0; i < 46; i++) {
      const x = 20 + i * 34;
      const trend = -9 - i * 0.35;
      const o = y;
      const c = y + trend + (rnd() - 0.45) * 46;
      const hi = Math.min(o, c) - rnd() * 26;
      const lo = Math.max(o, c) + rnd() * 26;
      items.push({
        x,
        hi,
        lo,
        top: Math.min(o, c),
        h: Math.max(3, Math.abs(c - o)),
        up: c < o,
      });
      y = c;
    }
    return items;
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
      style={{
        background: 'radial-gradient(120% 80% at 50% -20%, var(--bg2) 0%, var(--bg) 62%)',
      }}
    >
      {/* Drifting ambient orbs */}
      <div
        className="absolute rounded-full blur-[85px] opacity-60"
        style={{
          width: '46vmax',
          height: '46vmax',
          left: '-12vmax',
          top: '-14vmax',
          background: 'radial-gradient(circle, var(--o1), transparent 65%)',
          animation: 'edgeDrift1 22s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute rounded-full blur-[85px] opacity-55"
        style={{
          width: '40vmax',
          height: '40vmax',
          right: '-14vmax',
          top: '8vmax',
          background: 'radial-gradient(circle, var(--o2), transparent 65%)',
          animation: 'edgeDrift2 26s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute rounded-full blur-[85px] opacity-45"
        style={{
          width: '32vmax',
          height: '32vmax',
          left: '30vw',
          bottom: '-14vmax',
          background: 'radial-gradient(circle, var(--o1), transparent 68%)',
          animation: 'edgeDrift1 30s ease-in-out infinite alternate-reverse',
        }}
      />

      {/* Stadium floodlight beams */}
      <div
        className="absolute top-[-30vh] pointer-events-none blur-[20px]"
        style={{
          left: '-6vmax',
          width: '38vmax',
          height: '150vh',
          transformOrigin: '50% 0',
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--acc) 10%, transparent), transparent 70%)',
          animation: 'edgeSweep1 14s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute top-[-30vh] pointer-events-none blur-[20px]"
        style={{
          right: '-6vmax',
          width: '38vmax',
          height: '150vh',
          transformOrigin: '50% 0',
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--amber) 8%, transparent), transparent 70%)',
          animation: 'edgeSweep2 17s ease-in-out infinite alternate',
        }}
      />

      {/* Engraved football pitch & compounding curve */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="edgeGrid" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M64 0H0V64" fill="none" stroke="var(--grid)" strokeWidth="0.7" />
          </pattern>
          <linearGradient id="edgeCurveGrad" x1="0" x2="1">
            <stop offset="0" stopColor="var(--acc)" stopOpacity="0" />
            <stop offset="0.55" stopColor="var(--acc)" />
            <stop offset="1" stopColor="var(--amber)" />
          </linearGradient>
          <linearGradient id="edgeMaskY" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.15" />
            <stop offset="0.35" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.22" />
          </linearGradient>
          <mask id="edgeFadeMask">
            <rect width="1600" height="1000" fill="url(#edgeMaskY)" />
          </mask>
        </defs>
        <g mask="url(#edgeFadeMask)">
          <rect width="1600" height="1000" fill="url(#edgeGrid)" opacity="0.6" />
          <g fill="none" stroke="var(--pitch)" strokeWidth="2">
            <path d="M160 120H1440V880H160Z" />
            <path d="M800 120V880" />
            <circle cx="800" cy="500" r="110" />
            <circle cx="800" cy="500" r="5" fill="var(--pitch)" stroke="none" />
            <path d="M160 290H380V710H160M1440 290H1220V710H1440" />
            <path d="M160 400H240V600H160M1440 400H1360V600H1440" />
            <path d="M380 430A90 90 0 0 1 380 570M1220 430A90 90 0 0 0 1220 570" />
            <path d="M160 455H130V545H160M1440 455H1470V545H1440" strokeWidth="3" />
            <circle cx="310" cy="500" r="4" fill="var(--pitch)" stroke="none" />
            <circle cx="1290" cy="500" r="4" fill="var(--pitch)" stroke="none" />
          </g>
          <g opacity="0.22">
            {candles.map((c, idx) => (
              <g key={idx}>
                <line x1={c.x + 7} x2={c.x + 7} y1={c.hi} y2={c.lo} stroke="var(--mut)" strokeWidth="1" opacity="0.35" />
                <rect
                  x={c.x}
                  y={c.top}
                  width="14"
                  height={c.h}
                  fill={c.up ? 'var(--acc)' : 'var(--mut)'}
                  opacity={c.up ? 0.35 : 0.2}
                />
              </g>
            ))}
          </g>
          <path
            d="M0 880 C 380 860 640 820 860 720 S 1250 420 1600 90"
            fill="none"
            stroke="var(--acc)"
            strokeOpacity="0.08"
            strokeWidth="22"
          />
          <path
            d="M0 900 C 380 880 640 840 860 740 S 1250 440 1600 110"
            fill="none"
            stroke="url(#edgeCurveGrad)"
            strokeWidth="2.4"
            opacity="0.72"
          />
          <circle r="5" fill="var(--amber)" opacity="0.9">
            <animateMotion dur="14s" repeatCount="indefinite" path="M0 900 C 380 880 640 840 860 740 S 1250 440 1600 110" />
          </circle>
        </g>
      </svg>
    </div>
  );
};

export const RaxLogo: React.FC<{ width?: number; className?: string }> = ({ width = 64, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      className={className}
      viewBox="0 0 46 32"
      width={width}
      height={Math.round((width * 32) / 46)}
      aria-hidden="true"
      style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))' }}
    >
      <defs>
        <linearGradient id={`${uid}-rxs`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FAFAFB" />
          <stop offset="0.45" stopColor="#C9CDD2" />
          <stop offset="0.55" stopColor="#A9AEB4" />
          <stop offset="1" stopColor="#E6E7E9" />
        </linearGradient>
      </defs>
      <g fill={`url(#${uid}-rxs)`} stroke="#5B6068" strokeWidth="0.35">
        <path d="M2 2h12.2c5.3 0 8.6 2.9 8.6 7.4 0 3.6-2.1 6.1-5.5 7l-2.6-3.9c1.6-.5 2.5-1.6 2.5-3.1 0-2-1.4-3.1-3.6-3.1H7.6V30H2z" />
        <path d="M19.6 2h6.4l17.6 28h-6.4z" />
        <path d="M37.6 2H44L30.3 23.8l-3.2-5.1z" />
        <path d="M12.6 17.2h6.2L26 30h-6.4z" opacity="0.92" />
      </g>
    </svg>
  );
};

export const LangFlag: React.FC<{ lang: 'sl' | 'en' }> = ({ lang }) =>
  lang === 'sl' ? (
    <svg viewBox="0 0 30 20" className="w-[26px] h-[17px] rounded-[4px] block" aria-hidden="true">
      <rect width="30" height="20" fill="#fff" />
      <rect y="6.67" width="30" height="6.67" fill="#005DA4" />
      <rect y="13.33" width="30" height="6.67" fill="#ED1C24" />
      <path d="M6 3h6v5c0 2.6-1.6 4.1-3 4.8C7.6 12.1 6 10.6 6 8z" fill="#005DA4" stroke="#ED1C24" strokeWidth=".8" />
      <path d="M6.9 9.2 8.4 6.6l1 1.4.9-1.4 1 2.6z" fill="#fff" />
    </svg>
  ) : (
    <svg viewBox="0 0 60 40" className="w-[26px] h-[17px] rounded-[4px] block" aria-hidden="true">
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0l60 40M60 0 0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0l60 40M60 0 0 40" stroke="#C8102E" strokeWidth="3" />
      <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
      <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="7.5" />
    </svg>
  );

export const EdgeLogo: React.FC<{ size?: number }> = ({ size = 40 }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.25),
        boxShadow: '0 8px 20px -8px rgba(255,122,26,0.42), 0 2px 6px rgba(0,0,0,0.55)',
      }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#17181B" />
            <stop offset="0.55" stopColor="#101114" />
            <stop offset="1" stopColor="#08090B" />
          </linearGradient>
          <radialGradient id={`${uid}-aura`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 28) rotate(90) scale(31)">
            <stop offset="0" stopColor="#FF7A1A" stopOpacity="0.22" />
            <stop offset="0.65" stopColor="#C94B00" stopOpacity="0.06" />
            <stop offset="1" stopColor="#090A0C" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-rim`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FF9A42" stopOpacity="0.72" />
            <stop offset="0.5" stopColor="#FF7A1A" stopOpacity="0.55" />
            <stop offset="1" stopColor="#B84400" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id={`${uid}-shieldL`} x1="13" y1="11" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#28160B" />
            <stop offset="0.55" stopColor="#17100C" />
            <stop offset="1" stopColor="#0E0D0F" />
          </linearGradient>
          <linearGradient id={`${uid}-shieldR`} x1="32" y1="11" x2="51" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#1D110A" />
            <stop offset="0.55" stopColor="#110D0C" />
            <stop offset="1" stopColor="#09090B" />
          </linearGradient>
          <radialGradient id={`${uid}-shieldGlow`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 29) rotate(90) scale(23)">
            <stop offset="0" stopColor="#FF7A1A" stopOpacity="0.22" />
            <stop offset="1" stopColor="#0C0D10" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-shieldStroke`} x1="15" y1="10" x2="49" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFB26B" />
            <stop offset="0.45" stopColor="#FF7A1A" />
            <stop offset="1" stopColor="#CC4D00" />
          </linearGradient>
          <linearGradient id={`${uid}-txtGrad`} x1="32" y1="25" x2="32" y2="39" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.78" stopColor="#F7EFE8" />
            <stop offset="1" stopColor="#FFD8B8" />
          </linearGradient>
          <pattern id={`${uid}-tex`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" stroke="#FF8A2E" strokeOpacity="0.09" strokeWidth="1" />
            <line x1="2" y1="0" x2="2" y2="4" stroke="#000000" strokeOpacity="0.35" strokeWidth="1" />
          </pattern>
          <clipPath id={`${uid}-clip`}>
            <path d="M32 10.5L50.5 18V32.2C50.5 43.1 42.5 50.9 32 54.6C21.5 50.9 13.5 43.1 13.5 32.2V18L32 10.5Z" />
          </clipPath>
        </defs>

        <rect width="64" height="64" rx="16" fill={`url(#${uid}-bg)`} />
        <rect width="64" height="64" rx="16" fill={`url(#${uid}-aura)`} />
        <rect x="1.2" y="1.2" width="61.6" height="61.6" rx="14.8" stroke={`url(#${uid}-rim)`} strokeWidth="1.6" />

        <g clipPath={`url(#${uid}-clip)`}>
          <path d="M32 10.5L13.5 18V32.2C13.5 43.1 21.5 50.9 32 54.6V10.5Z" fill={`url(#${uid}-shieldL)`} />
          <path d="M32 10.5L50.5 18V32.2C50.5 43.1 42.5 50.9 32 54.6V10.5Z" fill={`url(#${uid}-shieldR)`} />
          <rect x="12" y="10" width="40" height="46" fill={`url(#${uid}-tex)`} />
          <rect x="12" y="10" width="40" height="46" fill={`url(#${uid}-shieldGlow)`} />
        </g>

        <path
          d="M32 10.5L50.5 18V32.2C50.5 43.1 42.5 50.9 32 54.6C21.5 50.9 13.5 43.1 13.5 32.2V18L32 10.5Z"
          stroke={`url(#${uid}-shieldStroke)`}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M32 14.5L46.8 20.4V32C46.8 40.3 40.3 46.6 32 49.8C23.7 46.6 17.2 40.3 17.2 32V20.4L32 14.5Z"
          stroke="#FF8A2E"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        <g transform="translate(0 1.2)" fill="#000000" opacity="0.82">
          <path d="M18.6 28.1L21.5 25.5H23.6V38.6H21.0V28.9L19.3 30.2Z" />
          <path d="M26.6 25.5H29.7L31.5 29.6L33.3 25.5H36.4L33.2 32L36.6 38.6H33.5L31.5 34.2L29.5 38.6H26.4L29.8 32Z" />
          <path d="M38.3 29.5C38.3 27.0 39.7 25.3 42.0 25.3C44.3 25.3 45.6 26.8 45.6 29.0C45.6 31.1 44.3 32.4 42.2 34.3L40.6 35.7L40.4 36.2H45.6V38.6H37.9V36.5L41.4 32.9C42.7 31.5 43.1 30.5 43.1 29.3C43.1 28.2 42.6 27.6 41.8 27.6C41.0 27.6 40.6 28.3 40.6 29.5H38.3Z" />
        </g>

        <g fill={`url(#${uid}-txtGrad)`}>
          <path d="M18.6 28.1L21.5 25.5H23.6V38.6H21.0V28.9L19.3 30.2Z" />
          <path d="M26.6 25.5H29.7L31.5 29.6L33.3 25.5H36.4L33.2 32L36.6 38.6H33.5L31.5 34.2L29.5 38.6H26.4L29.8 32Z" />
          <path d="M38.3 29.5C38.3 27.0 39.7 25.3 42.0 25.3C44.3 25.3 45.6 26.8 45.6 29.0C45.6 31.1 44.3 32.4 42.2 34.3L40.6 35.7L40.4 36.2H45.6V38.6H37.9V36.5L41.4 32.9C42.7 31.5 43.1 30.5 43.1 29.3C43.1 28.2 42.6 27.6 41.8 27.6C41.0 27.6 40.6 28.3 40.6 29.5H38.3Z" />
        </g>
      </svg>
    </span>
  );
};

export const ClubCrest: React.FC<{
  name: string;
  size?: 'xs' | 'sm' | 'md';
  highlighted?: boolean;
}> = ({ name, size = 'md', highlighted = false }) => {
  const [c1, c2] = getClubColors(name);
  const pat = clubHue(name) % 4;
  const clipId = useMemo(() => `cr-${Math.random().toString(36).slice(2, 8)}`, []);
  const dims = size === 'xs' ? 'w-6 h-7' : size === 'sm' ? 'w-8 h-9' : 'w-11 h-12';
  const S = 'M16 1 30 5v14c0 9-7 15-14 18C9 34 2 28 2 19V5z';
  const L = 'M16 1 2 5v14c0 9 7 15 14 18z';
  const R = 'M16 1l14 4v14c0 9-7 15-14 18z';

  return (
    <span
      className={`inline-block shrink-0 ${dims}`}
      style={{
        filter: highlighted
          ? 'drop-shadow(0 0 6px rgba(255,122,26,0.85))'
          : 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))',
      }}
    >
      <svg viewBox="0 0 32 38" className="h-full w-full block" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d={S} />
          </clipPath>
        </defs>
        {pat === 0 && (
          <>
            <path d={L} fill={c1} />
            <path d={R} fill={c2} />
          </>
        )}
        {pat === 1 && (
          <>
            <path d={S} fill={c1} />
            <rect x="0" y="14" width="32" height="9" fill={c2} clipPath={`url(#${clipId})`} />
          </>
        )}
        {pat === 2 && (
          <>
            <path d={S} fill={c1} />
            <path d="M0 12l16 9 16-9v8L16 29 0 20z" fill={c2} clipPath={`url(#${clipId})`} />
          </>
        )}
        {pat === 3 && (
          <>
            <path d={S} fill={c1} />
            <rect x="10" y="0" width="6" height="38" fill={c2} clipPath={`url(#${clipId})`} />
            <rect x="22" y="0" width="6" height="38" fill={c2} clipPath={`url(#${clipId})`} />
          </>
        )}
        <path
          d={S}
          fill="none"
          stroke={highlighted ? 'var(--acc)' : 'rgba(255,255,255,0.5)'}
          strokeWidth={highlighted ? 2.2 : 1.5}
        />
        <text
          x="16"
          y="25"
          textAnchor="middle"
          fill="#fff"
          stroke="rgba(0,0,0,0.65)"
          strokeWidth="2.6"
          paintOrder="stroke"
          strokeLinejoin="round"
          fontSize="12.5"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        >
          {clubInitials(name)}
        </text>
      </svg>
    </span>
  );
};

export const ProbRing: React.FC<{
  percent: number;
  label?: string;
  size?: number;
  subLabel?: string;
}> = ({ percent, label, size = 74, subLabel }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="relative grid place-items-center rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(var(--acc) 0 ${clamped}%, color-mix(in srgb, var(--mut) 20%, transparent) 0)`,
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          inset: size > 80 ? 8 : 6,
          backgroundColor: 'var(--solid)',
        }}
      />
      <div className="relative text-center leading-tight">
        <div className="mono font-bold text-sm" style={{ color: 'var(--txt)' }}>
          {label ?? `${Math.round(clamped)}%`}
        </div>
        {subLabel && (
          <div className="text-[10px]" style={{ color: 'var(--mut)' }}>
            {subLabel}
          </div>
        )}
      </div>
    </div>
  );
};

export const Sparkline: React.FC<{ values: number[]; height?: number; area?: boolean }> = ({
  values,
  height = 110,
  area = true,
}) => {
  const gradId = useMemo(() => `sp-${Math.random().toString(36).slice(2, 8)}`, []);
  if (values.length < 2) {
    return (
      <div className="h-[90px] flex items-center justify-center text-xs" style={{ color: 'var(--mut)' }}>
        —
      </div>
    );
  }
  const W = 600;
  const min = Math.min(0, ...values);
  const max = Math.max(0.5, ...values);
  const X = (i: number) => 6 + (i / (values.length - 1)) * (W - 14);
  const Y = (v: number) => height - 10 - ((v - min) / (max - min || 1)) * (height - 20);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');

  return (
    <svg className="w-full h-auto block" viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Equity curve">
      <defs>
        <linearGradient id={gradId} x1="0" x2="1">
          <stop offset="0" stopColor="var(--acc)" />
          <stop offset="1" stopColor="var(--amber)" />
        </linearGradient>
        <linearGradient id={`${gradId}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--acc)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--acc)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="0" x2={W} y1={Y(0)} y2={Y(0)} stroke="var(--line2)" strokeDasharray="3 4" />
      {area && (
        <path
          d={`${d} L${X(values.length - 1).toFixed(1)} ${height} L${X(0).toFixed(1)} ${height} Z`}
          fill={`url(#${gradId}a)`}
        />
      )}
      <path d={d} fill="none" stroke={`url(#${gradId})`} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={X(values.length - 1)} cy={Y(values[values.length - 1])} r="5" fill="var(--amber)" stroke="var(--solid)" strokeWidth="2.5" />
    </svg>
  );
};

export const GrowthChart: React.FC<{
  comp: number[];
  fixed: number[];
  startLabel: string;
  endLabel: string;
}> = ({ comp, fixed, startLabel, endLabel }) => {
  const gradId = useMemo(() => `gc-${Math.random().toString(36).slice(2, 8)}`, []);
  const W = 600;
  const H = 230;
  const P = 42;
  const all = comp.concat(fixed);
  const max = Math.max(...all) * 1.06;
  const min = Math.min(...all, 0);
  const X = (i: number) => P + (i / (comp.length - 1 || 1)) * (W - P - 12);
  const Y = (v: number) => H - 26 - ((v - min) / (max - min || 1)) * (H - 42);
  const path = (arr: number[]) => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const area = `${path(comp)} L${X(comp.length - 1).toFixed(1)} ${Y(min).toFixed(1)} L${X(0).toFixed(1)} ${Y(min).toFixed(1)} Z`;
  const ticks = [min, (min + max) / 2, max];

  return (
    <svg className="w-full h-auto block" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Growth chart">
      <defs>
        <linearGradient id={`${gradId}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--acc)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--acc)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${gradId}l`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--acc)" />
          <stop offset="1" stopColor="var(--amber)" />
        </linearGradient>
      </defs>
      {ticks.map((v, idx) => (
        <g key={idx}>
          <text x="2" y={Y(v) + 4} fontSize="11.5" fill="var(--dim)" className="mono">
            {Math.round(v)}
          </text>
          <line x1={P} x2={W - 10} y1={Y(v)} y2={Y(v)} stroke="var(--line2)" strokeDasharray="2 4" />
        </g>
      ))}
      <path d={area} fill={`url(#${gradId}a)`} />
      <path d={path(fixed)} fill="none" stroke="var(--mut)" strokeWidth="2" strokeDasharray="5 5" />
      <path d={path(comp)} fill="none" stroke={`url(#${gradId}l)`} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={X(comp.length - 1)} cy={Y(comp[comp.length - 1])} r="6" fill="var(--amber)" stroke="var(--solid)" strokeWidth="3" />
      <text x={P} y={H - 5} fontSize="11.5" fill="var(--dim)" className="mono">
        {startLabel}
      </text>
      <text x={W - 10} y={H - 5} fontSize="11.5" textAnchor="end" fill="var(--dim)" className="mono">
        {endLabel}
      </text>
    </svg>
  );
};

export const FormChips: React.FC<{
  value: string;
  interactive?: boolean;
  onCycle?: (index: number) => void;
}> = ({ value, interactive = false, onCycle }) => {
  const colors: Record<string, string> = {
    W: 'bg-[#3CCB7F]/18 text-[#3CCB7F] border-[#3CCB7F]/45',
    D: 'bg-[#FF9A3C]/18 text-[#FF9A3C] border-[#FF9A3C]/45',
    L: 'bg-[#F04B4B]/18 text-[#F04B4B] border-[#F04B4B]/45',
  };

  return (
    <span className="inline-flex items-center gap-1">
      {[...value].map((ch, idx) => {
        const cls = colors[ch] || 'bg-[var(--panel2)] text-[var(--mut)] border-[var(--line)]';
        if (interactive && onCycle) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onCycle(idx)}
              className={`w-8 h-8 rounded-lg border mono text-xs font-bold flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${cls}`}
              title={`Tekma ${idx + 1}: ${ch} (klik za spremembo)`}
            >
              {ch}
            </button>
          );
        }
        return (
          <span
            key={idx}
            className={`w-6 h-6 rounded-md border mono text-[11px] font-bold inline-flex items-center justify-center ${cls}`}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};
