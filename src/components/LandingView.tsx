import React from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Moon,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  computeStats,
  EdgeState,
  formatOdds,
  Lang,
  OddsFormat,
  pick,
  simulateGrowth,
} from '../lib/edgeEngine';
import { ClubCrest, EdgeLogo, GrowthChart, ProbRing, Sparkline } from './Visuals';
import { PWAInstallButton } from './PWACards';
import { RxLoginSlot } from './RxAuthCard';
import { TickerBand } from './TickerBand';

interface LandingViewProps {
  state: EdgeState;
  lang: Lang;
  mode: 'dark' | 'light';
  oddsFmt: OddsFormat;
  glowOn: boolean;
  onToggleGlow: () => void;
  onToggleMode: () => void;
  onChangeLang: (l: Lang) => void;
  onEnterApp: (tab?: 'home' | 'scanner' | 'analyzer' | 'journal' | 'results' | 'calculator') => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  state,
  lang,
  mode,
  oddsFmt,
  glowOn,
  onToggleGlow,
  onToggleMode,
  onChangeLang,
  onEnterApp,
}) => {
  const stats = computeStats(state, true);
  const topPicks = pick(state.matches, 5, lang);
  const p0 = topPicks[0];
  const sim = simulateGrowth({ bank: 100, n: 45, win: 52, odds: 2.25, months: 12 });
  const sl = lang === 'sl';

  const features = sl
    ? [
        ['Statistični model 1X2', 'Utežena forma zadnjih 6 tekem (40 % splošno, 60 % doma/gostje) v kombinaciji z razmerjem tržnih kvot.'],
        ['Stroga kvalifikacija', 'Minimalna kvota 2.00, PPG vsaj 1.83, največ 1 poraz v zadnjih 5 tekmah, rob vsaj +3 % in Edge Score ≥ 68.'],
        ['Dinamični vložek v R', 'Vložek se prilagaja Edge Scoru od 0.75 R do 1.50 R. 1R ostane 1 % bankrolla do mesečnega rebalansa.'],
        ['Kalibracija modela', 'Vsaka stava shrani verjetnost modela, verjetnost trga, prilagojen EV, Edge Score in različico modela.'],
        ['Analizator v živo', 'Interaktivno testiranje forme W/D/L in kvot za vse štiri trge (1, 2, 1X, X2) v realnem času.'],
        ['Zasebno in pregledno', 'Podatki ostanejo v tvojem brskalniku z izvozom v JSON in CSV ter javnim sledenjem uspešnosti.'],
      ]
    : [
        ['1X2 Statistical Model', 'Weighted 6-match form (40% overall, 60% home/away) blended with market consensus probabilities.'],
        ['Strict Qualification', 'Minimum odds 2.00, PPG ≥ 1.83, max 1 loss in last 5, edge ≥ +3%, and Edge Score ≥ 68.'],
        ['Dynamic R Sizing', 'Stakes scale smoothly from 0.75 R to 1.50 R by Edge Score, anchored to a 1% monthly bankroll unit.'],
        ['Calibration Logging', 'Every logged bet saves model probability, market probability, adjusted EV, score, and model version.'],
        ['Live Match Analyzer', 'Interactive W/D/L form matrix and real-time 4-market evaluation (1, 2, 1X, X2).'],
        ['Private & Exportable', 'Your bankroll stays in your browser with full JSON/CSV export and odds-band calibration analytics.'],
      ];

  const icons = [BarChart3, Target, TrendingUp, ShieldCheck, Compass, SlidersHorizontal];

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Top Bar (3-zone contract) */}
      <header className="max-w-6xl mx-auto px-2.5 sm:px-5 py-3 sm:py-4 flex items-center justify-between gap-2 sm:gap-6">
        <div className="flex items-center gap-1.5 sm:gap-3 whitespace-nowrap shrink-0">
          <EdgeLogo size={32} />
          <div className="flex flex-col leading-none">
            <span className="font-extrabold text-sm sm:text-lg tracking-tight text-[var(--txt)]">Edge 1X2</span>
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-[var(--mut)] mt-0.5">
              by RAXDEV
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--mut)]">
          <a href="#how" className="hover:text-[var(--txt)] transition-colors whitespace-nowrap shrink-0">
            {sl ? 'Kako deluje' : 'How it works'}
          </a>
          <a href="#features" className="hover:text-[var(--txt)] transition-colors whitespace-nowrap shrink-0">
            {sl ? 'Metodologija' : 'Methodology'}
          </a>
          <a href="#compounding" className="hover:text-[var(--txt)] transition-colors whitespace-nowrap shrink-0">
            {sl ? 'Obrestovanje' : 'Compounding'}
          </a>
          <button
            type="button"
            onClick={() => onEnterApp('analyzer')}
            className="hover:text-[var(--txt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sl ? 'Analizator' : 'Analyzer'}
          </button>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="flex rounded-lg border border-[var(--line2)] bg-[var(--panel2)] p-0.5 text-[10px] sm:text-xs font-bold">
            <button
              type="button"
              onClick={() => onChangeLang('sl')}
              className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md cursor-pointer transition-colors ${
                lang === 'sl' ? 'bg-[var(--acc)] text-[var(--onacc)]' : 'text-[var(--mut)] hover:text-[var(--txt)]'
              }`}
            >
              SL
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md cursor-pointer transition-colors ${
                lang === 'en' ? 'bg-[var(--acc)] text-[var(--onacc)]' : 'text-[var(--mut)] hover:text-[var(--txt)]'
              }`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleMode}
            aria-label={sl ? 'Svetel / temen način' : 'Toggle theme'}
            className="hidden sm:flex w-9 h-9 rounded-full border border-[var(--line2)] bg-[var(--card)] items-center justify-center text-[var(--txt)] hover:border-[var(--acc)] transition-colors cursor-pointer"
          >
            {mode === 'dark' ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
          <RxLoginSlot />
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            onClick={() => onEnterApp('home')}
            className="edge-btn-primary px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-extrabold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{sl ? 'Odpri Edge 1X2' : 'Open App'}</span>
            <span className="sm:hidden">{sl ? 'Odpri' : 'Open'}</span>
            <ArrowRight className="hidden min-[430px]:inline w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <section className="max-w-6xl mx-auto px-4 sm:px-5 pt-6 pb-8 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 min-w-0 space-y-6">
          <div className="text-xs font-bold mono uppercase tracking-widest text-[var(--acc)]">
            {sl ? '1X2 & Dvojna priložnost · Value Bet Skener' : '1X2 & Double Chance · Value Bet Scanner'}
          </div>
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.02]"
            style={{ textWrap: 'balance' }}
          >
            {sl ? 'Disciplina, ki najde ' : 'Discipline that finds '}
            <span className="edge-hero-em">{sl ? 'vrednost.' : 'value.'}</span>
          </h1>
          <p className="text-base sm:text-lg text-[var(--lead)] max-w-xl leading-relaxed">
            {sl
              ? 'Vsak dan do 5 statistično izbranih stav na trge 1, 2, 1X in X2. Strogi filtri forme, Edge Score od 68 do 100, dinamični vložki v R in popoln zapis za kalibracijo modela.'
              : 'Up to 5 statistically filtered value bets daily across 1, 2, 1X, and X2 markets. Strict form rules, Edge Score 68–100, dynamic R sizing, and full calibration logging.'}
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onEnterApp('scanner')}
              className="edge-btn-primary px-6 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{sl ? `Poglej kandidate (${topPicks.length})` : `View Candidates (${topPicks.length})`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('analyzer')}
              className="px-6 py-3.5 rounded-2xl border border-[var(--line2)] bg-[var(--card)] font-bold text-sm sm:text-base text-[var(--txt)] hover:border-[var(--acc)] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 text-[var(--acc)]" />
              <span>{sl ? 'Preizkusi analizator' : 'Try Analyzer'}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
            <div className="edge-card p-3.5">
              <div className="mono text-xl sm:text-2xl font-bold edge-gradient-text">
                {stats.pr >= 0 ? '+' : ''}
                {stats.pr.toFixed(1)}R
              </div>
              <div className="text-xs text-[var(--mut)] mt-0.5">{sl ? 'Rezultat dnevnika' : 'Journal profit'}</div>
            </div>
            <div className="edge-card p-3.5">
              <div className="mono text-xl sm:text-2xl font-bold text-[var(--txt)]">
                {stats.wr.toFixed(0)} %
              </div>
              <div className="text-xs text-[var(--mut)] mt-0.5">{sl ? 'Zadetost' : 'Hit rate'}</div>
            </div>
            <div className="edge-card p-3.5">
              <div className="mono text-xl sm:text-2xl font-bold text-[var(--amber)]">
                ≥ 2.00
              </div>
              <div className="text-xs text-[var(--mut)] mt-0.5">{sl ? 'Min. kvota' : 'Min. odds'}</div>
            </div>
          </div>
        </div>

        {/* Interactive Phone & Floating Cards Stage */}
        <div className="lg:col-span-6 min-w-0 relative min-h-[470px] flex items-center justify-center">
          <div
            className="absolute w-[82%] aspect-square rounded-full border border-dashed border-[var(--acc)]/30 pointer-events-none"
            style={{ transform: 'rotateX(68deg)' }}
          />
          <div
            className="absolute w-[100%] aspect-square rounded-full border border-[var(--line2)]/50 pointer-events-none"
            style={{ transform: 'rotateX(68deg)' }}
          />

          {/* Phone Frame */}
          <div
            className="relative w-[275px] rounded-[38px] p-2.5 border border-[#3A3F48] shadow-2xl"
            style={{ background: 'linear-gradient(160deg, #2A2E35, #0E1013)' }}
          >
            <div className="mx-auto w-20 h-4 rounded-full bg-[#07080A] mb-2" />
            <div
              className="rounded-[29px] p-3.5 space-y-3 overflow-hidden"
              style={{ background: 'radial-gradient(120% 60% at 50% 0%, var(--bg2), var(--bg))' }}
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-bold">
                  <EdgeLogo size={24} />
                  <div className="flex flex-col leading-none">
                    <span>Edge 1X2</span>
                    <span className="text-[9px] font-semibold text-[var(--mut)] mt-0.5">by RAXDEV</span>
                  </div>
                </div>
                <span className="mono text-[10px] font-bold text-[var(--acc)]">v1.0.0</span>
              </div>

              <div className="edge-surface p-3">
                <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                  {sl ? 'Bankroll in donos' : 'Bankroll & return'}
                </div>
                <div className="mono text-2xl font-bold edge-gradient-text mt-0.5">
                  {stats.pr >= 0 ? '+' : ''}
                  {stats.pr.toFixed(1)}R
                </div>
                <Sparkline values={stats.cumR} height={70} />
              </div>

              <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                {sl ? 'Današnji izbor' : "Today's picks"}
              </div>
              {topPicks.slice(0, 2).map((item) => (
                <div key={item.m.id} className="edge-surface p-2.5 flex items-center gap-2.5 text-xs">
                  <ClubCrest name={item.c.k === '1' || item.c.k === '1X' ? item.m.home : item.m.away} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">
                      {item.m.home} : {item.m.away}
                    </div>
                    <div className="text-[10px] text-[var(--mut)]">
                      {item.c.k} · Score {item.c.sc}
                    </div>
                  </div>
                  <span className="mono font-bold text-[var(--amber)]">
                    {formatOdds(item.c.o, oddsFmt)}
                  </span>
                </div>
              ))}

              <button
                type="button"
                onClick={() => onEnterApp('scanner')}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold edge-btn-primary cursor-pointer"
              >
                {sl ? 'Odpri skener' : 'Open Scanner'}
              </button>
            </div>
          </div>

          {/* Floating Card: Top Candidate */}
          {p0 && (
            <div className="hidden sm:block absolute -left-2 bottom-10 w-60 edge-card p-3.5 shadow-2xl">
              <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                {sl ? 'Najvišji prilagojen EV' : 'Top adjusted EV'} · {p0.m.lg}
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <b className="text-sm truncate">
                  {p0.m.home} – {p0.m.away}
                </b>
                <span className="mono font-bold text-sm px-2 py-0.5 rounded-lg bg-[var(--acc)]/15 text-[var(--amber)]">
                  {p0.c.k} @ {formatOdds(p0.c.o, oddsFmt)}
                </span>
              </div>
              <div className="text-xs text-[var(--mut)] mt-1 mono">
                Score {p0.c.sc}/100 · EV +{(p0.v * 100).toFixed(1)}% · {p0.c.R.toFixed(2)}R
              </div>
            </div>
          )}

          {/* Floating Card: Calibration Ring */}
          <div className="hidden sm:flex absolute right-0 top-12 edge-card p-3 items-center gap-3 shadow-2xl">
            <ProbRing percent={p0 ? p0.c.sc : 82} label={p0 ? `${p0.c.sc}` : '82'} size={54} />
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--mut)]">
                Edge Score
              </div>
              <div className="text-sm font-bold text-[var(--txt)]">
                {p0 ? `${p0.c.R.toFixed(2)} R` : '1.15 R'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker Band */}
      <div className="max-w-6xl mx-auto px-5">
        <TickerBand
          matches={state.matches}
          bets={state.bets}
          oddsFmt={oddsFmt}
          lang={lang}
          glowOn={glowOn}
          onToggleGlow={onToggleGlow}
          onNavigate={(tab) => onEnterApp(tab)}
        />
      </div>

      {/* 3 Steps */}
      <section id="how" className="max-w-6xl mx-auto px-5 pt-14 pb-6">
        <div className="mono text-xs font-extrabold uppercase tracking-widest text-[var(--acc)] mb-2">
          {sl ? 'Kako deluje' : 'How it works'}
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-7" style={{ textWrap: 'balance' }}>
          {sl ? 'Od forme do stave v treh korakih' : 'From form to bet in three steps'}
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            [
              '01',
              sl ? 'Analiza forme in PPG' : 'Form & PPG evaluation',
              sl
                ? 'Model oceni zadnjih 6 tekem (40 % splošna forma, 60 % doma ali v gosteh), niz brez poraza in gol razliko.'
                : 'Evaluates the last 6 matches (40% overall, 60% home/away split), unbeaten streaks, and goal difference.',
            ],
            [
              '02',
              sl ? 'Strogi filtri in Edge Score' : 'Strict filters & Edge Score',
              sl
                ? 'V izbor pridejo le kvote ≥ 2.00 z robom vsaj +3 %, Edge Scorom ≥ 68 ter pozitivnim prilagojenim EV.'
                : 'Only odds ≥ 2.00 with +3% model edge, Edge Score ≥ 68, and positive blended market EV qualify.',
            ],
            [
              '03',
              sl ? 'Vložek v R in kalibracija' : 'R sizing & calibration',
              sl
                ? 'Stavo zabeležiš z 0.75–1.50 R. Beležijo se verjetnost modela, tržna verjetnost in končni izid za dolgoročno presojo.'
                : 'Stake 0.75–1.50 R per Edge Score. Model probability, market probability, and results are logged for calibration.',
            ],
          ].map(([numStr, title, desc]) => (
            <div key={numStr} className="edge-card p-6">
              <div className="mono text-4xl font-extrabold edge-gradient-text mb-3">{numStr}</div>
              <h3 className="text-lg font-bold mb-1.5 text-[var(--txt)]">{title}</h3>
              <p className="text-sm text-[var(--mut)] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 pt-14 pb-6">
        <div className="mono text-xs font-extrabold uppercase tracking-widest text-[var(--acc)] mb-2">
          {sl ? 'Zakaj Edge 1X2' : 'Why Edge 1X2'}
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-7" style={{ textWrap: 'balance' }}>
          {sl ? 'Zgrajeno za disciplino in kalibracijo' : 'Built for discipline and calibration'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map(([title, desc], idx) => {
            const Icon = icons[idx];
            return (
              <div key={title} className="edge-card p-6">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--hl)] text-[var(--acc)] border border-[var(--acc)]/35 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-1.5 text-[var(--txt)]">{title}</h3>
                <p className="text-sm text-[var(--mut)] leading-relaxed">{desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Compounding Growth Preview */}
      <section id="compounding" className="max-w-6xl mx-auto px-5 pt-14 pb-8">
        <div className="edge-card p-6 sm:p-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="mono text-xs font-extrabold uppercase tracking-widest text-[var(--acc)]">
              {sl ? 'Moč obrestovanja' : 'Compounding edge'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
              {sl ? 'Discipliniran 1R na dolgi rok' : 'Disciplined 1R over the long run'}
            </h2>
            <p className="text-sm sm:text-base text-[var(--lead)] leading-relaxed">
              {sl
                ? `Pri 45 stavah na mesec, 52 % zadetosti in povprečni kvoti 2.25 zraste 100 R v 12 mesecih na ${sim.comp[sim.comp.length - 1].toFixed(0)} R z mesečnim rebalansom — proti ${sim.fixed[sim.fixed.length - 1].toFixed(0)} R s fiksnim vložkom.`
                : `At 45 bets/month, 52% hit rate, and 2.25 average odds, 100 R compounds to ${sim.comp[sim.comp.length - 1].toFixed(0)} R in 12 months with monthly rebalancing — versus ${sim.fixed[sim.fixed.length - 1].toFixed(0)} R fixed.`}
            </p>
            <button
              type="button"
              onClick={() => onEnterApp('calculator')}
              className="px-5 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>{sl ? 'Preizkusi kalkulator' : 'Open Growth Calculator'}</span>
              <ArrowRight className="w-4 h-4 text-[var(--acc)]" />
            </button>
          </div>
          <div className="lg:col-span-7">
            <GrowthChart
              comp={sim.comp}
              fixed={sim.fixed}
              startLabel={sl ? 'začetek' : 'start'}
              endLabel={sl ? '12. mesec' : 'month 12'}
            />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-5 py-10">
        <div
          className="edge-card p-8 sm:p-12 text-center space-y-5"
          style={{
            background: 'radial-gradient(80% 120% at 50% 0%, var(--hl), transparent 70%), var(--card)',
          }}
        >
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
            {sl ? 'Pripravljen na pregled današnjih tekem?' : "Ready to scan today's fixtures?"}
          </h2>
          <p className="text-sm sm:text-base text-[var(--lead)] max-w-xl mx-auto">
            {sl
              ? 'Odpri skener za kandidate, preveri kvote ali v analizatorju ročno testiraj formo ekip.'
              : 'Open the candidate scanner, inspect bookmaker prices, or test team form in the live analyzer.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onEnterApp('scanner')}
              className="edge-btn-primary px-7 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{sl ? 'Vstopi v aplikacijo' : 'Enter Edge 1X2'}</span>
            </button>
          </div>
        </div>
        <p className="text-center text-xs text-[var(--mut)] mt-6">
          Edge 1X2 · by RAXDEV · v1.0.0 · {sl ? 'Samo za polnoletne (18+); stavi odgovorno.' : 'Adults only (18+); bet responsibly.'}
        </p>
      </section>
    </div>
  );
};
