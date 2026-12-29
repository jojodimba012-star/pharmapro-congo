import { Home, Store, Tag } from 'lucide-react';
import { TopView } from '../types';
import { CongoFlag } from './CongoFlag';

interface DiscreetAdminFooterProps {
  onNavigate: (view: TopView) => void;
  className?: string;
}

export function DiscreetAdminFooter({
  onNavigate,
  className = '',
}: DiscreetAdminFooterProps) {
  const goToTarifs = () => {
    window.dispatchEvent(new CustomEvent('pharmapro:goto-tarifs'));
  };

  return (
    <footer
      className={`relative z-10 no-print w-full border-t border-line bg-subtle/80 py-4 px-4 flex flex-col items-center gap-2.5 ${className}`}
    >
      <nav
        aria-label="Navigation du bas"
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs sm:text-sm"
      >
        <button
          type="button"
          onClick={() => {
            onNavigate('accueil');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-card text-title hover:border-[#0E7A4D] hover:text-[#0E7A4D] dark:hover:text-[#6EE7B7] font-semibold transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Accueil</span>
        </button>
        <button
          type="button"
          onClick={goToTarifs}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37] bg-card text-[#9A7409] dark:text-[#FACC15] hover:bg-[#D4AF37]/10 font-bold transition-colors cursor-pointer"
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span>Tarifs</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('pharmapro')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-card text-title hover:border-[#0E7A4D] hover:text-[#0E7A4D] dark:hover:text-[#6EE7B7] font-semibold transition-colors cursor-pointer"
        >
          <Store className="w-3.5 h-3.5 shrink-0" />
          <span>Pharmacie</span>
        </button>
      </nav>

      <p className="text-[11px] text-muted text-center inline-flex items-center justify-center gap-1.5">
        <CongoFlag className="w-4 h-3" />
        <span>Fait au Congo, pour les pharmacies du Congo</span>
      </p>

      <button
        type="button"
        onClick={() => onNavigate('superadmin')}
        className="text-[10px] leading-none text-[#A3AEA8] dark:text-[#4F665B] hover:text-muted transition-colors cursor-pointer select-none"
      >
        Admin
      </button>
    </footer>
  );
}
