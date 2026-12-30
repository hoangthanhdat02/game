import type {
  CafeAvatarId,
  CafeDrinkId,
  FirstTurnMode,
  PlayerRole,
  SpecificWordCategoryId,
  WinningTeam,
  WordCategoryId,
} from './constants';

export type RoomCode = string & { readonly __brand: 'RoomCode' };
export type PlayerId = string & { readonly __brand: 'PlayerId' };

export type VoiceChannel = 'ALL' | 'DEAD' | 'SILENT';

export type VoiceMuteReason = 'VOICE_DISABLED' | 'DEAD' | 'HOST_MUTED' | null;

export interface VoicePermissionView {
  enabled: boolean;
  channel: VoiceChannel;
  canSpeak: boolean;
  reason: VoiceMuteReason;
  audiblePlayerIds: string[];
}

export interface RoomSettings {
  maxPlayers: number;
  spyCount: number;
  mrWhiteCount: number;
  category: WordCategoryId;
  firstTurnMode: FirstTurnMode;
  voiceEnabled: boolean;
}

export type SecretCardView =
  | {
      kind: 'WORD';
      word: string;
      categoryLabel: string;
    }
  | {
      kind: 'BLANK';
      categoryLabel: string;
    };

export interface PublicPlayerSeatView {
  id: string;
  name: string;
  seatIndex: number;
  avatarId: CafeAvatarId;
  drinkId: CafeDrinkId;
  isHost: boolean;
  isConnected: boolean;
  isAlive: boolean;
  isReady: boolean;
  hasVoted: boolean;
  score: number;
  revealedRole: PlayerRole | null;
  revealedWord: string | null;
  isVoiceMutedByHost: boolean;
}

export interface ClueEntryView {
  round: number;
  playerId: string;
  playerName: string;
  seatIndex: number;
  clueText: string | null;
  spokenAt: string;
}

export interface VoteResultSummary {
  round: number;
  isTie: boolean;
  tiedCandidateIds: string[];
  eliminatedPlayerId: string | null;
  eliminatedPlayerName: string | null;
  eliminatedRole: PlayerRole | null;
  voteTally: Record<string, number>;
}

export interface GameOverSummary {
  winningTeam: WinningTeam;
  reason: string;
  civilianWord: string;
  spyWord: string;
  categoryLabel: string;
  mrWhiteGuessText: string | null;
}

export interface BaseRoomView {
  roomCode: string;
  createdAt: string;
  updatedAt: string;
  roundNumber: number;
  gamesPlayed: number;
  hostPlayerId: string;
  myPlayerId: string | null;
  settings: RoomSettings;
  players: PublicPlayerSeatView[];
  clues: ClueEntryView[];
  lastVoteResult: VoteResultSummary | null;
  myVoice: VoicePermissionView;
}

export type PlayerRoomView =
  | (BaseRoomView & {
      phase: 'LOBBY';
      mySecret: null;
    })
  | (BaseRoomView & {
      phase: 'ROLE_REVEAL';
      mySecret: SecretCardView | null;
    })
  | (BaseRoomView & {
      phase: 'SPEAKING';
      mySecret: SecretCardView | null;
      speakingOrderIds: string[];
      currentSpeakerId: string;
      completedSpeakerIds: string[];
    })
  | (BaseRoomView & {
      phase: 'VOTING';
      mySecret: SecretCardView | null;
      isTieBreak: boolean;
      eligibleCandidateIds: string[];
      myVotedTargetId: string | null;
    })
  | (BaseRoomView & {
      phase: 'MR_WHITE_GUESS';
      mySecret: SecretCardView | null;
      mrWhitePlayerId: string;
      mrWhitePlayerName: string;
    })
  | (BaseRoomView & {
      phase: 'GAME_OVER';
      mySecret: SecretCardView | null;
      summary: GameOverSummary;
    });

export interface CreateOrJoinRoomResponse {
  roomCode: string;
  playerId: string;
  playerToken: string;
  room: PlayerRoomView;
}

export interface WordPairEntry {
  id: string;
  category: SpecificWordCategoryId;
  wordA: string;
  wordB: string;
  sharedTraitHint: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; issue: string }>;
    requestId: string;
  };
}

export const SOCKET_EVENTS = {
  JOIN_ROOM_CHANNEL: 'room:subscribe',
  ROOM_STATE_UPDATED: 'room:state',
  ROOM_ERROR: 'room:error',
  VOICE_SIGNAL: 'voice:signal',
  VOICE_MUTE_STATE: 'voice:mute-state',
  VOICE_AUDIO: 'voice:audio',
} as const;
