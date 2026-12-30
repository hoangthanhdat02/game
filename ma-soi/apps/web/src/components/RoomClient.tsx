'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { ROLE_DEFINITIONS } from '@ma-soi/shared';
import { useCountdown } from '@/hooks/useCountdown';
import { useNightNarrator } from '@/hooks/useNightNarrator';
import { useRoomSession } from '@/hooks/useRoomSession';
import { useVoiceChat } from '@/hooks/useVoiceChat';
import { CampfireCircleStage } from './CampfireCircleStage';
import { HostSetupPanel } from './HostSetupPanel';
import { NightPhasePanel } from './NightPhasePanel';
import { RoleBadgeSvg } from './RoleIllustrations';
import { RoleRevealCard } from './RoleRevealCard';
import { VoiceControlBar } from './VoiceControlBar';

export function RoomClient({ roomCode }: { roomCode: string }): React.JSX.Element {
  const router = useRouter();
  const session = useRoomSession(roomCode);
  const [joinName, setJoinName] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [hideCenterPanel, setHideCenterPanel] = useState(false);
  const [selectedDayVote, setSelectedDayVote] = useState<string | null>(null);
  const [selectedMayorVote, setSelectedMayorVote] = useState<string | null>(null);

  const roomOrNull = session.state.status === 'ready' ? session.state.room : null;
  const myLiveSeat = roomOrNull
    ? (roomOrNull.players.find((p) => p.id === roomOrNull.myPlayerId) ?? null)
    : null;
  const narrator = useNightNarrator(
    roomOrNull?.lastAudioCue ?? null,
    roomOrNull?.settings.soundEnabled ?? true,
    myLiveSeat ? myLiveSeat.isAlive : true,
  );
  const voice = useVoiceChat({
    socket: session.socket,
    isSocketConnected: session.state.status === 'ready' && session.state.isConnected,
    roomCode,
    myPlayerId: roomOrNull?.myPlayerId ?? null,
    myVoice: roomOrNull?.myVoice ?? null,
    peerIds: roomOrNull ? roomOrNull.players.map((p) => p.id) : [],
  });
  const hunterSeconds = useCountdown(
    roomOrNull?.phase === 'HUNTER_SHOT' ? roomOrNull.phaseEndsAt : null,
    roomOrNull?.serverNow ?? Date.now(),
  );
  const voteSeconds = useCountdown(
    roomOrNull?.phase === 'DAY_VOTE' ? roomOrNull.phaseEndsAt : null,
    roomOrNull?.serverNow ?? Date.now(),
  );
  const voteResultSeconds = useCountdown(
    roomOrNull?.phase === 'DAY_VOTE_RESULT' ? roomOrNull.phaseEndsAt : null,
    roomOrNull?.serverNow ?? Date.now(),
  );
  const mayorVoteSeconds = useCountdown(
    roomOrNull?.phase === 'MAYOR_VOTE' ? roomOrNull.phaseEndsAt : null,
    roomOrNull?.serverNow ?? Date.now(),
  );
  const mayorResultSeconds = useCountdown(
    roomOrNull?.phase === 'MAYOR_VOTE_RESULT' ? roomOrNull.phaseEndsAt : null,
    roomOrNull?.serverNow ?? Date.now(),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !showQr) return;
    const url = `${window.location.origin}/ma-soi/room/${roomCode}`;
    void QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      color: { dark: '#0f1320', light: '#f4f0e8' },
    }).then(setQrSvg);
  }, [roomCode, showQr]);

  if (session.state.status === 'loading') {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6">
        <p className="font-mono text-sm text-wolf-muted">Đang kết nối phòng #{roomCode}...</p>
      </main>
    );
  }

  if (session.state.status === 'not_found' || session.state.status === 'error') {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-5">
        <div className="card-night p-6 text-center">
          <h1 className="text-xl font-bold text-wolf-blood">Không thể vào phòng #{roomCode}</h1>
          <p className="mt-2 text-sm text-wolf-muted">{session.state.message}</p>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" onClick={session.retry} className="btn-moon">
              Thử lại
            </button>
            <Link href="/" className="btn-ghost">
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { room, isConnected } = session.state;
  const me = room.players.find((p) => p.id === room.myPlayerId) ?? null;
  const isHost = Boolean(me && me.id === room.hostPlayerId);

  const handleLeave = async () => {
    if (await session.leaveRoom()) router.push('/');
  };

  const isSceneMode = room.phase !== 'LOBBY';

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden">
      {/* Persistent Top-Down Animated Campfire Clearing Background */}
      <CampfireCircleStage room={room} />

      {/* Top Floating Bar */}
      <div className="relative z-20 mx-auto max-w-xl px-4 pt-3 pb-2 space-y-2.5">
        <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-wolf-border/80 bg-wolf-bg/75 px-3 py-2 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost px-3 py-1.5 text-xs">
              ← Trang chủ
            </Link>
            <h1 className="font-mono text-base font-extrabold tracking-wider text-wolf-moon sm:text-lg">
              #{room.roomCode}
            </h1>
            <span
              title={isConnected ? 'Đã kết nối realtime' : 'Đang kết nối lại...'}
              className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-wolf-sage' : 'bg-wolf-blood'}`}
            />
          </div>

          <div className="flex items-center gap-1.5">
            {isSceneMode && (
              <button
                type="button"
                onClick={() => setHideCenterPanel((v) => !v)}
                className="btn-ghost px-2.5 py-1.5 text-xs text-wolf-moon"
              >
                {hideCenterPanel ? 'Mở khung' : 'Ngắm lửa'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              Luật
            </button>
            {me && (
              <button
                type="button"
                onClick={() => void handleLeave()}
                className="rounded-xl border border-wolf-blood/50 bg-wolf-bg/70 px-2.5 py-1.5 text-xs font-bold text-wolf-blood"
              >
                Rời
              </button>
            )}
          </div>
        </header>

        {/* Audio & Vibration Unlock Banner */}
      {!narrator.audioUnlocked ? (
        <button
          type="button"
          onClick={narrator.unlockAudio}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-wolf-moon bg-wolf-moon/15 px-4 py-3 text-left text-xs font-bold text-wolf-moon"
        >
          <span>Chạm để BẬT CHUÔNG, GIỌNG NÓI &amp; RUNG báo thức khi tới lượt</span>
          <span className="shrink-0 whitespace-nowrap rounded-lg bg-wolf-moon px-3 py-1.5 text-[#151824]">
            Bật ngay
          </span>
        </button>
      ) : me && !me.isAlive ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-surface px-3.5 py-2 text-xs">
          <span className="font-semibold text-wolf-muted">
            Bạn đã rời cuộc chơi — máy tự động tắt chuông &amp; rung
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-surface px-3.5 py-2 text-xs">
          <span className="text-wolf-sage font-semibold">
            {narrator.muted ? 'Đang tắt chuông máy này' : 'Đã bật MP3 giọng Việt & rung'}
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={narrator.testSpeaker}
              className="font-bold text-wolf-moon underline"
            >
              Nghe thử loa
            </button>
            <button
              type="button"
              onClick={narrator.toggleMute}
              className="font-bold text-wolf-muted underline"
            >
              {narrator.muted ? 'Bật lại' : 'Tắt tạm'}
            </button>
          </div>
        </div>
      )}

      {session.actionError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-wolf-blood bg-wolf-blood/20 px-4 py-2.5 text-xs font-semibold text-wolf-blood backdrop-blur-md">
          <span>{session.actionError}</span>
          <button type="button" onClick={session.clearError} className="font-bold underline">
            Đóng
          </button>
        </div>
      )}

      <VoiceControlBar
        room={room}
        isHost={isHost}
        voice={voice}
        onToggleHostMute={session.toggleVoiceMute}
        onToggleRoomVoice={(enabled) => session.updateSettings({ voiceEnabled: enabled })}
      />

      {me && !me.isAlive && room.settings.spectatorRevealRoles && room.spectatorFeed && room.phase !== 'GAME_OVER' && (
        <section className="rounded-2xl border border-wolf-violet/60 bg-[#171226]/90 px-3.5 py-2.5 text-xs backdrop-blur-md space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-wolf-violet">
              👁 Chế độ Hồn ma toàn tri (chỉ người chết thấy)
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {room.spectatorFeed.guardTargetName && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-wolf-sage">
                🛡️ Bảo vệ: <strong>{room.spectatorFeed.guardTargetName}</strong>
              </span>
            )}
            {room.spectatorFeed.wolfTargetName && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-wolf-blood">
                🐺 Sói cắn: <strong>{room.spectatorFeed.wolfTargetName}</strong>
              </span>
            )}
            {room.spectatorFeed.seerTargetName && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-wolf-moon">
                🔮 Tiên tri soi: <strong>{room.spectatorFeed.seerTargetName}</strong>
              </span>
            )}
            {room.spectatorFeed.witchHealChosen && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-wolf-sage">
                🧪 Phù thủy đã cứu
              </span>
            )}
            {room.spectatorFeed.witchPoisonTargetName && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-wolf-blood">
                ☠️ Phù thủy độc: <strong>{room.spectatorFeed.witchPoisonTargetName}</strong>
              </span>
            )}
            {room.spectatorFeed.loversNames && (
              <span className="rounded-md bg-wolf-bg/80 px-2 py-0.5 text-pink-300">
                💘 Cặp đôi: <strong>{room.spectatorFeed.loversNames[0]} ♥ {room.spectatorFeed.loversNames[1]}</strong>
              </span>
            )}
          </div>
        </section>
      )}
      </div>

      {/* Centered Overlay Frame floating gracefully over the starry sky above the campfire */}
      <div
        className={`relative z-10 mx-auto max-w-xl px-4 pb-8 ${
          isSceneMode
            ? 'flex min-h-[calc(100vh-140px)] flex-col justify-start pt-4 sm:pt-8'
            : 'space-y-4 pt-2'
        }`}
      >
        <div className={hideCenterPanel && isSceneMode ? 'hidden' : 'animate-modal-pop space-y-4'}>

      {/* Unjoined guest form */}
      {!me && room.phase === 'LOBBY' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (joinName.trim()) void session.joinRoom({ playerName: joinName.trim() });
          }}
          className="card-night space-y-3 p-5"
        >
          <h2 className="text-lg font-extrabold text-wolf-ink">Tham gia làng #{room.roomCode}</h2>
          <input
            type="text"
            required
            maxLength={24}
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="Nhập tên của bạn..."
            className="input-night"
          />
          <button type="submit" disabled={session.pendingAction === 'join'} className="btn-moon w-full">
            {session.pendingAction === 'join' ? 'Đang vào...' : 'Vào phòng chơi ngay'}
          </button>
        </form>
      )}

      {/* LOBBY */}
      {room.phase === 'LOBBY' && (
        <>
          <HostSetupPanel
            room={room}
            isHost={isHost}
            pendingAction={session.pendingAction}
            onUpdateSettings={session.updateSettings}
            onStartGame={session.startGame}
            onKick={session.kickPlayer}
          />

          <div className="card-night space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-wolf-muted">
                Mời bạn bè (Mỗi người 1 điện thoại)
              </span>
              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                {showQr ? 'Ẩn QR' : 'Hiện QR'}
              </button>
            </div>
            {showQr && qrSvg && (
              <div className="flex flex-col items-center rounded-xl bg-wolf-bg p-3">
                <div
                  className="h-40 w-40 overflow-hidden rounded-xl bg-wolf-ink p-2"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* ROLE REVEAL */}
      {room.phase === 'ROLE_REVEAL' && me && room.myPrivate && (
        <div className="space-y-4">
          <RoleRevealCard
            role={room.myPrivate.role}
            loverPartnerName={room.myPrivate.loverPartnerName}
          />
          <div className="card-night p-4 text-center">
            {me.isReady ? (
              <div className="space-y-2">
                <p className="text-sm font-bold text-wolf-sage">
                  ✓ Đã sẵn sàng! Chờ{' '}
                  {room.players.filter((p) => !p.isReady).length} người khác xem bài...
                </p>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => void session.forceNight()}
                    className="text-xs font-bold text-wolf-moon underline"
                  >
                    Chủ phòng bắt đầu Đêm 1 luôn
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={session.pendingAction === 'ready'}
                onClick={() => void session.markReady()}
                className="btn-moon w-full text-base"
              >
                Tôi đã nhớ chức năng &amp; luật chơi →
              </button>
            )}
          </div>
        </div>
      )}

      {/* NIGHT PHASES */}
      {(room.phase === 'NIGHT_CUPID' ||
        room.phase === 'NIGHT_GUARD' ||
        room.phase === 'NIGHT_WEREWOLF' ||
        room.phase === 'NIGHT_SEER' ||
        room.phase === 'NIGHT_WITCH' ||
        room.phase === 'NIGHT_WHITE_WOLF' ||
        room.phase === 'NIGHT_PIPER') && (
        <NightPhasePanel
          room={room}
          isHost={isHost}
          pendingAction={session.pendingAction}
          onCupid={session.cupidAction}
          onGuard={session.guardAction}
          onWolf={session.wolfAction}
          onWhiteWolf={session.whiteWolfAction}
          onPiper={session.piperAction}
          onSeer={session.seerAction}
          onWitch={session.witchAction}
          onSkipNightStep={session.skipNightStep}
        />
      )}

      {/* HUNTER SHOT */}
      {room.phase === 'HUNTER_SHOT' && (
        <section className="card-night border-wolf-moon p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-wolf-blood/25 px-2.5 py-0.5 text-xs font-extrabold uppercase text-wolf-blood">
                Lộ diện chức năng: THỢ SĂN!
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-wolf-ink">
                {room.hunterPlayerName} đã chết &amp; rút súng kéo theo 1 người!
              </h2>
            </div>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-wolf-moon bg-wolf-moon/15 font-mono text-2xl font-extrabold text-wolf-moon tabular-nums">
              {hunterSeconds}s
            </span>
          </div>

          {me?.id === room.hunterPlayerId ? (
            <div className="space-y-3">
              <p className="text-sm text-wolf-muted">
                Bạn là Thợ săn vừa ngã xuống! Chọn nhanh 1 người còn sống để bắn kéo theo trong {hunterSeconds}s:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {room.players
                  .filter((p) => p.isAlive)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => void session.hunterShot({ targetPlayerId: p.id })}
                      className="rounded-xl border border-wolf-blood bg-wolf-blood/20 px-3 py-2.5 text-sm font-bold text-wolf-blood"
                    >
                      Bắn {p.name}
                    </button>
                  ))}
              </div>
              <button
                type="button"
                onClick={() => void session.hunterShot({ targetPlayerId: null })}
                className="btn-ghost w-full text-xs"
              >
                Không bắn ai
              </button>
            </div>
          ) : (
            <p className="text-sm text-wolf-muted">
              Đang chờ <strong>{room.hunterPlayerName} (Thợ săn)</strong> chọn mục tiêu trong {hunterSeconds}s trước khi chuyển sang bước tiếp theo...
            </p>
          )}

          {room.hunterNextContext === 'DAY_VOTE_RESULT' && room.lastDayVoteSummary && (
            <div className="rounded-xl border border-wolf-border bg-wolf-bg/80 p-3">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-wolf-muted">
                Chi tiết phiếu bầu vừa rồi
              </h3>
              <ul className="divide-y divide-wolf-border/60 text-xs">
                {room.lastDayVoteSummary.votes.map((entry) => (
                  <li key={entry.voterId} className="flex items-center justify-between py-1.5">
                    <span className="font-bold text-wolf-ink">{entry.voterName}</span>
                    <span className="font-semibold text-wolf-muted">
                      {!entry.didVote
                        ? 'Không bỏ phiếu'
                        : entry.targetPlayerName
                          ? `Vote → ${entry.targetPlayerName}`
                          : 'Phiếu trắng (Skip)'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* DAY ANNOUNCE (Strictly no leak of WHY nobody died!) */}
      {room.phase === 'DAY_ANNOUNCE' && room.lastNightSummary && (
        <section className="card-night space-y-4 border-wolf-moon/60 p-6 text-center">
          <span className="inline-block rounded-full bg-wolf-moon/20 px-3 py-0.5 text-xs font-bold text-wolf-moon">
            Trời sáng • Ngày thứ {room.dayNumber}
          </span>
          <h2 className="text-2xl font-extrabold text-wolf-ink">
            {room.lastNightSummary.deadPlayerNames.length === 0
              ? 'Đêm qua bình yên, không ai chết.'
              : `Đêm qua đã chết: ${room.lastNightSummary.deadPlayerNames.join(', ')}`}
          </h2>
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="btn-ghost w-full border-wolf-moon/50 text-sm text-wolf-moon"
          >
            Xem luật từng lá bài &amp; cách chơi
          </button>
          {isHost ? (
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <button type="button" onClick={() => void session.beginDiscuss()} className="btn-moon flex-1">
                Bắt đầu thảo luận
              </button>
              <button type="button" onClick={() => void session.openVote()} className="btn-ghost">
                Mở bỏ phiếu treo cổ
              </button>
            </div>
          ) : (
            <p className="text-xs text-wolf-muted">Chờ chủ phòng chuyển sang thảo luận hoặc bỏ phiếu...</p>
          )}
        </section>
      )}

      {/* MAYOR ELECTION (Morning 1) */}
      {room.phase === 'MAYOR_VOTE' && (
        <section className="card-night space-y-4 border-wolf-moon/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-wolf-moon">
                Bầu Trưởng làng • Sáng Ngày {room.dayNumber}
              </h2>
              <p className="text-xs text-wolf-muted">
                Người trúng cử có lá phiếu treo cổ tính ×1.5 (phá thế hòa)
              </p>
              <span className="font-mono text-xs font-bold tabular-nums text-wolf-moon">
                Đã vote: {room.players.filter((p) => p.isAlive && p.hasVoted).length}/
                {room.players.filter((p) => p.isAlive).length}
              </span>
            </div>
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 font-mono text-xl font-extrabold tabular-nums ${
                mayorVoteSeconds <= 10
                  ? 'border-wolf-blood bg-wolf-blood/20 text-wolf-blood'
                  : 'border-wolf-moon bg-wolf-moon/15 text-wolf-moon'
              }`}
            >
              {mayorVoteSeconds}s
            </div>
          </div>

          {me?.isAlive ? (
            me.hasVoted ? (
              <div className="space-y-2 rounded-2xl border-2 border-wolf-sage/60 bg-wolf-sage/15 px-4 py-6 text-center">
                <p className="text-2xl font-extrabold text-wolf-sage">
                  ✓ Đã xác nhận!
                </p>
                <p className="text-sm font-semibold text-wolf-ink">
                  {room.myMayorVoteTargetId
                    ? `Bạn đã bầu Trưởng làng cho: ${
                        room.players.find((p) => p.id === room.myMayorVoteTargetId)?.name ?? ''
                      }`
                    : 'Bạn đã chọn: Phiếu trắng (Bỏ qua)'}
                </p>
                <p className="text-xs text-wolf-muted">
                  Đang chờ các máy khác hoàn tất ({mayorVoteSeconds}s)...
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {room.players
                    .filter((p) => p.isAlive)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedMayorVote(p.id)}
                        className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                          selectedMayorVote === p.id
                            ? 'border-wolf-moon bg-wolf-moon text-[#151824]'
                            : 'border-wolf-border bg-wolf-bg text-wolf-ink'
                        }`}
                      >
                        {p.name}
                        {p.id === me.id ? ' (Tự ứng cử)' : ''}
                      </button>
                    ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={!selectedMayorVote || session.pendingAction === 'mayorVote'}
                    onClick={() => {
                      if (selectedMayorVote) {
                        void session.castMayorVote({ targetPlayerId: selectedMayorVote });
                        setSelectedMayorVote(null);
                      }
                    }}
                    className="btn-moon flex-1"
                  >
                    Chốt bầu Trưởng làng
                  </button>
                  <button
                    type="button"
                    disabled={session.pendingAction === 'mayorVote'}
                    onClick={() => {
                      void session.castMayorVote({ targetPlayerId: null });
                      setSelectedMayorVote(null);
                    }}
                    className="btn-ghost"
                  >
                    Phiếu trắng (Skip)
                  </button>
                </div>
              </div>
            )
          ) : (
            <p className="text-center text-sm text-wolf-muted">
              Bạn không còn sống — đang theo dõi kết quả bầu Trưởng làng...
            </p>
          )}

          {isHost && (
            <button
              type="button"
              onClick={() => void session.finalizeMayorVote()}
              className="w-full text-center text-xs font-bold text-wolf-muted underline"
            >
              Chủ phòng chốt kết quả bầu Trưởng làng luôn
            </button>
          )}
        </section>
      )}

      {/* MAYOR ELECTION RESULT */}
      {room.phase === 'MAYOR_VOTE_RESULT' && room.lastMayorVoteSummary && (
        <section className="card-night space-y-4 border-wolf-moon/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-wolf-moon/20 px-3 py-0.5 text-xs font-bold text-wolf-moon">
                Kết quả bầu Trưởng làng • Ngày {room.lastMayorVoteSummary.dayNumber}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold text-wolf-ink">
                {room.lastMayorVoteSummary.mayorPlayerName
                  ? `👑 ${room.lastMayorVoteSummary.headline}`
                  : room.lastMayorVoteSummary.headline}
              </h2>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-wolf-moon bg-wolf-moon/15 font-mono text-sm font-bold text-wolf-moon tabular-nums">
              {mayorResultSeconds}s
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Chi tiết phiếu bầu công khai
            </h3>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {room.lastMayorVoteSummary.votes.map((entry) => (
                <div
                  key={entry.voterId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-bg/70 px-3 py-2 text-xs"
                >
                  <span className="truncate font-bold text-wolf-ink">{entry.voterName}</span>
                  <span
                    className={`shrink-0 font-semibold ${
                      entry.targetPlayerName ? 'text-wolf-moon' : 'text-wolf-muted'
                    }`}
                  >
                    {entry.targetPlayerName
                      ? `→ ${entry.targetPlayerName}`
                      : entry.didVote
                        ? 'Phiếu trắng'
                        : 'Chưa bỏ phiếu'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <button type="button" onClick={() => void session.beginDiscuss()} className="btn-moon w-full">
              Vào thảo luận ngay
            </button>
          ) : (
            <p className="text-center text-xs text-wolf-muted">
              Tự động chuyển sang thảo luận sau {mayorResultSeconds}s...
            </p>
          )}
        </section>
      )}

      {/* DAY DISCUSS */}
      {room.phase === 'DAY_DISCUSS' && (
        <section className="card-night space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-wolf-moon">
              Thảo luận • Ngày {room.dayNumber}
            </h2>
            {me && room.myPrivate && (
              <span className="text-xs font-semibold text-wolf-muted">
                Còn sống: {room.players.filter((p) => p.isAlive).length}/{room.players.length}
              </span>
            )}
          </div>
          {room.lastNightSummary && (
            <p className="rounded-xl bg-wolf-bg px-3.5 py-2.5 text-sm font-semibold text-wolf-ink">
              {room.lastNightSummary.headline}
            </p>
          )}
          {(() => {
            const currentMayor = room.players.find((p) => p.isMayor);
            if (!currentMayor) return null;
            return (
              <p className="rounded-xl border border-wolf-moon/50 bg-wolf-moon/15 px-3.5 py-2 text-xs font-bold text-wolf-moon">
                👑 Trưởng làng hiện tại: {currentMayor.name} (phiếu treo cổ tính ×1.5)
              </p>
            );
          })()}
          <p className="text-sm text-wolf-muted">
            Cả làng nói chuyện trực tiếp tại bàn để tìm ra Ma Sói. Khi sẵn sàng, chủ phòng mở bỏ phiếu treo cổ.
          </p>
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="btn-ghost w-full border-wolf-moon/50 text-sm text-wolf-moon"
          >
            Xem luật từng lá bài &amp; cách chơi
          </button>
          {isHost && (
            <div className="space-y-2">
              {room.dayNumber === 1 && !room.lastMayorVoteSummary && (
                <button
                  type="button"
                  onClick={() => void session.openMayorVote()}
                  className="btn-moon w-full"
                >
                  👑 Bầu Trưởng làng (Ngày 1)
                </button>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void session.openVote()}
                  className={
                    room.dayNumber === 1 && !room.lastMayorVoteSummary
                      ? 'btn-ghost flex-1'
                      : 'btn-moon flex-1'
                  }
                >
                  Mở bỏ phiếu treo cổ
                </button>
                <button type="button" onClick={() => void session.nextNight()} className="btn-ghost">
                  Sang đêm tiếp theo (Không treo)
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* DAY VOTE */}
      {room.phase === 'DAY_VOTE' && (
        <section className="card-night space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-wolf-blood">
                Bỏ phiếu treo cổ • Ngày {room.dayNumber}
              </h2>
              <span className="font-mono text-xs font-bold tabular-nums text-wolf-muted">
                Đã vote: {room.players.filter((p) => p.isAlive && p.hasVoted).length}/
                {room.players.filter((p) => p.isAlive && !p.isFoolRevealed).length}
              </span>
            </div>
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 font-mono text-xl font-extrabold tabular-nums ${
                voteSeconds <= 10
                  ? 'border-wolf-blood bg-wolf-blood/20 text-wolf-blood'
                  : 'border-wolf-moon bg-wolf-moon/15 text-wolf-moon'
              }`}
            >
              {voteSeconds}s
            </div>
          </div>

          {me?.isAlive && !me.isFoolRevealed ? (
            me.hasVoted ? (
              <div className="rounded-2xl border-2 border-wolf-sage/60 bg-wolf-sage/15 px-4 py-6 text-center space-y-2">
                <p className="text-2xl font-extrabold text-wolf-sage">
                  ✓ Đã xác nhận!
                </p>
                <p className="text-sm font-semibold text-wolf-ink">
                  {room.myDayVoteTargetId
                    ? `Bạn đã chốt treo cổ: ${
                        room.players.find((p) => p.id === room.myDayVoteTargetId)?.name ?? ''
                      }`
                    : 'Bạn đã chọn: Phiếu trắng (Skip)'}
                </p>
                <p className="text-xs text-wolf-muted">
                  Đang chờ các máy khác hoàn tất bỏ phiếu (tự động Skip nếu hết {voteSeconds}s)...
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {room.players
                    .filter((p) => p.isAlive && p.id !== me.id)
                    .map((p) => {
                      const picked = selectedDayVote === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedDayVote(p.id)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                            picked
                              ? 'border-wolf-blood bg-wolf-blood/25 text-wolf-blood'
                              : 'border-wolf-border bg-wolf-card text-wolf-ink'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={!selectedDayVote || pendingVote(session.pendingAction)}
                    onClick={() => {
                      if (selectedDayVote) {
                        void session.castVote({ targetPlayerId: selectedDayVote });
                        setSelectedDayVote(null);
                      }
                    }}
                    className="btn-moon flex-1"
                  >
                    Chốt phiếu treo cổ
                  </button>
                  <button
                    type="button"
                    disabled={pendingVote(session.pendingAction)}
                    onClick={() => {
                      void session.castVote({ targetPlayerId: null });
                      setSelectedDayVote(null);
                    }}
                    className="btn-ghost"
                  >
                    Phiếu trắng (Skip)
                  </button>
                </div>
              </div>
            )
          ) : (
            <p className="text-sm text-wolf-muted">
              {me?.isFoolRevealed
                ? 'Bạn là Kẻ ngốc đã lộ bài nên mất quyền bỏ phiếu treo cổ.'
                : 'Bạn đã rời cuộc chơi nên chỉ quan sát kết quả.'}
            </p>
          )}

          {isHost && (
            <button
              type="button"
              onClick={() => void session.finalizeVote()}
              className="w-full text-center text-xs font-bold text-wolf-muted underline"
            >
              Chủ phòng chốt kết quả bỏ phiếu luôn
            </button>
          )}
        </section>
      )}

      {/* DAY VOTE RESULT (Public breakdown: who voted whom & who voted blank/skip) */}
      {room.phase === 'DAY_VOTE_RESULT' && room.lastDayVoteSummary && (
        <section className="card-night space-y-4 border-wolf-moon/60 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-wolf-moon/20 px-3 py-0.5 text-xs font-bold text-wolf-moon">
                Kết quả bỏ phiếu • Ngày {room.lastDayVoteSummary.dayNumber}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold text-wolf-ink">
                {room.lastDayVoteSummary.headline}
              </h2>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-wolf-moon bg-wolf-moon/15 font-mono text-lg font-extrabold text-wolf-moon tabular-nums">
              {voteResultSeconds}s
            </div>
          </div>

          <div className="rounded-xl border border-wolf-border bg-wolf-bg/80 p-3">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Chi tiết phiếu bầu công khai
            </h3>
            <ul className="divide-y divide-wolf-border/60 text-sm">
              {room.lastDayVoteSummary.votes.map((entry) => (
                <li
                  key={entry.voterId}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <span className="font-bold text-wolf-ink">{entry.voterName}</span>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                      !entry.didVote
                        ? 'bg-wolf-card text-wolf-muted'
                        : entry.targetPlayerName
                          ? 'bg-wolf-blood/20 text-wolf-blood'
                          : 'bg-wolf-moon/20 text-wolf-moon'
                    }`}
                  >
                    {!entry.didVote
                      ? 'Không bỏ phiếu'
                      : entry.targetPlayerName
                        ? `Vote → ${entry.targetPlayerName}`
                        : 'Phiếu trắng (Skip)'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {isHost ? (
            <button
              type="button"
              onClick={() => void session.nextNight()}
              className="btn-moon w-full"
            >
              Chuyển sang đêm tiếp theo ngay →
            </button>
          ) : (
            <p className="text-center text-xs text-wolf-muted">
              Tự động chuyển sang đêm tiếp theo sau {voteResultSeconds}s...
            </p>
          )}
        </section>
      )}

      {/* GAME OVER */}
      {room.phase === 'GAME_OVER' && (
        <section className="card-night space-y-4 p-5">
          <div className="text-center">
            <span className="inline-block rounded-full bg-wolf-moon px-3 py-0.5 text-xs font-bold text-[#151824]">
              Kết thúc ván chơi
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-wolf-ink">
              {room.summary.winningTeam === 'VILLAGE'
                ? 'Phe Dân Làng Chiến Thắng!'
                : room.summary.winningTeam === 'WOLF'
                  ? 'Phe Ma Sói Chiến Thắng!'
                  : room.summary.winningTeam === 'TANNER'
                    ? 'Kẻ Chán Đời Chiến Thắng!'
                    : room.summary.winningTeam === 'WHITE_WOLF'
                      ? 'Sói Trắng Chiến Thắng Độc Lập!'
                      : room.summary.winningTeam === 'PIPER'
                        ? 'Người Thổi Sáo Chiến Thắng!'
                        : 'Cặp Đôi Chiến Thắng!'}
            </h2>
            <p className="mt-1 text-sm text-wolf-muted">{room.summary.reason}</p>
          </div>

          <div className="divide-y divide-wolf-border rounded-xl border border-wolf-border bg-wolf-bg/70">
            {room.players.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2.5">
                  {p.revealedRole && <RoleBadgeSvg role={p.revealedRole} className="h-9 w-9" />}
                  <div>
                    <p className="font-bold text-wolf-ink">
                      {p.name} {p.isLoverRevealed ? '♥' : ''}
                    </p>
                    <p className="text-xs text-wolf-muted">
                      {p.revealedRole ? ROLE_DEFINITIONS[p.revealedRole].name : ''} •{' '}
                      {p.isAlive ? 'Sống sót' : 'Đã chết'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isHost && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void session.startGame({ autoFitSeats: true })}
                className="btn-moon flex-1"
              >
                Chia ván mới luôn!
              </button>
              <button type="button" onClick={() => void session.reset()} className="btn-ghost">
                Về thiết lập lại
              </button>
            </div>
          )}
        </section>
      )}

      {/* Living Status Strip during active play */}
      {room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER' && (
        <div className="card-night p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-wolf-muted">
            Danh sách dân làng ({room.players.filter((p) => p.isAlive).length} còn sống)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {room.players.map((p) => (
              <span
                key={p.id}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  p.isAlive
                    ? 'border-wolf-border bg-wolf-card text-wolf-ink'
                    : 'border-wolf-blood/30 bg-wolf-bg text-wolf-muted line-through'
                }`}
              >
                {p.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* All-Roles Rules Modal */}
        </div>
      </div>

      {showRulesModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowRulesModal(false)}
        >
          <div
            className="card-night max-h-[85vh] w-full max-w-lg space-y-3 overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-extrabold text-wolf-moon">
              Luật các chức năng trong Ma Sói
            </h2>
            {Object.values(ROLE_DEFINITIONS).map((def) => (
              <div key={def.id} className="rounded-xl border border-wolf-border bg-wolf-bg/70 p-3">
                <div className="flex items-center gap-2.5">
                  <RoleBadgeSvg role={def.id} className="h-9 w-9 shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold text-wolf-ink">{def.name}</h3>
                    <p className="text-xs text-wolf-muted">{def.shortTagline}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-wolf-ink/90">
                  {def.howToPlay[0]} {def.importantNotes[0] ?? ''}
                </p>
              </div>
            ))}
            <button type="button" onClick={() => setShowRulesModal(false)} className="btn-moon w-full">
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Fixed Thumb-Friendly Floating Mic Toggle for Mobile Players */}
      {room.settings.voiceEnabled && room.myPlayerId && (
        <div className="fixed right-4 bottom-5 z-40">
          {voice.micStatus !== 'ready' ? (
            <button
              type="button"
              onClick={() => void voice.enableMic()}
              disabled={voice.micStatus === 'requesting'}
              aria-label="Bật micro của bạn"
              className="flex items-center gap-2 rounded-full border-2 border-wolf-moon bg-wolf-moon px-4 py-3 text-xs font-extrabold text-[#151824] shadow-lg transition-transform active:scale-95 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
              <span>{voice.micStatus === 'requesting' ? 'Đang mở...' : 'Bật mic'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!room.myVoice.canSpeak}
              onClick={voice.toggleSelfMute}
              aria-pressed={room.myVoice.canSpeak && !voice.isSelfMuted}
              aria-label={
                !room.myVoice.canSpeak
                  ? 'Micro đang tạm khóa theo luật'
                  : voice.isSelfMuted
                    ? 'Mở micro của bạn'
                    : 'Tắt micro của bạn'
              }
              className={`flex items-center gap-2 rounded-full border-2 px-4 py-3 text-xs font-extrabold shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                room.myVoice.canSpeak && !voice.isSelfMuted
                  ? voice.isLocalSpeaking
                    ? 'border-wolf-sage bg-wolf-sage text-[#151824] ring-4 ring-wolf-sage/40'
                    : 'border-wolf-sage bg-wolf-surface text-wolf-sage'
                  : 'border-wolf-blood/70 bg-wolf-surface text-wolf-blood'
              }`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
                {(!room.myVoice.canSpeak || voice.isSelfMuted) && (
                  <line x1="3" x2="21" y1="3" y2="21" />
                )}
              </svg>
              <span>
                {!room.myVoice.canSpeak
                  ? 'Mic khóa'
                  : voice.isSelfMuted
                    ? 'Mở mic'
                    : voice.isLocalSpeaking
                      ? 'Đang nói'
                      : 'Tắt mic'}
              </span>
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function pendingVote(pendingAction: string | null): boolean {
  return pendingAction === 'vote';
}
