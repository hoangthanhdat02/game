import type {
  CafeAvatarId,
  CafeDrinkId,
  ClueEntryView,
  GameOverSummary,
  PlayerRole,
  RoomPhase,
  RoomSettings,
  VoteResultSummary,
} from '@cafe-spy/shared';
import type { SelectedWordDeal } from '../words/words.service';

export interface PlayerRecord {
  id: string;
  token: string;
  name: string;
  seatIndex: number;
  avatarId: CafeAvatarId;
  drinkId: CafeDrinkId;
  isConnected: boolean;
  isAlive: boolean;
  isReady: boolean;
  score: number;
  role: PlayerRole | null;
  isVoiceMutedByHost: boolean;
}

export interface ActiveDealState {
  deal: SelectedWordDeal;
  speakingOrderIds: string[];
  currentSpeakerIndex: number;
  completedSpeakerIds: string[];
  roundStarterSeatIndex: number;
  isTieBreak: boolean;
  eligibleCandidateIds: string[];
  votesByVoterId: Record<string, string>;
  pendingMrWhitePlayerId: string | null;
  gameOverSummary: GameOverSummary | null;
}

export interface RoomRecord {
  roomCode: string;
  createdAt: number;
  updatedAt: number;
  phase: RoomPhase;
  roundNumber: number;
  gamesPlayed: number;
  hostPlayerId: string;
  settings: RoomSettings;
  players: PlayerRecord[];
  clues: ClueEntryView[];
  lastVoteResult: VoteResultSummary | null;
  usedWordPairIds: Set<string>;
  activeState: ActiveDealState | null;
}
