'use client';

import { useEffect, useState } from 'react';
import {
  CAFE_AVATARS,
  CAFE_DRINKS,
  type CafeAvatarId,
  type CafeDrinkId,
  type JoinRoomInput,
  type PublicPlayerSeatView,
  type UpdateProfileInput,
} from '@cafe-spy/shared';
import {
  CharacterAvatarSvg,
} from '@/components/cafe-table/CafeIllustrations';
import { readPlayerPreferences } from '@/lib/session-storage';

interface JoinSeatCardProps {
  mode: 'join' | 'edit';
  currentSeat?: PublicPlayerSeatView | null;
  selectedSeatIndex: number | null;
  maxPlayers: number;
  isSubmitting: boolean;
  onJoin?: (input: JoinRoomInput) => Promise<boolean>;
  onUpdate?: (input: UpdateProfileInput) => Promise<boolean>;
}

function pickRandomDrinkId(): CafeDrinkId {
  const index = Math.floor(Math.random() * CAFE_DRINKS.length);
  return CAFE_DRINKS[index]?.id ?? 'bac-xiu';
}

export function JoinSeatCard({
  mode,
  currentSeat = null,
  selectedSeatIndex,
  maxPlayers,
  isSubmitting,
  onJoin,
  onUpdate,
}: JoinSeatCardProps): React.JSX.Element {
  const [name, setName] = useState(currentSeat?.name ?? '');
  const [avatarId, setAvatarId] = useState<CafeAvatarId>(
    currentSeat?.avatarId ?? 'glasses',
  );
  const [drinkId, setDrinkId] = useState<CafeDrinkId>(
    currentSeat?.drinkId ?? 'bac-xiu',
  );
  const [isExpandedEdit, setIsExpandedEdit] = useState(mode === 'join');

  useEffect(() => {
    if (mode === 'join') {
      const prefs = readPlayerPreferences();
      if (prefs) {
        setName(prefs.name);
        setAvatarId(prefs.avatarId);
        setDrinkId(prefs.drinkId);
      } else {
        setDrinkId(pickRandomDrinkId());
      }
    } else if (currentSeat) {
      setName(currentSeat.name);
      setAvatarId(currentSeat.avatarId);
      setDrinkId(currentSeat.drinkId);
    }
  }, [mode, currentSeat]);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }

    if (mode === 'join' && onJoin) {
      await onJoin({
        playerName: trimmed,
        avatarId,
        drinkId,
        ...(selectedSeatIndex !== null ? { seatIndex: selectedSeatIndex } : {}),
      });
    } else if (mode === 'edit' && onUpdate) {
      const ok = await onUpdate({
        playerName: trimmed,
        avatarId,
        drinkId,
      });
      if (ok) {
        setIsExpandedEdit(false);
      }
    }
  };

  if (mode === 'edit' && currentSeat && !isExpandedEdit) {
    return (
      <div className="card-paper flex items-center justify-between gap-3 p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <CharacterAvatarSvg avatarId={currentSeat.avatarId} className="h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-cafe-ink">
              {currentSeat.name}{' '}
              <span className="font-mono text-xs font-semibold text-cafe-muted">
                (Ghế #{currentSeat.seatIndex + 1})
              </span>
            </p>
            <p className="truncate text-xs text-cafe-muted">
              Chạm ghế trống trên bàn để đổi chỗ ngồi
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsExpandedEdit(true)}
          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
        >
          Đổi tên / avatar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="card-paper p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-cafe-ink">
          {mode === 'join'
            ? selectedSeatIndex !== null
              ? `Ngồi vào Ghế #${selectedSeatIndex + 1} (Bàn ${maxPlayers} người)`
              : 'Nhập tên & Ngồi vào bàn cà phê'
            : 'Cập nhật chỗ ngồi của bạn'}
        </h2>
        {mode === 'edit' && (
          <button
            type="button"
            onClick={() => setIsExpandedEdit(false)}
            className="text-xs font-semibold text-cafe-muted underline"
          >
            Đóng
          </button>
        )}
      </div>

      <div className="mt-3">
        <label
          htmlFor="seat-player-name"
          className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
        >
          Tên hoặc biệt danh của bạn
        </label>
        <input
          id="seat-player-name"
          type="text"
          required
          maxLength={24}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="VD: Minh, Lan, Tuấn..."
          className="input-cafe mt-1"
        />
      </div>

      <div className="mt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-cafe-muted">
          Chọn hình đại diện
        </p>
        <div className="mt-1.5 grid grid-cols-6 gap-2 sm:grid-cols-6">
          {CAFE_AVATARS.map((avatar) => {
            const active = avatarId === avatar.id;
            return (
              <button
                key={avatar.id}
                type="button"
                onClick={() => setAvatarId(avatar.id)}
                aria-label={avatar.label}
                aria-pressed={active}
                className={`flex flex-col items-center rounded-xl border-2 p-1.5 transition-transform ${
                  active
                    ? 'border-cafe-ink bg-cafe-accent/15 scale-105'
                    : 'border-cafe-border bg-white hover:border-cafe-ink/50'
                }`}
              >
                <CharacterAvatarSvg avatarId={avatar.id} className="h-9 w-9" />
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || name.trim().length === 0}
        className="btn-primary mt-5 w-full"
      >
        {isSubmitting
          ? 'Đang xếp ghế...'
          : mode === 'join'
            ? 'Ngồi vào bàn ngay'
            : 'Lưu thay đổi'}
      </button>
    </form>
  );
}
