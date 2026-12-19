import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  calc,
  EdgeState,
  formatOdds,
  Lang,
  MatchData,
  OddsFormat,
  pick,
  notStarted,
  userBetFor,
  UpdateLogCandidate,
  UpdateLogEntry,
} from '../lib/edgeEngine';
import { MARKET_LABELS } from '../lib/i18n';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  modeSetting: 'dark' | 'light' | 'auto';
  onChangeMode: (m: 'dark' | 'light' | 'auto') => void;
  oddsFmt: OddsFormat;
  onChangeOddsFmt: (f: OddsFormat) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  lang,
  onChangeLang,
  modeSetting,
  onChangeMode,
  oddsFmt,
  onChangeOddsFmt,
}) => {
  if (!open) return null;
  const sl = lang === 'sl';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm p-4 overflow-y-auto flex items-start justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="edge-card w-full max-w-lg p-6 mt-10 space-y-5 bg-[var(--solid)]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-[var(--txt)]">
            {sl ? 'Nastavitve' : 'Settings'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-[var(--line2)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">

          {/* Mode */}
          <div>
            <div className="text-xs font-bold text-[var(--mut)] mb-1.5">
              {sl ? 'Način prikaza' : 'Color mode'}
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--panel2)] border border-[var(--line2)] text-xs font-bold">
              {(
                [
                  ['dark', sl ? 'Temno' : 'Dark'],
                  ['light', sl ? 'Svetlo' : 'Light'],
                  ['auto', sl ? 'Samodejno' : 'Auto'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeMode(m)}
                  className={`py-2 rounded-lg cursor-pointer ${
                    modeSetting === m ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <div className="text-xs font-bold text-[var(--mut)] mb-1.5">
              {sl ? 'Jezik' : 'Language'}
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--panel2)] border border-[var(--line2)] text-xs font-bold">
              {(
                [
                  ['sl', 'Slovenščina'],
                  ['en', 'English'],
                ] as const
              ).map(([l, lbl]) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onChangeLang(l)}
                  className={`py-2 rounded-lg cursor-pointer ${
                    lang === l ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Odds format */}
          <div>
            <div className="text-xs font-bold text-[var(--mut)] mb-1.5">
              {sl ? 'Format kvot' : 'Odds format'}
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--panel2)] border border-[var(--line2)] text-xs font-bold">
              {(
                [
                  ['dec', sl ? 'Decimalni 2.15' : 'Decimal 2.15'],
                  ['frac', sl ? 'Ulomek 23/20' : 'Fractional 23/20'],
                  ['us', sl ? 'Ameriški +115' : 'American +115'],
                ] as const
              ).map(([f, lbl]) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onChangeOddsFmt(f)}
                  className={`py-2 px-1 rounded-lg cursor-pointer ${
                    oddsFmt === f ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartGuide?: () => void;
  lang: Lang;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose, onStartGuide, lang }) => {
  if (!open) return null;
  const sl = lang === 'sl';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm p-4 overflow-y-auto flex items-start justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="edge-card w-full max-w-xl p-6 mt-8 space-y-4 bg-[var(--solid)] text-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-[var(--txt)]">
            {sl ? 'Kako brati Edge 1X2' : 'How to read Edge 1X2'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-[var(--line2)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {onStartGuide && (
          <div className="edge-surface p-3.5 flex items-center justify-between gap-3 border border-[var(--acc)]/35">
            <div>
              <b className="text-sm text-[var(--txt)] block">
                {sl ? 'Začetni vodič po korakih' : 'Step-by-step starter guide'}
              </b>
              <span className="text-xs text-[var(--mut)]">
                {sl ? '5 kratkih kartic s konkretnimi primeri' : '5 short cards with concrete examples'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartGuide();
              }}
              className="edge-btn-primary px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
            >
              {sl ? 'Odpri vodič' : 'Start guide'}
            </button>
          </div>
        )}

        <div className="space-y-3 text-[var(--soft)] leading-relaxed">
          <div className="edge-surface p-3.5 space-y-1.5 text-xs sm:text-sm">
            <h3 className="text-sm font-bold text-[var(--acc)]">
              {sl ? 'Primer: kaj pomeni »Score 83/100 · 1.19 R (12.45 €)«?' : 'Example: what does "Score 83/100 · 1.19 R (€12.45)" mean?'}
            </h3>
            <p>
              {sl
                ? '• Score 83 / 100: ocena kakovosti stave (0–100) iz forme, PPG, gol razlike in EV. Prag za igro je 68.'
                : '• Score 83 / 100: composite 0–100 signal rating from form, PPG, goal diff, and EV. Threshold is 68.'}
            </p>
            <p>
              {sl
                ? '• KVALIFICIRAN SIGNAL: prestala je vseh 5 filtrov (kvota ≥ 2.00, PPG ≥ 1.83, ≤ 1 poraz v zadnjih 5, rob ≥ +3 %, score ≥ 68).'
                : '• QUALIFIED SIGNAL: cleared all 5 rules (odds ≥ 2.00, PPG ≥ 1.83, ≤ 1 loss in 5, edge ≥ +3%, score ≥ 68).'}
            </p>
            <p>
              {sl
                ? '• 1.19 R (12.45 €): priporočeni vložek glede na Score (0.75–1.50 R), preračunan v evre glede na tvoj 1R (1 % bankrolla).'
                : '• 1.19 R (€12.45): recommended stake scaled by Score (0.75–1.50 R), converted to EUR using your 1R (1% of bankroll).'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[var(--acc)] mb-1">
              {sl ? 'Slovar oznak' : 'Metric glossary'}
            </h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs sm:text-sm">
              <dt className="mono font-bold text-[var(--amber)]">PPG</dt>
              <dd>{sl ? 'Povprečje točk na tekmo (W=3, D=1, L=0) v zadnjih 6 tekmah.' : 'Points per game (W=3, D=1, L=0) over last 6 matches.'}</dd>
              <dt className="mono font-bold text-[var(--amber)]">{sl ? 'Poštena kvota' : 'Fair odds'}</dt>
              <dd>{sl ? '1 / verjetnost modela. Če stavnica ponuja več, imaš pozitivni rob.' : '1 / model probability. Above this price you have positive edge.'}</dd>
              <dt className="mono font-bold text-[var(--amber)]">{sl ? 'Rob modela' : 'Model edge'}</dt>
              <dd>{sl ? 'Razlika med verjetnostjo modela in verjetnostjo stavnice (v % točkah).' : 'Difference between model probability and implied bookmaker probability.'}</dd>
              <dt className="mono font-bold text-[var(--amber)]">{sl ? 'Prilag. EV' : 'Adj. EV'}</dt>
              <dd>{sl ? 'Pričakovani donos ob združitvi 40 % modela + 60 % povprečja trga. Za top-5 mora biti ≥ +2 %.' : 'Expected value blending 40% model + 60% market fair odds (≥ +2% for Top 5).'}</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};

interface NewsModalProps {
  open: boolean;
  onClose: () => void;
  state: EdgeState;
  lang: Lang;
  oddsFmt: OddsFormat;
  liveError: string | null;
  onAnalyzeCandidate: (match: MatchData) => void;
  onOpenScanner: () => void;
  onOpenToday: () => void;
}

export const NewsModal: React.FC<NewsModalProps> = ({
  open,
  onClose,
  state,
  lang,
  oddsFmt,
  liveError,
  onAnalyzeCandidate,
  onOpenScanner,
  onOpenToday,
}) => {
  if (!open) return null;
  const sl = lang === 'sl';
  const todayPicks = pick(state.matches, state.maxPicks || 5, lang);
  const todayOpen = todayPicks.filter((p) => !userBetFor(state.bets, p.m) && notStarted(p.m));

  const formatLogDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(sl ? 'sl-SI' : 'en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  // Fallback synthetic entry when viewing a feed generated before updateLog existed
  const entries: UpdateLogEntry[] = (() => {
    if (state.updateLog && state.updateLog.length > 0) return state.updateLog;
    const at = state.scanSummary?.scannedAt || state.updated;
    if (!at && !state.scanSummary) return [];
    const topPicks = pick(state.matches, state.maxPicks || 5, lang);
    const liveCandidates: UpdateLogCandidate[] = state.matches.map((m) => {
      const best = ['1', '2', '1X', 'X2']
        .map((k) => calc(m, k as '1' | '2' | '1X' | 'X2', lang))
        .sort((a, b) => Number(b.ok) - Number(a.ok) || b.sc - a.sc || b.ev - a.ev)[0];
      return {
        id: m.id,
        fd: m.fd,
        lg: m.lg,
        home: m.home,
        away: m.away,
        t: m.t,
        k: best.k,
        odds: best.o,
        sc: best.sc,
        ok: best.ok,
        evAdj: +best.ev.toFixed(1),
      };
    });
    return [
      {
        at: at || new Date().toISOString(),
        mode: 'morning',
        leaguesScanned: state.scanSummary?.leaguesScanned ?? 8,
        fixtures24h: state.scanSummary?.fixtures24h,
        oddsEvents: state.scanSummary?.oddsEvents,
        candidatesCount: state.scanSummary?.transferred ?? state.matches.length,
        qualifiedCount: state.scanSummary?.qualified ?? topPicks.length,
        openCount: state.modelBets.filter((b) => b.res === 'pending').length,
        settledCount: state.modelBets.filter((b) => b.res === 'won' || b.res === 'lost').length,
        wonCount: state.modelBets.filter((b) => b.res === 'won').length,
        lostCount: state.modelBets.filter((b) => b.res === 'lost').length,
        noMatch: state.scanSummary?.noMatch,
        noBooks: state.scanSummary?.noBooks,
        shortForm: state.scanSummary?.shortForm,
        candidates: liveCandidates,
        results: [],
      },
    ];
  })();

  const resolveMatchForCandidate = (cand: UpdateLogCandidate): MatchData => {
    const existing = state.matches.find(
      (m) =>
        m.id === cand.id ||
        (cand.fd != null && m.fd === cand.fd) ||
        (m.home === cand.home && m.away === cand.away)
    );
    if (existing) return JSON.parse(JSON.stringify(existing));
    return {
      id: cand.id || `cand-${Date.now()}`,
      fd: cand.fd,
      lg: cand.lg,
      home: cand.home,
      away: cand.away,
      t: cand.t || new Date().toISOString(),
      h: 'DDDDDD',
      hs: 'DDDDDD',
      a: 'DDDDDD',
      as: 'DDDDDD',
      o: {
        '1': cand.k === '1' && cand.odds ? cand.odds : '',
        X: '',
        '2': cand.k === '2' && cand.odds ? cand.odds : '',
        '1X': cand.k === '1X' && cand.odds ? cand.odds : '',
        X2: cand.k === 'X2' && cand.odds ? cand.odds : '',
      },
      gh: 0,
      ga: 0,
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto flex items-start justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="edge-card w-full max-w-xl overflow-hidden p-4 sm:p-6 my-4 sm:my-8 space-y-4 bg-[var(--solid)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--txt)]">
              {sl ? 'Novosti' : 'Updates'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--mut)] mt-0.5">
              {sl
                ? 'Zadnje posodobitve, pregledane tekme in obračunani rezultati.'
                : 'Latest updates, scanned fixtures, and settled results.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold text-[var(--txt)] cursor-pointer shrink-0"
          >
            {sl ? 'Zapri' : 'Close'}
          </button>
        </div>

        {liveError && (
          <div className="rounded-xl border border-[var(--amber)]/35 bg-[var(--amber)]/10 px-3.5 py-2.5 text-xs text-[var(--amber)]">
            {liveError}
          </div>
        )}

        {/* Today's plan: what to play right now */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenToday();
          }}
          className="w-full text-left rounded-2xl border-2 border-[var(--acc)] p-4 space-y-2.5 cursor-pointer hover:brightness-110 transition"
          style={{ backgroundColor: 'var(--hl)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] mono font-extrabold uppercase tracking-wider text-[var(--acc)]">
                {sl ? 'Danes igraj' : 'Play today'}
              </div>
              <div className="text-base sm:text-lg font-extrabold text-[var(--txt)]">
                {todayOpen.length > 0
                  ? sl
                    ? `${todayOpen.length} kvalificiran${todayOpen.length === 1 ? 'a stava' : todayOpen.length === 2 ? 'i stavi' : todayOpen.length < 5 ? 'e stave' : 'ih stav'}`
                    : `${todayOpen.length} qualified bet${todayOpen.length === 1 ? '' : 's'}`
                  : todayPicks.length > 0
                    ? sl
                      ? 'Vse današnje stave so opravljene ✓'
                      : 'All of today’s bets are done ✓'
                    : sl
                      ? 'Danes ni kvalificiranih stav'
                      : 'No qualified bets today'}
              </div>
            </div>
            <span className="edge-btn-primary px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
              {sl ? 'Nasveti in analize' : 'Tips & analysis'}
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
          {todayOpen.length > 0 && (
            <div className="space-y-1">
              {todayOpen.map((p) => (
                <div key={p.m.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[var(--txt)] font-semibold">
                    {p.m.home} – {p.m.away}
                  </span>
                  <span className="mono font-extrabold text-[var(--amber)] shrink-0">
                    {p.c.k} @ {formatOdds(p.c.o, oddsFmt)} · {p.c.R.toFixed(2)}R
                  </span>
                </div>
              ))}
            </div>
          )}
        </button>

        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] pt-1">
          {sl ? 'Zgodovina posodobitev' : 'Update history'}
        </div>

        <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-0.5">
          {entries.length === 0 ? (
            <div className="edge-surface p-4 text-xs sm:text-sm text-[var(--mut)]">
              {sl
                ? 'Še ni zabeleženih posodobitev. Prvi sken se samodejno izvede ob 08:08 in 14:14.'
                : 'No updates recorded yet. Automated scans run at 08:08 and 14:14.'}
            </div>
          ) : (
            entries.map((entry, idx) => {
              const cands = entry.candidates || [];
              const results = entry.results || [];
              const modeLabel =
                entry.mode === 'settle'
                  ? sl
                    ? 'Obračun rezultatov'
                    : 'Result settlement'
                  : sl
                    ? 'Rezultati + sken tekem'
                    : 'Results + fixture scan';

              const metaParts = [
                modeLabel,
                entry.leaguesScanned != null
                  ? sl
                    ? `Pregledano ${entry.leaguesScanned} lig (${entry.fixtures24h ?? 0} tekem)`
                    : `Scanned ${entry.leaguesScanned} leagues (${entry.fixtures24h ?? 0} fixtures)`
                  : null,
                sl
                  ? `${entry.candidatesCount} kandidatov (${entry.qualifiedCount} predlogov)`
                  : `${entry.candidatesCount} candidates (${entry.qualifiedCount} picks)`,
                sl ? `${entry.openCount} odprtih` : `${entry.openCount} open`,
              ].filter(Boolean);

              return (
                <div
                  key={`${entry.at}-${idx}`}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--panel2)]/55 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-sm font-extrabold text-[var(--txt)]">
                      {formatLogDate(entry.at)}
                    </b>
                    {idx === 0 && cands.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenScanner();
                        }}
                        className="text-[11px] font-bold text-[var(--acc)] hover:underline cursor-pointer"
                      >
                        {sl ? 'Odpri skener →' : 'Open scanner →'}
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-[var(--mut)] leading-relaxed">
                    {metaParts.join(' · ')}
                  </div>

                  {entry.mode === 'morning' && entry.candidatesCount === 0 && (
                    <div className="text-xs text-[var(--soft)] leading-relaxed">
                      {(entry.fixtures24h ?? 0) === 0
                        ? sl
                          ? `V pregledanih ${entry.leaguesScanned ?? 8} ligah v naslednjih 24 urah ni bilo razpisanih tekem.`
                          : `No fixtures scheduled across the ${entry.leaguesScanned ?? 8} tracked leagues in the next 24 hours.`
                        : sl
                          ? `V 24 h je bilo ${entry.fixtures24h} tekem, a brez ustreznih kvot in forme (brez kvot: ${entry.noMatch ?? 0}, brez stavnic: ${entry.noBooks ?? 0}, premalo forme: ${entry.shortForm ?? 0}).`
                          : `Found ${entry.fixtures24h} fixtures in 24h, none matched odds + 4-game form criteria (no odds: ${entry.noMatch ?? 0}, no books: ${entry.noBooks ?? 0}, short form: ${entry.shortForm ?? 0}).`}
                    </div>
                  )}

                  {cands.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        {sl ? 'Najdeni kandidati (klikni za analizo)' : 'Found candidates (click to analyze)'}
                      </div>
                      {cands.map((c) => (
                        <button
                          key={`${entry.at}-${c.id}-${c.k}`}
                          type="button"
                          onClick={() => {
                            const fullMatch = resolveMatchForCandidate(c);
                            onClose();
                            onAnalyzeCandidate(fullMatch);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            c.ok
                              ? 'border-[var(--acc)]/55 bg-[var(--hl)] hover:border-[var(--acc)]'
                              : 'border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="mono text-xs font-extrabold text-[var(--amber)] shrink-0">
                                {c.k}
                              </span>
                              <span className="font-bold text-xs sm:text-sm text-[var(--txt)] truncate">
                                {c.home} – {c.away}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--mut)] truncate mt-0.5">
                              {c.lg} · {MARKET_LABELS[lang][c.k]} · Score {c.sc}/100
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="mono text-xs sm:text-sm font-extrabold text-[var(--amber)]">
                              @ {formatOdds(c.odds, oddsFmt)}
                            </span>
                            <span className="text-[11px] font-bold text-[var(--acc)] inline-flex items-center gap-1">
                              <span>{sl ? 'Analiza' : 'Analyze'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      {results.map((r) => {
                        const matchedBet =
                          state.modelBets.find(
                            (b) =>
                              b.id === r.id ||
                              (r.fd != null && b.fd === r.fd) ||
                              b.name === `${r.home} : ${r.away}`
                          ) ||
                          state.bets.find(
                            (b) =>
                              b.id === r.id ||
                              (r.fd != null && b.fd === r.fd) ||
                              b.name === `${r.home} : ${r.away}`
                          );
                        const played =
                          typeof r.trackedOnly === 'boolean'
                            ? !r.trackedOnly
                            : matchedBet
                              ? !matchedBet.trackedOnly
                              : false;
                        const icon = r.result === 'won' ? '✓' : r.result === 'lost' ? '✗' : '–';
                        const rVal = r.r ?? 0;

                        return (
                          <div
                            key={`${entry.at}-res-${r.id}`}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                              played
                                ? 'border-[#3CCB7F]/55 bg-[#3CCB7F]/8'
                                : 'border-[var(--line)] bg-[var(--bg)]/60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`mono font-bold shrink-0 ${
                                  r.result === 'won'
                                    ? 'text-[#3CCB7F]'
                                    : r.result === 'lost'
                                      ? 'text-[#F04B4B]'
                                      : 'text-[var(--mut)]'
                                }`}
                              >
                                {icon}
                              </span>
                              <span className="font-semibold text-[var(--txt)] truncate">
                                {r.home}
                                {r.away ? ` – ${r.away}` : ''}
                                {r.score ? (
                                  <i className="ml-1.5 not-italic mono text-[var(--mut)]">{r.score}</i>
                                ) : null}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {r.r != null && (
                                <b
                                  className={`mono ${
                                    rVal > 0
                                      ? 'text-[#3CCB7F]'
                                      : rVal < 0
                                        ? 'text-[var(--txt)]'
                                        : 'text-[var(--mut)]'
                                  }`}
                                >
                                  {rVal >= 0 ? '+' : ''}
                                  {rVal.toFixed(2)}R
                                </b>
                              )}
                              <span className="mono text-[10px] uppercase tracking-wider text-[var(--mut)]">
                                {played
                                  ? sl
                                    ? 'IGRANO'
                                    : 'PLAYED'
                                  : sl
                                    ? 'SPREMLJANO'
                                    : 'TRACKED'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--mut)]">
                      {entry.settledCount > 0
                        ? sl
                          ? `Zaključenih ${entry.settledCount} (${entry.wonCount} ✓ / ${entry.lostCount} ✗).`
                          : `Settled ${entry.settledCount} (${entry.wonCount} ✓ / ${entry.lostCount} ✗).`
                        : sl
                          ? 'Brez novih rezultatov.'
                          : 'No new results.'}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
