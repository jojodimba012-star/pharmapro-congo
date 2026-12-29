import { LOGO_URL } from '../types';

export function PharmacyCrossMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <rect width="40" height="40" rx="10" fill="#ECF6F1" />
      <path
        d="M16 9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v7h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7v7a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-7H9a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h7V9Z"
        fill="#0E7A4D"
      />
      <path
        d="M9 28.5C15.5 24 23.5 18 31 11.5"
        stroke="#D4AF37"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OfficialLogoCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-card border border-line rounded-2xl overflow-hidden flex items-center justify-center p-4 sm:p-6 ${className}`}
    >
      <div className="bg-white rounded-xl p-3 flex items-center justify-center">
        <img
          src={LOGO_URL}
          alt="Logo officiel PharmaPro Congo avec croix verte de pharmacie"
          referrerPolicy="no-referrer"
          className="w-full h-full max-w-[390px] max-h-[390px] object-contain"
        />
      </div>
    </div>
  );
}
