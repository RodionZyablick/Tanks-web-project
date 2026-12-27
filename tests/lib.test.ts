import { describe, expect, it } from 'vitest';
import { resolveShot, type Shot } from '@/lib/armor';
import { pickCars } from '@/lib/dossier/cars';
import { careerTitle, fragsNote, heroLine, tanksTitle } from '@/lib/dossier/copy';
import { DEMO, findSnapshot, searchSnapshots } from '@/lib/dossier/snapshots';
import { BATTLES, longDate, percent, roman, words } from '@/lib/format';
import { hullNumber, isNickname } from '@/lib/nickname';

describe('ник', () => {
  it.each(['abc', 'karpo1980', 'A_1', 'a'.repeat(24)])('принимает %s', (nick) =>
    expect(isNickname(nick)).toBe(true),
  );
  it.each(['', 'ab', 'a'.repeat(25), 'танкист', 'a b c', '../etc', 'abc\n'])('отклоняет %j', (nick) =>
    expect(isNickname(nick)).toBe(false),
  );
  it('даёт бортовой номер', () => {
    expect(hullNumber('karpo1980')).toBe('1980');
    expect(hullNumber('x1_123456')).toBe('3456');
    expect(hullNumber('_tanker')).toBe('TANK');
    expect(hullNumber('___')).toBe('01');
  });
});

describe('формат', () => {
  it.each([
    [1, 'бой'],
    [3, 'боя'],
    [11, 'боёв'],
    [34112, 'боёв'],
    [21, 'бой'],
  ])('склоняет %i %s', (value, form) => expect(words(value, BATTLES)).toBe(form));
  it('пишет проценты, даты и уровни по-русски', () => {
    expect(percent(48.18)).toBe('48,18%');
    expect(longDate('2016-02-12T00:00:00.000Z')).toBe('12 февраля 2016 года');
    expect(roman(10)).toBe('X');
  });
});

describe('броня', () => {
  const shot: Shot = { angle: 0, armor: 100, penetration: 175, caliber: 100, shell: 'ap' };
  it('считает наклон', () => {
    expect(resolveShot({ ...shot, angle: 60, shell: 'heat' }).effective).toBeCloseTo(200);
  });
  it('различает исходы', () => {
    expect(resolveShot(shot).verdict).toBe('pierced');
    expect(resolveShot({ ...shot, armor: 175 }).verdict).toBe('maybe');
    expect(resolveShot({ ...shot, armor: 300 }).verdict).toBe('blocked');
    expect(resolveShot({ ...shot, angle: 70 }).verdict).toBe('ricochet');
  });
  it('отменяет рикошет, только когда калибр больше брони втрое', () => {
    const steep = { ...shot, angle: 75, armor: 30 };
    expect(resolveShot({ ...steep, caliber: 90 }).verdict).toBe('ricochet');
    expect(resolveShot({ ...steep, caliber: 91 }).verdict).not.toBe('ricochet');
  });
});

describe('сохранённое досье', () => {
  it('сходится в сумме', () => {
    const sum = (items: { battles: number }[]) => items.reduce((total, item) => total + item.battles, 0);
    expect(DEMO.wins + DEMO.losses + DEMO.draws).toBe(DEMO.battles);
    expect(sum(DEMO.byClass)).toBe(DEMO.battles);
    expect(sum(DEMO.byTier)).toBe(DEMO.battles);
    expect(sum(DEMO.byNation)).toBe(DEMO.battles);
    expect((DEMO.wins / DEMO.battles) * 100).toBeCloseTo(DEMO.winrate, 1);
  });
  it('находится без учёта регистра', () => {
    expect(findSnapshot('KARPO1980')).toBe(DEMO);
    expect(findSnapshot('karpo')).toBeNull();
    expect(searchSnapshots('KAR')).toEqual(['karpo1980']);
  });
});

describe('заголовки', () => {
  it('описывают аккаунт по его цифрам', () => {
    expect(heroLine(DEMO)).toBe(
      '10 лет в World of Tanks. 35% боёв сыграно на ПТ-САУ, ещё 34% на тяжёлых танках.',
    );
    expect(careerTitle(DEMO)).toBe('С февраля 2016 года в среднем 8,8 боя в день');
    expect(tanksTitle(DEMO)).toBe('Чаще всего в бой идёт Rheinmetall Skorpion G, а побеждает КВ-2');
    expect(fragsNote(DEMO)).toContain('на 3% больше');
  });
  it('не ломаются на пустых данных', () => {
    const empty = { ...DEMO, tanks: [], byClass: [], fragsPerDeath: null };
    expect(tanksTitle(empty)).toBe('Любимые машины');
    expect(heroLine(empty)).toBe('10 лет в World of Tanks.');
    expect(fragsNote(empty)).toBe('уничтоженных машин');
    expect(pickCars(empty)).toEqual([]);
  });
  it('карточки не повторяют ни танк, ни фото', () => {
    const cars = pickCars(DEMO);
    expect(cars).toHaveLength(4);
    expect(new Set(cars.map((car) => car.photo)).size).toBe(4);
    expect(new Set(cars.map((car) => car.tank.name)).size).toBe(4);
  });
});
