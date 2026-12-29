'use client';

import { useState } from 'react';
import type {
  CupidActionInput,
  PlayerRoomView,
  SingleTargetActionInput,
  WitchActionInput,
} from '@ma-soi/shared';
import { useCountdown } from '@/hooks/useCountdown';

type NightRoom = Extract<
  PlayerRoomView,
  {
    phase:
      | 'NIGHT_CUPID'
      | 'NIGHT_GUARD'
      | 'NIGHT_WEREWOLF'
      | 'NIGHT_SEER'
      | 'NIGHT_WITCH'
      | 'NIGHT_WHITE_WOLF'
      | 'NIGHT_PIPER';
  }
>;

interface NightPhasePanelProps {
  room: NightRoom;
  isHost: boolean;
  pendingAction: string | null;
  onCupid: (input: CupidActionInput) => Promise<boolean>;
  onGuard: (input: SingleTargetActionInput) => Promise<boolean>;
  onWolf: (input: SingleTargetActionInput) => Promise<boolean>;
  onWhiteWolf: (input: SingleTargetActionInput) => Promise<boolean>;
  onPiper: (input: SingleTargetActionInput) => Promise<boolean>;
  onSeer: (input: SingleTargetActionInput) => Promise<boolean>;
  onWitch: (input: WitchActionInput) => Promise<boolean>;
  onSkipNightStep: () => Promise<boolean>;
}

export function NightPhasePanel({
  room,
  isHost,
  pendingAction,
  onCupid,
  onGuard,
  onWolf,
  onWhiteWolf,
  onPiper,
  onSeer,
  onWitch,
  onSkipNightStep,
}: NightPhasePanelProps): React.JSX.Element {
  const secondsLeft = useCountdown(room.phaseEndsAt, room.serverNow);
  const [cupidSelected, setCupidSelected] = useState<string[]>([]);
  const [alphaConvert, setAlphaConvert] = useState<boolean>(
    room.myPrivate?.alphaConvertChosen ?? false,
  );
  const [witchHeal, setWitchHeal] = useState<boolean>(room.myPrivate?.witchHealChosen ?? false);
  const [witchPoisonId, setWitchPoisonId] = useState<string | null>(
    room.myPrivate?.witchPoisonTargetId ?? null,
  );

  const me = room.players.find((p) => p.id === room.myPlayerId) ?? null;
  const myRole = room.myPrivate?.role ?? null;
  const alivePlayers = room.players.filter((p) => p.isAlive);

  const isWolfMember =
    myRole === 'WEREWOLF' ||
    myRole === 'ALPHA_WOLF' ||
    myRole === 'WOLF_CUB' ||
    myRole === 'WHITE_WOLF';

  const isMyActiveWake =
    Boolean(me?.isAlive) &&
    ((room.phase === 'NIGHT_CUPID' && myRole === 'CUPID') ||
      (room.phase === 'NIGHT_GUARD' && myRole === 'GUARD') ||
      (room.phase === 'NIGHT_WEREWOLF' && isWolfMember) ||
      (room.phase === 'NIGHT_SEER' && myRole === 'SEER') ||
      (room.phase === 'NIGHT_WITCH' && myRole === 'WITCH') ||
      (room.phase === 'NIGHT_WHITE_WOLF' && myRole === 'WHITE_WOLF') ||
      (room.phase === 'NIGHT_PIPER' && myRole === 'PIPER'));

  const toggleCupidTarget = (id: string) => {
    setCupidSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  };

  return (
    <section className="card-night space-y-4 border-wolf-moon/40 p-5">
      {/* Previous Day Vote Outcome Banner (visible to everyone as night falls!) */}
      {room.lastDayVoteSummary && room.lastDayVoteSummary.dayNumber === room.dayNumber - 1 && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-center text-xs font-bold ${
            room.lastDayVoteSummary.executedPlayerId
              ? 'border-wolf-blood/60 bg-wolf-blood/15 text-wolf-blood'
              : 'border-wolf-moon/50 bg-wolf-moon/10 text-wolf-moon'
          }`}
        >
          <span className="mr-1.5 uppercase tracking-wider opacity-80">
            Kết quả Ngày {room.lastDayVoteSummary.dayNumber}:
          </span>
          <span className="text-wolf-ink">{room.lastDayVoteSummary.headline}</span>
        </div>
      )}

      {/* Shared Identical Header across ALL phones so nobody can peek whose phone woke up */}
      <div className="flex items-center justify-between gap-3 border-b border-wolf-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-wolf-muted">
            Đêm thứ {room.dayNumber} • Tất cả máy đều rung &amp; kêu
          </span>
          <h2 className="mt-0.5 text-xl font-extrabold text-wolf-moon">
            Đến lượt: {room.wakeRoleLabel}
          </h2>
        </div>
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 font-mono text-2xl font-extrabold tabular-nums ${
            secondsLeft <= 5
              ? 'border-wolf-blood bg-wolf-blood/20 text-wolf-blood'
              : 'border-wolf-moon bg-wolf-moon/15 text-wolf-moon'
          }`}
        >
          {secondsLeft}s
        </div>
      </div>

      {/* Non-active phones stay calm & identical */}
      {!isMyActiveWake && (
        <div className="py-10 text-center">
          <p className="text-lg font-bold text-wolf-ink">
            {me?.isAlive === false
              ? 'Bạn đã rời cuộc chơi — giữ im lặng nhé'
              : 'Nhắm mắt chờ hết lượt...'}
          </p>
          <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-wolf-muted">
            Màn hình này hiển thị giống hệt nhau trên mọi máy không có chức năng đang gọi để đảm bảo không ai đoán được vai trò qua ánh sáng điện thoại.
          </p>
        </div>
      )}

      {/* CUPID (Night 1 only) */}
      {isMyActiveWake && room.phase === 'NIGHT_CUPID' && (
        <div className="space-y-3">
          <p className="text-sm text-wolf-ink">
            Chọn đúng <strong>2 người</strong> để ghép thành Cặp đôi sinh tử ({cupidSelected.length}/2):
          </p>
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers.map((p) => {
              const picked = cupidSelected.includes(p.id);
              const saved = room.myPrivate?.myCupidTargetIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleCupidTarget(p.id)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                    picked || saved
                      ? 'border-wolf-rose bg-wolf-rose/20 text-wolf-rose'
                      : 'border-wolf-border bg-wolf-card text-wolf-ink'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={cupidSelected.length !== 2 || pendingAction === 'cupid'}
            onClick={() => void onCupid({ targetPlayerIds: cupidSelected })}
            className="btn-moon w-full"
          >
            {room.myPrivate?.myCupidTargetIds.length === 2
              ? 'Đã ghép đôi (Chờ hết giờ...)'
              : 'Xác nhận ghép đôi'}
          </button>
        </div>
      )}

      {/* GUARD */}
      {isMyActiveWake && room.phase === 'NIGHT_GUARD' && (
        <div className="space-y-3">
          <p className="text-sm text-wolf-ink">
            Chọn 1 người để che chở khỏi nanh Ma Sói đêm nay (không được trùng người đêm trước):
          </p>
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers.map((p) => {
              const blocked = p.id === room.myPrivate?.guardLastProtectedId;
              const selected = p.id === room.myPrivate?.mySubmittedTargetId;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={blocked || pendingAction === 'guard'}
                  onClick={() => void onGuard({ targetPlayerId: p.id })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold disabled:opacity-35 ${
                    selected
                      ? 'border-wolf-sage bg-wolf-sage/20 text-wolf-sage'
                      : 'border-wolf-border bg-wolf-card text-wolf-ink'
                  }`}
                >
                  {p.name}
                  {blocked ? ' (Đêm trước)' : p.id === room.myPlayerId ? ' (Bạn)' : ''}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void onGuard({ targetPlayerId: null })}
            className="btn-ghost w-full text-xs"
          >
            Không bảo vệ ai đêm nay
          </button>
        </div>
      )}

      {/* WEREWOLF */}
      {isMyActiveWake && room.phase === 'NIGHT_WEREWOLF' && (
        <div className="space-y-3">
          {room.myPrivate && room.myPrivate.wolfPackVotes.length > 0 && (
            <div className="rounded-xl border border-wolf-blood/40 bg-wolf-blood/15 p-3 text-xs text-wolf-ink space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-wolf-blood">
                Thống nhất cắn trong đàn Sói (Đồng bộ trực tiếp):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {room.myPrivate.wolfPackVotes.map((wv) => (
                  <span
                    key={wv.wolfId}
                    className="rounded-lg border border-wolf-blood/40 bg-wolf-bg/90 px-2.5 py-1 font-semibold"
                  >
                    <strong>{wv.wolfId === room.myPlayerId ? `${wv.wolfName} (Bạn)` : wv.wolfName}:</strong>{' '}
                    <span className={wv.targetName ? 'text-wolf-blood' : 'text-wolf-muted'}>
                      {wv.targetName ? `Cắn ${wv.targetName}` : 'Chưa chọn'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-sm text-wolf-ink">Chọn nạn nhân Ma Sói sẽ cắn đêm nay:</p>
          {myRole === 'ALPHA_WOLF' && room.myPrivate?.alphaConvertAvailable && (
            <button
              type="button"
              onClick={() => {
                const next = !alphaConvert;
                setAlphaConvert(next);
                if (room.myPrivate?.mySubmittedTargetId) {
                  void onWolf({
                    targetPlayerId: room.myPrivate.mySubmittedTargetId,
                    convertToWolf: next,
                  });
                }
              }}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${
                alphaConvert
                  ? 'border-wolf-moon bg-wolf-moon/20 text-wolf-moon'
                  : 'border-wolf-border bg-wolf-bg text-wolf-muted'
              }`}
            >
              {alphaConvert
                ? '✓ Sẽ BIẾN HÓA nạn nhân thành Ma Sói (1 lần/ván)'
                : 'Bật quyền Sói Đầu Đàn: Biến nạn nhân thành Ma Sói (1 lần/ván)'}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers.map((p) => {
              const selected = p.id === room.myPrivate?.mySubmittedTargetId;
              const isFellow = room.myPrivate?.fellowWolfIds.includes(p.id);
              const wolvesOnTarget =
                room.myPrivate?.wolfPackVotes
                  .filter((wv) => wv.targetId === p.id)
                  .map((wv) => (wv.wolfId === room.myPlayerId ? 'Bạn' : wv.wolfName)) ?? [];
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={pendingAction === 'wolf'}
                  onClick={() =>
                    void onWolf({
                      targetPlayerId: p.id,
                      ...(myRole === 'ALPHA_WOLF' ? { convertToWolf: alphaConvert } : {}),
                    })
                  }
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border px-3 py-2.5 text-sm font-bold ${
                    selected
                      ? 'border-wolf-blood bg-wolf-blood/25 text-wolf-blood'
                      : wolvesOnTarget.length > 0
                        ? 'border-wolf-moon bg-wolf-moon/10 text-wolf-ink'
                        : 'border-wolf-border bg-wolf-card text-wolf-ink'
                  }`}
                >
                  <span>
                    {p.name}
                    {isFellow ? ' (Sói)' : p.id === room.myPlayerId ? ' (Bạn)' : ''}
                  </span>
                  {wolvesOnTarget.length > 0 && (
                    <span className="text-[10px] font-semibold text-wolf-moon">
                      Sói chọn: {wolvesOnTarget.join(', ')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void onWolf({ targetPlayerId: null, convertToWolf: false })}
            className="btn-ghost w-full text-xs"
          >
            Đêm nay không cắn ai
          </button>
        </div>
      )}

      {/* WHITE WOLF (Even nights) */}
      {isMyActiveWake && room.phase === 'NIGHT_WHITE_WOLF' && (
        <div className="space-y-3">
          <p className="text-sm text-wolf-ink">
            Đêm chẵn! Chọn 1 Ma Sói khác để cắn chết (hoặc bỏ qua):
          </p>
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers
              .filter((p) => room.myPrivate?.fellowWolfIds.includes(p.id))
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void onWhiteWolf({ targetPlayerId: p.id })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                    room.myPrivate?.mySubmittedTargetId === p.id
                      ? 'border-wolf-blood bg-wolf-blood/25 text-wolf-blood'
                      : 'border-wolf-border bg-wolf-card text-wolf-ink'
                  }`}
                >
                  Cắn {p.name}
                </button>
              ))}
          </div>
          <button
            type="button"
            onClick={() => void onWhiteWolf({ targetPlayerId: null })}
            className="btn-ghost w-full text-xs"
          >
            Bỏ qua đêm nay
          </button>
        </div>
      )}

      {/* PIPER */}
      {isMyActiveWake && room.phase === 'NIGHT_PIPER' && (
        <div className="space-y-3">
          <p className="text-sm text-wolf-ink">
            Chọn 1 người còn sống chưa bị thôi miên (đã thôi miên:{' '}
            {room.myPrivate?.charmedPlayerIds.length ?? 0}):
          </p>
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers
              .filter((p) => p.id !== room.myPlayerId)
              .map((p) => {
                const alreadyCharmed = room.myPrivate?.charmedPlayerIds.includes(p.id);
                const selected = room.myPrivate?.mySubmittedTargetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={alreadyCharmed}
                    onClick={() => void onPiper({ targetPlayerId: p.id })}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-bold disabled:opacity-40 ${
                      selected
                        ? 'border-wolf-violet bg-wolf-violet/25 text-wolf-violet'
                        : 'border-wolf-border bg-wolf-card text-wolf-ink'
                    }`}
                  >
                    {p.name}
                    {alreadyCharmed ? ' (Đã mê)' : ''}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* SEER */}
      {isMyActiveWake && room.phase === 'NIGHT_SEER' && (
        <div className="space-y-3">
          {room.myPrivate?.mySubmittedTargetId ? (
            <div className="rounded-xl border border-wolf-violet bg-wolf-violet/15 p-4 text-center">
              <p className="text-xs uppercase tracking-wider text-wolf-muted">
                Kết quả soi đêm thứ {room.dayNumber}
              </p>
              {(() => {
                const last = room.myPrivate.seerHistory[room.myPrivate.seerHistory.length - 1];
                if (!last) return null;
                return (
                  <p className="mt-1 text-lg font-extrabold">
                    {last.targetPlayerName}:{' '}
                    <span className={last.isWerewolf ? 'text-wolf-blood' : 'text-wolf-sage'}>
                      {last.isWerewolf ? 'THUỘC PHE MA SÓI!' : 'KHÔNG PHẢI MA SÓI'}
                    </span>
                  </p>
                );
              })()}
            </div>
          ) : (
            <>
              <p className="text-sm text-wolf-ink">
                Chọn 1 người còn sống để soi danh tính (mỗi đêm chỉ soi được 1 người):
              </p>
              <div className="grid grid-cols-2 gap-2">
                {alivePlayers
                  .filter((p) => p.id !== room.myPlayerId)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={pendingAction === 'seer'}
                      onClick={() => void onSeer({ targetPlayerId: p.id })}
                      className="rounded-xl border border-wolf-border bg-wolf-card px-3 py-2.5 text-sm font-bold text-wolf-ink hover:border-wolf-violet"
                    >
                      Soi {p.name}
                    </button>
                  ))}
              </div>
            </>
          )}

          {room.myPrivate && room.myPrivate.seerHistory.length > 0 && (
            <div className="border-t border-wolf-border pt-2.5 text-xs">
              <p className="font-bold text-wolf-muted">Lịch sử soi bí mật của bạn:</p>
              <ul className="mt-1 space-y-1">
                {room.myPrivate.seerHistory.map((h, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      Đêm {h.night}: <strong>{h.targetPlayerName}</strong>
                    </span>
                    <span className={h.isWerewolf ? 'font-bold text-wolf-blood' : 'font-bold text-wolf-sage'}>
                      {h.isWerewolf ? 'Ma Sói' : 'Phe Dân'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* WITCH */}
      {isMyActiveWake && room.phase === 'NIGHT_WITCH' && (
        <div className="space-y-4">
          {/* Heal potion box */}
          <div className="rounded-xl border border-wolf-border bg-wolf-bg/70 p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-wolf-sage">Bình Cứu</h3>
              <span className="text-xs font-bold text-wolf-muted">
                {room.myPrivate?.witchHealAvailable ? 'Còn 1 lần' : 'Đã hết'}
              </span>
            </div>
            {room.myPrivate?.witchSeesBittenPlayerName ? (
              <div className="mt-2 space-y-2">
                <p className="text-sm text-wolf-ink">
                  Đêm nay <strong className="text-wolf-blood">{room.myPrivate.witchSeesBittenPlayerName}</strong> bị Ma Sói cắn.
                </p>
                {room.myPrivate.witchHealAvailable && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWitchHeal(true);
                        void onWitch({ healVictim: true, poisonTargetPlayerId: witchPoisonId });
                      }}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-bold ${
                        witchHeal
                          ? 'border-wolf-sage bg-wolf-sage text-[#0f1320]'
                          : 'border-wolf-border bg-wolf-card text-wolf-ink'
                      }`}
                    >
                      Cứu người này
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWitchHeal(false);
                        void onWitch({ healVictim: false, poisonTargetPlayerId: witchPoisonId });
                      }}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-bold ${
                        !witchHeal
                          ? 'border-wolf-moon bg-wolf-moon/20 text-wolf-moon'
                          : 'border-wolf-border bg-wolf-card text-wolf-ink'
                      }`}
                    >
                      Bỏ qua (Skip)
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-1 text-xs text-wolf-muted">Đêm nay không có ai bị Ma Sói cắn.</p>
            )}
          </div>

          {/* Poison potion box */}
          <div className="rounded-xl border border-wolf-border bg-wolf-bg/70 p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-wolf-blood">Bình Độc</h3>
              <span className="text-xs font-bold text-wolf-muted">
                {room.myPrivate?.witchPoisonAvailable ? 'Còn 1 lần' : 'Đã hết'}
              </span>
            </div>
            {room.myPrivate?.witchPoisonAvailable ? (
              <div className="mt-2 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {alivePlayers.map((p) => {
                    const selected = witchPoisonId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const next = selected ? null : p.id;
                          setWitchPoisonId(next);
                          void onWitch({ healVictim: witchHeal, poisonTargetPlayerId: next });
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                          selected
                            ? 'border-wolf-blood bg-wolf-blood/25 text-wolf-blood'
                            : 'border-wolf-border bg-wolf-card text-wolf-ink'
                        }`}
                      >
                        Đầu độc {p.name}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWitchPoisonId(null);
                    void onWitch({ healVictim: witchHeal, poisonTargetPlayerId: null });
                  }}
                  className="btn-ghost w-full text-xs"
                >
                  Không dùng bình độc (Skip)
                </button>
              </div>
            ) : (
              <p className="mt-1 text-xs text-wolf-muted">Bạn đã dùng hết bình độc.</p>
            )}
          </div>
        </div>
      )}

      {isHost && (
        <div className="border-t border-wolf-border pt-2.5 text-center">
          <button
            type="button"
            disabled={pendingAction === 'skipNight'}
            onClick={() => void onSkipNightStep()}
            className="text-xs font-semibold text-wolf-muted underline hover:text-wolf-moon"
          >
            Chủ phòng chuyển nhanh sang bước tiếp theo (bỏ qua đếm ngược)
          </button>
        </div>
      )}
    </section>
  );
}
