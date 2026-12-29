import type {
  BaseRoomView,
  PlayerRoomView,
  PublicPlayerSeatView,
  SecretCardView,
  VoicePermissionView,
} from '@cafe-spy/shared';
import type { ActiveDealState, PlayerRecord, RoomRecord } from './rooms.types';

export function computeCafeSpyVoicePermissions(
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

  if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') {
    const hostMuted = viewer.isVoiceMutedByHost;
    return {
      enabled: true,
      channel: 'ALL',
      canSpeak: !hostMuted,
      reason: hostMuted ? 'HOST_MUTED' : null,
      audiblePlayerIds: others.map((p) => p.id),
    };
  }

  if (!viewer.isAlive) {
    return {
      enabled: true,
      channel: 'DEAD',
      canSpeak: false,
      reason: 'DEAD',
      audiblePlayerIds: others.map((p) => p.id),
    };
  }

  const hostMuted = viewer.isVoiceMutedByHost;
  return {
    enabled: true,
    channel: 'ALL',
    canSpeak: !hostMuted,
    reason: hostMuted ? 'HOST_MUTED' : null,
    audiblePlayerIds: others.filter((p) => p.isAlive).map((p) => p.id),
  };
}

function buildSecretCardForViewer(
  viewer: PlayerRecord | null,
  activeState: ActiveDealState | null,
): SecretCardView | null {
  if (!viewer || !activeState || !viewer.role) {
    return null;
  }
  const { deal } = activeState;
  if (viewer.role === 'MR_WHITE') {
    return {
      kind: 'BLANK',
      categoryLabel: deal.categoryLabel,
    };
  }
  return {
    kind: 'WORD',
    word: viewer.role === 'SPY' ? deal.spyWord : deal.civilianWord,
    categoryLabel: deal.categoryLabel,
  };
}

function mapSeatView(room: RoomRecord, player: PlayerRecord): PublicPlayerSeatView {
  const isGameOver = room.phase === 'GAME_OVER';
  const activeState = room.activeState;
  const hasVoted = Boolean(activeState?.votesByVoterId[player.id]);

  let revealedRole = null;
  let revealedWord = null;

  if (isGameOver) {
    revealedRole = player.role;
    if (activeState && player.role === 'CIVILIAN') {
      revealedWord = activeState.deal.civilianWord;
    } else if (activeState && player.role === 'SPY') {
      revealedWord = activeState.deal.spyWord;
    }
  } else if (room.phase !== 'LOBBY' && !player.isAlive) {
    revealedRole = player.role;
  }

  return {
    id: player.id,
    name: player.name,
    seatIndex: player.seatIndex,
    avatarId: player.avatarId,
    drinkId: player.drinkId,
    isHost: player.id === room.hostPlayerId,
    isConnected: player.isConnected,
    isAlive: player.isAlive,
    isReady: player.isReady,
    hasVoted,
    score: player.score,
    revealedRole,
    revealedWord,
    isVoiceMutedByHost: player.isVoiceMutedByHost,
  };
}

export function toPlayerRoomView(
  room: RoomRecord,
  viewerPlayerId: string | null,
): PlayerRoomView {
  const sortedPlayers = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
  const viewer = viewerPlayerId
    ? (room.players.find((p) => p.id === viewerPlayerId) ?? null)
    : null;

  const base: BaseRoomView = {
    roomCode: room.roomCode,
    createdAt: new Date(room.createdAt).toISOString(),
    updatedAt: new Date(room.updatedAt).toISOString(),
    roundNumber: room.roundNumber,
    gamesPlayed: room.gamesPlayed,
    hostPlayerId: room.hostPlayerId,
    myPlayerId: viewer?.id ?? null,
    settings: { ...room.settings },
    players: sortedPlayers.map((p) => mapSeatView(room, p)),
    clues: [...room.clues],
    lastVoteResult: room.lastVoteResult ? { ...room.lastVoteResult } : null,
    myVoice: computeCafeSpyVoicePermissions(room, viewer),
  };

  if (room.phase === 'LOBBY' || !room.activeState) {
    return {
      ...base,
      phase: 'LOBBY',
      mySecret: null,
    };
  }

  const active = room.activeState;
  const mySecret = buildSecretCardForViewer(viewer, active);

  switch (room.phase) {
    case 'ROLE_REVEAL':
      return {
        ...base,
        phase: 'ROLE_REVEAL',
        mySecret,
      };

    case 'SPEAKING': {
      const currentSpeakerId =
        active.speakingOrderIds[active.currentSpeakerIndex] ??
        active.speakingOrderIds[0] ??
        room.hostPlayerId;
      return {
        ...base,
        phase: 'SPEAKING',
        mySecret,
        speakingOrderIds: [...active.speakingOrderIds],
        currentSpeakerId,
        completedSpeakerIds: [...active.completedSpeakerIds],
      };
    }

    case 'VOTING':
      return {
        ...base,
        phase: 'VOTING',
        mySecret,
        isTieBreak: active.isTieBreak,
        eligibleCandidateIds: [...active.eligibleCandidateIds],
        myVotedTargetId: viewer ? (active.votesByVoterId[viewer.id] ?? null) : null,
      };

    case 'MR_WHITE_GUESS': {
      const mrWhite = room.players.find((p) => p.id === active.pendingMrWhitePlayerId);
      return {
        ...base,
        phase: 'MR_WHITE_GUESS',
        mySecret,
        mrWhitePlayerId: mrWhite?.id ?? '',
        mrWhitePlayerName: mrWhite?.name ?? 'Ông Trắng',
      };
    }

    case 'GAME_OVER':
      return {
        ...base,
        phase: 'GAME_OVER',
        mySecret,
        summary: active.gameOverSummary ?? {
          winningTeam: 'CIVILIAN',
          reason: 'Ván chơi đã kết thúc.',
          civilianWord: active.deal.civilianWord,
          spyWord: active.deal.spyWord,
          categoryLabel: active.deal.categoryLabel,
          mrWhiteGuessText: null,
        },
      };
  }
}
