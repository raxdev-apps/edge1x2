import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  CircleDot,
  Eye,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BetRecord,
  calc,
  calcWithCustomOdds,
  EdgeState,
  fair,
  formatOdds,
  Lang,
  MatchData,
  MarketKey,
  MK,
  odds,
  OddsFormat,
  parseOddsInput,
  pick,
  ppg,
  requiredOdds,
  ScannerFilters,
  notStarted,
  DailyPick,
  userBetFor,
  SignalTag,
  TAGS,
} from '../lib/edgeEngine';
import {
  formatDateTime,
  formatEur,
  MARKET_LABELS,
  TAG_LABELS,
} from '../lib/i18n';
import { ClubCrest, FormChips, ProbRing } from './Visuals';
import { MatchDeepStats } from './MatchDeepStats';

interface ScannerViewProps {
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  filters: ScannerFilters;
  onChangeFilters: (f: ScannerFilters) => void;
  onPlaceBet: (m: MatchData, k: MarketKey, customOdds: number, trackedOnly: boolean, bk?: string) => void;
  onEditMatch: (m: MatchData) => void;
  onNewMatch: () => void;
  onOpenStarterGuide: () => void;
  onOpenJournal: () => void;
}

export const ScannerView: React.FC<ScannerViewProps> = ({
  state,
  lang,
  oddsFmt,
  filters,
  onChangeFilters,
  onPlaceBet,
  onEditMatch,
  onNewMatch,
  onOpenStarterGuide,
  onOpenJournal,
}) => {
  const sl = lang === 'sl';
  const [customOddsMap, setCustomOddsMap] = useState<Record<string, string>>({});
  const [selectedMarketMap, setSelectedMarketMap] = useState<Record<string, MarketKey>>({});
  const [expandedBooksMap, setExpandedBooksMap] = useState<Record<string, boolean>>({});
  const [showHow, setShowHow] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});

  // Matches the player already played or tracked leave the candidate list (they live in Journal / Results)
  const handledCount = useMemo(
    () => state.matches.filter((m) => userBetFor(state.bets, m)).length,
    [state.matches, state.bets]
  );
  const topPicks = useMemo(
    () => pick(state.matches, state.maxPicks || 5, lang).filter((p) => !userBetFor(state.bets, p.m)),
    [state.matches, state.bets, state.maxPicks, lang]
  );

  const currentUnitEur = useMemo(() => {
    const pnl = state.bets
      .filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost'))
      .reduce((acc, b) => acc + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R) * b.ur, 0);
    return ((state.start + pnl) * state.unit) / 100;
  }, [state]);

  const cards = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    // Qualified for PLAY = model's daily picks (passed all filters + adj. EV >= 2 %) that haven't kicked off.
    // Everything else is qualified for TRACKING only.
    const playMap = new Map<string, DailyPick>();
    for (const dp of pick(state.matches, state.maxPicks || 5, lang)) {
      if (notStarted(dp.m)) playMap.set(dp.m.id, dp);
    }
    return state.matches
      .map((m) => {
        if (userBetFor(state.bets, m)) return null;
        if (q && !`${m.home} ${m.away} ${m.lg}`.toLowerCase().includes(q)) return null;
        const allowedMarkets = MK.filter((k) => filters.m === 'Vsi' || filters.m === k);
        const evaluated = allowedMarkets
          .map((k) => calc(m, k, lang))
          .filter((c) => {
            if (!c.o) return false;
            if (filters.q && (!c.ok || c.sc < filters.sc || c.o < filters.min)) return false;
            if (filters.tag !== 'Vsi' && !c.tags.includes(filters.tag)) return false;
            return true;
          })
          .sort((a, b) => Number(b.ok) - Number(a.ok) || Number(b.o >= filters.min) - Number(a.o >= filters.min) || b.sc - a.sc);

        const dp = playMap.get(m.id);
        const preferred = selectedMarketMap[m.id] || dp?.c.k;
        const chosen =
          (preferred && evaluated.find((c) => c.k === preferred)) || evaluated[0];
        if (!chosen) return null;
        const cat: 'play' | 'track' = dp ? 'play' : 'track';
        return { m, chosen, evaluated, dp, cat };
      })
      .filter(
        (x): x is {
          m: MatchData;
          chosen: ReturnType<typeof calc>;
          evaluated: ReturnType<typeof calc>[];
          dp: DailyPick | undefined;
          cat: 'play' | 'track';
        } => x !== null
      )
      .sort(
        (a, b) =>
          Number(b.cat === 'play') - Number(a.cat === 'play') ||
          Number(notStarted(b.m)) - Number(notStarted(a.m)) ||
          Date.parse(a.m.t) - Date.parse(b.m.t)
      );
  }, [state.matches, state.bets, state.maxPicks, filters, lang, selectedMarketMap]);

  const hasBet = (mid: string, k: MarketKey) =>
    state.bets.some((b) => b.mid === mid && b.k === k && !b.trackedOnly);
  const hasTracked = (mid: string, k: MarketKey) =>
    state.bets.some((b) => b.mid === mid && b.k === k && b.trackedOnly);

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)]">
            {sl ? 'Skener kandidatov' : 'Candidate Scanner'}
          </h2>
          <p className="text-sm text-[var(--mut)] mt-0.5">
            {sl
              ? `Kandidati (naslednjih 24 ur · 08:08 in 14:14): ${state.matches.length} / ${state.maxCandidates || 10} · Po uri začetka`
              : `Candidates (next 24h · 08:08 & 14:14): ${state.matches.length} / ${state.maxCandidates || 10} · Earliest first`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenStarterGuide}
            className="px-3.5 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {sl ? 'Začetni vodič' : 'Starter guide'}
          </button>
          <button
            type="button"
            onClick={onNewMatch}
            className="edge-btn-primary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{sl ? 'Nova tekma' : 'New Match'}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar (collapsed by default) */}
      <div className="edge-card px-4 py-3">
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="w-full flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[var(--mut)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--acc)]" />
            {sl ? 'Filtri' : 'Filters'}
            {(filters.search || filters.m !== 'Vsi' || filters.tag !== 'Vsi' || filters.q) && (
              <span className="normal-case tracking-normal text-[var(--acc)]">· {sl ? 'aktivni' : 'active'}</span>
            )}
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>
        {showFilters && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <label className="block text-xs text-[var(--mut)] lg:col-span-2">
            {sl ? 'Iskanje ekipe ali lige' : 'Search team or league'}
            <div className="relative mt-1">
              <Search className="w-4 h-4 text-[var(--dim)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
                placeholder={sl ? 'Npr. Premier liga, Jezero...' : 'e.g. Premier League...'}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </div>
          </label>

          <label className="block text-xs text-[var(--mut)]">
            {sl ? 'Trg' : 'Market'}
            <select
              value={filters.m}
              onChange={(e) => onChangeFilters({ ...filters, m: e.target.value as ScannerFilters['m'] })}
              className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
            >
              <option value="Vsi">{sl ? 'Vsi trgi' : 'All markets'}</option>
              {MK.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs text-[var(--mut)]">
            {sl ? 'Signal' : 'Signal'}
            <select
              value={filters.tag}
              onChange={(e) => onChangeFilters({ ...filters, tag: e.target.value as ScannerFilters['tag'] })}
              className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
            >
              <option value="Vsi">{sl ? 'Vsi signali' : 'All signals'}</option>
              {TAGS.map((t) => (
                <option key={t} value={t}>
                  {TAG_LABELS[lang][t]}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Min. kvota' : 'Min odds'}
              <input
                type="number"
                step="0.05"
                min="2"
                value={filters.min}
                onChange={(e) =>
                  onChangeFilters({ ...filters, min: Math.max(2, parseFloat(e.target.value) || 2) })
                }
                className="mt-1 w-full h-10 px-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Min. score' : 'Min score'}
              <input
                type="number"
                min="68"
                max="100"
                value={filters.sc}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sc: Math.min(100, Math.max(68, parseInt(e.target.value, 10) || 68)),
                  })
                }
                className="mt-1 w-full h-10 px-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 h-10 px-3 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] cursor-pointer text-xs font-semibold text-[var(--txt)] whitespace-nowrap">
            <input
              type="checkbox"
              checked={filters.q}
              onChange={(e) => onChangeFilters({ ...filters, q: e.target.checked })}
              className="accent-[var(--acc)] w-4 h-4"
            />
            <span>{sl ? 'Samo kvalificirane' : 'Qualified only'}</span>
          </label>
        </div>
        )}
      </div>

      {handledCount > 0 && (
        <button
          type="button"
          onClick={onOpenJournal}
          className="w-full edge-surface px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-left cursor-pointer hover:border-[var(--acc)]"
        >
          <span className="text-[var(--mut)]">
            {sl
              ? `Že odigrano ali spremljano: ${handledCount} — teh tekem ni več med kandidati.`
              : `${handledCount} match${handledCount === 1 ? ' is' : 'es are'} already played or tracked and hidden from candidates.`}
          </span>
          <span className="font-bold text-[var(--acc)] shrink-0">{sl ? 'Dnevnik →' : 'Journal →'}</span>
        </button>
      )}

      {/* Candidate Cards Grid */}
      {cards.length === 0 ? (
        <div className="edge-card p-10 text-center space-y-3">
          <div className="text-base font-bold text-[var(--txt)]">
            {state.matches.length > 0 && handledCount === state.matches.length
              ? sl
                ? 'Vse tekme si že odigral ali spremljal ✓'
                : 'You have played or tracked every match ✓'
              : state.matches.length === 0
              ? sl
                ? 'Danes ni najdenih kandidatov v naslednjih 24 urah'
                : 'No candidates found in the next 24 hours'
              : sl
                ? 'Nobena tekma ne ustreza izbranim filtrom'
                : 'No matches match your filters'}
          </div>
          <p className="text-sm text-[var(--mut)] max-w-lg mx-auto">
            {state.matches.length === 0
              ? state.scanSummary
                ? sl
                  ? `Pregledanih ${state.scanSummary.leaguesScanned ?? 8} lig (${state.scanSummary.fixtures24h ?? 0} tekem v naslednjih 24 h), prenesenih ${state.scanSummary.transferred ?? 0} kandidatov. Tekmo lahko kadarkoli ročno vneseš v analizator.`
                  : `Scanned ${state.scanSummary.leaguesScanned ?? 8} leagues (${state.scanSummary.fixtures24h ?? 0} fixtures in next 24h), transferred ${state.scanSummary.transferred ?? 0} candidates. You can add any fixture manually in the analyzer.`
                : sl
                  ? 'V zadnjem prenosu za naslednjih 24 ur ni bilo tekem, ki bi ustrezale pogojem. Tekmo lahko kadarkoli ročno vneseš v analizator.'
                  : 'No fixtures met the criteria in the last 24h scan. You can add any fixture manually in the analyzer.'
              : sl
                ? 'Izklopi filter »Samo kvalificirane«, znižaj prag ali dodaj novo tekmo.'
                : 'Disable Qualified Only, relax thresholds, or add a new fixture.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {filters.q && state.matches.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, q: false })}
                className="px-4 py-2 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] text-xs font-bold cursor-pointer hover:border-[var(--acc)]"
              >
                {sl ? 'Pokaži vse tekme' : 'Show all matches'}
              </button>
            )}
            <button
              type="button"
              onClick={onNewMatch}
              className="edge-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              {sl ? '+ Nova tekma' : '+ New Match'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {(['play', 'track'] as const).map((cat) => {
            const list = cards.filter((x) => x.cat === cat);
            if (list.length === 0) return null;
            const isPlay = cat === 'play';
            return (
              <section key={cat} className="space-y-2.5">
                <div className="flex items-end justify-between gap-2 px-1">
                  <div>
                    <h3
                      className="text-base sm:text-lg font-extrabold inline-flex items-center gap-2"
                      style={{ color: isPlay ? '#3CCB7F' : '#6EA8FE' }}
                    >
                      {isPlay ? <CircleDot className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {isPlay
                        ? sl
                          ? `Kvalificirano za igro (${list.length})`
                          : `Qualified to play (${list.length})`
                        : sl
                          ? `Samo za spremljanje (${list.length})`
                          : `Track only (${list.length})`}
                    </h3>
                    <p className="text-xs text-[var(--mut)]">
                      {isPlay
                        ? sl
                          ? 'Te stave danes igraj (pri kvoti ≥ zahtevani). Klikni dogodek za nasvet in analizo.'
                          : 'Play these today (at odds ≥ required). Tap an event for the tip and analysis.'
                        : sl
                          ? 'Ne igraj — samo spremljaj za statistiko. Klikni dogodek za podrobnosti.'
                          : 'Don’t play — track for statistics only. Tap an event for details.'}
                    </p>
                  </div>
                </div>
                <div className="space-y-2.5">
          {list.map(({ m, chosen, evaluated, dp }) => {
            const c = chosen;
            const rawInput = customOddsMap[`${m.id}:${c.k}`] ?? (c.o ? c.o.toFixed(2) : '');
            const parsedOdd = parseOddsInput(rawInput);
            const liveCalc = Number.isFinite(parsedOdd) && parsedOdd > 1
              ? calcWithCustomOdds(m, c.k, parsedOdd, lang)
              : c;
            const fairMarketP = fair(m, c.k) || liveCalc.pb;
            const adjEvPct = ((0.4 * liveCalc.p + 0.6 * fairMarketP) * (liveCalc.o || 0) - 1) * 100;
            const backedHome = c.k === '1' || c.k === '1X';
            const played = hasBet(m.id, c.k);
            const tracked = hasTracked(m.id, c.k);
            const isOpen = Boolean(openMap[m.id]);
            const started = !notStarted(m);
            const catColor = isPlay ? '#3CCB7F' : '#6EA8FE';
            const bestRow = (m.books?.[c.k] || []).filter((r) => !r.sus).sort((x, y) => y.o - x.o)[0];

            return (
              <article
                key={m.id}
                className="edge-card overflow-hidden flex flex-col"
                style={{ borderLeft: `4px solid ${catColor}`, ...(isPlay ? { borderColor: `${catColor}88`, borderLeftColor: catColor } : {}) }}
              >
                {/* Collapsed summary row — click to open */}
                <button
                  type="button"
                  onClick={() => setOpenMap({ ...openMap, [m.id]: !isOpen })}
                  aria-expanded={isOpen}
                  className="w-full px-4 py-3 flex items-center gap-3 text-left cursor-pointer hover:bg-[var(--panel2)]/60 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--mut)] min-w-0">
                      <span
                        className="mono text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: isPlay ? catColor : 'transparent',
                          color: isPlay ? '#06210F' : catColor,
                          border: isPlay ? 'none' : `1px solid ${catColor}`,
                        }}
                      >
                        {isPlay ? (sl ? 'Igraj' : 'Play') : sl ? 'Spremljaj' : 'Track'}
                      </span>
                      {started && (
                        <span className="mono text-[10px] font-bold uppercase text-[var(--dim)] shrink-0">
                          {sl ? 'začeto' : 'started'}
                        </span>
                      )}
                      <span className="mono shrink-0">{formatDateTime(m.t, lang)}</span>
                      <span className="truncate">· {m.lg}</span>
                    </div>
                    <div className="font-bold text-sm text-[var(--txt)] truncate">
                      {m.home} – {m.away}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="mono font-extrabold text-sm sm:text-base" style={{ color: isPlay ? 'var(--amber)' : 'var(--soft)' }}>
                      {c.k} @ {c.o ? formatOdds(isPlay && bestRow ? bestRow.o : c.o, oddsFmt) : '—'}
                    </div>
                    <div className="mono text-[11px] text-[var(--mut)]">
                      {isPlay ? `${c.R.toFixed(2)} R` : `Score ${c.sc}`}
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-[var(--mut)] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (<>
                <div className="p-5 pt-3 space-y-4 border-t border-[var(--line)]">
                  {/* Tip box */}
                  <div
                    className="rounded-xl p-3.5 space-y-1 text-xs leading-relaxed"
                    style={{ backgroundColor: `${catColor}14`, border: `1px solid ${catColor}55` }}
                  >
                    <div className="mono text-[11px] font-extrabold uppercase tracking-wider" style={{ color: catColor }}>
                      {isPlay ? (sl ? 'Nasvet: igraj' : 'Tip: play') : sl ? 'Nasvet: samo spremljaj' : 'Tip: track only'}
                    </div>
                    <div className="text-sm font-extrabold text-[var(--txt)]">
                      {c.k} · {MARKET_LABELS[lang][c.k]} @ {formatOdds(isPlay && bestRow ? bestRow.o : c.o, oddsFmt)}
                      {isPlay && bestRow?.b ? <span className="font-semibold text-[var(--mut)]"> · {bestRow.b}</span> : null}
                    </div>
                    <div className="text-[var(--soft)]">
                      {isPlay
                        ? sl
                          ? `Vložek ${c.R.toFixed(2)} R (${formatEur(c.R * currentUnitEur, lang)}). Igraj samo pri kvoti ≥ ${formatOdds(requiredOdds(c.p), oddsFmt)}, sicer samo spremljaj. Prilag. EV +${((dp?.v || 0) * 100).toFixed(1)} %.`
                          : `Stake ${c.R.toFixed(2)} R (${formatEur(c.R * currentUnitEur, lang)}). Play only at odds ≥ ${formatOdds(requiredOdds(c.p), oddsFmt)}, otherwise just track. Adj. EV +${((dp?.v || 0) * 100).toFixed(1)}%.`
                        : started
                          ? sl
                            ? 'Tekma se je že začela — ni več za igro.'
                            : 'Match has already started — no longer playable.'
                          : c.ok
                            ? sl
                              ? 'Prestane filtre, a prilagojeni EV (model + trg) je prenizek ali ni v dnevnem izboru. Spremljaj za statistiko.'
                              : 'Passes filters, but adjusted EV (model + market) is too low or it’s outside the daily picks. Track for stats.'
                            : sl
                              ? `Ne izpolnjuje pogojev za igro: ${c.why.join(', ')}.`
                              : `Doesn’t meet play criteria: ${c.why.join(', ')}.`}
                    </div>
                  </div>

                  {/* Top metadata line (no pill sandwich) */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--mut)] pb-3 border-b border-dashed border-[var(--line2)]">
                    <span className="truncate">
                      {m.lg} <span aria-hidden="true">·</span>{' '}
                      <span className="mono">{formatDateTime(m.t, lang)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditMatch(m)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--mut)] hover:text-[var(--acc)] cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{sl ? 'Uredi' : 'Edit'}</span>
                    </button>
                  </div>

                  {/* Teams Matchup */}
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                    <div className="flex flex-col items-center text-center gap-1.5">
                      <ClubCrest name={m.home} size="md" highlighted={backedHome} />
                      <div className={`font-bold text-sm leading-tight ${backedHome ? 'text-[var(--acc)]' : 'text-[var(--txt)]'}`}>
                        {m.home}
                      </div>
                      <div className="text-[11px] mono text-[var(--mut)]">
                        {m.stats?.homeRank != null ? `#${m.stats.homeRank} · ${m.stats.homePts}t · ` : ''}
                        GD {m.gh > 0 ? `+${m.gh}` : m.gh}
                      </div>
                    </div>

                    <div className="text-center space-y-1">
                      <div className="mono text-xs font-bold text-[var(--mut)] px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)]">
                        VS
                      </div>
                      {m.stats?.matchday && (
                        <div className="mono text-[10px] text-[var(--dim)]">
                          {sl ? `${m.stats.matchday}. krog` : `MD ${m.stats.matchday}`}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5">
                      <ClubCrest name={m.away} size="md" highlighted={!backedHome} />
                      <div className={`font-bold text-sm leading-tight ${!backedHome ? 'text-[var(--acc)]' : 'text-[var(--txt)]'}`}>
                        {m.away}
                      </div>
                      <div className="text-[11px] mono text-[var(--mut)]">
                        {m.stats?.awayRank != null ? `#${m.stats.awayRank} · ${m.stats.awayPts}t · ` : ''}
                        GD {m.ga > 0 ? `+${m.ga}` : m.ga}
                      </div>
                    </div>
                  </div>

                  {/* Market Selector Tabs for this match */}
                  <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--panel2)] border border-[var(--line)]">
                    {MK.map((mk) => {
                      const evItem = evaluated.find((x) => x.k === mk) || calc(m, mk, lang);
                      const isSel = c.k === mk;
                      return (
                        <button
                          key={mk}
                          type="button"
                          onClick={() => setSelectedMarketMap({ ...selectedMarketMap, [m.id]: mk })}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold mono transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                            isSel
                              ? 'edge-btn-primary'
                              : 'text-[var(--mut)] hover:text-[var(--txt)]'
                          }`}
                        >
                          <span>{mk}</span>
                          {evItem.ok && <span className="text-[10px] opacity-90">✓</span>}
                        </button>
                      );
                    })}
                  </div>

                  {/* Main Telemetry Box */}
                  <div className="edge-surface p-3.5 flex items-center gap-4">
                    <ProbRing
                      percent={liveCalc.p * 100}
                      label={`${Math.round(liveCalc.p * 100)}%`}
                      subLabel={sl ? 'model' : 'model'}
                      size={72}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs text-[var(--mut)]">
                        {MARKET_LABELS[lang][c.k]}
                      </div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="mono text-2xl font-extrabold text-[var(--amber)]">
                          {c.k} @ {liveCalc.o ? formatOdds(liveCalc.o, oddsFmt) : '—'}
                        </span>
                        <span className="text-xs mono text-[var(--mut)]">
                          · Score <b className={liveCalc.sc >= 68 ? 'text-[var(--txt)]' : 'text-[#F04B4B]'}>{liveCalc.sc}</b>/100
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          liveCalc.ok ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'
                        }`}
                      >
                        {liveCalc.ok
                          ? sl
                            ? `KVALIFICIRAN SIGNAL · ${liveCalc.R.toFixed(2)} R (${formatEur(liveCalc.R * currentUnitEur, lang)})`
                            : `QUALIFIED SIGNAL · ${liveCalc.R.toFixed(2)} R (${formatEur(liveCalc.R * currentUnitEur, lang)})`
                          : `${sl ? 'Zavrnjeno:' : 'Rejected:'} ${liveCalc.why.join(', ')}`}
                      </div>
                    </div>
                  </div>

                  {/* 3-KPI Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="edge-surface p-2.5 text-center">
                      <div className="mono font-bold text-sm text-[var(--txt)]">
                        {liveCalc.p > 0 ? formatOdds(1 / liveCalc.p, oddsFmt) : '—'}
                      </div>
                      <div className="text-[11px] text-[var(--mut)]">
                        {sl ? 'poštena (model)' : 'fair (model)'}
                      </div>
                    </div>
                    <div className="edge-surface p-2.5 text-center">
                      <div className={`mono font-bold text-sm ${liveCalc.edge >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                        {liveCalc.edge >= 0 ? '+' : ''}
                        {liveCalc.edge.toFixed(1)} %
                      </div>
                      <div className="text-[11px] text-[var(--mut)]">{sl ? 'rob modela' : 'model edge'}</div>
                    </div>
                    <div className="edge-surface p-2.5 text-center">
                      <div className={`mono font-bold text-sm ${adjEvPct >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                        {adjEvPct >= 0 ? '+' : ''}
                        {adjEvPct.toFixed(1)} %
                      </div>
                      <div className="text-[11px] text-[var(--mut)]">{sl ? 'prilag. EV' : 'adj. EV'}</div>
                    </div>
                  </div>

                  {/* Form Matrix */}
                  <div className="space-y-1.5 text-xs">
                    {[
                      [sl ? 'Domači, splošno' : 'Home overall', m.h],
                      [sl ? 'Domači, doma' : 'Home at home', m.hs],
                      [sl ? 'Gostje, splošno' : 'Away overall', m.a],
                      [sl ? 'Gostje, v gosteh' : 'Away away', m.as],
                    ].map(([lbl, seq]) => (
                      <div key={lbl} className="flex items-center justify-between gap-2">
                        <span className="text-[var(--mut)] truncate">
                          {lbl}{' '}
                          <span className="mono text-[11px] text-[var(--dim)]">
                            ({ppg(seq).toFixed(2)} PPG)
                          </span>
                        </span>
                        <FormChips value={seq} />
                      </div>
                    ))}
                  </div>

                  {/* Signal Metadata (unboxed text separators) */}
                  {liveCalc.tags.length > 0 && (
                    <div className="text-xs text-[var(--mut)] pt-1">
                      <span className="font-semibold text-[var(--acc)]">{sl ? 'Signali:' : 'Signals:'}</span>{' '}
                      {liveCalc.tags.map((tg) => TAG_LABELS[lang][tg]).join(' · ')}
                    </div>
                  )}

                  {/* Collapsible Why Explanation */}
                  <details className="rounded-xl border border-[var(--line)] bg-[var(--panel2)] text-xs">
                    <summary className="px-3.5 py-2.5 font-bold text-[var(--acc)] cursor-pointer">
                      {sl ? 'Zakaj ta ocena?' : 'Why this rating?'}
                    </summary>
                    <div className="px-3.5 pb-3 space-y-1 text-[var(--soft)] leading-relaxed">
                      <p>
                        {sl
                          ? `Izbrana stran ima ${liveCalc.ppgOwn.toFixed(2)} PPG splošno in ${liveCalc.ppgSpec.toFixed(2)} PPG na tem prizorišču, nasprotnik pa ${liveCalc.ppgOpp.toFixed(2)} splošno in ${liveCalc.ppgOppSpec.toFixed(2)} na svojem prizorišču.`
                          : `Backed side has ${liveCalc.ppgOwn.toFixed(2)} overall PPG and ${liveCalc.ppgSpec.toFixed(2)} venue PPG vs opponent's ${liveCalc.ppgOpp.toFixed(2)} / ${liveCalc.ppgOppSpec.toFixed(2)}.`}
                      </p>
                      <p className="mono text-[11px] text-[var(--mut)]">
                        Model p = {(liveCalc.p * 100).toFixed(1)}% · Trg p = {(fairMarketP * 100).toFixed(1)}% · Stavnica = {(liveCalc.pb * 100).toFixed(1)}%
                      </p>
                    </div>
                  </details>

                  <MatchDeepStats match={m} lang={lang} oddsFmt={oddsFmt} />

                  {/* Top-10 Bookmaker Odds Comparison (GoalCompound-style) */}
                  {(() => {
                    const bookRows = (m.books?.[c.k] || []).slice(0, 10);
                    const reqOdd = requiredOdds(liveCalc.p);
                    const fairModelOdd = liveCalc.p > 0 ? 1 / liveCalc.p : 0;
                    const expandKey = `${m.id}:${c.k}`;
                    const isExpanded = Boolean(expandedBooksMap[expandKey]);
                    const visibleRows = isExpanded ? bookRows : bookRows.slice(0, 3);
                    const snapIso = m.oddsAt || state.updated;
                    const snapTime = snapIso
                      ? new Date(snapIso).toLocaleTimeString(sl ? 'sl-SI' : 'en-GB', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : null;

                    const bookCountText = sl
                      ? bookRows.length === 1
                        ? '1 stavnica'
                        : bookRows.length === 2
                          ? '2 stavnici'
                          : bookRows.length < 5
                            ? `${bookRows.length} stavnice`
                            : `${bookRows.length} stavnic`
                      : `${bookRows.length} bookmaker${bookRows.length === 1 ? '' : 's'}`;

                    return (
                      <div
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          liveCalc.ok
                            ? 'border-[var(--acc)]/35 bg-[var(--panel2)]'
                            : 'border-[var(--line)] bg-[var(--panel2)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <b className="text-xs sm:text-sm text-[var(--txt)]">
                            {sl ? 'Kvote stavnic (Top 10)' : 'Bookmaker odds (Top 10)'}
                          </b>
                          {played ? (
                            <span className="mono text-[11px] font-bold text-[#3CCB7F]">
                              {sl ? 'Odigrano ✓' : 'Played ✓'}
                            </span>
                          ) : tracked ? (
                            <span className="mono text-[11px] font-bold text-[var(--amber)]">
                              {sl ? 'Spremljano ✓' : 'Tracked ✓'}
                            </span>
                          ) : (
                            <span className="mono text-[11px] text-[var(--mut)]">{bookCountText}</span>
                          )}
                        </div>

                        <div className="text-[11px] text-[var(--mut)] mono">
                          {sl ? 'Poštena (model)' : 'Fair (model)'}{' '}
                          <b className="text-[var(--txt)]">{formatOdds(fairModelOdd, oddsFmt)}</b> ·{' '}
                          {sl ? 'Zahtevana' : 'Required'}{' '}
                          <b className="text-[var(--amber)]">{formatOdds(reqOdd, oddsFmt)}</b>
                        </div>

                        {bookRows.length > 0 ? (
                          <>
                            <div className="divide-y divide-[var(--line)]">
                              {visibleRows.map((row) => {
                                const rowCalc = calcWithCustomOdds(m, c.k, row.o, lang);
                                const rowOk = !row.sus && rowCalc.ok && row.o >= reqOdd - 1e-9;
                                return (
                                  <div
                                    key={row.b}
                                    className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 py-2 text-xs"
                                  >
                                    <span className="truncate font-semibold text-[var(--txt)]">
                                      {row.b}
                                      {row.sus && (
                                        <span
                                          title={
                                            sl
                                              ? 'Nenavadno visoka kvota (možna napaka ali zastarela cena) – ne šteje kot najboljša.'
                                              : 'Unusually high price (stale or outlier line) – excluded from best.'
                                          }
                                          className="ml-1.5 mono text-[10px] uppercase text-[var(--amber)]"
                                        >
                                          {sl ? 'sumljivo' : 'outlier'}
                                        </span>
                                      )}
                                    </span>
                                    <span
                                      className={`mono font-extrabold text-sm text-right min-w-[46px] ${
                                        row.sus
                                          ? 'line-through text-[var(--dim)]'
                                          : rowOk
                                            ? 'text-[#3CCB7F]'
                                            : 'text-[var(--txt)]'
                                      }`}
                                    >
                                      {formatOdds(row.o, oddsFmt)}
                                    </span>
                                    <span
                                      className={`mono font-semibold text-right min-w-[52px] ${
                                        rowCalc.ev >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'
                                      }`}
                                    >
                                      {rowCalc.ev >= 0 ? '+' : ''}
                                      {rowCalc.ev.toFixed(1)}%
                                    </span>
                                    <div className="min-w-[84px] text-right">
                                      {played || tracked || row.sus ? null : rowOk ? (
                                        <button
                                          type="button"
                                          onClick={() => onPlaceBet(m, c.k, row.o, false, row.b)}
                                          className="edge-btn-primary h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                                        >
                                          {sl ? `Odigraj ${rowCalc.R.toFixed(2)}R` : `Play ${rowCalc.R.toFixed(2)}R`}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => onPlaceBet(m, c.k, row.o, true, row.b)}
                                          className="h-7 px-2.5 rounded-lg border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] text-[11px] font-semibold text-[var(--txt)] cursor-pointer whitespace-nowrap"
                                        >
                                          {sl ? 'Spremljaj' : 'Track'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {bookRows.length > 3 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBooksMap({
                                    ...expandedBooksMap,
                                    [expandKey]: !isExpanded,
                                  })
                                }
                                className="text-xs font-bold text-[var(--acc)] hover:underline cursor-pointer pt-0.5"
                              >
                                {isExpanded
                                  ? sl
                                    ? 'Skrij ostale stavnice'
                                    : 'Show fewer bookmakers'
                                  : sl
                                    ? `Pokaži vse stavnice (${bookRows.length})`
                                    : `Show all bookmakers (${bookRows.length})`}
                              </button>
                            )}

                            {snapTime && (
                              <div className="text-[11px] text-[var(--dim)] mono">
                                {sl ? `Posnetek kvot ob ${snapTime}` : `Odds snapshot at ${snapTime}`}
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="text-xs text-[var(--mut)]">
                            {sl
                              ? 'Za to tekmo ni seznama stavnic — vpiši kvoto svoje stavnice spodaj.'
                              : 'No bookmaker feed for this fixture — enter your price below.'}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Bottom Playbox */}
                <div
                  className="p-4 border-t border-[var(--line2)] space-y-2.5"
                  style={{ backgroundColor: 'var(--hl)' }}
                >
                  <div className="text-[11px] mono font-extrabold uppercase tracking-wider text-[var(--acc)]">
                    {sl ? 'Vpiši kvoto svoje stavnice in zabeleži' : 'Enter your bookmaker odds and log'}
                  </div>

                  <div className="grid grid-cols-[40px_minmax(0,1fr)_40px_auto] gap-2 items-center">
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(1.01, (Number.isFinite(parsedOdd) ? parsedOdd : c.o || 2) - 0.05);
                        setCustomOddsMap({ ...customOddsMap, [`${m.id}:${c.k}`]: next.toFixed(2) });
                      }}
                      className="h-10 rounded-xl border border-[var(--line2)] bg-[var(--card)] font-bold text-lg hover:border-[var(--acc)] cursor-pointer"
                      aria-label="-0.05"
                    >
                      −
                    </button>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawInput}
                      onChange={(e) =>
                        setCustomOddsMap({ ...customOddsMap, [`${m.id}:${c.k}`]: e.target.value })
                      }
                      className="h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-sm font-bold text-center text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(1.01, (Number.isFinite(parsedOdd) ? parsedOdd : c.o || 2) + 0.05);
                        setCustomOddsMap({ ...customOddsMap, [`${m.id}:${c.k}`]: next.toFixed(2) });
                      }}
                      className="h-10 rounded-xl border border-[var(--line2)] bg-[var(--card)] font-bold text-lg hover:border-[var(--acc)] cursor-pointer"
                      aria-label="+0.05"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      disabled={played || !liveCalc.ok}
                      onClick={() => onPlaceBet(m, c.k, liveCalc.o, false)}
                      className="edge-btn-primary h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {played ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      <span>
                        {played
                          ? sl
                            ? 'V dnevniku'
                            : 'Logged'
                          : sl
                            ? `Odigraj ${liveCalc.R.toFixed(2)}R`
                            : `Play ${liveCalc.R.toFixed(2)}R`}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                    <span className="text-[var(--mut)]">
                      {sl ? 'EV pri tej kvoti:' : 'EV at this price:'}{' '}
                      <b className={`mono ${liveCalc.ev >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                        {liveCalc.ev >= 0 ? '+' : ''}
                        {liveCalc.ev.toFixed(1)} %
                      </b>
                    </span>
                    {!played && (
                      <button
                        type="button"
                        disabled={tracked || !(Number.isFinite(parsedOdd) && parsedOdd > 1)}
                        onClick={() => onPlaceBet(m, c.k, liveCalc.o, true)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5 text-[var(--acc)]" />
                        <span>
                          {tracked
                            ? sl
                              ? 'Spremljano ✓'
                              : 'Tracked ✓'
                            : sl
                              ? 'Samo spremljaj'
                              : 'Track only'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                </>)}
              </article>
            );
          })}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {/* Collapsible Step-by-Step Guide & Metric Legend */}
      <div className="edge-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowHow(!showHow)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[var(--acc)] cursor-pointer"
        >
          <span>
            {sl
              ? 'Kaj pomenijo Score 83/100, 1.19 R (12.45 €), Rob in EV?'
              : 'What do Score 83/100, 1.19 R (€12.45), Edge & EV mean?'}
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showHow ? 'rotate-180' : ''}`} />
        </button>
        {showHow && (
          <div className="px-5 pb-4 space-y-3 text-xs sm:text-sm text-[var(--soft)] border-t border-[var(--line)] pt-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="edge-surface p-3 space-y-1">
                <b className="text-[var(--txt)] block">
                  {sl ? 'Edge Score (npr. 83 / 100)' : 'Edge Score (e.g. 83 / 100)'}
                </b>
                <p className="text-xs text-[var(--mut)]">
                  {sl
                    ? 'Skupna ocena moči signala (0–100) iz forme zadnjih 6 tekem, doma/gostje, PPG, gol razlike in EV. Prag za igro je 68.'
                    : 'Composite 0–100 rating from 6-match form, venue split, PPG, GD, and EV. Threshold is 68.'}
                </p>
              </div>
              <div className="edge-surface p-3 space-y-1">
                <b className="text-[var(--txt)] block">
                  {sl ? 'KVALIFICIRAN SIGNAL · 1.19 R (12.45 €)' : 'QUALIFIED SIGNAL · 1.19 R (€12.45)'}
                </b>
                <p className="text-xs text-[var(--mut)]">
                  {sl
                    ? 'Stava je prestala vseh 5 pogojev. Vložek v R (0.75–1.50 R) raste glede na Score; znesek v € je pomnožen s tvojim 1R (1 % bankrolla).'
                    : 'Passed all 5 filters. Stake in R (0.75–1.50 R) scales with Score, converted to EUR via your 1R (1% of bankroll).'}
                </p>
              </div>
              <div className="edge-surface p-3 space-y-1">
                <b className="text-[var(--txt)] block">
                  {sl ? 'Poštena kvota & Rob modela' : 'Fair odds & Model edge'}
                </b>
                <p className="text-xs text-[var(--mut)]">
                  {sl
                    ? 'Poštena kvota = 1 / verjetnost modela. Če stavnica ponuja višjo kvoto, imaš pozitiven rob (zahtevano vsaj +3 %).'
                    : 'Fair odds = 1 / model probability. Above this price you have positive edge (min +3% required).'}
                </p>
              </div>
              <div className="edge-surface p-3 space-y-1">
                <b className="text-[var(--txt)] block">
                  {sl ? 'Prilagojen EV (40 % model + 60 % trg)' : 'Adjusted EV (40% model + 60% market)'}
                </b>
                <p className="text-xs text-[var(--mut)]">
                  {sl
                    ? 'Kombinacija našega modela in tržnih kvot brez marže. V Današnji izbor gre do 5 tekem z vrednostjo ≥ +2.0 %.'
                    : 'Blends model probability with vig-free market odds. Top 5 picks require ≥ +2.0% adjusted EV.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
