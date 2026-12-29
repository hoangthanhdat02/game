'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CAFE_AVATARS,
  CAFE_DRINKS,
  DEFAULT_MAX_PLAYERS,
  getRecommendedRoles,
  MAX_PLAYERS,
  MIN_PLAYERS,
  WORD_CATEGORIES,
  type CafeAvatarId,
  type CafeDrinkId,
  type WordCategoryId,
} from '@cafe-spy/shared';
import {
  CharacterAvatarSvg,
} from '@/components/cafe-table/CafeIllustrations';
import { RulesModalDialog } from '@/components/game/RulesCard';
import { roomApiClient } from '@/lib/api-client';
import {
  readPlayerPreferences,
  writePlayerPreferences,
  writeRoomSession,
} from '@/lib/session-storage';

const QUICK_COUNTS = [4, 5, 6, 8, 10] as const;

function pickRandomDrinkId(): CafeDrinkId {
  const index = Math.floor(Math.random() * CAFE_DRINKS.length);
  return CAFE_DRINKS[index]?.id ?? 'ca-phe-sua';
}

export function HomeLobbyEntry(): React.JSX.Element {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [playerName, setPlayerName] = useState('');
  const [avatarId, setAvatarId] = useState<CafeAvatarId>('barista');
  const [drinkId, setDrinkId] = useState<CafeDrinkId>('ca-phe-sua');
  const [maxPlayers, setMaxPlayers] = useState<number>(DEFAULT_MAX_PLAYERS);
  const [category, setCategory] = useState<WordCategoryId>('ALL');
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  useEffect(() => {
    const saved = readPlayerPreferences();
    if (saved) {
      setPlayerName(saved.name);
      setAvatarId(saved.avatarId);
      setDrinkId(saved.drinkId);
    } else {
      setDrinkId(pickRandomDrinkId());
    }
  }, []);

  const rolesPreview = getRecommendedRoles(maxPlayers);

  const handleCreateRoom = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setErrorMessage('Bạn nhập tên hiển thị trước khi mở bàn nhé!');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await roomApiClient.createRoom({
        hostName: trimmedName,
        avatarId,
        drinkId,
        maxPlayers,
        category,
        firstTurnMode: 'CIVILIAN_FIRST',
        voiceEnabled,
      });
      writeRoomSession({
        roomCode: created.roomCode,
        playerId: created.playerId,
        playerToken: created.playerToken,
      });
      writePlayerPreferences({ name: trimmedName, avatarId, drinkId });
      router.push(`/room/${created.roomCode}`);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể tạo bàn lúc này. Hãy chắc chắn máy chủ API đang chạy.',
      );
      setIsSubmitting(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const cleanedCode = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(cleanedCode)) {
      setErrorMessage('Mã bàn gồm 4–6 ký tự chữ hoặc số (VD: CF82).');
      return;
    }

    const trimmedName = playerName.trim();
    if (!trimmedName) {
      router.push(`/room/${cleanedCode}`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const joined = await roomApiClient.joinRoom(cleanedCode, {
        playerName: trimmedName,
        avatarId,
        drinkId,
      });
      writeRoomSession({
        roomCode: joined.roomCode,
        playerId: joined.playerId,
        playerToken: joined.playerToken,
      });
      writePlayerPreferences({ name: trimmedName, avatarId, drinkId });
      router.push(`/room/${joined.roomCode}`);
    } catch {
      // If already seated or needs seat pick, navigate to room screen directly
      router.push(`/room/${cleanedCode}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switch Tabs */}
      <div className="card-paper overflow-hidden p-1.5">
        <div role="tablist" aria-label="Chọn tạo bàn mới hoặc vào bàn có sẵn" className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'create'}
            onClick={() => {
              setActiveTab('create');
              setErrorMessage(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition-colors ${
              activeTab === 'create'
                ? 'bg-cafe-ink text-white'
                : 'bg-transparent text-cafe-muted hover:bg-cafe-elevated'
            }`}
          >
            Mở bàn cà phê mới
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'join'}
            onClick={() => {
              setActiveTab('join');
              setErrorMessage(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition-colors ${
              activeTab === 'join'
                ? 'bg-cafe-ink text-white'
                : 'bg-transparent text-cafe-muted hover:bg-cafe-elevated'
            }`}
          >
            Nhập mã vào bàn bạn bè
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border-2 border-cafe-danger bg-cafe-danger/10 px-4 py-3 text-sm font-semibold text-cafe-danger"
        >
          {errorMessage}
        </div>
      )}

      {activeTab === 'create' ? (
        <form onSubmit={(e) => void handleCreateRoom(e)} className="card-paper space-y-4 p-5">
          <div>
            <label
              htmlFor="home-host-name"
              className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
            >
              Tên của bạn (Chủ bàn)
            </label>
            <input
              id="home-host-name"
              type="text"
              required
              maxLength={24}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="VD: Hoàng, Minh, Thảo..."
              className="input-cafe mt-1"
            />
          </div>

          {/* Player Count Selector (3 to 16 seats) */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cafe-muted">
                Số ghế ngồi quanh bàn ({MIN_PLAYERS}–{MAX_PLAYERS} người)
              </span>
              <span className="font-mono text-xs font-bold text-cafe-sage tabular-nums">
                {rolesPreview.civilianCount} Dân • {rolesPreview.spyCount} Gián điệp
                {rolesPreview.mrWhiteCount > 0
                  ? ` • ${rolesPreview.mrWhiteCount} Ông Trắng`
                  : ''}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border-2 border-cafe-ink bg-white">
                <button
                  type="button"
                  disabled={maxPlayers <= MIN_PLAYERS}
                  onClick={() => setMaxPlayers((n) => Math.max(MIN_PLAYERS, n - 1))}
                  aria-label="Giảm số ghế"
                  className="px-3.5 py-1.5 text-lg font-bold hover:bg-cafe-elevated disabled:opacity-35"
                >
                  −
                </button>
                <span className="min-w-[88px] text-center font-mono text-base font-bold tabular-nums">
                  {maxPlayers} người
                </span>
                <button
                  type="button"
                  disabled={maxPlayers >= MAX_PLAYERS}
                  onClick={() => setMaxPlayers((n) => Math.min(MAX_PLAYERS, n + 1))}
                  aria-label="Tăng số ghế"
                  className="px-3.5 py-1.5 text-lg font-bold hover:bg-cafe-elevated disabled:opacity-35"
                >
                  +
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setMaxPlayers(count)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums ${
                      maxPlayers === count
                        ? 'border-cafe-ink bg-cafe-ink text-white'
                        : 'border-cafe-border bg-[#FAF3E6] text-cafe-ink hover:border-cafe-ink'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Word Category */}
          <div>
            <label
              htmlFor="home-category"
              className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
            >
              Chủ đề từ khóa
            </label>
            <select
              id="home-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as WordCategoryId)}
              className="input-cafe mt-1 text-sm"
            >
              {WORD_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-cafe-muted">
              Chọn nhân vật đại diện
            </span>
            <div className="mt-1.5 grid grid-cols-6 gap-2">
              {CAFE_AVATARS.slice(0, 6).map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  aria-label={av.label}
                  aria-pressed={avatarId === av.id}
                  className={`flex justify-center rounded-xl border-2 p-1.5 ${
                    avatarId === av.id
                      ? 'border-cafe-ink bg-cafe-accent/15'
                      : 'border-cafe-border bg-white'
                  }`}
                >
                  <CharacterAvatarSvg avatarId={av.id} className="h-9 w-9" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-cafe-muted">
              Chế độ chơi &amp; Micro (Voice Chat)
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={!voiceEnabled}
                onClick={() => setVoiceEnabled(false)}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-colors ${
                  !voiceEnabled
                    ? 'border-cafe-ink bg-cafe-elevated text-cafe-ink'
                    : 'border-cafe-border bg-white text-cafe-muted'
                }`}
              >
                <span className="block">Ngồi cùng bàn</span>
                <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                  Tắt mic (nói trực tiếp)
                </span>
              </button>
              <button
                type="button"
                aria-pressed={voiceEnabled}
                onClick={() => setVoiceEnabled(true)}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-colors ${
                  voiceEnabled
                    ? 'border-cafe-sage bg-cafe-sage/15 text-cafe-sage'
                    : 'border-cafe-border bg-white text-cafe-muted'
                }`}
              >
                <span className="block">Chơi online (Bật mic)</span>
                <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                  Nói chuyện qua micro ngay trên web
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex-1 text-base"
            >
              {isSubmitting ? 'Đang dọn bàn cà phê...' : `Mở bàn ${maxPlayers} ghế ngay`}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="btn-secondary"
            >
              Xem luật chơi
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={(e) => void handleJoinByCode(e)} className="card-paper space-y-4 p-5">
          <div>
            <label
              htmlFor="home-join-code"
              className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
            >
              Mã bàn (Hỏi bạn chủ phòng)
            </label>
            <input
              id="home-join-code"
              type="text"
              required
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="VD: CF82"
              className="input-cafe mt-1 font-mono text-xl font-bold uppercase tracking-widest"
            />
          </div>

          <div>
            <label
              htmlFor="home-guest-name"
              className="block text-xs font-bold uppercase tracking-wider text-cafe-muted"
            >
              Tên của bạn
            </label>
            <input
              id="home-guest-name"
              type="text"
              maxLength={24}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="VD: Lan Trà Đào..."
              className="input-cafe mt-1"
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
              {isSubmitting ? 'Đang tìm bàn...' : 'Ngồi vào bàn này'}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="btn-secondary"
            >
              Xem luật chơi
            </button>
          </div>
        </form>
      )}

      <RulesModalDialog
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        totalPlayers={maxPlayers}
        settings={{
          maxPlayers,
          spyCount: rolesPreview.spyCount,
          mrWhiteCount: rolesPreview.mrWhiteCount,
          category,
          firstTurnMode: 'CIVILIAN_FIRST',
          voiceEnabled,
        }}
      />
    </div>
  );
}
