'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrInviteCardProps {
  roomCode: string;
}

export function QrInviteCard({ roomCode }: QrInviteCardProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const url = `${window.location.origin}/room/${roomCode}`;
    setInviteUrl(url);
    void QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      color: {
        dark: '#261911',
        light: '#FFFDF8',
      },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => setQrSvg(null));
  }, [roomCode]);

  const handleCopyLink = async (): Promise<void> => {
    const target =
      inviteUrl ||
      (typeof window !== 'undefined' ? `${window.location.origin}/room/${roomCode}` : roomCode);
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="card-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cafe-muted">
            Mời bạn ngồi cùng bàn (Mỗi người 1 điện thoại)
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-widest text-cafe-ink tabular-nums">
              {roomCode}
            </span>
            <span className="text-xs font-medium text-cafe-muted">
              (Nhập mã hoặc quét QR)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="btn-secondary px-3 py-2 text-xs"
          >
            {copied ? 'Đã chép link!' : 'Chép link bàn'}
          </button>
          <button
            type="button"
            onClick={() => setShowQr((prev) => !prev)}
            aria-expanded={showQr}
            className="btn-secondary px-3 py-2 text-xs"
          >
            {showQr ? 'Ẩn mã QR' : 'Hiện mã QR'}
          </button>
        </div>
      </div>

      {showQr && (
        <div className="mt-3 flex flex-col items-center rounded-xl border-2 border-dashed border-cafe-border bg-[#FAF3E6] p-3 text-center">
          {qrSvg ? (
            <div
              className="h-40 w-40 overflow-hidden rounded-xl border-2 border-cafe-ink bg-cafe-surface p-2"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <p className="py-6 text-xs text-cafe-muted">Đang tạo mã QR...</p>
          )}
          <p className="mt-2 max-w-xs text-xs font-medium text-cafe-muted">
            Đưa màn hình cho bạn bè quanh bàn quét camera để mỗi người mở giao diện riêng trên điện thoại của mình.
          </p>
          {inviteUrl && (
            <p className="mt-1 max-w-full truncate font-mono text-[11px] text-cafe-ink/80">
              {inviteUrl}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
