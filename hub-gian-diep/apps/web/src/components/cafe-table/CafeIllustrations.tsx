import type { CafeAvatarId, CafeDrinkId } from '@cafe-spy/shared';

export function DrinkCupIllustration({
  drinkId,
  className = 'h-7 w-7',
}: {
  drinkId: CafeDrinkId;
  className?: string;
}): React.JSX.Element {
  switch (drinkId) {
    case 'ca-phe-sua':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#EADAC3" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFFDF8" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8" fill="#5C3419" />
          <path d="M13 16c2-2 6-2 8 0" stroke="#F4E3C8" strokeWidth="2" strokeLinecap="round" fill="none" />
          <rect x="21" y="7" width="3" height="12" rx="1.5" transform="rotate(24 21 7)" fill="#C44528" stroke="#261911" strokeWidth="1.3" />
        </svg>
      );
    case 'bac-xiu':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#EFE2CE" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFF9F0" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8" fill="#C99A6B" />
          <circle cx="17" cy="17" r="4.2" fill="#FFFDF8" />
          <circle cx="19.5" cy="19.5" r="1.5" fill="#6E4320" />
        </svg>
      );
    case 'tra-dao':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#F2DFC7" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFF8EE" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8.2" fill="#D96B27" />
          <path d="M14 14a5 5 0 0 1 7 6z" fill="#FFB347" stroke="#261911" strokeWidth="1.2" />
          <circle cx="15" cy="21" r="1.7" fill="#5B8C5A" />
        </svg>
      );
    case 'matcha':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#E4E8D5" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFFDF8" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8.2" fill="#5D8C4E" />
          <path d="M14 18c1.5-2.5 6.5-2.5 8 0" stroke="#F5F9EE" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'tra-chanh':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#EFE7C8" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFFDF5" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8.2" fill="#D8B43C" />
          <circle cx="20" cy="16" r="3.5" fill="#8CBF4F" stroke="#261911" strokeWidth="1.2" />
        </svg>
      );
    case 'cacao':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M27 15h3.5a2.5 2.5 0 0 1 0 6H27" fill="#FFFDF8" stroke="#261911" strokeWidth="2" />
          <circle cx="17.5" cy="18" r="11" fill="#FFFDF8" stroke="#261911" strokeWidth="2" />
          <circle cx="17.5" cy="18" r="8.2" fill="#704225" />
          <circle cx="16" cy="16" r="1.6" fill="#FFFDF8" />
          <circle cx="19.5" cy="17.5" r="1.4" fill="#FFFDF8" />
        </svg>
      );
    case 'sinh-to-bo':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#E8ECD6" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="10.5" fill="#FFFDF8" stroke="#261911" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="8.2" fill="#8FB359" />
          <circle cx="18" cy="18" r="3.2" fill="#F9F5DC" />
        </svg>
      );
    case 'dua-tuoi':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="14" fill="#6D9B58" stroke="#261911" strokeWidth="2" />
          <circle cx="18" cy="18" r="8.5" fill="#F4EFE4" stroke="#261911" strokeWidth="1.6" />
          <circle cx="18" cy="18" r="5.5" fill="#DCE9E2" />
          <rect x="20" y="6" width="2.8" height="12" rx="1.4" transform="rotate(20 20 6)" fill="#C44528" stroke="#261911" strokeWidth="1.2" />
        </svg>
      );
  }
}

const AVATAR_PALETTE: Record<
  CafeAvatarId,
  { bg: string; hair: string; shirt: string; accessory: 'glasses' | 'hat' | 'headphones' | 'beret' | 'cap' | 'bun' | 'none' }
> = {
  barista: { bg: '#F4DFC8', hair: '#2D1E17', shirt: '#8B4A2B', accessory: 'none' },
  glasses: { bg: '#E5ECD8', hair: '#3B261D', shirt: '#2F6B4F', accessory: 'glasses' },
  'bucket-hat': { bg: '#F7E3C6', hair: '#261911', shirt: '#C44528', accessory: 'hat' },
  headphones: { bg: '#E4E7F1', hair: '#231A16', shirt: '#3A5A78', accessory: 'headphones' },
  beret: { bg: '#F5DDD9', hair: '#4A2B1D', shirt: '#A23E31', accessory: 'beret' },
  curly: { bg: '#EFE3CE', hair: '#2C1B12', shirt: '#B06810', accessory: 'none' },
  cap: { bg: '#E1ECE8', hair: '#261911', shirt: '#2E6259', accessory: 'cap' },
  bun: { bg: '#F6E2D3', hair: '#2D1C14', shirt: '#9A4B38', accessory: 'bun' },
  bandana: { bg: '#F2E7CF', hair: '#3A2318', shirt: '#C44528', accessory: 'hat' },
  bob: { bg: '#E7E2F0', hair: '#241814', shirt: '#5E4B7A', accessory: 'glasses' },
  hoodie: { bg: '#E6ECE2', hair: '#332018', shirt: '#496A4E', accessory: 'none' },
  floral: { bg: '#F8E4D4', hair: '#3E2519', shirt: '#C95B3C', accessory: 'beret' },
};

export function CharacterAvatarSvg({
  avatarId,
  className = 'h-10 w-10',
}: {
  avatarId: CafeAvatarId;
  className?: string;
}): React.JSX.Element {
  const style = AVATAR_PALETTE[avatarId] ?? AVATAR_PALETTE.barista;

  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill={style.bg} stroke="#261911" strokeWidth="2.2" />
      <path
        d="M10 38c2-6.5 7-9.5 12-9.5s10 3 12 9.5"
        fill={style.shirt}
        stroke="#261911"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {style.accessory === 'bun' && (
        <circle cx="22" cy="8.5" r="4.2" fill={style.hair} stroke="#261911" strokeWidth="1.8" />
      )}
      <circle cx="22" cy="19.5" r="8" fill="#FAD7B8" stroke="#261911" strokeWidth="2" />
      <path
        d="M14.2 18.2c0-5 3.6-8.2 7.8-8.2s7.8 3.2 7.8 8.2c-2.2-1.8-4.7-2.6-7.8-2.6s-5.6.8-7.8 2.6z"
        fill={style.hair}
      />
      {style.accessory === 'hat' && (
        <path
          d="M11.5 15.5h21l-2.5-5.5h-16z"
          fill="#D98A3C"
          stroke="#261911"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {style.accessory === 'beret' && (
        <ellipse
          cx="23"
          cy="12"
          rx="8.5"
          ry="3.6"
          fill="#C44528"
          stroke="#261911"
          strokeWidth="1.8"
        />
      )}
      {style.accessory === 'cap' && (
        <path
          d="M14 14.5c1-4 4.5-6 8-6s7 2 8 6h3.2"
          fill="#2E6259"
          stroke="#261911"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {style.accessory === 'headphones' && (
        <>
          <path
            d="M13 19.5a9 9 0 0 1 18 0"
            fill="none"
            stroke="#261911"
            strokeWidth="2.2"
          />
          <rect x="11" y="17" width="3.4" height="6" rx="1.6" fill="#C44528" stroke="#261911" strokeWidth="1.4" />
          <rect x="29.6" y="17" width="3.4" height="6" rx="1.6" fill="#C44528" stroke="#261911" strokeWidth="1.4" />
        </>
      )}
      <circle cx="19.2" cy="19.8" r="1.25" fill="#261911" />
      <circle cx="24.8" cy="19.8" r="1.25" fill="#261911" />
      {style.accessory === 'glasses' && (
        <>
          <circle cx="19" cy="19.8" r="2.7" fill="none" stroke="#261911" strokeWidth="1.5" />
          <circle cx="25" cy="19.8" r="2.7" fill="none" stroke="#261911" strokeWidth="1.5" />
          <line x1="21.7" y1="19.8" x2="22.3" y2="19.8" stroke="#261911" strokeWidth="1.5" />
        </>
      )}
      <path
        d="M19.5 23.2c1.2 1.3 3.8 1.3 5 0"
        fill="none"
        stroke="#261911"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
