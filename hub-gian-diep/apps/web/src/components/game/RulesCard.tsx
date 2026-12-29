'use client';

import { useEffect } from 'react';
import type { RoomSettings } from '@cafe-spy/shared';

interface InlineDealRulesCardProps {
  totalPlayers: number;
  settings: RoomSettings;
}

export function InlineDealRulesCard({
  totalPlayers,
  settings,
}: InlineDealRulesCardProps): React.JSX.Element {
  const civilianCount = Math.max(
    1,
    totalPlayers - settings.spyCount - settings.mrWhiteCount,
  );

  return (
    <section
      aria-label="Luật chơi Ai Là Gián Điệp"
      className="card-paper bg-[#FFF9EE] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cafe-border pb-3">
        <h2 className="font-display text-lg font-bold text-cafe-ink">
          Luật chơi nhanh trên bàn này
        </h2>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold tabular-nums">
          <span className="rounded-full bg-cafe-sage/15 px-2.5 py-0.5 text-cafe-sage">
            {civilianCount} Dân thường
          </span>
          <span className="rounded-full bg-cafe-danger/15 px-2.5 py-0.5 text-cafe-danger">
            {settings.spyCount} Gián điệp
          </span>
          {settings.mrWhiteCount > 0 && (
            <span className="rounded-full bg-cafe-amber/15 px-2.5 py-0.5 text-cafe-amber">
              {settings.mrWhiteCount} Ông Trắng
            </span>
          )}
        </div>
      </div>

      <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-cafe-ink">
        <li className="flex gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cafe-ink text-xs font-bold text-white tabular-nums">
            1
          </span>
          <span>
            <strong>Xem từ bí mật trên máy riêng:</strong> Phe <em>Dân thường</em> nhận cùng 1 từ khóa, phe <em>Gián điệp</em> nhận 1 từ rất giống (VD: <em>Bạc xỉu</em> và <em>Cà phê sữa đá</em>). Bản thân bạn <strong>không biết trước</strong> từ của mình thuộc phe Dân hay Gián điệp!
            {settings.mrWhiteCount > 0 && <> Riêng <em>Ông Trắng</em> nhận lá bài trắng.</>}
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cafe-ink text-xs font-bold text-white tabular-nums">
            2
          </span>
          <span>
            <strong>Mô tả 1 câu theo vòng bàn:</strong> Tới lượt ai, người đó nói 1 câu ngắn mô tả từ khóa của mình. <strong>Mẹo vòng 1:</strong> Hãy nói nét chung (cảm giác, dịp dùng, hình dáng) — đừng tả quá chi tiết để thăm dò đồng đội và tránh lộ từ ngay lượt đầu!
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cafe-ink text-xs font-bold text-white tabular-nums">
            3
          </span>
          <span>
            <strong>Bỏ phiếu kín &amp; Phân thắng bại:</strong> Hết vòng nói, mỗi người bấm chọn 1 người đáng nghi nhất ngay trên điện thoại. Loại hết Gián điệp
            {settings.mrWhiteCount > 0 ? ' & Ông Trắng' : ''} → <strong>Dân thắng</strong>. Nếu Gián điệp trụ lại đến khi Dân chỉ còn 1 người (hoặc ngang số Gián điệp) → <strong>Gián điệp thắng!</strong>
            {settings.mrWhiteCount > 0 && (
              <> Đặc biệt: Ông Trắng bị loại được đoán 1 lần từ của Dân để lật kèo thắng ngay!</>
            )}
          </span>
        </li>
      </ol>
    </section>
  );
}

export function RulesModalDialog({
  open,
  onClose,
  totalPlayers = 6,
  settings = {
    maxPlayers: 6,
    spyCount: 1,
    mrWhiteCount: 0,
    category: 'ALL',
    firstTurnMode: 'CIVILIAN_FIRST',
    voiceEnabled: false,
  },
}: {
  open: boolean;
  onClose: () => void;
  totalPlayers?: number;
  settings?: RoomSettings;
}): React.JSX.Element | null {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn luật chơi Ai Là Gián Điệp"
      className="fixed inset-0 z-50 flex items-center justify-center bg-cafe-ink/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <InlineDealRulesCard totalPlayers={totalPlayers} settings={settings} />
        <div className="mt-2 flex justify-end">
          <button type="button" onClick={onClose} className="btn-primary w-full sm:w-auto">
            Đã hiểu luật chơi
          </button>
        </div>
      </div>
    </div>
  );
}
