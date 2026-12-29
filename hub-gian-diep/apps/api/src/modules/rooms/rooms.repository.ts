import { Injectable } from '@nestjs/common';
import { getEnv } from '../../config/env';
import type { RoomRecord } from './rooms.types';

export const ROOMS_REPOSITORY = Symbol('ROOMS_REPOSITORY');

export interface IRoomsRepository {
  findByCode(roomCode: string): RoomRecord | null;
  save(room: RoomRecord): void;
  delete(roomCode: string): void;
  hasCode(roomCode: string): boolean;
  pruneExpired(now?: number): number;
}

@Injectable()
export class InMemoryRoomsRepository implements IRoomsRepository {
  private readonly rooms = new Map<string, RoomRecord>();

  findByCode(roomCode: string): RoomRecord | null {
    this.pruneExpired();
    const normalized = roomCode.trim().toUpperCase();
    return this.rooms.get(normalized) ?? null;
  }

  save(room: RoomRecord): void {
    room.updatedAt = Date.now();
    this.rooms.set(room.roomCode, room);
  }

  delete(roomCode: string): void {
    this.rooms.delete(roomCode.trim().toUpperCase());
  }

  hasCode(roomCode: string): boolean {
    return this.rooms.has(roomCode.trim().toUpperCase());
  }

  pruneExpired(now: number = Date.now()): number {
    const ttl = getEnv().ROOM_TTL_MS;
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.updatedAt > ttl) {
        this.rooms.delete(code);
        removed += 1;
      }
    }
    return removed;
  }
}
