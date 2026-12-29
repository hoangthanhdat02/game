import Link from 'next/link';
import { DrinkCupIllustration } from '@/components/cafe-table/CafeIllustrations';

export default function GameHubPage(): React.JSX.Element {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border-2 border-cafe-ink bg-cafe-surface px-4 py-1.5 text-xs font-bold text-cafe-ink shadow-tactile-sm">
          <DrinkCupIllustration drinkId="ca-phe-sua" className="h-5 w-5" />
          <span>Góc Cà Phê Nhóm Bạn • Mỗi người 1 điện thoại</span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-cafe-ink sm:text-5xl">
          Hôm nay chơi gì?
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-cafe-muted sm:text-base">
          Gửi đúng <strong>1 đường link này</strong> cho cả nhóm. Bấm chọn trò chơi muốn chơi, không cần cài app hay mang theo bộ bài!
        </p>
      </header>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Game 1: Ai Là Gián Điệp */}
        <Link
          href="/gian-diep"
          className="card-paper group flex flex-col justify-between bg-gradient-to-b from-[#FFFDF8] to-[#F4E8D4] p-6 transition-transform duration-150 hover:-translate-y-1"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-cafe-ink bg-cafe-accent/15">
                <DrinkCupIllustration drinkId="tra-dao" className="h-9 w-9" />
              </span>
              <span className="rounded-full border border-cafe-ink bg-cafe-surface px-3 py-1 font-mono text-xs font-bold text-cafe-ink tabular-nums">
                3–16 người
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold text-cafe-ink">
              Ai Là Gián Điệp
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-cafe-muted">
              126 cặp từ khóa tiếng Việt sát nghĩa nhau. Nói 1 câu mô tả theo vòng quanh bàn cà phê rồi bỏ phiếu kín tìm kẻ khác từ!
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border-2 border-cafe-ink bg-cafe-accent px-4 py-3 font-bold text-white shadow-tactile-sm transition-colors group-hover:bg-cafe-accent-hover">
            <span>Vào chơi Gián Điệp</span>
            <span>→</span>
          </div>
        </Link>

        {/* Game 2: Ma Sói Tự Động */}
        <a
          href="/ma-soi"
          className="card-paper group flex flex-col justify-between border-[#261911] bg-gradient-to-b from-[#1A223A] to-[#0F1320] p-6 text-[#F4F0E8] transition-transform duration-150 hover:-translate-y-1"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F0BE5C] bg-[#F0BE5C]/15">
                <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
                  <path
                    d="M23 7.5a10 10 0 1 0 4.5 18 8.2 8.2 0 1 1-4.5-18z"
                    fill="#F0BE5C"
                  />
                </svg>
              </span>
              <span className="rounded-full border border-[#F0BE5C]/60 bg-[#171D30] px-3 py-1 font-mono text-xs font-bold text-[#F0BE5C] tabular-nums">
                4–16 người
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold text-[#F4F0E8]">
              Ma Sói Tự Động
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B5C0DC]">
              Không cần quản trò! Bộ bài <strong>15 vai trò &amp; 3 phe</strong> (Sói Đầu Đàn, Sói Trắng, Sói Con, Già làng, Trưởng làng, Kẻ ngốc, Kẻ chán đời, Thổi sáo...). Tự rung &amp; đọc MP3 tiếng Việt!
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border-2 border-[#F0BE5C] bg-[#F0BE5C] px-4 py-3 font-bold text-[#151824] shadow-sm transition group-hover:brightness-105">
            <span>Vào chơi Ma Sói</span>
            <span>→</span>
          </div>
        </a>
      </section>

      <footer className="mt-8 border-t border-cafe-border pt-5 text-center text-xs text-cafe-muted">
        <p className="font-medium">
          Cả hai trò chơi đều tự chia vai bí mật trên từng điện thoại riêng, hiển thị luật chơi rõ ràng ngay trên lá bài được chia.
        </p>
      </footer>
    </main>
  );
}
