import React, { useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  BetResult,
  computeStats,
  EdgeState,
  formatOdds,
  Lang,
  MK,
  MODEL_VERSION,
  num,
  OddsFormat,
  TAGS,
} from '../lib/edgeEngine';
import { formatDateTime, formatEur, STATUS_LABELS, TAG_LABELS } from '../lib/i18n';
import { RxAccountCard } from './RxAuthCard';

interface JournalViewProps {
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  onUpdateState: (next: EdgeState, meta?: { deletedBetId?: string; resetAt?: string }) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  state,
  lang,
  oddsFmt,
  onUpdateState,
}) => {
  const sl = lang === 'sl';
  const stats = computeStats(state, true);
  const [filterKind, setFilterKind] = useState<'all' | 'played' | 'tracked'>('played');
  const [ioText, setIoText] = useState('');
  const [ioMsg, setIoMsg] = useState('');
  const [armReset, setArmReset] = useState(false);

  const visibleBets = state.bets.filter((b) => {
    if (filterKind === 'played') return !b.trackedOnly;
    if (filterKind === 'tracked') return Boolean(b.trackedOnly);
    return true;
  });
  const playedN = state.bets.filter((b) => !b.trackedOnly).length;
  const trackedN = state.bets.length - playedN;
  // številke za izbrano skupino (igrane / spremljane / vse)
  const k = (() => {
    const d = visibleBets.filter((b) => b.res === 'won' || b.res === 'lost');
    const w = d.filter((b) => b.res === 'won').length;
    const R = d.reduce((s2, b) => s2 + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R), 0);
    const stake = d.reduce((s2, b) => s2 + b.R, 0);
    return { n: d.length, w, R, roi: stake ? (R / stake) * 100 : 0, hit: d.length ? (w / d.length) * 100 : 0,
      od: d.length ? d.reduce((s2, b) => s2 + b.odds, 0) / d.length : 0 };
  })();

  const handleDeleteBet = (id: string) => {
    onUpdateState(
      {
        ...state,
        bets: state.bets.filter((b) => b.id !== id),
      },
      { deletedBetId: id }
    );
  };

  const handleExportJson = () => {
    const json = JSON.stringify(state, null, 2);
    setIoText(json);
    setIoMsg(sl ? 'JSON pripravljen spodaj in prenesen kot datoteka.' : 'JSON exported and downloaded.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `edge1x2-dnevnik-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleExportCsv = () => {
    const header = 'datum;tekma;liga;stavnica;trg;kvota;R;EUR;status;tip;model_p;trg_p;prilagojen_ev;score;verzija';
    const rows = state.bets.map((x) =>
      [
        x.at,
        x.name.replace(/;/g, ','),
        (x.lg || '').replace(/;/g, ','),
        (x.bk || '').replace(/;/g, ','),
        x.k,
        x.odds,
        x.R,
        (x.R * x.ur).toFixed(2),
        STATUS_LABELS[lang][x.res],
        x.trackedOnly ? 'spremljano' : 'igrano',
        x.p ?? '',
        x.pm ?? '',
        x.evAdj ?? '',
        x.sc ?? '',
        x.modelVersion ?? MODEL_VERSION,
      ].join(';')
    );
    const csv = [header, ...rows].join('\n');
    setIoText(csv);
    setIoMsg(sl ? 'CSV stav (s kalibracijo) pripravljen in prenesen.' : 'CSV exported and downloaded.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `edge1x2-stave-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const importJsonString = (raw: string) => {
    try {
      const d = JSON.parse(raw);
      if (!Array.isArray(d.matches) || !Array.isArray(d.bets)) throw new Error('Invalid format');
      const normalized: EdgeState = {
        start: num(d.start) || 1000,
        unit: num(d.unit) || 1,
        maxPicks: num(d.maxPicks) || 5,
        maxCandidates: num(d.maxCandidates) || 10,
        oddsSource: typeof d.oddsSource === 'string' ? d.oddsSource : undefined,
        matches: d.matches,
        bets: d.bets.map((x: Record<string, unknown>, idx: number) => ({
          id: String(x.id || `imp-${idx}`),
          mid: String(x.mid || ''),
          fd: typeof x.fd === 'number' ? x.fd : undefined,
          lc: typeof x.lc === 'string' ? x.lc : undefined,
          name: String(x.name || ''),
          lg: typeof x.lg === 'string' ? x.lg : undefined,
          k: (x.k as EdgeState['bets'][0]['k']) || '1',
          odds: num(x.odds),
          R: num(x.R) || 1,
          ur: num(x.ur) || 10,
          tags: Array.isArray(x.tags) ? (x.tags as EdgeState['bets'][0]['tags']) : [],
          res: (x.res as BetResult) || 'pending',
          at: String(x.at || new Date().toISOString()),
          month: typeof x.month === 'string' ? x.month : undefined,
          settledMonth: typeof x.settledMonth === 'string' ? x.settledMonth : undefined,
          closing: typeof x.closing === 'number' ? x.closing : null,
          trackedOnly: Boolean(x.trackedOnly),
          bk: typeof x.bk === 'string' ? x.bk : undefined,
          p: num(x.p),
          pm: num(x.pm),
          evModel: num(x.evModel),
          evAdj: num(x.evAdj),
          edge: num(x.edge),
          sc: num(x.sc),
          score: typeof x.score === 'string' ? x.score : undefined,
          oddsType: x.oddsType === 'fair' || x.oddsType === 'bookmaker' ? x.oddsType : undefined,
          modelVersion: String(x.modelVersion || MODEL_VERSION),
        })),
        modelBets: Array.isArray(d.modelBets) ? d.modelBets : state.modelBets,
        months: d.months || {},
        updated: d.updated || state.updated || new Date().toISOString(),
        scanSummary: state.scanSummary,
        updateLog: state.updateLog,
      };
      onUpdateState(normalized);
      setIoMsg(sl ? 'Podatki uspešno uvoženi.' : 'Data imported successfully.');
    } catch {
      setIoMsg(sl ? 'Uvoz ni uspel: prilepi veljaven Edge 1X2 JSON.' : 'Import failed: invalid Edge 1X2 JSON.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setIoText(text);
    importJsonString(text);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)]">
            {sl ? 'Tvoj dnevnik stav in denarnica' : 'Your Betting Journal & Wallet'}
          </h2>
          <p className="text-sm text-[var(--mut)] mt-0.5 max-w-3xl leading-relaxed">
            {sl
              ? 'Osebna evidenca tvojih stav in bankrolla – vsak igralec začne s praznim dnevnikom in beleži svoje stave neodvisno (samodejna evidenca sistema je v zavihku Rezultati).'
              : 'Your private betting ledger and bankroll — every new player starts empty and tracks bets independently (the automatic system record lives in Results).'}
          </p>
        </div>
      </div>

      {/* Izbira skupine: vse številke spodaj se računajo za izbrano skupino */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-2xl border border-[var(--line2)] bg-[var(--panel2)] p-1 text-sm font-bold">
          {(
            [
              ['played', sl ? 'Igrane' : 'Played', playedN],
              ['tracked', sl ? 'Spremljane' : 'Tracked', trackedN],
              ['all', sl ? 'Vse' : 'All', state.bets.length],
            ] as const
          ).map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterKind(key)}
              className={`px-4 py-1.5 rounded-xl cursor-pointer transition-colors ${
                filterKind === key ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
              }`}
            >
              {label} ({n})
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--mut)]">
          {filterKind === 'played'
            ? sl ? 'Tvoje odigrane stave – pravi denar.' : 'Your played bets – real money.'
            : filterKind === 'tracked'
              ? sl ? 'Samo spremljane – brez denarja, ne vplivajo na bankroll.' : 'Tracked only – no money, bankroll unaffected.'
              : sl ? 'Igrane in spremljane skupaj.' : 'Played and tracked together.'}
        </span>
      </div>

      {/* KPI – za izbrano skupino */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          [
            filterKind === 'played' ? 'Bankroll' : sl ? 'Bankroll (samo igrane)' : 'Bankroll (played only)',
            formatEur(stats.bank, lang),
            'text-[var(--txt)]',
          ],
          [
            sl ? 'Profit' : 'Profit',
            `${k.R >= 0 ? '+' : ''}${k.R.toFixed(2)} R`,
            k.R >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]',
          ],
          ['ROI', k.n ? `${k.roi >= 0 ? '+' : ''}${k.roi.toFixed(1)} %` : '—', k.roi >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'],
          [sl ? 'Zadetost' : 'Hit rate', k.n ? `${k.hit.toFixed(1)} %` : '—', 'text-[var(--txt)]'],
          ['W / L', `${k.w} / ${k.n - k.w}`, 'text-[var(--txt)]'],
          [sl ? 'Povpr. kvota' : 'Avg. odds', k.od ? formatOdds(k.od, oddsFmt) : '—', 'text-[var(--amber)]'],
        ].map(([label, val, cls]) => (
          <div
            key={label}
            className="edge-card p-3.5"
            style={filterKind === 'played' ? { borderColor: 'rgba(60,203,127,.45)' } : filterKind === 'tracked' ? { borderColor: 'rgba(79,140,255,.45)' } : undefined}
          >
            <div className="text-xs text-[var(--mut)]">{label}</div>
            <div className={`mono text-xl font-extrabold mt-0.5 ${cls}`}>{val}</div>
          </div>
        ))}
      </div>

      {/* Zabeležene stave – zaprto, odpre se na klik; rezultati pridejo samodejno */}
      <details className="edge-card jr-acc group">
        <summary className="flex items-center justify-between gap-3 p-5 cursor-pointer list-none">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? `Zabeležene stave (${visibleBets.length})` : `Logged bets (${visibleBets.length})`}
          </h3>
          <span className="flex items-center gap-3">
            <span className={`mono text-sm font-bold ${k.R >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
              {k.R >= 0 ? '+' : ''}
              {k.R.toFixed(2)}R
            </span>
            <span className="text-[var(--acc)] text-xl leading-none group-open:rotate-45 transition-transform">+</span>
          </span>
        </summary>
        <div className="px-5 pb-4 border-t border-[var(--line2)]">
          {visibleBets.length === 0 ? (
            <p className="text-sm text-[var(--mut)] py-6 text-center max-w-lg mx-auto leading-relaxed">
              {sl
                ? 'Tukaj še ni stav. Ko v zavihku Kandidati ali Analiza klikneš »Odigraj« ali »Spremljaj«, se stava zapiše tukaj, rezultat pa se doda samodejno.'
                : 'No bets here yet. When you tap “Play” or “Track” in Candidates or Analyzer, the bet appears here and the result is added automatically.'}
            </p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {[...visibleBets]
                .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
                .map((b) => {
                  const u = b.res === 'won' ? b.R * (b.odds - 1) : b.res === 'lost' ? -b.R : 0;
                  const st =
                    b.res === 'won'
                      ? ['✓ ' + (sl ? 'DOBLJENA' : 'WON'), 'bg-[#3CCB7F]/15 border-[#3CCB7F] text-[#3CCB7F]']
                      : b.res === 'lost'
                        ? ['✗ ' + (sl ? 'IZGUBLJENA' : 'LOST'), 'bg-[#F04B4B]/12 border-[#F04B4B] text-[#F04B4B]']
                        : b.res === 'void'
                          ? ['VOID', 'border-[var(--amber)] text-[var(--amber)]']
                          : [sl ? 'V TEKU' : 'OPEN', 'border-[var(--line2)] text-[var(--mut)]'];
                  return (
                    <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <b className="text-sm sm:text-base text-[var(--txt)]">{b.name}</b>
                          <span className="text-xs mono font-bold text-[var(--amber)]">
                            {b.k} @ {formatOdds(b.odds, oddsFmt)}
                          </span>
                          {b.score && <span className="mono text-xs font-bold text-[var(--soft)]">{b.score}</span>}
                          <span
                            className={`mono text-[10.5px] font-extrabold px-2 py-0.5 rounded-md border ${
                              b.trackedOnly ? 'border-[#4F8CFF]/60 text-[#4F8CFF]' : 'border-[#3CCB7F]/60 text-[#3CCB7F]'
                            }`}
                          >
                            {b.trackedOnly ? (sl ? 'SPREMLJANO' : 'TRACKED') : sl ? 'IGRANO' : 'PLAYED'}
                          </span>
                          {b.sc > 0 && (
                            <span className="mono text-[10.5px] font-extrabold px-2 py-0.5 rounded-md border border-[var(--line2)] text-[var(--soft)]">
                              SCORE {b.sc}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--mut)] mt-0.5 flex flex-wrap gap-x-2">
                          {b.lg && <span>{b.lg} ·</span>}
                          {b.bk && <span className="font-semibold text-[var(--txt)]">{b.bk} ·</span>}
                          <span className="mono">{formatDateTime(b.at, lang)}</span>
                          <span>·</span>
                          <span className="mono">
                            {b.R.toFixed(2)}R{b.trackedOnly ? '' : ` (${formatEur(b.R * b.ur, lang)})`}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(b.res === 'won' || b.res === 'lost') && (
                          <span className={`mono text-sm font-extrabold min-w-[66px] text-right ${u >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                            {u >= 0 ? '+' : ''}
                            {u.toFixed(2)}R
                          </span>
                        )}
                        <span className={`mono text-[10.5px] font-extrabold px-2.5 py-1 rounded-lg border ${st[1]}`}>{st[0]}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteBet(b.id)}
                          title={sl ? 'Izbriši stavo' : 'Delete bet'}
                          className="w-8 h-8 rounded-xl border border-[var(--line)] hover:border-[#F04B4B]/60 text-[var(--mut)] hover:text-[#F04B4B] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
          <p className="text-[11px] text-[var(--mut)] mt-3">
            {sl ? 'Rezultati se zapišejo samodejno po koncu tekme.' : 'Results are added automatically after the match.'}
          </p>
        </div>
      </details>

      {/* Breakdown by Market & Signal */}
      <details className="edge-card jr-acc group">
        <summary className="flex items-center justify-between gap-3 p-5 cursor-pointer list-none">
          <h3 className="text-base font-extrabold text-[var(--txt)]">{sl ? 'Po trgih in signalih (igrane)' : 'By market & signal (played)'}</h3>
          <span className="text-[var(--acc)] text-xl leading-none group-open:rotate-45 transition-transform">+</span>
        </summary>
      <div className="grid md:grid-cols-2 gap-4 px-5 pb-5">
        <div className="rounded-2xl border border-[var(--line2)] bg-[var(--panel2)] p-4 space-y-3">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Po trgih (igrane)' : 'By market (played)'}
          </h3>
          <div className="space-y-2 text-sm">
            {MK.map((k) => {
              const items = state.bets.filter(
                (b) => !b.trackedOnly && b.k === k && (b.res === 'won' || b.res === 'lost')
              );
              const w = items.filter((b) => b.res === 'won').length;
              const r = items.reduce(
                (s, b) => s + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R),
                0
              );
              return (
                <div key={k} className="flex items-center justify-between py-1.5 border-b border-[var(--line)] last:border-0">
                  <span className="mono font-bold text-[var(--txt)]">{k}</span>
                  <span className="mono text-xs text-[var(--mut)]">
                    {w}/{items.length}{' '}
                    <b className={`ml-2 text-sm ${r > 0 ? 'text-[#3CCB7F]' : r < 0 ? 'text-[#F04B4B]' : 'text-[var(--mut)]'}`}>
                      {r > 0 ? '+' : ''}
                      {r.toFixed(2)} R
                    </b>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line2)] bg-[var(--panel2)] p-4 space-y-3">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Po signalih (igrane)' : 'By signal (played)'}
          </h3>
          <div className="space-y-2 text-sm">
            {TAGS.map((tg) => {
              const items = state.bets.filter(
                (b) => !b.trackedOnly && (b.tags || []).includes(tg) && (b.res === 'won' || b.res === 'lost')
              );
              const w = items.filter((b) => b.res === 'won').length;
              const r = items.reduce(
                (s, b) => s + (b.res === 'won' ? b.R * (b.odds - 1) : -b.R),
                0
              );
              return (
                <div key={tg} className="flex items-center justify-between py-1.5 border-b border-[var(--line)] last:border-0 gap-2">
                  <span className="text-xs font-medium text-[var(--txt)] truncate">
                    {TAG_LABELS[lang][tg]}
                  </span>
                  <span className="mono text-xs text-[var(--mut)] shrink-0">
                    {w}/{items.length}{' '}
                    <b className={`ml-2 text-sm ${r > 0 ? 'text-[#3CCB7F]' : r < 0 ? 'text-[#F04B4B]' : 'text-[var(--mut)]'}`}>
                      {r > 0 ? '+' : ''}
                      {r.toFixed(2)} R
                    </b>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      </details>

      {/* Bankroll Config + Export / Import */}
      <details className="edge-card jr-acc group">
        <summary className="flex items-center justify-between gap-3 p-5 cursor-pointer list-none">
          <h3 className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'Nastavitve bankrolla in izvoz podatkov' : 'Bankroll settings & data export'}
          </h3>
          <span className="text-[var(--acc)] text-xl leading-none group-open:rotate-45 transition-transform">+</span>
        </summary>
      <div className="px-5 pb-5 space-y-4">

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block text-xs text-[var(--mut)]">
            {sl ? 'Začetni bankroll (€)' : 'Starting bankroll (€)'}
            <input
              type="number"
              min="1"
              value={state.start}
              onChange={(e) =>
                onUpdateState({ ...state, start: Math.max(1, num(e.target.value) || 1000) })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
            />
          </label>
          <label className="block text-xs text-[var(--mut)]">
            {sl ? '1R (% bankrolla)' : '1R (% of bankroll)'}
            <input
              type="number"
              step="0.25"
              min="0.25"
              value={state.unit}
              onChange={(e) =>
                onUpdateState({ ...state, unit: Math.max(0.25, num(e.target.value) || 1) })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-sm text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-4 py-2 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--acc)]" />
            <span>{sl ? 'Izvozi JSON' : 'Export JSON'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--acc)]" />
            <span>{sl ? 'Izvozi CSV stav' : 'Export CSV'}</span>
          </button>
          <label className="px-4 py-2 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[var(--acc)]" />
            <span>{sl ? 'Uvozi datoteko JSON' : 'Import JSON file'}</span>
            <input type="file" accept="application/json,.json" onChange={handleFileImport} hidden />
          </label>
          <button
            type="button"
            onClick={() => importJsonString(ioText)}
            className="px-4 py-2 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold cursor-pointer"
          >
            {sl ? 'Uvozi iz polja' : 'Import from box'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (armReset) {
                onUpdateState(
                  {
                    ...state,
                    start: 1000,
                    unit: 1,
                    bets: [],
                    months: {},
                  },
                  { resetAt: new Date().toISOString() }
                );
                setArmReset(false);
                setIoText('');
                setIoMsg(sl ? 'Osebni dnevnik je ponastavljen.' : 'Personal journal reset.');
              } else {
                setArmReset(true);
              }
            }}
            className={`px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ml-auto ${
              armReset
                ? 'border-[#F04B4B] bg-[#F04B4B]/15 text-[#F04B4B]'
                : 'border-[var(--line2)] bg-[var(--panel2)] text-[var(--mut)] hover:text-[var(--txt)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {armReset
                ? sl
                  ? 'Klikni še enkrat za potrditev'
                  : 'Click again to confirm'
                : sl
                  ? 'Ponastavi dnevnik'
                  : 'Reset journal'}
            </span>
          </button>
        </div>

        <label className="block text-xs text-[var(--mut)]">
          {sl
            ? 'Izvoz se prikaže tukaj (kopiraj in shrani). Za uvoz prilepi JSON.'
            : 'Export output appears here. Paste JSON to import.'}
          <textarea
            rows={4}
            value={ioText}
            onChange={(e) => setIoText(e.target.value)}
            className="mt-1.5 w-full p-3 rounded-xl bg-[var(--bg)] border border-[var(--line2)] mono text-xs text-[var(--txt)] focus:border-[var(--acc)] focus:outline-none"
          />
        </label>
        {ioMsg && (
          <div className="text-xs font-semibold text-[var(--acc)]" role="status">
            {ioMsg}
          </div>
        )}
      </div>
      </details>

      <RxAccountCard lang={lang} />
    </div>
  );
};
