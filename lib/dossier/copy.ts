import { BATTLES, fixed1, num, percent, words } from '@/lib/format';
import { CLASS_LABEL } from './labels';
import type { Dossier, Totals } from './types';

const DAY = 86_400_000;
const YEARS = ['год', 'года', 'лет'] as const;
const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/** Лучший по доле побед среди тех, где сыграно достаточно, чтобы цифра что-то значила. */
function best<T extends Totals>(items: T[], total: number, minShare: number) {
  return items
    .filter((item) => item.battles >= total * minShare)
    .reduce<T | null>((top, item) => (top && top.winrate >= item.winrate ? top : item), null);
}

export function heroLine(d: Dossier) {
  const years = Math.floor((Date.parse(d.takenAt) - Date.parse(d.createdAt)) / (365.25 * DAY));
  const since =
    years >= 1 ? `${years} ${words(years, YEARS)} в World of Tanks.` : 'Первый год в World of Tanks.';
  const [first, second] = d.byClass;
  if (!first) return since;
  const part = (battles: number) => `${Math.round((battles / d.battles) * 100)}%`;
  const main = `${part(first.battles)} боёв сыграно ${CLASS_LABEL[first.classId].on}`;
  return second
    ? `${since} ${main}, ещё ${part(second.battles)} ${CLASS_LABEL[second.classId].on}.`
    : `${since} ${main}.`;
}

export function careerTitle(d: Dossier) {
  const from = new Date(d.createdAt);
  const start = `С ${MONTHS[from.getUTCMonth()]} ${from.getUTCFullYear()} года`;
  const days = Math.max(1, (Date.parse(d.lastBattleAt) - Date.parse(d.createdAt)) / DAY);
  const pace = d.battles / days;
  // Меньше одного боя в день звучит странно, тогда называем общее число.
  return pace >= 1
    ? `${start} в среднем ${fixed1(pace)} боя в день`
    : `${start} сыграно ${num(d.battles)} ${words(d.battles, BATTLES)}`;
}

export function tanksTitle(d: Dossier) {
  const top = d.tanks.slice(0, 10);
  const first = top[0];
  if (!first) return 'Любимые машины';
  const winner = best(top, 0, 0);
  if (!winner || top.length === 1) return `Чаще всего в бой идёт ${first.name}`;
  return winner.name === first.name
    ? `${first.name} чаще других идёт в бой и чаще побеждает`
    : `Чаще всего в бой идёт ${first.name}, а побеждает ${winner.name}`;
}

export function classesTitle(d: Dossier) {
  const winner = best(d.byClass, d.battles, 0.03);
  return winner && d.byClass.length > 1
    ? `Лучшая доля побед ${CLASS_LABEL[winner.classId].on}: ${percent(winner.winrate)}`
    : 'Бои по классам, уровням и нациям';
}

export function fragsNote(d: Dossier) {
  if (d.fragsPerDeath === null) return 'уничтоженных машин';
  const diff = Math.round((d.fragsPerDeath - 1) * 100);
  if (diff === 0) return 'уничтоженных машин, столько же, сколько потерянных';
  return `уничтоженных машин, на ${num(Math.abs(diff))}% ${diff > 0 ? 'больше' : 'меньше'}, чем потерянных`;
}

/** Подписи к пролёту камеры: у гусениц, у орудия и у башни. */
export function tourLines(d: Dossier) {
  return [
    { title: `${num(d.battles)} ${words(d.battles, BATTLES)}`, text: `${careerTitle(d)}.` },
    {
      title: `${num(d.avgDamage)} урона`,
      text: `Столько ${d.nickname} наносит в среднем за бой. Лучший результат: ${num(d.bestDamage)}.`,
    },
    {
      title: `${num(d.frags)} фрагов`,
      text:
        d.fragsPerDeath === null
          ? 'Столько машин противника уничтожено за все бои.'
          : `${fragsNote(d).replace('уничтоженных машин,', 'Уничтоженных машин')}.`,
    },
  ];
}
