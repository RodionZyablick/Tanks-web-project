import { BATTLES, num, percent, words } from '@/lib/format';
import type { Dossier } from '@/lib/dossier/types';

/** Четыре главные цифры аккаунта: на первом экране досье и в примере на главной. */
export function KeyTiles({ d }: { d: Dossier }) {
  return (
    <>
      <div className="tile win">
        <svg className="ring" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="15.9155" />
          <circle cx="20" cy="20" r="15.9155" style={{ strokeDasharray: `${d.winrate} 100` }} />
        </svg>
        <div>
          <b className="num">{percent(d.winrate)}</b>
          <span>побед</span>
        </div>
      </div>
      <div className="tile">
        <b className="num">{num(d.battles)}</b>
        <span>{d.randomOnly ? `случайных ${words(d.battles, BATTLES)}` : words(d.battles, BATTLES)}</span>
      </div>
      <div className="tile">
        <b className="num">{num(d.avgDamage)}</b>
        <span>средний урон за бой</span>
      </div>
      <div className="tile">
        <b className="num">{num(d.rating)}</b>
        <span>рейтинг WoT</span>
      </div>
    </>
  );
}
