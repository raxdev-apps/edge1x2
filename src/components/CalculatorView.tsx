import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { computeStats, EdgeState, Lang, simulateGrowth } from '../lib/edgeEngine';
import { formatEur } from '../lib/i18n';
import { GrowthChart } from './Visuals';

interface CalculatorViewProps {
  state: EdgeState;
  lang: Lang;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({ state, lang }) => {
  const sl = lang === 'sl';
  const stats = computeStats(state, true);
  const [bankR, setBankR] = useState(100);
  const [betsPerMonth, setBetsPerMonth] = useState(45);
  const [winRate, setWinRate] = useState(52);
  const [avgOdds, setAvgOdds] = useState(2.25);
  const [months, setMonths] = useState(12);

  const sim = simulateGrowth({
    bank: bankR,
    n: betsPerMonth,
    win: winRate,
    odds: avgOdds,
    months,
  });

  const fin = sim.comp[sim.comp.length - 1];
  const finFixed = sim.fixed[sim.fixed.length - 1];
  const eurPerR = stats.bank / 100;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--txt)]">
          {sl ? 'Kalkulator rasti (1R obrestovanje)' : 'Growth Calculator (1R Compounding)'}
        </h2>
        <p className="text-sm text-[var(--mut)] mt-0.5">
          {sl
            ? 'Koliko lahko zraste bankroll pri disciplini 1R in mesečnem rebalansu na povprečnih kvotah 1X2.'
            : 'Simulate long-term bankroll compounding with 1R sizing and monthly rebalancing.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Chart & KPIs */}
        <div className="lg:col-span-7 edge-card p-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                {sl ? `Čez ${months} mes. z rebalansom 1R` : `After ${months} mo with 1R rebalance`}
              </div>
              <div
                className={`mono text-4xl font-extrabold mt-0.5 ${
                  fin >= bankR ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'
                }`}
              >
                {fin.toFixed(1)}R
              </div>
            </div>
            <div className="mono text-xs font-bold text-[var(--amber)]">
              {fin - finFixed >= 0 ? '+' : ''}
              {(fin - finFixed).toFixed(1)}R {sl ? 'proti fiksnemu' : 'vs fixed'}
            </div>
          </div>

          <GrowthChart
            comp={sim.comp}
            fixed={sim.fixed}
            startLabel={sl ? 'začetek' : 'start'}
            endLabel={sl ? `${months}. mesec` : `month ${months}`}
          />

          <div className="flex items-center gap-5 text-xs text-[var(--mut)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-1 rounded bg-[var(--acc)]" />
              {sl ? 'Rebalans 1R' : '1R rebalance'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-1 rounded bg-[var(--mut)]" />
              {sl ? 'Fiksni vložek' : 'Fixed stake'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--txt)]">{finFixed.toFixed(1)}R</div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'Fiksni vložek' : 'Fixed stake'}</div>
            </div>
            <div className="edge-surface p-3 text-center">
              <div className={`mono font-bold text-base ${sim.r >= 0 ? 'text-[#3CCB7F]' : 'text-[#F04B4B]'}`}>
                {sim.r >= 0 ? '+' : ''}
                {(sim.r * 100).toFixed(1)} %
              </div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'Mesečni donos' : 'Monthly return'}</div>
            </div>
            <div className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--txt)]">
                {sim.ev >= 0 ? '+' : ''}
                {(sim.ev * 100).toFixed(1)} %
              </div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'ROI na stavo' : 'ROI per bet'}</div>
            </div>
            <div className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--txt)]">{(sim.be * 100).toFixed(1)} %</div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'Prag (1/kvota)' : 'Break-even'}</div>
            </div>
            <div className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--acc)]">
                {winRate / 100 - sim.be >= 0 ? '+' : ''}
                {((winRate / 100 - sim.be) * 100).toFixed(1)} pp
              </div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'Nad pragom' : 'Above break-even'}</div>
            </div>
            <div className="edge-surface p-3 text-center">
              <div className="mono font-bold text-base text-[var(--txt)]">{betsPerMonth * months}</div>
              <div className="text-[11px] text-[var(--mut)]">{sl ? 'Stav skupaj' : 'Total bets'}</div>
            </div>
          </div>

          <p className="text-xs text-[var(--mut)]">
            {sl
              ? `V evrih glede na tvoj bankroll (${formatEur(stats.bank, lang)}): ${formatEur(fin * eurPerR, lang)}`
              : `In EUR at your active bankroll (${formatEur(stats.bank, lang)}): ${formatEur(fin * eurPerR, lang)}`}
          </p>
        </div>

        {/* Right: Sliders */}
        <div className="lg:col-span-5 edge-card p-5 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-dashed border-[var(--line2)]">
            <SlidersHorizontal className="w-4 h-4 text-[var(--acc)]" />
            <b className="text-base">{sl ? 'Parametri simulacije' : 'Simulation inputs'}</b>
          </div>

          {[
            {
              label: sl ? 'Začetni bankroll (R)' : 'Starting bankroll (R)',
              val: `${bankR}R`,
              min: 50,
              max: 1000,
              step: 10,
              v: bankR,
              set: setBankR,
            },
            {
              label: sl ? 'Stav na mesec' : 'Bets per month',
              val: String(betsPerMonth),
              min: 10,
              max: 150,
              step: 1,
              v: betsPerMonth,
              set: setBetsPerMonth,
            },
            {
              label: sl ? 'Uspešnost zadetkov' : 'Hit rate',
              val: `${winRate.toFixed(1)} %`,
              min: 30,
              max: 85,
              step: 0.5,
              v: winRate,
              set: setWinRate,
            },
            {
              label: sl ? 'Povprečna kvota' : 'Average odds',
              val: avgOdds.toFixed(2),
              min: 1.5,
              max: 4.0,
              step: 0.05,
              v: avgOdds,
              set: setAvgOdds,
            },
            {
              label: sl ? 'Obdobje' : 'Period',
              val: `${months} ${sl ? 'mes.' : 'mo'}`,
              min: 1,
              max: 36,
              step: 1,
              v: months,
              set: setMonths,
            },
          ].map((s) => (
            <div key={s.label} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--soft)]">{s.label}</span>
                <b className="mono text-[var(--acc)]">{s.val}</b>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.v}
                onChange={(e) => s.set(parseFloat(e.target.value))}
                className="w-full accent-[var(--acc)] cursor-pointer"
              />
            </div>
          ))}

          <p className="text-xs text-[var(--mut)] pt-2 border-t border-[var(--line)]">
            {sl
              ? 'Končni bankroll = B₀ × (1 + 0,01 × N × (p·(k−1) − (1−p)))^meseci. Izračun pričakovane vrednosti, ne napoved.'
              : 'Final bankroll = B₀ × (1 + 0.01 × N × (p·(k−1) − (1−p)))^months. Expected-value projection, not a guarantee.'}
          </p>
        </div>
      </div>
    </div>
  );
};
