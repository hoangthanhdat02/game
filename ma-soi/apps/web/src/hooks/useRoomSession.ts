'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type CupidActionInput,
  type DayVoteInput,
  type JoinRoomInput,
  type PlayerRoomView,
  type SingleTargetActionInput,
  type StartGameInput,
  type UpdateSettingsInput,
  type WitchActionInput,
} from '@ma-soi/shared';
import { ApiClientError, maSoiApi } from '@/lib/api-client';
import { getSocketServerUrl } from '@/lib/runtime-urls';
import {
  clearRoomSession,
  readRoomSession,
  writeRoomSession,
  writeSavedName,
} from '@/lib/session-storage';

export type SessionState =
  | { status: 'loading' }
  | { status: 'not_found'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; room: PlayerRoomView; isConnected: boolean };

export function useRoomSession(roomCode: string) {
  const code = roomCode.trim().toUpperCase();
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const [token, setToken] = useState<string | null>(() => readRoomSession(code)?.playerToken ?? null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const loadRoom = useCallback(async () => {
    const saved = readRoomSession(code);
    const activeToken = saved?.playerToken ?? tokenRef.current;
    if (activeToken !== tokenRef.current) {
      setToken(activeToken);
      tokenRef.current = activeToken;
    }
    try {
      const { room } = await maSoiApi.getRoom(code, activeToken);
      if (activeToken && room.myPlayerId === null) {
        clearRoomSession(code);
        setToken(null);
        tokenRef.current = null;
      }
      setState((prev) => ({
        status: 'ready',
        room,
        isConnected: prev.status === 'ready' ? prev.isConnected : false,
      }));
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.status === 404) {
        setState({ status: 'not_found', message: err.message });
      } else {
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Không thể kết nối phòng chơi.',
        });
      }
    }
  }, [code]);

  useEffect(() => {
    void loadRoom();
  }, [loadRoom]);

  useEffect(() => {
    const socket = io(getSocketServerUrl(), {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;
    setSocketInstance(socket);

    const onConnect = () => {
      setState((p) => (p.status === 'ready' ? { ...p, isConnected: true } : p));
      socket.emit(SOCKET_EVENTS.JOIN_ROOM_CHANNEL, {
        roomCode: code,
        playerToken: tokenRef.current,
      });
    };
    const onDisconnect = () => {
      setState((p) => (p.status === 'ready' ? { ...p, isConnected: false } : p));
    };
    const onState = (room: PlayerRoomView) => {
      setState({ status: 'ready', room, isConnected: socket.connected });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SOCKET_EVENTS.ROOM_STATE_UPDATED, onState);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SOCKET_EVENTS.ROOM_STATE_UPDATED, onState);
      socket.disconnect();
      socketRef.current = null;
      setSocketInstance(null);
    };
  }, [code]);

  const mutate = useCallback(
    async (name: string, fn: (t: string) => Promise<{ room: PlayerRoomView }>) => {
      const t = tokenRef.current;
      if (!t) {
        setActionError('Vui lòng nhập tên vào phòng trước.');
        return false;
      }
      setPendingAction(name);
      setActionError(null);
      try {
        const { room } = await fn(t);
        setState((prev) => ({
          status: 'ready',
          room,
          isConnected: prev.status === 'ready' ? prev.isConnected : false,
        }));
        return true;
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : 'Thao tác thất bại.');
        return false;
      } finally {
        setPendingAction(null);
      }
    },
    [],
  );

  const joinRoom = useCallback(
    async (input: JoinRoomInput) => {
      setPendingAction('join');
      setActionError(null);
      try {
        const res = await maSoiApi.joinRoom(code, input);
        writeRoomSession({
          roomCode: res.roomCode,
          playerId: res.playerId,
          playerToken: res.playerToken,
        });
        writeSavedName(input.playerName);
        setToken(res.playerToken);
        tokenRef.current = res.playerToken;
        setState((prev) => ({
          status: 'ready',
          room: res.room,
          isConnected: prev.status === 'ready' ? prev.isConnected : false,
        }));
        if (socketRef.current?.connected) {
          socketRef.current.emit(SOCKET_EVENTS.JOIN_ROOM_CHANNEL, {
            roomCode: code,
            playerToken: res.playerToken,
          });
        }
        return true;
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : 'Không vào được phòng.');
        return false;
      } finally {
        setPendingAction(null);
      }
    },
    [code],
  );

  const leaveRoom = useCallback(async () => {
    const t = tokenRef.current;
    if (!t) return true;
    setPendingAction('leave');
    try {
      await maSoiApi.leaveRoom(code, t);
      clearRoomSession(code);
      setToken(null);
      tokenRef.current = null;
      return true;
    } catch {
      return false;
    } finally {
      setPendingAction(null);
    }
  }, [code]);

  return {
    state,
    socket: socketInstance,
    actionError,
    pendingAction,
    clearError: () => setActionError(null),
    retry: () => {
      setState({ status: 'loading' });
      void loadRoom();
    },
    joinRoom,
    leaveRoom,
    updateSettings: (input: UpdateSettingsInput) =>
      mutate('settings', (t) => maSoiApi.updateSettings(code, t, input)),
    kickPlayer: (targetPlayerId: string) =>
      mutate('kick', (t) => maSoiApi.kickPlayer(code, t, { targetPlayerId })),
    toggleVoiceMute: (targetPlayerId: string, muted: boolean) =>
      mutate('voiceMute', (t) => maSoiApi.toggleVoiceMute(code, t, { targetPlayerId, muted })),
    startGame: (input: StartGameInput = {}) =>
      mutate('start', (t) => maSoiApi.startGame(code, t, input)),
    markReady: () => mutate('ready', (t) => maSoiApi.markReady(code, t)),
    forceNight: () => mutate('forceNight', (t) => maSoiApi.forceNight(code, t)),
    skipNightStep: () => mutate('skipNight', (t) => maSoiApi.skipNightStep(code, t)),
    cupidAction: (input: CupidActionInput) =>
      mutate('cupid', (t) => maSoiApi.cupidAction(code, t, input)),
    guardAction: (input: SingleTargetActionInput) =>
      mutate('guard', (t) => maSoiApi.guardAction(code, t, input)),
    wolfAction: (input: SingleTargetActionInput) =>
      mutate('wolf', (t) => maSoiApi.wolfAction(code, t, input)),
    whiteWolfAction: (input: SingleTargetActionInput) =>
      mutate('whiteWolf', (t) => maSoiApi.whiteWolfAction(code, t, input)),
    piperAction: (input: SingleTargetActionInput) =>
      mutate('piper', (t) => maSoiApi.piperAction(code, t, input)),
    seerAction: (input: SingleTargetActionInput) =>
      mutate('seer', (t) => maSoiApi.seerAction(code, t, input)),
    witchAction: (input: WitchActionInput) =>
      mutate('witch', (t) => maSoiApi.witchAction(code, t, input)),
    hunterShot: (input: SingleTargetActionInput) =>
      mutate('hunter', (t) => maSoiApi.hunterShot(code, t, input)),
    beginDiscuss: () => mutate('discuss', (t) => maSoiApi.beginDiscuss(code, t)),
    openMayorVote: () => mutate('openMayorVote', (t) => maSoiApi.openMayorVote(code, t)),
    castMayorVote: (input: DayVoteInput) =>
      mutate('mayorVote', (t) => maSoiApi.castMayorVote(code, t, input)),
    finalizeMayorVote: () =>
      mutate('finalizeMayorVote', (t) => maSoiApi.finalizeMayorVote(code, t)),
    openVote: () => mutate('openVote', (t) => maSoiApi.openVote(code, t)),
    castVote: (input: DayVoteInput) => mutate('vote', (t) => maSoiApi.castVote(code, t, input)),
    finalizeVote: () => mutate('finalizeVote', (t) => maSoiApi.finalizeVote(code, t)),
    nextNight: () => mutate('nextNight', (t) => maSoiApi.nextNight(code, t)),
    reset: () => mutate('reset', (t) => maSoiApi.reset(code, t)),
  };
}
