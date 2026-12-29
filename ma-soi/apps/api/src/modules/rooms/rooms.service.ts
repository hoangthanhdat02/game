import { HttpStatus, Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { randomBytes, randomInt } from 'node:crypto';
import {
  getRecommendedRoleSetup,
  isWolfPackRole,
  MIN_PLAYERS,
  ROLE_DEFINITIONS,
  validateRoleSetup,
  type AudioCueEvent,
  type CreateOrJoinRoomResponse,
  type CreateRoomInput,
  type CupidActionInput,
  type DayVoteInput,
  type GamePhase,
  type JoinRoomInput,
  type KickPlayerInput,
  type PlayerRoomView,
  type RoleSetupCounts,
  type SingleTargetActionInput,
  type StartGameInput,
  type ToggleVoiceMuteInput,
  type UpdateSettingsInput,
  type WerewolfRole,
  type WitchActionInput,
  type WinningTeam,
} from '@ma-soi/shared';
import { DomainException } from '../../common/domain-error';
import { toPlayerRoomView } from './room-view.mapper';
import { ROOMS_REPOSITORY, type IRoomsRepository } from './rooms.repository';
import type { NightActionBuffer, PlayerRecord, RoomRecord } from './rooms.types';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createEmptyNightBuffer(): NightActionBuffer {
  return {
    cupidTargets: [],
    guardTargetId: null,
    wolfVotesByPlayerId: {},
    wolfChosenVictimId: null,
    alphaConvertChosen: false,
    seerTargetId: null,
    witchHealChosen: false,
    witchPoisonTargetId: null,
    whiteWolfTargetId: null,
    piperTargetId: null,
  };
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

function normalizeName(name: string): string {
  return name.normalize('NFC').trim().toLocaleLowerCase('vi-VN').replace(/\s+/g, ' ');
}

function buildDeck(roles: RoleSetupCounts, villagerCount: number): WerewolfRole[] {
  const deck: WerewolfRole[] = [];
  for (const [roleKey, count] of Object.entries(roles)) {
    for (let i = 0; i < count; i += 1) {
      deck.push(roleKey as WerewolfRole);
    }
  }
  for (let i = 0; i < villagerCount; i += 1) {
    deck.push('VILLAGER');
  }
  return shuffleInPlace(deck);
}

@Injectable()
export class RoomsService implements OnModuleDestroy {
  private readonly phaseTimers = new Map<string, NodeJS.Timeout>();
  private stateBroadcaster: ((roomCode: string) => void) | null = null;

  constructor(
    @Inject(ROOMS_REPOSITORY) private readonly roomsRepo: IRoomsRepository,
  ) {}

  registerBroadcaster(fn: (roomCode: string) => void): void {
    this.stateBroadcaster = fn;
  }

  onModuleDestroy(): void {
    for (const timer of this.phaseTimers.values()) {
      clearTimeout(timer);
    }
    this.phaseTimers.clear();
  }

  createRoom(input: CreateRoomInput): CreateOrJoinRoomResponse {
    const roomCode = this.generateUniqueRoomCode();
    const hostId = `plr_${randomBytes(8).toString('hex')}`;
    const hostToken = randomBytes(24).toString('hex');
    const now = Date.now();

    const room: RoomRecord = {
      roomCode,
      createdAt: now,
      updatedAt: now,
      phase: 'LOBBY',
      dayNumber: 0,
      hostPlayerId: hostId,
      settings: {
        maxPlayers: input.maxPlayers,
        nightTimerSeconds: input.nightTimerSeconds,
        roles: getRecommendedRoleSetup(input.maxPlayers),
        soundEnabled: input.soundEnabled,
        voiceEnabled: input.voiceEnabled,
      },
      players: [
        {
          id: hostId,
          token: hostToken,
          name: input.hostName,
          seatIndex: 0,
          isConnected: true,
          isAlive: true,
          isReady: false,
          role: null,
          seerHistory: [],
          elderArmorLeft: 0,
          isFoolRevealed: false,
          isVoiceMutedByHost: false,
        },
      ],
      phaseEndsAt: null,
      cueSeq: 0,
      lastAudioCue: null,
      lastNightSummary: null,
      lastMayorVoteSummary: null,
      lastDayVoteSummary: null,
      active: null,
    };

    this.roomsRepo.save(room);
    return {
      roomCode,
      playerId: hostId,
      playerToken: hostToken,
      room: toPlayerRoomView(room, hostId),
    };
  }

  getRoomForToken(roomCode: string, token: string | null): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const viewer = token ? (room.players.find((p) => p.token === token) ?? null) : null;
    return toPlayerRoomView(room, viewer?.id ?? null);
  }

  getRawRoom(roomCode: string): RoomRecord | null {
    return this.roomsRepo.findByCode(roomCode);
  }

  resolvePlayerIdByToken(roomCode: string, token: string | null): string | null {
    if (!token) return null;
    const room = this.roomsRepo.findByCode(roomCode);
    return room?.players.find((p) => p.token === token)?.id ?? null;
  }

  setPlayerConnectionState(
    roomCode: string,
    playerId: string,
    isConnected: boolean,
  ): RoomRecord | null {
    const room = this.roomsRepo.findByCode(roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return null;
    player.isConnected = isConnected;
    this.roomsRepo.save(room);
    return room;
  }

  joinRoom(roomCode: string, input: JoinRoomInput): CreateOrJoinRoomResponse {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'GAME_IN_PROGRESS',
        message: 'Làng đang trong ván chơi, đợi ván sau vào nhé!',
      });
    }
    if (room.players.length >= room.settings.maxPlayers) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'ROOM_FULL',
        message: `Bàn đã đủ ${room.settings.maxPlayers} người chơi.`,
      });
    }
    const norm = normalizeName(input.playerName);
    if (room.players.some((p) => normalizeName(p.name) === norm)) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'DUPLICATE_NAME',
        message: 'Tên này đã có người dùng rồi, bạn thêm biệt danh nhé!',
      });
    }

    const usedSeats = new Set(room.players.map((p) => p.seatIndex));
    let seatIndex = 0;
    for (let i = 0; i < room.settings.maxPlayers; i += 1) {
      if (!usedSeats.has(i)) {
        seatIndex = i;
        break;
      }
    }

    const playerId = `plr_${randomBytes(8).toString('hex')}`;
    const playerToken = randomBytes(24).toString('hex');
    room.players.push({
      id: playerId,
      token: playerToken,
      name: input.playerName,
      seatIndex,
      isConnected: true,
      isAlive: true,
      isReady: false,
      role: null,
      seerHistory: [],
      elderArmorLeft: 0,
      isFoolRevealed: false,
      isVoiceMutedByHost: false,
    });

    this.roomsRepo.save(room);
    return {
      roomCode: room.roomCode,
      playerId,
      playerToken,
      room: toPlayerRoomView(room, playerId),
    };
  }

  updateSettings(
    roomCode: string,
    playerToken: string,
    input: UpdateSettingsInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'SETTINGS_LOCKED',
        message: 'Chỉ chỉnh thiết lập vai trò khi ở sảnh chờ hoặc sau khi hết ván.',
      });
    }

    const nextMax = input.maxPlayers ?? room.settings.maxPlayers;
    if (nextMax < room.players.length) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'MAX_BELOW_SEATED',
        message: `Đang có ${room.players.length} người trong phòng, không thể giảm xuống ${nextMax}.`,
      });
    }

    const nextRoles =
      input.roles ??
      (input.maxPlayers !== undefined && input.maxPlayers !== room.settings.maxPlayers
        ? getRecommendedRoleSetup(nextMax)
        : room.settings.roles);

    const check = validateRoleSetup(nextMax, nextRoles);
    if (!check.valid) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_ROLE_SETUP',
        message: check.reason ?? 'Cấu hình vai trò chưa hợp lệ.',
      });
    }

    room.settings = {
      maxPlayers: nextMax,
      nightTimerSeconds: input.nightTimerSeconds ?? room.settings.nightTimerSeconds,
      roles: { ...nextRoles },
      soundEnabled: input.soundEnabled ?? room.settings.soundEnabled,
      voiceEnabled: input.voiceEnabled ?? room.settings.voiceEnabled,
    };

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
        message: 'Không tìm thấy người chơi trong phòng.',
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
        code: 'CANNOT_KICK_NOW',
        message: 'Chỉ mời rời phòng khi ở sảnh chờ.',
      });
    }
    if (input.targetPlayerId === host.id) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'CANNOT_KICK_SELF',
        message: 'Chủ phòng không thể tự mời mình ra ngoài.',
      });
    }
    room.players = room.players.filter((p) => p.id !== input.targetPlayerId);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  leaveRoom(roomCode: string, playerToken: string): void {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    room.players = room.players.filter((p) => p.id !== actor.id);
    if (room.players.length === 0) {
      this.clearPhaseTimer(room.roomCode);
      this.roomsRepo.delete(room.roomCode);
      return;
    }
    if (room.hostPlayerId === actor.id) {
      room.hostPlayerId = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex)[0]!.id;
    }
    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') {
      this.resetToLobbyInternal(room);
    }
    this.roomsRepo.save(room);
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
        code: 'ALREADY_STARTED',
        message: 'Ván chơi đang diễn ra rồi.',
      });
    }
    if (room.players.length < MIN_PLAYERS) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'NOT_ENOUGH_PLAYERS',
        message: `Cần tối thiểu ${MIN_PLAYERS} người để bắt đầu Ma Sói.`,
      });
    }

    if (room.players.length < room.settings.maxPlayers) {
      if (!input.autoFitSeats) {
        throw new DomainException({
          statusCode: HttpStatus.CONFLICT,
          code: 'ROOM_NOT_FULL',
          message: `Đang xếp ${room.settings.maxPlayers} người nhưng mới có ${room.players.length} người vào.`,
        });
      }
      room.settings.maxPlayers = room.players.length;
      const checkAuto = validateRoleSetup(room.players.length, room.settings.roles);
      if (!checkAuto.valid) {
        room.settings.roles = getRecommendedRoleSetup(room.players.length);
      }
    }

    const check = validateRoleSetup(room.players.length, room.settings.roles);
    if (!check.valid) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_ROLE_SETUP',
        message: check.reason ?? 'Cấu hình vai trò chưa hợp lệ.',
      });
    }

    const r = room.settings.roles;
    const deck = buildDeck(r, check.villagerCount);

    room.players.forEach((p, idx) => {
      const assigned = deck[idx] ?? 'VILLAGER';
      p.role = assigned;
      p.isAlive = true;
      p.isReady = false;
      p.seerHistory = [];
      p.elderArmorLeft = assigned === 'ELDER' ? 1 : 0;
      p.isFoolRevealed = false;
    });

    this.clearPhaseTimer(room.roomCode);
    room.phase = 'ROLE_REVEAL';
    room.dayNumber = 1;
    room.phaseEndsAt = null;
    room.lastNightSummary = null;
    room.lastNightSummary = null;
    room.lastMayorVoteSummary = null;
    room.lastDayVoteSummary = null;
    room.active = {
      loversPair: null,
      guardLastProtectedId: null,
      witchHealAvailable: r.WITCH > 0,
      witchPoisonAvailable: r.WITCH > 0,
      alphaConvertAvailable: r.ALPHA_WOLF > 0,
      wolfCubDiedLastDay: false,
      charmedPlayerIds: [],
      nightBuffer: createEmptyNightBuffer(),
      dayVotesByVoterId: {},
      mayorVotesByVoterId: {},
      electedMayorPlayerId: null,
      hasHeldMayorElection: false,
      pendingHunterId: null,
      hunterNextContext: 'DAY_ANNOUNCE',
      gameOverSummary: null,
    };

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  markReady(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerToken);
    if (room.phase !== 'ROLE_REVEAL') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Hiện không ở bước xem lá bài.',
      });
    }
    player.isReady = true;
    if (room.players.every((p) => p.isReady)) {
      this.startNightSequence(room);
    }
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, player.id);
  }

  forceStartNight(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'ROLE_REVEAL') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Bàn không ở bước xem lá bài.',
      });
    }
    room.players.forEach((p) => {
      p.isReady = true;
    });
    this.startNightSequence(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  submitCupidAction(
    roomCode: string,
    playerToken: string,
    input: CupidActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_CUPID' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_CUPID_TURN',
        message: 'Chưa tới lượt Thần tình yêu.',
      });
    }
    if (actor.role !== 'CUPID' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Thần tình yêu còn sống.',
      });
    }
    const [a, b] = input.targetPlayerIds;
    if (!a || !b || a === b) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_LOVERS',
        message: 'Hãy chọn 2 người khác nhau để ghép đôi.',
      });
    }
    const targetA = room.players.find((p) => p.id === a && p.isAlive);
    const targetB = room.players.find((p) => p.id === b && p.isAlive);
    if (!targetA || !targetB) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_TARGET',
        message: 'Người chơi được chọn không hợp lệ.',
      });
    }
    room.active.nightBuffer.cupidTargets = [a, b];
    room.active.loversPair = [a, b];
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitGuardAction(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_GUARD' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_GUARD_TURN',
        message: 'Chưa tới lượt Bảo vệ.',
      });
    }
    if (actor.role !== 'GUARD' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Bảo vệ còn sống.',
      });
    }
    if (input.targetPlayerId !== null) {
      if (input.targetPlayerId === room.active.guardLastProtectedId) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'GUARD_CONSECUTIVE_LIMIT',
          message: 'Luật chơi: Không được bảo vệ cùng 1 người trong 2 đêm liên tiếp!',
        });
      }
      const target = room.players.find((p) => p.id === input.targetPlayerId && p.isAlive);
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Người được bảo vệ không tồn tại hoặc đã chết.',
        });
      }
    }
    room.active.nightBuffer.guardTargetId = input.targetPlayerId;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitWerewolfAction(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_WEREWOLF' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_WOLF_TURN',
        message: 'Chưa tới lượt Ma Sói.',
      });
    }
    if (!isWolfPackRole(actor.role) || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không thuộc phe Ma Sói còn sống.',
      });
    }
    if (input.targetPlayerId !== null) {
      const target = room.players.find((p) => p.id === input.targetPlayerId && p.isAlive);
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Nạn nhân không hợp lệ.',
        });
      }
    }
    room.active.nightBuffer.wolfVotesByPlayerId[actor.id] = input.targetPlayerId;
    if (actor.role === 'ALPHA_WOLF' && input.convertToWolf !== undefined) {
      if (input.convertToWolf && !room.active.alphaConvertAvailable) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'ALPHA_CONVERT_USED',
          message: 'Sói Đầu Đàn đã dùng hết quyền biến hóa trong ván này.',
        });
      }
      room.active.nightBuffer.alphaConvertChosen = input.convertToWolf;
    }
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitWhiteWolfAction(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_WHITE_WOLF' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_WHITE_WOLF_TURN',
        message: 'Chưa tới lượt Sói Trắng.',
      });
    }
    if (actor.role !== 'WHITE_WOLF' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Sói Trắng còn sống.',
      });
    }
    if (input.targetPlayerId !== null) {
      const target = room.players.find(
        (p) =>
          p.id === input.targetPlayerId &&
          p.id !== actor.id &&
          p.isAlive &&
          isWolfPackRole(p.role),
      );
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Sói Trắng chỉ được chọn 1 Ma Sói khác còn sống để cắn.',
        });
      }
    }
    room.active.nightBuffer.whiteWolfTargetId = input.targetPlayerId;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitPiperAction(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_PIPER' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_PIPER_TURN',
        message: 'Chưa tới lượt Người thổi sáo.',
      });
    }
    if (actor.role !== 'PIPER' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Người thổi sáo còn sống.',
      });
    }
    if (input.targetPlayerId !== null) {
      const target = room.players.find(
        (p) => p.id === input.targetPlayerId && p.id !== actor.id && p.isAlive,
      );
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Người bị thôi miên không hợp lệ.',
        });
      }
    }
    room.active.nightBuffer.piperTargetId = input.targetPlayerId;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitSeerAction(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_SEER' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_SEER_TURN',
        message: 'Chưa tới lượt Tiên tri.',
      });
    }
    if (actor.role !== 'SEER' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Tiên tri còn sống.',
      });
    }
    if (room.active.nightBuffer.seerTargetId !== null) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'ALREADY_CHECKED',
        message: 'Mỗi đêm Tiên tri chỉ được soi 1 người duy nhất!',
      });
    }
    if (input.targetPlayerId === null) {
      return toPlayerRoomView(room, actor.id);
    }
    if (input.targetPlayerId === actor.id) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'CANNOT_CHECK_SELF',
        message: 'Tiên tri không thể tự soi chính mình.',
      });
    }
    const target = room.players.find((p) => p.id === input.targetPlayerId && p.isAlive);
    if (!target) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'INVALID_TARGET',
        message: 'Người cần soi không hợp lệ.',
      });
    }

    room.active.nightBuffer.seerTargetId = target.id;
    actor.seerHistory.push({
      night: room.dayNumber,
      targetPlayerId: target.id,
      targetPlayerName: target.name,
      isWerewolf: isWolfPackRole(target.role),
    });

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitWitchAction(
    roomCode: string,
    playerToken: string,
    input: WitchActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'NIGHT_WITCH' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_WITCH_TURN',
        message: 'Chưa tới lượt Phù thủy.',
      });
    }
    if (actor.role !== 'WITCH' || !actor.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'ROLE_FORBIDDEN',
        message: 'Bạn không phải Phù thủy còn sống.',
      });
    }
    if (input.healVictim && (!room.active.witchHealAvailable || !room.active.nightBuffer.wolfChosenVictimId)) {
      throw new DomainException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'NO_HEAL_AVAILABLE',
        message: 'Bạn đã hết bình cứu hoặc đêm nay không có ai bị Ma Sói cắn.',
      });
    }
    if (input.poisonTargetPlayerId !== null) {
      if (!room.active.witchPoisonAvailable) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'NO_POISON_AVAILABLE',
          message: 'Bạn đã hết bình độc.',
        });
      }
      const target = room.players.find(
        (p) => p.id === input.poisonTargetPlayerId && p.isAlive,
      );
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Người bị đầu độc không hợp lệ.',
        });
      }
    }

    room.active.nightBuffer.witchHealChosen = input.healVictim;
    room.active.nightBuffer.witchPoisonTargetId = input.poisonTargetPlayerId;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  submitHunterShot(
    roomCode: string,
    playerToken: string,
    input: SingleTargetActionInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const actor = this.requirePlayer(room, playerToken);
    if (room.phase !== 'HUNTER_SHOT' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_HUNTER_SHOT',
        message: 'Hiện không ở lượt Thợ săn bắn súng.',
      });
    }
    if (actor.id !== room.active.pendingHunterId) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'NOT_PENDING_HUNTER',
        message: 'Chỉ Thợ săn vừa ngã xuống mới được bắn.',
      });
    }
    this.clearPhaseTimer(room.roomCode);
    this.resolveHunterShot(room, input.targetPlayerId);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, actor.id);
  }

  beginDayDiscussion(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'DAY_ANNOUNCE' && room.phase !== 'MAYOR_VOTE_RESULT') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Chưa ở bước công bố trời sáng hoặc kết quả bầu Trưởng làng.',
      });
    }
    this.clearPhaseTimer(room.roomCode);

    // Morning 1: automatically open Mayor (Trưởng làng) election first!
    if (
      room.phase === 'DAY_ANNOUNCE' &&
      room.dayNumber === 1 &&
      room.active &&
      !room.active.hasHeldMayorElection
    ) {
      return this.startMayorVoteInternal(room, host.id);
    }

    room.phase = 'DAY_DISCUSS';
    room.phaseEndsAt = null;
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  openMayorVote(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'DAY_ANNOUNCE' && room.phase !== 'DAY_DISCUSS') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Chỉ mở bầu Trưởng làng vào buổi sáng.',
      });
    }
    if (!room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NO_ACTIVE_GAME',
        message: 'Chưa có ván chơi đang chạy.',
      });
    }
    if (room.active.hasHeldMayorElection) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'MAYOR_ALREADY_HELD',
        message: 'Làng đã bầu Trưởng làng ở sáng Ngày 1 rồi.',
      });
    }
    return this.startMayorVoteInternal(room, host.id);
  }

  private startMayorVoteInternal(room: RoomRecord, viewerId: string): PlayerRoomView {
    const durationMs = 30_000;
    room.phase = 'MAYOR_VOTE';
    room.phaseEndsAt = Date.now() + durationMs;
    room.active!.mayorVotesByVoterId = {};
    room.active!.hasHeldMayorElection = true;

    this.schedulePhaseTimer(room.roomCode, durationMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== 'MAYOR_VOTE') return;
      this.resolveMayorVote(liveRoom);
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, viewerId);
  }

  castMayorVote(
    roomCode: string,
    playerToken: string,
    input: DayVoteInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const voter = this.requirePlayer(room, playerToken);
    if (room.phase !== 'MAYOR_VOTE' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Hiện chưa ở bước bầu Trưởng làng.',
      });
    }
    if (!voter.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'PLAYER_DEAD',
        message: 'Người đã chết không được bỏ phiếu bầu Trưởng làng.',
      });
    }
    if (input.targetPlayerId !== null) {
      const target = room.players.find((p) => p.id === input.targetPlayerId && p.isAlive);
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Chỉ được bầu cho người chơi còn sống.',
        });
      }
    }

    room.active.mayorVotesByVoterId[voter.id] = input.targetPlayerId;
    const eligibleVoters = room.players.filter((p) => p.isAlive);
    if (
      eligibleVoters.every((p) =>
        Object.prototype.hasOwnProperty.call(room.active!.mayorVotesByVoterId, p.id),
      )
    ) {
      this.clearPhaseTimer(room.roomCode);
      this.resolveMayorVote(room);
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, voter.id);
  }

  forceFinalizeMayorVote(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'MAYOR_VOTE' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Hiện chưa ở bước bầu Trưởng làng.',
      });
    }
    this.clearPhaseTimer(room.roomCode);
    this.resolveMayorVote(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  private resolveMayorVote(room: RoomRecord): void {
    if (!room.active) return;

    let skipWeight = 0;
    const tally: Record<string, number> = {};

    for (const [, target] of Object.entries(room.active.mayorVotesByVoterId)) {
      if (target === null) {
        skipWeight += 1;
      } else {
        tally[target] = (tally[target] ?? 0) + 1;
      }
    }

    let max = 0;
    let tops: string[] = [];
    for (const [id, count] of Object.entries(tally)) {
      if (count > max) {
        max = count;
        tops = [id];
      } else if (count === max) {
        tops.push(id);
      }
    }

    const publicVotes = room.players
      .filter((p) => p.isAlive)
      .map((voter) => {
        const voted = Object.prototype.hasOwnProperty.call(
          room.active!.mayorVotesByVoterId,
          voter.id,
        );
        const targetId = voted ? (room.active!.mayorVotesByVoterId[voter.id] ?? null) : null;
        const targetName = targetId
          ? (room.players.find((p) => p.id === targetId)?.name ?? null)
          : null;
        return {
          voterId: voter.id,
          voterName: voter.name,
          targetPlayerId: targetId,
          targetPlayerName: targetName,
          didVote: voted,
        };
      });

    const isTie = tops.length > 1;
    const skipped = max === 0 || skipWeight >= max || isTie;
    const winnerId = skipped ? null : (tops[0] ?? null);
    const winner = winnerId ? (room.players.find((p) => p.id === winnerId) ?? null) : null;

    if (winner) {
      room.active.electedMayorPlayerId = winner.id;
    }

    room.lastMayorVoteSummary = {
      dayNumber: room.dayNumber,
      isTie,
      skipped: !winner,
      mayorPlayerId: winner?.id ?? null,
      mayorPlayerName: winner?.name ?? null,
      headline: winner
        ? `${winner.name} đã trúng cử Trưởng làng! (Phiếu treo cổ ×2)`
        : isTie
          ? 'Bầu Trưởng làng bị hòa — Ngày 1 không có Trưởng làng.'
          : 'Không có ai trúng cử Trưởng làng.',
      votes: publicVotes,
    };

    const resultDurationMs = 8_000;
    room.phase = 'MAYOR_VOTE_RESULT';
    room.phaseEndsAt = Date.now() + resultDurationMs;

    this.schedulePhaseTimer(room.roomCode, resultDurationMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== 'MAYOR_VOTE_RESULT') return;
      liveRoom.phase = 'DAY_DISCUSS';
      liveRoom.phaseEndsAt = null;
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });
  }

  openDayVote(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'DAY_DISCUSS' && room.phase !== 'DAY_ANNOUNCE') {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Hiện chưa thể mở bỏ phiếu treo cổ.',
      });
    }
    if (!room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NO_ACTIVE_GAME',
        message: 'Chưa có ván chơi đang chạy.',
      });
    }
    const voteDurationMs = 50_000;
    room.phase = 'DAY_VOTE';
    room.phaseEndsAt = Date.now() + voteDurationMs;
    room.active.dayVotesByVoterId = {};

    this.schedulePhaseTimer(room.roomCode, voteDurationMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== 'DAY_VOTE') return;
      this.resolveDayVote(liveRoom);
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  castDayVote(
    roomCode: string,
    playerToken: string,
    input: DayVoteInput,
  ): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const voter = this.requirePlayer(room, playerToken);
    if (room.phase !== 'DAY_VOTE' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_DAY_VOTE',
        message: 'Hiện chưa mở bỏ phiếu treo cổ.',
      });
    }
    if (!voter.isAlive) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'DEAD_CANNOT_VOTE',
        message: 'Người đã chết không thể bỏ phiếu.',
      });
    }
    if (voter.isFoolRevealed) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'FOOL_NO_VOTE',
        message: 'Bạn là Kẻ ngốc đã lộ bài nên mất quyền bỏ phiếu treo cổ.',
      });
    }
    if (input.targetPlayerId !== null) {
      const target = room.players.find((p) => p.id === input.targetPlayerId && p.isAlive);
      if (!target) {
        throw new DomainException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          code: 'INVALID_TARGET',
          message: 'Người bị bỏ phiếu không hợp lệ.',
        });
      }
    }

    room.active.dayVotesByVoterId[voter.id] = input.targetPlayerId;
    const eligibleVoters = room.players.filter((p) => p.isAlive && !p.isFoolRevealed);
    if (
      eligibleVoters.every((p) =>
        Object.prototype.hasOwnProperty.call(room.active!.dayVotesByVoterId, p.id),
      )
    ) {
      this.clearPhaseTimer(room.roomCode);
      this.resolveDayVote(room);
    }

    this.roomsRepo.save(room);
    return toPlayerRoomView(room, voter.id);
  }

  forceFinalizeDayVote(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (room.phase !== 'DAY_VOTE' || !room.active) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_DAY_VOTE',
        message: 'Hiện không ở bước bỏ phiếu treo cổ.',
      });
    }
    this.clearPhaseTimer(room.roomCode);
    this.resolveDayVote(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  startNextNight(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (
      room.phase !== 'DAY_DISCUSS' &&
      room.phase !== 'DAY_ANNOUNCE' &&
      room.phase !== 'DAY_VOTE_RESULT'
    ) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'INVALID_PHASE',
        message: 'Chưa thể chuyển sang đêm mới.',
      });
    }
    this.clearPhaseTimer(room.roomCode);
    room.dayNumber += 1;
    this.startNightSequence(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  skipCurrentNightStep(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    if (!this.isNightPhase(room.phase)) {
      throw new DomainException({
        statusCode: HttpStatus.CONFLICT,
        code: 'NOT_NIGHT_PHASE',
        message: 'Hiện không ở lượt thức dậy ban đêm.',
      });
    }
    this.clearPhaseTimer(room.roomCode);
    this.advanceFromCurrentNightPhase(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  backToLobby(roomCode: string, playerToken: string): PlayerRoomView {
    const room = this.requireRoom(roomCode);
    const host = this.requireHost(room, playerToken);
    this.resetToLobbyInternal(room);
    this.roomsRepo.save(room);
    return toPlayerRoomView(room, host.id);
  }

  private getNightSequence(room: RoomRecord): GamePhase[] {
    const seq: GamePhase[] = [];
    const r = room.settings.roles;
    if (room.dayNumber === 1 && r.CUPID > 0) seq.push('NIGHT_CUPID');
    if (r.GUARD > 0) seq.push('NIGHT_GUARD');
    seq.push('NIGHT_WEREWOLF');
    if (r.SEER > 0) seq.push('NIGHT_SEER');
    if (r.WITCH > 0) seq.push('NIGHT_WITCH');
    if (r.WHITE_WOLF > 0 && room.dayNumber % 2 === 0) seq.push('NIGHT_WHITE_WOLF');
    if (r.PIPER > 0) seq.push('NIGHT_PIPER');
    return seq;
  }

  private isNightPhase(phase: GamePhase): boolean {
    return (
      phase === 'NIGHT_CUPID' ||
      phase === 'NIGHT_GUARD' ||
      phase === 'NIGHT_WEREWOLF' ||
      phase === 'NIGHT_SEER' ||
      phase === 'NIGHT_WITCH' ||
      phase === 'NIGHT_WHITE_WOLF' ||
      phase === 'NIGHT_PIPER'
    );
  }

  private startNightSequence(room: RoomRecord): void {
    if (!room.active) return;
    room.active.nightBuffer = createEmptyNightBuffer();
    const seq = this.getNightSequence(room);
    this.enterNightPhase(room, seq[0] ?? 'NIGHT_WEREWOLF');
  }

  private enterNightPhase(room: RoomRecord, phase: GamePhase): void {
    const durationMs = room.settings.nightTimerSeconds * 1000;
    room.phase = phase;
    room.phaseEndsAt = Date.now() + durationMs;

    const cueText = this.getWakeCueText(room, phase);
    this.pushAudioCue(room, phase, cueText, [250, 120, 250], 'ROLE_WAKE');

    this.schedulePhaseTimer(room.roomCode, durationMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== phase) return;
      this.advanceFromCurrentNightPhase(liveRoom);
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });
  }

  private getWakeCueText(room: RoomRecord, phase: GamePhase): string {
    const prefix =
      phase === this.getNightSequence(room)[0]
        ? 'Đêm đã xuống, cả làng nhắm mắt lại. '
        : '';
    switch (phase) {
      case 'NIGHT_CUPID':
        return `${prefix}${ROLE_DEFINITIONS.CUPID.voiceWakePrompt}`;
      case 'NIGHT_GUARD':
        return `${prefix}${ROLE_DEFINITIONS.GUARD.voiceWakePrompt}`;
      case 'NIGHT_WEREWOLF':
        return `${prefix}${ROLE_DEFINITIONS.WEREWOLF.voiceWakePrompt}`;
      case 'NIGHT_SEER':
        return `${prefix}${ROLE_DEFINITIONS.SEER.voiceWakePrompt}`;
      case 'NIGHT_WITCH':
        return `${prefix}${ROLE_DEFINITIONS.WITCH.voiceWakePrompt}`;
      case 'NIGHT_WHITE_WOLF':
        return `${prefix}${ROLE_DEFINITIONS.WHITE_WOLF.voiceWakePrompt}`;
      case 'NIGHT_PIPER':
        return `${prefix}${ROLE_DEFINITIONS.PIPER.voiceWakePrompt}`;
      default:
        return '';
    }
  }

  private advanceFromCurrentNightPhase(room: RoomRecord): void {
    if (!room.active) return;

    if (room.phase === 'NIGHT_GUARD') {
      room.active.guardLastProtectedId = room.active.nightBuffer.guardTargetId;
    }

    if (room.phase === 'NIGHT_WEREWOLF') {
      room.active.nightBuffer.wolfChosenVictimId = this.tallyWolfVictim(room);
    }

    const seq = this.getNightSequence(room);
    const idx = seq.indexOf(room.phase);
    if (idx >= 0 && idx + 1 < seq.length) {
      this.enterNightPhase(room, seq[idx + 1]!);
      return;
    }

    this.resolveDawn(room);
  }

  private tallyWolfVictim(room: RoomRecord): string | null {
    if (!room.active) return null;
    const votes = Object.values(room.active.nightBuffer.wolfVotesByPlayerId).filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    );
    if (votes.length === 0) return null;

    const counts: Record<string, number> = {};
    for (const targetId of votes) {
      counts[targetId] = (counts[targetId] ?? 0) + 1;
    }
    let max = 0;
    let tops: string[] = [];
    for (const [id, c] of Object.entries(counts)) {
      if (c > max) {
        max = c;
        tops = [id];
      } else if (c === max) {
        tops.push(id);
      }
    }
    return tops[randomInt(0, tops.length)] ?? null;
  }

  private resolveDawn(room: RoomRecord): void {
    if (!room.active) return;
    this.clearPhaseTimer(room.roomCode);

    const active = room.active;
    const buf = active.nightBuffer;
    active.wolfCubDiedLastDay = false;

    const wolfVictimId = buf.wolfChosenVictimId;
    const guardProtectedId = buf.guardTargetId;

    let killedByWolvesId: string | null = null;
    if (wolfVictimId) {
      const savedByGuard = guardProtectedId === wolfVictimId;
      const savedByWitch = buf.witchHealChosen && active.witchHealAvailable;
      if (buf.witchHealChosen && active.witchHealAvailable) {
        active.witchHealAvailable = false;
      }
      if (!savedByGuard && !savedByWitch) {
        const victim = room.players.find((p) => p.id === wolfVictimId);
        if (victim && victim.role === 'ELDER' && victim.elderArmorLeft > 0) {
          victim.elderArmorLeft -= 1;
        } else if (
          victim &&
          buf.alphaConvertChosen &&
          active.alphaConvertAvailable &&
          !isWolfPackRole(victim.role)
        ) {
          active.alphaConvertAvailable = false;
          victim.role = 'WEREWOLF';
        } else {
          killedByWolvesId = wolfVictimId;
        }
      }
    }

    let killedByPoisonId: string | null = null;
    if (buf.witchPoisonTargetId && active.witchPoisonAvailable) {
      active.witchPoisonAvailable = false;
      killedByPoisonId = buf.witchPoisonTargetId;
    }

    const deadSet = new Set<string>();
    if (killedByWolvesId) deadSet.add(killedByWolvesId);
    if (killedByPoisonId) deadSet.add(killedByPoisonId);
    if (buf.whiteWolfTargetId) deadSet.add(buf.whiteWolfTargetId);

    if (buf.piperTargetId && !active.charmedPlayerIds.includes(buf.piperTargetId)) {
      active.charmedPlayerIds.push(buf.piperTargetId);
    }

    const expanded = this.expandWithLoversChain(room, deadSet);

    let pendingHunterId: string | null = null;
    for (const deadId of expanded) {
      const player = room.players.find((p) => p.id === deadId);
      if (!player || !player.isAlive) continue;
      player.isAlive = false;
      if (player.role === 'WOLF_CUB') {
        active.wolfCubDiedLastDay = true;
      }
      if (player.role === 'HUNTER' && deadId !== killedByPoisonId) {
        pendingHunterId = player.id;
      }
    }

    const deadPlayers = Array.from(expanded)
      .map((id) => room.players.find((p) => p.id === id))
      .filter((p): p is PlayerRecord => Boolean(p));

    room.lastNightSummary = {
      nightNumber: room.dayNumber,
      deadPlayerIds: deadPlayers.map((p) => p.id),
      deadPlayerNames: deadPlayers.map((p) => p.name),
      headline:
        deadPlayers.length === 0
          ? 'Đêm qua bình yên, không ai chết.'
          : `Đêm qua đã có người ngã xuống: ${deadPlayers.map((p) => p.name).join(', ')}.`,
    };

    room.phaseEndsAt = null;

    if (pendingHunterId) {
      this.enterHunterShot(room, pendingHunterId, 'DAY_ANNOUNCE');
      return;
    }

    const winner = this.checkWinCondition(room);
    if (winner) {
      this.finishGame(room, winner.team, winner.reason);
      return;
    }

    room.phase = 'DAY_ANNOUNCE';
    this.pushAudioCue(
      room,
      'DAY_ANNOUNCE',
      `Trời đã sáng, cả làng mở mắt. ${room.lastNightSummary.headline}`,
      [180, 80, 180, 80, 350],
      'DAWN',
    );
  }

  private resolveDayVote(room: RoomRecord): void {
    if (!room.active) return;
    this.clearPhaseTimer(room.roomCode);
    room.phaseEndsAt = null;
    let skipWeight = 0;
    const tally: Record<string, number> = {};

    for (const [voterId, target] of Object.entries(room.active.dayVotesByVoterId)) {
      const voter = room.players.find((p) => p.id === voterId);
      const weight =
        voter && (voter.role === 'MAYOR' || room.active.electedMayorPlayerId === voter.id) ? 2 : 1;
      if (target === null) {
        skipWeight += weight;
      } else {
        tally[target] = (tally[target] ?? 0) + weight;
      }
    }

    let max = 0;
    let tops: string[] = [];
    for (const [id, count] of Object.entries(tally)) {
      if (count > max) {
        max = count;
        tops = [id];
      } else if (count === max) {
        tops.push(id);
      }
    }

    const publicVotes = room.players
      .filter((p) => p.isAlive && !p.isFoolRevealed)
      .map((voter) => {
        const voted = Object.prototype.hasOwnProperty.call(
          room.active!.dayVotesByVoterId,
          voter.id,
        );
        const targetId = voted ? (room.active!.dayVotesByVoterId[voter.id] ?? null) : null;
        const targetName = targetId
          ? (room.players.find((p) => p.id === targetId)?.name ?? null)
          : null;
        return {
          voterId: voter.id,
          voterName: voter.name,
          targetPlayerId: targetId,
          targetPlayerName: targetName,
          didVote: voted,
        };
      });

    if (tops.length === 0 || max <= skipWeight) {
      room.lastDayVoteSummary = {
        dayNumber: room.dayNumber,
        isTie: false,
        skipped: true,
        executedPlayerId: null,
        executedPlayerName: null,
        loverDiedPlayerName: null,
        headline: 'Cả làng quyết định không treo cổ ai hôm nay (Skip).',
        votes: publicVotes,
      };
      this.advanceAfterDayVote(room);
      return;
    }

    if (tops.length > 1) {
      room.lastDayVoteSummary = {
        dayNumber: room.dayNumber,
        isTie: true,
        skipped: false,
        executedPlayerId: null,
        executedPlayerName: null,
        loverDiedPlayerName: null,
        headline: 'Phiếu bầu bị hòa nên tự động Skip — không ai bị treo cổ.',
        votes: publicVotes,
      };
      this.advanceAfterDayVote(room);
      return;
    }

    const executedId = tops[0]!;
    const executedPlayer = room.players.find((p) => p.id === executedId)!;

    // Fool survives first daytime execution, reveals role, loses vote right
    if (executedPlayer.role === 'FOOL' && !executedPlayer.isFoolRevealed) {
      executedPlayer.isFoolRevealed = true;
      room.lastDayVoteSummary = {
        dayNumber: room.dayNumber,
        isTie: false,
        skipped: false,
        executedPlayerId: null,
        executedPlayerName: null,
        loverDiedPlayerName: null,
        headline: `${executedPlayer.name} lật bài là KẺ NGỐC nên được tha mạng (mất quyền bỏ phiếu từ nay)!`,
        votes: publicVotes,
      };
      this.advanceAfterDayVote(room);
      return;
    }

    // Tanner wins IMMEDIATELY if executed by the village!
    if (executedPlayer.role === 'TANNER') {
      executedPlayer.isAlive = false;
      room.lastDayVoteSummary = {
        dayNumber: room.dayNumber,
        isTie: false,
        skipped: false,
        executedPlayerId: executedPlayer.id,
        executedPlayerName: executedPlayer.name,
        loverDiedPlayerName: null,
        headline: `Cả làng đã treo cổ Kẻ chán đời ${executedPlayer.name}!`,
        votes: publicVotes,
      };
      this.finishGame(
        room,
        'TANNER',
        `Cả làng đã mắc bẫy treo cổ Kẻ chán đời (${executedPlayer.name})! Kẻ chán đời thắng ngay lập tức!`,
      );
      return;
    }

    const deadSet = this.expandWithLoversChain(room, new Set([executedId]));
    let loverDiedName: string | null = null;
    let pendingHunterId: string | null = null;

    for (const deadId of deadSet) {
      const p = room.players.find((pl) => pl.id === deadId);
      if (!p || !p.isAlive) continue;
      p.isAlive = false;
      if (p.role === 'WOLF_CUB') {
        room.active.wolfCubDiedLastDay = true;
      }
      if (deadId !== executedId) {
        loverDiedName = p.name;
      }
      if (p.role === 'HUNTER') {
        pendingHunterId = p.id;
      }
    }

    room.lastDayVoteSummary = {
      dayNumber: room.dayNumber,
      isTie: false,
      skipped: false,
      executedPlayerId: executedPlayer.id,
      executedPlayerName: executedPlayer.name,
      loverDiedPlayerName: loverDiedName,
      headline: loverDiedName
        ? `Cả làng treo cổ ${executedPlayer.name}. Vì đau buồn, ${loverDiedName} cũng ra đi theo.`
        : `Cả làng đã treo cổ ${executedPlayer.name}.`,
      votes: publicVotes,
    };

    if (pendingHunterId) {
      this.enterHunterShot(room, pendingHunterId, 'DAY_VOTE_RESULT');
      return;
    }

    this.advanceAfterDayVote(room);
  }

  private enterHunterShot(
    room: RoomRecord,
    hunterId: string,
    nextContext: 'DAY_ANNOUNCE' | 'DAY_VOTE_RESULT',
  ): void {
    if (!room.active) return;
    const durationMs = 10_000;
    room.phase = 'HUNTER_SHOT';
    room.active.pendingHunterId = hunterId;
    room.active.hunterNextContext = nextContext;
    room.phaseEndsAt = Date.now() + durationMs;

    const hunter = room.players.find((p) => p.id === hunterId);
    this.pushAudioCue(
      room,
      'HUNTER_SHOT',
      `${hunter?.name ?? 'Một người chơi'} đã chết và lộ diện là Thợ săn! Có 10 giây để bắn kéo theo một người!`,
      [350, 100, 350],
      'HUNTER',
    );

    this.schedulePhaseTimer(room.roomCode, durationMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== 'HUNTER_SHOT') return;
      this.resolveHunterShot(liveRoom, null);
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });
  }

  private resolveHunterShot(room: RoomRecord, targetPlayerId: string | null): void {
    if (!room.active) return;
    const context = room.active.hunterNextContext;
    room.active.pendingHunterId = null;
    room.phaseEndsAt = null;

    if (targetPlayerId) {
      const shotSet = this.expandWithLoversChain(room, new Set([targetPlayerId]));
      const names: string[] = [];
      for (const id of shotSet) {
        const p = room.players.find((pl) => pl.id === id);
        if (p && p.isAlive) {
          p.isAlive = false;
          if (p.role === 'WOLF_CUB') room.active.wolfCubDiedLastDay = true;
          names.push(p.name);
        }
      }
      if (names.length > 0 && room.lastNightSummary && context === 'DAY_ANNOUNCE') {
        room.lastNightSummary.deadPlayerNames.push(...names);
        room.lastNightSummary.deadPlayerIds.push(...Array.from(shotSet));
        room.lastNightSummary.headline += ` Thợ săn đã bắn hạ: ${names.join(', ')}.`;
      } else if (names.length > 0 && room.lastDayVoteSummary) {
        room.lastDayVoteSummary.headline += ` Thợ săn đã bắn hạ: ${names.join(', ')}.`;
      }
    }

    const winner = this.checkWinCondition(room);
    if (winner) {
      this.finishGame(room, winner.team, winner.reason);
      return;
    }

    if (context === 'DAY_ANNOUNCE') {
      room.phase = 'DAY_ANNOUNCE';
      this.pushAudioCue(
        room,
        'DAY_ANNOUNCE',
        `Trời đã sáng. ${room.lastNightSummary?.headline ?? ''}`,
        [180, 80, 180],
        'DAWN',
      );
    } else {
      room.dayNumber += 1;
      this.startNightSequence(room);
    }
  }

  private advanceAfterDayVote(room: RoomRecord): void {
    const winner = this.checkWinCondition(room);
    if (winner) {
      this.finishGame(room, winner.team, winner.reason);
      return;
    }
    const reviewMs = 12_000;
    room.phase = 'DAY_VOTE_RESULT';
    room.phaseEndsAt = Date.now() + reviewMs;
    this.schedulePhaseTimer(room.roomCode, reviewMs, () => {
      const liveRoom = this.roomsRepo.findByCode(room.roomCode);
      if (!liveRoom || liveRoom.phase !== 'DAY_VOTE_RESULT') return;
      liveRoom.dayNumber += 1;
      this.startNightSequence(liveRoom);
      this.roomsRepo.save(liveRoom);
      this.stateBroadcaster?.(liveRoom.roomCode);
    });
  }

  private expandWithLoversChain(room: RoomRecord, initialDead: Set<string>): Set<string> {
    const result = new Set(initialDead);
    const pair = room.active?.loversPair;
    if (pair) {
      const [a, b] = pair;
      if (result.has(a) && !result.has(b)) result.add(b);
      if (result.has(b) && !result.has(a)) result.add(a);
    }
    return result;
  }

  private checkWinCondition(
    room: RoomRecord,
  ): { team: WinningTeam; reason: string } | null {
    const alive = room.players.filter((p) => p.isAlive);
    const aliveWolves = alive.filter((p) => isWolfPackRole(p.role)).length;
    const aliveNonWolves = alive.length - aliveWolves;

    // 1. White Wolf solo win (last player standing)
    if (alive.length === 1 && alive[0]?.role === 'WHITE_WOLF') {
      return {
        team: 'WHITE_WOLF',
        reason: `Sói Trắng ${alive[0].name} đã hạ gục tất cả để độc chiếm ngôi làng!`,
      };
    }

    // 2. Piper solo win (all other living players charmed)
    const alivePiper = alive.find((p) => p.role === 'PIPER');
    if (alivePiper && room.active) {
      const charmedSet = new Set(room.active.charmedPlayerIds);
      const others = alive.filter((p) => p.id !== alivePiper.id);
      if (others.length > 0 && others.every((p) => charmedSet.has(p.id))) {
        return {
          team: 'PIPER',
          reason: `Người thổi sáo ${alivePiper.name} đã thôi miên toàn bộ người sống sót và giành chiến thắng!`,
        };
      }
    }

    // 3. Lovers mixed-team win
    const pair = room.active?.loversPair;
    if (pair && alive.length === 2) {
      const ids = alive.map((p) => p.id);
      if (ids.includes(pair[0]) && ids.includes(pair[1])) {
        const pA = room.players.find((p) => p.id === pair[0]);
        const pB = room.players.find((p) => p.id === pair[1]);
        const mixedTeams =
          (isWolfPackRole(pA?.role ?? null) && !isWolfPackRole(pB?.role ?? null)) ||
          (isWolfPackRole(pB?.role ?? null) && !isWolfPackRole(pA?.role ?? null));
        if (mixedTeams) {
          return {
            team: 'LOVERS',
            reason: `Cặp đôi ${pA?.name ?? ''} & ${pB?.name ?? ''} đã sống sót tới cuối cùng để chiến thắng ngoạn mục!`,
          };
        }
      }
    }

    if (aliveWolves === 0) {
      return {
        team: 'VILLAGE',
        reason: 'Toàn bộ Ma Sói đã bị tiêu diệt! Ngôi làng đã bình yên trở lại.',
      };
    }

    if (aliveWolves >= aliveNonWolves) {
      return {
        team: 'WOLF',
        reason: 'Số lượng Ma Sói đã áp đảo dân làng! Đêm tối bao trùm cả ngôi làng.',
      };
    }

    return null;
  }

  private finishGame(room: RoomRecord, team: WinningTeam, reason: string): void {
    this.clearPhaseTimer(room.roomCode);
    room.phase = 'GAME_OVER';
    room.phaseEndsAt = null;
    if (room.active) {
      room.active.gameOverSummary = { winningTeam: team, reason };
    }
    this.pushAudioCue(
      room,
      'GAME_OVER',
      `Trò chơi kết thúc! ${reason}`,
      [300, 120, 300],
      'GAME_OVER',
    );
  }

  private pushAudioCue(
    room: RoomRecord,
    phase: GamePhase,
    text: string,
    vibratePattern: number[],
    soundKind: AudioCueEvent['soundKind'],
  ): void {
    room.cueSeq += 1;
    room.lastAudioCue = {
      seq: room.cueSeq,
      phase,
      text,
      vibratePattern,
      soundKind,
    };
  }

  private resetToLobbyInternal(room: RoomRecord): void {
    this.clearPhaseTimer(room.roomCode);
    room.phase = 'LOBBY';
    room.dayNumber = 0;
    room.phaseEndsAt = null;
    room.lastAudioCue = null;
    room.lastNightSummary = null;
    room.lastDayVoteSummary = null;
    room.active = null;
    for (const p of room.players) {
      p.isAlive = true;
      p.isReady = false;
      p.role = null;
      p.seerHistory = [];
      p.elderArmorLeft = 0;
      p.isFoolRevealed = false;
    }
  }

  private schedulePhaseTimer(
    roomCode: string,
    delayMs: number,
    callback: () => void,
  ): void {
    this.clearPhaseTimer(roomCode);
    const timer = setTimeout(callback, delayMs);
    this.phaseTimers.set(roomCode.toUpperCase(), timer);
  }

  private clearPhaseTimer(roomCode: string): void {
    const key = roomCode.toUpperCase();
    const existing = this.phaseTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      this.phaseTimers.delete(key);
    }
  }

  private generateUniqueRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      let code = '';
      for (let i = 0; i < 4; i += 1) {
        code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)]!;
      }
      if (!this.roomsRepo.hasCode(code)) return code;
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
        message: `Không tìm thấy phòng Ma Sói mã "${roomCode.toUpperCase()}".`,
      });
    }
    return room;
  }

  private requirePlayer(room: RoomRecord, token: string): PlayerRecord {
    const player = room.players.find((p) => p.token === token);
    if (!player) {
      throw new DomainException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: 'INVALID_PLAYER_TOKEN',
        message: 'Phiên chơi của bạn không hợp lệ hoặc đã rời phòng.',
      });
    }
    return player;
  }

  private requireHost(room: RoomRecord, token: string): PlayerRecord {
    const player = this.requirePlayer(room, token);
    if (player.id !== room.hostPlayerId) {
      throw new DomainException({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'HOST_ONLY',
        message: 'Chỉ chủ phòng mới thực hiện được thao tác này.',
      });
    }
    return player;
  }
}
