'use client';

import { useState } from 'react';
import type { SecretCardView } from '@cafe-spy/shared';

interface SecretWordCardProps {
  secret: SecretCardView | null;
  compact?: boolean;
  defaultRevealed?: boolean;
}

export function SecretWordCard({
  secret,
  compact = false,
  defaultRevealed = true,
}: SecretWordCardProps): React.JSX.Element | null {
  const [isRevealed, setIsRevealed] = useState(defaultRevealed);

  if (!secret) {
    return null;
  }

  if (compact) {
    return (
      <div className="card-paper flex items-center justify-between gap-3 bg-[#FFF8EB] px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cafe-muted">
            Lá bài trên máy bạn • {secret.categoryLabel}
          </p>
          {isRevealed ? (
            <p className="truncate font-display text-base font-bold text-cafe-ink">
              {secret.kind === 'BLANK'
                ? 'Giấy trắng (Bạn là Ông Trắng!)'
                : secret.word}
            </p>
          ) : (
            <p className="text-sm font-semibold text-cafe-muted">
              •••••••• (Đã úp bài chống nhìn trộm)
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsRevealed((prev) => !prev)}
          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
        >
          {isRevealed ? 'Úp bài' : 'Mở xem'}
        </button>
      </div>
    );
  }

  return (
    <div className="card-paper relative overflow-hidden bg-gradient-to-b from-[#FFFDF8] to-[#F7EBDA] p-5 text-center">
      <span className="inline-block rounded-full border border-cafe-border bg-cafe-elevated px-3 py-0.5 text-xs font-bold text-cafe-muted">
        Chủ đề: {secret.categoryLabel}
      </span>

      <div className="my-4 rounded-2xl border-2 border-dashed border-cafe-wood bg-cafe-surface px-4 py-6">
        {isRevealed ? (
          secret.kind === 'BLANK' ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-cafe-amber">
                Thân phận đặc biệt
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-cafe-ink sm:text-3xl">
                LÁ BÀI TRẮNG
              </p>
              <p className="mt-2 text-sm font-medium text-cafe-muted">
                Bạn là <strong>Ông Trắng</strong> (không có từ khóa). Hãy lắng nghe các bạn nói trước rồi mô tả khéo như thể bạn cũng biết từ nhé!
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-cafe-muted">
                Từ khóa bí mật của riêng bạn
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-cafe-accent sm:text-3xl">
                {secret.word}
              </p>
              <p className="mt-2 text-xs font-medium text-cafe-muted">
                Giữ kín màn hình! Bạn chưa biết đây là từ của Dân thường hay Gián điệp.
              </p>
            </div>
          )
        ) : (
          <div className="py-3">
            <p className="font-display text-xl font-bold text-cafe-ink">
              Lá bài đang được úp kín
            </p>
            <p className="mt-1 text-xs text-cafe-muted">
              Chạm nút bên dưới khi không có ai nhìn ké màn hình của bạn
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsRevealed((prev) => !prev)}
        className="btn-secondary w-full text-sm sm:w-auto"
      >
        {isRevealed ? 'Úp lá bài xuống (Tránh nhìn ké)' : 'Mở xem từ khóa của tôi'}
      </button>
    </div>
  );
}
