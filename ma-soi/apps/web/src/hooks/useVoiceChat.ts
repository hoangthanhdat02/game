'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { SOCKET_EVENTS, type VoicePermissionView } from '@ma-soi/shared';

interface IncomingVoiceSignal {
  roomCode: string;
  fromPlayerId: string;
  signalType: 'offer' | 'answer' | 'ice-candidate';
  sdp?: { type: 'offer' | 'answer'; sdp?: string };
  candidate?: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
  };
}

interface IncomingMuteState {
  roomCode: string;
  playerId: string;
  isSelfMuted: boolean;
}

export type MicStatus = 'idle' | 'requesting' | 'ready' | 'error';

function parseIceServers(): RTCIceServer[] {
  const raw = process.env.NEXT_PUBLIC_ICE_SERVERS?.trim();
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as RTCIceServer[];
      }
    } catch {
      const urls = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (urls.length > 0) {
        return [{ urls }];
      }
    }
  }
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ];
}

export interface UseVoiceChatResult {
  micStatus: MicStatus;
  micError: string | null;
  isSelfMuted: boolean;
  isDeafened: boolean;
  isLocalSpeaking: boolean;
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
  const peerKey = useMemo(() => peerIds.slice().sort().join(','), [peerIds]);

  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [isSelfMuted, setIsSelfMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
  const [peerSelfMuted, setPeerSelfMuted] = useState<Record<string, boolean>>({});
  const [connectedPeerIds, setConnectedPeerIds] = useState<string[]>([]);

  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const makingOfferRef = useRef<Map<string, boolean>>(new Map());
  const iceServers = useMemo(() => parseIceServers(), []);

  // Keep live permission flags in refs so WebRTC listeners never tear down on phase/mute changes!
  const enabledRef = useRef(enabled);
  const isDeafenedRef = useRef(isDeafened);
  const audibleSetRef = useRef<Set<string>>(new Set());

  enabledRef.current = enabled;
  isDeafenedRef.current = isDeafened;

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

  const resumeAllRemoteAudio = useCallback(() => {
    for (const [peerId, el] of audioElsRef.current.entries()) {
      const shouldMute = !enabledRef.current || isDeafenedRef.current || !audibleSetRef.current.has(peerId);
      el.muted = shouldMute;
      if (!shouldMute && el.paused && el.srcObject) {
        void el.play().catch(() => {
          // Retry on next user gesture if autoplay is still blocked
        });
      }
    }
  }, []);

  const cleanupPeer = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.onnegotiationneeded = null;
      pc.close();
      pcsRef.current.delete(peerId);
    }
    const el = audioElsRef.current.get(peerId);
    if (el) {
      el.srcObject = null;
      el.remove();
      audioElsRef.current.delete(peerId);
    }
    pendingIceRef.current.delete(peerId);
    makingOfferRef.current.delete(peerId);
    setConnectedPeerIds((prev) => prev.filter((id) => id !== peerId));
  }, []);

  const cleanupAllPeers = useCallback(() => {
    for (const peerId of Array.from(pcsRef.current.keys())) {
      cleanupPeer(peerId);
    }
  }, [cleanupPeer]);

  const stopLocalMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
    setMicStatus('idle');
    setIsLocalSpeaking(false);
  }, []);

  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const allow = enabled && canSpeak && !isSelfMuted;
    for (const track of stream.getAudioTracks()) {
      track.enabled = allow;
    }
  }, [enabled, canSpeak, isSelfMuted]);

  useEffect(() => {
    resumeAllRemoteAudio();
  }, [enabled, isDeafened, audibleKey, resumeAllRemoteAudio]);

  const sendOfferToPeer = useCallback(
    async (peerId: string, pc: RTCPeerConnection) => {
      if (!socket?.connected || pc.signalingState !== 'stable') return;
      try {
        makingOfferRef.current.set(peerId, true);
        const hasAudioTransceiver = pc
          .getTransceivers()
          .some((t) => t.receiver.track.kind === 'audio' || t.sender.track?.kind === 'audio');
        if (!hasAudioTransceiver) {
          pc.addTransceiver('audio', { direction: 'sendrecv' });
        }
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        if (pc.signalingState !== 'stable') return;
        await pc.setLocalDescription(offer);
        socket.emit(SOCKET_EVENTS.VOICE_SIGNAL, {
          roomCode,
          targetPlayerId: peerId,
          signalType: 'offer',
          sdp: { type: 'offer', sdp: offer.sdp },
        });
      } catch {
        // Ignore transient negotiation race; polite peer handles collisions
      } finally {
        makingOfferRef.current.set(peerId, false);
      }
    },
    [roomCode, socket],
  );

  const attachLocalAudioTrack = useCallback((pc: RTCPeerConnection) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) return;

    const audioTransceivers = pc
      .getTransceivers()
      .filter((t) => t.receiver.track.kind === 'audio' || t.sender.track?.kind === 'audio');
    // Always prefer the active matched SDP transceiver (mid !== null) so answerers never attach to an orphaned transceiver!
    const active = audioTransceivers.find((t) => t.mid !== null) ?? audioTransceivers[0];

    if (active) {
      active.direction = 'sendrecv';
      void active.sender.replaceTrack(audioTrack);
    } else {
      pc.addTrack(audioTrack, stream);
    }
  }, []);

  const getOrCreatePeer = useCallback(
    (peerId: string): RTCPeerConnection => {
      const existing = pcsRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers });
      pcsRef.current.set(peerId, pc);

      // Attach local audio immediately only if mic is already ready.
      // Do NOT pre-add an unmatched transceiver on answerers (setRemoteDescription creates the exact matched one!).
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getAudioTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (event) => {
        if (!event.candidate || !socket?.connected) return;
        socket.emit(SOCKET_EVENTS.VOICE_SIGNAL, {
          roomCode,
          targetPlayerId: peerId,
          signalType: 'ice-candidate',
          candidate: {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
          },
        });
      };

      pc.ontrack = (event) => {
        let el = audioElsRef.current.get(peerId);
        if (!el) {
          el = document.createElement('audio');
          el.autoplay = true;
          el.setAttribute('playsinline', 'true');
          el.volume = 1;
          el.style.display = 'none';
          document.body.appendChild(el);
          audioElsRef.current.set(peerId, el);
        }
        const stream = event.streams[0] ?? new MediaStream([event.track]);
        el.srcObject = stream;
        const shouldMute =
          !enabledRef.current || isDeafenedRef.current || !audibleSetRef.current.has(peerId);
        el.muted = shouldMute;
        if (!shouldMute) {
          void el.play().catch(() => {
            // Will retry when user taps any button on mobile
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setConnectedPeerIds((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]));
          resumeAllRemoteAudio();
        } else if (
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed' ||
          pc.connectionState === 'disconnected'
        ) {
          setConnectedPeerIds((prev) => prev.filter((id) => id !== peerId));
        }
      };

      return pc;
    },
    [iceServers, resumeAllRemoteAudio, roomCode, socket],
  );

  const enableMic = useCallback(async () => {
    // Also unlock remote audio playback on mobile using this tap gesture!
    resumeAllRemoteAudio();

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('error');
      setMicError('Trình duyệt không hỗ trợ micro (cần mở qua HTTPS hoặc localhost).');
      return;
    }

    setMicStatus('requesting');
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      localStreamRef.current = stream;
      for (const track of stream.getAudioTracks()) {
        track.enabled = enabledRef.current && canSpeak && !isSelfMuted;
      }
      setMicStatus('ready');

      // Attach track & renegotiate with EVERY peer (both < and > playerId, polite-peer handles glare!)
      for (const [peerId, pc] of pcsRef.current.entries()) {
        attachLocalAudioTrack(pc);
        await sendOfferToPeer(peerId, pc);
      }
      resumeAllRemoteAudio();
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
  }, [attachLocalAudioTrack, canSpeak, isSelfMuted, resumeAllRemoteAudio, sendOfferToPeer]);

  const toggleSelfMute = useCallback(() => {
    resumeAllRemoteAudio();
    setIsSelfMuted((prev) => {
      const next = !prev;
      if (socket?.connected) {
        socket.emit(SOCKET_EVENTS.VOICE_MUTE_STATE, {
          roomCode,
          isSelfMuted: next,
        });
      }
      return next;
    });
  }, [resumeAllRemoteAudio, roomCode, socket]);

  const toggleDeafen = useCallback(() => {
    setIsDeafened((prev) => {
      const next = !prev;
      isDeafenedRef.current = next;
      resumeAllRemoteAudio();
      return next;
    });
  }, [resumeAllRemoteAudio]);

  // Local voice activity indicator
  useEffect(() => {
    if (micStatus !== 'ready' || !localStreamRef.current || !enabled || !canSpeak || isSelfMuted) {
      setIsLocalSpeaking(false);
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(localStreamRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const timer = window.setInterval(() => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i] ?? 0;
        const avg = sum / data.length;
        setIsLocalSpeaking(avg > 20);
      }, 160);

      return () => {
        window.clearInterval(timer);
        if (ctx) void ctx.close().catch(() => {});
      };
    } catch {
      return undefined;
    }
  }, [canSpeak, enabled, isSelfMuted, micStatus]);

  // Connect WebRTC mesh ONLY when socket is actually connected!
  useEffect(() => {
    if (!enabled || !socket || !isSocketConnected || !myPlayerId) {
      if (!enabled) {
        cleanupAllPeers();
        stopLocalMic();
      }
      return;
    }

    const activePeers = peerKey ? peerKey.split(',').filter((id) => id && id !== myPlayerId) : [];
    const activeSet = new Set(activePeers);

    for (const existingPeerId of Array.from(pcsRef.current.keys())) {
      if (!activeSet.has(existingPeerId)) {
        cleanupPeer(existingPeerId);
      }
    }

    for (const peerId of activePeers) {
      const existingPc = pcsRef.current.get(peerId);
      if (!existingPc) {
        const pc = getOrCreatePeer(peerId);
        // Deterministic initial offerer to avoid glare on room join
        if (myPlayerId < peerId) {
          void sendOfferToPeer(peerId, pc);
        }
      } else if (
        myPlayerId < peerId &&
        existingPc.signalingState === 'stable' &&
        (existingPc.connectionState === 'new' ||
          existingPc.connectionState === 'disconnected' ||
          existingPc.connectionState === 'failed')
      ) {
        void sendOfferToPeer(peerId, existingPc);
      }
    }
  }, [
    cleanupAllPeers,
    cleanupPeer,
    enabled,
    getOrCreatePeer,
    isSocketConnected,
    myPlayerId,
    peerKey,
    sendOfferToPeer,
    socket,
    stopLocalMic,
  ]);

  // Stable WebRTC signaling listener (NEVER tears down when audibleSet / isDeafened changes!)
  useEffect(() => {
    if (!socket || !myPlayerId) return;

    const onSignal = async (payload: IncomingVoiceSignal) => {
      if (payload.roomCode !== roomCode || payload.fromPlayerId === myPlayerId) return;
      const pc = getOrCreatePeer(payload.fromPlayerId);
      const polite = myPlayerId > payload.fromPlayerId;

      try {
        if (payload.signalType === 'offer' && payload.sdp) {
          const offerCollision =
            Boolean(makingOfferRef.current.get(payload.fromPlayerId)) ||
            pc.signalingState !== 'stable';
          if (offerCollision && !polite) {
            // Impolite peer ignores colliding offer
            return;
          }
          if (offerCollision && polite) {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          // Ensure our own local mic track is attached when answering!
          attachLocalAudioTrack(pc);

          const pending = pendingIceRef.current.get(payload.fromPlayerId) ?? [];
          pendingIceRef.current.delete(payload.fromPlayerId);
          for (const c of pending) {
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit(SOCKET_EVENTS.VOICE_SIGNAL, {
            roomCode,
            targetPlayerId: payload.fromPlayerId,
            signalType: 'answer',
            sdp: { type: 'answer', sdp: answer.sdp },
          });
        } else if (payload.signalType === 'answer' && payload.sdp) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            const pending = pendingIceRef.current.get(payload.fromPlayerId) ?? [];
            pendingIceRef.current.delete(payload.fromPlayerId);
            for (const c of pending) {
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
          }
        } else if (payload.signalType === 'ice-candidate' && payload.candidate) {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
          } else {
            const list = pendingIceRef.current.get(payload.fromPlayerId) ?? [];
            list.push(payload.candidate);
            pendingIceRef.current.set(payload.fromPlayerId, list);
          }
        }
      } catch {
        // Ignore transient signaling race
      }
    };

    const onMuteState = (payload: IncomingMuteState) => {
      if (payload.roomCode !== roomCode) return;
      setPeerSelfMuted((prev) => ({
        ...prev,
        [payload.playerId]: payload.isSelfMuted,
      }));
    };

    socket.on(SOCKET_EVENTS.VOICE_SIGNAL, onSignal);
    socket.on(SOCKET_EVENTS.VOICE_MUTE_STATE, onMuteState);

    return () => {
      socket.off(SOCKET_EVENTS.VOICE_SIGNAL, onSignal);
      socket.off(SOCKET_EVENTS.VOICE_MUTE_STATE, onMuteState);
    };
  }, [attachLocalAudioTrack, getOrCreatePeer, myPlayerId, roomCode, socket]);

  useEffect(() => {
    return () => {
      cleanupAllPeers();
      stopLocalMic();
    };
  }, [cleanupAllPeers, stopLocalMic]);

  return {
    micStatus,
    micError,
    isSelfMuted,
    isDeafened,
    isLocalSpeaking,
    peerSelfMuted,
    connectedPeerIds,
    enableMic,
    toggleSelfMute,
    toggleDeafen,
  };
}
