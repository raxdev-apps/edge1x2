import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  calc,
  fair,
  formatOdds,
  Lang,
  MarketSpreadItem,
  MatchData,
  MK,
  odds,
  OddsFormat,
} from '../lib/edgeEngine';

interface MatchDeepStatsProps {
  match: MatchData;
  lang: Lang;
  oddsFmt: OddsFormat;
  defaultOpen?: boolean;
}

type StatsTab = 'table' | 'recent' | 'h2h' | 'markets';

const fmtShort = (iso: string, sl: boolean) => {
  try {
    return new Date(iso).toLocaleDateString(sl ? 'sl-SI' : 'en-GB', {
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return iso.slice(0, 10);
  }
};

export const MatchDeepStats: React.FC<MatchDeepStatsProps> = ({
  match,
  lang,
  oddsFmt,
  defaultOpen = false,
}) => {
  const sl = lang === 'sl';
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<StatsTab>('table');

  const st = match.stats;
  const hasStats = Boolean(
    st &&
      (st.homeRank != null ||
        st.homeGoals ||
        st.recentHome?.length ||
        st.h2h?.length ||
        st.spread ||
        st.espn)
  );
  const hasBooks = Boolean(match.books && Object.keys(match.books).length > 0);
  if (!hasStats && !hasBooks) return null;

  const hg = st?.homeGoals;
  const ag = st?.awayGoals;

  // Compact highlight strip shown on the toggle header
  const highlights = [
    st?.homeRank != null && st?.awayRank != null
      ? `#${st.homeRank} vs #${st.awayRank}`
      : null,
    hg && ag ? `${sl ? 'Goli' : 'Goals'} ${hg.gfAvg.toFixed(1)} : ${ag.gfAvg.toFixed(1)}` : null,
    hg && ag ? `CS ${hg.csPct}% / ${ag.csPct}%` : null,
    st?.avgVigPct != null ? `${sl ? 'Marža' : 'Vig'} ${st.avgVigPct.toFixed(1)}%` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const computeFallbackSpread = (k: '1' | 'X' | '2' | '1X' | 'X2'): MarketSpreadItem | null => {
    if (st?.spread?.[k]) return st.spread[k]!;
    if (k !== 'X') {
      const rows = (match.books?.[k] || []).filter((x) => !x.sus && x.o > 1);
      if (rows.length) {
        const sorted = [...rows].sort((a, b) => b.o - a.o);
        return {
          high: sorted[0].o,
          avg: +(sorted.reduce((s, r) => s + r.o, 0) / sorted.length).toFixed(2),
          low: sorted[sorted.length - 1].o,
          count: sorted.length,
        };
      }
    }
    const base = k === 'X' ? Number(match.o.X) || 0 : odds(match, k);
    return base > 1 ? { high: base, avg: base, low: base, count: 1 } : null;
  };

  const tabs: { id: StatsTab; label: string }[] = [
    { id: 'table', label: sl ? 'Lestvica & Goli' : 'Table & Goals' },
    { id: 'recent', label: sl ? 'Zadnjih 5' : 'Last 5' },
    { id: 'h2h', label: 'H2H' },
    { id: 'markets', label: sl ? 'Kvote & Trgi' : 'Odds & Markets' },
  ];

  const espnH = st?.espn?.home;
  const espnA = st?.espn?.away;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel2)] text-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--card)]/40 transition-colors"
      >
        <div className="min-w-0">
          <span className="font-bold text-[var(--txt)] block">
            {sl ? 'Podrobna statistika in analiza' : 'Detailed stats & breakdown'}
          </span>
          {highlights && (
            <span className="mono text-[11px] text-[var(--mut)] block truncate mt-0.5">
              {highlights}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[var(--acc)] shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--line)] space-y-3">
          {/* Clean 4-Tab Bar */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--bg)] border border-[var(--line)]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer truncate ${
                  tab === t.id ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Standings, Goals, Clean Sheets, BTTS & Optional ESPN */}
          {tab === 'table' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center text-center pb-1 border-b border-dashed border-[var(--line2)]">
                <b className="text-[var(--txt)] truncate text-left">{match.home}</b>
                <span className="text-[10px] mono uppercase tracking-wider text-[var(--dim)]">
                  {st?.matchday ? (sl ? `Krog ${st.matchday}` : `MD ${st.matchday}`) : 'VS'}
                </span>
                <b className="text-[var(--txt)] truncate text-right">{match.away}</b>
              </div>

              <div className="space-y-1.5">
                {st?.homeRank != null && st?.awayRank != null && (
                  <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-0.5">
                    <span className="mono font-semibold text-[var(--txt)]">
                      #{st.homeRank} · {st.homePts} {sl ? 't' : 'pts'} ({st.homeGd! >= 0 ? `+${st.homeGd}` : st.homeGd})
                    </span>
                    <span className="text-[11px] text-[var(--mut)] text-center">
                      {sl ? 'Lestvica' : 'Standings'}
                    </span>
                    <span className="mono font-semibold text-[var(--txt)] text-right">
                      #{st.awayRank} · {st.awayPts} {sl ? 't' : 'pts'} ({st.awayGd! >= 0 ? `+${st.awayGd}` : st.awayGd})
                    </span>
                  </div>
                )}

                {hg && ag && (
                  <>
                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-0.5">
                      <span className="mono text-[var(--txt)]">
                        {hg.gfAvg.toFixed(2)} : {hg.gaAvg.toFixed(2)}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Goli (zadnjih 6)' : 'Goals (last 6)'}
                      </span>
                      <span className="mono text-[var(--txt)] text-right">
                        {ag.gfAvg.toFixed(2)} : {ag.gaAvg.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-0.5">
                      <span className="mono text-[var(--amber)]">
                        {hg.venueGfAvg.toFixed(2)} : {hg.venueGaAvg.toFixed(2)}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Doma / V gosteh' : 'Venue split'}
                      </span>
                      <span className="mono text-[var(--amber)] text-right">
                        {ag.venueGfAvg.toFixed(2)} : {ag.venueGaAvg.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-0.5">
                      <span className="mono text-[#3CCB7F]">{hg.csPct}%</span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Čista mreža' : 'Clean sheet'}
                      </span>
                      <span className="mono text-[#3CCB7F] text-right">{ag.csPct}%</span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-0.5">
                      <span className="mono text-[var(--txt)]">{hg.bttsPct}%</span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Obe ekipi gol' : 'BTTS %'}
                      </span>
                      <span className="mono text-[var(--txt)] text-right">{ag.bttsPct}%</span>
                    </div>
                  </>
                )}

                {(espnH || espnA) && (
                  <div className="pt-2 mt-2 border-t border-dashed border-[var(--line2)] space-y-1.5">
                    <div className="text-[10px] mono uppercase tracking-wider text-[var(--acc)] text-center">
                      {sl ? 'Statistika igre (zadnje tekme · ESPN)' : 'Match stats (recent avg · ESPN)'}
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                      <span className="mono text-[var(--txt)]">
                        {espnH ? `${espnH.shots} (${espnH.onTarget})` : '—'}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Streli (v okvir)' : 'Shots (on target)'}
                      </span>
                      <span className="mono text-[var(--txt)] text-right">
                        {espnA ? `${espnA.shots} (${espnA.onTarget})` : '—'}
                      </span>
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                      <span className="mono text-[var(--txt)]">
                        {espnH ? `${espnH.poss}%` : '—'}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Posest' : 'Possession'}
                      </span>
                      <span className="mono text-[var(--txt)] text-right">
                        {espnA ? `${espnA.poss}%` : '—'}
                      </span>
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                      <span className="mono text-[var(--txt)]">
                        {espnH ? `${espnH.corners}` : '—'}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] text-center">
                        {sl ? 'Koti' : 'Corners'}
                      </span>
                      <span className="mono text-[var(--txt)] text-right">
                        {espnA ? `${espnA.corners}` : '—'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Exact Last 5 Matches */}
          {tab === 'recent' && (
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { title: match.home, rows: st?.recentHome || [] },
                { title: match.away, rows: st?.recentAway || [] },
              ].map((col) => (
                <div key={col.title} className="space-y-1.5">
                  <div className="font-bold text-[var(--txt)] truncate pb-1 border-b border-dashed border-[var(--line2)]">
                    {col.title}
                  </div>
                  {col.rows.length > 0 ? (
                    col.rows.map((r, i) => (
                      <div
                        key={`${col.title}-${i}`}
                        className="flex items-center justify-between gap-2 py-1 text-[11px]"
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="mono text-[var(--dim)] shrink-0">{fmtShort(r.date, sl)}</span>
                          <span className="mono text-[10px] text-[var(--mut)] shrink-0">
                            {r.home ? (sl ? 'D' : 'H') : sl ? 'G' : 'A'}
                          </span>
                          <span className="truncate text-[var(--soft)]">{r.opp}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="mono font-bold text-[var(--txt)]">{r.score}</span>
                          <span
                            className={`mono font-extrabold w-4 text-center ${
                              r.res === 'W'
                                ? 'text-[#3CCB7F]'
                                : r.res === 'L'
                                  ? 'text-[#F04B4B]'
                                  : 'text-[var(--amber)]'
                            }`}
                          >
                            {r.res}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-[var(--mut)] py-2">
                      {sl ? 'Podatki za zadnjih 5 niso na voljo.' : 'Recent match details unavailable.'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Head-to-Head (H2H) */}
          {tab === 'h2h' && (
            <div className="space-y-1.5">
              {st?.h2h && st.h2h.length > 0 ? (
                st.h2h.map((item, i) => (
                  <div
                    key={`${item.date}-${i}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--bg)]/70 border border-[var(--line)]"
                  >
                    <div className="min-w-0">
                      <div className="text-[var(--txt)] font-semibold truncate">
                        {item.home} – {item.away}
                      </div>
                      <div className="mono text-[10px] text-[var(--mut)]">
                        {fmtShort(item.date, sl)}
                        {item.matchday ? ` · ${sl ? `Krog ${item.matchday}` : `MD ${item.matchday}`}` : ''}
                      </div>
                    </div>
                    <b className="mono text-sm text-[var(--amber)] shrink-0">{item.score}</b>
                  </div>
                ))
              ) : (
                <div className="text-[11px] text-[var(--mut)] py-2">
                  {sl
                    ? 'Ekipi se v tej sezoni lige še nista pomerili (ali H2H ni v trenutnem prenosu).'
                    : 'These teams have not yet met this league season.'}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: All 5 Markets Breakdown + Bookmaker Spread & Margin */}
          {tab === 'markets' && (
            <div className="space-y-2.5">
              {st?.avgVigPct != null && (
                <div className="flex items-center justify-between text-[11px] text-[var(--mut)] pb-1 border-b border-dashed border-[var(--line2)]">
                  <span>{sl ? 'Povprečna marža stavnic (1X2):' : 'Average bookmaker vig (1X2):'}</span>
                  <b className="mono text-[var(--txt)]">{st.avgVigPct.toFixed(2)} %</b>
                </div>
              )}

              <div className="divide-y divide-[var(--line)]">
                {(['1', 'X', '2', '1X', 'X2'] as const).map((mk) => {
                  const sp = computeFallbackSpread(mk);
                  if (mk === 'X') {
                    const fairX = match.pm?.X ?? (sp?.avg ? 1 / sp.avg : 0);
                    return (
                      <div key={mk} className="py-2 flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <span className="mono font-extrabold text-[var(--txt)] mr-2">X</span>
                          <span className="text-[var(--mut)]">
                            {sl ? `Trg ${(fairX * 100).toFixed(1)}% · Remi se ne igra` : `Market ${(fairX * 100).toFixed(1)}% · Not bet`}
                          </span>
                        </div>
                        {sp && (
                          <span className="mono text-[var(--mut)] shrink-0">
                            {formatOdds(sp.low, oddsFmt)}–<b className="text-[var(--txt)]">{formatOdds(sp.high, oddsFmt)}</b>
                          </span>
                        )}
                      </div>
                    );
                  }

                  const c = calc(match, mk, lang);
                  const fairP = fair(match, mk) || c.pb;
                  return (
                    <div key={mk} className="py-2 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`mono font-extrabold ${
                              c.ok ? 'text-[#3CCB7F]' : 'text-[var(--amber)]'
                            }`}
                          >
                            {mk}
                          </span>
                          <span className="mono text-[var(--mut)] truncate">
                            M {(c.p * 100).toFixed(0)}% vs T {(fairP * 100).toFixed(0)}% ·{' '}
                            <span className={c.edge >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}>
                              {c.edge >= 0 ? '+' : ''}
                              {c.edge.toFixed(1)}%
                            </span>
                          </span>
                        </div>
                        {sp && (
                          <span className="mono text-[var(--mut)] shrink-0">
                            {formatOdds(sp.low, oddsFmt)}–
                            <b className="text-[var(--txt)]">{formatOdds(sp.high, oddsFmt)}</b>
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[10px] ${
                          c.ok ? 'text-[#3CCB7F] font-bold' : 'text-[var(--dim)]'
                        }`}
                      >
                        {c.ok
                          ? sl
                            ? `✓ Kvalificiran signal · Score ${c.sc}/100 · ${c.R.toFixed(2)}R`
                            : `✓ Qualified · Score ${c.sc}/100 · ${c.R.toFixed(2)}R`
                          : c.why.join(' · ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
