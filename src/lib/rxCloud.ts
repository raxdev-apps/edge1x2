import { BetRecord, computeBankroll, EdgeState, ensureMonthBucket, MatchData, MonthBucket, round2 } from './edgeEngine';

export const WALLET_KEY = 'edge1x2.wallet.v1';
export const UI_KEY = 'edge1x2.ui.v1';
export const GUIDE_SEEN_KEY = 'edge1x2.guide.seen';
export const CLOUD_RESTORE_EVENT = 'edge1x2:cloud-restore';
/** Tekme, pri katerih je igralec označil »Ni zahtevane kvote« (ni stava, ne šteje v statistiko; samo skrije kandidata). */
export const SKIP_KEY = 'edge1x2.skip.v1';

export function loadSkips(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(SKIP_KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function addSkip(matchId: string): Record<string, string> {
  const s = loadSkips();
  s[matchId] = new Date().toISOString();
  // starejše od 14 dni ni treba hraniti
  const cut = Date.now() - 14 * 864e5;
  for (const k of Object.keys(s)) if (Date.parse(s[k]) < cut) delete s[k];
  try {
    localStorage.setItem(SKIP_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
  return s;
}

export interface UserWallet {
  v: 1;
  start: number;
  unit: number;
  months: Record<string, MonthBucket>;
  bets: BetRecord[];
  customMatches: MatchData[];
  deletedMatchIds?: string[];
  deletedBetIds?: string[];
  resetAt?: string;
}

export interface RxUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
}

export interface RxCloudStatus {
  state: 'idle' | 'saving' | 'saved' | 'offline';
  at: number;
}

interface RxCloudInitOptions {
  app: string;
  keys: RegExp | string[];
  mount?: string;
  compact?: boolean;
  size?: number;
  theme?: () => 'dark' | 'light';
  isEmpty?: (snap: Record<string, string>) => boolean;
  describe?: (snap: Record<string, string>) => string;
  onRestore?: (full: Record<string, string>) => void;
}

interface RxCloudApi {
  init: (opts: RxCloudInitOptions) => Promise<RxUser | null>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  sync: () => Promise<void>;
  user: () => RxUser | null;
  status: () => RxCloudStatus;
  onChange: (cb: () => void) => void;
  mount: (target?: string | HTMLElement | HTMLElement[]) => void;
}

declare global {
  interface Window {
    RXCloud?: RxCloudApi;
  }
}

function safeJson<T>(raw: string | undefined | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadUserWallet(): UserWallet | null {
  try {
    const parsed = safeJson<UserWallet>(localStorage.getItem(WALLET_KEY));
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.bets)) return null;
    return {
      v: 1,
      start: Number(parsed.start) || 1000,
      unit: Number(parsed.unit) || 1,
      months: parsed.months && typeof parsed.months === 'object' ? parsed.months : {},
      // od v2.12.0: vsaka odigrana stava je 1R (tudi stare, prej 0.75–1.50 R) – statistika je enotna od začetka
      // od v2.16.0 ni spremljanja: stare spremljane stave igralca se odstranijo, odigrane so vedno 1R
      bets: parsed.bets.filter((b) => b && !b.trackedOnly).map((b) => (b.R !== 1 ? { ...b, R: 1 } : b)),
      customMatches: Array.isArray(parsed.customMatches) ? parsed.customMatches : [],
      deletedMatchIds: Array.isArray(parsed.deletedMatchIds) ? parsed.deletedMatchIds : undefined,
      deletedBetIds: Array.isArray(parsed.deletedBetIds) ? parsed.deletedBetIds : undefined,
      resetAt: typeof parsed.resetAt === 'string' ? parsed.resetAt : undefined,
    };
  } catch {
    return null;
  }
}

export function saveUserWallet(wallet: UserWallet): void {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify(wallet));
  } catch {
    // ignore storage quota errors
  }
}

export function extractWalletFromState(
  next: EdgeState,
  prevWallet: UserWallet | null,
  extra?: { deletedMatchId?: string; deletedBetId?: string; resetAt?: string }
): UserWallet {
  const customMatches = next.matches.filter((m) => m.id.startsWith('m-'));
  const deletedMatchIds = Array.from(
    new Set([...(prevWallet?.deletedMatchIds || []), ...(extra?.deletedMatchId ? [extra.deletedMatchId] : [])])
  );
  const deletedBetIds = Array.from(
    new Set([...(prevWallet?.deletedBetIds || []), ...(extra?.deletedBetId ? [extra.deletedBetId] : [])])
  );
  return {
    v: 1,
    start: next.start,
    unit: next.unit,
    months: next.months || {},
    bets: next.bets,
    customMatches,
    deletedMatchIds: deletedMatchIds.length ? deletedMatchIds : undefined,
    deletedBetIds: deletedBetIds.length ? deletedBetIds : undefined,
    resetAt: extra?.resetAt ?? prevWallet?.resetAt,
  };
}

export function mergeFeedWithWallet(feed: EdgeState, wallet: UserWallet | null): EdgeState {
  const publicModelBets = Array.isArray(feed.modelBets) ? feed.modelBets : [];

  // New player: starts with a clean, empty personal wallet & journal (bets: [])
  if (!wallet) {
    return ensureMonthBucket({
      ...feed,
      start: 1000,
      unit: 1,
      bets: [],
      modelBets: publicModelBets,
      months: {},
    });
  }

  const customIds = new Set(wallet.customMatches.map((m) => m.id));
  const deletedMatchIds = new Set(wallet.deletedMatchIds || []);

  const mergedMatches = [
    ...wallet.customMatches,
    ...feed.matches.filter((m) => !customIds.has(m.id) && !deletedMatchIds.has(m.id)),
  ];

  // Auto-settle any pending personal bet whose fixture (fd) + market (k) has finished in feed.modelBets
  const settledByFd = new Map<string, BetRecord>();
  const settledById = new Map<string, BetRecord>();
  for (const mb of publicModelBets) {
    settledById.set(mb.id, mb);
    if (mb.fd != null && mb.res !== 'pending') {
      settledByFd.set(`${mb.fd}:${mb.k}`, mb);
    }
  }

  const updatedUserBets = wallet.bets.map((b) => {
    if (b.res !== 'pending') return b;
    const matchById = settledById.get(b.id);
    const matchByFd = b.fd != null ? settledByFd.get(`${b.fd}:${b.k}`) : undefined;
    const settled = matchById && matchById.res !== 'pending' ? matchById : matchByFd;
    if (settled && settled.res !== 'pending') {
      return {
        ...b,
        res: settled.res,
        score: settled.score ?? b.score,
        settledMonth: settled.settledMonth || new Date().toISOString().slice(0, 7),
        closing: settled.closing ?? b.closing,
      };
    }
    return b;
  });

  return ensureMonthBucket({
    ...feed,
    start: wallet.start,
    unit: wallet.unit,
    months: Object.keys(wallet.months).length ? wallet.months : {},
    matches: mergedMatches,
    bets: updatedUserBets,
    modelBets: publicModelBets,
  });
}

let cloudInitialized = false;

export function initRxCloud(): void {
  if (cloudInitialized || typeof window === 'undefined' || !window.RXCloud) return;
  cloudInitialized = true;

  window.RXCloud.init({
    app: 'edge1x2',
    keys: /^edge1x2\.(wallet\.v1|ui\.v1|guide\.seen|skip\.v1)$/,
    mount: '#rxLogin',
    compact: true,
    size: 38,
    theme: () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark'),
    isEmpty: (snap) => {
      const w = safeJson<UserWallet>(snap[WALLET_KEY]);
      if (!w) return true;
      if (w.resetAt) return false;
      return (!Array.isArray(w.bets) || w.bets.length === 0) && (!Array.isArray(w.customMatches) || w.customMatches.length === 0) && w.start === 1000 && w.unit === 1;
    },
    describe: (snap) => {
      const w = safeJson<UserWallet>(snap[WALLET_KEY]);
      if (!w) return '';
      const sl = document.documentElement.lang !== 'en';
      const fakeState: EdgeState = {
        start: Number(w.start) || 1000,
        unit: Number(w.unit) || 1,
        maxPicks: 5,
        matches: w.customMatches || [],
        bets: w.bets || [],
        modelBets: [],
        months: w.months || {},
      };
      const bal = round2(computeBankroll(fakeState));
      const played = (w.bets || []).filter((b) => !b.trackedOnly).length;
      const tracked = (w.bets || []).filter((b) => b.trackedOnly).length;
      const parts: string[] = [
        `${sl ? 'Denarnica ' : 'Wallet '}${bal.toLocaleString(sl ? 'sl-SI' : 'en-GB', {
          style: 'currency',
          currency: 'EUR',
        })}`,
      ];
      if (played) parts.push(`${played} ${sl ? 'igranih' : 'played'}`);
      if (tracked) parts.push(`${tracked} ${sl ? 'spremljanih' : 'tracked'}`);
      return parts.join(' · ');
    },
    onRestore: (full) => {
      window.dispatchEvent(new CustomEvent(CLOUD_RESTORE_EVENT, { detail: full }));
    },
  });
}

export function mountRxCloud(target?: string | HTMLElement): void {
  if (typeof window === 'undefined' || !window.RXCloud) return;
  try {
    window.RXCloud.mount(target);
  } catch {
    // ignore mount errors
  }
}

export function getRxUser(): RxUser | null {
  if (typeof window === 'undefined' || !window.RXCloud) return null;
  try {
    return window.RXCloud.user();
  } catch {
    return null;
  }
}

const rxSubscribers = new Set<() => void>();
let bridgeAttached = false;

export function onRxChange(cb: () => void): () => void {
  rxSubscribers.add(cb);
  if (!bridgeAttached && typeof window !== 'undefined' && window.RXCloud) {
    bridgeAttached = true;
    window.RXCloud.onChange(() => {
      rxSubscribers.forEach((fn) => {
        try {
          fn();
        } catch {
          // ignore listener error
        }
      });
    });
  }
  return () => {
    rxSubscribers.delete(cb);
  };
}
