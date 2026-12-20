export type MarketKey = '1' | '2' | '1X' | 'X2';
export type SignalTag = 'AWAY_DOMINANCE' | 'HOME_FORTRESS' | 'UNBEATEN_VALUE' | 'OPPONENT_SLUMP';
export type BetResult = 'pending' | 'won' | 'lost' | 'void';
export type OddsFormat = 'dec' | 'frac' | 'us';
export type Lang = 'sl' | 'en';

export const APP_VERSION = '2.16.1';
export const MODEL_VERSION = '2.9.0';
export const MK: MarketKey[] = ['1', '2', '1X', 'X2'];
export const TAGS: SignalTag[] = ['AWAY_DOMINANCE', 'HOME_FORTRESS', 'UNBEATEN_VALUE', 'OPPONENT_SLUMP'];

export interface MatchOdds {
  '1': string | number;
  X: string | number;
  '2': string | number;
  '1X'?: string | number;
  X2?: string | number;
}

export interface MarketProbs {
  '1': number;
  X: number;
  '2': number;
}

export interface BookmakerOdd {
  b: string;
  o: number;
  sus?: boolean;
}

export interface RecentFixtureStat {
  date: string;
  opp: string;
  score: string;
  res: 'W' | 'D' | 'L';
  home: boolean;
}

export interface TeamGoalStats {
  gfAvg: number;
  gaAvg: number;
  venueGfAvg: number;
  venueGaAvg: number;
  csPct: number;
  bttsPct: number;
  n: number;
}

export interface H2HFixtureStat {
  date: string;
  home: string;
  away: string;
  score: string;
  matchday?: number;
}

export interface MarketSpreadItem {
  high: number;
  avg: number;
  low: number;
  count: number;
}

export interface EspnTeamMetrics {
  shots: number;
  onTarget: number;
  poss: number;
  corners: number;
  games: number;
}

export interface MatchStats {
  matchday?: number;
  homeRank?: number;
  homePts?: number;
  homePlayed?: number;
  homeGd?: number;
  awayRank?: number;
  awayPts?: number;
  awayPlayed?: number;
  awayGd?: number;
  homeGoals?: TeamGoalStats;
  awayGoals?: TeamGoalStats;
  recentHome?: RecentFixtureStat[];
  recentAway?: RecentFixtureStat[];
  h2h?: H2HFixtureStat[];
  avgVigPct?: number;
  spread?: Partial<Record<'1' | 'X' | '2' | '1X' | 'X2', MarketSpreadItem>>;
  espn?: {
    home?: EspnTeamMetrics;
    away?: EspnTeamMetrics;
  };
}

export interface MatchData {
  id: string;
  fd?: number;
  lc?: string;
  lg: string;
  home: string;
  away: string;
  t: string;
  h: string;
  hs: string;
  a: string;
  as: string;
  o: MatchOdds;
  gh: number;
  ga: number;
  pm?: MarketProbs;
  books?: Partial<Record<MarketKey, BookmakerOdd[]>>;
  oddsAt?: string;
  stats?: MatchStats;
}

export interface CalcResult {
  k: MarketKey;
  o: number;
  p: number;
  pb: number;
  edge: number;
  ev: number;
  sc: number;
  why: string[];
  tags: SignalTag[];
  ok: boolean;
  R: number;
  ppgOwn: number;
  ppgSpec: number;
  ppgOpp: number;
  ppgOppSpec: number;
}

export interface DailyPick {
  m: MatchData;
  c: CalcResult;
  v: number; // adjusted EV: (0.4*c.p + 0.6*fair)*c.o - 1
  pm: number; // fair market probability
}

export interface BetRecord {
  id: string;
  mid: string;
  fd?: number;
  lc?: string;
  name: string;
  lg?: string;
  k: MarketKey;
  odds: number;
  R: number;
  ur: number;
  tags: SignalTag[];
  res: BetResult;
  score?: string;
  at: string;
  month?: string;
  settledMonth?: string;
  closing?: number | null;
  trackedOnly?: boolean;
  oddsType?: 'bookmaker' | 'fair';
  missReasons?: string[];
  bk?: string;
  // Calibration fields
  p: number;
  pm: number;
  evModel: number;
  evAdj: number;
  edge: number;
  sc: number;
  modelVersion: string;
}

export interface MonthBucket {
  startEur: number;
  unitEur: number;
  opened: string;
}

export interface ScanSummary {
  mode?: string;
  scannedAt?: string;
  lastSettleAt?: string;
  windowHours?: number;
  leaguesScanned?: number;
  leagueCodes?: string[];
  leaguesWithFixtures?: number;
  fixtures24h?: number;
  oddsEvents?: number;
  matchedRaw?: number;
  transferred?: number;
  qualified?: number;
  noMatch?: number;
  noBooks?: number;
  shortForm?: number;
  settledNow?: number;
}

export interface UpdateLogCandidate {
  id: string;
  fd?: number;
  lg: string;
  home: string;
  away: string;
  t?: string;
  k: MarketKey;
  odds: number;
  sc: number;
  ok: boolean;
  evAdj?: number;
}

export interface UpdateLogResult {
  id: string;
  fd?: number;
  home: string;
  away?: string;
  lg?: string;
  k?: MarketKey;
  score?: string;
  result: BetResult;
  r?: number;
  trackedOnly?: boolean;
}

export interface UpdateLogEntry {
  at: string;
  mode: 'morning' | 'settle';
  leaguesScanned?: number;
  fixtures24h?: number;
  oddsEvents?: number;
  candidatesCount: number;
  qualifiedCount: number;
  openCount: number;
  settledCount: number;
  wonCount: number;
  lostCount: number;
  voidCount?: number;
  noMatch?: number;
  noBooks?: number;
  shortForm?: number;
  candidates?: UpdateLogCandidate[];
  results?: UpdateLogResult[];
}

export interface EdgeState {
  start: number;
  unit: number; // % of bankroll for 1R (default 1)
  maxPicks: number;
  maxCandidates?: number;
  oddsSource?: string;
  bets: BetRecord[]; // Personal user wallet bets (empty for new players)
  modelBets: BetRecord[]; // Public Edge 1X2 automated system track record
  matches: MatchData[];
  months: Record<string, MonthBucket>;
  updated?: string;
  scanSummary?: ScanSummary;
  updateLog?: UpdateLogEntry[];
}

export function emptyLiveState(): EdgeState {
  const mk = monthKey();
  return {
    start: 1000,
    unit: 1,
    maxPicks: 5,
    maxCandidates: 10,
    oddsSource: 'EU/UK Bookmakers',
    matches: [],
    bets: [],
    modelBets: [],
    months: {
      [mk]: {
        startEur: 1000,
        unitEur: 10,
        opened: new Date().toISOString(),
      },
    },
  };
}

export interface ScannerFilters {
  m: 'Vsi' | MarketKey;
  min: number;
  tag: 'Vsi' | SignalTag;
  q: boolean;
  sc: number;
  search: string;
}

export const num = (v: unknown): number => {
  const parsed = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

export const round2 = (x: number): number => Math.round(x * 100) / 100;

export const monthKey = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const localDate = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Exact Edge 1X2 core model functions
export const ppg = (s: string): number =>
  [...s].reduce((t, c) => t + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0) / (s.length || 1);

export const wins = (s: string): number =>
  [...s].filter((c) => c === 'W').length / (s.length || 1);

export function odds(m: MatchData, k: MarketKey): number {
  const o = m.o;
  if (num(o[k]) > 0) return num(o[k]);
  const a = num(o[k === '1X' ? '1' : '2']);
  const x = num(o.X);
  return (k === '1X' || k === 'X2') && a > 0 && x > 0 ? +(1 / (1 / a + 1 / x)).toFixed(2) : 0;
}

export function calc(m: MatchData, k: MarketKey, lang: Lang = 'sl'): CalcResult {
  const home = k === '1' || k === '1X';
  const dc = k.length === 2;
  const o = odds(m, k);
  const g = home ? m.h : m.a;
  const sp = home ? m.hs : m.as;
  const og = home ? m.a : m.h;
  const os = home ? m.as : m.hs;

  const ppgOwn = ppg(g);
  const ppgSpec = ppg(sp);
  const ppgOpp = ppg(og);
  const ppgOppSpec = ppg(os);

  const diff = 0.4 * ppgOwn / 3 + 0.6 * ppgSpec / 3 - 0.4 * ppgOpp / 3 - 0.6 * ppgOppSpec / 3;
  const p = Math.min(0.78, Math.max(0.25, dc ? 0.6 + 0.3 * diff : 0.36 + 0.35 * diff));
  const pb = o ? 1 / o : 0;
  const edge = (p - pb) * 100;
  const ev = (p * o - 1) * 100;

  const sc = Math.round(
    (ppgOwn / 3) * 20 +
      (g.slice(0, 3).includes('L') ? 0 : 5) +
      (num(home ? m.gh : m.ga) > 0 ? 5 : 0) +
      (ppgSpec / 3) * 25 +
      (ppgSpec - ppgOppSpec >= 0.4 ? 10 : 0) +
      (ppgOpp <= 1 ? 12 : 0) +
      (ppgOppSpec < 1.2 ? 8 : 0) +
      (ev >= 15 ? 15 : ev >= 10 ? 11 : ev >= 5 ? 7 : ev > 0 ? 4 : 0)
  );

  const why: string[] = [];
  if (o < 2) why.push(lang === 'sl' ? 'kvota pod 2.00' : 'odds below 2.00');
  if (Math.max(ppgOwn, ppgSpec) < 1.83) why.push(lang === 'sl' ? 'PPG pod 1.83' : 'PPG below 1.83');
  if ([...g.slice(0, 5)].filter((c) => c === 'L').length > 1)
    why.push(lang === 'sl' ? 'več kot 1 poraz v zadnjih 5' : 'more than 1 loss in last 5');
  if (edge < 3) why.push(lang === 'sl' ? 'rob pod +3 %' : 'edge below +3%');
  if (sc < 68) why.push(lang === 'sl' ? 'score pod 68' : 'score below 68');

  const tags: SignalTag[] = [];
  if (!home && o >= 2 && (wins(sp) >= 0.65 || ppgSpec >= 2.1)) tags.push('AWAY_DOMINANCE');
  if (k === '1' && o >= 2 && (wins(sp) >= 0.7 || ppgSpec >= 2.2)) tags.push('HOME_FORTRESS');
  if (dc && o >= 2 && !g.includes('L')) tags.push('UNBEATEN_VALUE');
  if (!og.slice(0, 4).includes('W')) tags.push('OPPONENT_SLUMP');

  const ok = !why.length;
  // Fiksni vložek: vsaka kvalificirana stava je 1R (od v2.12.0). Score ne vpliva več na vložek.
  const R = ok ? 1 : 0;

  return {
    k,
    o,
    p,
    pb,
    edge,
    ev,
    sc,
    why,
    tags,
    ok,
    R: Math.round(R * 100) / 100,
    ppgOwn,
    ppgSpec,
    ppgOpp,
    ppgOppSpec,
  };
}

/** Barva verjetnosti modela: ≥ 55 % zelena, 45–55 % jantarna, pod 45 % siva. */
export function probColor(p: number): string {
  return p >= 0.55 ? '#3CCB7F' : p >= 0.45 ? 'var(--amber)' : 'var(--soft)';
}

export function fair(m: MatchData, k: MarketKey): number {
  let p = m.pm;
  if (!p) {
    const i = (['1', 'X', '2'] as const).map((x) => (num(m.o[x]) ? 1 / num(m.o[x]) : 0));
    const t = i[0] + i[1] + i[2];
    if (!i.every(Boolean) || t <= 0) return 0;
    p = { '1': i[0] / t, X: i[1] / t, '2': i[2] / t };
  }
  return k === '1X' ? p['1'] + p.X : k === 'X2' ? p['2'] + p.X : p[k];
}

export function pick(ms: MatchData[], max = 5, lang: Lang = 'sl'): DailyPick[] {
  return ms
    .map((m) =>
      MK.map((k) => {
        const c = calc(m, k, lang);
        const f = fair(m, k);
        const v = (0.4 * c.p + 0.6 * f) * c.o - 1;
        return c.ok && f > 0 && v >= 0.02 ? { m, c, v, pm: f } : null;
      })
        .filter((x): x is DailyPick => x !== null)
        .sort((a, b) => b.v - a.v)[0]
    )
    .filter((x): x is DailyPick => Boolean(x))
    .sort((a, b) => b.v - a.v)
    .slice(0, max);
}

/** User's own bet (played or tracked) on this fixture, if any. */
export function userBetFor(bets: BetRecord[], m: MatchData): BetRecord | undefined {
  return bets.find((b) => b.mid === m.id || (b.fd != null && m.fd != null && b.fd === m.fd));
}

/** Kick-off is still ahead (can still be played). */
export function notStarted(m: MatchData, now = Date.now()): boolean {
  const t = Date.parse(m.t);
  return !Number.isFinite(t) || t > now;
}

/** Qualified picks still left to play today: not handled by the user and not yet kicked off. */
export function picksToPlay(state: EdgeState, lang: Lang = 'sl'): DailyPick[] {
  return pick(state.matches, state.maxPicks || 5, lang).filter(
    (p) => !userBetFor(state.bets, p.m) && notStarted(p.m)
  );
}

/** Matches the user has not yet played or tracked. */
export function openMatches(state: EdgeState): MatchData[] {
  return state.matches.filter((m) => !userBetFor(state.bets, m));
}

export function calcWithCustomOdds(m: MatchData, k: MarketKey, customOdd: number, lang: Lang = 'sl'): CalcResult {
  const clone: MatchData = {
    ...m,
    o: {
      ...m.o,
      [k]: customOdd,
    },
  };
  return calc(clone, k, lang);
}

export function requiredOdds(modelP: number): number {
  const minEdgeP = Math.max(0.05, modelP - 0.03);
  const raw = Math.ceil((1 / minEdgeP) * 100) / 100;
  return Math.max(2.0, raw);
}

// Odds formatters
const FRAC_D = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 20, 25, 40, 50, 100];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export function formatOdds(x: number | null | undefined, fmt: OddsFormat = 'dec'): string {
  if (x == null || Number.isNaN(x) || x <= 1) return '—';
  const d = Number(x);
  if (fmt === 'frac') {
    let best: [number, number, number] = [1, 1, 9];
    for (const q of FRAC_D) {
      const n = Math.round((d - 1) * q);
      const e = Math.abs(d - 1 - n / q);
      if (n > 0 && e < best[2] - 1e-9) best = [n, q, e];
    }
    const g = gcd(best[0], best[1]);
    return `${best[0] / g}/${best[1] / g}`;
  }
  if (fmt === 'us') {
    return d >= 2 ? '+' + Math.round((d - 1) * 100) : String(-Math.round(100 / (d - 1)));
  }
  return d.toFixed(2);
}

export function parseOddsInput(v: unknown): number {
  const s = String(v ?? '').trim().replace(',', '.');
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/))) {
    return +m[2] ? 1 + +m[1] / +m[2] : NaN;
  }
  if ((m = s.match(/^([+-])(\d+(?:\.\d+)?)$/)) && +m[2] >= 100) {
    return m[1] === '+' ? 1 + +m[2] / 100 : 1 + 100 / +m[2];
  }
  return parseFloat(s);
}

// Bankroll & Stats
export function ensureMonthBucket(state: EdgeState): EdgeState {
  const mk = monthKey();
  if (state.months[mk]) return state;
  const bal = computeBankroll(state);
  return {
    ...state,
    months: {
      ...state.months,
      [mk]: {
        startEur: round2(bal),
        unitEur: round2(bal * (state.unit / 100)),
        opened: new Date().toISOString(),
      },
    },
  };
}

export function computeBankroll(state: EdgeState): number {
  const pnlEur = state.bets
    .filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost'))
    .reduce((acc, b) => {
      const u = b.res === 'won' ? b.R * (b.odds - 1) : -b.R;
      return acc + u * b.ur;
    }, 0);
  return round2(state.start + pnlEur);
}

export interface PortfolioStats {
  pr: number;
  pe: number;
  bank: number;
  unitEur: number;
  roi: number;
  wr: number;
  od: number;
  n: number;
  settledCount: number;
  wins: number;
  losses: number;
  pendingCount: number;
  avgClv: number | null;
  cumR: number[];
  trackedCount: number;
  trackedSettled: number;
  trackedWins: number;
  trackedR: number;
}

export function computeStats(state: EdgeState, onlyPlayed = true): PortfolioStats {
  let pr = 0;
  let pe = 0;
  let st = 0;
  let w = 0;
  let l = 0;
  let od = 0;
  let n = 0;
  let pendingCount = 0;
  const clvs: number[] = [];
  const cumR: number[] = [0];

  let trackedCount = 0;
  let trackedSettled = 0;
  let trackedWins = 0;
  let trackedR = 0;

  const chrono = [...state.bets].reverse();
  for (const b of chrono) {
    if (b.trackedOnly) {
      trackedCount++;
      if (b.res === 'won' || b.res === 'lost') {
        trackedSettled++;
        if (b.res === 'won') trackedWins++;
        trackedR += b.res === 'won' ? b.R * (b.odds - 1) : -b.R;
      }
      if (onlyPlayed) continue;
    }
    if (b.res === 'void') continue;
    n++;
    od += b.odds;
    if (b.closing && b.closing > 1) {
      clvs.push(b.odds / b.closing - 1);
    }
    if (b.res === 'pending') {
      pendingCount++;
      continue;
    }
    const u = b.res === 'won' ? b.R * (b.odds - 1) : -b.R;
    if (b.res === 'won') w++;
    else l++;
    pr += u;
    pe += u * b.ur;
    st += b.R * b.ur;
    cumR.push(round2(cumR[cumR.length - 1] + u));
  }

  const bank = round2(state.start + pe);
  const mk = monthKey();
  const unitEur = state.months[mk]?.unitEur ?? round2(bank * (state.unit / 100));

  return {
    pr: round2(pr),
    pe: round2(pe),
    bank,
    unitEur,
    roi: st ? (pe / st) * 100 : 0,
    wr: w + l ? (w / (w + l)) * 100 : 0,
    od: n ? od / n : 0,
    n,
    settledCount: w + l,
    wins: w,
    losses: l,
    pendingCount,
    avgClv: clvs.length ? (clvs.reduce((a, b) => a + b, 0) / clvs.length) * 100 : null,
    cumR,
    trackedCount,
    trackedSettled,
    trackedWins,
    trackedR: round2(trackedR),
  };
}

export function computeModelStats(state: EdgeState, onlyPlayed = true): PortfolioStats {
  const modelList = Array.isArray(state.modelBets) ? state.modelBets : [];
  return computeStats({ ...state, bets: modelList }, onlyPlayed);
}

export function buildBetRecord(
  m: MatchData,
  k: MarketKey,
  customOdds: number,
  unitEur: number,
  trackedOnly = false,
  bk?: string
): BetRecord {
  const c = calcWithCustomOdds(m, k, customOdds);
  const pm = fair(m, k) || c.pb;
  const evAdj = (0.4 * c.p + 0.6 * pm) * c.o - 1;
  const now = new Date().toISOString();
  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mid: m.id,
    fd: m.fd,
    ...(m.lc ? { lc: m.lc } : {}),
    name: `${m.home} : ${m.away}`,
    lg: m.lg,
    k,
    odds: round2(customOdds),
    R: c.R > 0 ? c.R : 1.0,
    ur: round2(unitEur),
    tags: c.tags,
    res: 'pending',
    at: now,
    month: monthKey(),
    closing: null,
    trackedOnly,
    ...(bk ? { bk } : {}),
    p: +c.p.toFixed(4),
    pm: +pm.toFixed(4),
    evModel: +c.ev.toFixed(2),
    evAdj: +evAdj.toFixed(4),
    edge: +c.edge.toFixed(2),
    sc: c.sc,
    modelVersion: MODEL_VERSION,
  };
}

// Calibration & Band Stats
export interface BandStat {
  label: string;
  n: number;
  wins: number;
  losses: number;
  hit: number;
  need: number;
  R: number;
  avgModelP?: number;
}

export function computeOddsBands(bets: BetRecord[]): BandStat[] {
  const ranges: [number, number, string][] = [
    [2.0, 2.25, '2.00 – 2.24'],
    [2.25, 2.55, '2.25 – 2.54'],
    [2.55, 3.0, '2.55 – 2.99'],
    [3.0, 4.0, '3.00 – 3.99'],
    [4.0, Infinity, '4.00+'],
  ];
  const settled = bets.filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost'));
  return ranges
    .map(([a, b, label]) => {
      const items = settled.filter((x) => x.odds >= a - 1e-9 && x.odds < b - 1e-9);
      if (!items.length) return null;
      const wins = items.filter((x) => x.res === 'won').length;
      const avgO = items.reduce((s, x) => s + x.odds, 0) / items.length;
      const R = items.reduce((s, x) => s + (x.res === 'won' ? x.R * (x.odds - 1) : -x.R), 0);
      return {
        label,
        n: items.length,
        wins,
        losses: items.length - wins,
        hit: (wins / items.length) * 100,
        need: (1 / avgO) * 100,
        R: round2(R),
      };
    })
    .filter((x): x is BandStat => x !== null);
}

export function computeScoreBands(bets: BetRecord[]): BandStat[] {
  const ranges: [number, number, string][] = [
    [68, 77, '68 – 76'],
    [77, 86, '77 – 85'],
    [86, 101, '86 – 100'],
  ];
  const settled = bets.filter((b) => !b.trackedOnly && (b.res === 'won' || b.res === 'lost') && b.sc > 0);
  return ranges
    .map(([a, b, label]): BandStat | null => {
      const items = settled.filter((x) => x.sc >= a && x.sc < b);
      if (!items.length) return null;
      const wins = items.filter((x) => x.res === 'won').length;
      const avgP = items.reduce((s, x) => s + (x.p || 0), 0) / items.length;
      const avgO = items.reduce((s, x) => s + x.odds, 0) / items.length;
      const R = items.reduce((s, x) => s + (x.res === 'won' ? x.R * (x.odds - 1) : -x.R), 0);
      return {
        label,
        n: items.length,
        wins,
        losses: items.length - wins,
        hit: (wins / items.length) * 100,
        need: (1 / avgO) * 100,
        R: round2(R),
        avgModelP: avgP * 100,
      };
    })
    .filter((x): x is BandStat => x !== null);
}

// Growth simulator for Calculator
export interface SimParams {
  bank: number;
  n: number;
  win: number;
  odds: number;
  months: number;
}

export function simulateGrowth({ bank: B, n, win, odds: k, months }: SimParams) {
  const p = win / 100;
  const ev = p * (k - 1) - (1 - p);
  const r = 0.01 * n * ev;
  const comp: number[] = [B];
  const fixed: number[] = [B];
  for (let m = 1; m <= months; m++) {
    comp.push(Math.max(0, comp[m - 1] * (1 + r)));
    fixed.push(Math.max(0, B * (1 + m * r)));
  }
  return { p, ev, r, comp, fixed, be: 1 / k };
}

const DEMO_BOOKS = [
  'Pinnacle',
  'Bet365',
  'Unibet',
  'Betsson',
  'Marathonbet',
  'Betfair',
  '1xBet',
  'Betclic',
  'Coolbet',
  'Bwin',
  'Tipico',
  'William Hill',
];

function buildDemoBooks(m: MatchData, idx: number): Partial<Record<MarketKey, BookmakerOdd[]>> {
  const offsets = [0, 0.02, 0.04, 0.06, 0.09, 0.12, 0.15, 0.18, 0.22, 0.26];
  const res: Partial<Record<MarketKey, BookmakerOdd[]>> = {};
  MK.forEach((mk, mkIdx) => {
    const base = odds(m, mk);
    if (!base || base <= 1) return;
    const shift = (idx * 3 + mkIdx * 2) % DEMO_BOOKS.length;
    const rows: BookmakerOdd[] = [];
    for (let j = 0; j < 10; j++) {
      const name = DEMO_BOOKS[(shift + j) % DEMO_BOOKS.length];
      const val = Math.max(1.04, round2(base - offsets[j]));
      rows.push({ b: name, o: val });
    }
    res[mk] = rows.sort((a, b) => b.o - a.o);
  });
  return res;
}

// Seeded Demo Matches & Settled Calibration History
export function seedDemoMatches(): MatchData[] {
  const raw: [string, string, string, [string, string, string, string], [number, number, number, string | number, string | number], number, number][] = [
    ['Prva liga', 'Jezero', 'Sokol', ['LDWLLD', 'DLWLDL', 'DWDWWD', 'WDWDDW'], [1.62, 3.6, 4.9, '', 2.05], -4, 6],
    ['Premier liga', 'Northbridge', 'Harbour City', ['LWLDLL', 'WLDLLD', 'WWDWLW', 'WWWDWL'], [2.75, 3.3, 2.4, '', ''], -5, 8],
    ['La Liga', 'Río Alto', 'Monteverde', ['WWDWWL', 'WWWDWW', 'LDLLWD', 'LLDLDL'], [2.15, 3.3, 3.4, '', ''], 9, -6],
    ['Serie A', 'Porto Lume', 'Valdoro', ['DLLDWL', 'LDLWDL', 'WDWWDW', 'WWDWWL'], [2.9, 3.2, 2.55, '', ''], -3, 7],
    ['Bundesliga', 'Eisenfeld', 'Waldhof', ['LLDWLL', 'LDLLWD', 'WDDWWL', 'DWWDLW'], [2.5, 3.4, 2.6, '', ''], -7, 4],
    ['Ligue 1', 'Saint-Clair', 'Beaumont', ['WWWWDW', 'WWWWWD', 'LDWLDL', 'LLDLWL'], [1.45, 4.5, 6.5, '', ''], 12, -4],
    ['Eredivisie', 'Veldhaven', 'Oosterpoort', ['WLDWLD', 'WDLWLD', 'DWLDWL', 'LWDLDW'], [2.3, 3.4, 2.9, '', ''], 1, 0],
    ['2. SNL', 'Gorica Vas', 'Dolina', ['DWLLDL', 'WLLDLD', 'WDWWDL', 'DWDWLD'], [2.35, 3.1, 2.85, '', ''], -5, 3],
  ];

  const snapshotIso = new Date().toISOString();
  return raw.map((x, i) => {
    const d = new Date(Date.now() + (i < 4 ? 0 : 1) * 864e5);
    d.setHours(15 + (i % 4) * 2, i % 2 === 0 ? 0 : 30, 0, 0);
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const match: MatchData = {
      id: `s${i}`,
      lg: x[0],
      home: x[1],
      away: x[2],
      t: localIso,
      h: x[3][0],
      hs: x[3][1],
      a: x[3][2],
      as: x[3][3],
      o: {
        '1': x[4][0],
        X: x[4][1],
        '2': x[4][2],
        '1X': x[4][3] || '',
        X2: x[4][4] || '',
      },
      gh: x[5],
      ga: x[6],
      oddsAt: snapshotIso,
    };
    match.books = buildDemoBooks(match, i);
    return match;
  });
}

export function seedDemoBets(): BetRecord[] {
  const mk = monthKey();
  const prevMk = monthKey(new Date(Date.now() - 32 * 864e5));
  const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
  const samples: Omit<BetRecord, 'id'>[] = [
    { mid: 'd1', name: 'Bochum : Stuttgart', lg: 'Bundesliga', k: '2', odds: 2.15, R: 1.00, ur: 10, bk: 'Pinnacle', oddsType: 'bookmaker', score: '1–3', tags: ['AWAY_DOMINANCE', 'OPPONENT_SLUMP'], res: 'won', at: ago(1), month: mk, settledMonth: mk, closing: 2.02, p: 0.548, pm: 0.449, evModel: 17.8, evAdj: 0.052, edge: 8.3, sc: 82, modelVersion: MODEL_VERSION },
    { mid: 'd2', name: 'Getafe : Athletic Bilbao', lg: 'La Liga', k: 'X2', odds: 2.05, R: 1.00, ur: 10, bk: 'Unibet', oddsType: 'bookmaker', score: '1–1', tags: ['UNBEATEN_VALUE'], res: 'won', at: ago(2), month: mk, settledMonth: mk, closing: 1.98, p: 0.571, pm: 0.478, evModel: 17.1, evAdj: 0.056, edge: 8.3, sc: 74, modelVersion: MODEL_VERSION },
    { mid: 'd3', name: 'Empoli : Atalanta', lg: 'Serie A', k: '2', odds: 2.28, R: 1.00, ur: 10, bk: 'Bet365', oddsType: 'bookmaker', score: '2–1', tags: ['AWAY_DOMINANCE', 'OPPONENT_SLUMP'], res: 'lost', at: ago(4), month: mk, settledMonth: mk, closing: 2.22, p: 0.522, pm: 0.425, evModel: 19.0, evAdj: 0.058, edge: 8.3, sc: 88, modelVersion: MODEL_VERSION },
    { mid: 'd4', name: 'Brentford : Newcastle', lg: 'Premier League', k: '1', odds: 2.65, R: 1.00, ur: 10, bk: 'Betsson', oddsType: 'bookmaker', score: '2–0', tags: ['HOME_FORTRESS'], res: 'won', at: ago(6), month: mk, settledMonth: mk, closing: 2.52, p: 0.451, pm: 0.365, evModel: 19.5, evAdj: 0.058, edge: 7.4, sc: 79, modelVersion: MODEL_VERSION },
    { mid: 'd5', name: 'Nantes : Lille', lg: 'Ligue 1', k: '2', odds: 2.35, R: 1.00, ur: 10, bk: 'Marathonbet', oddsType: 'bookmaker', score: '1–0', tags: ['AWAY_DOMINANCE'], res: 'lost', at: ago(9), month: mk, settledMonth: mk, closing: 2.40, p: 0.495, pm: 0.410, evModel: 16.3, evAdj: 0.043, edge: 6.9, sc: 80, modelVersion: MODEL_VERSION },
    { mid: 'd6', name: 'Wolves : Aston Villa', lg: 'Premier League', k: 'X2', odds: 2.12, R: 1.00, ur: 10, bk: 'Pinnacle', oddsType: 'bookmaker', score: '0–2', tags: ['UNBEATEN_VALUE', 'OPPONENT_SLUMP'], res: 'won', at: ago(13), month: prevMk, settledMonth: prevMk, closing: 2.04, p: 0.562, pm: 0.458, evModel: 19.1, evAdj: 0.059, edge: 9.0, sc: 72, modelVersion: MODEL_VERSION },
    { mid: 'd7', name: 'Arouca : Braga', lg: 'Primeira Liga', k: '2', odds: 2.08, R: 1.00, ur: 10, bk: 'Coolbet', oddsType: 'bookmaker', score: '1–2', tags: ['AWAY_DOMINANCE', 'OPPONENT_SLUMP'], res: 'won', at: ago(18), month: prevMk, settledMonth: prevMk, closing: 1.95, p: 0.558, pm: 0.465, evModel: 16.1, evAdj: 0.045, edge: 7.7, sc: 87, modelVersion: MODEL_VERSION },
    { mid: 'd8', name: 'Heerenveen : Twente', lg: 'Eredivisie', k: '1X', odds: 2.20, R: 1.00, ur: 10, bk: 'Betclic', oddsType: 'bookmaker', score: '0–1', tags: ['UNBEATEN_VALUE'], res: 'lost', at: ago(22), month: prevMk, settledMonth: prevMk, closing: 2.25, p: 0.514, pm: 0.435, evModel: 13.1, evAdj: 0.026, edge: 5.9, sc: 70, modelVersion: MODEL_VERSION },
    { mid: 'd9', name: 'Lecce : Bologna', lg: 'Serie A', k: '2', odds: 2.45, R: 1.00, ur: 10, bk: 'Betfair', oddsType: 'bookmaker', score: '0–2', tags: ['AWAY_DOMINANCE'], res: 'won', at: ago(25), month: prevMk, settledMonth: prevMk, closing: 2.38, p: 0.478, pm: 0.395, evModel: 17.1, evAdj: 0.049, edge: 7.0, sc: 77, modelVersion: MODEL_VERSION },
    { mid: 'd10', name: 'Plymouth : Sunderland', lg: 'Championship', k: '2', odds: 2.02, R: 1.00, ur: 10, bk: 'Bwin', oddsType: 'bookmaker', score: '1–2', tags: ['OPPONENT_SLUMP'], res: 'won', at: ago(3), month: mk, settledMonth: mk, closing: 1.96, trackedOnly: true, p: 0.531, pm: 0.475, evModel: 7.3, evAdj: 0.005, edge: 3.6, sc: 71, modelVersion: MODEL_VERSION },
  ];
  return samples.map((s, idx) => ({ ...s, id: `demo-b-${idx + 1}` }));
}

export function seedDemoState(): EdgeState {
  const mk = monthKey();
  const sampleBets = seedDemoBets();
  return {
    start: 1000,
    unit: 1,
    maxPicks: 5,
    maxCandidates: 10,
    oddsSource: 'EU/UK Bookmakers (demo)',
    matches: seedDemoMatches(),
    bets: [],
    modelBets: sampleBets,
    months: {
      [mk]: {
        startEur: 1000,
        unitEur: 10,
        opened: new Date().toISOString(),
      },
    },
    updated: new Date().toISOString(),
  };
}
