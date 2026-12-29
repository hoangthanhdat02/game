import { RoomCodeParamSchema } from '@ma-soi/shared';
import { RoomClient } from '@/components/RoomClient';

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<React.JSX.Element> {
  const { code } = await params;
  let decodedCode = '';
  try {
    decodedCode = decodeURIComponent(code ?? '').trim().toUpperCase();
  } catch {
    decodedCode = String(code ?? '').trim().toUpperCase();
  }
  const parsed = RoomCodeParamSchema.safeParse(decodedCode);
  if (!parsed.success) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-5">
        <div className="card-night p-6 text-center">
          <h1 className="text-xl font-bold text-wolf-ink">Mã phòng không hợp lệ</h1>
          <p className="mt-1.5 font-mono text-xs text-wolf-muted">
            {decodedCode ? `Mã nhận được: ${decodedCode}` : 'Không có mã phòng'}
          </p>
          <a href="/ma-soi" className="btn-moon mt-4 w-full">
            Về trang chủ
          </a>
        </div>
      </main>
    );
  }
  return <RoomClient roomCode={parsed.data} />;
}
