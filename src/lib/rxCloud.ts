import { BetRecord, computeBankroll, EdgeState, ensureMonthBucket, MatchData, MonthBucket, round2 } from './edgeEngine';

export const WALLET_KEY = 'edge1x2.wallet.v1';
export const UI_KEY = 'edge1x2.ui.v1';
export const GUIDE_SEEN_KEY = 'edge1x2.guide.seen';
export const CLOUD_RESTORE_EVENT = 'edge1x2:cloud-restore';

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
      bets: parsed.bets,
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
  if (!wallet) return ensureMonthBucket(feed);

  const customIds = new Set(wallet.customMatches.map((m) => m.id));
  const deletedMatchIds = new Set(wallet.deletedMatchIds || []);
  const deletedBetIds = new Set(wallet.deletedBetIds || []);

  const mergedMatches = [
    ...wallet.customMatches,
    ...feed.matches.filter((m) => !customIds.has(m.id) && !deletedMatchIds.has(m.id)),
  ];

  // Start from user's saved bets, and reflect automated settlements from feed if still pending locally
  const feedBetMap = new Map(feed.bets.map((b) => [b.id, b]));
  const userBetIds = new Set(wallet.bets.map((b) => b.id));
  const updatedUserBets = wallet.bets.map((b) => {
    const fb = feedBetMap.get(b.id);
    if (fb && b.res === 'pending' && fb.res !== 'pending') {
      return { ...b, res: fb.res, settledMonth: fb.settledMonth, closing: fb.closing ?? b.closing };
    }
    return b;
  });

  // Include newly published feed bets not yet seen or explicitly deleted
  const newFeedBets = feed.bets.filter((b) => !userBetIds.has(b.id) && !deletedBetIds.has(b.id));

  return ensureMonthBucket({
    ...feed,
    start: wallet.start,
    unit: wallet.unit,
    months: Object.keys(wallet.months).length ? wallet.months : feed.months,
    matches: mergedMatches,
    bets: [...updatedUserBets, ...newFeedBets],
  });
}

let cloudInitialized = false;

export function initRxCloud(): void {
  if (cloudInitialized || typeof window === 'undefined' || !window.RXCloud) return;
  cloudInitialized = true;

  window.RXCloud.init({
    app: 'edge1x2',
    keys: /^edge1x2\.(wallet\.v1|ui\.v1|guide\.seen)$/,
    mount: '#rxLogin',
    compact: true,
    size: 38,
    theme: () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark'),
    isEmpty: (snap) => {
      const w = safeJson<UserWallet>(snap[WALLET_KEY]);
      if (!w) return true;
      if (w.resetAt) return false;
      return !Array.isArray(w.bets);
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
