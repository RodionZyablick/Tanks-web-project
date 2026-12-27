import type { CSSProperties } from 'react';
import { careerTitle, fragsNote } from '@/lib/dossier/copy';
import type { Dossier } from '@/lib/dossier/types';
import { fixed2, longDate, num, percent, shortMillions, words } from '@/lib/format';
import { Backdrop } from './Backdrop';

export function Career({ d }: { d: Dossier }) {
  const facts: [string, string][] = [
    [num(d.frags), fragsNote(d)],
    [percent(d.survivedPct), 'боёв, из которых танк вернулся целым'],
    ...(d.damageRatio === null
      ? []
      : [[fixed2(d.damageRatio), 'урона нанесено на каждую единицу полученного'] as [string, string]]),
    [num(d.avgXp), 'опыта в среднем за бой'],
    [num(d.avgBlocked), 'урона в среднем отбито бронёй за бой'],
    [num(d.avgAssisted), 'урона в среднем нанесено с его помощью'],
  ];
  const results = [
    { value: d.wins, color: 'var(--acc)', name: words(d.wins, ['победа', 'победы', 'побед']) },
    {
      value: d.losses,
      color: '#6d7398',
      name: words(d.losses, ['поражение', 'поражения', 'поражений']),
    },
    { value: d.draws, color: '#fff', name: words(d.draws, ['ничья', 'ничьи', 'ничьих']) },
  ].filter((item) => item.value > 0);

  return (
    <section className="band par" id="road">
      <Backdrop photo="su152" />
      <div className="w">
        <h2>{careerTitle(d)}</h2>
        <p>
          Аккаунт создан {longDate(d.createdAt)}, последний бой был {longDate(d.lastBattleAt)}. За это время
          накопилось около {shortMillions(d.avgDamage * d.battles)} урона.
        </p>
        <div className="facts" data-rise>
          {facts.map(([value, label]) => (
            <div className="tile" key={label}>
              <b className="num">{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="split" aria-hidden="true">
          {results.map((item) => (
            <i key={item.color} style={{ flex: item.value, background: item.color }} />
          ))}
        </div>
        <div className="keys">
          {results.map((item) => (
            <span key={item.color} style={{ '--c': item.color } as CSSProperties}>
              {num(item.value)} {item.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
