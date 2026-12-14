import React from 'react';
import { X } from 'lucide-react';
import { DataSource, Lang, OddsFormat } from '../lib/edgeEngine';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  modeSetting: 'dark' | 'light' | 'auto';
  onChangeMode: (m: 'dark' | 'light' | 'auto') => void;
  oddsFmt: OddsFormat;
  onChangeOddsFmt: (f: OddsFormat) => void;
  source: DataSource;
  onChangeSource: (s: DataSource) => void;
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
  source,
  onChangeSource,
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
          {/* Source */}
          <div>
            <div className="text-xs font-bold text-[var(--mut)] mb-1.5">
              {sl ? 'Vir podatkov' : 'Data source'}
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--panel2)] border border-[var(--line2)] text-xs font-bold">
              {(['live', 'demo'] as DataSource[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSource(s)}
                  className={`py-2 rounded-lg uppercase mono cursor-pointer ${
                    source === s ? 'edge-btn-primary' : 'text-[var(--mut)] hover:text-[var(--txt)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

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
