import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { LOGO_URL } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showHelp, setShowHelp] = useState(false);

  // Déjà installée en mode plein écran standalone : on masque le bouton
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
      return;
    }
    setShowHelp(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="px-6 py-3.5 rounded-xl bg-[#0E7A4D] hover:bg-[#0A5E3B] text-white border-2 border-[#D4AF37] font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-sm transition-colors"
      >
        <Download className="w-4 h-4 text-[#FACC15] shrink-0" />
        <span>Télécharger l’Application</span>
      </button>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="bg-card text-body border border-[#D4AF37]/70 rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#D4AF37]/60 p-1 flex items-center justify-center shrink-0">
                  <img
                    src={LOGO_URL}
                    alt="PharmaPro Congo"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <div>
                  <h3
                    id="pwa-install-title"
                    className="text-base font-bold text-title"
                  >
                    Installer PharmaPro Congo
                  </h3>
                  <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Application plein écran</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-emerald-brand-soft border border-emerald-brand-border p-4 text-sm text-body leading-relaxed space-y-2.5 text-left">
              <p>
                <strong className="text-[#0E7A4D] dark:text-[#6EE7B7]">
                  Sur Android :
                </strong>{' '}
                clique sur les 3 points en haut puis Ajouter à l’écran d’accueil.
              </p>
              <p>
                <strong className="text-[#9A7409] dark:text-[#FACC15]">
                  Sur iPhone :
                </strong>{' '}
                clique sur Partager puis Sur l’écran d’accueil.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="w-full gold-btn btn-focus py-3 px-4 rounded-xl text-sm font-bold cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}
