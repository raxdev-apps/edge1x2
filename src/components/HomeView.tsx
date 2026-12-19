import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, Calculator, CheckCircle2, PieChart, Radar, ShieldCheck, Wallet } from 'lucide-react';
import {
  APP_VERSION,
  computeModelStats,
  computeStats,
  EdgeState,
  formatOdds,
  Lang,
  monthKey,
  OddsFormat,
  pick,
  picksToPlay,
} from '../lib/edgeEngine';
import { formatDateTime, formatEur, MARKET_LABELS } from '../lib/i18n';
import { ClubCrest, ProbRing, Sparkline } from './Visuals';
import { PWAInstallAndNotifCards } from './PWACards';
import { RxAccountCard } from './RxAuthCard';
import { TickerBand } from './TickerBand';

interface HomeViewProps {
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  liveError: string | null;
  glowOn: boolean;
  onToggleGlow: () => void;
  onNavigate: (tab: 'home' | 'scanner' | 'analyzer' | 'journal' | 'results' | 'calculator') => void;
  onStartNewMatch: () => void;
  onOpenStarterGuide: () => void;
  onOpenNews: () => void;
  hasNewUpdate?: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  lang,
  oddsFmt,
  liveError,
  glowOn,
  onToggleGlow,
  onNavigate,
  onStartNewMatch,
  onOpenStarterGuide,
  onOpenNews,
  hasNewUpdate = false,
}) => {
  const sl = lang === 'sl';
  const stats = computeStats(state, true);
  const modelStats = computeModelStats(state, true);
  const topPicks = pick(state.matches, state.maxPicks || 5, lang);
  const toPlayCount = picksToPlay(state, lang).length;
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

  const currentMonth = monthKey();
  const monthPnlEur = state.bets
    .filter((b) => !b.trackedOnly && b.settledMonth === currentMonth && (b.res === 'won' || b.res === 'lost'))
    .reduce((acc, b) => acc + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R) * b.ur, 0);

  const latest = state.updateLog?.[0];
  const scan = state.scanSummary;
  const lastUpdatedIso = latest?.at || scan?.scannedAt || state.updated;
  const isStale = Boolean(lastUpdatedIso && Date.now() - Date.parse(lastUpdatedIso) > 26 * 3600e3);

  const candidatesCount = latest?.candidatesCount ?? scan?.transferred ?? state.matches.length;
  const qualifiedCount = latest?.qualifiedCount ?? scan?.qualified ?? topPicks.length;
  const openCount = latest?.openCount ?? state.modelBets.filter((b) => b.res === 'pending').length;
  const settledTotal = latest?.settledCount ?? modelStats.settledCount;
  const wonTotal = latest?.wonCount ?? modelStats.wins;
  const lostTotal = latest?.lostCount ?? modelStats.losses;
  const leaguesScanned = latest?.leaguesScanned ?? scan?.leaguesScanned ?? 8;
  const fixtures24h = latest?.fixtures24h ?? scan?.fixtures24h;

  const summaryParts = [
    sl ? `${candidatesCount} kandidatov (${qualifiedCount} predlogov)` : `${candidatesCount} candidates (${qualifiedCount} picks)`,
    sl
      ? `zaključenih ${settledTotal} (${wonTotal} ✓ / ${lostTotal} ✗)`
      : `settled ${settledTotal} (${wonTotal} ✓ / ${lostTotal} ✗)`,
    sl ? `${openCount} odprtih` : `${openCount} open`,
    fixtures24h != null
      ? sl
        ? `pregledano ${leaguesScanned} lig (${fixtures24h} tekem)`
        : `scanned ${leaguesScanned} leagues (${fixtures24h} fixtures)`
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Compact GoalCompound-style Clickable Update Banner */}
      <button
        type="button"
        onClick={onOpenNews}
        className="w-full edge-card rounded-2xl px-4 py-3 flex items-center gap-3.5 text-left hover:border-[var(--acc)] transition-colors cursor-pointer group"
      >
        <span
          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
            lastUpdatedIso && !isStale
              ? 'bg-[var(--acc)] shadow-[0_0_10px_color-mix(in_srgb,var(--acc)_75%,transparent)]'
              : 'bg-[var(--amber)]/55'
          }`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <b className="text-sm sm:text-[15px] font-extrabold text-[var(--txt)]">
              {lastUpdatedIso
                ? `${sl ? 'Zadnja posodobitev:' : 'Last update:'} ${formatDateTime(lastUpdatedIso, lang)}`
                : sl
                  ? 'Zadnja posodobitev: čaka na prenos'
                  : 'Last update: awaiting sync'}
            </b>
            {hasNewUpdate && !isStale && (
              <span className="mono text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded edge-btn-primary animate-pulse">
                {sl ? 'novo' : 'new'}
              </span>
            )}
            {isStale && (
              <span className="mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--amber)]/15 text-[var(--amber)]">
                {sl ? 'zastarelo' : 'stale'}
              </span>
            )}
          </div>
          <div className="text-xs text-[var(--mut)] mt-0.5 leading-snug">
            {liveError && !lastUpdatedIso ? liveError : summaryParts.join(' · ')}
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-[var(--mut)] group-hover:text-[var(--acc)] group-hover:translate-x-0.5 transition-all shrink-0" />
      </button>

      {/* Hero Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-5">
          <h1
            className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.05]"
            style={{ textWrap: 'balance' }}
          >
            {sl ? 'Prednost 1X2, ki se ' : '1X2 edge that '}
            <span className="edge-hero-em">{sl ? 'obrestuje.' : 'compounds.'}</span>
          </h1>
          <p className="text-sm sm:text-base text-[var(--lead)] max-w-2xl leading-relaxed">
            {sl
              ? 'Dnevni skener tekem za trge 1, 2, 1X in X2. Vsaka kvalificirana stava prestane filter kvote ≥ 2.00, forme PPG ≥ 1.83, roba ≥ +3 % in Edge Scora ≥ 68.'
              : 'Daily fixture scanner for 1, 2, 1X, and X2 markets. Every qualified bet clears odds ≥ 2.00, PPG ≥ 1.83, edge ≥ +3%, and Edge Score ≥ 68.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="edge-btn-primary px-5 py-3 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Radar className="w-4 h-4" />
              <span>{sl ? `Kandidati · ${toPlayCount} za igro` : `Candidates · ${toPlayCount} to play`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onStartNewMatch}
              className="px-5 py-3 rounded-xl border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Calculator className="w-4 h-4 text-[var(--acc)]" />
              <span>{sl ? 'Analiziraj tekmo' : 'Analyze Match'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--mut)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--acc)]" />
              {sl ? 'Samo single stave (1, 2, 1X, X2)' : 'Singles only (1, 2, 1X, X2)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-[var(--acc)]" />
              {sl ? `1R = ${state.unit} % bankrolla` : `1R = ${state.unit}% of bankroll`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[var(--acc)]" />
              {sl ? 'Kalibracija verjetnosti in EV' : 'Probability & EV calibration'}
            </span>
          </div>
        </div>

        {/* Performance Card */}
        <div className="lg:col-span-5">
          <div className="edge-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                  {sl ? 'Rezultat modela (Edge 1X2)' : 'Model performance (Edge 1X2)'}
                </div>
                <div className="mono text-4xl sm:text-5xl font-extrabold edge-gradient-text mt-1">
                  {modelStats.pr >= 0 ? '+' : ''}
                  {modelStats.pr.toFixed(2)}R
                </div>
              </div>
              <span className="mono text-xs font-bold text-[var(--acc)]">v{APP_VERSION}</span>
            </div>

            <Sparkline values={modelStats.cumR} height={115} />

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-dashed border-[var(--line2)] text-center">
              <div>
                <div className="mono font-bold text-base text-[var(--txt)]">{modelStats.settledCount}</div>
                <div className="text-[11px] text-[var(--mut)]">{sl ? 'obračunanih' : 'settled'}</div>
              </div>
              <div>
                <div className="mono font-bold text-base text-[var(--txt)]">{modelStats.wr.toFixed(0)} %</div>
                <div className="text-[11px] text-[var(--mut)]">{sl ? 'zadetost' : 'hit rate'}</div>
              </div>
              <div>
                <div className={`mono font-bold text-base ${modelStats.roi >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                  {modelStats.roi >= 0 ? '+' : ''}
                  {modelStats.roi.toFixed(1)} %
                </div>
                <div className="text-[11px] text-[var(--mut)]">ROI</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Morning / Daily Briefing Card */}
      <div className="edge-card p-5 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Dnevni pregled' : 'Daily briefing'}
          </h2>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-[var(--mut)] mono">
              {sl ? `Največ ${state.maxPicks || 5} stav na dan` : `Max ${state.maxPicks || 5} picks/day`}
            </span>
            <button
              type="button"
              onClick={onOpenStarterGuide}
              className="px-3 py-1 rounded-lg border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold text-[var(--acc)] cursor-pointer transition-colors"
            >
              {sl ? 'Začetni vodič (5 kartic)' : 'Starter guide (5 cards)'}
            </button>
          </div>
        </div>
        <p className="text-sm text-[var(--soft)]">
          {topPicks.length > 0
            ? sl
              ? `Danes je v izboru ${topPicks.length} kvalificiranih tekem z prilagojenim EV ≥ +2 % in kvoto ≥ 2.00. Vložek se giblje med ${Math.min(...topPicks.map((p) => p.c.R)).toFixed(2)} R in ${Math.max(...topPicks.map((p) => p.c.R)).toFixed(2)} R.`
              : `Today's selection has ${topPicks.length} qualified matches with adjusted EV ≥ +2% and odds ≥ 2.00.`
            : sl
              ? 'Danes nobena tekma ne izpolnjuje vseh strogih pogojev (kvota ≥ 2.00, Score ≥ 68, prilagojen EV ≥ +2 %). Brez prednosti ni stave.'
              : 'No matches qualify today under strict model rules. No edge, no bet.'}
        </p>
        <p className="text-sm text-[var(--mut)]">
          {sl
            ? `Tvoj bankroll: ${formatEur(stats.bank, lang)} (1R = ${formatEur(stats.unitEur, lang)}) · Ta mesec: ${monthPnlEur >= 0 ? '+' : ''}${formatEur(monthPnlEur, lang)}.`
            : `Your bankroll: ${formatEur(stats.bank, lang)} (1R = ${formatEur(stats.unitEur, lang)}) · This month: ${monthPnlEur >= 0 ? '+' : ''}${formatEur(monthPnlEur, lang)}.`}
        </p>
      </div>

      {/* Dual Ticker Band */}
      <TickerBand
        matches={state.matches}
        bets={state.modelBets}
        oddsFmt={oddsFmt}
        lang={lang}
        glowOn={glowOn}
        onToggleGlow={onToggleGlow}
        onNavigate={(tab) => onNavigate(tab)}
      />

      {/* 3 Quick-Start Steps */}
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-[var(--mut)] mb-3">
          {sl ? 'Delovni potek v treh korakih' : 'Three-step workflow'}
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            {
              n: 1,
              title: sl ? 'Nastavi bankroll' : 'Set bankroll',
              desc: sl
                ? `Začetni kapital ${formatEur(state.start, lang)} · 1R = ${formatEur(stats.unitEur, lang)} do konca meseca.`
                : `Starting capital ${formatEur(state.start, lang)} · 1R = ${formatEur(stats.unitEur, lang)} all month.`,
              cta: sl ? 'Odpri dnevnik →' : 'Open journal →',
              tab: 'journal' as const,
              done: state.start > 0,
            },
            {
              n: 2,
              title: sl ? 'Preglej kandidate' : 'Scan candidates',
              desc: sl
                ? 'Filtriraj tekme po trgu (1, 2, 1X, X2), signalih, kvoti in Edge Scoru ter preveri kvote pri stavnici.'
                : 'Filter matches by market, signal tags, odds, and Edge Score, then verify bookmaker prices.',
              cta: sl ? 'Na kandidate →' : 'To candidates →',
              tab: 'scanner' as const,
              done: false,
            },
            {
              n: 3,
              title: sl ? 'Analiziraj in beleži' : 'Analyze & calibrate',
              desc: sl
                ? 'Vnesi formo zadnjih 6 tekem, preveri verjetnosti modela in spremljaj rezultate po pasovih.'
                : 'Input 6-match form, inspect model vs market probabilities, and track calibration bands.',
              cta: sl ? 'V analizator →' : 'Open analyzer →',
              tab: 'analyzer' as const,
              done: false,
            },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => onNavigate(s.tab)}
              className="edge-card p-5 text-left hover:border-[var(--acc)] transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-10 h-10 rounded-xl edge-btn-primary mono font-extrabold text-base flex items-center justify-center">
                    {s.done ? <CheckCircle2 className="w-5 h-5" /> : s.n}
                  </span>
                  <span className="mono text-xs font-bold uppercase tracking-wider text-[var(--acc)]">
                    {sl ? `Korak ${s.n}` : `Step ${s.n}`}
                  </span>
                </div>
                <div className="font-bold text-base text-[var(--txt)] mb-1">{s.title}</div>
                <p className="text-sm text-[var(--mut)] leading-relaxed">{s.desc}</p>
              </div>
              <div className="mt-4 text-xs font-extrabold text-[var(--acc)]">{s.cta}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Split: Today's Top Picks + Bankroll Status */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 edge-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-dashed border-[var(--line2)]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[var(--hl)] text-[var(--acc)] border border-[var(--acc)]/35 flex items-center justify-center">
                  <Radar className="w-4 h-4" />
                </span>
                <b className="text-base">{sl ? 'Današnji izbor (največ 5)' : "Today's Top 5"}</b>
              </div>
              <span className="mono text-xs font-bold text-[var(--mut)]">
                {topPicks.length} / {state.maxPicks || 5}
              </span>
            </div>

            {topPicks.length > 0 ? (
              <div className="space-y-2">
                {topPicks.map((p) => (
                  <button
                    key={p.m.id}
                    type="button"
                    onClick={() => onNavigate('scanner')}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--panel2)] border border-transparent hover:border-[var(--line2)] transition-colors cursor-pointer text-left"
                  >
                    <ClubCrest
                      name={p.c.k === '1' || p.c.k === '1X' ? p.m.home : p.m.away}
                      size="sm"
                      highlighted
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-[var(--txt)] truncate">
                        {p.m.home} : {p.m.away}
                      </div>
                      <div className="text-xs text-[var(--mut)] truncate">
                        {p.m.lg} · {MARKET_LABELS[lang][p.c.k]} · Score {p.c.sc}
                        {p.m.books?.[p.c.k]?.find((x) => !x.sus)?.b
                          ? ` · ${p.m.books[p.c.k]!.find((x) => !x.sus)!.b}`
                          : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="mono font-bold text-base text-[var(--amber)]">
                        {p.c.k} @ {formatOdds(p.c.o, oddsFmt)}
                      </div>
                      <div className="mono text-[11px] text-[#3CCB7F]">
                        {p.c.R.toFixed(2)}R · EV +{(p.v * 100).toFixed(1)}%
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--mut)] py-6 text-center">
                {sl
                  ? 'Danes ni stave z dovolj prednosti (prilagojen EV ≥ +2 %).'
                  : 'No picks with sufficient adjusted EV today.'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="mt-4 self-start text-xs font-bold text-[var(--acc)] hover:underline cursor-pointer"
          >
            {sl ? 'Odpri vse kandidate →' : 'View all candidates →'}
          </button>
        </div>

        {/* Bankroll Card */}
        <div className="lg:col-span-5 edge-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-dashed border-[var(--line2)]">
              <span className="w-8 h-8 rounded-lg bg-[var(--hl)] text-[var(--acc)] border border-[var(--acc)]/35 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
              <b className="text-base">{sl ? 'Tvoj bankroll' : 'Your bankroll'}</b>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="mono text-3xl sm:text-4xl font-extrabold edge-gradient-text">
                  {formatEur(stats.bank, lang)}
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs mono">
                  <span className="font-bold text-[var(--txt)]">
                    1R = {formatEur(stats.unitEur, lang)}
                  </span>
                  <span className="text-[var(--dim)]">·</span>
                  <span className={stats.pr >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}>
                    {stats.pr >= 0 ? '+' : ''}
                    {stats.pr.toFixed(2)}R
                  </span>
                </div>
              </div>
              <ProbRing
                percent={countdown.pct}
                label={countdown.txt}
                subLabel={sl ? 'do rebalansa' : 'rebalance'}
                size={84}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="px-3 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold cursor-pointer transition-colors"
            >
              {sl ? 'Odpri dnevnik' : 'Open Journal'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="px-3 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold cursor-pointer transition-colors"
            >
              {sl ? 'Kalibracija modela' : 'Calibration'}
            </button>
          </div>
        </div>
      </div>

      <PWAInstallAndNotifCards lang={lang} dataUpdated={state.updated} />

      <RxAccountCard lang={lang} />
    </div>
  );
};
