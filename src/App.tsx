import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  HelpCircle,
  Home,
  Moon,
  NotebookPen,
  Radar,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  APP_VERSION,
  buildBetRecord,
  computeBankroll,
  EdgeState,
  emptyLiveState,
  ensureMonthBucket,
  Lang,
  MatchData,
  MarketKey,
  OddsFormat,
  pick,
  round2,
  picksToPlay,
  ScannerFilters,
  userBetFor,
} from './lib/edgeEngine';
import {
  CLOUD_RESTORE_EVENT,
  extractWalletFromState,
  GUIDE_SEEN_KEY,
  initRxCloud,
  loadUserWallet,
  mergeFeedWithWallet,
  mountRxCloud,
  saveUserWallet,
  UI_KEY,
} from './lib/rxCloud';
import { AnalyzerView } from './components/AnalyzerView';
import { CalculatorView } from './components/CalculatorView';
import { HomeView } from './components/HomeView';
import { JournalView } from './components/JournalView';
import { LandingView } from './components/LandingView';
import { GuideModal, NewsModal, SettingsModal } from './components/Modals';
import { ResultsView } from './components/ResultsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWACards';
import { RxLoginSlot, rxSignIn, useRxUser } from './components/RxAuthCard';
import { TodayView } from './components/TodayView';
import { ScannerView } from './components/ScannerView';
import { StarterGuideModal } from './components/StarterGuideModal';
import { BackgroundFx, EdgeLogo, LangFlag } from './components/Visuals';

type TabKey = 'home' | 'today' | 'scanner' | 'analyzer' | 'journal' | 'results' | 'calculator';

interface UiPrefs {
  lang: Lang;
  mode: 'dark' | 'light' | 'auto';
  oddsFmt: OddsFormat;
  glowOn: boolean;
}

const DEFAULT_UI: UiPrefs = {
  lang: 'sl',
  mode: 'dark',
  oddsFmt: 'dec',
  glowOn: true,
};

function loadUi(): UiPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
    return {
      lang: raw.lang === 'en' ? 'en' : 'sl',
      mode: raw.mode === 'light' || raw.mode === 'auto' ? raw.mode : 'dark',
      oddsFmt: raw.oddsFmt === 'frac' || raw.oddsFmt === 'us' ? raw.oddsFmt : 'dec',
      glowOn: typeof raw.glowOn === 'boolean' ? raw.glowOn : true,
    };
  } catch {
    return DEFAULT_UI;
  }
}

const UPDATE_SEEN_KEY = 'edge1x2.update.seen';

function loadInitialState(): EdgeState {
  return mergeFeedWithWallet(emptyLiveState(), loadUserWallet());
}

const blankDraft = (): MatchData => {
  const d = new Date(Date.now() + 864e5);
  d.setHours(18, 0, 0, 0);
  const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  return {
    id: '',
    lg: '',
    home: '',
    away: '',
    t: localIso,
    h: 'DDDDDD',
    hs: 'DDDDDD',
    a: 'DDDDDD',
    as: 'DDDDDD',
    o: { '1': '', X: '', '2': '', '1X': '', X2: '' },
    gh: 0,
    ga: 0,
  };
};

export default function App() {
  const [ui, setUi] = useState<UiPrefs>(loadUi);
  const [state, setState] = useState<EdgeState>(loadInitialState);
  const [tab, setTab] = useState<TabKey>('home');
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('edge1x2.entered');
    } catch {
      return true;
    }
  });
  const [liveError, setLiveError] = useState<string | null>(null);
  const [draft, setDraft] = useState<MatchData>(blankDraft);
  const [filters, setFilters] = useState<ScannerFilters>({
    m: 'Vsi',
    min: 2,
    tag: 'Vsi',
    q: false,
    sc: 68,
    search: '',
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [starterGuideOpen, setStarterGuideOpen] = useState(false);
  const liveFeedRef = useRef<EdgeState | null>(null);
  const rx = useRxUser();
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [seenUpdate, setSeenUpdate] = useState<string | null>(() => {
    try {
      return localStorage.getItem(UPDATE_SEEN_KEY);
    } catch {
      return null;
    }
  });
  const lastUpdateIso = state.updateLog?.[0]?.at || state.scanSummary?.scannedAt || state.updated || null;
  const hasNewUpdate = Boolean(lastUpdateIso && lastUpdateIso !== seenUpdate);

  const openNews = () => {
    setNewsOpen(true);
    if (lastUpdateIso) {
      setSeenUpdate(lastUpdateIso);
      try {
        localStorage.setItem(UPDATE_SEEN_KEY, lastUpdateIso);
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const goTab = (t: TabKey) => {
    setTab(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resolvedMode: 'dark' | 'light' =
    ui.mode === 'auto'
      ? typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : ui.mode;

  // Apply theme & persist UI prefs
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.mode = resolvedMode;
    html.lang = ui.lang;
    if (resolvedMode === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolvedMode === 'dark' ? '#0E0F11' : '#F3F3F5');
    try {
      localStorage.setItem(UI_KEY, JSON.stringify(ui));
    } catch {
      // ignore quota errors
    }
  }, [ui, resolvedMode]);

  // Initialize RAXDEV Cloud & listen for cloud restores
  useEffect(() => {
    initRxCloud();
    mountRxCloud();
    const onRestore = () => {
      setUi(loadUi());
      const wallet = loadUserWallet();
      setState(mergeFeedWithWallet(liveFeedRef.current || emptyLiveState(), wallet));
    };
    window.addEventListener(CLOUD_RESTORE_EVENT, onRestore);
    return () => {
      window.removeEventListener(CLOUD_RESTORE_EVENT, onRestore);
    };
  }, []);

  // Re-mount RAXDEV Cloud buttons whenever landing/app view swaps
  useEffect(() => {
    mountRxCloud();
  }, [showLanding, tab]);

  // Open 5-card starter guide once on first entry into main workspace
  useEffect(() => {
    if (showLanding) return;
    try {
      if (localStorage.getItem(GUIDE_SEEN_KEY) !== '1') {
        setStarterGuideOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [showLanding]);

  // Always fetch live data.json
  useEffect(() => {
    let cancelled = false;
    fetch(`data.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        if (d && Array.isArray(d.matches) && (Array.isArray(d.bets) || Array.isArray(d.modelBets)) && d.updated) {
          const modelBets = Array.isArray(d.modelBets)
            ? d.modelBets
            : Array.isArray(d.bets)
              ? d.bets
              : [];
          const feedState: EdgeState = ensureMonthBucket({
            start: Number(d.start) || 1000,
            unit: Number(d.unit) || 1,
            maxPicks: Number(d.maxPicks) || 5,
            maxCandidates: Number(d.maxCandidates) || 10,
            oddsSource: typeof d.oddsSource === 'string' ? d.oddsSource : undefined,
            matches: d.matches,
            bets: [],
            modelBets,
            months: d.months || {},
            updated: d.updated,
            scanSummary: d.scanSummary && typeof d.scanSummary === 'object' ? d.scanSummary : undefined,
            updateLog: Array.isArray(d.updateLog) ? d.updateLog : undefined,
          });
          liveFeedRef.current = feedState;
          setState(mergeFeedWithWallet(feedState, loadUserWallet()));
          setLiveError(null);
        } else {
          setLiveError(
            ui.lang === 'sl'
              ? 'Podatki v živo (data.json) še čakajo na naslednji zagon skenerja (08:08 ali 14:14).'
              : 'Live data (data.json) is waiting for the next scanner run (08:08 or 14:14).'
          );
        }
      })
      .catch(() => {
        if (cancelled) return;
        setLiveError(
          ui.lang === 'sl'
            ? 'Live data.json trenutno ni dosegljiv.'
            : 'Live data.json is currently unavailable.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [ui.lang]);

  const enterApp = (targetTab: TabKey = 'home') => {
    try {
      sessionStorage.setItem('edge1x2.entered', '1');
    } catch {
      // ignore
    }
    setShowLanding(false);
    setTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const closeStarterGuide = (markSeen = true) => {
    setStarterGuideOpen(false);
    if (markSeen) {
      try {
        localStorage.setItem(GUIDE_SEEN_KEY, '1');
      } catch {
        // ignore
      }
    }
  };

  const commitUserState = (
    updater: EdgeState | ((prev: EdgeState) => EdgeState),
    meta?: { deletedMatchId?: string; deletedBetId?: string; resetAt?: string }
  ) => {
    setState((prev) => {
      const next = ensureMonthBucket(typeof updater === 'function' ? updater(prev) : updater);
      saveUserWallet(
        extractWalletFromState(next, meta?.resetAt ? null : loadUserWallet(), meta)
      );
      return next;
    });
  };

  const handlePlaceBet = (
    m: MatchData,
    k: MarketKey,
    customOdds: number,
    trackedOnly: boolean,
    bk?: string
  ) => {
    // Personal Journal & Results need a Google (RAXDEV) account. Without it Edge 1X2
    // only keeps its own automatic record in Results.
    if (rx.available && !rx.signedIn) {
      setLoginPromptOpen(true);
      return;
    }
    if (userBetFor(state.bets, m)) return;
    setToast(
      ui.lang === 'sl'
        ? trackedOnly
          ? 'Spremljano ✓ — zapisano v Dnevnik in Rezultate'
          : 'Odigrano ✓ — zapisano v Dnevnik in Rezultate'
        : trackedOnly
          ? 'Tracked ✓ — saved to Journal and Results'
          : 'Played ✓ — saved to Journal and Results'
    );
    commitUserState((prev) => {
      if (userBetFor(prev.bets, m)) return prev;
      const bank = computeBankroll(prev);
      const unitEur = round2((bank * prev.unit) / 100);
      const record = buildBetRecord(m, k, customOdds, unitEur, trackedOnly, bk);
      return {
        ...prev,
        bets: [record, ...prev.bets],
      };
    });
  };

  const handleSaveMatch = (m: MatchData) => {
    commitUserState((prev) => {
      const idx = prev.matches.findIndex((x) => x.id === m.id && m.id !== '');
      if (idx < 0) {
        const created: MatchData = { ...m, id: `m-${Date.now()}` };
        return { ...prev, matches: [created, ...prev.matches] };
      }
      const nextMatches = [...prev.matches];
      nextMatches[idx] = m;
      return { ...prev, matches: nextMatches };
    });
    setDraft(blankDraft());
    setFilters((f) => ({ ...f, q: false }));
    setTab('scanner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMatch = (id: string) => {
    commitUserState(
      (prev) => ({
        ...prev,
        matches: prev.matches.filter((m) => m.id !== id),
      }),
      { deletedMatchId: id }
    );
    setDraft(blankDraft());
    setTab('scanner');
  };

  const toPlayCount = picksToPlay(state, ui.lang).length;
  const sl = ui.lang === 'sl';

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { key: 'home', label: sl ? 'Domov' : 'Home', icon: Home },
    { key: 'today', label: sl ? 'Danes' : 'Today', icon: Target, badge: toPlayCount || undefined },
    { key: 'scanner', label: sl ? 'Kandidati' : 'Candidates', icon: Radar },
    { key: 'analyzer', label: sl ? 'Analiza' : 'Analyzer', icon: SlidersHorizontal },
    { key: 'journal', label: sl ? 'Dnevnik' : 'Journal', icon: NotebookPen },
    { key: 'results', label: sl ? 'Rezultati' : 'Results', icon: BarChart3 },
    { key: 'calculator', label: sl ? 'Kalkulator' : 'Calculator', icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen relative">
      <BackgroundFx />

      {showLanding ? (
        <LandingView
          state={state}
          lang={ui.lang}
          mode={resolvedMode}
          oddsFmt={ui.oddsFmt}
          glowOn={ui.glowOn}
          onToggleGlow={() => setUi((prev) => ({ ...prev, glowOn: !prev.glowOn }))}
          onToggleMode={() =>
            setUi((prev) => ({ ...prev, mode: resolvedMode === 'dark' ? 'light' : 'dark' }))
          }
          onChangeLang={(l) => setUi((prev) => ({ ...prev, lang: l }))}
          onEnterApp={(target) => enterApp(target || 'home')}
        />
      ) : (
        <>
          {/* Sticky Top Bar */}
          <header
            className="sticky top-0 z-30 px-4 py-2.5 border-b border-[var(--line)]/60 backdrop-blur-md"
            style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 82%, transparent)' }}
          >
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setShowLanding(true)}
                className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 text-left"
                title={sl ? 'Nazaj na predstavitveno stran' : 'Back to overview'}
              >
                <EdgeLogo size={40} />
                <span className="flex flex-col leading-none">
                  <span className="font-extrabold text-[17px] tracking-tight text-[var(--txt)]">
                    Edge 1X2
                  </span>
                  <span className="text-[11px] font-semibold tracking-wide text-[var(--mut)] mt-0.5">
                    by RAXDEV
                  </span>
                </span>
              </button>

              {/* Desktop Floating Pill Nav */}
              <nav
                className="hidden lg:flex items-center gap-1 p-1 rounded-full border border-[var(--line2)] bg-[var(--solid)]/90 shadow-lg"
                aria-label={sl ? 'Glavna navigacija' : 'Main navigation'}
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setTab(item.key);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'edge-btn-primary'
                          : 'text-[var(--mut)] hover:text-[var(--txt)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                      {item.badge != null && (
                        <span
                          className={`mono text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-none ${
                            active
                              ? 'bg-[#170A00]/25 text-[#170A00]'
                              : 'bg-[var(--acc)] text-[var(--onacc)]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Right Utility Controls */}
              <div className="flex items-center gap-1.5 shrink-0">
                <PWAInstallButton lang={ui.lang} />
                <RxLoginSlot id="rxLogin" />
                <div className="flex items-center gap-1.5 mr-0.5">
                  {(['sl', 'en'] as const).map((code) => {
                    const active = ui.lang === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setUi((prev) => ({ ...prev, lang: code }))}
                        aria-label={code === 'sl' ? 'Slovenščina' : 'English'}
                        aria-pressed={active}
                        className={`flex flex-col items-center gap-0.5 cursor-pointer transition-opacity ${
                          active ? 'opacity-100 text-[var(--txt)]' : 'opacity-60 hover:opacity-95 text-[var(--mut)]'
                        }`}
                      >
                        <span
                          className={`rounded-[4px] overflow-hidden block ${
                            active ? 'ring-2 ring-[var(--acc)]' : 'ring-1 ring-[var(--line2)]'
                          }`}
                        >
                          <LangFlag lang={code} />
                        </span>
                        <span className="mono text-[9px] font-extrabold tracking-wider uppercase">{code}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setUi((prev) => ({
                      ...prev,
                      mode: resolvedMode === 'dark' ? 'light' : 'dark',
                    }))
                  }
                  aria-label={sl ? 'Svetlo / temno' : 'Toggle mode'}
                  className="w-9 h-9 rounded-full border border-[var(--line2)] bg-[var(--card)] flex items-center justify-center text-[var(--txt)] hover:border-[var(--acc)] cursor-pointer transition-colors"
                >
                  {resolvedMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label={sl ? 'Nastavitve' : 'Settings'}
                  className="w-9 h-9 rounded-full border border-[var(--line2)] bg-[var(--card)] flex items-center justify-center text-[var(--txt)] hover:border-[var(--acc)] cursor-pointer transition-colors"
                >
                  <Settings className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  aria-label={sl ? 'Pomoč' : 'Guide'}
                  className="w-9 h-9 rounded-full border border-[var(--line2)] bg-[var(--card)] flex items-center justify-center text-[var(--txt)] hover:border-[var(--acc)] cursor-pointer transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="max-w-6xl mx-auto px-4 pt-6 pb-28 lg:pb-12">
            {tab === 'home' && (
              <HomeView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                liveError={liveError}
                glowOn={ui.glowOn}
                onToggleGlow={() => setUi((prev) => ({ ...prev, glowOn: !prev.glowOn }))}
                onNavigate={(t) => {
                  setTab(t);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onStartNewMatch={() => {
                  setDraft(blankDraft());
                  setTab('analyzer');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenStarterGuide={() => setStarterGuideOpen(true)}
                onOpenNews={openNews}
                hasNewUpdate={hasNewUpdate}
              />
            )}

            {tab === 'today' && (
              <TodayView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                signedIn={rx.signedIn}
                cloudAvailable={rx.available}
                onPlaceBet={handlePlaceBet}
                onAnalyze={(m) => {
                  setFilters((f) => ({ ...f, q: false, m: 'Vsi', tag: 'Vsi', search: m.home }));
                  goTab('scanner');
                }}
                onOpenScanner={() => {
                  setFilters((f) => ({ ...f, search: '' }));
                  goTab('scanner');
                }}
                onOpenJournal={() => goTab('journal')}
                onSignIn={rxSignIn}
              />
            )}

            {tab === 'scanner' && (
              <ScannerView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                filters={filters}
                onChangeFilters={setFilters}
                onPlaceBet={handlePlaceBet}
                onEditMatch={(m) => {
                  setDraft(JSON.parse(JSON.stringify(m)));
                  setTab('analyzer');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNewMatch={() => {
                  setDraft(blankDraft());
                  setTab('analyzer');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenStarterGuide={() => setStarterGuideOpen(true)}
                onOpenJournal={() => goTab('journal')}
              />
            )}

            {tab === 'analyzer' && (
              <AnalyzerView
                draft={draft}
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                onChangeDraft={setDraft}
                onSaveMatch={handleSaveMatch}
                onClearDraft={() => setDraft(blankDraft())}
                onDeleteMatch={handleDeleteMatch}
                onQuickBet={(m, k, trackedOnly) => {
                  const chosen = m.o[k]
                    ? Number(String(m.o[k]).replace(',', '.'))
                    : k === '1X' || k === 'X2'
                      ? Number(
                          (
                            1 /
                            (1 / Number(String(m.o[k === '1X' ? '1' : '2']).replace(',', '.')) +
                              1 / Number(String(m.o.X).replace(',', '.')))
                          ).toFixed(2)
                        )
                      : 0;
                  if (chosen > 1) handlePlaceBet(m, k, chosen, trackedOnly);
                }}
              />
            )}

            {tab === 'journal' && (
              <JournalView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                onUpdateState={(next, meta) => commitUserState(next, meta)}
              />
            )}

            {tab === 'results' && (
              <ResultsView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                signedIn={rx.signedIn}
                onOpenJournal={() => goTab('journal')}
              />
            )}

            {tab === 'calculator' && <CalculatorView state={state} lang={ui.lang} />}

            <footer className="mt-12 pt-5 border-t border-[var(--line)] text-center text-xs text-[var(--mut)] space-y-1">
              <div>
                <b className="text-[var(--txt)]">Edge 1X2</b> · by RAXDEV · v{APP_VERSION} ·{' '}
                {sl
                  ? 'Statistični 1X2 & dvojna priložnost skener'
                  : 'Statistical 1X2 & Double Chance scanner'}
              </div>
              <div>
                {sl
                  ? 'Model ne zagotavlja dobička. 18+, stavi samo denar, ki ga lahko izgubiš.'
                  : 'The model does not guarantee profit. 18+, bet responsibly.'}
              </div>
            </footer>
          </main>

          {/* Mobile Bottom Floating Pill Nav */}
          <nav
            className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(560px,calc(100%-20px))] grid grid-cols-7 gap-0.5 p-1.5 rounded-2xl border border-[var(--line2)] backdrop-blur-lg shadow-2xl"
            style={{ backgroundColor: 'color-mix(in srgb, var(--solid) 92%, transparent)' }}
            aria-label={sl ? 'Mobilna navigacija' : 'Mobile navigation'}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 rounded-xl text-[9.5px] font-bold transition-colors cursor-pointer ${
                    active ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="truncate max-w-full">{item.label}</span>
                  {item.badge != null && (
                    <span className="absolute top-1 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--amber)] text-[#170A00] mono text-[9px] font-extrabold leading-[15px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={ui.lang}
        onChangeLang={(l) => setUi((prev) => ({ ...prev, lang: l }))}
        modeSetting={ui.mode}
        onChangeMode={(m) => setUi((prev) => ({ ...prev, mode: m }))}
        oddsFmt={ui.oddsFmt}
        onChangeOddsFmt={(f) => setUi((prev) => ({ ...prev, oddsFmt: f }))}
      />

      <NewsModal
        open={newsOpen}
        onClose={() => setNewsOpen(false)}
        state={state}
        lang={ui.lang}
        oddsFmt={ui.oddsFmt}
        liveError={liveError}
        onAnalyzeCandidate={(match) => {
          setDraft(match);
          setTab('analyzer');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenScanner={() => {
          setTab('scanner');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenToday={() => goTab('today')}
      />

      {loginPromptOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoginPromptOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="edge-card w-full max-w-md p-6 space-y-4 bg-[var(--solid)]">
            <h2 className="text-xl font-extrabold text-[var(--txt)]">
              {sl ? 'Prijava z Googlom' : 'Sign in with Google'}
            </h2>
            <p className="text-sm text-[var(--soft)] leading-relaxed">
              {sl
                ? 'Da se odigrane in spremljane stave zapišejo v tvoj Dnevnik in Rezultate (in so na voljo na vseh napravah), se prijavi z Google računom RAXDEV.'
                : 'To save played and tracked bets to your Journal and Results (on all your devices), sign in with your RAXDEV Google account.'}
            </p>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              {sl
                ? 'Brez prijave Edge 1X2 še naprej samodejno beleži vse svoje stave v skupni statistiki (zavihek Rezultati).'
                : 'Without signing in, Edge 1X2 keeps recording all of its own bets in the overall stats (Results tab).'}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setLoginPromptOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] text-xs font-bold cursor-pointer"
              >
                {sl ? 'Ne zdaj' : 'Not now'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginPromptOpen(false);
                  rxSignIn();
                }}
                className="edge-btn-primary px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                {sl ? 'Prijava z Googlom' : 'Sign in with Google'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-28 lg:bottom-8 z-50 px-4 py-2.5 rounded-xl edge-btn-primary text-xs font-extrabold shadow-2xl">
          {toast}
        </div>
      )}

      <GuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onStartGuide={() => setStarterGuideOpen(true)}
        lang={ui.lang}
      />

      <StarterGuideModal
        open={starterGuideOpen}
        onClose={closeStarterGuide}
        onGoToTab={(target) => {
          setTab(target);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        lang={ui.lang}
      />
      <OfflineIndicator lang={ui.lang} />
    </div>
  );
}
