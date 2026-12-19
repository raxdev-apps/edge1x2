import React, { useState } from 'react';
import {
  computeModelStats,
  computeStats,
  computeOddsBands,
  computeScoreBands,
  EdgeState,
  formatOdds,
  Lang,
  localDate,
  MODEL_VERSION,
  OddsFormat,
} from '../lib/edgeEngine';
import { formatDateTime, STATUS_LABELS } from '../lib/i18n';
import { Sparkline } from './Visuals';

interface ResultsViewProps {
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  signedIn?: boolean;
  onOpenJournal?: () => void;
}

type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'all';
type KindKey = 'all' | 'played' | 'tracked';

function inPeriod(iso: string, per: PeriodKey): boolean {
  if (per === 'all') return true;
  const d = iso.slice(0, 10);
  const today = localDate();
  if (per === 'today') return d === today;
  if (per === 'month') return d.slice(0, 7) === today.slice(0, 7);
  if (per === 'year') return d.slice(0, 4) === today.slice(0, 4);
  const n = new Date();
  const mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7));
  return d >= localDate(mon) && d <= today;
}

export const ResultsView: React.FC<ResultsViewProps> = ({ state, lang, oddsFmt, signedIn = false, onOpenJournal }) => {
  const sl = lang === 'sl';
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [kind, setKind] = useState<KindKey>('all');

  const modelBets = state.modelBets || [];
  const stats = computeModelStats(state, true);
  const oddsBands = computeOddsBands(modelBets);
  const scoreBands = computeScoreBands(modelBets);

  const periodBets = modelBets.filter((b) => inPeriod(b.at, period));
  const visibleBets = periodBets.filter((b) => {
    if (kind === 'played') return !b.trackedOnly;
    if (kind === 'tracked') return Boolean(b.trackedOnly);
    return true;
  });

  const pSettled = periodBets.filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost'));
  const pWins = pSettled.filter((b) => b.res === 'won').length;
  const pR = pSettled.reduce((s, b) => s + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R), 0);

  const pTracked = periodBets.filter((b) => b.trackedOnly && (b.res === 'won' || b.res === 'lost'));
  const pTrkR = pTracked.reduce((s, b) => s + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R), 0);

  const playedCount = periodBets.filter((b) => !b.trackedOnly).length;
  const trackedCount = periodBets.filter((b) => b.trackedOnly).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)]">
          {sl ? 'Rezultati in kalibracija modela' : 'Model Results & Calibration'}
        </h2>
        <p className="text-sm text-[var(--mut)] mt-0.5 max-w-3xl leading-relaxed">
          {sl
            ? 'Samodejna evidenca sistema Edge 1X2: kvalificirane tekme odigra po najvišji najdeni evropski/britanski kvoti, ostale spremlja po najvišji najdeni kvoti ali po pošteni kvoti (1/p), kadar stavniške kvote ni.'
            : 'Automatic Edge 1X2 ledger: qualified matches are played at the highest EU/UK bookmaker odds; all other scanned matches are tracked at the highest EU/UK odds or at fair odds (1/p) when no bookmaker odds are available.'}
        </p>
      </div>

      {/* Player's own bets (only when signed in with Google) */}
      {signedIn ? (
        (() => {
          const my = computeStats(state, true);
          const myBets = [...state.bets].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 8);
          return (
            <div className="edge-card p-5 space-y-3 border-[var(--acc)]/45">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--acc)]">
                    {sl ? 'Tvoje stave' : 'Your bets'}
                  </div>
                  <div className={`mono text-3xl font-extrabold mt-0.5 ${my.pr >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                    {my.pr >= 0 ? '+' : ''}
                    {my.pr.toFixed(2)}R
                  </div>
                </div>
                <span className="mono text-xs text-[var(--mut)]">
                  {state.bets.filter((b) => !b.trackedOnly).length} {sl ? 'igranih' : 'played'} ·{' '}
                  {state.bets.filter((b) => b.trackedOnly).length} {sl ? 'spremljanih' : 'tracked'} ·{' '}
                  {sl ? 'zadetost' : 'hit'} {my.wr.toFixed(0)} %
                </span>
              </div>
              {myBets.length === 0 ? (
                <p className="text-xs text-[var(--mut)]">
                  {sl
                    ? 'Še nisi odigral ali spremljal nobene stave. Ko klikneš »Odigraj« ali »Spremljaj«, se stava zapiše tukaj in v Dnevnik.'
                    : 'You haven’t played or tracked a bet yet. Once you tap Play or Track, it shows up here and in your Journal.'}
                </p>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {myBets.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <span className="truncate text-[var(--txt)]">
                        <b className="mono text-[var(--amber)]">{b.k}</b> {b.name}{' '}
                        <span className="mono text-[var(--mut)]">@ {formatOdds(b.odds, oddsFmt)}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="mono text-[10px] uppercase text-[var(--mut)]">
                          {b.trackedOnly ? (sl ? 'spremljano' : 'tracked') : sl ? 'igrano' : 'played'}
                        </span>
                        <b
                          className={`mono ${
                            b.res === 'won' ? 'text-[#3CCB7F]' : b.res === 'lost' ? 'text-[#F04B4B]' : 'text-[var(--mut)]'
                          }`}
                        >
                          {STATUS_LABELS[lang][b.res]}
                        </b>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {onOpenJournal && state.bets.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenJournal}
                  className="text-xs font-bold text-[var(--acc)] hover:underline cursor-pointer"
                >
                  {sl ? 'Celoten dnevnik →' : 'Full journal →'}
                </button>
              )}
            </div>
          );
        })()
      ) : (
        <div className="edge-surface px-4 py-2.5 text-xs text-[var(--mut)]">
          {sl
            ? 'Spodaj je skupna statistika Edge 1X2 (vse stave sistema). Prijavi se z Googlom, da se tukaj prikažejo tudi tvoje odigrane in spremljane stave.'
            : 'Below are the overall Edge 1X2 stats (all system bets). Sign in with Google to also see your own played and tracked bets here.'}
        </div>
      )}

      {/* Main Performance Card */}
      <div className="edge-card p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              {sl ? 'Skupni rezultat samodejno igranih stav (Edge 1X2)' : 'Total auto-played bets result (Edge 1X2)'}
            </div>
            <div
              className={`mono text-4xl font-extrabold mt-0.5 ${
                stats.pr >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'
              }`}
            >
              {stats.pr >= 0 ? '+' : ''}
              {stats.pr.toFixed(2)}R
            </div>
          </div>
          <span className="mono text-xs text-[var(--mut)]">
            {stats.settledCount} {sl ? 'obračunanih igranih stav' : 'settled played bets'}
          </span>
        </div>

        <Sparkline values={stats.cumR} height={130} />

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            [sl ? 'Obračunanih' : 'Settled', String(stats.settledCount)],
            [sl ? 'Zadetost' : 'Hit rate', `${stats.wr.toFixed(1)} %`],
            ['ROI', `${stats.roi >= 0 ? '+' : ''}${stats.roi.toFixed(1)} %`],
            [sl ? 'Povpr. kvota' : 'Avg. odds', stats.od ? formatOdds(stats.od, oddsFmt) : '—'],
            [sl ? 'Prag (1/kvota)' : 'Break-even', stats.od ? `${((1 / stats.od) * 100).toFixed(1)} %` : '—'],
          ].map(([k, v]) => (
            <div key={k} className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--txt)]">{v}</div>
              <div className="text-[11px] text-[var(--mut)]">{k}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Calibration by Edge Score Bands & Odds Bands */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="edge-card p-5 space-y-3 overflow-x-auto">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Kalibracija po pasovih Edge Scora' : 'Calibration by Edge Score'}
          </h3>
          <p className="text-xs text-[var(--mut)]">
            {sl
              ? 'Dejanska zadetost proti napovedani verjetnosti modela in pragu za ničlo (vsi obračunani primeri).'
              : 'Realized hit rate vs predicted model probability and break-even threshold (all settled examples).'}
          </p>
          {scoreBands.length === 0 ? (
            <p className="text-xs text-[var(--mut)] py-4">
              {sl ? 'Ni dovolj obračunanih primerov z zabeleženim Edge Scorom.' : 'No settled examples with Edge Score yet.'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                  <th className="py-2 text-left font-bold">Score</th>
                  <th className="py-2 text-right font-bold">W / L</th>
                  <th className="py-2 text-right font-bold">{sl ? 'Zadetki' : 'Hit'}</th>
                  <th className="py-2 text-right font-bold">Model p</th>
                  <th className="py-2 text-right font-bold">R</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {scoreBands.map((b) => (
                  <tr key={b.label}>
                    <td className="py-2.5 font-semibold text-[var(--txt)]">{b.label}</td>
                    <td className="py-2.5 text-right mono text-[var(--mut)]">
                      {b.wins} / {b.losses}
                    </td>
                    <td className={`py-2.5 text-right mono font-bold ${b.hit >= b.need ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                      {b.hit.toFixed(0)} %
                    </td>
                    <td className="py-2.5 text-right mono text-[var(--mut)]">
                      {b.avgModelP ? `${b.avgModelP.toFixed(0)} %` : '—'}
                    </td>
                    <td className={`py-2.5 text-right mono font-bold ${b.R >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                      {b.R >= 0 ? '+' : ''}
                      {b.R.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="edge-card p-5 space-y-3 overflow-x-auto">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Uspešnost po pasovih kvot' : 'Performance by Odds Band'}
          </h3>
          <p className="text-xs text-[var(--mut)]">
            {sl
              ? 'Zadetost je zelena, kadar presega prag (1 / povprečna kvota).'
              : 'Hit rate turns green when above the break-even rate.'}
          </p>
          {oddsBands.length === 0 ? (
            <p className="text-xs text-[var(--mut)] py-4">
              {sl ? 'Še ni obračunanih primerov.' : 'No settled examples yet.'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                  <th className="py-2 text-left font-bold">{sl ? 'Pas' : 'Band'}</th>
                  <th className="py-2 text-right font-bold">W / L</th>
                  <th className="py-2 text-right font-bold">{sl ? 'Zadetki' : 'Hit'}</th>
                  <th className="py-2 text-right font-bold">{sl ? 'Prag' : 'Need'}</th>
                  <th className="py-2 text-right font-bold">R</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {oddsBands.map((b) => (
                  <tr key={b.label}>
                    <td className="py-2.5 mono font-bold text-[var(--txt)]">{b.label}</td>
                    <td className="py-2.5 text-right mono text-[var(--mut)]">
                      {b.wins} / {b.losses}
                    </td>
                    <td className={`py-2.5 text-right mono font-bold ${b.hit >= b.need ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                      {b.hit.toFixed(0)} %
                    </td>
                    <td className="py-2.5 text-right mono text-[var(--mut)]">{b.need.toFixed(0)} %</td>
                    <td className={`py-2.5 text-right mono font-bold ${b.R >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                      {b.R >= 0 ? '+' : ''}
                      {b.R.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Period & Kind Filter + Detailed Automatic Ledger */}
      <div className="edge-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Samodejna zgodovina Edge 1X2 (igrano & spremljano)' : 'Automatic Edge 1X2 History (played & tracked)'}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['today', sl ? 'Danes' : 'Today'],
                ['week', sl ? 'Ta teden' : 'This week'],
                ['month', sl ? 'Ta mesec' : 'This month'],
                ['year', sl ? 'Letos' : 'This year'],
                ['all', sl ? 'Vsi' : 'All'],
              ] as [PeriodKey, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPeriod(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors border ${
                  period === k
                    ? 'edge-btn-primary border-transparent'
                    : 'border-[var(--line2)] bg-[var(--panel2)] text-[var(--mut)] hover:text-[var(--txt)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-xl border border-[var(--line2)] bg-[var(--panel2)] p-1 text-xs font-bold">
            {(
              [
                ['all', sl ? `Vsi (${periodBets.length})` : `All (${periodBets.length})`],
                ['played', sl ? `Igrano (${playedCount})` : `Played (${playedCount})`],
                ['tracked', sl ? `Spremljano (${trackedCount})` : `Tracked (${trackedCount})`],
              ] as [KindKey, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                  kind === k ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[var(--mut)]">
            {sl
              ? 'Klikni vrstico za podrobnosti kalibracije in vir kvote'
              : 'Click any row for calibration details and odds source'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="edge-surface p-3 text-center">
            <div className="mono font-bold text-base text-[var(--txt)]">
              {pWins} / {pSettled.length - pWins}
            </div>
            <div className="text-[11px] text-[var(--mut)]">W / L ({sl ? 'igrano' : 'played'})</div>
          </div>
          <div className="edge-surface p-3 text-center">
            <div className="mono font-bold text-base text-[var(--txt)]">
              {pSettled.length ? `${((pWins / pSettled.length) * 100).toFixed(0)} %` : '—'}
            </div>
            <div className="text-[11px] text-[var(--mut)]">{sl ? 'Zadetost (igrano)' : 'Hit rate (played)'}</div>
          </div>
          <div className="edge-surface p-3 text-center">
            <div className={`mono font-bold text-base ${pR >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
              {pR >= 0 ? '+' : ''}
              {pR.toFixed(2)} R
            </div>
            <div className="text-[11px] text-[var(--mut)]">{sl ? 'Igrano R' : 'Played R'}</div>
          </div>
          <div className="edge-surface p-3 text-center">
            <div className={`mono font-bold text-base ${pTrkR >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
              {pTrkR >= 0 ? '+' : ''}
              {pTrkR.toFixed(2)} R
            </div>
            <div className="text-[11px] text-[var(--mut)]">{sl ? 'Spremljano R' : 'Tracked R'}</div>
          </div>
        </div>

        {visibleBets.length === 0 ? (
          <p className="text-sm text-[var(--mut)] py-6 text-center">
            {sl
              ? 'V tem obdobju še ni samodejno zabeleženih primerov. Sistem zapiše vsako pregledano tekmo ob naslednjem skenu.'
              : 'No automatically recorded examples in this period yet. The system logs every scanned fixture on the next run.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {visibleBets.map((b) => {
              const u = b.res === 'won' ? b.R * (b.odds - 1) : b.res === 'lost' ? -b.R : 0;
              const isFair = b.oddsType === 'fair' || b.bk === 'Poštena kvota';
              const oddsSourceLabel = isFair
                ? sl
                  ? 'Poštena kvota (1/p)'
                  : 'Fair odds (1/p)'
                : b.bk || (sl ? 'EU/UK stavnica' : 'EU/UK bookmaker');

              return (
                <details key={b.id} className="py-3 group">
                  <summary className="flex items-center justify-between gap-3 cursor-pointer list-none">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[var(--txt)] truncate">
                          {b.name}
                        </span>
                        {b.score && (
                          <span className="mono text-xs font-bold text-[var(--soft)]">
                            {b.score}
                          </span>
                        )}
                        <span className="mono text-xs text-[var(--amber)] font-bold">
                          ({b.k} @ {formatOdds(b.odds, oddsFmt)})
                        </span>
                      </div>
                      <div className="text-xs text-[var(--mut)] mono mt-0.5 flex flex-wrap items-center gap-x-1.5">
                        <span
                          className={`font-extrabold uppercase tracking-wider text-[10px] ${
                            !b.trackedOnly
                              ? 'text-[var(--acc)]'
                              : isFair
                                ? 'text-[var(--amber)]'
                                : 'text-[var(--soft)]'
                          }`}
                        >
                          {!b.trackedOnly
                            ? sl
                              ? 'IGRANO'
                              : 'PLAYED'
                            : isFair
                              ? sl
                                ? 'SPREMLJANO · POŠTENA KVOTA'
                                : 'TRACKED · FAIR ODDS'
                              : sl
                                ? 'SPREMLJANO'
                                : 'TRACKED'}
                        </span>
                        <span>·</span>
                        <span>{oddsSourceLabel}</span>
                        <span>·</span>
                        <span>{formatDateTime(b.at, lang)}</span>
                        {!b.trackedOnly && (
                          <>
                            <span>·</span>
                            <span>{b.R.toFixed(2)}R</span>
                          </>
                        )}
                        {b.sc ? (
                          <>
                            <span>·</span>
                            <span>Score {b.sc}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div className="mono font-extrabold text-sm shrink-0">
                      {b.res === 'pending' ? (
                        <span className="text-[var(--mut)]">{sl ? 'V teku' : 'Open'}</span>
                      ) : b.res === 'void' ? (
                        <span className="text-[var(--mut)]">Void</span>
                      ) : (
                        <span className={u >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}>
                          {u >= 0 ? '+' : ''}
                          {u.toFixed(2)}R
                        </span>
                      )}
                    </div>
                  </summary>
                  <div className="mt-2.5 pt-2.5 border-t border-dashed border-[var(--line)] space-y-2 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      <div>
                        <span className="text-[var(--mut)] block">{sl ? 'Verjetnost modela' : 'Model prob'}</span>
                        <b className="mono">{b.p ? `${(b.p * 100).toFixed(1)} %` : '—'}</b>
                      </div>
                      <div>
                        <span className="text-[var(--mut)] block">{sl ? 'Verjetnost trga' : 'Market prob'}</span>
                        <b className="mono">{b.pm ? `${(b.pm * 100).toFixed(1)} %` : '—'}</b>
                      </div>
                      <div>
                        <span className="text-[var(--mut)] block">{sl ? 'Prilagojen EV' : 'Adjusted EV'}</span>
                        <b className="mono">{b.evAdj != null ? `${(b.evAdj * 100).toFixed(1)} %` : '—'}</b>
                      </div>
                      <div>
                        <span className="text-[var(--mut)] block">Edge Score</span>
                        <b className="mono">{b.sc || '—'} / 100</b>
                      </div>
                      <div>
                        <span className="text-[var(--mut)] block">{sl ? 'Vir kvote' : 'Odds source'}</span>
                        <b className="mono">{oddsSourceLabel}</b>
                      </div>
                      <div>
                        <span className="text-[var(--mut)] block">{sl ? 'Verzija modela' : 'Model version'}</span>
                        <b className="mono">v{b.modelVersion || MODEL_VERSION}</b>
                      </div>
                    </div>
                    {b.trackedOnly && b.missReasons && b.missReasons.length > 0 && (
                      <div className="text-[11px] text-[var(--mut)]">
                        <b className="text-[var(--soft)]">
                          {sl ? 'Razlog spremljanja (brez igre):' : 'Tracked reason (not played):'}
                        </b>{' '}
                        {b.missReasons.join(' · ')}
                      </div>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
