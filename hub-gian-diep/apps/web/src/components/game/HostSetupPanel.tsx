'use client';

import {
  FIRST_TURN_MODES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  validateRoleDistribution,
  WORD_CATEGORIES,
  type FirstTurnMode,
  type PlayerRoomView,
  type StartGameInput,
  type UpdateRoomSettingsInput,
  type WordCategoryId,
} from '@cafe-spy/shared';

interface HostSetupPanelProps {
  room: PlayerRoomView;
  isHost: boolean;
  pendingAction: string | null;
  onUpdateSettings: (input: UpdateRoomSettingsInput) => Promise<boolean>;
  onStartGame: (input?: StartGameInput) => Promise<{ ok: boolean; errorCode?: string }>;
  onKickPlayer: (targetPlayerId: string) => Promise<boolean>;
}

const QUICK_SEAT_PRESETS = [3, 4, 5, 6, 8, 10, 12] as const;

export function HostSetupPanel({
  room,
  isHost,
  pendingAction,
  onUpdateSettings,
  onStartGame,
  onKickPlayer,
}: HostSetupPanelProps): React.JSX.Element {
  const { settings, players } = room;
  const seatedCount = players.length;
  const civilianCount = Math.max(
    1,
    settings.maxPlayers - settings.spyCount - settings.mrWhiteCount,
  );
  const categoryMeta = WORD_CATEGORIES.find((c) => c.id === settings.category);
  const firstTurnMeta = FIRST_TURN_MODES.find((m) => m.id === settings.firstTurnMode);

  const canDecreaseMax = settings.maxPlayers > Math.max(MIN_PLAYERS, seatedCount);
  const canIncreaseMax = settings.maxPlayers < MAX_PLAYERS;

  const canAddSpy = validateRoleDistribution(
    settings.maxPlayers,
    settings.spyCount + 1,
    settings.mrWhiteCount,
  ).valid;
  const canRemoveSpy =
    settings.spyCount > 1 &&
    validateRoleDistribution(
      settings.maxPlayers,
      settings.spyCount - 1,
      settings.mrWhiteCount,
    ).valid;

  const canAddMrWhite = validateRoleDistribution(
    settings.maxPlayers,
    settings.spyCount,
    settings.mrWhiteCount + 1,
  ).valid;
  const canRemoveMrWhite =
    settings.mrWhiteCount > 0 &&
    validateRoleDistribution(
      settings.maxPlayers,
      settings.spyCount,
      settings.mrWhiteCount - 1,
    ).valid;

  if (!isHost) {
    return (
      <section className="card-paper p-4">
        <h2 className="font-display text-base font-bold text-cafe-ink">
          Thiết lập bàn cà phê
        </h2>
        <p className="mt-1 text-xs text-cafe-muted">
          Chủ phòng đang chuẩn bị bàn. Số ghế trên bàn sẽ tự động thay đổi theo thiết lập của chủ phòng.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-xl border border-cafe-border bg-[#FAF3E6] p-2.5">
            <span className="block text-cafe-muted">Số ghế bàn</span>
            <strong className="text-sm text-cafe-ink tabular-nums">
              {settings.maxPlayers} người
            </strong>
          </div>
          <div className="rounded-xl border border-cafe-border bg-[#FAF3E6] p-2.5">
            <span className="block text-cafe-muted">Vai trò</span>
            <strong className="text-sm text-cafe-ink tabular-nums">
              {civilianCount} Dân • {settings.spyCount} Điệp
              {settings.mrWhiteCount > 0 ? ` • ${settings.mrWhiteCount} Trắng` : ''}
            </strong>
          </div>
          <div className="rounded-xl border border-cafe-border bg-[#FAF3E6] p-2.5">
            <span className="block text-cafe-muted">Chủ đề từ</span>
            <strong className="text-sm text-cafe-ink">
              {categoryMeta?.label ?? 'Tất cả'}
            </strong>
          </div>
          <div className="rounded-xl border border-cafe-border bg-[#FAF3E6] p-2.5">
            <span className="block text-cafe-muted">Mở màn vòng 1</span>
            <strong className="text-sm text-cafe-ink">
              {firstTurnMeta?.label ?? 'Bảo vệ lượt đầu'}
            </strong>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="card-paper space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 border-b border-cafe-border pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-cafe-ink">
            Chủ bàn thiết lập ván chơi
          </h2>
          <p className="text-xs text-cafe-muted">
            Tùy chỉnh số ghế ({MIN_PLAYERS}–{MAX_PLAYERS}), vai trò và micro online
          </p>
        </div>
        <button
          type="button"
          aria-pressed={settings.voiceEnabled}
          onClick={() => void onUpdateSettings({ voiceEnabled: !settings.voiceEnabled })}
          className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
            settings.voiceEnabled
              ? 'border-cafe-sage bg-cafe-sage/15 text-cafe-sage'
              : 'border-cafe-border bg-white text-cafe-muted'
          }`}
        >
          {settings.voiceEnabled ? 'Mic: Đang bật' : 'Mic: Đang tắt'}
        </button>
      </div>

      {/* 1. Dynamic Player Count Stepper + Quick Presets */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-cafe-muted">
            Số lượng ghế ngồi quanh bàn
          </span>
          <span className="font-mono text-sm font-bold text-cafe-ink tabular-nums">
            Đang ngồi: {seatedCount}/{settings.maxPlayers}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border-2 border-cafe-ink bg-white">
            <button
              type="button"
              disabled={!canDecreaseMax || pendingAction === 'settings'}
              onClick={() =>
                void onUpdateSettings({ maxPlayers: settings.maxPlayers - 1 })
              }
              aria-label="Giảm số người chơi"
              className="px-3.5 py-1.5 text-lg font-bold text-cafe-ink hover:bg-cafe-elevated disabled:opacity-35"
            >
              −
            </button>
            <span className="min-w-[84px] text-center font-mono text-base font-bold text-cafe-ink tabular-nums">
              {settings.maxPlayers} ghế
            </span>
            <button
              type="button"
              disabled={!canIncreaseMax || pendingAction === 'settings'}
              onClick={() =>
                void onUpdateSettings({ maxPlayers: settings.maxPlayers + 1 })
              }
              aria-label="Tăng số người chơi"
              className="px-3.5 py-1.5 text-lg font-bold text-cafe-ink hover:bg-cafe-elevated disabled:opacity-35"
            >
              +
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_SEAT_PRESETS.map((preset) => {
              const disabled = preset < seatedCount;
              const active = settings.maxPlayers === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={disabled || pendingAction === 'settings'}
                  onClick={() => void onUpdateSettings({ maxPlayers: preset })}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold tabular-nums transition-colors ${
                    active
                      ? 'border-cafe-ink bg-cafe-ink text-white'
                      : 'border-cafe-border bg-[#FAF3E6] text-cafe-ink hover:border-cafe-ink disabled:opacity-35'
                  }`}
                >
                  {preset} người
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Role Breakdown (Civilians, Spies, Mr. White) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-cafe-border bg-[#FAF3E6] p-3">
          <div>
            <span className="block text-xs font-bold text-cafe-sage">Dân thường</span>
            <span className="block text-[11px] text-cafe-muted">Giữ từ khóa chung</span>
          </div>
          <div className="flex items-center justify-between border-t border-cafe-border/60 pt-1.5">
            <span className="text-[11px] font-medium text-cafe-muted">Tự động</span>
            <span className="font-mono text-lg font-bold text-cafe-sage tabular-nums">
              {civilianCount}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-xl border border-cafe-border bg-[#FAF3E6] p-3">
          <div>
            <span className="block text-xs font-bold text-cafe-danger">Gián điệp</span>
            <span className="block text-[11px] text-cafe-muted">Giữ từ gần giống</span>
          </div>
          <div className="flex items-center justify-between border-t border-cafe-border/60 pt-1.5">
            <button
              type="button"
              disabled={!canRemoveSpy || pendingAction === 'settings'}
              onClick={() => void onUpdateSettings({ spyCount: settings.spyCount - 1 })}
              aria-label="Giảm số Gián điệp"
              className="h-7 w-7 rounded-lg border border-cafe-ink bg-white font-bold disabled:opacity-35"
            >
              −
            </button>
            <span className="font-mono text-lg font-bold text-cafe-ink tabular-nums">
              {settings.spyCount}
            </span>
            <button
              type="button"
              disabled={!canAddSpy || pendingAction === 'settings'}
              onClick={() => void onUpdateSettings({ spyCount: settings.spyCount + 1 })}
              aria-label="Tăng số Gián điệp"
              className="h-7 w-7 rounded-lg border border-cafe-ink bg-white font-bold disabled:opacity-35"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-xl border border-cafe-border bg-[#FAF3E6] p-3">
          <div>
            <span className="block text-xs font-bold text-cafe-amber">Ông Trắng</span>
            <span className="block text-[11px] text-cafe-muted">Nhận giấy trắng</span>
          </div>
          <div className="flex items-center justify-between border-t border-cafe-border/60 pt-1.5">
            <button
              type="button"
              disabled={!canRemoveMrWhite || pendingAction === 'settings'}
              onClick={() =>
                void onUpdateSettings({ mrWhiteCount: settings.mrWhiteCount - 1 })
              }
              aria-label="Giảm số Ông Trắng"
              className="h-7 w-7 rounded-lg border border-cafe-ink bg-white font-bold disabled:opacity-35"
            >
              −
            </button>
            <span className="font-mono text-lg font-bold text-cafe-ink tabular-nums">
              {settings.mrWhiteCount}
            </span>
            <button
              type="button"
              disabled={!canAddMrWhite || pendingAction === 'settings'}
              onClick={() =>
                void onUpdateSettings({ mrWhiteCount: settings.mrWhiteCount + 1 })
              }
              aria-label="Tăng số Ông Trắng"
              className="h-7 w-7 rounded-lg border border-cafe-ink bg-white font-bold disabled:opacity-35"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* 3. Word Category & First Speaker Protection */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="room-word-category"
            className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
          >
            Chủ đề cặp từ khóa
          </label>
          <select
            id="room-word-category"
            value={settings.category}
            disabled={pendingAction === 'settings'}
            onChange={(e) =>
              void onUpdateSettings({ category: e.target.value as WordCategoryId })
            }
            className="input-cafe mt-1 text-sm"
          >
            {WORD_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="room-first-turn-mode"
            className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
          >
            Người mở màn vòng 1
          </label>
          <select
            id="room-first-turn-mode"
            value={settings.firstTurnMode}
            disabled={pendingAction === 'settings'}
            onChange={(e) =>
              void onUpdateSettings({
                firstTurnMode: e.target.value as FirstTurnMode,
              })
            }
            className="input-cafe mt-1 text-sm"
          >
            {FIRST_TURN_MODES.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. Seated Friends Management (Kick disconnected/duplicate seats) */}
      {players.length > 1 && (
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-cafe-muted">
            Danh sách bạn đang ngồi tại bàn
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {players.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cafe-border bg-white px-2.5 py-1 text-xs font-semibold"
              >
                <span>
                  #{p.seatIndex + 1} {p.name}
                </span>
                {!p.isHost && (
                  <button
                    type="button"
                    onClick={() => void onKickPlayer(p.id)}
                    aria-label={`Mời ${p.name} rời ghế`}
                    className="ml-1 rounded px-1 text-cafe-danger hover:bg-cafe-danger/10"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Start Game Primary CTA */}
      <div className="pt-1">
        {seatedCount < MIN_PLAYERS ? (
          <div className="rounded-xl border-2 border-dashed border-cafe-border bg-[#FAF3E6] p-3 text-center text-sm font-medium text-cafe-muted">
            Cần ít nhất <strong>{MIN_PLAYERS} người</strong> ngồi vào bàn để bắt đầu (hiện có{' '}
            {seatedCount} người). Gửi mã bàn <strong>{room.roomCode}</strong> cho hội bạn nhé!
          </div>
        ) : seatedCount === settings.maxPlayers ? (
          <button
            type="button"
            disabled={pendingAction === 'start'}
            onClick={() => void onStartGame({ autoFitSeats: false })}
            className="btn-primary w-full text-base"
          >
            {pendingAction === 'start'
              ? 'Đang chia bài...'
              : `Chia bài cho ${seatedCount} người & Bắt đầu!`}
          </button>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={pendingAction === 'start'}
              onClick={() => void onStartGame({ autoFitSeats: true })}
              className="btn-primary w-full text-sm sm:text-base"
            >
              {pendingAction === 'start'
                ? 'Đang chia bài...'
                : `Chốt ${seatedCount} ghế hiện tại & Chia bài ngay`}
            </button>
            <p className="text-center text-xs text-cafe-muted">
              Hoặc đợi thêm {settings.maxPlayers - seatedCount} bạn nữa ngồi vào đủ {settings.maxPlayers} ghế trên bàn.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
