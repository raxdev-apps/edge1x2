import { Lang, MarketKey, SignalTag } from './edgeEngine';

export const MARKET_LABELS: Record<Lang, Record<MarketKey, string>> = {
  sl: {
    '1': 'Zmaga domačih (1)',
    '2': 'Zmaga gostov (2)',
    '1X': 'Domači ne izgubijo (1X)',
    X2: 'Gostje ne izgubijo (X2)',
  },
  en: {
    '1': 'Home Win (1)',
    '2': 'Away Win (2)',
    '1X': 'Home or Draw (1X)',
    X2: 'Away or Draw (X2)',
  },
};

export const TAG_LABELS: Record<Lang, Record<SignalTag, string>> = {
  sl: {
    AWAY_DOMINANCE: 'Dominanca v gosteh',
    HOME_FORTRESS: 'Domača trdnjava',
    UNBEATEN_VALUE: 'Neporažena vrednost',
    OPPONENT_SLUMP: 'Padec nasprotnika',
  },
  en: {
    AWAY_DOMINANCE: 'Away dominance',
    HOME_FORTRESS: 'Home fortress',
    UNBEATEN_VALUE: 'Unbeaten value',
    OPPONENT_SLUMP: 'Opponent slump',
  },
};

export const STATUS_LABELS: Record<Lang, Record<'pending' | 'won' | 'lost' | 'void', string>> = {
  sl: {
    pending: 'V teku',
    won: 'Dobljena',
    lost: 'Izgubljena',
    void: 'Stornirana',
  },
  en: {
    pending: 'Pending',
    won: 'Won',
    lost: 'Lost',
    void: 'Void',
  },
};

export const FORM_LABELS: Record<Lang, { k: 'h' | 'hs' | 'a' | 'as'; label: string }[]> = {
  sl: [
    { k: 'h', label: 'Domači, splošno' },
    { k: 'hs', label: 'Domači, doma' },
    { k: 'a', label: 'Gostje, splošno' },
    { k: 'as', label: 'Gostje, v gosteh' },
  ],
  en: [
    { k: 'h', label: 'Home, overall' },
    { k: 'hs', label: 'Home, at home' },
    { k: 'a', label: 'Away, overall' },
    { k: 'as', label: 'Away, away' },
  ],
};

export function formatEur(x: number, lang: Lang): string {
  return (x ?? 0).toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-GB', {
    style: 'currency',
    currency: 'EUR',
  });
}

export function formatShortDate(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(lang === 'sl' ? 'sl-SI' : 'en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-GB', {
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatFullDateTime(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
