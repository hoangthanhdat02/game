import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bàn Cà Phê Gián Điệp — Trò chơi Ai Là Gián Điệp nhiều điện thoại',
  description:
    'Ngồi quanh bàn cà phê cùng hội bạn, mỗi người một điện thoại riêng, nhận từ khóa bí mật và truy tìm Gián điệp.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f6efe2',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  return (
    <html lang="vi">
      <body className="font-sans text-cafe-ink selection:bg-cafe-accent/20 selection:text-cafe-ink">
        {children}
      </body>
    </html>
  );
}
