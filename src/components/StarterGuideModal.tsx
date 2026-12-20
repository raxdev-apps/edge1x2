import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { Lang } from '../lib/edgeEngine';

interface StarterGuideModalProps {
  open: boolean;
  onClose: (markSeen?: boolean) => void;
  onGoToTab: (tab: 'scanner' | 'journal') => void;
  lang: Lang;
}

export const StarterGuideModal: React.FC<StarterGuideModalProps> = ({
  open,
  onClose,
  onGoToTab,
  lang,
}) => {
  const [step, setStep] = useState(0);
  if (!open) return null;
  const sl = lang === 'sl';

  const cards = sl
    ? [
        {
          title: 'Kaj dela Edge 1X2?',
          body: 'Aplikacija pregleda prihajajoče nogometne tekme in na trgih 1 (domači), 2 (gostje), 1X ter X2 išče kvote ≥ 2.00, pri katerih ima naš statistični model merljivo prednost pred stavnico.',
          exampleLabel: 'Primer trga',
          exampleValue: 'X2 @ 2.05 · Gostje ne izgubijo',
          note: 'Ne igraš na slepo ali po občutku — vsaka tekma mora prestati 5 strogih filtrov.',
        },
        {
          title: 'Kaj pomeni Score 83 / 100?',
          body: 'Edge Score je skupna ocena moči signala od 0 do 100. Sešteva formo zadnjih 6 tekem (splošno in doma/gostje), razliko v točkah na tekmo (PPG), gol razliko in pričakovani donos (EV).',
          exampleLabel: 'Prag za vstop',
          exampleValue: 'Score ≥ 68 / 100 (83/100 = zelo močan signal)',
          note: 'Če je Score pod 68, model tekmo samodejno zavrne in prikaže razlog (npr. »PPG pod 1.83«).',
        },
        {
          title: 'Kaj je KVALIFICIRAN SIGNAL · 1.00 R (10.46 €)?',
          body: 'Ko je napis zelen (KVALIFICIRAN SIGNAL), je stava prestala vseh 5 pogojev. Vložek je vedno 1.00 R – ne glede na Score ali kvoto.',
          exampleLabel: 'Izračun vložka',
          exampleValue: '1R = 1 % bankrolla · vsaka kvalificirana stava → 1.00 R = 10.46 €',
          note: 'Score določa samo, ali je stava kvalificirana (≥ 68). Na višino vložka ne vpliva – fiksni 1R pomeni, da je rezultat v R hkrati tudi ROI.',
        },
        {
          title: 'Poštena kvota, Rob modela in Prilagojen EV',
          body: '»Poštena kvota« je cena, pri kateri bi bila stava na ničli po našem modelu. »Rob modela« pove, za koliko odstotnih točk je naša ocena višja od stavnice. »Prilagojen EV« pa združi 40 % našega modela in 60 % povprečja trga.',
          exampleLabel: 'Današnji izbor (največ 5)',
          exampleValue: 'Rob ≥ +3.0 % · Prilagojen EV ≥ +2.0 %',
          note: 'V zgornji izbor pride največ 5 tekem dnevno z najvišjim prilagojenim EV.',
        },
        {
          title: 'Kako začneš testirati v živo?',
          body: 'Na vsaki kartici imaš seznam do 10 različnih stavnic z najvišjimi kvotami (prve 3 vidne takoj, ostale pod »Pokaži vse«). Klikni »Odigraj« neposredno ob stavnici ali spodaj vpiši kvoto svoje stavnice; za opazovanje brez vložka klikni »Samo spremljaj«.',
          exampleLabel: 'Kalibracija',
          exampleValue: 'Igrano in spremljano v zavihku Rezultati',
          note: 'Vsaka stava shrani stavnico, verjetnost modela, tržno verjetnost in Score, da čez nekaj mesecev preveriš natančnost modela.',
        },
      ]
    : [
        {
          title: 'What does Edge 1X2 do?',
          body: 'It scans upcoming football matches across 1, 2, 1X, and X2 markets for odds ≥ 2.00 where our statistical model finds a measurable edge over the bookmaker.',
          exampleLabel: 'Market example',
          exampleValue: 'X2 @ 2.05 · Away or Draw',
          note: 'No guesswork — every fixture must clear 5 strict filters.',
        },
        {
          title: 'What does Score 83 / 100 mean?',
          body: 'Edge Score is a 0–100 composite rating combining 6-match overall and home/away form, PPG gap, goal difference, and expected value (EV).',
          exampleLabel: 'Entry threshold',
          exampleValue: 'Score ≥ 68 / 100 (83/100 = high-conviction signal)',
          note: 'Anything below 68 is automatically rejected with the exact reason listed.',
        },
        {
          title: 'What is QUALIFIED SIGNAL · 1.00 R (€10.46)?',
          body: 'A green Qualified Signal means all 5 rules passed. The stake is always a flat 1.00 R, regardless of Score or odds.',
          exampleLabel: 'Stake math',
          exampleValue: '1R = 1% bankroll · every qualified bet → 1.00 R = €10.46',
          note: 'Score only decides whether a bet qualifies (≥ 68). It does not change the stake – flat 1R means your result in R is also your ROI.',
        },
        {
          title: 'Fair Odds, Model Edge & Adjusted EV',
          body: 'Fair odds show the break-even price of our model. Model Edge is the probability gap vs the bookmaker. Adjusted EV blends 40% model + 60% market fair odds.',
          exampleLabel: 'Daily Top 5',
          exampleValue: 'Model Edge ≥ +3.0% · Adjusted EV ≥ +2.0%',
          note: 'Only up to 5 highest adjusted-EV picks enter the daily selection.',
        },
        {
          title: 'How to test live',
          body: 'Each card ranks up to 10 bookmakers by highest price (top 3 visible, rest expandable). Click Play directly on a bookmaker row or enter your local bookmaker price below, or click Track to record without staking.',
          exampleLabel: 'Calibration',
          exampleValue: 'Track hit rate vs model probability in Results',
          note: 'Every bet stores bookmaker, model p, market p, adjusted EV, and Edge Score.',
        },
      ];

  const cur = cards[step];
  const isLast = step === cards.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-4 overflow-y-auto flex items-start justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(true);
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="edge-card w-full max-w-md p-6 mt-8 sm:mt-14 space-y-5 bg-[var(--solid)]">
        <div className="flex items-center justify-between gap-3">
          <span className="mono text-xs font-extrabold uppercase tracking-wider text-[var(--acc)]">
            {sl ? `Začetni vodič · ${step + 1} / ${cards.length}` : `Starter guide · ${step + 1} / ${cards.length}`}
          </span>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="text-xs font-semibold text-[var(--mut)] hover:text-[var(--txt)] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{isLast ? (sl ? 'Zapri' : 'Close') : sl ? 'Preskoči' : 'Skip'}</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl edge-btn-primary mono font-extrabold text-lg flex items-center justify-center">
            {step + 1}
          </div>
          <h2 className="text-xl font-extrabold text-[var(--txt)]">{cur.title}</h2>
          <p className="text-sm text-[var(--soft)] leading-relaxed">{cur.body}</p>

          <div className="edge-surface p-3.5 space-y-1">
            <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--mut)]">
              {cur.exampleLabel}
            </div>
            <div className="mono text-sm font-bold text-[var(--amber)]">{cur.exampleValue}</div>
          </div>

          <p className="text-xs text-[var(--mut)]">{cur.note}</p>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-1.5 py-1">
          {cards.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Korak ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === step ? 'w-6 bg-[var(--acc)]' : 'w-2 bg-[var(--line2)]'
              }`}
            />
          ))}
        </div>

        {isLast ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose(true);
                onGoToTab('scanner');
              }}
              className="edge-btn-primary py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{sl ? 'Na kandidate' : 'Open Candidates'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose(true);
                onGoToTab('journal');
              }}
              className="py-2.5 px-4 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs sm:text-sm font-bold cursor-pointer"
            >
              {sl ? 'Nastavi bankroll' : 'Set Bankroll'}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{sl ? 'Nazaj' : 'Back'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(cards.length - 1, s + 1))}
              className="edge-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{sl ? 'Naprej' : 'Next'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
