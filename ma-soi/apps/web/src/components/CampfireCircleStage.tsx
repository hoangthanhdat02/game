'use client';

import type { PlayerRoomView } from '@ma-soi/shared';
import { CampfireVillagerSprite } from './CampfireVillagerSprite';

interface CampfireCircleStageProps {
  room: PlayerRoomView;
}

interface SeatSlot {
  leftPct: number;
  bottomPct: number;
  facing: 'left' | 'right';
}

function computeCampfireSeatSlots(total: number): SeatSlot[] {
  const leftCount = Math.ceil(total / 2);
  const rightCount = total - leftCount;
  const slots: SeatSlot[] = [];

  for (let i = 0; i < leftCount; i += 1) {
    const t = leftCount === 1 ? 0.5 : i / (leftCount - 1);
    // Fan naturally along the left grassy bank facing the campfire (avoiding top header & center fire)
    const leftPct = 10 + t * 26;
    const bottomPct = 20 - Math.sin(t * Math.PI) * 7 + (i % 2 === 1 && leftCount >= 5 ? 11 : 0);
    slots.push({ leftPct, bottomPct, facing: 'right' });
  }

  for (let i = 0; i < rightCount; i += 1) {
    const t = rightCount === 1 ? 0.5 : i / (rightCount - 1);
    const leftPct = 64 + t * 26;
    const bottomPct = 20 - Math.sin(t * Math.PI) * 7 + (i % 2 === 1 && rightCount >= 5 ? 11 : 0);
    slots.push({ leftPct, bottomPct, facing: 'left' });
  }

  return slots;
}

export function CampfireCircleStage({
  room,
}: CampfireCircleStageProps): React.JSX.Element {
  const isDay =
    room.phase === 'DAY_ANNOUNCE' ||
    room.phase === 'MAYOR_VOTE' ||
    room.phase === 'MAYOR_VOTE_RESULT' ||
    room.phase === 'DAY_DISCUSS' ||
    room.phase === 'DAY_VOTE' ||
    room.phase === 'DAY_VOTE_RESULT';

  const slots = computeCampfireSeatSlots(Math.max(1, room.players.length));

  return (
    <div
      aria-label="Mọi người ngồi quanh đống lửa trong rừng đêm"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0b1120]"
    >
      {/* Hand-painted starry forest campfire illustration */}
      <img
        src="/ma-soi/images/campfire-bg.jpg"
        alt=""
        className={`h-full w-full object-cover object-center transition-[filter] duration-700 ${
          isDay ? 'brightness-110 saturate-110' : 'brightness-95 saturate-105'
        }`}
      />

      {/* Gentle twilight / dawn atmospheric tint */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-colors duration-700 ${
          isDay
            ? 'bg-gradient-to-b from-[#1e293b]/25 via-transparent to-[#451a03]/20'
            : 'bg-gradient-to-b from-[#090d1a]/45 via-transparent to-[#090d1a]/30'
        }`}
      />

      {/* Soft pulsing firelight glow centered over the painted campfire */}
      <div
        aria-hidden="true"
        className="animate-fire-glow absolute left-1/2 bottom-[14%] h-44 w-44 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,_rgba(251,191,36,0.34)_0%,_rgba(234,88,12,0.14)_45%,_transparent_72%)] sm:h-64 sm:w-64"
      />

      {/* Rising animated glowing embers */}
      <div aria-hidden="true" className="absolute left-1/2 bottom-[24%] h-24 w-20 -translate-x-1/2">
        <span className="animate-ember absolute left-4 bottom-0 h-1.5 w-1.5 rounded-full bg-amber-200" />
        <span
          className="animate-ember absolute left-10 bottom-2 h-1 w-1 rounded-full bg-orange-300"
          style={{ animationDelay: '0.9s' }}
        />
        <span
          className="animate-ember absolute left-7 bottom-1 h-1.5 w-1.5 rounded-full bg-yellow-200"
          style={{ animationDelay: '1.7s' }}
        />
      </div>

      {/* Dynamic illustrated human players sitting on both sides facing the campfire */}
      <div className="absolute inset-x-0 bottom-0 top-[112px]">
        {room.players.map((player, idx) => {
          const slot = slots[idx] ?? { leftPct: 50, bottomPct: 16, facing: 'right' as const };
          return (
            <div
              key={player.id}
              style={{
                left: `${slot.leftPct}%`,
                bottom: `${slot.bottomPct}%`,
              }}
              className="absolute -translate-x-1/2"
            >
              <CampfireVillagerSprite
                name={player.name}
                variantIndex={idx}
                facing={slot.facing}
                isMe={player.id === room.myPlayerId}
                isHost={player.isHost}
                isAlive={player.isAlive}
                isFoolRevealed={player.isFoolRevealed}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
