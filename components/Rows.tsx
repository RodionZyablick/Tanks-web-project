import type { CSSProperties } from 'react';
import type { Slice } from '@/lib/dossier/types';
import { num, percent } from '@/lib/format';

/** Строки «название, полоса боёв, число боёв, доля побед». */
export function Rows({ items, average }: { items: Slice[]; average: number }) {
  const max = Math.max(...items.map((item) => item.battles));
  return items.map((item) => (
    <li className="row" key={item.label}>
      <span>{item.label}</span>
      <i style={{ '--v': `${(item.battles / max) * 100}%` } as CSSProperties} />
      <span>{num(item.battles)}</span>
      <b className={item.winrate > average ? 'good' : undefined}>{percent(item.winrate)}</b>
    </li>
  ));
}
