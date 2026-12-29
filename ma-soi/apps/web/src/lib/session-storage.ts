export interface StoredSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

const SESSION_PREFIX = 'ma_soi_session_v1_';
const NAME_KEY = 'ma_soi_name_v1';

export function readRoomSession(roomCode: string): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(
      `${SESSION_PREFIX}${roomCode.toUpperCase()}`,
    );
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as { playerId?: unknown }).playerId === 'string' &&
      typeof (parsed as { playerToken?: unknown }).playerToken === 'string'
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

export function writeRoomSession(session: StoredSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${SESSION_PREFIX}${session.roomCode.toUpperCase()}`,
      JSON.stringify(session),
    );
  } catch {
    // Ignore private mode storage limits
  }
}

export function clearRoomSession(roomCode: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(
      `${SESSION_PREFIX}${roomCode.toUpperCase()}`,
    );
  } catch {
    // Ignore
  }
}

export function readSavedName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function writeSavedName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NAME_KEY, name);
  } catch {
    // Ignore
  }
}
