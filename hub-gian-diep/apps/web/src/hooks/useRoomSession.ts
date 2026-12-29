'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type CastVoteInput,
  type CompleteTurnInput,
  type JoinRoomInput,
  type KickPlayerInput,
  type MrWhiteGuessInput,
  type PlayerRoomView,
  type StartGameInput,
  type UpdateProfileInput,
  type UpdateRoomSettingsInput,
} from '@cafe-spy/shared';
import { ApiClientError, roomApiClient } from '@/lib/api-client';
import { getSocketServerUrl } from '@/lib/runtime-urls';
import {
  clearRoomSession,
  readRoomSession,
  writePlayerPreferences,
  writeRoomSession,
} from '@/lib/session-storage';

export type RoomSessionState =
  | { status: 'loading' }
  | { status: 'not_found'; message: string }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      room: PlayerRoomView;
      isSocketConnected: boolean;
    };

export interface UseRoomSessionResult {
  state: RoomSessionState;
  socket: Socket | null;
  actionError: string | null;
  pendingAction: string | null;
  clearActionError: () => void;
  retryLoad: () => Promise<void>;
  joinTable: (input: JoinRoomInput) => Promise<boolean>;
  updateProfile: (input: UpdateProfileInput) => Promise<boolean>;
  updateSettings: (input: UpdateRoomSettingsInput) => Promise<boolean>;
  kickPlayer: (input: KickPlayerInput) => Promise<boolean>;
  toggleVoiceMute: (targetPlayerId: string, muted: boolean) => Promise<boolean>;
  leaveTable: () => Promise<boolean>;
  startGame: (input?: StartGameInput) => Promise<{ ok: boolean; errorCode?: string }>;
  markReady: () => Promise<boolean>;
  forceBeginSpeaking: () => Promise<boolean>;
  completeTurn: (input: CompleteTurnInput) => Promise<boolean>;
  castVote: (input: CastVoteInput) => Promise<boolean>;
  forceFinalizeVotes: () => Promise<boolean>;
  submitMrWhiteGuess: (input: MrWhiteGuessInput) => Promise<boolean>;
  resetToLobby: () => Promise<boolean>;
}

export function useRoomSession(roomCode: string): UseRoomSessionResult {
  const normalizedCode = roomCode.trim().toUpperCase();
  const [state, setState] = useState<RoomSessionState>({ status: 'loading' });
  const [playerToken, setPlayerToken] = useState<string | null>(() => {
    const saved = readRoomSession(normalizedCode);
    return saved?.playerToken ?? null;
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);
  const tokenRef = useRef<string | null>(playerToken);
  tokenRef.current = playerToken;

  const fetchInitialRoom = useCallback(async () => {
    const stored = readRoomSession(normalizedCode);
    const activeToken = stored?.playerToken ?? tokenRef.current;
    if (activeToken !== tokenRef.current) {
      setPlayerToken(activeToken);
      tokenRef.current = activeToken;
    }

    try {
      const { room } = await roomApiClient.getRoom(normalizedCode, activeToken);
      if (activeToken && room.myPlayerId === null) {
        clearRoomSession(normalizedCode);
        setPlayerToken(null);
        tokenRef.current = null;
      }
      setState((prev) => ({
        status: 'ready',
        room,
        isSocketConnected: prev.status === 'ready' ? prev.isSocketConnected : false,
      }));
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.status === 404) {
        setState({ status: 'not_found', message: err.message });
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu bàn cà phê. Vui lòng kiểm tra kết nối mạng.';
      setState({ status: 'error', message });
    }
  }, [normalizedCode]);

  useEffect(() => {
    void fetchInitialRoom();
  }, [fetchInitialRoom]);

  useEffect(() => {
    const socket = io(getSocketServerUrl(), {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;
    setSocketInstance(socket);

    const handleConnect = (): void => {
      setState((prev) =>
        prev.status === 'ready' ? { ...prev, isSocketConnected: true } : prev,
      );
      socket.emit(SOCKET_EVENTS.JOIN_ROOM_CHANNEL, {
        roomCode: normalizedCode,
        playerToken: tokenRef.current,
      });
    };

    const handleDisconnect = (): void => {
      setState((prev) =>
        prev.status === 'ready' ? { ...prev, isSocketConnected: false } : prev,
      );
    };

    const handleRoomState = (nextRoom: PlayerRoomView): void => {
      setState({
        status: 'ready',
        room: nextRoom,
        isSocketConnected: socket.connected,
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on(SOCKET_EVENTS.ROOM_STATE_UPDATED, handleRoomState);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off(SOCKET_EVENTS.ROOM_STATE_UPDATED, handleRoomState);
      socket.disconnect();
      socketRef.current = null;
      setSocketInstance(null);
    };
  }, [normalizedCode]);

  // Fallback polling only when WebSocket is disconnected (e.g. strict cafe guest Wi-Fi)
  const isReadyButOffline =
    state.status === 'ready' && !state.isSocketConnected;

  useEffect(() => {
    if (!isReadyButOffline) {
      return;
    }
    const timer = window.setInterval(() => {
      void roomApiClient
        .getRoom(normalizedCode, tokenRef.current)
        .then(({ room }) => {
          setState((prev) => ({
            status: 'ready',
            room,
            isSocketConnected: prev.status === 'ready' ? prev.isSocketConnected : false,
          }));
        })
        .catch(() => {
          // Keep existing UI during transient network hiccups
        });
    }, 2500);

    return () => window.clearInterval(timer);
  }, [isReadyButOffline, normalizedCode]);

  const runMutation = useCallback(
    async (
      actionName: string,
      fn: (token: string) => Promise<{ room: PlayerRoomView }>,
    ): Promise<{ ok: boolean; errorCode?: string }> => {
      const currentToken = tokenRef.current;
      if (!currentToken) {
        setActionError('Bạn cần chọn ghế ngồi vào bàn trước khi thực hiện thao tác này.');
        return { ok: false, errorCode: 'MISSING_PLAYER_TOKEN' };
      }

      setPendingAction(actionName);
      setActionError(null);
      try {
        const { room } = await fn(currentToken);
        setState((prev) => ({
          status: 'ready',
          room,
          isSocketConnected: prev.status === 'ready' ? prev.isSocketConnected : false,
        }));
        return { ok: true };
      } catch (err: unknown) {
        const code = err instanceof ApiClientError ? err.code : 'UNKNOWN_ERROR';
        const message =
          err instanceof Error ? err.message : 'Thao tác chưa thực hiện được, thử lại nhé!';
        setActionError(message);
        return { ok: false, errorCode: code };
      } finally {
        setPendingAction(null);
      }
    },
    [],
  );

  const joinTable = useCallback(
    async (input: JoinRoomInput): Promise<boolean> => {
      setPendingAction('join');
      setActionError(null);
      try {
        const res = await roomApiClient.joinRoom(normalizedCode, input);
        writeRoomSession({
          roomCode: res.roomCode,
          playerId: res.playerId,
          playerToken: res.playerToken,
        });
        writePlayerPreferences({
          name: input.playerName,
          avatarId: input.avatarId,
          drinkId: input.drinkId,
        });
        setPlayerToken(res.playerToken);
        tokenRef.current = res.playerToken;

        setState((prev) => ({
          status: 'ready',
          room: res.room,
          isSocketConnected: prev.status === 'ready' ? prev.isSocketConnected : false,
        }));

        if (socketRef.current?.connected) {
          socketRef.current.emit(SOCKET_EVENTS.JOIN_ROOM_CHANNEL, {
            roomCode: normalizedCode,
            playerToken: res.playerToken,
          });
        }
        return true;
      } catch (err: unknown) {
        setActionError(
          err instanceof Error ? err.message : 'Không thể ngồi vào bàn, vui lòng thử lại.',
        );
        return false;
      } finally {
        setPendingAction(null);
      }
    },
    [normalizedCode],
  );

  const leaveTable = useCallback(async (): Promise<boolean> => {
    const currentToken = tokenRef.current;
    if (!currentToken) {
      return true;
    }
    setPendingAction('leave');
    setActionError(null);
    try {
      await roomApiClient.leaveRoom(normalizedCode, currentToken);
      clearRoomSession(normalizedCode);
      setPlayerToken(null);
      tokenRef.current = null;
      return true;
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Không thể rời bàn lúc này.');
      return false;
    } finally {
      setPendingAction(null);
    }
  }, [normalizedCode]);

  return {
    state,
    socket: socketInstance,
    actionError,
    pendingAction,
    clearActionError: () => setActionError(null),
    retryLoad: async () => {
      setState({ status: 'loading' });
      await fetchInitialRoom();
    },
    joinTable,
    updateProfile: async (input) =>
      (await runMutation('profile', (t) => roomApiClient.updateProfile(normalizedCode, t, input)))
        .ok,
    updateSettings: async (input) =>
      (await runMutation('settings', (t) => roomApiClient.updateSettings(normalizedCode, t, input)))
        .ok,
    kickPlayer: async (input) =>
      (await runMutation('kick', (t) => roomApiClient.kickPlayer(normalizedCode, t, input))).ok,
    toggleVoiceMute: async (targetPlayerId, muted) =>
      (
        await runMutation('voiceMute', (t) =>
          roomApiClient.toggleVoiceMute(normalizedCode, t, { targetPlayerId, muted }),
        )
      ).ok,
    leaveTable,
    startGame: (input = {}) =>
      runMutation('start', (t) => roomApiClient.startGame(normalizedCode, t, input)),
    markReady: async () =>
      (await runMutation('ready', (t) => roomApiClient.markReady(normalizedCode, t))).ok,
    forceBeginSpeaking: async () =>
      (
        await runMutation('beginSpeaking', (t) =>
          roomApiClient.forceBeginSpeaking(normalizedCode, t),
        )
      ).ok,
    completeTurn: async (input) =>
      (await runMutation('turn', (t) => roomApiClient.completeTurn(normalizedCode, t, input))).ok,
    castVote: async (input) =>
      (await runMutation('vote', (t) => roomApiClient.castVote(normalizedCode, t, input))).ok,
    forceFinalizeVotes: async () =>
      (
        await runMutation('finalizeVotes', (t) =>
          roomApiClient.forceFinalizeVotes(normalizedCode, t),
        )
      ).ok,
    submitMrWhiteGuess: async (input) =>
      (
        await runMutation('mrWhiteGuess', (t) =>
          roomApiClient.submitMrWhiteGuess(normalizedCode, t, input),
        )
      ).ok,
    resetToLobby: async () =>
      (await runMutation('reset', (t) => roomApiClient.resetToLobby(normalizedCode, t))).ok,
  };
}
