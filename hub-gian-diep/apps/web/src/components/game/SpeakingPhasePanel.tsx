'use client';

import type { CompleteTurnInput, PlayerRoomView } from '@cafe-spy/shared';
import { SecretWordCard } from './SecretWordCard';

interface SpeakingPhasePanelProps {
  room: Extract<PlayerRoomView, { phase: 'SPEAKING' }>;
  isHost: boolean;
  pendingAction: string | null;
  onCompleteTurn: (input: CompleteTurnInput) => Promise<boolean>;
}

export function SpeakingPhasePanel({
  room,
  isHost,
  pendingAction,
  onCompleteTurn,
}: SpeakingPhasePanelProps): React.JSX.Element {
  const currentSpeaker = room.players.find((p) => p.id === room.currentSpeakerId);
  const isMyTurn = room.myPlayerId !== null && room.currentSpeakerId === room.myPlayerId;
  const completedSet = new Set(room.completedSpeakerIds);

  return (
    <div className="space-y-3">
      <SecretWordCard secret={room.mySecret} compact defaultRevealed={false} />

      <section className="card-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cafe-muted">
              Vòng {room.roundNumber} • Mô tả theo chiều kim đồng hồ
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-cafe-ink">
              {isMyTurn
                ? 'Đến lượt bạn mô tả từ khóa!'
                : `Đang nghe ${currentSpeaker?.name ?? 'người chơi'} (Ghế #${(currentSpeaker?.seatIndex ?? 0) + 1}) nói...`}
            </h2>
          </div>
          <span className="rounded-full border border-cafe-border bg-[#FAF3E6] px-3 py-1 font-mono text-xs font-bold tabular-nums">
            Lượt {room.completedSpeakerIds.length + 1}/{room.speakingOrderIds.length}
          </span>
        </div>

        {/* Turn Queue Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {room.speakingOrderIds.map((id, idx) => {
            const p = room.players.find((item) => item.id === id);
            const done = completedSet.has(id);
            const active = id === room.currentSpeakerId;
            return (
              <span
                key={id}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  active
                    ? 'border-cafe-ink bg-cafe-amber text-white'
                    : done
                      ? 'border-cafe-sage/40 bg-cafe-sage/15 text-cafe-sage'
                      : 'border-cafe-border bg-white text-cafe-muted'
                }`}
              >
                <span className="font-mono text-[10px] tabular-nums">{idx + 1}.</span>
                <span className="max-w-[96px] truncate">{p?.name ?? 'Ghế'}</span>
                {done && '✓'}
              </span>
            );
          })}
        </div>

        {isMyTurn ? (
          <div className="mt-4 space-y-3">
            {room.roundNumber === 1 && (
              <p className="rounded-xl border border-cafe-amber/40 bg-cafe-amber/10 px-3 py-2 text-xs font-medium text-cafe-ink">
                <strong>Mẹo vòng 1:</strong> Nói 1 câu ngắn mô tả nét chung (dịp dùng, cảm giác, hình dáng) để dò xem ai cùng phe mà không làm lộ từ khóa quá sớm!
              </p>
            )}

            <p className="text-sm text-cafe-muted">
              Bạn hãy nói trực tiếp với mọi người quanh bàn, nói xong bấm nút bên dưới để chuyển lượt.
            </p>

            <button
              type="button"
              disabled={pendingAction === 'turn'}
              onClick={() => void onCompleteTurn({})}
              className="btn-primary w-full"
            >
              {pendingAction === 'turn' ? 'Đang chuyển lượt...' : 'Đã nói xong, chuyển lượt →'}
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-cafe-border bg-[#FAF3E6] p-3 text-sm text-cafe-muted">
            <p>
              Hãy chú ý lắng nghe cách <strong>{currentSpeaker?.name}</strong> mô tả để xem có khớp với từ khóa trên máy bạn không nhé!
            </p>
            {isHost && (
              <div className="mt-2.5 border-t border-cafe-border pt-2">
                <button
                  type="button"
                  disabled={pendingAction === 'turn'}
                  onClick={() => void onCompleteTurn({})}
                  className="text-xs font-bold text-cafe-accent underline"
                >
                  Chủ bàn bấm qua lượt giúp (nếu điện thoại {currentSpeaker?.name} đang khóa màn hình)
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
