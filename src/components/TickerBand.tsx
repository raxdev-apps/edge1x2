import React from 'react';
import { Lightbulb } from 'lucide-react';
import {
  BetRecord,
  calc,
  formatOdds,
  Lang,
  MatchData,
  MK,
  OddsFormat,
  pick,
} from '../lib/edgeEngine';
import { ClubCrest } from './Visuals';

interface TickerBandProps {
  matches: MatchData[];
  bets: BetRecord[];
  oddsFmt: OddsFormat;
  lang: Lang;
  glowOn: boolean;
  onToggleGlow: () => void;
  onNavigate: (tab: 'scanner' | 'results') => void;
}

export const TickerBand: React.FC<TickerBandProps> = ({
  matches,
  bets,
  oddsFmt,
  lang,
  glowOn,
  onToggleGlow,
  onNavigate,
}) => {
  const topPicks = pick(matches, 6, lang);
  const oddsItems = topPicks.length
    ? topPicks.map((p) => ({
        id: p.m.id,
        home: p.m.home,
        away: p.m.away,
        k: p.c.k,
        odds: p.c.o,
        ev: p.v * 100,
        sc: p.c.sc,
      }))
    : matches.slice(0, 6).map((m) => {
        const best = MK.map((k) => calc(m, k, lang)).sort((a, b) => b.sc - a.sc)[0];
        return {
          id: m.id,
          home: m.home,
          away: m.away,
          k: best.k,
          odds: best.o,
          ev: best.ev,
          sc: best.sc,
        };
      });

  const settled = bets.filter((b) => b.res === 'won' || b.res === 'lost').slice(0, 14);

  const repeat = <T,>(arr: T[]) => {
    if (!arr.length) return [];
    let out = [...arr];
    while (out.length < 8) out = out.concat(arr);
    return out;
  };

  const rowOdds = repeat(oddsItems);
  const rowRes = repeat(settled);

  if (!rowOdds.length && !rowRes.length) return null;

  return (
    <div
      className="edge-ticker-wrap relative -mx-4 sm:mx-0 sm:rounded-2xl overflow-hidden border-y sm:border border-[var(--line2)] my-6"
      style={{ backgroundColor: 'color-mix(in srgb, var(--solid) 86%, transparent)' }}
    >
      {rowOdds.length > 0 && (
        <div className="flex items-center relative">
          <div
            className="shrink-0 z-10 flex items-center gap-2 px-3 sm:px-4 h-14 mono text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap"
            style={{
              background: 'var(--grad)',
              color: 'var(--onacc)',
              boxShadow: '12px 0 18px -6px var(--bg)',
            }}
          >
            <span>{lang === 'sl' ? 'Kvote danes' : 'Odds today'}</span>
            <button
              type="button"
              onClick={onToggleGlow}
              title={lang === 'sl' ? 'Osvetli kvote' : 'Highlight odds'}
              aria-pressed={glowOn}
              className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                glowOn
                  ? 'bg-[#170A00] text-[#FF8A2E] border-[#170A00]'
                  : 'border-current opacity-80 hover:opacity-100'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className="flex-1 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)',
            }}
          >
            <div className="edge-ticker-track py-2.5">
              {[...rowOdds, ...rowOdds].map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => onNavigate('scanner')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] transition-colors whitespace-nowrap shrink-0 cursor-pointer text-xs"
                >
                  <ClubCrest name={item.home} size="xs" />
                  <span className="font-medium text-[var(--soft)]">{item.home}</span>
                  <span className="text-[var(--dim)]">–</span>
                  <span className="font-medium text-[var(--soft)]">{item.away}</span>
                  <ClubCrest name={item.away} size="xs" />
                  <span className="font-extrabold text-[var(--txt)] pl-1">
                    {item.k}
                  </span>
                  <span
                    className={`mono font-bold px-2 py-0.5 rounded-lg border text-xs ${
                      glowOn
                        ? 'edge-odds-glow'
                        : 'border-[var(--line2)] text-[var(--amber)] bg-[var(--panel2)]'
                    }`}
                  >
                    {formatOdds(item.odds, oddsFmt)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {rowRes.length > 0 && (
        <div
          className="flex items-center relative border-t-2"
          style={{ borderColor: 'var(--acc)' }}
        >
          <div
            className="shrink-0 z-10 flex items-center gap-2 px-3 sm:px-4 h-14 mono text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap border-r border-[var(--line2)]"
            style={{
              backgroundColor: 'var(--panel2)',
              color: 'var(--txt)',
            }}
          >
            <span>{lang === 'sl' ? 'Rezultati' : 'Results'}</span>
          </div>

          <div
            className="flex-1 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)',
            }}
          >
            <div className="edge-ticker-track-rev py-2.5">
              {[...rowRes, ...rowRes].map((b, idx) => {
                const won = b.res === 'won';
                const u = won ? b.R * (b.odds - 1) : -b.R;
                return (
                  <button
                    key={`${b.id}-${idx}`}
                    type="button"
                    onClick={() => onNavigate('results')}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] transition-colors whitespace-nowrap shrink-0 cursor-pointer text-xs"
                  >
                    <span className="font-bold text-[var(--txt)]">{b.name}</span>
                    <span className="text-[var(--mut)]">
                      {b.k} · {formatOdds(b.odds, oddsFmt)}
                    </span>
                    <span
                      className={`mono font-extrabold px-2 py-0.5 rounded-lg text-xs ${
                        won
                          ? 'bg-[#3CCB7F]/15 text-[#3CCB7F]'
                          : 'bg-[#F04B4B]/15 text-[#F04B4B]'
                      }`}
                    >
                      {won ? '▲ +' : '▼ '}
                      {u.toFixed(2)}R
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
