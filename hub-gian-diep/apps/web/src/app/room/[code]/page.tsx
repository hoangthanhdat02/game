import Link from 'next/link';
import { RoomCodeParamSchema } from '@cafe-spy/shared';
import { RoomTableClient } from '@/components/game/RoomTableClient';

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({
  params,
}: RoomPageProps): Promise<React.JSX.Element> {
  const { code } = await params;
  const parsed = RoomCodeParamSchema.safeParse(code);

  if (!parsed.success) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
        <div className="card-paper p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-cafe-ink">
            Mã bàn không hợp lệ
          </h1>
          <p className="mt-2 text-sm text-cafe-muted">
            Mã bàn cà phê gồm 4–6 chữ cái hoặc chữ số (ví dụ: CF82).
          </p>
          <Link href="/" className="btn-primary mt-5 w-full">
            Về trang chủ
          </Link>
        </div>
      </main>
    );
  }

  return <RoomTableClient roomCode={parsed.data} />;
}
