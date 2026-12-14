import React, { useState } from 'react';
import { Bell, CheckCircle2, Download, WifiOff, X } from 'lucide-react';
import { Lang } from '../lib/edgeEngine';
import { useNotifications, useOnlineStatus, usePWAInstall } from '../lib/usePWA';
import { EdgeLogo } from './Visuals';

export const PWAInstallButton: React.FC<{ lang: Lang }> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const sl = lang === 'sl';

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-3 py-2 rounded-full border border-[var(--acc)]/50 bg-[var(--hl)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-[var(--onacc)] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
        title={sl ? 'Namesti Edge 1X2 na začetni zaslon' : 'Install Edge 1X2 to home screen'}
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{sl ? 'Namesti' : 'Install'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="px-3 py-2 rounded-full border border-[var(--line2)] bg-[var(--card)] hover:border-[var(--acc)] text-[var(--txt)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          title={sl ? 'Namesti na iPhone / iPad' : 'Install on iOS'}
        >
          <Download className="w-3.5 h-3.5 text-[var(--acc)]" />
          <span className="hidden sm:inline">{sl ? 'Namesti' : 'Install'}</span>
        </button>

        {showGuide && (
          <InstallGuideModal lang={lang} isIOS={true} onClose={() => setShowGuide(false)} />
        )}
      </>
    );
  }

  return null;
};

const InstallGuideModal: React.FC<{
  lang: Lang;
  isIOS: boolean;
  onClose: () => void;
}> = ({ lang, isIOS, onClose }) => {
  const sl = lang === 'sl';
  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm p-4 flex items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="edge-card w-full max-w-sm p-6 space-y-4 bg-[var(--solid)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EdgeLogo size={38} />
            <div>
              <h3 className="text-base font-extrabold text-[var(--txt)]">
                {sl ? 'Namesti Edge 1X2' : 'Install Edge 1X2'}
              </h3>
              <p className="text-xs text-[var(--mut)]">by RAXDEV</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-[var(--line2)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[var(--soft)] leading-relaxed">
          {isIOS
            ? sl
              ? 'Na iPhonu ali iPadu: v Safariju tapni gumb Deli (kvadrat s puščico navzgor) in izberi Dodaj na začetni zaslon.'
              : 'On iPhone or iPad: tap Share in Safari toolbar, then tap Add to Home Screen.'
            : sl
              ? 'Odpri meni brskalnika (⋮) in izberi Namesti aplikacijo / Dodaj na začetni zaslon. Odpre se kot prava aplikacija z ikono ščita 1X2.'
              : 'Open the browser menu (⋮) and choose Install app / Add to Home screen.'}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl edge-btn-primary text-xs font-extrabold cursor-pointer"
        >
          {sl ? 'Razumem' : 'Got it'}
        </button>
      </div>
    </div>
  );
};

export const PWAInstallAndNotifCards: React.FC<{
  lang: Lang;
  dataUpdated?: string;
}> = ({ lang, dataUpdated }) => {
  const sl = lang === 'sl';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { permission, requestPermission, sendTestNotification } = useNotifications(lang, dataUpdated);
  const [showGuide, setShowGuide] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) return;
    } else {
      setShowGuide(true);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {/* Install Card */}
      <div className="edge-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <EdgeLogo size={42} />
          <div className="min-w-0">
            <b className="text-sm font-extrabold text-[var(--txt)] block">
              {sl ? 'Namesti aplikacijo' : 'Install app'}
            </b>
            <p className="text-xs text-[var(--mut)] mt-0.5 leading-relaxed">
              {sl
                ? 'Dodaj Edge 1X2 na začetni zaslon z ikono ščita 1X2 – odpira se brez brskalnika.'
                : 'Add Edge 1X2 to your home screen with the 1X2 shield icon.'}
            </p>
          </div>
        </div>
        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3CCB7F] shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            {sl ? 'Nameščeno' : 'Installed'}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleInstallClick}
            className="edge-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{sl ? 'Namesti' : 'Install'}</span>
          </button>
        )}
      </div>

      {/* Notifications Card */}
      <div className="edge-card p-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <span className="w-10 h-10 rounded-xl bg-[var(--hl)] text-[var(--acc)] border border-[var(--acc)]/35 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <b className="text-sm font-extrabold text-[var(--txt)] block">
                {sl ? 'Obvestila o rezultatih' : 'Result notifications'}
              </b>
              <p className="text-xs text-[var(--mut)] mt-0.5 leading-relaxed">
                {sl
                  ? 'Prejmi obvestilo ob 08:08 / 14:14 ob novih kandidatih in ob obračunu rezultatov.'
                  : 'Get alerted at 08:08 / 14:14 for new picks and when matches settle.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {permission === 'granted' ? (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3CCB7F]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {sl ? 'Vklopljeno' : 'Enabled'}
                </span>
                <button
                  type="button"
                  onClick={sendTestNotification}
                  className="px-3 py-1.5 rounded-xl border border-[var(--line2)] bg-[var(--panel2)] hover:border-[var(--acc)] text-xs font-bold text-[var(--txt)] cursor-pointer transition-colors whitespace-nowrap"
                >
                  {sl ? 'Testno obvestilo' : 'Test notification'}
                </button>
              </>
            ) : permission === 'denied' || permission === 'unsupported' ? null : (
              <button
                type="button"
                onClick={requestPermission}
                className="edge-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{sl ? 'Vklopi obvestila' : 'Enable notifications'}</span>
              </button>
            )}
          </div>
        </div>
        <p className="text-[11px] text-[var(--dim)]">
          {permission === 'denied'
            ? sl
              ? 'Obvestila so blokirana v brskalniku. Dovoli jih v nastavitvah spletne strani.'
              : 'Notifications are blocked in your browser. Allow them in site settings.'
            : permission === 'unsupported'
              ? sl
                ? 'Ta brskalnik ne podpira obvestil.'
                : 'This browser does not support notifications.'
              : sl
                ? 'Obvestila uporabljajo enotno ikono ščita 1X2 in delujejo najbolje, ko je aplikacija nameščena.'
                : 'Notifications display the unified 1X2 shield icon and work best when installed.'}
        </p>
      </div>

      {showGuide && (
        <InstallGuideModal lang={lang} isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </div>
  );
};

export const OfflineIndicator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  const sl = lang === 'sl';
  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[var(--amber)]/40 bg-[var(--solid)] px-3 py-2 text-xs font-bold text-[var(--amber)] shadow-xl">
      <WifiOff className="w-3.5 h-3.5" />
      <span>{sl ? 'Brez povezave – predpomnjeni podatki' : 'Offline – using cached data'}</span>
    </div>
  );
};
