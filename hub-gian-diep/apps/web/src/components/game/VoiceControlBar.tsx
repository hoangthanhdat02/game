'use client';

import { useState } from 'react';
import type { PlayerRoomView, VoiceMuteReason } from '@cafe-spy/shared';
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
      return 'Bạn đã bị loại — mic tạm tắt cho đến hết ván';
    case 'HOST_MUTED':
      return 'Chủ bàn đang khóa mic của bạn';
    case 'VOICE_DISABLED':
      return 'Bàn đang tắt chế độ mic online';
    default:
      return '';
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
      <div className="flex items-center justify-between gap-2 rounded-xl border border-cafe-border bg-cafe-surface px-3.5 py-2 text-xs">
        <span className="text-cafe-muted">
          Chế độ hiện tại: <strong>Ngồi cùng bàn (tắt mic)</strong>
        </span>
        <button
          type="button"
          onClick={() => void onToggleRoomVoice(true)}
          className="shrink-0 rounded-lg border border-cafe-ink bg-cafe-elevated px-2.5 py-1 font-bold text-cafe-ink hover:bg-cafe-accent/20"
        >
          Bật mic online
        </button>
      </div>
    );
  }

  const { myVoice } = room;
  const reasonText = getReasonText(myVoice.reason);
  const isMicActive = voice.micStatus === 'ready' && myVoice.canSpeak && !voice.isSelfMuted;

  return (
    <section
      aria-label="Điều khiển micro bàn cà phê online"
      className="card-paper px-3 py-2.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
              isMicActive
                ? 'border-cafe-sage bg-cafe-sage/15 text-cafe-sage'
                : 'border-cafe-border bg-white text-cafe-muted'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isMicActive ? 'animate-pulse bg-cafe-sage' : 'bg-cafe-muted/60'
              }`}
            />
            Thoại bàn online
          </span>
          {voice.connectedPeerIds.length > 0 ? (
            <span className="font-mono text-[10px] font-bold text-cafe-sage">
              • {voice.connectedPeerIds.length} kết nối
            </span>
          ) : room.players.length > 1 ? (
            <span className="font-mono text-[10px] text-cafe-muted">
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
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-cafe-ink bg-cafe-ink px-2.5 py-1.5 font-bold text-white disabled:opacity-50"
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
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                isMicActive
                  ? voice.isLocalSpeaking
                    ? 'border-cafe-sage bg-cafe-sage text-white ring-2 ring-cafe-sage/40'
                    : 'border-cafe-sage bg-cafe-sage/15 text-cafe-sage'
                  : 'border-cafe-border bg-white text-cafe-muted'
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
            aria-label={voice.isDeafened ? 'Bật lại tiếng mọi người' : 'Tắt tiếng mọi người'}
            className={`rounded-xl border px-2 py-1.5 font-bold ${
              voice.isDeafened
                ? 'border-cafe-danger bg-cafe-danger/10 text-cafe-danger'
                : 'border-cafe-border bg-white text-cafe-ink'
            }`}
          >
            {voice.isDeafened ? 'Đang tắt nghe' : 'Nghe'}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-xl border border-cafe-border bg-white px-2 py-1.5 font-bold text-cafe-muted hover:text-cafe-ink"
          >
            {expanded ? 'Ẩn' : 'DS mic'}
          </button>
        </div>
      </div>

      {!myVoice.canSpeak && reasonText && (
        <p className="mt-1.5 rounded-lg bg-cafe-elevated px-2.5 py-1 text-[11px] font-semibold text-cafe-ink">
          {reasonText}
        </p>
      )}

      {voice.speakingPeerIds.length > 0 && !voice.isDeafened && (
        <p className="mt-1.5 rounded-lg bg-cafe-sage/15 px-2.5 py-1 text-[11px] font-semibold text-cafe-sage">
          🔊 Đang nói:{' '}
          {voice.speakingPeerIds
            .map((id) => room.players.find((p) => p.id === id)?.name)
            .filter(Boolean)
            .join(', ')}
        </p>
      )}

      {voice.micError && (
        <div role="alert" className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-cafe-danger bg-cafe-danger/10 px-2.5 py-1.5 text-[11px] font-semibold text-cafe-danger">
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
        <div className="mt-2.5 space-y-1.5 border-t border-cafe-border pt-2">
          {room.players.map((p) => {
            const isMe = p.id === room.myPlayerId;
            const selfMuted = isMe ? voice.isSelfMuted : Boolean(voice.peerSelfMuted[p.id]);
            const statusText = !p.isAlive
              ? 'Đã bị loại'
              : p.isVoiceMutedByHost
                ? 'Chủ bàn khóa'
                : selfMuted
                  ? 'Tự tắt mic'
                  : 'Sẵn sàng nói';
            const locked = !p.isAlive || p.isVoiceMutedByHost;

            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-cafe-border/70"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MicIcon muted={locked || selfMuted} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-semibold text-cafe-ink">
                    {p.name}
                    {isMe ? ' (Bạn)' : ''}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-[10px] font-bold ${
                      locked
                        ? 'text-cafe-danger'
                        : selfMuted
                          ? 'text-cafe-muted'
                          : 'text-cafe-sage'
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
                          ? 'border-cafe-sage bg-cafe-sage/10 text-cafe-sage'
                          : 'border-cafe-danger bg-cafe-danger/10 text-cafe-danger'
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
      {muted && <line x1="3" x2="21" y1="3" y2="21" className="text-cafe-danger" />}
    </svg>
  );
}
