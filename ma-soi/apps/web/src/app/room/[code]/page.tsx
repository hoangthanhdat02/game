import Link from 'next/link';
import { RoomCodeParamSchema } from '@ma-soi/shared';
import { RoomClient } from '@/components/RoomClient';

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<React.JSX.Element> {
  const { code } = await params;
  const parsed = RoomCodeParamSchema.safeParse(code);
  if (!parsed.success) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-5">
        <div className="card-night p-6 text-center">
          <h1 className="text-xl font-bold text-wolf-ink">Mã phòng không hợp lệ</h1>
          <Link href="/" className="btn-moon mt-4 w-full">
            Về trang chủ
          </Link>
        </div>
      </main>
    );
  }
  return <RoomClient roomCode={parsed.data} />;
}
