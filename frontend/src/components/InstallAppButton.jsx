import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import {
  getPwaInstallState,
  subscribePwaInstall,
  triggerPwaInstall,
} from '../utils/pwaInstall';

export default function InstallAppButton({ variant = 'header' }) {
  const [installState, setInstallState] = useState(() => getPwaInstallState());
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => subscribePwaInstall(setInstallState), []);

  if (installState.isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const result = await triggerPwaInstall();
    if (result.outcome === 'manual') {
      setShowGuide(true);
    }
  };

  const buttonClass =
    variant === 'landing'
      ? 'py-3.5 px-7 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 font-semibold text-lg border border-emerald-500/35 hover:scale-[1.02] transition-all duration-200 shadow-lg shadow-emerald-500/10 inline-flex items-center justify-center gap-2.5'
      : variant === 'subtle'
      ? 'w-full py-2 px-4 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all'
      : 'py-1.5 px-3 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-sm';

  const label =
    variant === 'landing'
      ? 'Install App'
      : variant === 'subtle'
      ? 'Download / Install UrbanBridge App'
      : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={buttonClass}
        title="Install UrbanBridge as an app on your device"
      >
        <Download className={variant === 'landing' ? 'w-5 h-5 text-emerald-400' : 'w-3.5 h-3.5 text-emerald-400'} />
        <span>{label}</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
            <div className="w-full max-w-md p-6 rounded-2xl glass-modal space-y-4 text-left">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-white">
                      Install UrbanBridge App
                    </h3>
                    <p className="text-xs text-slate-400">
                      Add to your home screen or desktop for quick access
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-300 transition-colors"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {installState.isIos ? (
                <ol className="space-y-2.5 text-sm text-slate-200 bg-white/[0.03] border border-white/10 rounded-xl p-4">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-orange-400">1.</span>
                    <span>
                      Tap the <Share className="inline w-4 h-4 mx-0.5 text-emerald-400" /> <strong>Share</strong> button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-orange-400">2.</span>
                    <span>
                      Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-sm text-slate-200 bg-white/[0.03] border border-white/10 rounded-xl p-4">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-orange-400">1.</span>
                    <span>
                      Look for the <strong>Install</strong> icon in your browser address bar, or open the browser menu (<strong>⋮</strong> / <strong>⋯</strong>).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-orange-400">2.</span>
                    <span>
                      Select <strong>Install UrbanBridge</strong> (or <strong>Add to Home screen</strong> on Android) to download and launch it as a standalone app.
                    </span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-orange-600/80 hover:bg-orange-600 border border-orange-500/30 text-white text-sm font-semibold transition-all"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
