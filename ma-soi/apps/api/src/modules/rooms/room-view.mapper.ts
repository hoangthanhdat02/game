import {
  isWolfPackRole,
  type BaseRoomView,
  type MyPrivateState,
  type PlayerRoomView,
  type PublicPlayerView,
  type SpectatorNightFeed,
  type VoicePermissionView,
} from '@ma-soi/shared';
import type { PlayerRecord, RoomRecord } from './rooms.types';

const DAY_VOICE_PHASES = new Set([
  'DAY_ANNOUNCE',
  'MAYOR_VOTE',
  'MAYOR_VOTE_RESULT',
  'HUNTER_SHOT',
  'DAY_DISCUSS',
  'DAY_VOTE',
  'DAY_VOTE_RESULT',
]);

export function computeMaSoiVoicePermissions(
  room: RoomRecord,
  viewer: PlayerRecord | null,
): VoicePermissionView {
  if (!room.settings.voiceEnabled || !viewer) {
    return {
      enabled: room.settings.voiceEnabled,
      channel: 'SILENT',
      canSpeak: false,
      reason: 'VOICE_DISABLED',
      audiblePlayerIds: [],
    };
  }

  const others = room.players.filter((p) => p.id !== viewer.id);
  const charmedSet = new Set(room.active?.charmedPlayerIds ?? []);

  if (room.phase === 'LOBBY' || room.phase === 'ROLE_REVEAL' || room.phase === 'GAME_OVER') {
    const hostMuted = viewer.isVoiceMutedByHost;
    return {
      enabled: true,
      channel: 'ALL',
      canSpeak: !hostMuted,
      reason: hostMuted ? 'HOST_MUTED' : null,
      audiblePlayerIds: others.map((p) => p.id),
    };
  }

  if (room.phase === 'NIGHT_WEREWOLF') {
    if (viewer.isAlive && isWolfPackRole(viewer.role)) {
      const hostMuted = viewer.isVoiceMutedByHost;
      return {
        enabled: true,
        channel: 'WOLF_PACK',
        canSpeak: !hostMuted,
        reason: hostMuted ? 'HOST_MUTED' : null,
        audiblePlayerIds: others
          .filter((p) => p.isAlive && isWolfPackRole(p.role))
          .map((p) => p.id),
      };
    }
    if (!viewer.isAlive) {
      return {
        enabled: true,
        channel: 'DEAD',
        canSpeak: !viewer.isVoiceMutedByHost,
        reason: viewer.isVoiceMutedByHost ? 'HOST_MUTED' : null,
        audiblePlayerIds: others.filter((p) => !p.isAlive).map((p) => p.id),
      };
    }
    return {
      enabled: true,
      channel: 'SILENT',
      canSpeak: false,
      reason: 'NIGHT_SILENT',
      audiblePlayerIds: [],
    };
  }

  if (DAY_VOICE_PHASES.has(room.phase)) {
    const isDyingHunter =
      room.phase === 'HUNTER_SHOT' &&
      room.active?.pendingHunterId === viewer.id;

    if (!viewer.isAlive && !isDyingHunter) {
      return {
        enabled: true,
        channel: 'DEAD',
        canSpeak: !viewer.isVoiceMutedByHost,
        reason: viewer.isVoiceMutedByHost ? 'HOST_MUTED' : null,
        audiblePlayerIds: others.map((p) => p.id),
      };
    }

    const isCharmed = charmedSet.has(viewer.id);
    const hostMuted = viewer.isVoiceMutedByHost;
    return {
      enabled: true,
      channel: 'DAY',
      canSpeak: !isCharmed && !hostMuted,
      reason: isCharmed ? 'CHARMED' : hostMuted ? 'HOST_MUTED' : null,
      audiblePlayerIds: others
        .filter(
          (p) =>
            p.isAlive ||
            (room.phase === 'HUNTER_SHOT' && room.active?.pendingHunterId === p.id),
        )
        .map((p) => p.id),
    };
  }

  if (!viewer.isAlive) {
    return {
      enabled: true,
      channel: 'DEAD',
      canSpeak: !viewer.isVoiceMutedByHost,
      reason: viewer.isVoiceMutedByHost ? 'HOST_MUTED' : null,
      audiblePlayerIds: others.filter((p) => !p.isAlive).map((p) => p.id),
    };
  }

  return {
    enabled: true,
    channel: 'SILENT',
    canSpeak: false,
    reason: 'NIGHT_SILENT',
    audiblePlayerIds: [],
  };
}

function buildPrivateState(
  room: RoomRecord,
  viewer: PlayerRecord | null,
): MyPrivateState | null {
  if (!viewer || !viewer.role || !room.active) return null;

  const active = room.active;
  const buf = active.nightBuffer;
  let loverPartnerId: string | null = null;
  let loverPartnerName: string | null = null;

  if (active.loversPair) {
    const [a, b] = active.loversPair;
    if (viewer.id === a) {
      loverPartnerId = b;
      loverPartnerName = room.players.find((p) => p.id === b)?.name ?? null;
    } else if (viewer.id === b) {
      loverPartnerId = a;
      loverPartnerName = room.players.find((p) => p.id === a)?.name ?? null;
    }
  }

  const viewerIsWolfPack = isWolfPackRole(viewer.role);
  const fellowWolfIds = viewerIsWolfPack
    ? room.players
        .filter((p) => isWolfPackRole(p.role) && p.id !== viewer.id)
        .map((p) => p.id)
    : [];

  const isWitchSeeingVictim =
    viewer.role === 'WITCH' &&
    room.phase === 'NIGHT_WITCH' &&
    viewer.isAlive &&
    buf.wolfChosenVictimId !== null;

  const victimName = isWitchSeeingVictim
    ? (room.players.find((p) => p.id === buf.wolfChosenVictimId)?.name ?? null)
    : null;

  let mySubmittedTargetId: string | null = null;
  if (room.phase === 'NIGHT_GUARD' && viewer.role === 'GUARD') {
    mySubmittedTargetId = buf.guardTargetId;
  } else if (room.phase === 'NIGHT_WEREWOLF' && viewerIsWolfPack) {
    mySubmittedTargetId = buf.wolfVotesByPlayerId[viewer.id] ?? null;
  } else if (room.phase === 'NIGHT_SEER' && viewer.role === 'SEER') {
    mySubmittedTargetId = buf.seerTargetId;
  } else if (room.phase === 'NIGHT_WHITE_WOLF' && viewer.role === 'WHITE_WOLF') {
    mySubmittedTargetId = buf.whiteWolfTargetId;
  } else if (room.phase === 'NIGHT_PIPER' && viewer.role === 'PIPER') {
    mySubmittedTargetId = buf.piperTargetId;
  }

  const wolfPackVotes =
    viewerIsWolfPack && room.phase === 'NIGHT_WEREWOLF'
      ? room.players
          .filter((p) => p.isAlive && isWolfPackRole(p.role))
          .map((wolf) => {
            const targetId = buf.wolfVotesByPlayerId[wolf.id] ?? null;
            const targetName = targetId
              ? (room.players.find((p) => p.id === targetId)?.name ?? null)
              : null;
            return {
              wolfId: wolf.id,
              wolfName: wolf.name,
              targetId,
              targetName,
            };
          })
      : [];

  return {
    role: viewer.role,
    loverPartnerId,
    loverPartnerName,
    fellowWolfIds,
    guardLastProtectedId: viewer.role === 'GUARD' ? active.guardLastProtectedId : null,
    seerHistory: viewer.role === 'SEER' ? [...viewer.seerHistory] : [],
    witchHealAvailable: viewer.role === 'WITCH' ? active.witchHealAvailable : false,
    witchPoisonAvailable: viewer.role === 'WITCH' ? active.witchPoisonAvailable : false,
    witchSeesBittenPlayerId: isWitchSeeingVictim ? buf.wolfChosenVictimId : null,
    witchSeesBittenPlayerName: victimName,
    witchHealChosen: viewer.role === 'WITCH' ? buf.witchHealChosen : false,
    witchPoisonTargetId: viewer.role === 'WITCH' ? buf.witchPoisonTargetId : null,
    alphaConvertAvailable: viewer.role === 'ALPHA_WOLF' ? active.alphaConvertAvailable : false,
    alphaConvertChosen: viewer.role === 'ALPHA_WOLF' ? buf.alphaConvertChosen : false,
    elderArmorLeft: viewer.role === 'ELDER' ? viewer.elderArmorLeft : 0,
    wolfPackVotesAllowed: active.wolfCubDiedLastDay ? 2 : 1,
    wolfPackVotes,
    myWolfTargetIds: buf.wolfVotesByPlayerId[viewer.id]
      ? [buf.wolfVotesByPlayerId[viewer.id]!]
      : [],
    charmedPlayerIds: viewer.role === 'PIPER' ? [...active.charmedPlayerIds] : [],
    mySubmittedTargetId,
    myCupidTargetIds: viewer.role === 'CUPID' ? [...buf.cupidTargets] : [],
  };
}

function buildSpectatorNightFeed(
  room: RoomRecord,
  viewer: PlayerRecord | null,
): SpectatorNightFeed | null {
  if (!room.active || !viewer || viewer.isAlive || !room.settings.spectatorRevealRoles) {
    return null;
  }
  const buf = room.active.nightBuffer;
  const nameOf = (id: string | null | undefined): string | null =>
    id ? (room.players.find((p) => p.id === id)?.name ?? null) : null;

  const loversNames: [string, string] | null = room.active.loversPair
    ? [
        nameOf(room.active.loversPair[0]) ?? '?',
        nameOf(room.active.loversPair[1]) ?? '?',
      ]
    : null;

  return {
    guardTargetName: nameOf(buf.guardTargetId),
    wolfTargetName: nameOf(buf.wolfChosenVictimId),
    seerTargetName: nameOf(buf.seerTargetId),
    witchHealChosen: buf.witchHealChosen,
    witchPoisonTargetName: nameOf(buf.witchPoisonTargetId),
    whiteWolfTargetName: nameOf(buf.whiteWolfTargetId),
    piperTargetName: nameOf(buf.piperTargetId),
    loversNames,
  };
}

function mapPublicPlayer(
  room: RoomRecord,
  player: PlayerRecord,
  viewer: PlayerRecord | null,
): PublicPlayerView {
  const isGameOver = room.phase === 'GAME_OVER';
  const canSpectateAll =
    isGameOver || Boolean(room.settings.spectatorRevealRoles && viewer && !viewer.isAlive);
  const hasVotedDay =
    room.active !== null &&
    ((room.phase === 'DAY_VOTE' &&
      Object.prototype.hasOwnProperty.call(room.active.dayVotesByVoterId, player.id)) ||
      (room.phase === 'MAYOR_VOTE' &&
        Object.prototype.hasOwnProperty.call(room.active.mayorVotesByVoterId, player.id)));

  const isLoverRevealed =
    canSpectateAll &&
    Boolean(
      room.active?.loversPair &&
        (room.active.loversPair[0] === player.id || room.active.loversPair[1] === player.id),
    );

  return {
    id: player.id,
    name: player.name,
    seatIndex: player.seatIndex,
    isHost: player.id === room.hostPlayerId,
    isConnected: player.isConnected,
    isAlive: player.isAlive,
    isReady: player.isReady,
    hasVoted: hasVotedDay,
    isFoolRevealed: player.isFoolRevealed,
    isMayor: Boolean(player.isAlive && room.active?.electedMayorPlayerId === player.id),
    revealedRole: canSpectateAll || player.isFoolRevealed ? player.role : null,
    isLoverRevealed,
    isVoiceMutedByHost: player.isVoiceMutedByHost,
    isVoiceSilencedByEffect:
      DAY_VOICE_PHASES.has(room.phase) &&
      player.isAlive &&
      Boolean(room.active?.charmedPlayerIds.includes(player.id)),
  };
}

export function toPlayerRoomView(
  room: RoomRecord,
  viewerPlayerId: string | null,
): PlayerRoomView {
  const viewer = viewerPlayerId
    ? (room.players.find((p) => p.id === viewerPlayerId) ?? null)
    : null;
  const sortedPlayers = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);

  const base: BaseRoomView = {
    roomCode: room.roomCode,
    createdAt: new Date(room.createdAt).toISOString(),
    updatedAt: new Date(room.updatedAt).toISOString(),
    hostPlayerId: room.hostPlayerId,
    myPlayerId: viewer?.id ?? null,
    dayNumber: room.dayNumber,
    settings: {
      ...room.settings,
      roles: { ...room.settings.roles },
    },
    players: sortedPlayers.map((p) => mapPublicPlayer(room, p, viewer)),
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
    lastAudioCue: room.lastAudioCue ? { ...room.lastAudioCue } : null,
    lastNightSummary: room.lastNightSummary ? { ...room.lastNightSummary } : null,
    lastMayorVoteSummary: room.lastMayorVoteSummary ? { ...room.lastMayorVoteSummary } : null,
    lastDayVoteSummary: room.lastDayVoteSummary ? { ...room.lastDayVoteSummary } : null,
    electedMayorPlayerId: room.active?.electedMayorPlayerId ?? null,
    myPrivate: buildPrivateState(room, viewer),
    spectatorFeed: buildSpectatorNightFeed(room, viewer),
    myVoice: computeMaSoiVoicePermissions(room, viewer),
  };

  switch (room.phase) {
    case 'LOBBY':
      return { ...base, phase: 'LOBBY' };
    case 'ROLE_REVEAL':
      return { ...base, phase: 'ROLE_REVEAL' };
    case 'NIGHT_CUPID':
      return { ...base, phase: 'NIGHT_CUPID', wakeRoleLabel: 'Thần tình yêu' };
    case 'NIGHT_GUARD':
      return { ...base, phase: 'NIGHT_GUARD', wakeRoleLabel: 'Bảo vệ' };
    case 'NIGHT_WEREWOLF':
      return { ...base, phase: 'NIGHT_WEREWOLF', wakeRoleLabel: 'Ma Sói' };
    case 'NIGHT_SEER':
      return { ...base, phase: 'NIGHT_SEER', wakeRoleLabel: 'Tiên tri' };
    case 'NIGHT_WITCH':
      return { ...base, phase: 'NIGHT_WITCH', wakeRoleLabel: 'Phù thủy' };
    case 'NIGHT_WHITE_WOLF':
      return { ...base, phase: 'NIGHT_WHITE_WOLF', wakeRoleLabel: 'Sói Trắng' };
    case 'NIGHT_PIPER':
      return { ...base, phase: 'NIGHT_PIPER', wakeRoleLabel: 'Người thổi sáo' };
    case 'DAY_ANNOUNCE':
      return { ...base, phase: 'DAY_ANNOUNCE' };
    case 'MAYOR_VOTE': {
      const myMayorVoteTargetId =
        viewer &&
        room.active &&
        Object.prototype.hasOwnProperty.call(room.active.mayorVotesByVoterId, viewer.id)
          ? (room.active.mayorVotesByVoterId[viewer.id] ?? null)
          : null;
      return { ...base, phase: 'MAYOR_VOTE', myMayorVoteTargetId };
    }
    case 'MAYOR_VOTE_RESULT':
      return { ...base, phase: 'MAYOR_VOTE_RESULT' };
    case 'HUNTER_SHOT': {
      const hunter = room.players.find((p) => p.id === room.active?.pendingHunterId);
      return {
        ...base,
        phase: 'HUNTER_SHOT',
        hunterPlayerId: hunter?.id ?? '',
        hunterPlayerName: hunter?.name ?? 'Thợ săn',
        hunterNextContext: room.active?.hunterNextContext ?? 'DAY_ANNOUNCE',
      };
    }
    case 'DAY_DISCUSS':
      return { ...base, phase: 'DAY_DISCUSS' };
    case 'DAY_VOTE': {
      const myDayVoteTargetId =
        viewer &&
        room.active &&
        Object.prototype.hasOwnProperty.call(room.active.dayVotesByVoterId, viewer.id)
          ? (room.active.dayVotesByVoterId[viewer.id] ?? null)
          : null;
      return { ...base, phase: 'DAY_VOTE', myDayVoteTargetId };
    }
    case 'DAY_VOTE_RESULT':
      return { ...base, phase: 'DAY_VOTE_RESULT' };
    case 'GAME_OVER':
      return {
        ...base,
        phase: 'GAME_OVER',
        summary: room.active?.gameOverSummary ?? {
          winningTeam: 'VILLAGE',
          reason: 'Ván chơi đã kết thúc.',
        },
      };
  }
}
