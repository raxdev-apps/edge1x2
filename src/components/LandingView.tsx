import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Compass,
  Moon,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  APP_VERSION,
  computeModelStats,
  EdgeState,
  formatOdds,
  Lang,
  OddsFormat,
  pick,
  simulateGrowth,
} from '../lib/edgeEngine';
import { MARKET_LABELS } from '../lib/i18n';
import { ClubCrest, EdgeLogo, GrowthChart, LangFlag, ProbRing, RaxLogo, Sparkline } from './Visuals';
import { PWAInstallButton } from './PWACards';
import { RxLoginSlot } from './RxAuthCard';
import { TickerBand } from './TickerBand';

interface LandingViewProps {
  state: EdgeState;
  lang: Lang;
  mode: 'dark' | 'light';
  oddsFmt: OddsFormat;
  glowOn: boolean;
  onToggleGlow: () => void;
  onToggleMode: () => void;
  onChangeLang: (l: Lang) => void;
  onEnterApp: (tab?: 'home' | 'scanner' | 'analyzer' | 'journal' | 'results' | 'calculator') => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  state,
  lang,
  mode,
  oddsFmt,
  glowOn,
  onToggleGlow,
  onToggleMode,
  onChangeLang,
  onEnterApp,
}) => {
  const stats = computeModelStats(state, true);
  const topPicks = pick(state.matches, state.maxPicks || 5, lang);
  const p0 = topPicks[0];
  const sim = simulateGrowth({ bank: 100, n: 45, win: 52, odds: 2.25, months: 12 });
  const sl = lang === 'sl';

  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Live monthly rebalance countdown (matches GoalCompound fc3)
  const [countdown, setCountdown] = useState({ txt: '—', pct: 50 });
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      let s = Math.max(0, (end.getTime() - now.getTime()) / 1000);
      const d = Math.floor(s / 86400);
      s -= d * 86400;
      const h = Math.floor(s / 3600);
      s -= h * 3600;
      const txt = d > 0 ? `${d}d ${h}h` : `${h}h ${Math.floor(s / 60)}m`;
      const pct = Math.round(((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100);
      setCountdown({ txt, pct });
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  // Smooth count-up for hero KPIs (matches GoalCompound data-count)
  const [animR, setAnimR] = useState(stats.pr);
  const [animWr, setAnimWr] = useState(stats.wr);
  useEffect(() => {
    const rm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) {
      setAnimR(stats.pr);
      setAnimWr(stats.wr);
      return;
    }
    const targetR = stats.pr;
    const targetWr = stats.wr;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 1400);
      const ease = 1 - Math.pow(1 - k, 3);
      setAnimR(targetR * ease);
      setAnimWr(targetWr * ease);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [stats.pr, stats.wr]);

  // Ambient rising ember particle canvas (matches GoalCompound #lnFx)
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let raf = 0;
    let mx = -999;
    let my = -999;

    const resize = () => {
      const r = canvas.parentElement?.getBoundingClientRect();
      if (!r) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(60, Math.max(24, Math.round(W / 24)));
    const pts = Array.from({ length: count }, () => ({
      x: Math.random() * Math.max(W, 320),
      y: Math.random() * Math.max(H, 480),
      vx: (Math.random() - 0.5) * 10,
      vy: -5 - Math.random() * 12,
      r: 1 + Math.random() * 1.6,
    }));

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const onLeave = () => {
      mx = -999;
      my = -999;
    };
    host.addEventListener('mousemove', onMove);
    host.addEventListener('mouseleave', onLeave);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);
      const col = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#FF7A1A';
      ctx.fillStyle = col;
      ctx.strokeStyle = col;

      for (const p of pts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const dx = p.x - mx;
        const dy = p.y - my;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < 120) {
          p.x += (dx / d) * 32 * dt;
          p.y += (dy / d) * 32 * dt;
        }
        if (p.y < -8) {
          p.y = H + 8;
          p.x = Math.random() * W;
        }
        if (p.x < -8) p.x = W + 8;
        if (p.x > W + 8) p.x = -8;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      host.removeEventListener('mousemove', onMove);
      host.removeEventListener('mouseleave', onLeave);
    };
  }, [mode]);

  // 3D Parallax stage tilt (matches GoalCompound lnStage)
  const applyTilt = (nx: number, ny: number) => {
    const st = stageRef.current;
    if (!st) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    st.querySelectorAll<HTMLElement>('[data-depth]').forEach((node) => {
      const k = Number(node.dataset.depth || 0);
      const isPhone = node.dataset.phone === '1';
      const base = isPhone ? 'translateY(-50%) ' : '';
      node.style.transform = `${base}translate3d(${(-nx * k).toFixed(1)}px, ${(-ny * k).toFixed(1)}px, 0)`;
    });
    st.style.transform = `perspective(1200px) rotateY(${(nx * 6).toFixed(2)}deg) rotateX(${(-ny * 6).toFixed(2)}deg)`;
  };

  const resetTilt = () => {
    const st = stageRef.current;
    if (!st) return;
    st.querySelectorAll<HTMLElement>('[data-depth]').forEach((node) => {
      node.style.transform = node.dataset.phone === '1' ? 'translateY(-50%)' : '';
    });
    st.style.transform = '';
  };

  const features = sl
    ? [
        ['Statistični model 1X2', 'Utežena forma zadnjih 6 tekem (40 % splošno, 60 % doma/gostje) v kombinaciji s tržnimi kvotami Top 10 stavnic.'],
        ['Samo single stave', 'Brez kombinacij. Največ 5 izbranih na dan, pogosto tudi 0 – kadar ni prednosti, ni stave.'],
        ['Dinamični 1R in rebalans', 'Vložek 0.75–1.50 R glede na Edge Score in mesečni preračun 1R (1 % bankrolla) za obrestno rast.'],
        ['Podrobna statistika & CLV', 'Lestvica lige, zadnjih 5 rezultatov, medsebojne tekme (H2H), posest, streli ter zapis zaključnih kvot (CLV).'],
        ['0 € in zasebno', 'Brez naročnine, reklam in sledenja. Denarnica deluje lokalno ali sinhronizirano v RAXDEV oblaku.'],
        ['Po tvoje', 'Svetel in temen način, SL/EN, decimalne/ulomljene/US kvote, namestitev na telefon in vodič po korakih.'],
      ]
    : [
        ['1X2 statistical model', 'Time-weighted 6-match form (40% overall, 60% home/away) blended with Top 10 bookmaker consensus odds.'],
        ['Singles only', 'No accumulators. Up to 5 qualified picks a day, often 0 — no measurable edge, no bet.'],
        ['Dynamic 1R & rebalance', '0.75–1.50 R sizing by Edge Score anchored to 1% of bankroll with monthly recalculation.'],
        ['Deep stats & CLV log', 'League standings, last 5 scores, H2H, shots & possession, plus logged closing odds (CLV).'],
        ['Free & private', 'No subscriptions, ads, or tracking. Works locally in your browser or synced with RAXDEV Cloud.'],
        ['Tailored to you', 'Light & dark themes, SL/EN UI, decimal/fractional/US odds, installable PWA and step-by-step guide.'],
      ];

  const icons = [BarChart3, Target, TrendingUp, ShieldCheck, Compass, SlidersHorizontal];

  return (
    <div
      ref={hostRef}
      className="min-h-screen relative overflow-x-clip"
      onMouseMove={(e) => {
        const st = stageRef.current;
        if (!st) return;
        const r = st.getBoundingClientRect();
        const nx = Math.max(-0.6, Math.min(0.6, (e.clientX - r.left - r.width / 2) / r.width));
        const ny = Math.max(-0.6, Math.min(0.6, (e.clientY - r.top - r.height / 2) / r.height));
        applyTilt(nx, ny);
      }}
      onMouseLeave={resetTilt}
    >
      {/* Hero ambient floating embers canvas (GoalCompound #lnFx) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[100vh] z-0">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Top Bar — clean GoalCompound two-sided header */}
      <header className="relative z-10 max-w-6xl mx-auto px-3 sm:px-5 pt-3.5 sm:pt-4 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0">
          <EdgeLogo size={38} />
          <div className="flex flex-col leading-none">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-[var(--txt)]">Edge 1X2</span>
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-[var(--mut)] mt-0.5">
              by RAXDEV
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* SL/EN Flags just like GoalCompound */}
          <div className="flex items-center gap-1.5 mr-0.5">
            {(['sl', 'en'] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  aria-label={code === 'sl' ? 'Slovenščina' : 'English'}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-0.5 cursor-pointer transition-opacity ${
                    active ? 'opacity-100 text-[var(--txt)]' : 'opacity-60 hover:opacity-95 text-[var(--mut)]'
                  }`}
                >
                  <span
                    className={`rounded-[4px] overflow-hidden block ${
                      active ? 'ring-2 ring-[var(--acc)]' : 'ring-1 ring-[var(--line2)]'
                    }`}
                  >
                    <LangFlag lang={code} />
                  </span>
                  <span className="mono text-[9px] font-extrabold tracking-wider uppercase">{code}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleMode}
            aria-label={sl ? 'Svetlo / temno' : 'Light / dark mode'}
            className="hidden sm:flex w-9 h-9 rounded-full border border-[var(--line2)] bg-[var(--card)] items-center justify-center text-[var(--txt)] hover:border-[var(--acc)] transition-colors cursor-pointer"
          >
            {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <RxLoginSlot />
          <PWAInstallButton lang={lang} />

          <button
            type="button"
            onClick={() => onEnterApp('home')}
            className="edge-btn-primary px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{sl ? 'Vstopi v Edge 1X2' : 'Enter Edge 1X2'}</span>
            <span className="sm:hidden">{sl ? 'Vstopi' : 'Enter'}</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </header>

      {/* Hero Split — exact GoalCompound .ln-hero proportions */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-6 pb-4 grid lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[calc(100vh-170px)]">
        {/* Left Copy */}
        <div className="lg:col-span-6 min-w-0 space-y-5">
          <div className="mono text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--acc)]">
            {sl ? '100 % brezplačno · brez registracije · 1X2 skener' : '100% free · no sign-up · 1X2 scanner'}
          </div>

          <h1
            className="text-[clamp(40px,6.2vw,76px)] font-extrabold tracking-[-0.035em] leading-[0.98]"
            style={{ textWrap: 'balance' }}
          >
            {sl ? 'Disciplina, ki najde ' : 'Discipline that finds '}
            <em className="not-italic inline-block edge-hero-em">
              {sl ? 'vrednost.' : 'value.'}
            </em>
          </h1>

          <p className="text-[clamp(16px,1.7vw,19px)] text-[var(--lead)] max-w-[34em] leading-relaxed">
            {sl
              ? 'Edge 1X2 vsak dan s statističnim modelom izbere 0–5 vrednostnih stav za trge 1, 2, 1X in X2. Dinamični vložek v R, mesečni rebalans in popolna kalibracija vsakega predloga.'
              : "Every day Edge 1X2's statistical model selects 0–5 value bets across 1, 2, 1X and X2 markets. Dynamic R sizing, a monthly rebalance and full calibration of every pick."}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onEnterApp('home')}
              className="edge-btn-primary px-6 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{sl ? 'Vstopi v Edge 1X2' : 'Enter Edge 1X2'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('analyzer')}
              className="px-6 py-3.5 rounded-2xl border border-[var(--line2)] bg-[var(--card)] font-bold text-sm sm:text-base text-[var(--txt)] hover:border-[var(--acc)] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 text-[var(--acc)]" />
              <span>{sl ? 'Preizkusi analizator' : 'Try Analyzer'}</span>
            </button>
          </div>

          {/* 3 Hero KPI boxes (count-up on load like GoalCompound) */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-3 max-w-[540px]">
            <div className="edge-card p-3 sm:p-3.5 backdrop-blur-md">
              <div className="mono text-lg sm:text-[22px] font-bold edge-gradient-text">
                {animR >= 0 ? '+' : ''}
                {animR.toFixed(1)}R
              </div>
              <div className="text-[11px] sm:text-xs text-[var(--mut)] mt-0.5">
                {sl ? 'rezultat modela' : 'model result'}
              </div>
            </div>
            <div className="edge-card p-3 sm:p-3.5 backdrop-blur-md">
              <div className="mono text-lg sm:text-[22px] font-bold text-[var(--txt)]">
                {Math.round(animWr)} %
              </div>
              <div className="text-[11px] sm:text-xs text-[var(--mut)] mt-0.5">
                {sl ? 'zadetkov' : 'hit rate'}
              </div>
            </div>
            <div className="edge-card p-3 sm:p-3.5 backdrop-blur-md">
              <div className="mono text-lg sm:text-[22px] font-bold text-[var(--amber)]">
                0–5
              </div>
              <div className="text-[11px] sm:text-xs text-[var(--mut)] mt-0.5">
                {sl ? 'stav na dan' : 'bets a day'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive 3D Phone & Floating Cards Stage (GoalCompound .ln-stage) */}
        <div className="lg:col-span-6 min-w-0">
          <div
            ref={stageRef}
            className="relative h-[500px] sm:h-[550px] transition-transform duration-200 ease-out"
          >
            {/* 3 Rotating 3D Orbits */}
            <div className="edge-orbit edge-orbit-a" />
            <div className="edge-orbit edge-orbit-b" />
            <div className="edge-orbit edge-orbit-c" />

            {/* Phone Mockup (centered, data-depth=10) */}
            <div
              data-depth="10"
              data-phone="1"
              className="edge-phone-in absolute left-1/2 top-1/2 -translate-y-1/2 w-[min(268px,58vw)] -ml-[calc(min(268px,58vw)/2)] aspect-[9/18.6] rounded-[40px] p-2.5 border border-[#3A3F48] transition-transform duration-300 ease-out z-10"
              style={{
                background: 'linear-gradient(160deg, #2A2E35, #0E1013)',
                boxShadow: '0 50px 80px -30px rgba(0,0,0,0.8), inset 0 0 0 2px rgba(255,255,255,0.04)',
              }}
            >
              {/* Notch */}
              <div className="absolute left-1/2 top-4 -ml-[37px] w-[74px] h-[19px] rounded-xl bg-[#07080A] z-20" />

              {/* Screen */}
              <div
                className="h-full rounded-[30px] pt-10 px-3 pb-2.5 flex flex-col gap-2 overflow-hidden relative"
                style={{ background: 'radial-gradient(120% 60% at 50% 0%, var(--bg2), var(--bg))' }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <EdgeLogo size={24} />
                  <b className="text-[12.5px] font-extrabold text-[var(--txt)]">Edge 1X2</b>
                  <span className="ml-auto mono text-[10px] font-bold text-[var(--acc)]">v{APP_VERSION}</span>
                </div>

                <div className="rounded-[14px] p-2.5 bg-[var(--card)] border border-[var(--line)]">
                  <div className="text-[9px] uppercase tracking-wider font-bold text-[var(--mut)]">
                    {sl ? 'Rezultat modela' : 'Model result'}
                  </div>
                  <div className="mono text-[22px] font-extrabold leading-tight edge-gradient-text">
                    {stats.pr >= 0 ? '+' : ''}
                    {stats.pr.toFixed(1)}R
                  </div>
                  <Sparkline values={stats.cumR} height={74} />
                  <div className="flex justify-between text-[9px] text-[var(--mut)] mt-1">
                    <span>
                      <b className="block text-[11px] text-[var(--txt)] mono">{stats.settledCount}</b>
                      {sl ? 'stav' : 'bets'}
                    </span>
                    <span>
                      <b className="block text-[11px] text-[var(--txt)] mono">{stats.wr.toFixed(0)} %</b>
                      {sl ? 'zadetost' : 'hit rate'}
                    </span>
                    <span>
                      <b className={`block text-[11px] mono ${stats.roi >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                        {stats.roi >= 0 ? '+' : ''}
                        {stats.roi.toFixed(1)}%
                      </b>
                      ROI
                    </span>
                  </div>
                </div>

                <div className="text-[10px] uppercase tracking-wider font-extrabold text-[var(--mut)] pt-0.5">
                  {sl ? 'Današnji izbor' : "Today's picks"}
                </div>

                {topPicks.length > 0 ? (
                  <div className="space-y-1.5">
                    {topPicks.slice(0, 2).map((item) => (
                      <div
                        key={item.m.id}
                        className="flex items-center gap-2 p-2 rounded-xl bg-[var(--card)] border border-[var(--line)] text-[10.5px]"
                      >
                        <ClubCrest name={item.c.k === '1' || item.c.k === '1X' ? item.m.home : item.m.away} size="xs" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <b className="block truncate text-[11px] text-[var(--txt)]">
                            {item.m.home} – {item.m.away}
                          </b>
                          <span className="text-[9.5px] text-[var(--mut)] block truncate">
                            {MARKET_LABELS[lang][item.c.k]} · Score {item.c.sc}
                          </span>
                        </div>
                        <em className="not-italic mono font-bold text-[11px] text-[var(--amber)] px-1.5 py-0.5 rounded-md bg-[var(--acc)]/15 shrink-0">
                          {formatOdds(item.c.o, oddsFmt)}
                        </em>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-[var(--card)] border border-[var(--line)] text-[10.5px] leading-snug text-[var(--soft)] font-semibold">
                    {sl ? 'Danes brez stave – tudi to je disciplina.' : "No picks today – that's discipline too."}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onEnterApp('scanner')}
                  className="mt-auto w-full py-2 rounded-[11px] text-[11.5px] font-extrabold edge-btn-primary cursor-pointer"
                >
                  {sl ? 'Vstopi v aplikacijo' : 'Open Edge 1X2'}
                </button>

                <div className="flex justify-around pt-1.5 pb-0.5">
                  <i className="w-4 h-1 rounded-full bg-[var(--acc)]" />
                  <i className="w-4 h-1 rounded-full bg-[var(--line2)]" />
                  <i className="w-4 h-1 rounded-full bg-[var(--line2)]" />
                  <i className="w-4 h-1 rounded-full bg-[var(--line2)]" />
                  <i className="w-4 h-1 rounded-full bg-[var(--line2)]" />
                </div>
              </div>
            </div>

            {/* Floating Card 1 (bottom-left: today's top pick or GoalCompound fallback) */}
            <div
              data-depth="34"
              className="edge-pop edge-card !bg-[var(--solid)]/95 backdrop-blur-md z-20 absolute left-0 lg:-left-6 bottom-2 sm:bottom-auto sm:top-[58%] p-3 sm:p-3.5 max-w-[235px] sm:max-w-[270px] shadow-2xl overflow-hidden"
              style={{ animationDelay: '0.35s' }}
            >
              {p0 ? (
                <>
                  <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)] truncate">
                    {sl ? 'današnja stava' : "today's pick"} · {p0.m.lg}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <b className="text-xs sm:text-sm truncate text-[var(--txt)]">
                      {p0.m.home} : {p0.m.away}
                    </b>
                    <span className="mono font-bold text-xs sm:text-sm px-2 py-0.5 rounded-lg bg-[var(--acc)]/15 text-[var(--amber)] shrink-0">
                      {p0.c.k} @ {formatOdds(p0.c.o, oddsFmt)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--mut)] mt-1 mono truncate">
                    Score {p0.c.sc} · EV +{(p0.v * 100).toFixed(1)}% · {p0.c.R.toFixed(2)}R
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                    {sl ? 'današnja stava' : "today's pick"}
                  </div>
                  <b className="block text-xs sm:text-sm text-[var(--txt)] mt-1 leading-snug">
                    {sl ? 'Danes brez stave – tudi to je disciplina.' : "No picks today – that's discipline too."}
                  </b>
                </>
              )}
            </div>

            {/* Floating Card 2 (top-right: model result sparkline, exact GoalCompound fc2) */}
            <div
              data-depth="22"
              className="edge-pop edge-card !bg-[var(--solid)]/95 backdrop-blur-md z-20 absolute right-0 lg:-right-6 top-2 sm:top-5 w-[165px] sm:w-[215px] p-3 sm:p-3.5 shadow-2xl overflow-hidden"
              style={{ animationDelay: '0.55s' }}
            >
              <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                {sl ? 'Rezultat modela' : 'Model result'}
              </div>
              <div className="mono text-xl sm:text-2xl font-extrabold edge-gradient-text leading-tight mt-0.5">
                {stats.pr >= 0 ? '+' : ''}
                {stats.pr.toFixed(1)}R
              </div>
              <div className="mt-1">
                <Sparkline values={stats.cumR} height={62} />
              </div>
            </div>

            {/* Floating Card 3 (top-left: live rebalance countdown ring, exact GoalCompound fc3) */}
            <div
              data-depth="46"
              className="edge-pop edge-card !bg-[var(--solid)]/95 backdrop-blur-md z-20 absolute left-0 lg:-left-3 top-[22%] sm:top-[12%] p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 shadow-2xl"
              style={{ animationDelay: '0.75s' }}
            >
              <ProbRing percent={countdown.pct} label={countdown.txt} size={52} />
              <div>
                <div className="mono text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                  1R = {state.unit} %
                </div>
                <b className="text-xs sm:text-sm font-bold text-[var(--txt)] block whitespace-nowrap">
                  {sl ? 'do rebalansa' : 'to rebalance'}
                </b>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Dual Ticker Band (matches GoalCompound .band directly under hero) */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5">
        <TickerBand
          matches={state.matches}
          bets={state.modelBets}
          oddsFmt={oddsFmt}
          lang={lang}
          glowOn={glowOn}
          onToggleGlow={onToggleGlow}
          onNavigate={(tab) => onEnterApp(tab)}
        />
      </div>

      {/* 3 Steps (.ln-how) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-14 pb-4">
        <div className="mono text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--acc)] mb-2">
          {sl ? 'Kako deluje' : 'How it works'}
        </div>
        <h2
          className="text-[clamp(28px,4.2vw,44px)] font-extrabold tracking-tight leading-[1.08] mb-7 max-w-[16em]"
          style={{ textWrap: 'balance' }}
        >
          {sl ? 'Od tekme do stave v treh korakih' : 'From fixture to bet in three steps'}
        </h2>
        <div className="grid md:grid-cols-3 gap-3.5">
          {[
            [
              '01',
              sl ? 'Algoritem preišče tekme' : 'The algorithm scans fixtures',
              sl
                ? 'Vsak dan ob 08:08 in 14:14 preveri tekme glavnih evropskih lig, uteži formo zadnjih 6 tekem (40 % splošno, 60 % doma/gostje) in primerja Top 10 stavnic.'
                : 'Twice daily at 08:08 and 14:14 it scans major European leagues, weighs 6-match home/away form, and compares Top 10 bookmakers.',
            ],
            [
              '02',
              sl ? 'Igra samo prave vrednosti' : 'It plays only real value',
              sl
                ? 'V izbor pride le stava s kvoto ≥ 2.00, PPG ≥ 1.83, največ 1 porazom v zadnjih 5, Edge Scorom ≥ 68 ter pozitivnim robom ≥ +3 %.'
                : 'A bet qualifies only when odds ≥ 2.00, PPG ≥ 1.83, max 1 loss in last 5, Edge Score ≥ 68, and model edge ≥ +3%.',
            ],
            [
              '03',
              sl ? 'Odigraš z 1R in kalibriraš' : 'Stake with 1R and calibrate',
              sl
                ? 'Vložek se prilagodi med 0.75 R in 1.50 R, 1. v mesecu pa se bankroll preračuna – dobiček se obrestuje, izguba zmanjša tveganje.'
                : 'Stakes scale 0.75–1.50 R and on the 1st of each month 1R recalculates — profits compound and drawdowns reduce risk automatically.',
            ],
          ].map(([numStr, title, desc]) => (
            <div key={numStr} className="edge-card p-6">
              <div className="mono text-[42px] font-bold leading-none edge-gradient-text mb-3.5">{numStr}</div>
              <h3 className="text-[17.5px] font-bold mb-1.5 text-[var(--txt)]">{title}</h3>
              <p className="text-[14.5px] text-[var(--mut)] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features (.ln-feat) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-14 pb-4">
        <div className="mono text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--acc)] mb-2">
          {sl ? 'Zakaj Edge 1X2' : 'Why Edge 1X2'}
        </div>
        <h2
          className="text-[clamp(28px,4.2vw,44px)] font-extrabold tracking-tight leading-[1.08] mb-7 max-w-[16em]"
          style={{ textWrap: 'balance' }}
        >
          {sl ? 'Zgrajeno za disciplino, ne za srečo' : 'Built for discipline, not luck'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {features.map(([title, desc], idx) => {
            const Icon = icons[idx];
            return (
              <div key={title} className="edge-card p-6">
                <div className="w-11 h-11 rounded-[13px] flex items-center justify-center bg-[var(--hl)] text-[var(--acc)] border border-[var(--acc)]/40 mb-3.5">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[17.5px] font-bold mb-1.5 text-[var(--txt)]">{title}</h3>
                <p className="text-[14.5px] text-[var(--mut)] leading-relaxed">{desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Compounding Growth Section (.ln-grow) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-14 pb-4">
        <div className="edge-card p-6 sm:p-7 grid lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-5 space-y-3.5">
            <div className="mono text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--acc)]">
              {sl ? 'Moč obrestovanja' : 'Compounding edge'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
              {sl ? 'Majhna prednost, dolg rok' : 'Small edge, long horizon'}
            </h2>
            <p className="text-sm sm:text-base text-[var(--lead)] leading-relaxed">
              {sl
                ? `Pri 45 stavah na mesec, 52 % zadetosti in povprečni kvoti 2,25 zraste 100 R v 12 mesecih na ${sim.comp[sim.comp.length - 1].toFixed(0)} R z rebalansom – proti ${sim.fixed[sim.fixed.length - 1].toFixed(0)} R s fiksnim vložkom.`
                : `At 45 bets/month, 52% hit rate and 2.25 average odds, 100 R compounds to ${sim.comp[sim.comp.length - 1].toFixed(0)} R in 12 months with monthly rebalancing — versus ${sim.fixed[sim.fixed.length - 1].toFixed(0)} R fixed.`}
            </p>
            <p className="text-xs text-[var(--mut)]">
              {sl ? 'Izračun pričakovane vrednosti, ne obljuba. Dejanski meseci nihajo.' : 'Expected-value projection, not a guarantee. Real months fluctuate.'}
            </p>
            <button
              type="button"
              onClick={() => onEnterApp('calculator')}
              className="px-5 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>{sl ? 'Preizkusi kalkulator' : 'Try Calculator'}</span>
              <ArrowRight className="w-4 h-4 text-[var(--acc)]" />
            </button>
          </div>
          <div className="lg:col-span-7 space-y-2">
            <GrowthChart
              comp={sim.comp}
              fixed={sim.fixed}
              startLabel={sl ? 'začetek' : 'start'}
              endLabel={sl ? '12. mesec' : 'month 12'}
            />
            <div className="flex flex-wrap justify-center gap-5 text-xs text-[var(--mut)] pt-1">
              <span className="inline-flex items-center gap-2">
                <i className="w-3 h-1 rounded-full inline-block" style={{ background: 'var(--grad)' }} />
                {sl ? 'Sestavljeno z rebalansom' : 'Compounded with rebalance'}
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="w-3 h-1 rounded-full inline-block bg-[var(--mut)]" />
                {sl ? 'Fiksni vložek' : 'Fixed stake'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA (.ln-final) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-14 pb-6">
        <div
          className="edge-card p-8 sm:p-14 text-center rounded-[28px] space-y-4"
          style={{
            background: 'radial-gradient(80% 120% at 50% 0%, var(--hl), transparent 70%), var(--card)',
          }}
        >
          <h2 className="text-[clamp(26px,4vw,42px)] font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
            {sl ? 'Pripravljen na pregled današnjih tekem?' : "Ready to scan today's matchday?"}
          </h2>
          <p className="text-sm sm:text-base text-[var(--lead)] max-w-xl mx-auto leading-relaxed">
            {sl
              ? 'Odpri aplikacijo, nastavi bankroll in poglej kandidate ali pa v analizatorju ročno testiraj formo ekip.'
              : 'Open the app, configure your bankroll and check today’s candidates or test team form manually in the analyzer.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onEnterApp('home')}
              className="edge-btn-primary px-6 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{sl ? 'Vstopi v Edge 1X2' : 'Enter Edge 1X2'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('scanner')}
              className="px-6 py-3.5 rounded-2xl border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] font-bold text-sm sm:text-base text-[var(--txt)] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 text-[var(--acc)]" />
              <span>{sl ? 'Odpri kandidate' : 'Open Candidates'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* RAXDEV Ecosystem Banner & Footer (exact GoalCompound .rax) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 pt-4 pb-10">
        <aside className="edge-rax" aria-label="RAXDEV">
          <RaxLogo width={64} className="shrink-0" />
          <div className="flex-1 min-w-[190px]">
            <small className="block text-[11px] tracking-[0.12em] font-extrabold text-[#B8ACA2] uppercase">
              {sl ? 'Del ekosistema' : 'Part of the ecosystem'}
            </small>
            <b className="block text-lg font-extrabold tracking-tight my-0.5 edge-rax-word">RAXDEV</b>
            <span className="text-[12.5px] text-[#B8ACA2]">
              {sl
                ? 'Še več brezplačnih orodij in iger brez reklam · raxdev-apps.github.io'
                : 'More free, ad-free tools & games · raxdev-apps.github.io'}
            </span>
          </div>
          <a
            href="https://raxdev-apps.github.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 bg-[#FF7A1A] text-[#170A00] font-black text-sm whitespace-nowrap hover:brightness-105 transition"
          >
            <span>{sl ? 'Odpri RAXDEV' : 'Open RAXDEV'}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </aside>

        <p className="text-center text-xs text-[var(--mut)] mt-5 leading-relaxed">
          <b className="text-[var(--txt)]">Edge 1X2 v{APP_VERSION}</b> · © 2026 RAXDEV ·{' '}
          {sl ? 'Brez reklam in sledenja' : 'No ads or tracking'}
          <br />
          {sl ? 'Samo za polnoletne (18+); stavi odgovorno.' : 'Adults only (18+); bet responsibly.'}
        </p>
      </section>
    </div>
  );
};
