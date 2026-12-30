import type {
  NightTimerSeconds,
  RoleSetupCounts,
  WerewolfRole,
} from './roles';

export type WinningTeam =
  | 'VILLAGE'
  | 'WOLF'
  | 'LOVERS'
  | 'TANNER'
  | 'WHITE_WOLF'
  | 'PIPER';

export type VoiceChannel = 'ALL' | 'DAY' | 'WOLF_PACK' | 'DEAD' | 'SILENT';

export type VoiceMuteReason =
  | 'VOICE_DISABLED'
  | 'DEAD'
  | 'CHARMED'
  | 'HOST_MUTED'
  | 'NIGHT_SILENT'
  | null;

export interface VoicePermissionView {
  enabled: boolean;
  channel: VoiceChannel;
  canSpeak: boolean;
  reason: VoiceMuteReason;
  audiblePlayerIds: string[];
}

export interface RoomSettings {
  maxPlayers: number;
  nightTimerSeconds: NightTimerSeconds;
  roles: RoleSetupCounts;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  spectatorRevealRoles: boolean;
}

export interface SpectatorNightFeed {
  guardTargetName: string | null;
  wolfTargetName: string | null;
  seerTargetName: string | null;
  witchHealChosen: boolean;
  witchPoisonTargetName: string | null;
  whiteWolfTargetName: string | null;
  piperTargetName: string | null;
  loversNames: [string, string] | null;
}

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'NIGHT_CUPID'
  | 'NIGHT_GUARD'
  | 'NIGHT_WEREWOLF'
  | 'NIGHT_SEER'
  | 'NIGHT_WITCH'
  | 'NIGHT_WHITE_WOLF'
  | 'NIGHT_PIPER'
  | 'DAY_ANNOUNCE'
  | 'MAYOR_VOTE'
  | 'MAYOR_VOTE_RESULT'
  | 'HUNTER_SHOT'
  | 'DAY_DISCUSS'
  | 'DAY_VOTE'
  | 'DAY_VOTE_RESULT'
  | 'GAME_OVER';

export interface PublicPlayerView {
  id: string;
  name: string;
  seatIndex: number;
  isHost: boolean;
  isConnected: boolean;
  isAlive: boolean;
  isReady: boolean;
  hasVoted: boolean;
  isFoolRevealed: boolean;
  isMayor: boolean;
  revealedRole: WerewolfRole | null;
  isLoverRevealed: boolean;
  isVoiceMutedByHost: boolean;
  isVoiceSilencedByEffect: boolean;
}

export interface SeerCheckRecord {
  night: number;
  targetPlayerId: string;
  targetPlayerName: string;
  isWerewolf: boolean;
}

export interface MyPrivateState {
  role: WerewolfRole;
  loverPartnerId: string | null;
  loverPartnerName: string | null;
  fellowWolfIds: string[];
  guardLastProtectedId: string | null;
  seerHistory: SeerCheckRecord[];
  witchHealAvailable: boolean;
  witchPoisonAvailable: boolean;
  witchSeesBittenPlayerId: string | null;
  witchSeesBittenPlayerName: string | null;
  witchHealChosen: boolean;
  witchPoisonTargetId: string | null;
  alphaConvertAvailable: boolean;
  alphaConvertChosen: boolean;
  elderArmorLeft: number;
  wolfPackVotesAllowed: number;
  wolfPackVotes: Array<{
    wolfId: string;
    wolfName: string;
    targetId: string | null;
    targetName: string | null;
  }>;
  myWolfTargetIds: string[];
  charmedPlayerIds: string[];
  mySubmittedTargetId: string | null;
  myCupidTargetIds: string[];
}

export interface AudioCueEvent {
  seq: number;
  phase: GamePhase;
  text: string;
  vibratePattern: number[];
  soundKind: 'NIGHT_START' | 'ROLE_WAKE' | 'DAWN' | 'HUNTER' | 'GAME_OVER';
}

export interface NightSummaryView {
  nightNumber: number;
  deadPlayerIds: string[];
  deadPlayerNames: string[];
  headline: string;
}

export interface PublicDayVoteEntry {
  voterId: string;
  voterName: string;
  targetPlayerId: string | null;
  targetPlayerName: string | null;
  didVote: boolean;
}

export interface MayorVoteSummaryView {
  dayNumber: number;
  isTie: boolean;
  skipped: boolean;
  mayorPlayerId: string | null;
  mayorPlayerName: string | null;
  headline: string;
  votes: PublicDayVoteEntry[];
}

export interface DayVoteSummaryView {
  dayNumber: number;
  isTie: boolean;
  skipped: boolean;
  executedPlayerId: string | null;
  executedPlayerName: string | null;
  loverDiedPlayerName: string | null;
  headline: string;
  votes: PublicDayVoteEntry[];
}

export interface GameOverSummary {
  winningTeam: WinningTeam;
  reason: string;
}

export interface BaseRoomView {
  roomCode: string;
  createdAt: string;
  updatedAt: string;
  hostPlayerId: string;
  myPlayerId: string | null;
  dayNumber: number;
  settings: RoomSettings;
  players: PublicPlayerView[];
  phaseEndsAt: number | null;
  serverNow: number;
  lastAudioCue: AudioCueEvent | null;
  lastNightSummary: NightSummaryView | null;
  lastMayorVoteSummary: MayorVoteSummaryView | null;
  lastDayVoteSummary: DayVoteSummaryView | null;
  electedMayorPlayerId: string | null;
  myPrivate: MyPrivateState | null;
  spectatorFeed: SpectatorNightFeed | null;
  myVoice: VoicePermissionView;
}

export type PlayerRoomView =
  | (BaseRoomView & { phase: 'LOBBY' })
  | (BaseRoomView & { phase: 'ROLE_REVEAL' })
  | (BaseRoomView & { phase: 'NIGHT_CUPID'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_GUARD'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_WEREWOLF'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_SEER'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_WITCH'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_WHITE_WOLF'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'NIGHT_PIPER'; wakeRoleLabel: string })
  | (BaseRoomView & { phase: 'DAY_ANNOUNCE' })
  | (BaseRoomView & {
      phase: 'MAYOR_VOTE';
      myMayorVoteTargetId: string | null;
    })
  | (BaseRoomView & { phase: 'MAYOR_VOTE_RESULT' })
  | (BaseRoomView & {
      phase: 'HUNTER_SHOT';
      hunterPlayerId: string;
      hunterPlayerName: string;
      hunterNextContext: 'DAY_ANNOUNCE' | 'DAY_VOTE_RESULT';
    })
  | (BaseRoomView & { phase: 'DAY_DISCUSS' })
  | (BaseRoomView & {
      phase: 'DAY_VOTE';
      myDayVoteTargetId: string | null;
    })
  | (BaseRoomView & { phase: 'DAY_VOTE_RESULT' })
  | (BaseRoomView & {
      phase: 'GAME_OVER';
      summary: GameOverSummary;
    });

export interface CreateOrJoinRoomResponse {
  roomCode: string;
  playerId: string;
  playerToken: string;
  room: PlayerRoomView;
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
