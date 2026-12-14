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
  TrendingUp,
} from 'lucide-react';
import {
  buildBetRecord,
  computeBankroll,
  DataSource,
  EdgeState,
  ensureMonthBucket,
  Lang,
  MatchData,
  MarketKey,
  OddsFormat,
  pick,
  round2,
  ScannerFilters,
  seedDemoState,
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
import { GuideModal, SettingsModal } from './components/Modals';
import { ResultsView } from './components/ResultsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWACards';
import { RxLoginSlot } from './components/RxAuthCard';
import { ScannerView } from './components/ScannerView';
import { StarterGuideModal } from './components/StarterGuideModal';
import { BackgroundFx, EdgeLogo } from './components/Visuals';

type TabKey = 'home' | 'scanner' | 'analyzer' | 'journal' | 'results' | 'calculator';

const STORAGE_KEY = 'edge1x2-v2';

interface UiPrefs {
  lang: Lang;
  mode: 'dark' | 'light' | 'auto';
  oddsFmt: OddsFormat;
  source: DataSource;
  sourceExplicit?: boolean;
  glowOn: boolean;
}

const DEFAULT_UI: UiPrefs = {
  lang: 'sl',
  mode: 'dark',
  oddsFmt: 'dec',
  source: 'demo',
  glowOn: true,
};

function loadUi(): UiPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
    return { ...DEFAULT_UI, ...raw };
  } catch {
    return DEFAULT_UI;
  }
}

function loadInitialState(): EdgeState {
  const wallet = loadUserWallet();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('edge1x2-v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.matches) && Array.isArray(parsed.bets)) {
        return mergeFeedWithWallet(
          {
            start: Number(parsed.start) || 1000,
            unit: Number(parsed.unit) || 1,
            maxPicks: Number(parsed.maxPicks) || 5,
            maxCandidates: Number(parsed.maxCandidates) || 10,
            oddsSource: typeof parsed.oddsSource === 'string' ? parsed.oddsSource : undefined,
            matches: parsed.matches,
            bets: parsed.bets,
            months: parsed.months || {},
            updated: parsed.updated,
          },
          wallet
        );
      }
    }
  } catch {
    // fallback to seeded state
  }
  return mergeFeedWithWallet(seedDemoState(), wallet);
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
  const [starterGuideOpen, setStarterGuideOpen] = useState(false);
  const liveFeedRef = useRef<EdgeState | null>(null);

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
      setState(mergeFeedWithWallet(liveFeedRef.current || seedDemoState(), wallet));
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

  // Persist EdgeState in demo/local mode
  useEffect(() => {
    if (ui.source === 'live') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, ui.source]);

  // Auto-detect populated live data.json on GitHub Pages unless user manually chose demo/live
  useEffect(() => {
    if (ui.sourceExplicit || ui.source === 'live') return;
    let cancelled = false;
    fetch(`data.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        if (d && Array.isArray(d.matches) && Array.isArray(d.bets) && d.updated) {
          setUi((prev) => ({ ...prev, source: 'live' }));
        }
      })
      .catch(() => {
        // remain in demo cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [ui.sourceExplicit, ui.source]);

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

  // Fetch data.json when switching to LIVE
  useEffect(() => {
    if (ui.source !== 'live') {
      setLiveError(null);
      return;
    }
    let cancelled = false;
    fetch(`data.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        if (d && Array.isArray(d.matches) && Array.isArray(d.bets) && d.updated) {
          const feedState: EdgeState = ensureMonthBucket({
            start: Number(d.start) || 1000,
            unit: Number(d.unit) || 1,
            maxPicks: Number(d.maxPicks) || 5,
            maxCandidates: Number(d.maxCandidates) || 10,
            oddsSource: typeof d.oddsSource === 'string' ? d.oddsSource : undefined,
            matches: d.matches,
            bets: d.bets,
            months: d.months || {},
            updated: d.updated,
          });
          liveFeedRef.current = feedState;
          setState(mergeFeedWithWallet(feedState, loadUserWallet()));
          setLiveError(null);
        } else {
          setLiveError(
            ui.lang === 'sl'
              ? 'data.json je še prazen (API ključi še niso pognani). Prikazujem zadnje lokalne podatke; za testiranje preklopi na DEMO.'
              : 'data.json is currently empty. Showing local data; switch to DEMO for sample fixtures.'
          );
        }
      })
      .catch(() => {
        if (cancelled) return;
        setLiveError(
          ui.lang === 'sl'
            ? 'Live data.json ni dosegljiv v tem predogledu. Preklopi na DEMO ali naloži data.json.'
            : 'Live data.json unavailable in preview. Switch to DEMO or publish data.json.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [ui.source, ui.lang]);

  const enterApp = (targetTab: TabKey = 'home', useDemo?: boolean) => {
    try {
      sessionStorage.setItem('edge1x2.entered', '1');
    } catch {
      // ignore
    }
    if (useDemo) {
      setUi((prev) => ({ ...prev, source: 'demo', sourceExplicit: true }));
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
    commitUserState((prev) => {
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

  const qualifiedCount = pick(state.matches, state.maxPicks || 5, ui.lang).length;
  const sl = ui.lang === 'sl';

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { key: 'home', label: sl ? 'Domov' : 'Home', icon: Home },
    { key: 'scanner', label: sl ? 'Kandidati' : 'Candidates', icon: Radar, badge: qualifiedCount || undefined },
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
          source={ui.source}
          glowOn={ui.glowOn}
          onToggleGlow={() => setUi((prev) => ({ ...prev, glowOn: !prev.glowOn }))}
          onToggleMode={() =>
            setUi((prev) => ({ ...prev, mode: resolvedMode === 'dark' ? 'light' : 'dark' }))
          }
          onChangeLang={(l) => setUi((prev) => ({ ...prev, lang: l }))}
          onEnterApp={(target, useDemo) => enterApp(target || 'home', useDemo)}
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
                <div className="flex rounded-lg border border-[var(--line2)] bg-[var(--panel2)] p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setUi((prev) => ({ ...prev, lang: 'sl' }))}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      ui.lang === 'sl' ? 'bg-[var(--acc)] text-[var(--onacc)]' : 'text-[var(--mut)]'
                    }`}
                  >
                    SL
                  </button>
                  <button
                    type="button"
                    onClick={() => setUi((prev) => ({ ...prev, lang: 'en' }))}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      ui.lang === 'en' ? 'bg-[var(--acc)] text-[var(--onacc)]' : 'text-[var(--mut)]'
                    }`}
                  >
                    EN
                  </button>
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
                source={ui.source}
                liveError={liveError}
                glowOn={ui.glowOn}
                onToggleGlow={() => setUi((prev) => ({ ...prev, glowOn: !prev.glowOn }))}
                onChangeSource={(s) => setUi((prev) => ({ ...prev, source: s, sourceExplicit: true }))}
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
              />
            )}

            {tab === 'scanner' && (
              <ScannerView
                state={state}
                lang={ui.lang}
                oddsFmt={ui.oddsFmt}
                source={ui.source}
                filters={filters}
                onChangeFilters={setFilters}
                onPlaceBet={handlePlaceBet}
                onSwitchToDemo={() => setUi((prev) => ({ ...prev, source: 'demo', sourceExplicit: true }))}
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
              <ResultsView state={state} lang={ui.lang} oddsFmt={ui.oddsFmt} />
            )}

            {tab === 'calculator' && <CalculatorView state={state} lang={ui.lang} />}

            <footer className="mt-12 pt-5 border-t border-[var(--line)] text-center text-xs text-[var(--mut)] space-y-1">
              <div>
                <b className="text-[var(--txt)]">Edge 1X2</b> · by RAXDEV · v1.0.0 ·{' '}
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
            className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(560px,calc(100%-20px))] grid grid-cols-6 gap-1 p-1.5 rounded-2xl border border-[var(--line2)] backdrop-blur-lg shadow-2xl"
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
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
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
        source={ui.source}
        onChangeSource={(s) => setUi((prev) => ({ ...prev, source: s, sourceExplicit: true }))}
      />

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
