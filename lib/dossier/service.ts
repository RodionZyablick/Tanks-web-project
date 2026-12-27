import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { apiBase, getAccount, getTanks, getVehicles, hasKey, listPlayers } from '@/lib/wargaming/client';
import { WgError, type WgProblem } from '@/lib/wargaming/errors';
import { buildDossier } from './build';
import { findSnapshot, searchSnapshots } from './snapshots';
import type { Dossier } from './types';

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/**
 * Кэшируются только удачные ответы: функция, бросившая ошибку, в кэш не попадает.
 * Адрес API входит в ключ, чтобы данные заглушки не смешались с настоящими.
 */
const cached = <A extends unknown[], R>(name: string, seconds: number, load: (...args: A) => Promise<R>) =>
  unstable_cache(load, ['wot', name, apiBase()], { revalidate: seconds });

const exactPlayer = cached('exact', HOUR, async (lowerNick: string) => {
  const found = await listPlayers(lowerNick, 'exact', 1);
  return found[0] ?? null;
});
const suggestions = cached('suggest', HOUR, async (prefix: string) =>
  (await listPlayers(prefix, 'startswith')).map((player) => player.nickname),
);
const vehicles = cached('vehicles', 24 * HOUR, getVehicles);
const playerData = cached('player', 10 * MINUTE, async (accountId: number) => {
  const [account, tanks] = await Promise.all([getAccount(accountId), getTanks(accountId)]);
  return { account, tanks, loadedAt: new Date().toISOString() };
});

function toProblem(error: unknown): WgProblem {
  if (!(error instanceof WgError)) throw error;
  if (error.problem !== 'no_key') console.error(error.message);
  return error.problem;
}

export type DossierResult =
  | { status: 'ok'; dossier: Dossier; problem?: WgProblem }
  | { status: 'not_found' }
  | { status: 'no_battles'; nickname: string }
  | { status: 'problem'; problem: WgProblem };

/** cache() объединяет вызовы из generateMetadata и самой страницы в один. */
export const getDossier = cache(async (nickname: string): Promise<DossierResult> => {
  try {
    if (!hasKey()) throw new WgError('no_key', 'dossier');
    const player = await exactPlayer(nickname.toLowerCase());
    if (!player) return { status: 'not_found' };

    const [{ account, tanks, loadedAt }, catalogue] = await Promise.all([
      playerData(player.account_id),
      vehicles(),
    ]);
    if (!account) return { status: 'not_found' };
    const dossier = buildDossier(account, tanks, catalogue, new Date(loadedAt));
    return dossier ? { status: 'ok', dossier } : { status: 'no_battles', nickname: account.nickname };
  } catch (error) {
    const problem = toProblem(error);
    const snapshot = findSnapshot(nickname);
    return snapshot ? { status: 'ok', dossier: snapshot, problem } : { status: 'problem', problem };
  }
});

export type SearchResult = { players: string[]; problem?: WgProblem };

export async function searchPlayers(prefix: string): Promise<SearchResult> {
  try {
    if (!hasKey()) throw new WgError('no_key', 'search');
    return { players: await suggestions(prefix.toLowerCase()) };
  } catch (error) {
    return { players: searchSnapshots(prefix), problem: toProblem(error) };
  }
}

/**
 * Поиск по кнопке «Найти». Точный ник проверяем отдельно: список подсказок ограничен,
 * и короткий ник может в него не попасть.
 */
export async function findPlayers(nickname: string): Promise<SearchResult & { exact?: string }> {
  const result = await searchPlayers(nickname);
  const lower = nickname.toLowerCase();
  const listed = result.players.find((player) => player.toLowerCase() === lower);
  if (listed || result.problem) return { ...result, exact: listed };
  try {
    return { ...result, exact: (await exactPlayer(lower))?.nickname };
  } catch (error) {
    return { ...result, problem: toProblem(error) };
  }
}
