import { fixed2, num, percent } from '@/lib/format';
import { CLASS_LABEL } from './labels';
import type { ClassId, Dossier, Totals } from './types';

export type Side = 'a' | 'b';
export type Cell = { text: string; /** Длина полосы относительно большего значения, 0…1 */ share: number };
export type Row = {
  label: string;
  a: Cell;
  b: Cell;
  /** Кто впереди. null: ничья, нет данных или показатель не про мастерство */
  leader: Side | null;
};
export type Totalled = Row & { note: string };

/** Меньше боёв доля побед ещё случайна, лидера в такой строке не называем. */
export const ENOUGH = 100;
const COMMON_TANKS = 8;

const NO_DATA = 'нет данных';

type Metric = {
  label: string;
  pick: (d: Dossier) => number | null;
  format: (value: number) => string;
  /** false: больше не значит лучше */
  judged?: false;
};
const METRICS: Metric[] = [
  { label: 'Случайные бои', pick: (d) => d.battles, format: num, judged: false },
  { label: 'Доля побед', pick: (d) => d.winrate, format: percent },
  { label: 'Средний урон', pick: (d) => d.avgDamage, format: num },
  { label: 'Средний опыт', pick: (d) => d.avgXp, format: num },
  { label: 'Выжил в боях', pick: (d) => d.survivedPct, format: percent },
  { label: 'Уничтожил на одну потерю', pick: (d) => d.fragsPerDeath, format: fixed2 },
  { label: 'Нанёс урона на единицу полученного', pick: (d) => d.damageRatio, format: fixed2 },
  { label: 'Урон с его помощью', pick: (d) => d.avgAssisted, format: num },
  { label: 'Отбито бронёй', pick: (d) => d.avgBlocked, format: num },
  { label: 'Лучший урон за бой', pick: (d) => d.bestDamage, format: num },
  { label: 'Рейтинг WoT', pick: (d) => d.rating, format: num },
];

function row(
  label: string,
  a: number | null,
  b: number | null,
  format: (value: number) => string,
  judged = true,
): Row {
  const max = Math.max(a ?? 0, b ?? 0);
  const cell = (value: number | null): Cell =>
    value === null
      ? { text: NO_DATA, share: 0 }
      : { text: format(value), share: max > 0 ? Math.max(value, 0) / max : 0 };
  const [left, right] = [cell(a), cell(b)];
  // Сравниваем то, что видит читатель: 48,181% и 48,183% на странице одинаковы
  const same = left.text === right.text;
  const leader = !judged || a === null || b === null || same ? null : a > b ? 'a' : 'b';
  return { label, a: left, b: right, leader };
}

/** Строка по доле побед. Число боёв каждого остаётся в подписи. */
function totals(label: string, a: Totals | undefined, b: Totals | undefined): Totalled {
  const enough = Math.min(a?.battles ?? 0, b?.battles ?? 0) >= ENOUGH;
  return {
    ...row(label, a?.winrate ?? null, b?.winrate ?? null, percent, enough),
    note: `${num(a?.battles ?? 0)} и ${num(b?.battles ?? 0)}`,
  };
}

export type Comparison = {
  metrics: Row[];
  score: Record<Side, number>;
  classes: Totalled[];
  /** Машины, на которых играли оба: сначала те, где у обоих много боёв */
  tanks: Totalled[];
  /** Один аккаунт посчитан по случайным боям, другой по всем режимам */
  mixedModes: boolean;
};

export function compare(a: Dossier, b: Dossier): Comparison {
  const bothRandom = a.randomOnly && b.randomOnly;
  const metrics = METRICS.map((metric, index) =>
    row(
      index === 0 && !bothRandom ? 'Бои' : metric.label,
      metric.pick(a),
      metric.pick(b),
      metric.format,
      metric.judged ?? true,
    ),
  );
  const wins = (side: Side) => metrics.filter((item) => item.leader === side).length;

  const classes = (Object.keys(CLASS_LABEL) as ClassId[]).flatMap((id) => {
    const [left, right] = [a, b].map((d) => d.byClass.find((item) => item.classId === id));
    return left || right ? [totals(CLASS_LABEL[id].name, left, right)] : [];
  });

  const theirs = new Map(b.tanks.map((tank) => [tank.name, tank]));
  const tanks = a.tanks
    .flatMap((tank) => {
      const other = theirs.get(tank.name);
      return other ? [{ tank, other, shared: Math.min(tank.battles, other.battles) }] : [];
    })
    .sort((x, y) => y.shared - x.shared)
    .slice(0, COMMON_TANKS)
    .map(({ tank, other }) => totals(tank.name, tank, other));

  return {
    metrics,
    score: { a: wins('a'), b: wins('b') },
    classes,
    tanks,
    mixedModes: a.randomOnly !== b.randomOnly,
  };
}

export function duelTitle(a: Dossier, b: Dossier, { score, metrics }: Comparison) {
  if (score.a === score.b) return 'Счёт по показателям равный';
  const [leader, won] = score.a > score.b ? [a, score.a] : [b, score.b];
  const judged = metrics.length - METRICS.filter((metric) => metric.judged === false).length;
  return `${leader.nickname} впереди в ${won} из ${judged} показателей`;
}
