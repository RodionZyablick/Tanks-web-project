import type { CSSProperties } from 'react';
import type { Dossier } from '@/lib/dossier/types';
import { num, words } from '@/lib/format';
import { Backdrop } from './Backdrop';

const BADGES = [
  ['«Мастер»', 'var(--acc)', 'var(--on)'],
  ['1 степень', '#f1f2ff', '#12152b'],
  ['2 степень', '#b3b9dc', '#12152b'],
  ['3 степень', '#535a86', '#fff'],
  ['без знака', '#262b4c', '#fff'],
] as const;

export function Records({ d }: { d: Dossier }) {
  const tanks = d.mastery.reduce((sum, count) => sum + count, 0);
  const [masters] = d.mastery;
  return (
    <section className="band par" id="rec">
      <Backdrop photo="mt" />
      <div className="w">
        <h2>Лучший бой: {num(d.bestDamage)} урона</h2>
        <p>Рекорды поставлены в разных боях, это максимум по каждому показателю за всю карьеру.</p>
        <div className="recs" data-rise>
          {d.records.map(({ value, label, tank }) => (
            <div className="tile" key={label}>
              <b className="num">{num(value)}</b>
              <span>
                {label}
                {tank && `, ${tank}`}
              </span>
            </div>
          ))}
        </div>
        {tanks > 0 && (
          <>
            <h3 className="gap">
              «Мастер» взят на {num(masters)} {words(masters, ['машине', 'машинах', 'машинах'])} из{' '}
              {num(tanks)}
            </h3>
            <div
              className="mast"
              style={
                {
                  '--cols': d.mastery.map((n) => `minmax(6.4em, ${Math.max(n, 1)}fr)`).join(' '),
                } as CSSProperties
              }
            >
              {BADGES.map(([name, back, ink], index) => (
                <div key={name} style={{ '--b': back, '--f': ink } as CSSProperties}>
                  <b className="num">{num(d.mastery[index] ?? 0)}</b>
                  {name}
                </div>
              ))}
            </div>
          </>
        )}
        {d.awards && (
          <small>
            Ещё {num(d.awards.kinds)} {words(d.awards.kinds, ['награда', 'разные награды', 'разных наград'])},
            всего они получены {num(d.awards.total)} {words(d.awards.total, ['раз', 'раза', 'раз'])}.
          </small>
        )}
      </div>
    </section>
  );
}
