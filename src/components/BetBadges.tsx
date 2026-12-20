import React from 'react';
import type { Lang } from '../lib/edgeEngine';

/** Enotne značke stave po celotni strani: IGRANO / SPREMLJANO, SCORE in izid (DOBLJENA / IZGUBLJENA / VOID / V TEKU). */
const base = 'inline-block mono text-[10.5px] font-extrabold px-2 py-0.5 rounded-md border whitespace-nowrap';

export function KindBadge({ tracked, lang }: { tracked: boolean; lang: Lang }) {
  const sl = lang === 'sl';
  return (
    <span className={`${base} ${tracked ? 'border-[#4F8CFF]/60 text-[#4F8CFF]' : 'border-[#3CCB7F]/60 text-[#3CCB7F]'}`}>
      {tracked ? (sl ? 'SPREMLJANO' : 'TRACKED') : sl ? 'IGRANO' : 'PLAYED'}
    </span>
  );
}

export function ScoreBadge({ sc }: { sc?: number | null }) {
  if (!sc || sc <= 0) return null;
  return <span className={`${base} border-[var(--line2)] text-[var(--soft)]`}>SCORE {sc}</span>;
}

export function ResultBadge({ res, lang }: { res: string; lang: Lang }) {
  const sl = lang === 'sl';
  const [txt, cls] =
    res === 'won'
      ? ['✓ ' + (sl ? 'DOBLJENA' : 'WON'), 'bg-[#3CCB7F]/15 border-[#3CCB7F] text-[#3CCB7F]']
      : res === 'lost'
        ? ['✗ ' + (sl ? 'IZGUBLJENA' : 'LOST'), 'bg-[#F04B4B]/12 border-[#F04B4B] text-[#F04B4B]']
        : res === 'void'
          ? ['VOID', 'bg-[#E5C34A]/12 border-[#E5C34A] text-[#E5C34A]']
          : [sl ? 'V TEKU' : 'OPEN', 'border-[var(--line2)] text-[var(--mut)]'];
  return <span className={`inline-block mono text-[10.5px] font-extrabold px-2.5 py-1 rounded-lg border whitespace-nowrap ${cls}`}>{txt}</span>;
}
