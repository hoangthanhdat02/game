import type { WerewolfRole } from '@ma-soi/shared';

export function RoleBadgeSvg({
  role,
  className = 'h-14 w-14',
}: {
  role: WerewolfRole;
  className?: string;
}): React.JSX.Element {
  switch (role) {
    case 'WEREWOLF':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#3B1920" stroke="#D94848" strokeWidth="2.5" />
          <path d="M18 20l7 10h14l7-10-3 17-11 10-11-10-3-17z" fill="#D94848" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="26" cy="34" r="2.6" fill="#F0BE5C" />
          <circle cx="38" cy="34" r="2.6" fill="#F0BE5C" />
        </svg>
      );
    case 'ALPHA_WOLF':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2F0F17" stroke="#F0BE5C" strokeWidth="2.5" />
          <path d="M22 14l4 6 6-8 6 8 4-6-2 9H24l-2-9z" fill="#F0BE5C" />
          <path d="M18 25l7 8h14l7-8-3 14-11 9-11-9-3-14z" fill="#D94848" stroke="#F4F0E8" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="26" cy="36" r="2.4" fill="#F0BE5C" />
          <circle cx="38" cy="36" r="2.4" fill="#F0BE5C" />
        </svg>
      );
    case 'WOLF_CUB':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#3E1E24" stroke="#E56B89" strokeWidth="2.5" />
          <path d="M21 23l6 8h10l6-8-2 13-9 8-9-8-2-13z" fill="#E56B89" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="27" cy="34" r="2.2" fill="#171D30" />
          <circle cx="37" cy="34" r="2.2" fill="#171D30" />
        </svg>
      );
    case 'WHITE_WOLF':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#1F2638" stroke="#F4F0E8" strokeWidth="2.5" />
          <path d="M18 20l7 10h14l7-10-3 17-11 10-11-10-3-17z" fill="#F4F0E8" stroke="#171D30" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="26" cy="34" r="2.6" fill="#D94848" />
          <circle cx="38" cy="34" r="2.6" fill="#D94848" />
        </svg>
      );
    case 'GUARD':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#172A36" stroke="#43A67B" strokeWidth="2.5" />
          <path d="M32 14l16 6v12c0 10-6.8 16.5-16 20-9.2-3.5-16-10-16-20V20l16-6z" fill="#43A67B" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 21v21M23 30h18" stroke="#F4F0E8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'SEER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#231D3B" stroke="#9370DB" strokeWidth="2.5" />
          <path d="M12 32s8-12 20-12 20 12 20 12-8 12-20 12-20-12-20-12z" fill="#9370DB" stroke="#F4F0E8" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="6" fill="#F0BE5C" stroke="#171D30" strokeWidth="2" />
        </svg>
      );
    case 'WITCH':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#212B26" stroke="#43A67B" strokeWidth="2.5" />
          <path d="M27 17h10v9l9 18a4 4 0 0 1-3.6 5.8H21.6A4 4 0 0 1 18 44l9-18v-9z" fill="#9370DB" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 39h20l3 6a2 2 0 0 1-1.8 2.8H20.8A2 2 0 0 1 19 45l3-6z" fill="#43A67B" />
          <circle cx="29" cy="43" r="1.8" fill="#F4F0E8" />
        </svg>
      );
    case 'HUNTER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#302418" stroke="#F0BE5C" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="14" fill="none" stroke="#F0BE5C" strokeWidth="2.8" />
          <circle cx="32" cy="32" r="5" fill="#D94848" />
          <path d="M32 11v10M32 43v10M11 32h10M43 32h10" stroke="#F4F0E8" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'CUPID':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#361B2A" stroke="#E56B89" strokeWidth="2.5" />
          <path d="M32 46s-15-9.2-15-19a8.5 8.5 0 0 1 15-5.3A8.5 8.5 0 0 1 47 27c0 9.8-15 19-15 19z" fill="#E56B89" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 44l32-24" stroke="#F0BE5C" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'ELDER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2A261E" stroke="#F0BE5C" strokeWidth="2.5" />
          <path d="M32 16l13 5v10c0 8.5-5.5 14-13 17-7.5-3-13-8.5-13-17V21l13-5z" fill="#F0BE5C" stroke="#F4F0E8" strokeWidth="1.6" />
          <text x="32" y="38" textAnchor="middle" fill="#171D30" fontSize="16" fontWeight="bold">2</text>
        </svg>
      );
    case 'MAYOR':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2B2418" stroke="#F0BE5C" strokeWidth="2.5" />
          <path d="M16 42l4-18 12 8 12-8 4 18H16z" fill="#F0BE5C" stroke="#F4F0E8" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'FOOL':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2A2036" stroke="#F0BE5C" strokeWidth="2.5" />
          <circle cx="32" cy="33" r="14" fill="#F0BE5C" stroke="#F4F0E8" strokeWidth="1.6" />
          <circle cx="27" cy="30" r="2.2" fill="#171D30" />
          <circle cx="37" cy="30" r="2.2" fill="#171D30" />
          <path d="M26 38c3 3.5 9 3.5 12 0" fill="none" stroke="#171D30" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'TANNER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2F231E" stroke="#E56B89" strokeWidth="2.5" />
          <path d="M22 20h20v6c0 9-4 14-10 17-6-3-10-8-10-17v-6z" fill="#A8B3CD" stroke="#F4F0E8" strokeWidth="1.6" />
          <path d="M26 30l3 3M29 30l-3 3M35 30l3 3M38 30l-3 3" stroke="#171D30" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'PIPER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#1F243B" stroke="#9370DB" strokeWidth="2.5" />
          <path d="M18 42l26-22" stroke="#F0BE5C" strokeWidth="5" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3" fill="#9370DB" />
          <circle cx="36" cy="18" r="2.5" fill="#E56B89" />
          <circle cx="42" cy="32" r="2.5" fill="#43A67B" />
        </svg>
      );
    case 'VILLAGER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#2A261E" stroke="#F0BE5C" strokeWidth="2.5" />
          <path d="M18 30l14-12 14 12v16a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2V30z" fill="#F0BE5C" stroke="#F4F0E8" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="28" y="36" width="8" height="12" rx="1" fill="#171D30" />
        </svg>
      );
  }
}
