interface CongoFlagProps {
  className?: string;
}

export function CongoFlag({ className = 'w-5 h-3.5' }: CongoFlagProps) {
  return (
    <svg
      viewBox="0 0 3 2"
      role="img"
      aria-label="Drapeau du Congo"
      className={`inline-block rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.18)] shrink-0 ${className}`}
    >
      <rect width="3" height="2" fill="#009543" />
      <polygon points="0,2 2,0 3,0 1,2" fill="#FBDE4A" />
      <polygon points="1,2 3,0 3,2" fill="#DC241F" />
    </svg>
  );
}
