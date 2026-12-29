'use client';

import { useState } from 'react';
import type { MrWhiteGuessInput, PlayerRoomView } from '@cafe-spy/shared';

interface MrWhiteGuessPanelProps {
  room: Extract<PlayerRoomView, { phase: 'MR_WHITE_GUESS' }>;
  isHost: boolean;
  pendingAction: string | null;
  onSubmitGuess: (input: MrWhiteGuessInput) => Promise<boolean>;
}

export function MrWhiteGuessPanel({
  room,
  isHost,
  pendingAction,
  onSubmitGuess,
}: MrWhiteGuessPanelProps): React.JSX.Element {
  const [guessWord, setGuessWord] = useState('');
  const isMeMrWhite = room.myPlayerId === room.mrWhitePlayerId;

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!guessWord.trim()) {
      return;
    }
    await onSubmitGuess({ guessWord: guessWord.trim(), giveUp: false });
  };

  return (
    <section className="card-paper border-cafe-amber bg-[#FFF9EC] p-5">
      <span className="inline-block rounded-full bg-cafe-amber px-3 py-0.5 text-xs font-bold text-white">
        Pha Gay Cấn Nhất • Bắt Trúng Ông Trắng!
      </span>
      <h2 className="mt-2 font-display text-xl font-bold text-cafe-ink">
        {isMeMrWhite
          ? 'Bạn đã bị cả bàn phát hiện! Đoán từ lật kèo ngay!'
          : `${room.mrWhitePlayerName} chính là Ông Trắng!`}
      </h2>

      {isMeMrWhite ? (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-3">
          <p className="text-sm text-cafe-muted">
            Dựa vào những câu mô tả vừa rồi quanh bàn, nếu bạn đoán đúng chính xác từ khóa của phe <strong>Dân thường</strong>, bạn sẽ cướp chiến thắng ngay lập tức!
          </p>
          <div>
            <label htmlFor="mr-white-guess-input" className="block text-xs font-bold text-cafe-ink">
              Từ khóa của Dân thường là gì?
            </label>
            <input
              id="mr-white-guess-input"
              type="text"
              maxLength={50}
              value={guessWord}
              onChange={(e) => setGuessWord(e.target.value)}
              placeholder="Nhập từ khóa bạn suy luận được..."
              className="input-cafe mt-1"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={pendingAction === 'mrWhiteGuess' || !guessWord.trim()}
              className="btn-primary flex-1"
            >
              {pendingAction === 'mrWhiteGuess' ? 'Đang kiểm tra...' : 'Chốt đáp án lật kèo!'}
            </button>
            <button
              type="button"
              disabled={pendingAction === 'mrWhiteGuess'}
              onClick={() => void onSubmitGuess({ guessWord: '', giveUp: true })}
              className="btn-secondary"
            >
              Chịu thua / Bỏ qua
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-cafe-muted">
            Giữ im lặng tuyệt đối nhé! Đang chờ <strong>{room.mrWhitePlayerName}</strong> nhập từ khóa dự đoán trên điện thoại của bạn ấy để thử lật kèo...
          </p>
          {isHost && (
            <button
              type="button"
              disabled={pendingAction === 'mrWhiteGuess'}
              onClick={() => void onSubmitGuess({ guessWord: '', giveUp: true })}
              className="text-xs font-bold text-cafe-accent underline"
            >
              Chủ bàn bỏ qua bước đoán (nếu Ông Trắng hết giờ suy nghĩ)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
