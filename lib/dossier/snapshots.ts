import type { ClassId, Dossier } from './types';
import { roman } from '@/lib/format';
import { CLASS_LABEL } from './labels';

const cls = (classId: ClassId, battles: number, winrate: number) => ({
  classId,
  battles,
  winrate,
  label: CLASS_LABEL[classId].name,
});
const tier = (level: number, battles: number, winrate: number) => ({
  tier: level,
  battles,
  winrate,
  label: `${roman(level)} уровень`,
});
const nation = (label: string, battles: number, winrate: number) => ({ label, battles, winrate });
const tank = (name: string, level: number, classId: ClassId, battles: number, winrate: number) => ({
  name,
  tier: level,
  classId,
  battles,
  winrate,
});

/**
 * Сохранённые вручную данные официального профиля karpo1980 от 27.12.2026.
 * Страница показывает их, пока нет ключа API или когда API не отвечает, и всегда подписывает дату.
 * В списке машин только первая десятка: остальных в снимке нет.
 */
const karpo1980: Dossier = {
  source: 'snapshot',
  takenAt: '2026-12-27T00:00:00.000Z',
  accountId: 601227385,
  nickname: 'karpo1980',
  createdAt: '2016-02-12T00:00:00.000Z',
  lastBattleAt: '2026-10-03T00:00:00.000Z',
  randomOnly: true,
  rating: 4218,
  battles: 34112,
  wins: 16434,
  losses: 17287,
  draws: 391,
  winrate: 48.18,
  avgDamage: 902,
  frags: 24890,
  survivedPct: 29.32,
  fragsPerDeath: 1.03,
  damageRatio: 0.96,
  avgXp: 532,
  avgBlocked: 308,
  avgAssisted: 271,
  bestDamage: 9576,
  records: [
    { value: 8, label: 'уничтожено за бой' },
    { value: 2336, label: 'опыта за бой' },
    { value: 7200, label: 'урона отбито бронёй' },
    { value: 4993, label: 'урона с его помощью' },
  ],
  mastery: [35, 73, 92, 51, 36],
  awards: { kinds: 149, total: 17482 },
  tanks: [
    tank('Rheinmetall Skorpion G', 8, 'td', 1557, 48.68),
    tank('СУ-100', 6, 'td', 1466, 48.84),
    tank('Т-34-85', 6, 'mt', 1183, 49.54),
    tank('T67', 5, 'td', 1049, 43.57),
    tank('ИС', 7, 'ht', 1041, 48.22),
    tank('ИС-3', 8, 'ht', 897, 46.6),
    tank('СУ-152', 7, 'td', 893, 44.12),
    tank('КВ-2', 6, 'ht', 875, 51.89),
    tank('ИСУ-152', 8, 'td', 618, 45.31),
    tank('M54 Renegade', 8, 'mt', 604, 48.68),
  ],
  byClass: [
    cls('td', 12057, 47.45),
    cls('ht', 11633, 49.04),
    cls('mt', 7261, 47.84),
    cls('spg', 2059, 48.66),
    cls('lt', 1102, 48.28),
  ],
  byTier: [
    tier(1, 38, 55.26),
    tier(2, 200, 47),
    tier(3, 233, 47.21),
    tier(4, 734, 52.32),
    tier(5, 2894, 47.03),
    tier(6, 6705, 49.07),
    tier(7, 4608, 47.33),
    tier(8, 11575, 48.47),
    tier(9, 4183, 47.96),
    tier(10, 2942, 46.8),
  ],
  byNation: [
    nation('СССР', 12636, 48.31),
    nation('США', 6663, 48.18),
    nation('Германия', 4645, 48.2),
    nation('Франция', 3188, 47.08),
    nation('Польша', 1390, 51.08),
    nation('Великобритания', 1369, 48.36),
    nation('Китай', 1159, 47.71),
    nation('Чехословакия', 1129, 44.46),
    nation('Япония', 792, 50.88),
    nation('Италия', 656, 45.73),
    nation('Швеция', 485, 51.34),
  ],
};

const SNAPSHOTS = [karpo1980];

export const DEMO = karpo1980;
export const findSnapshot = (nickname: string) =>
  SNAPSHOTS.find((item) => item.nickname.toLowerCase() === nickname.toLowerCase()) ?? null;
export const searchSnapshots = (prefix: string) =>
  SNAPSHOTS.filter((item) => item.nickname.toLowerCase().startsWith(prefix.toLowerCase())).map(
    (item) => item.nickname,
  );
