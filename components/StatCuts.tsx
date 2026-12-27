'use client';

import { useEffect, useRef, useState } from 'react';
import type { Slice } from '@/lib/dossier/types';
import { growBars } from '@/lib/motion';
import { Rows } from './Rows';

export function StatCuts({ cuts, average }: { cuts: { name: string; items: Slice[] }[]; average: number }) {
  const [active, setActive] = useState(0);
  const rows = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    // Первое появление анимирует Motion, когда блок виден
    if (first.current) first.current = false;
    else if (rows.current) growBars(rows.current);
  }, [active]);

  return (
    <>
      <div className="set gap" role="group" aria-label="Разрез статистики">
        {cuts.map((cut, index) => (
          <button
            key={cut.name}
            type="button"
            aria-pressed={index === active}
            onClick={() => setActive(index)}
          >
            {cut.name}
          </button>
        ))}
      </div>
      <div className="rows" ref={rows} data-grow>
        <ul className="sheetlist">
          <Rows items={cuts[active]?.items ?? []} average={average} />
        </ul>
        <small>Полоса показывает число боёв, ▲ отмечает долю побед выше средней по аккаунту.</small>
      </div>
    </>
  );
}
