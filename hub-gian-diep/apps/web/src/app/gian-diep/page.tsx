import Link from 'next/link';
import { HomeLobbyEntry } from '@/components/game/HomeLobbyEntry';
import { DrinkCupIllustration } from '@/components/cafe-table/CafeIllustrations';

export default function GianDiepPage(): React.JSX.Element {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-6 sm:py-10">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-cafe-ink bg-cafe-surface px-3 py-1.5 text-xs font-bold text-cafe-ink hover:bg-cafe-elevated"
        >
          ← Đổi trò chơi khác
        </Link>
      </div>

      <header className="mb-6 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border-2 border-cafe-ink bg-cafe-surface px-3.5 py-1 text-xs font-bold text-cafe-ink shadow-tactile-sm">
          <DrinkCupIllustration drinkId="ca-phe-sua" className="h-5 w-5" />
          <span>Trò chơi tụ tập quán nước • Mỗi người 1 điện thoại</span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-cafe-ink sm:text-4xl">
          Ai Là Gián Điệp?
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-cafe-muted sm:text-base">
          Ngồi quanh bàn cà phê từ 3 đến 16 người. Mỗi điện thoại nhận một lá bài bí mật với cặp từ sát nhau, mô tả khéo léo để tìm ra kẻ trà trộn!
        </p>
      </header>

      <HomeLobbyEntry />

      <footer className="mt-8 border-t border-cafe-border pt-5 text-center text-xs text-cafe-muted">
        <p className="font-medium">
          Mẹo quán nước: Chủ bàn tạo phòng xong bấm <strong>Hiện mã QR</strong> để cả nhóm quét camera vào bàn trong 3 giây.
        </p>
      </footer>
    </main>
  );
}
