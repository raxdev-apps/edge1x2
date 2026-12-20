import React, { useState } from 'react';
import {
  BetRecord,
  requiredOdds,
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
import { formatDateTime, MARKET_LABELS, STATUS_LABELS } from '../lib/i18n';
import { ClubCrest, Sparkline } from './Visuals';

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

const GREEN = '#3CCB7F';
const RED = '#F04B4B';
const BLUE = '#6EA8FE';

const TIPS: Record<Lang, Record<string, string>> = {
  sl: {
    odds: 'Kvota, po kateri je bila stava zabeležena (najvišja najdena EU/UK kvota ali poštena kvota 1/p, kadar stavnice ni).',
    req: 'Najnižja kvota, pri kateri ima stava še vsaj +3 % prednosti pred modelom (in najmanj 2.00). Nižja kvota = samo spremljanje.',
    pModel: 'Verjetnost izida po našem modelu: utežena forma zadnjih 6 tekem (40 % splošno, 60 % doma/gostje), PPG in gol razlika.',
    pMarket: 'Verjetnost, ki jo izid ima po kvotah stavnic, ko odstranimo njihovo maržo.',
    edge: 'Prednost = za koliko je verjetnost modela višja od verjetnosti, ki jo kaže kvota. Za igro mora biti vsaj +3 %.',
    ev: 'Prilagojen pričakovani donos: 40 % model + 60 % trg, pomnoženo s kvoto. Za igro mora biti vsaj +2 %.',
    score: 'Edge Score 0–100: skupna moč signala (forma, doma/gostje, PPG, gol razlika, EV). Prag za igro je 68.',
    src: 'Od kod je kvota: ime stavnice ali poštena kvota (1/p), kadar za tekmo ni bilo kvot stavnic.',
    verdict: 'Ali je stava ob zapisu izpolnjevala pogoje za igro: kvota ≥ zahtevana in Edge Score ≥ 68.',
    stake: 'Vložek v enotah R. 1R = 1 % bankrolla na začetku meseca.',
  },
  en: {
    odds: 'Odds the bet was recorded at (highest EU/UK price found, or fair odds 1/p when no bookmaker).',
    req: 'Lowest odds that still give at least +3% edge over the model (and at least 2.00). Lower = track only.',
    pModel: 'Probability of the outcome according to our model: weighted last-6 form (40% overall, 60% venue), PPG and goal difference.',
    pMarket: 'Probability implied by bookmaker odds after removing their margin.',
    edge: 'Edge = how much the model probability exceeds the probability implied by the odds. Needs ≥ +3% to play.',
    ev: 'Adjusted expected value: 40% model + 60% market, times the odds. Needs ≥ +2% to play.',
    score: 'Edge Score 0–100: overall signal strength (form, venue, PPG, goal difference, EV). Play threshold is 68.',
    src: 'Where the price came from: bookmaker name, or fair odds (1/p) when no bookmaker odds existed.',
    verdict: 'Whether the bet met play criteria when recorded: odds ≥ required and Edge Score ≥ 68.',
    stake: 'Stake in R units. 1R = 1% of the bankroll at the start of the month.',
  },
};

/** Label that explains itself on hover (desktop) or tap (touch). */
const InfoLabel: React.FC<{ label: string; tip: string }> = ({ label, tip }) => {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="text-[var(--mut)] underline decoration-dotted decoration-[var(--dim)] underline-offset-2 cursor-help text-left"
      >
        {label}
      </button>
      {open && (
        <span className="absolute z-30 left-0 top-full mt-1.5 w-64 max-w-[78vw] rounded-xl border border-[var(--line2)] bg-[var(--solid)] p-2.5 text-[11px] leading-relaxed text-[var(--soft)] shadow-2xl">
          {tip}
        </span>
      )}
    </span>
  );
};

const LedgerRow: React.FC<{ b: BetRecord; lang: Lang; oddsFmt: OddsFormat }> = ({ b, lang, oddsFmt }) => {
  const sl = lang === 'sl';
  const [open, setOpen] = useState(false);
  const t = TIPS[lang];
  const played = !b.trackedOnly;
  const u = b.res === 'won' ? b.R * (b.odds - 1) : b.res === 'lost' ? -b.R : 0;
  const isFair = b.oddsType === 'fair' || b.bk === 'Poštena kvota';
  const src = isFair ? (sl ? 'Poštena kvota (1/p)' : 'Fair odds (1/p)') : b.bk || (sl ? 'EU/UK stavnica' : 'EU/UK bookmaker');
  const req = b.p ? requiredOdds(b.p) : 0;
  const oddsOk = req > 0 && b.odds >= req - 1e-9 && !isFair;
  const scoreOk = (b.sc || 0) >= 68;
  const qualified = played || (oddsOk && scoreOk);
  const [home, away] = b.name.split(' : ');
  const backed = b.k === '1' || b.k === '1X' ? home : away || home;
  const resColor = b.res === 'won' ? GREEN : b.res === 'lost' ? RED : 'var(--mut)';
  const edgePct = b.edge ?? (b.p && b.odds ? (b.p * b.odds - 1) * 100 : 0);
  const evPct = (b.evAdj || 0) * 100;

  const metric = (label: string, tip: string, value: React.ReactNode, color?: string) => (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <InfoLabel label={label} tip={tip} />
      <b className="mono text-right" style={color ? { color } : undefined}>
        {value}
      </b>
    </div>
  );

  return (
    <div
      className="transition-colors"
      style={
        played
          ? {
              borderLeft: `3px solid ${GREEN}`,
              background: `linear-gradient(90deg, ${GREEN}22, transparent 70%)`,
            }
          : { borderLeft: '3px solid transparent' }
      }
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-3 py-3 text-left cursor-pointer"
      >
        <ClubCrest name={backed} size="sm" highlighted={played} />
        <div className="min-w-0 flex-1">
          <div className="font-bold text-sm truncate" style={{ color: played ? GREEN : 'var(--txt)' }}>
            {home}
            {away ? ` – ${away}` : ''}
          </div>
          <div className="text-xs text-[var(--mut)] mono truncate">
            {formatDateTime(b.at, lang)} · <span className="text-[var(--soft)]">{MARKET_LABELS[lang][b.k]}</span> ·{' '}
            <span className="text-[var(--amber)]">@{formatOdds(b.odds, oddsFmt)}</span>
            {b.score ? (
              <>
                {' · '}
                <b style={{ color: resColor }}>{b.score}</b>
              </>
            ) : null}
          </div>
        </div>
        <div className="text-right shrink-0 space-y-1">
          <div className="mono font-extrabold text-sm" style={{ color: resColor }}>
            {b.res === 'pending'
              ? sl
                ? 'odprto'
                : 'open'
              : b.res === 'void'
                ? 'void'
                : `${u >= 0 ? '+' : ''}${u.toFixed(2)}R`}
          </div>
          {played ? (
            <span
              className="inline-block mono text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full"
              style={{ backgroundColor: GREEN, color: '#06210F' }}
            >
              ● {sl ? 'Igrano' : 'Played'}
            </span>
          ) : (
            <span className="inline-block mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--line2)] text-[var(--mut)]">
              {sl ? 'Spremljano ✓' : 'Tracked ✓'}
            </span>
          )}
        </div>
        <span className="mono text-lg text-[var(--mut)] w-4 text-center shrink-0">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="px-3 pb-3 text-xs">
          <div className="grid sm:grid-cols-2 gap-x-8 border-t border-[var(--line)] pt-1.5">
            {metric(sl ? 'Kvota ob stavi' : 'Odds at bet', t.odds, formatOdds(b.odds, oddsFmt), oddsOk ? GREEN : undefined)}
            {metric(
              sl ? 'Zahtevana kvota' : 'Required odds',
              t.req,
              req ? formatOdds(req, oddsFmt) : '—'
            )}
            {metric(sl ? 'Verjetnost modela' : 'Model probability', t.pModel, b.p ? `${(b.p * 100).toFixed(1)} %` : '—', b.p && b.pm && b.p > b.pm ? GREEN : undefined)}
            {metric(sl ? 'Verjetnost trga' : 'Market probability', t.pMarket, b.pm ? `${(b.pm * 100).toFixed(1)} %` : '—')}
            {metric(
              sl ? 'Prednost' : 'Edge',
              t.edge,
              `${edgePct >= 0 ? '+' : ''}${edgePct.toFixed(1)} %`,
              edgePct >= 3 ? GREEN : edgePct < 0 ? RED : 'var(--amber)'
            )}
            {metric(
              sl ? 'Prilagojen EV' : 'Adjusted EV',
              t.ev,
              `${evPct >= 0 ? '+' : ''}${evPct.toFixed(1)} %`,
              evPct >= 2 ? GREEN : evPct < 0 ? RED : 'var(--amber)'
            )}
            {metric('Edge Score', t.score, `${b.sc || '—'} / 100`, scoreOk ? GREEN : b.sc && b.sc < 50 ? RED : 'var(--amber)')}
            {played && metric(sl ? 'Vložek' : 'Stake', t.stake, `${b.R.toFixed(2)} R`)}
            {metric(sl ? 'Vir kvote' : 'Odds source', t.src, src, isFair ? 'var(--amber)' : undefined)}
            {metric(
              sl ? 'Ocena' : 'Verdict',
              t.verdict,
              qualified ? (sl ? 'ustrezala' : 'qualified') : sl ? 'ni ustrezala' : 'not qualified',
              qualified ? GREEN : RED
            )}
          </div>
          {b.trackedOnly && b.missReasons && b.missReasons.length > 0 && (
            <div className="mt-1.5 text-[11px] text-[var(--mut)]">
              <b className="text-[var(--soft)]">{sl ? 'Zakaj samo spremljano:' : 'Why tracked only:'}</b>{' '}
              {b.missReasons.join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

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
          const sorted = [...state.bets].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
          const myPlayed = sorted.filter((b) => !b.trackedOnly);
          const myTracked = sorted.filter((b) => b.trackedOnly);
          const row = (b: (typeof state.bets)[number]) => (
            <div key={b.id} className="flex items-center justify-between gap-2 py-2 text-xs">
              <span className="truncate text-[var(--txt)]">
                <b className="mono text-[var(--amber)]">{b.k}</b> {b.name}{' '}
                <span className="mono text-[var(--mut)]">@ {formatOdds(b.odds, oddsFmt)}</span>
              </span>
              <b className={`mono shrink-0 ${b.res === 'won' ? 'text-[#3CCB7F]' : b.res === 'lost' ? 'text-[#F04B4B]' : 'text-[var(--mut)]'}`}>
                {STATUS_LABELS[lang][b.res]}
              </b>
            </div>
          );
          const trkPct = my.trackedSettled ? ((my.trackedWins / my.trackedSettled) * 100).toFixed(0) : null;
          return (
            <div className="edge-card p-5 space-y-4 border-[var(--acc)]/45">
              {/* Igrane = tvoje prave stave */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#3CCB7F] inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#3CCB7F]" />
                      {sl ? 'Tvoje stave (igrano)' : 'Your bets (played)'}
                    </div>
                    <div className={`mono text-3xl font-extrabold mt-0.5 ${my.pr >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                      {my.pr >= 0 ? '+' : ''}
                      {my.pr.toFixed(2)}R
                    </div>
                  </div>
                  <span className="mono text-xs text-[var(--mut)]">
                    {myPlayed.length} {sl ? 'igranih' : 'played'} · W/L {my.wins} / {my.losses} · {sl ? 'zadetost' : 'hit'}{' '}
                    {my.settledCount ? `${my.wr.toFixed(0)} %` : '—'}
                  </span>
                </div>
                {myPlayed.length === 0 ? (
                  <p className="text-xs text-[var(--mut)]">
                    {sl ? 'Še nisi odigral nobene stave. Ko klikneš »Odigraj«, se stava zapiše tukaj in v Dnevnik.' : 'You haven’t played a bet yet. Once you tap Play, it shows up here and in your Journal.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--line)]">{myPlayed.slice(0, 6).map(row)}</div>
                )}
              </div>

              {/* Spremljane = samo opazovanje, ne štejejo v tvoj rezultat */}
              <div className="space-y-2 pt-3 border-t border-[var(--line2)]">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4F8CFF] inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#4F8CFF]" />
                    {sl ? 'Tvoje spremljane (ne štejejo v tvoj rezultat)' : 'Your tracked (not counted in your result)'}
                  </div>
                  <span className="mono text-xs text-[var(--mut)]">
                    {myTracked.length} {sl ? 'spremljanih' : 'tracked'} · W/L {my.trackedWins} / {my.trackedSettled - my.trackedWins}
                    {trkPct ? ` · ${trkPct} %` : ''} ·{' '}
                    <b className={my.trackedR >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}>
                      {my.trackedR >= 0 ? '+' : ''}
                      {my.trackedR.toFixed(2)}R
                    </b>
                  </span>
                </div>
                {myTracked.length === 0 ? (
                  <p className="text-xs text-[var(--mut)]">{sl ? 'Ni spremljanih stav.' : 'No tracked bets.'}</p>
                ) : (
                  <div className="divide-y divide-[var(--line)] opacity-80">{myTracked.slice(0, 6).map(row)}</div>
                )}
              </div>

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

        {(() => {
          // Vsi = skupno (igrano + spremljano R); Igrano = samo igrane; Spremljano = samo spremljane
          const tile = (val: string, lbl: string, cls = 'text-[var(--txt)]') => (
            <div className="edge-surface p-3 text-center" style={kind === 'played' ? { borderColor: 'rgba(60,203,127,.45)' } : kind === 'tracked' ? { borderColor: 'rgba(79,140,255,.45)' } : undefined}>
              <div className={`mono font-bold text-base ${cls}`}>{val}</div>
              <div className="text-[11px] text-[var(--mut)]">{lbl}</div>
            </div>
          );
          const rc = (r: number) => (r >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]');
          const rs = (r: number) => `${r >= 0 ? '+' : ''}${r.toFixed(2)} R`;
          if (kind === 'all')
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {tile(`${pWins} / ${pSettled.length - pWins}`, sl ? 'W / L (igrano)' : 'W / L (played)')}
                {tile(pSettled.length ? `${((pWins / pSettled.length) * 100).toFixed(0)} %` : '—', sl ? 'Zadetost (igrano)' : 'Hit rate (played)')}
                {tile(rs(pR), sl ? 'Igrano R' : 'Played R', rc(pR))}
                {tile(rs(pTrkR), sl ? 'Spremljano R' : 'Tracked R', rc(pTrkR))}
              </div>
            );
          const pl = kind === 'played';
          const set = pl ? pSettled : pTracked;
          const w = set.filter((b) => b.res === 'won').length;
          const R = pl ? pR : pTrkR;
          const avgO = set.length ? set.reduce((a, b) => a + b.odds, 0) / set.length : 0;
          const stake = set.reduce((a, b) => a + (b.R || 0), 0);
          const sfx = pl ? (sl ? 'igrano' : 'played') : sl ? 'spremljano' : 'tracked';
          return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {tile(`${w} / ${set.length - w}`, `W / L (${sfx})`)}
              {tile(set.length ? `${((w / set.length) * 100).toFixed(0)} %` : '—', `${sl ? 'Zadetost' : 'Hit rate'} (${sfx})`)}
              {tile(rs(R), pl ? (sl ? 'Igrano R' : 'Played R') : sl ? 'Spremljano R' : 'Tracked R', rc(R))}
              {tile(stake ? `${R >= 0 ? '+' : ''}${((R / stake) * 100).toFixed(1)} %` : '—', `ROI · ${sl ? 'povp. kvota' : 'avg odds'} ${avgO ? formatOdds(avgO, oddsFmt) : '—'}`, set.length ? rc(R) : 'text-[var(--txt)]')}
            </div>
          );
        })()}

        {visibleBets.length === 0 ? (
          <p className="text-sm text-[var(--mut)] py-6 text-center">
            {sl
              ? 'V tem obdobju še ni samodejno zabeleženih primerov. Sistem zapiše vsako pregledano tekmo ob naslednjem skenu.'
              : 'No automatically recorded examples in this period yet. The system logs every scanned fixture on the next run.'}
          </p>
        ) : (
          <div className="space-y-6">
            {(['played', 'tracked'] as const).map((grp) => {
              const list = visibleBets.filter((b) => (grp === 'played' ? !b.trackedOnly : Boolean(b.trackedOnly)));
              if (list.length === 0) return null;
              const isPlayed = grp === 'played';
              const settled = list.filter((b) => b.res === 'won' || b.res === 'lost');
              const w = settled.filter((b) => b.res === 'won').length;
              const r = settled.reduce((acc, b) => acc + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R), 0);
              return (
                <section key={grp} className="space-y-1">
                  <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-[var(--line2)]">
                    <h4
                      className="text-sm sm:text-base font-extrabold inline-flex items-center gap-2"
                      style={{ color: isPlayed ? GREEN : BLUE }}
                    >
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: isPlayed ? GREEN : BLUE }} />
                      {isPlayed ? (sl ? 'Igrano' : 'Played') : sl ? 'Spremljano' : 'Tracked'} ({list.length})
                    </h4>
                    <span className="mono text-xs text-[var(--mut)]">
                      {w} / {settled.length - w} ·{' '}
                      <b style={{ color: r >= 0 ? GREEN : RED }}>
                        {r >= 0 ? '+' : ''}
                        {r.toFixed(2)}R
                      </b>
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--line)]">
                    {list.map((b) => (
                      <LedgerRow key={b.id} b={b} lang={lang} oddsFmt={oddsFmt} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
