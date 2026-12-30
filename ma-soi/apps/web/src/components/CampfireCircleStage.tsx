'use client';

import { ROLE_DEFINITIONS, type PlayerRoomView } from '@ma-soi/shared';
import { CampfireVillagerSprite } from './CampfireVillagerSprite';

interface CampfireCircleStageProps {
  room: PlayerRoomView;
}

interface SeatSlot {
  leftPct: number;
  bottomPct: number;
  scale: number;
  zIndex: number;
  facing: 'left' | 'right';
}

function computeCampfireSeatSlots(total: number): SeatSlot[] {
  const count = Math.max(1, total);
  const centerX = 50;
  const centerBottom = 17;
  const rx = count <= 4 ? 26 : count <= 7 ? 31 : count <= 10 ? 35 : 38;
  const ry = count <= 4 ? 10 : count <= 7 ? 12.5 : count <= 10 ? 14 : 15;
  const slots: SeatSlot[] = [];

  for (let i = 0; i < count; i += 1) {
    // Evenly distribute around a full 360° circle; +0.5 offset keeps seats clear of the flame peak
    const angle = -Math.PI / 2 + ((i + 0.5) / count) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // sin = -1 is the back row (higher bottomPct, smaller scale); sin = +1 is the front row
    const leftPct = centerX + cos * rx;
    const bottomPct = Math.max(4, centerBottom - sin * ry);
    const depth = (sin + 1) / 2; // 0 (back) -> 1 (front)
    const scale = 0.78 + depth * 0.28;
    const zIndex = Math.round(4 + depth * 12);
    const facing: 'left' | 'right' = cos < 0 ? 'right' : 'left';

    slots.push({ leftPct, bottomPct, scale, zIndex, facing });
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
  const me = room.players.find((p) => p.id === room.myPlayerId) ?? null;
  const showSpectatorRoleLabels =
    room.phase !== 'LOBBY' &&
    room.phase !== 'GAME_OVER' &&
    Boolean(room.settings.spectatorRevealRoles && me && !me.isAlive);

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

      {/* Dynamic illustrated human players evenly arranged in a circle around the campfire */}
      <div className="absolute inset-x-0 bottom-0 top-[96px]">
        {room.players.map((player, idx) => {
          const slot = slots[idx] ?? {
            leftPct: 50,
            bottomPct: 16,
            scale: 1,
            zIndex: 10,
            facing: 'right' as const,
          };
          return (
            <div
              key={player.id}
              style={{
                left: `${slot.leftPct}%`,
                bottom: `${slot.bottomPct}%`,
                zIndex: slot.zIndex,
                transform: `translate(-50%, 0) scale(${slot.scale.toFixed(3)})`,
                transformOrigin: 'bottom center',
              }}
              className="absolute transition-all duration-500 ease-out"
            >
              <CampfireVillagerSprite
                name={player.name}
                variantIndex={idx}
                facing={slot.facing}
                isMe={player.id === room.myPlayerId}
                isHost={player.isHost}
                isMayor={player.isMayor}
                isAlive={player.isAlive}
                isFoolRevealed={player.isFoolRevealed}
                revealedRoleLabel={
                  showSpectatorRoleLabels && player.revealedRole
                    ? ROLE_DEFINITIONS[player.revealedRole].name
                    : null
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
