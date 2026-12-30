import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import {
  RoomCodeParamSchema,
  SOCKET_EVENTS,
  VoiceMuteStateSchema,
  VoiceSignalSchema,
} from '@ma-soi/shared';
import { computeMaSoiVoicePermissions, toPlayerRoomView } from './room-view.mapper';
import { RoomsService } from './rooms.service';

const SubscribeSchema = z.object({
  roomCode: RoomCodeParamSchema,
  playerToken: z.string().trim().optional().nullable(),
});

interface Sub {
  socket: Socket;
  roomCode: string;
  playerId: string | null;
}

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
})
export class RoomsGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly subs = new Map<string, Sub>();

  constructor(private readonly roomsService: RoomsService) {
    this.roomsService.registerBroadcaster((code) => this.broadcastRoomState(code));
  }

  @SubscribeMessage(SOCKET_EVENTS.JOIN_ROOM_CHANNEL)
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() raw: unknown,
  ): void {
    const parsed = SubscribeSchema.safeParse(raw);
    if (!parsed.success) {
      client.emit(SOCKET_EVENTS.ROOM_ERROR, { code: 'INVALID_PAYLOAD', message: 'Mã phòng không hợp lệ.' });
      return;
    }
    const { roomCode, playerToken } = parsed.data;
    const room = this.roomsService.getRawRoom(roomCode);
    if (!room) {
      client.emit(SOCKET_EVENTS.ROOM_ERROR, { code: 'ROOM_NOT_FOUND', message: 'Không tìm thấy phòng.' });
      return;
    }
    const playerId = this.roomsService.resolvePlayerIdByToken(roomCode, playerToken ?? null);
    this.subs.set(client.id, { socket: client, roomCode, playerId });
    if (playerId) {
      this.roomsService.setPlayerConnectionState(roomCode, playerId, true);
      this.broadcastRoomState(roomCode);
    } else {
      client.emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, toPlayerRoomView(room, null));
    }
  }

  handleDisconnect(client: Socket): void {
    const existing = this.subs.get(client.id);
    if (!existing) return;
    this.subs.delete(client.id);
    if (existing.playerId) {
      const stillIn = Array.from(this.subs.values()).some(
        (s) => s.roomCode === existing.roomCode && s.playerId === existing.playerId,
      );
      if (!stillIn) {
        const updated = this.roomsService.setPlayerConnectionState(
          existing.roomCode,
          existing.playerId,
          false,
        );
        if (updated) this.broadcastRoomState(existing.roomCode);
      }
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.VOICE_SIGNAL)
  handleVoiceSignal(
    @ConnectedSocket() client: Socket,
    @MessageBody() raw: unknown,
  ): void {
    const sender = this.subs.get(client.id);
    if (!sender || !sender.playerId) return;
    const parsed = VoiceSignalSchema.safeParse(raw);
    if (!parsed.success) return;
    const { roomCode, targetPlayerId, signalType, sdp, candidate } = parsed.data;
    if (sender.roomCode !== roomCode) return;

    for (const sub of this.subs.values()) {
      if (sub.roomCode === roomCode && sub.playerId === targetPlayerId) {
        sub.socket.emit(SOCKET_EVENTS.VOICE_SIGNAL, {
          roomCode,
          fromPlayerId: sender.playerId,
          signalType,
          sdp,
          candidate,
        });
      }
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.VOICE_MUTE_STATE)
  handleVoiceMuteState(
    @ConnectedSocket() client: Socket,
    @MessageBody() raw: unknown,
  ): void {
    const sender = this.subs.get(client.id);
    if (!sender || !sender.playerId) return;
    const parsed = VoiceMuteStateSchema.safeParse(raw);
    if (!parsed.success) return;
    const { roomCode, isSelfMuted } = parsed.data;
    if (sender.roomCode !== roomCode) return;

    for (const sub of this.subs.values()) {
      if (sub.roomCode === roomCode && sub.playerId !== sender.playerId) {
        sub.socket.emit(SOCKET_EVENTS.VOICE_MUTE_STATE, {
          roomCode,
          playerId: sender.playerId,
          isSelfMuted,
        });
      }
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.VOICE_AUDIO)
  handleVoiceAudio(
    @ConnectedSocket() client: Socket,
    @MessageBody() raw: unknown,
  ): void {
    const sender = this.subs.get(client.id);
    if (!sender || !sender.playerId) return;
    if (typeof raw !== 'object' || raw === null) return;
    const payload = raw as {
      roomCode?: unknown;
      sampleRate?: unknown;
      pcm?: unknown;
    };
    const roomCode =
      typeof payload.roomCode === 'string' ? payload.roomCode.trim().toUpperCase() : '';
    if (roomCode !== sender.roomCode) return;

    const sampleRate = Number(payload.sampleRate);
    if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 48000) return;

    const pcm = payload.pcm;
    const byteLength =
      pcm instanceof ArrayBuffer
        ? pcm.byteLength
        : ArrayBuffer.isView(pcm)
          ? pcm.byteLength
          : Buffer.isBuffer(pcm)
            ? pcm.length
            : 0;
    if (byteLength < 64 || byteLength > 32768) return;

    const room = this.roomsService.getRawRoom(roomCode);
    if (!room || !room.settings.voiceEnabled) return;

    const senderPlayer = room.players.find((p) => p.id === sender.playerId) ?? null;
    const senderVoice = computeMaSoiVoicePermissions(room, senderPlayer);
    if (!senderVoice.enabled || !senderVoice.canSpeak) return;

    for (const sub of this.subs.values()) {
      if (sub.roomCode !== roomCode || !sub.playerId || sub.playerId === sender.playerId) {
        continue;
      }
      const targetPlayer = room.players.find((p) => p.id === sub.playerId) ?? null;
      const targetVoice = computeMaSoiVoicePermissions(room, targetPlayer);
      if (!targetVoice.audiblePlayerIds.includes(sender.playerId)) {
        continue;
      }
      sub.socket.volatile.emit(SOCKET_EVENTS.VOICE_AUDIO, {
        roomCode,
        fromPlayerId: sender.playerId,
        sampleRate,
        pcm,
      });
    }
  }

  broadcastRoomState(roomCode: string): void {
    const code = roomCode.trim().toUpperCase();
    const room = this.roomsService.getRawRoom(code);
    if (!room) return;
    for (const sub of this.subs.values()) {
      if (sub.roomCode !== code) continue;
      const validId =
        sub.playerId && room.players.some((p) => p.id === sub.playerId)
          ? sub.playerId
          : null;
      sub.playerId = validId;
      sub.socket.emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, toPlayerRoomView(room, validId));
    }
  }
}
