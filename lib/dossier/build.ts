import type { WgAccount, WgTank, WgVehicle } from '@/lib/wargaming/types';
import { roman } from '@/lib/format';
import { CLASS_BY_TYPE, CLASS_LABEL, NATION_LABEL } from './labels';
import type { Dossier, Slice } from './types';

const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const iso = (seconds: number) => new Date(seconds * 1000).toISOString();

type Line = { battles: number; wins: number };

/** Складывает машины с одинаковым ключом и считает долю побед. */
function group<L extends Line, K>(lines: L[], keyOf: (line: L) => K | null) {
  const sums = new Map<K, Line>();
  for (const line of lines) {
    const key = keyOf(line);
    if (key === null) continue;
    const sum = sums.get(key) ?? { battles: 0, wins: 0 };
    sum.battles += line.battles;
    sum.wins += line.wins;
    sums.set(key, sum);
  }
  return [...sums].map(([key, sum]) => ({
    key,
    battles: sum.battles,
    winrate: share(sum.wins, sum.battles),
  }));
}
const byBattles = (a: { battles: number }, b: { battles: number }) => b.battles - a.battles;

/** Собирает досье из ответов API. Возвращает null, если у игрока нет боёв. */
export function buildDossier(
  account: WgAccount,
  tanks: WgTank[],
  vehicles: WgVehicle[],
  now = new Date(),
): Dossier | null {
  const randomOnly = Boolean(account.statistics.random?.battles);
  const stats = randomOnly ? account.statistics.random! : account.statistics.all;
  if (!stats?.battles) return null;

  const catalogue = new Map(vehicles.map((vehicle) => [vehicle.tank_id, vehicle]));
  const lines = tanks
    .map((tank) => {
      const totals = (randomOnly ? tank.random : tank.all) ?? { battles: 0, wins: 0 };
      return { ...totals, mastery: tank.mark_of_mastery, vehicle: catalogue.get(tank.tank_id) ?? null };
    })
    .filter((line) => line.battles > 0)
    .sort(byBattles);

  const mastery: Dossier['mastery'] = [0, 0, 0, 0, 0];
  // В API 4 означает «Мастер», 1 третью степень, 0 отсутствие знака.
  for (const line of lines) {
    const slot = 4 - line.mastery;
    if (slot >= 0 && slot <= 4) mastery[slot as 0]++;
  }

  const deaths = stats.battles - stats.survived_battles;
  const tankName = (id: number | null) => (id ? catalogue.get(id)?.name : undefined);

  return {
    source: 'live',
    takenAt: now.toISOString(),
    accountId: account.account_id,
    nickname: account.nickname,
    createdAt: iso(account.created_at),
    lastBattleAt: iso(account.last_battle_time),
    randomOnly,
    rating: account.global_rating,
    battles: stats.battles,
    wins: stats.wins,
    losses: stats.losses,
    draws: stats.draws,
    winrate: share(stats.wins, stats.battles),
    avgDamage: stats.damage_dealt / stats.battles,
    frags: stats.frags,
    survivedPct: share(stats.survived_battles, stats.battles),
    fragsPerDeath: deaths > 0 ? stats.frags / deaths : null,
    damageRatio: stats.damage_received > 0 ? stats.damage_dealt / stats.damage_received : null,
    avgXp: stats.battle_avg_xp,
    avgBlocked: stats.avg_damage_blocked,
    avgAssisted: stats.avg_damage_assisted,
    bestDamage: stats.max_damage,
    records: [
      { value: stats.max_damage, label: 'урона за бой', tank: tankName(stats.max_damage_tank_id) },
      { value: stats.max_frags, label: 'уничтожено за бой', tank: tankName(stats.max_frags_tank_id) },
      { value: stats.max_xp, label: 'опыта за бой', tank: tankName(stats.max_xp_tank_id) },
    ],
    mastery,
    awards: null,
    // Машины, которых нет в танкопедии, учтены в общих цифрах, но без названия их не показать.
    tanks: lines.flatMap(({ vehicle, battles, wins }) =>
      vehicle
        ? {
            name: vehicle.name,
            tier: vehicle.tier,
            classId: CLASS_BY_TYPE[vehicle.type] ?? null,
            battles,
            winrate: share(wins, battles),
          }
        : [],
    ),
    byClass: group(lines, (line) => CLASS_BY_TYPE[line.vehicle?.type ?? ''] ?? null)
      .map(({ key, ...sum }) => ({ ...sum, classId: key, label: CLASS_LABEL[key].name }))
      .sort(byBattles),
    byTier: group(lines, (line) => line.vehicle?.tier ?? null)
      .map(({ key, ...sum }) => ({ ...sum, tier: key, label: `${roman(key)} уровень` }))
      .sort((a, b) => a.tier - b.tier),
    byNation: group(lines, (line) => line.vehicle?.nation ?? null)
      .map(({ key, ...sum }): Slice => ({ ...sum, label: NATION_LABEL[key] ?? key }))
      .sort(byBattles),
  };
}
