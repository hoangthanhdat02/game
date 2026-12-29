import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ma Sói Tự Động — Chơi không cần quản trò',
  description:
    'Trò chơi Ma Sói trên nhiều điện thoại, tự động gọi từng chức năng thức dậy bằng chuông, rung và giọng nói.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f1320',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html lang="vi">
      <body className="font-sans text-wolf-ink">{children}</body>
    </html>
  );
}
