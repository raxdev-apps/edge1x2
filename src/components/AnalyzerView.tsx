import React, { useState } from 'react';
import { Check, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import {
  calc,
  EdgeState,
  fair,
  formatOdds,
  Lang,
  MatchData,
  MarketKey,
  MK,
  odds,
  OddsFormat,
  ppg,
} from '../lib/edgeEngine';
import { FORM_LABELS, formatEur, MARKET_LABELS, TAG_LABELS } from '../lib/i18n';
import { FormChips, ProbRing } from './Visuals';
import { MatchDeepStats } from './MatchDeepStats';

interface AnalyzerViewProps {
  draft: MatchData;
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  onChangeDraft: (d: MatchData) => void;
  onSaveMatch: (d: MatchData) => void;
  onClearDraft: () => void;
  onDeleteMatch: (id: string) => void;
  onQuickBet: (m: MatchData, k: MarketKey, trackedOnly: boolean) => void;
}

export const AnalyzerView: React.FC<AnalyzerViewProps> = ({
  draft,
  state,
  lang,
  oddsFmt,
  onChangeDraft,
  onSaveMatch,
  onClearDraft,
  onDeleteMatch,
  onQuickBet,
}) => {
  const sl = lang === 'sl';
  const [errorMsg, setErrorMsg] = useState('');

  const pnl = state.bets
    .filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost'))
    .reduce((acc, b) => acc + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R) * b.ur, 0);
  const unitEur = ((state.start + pnl) * state.unit) / 100;

  const cycleChip = (field: 'h' | 'hs' | 'a' | 'as', idx: number) => {
    const seq = [...draft[field]];
    const nextMap: Record<string, string> = { W: 'D', D: 'L', L: 'W' };
    seq[idx] = nextMap[seq[idx]] || 'W';
    onChangeDraft({ ...draft, [field]: seq.join('') });
  };

  const handleSave = () => {
    const hasOdd = MK.some((k) => odds(draft, k) > 1);
    if (!draft.home.trim() || !draft.away.trim() || !draft.t || !hasOdd) {
      setErrorMsg(
        sl
          ? 'Vnesi obe ekipi, datum/uro tekme in vsaj eno kvoto nad 1.00.'
          : 'Enter both teams, kickoff date/time, and at least one odds value above 1.00.'
      );
      return;
    }
    setErrorMsg('');
    onSaveMatch(draft);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)]">
            {draft.id
              ? sl
                ? 'Uredi in analiziraj tekmo'
                : 'Edit & Analyze Match'
              : sl
                ? 'Analizator tekme (1X2 / Dvojna priložnost)'
                : 'Match Analyzer (1X2 / Double Chance)'}
          </h2>
          <p className="text-sm text-[var(--mut)] mt-0.5">
            {sl
              ? 'Klikni na značko W/D/L za menjavo forme (levo je najnovejša tekma). Prazni 1X in X2 se izračunata samodejno iz 1, X in 2.'
              : 'Click any W/D/L chip to cycle form (newest match on left). Blank 1X and X2 auto-compute from 1, X, and 2.'}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Input Form */}
        <div className="lg:col-span-6 edge-card p-5 space-y-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Liga' : 'League'}
              <input
                type="text"
                value={draft.lg}
                onChange={(e) => onChangeDraft({ ...draft, lg: e.target.value })}
                placeholder={sl ? 'Npr. Prva liga' : 'e.g. Premier League'}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Datum in ura' : 'Kickoff'}
              <input
                type="datetime-local"
                value={draft.t}
                onChange={(e) => onChangeDraft({ ...draft, t: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm mono text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Domača ekipa' : 'Home team'}
              <input
                type="text"
                value={draft.home}
                onChange={(e) => onChangeDraft({ ...draft, home: e.target.value })}
                placeholder={sl ? 'Ime domače ekipe' : 'Home team name'}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Gostujoča ekipa' : 'Away team'}
              <input
                type="text"
                value={draft.away}
                onChange={(e) => onChangeDraft({ ...draft, away: e.target.value })}
                placeholder={sl ? 'Ime gostujoče ekipe' : 'Away team name'}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Gol razlika domačih (zadnjih 6)' : 'Home goal diff (last 6)'}
              <input
                type="number"
                value={draft.gh}
                onChange={(e) => onChangeDraft({ ...draft, gh: Number(e.target.value) || 0 })}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm mono text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[var(--mut)]">
              {sl ? 'Gol razlika gostov (zadnjih 6)' : 'Away goal diff (last 6)'}
              <input
                type="number"
                value={draft.ga}
                onChange={(e) => onChangeDraft({ ...draft, ga: Number(e.target.value) || 0 })}
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-sm mono text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
              />
            </label>
          </div>

          {/* Odds 5-grid */}
          <div>
            <div className="text-xs font-bold text-[var(--mut)] mb-2">
              {sl ? 'Kvote (1, X, 2, 1X, X2)' : 'Odds (1, X, 2, 1X, X2)'}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(['1', 'X', '2', '1X', 'X2'] as const).map((k) => {
                const synth = k === '1X' || k === 'X2' ? odds(draft, k) : 0;
                return (
                  <label key={k} className="block text-xs text-center text-[var(--mut)] font-bold mono">
                    {k}
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.o[k] ?? ''}
                      placeholder={synth ? synth.toFixed(2) : '—'}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          o: { ...draft.o, [k]: e.target.value },
                        })
                      }
                      className="mt-1 w-full h-10 px-2 rounded-xl bg-[var(--bg)] border border-[var(--line2)] text-center mono text-sm font-bold text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Interactive W/D/L Form Rows */}
          <div className="space-y-3 pt-2 border-t border-dashed border-[var(--line2)]">
            {FORM_LABELS[lang].map(({ k, label }) => (
              <div key={k} className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm text-[var(--soft)]">
                  {label}{' '}
                  <span className="mono text-xs text-[var(--mut)]">
                    ({ppg(draft[k]).toFixed(2)} PPG)
                  </span>
                </div>
                <FormChips
                  value={draft[k]}
                  interactive
                  onCycle={(idx) => cycleChip(k, idx)}
                />
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="text-xs font-semibold text-[#F04B4B]" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="edge-btn-primary px-5 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{sl ? 'Shrani v skener' : 'Save to Scanner'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                onClearDraft();
              }}
              className="px-4 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{sl ? 'Počisti' : 'Clear'}</span>
            </button>
            {draft.id && (
              <button
                type="button"
                onClick={() => onDeleteMatch(draft.id)}
                className="px-4 py-2.5 rounded-xl border border-[#F04B4B]/40 bg-[#F04B4B]/10 text-[#F04B4B] hover:bg-[#F04B4B]/20 text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
              >
                <Trash2 className="w-4 h-4" />
                <span>{sl ? 'Izbriši' : 'Delete'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Live 4-Market Evaluation Grid */}
        <div className="lg:col-span-6 grid sm:grid-cols-2 gap-3.5">
          {MK.map((k) => {
            const c = calc(draft, k, lang);
            const f = fair(draft, k) || c.pb;
            const adjEv = c.o ? ((0.4 * c.p + 0.6 * f) * c.o - 1) * 100 : 0;
            const savedBet = draft.id
              ? state.bets.some((b) => b.mid === draft.id && b.k === k && !b.trackedOnly)
              : false;

            return (
              <div
                key={k}
                className={`edge-card p-4 space-y-3 ${
                  c.ok ? 'border-[var(--acc)]/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-dashed border-[var(--line2)]">
                  <div>
                    <div className="text-[11px] text-[var(--mut)]">{MARKET_LABELS[lang][k]}</div>
                    <div className="mono text-2xl font-extrabold text-[var(--amber)] mt-0.5">
                      {k} @ {c.o ? formatOdds(c.o, oddsFmt) : '—'}
                    </div>
                  </div>
                  <ProbRing
                    percent={c.sc}
                    label={`${c.sc}`}
                    subLabel="Score"
                    size={62}
                  />
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">Model</span>
                    <b className="mono">{(c.p * 100).toFixed(1)}%</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">{sl ? 'Stavnica' : 'Book'}</span>
                    <b className="mono">{(c.pb * 100).toFixed(1)}%</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">EV</span>
                    <b className={`mono ${c.ev > 0 ? 'text-[#3CCB7F]' : c.ev < 0 ? 'text-[#F04B4B]' : ''}`}>
                      {c.o ? `${c.ev > 0 ? '+' : ''}${c.ev.toFixed(1)}%` : '—'}
                    </b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">{sl ? 'Rob' : 'Edge'}</span>
                    <b className={`mono ${c.edge > 0 ? 'text-[#3CCB7F]' : c.edge < 0 ? 'text-[#F04B4B]' : ''}`}>
                      {c.o ? `${c.edge > 0 ? '+' : ''}${c.edge.toFixed(1)}%` : '—'}
                    </b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">{sl ? 'Prilag. EV' : 'Adj. EV'}</span>
                    <b className={`mono ${adjEv >= 2 ? 'text-[#3CCB7F]' : 'text-[var(--mut)]'}`}>
                      {c.o ? `${adjEv > 0 ? '+' : ''}${adjEv.toFixed(1)}%` : '—'}
                    </b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">{sl ? 'Vložek' : 'Stake'}</span>
                    <b className="mono">
                      {c.R.toFixed(2)}R ({formatEur(c.R * unitEur, lang)})
                    </b>
                  </div>
                </div>

                {c.tags.length > 0 && (
                  <div className="text-[11px] text-[var(--acc)] font-medium">
                    {c.tags.map((tg) => TAG_LABELS[lang][tg]).join(' · ')}
                  </div>
                )}

                <div
                  className={`text-xs font-bold ${
                    c.ok ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'
                  }`}
                >
                  {c.ok
                    ? sl
                      ? 'QUALIFIED SIGNAL'
                      : 'QUALIFIED SIGNAL'
                    : `${sl ? 'Zavrnjeno:' : 'Rejected:'} ${c.why.join(', ')}`}
                </div>

                {c.ok && draft.home.trim() && draft.away.trim() && (
                  <button
                    type="button"
                    disabled={savedBet}
                    onClick={() => onQuickBet(draft, k, false)}
                    className="w-full py-2 rounded-xl edge-btn-primary text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {savedBet ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>
                      {savedBet
                        ? sl
                          ? 'V dnevniku'
                          : 'Logged'
                        : sl
                          ? `Dodaj v dnevnik (${c.R.toFixed(2)}R)`
                          : `Log Bet (${c.R.toFixed(2)}R)`}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <MatchDeepStats match={draft} lang={lang} oddsFmt={oddsFmt} defaultOpen />
    </div>
  );
};
