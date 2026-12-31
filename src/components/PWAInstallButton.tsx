import React, { useState } from 'react';
import { Download, FolderDown, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  return (
    <>
      <div className="flex items-center gap-1 shrink-0">
        <a
          href="/sm-audio-android-src.zip"
          download="sm-audio-android-src.zip"
          className={`flex items-center gap-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-100 cursor-pointer whitespace-nowrap transition-colors ${
            compact ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px] font-medium'
          }`}
          title="Download APK & AAB-ready SM AUDIO source package (.zip)"
        >
          <FolderDown className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span>{compact ? 'SRC' : 'Download SRC'}</span>
        </a>

        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className={`flex items-center gap-1 rounded bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/60 text-cyan-100 cursor-pointer whitespace-nowrap transition-colors ${
              compact ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px] font-medium'
            }`}
            title="Install SM AUDIO as an Android/Desktop app"
          >
            <Download className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            <span>{compact ? 'App' : 'Install App'}</span>
          </button>
        )}

        {!isInstalled && !isInstallable && (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className={`flex items-center gap-1 rounded bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 cursor-pointer whitespace-nowrap transition-colors ${
              compact ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px] font-medium'
            }`}
            title="How to build SM AUDIO .apk & Play Console .aab"
          >
            <Smartphone className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            <span>APK/AAB</span>
          </button>
        )}
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-[#0c1220] border border-white/15 p-5 shadow-2xl text-slate-200 select-text"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold tracking-wide text-white uppercase">
              SM AUDIO — Build .APK &amp; .AAB
            </h3>
            {isIOS ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Tap <strong>Add to Home Screen</strong> to install SM AUDIO fullscreen.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                <p>
                  This preview sandbox cannot compile signed Android binaries directly, so the{' '}
                  <strong>SRC</strong> zip includes the full source,{' '}
                  <code className="text-cyan-200">capacitor.config.ts</code>,{' '}
                  <code className="text-cyan-200">APK_BUILD_GUIDE.md</code>, and a ready{' '}
                  <code className="text-cyan-200">.github/workflows/android-build.yml</code> that
                  outputs both <code className="text-amber-200">.apk</code> and Play Console{' '}
                  <code className="text-amber-200">.aab</code>.
                </p>
                <pre className="rounded-lg bg-[#050811] border border-white/10 p-2.5 text-[10px] font-mono-num text-cyan-200 overflow-x-auto">
{`npm install && npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android && npx cap sync android
cd android && ./gradlew assembleDebug bundleRelease`}
                </pre>
                <p className="text-[11px] text-slate-400">
                  Outputs <code className="text-amber-200">app-debug.apk</code> for direct mobile
                  testing and <code className="text-amber-200">app-release.aab</code> for Google
                  Play Console (or push to GitHub to build automatically without Android Studio).
                </p>
              </div>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <a
                href="/sm-audio-android-src.zip"
                download="sm-audio-android-src.zip"
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Download SRC (.zip)
              </a>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
