import type {
  AudioCueEvent,
  DayVoteSummaryView,
  GameOverSummary,
  GamePhase,
  MayorVoteSummaryView,
  NightSummaryView,
  RoomSettings,
  SeerCheckRecord,
  WerewolfRole,
} from '@ma-soi/shared';

export interface PlayerRecord {
  id: string;
  token: string;
  name: string;
  seatIndex: number;
  isConnected: boolean;
  isAlive: boolean;
  isReady: boolean;
  role: WerewolfRole | null;
  seerHistory: SeerCheckRecord[];
  elderArmorLeft: number;
  isFoolRevealed: boolean;
  isVoiceMutedByHost: boolean;
}

export interface NightActionBuffer {
  cupidTargets: string[];
  guardTargetId: string | null;
  wolfVotesByPlayerId: Record<string, string | null>;
  wolfChosenVictimId: string | null;
  alphaConvertChosen: boolean;
  seerTargetId: string | null;
  witchHealChosen: boolean;
  witchPoisonTargetId: string | null;
  whiteWolfTargetId: string | null;
  piperTargetId: string | null;
}

export interface ActiveGameState {
  loversPair: [string, string] | null;
  guardLastProtectedId: string | null;
  witchHealAvailable: boolean;
  witchPoisonAvailable: boolean;
  alphaConvertAvailable: boolean;
  wolfCubDiedLastDay: boolean;
  charmedPlayerIds: string[];
  nightBuffer: NightActionBuffer;
  dayVotesByVoterId: Record<string, string | null>;
  mayorVotesByVoterId: Record<string, string | null>;
  electedMayorPlayerId: string | null;
  hasHeldMayorElection: boolean;
  pendingHunterId: string | null;
  hunterNextContext: 'DAY_ANNOUNCE' | 'DAY_VOTE_RESULT';
  gameOverSummary: GameOverSummary | null;
}

export interface RoomRecord {
  roomCode: string;
  createdAt: number;
  updatedAt: number;
  phase: GamePhase;
  dayNumber: number;
  hostPlayerId: string;
  settings: RoomSettings;
  players: PlayerRecord[];
  phaseEndsAt: number | null;
  cueSeq: number;
  lastAudioCue: AudioCueEvent | null;
  lastNightSummary: NightSummaryView | null;
  lastMayorVoteSummary: MayorVoteSummaryView | null;
  lastDayVoteSummary: DayVoteSummaryView | null;
  active: ActiveGameState | null;
}
