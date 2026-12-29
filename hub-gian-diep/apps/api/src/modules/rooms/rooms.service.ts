import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { randomBytes, randomInt } from 'node:crypto';
import {
  getRecommendedRoles,
  MIN_PLAYERS,
  validateRoleDistribution,
  type CastVoteInput,
  type CompleteTurnInput,
  type CreateOrJoinRoomResponse,
  type CreateRoomInput,
  type JoinRoomInput,
  type KickPlayerInput,
  type MrWhiteGuessInput,
  type PlayerRole,
  type PlayerRoomView,
  type StartGameInput,
  type ToggleVoiceMuteInput,
  type UpdateProfileInput,
  type UpdateRoomSettingsInput,
  type WinningTeam,
} from '@cafe-spy/shared';
import { DomainException } from '../../common/domain-error';
import { WordsService } from '../words/words.service';
import { toPlayerRoomView } from './room-view.mapper';
import { ROOMS_REPOSITORY, type IRoomsRepository } from './rooms.repository';
import type { PlayerRecord, RoomRecord } from './rooms.types';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normalizeVietnameseForComparison(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('vi-VN')
    .replace(/\s+/g, ' ');
}

export function isMatchingSecretWord(guessRaw: string, targetWord: string): boolean {
  const guess = normalizeVietnameseForComparison(guessRaw);
  if (guess.length === 0) {
    return false;
  }
  const fullTarget = normalizeVietnameseForComparison(targetWord);
  if (guess === fullTarget) {
    return true;
  }
  const parenMatch = /^(.+?)\s*\((.+?)\)$/.exec(fullTarget);
  if (parenMatch) {
    const primary = parenMatch[1]?.trim() ?? '';
    const alias = parenMatch[2]?.trim() ?? '';
    if (primary.length > 0 && guess === primary) {
      return true;
    }
    if (alias.length >= 3 && guess === alias) {
      return true;
    }
  }
  return false;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    const temp = items[i]!;
    items[i] = items[j]!;
    items[j] = temp;
  }
  return items;
}

@Injectable()
export class RoomsService {
  constructor(
    @Inject(ROOMS_REPOSITORY) private readonly roomsRepo: IRoomsRepository,
    private readonly wordsService: WordsService,
  ) {}

  createRoom(input: CreateRoomInput): CreateOrJoinRoomResponse {
    const roomCode = this.generateUniqueRoomCode();
    const recommended = getRecommendedRoles(input.maxPlayers);
    const hostId = `plr_${randomBytes(8).toString('hex')}`;
    const hostToken = randomBytes(24).toString('hex');
    const now = Date.now();

    const hostPlayer: PlayerRecord = {
      id: hostId,
      token: hostToken,
      name: input.hostName,
      seatIndex: 0,
      avatarId: input.avatarId,
      drinkId: input.drinkId,
      isConnected: true,
      isAlive: true,
      isReady: false,
      score: 0,
      role: null,
      isVoiceMutedByHost: false,
    };

    const room: RoomRecord = {
      roomCode,
      createdAt: now,
      updatedAt: now,
      phase: 'LOBBY',
      roundNumber: 0,
      gamesPlayed: 0,
      hostPlayerId: hostId,
      settings: {
        maxPlayers: input.maxPlayers,
        spyCount: recommended.spyCount,
        mrWhiteCount: recommended.mrWhiteCount,
        category: input.category,
        firstTurnMode: input.firstTurnMode,
        voiceEnabled: input.voiceEnabled,
      },
      players: [hostPlayer],
      clues: [],
      lastVoteResult: null,
      usedWordPairIds: new Set<string>(),
      activeState: null,
    };

    this.roomsRepo.save(room);

    return {
      roomCode,
      playerId: hostId,
      playerToken: hostToken,
      room: toPlayerRoomView(room, hostId),
    };
  }

  getRoomForToken(roomCode: string, playerToken: string | null): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const viewer = playerToken
      ? (room.players.find((p) => p.token === playerToken) ?? null)
      : null;
    return toPlayerRoomView(room, viewer?.id ?? null);
  }

  resolvePlayerIdByToken(roomCode: string, playerToken: string | null): string | null {
    if (!playerToken) {
      return null;
    }
    const room = this.roomsRepo.findByCode(roomCode);
    if (!room) {
      return null;
    }
    return room.players.find((p) => p.token === playerToken)?.id ?? null;
  }

  setPlayerConnectionState(
    roomCode: string,
    playerId: string,
    isConnected: boolean,
  ): RoomRecord | null {
    const room = this.roomsRepo.findByCode(roomCode);
    if (!room) {
      return null;
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return null;
    }
    player.isConnected = isConnected;
    this.roomsRepo.save(room);
    return room;
  }

  getRawRoom(roomCode: string): RoomRecord | null {
    return this.roomsRepo.findByCode(roomCode);
  }

  joinRoom(roomCode: string, input: JoinRoomInput): CreateOrJoinRoomResponse {
    const room = this.requireRoom(roomCode);

    if (room.phase !== 'LOBBY') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'GAME_ALREADY_IN_PROGRESS',
        message: 'Bàn đang trong ván chơi. Đợi ván này kết thúc rồi ngồi vào nhé!',
      });
    }

    if (room.players.length >= room.settings.maxPlayers) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'ROOM_FULL',
        message: `Bàn đã đủ ${room.settings.maxPlayers} ghế. Nhờ chủ phòng thêm ghế quanh bàn nhé!`,
      });
    }

    const normalizedName = normalizeVietnameseForComparison(input.playerName);
    const duplicateName = room.players.some(
      (p) => normalizeVietnameseForComparison(p.name) === normalizedName,
    );
    if (duplicateName) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'DUPLICATE_PLAYER_NAME',
        message: 'Tên này đã có người dùng ở bàn rồi, bạn thêm biệt danh cho dễ phân biệt nhé!',
      });
    }

    const occupiedSeats = new Set(room.players.map((p) => p.seatIndex));
    let assignedSeat: number | null = null;

    if (
      input.seatIndex !== undefined &&
      input.seatIndex >= 0 &&
      input.seatIndex < room.settings.maxPlayers &&
      !occupiedSeats.has(input.seatIndex)
    ) {
      assignedSeat = input.seatIndex;
    } else {
      for (let i = 0; i < room.settings.maxPlayers; i += 1) {
        if (!occupiedSeats.has(i)) {
          assignedSeat = i;
          break;
        }
      }
    }

    if (assignedSeat === null) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NO_EMPTY_SEAT',
        message: 'Không còn ghế trống quanh bàn cà phê.',
      });
    }

    const playerId = `plr_${randomBytes(8).toString('hex')}`;
    const playerToken = randomBytes(24).toString('hex');

    const newPlayer: PlayerRecord = {
      id: playerId,
      token: playerToken,
      name: input.playerName,
      seatIndex: assignedSeat,
      avatarId: input.avatarId,
      drinkId: input.drinkId,
      isConnected: true,
      isAlive: true,
      isReady: false,
      score: 0,
      role: null,
      isVoiceMutedByHost: false,
    };

    room.players.push(newPlayer);
    this.roomsRepo.save(room);

    return {
      roomCode: room.roomCode,
      playerId,
      playerToken,
      room: toPlayerRoomView(room, playerId),
    };
  }

  updateProfile(
    roomCode: string,
    playerToken: string,
    input: UpdateProfileInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerToken);

    if (room.phase !== 'LOBBY') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'CANNOT_EDIT_DURING_GAME',
        message: 'Chỉ có thể đổi ghế hoặc thông tin khi đang ở sảnh chờ.',
      });
    }

    if (input.playerName !== undefined) {
      const normalized = normalizeVietnameseForComparison(input.playerName);
      const duplicate = room.players.some(
        (p) => p.id !== player.id && normalizeVietnameseForComparison(p.name) === normalized,
      );
      if (duplicate) {
        throw new DomainException({
          statusCode: HttpStatus.CONFLICT,
          code: 'DUPLICATE_PLAYER_NAME',
          message: 'Tên này đang trùng với một bạn khác trên bàn.',
        });
      }
      player.name = input.playerName;
    }

    if (input.avatarId !== undefined) {
      player.avatarId = input.avatarId;
    }

    if (input.drinkId !== undefined) {
      player.drinkId = input.drinkId;
    }

    if (input.seatIndex !== undefined && input.seatIndex !== player.seatIndex) {
      if (input.seatIndex < 0 || input.seatIndex >= room.settings.maxPlayers) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_SEAT_INDEX',
          message: 'Vị trí ghế không nằm trong số ghế hiện tại của bàn.',
        });
      }
      const seatTaken = room.players.some(
        (p) => p.id !== player.id && p.seatIndex === input.seatIndex,
      );
      if (seatTaken) {
        throw new DomainException({
          statusCode: HttpStatus.CONFLICT,
          code: 'SEAT_ALREADY_OCCUPIED',
          message: 'Ghế này đã có bạn khác ngồi rồi.',
        });
      }
      player.seatIndex = input.seatIndex;
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, player.id);
  }

  updateSettings(
    roomCode: string,
    playerToken: string,
    input: UpdateRoomSettingsInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'SETTINGS_LOCKED_IN_ROUND',
        message: 'Chỉ có thể chỉnh thiết lập bàn khi ở sảnh chờ hoặc sau khi kết thúc ván.',
      });
    }

    const nextMaxPlayers = input.maxPlayers ?? room.settings.maxPlayers;
    if (nextMaxPlayers < room.players.length) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'MAX_PLAYERS_BELOW_SEATED',
        message: `Đang có ${room.players.length} người ngồi tại bàn, không thể giảm xuống ${nextMaxPlayers} ghế.`,
      });
    }

    let nextSpyCount = input.spyCount ?? room.settings.spyCount;
    let nextMrWhiteCount = input.mrWhiteCount ?? room.settings.mrWhiteCount;

    if (
      input.maxPlayers !== undefined &&
      input.spyCount === undefined &&
      input.mrWhiteCount === undefined
    ) {
      const recommended = getRecommendedRoles(nextMaxPlayers);
      nextSpyCount = recommended.spyCount;
      nextMrWhiteCount = recommended.mrWhiteCount;
    }

    const validation = validateRoleDistribution(nextMaxPlayers, nextSpyCount, nextMrWhiteCount);
    if (!validation.valid) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_ROLE_DISTRIBUTION',
        message: validation.reason ?? 'Cấu hình vai trò chưa cân bằng.',
      });
    }

    room.settings = {
      maxPlayers: nextMaxPlayers,
      spyCount: nextSpyCount,
      mrWhiteCount: nextMrWhiteCount,
      category: input.category ?? room.settings.category,
      firstTurnMode: input.firstTurnMode ?? room.settings.firstTurnMode,
      voiceEnabled: input.voiceEnabled ?? room.settings.voiceEnabled,
    };

    this.compactSeatsWithinMaxPlayers(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  togglePlayerVoiceMute(
    roomCode: string,
    playerToken: string,
    input: ToggleVoiceMuteInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    const target = room.players.find((p) => p.id === input.targetPlayerId);
    if (!target) {
      throw new DomainException({
        statusCode: HttpStatus.NOT_FOUND,
        code: 'PLAYER_NOT_FOUND',
        message: 'Không tìm thấy người chơi trong bàn.',
      });
    }
    target.isVoiceMutedByHost = input.muted;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  kickPlayer(
    roomCode: string,
    playerToken: string,
    input: KickPlayerInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'CANNOT_KICK_DURING_ROUND',
        message: 'Chỉ có thể mời rời ghế khi ở sảnh chờ hoặc khi ván chơi đã kết thúc.',
      });
    }

    if (input.targetPlayerId === host.id) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'CANNOT_KICK_SELF',
        message: 'Chủ phòng không thể tự mời chính mình rời ghế.',
      });
    }

    const beforeCount = room.players.length;
    room.players = room.players.filter((p) => p.id !== input.targetPlayerId);
    if (room.players.length === beforeCount) {
      throw new DomainException({
        statusCode: HttpStatus.NOT_FOUND,
        code: 'PLAYER_NOT_FOUND',
        message: 'Không tìm thấy người chơi này tại bàn.',
      });
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  leaveRoom(roomCode: string, playerToken: string): { deleted: boolean } {
    const room = this.requireRoom(roomCode);
    const leavingPlayer = this.requirePlayer(room, playerToken);

    room.players = room.players.filter((p) => p.id !== leavingPlayer.id);
    if (room.players.length === 0) {
      this.roomsRepo.delete(room.roomCode);
      return { deleted: true };
    }

    if (room.hostPlayerId === leavingPlayer.id) {
      const sorted = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
      room.hostPlayerId = sorted[0]!.id;
    }

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      this.resetToLobbyInternal(room);
    }

    this.roomsRepo.save(room);
    return { deleted: false };
  }

  startGame(
    roomCode: string,
    playerToken: string,
    input: StartGameInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'GAME_ALREADY_STARTED',
        message: 'Ván chơi đang diễn ra rồi.',
      });
    }

    if (room.players.length < MIN_PLAYERS) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'NOT_ENOUGH_PLAYERS',
        message: `Cần ít nhất ${MIN_PLAYERS} người ngồi vào bàn để chia bài (hiện có ${room.players.length} người).`,
      });
    }

    if (room.players.length < room.settings.maxPlayers) {
      if (!input.autoFitSeats) {
        throw new DomainException({
          statusCode: HttpStatus.CONFLICT,
          code: 'SEATS_NOT_FULL',
          message: `Bàn đang xếp ${room.settings.maxPlayers} ghế nhưng mới có ${room.players.length} người ngồi. Bạn có thể đợi đủ người hoặc chốt ${room.players.length} ghế để chia bài ngay.`,
        });
      }
      room.settings.maxPlayers = room.players.length;
      this.compactSeatsWithinMaxPlayers(room);
      const currentCheck = validateRoleDistribution(
        room.settings.maxPlayers,
        room.settings.spyCount,
        room.settings.mrWhiteCount,
      );
      if (!currentCheck.valid) {
        const rec = getRecommendedRoles(room.settings.maxPlayers);
        room.settings.spyCount = rec.spyCount;
        room.settings.mrWhiteCount = rec.mrWhiteCount;
      }
    }

    const totalPlayers = room.players.length;
    const roleCheck = validateRoleDistribution(
      totalPlayers,
      room.settings.spyCount,
      room.settings.mrWhiteCount,
    );
    if (!roleCheck.valid) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_ROLE_DISTRIBUTION',
        message: roleCheck.reason ?? 'Số lượng vai trò không hợp lệ với số người chơi.',
      });
    }

    const rolesPool: PlayerRole[] = [
      ...Array<PlayerRole>(roleCheck.civilianCount).fill('CIVILIAN'),
      ...Array<PlayerRole>(room.settings.spyCount).fill('SPY'),
      ...Array<PlayerRole>(room.settings.mrWhiteCount).fill('MR_WHITE'),
    ];
    shuffleInPlace(rolesPool);

    room.players.forEach((player, idx) => {
      player.role = rolesPool[idx] ?? 'CIVILIAN';
      player.isAlive = true;
      player.isReady = false;
    });

    const deal = this.wordsService.pickWordDeal(room.settings.category, room.usedWordPairIds);

    room.phase = 'ROLE_REVEAL';
    room.roundNumber = 1;
    room.clues = [];
    room.lastVoteResult = null;
    room.activeState = {
      deal,
      speakingOrderIds: [],
      currentSpeakerIndex: 0,
      completedSpeakerIds: [],
      roundStarterSeatIndex: 0,
      isTieBreak: false,
      eligibleCandidateIds: [],
      votesByVoterId: {},
      pendingMrWhitePlayerId: null,
      gameOverSummary: null,
    };

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  markPlayerReady(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerToken);

    if (room.phase !== 'ROLE_REVEAL') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE_FOR_READY',
        message: 'Hiện không ở bước xem lá bài.',
      });
    }

    player.isReady = true;

    const allReady = room.players.every((p) => !p.isAlive || p.isReady);
    if (allReady) {
      this.beginSpeakingRound(room, 1);
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, player.id);
  }

  forceBeginSpeaking(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'ROLE_REVEAL') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Bàn không ở giai đoạn chia bài.',
      });
    }

    room.players.forEach((p) => {
      p.isReady = true;
    });
    this.beginSpeakingRound(room, 1);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  completeSpeakingTurn(
    roomCode: string,
    playerToken: string,
    input: CompleteTurnInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);

    if (room.phase !== 'SPEAKING' || !room.activeState) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_IN_SPEAKING_PHASE',
        message: 'Hiện không phải lượt mô tả từ khóa.',
      });
    }

    const active = room.activeState;
    const currentSpeakerId = active.speakingOrderIds[active.currentSpeakerIndex];
    const isHostOverride = actor.id === room.hostPlayerId && actor.id !== currentSpeakerId;

    if (actor.id !== currentSpeakerId && !isHostOverride) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'NOT_YOUR_TURN',
        message: 'Chưa tới lượt mô tả của bạn.',
      });
    }

    const speaker = room.players.find((p) => p.id === currentSpeakerId) ?? actor;

    room.clues.push({
      round: room.roundNumber,
      playerId: speaker.id,
      playerName: speaker.name,
      seatIndex: speaker.seatIndex,
      clueText: isHostOverride ? (input.clueText ?? '(Đã nói trực tiếp tại bàn)') : (input.clueText ?? null),
      spokenAt: new Date().toISOString(),
    });

    active.completedSpeakerIds.push(speaker.id);
    active.currentSpeakerIndex += 1;

    if (active.currentSpeakerIndex >= active.speakingOrderIds.length) {
      this.enterVotingPhase(room, false, this.getAlivePlayersClockwise(room).map((p) => p.id));
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  castVote(
    roomCode: string,
    playerToken: string,
    input: CastVoteInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const voter = this.requirePlayer(room, playerToken);

    if (room.phase !== 'VOTING' || !room.activeState) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_IN_VOTING_PHASE',
        message: 'Hiện chưa tới lúc bỏ phiếu.',
      });
    }

    if (!voter.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ELIMINATED_CANNOT_VOTE',
        message: 'Bạn đã lộ diện ở vòng trước nên chỉ quan sát bàn bỏ phiếu nhé!',
      });
    }

    if (input.targetPlayerId === voter.id) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'CANNOT_VOTE_SELF',
        message: 'Bạn không thể tự bỏ phiếu cho chính mình.',
      });
    }

    const active = room.activeState;
    if (!active.eligibleCandidateIds.includes(input.targetPlayerId)) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_VOTE_TARGET',
        message: 'Người chơi này không nằm trong danh sách bỏ phiếu hiện tại.',
      });
    }

    active.votesByVoterId[voter.id] = input.targetPlayerId;

    const aliveVoters = room.players.filter((p) => p.isAlive);
    const allVoted = aliveVoters.every((p) => Boolean(active.votesByVoterId[p.id]));

    if (allVoted) {
      this.resolveVoteTally(room);
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, voter.id);
  }

  forceFinalizeVotes(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'VOTING' || !room.activeState) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_IN_VOTING_PHASE',
        message: 'Bàn hiện không ở pha bỏ phiếu.',
      });
    }

    if (Object.keys(room.activeState.votesByVoterId).length === 0) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'NO_VOTES_CAST',
        message: 'Cần ít nhất 1 phiếu bầu trước khi chốt kết quả.',
      });
    }

    this.resolveVoteTally(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  submitMrWhiteGuess(
    roomCode: string,
    playerToken: string,
    input: MrWhiteGuessInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);

    if (room.phase !== 'MR_WHITE_GUESS' || !room.activeState) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_IN_MR_WHITE_GUESS',
        message: 'Hiện không ở bước Ông Trắng đoán từ.',
      });
    }

    const active = room.activeState;
    const isPendingMrWhite = actor.id === active.pendingMrWhitePlayerId;
    const isHostSkip = actor.id === room.hostPlayerId && input.giveUp;

    if (!isPendingMrWhite && !isHostSkip) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'NOT_PENDING_MR_WHITE',
        message: 'Chỉ Ông Trắng vừa bị loại mới được đoán từ khóa lật kèo.',
      });
    }

    const mrWhitePlayer = room.players.find((p) => p.id === active.pendingMrWhitePlayerId);
    const trimmedGuess = input.guessWord.trim();

    if (!input.giveUp && trimmedGuess.length === 0) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'EMPTY_GUESS',
        message: 'Hãy nhập từ khóa bạn đoán hoặc chọn Bỏ qua.',
      });
    }

    active.pendingMrWhitePlayerId = null;

    if (!input.giveUp && isMatchingSecretWord(trimmedGuess, active.deal.civilianWord)) {
      if (mrWhitePlayer) {
        mrWhitePlayer.score += 3;
      }
      this.finishGame(room, 'MR_WHITE', {
        reason: `${mrWhitePlayer?.name ?? 'Ông Trắng'} đã lắng nghe cực nhạy và đoán trúng từ khóa "${active.deal.civilianWord}" để lật kèo ngoạn mục!`,
        mrWhiteGuessText: trimmedGuess,
      });
      this.roomsRepo.save(room);
      return toPlayerRoomView(room, actor.id);
    }

    const teamWinner = this.evaluateStandardWinCondition(room);
    if (teamWinner) {
      this.finishGame(room, teamWinner.winner, {
        reason: teamWinner.reason,
        mrWhiteGuessText: input.giveUp ? null : trimmedGuess,
      });
    } else {
      this.beginSpeakingRound(room, room.roundNumber + 1);
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  backToLobby(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    this.resetToLobbyInternal(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  private beginSpeakingRound(room: RoomRecord, nextRoundNumber: number): void {
    const active = room.activeState;
    if (!active) {
      return;
    }

    const aliveClockwise = this.getAlivePlayersClockwise(room);
    if (aliveClockwise.length === 0) {
      return;
    }

    let starterArrayIndex = 0;

    if (nextRoundNumber === 1) {
      const candidateIndices: number[] = [];
      aliveClockwise.forEach((player, idx) => {
        if (room.settings.firstTurnMode === 'CIVILIAN_FIRST') {
          if (player.role === 'CIVILIAN') {
            candidateIndices.push(idx);
          }
        } else if (player.role !== 'MR_WHITE') {
          candidateIndices.push(idx);
        }
      });

      if (candidateIndices.length > 0) {
        starterArrayIndex = candidateIndices[randomInt(0, candidateIndices.length)] ?? 0;
      }
    } else {
      const prevStarterSeat = active.roundStarterSeatIndex;
      const nextIdx = aliveClockwise.findIndex((p) => p.seatIndex > prevStarterSeat);
      starterArrayIndex = nextIdx >= 0 ? nextIdx : 0;
    }

    const ordered = [
      ...aliveClockwise.slice(starterArrayIndex),
      ...aliveClockwise.slice(0, starterArrayIndex),
    ];

    room.phase = 'SPEAKING';
    room.roundNumber = nextRoundNumber;
    active.roundStarterSeatIndex = ordered[0]?.seatIndex ?? 0;
    active.speakingOrderIds = ordered.map((p) => p.id);
    active.currentSpeakerIndex = 0;
    active.completedSpeakerIds = [];
    active.isTieBreak = false;
    active.votesByVoterId = {};
  }

  private enterVotingPhase(
    room: RoomRecord,
    isTieBreak: boolean,
    eligibleCandidateIds: string[],
  ): void {
    if (!room.activeState) {
      return;
    }
    room.phase = 'VOTING';
    room.activeState.isTieBreak = isTieBreak;
    room.activeState.eligibleCandidateIds = eligibleCandidateIds;
    room.activeState.votesByVoterId = {};
  }

  private resolveVoteTally(room: RoomRecord): void {
    const active = room.activeState;
    if (!active) {
      return;
    }

    const tally: Record<string, number> = {};
    for (const targetId of Object.values(active.votesByVoterId)) {
      tally[targetId] = (tally[targetId] ?? 0) + 1;
    }

    let maxVotes = 0;
    let topCandidateIds: string[] = [];

    for (const [candidateId, count] of Object.entries(tally)) {
      if (count > maxVotes) {
        maxVotes = count;
        topCandidateIds = [candidateId];
      } else if (count === maxVotes) {
        topCandidateIds.push(candidateId);
      }
    }

    if (topCandidateIds.length > 1) {
      room.lastVoteResult = {
        round: room.roundNumber,
        isTie: true,
        tiedCandidateIds: topCandidateIds,
        eliminatedPlayerId: null,
        eliminatedPlayerName: null,
        eliminatedRole: null,
        voteTally: tally,
      };

      if (!active.isTieBreak) {
        this.enterVotingPhase(room, true, topCandidateIds);
        return;
      }

      this.beginSpeakingRound(room, room.roundNumber + 1);
      return;
    }

    const eliminatedId = topCandidateIds[0] ?? null;
    const eliminatedPlayer = eliminatedId
      ? (room.players.find((p) => p.id === eliminatedId) ?? null)
      : null;

    if (!eliminatedPlayer) {
      this.beginSpeakingRound(room, room.roundNumber + 1);
      return;
    }

    eliminatedPlayer.isAlive = false;

    room.lastVoteResult = {
      round: room.roundNumber,
      isTie: false,
      tiedCandidateIds: [],
      eliminatedPlayerId: eliminatedPlayer.id,
      eliminatedPlayerName: eliminatedPlayer.name,
      eliminatedRole: eliminatedPlayer.role,
      voteTally: tally,
    };

    if (eliminatedPlayer.role === 'MR_WHITE') {
      room.phase = 'MR_WHITE_GUESS';
      active.pendingMrWhitePlayerId = eliminatedPlayer.id;
      return;
    }

    const outcome = this.evaluateStandardWinCondition(room);
    if (outcome) {
      this.finishGame(room, outcome.winner, {
        reason: outcome.reason,
        mrWhiteGuessText: null,
      });
      return;
    }

    this.beginSpeakingRound(room, room.roundNumber + 1);
  }

  private evaluateStandardWinCondition(
    room: RoomRecord,
  ): { winner: Exclude<WinningTeam, 'MR_WHITE'>; reason: string } | null {
    const alive = room.players.filter((p) => p.isAlive);
    const aliveCivilians = alive.filter((p) => p.role === 'CIVILIAN').length;
    const aliveSpies = alive.filter((p) => p.role === 'SPY').length;
    const aliveMrWhites = alive.filter((p) => p.role === 'MR_WHITE').length;

    if (aliveSpies === 0 && aliveMrWhites === 0) {
      return {
        winner: 'CIVILIAN',
        reason: 'Cả bàn đã phối hợp ăn ý và tìm ra toàn bộ Gián điệp cùng Ông Trắng!',
      };
    }

    if (aliveCivilians <= 1 || aliveSpies >= aliveCivilians) {
      return {
        winner: 'UNDERCOVER',
        reason: 'Gián điệp đã ẩn mình xuất sắc tới phút cuối và áp đảo số lượng Dân thường!',
      };
    }

    return null;
  }

  private finishGame(
    room: RoomRecord,
    winningTeam: WinningTeam,
    extra: { reason: string; mrWhiteGuessText: string | null },
  ): void {
    const active = room.activeState;
    if (!active) {
      return;
    }

    room.phase = 'GAME_OVER';
    room.gamesPlayed += 1;

    for (const player of room.players) {
      if (winningTeam === 'CIVILIAN' && player.role === 'CIVILIAN') {
        player.score += player.isAlive ? 2 : 1;
      } else if (winningTeam === 'UNDERCOVER') {
        if (player.role === 'SPY') {
          player.score += player.isAlive ? 3 : 2;
        } else if (player.role === 'MR_WHITE' && player.isAlive) {
          player.score += 2;
        }
      }
    }

    active.gameOverSummary = {
      winningTeam,
      reason: `${extra.reason} (${active.deal.sharedTraitHint})`,
      civilianWord: active.deal.civilianWord,
      spyWord: active.deal.spyWord,
      categoryLabel: active.deal.categoryLabel,
      mrWhiteGuessText: extra.mrWhiteGuessText,
    };
  }

  private resetToLobbyInternal(room: RoomRecord): void {
    room.phase = 'LOBBY';
    room.roundNumber = 0;
    room.clues = [];
    room.lastVoteResult = null;
    room.activeState = null;
    for (const player of room.players) {
      player.isAlive = true;
      player.isReady = false;
      player.role = null;
    }
  }

  private getAlivePlayersClockwise(room: RoomRecord): PlayerRecord[] {
    return room.players
      .filter((p) => p.isAlive)
      .sort((a, b) => a.seatIndex - b.seatIndex);
  }

  private compactSeatsWithinMaxPlayers(room: RoomRecord): void {
    const max = room.settings.maxPlayers;
    const occupiedValid = new Set(
      room.players.filter((p) => p.seatIndex < max).map((p) => p.seatIndex),
    );
    for (const player of room.players) {
      if (player.seatIndex >= max) {
        for (let i = 0; i < max; i += 1) {
          if (!occupiedValid.has(i)) {
            player.seatIndex = i;
            occupiedValid.add(i);
            break;
          }
        }
      }
    }
  }

  private generateUniqueRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      let code = '';
      for (let i = 0; i < 4; i += 1) {
        code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)]!;
      }
      if (!this.roomsRepo.hasCode(code)) {
        return code;
      }
    }
    let fallback = '';
    for (let i = 0; i < 6; i += 1) {
      fallback += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)]!;
    }
    return fallback;
  }

  private requireRoom(roomCode: string): RoomRecord {
    const room = this.roomsRepo.findByCode(roomCode);
    if (!room) {
      throw new DomainException({
        statusCode: HttpStatus.NOT_FOUND,
        code: 'ROOM_NOT_FOUND',
        message: `Không tìm thấy bàn cà phê mã "${roomCode.toUpperCase()}". Kiểm tra lại mã bàn nhé!`,
      });
    }
    return room;
  }

  private requirePlayer(room: RoomRecord, playerToken: string): PlayerRecord {
    const player = room.players.find((p) => p.token === playerToken);
    if (!player) {
      throw new DomainException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: 'INVALID_PLAYER_TOKEN',
        message: 'Phiên ngồi bàn của bạn không hợp lệ hoặc đã rời ghế.',
      });
    }
    return player;
  }

  private requireHost(room: RoomRecord, playerToken: string): PlayerRecord {
    const player = this.requirePlayer(room, playerToken);
    if (player.id !== room.hostPlayerId) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'HOST_ONLY_ACTION',
        message: 'Chỉ chủ phòng mới thực hiện được thao tác này.',
      });
    }
    return player;
  }
}
