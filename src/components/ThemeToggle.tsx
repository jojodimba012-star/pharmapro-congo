import { Moon, Sun } from 'lucide-react';

export type ThemeMode = 'light' | 'dark';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
      title={isDark ? 'Passer en mode Clair' : 'Passer en mode Sombre'}
      className="px-3 py-2 rounded-lg border border-white/30 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-[#FACC15] shrink-0" />
          <span>Clair</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-[#FCE7B0] shrink-0" />
          <span>Sombre</span>
        </>
      )}
    </button>
  );
}
