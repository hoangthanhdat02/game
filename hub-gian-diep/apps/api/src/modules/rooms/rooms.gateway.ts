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
} from '@cafe-spy/shared';
import { computeCafeSpyVoicePermissions, toPlayerRoomView } from './room-view.mapper';
import { RoomsService } from './rooms.service';

const SubscribePayloadSchema = z.object({
  roomCode: RoomCodeParamSchema,
  playerToken: z.string().trim().optional().nullable(),
});

interface SocketSubscription {
  socket: Socket;
  roomCode: string;
  playerId: string | null;
}

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RoomsGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly subscriptions = new Map<string, SocketSubscription>();

  constructor(private readonly roomsService: RoomsService) {}

  @SubscribeMessage(SOCKET_EVENTS.JOIN_ROOM_CHANNEL)
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() rawPayload: unknown,
  ): void {
    const parsed = SubscribePayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      client.emit(SOCKET_EVENTS.ROOM_ERROR, {
        code: 'INVALID_SUBSCRIBE_PAYLOAD',
        message: 'Mã bàn đăng ký kết nối không hợp lệ.',
      });
      return;
    }

    const { roomCode, playerToken } = parsed.data;
    const room = this.roomsService.getRawRoom(roomCode);
    if (!room) {
      client.emit(SOCKET_EVENTS.ROOM_ERROR, {
        code: 'ROOM_NOT_FOUND',
        message: `Không tìm thấy bàn mã ${roomCode}.`,
      });
      return;
    }

    const playerId = this.roomsService.resolvePlayerIdByToken(
      roomCode,
      playerToken ?? null,
    );

    this.subscriptions.set(client.id, {
      socket: client,
      roomCode,
      playerId,
    });

    if (playerId) {
      this.roomsService.setPlayerConnectionState(roomCode, playerId, true);
      this.broadcastRoomState(roomCode);
    } else {
      client.emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, toPlayerRoomView(room, null));
    }
  }

  handleDisconnect(client: Socket): void {
    const existing = this.subscriptions.get(client.id);
    if (!existing) {
      return;
    }
    this.subscriptions.delete(client.id);

    if (existing.playerId) {
      const stillConnected = Array.from(this.subscriptions.values()).some(
        (sub) =>
          sub.roomCode === existing.roomCode && sub.playerId === existing.playerId,
      );
      if (!stillConnected) {
        const updated = this.roomsService.setPlayerConnectionState(
          existing.roomCode,
          existing.playerId,
          false,
        );
        if (updated) {
          this.broadcastRoomState(existing.roomCode);
        }
      }
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.VOICE_SIGNAL)
  handleVoiceSignal(
    @ConnectedSocket() client: Socket,
    @MessageBody() rawPayload: unknown,
  ): void {
    const sender = this.subscriptions.get(client.id);
    if (!sender || !sender.playerId) return;
    const parsed = VoiceSignalSchema.safeParse(rawPayload);
    if (!parsed.success) return;
    const { roomCode, targetPlayerId, signalType, sdp, candidate } = parsed.data;
    if (sender.roomCode !== roomCode) return;

    for (const sub of this.subscriptions.values()) {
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
    @MessageBody() rawPayload: unknown,
  ): void {
    const sender = this.subscriptions.get(client.id);
    if (!sender || !sender.playerId) return;
    const parsed = VoiceMuteStateSchema.safeParse(rawPayload);
    if (!parsed.success) return;
    const { roomCode, isSelfMuted } = parsed.data;
    if (sender.roomCode !== roomCode) return;

    for (const sub of this.subscriptions.values()) {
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
    @MessageBody() rawPayload: unknown,
  ): void {
    const sender = this.subscriptions.get(client.id);
    if (!sender || !sender.playerId) return;
    if (typeof rawPayload !== 'object' || rawPayload === null) return;
    const payload = rawPayload as {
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
    const senderVoice = computeCafeSpyVoicePermissions(room, senderPlayer);
    if (!senderVoice.enabled || !senderVoice.canSpeak) return;

    for (const sub of this.subscriptions.values()) {
      if (sub.roomCode !== roomCode || !sub.playerId || sub.playerId === sender.playerId) {
        continue;
      }
      const targetPlayer = room.players.find((p) => p.id === sub.playerId) ?? null;
      const targetVoice = computeCafeSpyVoicePermissions(room, targetPlayer);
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
    const normalizedCode = roomCode.trim().toUpperCase();
    const room = this.roomsService.getRawRoom(normalizedCode);
    if (!room) {
      for (const [socketId, sub] of this.subscriptions.entries()) {
        if (sub.roomCode === normalizedCode) {
          sub.socket.emit(SOCKET_EVENTS.ROOM_ERROR, {
            code: 'ROOM_CLOSED',
            message: 'Bàn chơi đã đóng.',
          });
          this.subscriptions.delete(socketId);
        }
      }
      return;
    }

    for (const sub of this.subscriptions.values()) {
      if (sub.roomCode !== normalizedCode) {
        continue;
      }
      const stillSeated =
        sub.playerId && room.players.some((p) => p.id === sub.playerId)
          ? sub.playerId
          : null;
      sub.playerId = stillSeated;
      sub.socket.emit(
        SOCKET_EVENTS.ROOM_STATE_UPDATED,
        toPlayerRoomView(room, stillSeated),
      );
    }
  }
}
