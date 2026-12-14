import React, { useEffect, useRef, useState } from 'react';
import { Lang } from '../lib/edgeEngine';
import { getRxUser, mountRxCloud, onRxChange } from '../lib/rxCloud';

interface RxLoginSlotProps {
  id?: string;
  className?: string;
}

export const RxLoginSlot: React.FC<RxLoginSlotProps> = ({ id, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ref.current) {
      mountRxCloud(ref.current);
    }
  }, []);

  if (id) {
    return <div id={id} ref={ref} className={`rxlogin shrink-0 ${className}`} />;
  }
  return <div ref={ref} data-rx-login className={`rxlogin shrink-0 ${className}`} />;
};

interface RxAccountCardProps {
  lang: Lang;
}

export const RxAccountCard: React.FC<RxAccountCardProps> = ({ lang }) => {
  const sl = lang === 'sl';
  const [email, setEmail] = useState<string | null>(() => getRxUser()?.email || null);
  const slotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (slotRef.current) {
      mountRxCloud(slotRef.current);
    }
    const sync = () => {
      setEmail(getRxUser()?.email || null);
      if (slotRef.current) mountRxCloud(slotRef.current);
    };
    const unsub = onRxChange(sync);
    sync();
    return unsub;
  }, []);

  return (
    <div className="edge-card p-5" data-authcard>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-[200px] flex-1 space-y-1">
          <div className="text-base font-extrabold text-[var(--txt)]">
            {sl ? 'RAXDEV račun' : 'RAXDEV account'}
          </div>
          <div className="text-xs sm:text-sm text-[var(--mut)]">
            {email
              ? `${sl ? 'Prijavljen:' : 'Signed in:'} ${email}`
              : sl
                ? 'En račun za vse RAXDEV aplikacije.'
                : 'One account for all RAXDEV apps.'}
          </div>
          <p className="text-xs text-[var(--dim)] leading-relaxed pt-0.5">
            {sl
              ? 'Denarnica, igrane in spremljane stave se shranijo v oblak in so na voljo na vseh tvojih napravah. Brez prijave vse deluje, podatki pa ostanejo samo na tej napravi.'
              : 'Your wallet, played and tracked bets are saved to the cloud and available on all your devices. Everything works without signing in, but data stays on this device only.'}
          </p>
        </div>
        <div ref={slotRef} data-rx-login className="rxlogin shrink-0" />
      </div>
    </div>
  );
};
