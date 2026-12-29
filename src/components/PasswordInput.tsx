import { ReactNode, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  leftIcon?: ReactNode;
  inputClassName?: string;
  ariaLabel?: string;
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder = 'Saisissez votre mot de passe',
  autoFocus = false,
  autoComplete = 'off',
  leftIcon,
  inputClassName = '',
  ariaLabel,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      {leftIcon && (
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
          {leftIcon}
        </div>
      )}
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label={ariaLabel}
        className={`w-full ${leftIcon ? 'pl-10' : 'pl-3.5'} pr-14 py-3 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D] ${
          visible ? 'font-mono font-semibold text-title tracking-wide' : ''
        } ${inputClassName}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl flex items-center justify-center text-[#0E7A4D] dark:text-[#FACC15] hover:bg-emerald-brand-soft active:scale-95 transition-colors cursor-pointer"
      >
        {visible ? (
          <EyeOff className="w-5 h-5" />
        ) : (
          <Eye className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}
