import type {
  ApiErrorEnvelope,
  CastVoteInput,
  CompleteTurnInput,
  CreateOrJoinRoomResponse,
  CreateRoomInput,
  JoinRoomInput,
  KickPlayerInput,
  MrWhiteGuessInput,
  PlayerRoomView,
  StartGameInput,
  ToggleVoiceMuteInput,
  UpdateProfileInput,
  UpdateRoomSettingsInput,
} from '@cafe-spy/shared';
import { getApiBaseUrl } from './runtime-urls';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<TResponse>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<TResponse> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errEnv = payload as Partial<ApiErrorEnvelope> | null;
    const code = errEnv?.error?.code ?? 'HTTP_ERROR';
    const message =
      errEnv?.error?.message ?? 'Không thể kết nối tới máy chủ bàn cà phê. Vui lòng thử lại.';
    throw new ApiClientError(response.status, code, message);
  }

  return payload as TResponse;
}

export const roomApiClient = {
  createRoom(input: CreateRoomInput): Promise<CreateOrJoinRoomResponse> {
    return requestJson<CreateOrJoinRoomResponse>('/v1/rooms', {
      method: 'POST',
      body: input,
    });
  },

  getRoom(roomCode: string, token?: string | null): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(`/v1/rooms/${encodeURIComponent(roomCode)}`, {
      method: 'GET',
      token,
    });
  },

  joinRoom(roomCode: string, input: JoinRoomInput): Promise<CreateOrJoinRoomResponse> {
    return requestJson<CreateOrJoinRoomResponse>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/join`,
      {
        method: 'POST',
        body: input,
      },
    );
  },

  updateProfile(
    roomCode: string,
    token: string,
    input: UpdateProfileInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/profile`,
      {
        method: 'PATCH',
        token,
        body: input,
      },
    );
  },

  updateSettings(
    roomCode: string,
    token: string,
    input: UpdateRoomSettingsInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/settings`,
      {
        method: 'PATCH',
        token,
        body: input,
      },
    );
  },

  kickPlayer(
    roomCode: string,
    token: string,
    input: KickPlayerInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/kick`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  toggleVoiceMute(
    roomCode: string,
    token: string,
    input: ToggleVoiceMuteInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/voice/mute`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  leaveRoom(roomCode: string, token: string): Promise<void> {
    return requestJson<void>(`/v1/rooms/${encodeURIComponent(roomCode)}/leave`, {
      method: 'DELETE',
      token,
    });
  },

  startGame(
    roomCode: string,
    token: string,
    input: StartGameInput = {},
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/start`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  markReady(roomCode: string, token: string): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/ready`,
      {
        method: 'POST',
        token,
      },
    );
  },

  forceBeginSpeaking(roomCode: string, token: string): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/begin-speaking`,
      {
        method: 'POST',
        token,
      },
    );
  },

  completeTurn(
    roomCode: string,
    token: string,
    input: CompleteTurnInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/turn`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  castVote(
    roomCode: string,
    token: string,
    input: CastVoteInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/vote`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  forceFinalizeVotes(roomCode: string, token: string): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/finalize-votes`,
      {
        method: 'POST',
        token,
      },
    );
  },

  submitMrWhiteGuess(
    roomCode: string,
    token: string,
    input: MrWhiteGuessInput,
  ): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/mr-white-guess`,
      {
        method: 'POST',
        token,
        body: input,
      },
    );
  },

  resetToLobby(roomCode: string, token: string): Promise<{ room: PlayerRoomView }> {
    return requestJson<{ room: PlayerRoomView }>(
      `/v1/rooms/${encodeURIComponent(roomCode)}/reset`,
      {
        method: 'POST',
        token,
      },
    );
  },
};
