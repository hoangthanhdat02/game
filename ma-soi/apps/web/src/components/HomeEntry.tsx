'use client';

import { useEffect, useState } from 'react';
import {
  ALLOWED_NIGHT_TIMERS,
  DEFAULT_MAX_PLAYERS,
  DEFAULT_NIGHT_TIMER_SECONDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type NightTimerSeconds,
} from '@ma-soi/shared';
import { maSoiApi } from '@/lib/api-client';
import { readSavedName, writeRoomSession, writeSavedName } from '@/lib/session-storage';

export function HomeEntry(): React.JSX.Element {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(DEFAULT_MAX_PLAYERS);
  const [nightTimer, setNightTimer] = useState<NightTimerSeconds>(DEFAULT_NIGHT_TIMER_SECONDS);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [spectatorRevealRoles, setSpectatorRevealRoles] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = readSavedName();
    if (saved) setName(saved);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Vui lòng nhập tên của bạn.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await maSoiApi.createRoom({
        hostName: trimmed,
        maxPlayers,
        nightTimerSeconds: nightTimer,
        soundEnabled: true,
        voiceEnabled,
        spectatorRevealRoles,
      });
      const roomCode = (res.roomCode ?? '').trim().toUpperCase();
      if (!/^[A-Z0-9]{4,6}$/.test(roomCode)) {
        setError('Máy chủ chưa trả về mã phòng hợp lệ. Bạn vui lòng bấm thử lại!');
        setBusy(false);
        return;
      }
      writeRoomSession({
        roomCode,
        playerId: res.playerId,
        playerToken: res.playerToken,
      });
      writeSavedName(trimmed);
      window.location.assign(`/ma-soi/room/${roomCode}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tạo phòng.');
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) {
      setError('Mã phòng gồm 4–6 chữ cái hoặc chữ số.');
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      window.location.assign(`/ma-soi/room/${code}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await maSoiApi.joinRoom(code, { playerName: trimmed });
      const roomCode = (res.roomCode ?? code).trim().toUpperCase();
      writeRoomSession({
        roomCode,
        playerId: res.playerId,
        playerToken: res.playerToken,
      });
      writeSavedName(trimmed);
      window.location.assign(`/ma-soi/room/${roomCode}`);
    } catch {
      window.location.assign(`/ma-soi/room/${code}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-night grid grid-cols-2 gap-1.5 p-1.5">
        <button
          type="button"
          onClick={() => {
            setTab('create');
            setError(null);
          }}
          className={`rounded-xl py-2.5 text-sm font-bold ${
            tab === 'create' ? 'bg-wolf-moon text-[#151824]' : 'text-wolf-muted'
          }`}
        >
          Tạo làng mới
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('join');
            setError(null);
          }}
          className={`rounded-xl py-2.5 text-sm font-bold ${
            tab === 'join' ? 'bg-wolf-moon text-[#151824]' : 'text-wolf-muted'
          }`}
        >
          Vào phòng bằng mã
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-wolf-blood bg-wolf-blood/15 px-4 py-2.5 text-sm font-semibold text-wolf-blood">
          {error}
        </div>
      )}

      {tab === 'create' ? (
        <form onSubmit={(e) => void handleCreate(e)} className="card-night space-y-4 p-5">
          <div>
            <label htmlFor="host-name" className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Tên của bạn (Chủ phòng)
            </label>
            <input
              id="host-name"
              type="text"
              required
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Hoàng, Minh, Lan..."
              className="input-night mt-1"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
                Số người chơi ({MIN_PLAYERS}–{MAX_PLAYERS})
              </span>
              <div className="mt-1.5 flex items-center justify-between rounded-xl border border-wolf-border bg-wolf-bg">
                <button
                  type="button"
                  disabled={maxPlayers <= MIN_PLAYERS}
                  onClick={() => setMaxPlayers((n) => Math.max(MIN_PLAYERS, n - 1))}
                  className="px-4 py-2 text-lg font-bold disabled:opacity-35"
                >
                  −
                </button>
                <span className="font-mono text-base font-bold tabular-nums">{maxPlayers} người</span>
                <button
                  type="button"
                  disabled={maxPlayers >= MAX_PLAYERS}
                  onClick={() => setMaxPlayers((n) => Math.min(MAX_PLAYERS, n + 1))}
                  className="px-4 py-2 text-lg font-bold disabled:opacity-35"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
                Thời gian thức dậy mỗi lượt
              </span>
              <div className="mt-1.5 flex gap-2">
                {ALLOWED_NIGHT_TIMERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNightTimer(s)}
                    className={`flex-1 rounded-xl border py-2 font-mono text-sm font-bold tabular-nums ${
                      nightTimer === s
                        ? 'border-wolf-moon bg-wolf-moon text-[#151824]'
                        : 'border-wolf-border bg-wolf-bg text-wolf-ink'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Chế độ chơi &amp; Micro (Voice Chat)
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={!voiceEnabled}
                onClick={() => setVoiceEnabled(false)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                  !voiceEnabled
                    ? 'border-wolf-moon bg-wolf-moon/15 text-wolf-moon'
                    : 'border-wolf-border bg-wolf-bg text-wolf-muted'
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
                className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                  voiceEnabled
                    ? 'border-wolf-sage bg-wolf-sage/20 text-wolf-sage'
                    : 'border-wolf-border bg-wolf-bg text-wolf-muted'
                }`}
              >
                <span className="block">Chơi online (Bật mic)</span>
                <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                  Kênh bầy Sói đêm &amp; cả làng ngày
                </span>
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-wolf-border bg-wolf-bg/70 px-3 py-2.5 text-xs">
            <div>
              <span className="block font-bold text-wolf-ink">
                Hồn ma toàn tri (Người chết xem hết vai trò)
              </span>
              <span className="block text-[10px] text-wolf-muted">
                Nên bật khi chơi online; tắt khi ngồi chung bàn tránh lộ bài
              </span>
            </div>
            <input
              type="checkbox"
              checked={spectatorRevealRoles}
              onChange={(e) => setSpectatorRevealRoles(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-wolf-moon"
            />
          </label>

          <button type="submit" disabled={busy} className="btn-moon w-full text-base">
            {busy ? 'Đang mở làng...' : `Mở phòng Ma Sói (${maxPlayers} người)`}
          </button>
        </form>
      ) : (
        <form onSubmit={(e) => void handleJoin(e)} className="card-night space-y-4 p-5">
          <div>
            <label htmlFor="join-code" className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Mã phòng
            </label>
            <input
              id="join-code"
              type="text"
              required
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="VD: MS49"
              className="input-night mt-1 font-mono text-xl font-bold uppercase tracking-widest"
            />
          </div>
          <div>
            <label htmlFor="guest-name" className="block text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Tên của bạn
            </label>
            <input
              id="guest-name"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Thảo..."
              className="input-night mt-1"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-moon w-full text-base">
            {busy ? 'Đang vào phòng...' : 'Vào phòng ngay'}
          </button>
        </form>
      )}
    </div>
  );
}
