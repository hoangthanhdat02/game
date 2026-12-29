'use client';

import { useState } from 'react';
import { ROLE_DEFINITIONS, type WerewolfRole } from '@ma-soi/shared';
import { RoleBadgeSvg } from './RoleIllustrations';

export function RoleRevealCard({
  role,
  loverPartnerName = null,
  defaultRevealed = true,
}: {
  role: WerewolfRole;
  loverPartnerName?: string | null;
  defaultRevealed?: boolean;
}): React.JSX.Element {
  const [revealed, setRevealed] = useState(defaultRevealed);
  const def = ROLE_DEFINITIONS[role];

  const teamColor =
    def.team === 'WOLF'
      ? 'bg-wolf-blood/20 text-wolf-blood border-wolf-blood/40'
      : 'bg-wolf-sage/20 text-wolf-sage border-wolf-sage/40';

  return (
    <section className="card-night overflow-hidden p-5">
      {!revealed ? (
        <div className="py-8 text-center">
          <p className="text-lg font-bold text-wolf-ink">Lá bài đã được úp kín</p>
          <p className="mt-1 text-sm text-wolf-muted">
            Chạm nút bên dưới khi chắc chắn không có ai nhìn ké màn hình của bạn.
          </p>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="btn-moon mt-5 w-full sm:w-auto"
          >
            Mở xem lá bài &amp; luật chức năng
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col items-center text-center">
            <RoleBadgeSvg role={role} className="h-20 w-20" />
            <span className={`mt-3 rounded-full border px-3 py-0.5 text-xs font-bold ${teamColor}`}>
              {def.teamLabel}
            </span>
            <h2 className="mt-1.5 text-3xl font-extrabold text-wolf-ink">{def.name}</h2>
            <p className="mt-1 max-w-sm text-sm text-wolf-muted">{def.shortTagline}</p>
          </div>

          {loverPartnerName && (
            <div className="rounded-xl border border-wolf-rose/50 bg-wolf-rose/15 px-3.5 py-2.5 text-center text-sm font-semibold text-wolf-rose">
              Bạn đang ghép đôi cùng <strong>{loverPartnerName}</strong> (một người chết, người kia chết theo).
            </div>
          )}

          {/* Detailed Role Rules Box */}
          <div className="rounded-xl border border-wolf-border bg-wolf-bg/70 p-4 text-left">
            <h3 className="text-xs font-bold uppercase tracking-wider text-wolf-moon">
              Cách dùng quyền lực &amp; Luật của {def.name}
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-wolf-ink">
              {def.howToPlay.map((line, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1 text-wolf-moon">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <h4 className="mt-3 text-xs font-bold uppercase tracking-wider text-wolf-muted">
              Lưu ý quan trọng
            </h4>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-wolf-muted">
              {def.importantNotes.map((note, i) => (
                <li key={i} className="flex gap-2">
                  <span>–</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>

            <p className="mt-3 border-t border-wolf-border pt-2.5 text-xs text-wolf-sage">
              <strong>Điều kiện thắng:</strong> {def.winCondition}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRevealed(false)}
            className="btn-ghost w-full text-sm"
          >
            Úp lá bài xuống (Chống nhìn trộm)
          </button>
        </div>
      )}
    </section>
  );
}
