'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { SOCKET_EVENTS, type VoicePermissionView } from '@ma-soi/shared';

interface IncomingVoiceAudio {
  roomCode: string;
  fromPlayerId: string;
  sampleRate: number;
  pcm: ArrayBuffer | Uint8Array;
}

interface IncomingMuteState {
  roomCode: string;
  playerId: string;
  isSelfMuted: boolean;
}

export type MicStatus = 'idle' | 'requesting' | 'ready' | 'error';

const TARGET_SAMPLE_RATE = 12000;
const VAD_RMS_THRESHOLD = 0.008;
const VAD_HANGOVER_MS = 420;

function downsampleToInt16(input: Float32Array, inputRate: number, outputRate: number): Int16Array {
  if (outputRate >= inputRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i] ?? 0));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = inputRate / outputRate;
  const outLength = Math.floor(input.length / ratio);
  const out = new Int16Array(outLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outLength) {
    const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i += 1) {
      accum += input[i] ?? 0;
      count += 1;
    }
    const sample = count > 0 ? Math.max(-1, Math.min(1, accum / count)) : 0;
    out[offsetResult] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return out;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

export interface UseVoiceChatResult {
  micStatus: MicStatus;
  micError: string | null;
  isSelfMuted: boolean;
  isDeafened: boolean;
  isLocalSpeaking: boolean;
  speakingPeerIds: string[];
  peerSelfMuted: Record<string, boolean>;
  connectedPeerIds: string[];
  enableMic: () => Promise<void>;
  toggleSelfMute: () => void;
  toggleDeafen: () => void;
}

export function useVoiceChat(params: {
  socket: Socket | null;
  isSocketConnected?: boolean;
  roomCode: string;
  myPlayerId: string | null;
  myVoice: VoicePermissionView | null;
  peerIds: string[];
}): UseVoiceChatResult {
  const { socket, isSocketConnected = true, roomCode, myPlayerId, myVoice, peerIds } = params;
  const enabled = Boolean(myVoice?.enabled && myPlayerId);
  const canSpeak = Boolean(myVoice?.canSpeak);
  const audibleKey = useMemo(
    () => (myVoice?.audiblePlayerIds ?? []).slice().sort().join(','),
    [myVoice?.audiblePlayerIds],
  );

  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [isSelfMuted, setIsSelfMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
  const [speakingPeerIds, setSpeakingPeerIds] = useState<string[]>([]);
  const [peerSelfMuted, setPeerSelfMuted] = useState<Record<string, boolean>>({});

  // Single unified AudioContext for BOTH capture and playback (avoids iOS Safari dual-context suspension!)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const zeroGainRef = useRef<GainNode | null>(null);
  const peerNextTimeRef = useRef<Map<string, number>>(new Map());
  const peerLastSpokeRef = useRef<Map<string, number>>(new Map());
  const lastVoiceActiveAtRef = useRef<number>(0);

  const enabledRef = useRef(enabled);
  const canSpeakRef = useRef(canSpeak);
  const isSelfMutedRef = useRef(isSelfMuted);
  const isDeafenedRef = useRef(isDeafened);
  const isSocketConnectedRef = useRef(isSocketConnected);
  const socketRef = useRef(socket);
  const audibleSetRef = useRef<Set<string>>(new Set());

  enabledRef.current = enabled;
  canSpeakRef.current = canSpeak;
  isSelfMutedRef.current = isSelfMuted;
  isDeafenedRef.current = isDeafened;
  isSocketConnectedRef.current = isSocketConnected;
  socketRef.current = socket;

  const audibleSet = useMemo(() => {
    const s = new Set<string>();
    if (audibleKey) {
      for (const id of audibleKey.split(',')) {
        if (id) s.add(id);
      }
    }
    return s;
  }, [audibleKey]);
  audibleSetRef.current = audibleSet;

  const connectedPeerIds = useMemo(() => {
    if (!enabled || !isSocketConnected || !myPlayerId) return [];
    return peerIds.filter((id) => id !== myPlayerId);
  }, [enabled, isSocketConnected, myPlayerId, peerIds]);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new Ctor();
    }
    if (audioCtxRef.current.state !== 'running') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const stopLocalMic = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    if (zeroGainRef.current) {
      zeroGainRef.current.disconnect();
      zeroGainRef.current = null;
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
    setMicStatus('idle');
    setIsLocalSpeaking(false);
  }, []);

  // Unlock & keep the unified AudioContext running on user gestures and app resume
  useEffect(() => {
    if (!enabled) return;
    const unlock = () => {
      ensureAudioContext();
    };
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        ensureAudioContext();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [enabled, ensureAudioContext]);

  // Periodically clear stale speaking indicators
  useEffect(() => {
    if (!enabled) {
      setSpeakingPeerIds([]);
      return;
    }
    const timer = window.setInterval(() => {
      const now = Date.now();
      const active: string[] = [];
      for (const [id, ts] of peerLastSpokeRef.current.entries()) {
        if (now - ts < 650) {
          active.push(id);
        } else {
          peerLastSpokeRef.current.delete(id);
        }
      }
      setSpeakingPeerIds((prev) =>
        prev.length === active.length && prev.every((id, i) => id === active[i]) ? prev : active,
      );
    }, 250);
    return () => window.clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      stopLocalMic();
      peerNextTimeRef.current.clear();
      peerLastSpokeRef.current.clear();
    }
  }, [enabled, stopLocalMic]);

  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const allow = enabled && canSpeak && !isSelfMuted;
    for (const track of stream.getAudioTracks()) {
      track.enabled = allow;
    }
    if (!allow) {
      setIsLocalSpeaking(false);
    }
  }, [enabled, canSpeak, isSelfMuted]);

  const enableMic = useCallback(async () => {
    const ctx = ensureAudioContext();

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('error');
      setMicError('Trình duyệt không hỗ trợ micro (cần mở qua HTTPS hoặc localhost).');
      return;
    }

    if (!ctx) {
      setMicStatus('error');
      setMicError('Trình duyệt không hỗ trợ Web Audio.');
      return;
    }

    setMicStatus('requesting');
    setMicError(null);
    try {
      stopLocalMic();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      localStreamRef.current = stream;

      if (ctx.state !== 'running') {
        await ctx.resume().catch(() => {});
      }

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const zeroGain = ctx.createGain();
      zeroGain.gain.value = 0;

      source.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(ctx.destination);

      sourceNodeRef.current = source;
      processorRef.current = processor;
      zeroGainRef.current = zeroGain;

      processor.onaudioprocess = (event) => {
        const allow =
          enabledRef.current &&
          canSpeakRef.current &&
          !isSelfMutedRef.current &&
          isSocketConnectedRef.current;
        const activeSocket = socketRef.current;
        if (!allow || !activeSocket?.connected) {
          setIsLocalSpeaking(false);
          return;
        }

        const input = event.inputBuffer.getChannelData(0);
        let sumSq = 0;
        for (let i = 0; i < input.length; i += 1) {
          const v = input[i] ?? 0;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / input.length);
        const now = Date.now();
        if (rms >= VAD_RMS_THRESHOLD) {
          lastVoiceActiveAtRef.current = now;
        }
        const speaking = now - lastVoiceActiveAtRef.current <= VAD_HANGOVER_MS;
        setIsLocalSpeaking(speaking);
        if (!speaking) return;

        const pcm = downsampleToInt16(input, ctx.sampleRate, TARGET_SAMPLE_RATE);
        activeSocket.volatile.emit(SOCKET_EVENTS.VOICE_AUDIO, {
          roomCode,
          sampleRate: TARGET_SAMPLE_RATE,
          pcm: pcm.buffer,
        });
      };

      for (const track of stream.getAudioTracks()) {
        track.enabled = enabledRef.current && canSpeakRef.current && !isSelfMutedRef.current;
      }
      setMicStatus('ready');
    } catch (err: unknown) {
      setMicStatus('error');
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setMicError(
          'Bạn đã chặn quyền micro. Hãy mở cài đặt trình duyệt và cho phép micro rồi thử lại.',
        );
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setMicError('Không tìm thấy micro trên thiết bị này.');
      } else {
        setMicError('Không thể bật micro lúc này. Hãy thử lại.');
      }
    }
  }, [ensureAudioContext, roomCode, stopLocalMic]);

  const toggleSelfMute = useCallback(() => {
    ensureAudioContext();
    setIsSelfMuted((prev) => {
      const next = !prev;
      if (socketRef.current?.connected) {
        socketRef.current.emit(SOCKET_EVENTS.VOICE_MUTE_STATE, {
          roomCode,
          isSelfMuted: next,
        });
      }
      return next;
    });
  }, [ensureAudioContext, roomCode]);

  const toggleDeafen = useCallback(() => {
    ensureAudioContext();
    setIsDeafened((prev) => !prev);
  }, [ensureAudioContext]);

  useEffect(() => {
    if (!socket || !myPlayerId) return;

    const onVoiceAudio = (payload: IncomingVoiceAudio) => {
      if (
        !enabledRef.current ||
        isDeafenedRef.current ||
        payload.roomCode !== roomCode ||
        payload.fromPlayerId === myPlayerId ||
        !audibleSetRef.current.has(payload.fromPlayerId)
      ) {
        return;
      }

      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state !== 'running') {
        void ctx.resume().catch(() => {});
      }

      let bytes: Uint8Array;
      if (payload.pcm instanceof ArrayBuffer) {
        bytes = new Uint8Array(payload.pcm);
      } else if (ArrayBuffer.isView(payload.pcm)) {
        bytes = new Uint8Array(payload.pcm.buffer, payload.pcm.byteOffset, payload.pcm.byteLength);
      } else {
        return;
      }
      const sampleCount = Math.floor(bytes.byteLength / 2);
      if (sampleCount < 32) return;

      peerLastSpokeRef.current.set(payload.fromPlayerId, Date.now());

      const rate =
        Number.isFinite(payload.sampleRate) && payload.sampleRate >= 8000 && payload.sampleRate <= 48000
          ? payload.sampleRate
          : TARGET_SAMPLE_RATE;

      const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
      const audioBuffer = ctx.createBuffer(1, sampleCount, rate);
      const channel = audioBuffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        channel[i] = view.getInt16(i * 2, true) / 32768;
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const scheduled = peerNextTimeRef.current.get(payload.fromPlayerId) ?? 0;
      const startAt =
        !Number.isFinite(scheduled) || scheduled < now + 0.015 || scheduled > now + 0.45
          ? now + 0.04
          : scheduled;
      source.start(startAt);
      peerNextTimeRef.current.set(payload.fromPlayerId, startAt + audioBuffer.duration);
    };

    const onMuteState = (payload: IncomingMuteState) => {
      if (payload.roomCode !== roomCode) return;
      setPeerSelfMuted((prev) => ({
        ...prev,
        [payload.playerId]: payload.isSelfMuted,
      }));
    };

    socket.on(SOCKET_EVENTS.VOICE_AUDIO, onVoiceAudio);
    socket.on(SOCKET_EVENTS.VOICE_MUTE_STATE, onMuteState);

    return () => {
      socket.off(SOCKET_EVENTS.VOICE_AUDIO, onVoiceAudio);
      socket.off(SOCKET_EVENTS.VOICE_MUTE_STATE, onMuteState);
    };
  }, [ensureAudioContext, myPlayerId, roomCode, socket]);

  useEffect(() => {
    return () => {
      stopLocalMic();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      peerNextTimeRef.current.clear();
      peerLastSpokeRef.current.clear();
    };
  }, [stopLocalMic]);

  return {
    micStatus,
    micError,
    isSelfMuted,
    isDeafened,
    isLocalSpeaking,
    speakingPeerIds,
    peerSelfMuted,
    connectedPeerIds,
    enableMic,
    toggleSelfMute,
    toggleDeafen,
  };
}
