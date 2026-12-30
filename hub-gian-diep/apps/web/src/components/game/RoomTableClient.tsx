'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PublicPlayerSeatView } from '@cafe-spy/shared';
import { CafeTableStage } from '@/components/cafe-table/CafeTableStage';
import { QrInviteCard } from '@/components/cafe-table/QrInviteCard';
import { GameOverPanel } from '@/components/game/GameOverPanel';
import { HostSetupPanel } from '@/components/game/HostSetupPanel';
import { JoinSeatCard } from '@/components/game/JoinSeatCard';
import { MrWhiteGuessPanel } from '@/components/game/MrWhiteGuessPanel';
import { InlineDealRulesCard, RulesModalDialog } from '@/components/game/RulesCard';
import { SecretWordCard } from '@/components/game/SecretWordCard';
import { SpeakingPhasePanel } from '@/components/game/SpeakingPhasePanel';
import { VoiceControlBar } from '@/components/game/VoiceControlBar';
import { VotingPhasePanel } from '@/components/game/VotingPhasePanel';
import { useRoomSession } from '@/hooks/useRoomSession';
import { useVoiceChat } from '@/hooks/useVoiceChat';
import { formatRoleLabel } from '@/lib/formatters';

interface RoomTableClientProps {
  roomCode: string;
}

function RoomTableSkeleton({ roomCode }: { roomCode: string }): React.JSX.Element {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-8 w-44 animate-pulse rounded-xl bg-cafe-elevated" />
        <div className="h-8 w-24 animate-pulse rounded-xl bg-cafe-elevated" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="card-paper flex aspect-square w-full flex-col items-center justify-center bg-[#FAF3E6] p-6">
            <div className="h-44 w-44 animate-pulse rounded-full border-4 border-cafe-border bg-cafe-wood/30" />
            <p className="mt-4 font-mono text-xs font-bold text-cafe-muted">
              Đang kết nối tới bàn #{roomCode}...
            </p>
          </div>
        </div>
        <div className="space-y-4 lg:col-span-6">
          <div className="card-paper h-48 animate-pulse bg-cafe-surface p-5" />
          <div className="card-paper h-40 animate-pulse bg-cafe-surface p-5" />
        </div>
      </div>
    </main>
  );
}

export function RoomTableClient({ roomCode }: RoomTableClientProps): React.JSX.Element {
  const router = useRouter();
  const session = useRoomSession(roomCode);
  const [selectedEmptySeat, setSelectedEmptySeat] = useState<number | null>(null);
  const [selectedVoteTargetId, setSelectedVoteTargetId] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const { state } = session;
  const readyRoom = state.status === 'ready' ? state.room : null;
  const voice = useVoiceChat({
    socket: session.socket,
    isSocketConnected: state.status === 'ready' && state.isSocketConnected,
    roomCode,
    myPlayerId: readyRoom?.myPlayerId ?? null,
    myVoice: readyRoom?.myVoice ?? null,
    peerIds: readyRoom ? readyRoom.players.map((p) => p.id) : [],
  });

  if (state.status === 'loading') {
    return <RoomTableSkeleton roomCode={roomCode} />;
  }

  if (state.status === 'not_found') {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
        <div className="card-paper p-6 text-center">
          <span className="inline-block rounded-full bg-cafe-elevated px-3 py-1 font-mono text-xs font-bold text-cafe-muted">
            Mã bàn #{roomCode}
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-cafe-ink">
            Bàn cà phê này chưa mở hoặc đã tan tiệc
          </h1>
          <p className="mt-2 text-sm text-cafe-muted">{state.message}</p>
          <Link href="/" className="btn-primary mt-5 w-full">
            Quay về mở bàn mới
          </Link>
        </div>
      </main>
    );
  }

  if (state.status === 'error') {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
        <div className="card-paper p-6 text-center">
          <h1 className="font-display text-xl font-bold text-cafe-danger">
            Chưa kết nối được tới bàn #{roomCode}
          </h1>
          <p className="mt-2 text-sm text-cafe-muted">{state.message}</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void session.retryLoad()}
              className="btn-primary w-full"
            >
              Thử kết nối lại
            </button>
            <Link href="/" className="btn-secondary w-full">
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { room, isSocketConnected } = state;
  const mySeat = room.players.find((p) => p.id === room.myPlayerId) ?? null;
  const isSeated = mySeat !== null;
  const isHost = Boolean(mySeat && mySeat.id === room.hostPlayerId);

  const handleEmptyChairClick = (seatIndex: number): void => {
    if (!isSeated) {
      setSelectedEmptySeat(seatIndex);
    } else if (room.phase === 'LOBBY') {
      void session.updateProfile({ seatIndex });
    }
  };

  const handlePlayerSeatClick = (target: PublicPlayerSeatView): void => {
    if (
      room.phase === 'VOTING' &&
      isSeated &&
      mySeat.isAlive &&
      target.id !== mySeat.id &&
      room.eligibleCandidateIds.includes(target.id)
    ) {
      setSelectedVoteTargetId(target.id);
    }
  };

  const handleLeaveTable = async (): Promise<void> => {
    const ok = await session.leaveTable();
    if (ok) {
      router.push('/');
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-3.5 py-4 sm:px-6 sm:py-6">
      {/* Top Room Navigation Bar */}
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/gian-diep"
            className="rounded-xl border-2 border-cafe-ink bg-cafe-surface px-2.5 py-1.5 text-xs font-bold text-cafe-ink hover:bg-cafe-elevated"
          >
            ← Đổi trò chơi
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold text-cafe-ink sm:text-xl">
                Bàn Cà Phê #{room.roomCode}
              </h1>
              <span
                title={isSocketConnected ? 'Đồng bộ tức thời' : 'Đang đồng bộ dự phòng'}
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  isSocketConnected ? 'bg-cafe-sage' : 'bg-cafe-amber'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            Luật chơi
          </button>
          {isSeated && (
            <button
              type="button"
              disabled={session.pendingAction === 'leave'}
              onClick={() => void handleLeaveTable()}
              className="rounded-xl border-2 border-cafe-border bg-white px-3 py-1.5 text-xs font-bold text-cafe-danger hover:border-cafe-danger"
            >
              Rời ghế
            </button>
          )}
        </div>
      </header>

      <div className="mb-4">
        <VoiceControlBar
          room={room}
          isHost={isHost}
          voice={voice}
          onToggleHostMute={session.toggleVoiceMute}
          onToggleRoomVoice={(enabled) => session.updateSettings({ voiceEnabled: enabled })}
        />
      </div>

      {/* Dismissible Action Error Alert */}
      {session.actionError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border-2 border-cafe-danger bg-cafe-danger/10 px-4 py-2.5 text-sm font-semibold text-cafe-danger"
        >
          <span>{session.actionError}</span>
          <button
            type="button"
            onClick={session.clearActionError}
            aria-label="Đóng thông báo lỗi"
            className="rounded px-2 py-0.5 text-xs font-bold hover:bg-cafe-danger/15"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Vote Elimination Announcement Banner (shown after round 1+ vote) */}
      {room.lastVoteResult &&
        !room.lastVoteResult.isTie &&
        room.lastVoteResult.eliminatedPlayerName &&
        room.phase !== 'GAME_OVER' && (
          <div className="mb-4 rounded-xl border-2 border-cafe-ink bg-[#FFF8EB] px-4 py-2.5 text-sm font-medium text-cafe-ink">
            Kết quả bỏ phiếu vòng {room.lastVoteResult.round}:{' '}
            <strong>{room.lastVoteResult.eliminatedPlayerName}</strong> đã bị cả bàn loại và lộ diện là{' '}
            <strong className="text-cafe-accent">
              {room.lastVoteResult.eliminatedRole
                ? formatRoleLabel(room.lastVoteResult.eliminatedRole)
                : 'ẩn số'}
            </strong>
            !
          </div>
        )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Dynamic Cafe Table + Invite QR */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:col-span-6">
          <CafeTableStage
            room={room}
            selectedEmptySeat={selectedEmptySeat}
            selectedVoteTargetId={selectedVoteTargetId}
            onSelectEmptySeat={handleEmptyChairClick}
            onSelectPlayerSeat={handlePlayerSeatClick}
          />

          {room.phase === 'LOBBY' && <QrInviteCard roomCode={room.roomCode} />}
        </div>

        {/* Right Column: Phase-Specific Individual Phone Interface */}
        <div className="space-y-4 lg:col-span-6">
          {/* Unseated visitor joining on their own phone */}
          {!isSeated && room.phase === 'LOBBY' && (
            <JoinSeatCard
              mode="join"
              selectedSeatIndex={selectedEmptySeat}
              maxPlayers={room.settings.maxPlayers}
              isSubmitting={session.pendingAction === 'join'}
              onJoin={session.joinTable}
            />
          )}

          {!isSeated && room.phase !== 'LOBBY' && (
            <div className="card-paper p-5 text-center">
              <h2 className="font-display text-lg font-bold text-cafe-ink">
                Bàn đang trong ván chơi
              </h2>
              <p className="mt-1 text-sm text-cafe-muted">
                Bạn đang xem trực tiếp diễn biến trên bàn. Đợi ván này kết thúc để chọn ghế ngồi vào chơi cùng nhé!
              </p>
            </div>
          )}

          {/* Seated Player Views by Phase (Exhaustive Switch) */}
          {room.phase === 'LOBBY' && (
            <>
              {isSeated && (
                <JoinSeatCard
                  mode="edit"
                  currentSeat={mySeat}
                  selectedSeatIndex={mySeat.seatIndex}
                  maxPlayers={room.settings.maxPlayers}
                  isSubmitting={session.pendingAction === 'profile'}
                  onUpdate={session.updateProfile}
                />
              )}

              <HostSetupPanel
                room={room}
                isHost={isHost}
                pendingAction={session.pendingAction}
                onUpdateSettings={session.updateSettings}
                onStartGame={session.startGame}
                onKickPlayer={(targetPlayerId) =>
                  session.kickPlayer({ targetPlayerId })
                }
              />
            </>
          )}

          {room.phase === 'ROLE_REVEAL' && (
            <div className="space-y-4">
              {isSeated && <SecretWordCard secret={room.mySecret} defaultRevealed />}

              {isSeated && (
                <div className="card-paper p-4">
                  {mySeat.isReady ? (
                    <div className="text-center">
                      <p className="text-sm font-bold text-cafe-sage">
                        ✓ Bạn đã sẵn sàng! Đang chờ{' '}
                        {room.players.filter((p) => !p.isReady).length} bạn khác xem bài...
                      </p>
                      {isHost && (
                        <button
                          type="button"
                          disabled={session.pendingAction === 'beginSpeaking'}
                          onClick={() => void session.forceBeginSpeaking()}
                          className="mt-2 text-xs font-bold text-cafe-accent underline"
                        >
                          Chủ bàn bắt đầu vòng mô tả luôn
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={session.pendingAction === 'ready'}
                      onClick={() => void session.markReady()}
                      className="btn-primary w-full text-base"
                    >
                      {session.pendingAction === 'ready'
                        ? 'Đang xác nhận...'
                        : 'Tôi đã nhớ từ & đọc hiểu luật chơi →'}
                    </button>
                  )}
                </div>
              )}

              {/* Explicitly requested: Always display easy-to-read rules right when dealing cards */}
              <InlineDealRulesCard
                totalPlayers={room.players.length}
                settings={room.settings}
              />
            </div>
          )}

          {room.phase === 'SPEAKING' && (
            <SpeakingPhasePanel
              room={room}
              isHost={isHost}
              pendingAction={session.pendingAction}
              onCompleteTurn={session.completeTurn}
            />
          )}

          {room.phase === 'VOTING' && (
            <VotingPhasePanel
              room={room}
              isHost={isHost}
              selectedTargetId={selectedVoteTargetId}
              pendingAction={session.pendingAction}
              onSelectTarget={setSelectedVoteTargetId}
              onCastVote={async (input) => {
                const ok = await session.castVote(input);
                if (ok) {
                  setSelectedVoteTargetId(null);
                }
                return ok;
              }}
              onForceFinalize={session.forceFinalizeVotes}
            />
          )}

          {room.phase === 'MR_WHITE_GUESS' && (
            <MrWhiteGuessPanel
              room={room}
              isHost={isHost}
              pendingAction={session.pendingAction}
              onSubmitGuess={session.submitMrWhiteGuess}
            />
          )}

          {room.phase === 'GAME_OVER' && (
            <GameOverPanel
              room={room}
              isHost={isHost}
              pendingAction={session.pendingAction}
              onPlayAgain={session.startGame}
              onBackToLobby={session.resetToLobby}
            />
          )}
        </div>
      </div>

      <RulesModalDialog
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        totalPlayers={Math.max(3, room.players.length)}
        settings={room.settings}
      />
    </main>
  );
}
