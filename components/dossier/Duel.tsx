import type { CSSProperties } from 'react';
import type { Cell, Row, Side, Totalled } from '@/lib/dossier/compare';

function Half({ side, cell, lead }: { side: Side; cell: Cell; lead: boolean }) {
  return (
    <td className={lead ? `${side} lead` : side}>
      <b>
        {cell.text}
        {lead && <span className="sr"> (лучше)</span>}
      </b>
      <i style={{ '--v': `${cell.share * 100}%` } as CSSProperties} />
    </td>
  );
}

/** Таблица, где полосы двух игроков расходятся от середины. */
export function Duel({
  names,
  rows,
  caption,
  label,
}: {
  names: [string, string];
  rows: (Row | Totalled)[];
  caption: string;
  label: string;
}) {
  return (
    <table className="duel" data-grow>
      <caption className="sr">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className="a">
            {names[0]}
          </th>
          <th scope="col" className="mid">
            <span className="sr">{label}</span>
          </th>
          <th scope="col" className="b">
            {names[1]}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((item) => (
          <tr key={item.label}>
            <Half side="a" cell={item.a} lead={item.leader === 'a'} />
            <th scope="row" className="mid">
              {item.label}
              {'note' in item && <small>бои: {item.note}</small>}
            </th>
            <Half side="b" cell={item.b} lead={item.leader === 'b'} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
