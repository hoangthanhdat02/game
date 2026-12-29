'use client';

import type { PlayerRoomView, PublicPlayerSeatView } from '@cafe-spy/shared';
import { CharacterAvatarSvg, DrinkCupIllustration } from './CafeIllustrations';
import { formatPhaseLabel, formatRoleLabel } from '@/lib/formatters';

interface CafeTableStageProps {
  room: PlayerRoomView;
  selectedEmptySeat?: number | null;
  selectedVoteTargetId?: string | null;
  onSelectEmptySeat?: (seatIndex: number) => void;
  onSelectPlayerSeat?: (player: PublicPlayerSeatView) => void;
}

interface SeatGeometry {
  seatX: number;
  seatY: number;
  cupX: number;
  cupY: number;
}

function computeSeatGeometry(seatIndex: number, totalSeats: number): SeatGeometry {
  const angleRad = (2 * Math.PI * seatIndex) / totalSeats - Math.PI / 2;
  const isLargeTable = totalSeats >= 9;

  const seatRx = isLargeTable ? 41.5 : 39.5;
  const seatRy = isLargeTable ? 43 : 39.5;

  const cupRx = isLargeTable ? 18 : 19;
  const cupRy = isLargeTable ? 23 : 19;

  return {
    seatX: 50 + seatRx * Math.cos(angleRad),
    seatY: 50 + seatRy * Math.sin(angleRad),
    cupX: 50 + cupRx * Math.cos(angleRad),
    cupY: 50 + cupRy * Math.sin(angleRad),
  };
}

export function CafeTableStage({
  room,
  selectedEmptySeat = null,
  selectedVoteTargetId = null,
  onSelectEmptySeat,
  onSelectPlayerSeat,
}: CafeTableStageProps): React.JSX.Element {
  const totalSeats = room.settings.maxPlayers;
  const isLargeTable = totalSeats >= 9;
  const isCompactSeat = totalSeats >= 11;

  const playerBySeat = new Map<number, PublicPlayerSeatView>();
  for (const player of room.players) {
    playerBySeat.set(player.seatIndex, player);
  }

  const activeSpeakerId =
    room.phase === 'SPEAKING' ? room.currentSpeakerId : null;

  const canVoteOnTable =
    room.phase === 'VOTING' &&
    room.myPlayerId !== null &&
    Boolean(room.players.find((p) => p.id === room.myPlayerId)?.isAlive);

  const canPickEmptyChair = room.phase === 'LOBBY' && Boolean(onSelectEmptySeat);

  return (
    <section
      aria-label={`Bàn cà phê ${totalSeats} ghế`}
      className="card-paper relative overflow-hidden bg-gradient-to-b from-[#FAF3E6] to-[#EFE3CE] p-3 sm:p-5"
    >
      {/* Top cafe awning / ambient bar */}
      <div className="mb-2 flex items-center justify-between gap-2 px-1 text-xs font-semibold text-cafe-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-cafe-sage" />
          Bàn {totalSeats} ghế • Đã ngồi {room.players.length}/{totalSeats}
        </span>
        <span className="rounded-full border border-cafe-border bg-cafe-surface px-2.5 py-0.5 text-[11px] font-bold text-cafe-ink">
          {formatPhaseLabel(room.phase)}
        </span>
      </div>

      {/* Main Cafe Table Canvas */}
      <div
        className={`relative mx-auto w-full max-w-[520px] select-none ${
          isLargeTable ? 'aspect-[4/5] min-h-[430px]' : 'aspect-square min-h-[335px]'
        }`}
      >
        {/* Floor rug under the cafe table */}
        <div
          aria-hidden="true"
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-cafe-border/80 bg-[#E9DAC1]/55 ${
            isLargeTable
              ? 'h-[76%] w-[70%] rounded-[999px]'
              : 'h-[72%] w-[72%] rounded-full'
          }`}
        />

        {/* Wooden Cafe Tabletop */}
        <div
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-[5px] border-cafe-wood-rim bg-gradient-to-br from-[#AE7646] via-cafe-wood to-cafe-wood-dark shadow-table ${
            isLargeTable
              ? 'h-[62%] w-[52%] rounded-[999px]'
              : 'h-[53%] w-[53%] rounded-full'
          }`}
        >
          {/* Inner wood inlay ring */}
          <div
            aria-hidden="true"
            className={`absolute inset-2.5 border border-[#D39E6E]/45 ${
              isLargeTable ? 'rounded-[999px]' : 'rounded-full'
            }`}
          />

          {/* Center Coaster / Status Plaque on the Table */}
          <div className="absolute left-1/2 top-1/2 flex w-[76%] max-w-[165px] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl border-2 border-cafe-wood-rim bg-[#FFF8EC]/95 px-2.5 py-2 text-center shadow-sm">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cafe-muted">
              Mã bàn #{room.roomCode}
            </span>
            {room.phase === 'LOBBY' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-ink">
                {room.players.length < totalSeats
                  ? `Đợi thêm ${totalSeats - room.players.length} bạn`
                  : 'Đủ bàn! Sẵn sàng chia bài'}
              </span>
            )}
            {room.phase === 'ROLE_REVEAL' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-ink tabular-nums">
                Đã xem bài:{' '}
                {room.players.filter((p) => p.isReady).length}/{room.players.length}
              </span>
            )}
            {room.phase === 'SPEAKING' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-accent">
                Vòng {room.roundNumber} •{' '}
                {room.players.find((p) => p.id === room.currentSpeakerId)?.name ?? 'Đang nói'}
              </span>
            )}
            {room.phase === 'VOTING' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-accent tabular-nums">
                {room.isTieBreak ? 'Vote phụ' : 'Bỏ phiếu'}:{' '}
                {room.players.filter((p) => p.isAlive && p.hasVoted).length}/
                {room.players.filter((p) => p.isAlive).length}
              </span>
            )}
            {room.phase === 'MR_WHITE_GUESS' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-amber">
                {room.mrWhitePlayerName} đoán từ...
              </span>
            )}
            {room.phase === 'GAME_OVER' && (
              <span className="mt-0.5 text-xs font-bold leading-tight text-cafe-sage">
                Kết thúc ván #{room.gamesPlayed}
              </span>
            )}
          </div>
        </div>

        {/* Drinks resting on the wooden cafe table for occupied seats */}
        {Array.from({ length: totalSeats }, (_, seatIndex) => {
          const occupant = playerBySeat.get(seatIndex);
          if (!occupant) {
            return null;
          }
          const geo = computeSeatGeometry(seatIndex, totalSeats);
          return (
            <div
              key={`cup-${seatIndex}`}
              style={{ left: `${geo.cupX}%`, top: `${geo.cupY}%` }}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${
                occupant.isAlive ? 'opacity-100' : 'opacity-40 grayscale'
              }`}
            >
              <DrinkCupIllustration
                drinkId={occupant.drinkId}
                className={isCompactSeat ? 'h-5 w-5 sm:h-6 sm:w-6' : 'h-6 w-6 sm:h-7 sm:w-7'}
              />
            </div>
          );
        })}

        {/* All N Chairs Around the Cafe Table (Occupied or Empty) */}
        {Array.from({ length: totalSeats }, (_, seatIndex) => {
          const occupant = playerBySeat.get(seatIndex);
          const geo = computeSeatGeometry(seatIndex, totalSeats);

          if (!occupant) {
            const isSelectedChair = selectedEmptySeat === seatIndex;
            const ChairTag = canPickEmptyChair ? 'button' : 'div';
            return (
              <ChairTag
                key={`seat-${seatIndex}`}
                {...(canPickEmptyChair
                  ? {
                      type: 'button' as const,
                      onClick: () => onSelectEmptySeat?.(seatIndex),
                      'aria-label': `Chọn ghế trống số ${seatIndex + 1}`,
                    }
                  : {})}
                style={{ left: `${geo.seatX}%`, top: `${geo.seatY}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-transform duration-150 ${
                  isCompactSeat ? 'px-1.5 py-1' : 'px-2.5 py-1.5'
                } ${
                  isSelectedChair
                    ? 'border-cafe-accent bg-cafe-accent/15 text-cafe-accent scale-105'
                    : 'border-cafe-wood/60 bg-cafe-surface/80 text-cafe-muted hover:border-cafe-ink'
                } ${canPickEmptyChair ? 'cursor-pointer active:scale-95' : ''}`}
              >
                <span className="font-mono text-[11px] font-bold tabular-nums">
                  Ghế {seatIndex + 1}
                </span>
                {!isCompactSeat && (
                  <span className="text-[10px] font-medium">
                    {isSelectedChair ? 'Đang chọn' : 'Trống'}
                  </span>
                )}
              </ChairTag>
            );
          }

          const isMe = occupant.id === room.myPlayerId;
          const isSpeaking = activeSpeakerId === occupant.id;
          const isEligibleVoteTarget =
            canVoteOnTable &&
            occupant.isAlive &&
            !isMe &&
            room.phase === 'VOTING' &&
            room.eligibleCandidateIds.includes(occupant.id);
          const isVotedTarget =
            selectedVoteTargetId === occupant.id ||
            (room.phase === 'VOTING' && room.myVotedTargetId === occupant.id);

          const SeatWrapper = isEligibleVoteTarget ? 'button' : 'div';

          return (
            <SeatWrapper
              key={`seat-${seatIndex}`}
              {...(isEligibleVoteTarget
                ? {
                    type: 'button' as const,
                    onClick: () => onSelectPlayerSeat?.(occupant),
                    'aria-label': `Chọn bỏ phiếu cho ${occupant.name} (Ghế ${seatIndex + 1})`,
                  }
                : {})}
              style={{ left: `${geo.seatX}%`, top: `${geo.seatY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center transition-transform duration-150 ${
                isEligibleVoteTarget ? 'cursor-pointer hover:scale-105 active:scale-95' : ''
              } ${!occupant.isAlive ? 'opacity-65' : ''}`}
            >
              {/* Status Pill Above Avatar */}
              {isSpeaking && (
                <span className="mb-0.5 rounded-full border border-cafe-ink bg-cafe-amber px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  Đang nói
                </span>
              )}
              {!isSpeaking && room.phase === 'ROLE_REVEAL' && occupant.isReady && (
                <span className="mb-0.5 rounded-full bg-cafe-sage px-1.5 py-0.5 text-[9px] font-bold text-white">
                  Sẵn sàng
                </span>
              )}
              {!isSpeaking && room.phase === 'VOTING' && occupant.isAlive && occupant.hasVoted && (
                <span className="mb-0.5 rounded-full bg-cafe-wood-dark px-1.5 py-0.5 text-[9px] font-bold text-white">
                  Đã vote
                </span>
              )}
              {occupant.revealedRole && (
                <span
                  className={`mb-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white ${
                    occupant.revealedRole === 'CIVILIAN'
                      ? 'bg-cafe-sage'
                      : occupant.revealedRole === 'SPY'
                        ? 'bg-cafe-danger'
                        : 'bg-cafe-amber'
                  }`}
                >
                  {formatRoleLabel(occupant.revealedRole)}
                </span>
              )}

              {/* Avatar Circle */}
              <div
                className={`relative rounded-full p-0.5 ${
                  isSpeaking
                    ? 'ring-4 ring-cafe-amber bg-cafe-amber/20'
                    : isVotedTarget
                      ? 'ring-4 ring-cafe-danger bg-cafe-danger/15'
                      : isMe
                        ? 'ring-[3px] ring-cafe-accent bg-cafe-surface'
                        : 'bg-cafe-surface'
                }`}
              >
                <CharacterAvatarSvg
                  avatarId={occupant.avatarId}
                  className={
                    isCompactSeat
                      ? 'h-8 w-8 sm:h-9 sm:w-9'
                      : 'h-10 w-10 sm:h-12 sm:w-12'
                  }
                />
                {occupant.isHost && (
                  <span
                    title="Chủ phòng"
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-cafe-ink bg-cafe-amber text-[9px] font-bold text-white"
                  >
                    ★
                  </span>
                )}
                {!occupant.isConnected && (
                  <span
                    title="Tạm mất kết nối"
                    className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border border-white bg-cafe-muted"
                  />
                )}
              </div>

              {/* Player Name Plate */}
              <div
                className={`mt-0.5 flex max-w-[84px] sm:max-w-[104px] items-center gap-1 rounded-lg border px-1.5 py-0.5 shadow-sm ${
                  isMe
                    ? 'border-cafe-ink bg-cafe-accent text-white'
                    : 'border-cafe-ink/80 bg-cafe-surface text-cafe-ink'
                }`}
              >
                <span className="truncate text-[11px] font-bold leading-tight">
                  {occupant.name}
                </span>
                {isMe && (
                  <span className="shrink-0 rounded bg-white/20 px-1 text-[9px] font-extrabold uppercase">
                    Bạn
                  </span>
                )}
              </div>
            </SeatWrapper>
          );
        })}
      </div>
    </section>
  );
}
