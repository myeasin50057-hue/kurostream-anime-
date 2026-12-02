import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  label?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  label = 'Install App',
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span className="whitespace-nowrap">Installed as App</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#E53935] font-medium text-white transition hover:bg-[#D32F2F] whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1A1D27] font-medium text-[#F5F5F7] transition hover:bg-[#232735] whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <Smartphone className="h-4 w-4 shrink-0 text-[#E53935]" />
        <span>{isIOS ? 'Install on iOS' : label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#13151C] p-6 shadow-2xl">
            <h3
              id="pwa-guide-title"
              className="font-display text-lg font-semibold text-white"
            >
              Install KuroStream on Your Device
            </h3>
            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[#9CA3AF]">
                <li>1. Tap the Share button in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Tap Add to launch KuroStream in full-screen app mode.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[#9CA3AF]">
                <li>1. Open your browser menu (three dots in Chrome or Edge).</li>
                <li>2. Choose Install App or Add to Home Screen.</li>
                <li>3. To package as an Android .apk for Telegram sharing, enter this live site URL into PWABuilder after publishing.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-lg bg-[#E53935] py-2.5 text-sm font-medium text-white transition hover:bg-[#D32F2F]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
