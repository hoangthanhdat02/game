import type { CafeAvatarId, CafeDrinkId } from '@cafe-spy/shared';

export interface StoredRoomPlayerSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

export interface StoredPlayerPreferences {
  name: string;
  avatarId: CafeAvatarId;
  drinkId: CafeDrinkId;
}

const SESSION_PREFIX = 'cafe_spy_room_v1_';
const PREFS_KEY = 'cafe_spy_prefs_v1';

function getRoomStorageKey(roomCode: string): string {
  return `${SESSION_PREFIX}${roomCode.toUpperCase()}`;
}

function getPrefsStorageKey(): string {
  return PREFS_KEY;
}

export function readRoomSession(roomCode: string): StoredRoomPlayerSession | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(getRoomStorageKey(roomCode));
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'playerId' in parsed &&
      'playerToken' in parsed &&
      typeof (parsed as { playerId: unknown }).playerId === 'string' &&
      typeof (parsed as { playerToken: unknown }).playerToken === 'string'
    ) {
      return {
        roomCode: roomCode.toUpperCase(),
        playerId: (parsed as { playerId: string }).playerId,
        playerToken: (parsed as { playerToken: string }).playerToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeRoomSession(session: StoredRoomPlayerSession): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(
      getRoomStorageKey(session.roomCode),
      JSON.stringify({
        roomCode: session.roomCode.toUpperCase(),
        playerId: session.playerId,
        playerToken: session.playerToken,
      }),
    );
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function clearRoomSession(roomCode: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(getRoomStorageKey(roomCode));
  } catch {
    // Ignore storage errors
  }
}

export function readPlayerPreferences(): StoredPlayerPreferences | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(getPrefsStorageKey());
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as { name?: unknown }).name === 'string' &&
      typeof (parsed as { avatarId?: unknown }).avatarId === 'string' &&
      typeof (parsed as { drinkId?: unknown }).drinkId === 'string'
    ) {
      return parsed as StoredPlayerPreferences;
    }
    return null;
  } catch {
    return null;
  }
}

export function writePlayerPreferences(prefs: StoredPlayerPreferences): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(getPrefsStorageKey(), JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
