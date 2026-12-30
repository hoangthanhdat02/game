'use client';

import {
  ALLOWED_NIGHT_TIMERS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROLE_DEFINITIONS,
  validateRoleSetup,
  type PlayerRoomView,
  type RoleSetupCounts,
  type StartGameInput,
  type UpdateSettingsInput,
} from '@ma-soi/shared';

interface HostSetupPanelProps {
  room: PlayerRoomView;
  isHost: boolean;
  pendingAction: string | null;
  onUpdateSettings: (input: UpdateSettingsInput) => Promise<boolean>;
  onStartGame: (input?: StartGameInput) => Promise<boolean>;
  onKick: (playerId: string) => Promise<boolean>;
}

interface RoleItem {
  key: keyof RoleSetupCounts;
  min: number;
  max: number;
}

const WOLF_ITEMS: RoleItem[] = [
  { key: 'WEREWOLF', min: 0, max: 6 },
  { key: 'ALPHA_WOLF', min: 0, max: 1 },
  { key: 'WOLF_CUB', min: 0, max: 1 },
];

const VILLAGE_ITEMS: RoleItem[] = [
  { key: 'GUARD', min: 0, max: 2 },
  { key: 'SEER', min: 0, max: 2 },
  { key: 'WITCH', min: 0, max: 2 },
  { key: 'HUNTER', min: 0, max: 2 },
  { key: 'CUPID', min: 0, max: 1 },
  { key: 'ELDER', min: 0, max: 1 },
  { key: 'FOOL', min: 0, max: 1 },
];

const SOLO_ITEMS: RoleItem[] = [
  { key: 'WHITE_WOLF', min: 0, max: 1 },
  { key: 'TANNER', min: 0, max: 1 },
  { key: 'PIPER', min: 0, max: 1 },
];

export function HostSetupPanel({
  room,
  isHost,
  pendingAction,
  onUpdateSettings,
  onStartGame,
  onKick,
}: HostSetupPanelProps): React.JSX.Element {
  const { settings, players } = room;
  const check = validateRoleSetup(settings.maxPlayers, settings.roles);
  const seated = players.length;

  const adjustRole = (key: keyof RoleSetupCounts, delta: number) => {
    const next: RoleSetupCounts = {
      ...settings.roles,
      [key]: settings.roles[key] + delta,
    };
    void onUpdateSettings({ roles: next });
  };

  const renderRoleGroup = (
    title: string,
    accentClass: string,
    items: RoleItem[],
    extraCard?: React.ReactNode,
  ) => (
    <div className="space-y-2">
      <h3 className={`text-xs font-extrabold uppercase tracking-wider ${accentClass}`}>
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map(({ key, min, max }) => {
          const def = ROLE_DEFINITIONS[key];
          const count = settings.roles[key];
          return (
            <div
              key={key}
              className={`flex flex-col justify-between rounded-xl border p-2.5 ${
                count > 0
                  ? 'border-wolf-moon/60 bg-wolf-card'
                  : 'border-wolf-border bg-wolf-bg/70'
              }`}
            >
              <div>
                <span className="block text-xs font-bold text-wolf-ink">{def.name}</span>
                <span className="mt-0.5 block line-clamp-2 text-[10px] leading-snug text-wolf-muted">
                  {def.shortTagline}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-wolf-border/60 pt-1.5">
                <button
                  type="button"
                  disabled={!isHost || count <= min}
                  onClick={() => adjustRole(key, -1)}
                  className="h-6 w-6 rounded-md border border-wolf-border bg-wolf-bg text-sm font-bold disabled:opacity-30"
                >
                  −
                </button>
                <span className="font-mono text-sm font-bold tabular-nums">{count}</span>
                <button
                  type="button"
                  disabled={!isHost || count >= max}
                  onClick={() => adjustRole(key, 1)}
                  className="h-6 w-6 rounded-md border border-wolf-border bg-wolf-bg text-sm font-bold disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
        {extraCard}
      </div>
    </div>
  );

  return (
    <section className="card-night space-y-5 p-4 sm:p-5">
      <div className="flex items-center justify-between border-b border-wolf-border pb-3">
        <div>
          <h2 className="text-lg font-extrabold text-wolf-ink">
            Bộ bài 14 vai trò &amp; 3 phe
          </h2>
          <p className="text-xs text-wolf-muted">
            Chức năng nào có số lượng &gt;0 sẽ tự động được chia &amp; gọi rung khi tới đêm
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-wolf-moon tabular-nums">
          {seated}/{settings.maxPlayers}
        </span>
      </div>

      {/* Player count & Night timer */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
            Số người chơi ({MIN_PLAYERS}–{MAX_PLAYERS})
          </span>
          <div className="mt-1.5 inline-flex items-center rounded-xl border border-wolf-border bg-wolf-bg">
            <button
              type="button"
              disabled={!isHost || settings.maxPlayers <= Math.max(MIN_PLAYERS, seated)}
              onClick={() => void onUpdateSettings({ maxPlayers: settings.maxPlayers - 1 })}
              className="px-3.5 py-2 text-lg font-bold disabled:opacity-35"
            >
              −
            </button>
            <span className="min-w-[78px] text-center font-mono text-base font-bold tabular-nums">
              {settings.maxPlayers} người
            </span>
            <button
              type="button"
              disabled={!isHost || settings.maxPlayers >= MAX_PLAYERS}
              onClick={() => void onUpdateSettings({ maxPlayers: settings.maxPlayers + 1 })}
              className="px-3.5 py-2 text-lg font-bold disabled:opacity-35"
            >
              +
            </button>
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
            Thời gian mỗi lượt thức dậy
          </span>
          <div className="mt-1.5 flex gap-2">
            {ALLOWED_NIGHT_TIMERS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={!isHost}
                onClick={() => void onUpdateSettings({ nightTimerSeconds: sec })}
                className={`flex-1 rounded-xl border py-2 font-mono text-sm font-bold tabular-nums ${
                  settings.nightTimerSeconds === sec
                    ? 'border-wolf-moon bg-wolf-moon text-[#151824]'
                    : 'border-wolf-border bg-wolf-bg text-wolf-ink'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Voice mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-bg/70 px-3 py-2.5">
        <div>
          <span className="block text-xs font-bold text-wolf-ink">Micro thoại online</span>
          <span className="block text-[10px] text-wolf-muted">
            Ban ngày nói cả làng • Ban đêm chỉ bầy Sói nghe nhau • Bị thôi miên khóa mic sáng
          </span>
        </div>
        <button
          type="button"
          disabled={!isHost}
          aria-pressed={settings.voiceEnabled}
          onClick={() => void onUpdateSettings({ voiceEnabled: !settings.voiceEnabled })}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
            settings.voiceEnabled
              ? 'border-wolf-sage bg-wolf-sage/20 text-wolf-sage'
              : 'border-wolf-border bg-wolf-surface text-wolf-muted'
          }`}
        >
          {settings.voiceEnabled ? 'Đang bật mic' : 'Đang tắt mic'}
        </button>
      </div>

      {/* Spectator reveal toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-bg/70 px-3 py-2.5">
        <div>
          <span className="block text-xs font-bold text-wolf-ink">
            Hồn ma toàn tri (Người chết xem hết vai)
          </span>
          <span className="block text-[10px] text-wolf-muted">
            Người chết nhìn thấy vai trò thật &amp; ai dậy làm gì ban đêm (chỉ nên bật khi chơi online)
          </span>
        </div>
        <button
          type="button"
          disabled={!isHost}
          aria-pressed={settings.spectatorRevealRoles}
          onClick={() =>
            void onUpdateSettings({ spectatorRevealRoles: !settings.spectatorRevealRoles })
          }
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
            settings.spectatorRevealRoles
              ? 'border-wolf-moon bg-wolf-moon/20 text-wolf-moon'
              : 'border-wolf-border bg-wolf-surface text-wolf-muted'
          }`}
        >
          {settings.spectatorRevealRoles ? 'Đang bật' : 'Đang tắt'}
        </button>
      </div>

      {/* 3 Grouped Factions */}
      <div className="space-y-4">
        {renderRoleGroup('Phe Ma Sói', 'text-wolf-blood', WOLF_ITEMS)}

        {renderRoleGroup(
          'Phe Dân Làng',
          'text-wolf-sage',
          VILLAGE_ITEMS,
          <div className="flex flex-col justify-between rounded-xl border border-wolf-sage/50 bg-wolf-bg/70 p-2.5">
            <div>
              <span className="block text-xs font-bold text-wolf-sage">Dân làng</span>
              <span className="mt-0.5 block text-[10px] text-wolf-muted">
                Tự động phần còn lại
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-wolf-border/60 pt-1.5">
              <span className="text-[11px] text-wolf-muted">Số lá</span>
              <span className="font-mono text-sm font-bold text-wolf-sage tabular-nums">
                {Math.max(0, check.villagerCount)}
              </span>
            </div>
          </div>,
        )}

        {renderRoleGroup('Phe Thứ Ba / Độc Lập', 'text-wolf-violet', SOLO_ITEMS)}
      </div>

      {/* Player List */}
      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
          Người chơi đang trong phòng ({seated})
        </span>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {players.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-wolf-border bg-wolf-card px-3 py-1.5 text-xs font-semibold"
            >
              {p.isHost && <span className="text-wolf-moon">★</span>}
              {p.name}
              {isHost && !p.isHost && (
                <button
                  type="button"
                  onClick={() => void onKick(p.id)}
                  aria-label={`Mời ${p.name} rời phòng`}
                  className="ml-1 text-wolf-blood"
                >
                  ✕
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Host Start CTA */}
      {isHost ? (
        seated < MIN_PLAYERS ? (
          <p className="rounded-xl border border-dashed border-wolf-border p-3 text-center text-xs text-wolf-muted">
            Cần tối thiểu <strong>{MIN_PLAYERS} người</strong> để bắt đầu (hiện có {seated} người).
          </p>
        ) : (
          <button
            type="button"
            disabled={pendingAction === 'start'}
            onClick={() => void onStartGame({ autoFitSeats: seated < settings.maxPlayers })}
            className="btn-moon w-full text-base"
          >
            {pendingAction === 'start'
              ? 'Đang chia bài...'
              : seated < settings.maxPlayers
                ? `Chốt ${seated} người & Chia bài ngay`
                : `Chia bài cho ${seated} người & Bắt đầu!`}
          </button>
        )
      ) : (
        <p className="text-center text-xs text-wolf-muted">
          Đang đợi chủ phòng thiết lập xong và bấm chia bài...
        </p>
      )}
    </section>
  );
}
