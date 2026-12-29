import type {
  ApiErrorEnvelope,
  CreateOrJoinRoomResponse,
  CreateRoomInput,
  CupidActionInput,
  DayVoteInput,
  JoinRoomInput,
  KickPlayerInput,
  PlayerRoomView,
  SingleTargetActionInput,
  StartGameInput,
  ToggleVoiceMuteInput,
  UpdateSettingsInput,
  WitchActionInput,
} from '@ma-soi/shared';
import { getApiBaseUrl } from './runtime-urls';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function requestJson<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; token?: string | null; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  if (res.status === 204) return undefined as T;
  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const env = payload as Partial<ApiErrorEnvelope> | null;
    throw new ApiClientError(
      res.status,
      env?.error?.code ?? 'HTTP_ERROR',
      env?.error?.message ?? 'Không thể kết nối tới máy chủ Ma Sói.',
    );
  }
  return payload as T;
}

export const maSoiApi = {
  createRoom: (input: CreateRoomInput) =>
    requestJson<CreateOrJoinRoomResponse>('/v1/rooms', { method: 'POST', body: input }),
  getRoom: (code: string, token?: string | null) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}`, { token }),
  joinRoom: (code: string, input: JoinRoomInput) =>
    requestJson<CreateOrJoinRoomResponse>(`/v1/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      body: input,
    }),
  updateSettings: (code: string, token: string, input: UpdateSettingsInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/settings`, {
      method: 'PATCH',
      token,
      body: input,
    }),
  kickPlayer: (code: string, token: string, input: KickPlayerInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/kick`, {
      method: 'POST',
      token,
      body: input,
    }),
  toggleVoiceMute: (code: string, token: string, input: ToggleVoiceMuteInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/voice/mute`, {
      method: 'POST',
      token,
      body: input,
    }),
  leaveRoom: (code: string, token: string) =>
    requestJson<void>(`/v1/rooms/${encodeURIComponent(code)}/leave`, { method: 'DELETE', token }),
  startGame: (code: string, token: string, input: StartGameInput = {}) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/start`, {
      method: 'POST',
      token,
      body: input,
    }),
  markReady: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/ready`, {
      method: 'POST',
      token,
    }),
  forceNight: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/force-night`, {
      method: 'POST',
      token,
    }),
  skipNightStep: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/skip-night-step`, {
      method: 'POST',
      token,
    }),
  cupidAction: (code: string, token: string, input: CupidActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/cupid`, {
      method: 'POST',
      token,
      body: input,
    }),
  guardAction: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/guard`, {
      method: 'POST',
      token,
      body: input,
    }),
  wolfAction: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/werewolf`, {
      method: 'POST',
      token,
      body: input,
    }),
  whiteWolfAction: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/white-wolf`, {
      method: 'POST',
      token,
      body: input,
    }),
  piperAction: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/piper`, {
      method: 'POST',
      token,
      body: input,
    }),
  seerAction: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/seer`, {
      method: 'POST',
      token,
      body: input,
    }),
  witchAction: (code: string, token: string, input: WitchActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/witch`, {
      method: 'POST',
      token,
      body: input,
    }),
  hunterShot: (code: string, token: string, input: SingleTargetActionInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/action/hunter`, {
      method: 'POST',
      token,
      body: input,
    }),
  beginDiscuss: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/discuss`, {
      method: 'POST',
      token,
    }),
  openMayorVote: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/open-mayor-vote`, {
      method: 'POST',
      token,
    }),
  castMayorVote: (code: string, token: string, input: DayVoteInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/mayor-vote`, {
      method: 'POST',
      token,
      body: input,
    }),
  finalizeMayorVote: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/finalize-mayor-vote`, {
      method: 'POST',
      token,
    }),
  openVote: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/open-vote`, {
      method: 'POST',
      token,
    }),
  castVote: (code: string, token: string, input: DayVoteInput) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/vote`, {
      method: 'POST',
      token,
      body: input,
    }),
  finalizeVote: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/finalize-vote`, {
      method: 'POST',
      token,
    }),
  nextNight: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/day/next-night`, {
      method: 'POST',
      token,
    }),
  reset: (code: string, token: string) =>
    requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(code)}/reset`, {
      method: 'POST',
      token,
    }),
};
