import type { Dossier } from '@/lib/dossier/types';

/** Накопленные итоги аккаунта на конец дня. Из разницы двух точек получается результат за период. */
export type Point = {
  /** Дата по UTC, ГГГГ-ММ-ДД */
  day: string;
  battles: number;
  wins: number;
  damage: number;
  rating: number;
};

export const pointOf = (d: Dossier): Point => ({
  day: d.takenAt.slice(0, 10),
  battles: d.battles,
  wins: d.wins,
  damage: Math.round(d.avgDamage * d.battles),
  rating: d.rating,
});

/** Добавляет к истории свежие цифры: они заменяют более раннюю запись того же дня. */
export const withCurrent = (points: Point[], current: Point) => [
  ...points.filter((point) => point.day < current.day),
  current,
];

const DAY_MS = 86_400_000;
export const dayTime = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.round((dayTime(to) - dayTime(from)) / DAY_MS);

/** Точки за последние дни, считая от самой свежей. null означает всю историю. */
export function inPeriod(points: Point[], days: number | null) {
  const last = points.at(-1);
  if (!last || days === null) return points;
  return points.filter((point) => daysBetween(point.day, last.day) <= days);
}

/** Что игрок сделал между первой и последней точкой. */
export function periodSummary(points: Point[]) {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || first === last) return null;
  const battles = last.battles - first.battles;
  return {
    from: first.day,
    to: last.day,
    battles,
    winrate: battles > 0 ? ((last.wins - first.wins) / battles) * 100 : null,
    avgDamage: battles > 0 ? (last.damage - first.damage) / battles : null,
    rating: last.rating - first.rating,
  };
}
