'use client';

import type { PlayerRoomView, StartGameInput } from '@cafe-spy/shared';
import { CharacterAvatarSvg } from '@/components/cafe-table/CafeIllustrations';
import { formatRoleLabel, formatWinningTeamHeadline } from '@/lib/formatters';

interface GameOverPanelProps {
  room: Extract<PlayerRoomView, { phase: 'GAME_OVER' }>;
  isHost: boolean;
  pendingAction: string | null;
  onPlayAgain: (input?: StartGameInput) => Promise<{ ok: boolean; errorCode?: string }>;
  onBackToLobby: () => Promise<boolean>;
}

export function GameOverPanel({
  room,
  isHost,
  pendingAction,
  onPlayAgain,
  onBackToLobby,
}: GameOverPanelProps): React.JSX.Element {
  const { summary } = room;
  const leaderboard = [...room.players].sort((a, b) => b.score - a.score);

  const badgeColors =
    summary.winningTeam === 'CIVILIAN'
      ? 'bg-cafe-sage text-white'
      : summary.winningTeam === 'UNDERCOVER'
        ? 'bg-cafe-danger text-white'
        : 'bg-cafe-amber text-white';

  return (
    <section className="card-paper space-y-4 p-5">
      <div className="text-center">
        <span className={`inline-block rounded-full px-3.5 py-1 text-xs font-bold ${badgeColors}`}>
          Kết quả ván #{room.gamesPlayed} • {summary.categoryLabel}
        </span>
        <h2 className="mt-2 font-display text-2xl font-bold text-cafe-ink sm:text-3xl">
          {formatWinningTeamHeadline(summary.winningTeam)}
        </h2>
        <p className="mx-auto mt-1.5 max-w-prose text-sm leading-relaxed text-cafe-muted">
          {summary.reason}
        </p>
      </div>

      {/* Both Words Revealed Side by Side */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border-2 border-cafe-sage bg-cafe-sage/10 p-3.5 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-cafe-sage">
            Từ khóa Phe Dân Thường
          </span>
          <p className="mt-1 font-display text-xl font-bold text-cafe-ink">
            {summary.civilianWord}
          </p>
        </div>
        <div className="rounded-2xl border-2 border-cafe-danger bg-cafe-danger/10 p-3.5 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-cafe-danger">
            Từ khóa Phe Gián Điệp
          </span>
          <p className="mt-1 font-display text-xl font-bold text-cafe-ink">
            {summary.spyWord}
          </p>
        </div>
      </div>

      {summary.mrWhiteGuessText && (
        <p className="rounded-xl border border-cafe-border bg-[#FAF3E6] px-3 py-2 text-center text-xs font-medium text-cafe-ink">
          Ông Trắng đã đoán: <strong>“{summary.mrWhiteGuessText}”</strong>
        </p>
      )}

      {/* Full Table Role Reveal & Cumulative Scoreboard */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-cafe-muted">
          Lật bài cả bàn &amp; Bảng điểm tích lũy
        </h3>
        <div className="mt-2 divide-y divide-cafe-border rounded-xl border border-cafe-border bg-white">
          {leaderboard.map((p, index) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="w-4 font-mono text-xs font-bold text-cafe-muted tabular-nums">
                  {index + 1}.
                </span>
                <CharacterAvatarSvg avatarId={p.avatarId} className="h-8 w-8 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-cafe-ink">
                    {p.name}{' '}
                    {p.id === room.myPlayerId && (
                      <span className="text-xs font-semibold text-cafe-accent">(Bạn)</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-cafe-muted">
                    {p.revealedRole ? formatRoleLabel(p.revealedRole) : 'Người chơi'}
                    {p.revealedWord ? ` • “${p.revealedWord}”` : ' • Giấy trắng'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-[#FAF3E6] px-2.5 py-1 font-mono text-xs font-bold text-cafe-ink tabular-nums">
                {p.score} điểm
              </span>
            </div>
          ))}
        </div>
      </div>

      {isHost ? (
        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <button
            type="button"
            disabled={pendingAction === 'start'}
            onClick={() => void onPlayAgain({ autoFitSeats: true })}
            className="btn-primary flex-1"
          >
            {pendingAction === 'start' ? 'Đang chia bài...' : 'Chia bài ván tiếp theo luôn!'}
          </button>
          <button
            type="button"
            disabled={pendingAction === 'reset'}
            onClick={() => void onBackToLobby()}
            className="btn-secondary"
          >
            Về bàn chờ (Chỉnh số ghế)
          </button>
        </div>
      ) : (
        <p className="text-center text-xs font-medium text-cafe-muted">
          Đang đợi chủ bàn bấm chia ván mới hoặc điều chỉnh lại số ghế...
        </p>
      )}
    </section>
  );
}
