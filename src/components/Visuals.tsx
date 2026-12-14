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
      <div
        className="absolute rounded-full blur-[90px] opacity-60"
        style={{
          width: '44vmax',
          height: '44vmax',
          left: '-12vmax',
          top: '-14vmax',
          background: 'radial-gradient(circle, var(--o1), transparent 65%)',
        }}
      />
      <div
        className="absolute rounded-full blur-[90px] opacity-50"
        style={{
          width: '38vmax',
          height: '38vmax',
          right: '-12vmax',
          top: '10vmax',
          background: 'radial-gradient(circle, var(--o2), transparent 65%)',
        }}
      />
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
            opacity="0.7"
          />
        </g>
      </svg>
    </div>
  );
};

export const EdgeLogo: React.FC<{ size?: number }> = ({ size = 40 }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.25),
        boxShadow: '0 8px 20px -8px rgba(255,122,26,0.45), 0 2px 6px rgba(0,0,0,0.45)',
      }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#231812" />
            <stop offset="0.5" stopColor="#141518" />
            <stop offset="1" stopColor="#0B0C0E" />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(42 20) rotate(130) scale(36)">
            <stop offset="0" stopColor="#FF8A2E" stopOpacity="0.48" />
            <stop offset="0.6" stopColor="#E05A00" stopOpacity="0.14" />
            <stop offset="1" stopColor="#0E0F11" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-stroke`} x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFC078" />
            <stop offset="0.45" stopColor="#FF7A1A" />
            <stop offset="1" stopColor="#C94B00" />
          </linearGradient>
          <linearGradient id={`${uid}-fillL`} x1="16" y1="12" x2="32" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FF9642" stopOpacity="0.34" />
            <stop offset="1" stopColor="#E05A00" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id={`${uid}-fillR`} x1="32" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FF7A1A" stopOpacity="0.16" />
            <stop offset="1" stopColor="#9C3800" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id={`${uid}-arrow`} x1="20" y1="40" x2="44" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FF8A2E" />
            <stop offset="1" stopColor="#FFD29D" />
          </linearGradient>
        </defs>

        <rect width="64" height="64" rx="16" fill={`url(#${uid}-bg)`} />
        <rect width="64" height="64" rx="16" fill={`url(#${uid}-glow)`} />
        <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke="#FF8A2E" strokeOpacity="0.26" strokeWidth="1.5" />

        {/* Faceted 3D Signal Orange Shield */}
        <path
          d="M32 10.5L14.5 17.8V32.4C14.5 42.6 22 50.4 32 54V10.5Z"
          fill={`url(#${uid}-fillL)`}
        />
        <path
          d="M32 10.5L49.5 17.8V32.4C49.5 42.6 42 50.4 32 54V10.5Z"
          fill={`url(#${uid}-fillR)`}
        />
        <path
          d="M32 10.5L49.5 17.8V32.4C49.5 42.6 42 50.4 32 54C22 50.4 14.5 42.6 14.5 32.4V17.8L32 10.5Z"
          stroke={`url(#${uid}-stroke)`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M32 15L45 20.5V32C45 39.8 39.4 45.9 32 48.9C24.6 45.9 19 39.8 19 32V20.5L32 15Z"
          stroke="#FFC078"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Rising Edge Bars & Compounding Arrow inside Shield */}
        <rect x="22" y="34.5" width="3.5" height="6.5" rx="1.4" fill="#FF7A1A" fillOpacity="0.55" />
        <rect x="27.5" y="31" width="3.5" height="10" rx="1.4" fill="#FF8A2E" fillOpacity="0.78" />
        <rect x="33" y="27" width="3.5" height="14" rx="1.4" fill="#FFA24C" fillOpacity="0.92" />
        <rect x="38.5" y="29" width="3.5" height="12" rx="1.4" fill="#FF7A1A" fillOpacity="0.65" />

        <path
          d="M21 37.5C26.5 35.8 32 31.2 38.8 22.8"
          stroke={`url(#${uid}-arrow)`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M33.8 22.2L40.2 21.4L39.6 27.8"
          stroke={`url(#${uid}-arrow)`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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
