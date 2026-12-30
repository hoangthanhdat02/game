'use client';

interface CampfireVillagerSpriteProps {
  name: string;
  variantIndex: number;
  facing: 'left' | 'right';
  isMe: boolean;
  isHost: boolean;
  isMayor?: boolean;
  isAlive: boolean;
  isFoolRevealed: boolean;
  revealedRoleLabel?: string | null;
}

const CHARACTER_STYLES = [
  { shirt: '#7C2D36', pants: '#1F2937', hair: '#231712', skin: '#E9B490', style: 'beard' as const },
  { shirt: '#5C4D3C', pants: '#1E2430', hair: '#3B2318', skin: '#F0C09A', style: 'short' as const },
  { shirt: '#3F5E4D', pants: '#232836', hair: '#2B1B15', skin: '#F3C7A6', style: 'long' as const },
  { shirt: '#B5384B', pants: '#1E293B', hair: '#4A2B1D', skin: '#F1C19B', style: 'short' as const },
  { shirt: '#CBD5E1', pants: '#1E293B', hair: '#3A2317', skin: '#EBB792', style: 'curly' as const },
  { shirt: '#4C517A', pants: '#1E2230', hair: '#1E1614', skin: '#F0C2A0', style: 'bun' as const },
  { shirt: '#8C4A27', pants: '#1F2937', hair: '#2A1A14', skin: '#F2C5A3', style: 'cap' as const },
  { shirt: '#2E6259', pants: '#1C2530', hair: '#331F16', skin: '#EAB58E', style: 'long' as const },
];

export function CampfireVillagerSprite({
  name,
  variantIndex,
  facing,
  isMe,
  isHost,
  isMayor = false,
  isAlive,
  isFoolRevealed,
  revealedRoleLabel = null,
}: CampfireVillagerSpriteProps): React.JSX.Element {
  const c = CHARACTER_STYLES[variantIndex % CHARACTER_STYLES.length]!;
  const flipClass = facing === 'left' ? '-scale-x-100' : '';

  return (
    <div
      className={`flex flex-col items-center transition-all duration-500 ${
        isAlive ? 'opacity-100' : 'opacity-65 grayscale-[70%]'
      }`}
    >
      <div className="relative">
        <svg
          viewBox="0 0 92 96"
          className={`h-20 w-20 sm:h-28 sm:w-28 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] ${flipClass}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`rim-${variantIndex}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#f59e0b" stopOpacity="0" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Ground contact shadow */}
          <ellipse cx="44" cy="86" rx="28" ry="6" fill="#060912" opacity="0.7" />

          {/* Cross-legged sitting pants */}
          <path
            d="M24 72c0-8 10-12 22-12 10 0 22 6 24 16 1 5-6 9-16 9H32c-6 0-8-5-8-13z"
            fill={c.pants}
            stroke="#0f172a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Boot/foot peeking forward */}
          <ellipse cx="66" cy="80" rx="8" ry="4.5" fill="#111827" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1.2" />

          {/* Torso sweater / jacket facing right toward the fire */}
          <path
            d="M26 42c1-5 6-8 14-8h8c7 0 11 5 11 12l2 22H26l0-26z"
            fill={c.shirt}
            stroke="#0f172a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Rim-lit warm edge facing the campfire */}
          <path
            d="M26 42c1-5 6-8 14-8h8c7 0 11 5 11 12l2 22H26l0-26z"
            fill={`url(#rim-${variantIndex})`}
          />

          {/* Forward arm reaching toward the campfire */}
          <path
            d="M42 48c7 2 14 7 18 14"
            fill="none"
            stroke={c.shirt}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M42 48c7 2 14 7 18 14"
            fill="none"
            stroke="#fbbf24"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="62" cy="63" r="5" fill={c.skin} stroke="#0f172a" strokeWidth="1.6" />

          {/* Back hair for long/bun styles */}
          {c.style === 'long' && (
            <path
              d="M34 22c-6 4-8 14-6 26h12V22h-6z"
              fill={c.hair}
              stroke="#0f172a"
              strokeWidth="2"
            />
          )}
          {c.style === 'bun' && (
            <circle cx="30" cy="18" r="7" fill={c.hair} stroke="#0f172a" strokeWidth="2" />
          )}

          {/* Neck */}
          <rect x="40" y="30" width="9" height="8" rx="3" fill={c.skin} />

          {/* Head profile facing right toward the fire */}
          <path
            d="M35 20c0-8 7-13 15-13 7 0 13 5 13 13 0 2-1 4-1 5l3 3-3 2c-1 5-6 8-12 8-8 0-15-8-15-18z"
            fill={c.skin}
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Warm firelight cheek highlight */}
          <ellipse cx="56" cy="27" rx="5" ry="7" fill="#fbbf24" opacity="0.24" />

          {/* Hair top */}
          <path
            d="M34 20c0-9 8-15 17-15 7 0 12 4 13 9-4-2-9-1-13 2-3 2-5 6-5 10l-7 2c-3-2-5-5-5-8z"
            fill={c.hair}
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {c.style === 'curly' && (
            <>
              <circle cx="38" cy="12" r="5" fill={c.hair} />
              <circle cx="46" cy="8" r="5.5" fill={c.hair} />
              <circle cx="55" cy="9" r="5" fill={c.hair} />
            </>
          )}

          {c.style === 'cap' && (
            <path
              d="M33 15c2-7 10-10 18-10 7 0 12 3 14 8h6l-1 4H33v-2z"
              fill="#b45309"
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          )}

          {c.style === 'beard' && (
            <path
              d="M52 29c2 0 5 1 8 0 0 6-4 9-9 9-4 0-7-2-7-6 3 0 6-1 8-3z"
              fill={c.hair}
              stroke="#0f172a"
              strokeWidth="1.4"
            />
          )}

          {/* Friendly smiling eye & mouth */}
          <circle cx="56" cy="22" r="1.8" fill="#1e1b24" />
          <path d="M56 29c2 1.2 4 .8 5-.5" fill="none" stroke="#1e1b24" strokeWidth="1.7" strokeLinecap="round" />

          {/* Tiny marshmallow stick for cozy campfire vibe on odd indices */}
          {variantIndex % 2 === 0 && (
            <>
              <line x1="60" y1="62" x2="84" y2="54" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="81" y="50" width="7" height="6" rx="2" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1" transform="rotate(-18 84 53)" />
            </>
          )}
        </svg>

        {isMayor && isAlive && (
          <span
            title="Trưởng làng (1,5 phiếu)"
            className="absolute -top-2 left-1/2 -translate-x-1/2 text-base drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] sm:text-lg"
          >
            👑
          </span>
        )}
        {isHost && (
          <span
            title="Chủ phòng"
            className="absolute right-2 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#151824] bg-wolf-moon text-[10px] font-extrabold text-[#151824] shadow"
          >
            ★
          </span>
        )}
        {!isAlive && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="rounded-lg border border-wolf-blood/90 bg-[#0f1320]/95 px-2 py-0.5 text-[10px] font-extrabold uppercase text-wolf-blood shadow-md">
              Đã chết
            </span>
          </span>
        )}
        {isFoolRevealed && isAlive && (
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-wolf-moon px-1.5 py-0.5 text-[9px] font-extrabold text-[#151824]">
            Kẻ ngốc
          </span>
        )}
      </div>

      {/* Crisp Nameplate */}
      <span
        className={`-mt-1 max-w-[84px] truncate rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-md sm:max-w-[108px] sm:text-xs ${
          isMe
            ? 'border border-[#151824] bg-wolf-moon text-[#151824]'
            : 'border border-orange-300/35 bg-[#0f1320]/90 text-wolf-ink'
        }`}
      >
        {name}
        {isMe ? ' • Bạn' : ''}
      </span>
      {revealedRoleLabel && (
        <span className="mt-0.5 rounded-md border border-wolf-violet/60 bg-[#171226]/95 px-1.5 py-0.5 text-[9px] font-bold text-wolf-violet shadow">
          {revealedRoleLabel}
        </span>
      )}
    </div>
  );
}
