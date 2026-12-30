'use client';

import { useState } from 'react';
import type { PlayerRoomView, VoiceMuteReason } from '@ma-soi/shared';
import type { UseVoiceChatResult } from '@/hooks/useVoiceChat';

interface VoiceControlBarProps {
  room: PlayerRoomView;
  isHost: boolean;
  voice: UseVoiceChatResult;
  onToggleHostMute: (playerId: string, muted: boolean) => Promise<boolean>;
  onToggleRoomVoice?: (enabled: boolean) => Promise<boolean>;
}

function getReasonText(reason: VoiceMuteReason): string {
  switch (reason) {
    case 'DEAD':
      return 'Bạn đã chết — chỉ nghe / nói kênh hồn ma';
    case 'CHARMED':
      return 'Bị thôi miên đêm qua — mic tạm khóa sáng nay';
    case 'HOST_MUTED':
      return 'Chủ phòng đang tắt mic của bạn';
    case 'NIGHT_SILENT':
      return 'Ban đêm — mic tạm tắt cho đến sáng';
    case 'VOICE_DISABLED':
      return 'Phòng đang tắt chế độ mic online';
    default:
      return '';
  }
}

function getChannelBadge(room: PlayerRoomView): { label: string; className: string } {
  switch (room.myVoice.channel) {
    case 'WOLF_PACK':
      return {
        label: 'Kênh bầy Sói (riêng tư)',
        className: 'border-wolf-blood/60 bg-wolf-blood/20 text-wolf-blood',
      };
    case 'DAY':
      return {
        label: 'Kênh thảo luận cả làng',
        className: 'border-wolf-sage/60 bg-wolf-sage/20 text-wolf-sage',
      };
    case 'DEAD':
      return {
        label: 'Kênh người đã chết',
        className: 'border-wolf-violet/60 bg-wolf-violet/20 text-wolf-violet',
      };
    case 'ALL':
      return {
        label: 'Kênh trò chuyện cả phòng',
        className: 'border-wolf-moon/60 bg-wolf-moon/20 text-wolf-moon',
      };
    default:
      return {
        label: 'Đang giữ im lặng',
        className: 'border-wolf-border bg-wolf-bg/70 text-wolf-muted',
      };
  }
}

export function VoiceControlBar({
  room,
  isHost,
  voice,
  onToggleHostMute,
  onToggleRoomVoice,
}: VoiceControlBarProps): React.JSX.Element | null {
  const [expanded, setExpanded] = useState(false);

  if (!room.myPlayerId) return null;

  if (!room.settings.voiceEnabled) {
    if (room.phase !== 'LOBBY' || !isHost || !onToggleRoomVoice) return null;
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-wolf-border bg-wolf-surface/85 px-3.5 py-2 text-xs backdrop-blur-md">
        <span className="text-wolf-muted">
          Đang ở chế độ <strong>Ngồi cùng bàn (tắt mic)</strong>
        </span>
        <button
          type="button"
          onClick={() => void onToggleRoomVoice(true)}
          className="shrink-0 rounded-lg border border-wolf-moon/60 bg-wolf-moon/15 px-2.5 py-1 font-bold text-wolf-moon hover:bg-wolf-moon/25"
        >
          Bật mic online
        </button>
      </div>
    );
  }

  const { myVoice } = room;
  const badge = getChannelBadge(room);
  const reasonText = getReasonText(myVoice.reason);
  const isMicActive = voice.micStatus === 'ready' && myVoice.canSpeak && !voice.isSelfMuted;

  return (
    <section
      aria-label="Điều khiển micro thoại online"
      className="rounded-2xl border border-wolf-border/90 bg-wolf-surface/90 px-3 py-2.5 text-xs backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${badge.className}`}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isMicActive ? 'animate-pulse bg-current' : 'bg-current opacity-50'
              }`}
            />
            {badge.label}
          </span>
          {voice.connectedPeerIds.length > 0 ? (
            <span className="font-mono text-[10px] font-bold text-wolf-sage">
              • {voice.connectedPeerIds.length} kết nối
            </span>
          ) : room.players.length > 1 ? (
            <span className="font-mono text-[10px] text-wolf-muted">
              • đang nối...
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {voice.micStatus !== 'ready' ? (
            <button
              type="button"
              onClick={() => void voice.enableMic()}
              disabled={voice.micStatus === 'requesting'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-wolf-moon bg-wolf-moon px-2.5 py-1.5 font-bold text-[#151824] disabled:opacity-50"
            >
              <MicIcon muted={false} />
              <span>{voice.micStatus === 'requesting' ? 'Đang mở...' : 'Bật micro'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!myVoice.canSpeak}
              onClick={voice.toggleSelfMute}
              aria-pressed={isMicActive}
              title={!myVoice.canSpeak ? reasonText : isMicActive ? 'Tắt mic' : 'Mở mic'}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                isMicActive
                  ? voice.isLocalSpeaking
                    ? 'border-wolf-sage bg-wolf-sage text-[#151824] ring-2 ring-wolf-sage/50'
                    : 'border-wolf-sage/70 bg-wolf-sage/20 text-wolf-sage'
                  : 'border-wolf-border bg-wolf-bg text-wolf-muted'
              }`}
            >
              <MicIcon muted={!isMicActive} />
              <span>{isMicActive ? (voice.isLocalSpeaking ? 'Đang nói' : 'Mic bật') : 'Mic tắt'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={voice.toggleDeafen}
            aria-pressed={voice.isDeafened}
            aria-label={voice.isDeafened ? 'Bật lại âm thanh mọi người' : 'Tắt tiếng mọi người'}
            className={`rounded-xl border px-2 py-1.5 font-bold ${
              voice.isDeafened
                ? 'border-wolf-blood/60 bg-wolf-blood/15 text-wolf-blood'
                : 'border-wolf-border bg-wolf-bg text-wolf-ink'
            }`}
          >
            {voice.isDeafened ? 'Đang tắt nghe' : 'Nghe'}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-xl border border-wolf-border bg-wolf-bg px-2 py-1.5 font-bold text-wolf-muted hover:text-wolf-ink"
          >
            {expanded ? 'Ẩn' : 'DS mic'}
          </button>
        </div>
      </div>

      {!myVoice.canSpeak && reasonText && (
        <p className="mt-1.5 rounded-lg bg-wolf-bg/80 px-2.5 py-1 text-[11px] font-semibold text-wolf-moon">
          {reasonText}
        </p>
      )}

      {voice.speakingPeerIds.length > 0 && !voice.isDeafened && (
        <p className="mt-1.5 rounded-lg bg-wolf-sage/15 px-2.5 py-1 text-[11px] font-semibold text-wolf-sage">
          🔊 Đang nói:{' '}
          {voice.speakingPeerIds
            .map((id) => room.players.find((p) => p.id === id)?.name)
            .filter(Boolean)
            .join(', ')}
        </p>
      )}

      {voice.micError && (
        <div role="alert" className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-wolf-blood/60 bg-wolf-blood/15 px-2.5 py-1.5 text-[11px] font-semibold text-wolf-blood">
          <span>{voice.micError}</span>
          <button
            type="button"
            onClick={() => void voice.enableMic()}
            className="shrink-0 underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {expanded && (
        <div className="mt-2.5 space-y-1.5 border-t border-wolf-border/70 pt-2">
          {room.players.map((p) => {
            const isMe = p.id === room.myPlayerId;
            const selfMuted = isMe ? voice.isSelfMuted : Boolean(voice.peerSelfMuted[p.id]);
            const statusText = !p.isAlive
              ? 'Đã chết'
              : p.isVoiceSilencedByEffect
                ? 'Bị thôi miên'
                : p.isVoiceMutedByHost
                  ? 'Chủ phòng tắt'
                  : selfMuted
                    ? 'Tự tắt mic'
                    : 'Sẵn sàng nói';
            const locked = !p.isAlive || p.isVoiceSilencedByEffect || p.isVoiceMutedByHost;

            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-wolf-bg/70 px-2.5 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MicIcon muted={locked || selfMuted} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-semibold text-wolf-ink">
                    {p.name}
                    {isMe ? ' (Bạn)' : ''}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-[10px] font-bold ${
                      locked
                        ? 'text-wolf-blood'
                        : selfMuted
                          ? 'text-wolf-muted'
                          : 'text-wolf-sage'
                    }`}
                  >
                    {statusText}
                  </span>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => void onToggleHostMute(p.id, !p.isVoiceMutedByHost)}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        p.isVoiceMutedByHost
                          ? 'border-wolf-sage/60 bg-wolf-sage/15 text-wolf-sage'
                          : 'border-wolf-blood/50 bg-wolf-blood/10 text-wolf-blood'
                      }`}
                    >
                      {p.isVoiceMutedByHost ? 'Mở mic' : 'Khóa mic'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function MicIcon({
  muted,
  className = 'h-3.5 w-3.5',
}: {
  muted: boolean;
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
      {muted && <line x1="3" x2="21" y1="3" y2="21" className="text-wolf-blood" />}
    </svg>
  );
}
