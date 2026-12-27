import 'server-only';
import type { Dossier } from '@/lib/dossier/types';
import { connect, type Db } from './connect.ts';
import { pointOf, type Point } from './progress';

/** При разработке база есть всегда. На боевом сервере без адреса история выключена. */
const databaseUrl = () =>
  process.env.DATABASE_URL?.trim() || (process.env.NODE_ENV === 'development' ? 'pglite:.data/history' : '');

export const historyEnabled = () => Boolean(databaseUrl());

// Перезагрузка модулей при разработке не должна открывать новое подключение
const shared = globalThis as { historyDb?: Promise<Db> };

function db() {
  if (!shared.historyDb) {
    const opening = connect(databaseUrl());
    shared.historyDb = opening;
    // После неудачи следующий запрос попробует подключиться снова
    opening.catch(() => (shared.historyDb = undefined));
  }
  return shared.historyDb;
}

export async function closeHistory() {
  const open = shared.historyDb;
  shared.historyDb = undefined;
  await (await open)?.close();
}

/** Запоминает игрока. Просмотр страницы продлевает ежедневные снимки. */
export async function trackPlayer(accountId: number, nickname: string) {
  await (
    await db()
  ).query(
    `insert into history_players (account_id, nickname) values ($1, $2)
     on conflict (account_id) do update set nickname = excluded.nickname, viewed_at = now()`,
    [accountId, nickname],
  );
}

/** Один снимок на игрока в день (UTC). Более свежие цифры заменяют прежние, старые не затирают новые. */
export async function saveSnapshot(d: Dossier) {
  const point = pointOf(d);
  await (
    await db()
  ).query(
    `insert into history_snapshots (account_id, day, taken_at, random_only, battles, wins, damage, rating)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (account_id, day) do update set
       taken_at = excluded.taken_at, random_only = excluded.random_only, battles = excluded.battles,
       wins = excluded.wins, damage = excluded.damage, rating = excluded.rating, simulated = false
     where history_snapshots.taken_at < excluded.taken_at`,
    [
      d.accountId,
      point.day,
      d.takenAt,
      d.randomOnly,
      point.battles,
      point.wins,
      point.damage,
      Math.round(point.rating),
    ],
  );
}

/**
 * История за последние два года. Случайные бои и все режимы считаются по-разному,
 * поэтому в один график попадают только снимки одного вида.
 */
export async function loadHistory(accountId: number, randomOnly: boolean) {
  const rows = await (
    await db()
  ).query<Point & { simulated: boolean }>(
    `select day::text as day, battles, wins, damage::float8 as damage, rating, simulated
     from history_snapshots
     where account_id = $1 and random_only = $2 and day > current_date - 730
     order by history_snapshots.day`,
    [accountId, randomOnly],
  );
  return {
    points: rows.map(({ simulated: _, ...point }): Point => point),
    simulated: rows.some((row) => row.simulated),
  };
}

/** Кого обновлять сегодня: закреплённый игрок и те, чьи страницы открывали за последние 90 дней. */
export async function trackedPlayers(pinnedId: number, limit = 1000) {
  const rows = await (
    await db()
  ).query<{ id: number }>(
    `select account_id::float8 as id from history_players
     where account_id = $1 or viewed_at > now() - interval '90 days'
     order by account_id = $1 desc, viewed_at desc
     limit $2`,
    [pinnedId, limit],
  );
  return rows.map((row) => row.id);
}

/** Добавляет игрока, которого нужно снимать, даже если его страницу никто не открывал. */
export async function pinPlayer(accountId: number, nickname: string) {
  await (
    await db()
  ).query(
    `insert into history_players (account_id, nickname) values ($1, $2) on conflict (account_id) do nothing`,
    [accountId, nickname],
  );
}
