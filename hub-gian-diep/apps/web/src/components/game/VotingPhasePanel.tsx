'use client';

import type { CastVoteInput, PlayerRoomView } from '@cafe-spy/shared';
import { CharacterAvatarSvg } from '@/components/cafe-table/CafeIllustrations';
import { SecretWordCard } from './SecretWordCard';

interface VotingPhasePanelProps {
  room: Extract<PlayerRoomView, { phase: 'VOTING' }>;
  isHost: boolean;
  selectedTargetId: string | null;
  pendingAction: string | null;
  onSelectTarget: (playerId: string) => void;
  onCastVote: (input: CastVoteInput) => Promise<boolean>;
  onForceFinalize: () => Promise<boolean>;
}

export function VotingPhasePanel({
  room,
  isHost,
  selectedTargetId,
  pendingAction,
  onSelectTarget,
  onCastVote,
  onForceFinalize,
}: VotingPhasePanelProps): React.JSX.Element {
  const me = room.players.find((p) => p.id === room.myPlayerId) ?? null;
  const canVote = Boolean(me?.isAlive);
  const effectiveSelection = selectedTargetId ?? room.myVotedTargetId;

  const candidates = room.players.filter(
    (p) =>
      p.isAlive &&
      room.eligibleCandidateIds.includes(p.id) &&
      p.id !== room.myPlayerId,
  );

  const votedCount = room.players.filter((p) => p.isAlive && p.hasVoted).length;
  const totalAlive = room.players.filter((p) => p.isAlive).length;

  return (
    <div className="space-y-3">
      <SecretWordCard secret={room.mySecret} compact defaultRevealed={false} />

      <section className="card-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cafe-accent">
              {room.isTieBreak
                ? 'Hòa phiếu! Bỏ phiếu vòng phụ'
                : `Cuối vòng ${room.roundNumber} • Bỏ phiếu kín trên điện thoại`}
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-cafe-ink">
              Ai đang cầm từ khóa khác cả bàn?
            </h2>
          </div>
          <span className="rounded-full border border-cafe-border bg-[#FAF3E6] px-3 py-1 font-mono text-xs font-bold tabular-nums">
            Đã chốt: {votedCount}/{totalAlive}
          </span>
        </div>

        {room.isTieBreak && room.lastVoteResult && (
          <div className="mt-3 rounded-xl border border-cafe-amber/50 bg-cafe-amber/10 px-3.5 py-2.5 text-xs font-medium text-cafe-ink">
            Lượt vote vừa rồi hòa phiếu! Cả bàn chỉ bỏ phiếu lại giữa các ứng viên đồng phiếu cao nhất. Nếu vẫn tiếp tục hòa, vòng này sẽ không ai bị loại.
          </div>
        )}

        {!canVote ? (
          <p className="mt-4 rounded-xl border border-cafe-border bg-[#FAF3E6] p-3.5 text-sm font-medium text-cafe-muted">
            {me
              ? 'Bạn đã lộ diện ở vòng trước nên chỉ theo dõi kết quả bỏ phiếu của bàn nhé!'
              : 'Bạn đang ở chế độ xem bàn chơi.'}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {candidates.map((candidate) => {
                const isSelected = effectiveSelection === candidate.id;
                const isLockedVote = room.myVotedTargetId === candidate.id;
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => onSelectTarget(candidate.id)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-cafe-ink bg-cafe-danger/10 ring-2 ring-cafe-danger/30'
                        : 'border-cafe-border bg-white hover:border-cafe-ink/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CharacterAvatarSvg
                        avatarId={candidate.avatarId}
                        className="h-9 w-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-cafe-ink">
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[11px] text-cafe-muted">
                          Ghế #{candidate.seatIndex + 1}
                        </p>
                      </div>
                    </div>
                    {isLockedVote ? (
                      <span className="shrink-0 rounded-full bg-cafe-danger px-2 py-0.5 text-[10px] font-bold text-white">
                        Phiếu của bạn
                      </span>
                    ) : isSelected ? (
                      <span className="shrink-0 rounded-full bg-cafe-ink px-2 py-0.5 text-[10px] font-bold text-white">
                        Đang chọn
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={
                !effectiveSelection ||
                effectiveSelection === room.myVotedTargetId ||
                pendingAction === 'vote'
              }
              onClick={() => {
                if (effectiveSelection) {
                  void onCastVote({ targetPlayerId: effectiveSelection });
                }
              }}
              className="btn-primary w-full"
            >
              {pendingAction === 'vote'
                ? 'Đang gửi phiếu...'
                : room.myVotedTargetId
                  ? effectiveSelection !== room.myVotedTargetId
                    ? 'Đổi sang người này'
                    : 'Đã chốt phiếu! Đang đợi cả bàn...'
                  : 'Chốt phiếu bầu kín'}
            </button>
          </div>
        )}

        {isHost && votedCount > 0 && votedCount < totalAlive && (
          <div className="mt-3 border-t border-cafe-border pt-2.5 text-center">
            <button
              type="button"
              disabled={pendingAction === 'finalizeVotes'}
              onClick={() => void onForceFinalize()}
              className="text-xs font-bold text-cafe-accent underline"
            >
              Chủ bàn chốt sổ kết quả luôn (nếu có máy bị rớt mạng)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
