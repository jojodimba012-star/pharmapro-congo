interface PharmacyWatermarkProps {
  variant?: 'default' | 'login';
}

export function PharmacyWatermark({ variant = 'default' }: PharmacyWatermarkProps) {
  const opacityClass =
    variant === 'login'
      ? 'opacity-[0.10] dark:opacity-[0.10]'
      : 'opacity-[0.12] dark:opacity-[0.15]';

  return (
    <div
      aria-hidden="true"
      className={`no-print fixed inset-0 z-0 pointer-events-none select-none flex items-center justify-center overflow-hidden ${opacityClass}`}
    >
      <svg
        viewBox="0 0 320 340"
        className="w-[290px] sm:w-[340px] lg:w-[360px] h-auto text-[#0E7A4D] dark:text-[#D1FAE5]"
        fill="none"
      >
        {/* Cadre carré arrondi discret façon logo officiel */}
        <rect
          x="36"
          y="16"
          width="248"
          height="248"
          rx="48"
          stroke="currentColor"
          strokeWidth="8"
        />
        {/* Croix officielle PharmaPro Congo */}
        <path
          d="M132 56a14 14 0 0 1 14-14h28a14 14 0 0 1 14 14v56h56a14 14 0 0 1 14 14v28a14 14 0 0 1-14 14h-56v56a14 14 0 0 1-14 14h-28a14 14 0 0 1-14-14v-56H76a14 14 0 0 1-14-14v-28a14 14 0 0 1 14-14h56V56Z"
          fill="currentColor"
        />
        {/* Ruban dynamique diagonal inspiré du logo officiel */}
        <path
          d="M66 206C124 166 192 114 254 62"
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        {/* Texte PharmaPro CONGO sous la croix */}
        <text
          x="160"
          y="302"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="800"
          fontSize="36"
          letterSpacing="-0.5"
        >
          PharmaPro
        </text>
        <text
          x="160"
          y="328"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="700"
          fontSize="16"
          letterSpacing="8"
        >
          CONGO
        </text>
      </svg>
    </div>
  );
}
