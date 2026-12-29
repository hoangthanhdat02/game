'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioCueEvent, GamePhase } from '@ma-soi/shared';

const AUDIO_BASE_PATH = '/ma-soi/audio';

const PHASE_AUDIO_FILE: Partial<Record<GamePhase, string>> = {
  NIGHT_CUPID: `${AUDIO_BASE_PATH}/cupid-wake.mp3`,
  NIGHT_GUARD: `${AUDIO_BASE_PATH}/guard-wake.mp3`,
  NIGHT_WEREWOLF: `${AUDIO_BASE_PATH}/werewolf-wake.mp3`,
  NIGHT_SEER: `${AUDIO_BASE_PATH}/seer-wake.mp3`,
  NIGHT_WITCH: `${AUDIO_BASE_PATH}/witch-wake.mp3`,
  NIGHT_WHITE_WOLF: `${AUDIO_BASE_PATH}/white-wolf-wake.mp3`,
  NIGHT_PIPER: `${AUDIO_BASE_PATH}/piper-wake.mp3`,
  HUNTER_SHOT: `${AUDIO_BASE_PATH}/hunter-shot.mp3`,
  DAY_ANNOUNCE: `${AUDIO_BASE_PATH}/dawn.mp3`,
  GAME_OVER: `${AUDIO_BASE_PATH}/game-over.mp3`,
};

function playSynthesizedChime(
  audioCtx: AudioContext,
  soundKind: AudioCueEvent['soundKind'],
): void {
  const now = audioCtx.currentTime;
  const tones =
    soundKind === 'DAWN'
      ? [523.25, 659.25, 783.99]
      : soundKind === 'HUNTER'
        ? [196, 146.83]
        : soundKind === 'GAME_OVER'
          ? [392, 523.25, 659.25, 783.99]
          : [440, 554.37];

  tones.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = soundKind === 'HUNTER' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);

    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.36);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.38);
  });
}

function fallbackSpeechSynthesis(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.96;
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) utterance.voice = viVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Silent fallback
  }
}

export function useNightNarrator(
  lastCue: AudioCueEvent | null,
  roomSoundEnabled: boolean,
  isPlayerAlive: boolean = true,
): {
  audioUnlocked: boolean;
  muted: boolean;
  unlockAudio: () => void;
  testSpeaker: () => void;
  toggleMute: () => void;
} {
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSeqRef = useRef<number>(0);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current = null;
    }
  }, []);

  const playMp3Sequence = useCallback(
    (urls: string[], fallbackText: string) => {
      if (typeof window === 'undefined' || urls.length === 0) {
        fallbackSpeechSynthesis(fallbackText);
        return;
      }
      stopCurrentAudio();

      const playAt = (idx: number) => {
        const url = urls[idx];
        if (!url) return;
        const player = new Audio(url);
        player.preload = 'auto';
        audioRef.current = player;

        player.onended = () => {
          if (idx + 1 < urls.length) {
            playAt(idx + 1);
          }
        };

        void player.play().catch(() => {
          if (idx === 0) {
            fallbackSpeechSynthesis(fallbackText);
          }
        });
      };

      playAt(0);
    },
    [stopCurrentAudio],
  );

  const unlockAudio = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        if (!ctxRef.current) ctxRef.current = new AudioCtor();
        if (ctxRef.current.state === 'suspended') {
          void ctxRef.current.resume();
        }
        playSynthesizedChime(ctxRef.current, 'ROLE_WAKE');
      }
      if ('vibrate' in navigator) {
        navigator.vibrate(120);
      }
      setAudioUnlocked(true);
      playMp3Sequence(
        [`${AUDIO_BASE_PATH}/test-speaker.mp3`],
        'Âm thanh Ma Sói đã sẵn sàng.',
      );
    } catch {
      setAudioUnlocked(true);
    }
  }, [playMp3Sequence]);

  const testSpeaker = useCallback(() => {
    if (ctxRef.current && ctxRef.current.state === 'running') {
      playSynthesizedChime(ctxRef.current, 'ROLE_WAKE');
    }
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(150);
    }
    playMp3Sequence(
      [`${AUDIO_BASE_PATH}/test-speaker.mp3`],
      'Âm thanh Ma Sói đã sẵn sàng.',
    );
  }, [playMp3Sequence]);

  useEffect(() => {
    if (!lastCue || lastCue.seq === lastSeqRef.current) {
      return;
    }
    lastSeqRef.current = lastCue.seq;

    // Dead players' phones stay completely silent (no sound, no vibration)
    if (!isPlayerAlive) {
      return;
    }

    if (typeof window !== 'undefined' && 'vibrate' in navigator && !muted) {
      try {
        navigator.vibrate(lastCue.vibratePattern);
      } catch {
        // Ignore unsupported devices
      }
    }

    if (!roomSoundEnabled || muted) {
      return;
    }

    if (ctxRef.current && ctxRef.current.state === 'running') {
      playSynthesizedChime(ctxRef.current, lastCue.soundKind);
    }

    const phaseFile = PHASE_AUDIO_FILE[lastCue.phase];
    const sequence: string[] = [];
    if (lastCue.text.startsWith('Đêm đã xuống')) {
      sequence.push(`${AUDIO_BASE_PATH}/night-start.mp3`);
    }
    if (phaseFile) {
      sequence.push(phaseFile);
    }

    playMp3Sequence(sequence, lastCue.text);
  }, [lastCue, muted, roomSoundEnabled, isPlayerAlive, playMp3Sequence]);

  useEffect(() => stopCurrentAudio, [stopCurrentAudio]);

  return {
    audioUnlocked,
    muted,
    unlockAudio,
    testSpeaker,
    toggleMute: () => setMuted((m) => !m),
  };
}
