import { describe, expect, it } from 'vitest';
import { compare, duelTitle } from '@/lib/dossier/compare';
import { DEMO } from '@/lib/dossier/snapshots';
import type { Dossier } from '@/lib/dossier/types';

const rival = (change: Partial<Dossier>): Dossier => ({ ...DEMO, nickname: 'Rival', ...change });
const find = (rows: { label: string }[], label: string) => rows.find((row) => row.label === label);

describe('сравнение', () => {
  it('одинаковые аккаунты дают ничью без лидеров', () => {
    const result = compare(DEMO, rival({}));
    expect(result.score).toEqual({ a: 0, b: 0 });
    expect(duelTitle(DEMO, rival({}), result)).toBe('Счёт по показателям равный');
  });

  it('называет лидера и считает счёт', () => {
    const b = rival({ winrate: 55, avgDamage: 100 });
    const result = compare(DEMO, b);
    expect(find(result.metrics, 'Доля побед')).toMatchObject({ leader: 'b', b: { share: 1 } });
    expect(find(result.metrics, 'Средний урон')).toMatchObject({ leader: 'a', a: { share: 1 } });
    expect(result.score).toEqual({ a: 1, b: 1 });
    const better = rival({ winrate: 55, avgXp: 900 });
    expect(duelTitle(DEMO, better, compare(DEMO, better))).toBe('Rival впереди в 2 из 10 показателей');
  });

  it('число боёв не приносит очков', () => {
    const result = compare(DEMO, rival({ battles: DEMO.battles * 2 }));
    expect(result.score).toEqual({ a: 0, b: 0 });
  });

  it('не видит разницы, которой нет на экране', () => {
    const result = compare(rival({ winrate: 50.001 }), rival({ winrate: 50.002 }));
    expect(find(result.metrics, 'Доля побед')).toMatchObject({ leader: null });
  });

  it('переживает пустые и нулевые значения', () => {
    const result = compare(rival({ damageRatio: null, avgBlocked: 0 }), rival({ avgBlocked: 0 }));
    expect(find(result.metrics, 'Нанёс урона на единицу полученного')).toMatchObject({
      leader: null,
      a: { text: 'нет данных', share: 0 },
    });
    expect(find(result.metrics, 'Отбито бронёй')).toMatchObject({ a: { share: 0 }, b: { share: 0 } });
  });

  it('не судит класс и машину по малому числу боёв', () => {
    const tank = { name: 'T-34', tier: 5, classId: 'mt' as const };
    const slice = { label: 'Средние танки', classId: 'mt' as const };
    const a = rival({
      byClass: [{ ...slice, battles: 5000, winrate: 50 }],
      tanks: [
        { ...tank, battles: 5000, winrate: 50 },
        { ...tank, name: 'IS', battles: 200, winrate: 40 },
        { ...tank, name: 'Только у первого', battles: 900, winrate: 60 },
      ],
    });
    const b = rival({
      byClass: [{ ...slice, battles: 20, winrate: 80 }],
      tanks: [
        { ...tank, battles: 20, winrate: 80 },
        { ...tank, name: 'IS', battles: 300, winrate: 55 },
      ],
    });
    const result = compare(a, b);
    expect(result.classes).toMatchObject([{ label: 'Средние танки', leader: null }]);
    expect(result.tanks).toMatchObject([
      { label: 'IS', leader: 'b' },
      { label: 'T-34', leader: null },
    ]);
  });

  it('предупреждает о разных режимах', () => {
    const result = compare(DEMO, rival({ randomOnly: false }));
    expect(result.mixedModes).toBe(true);
    expect(find(result.metrics, 'Бои')).toBeDefined();
  });
});
