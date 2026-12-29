import { HomeEntry } from '@/components/HomeEntry';

export default function HomePage(): React.JSX.Element {
  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-6 sm:py-10">
      <div className="mb-4">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-wolf-border bg-wolf-surface px-3 py-1.5 text-xs font-bold text-wolf-muted hover:border-wolf-moon hover:text-wolf-ink"
        >
          ← Đổi trò chơi khác
        </a>
      </div>
      <header className="mb-6 text-center">
        <span className="inline-block rounded-full border border-wolf-moon/40 bg-wolf-moon/10 px-3 py-1 text-xs font-bold text-wolf-moon">
          Không cần quản trò • Mỗi người 1 điện thoại
        </span>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-wolf-ink">
          Ma Sói Tự Động
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-wolf-muted">
          Tự chọn chức năng trước khi chia bài. Ban đêm tất cả điện thoại đồng loạt rung &amp; đọc loa gọi từng vai dậy trong 20–30 giây — chống lộ tuyệt đối!
        </p>
      </header>
      <HomeEntry />
    </main>
  );
}
