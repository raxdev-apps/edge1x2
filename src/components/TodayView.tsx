import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Clock, Eye, LogIn, Radar, Target } from 'lucide-react';
import {
  computeBankroll,
  EdgeState,
  fair,
  formatOdds,
  Lang,
  MarketKey,
  MatchData,
  OddsFormat,
  notStarted,
  pick,
  requiredOdds,
  userBetFor,
} from '../lib/edgeEngine';
import { formatDateTime, formatEur, MARKET_LABELS, TAG_LABELS } from '../lib/i18n';
import { ClubCrest } from './Visuals';

interface TodayViewProps {
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  signedIn: boolean;
  cloudAvailable: boolean;
  onPlaceBet: (m: MatchData, k: MarketKey, odds: number, trackedOnly: boolean, bk?: string) => void;
  onAnalyze: (m: MatchData) => void;
  onOpenScanner: () => void;
  onOpenJournal: () => void;
  onSignIn: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  lang,
  oddsFmt,
  signedIn,
  cloudAvailable,
  onPlaceBet,
  onAnalyze,
  onOpenScanner,
  onOpenJournal,
  onSignIn,
}) => {
  const sl = lang === 'sl';
  const picks = useMemo(() => pick(state.matches, state.maxPicks || 5, lang), [state.matches, state.maxPicks, lang]);
  const toPlay = picks.filter((p) => !userBetFor(state.bets, p.m) && notStarted(p.m)).sort((a, b) => Date.parse(a.m.t) - Date.parse(b.m.t));
  const done = picks.filter((p) => userBetFor(state.bets, p.m));
  const qualifiedIds = new Set(picks.map((p) => p.m.id));
  const otherOpen = state.matches.filter((m) => !qualifiedIds.has(m.id) && !userBetFor(state.bets, m)).length;
  const unitEur = (computeBankroll(state) * state.unit) / 100;
  const updatedIso = state.updateLog?.[0]?.at || state.scanSummary?.scannedAt || state.updated;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--acc)] inline-flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            {sl ? 'Današnji plan' : "Today's plan"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)] mt-0.5">
            {toPlay.length > 0
              ? sl
                ? `Danes igraj: ${toPlay.length} ${toPlay.length === 1 ? 'stava' : toPlay.length === 2 ? 'stavi' : toPlay.length < 5 ? 'stave' : 'stav'}`
                : `Play today: ${toPlay.length} bet${toPlay.length === 1 ? '' : 's'}`
              : done.length > 0
                ? sl
                  ? 'Vse današnje stave so opravljene ✓'
                  : 'All of today’s bets are done ✓'
                : sl
                  ? 'Danes ni kvalificiranih stav'
                  : 'No qualified bets today'}
          </h2>
          <p className="text-sm text-[var(--mut)] mt-0.5">
            {updatedIso
              ? `${sl ? 'Posodobljeno' : 'Updated'} ${formatDateTime(updatedIso, lang)} · `
              : ''}
            {sl
              ? 'Samo kvalificirani dogodki z nasvetom in kratko analizo.'
              : 'Qualified events only, with the tip and a short analysis.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenScanner}
          className="px-4 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Radar className="w-4 h-4 text-[var(--acc)]" />
          {sl ? `Vsi kandidati${otherOpen ? ` (+${otherOpen})` : ''}` : `All candidates${otherOpen ? ` (+${otherOpen})` : ''}`}
        </button>
      </div>

      {/* Sign-in notice */}
      {!signedIn && cloudAvailable && (
        <div className="edge-card p-4 flex flex-wrap items-center justify-between gap-3 border-[var(--amber)]/40">
          <p className="text-xs sm:text-sm text-[var(--soft)] max-w-2xl leading-relaxed">
            {sl
              ? 'Prijavi se z Googlom, da se stave, ki jih odigraš ali spremljaš, zapišejo v tvoj Dnevnik in Rezultate. Brez prijave Edge 1X2 vse stave beleži samo v svoji skupni statistiki (Rezultati).'
              : 'Sign in with Google so the bets you play or track are saved to your Journal and Results. Without signing in, Edge 1X2 records everything only in its own overall stats (Results).'}
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="edge-btn-primary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            {sl ? 'Prijava z Googlom' : 'Sign in with Google'}
          </button>
        </div>
      )}

      {/* Nothing to play */}
      {toPlay.length === 0 && (
        <div className="edge-card p-8 text-center space-y-2">
          <div className="text-base font-bold text-[var(--txt)]">
            {done.length > 0
              ? sl
                ? 'Za danes si odigral vse predloge.'
                : 'You have handled all of today’s picks.'
              : picks.length > 0
              ? sl
                ? 'Današnje kvalificirane tekme so se že začele — počakaj na naslednji sken.'
                : 'Today’s qualified matches have already kicked off — wait for the next scan.'
              : sl
                ? 'Model danes ne najde dovolj prednosti — danes nič ne igraj.'
                : 'The model finds no edge today — don’t play anything.'}
          </div>
          <p className="text-sm text-[var(--mut)]">
            {sl
              ? 'Naslednji sken: 08:08 in 14:14. Ostale tekme lahko spremljaš med kandidati.'
              : 'Next scans: 08:08 and 14:14. You can follow other fixtures in Candidates.'}
          </p>
        </div>
      )}

      {/* Picks to play */}
      <div className="grid lg:grid-cols-2 gap-4">
        {toPlay.map((p, idx) => {
          const { m, c } = p;
          const rows = (m.books?.[c.k] || []).filter((r) => !r.sus).sort((a, b) => b.o - a.o);
          const best = rows[0];
          const bestOdds = best?.o || c.o;
          const reqOdd = requiredOdds(c.p);
          const marketP = fair(m, c.k) || c.pb;
          const backedHome = c.k === '1' || c.k === '1X';
          const stakeEur = c.R * unitEur;

          return (
            <article key={m.id} className="edge-card overflow-hidden border-[var(--acc)]/55 flex flex-col">
              <div className="p-5 space-y-4 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--mut)]">
                  <span className="truncate">
                    <b className="text-[var(--acc)] mono">#{idx + 1}</b> · {m.lg}
                  </span>
                  <span className="mono inline-flex items-center gap-1 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDateTime(m.t, lang)}
                  </span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                  <div className="flex flex-col items-center text-center gap-1.5">
                    <ClubCrest name={m.home} size="md" highlighted={backedHome} />
                    <div className={`font-bold text-sm leading-tight ${backedHome ? 'text-[var(--acc)]' : 'text-[var(--txt)]'}`}>
                      {m.home}
                    </div>
                  </div>
                  <div className="mono text-xs font-bold text-[var(--mut)] px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--line)]">
                    VS
                  </div>
                  <div className="flex flex-col items-center text-center gap-1.5">
                    <ClubCrest name={m.away} size="md" highlighted={!backedHome} />
                    <div className={`font-bold text-sm leading-tight ${!backedHome ? 'text-[var(--acc)]' : 'text-[var(--txt)]'}`}>
                      {m.away}
                    </div>
                  </div>
                </div>

                {/* The tip */}
                <div className="rounded-xl p-4 space-y-1.5" style={{ backgroundColor: 'var(--hl)' }}>
                  <div className="text-[11px] mono font-extrabold uppercase tracking-wider text-[var(--acc)]">
                    {sl ? 'Nasvet' : 'Tip'}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <span className="text-lg font-extrabold text-[var(--txt)]">
                      {c.k} · {MARKET_LABELS[lang][c.k]}
                    </span>
                    <span className="mono text-2xl font-extrabold text-[var(--amber)]">
                      @ {formatOdds(bestOdds, oddsFmt)}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--soft)] leading-relaxed">
                    {best?.b
                      ? sl
                        ? `Najboljša kvota pri ${best.b}. `
                        : `Best price at ${best.b}. `
                      : ''}
                    {sl ? 'Igraj samo pri kvoti ' : 'Play only at odds '}
                    <b className="mono text-[var(--txt)]">≥ {formatOdds(reqOdd, oddsFmt)}</b>
                    {sl ? ', sicer samo spremljaj.' : ', otherwise just track.'}
                  </div>
                  <div className="text-xs text-[var(--soft)]">
                    {sl ? 'Vložek: ' : 'Stake: '}
                    <b className="mono text-[var(--txt)]">
                      {c.R.toFixed(2)} R ({formatEur(stakeEur, lang)})
                    </b>
                  </div>
                </div>

                {/* Short analysis */}
                <div className="space-y-1.5 text-xs text-[var(--soft)] leading-relaxed">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                    {sl ? 'Analiza' : 'Analysis'}
                  </div>
                  <ul className="space-y-1 list-disc pl-4">
                    <li>
                      {sl
                        ? `Model: ${(c.p * 100).toFixed(0)} % verjetnost, trg (brez marže): ${(marketP * 100).toFixed(0)} %.`
                        : `Model: ${(c.p * 100).toFixed(0)}% probability, market (no vig): ${(marketP * 100).toFixed(0)}%.`}
                    </li>
                    <li>
                      {sl
                        ? `Forma: izbrana stran ${c.ppgOwn.toFixed(2)} PPG (${c.ppgSpec.toFixed(2)} na tem prizorišču), nasprotnik ${c.ppgOpp.toFixed(2)} PPG.`
                        : `Form: backed side ${c.ppgOwn.toFixed(2)} PPG (${c.ppgSpec.toFixed(2)} at this venue), opponent ${c.ppgOpp.toFixed(2)} PPG.`}
                    </li>
                    <li>
                      {`Edge Score ${c.sc}/100 · ${sl ? 'rob' : 'edge'} ${c.edge >= 0 ? '+' : ''}${c.edge.toFixed(1)} % · ${sl ? 'prilag. EV' : 'adj. EV'} +${(p.v * 100).toFixed(1)} %`}
                    </li>
                    {c.tags.length > 0 && (
                      <li>
                        {sl ? 'Signali: ' : 'Signals: '}
                        {c.tags.map((t) => TAG_LABELS[lang][t]).join(' · ')}
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="p-4 border-t border-[var(--line2)] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPlaceBet(m, c.k, bestOdds, false, best?.b)}
                  className="edge-btn-primary h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {sl ? `Odigral sem ${c.R.toFixed(2)}R` : `I played ${c.R.toFixed(2)}R`}
                </button>
                <button
                  type="button"
                  onClick={() => onPlaceBet(m, c.k, bestOdds, true, best?.b)}
                  className="h-10 px-3.5 rounded-xl border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-4 h-4 text-[var(--acc)]" />
                  {sl ? 'Samo spremljaj' : 'Track only'}
                </button>
                <button
                  type="button"
                  onClick={() => onAnalyze(m)}
                  className="ml-auto text-xs font-bold text-[var(--acc)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {sl ? 'Celotna analiza' : 'Full analysis'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Already handled today */}
      {done.length > 0 && (
        <div className="edge-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <b className="text-sm text-[var(--txt)]">
              {sl ? `Že opravljeno (${done.length})` : `Already done (${done.length})`}
            </b>
            <button
              type="button"
              onClick={onOpenJournal}
              className="text-xs font-bold text-[var(--acc)] hover:underline cursor-pointer"
            >
              {sl ? 'Odpri dnevnik →' : 'Open journal →'}
            </button>
          </div>
          {done.map(({ m, c }) => {
            const b = userBetFor(state.bets, m)!;
            return (
              <div key={m.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-t border-[var(--line)]">
                <span className="truncate text-[var(--soft)]">
                  {m.home} – {m.away} · <b className="mono">{b.k || c.k}</b> @ {formatOdds(b.odds, oddsFmt)}
                </span>
                <span className={`mono font-bold shrink-0 ${b.trackedOnly ? 'text-[var(--amber)]' : 'text-[#3CCB7F]'}`}>
                  {b.trackedOnly ? (sl ? 'Spremljano ✓' : 'Tracked ✓') : sl ? 'Odigrano ✓' : 'Played ✓'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-[var(--dim)] text-center">
        {sl
          ? 'Model ne zagotavlja dobička. 18+, stavi samo denar, ki ga lahko izgubiš.'
          : 'The model does not guarantee profit. 18+, bet responsibly.'}
      </p>
    </div>
  );
};
