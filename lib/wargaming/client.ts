import 'server-only';
import { problemOf, WgError } from './errors';
import type { WgAccount, WgEnvelope, WgPlayerRef, WgTank, WgVehicle } from './types';

const DEFAULT_BASE = 'https://api.worldoftanks.eu/wot';
const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 400;

export const apiBase = () => process.env.WARGAMING_API_BASE || DEFAULT_BASE;
export const hasKey = () => Boolean(process.env.WARGAMING_APP_ID?.trim());

type Params = Record<string, string | number>;

async function once<T>(method: string, params: Params) {
  const key = process.env.WARGAMING_APP_ID?.trim();
  if (!key) throw new WgError('no_key', method);

  const query = new URLSearchParams({ application_id: key });
  for (const [name, value] of Object.entries(params)) query.set(name, String(value));

  let body: WgEnvelope<T>;
  try {
    const response = await fetch(`${apiBase()}/${method}/?${query}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new WgError('unavailable', `${method}: HTTP ${response.status}`);
    body = (await response.json()) as WgEnvelope<T>;
  } catch (error) {
    if (error instanceof WgError) throw error;
    const reason = error instanceof Error ? error.name : 'unknown';
    throw new WgError('unavailable', `${method}: ${reason}`);
  }

  // API отвечает кодом 200 даже на ошибки, причина лежит в теле ответа.
  if (body.status !== 'ok') {
    const message = body.error?.message ?? 'UNKNOWN';
    throw new WgError(problemOf(message), `${method}: ${message}`);
  }
  return body;
}

/** Временные сбои повторяем один раз, ошибки ключа не повторяем. */
async function call<T>(method: string, params: Params) {
  try {
    return await once<T>(method, params);
  } catch (error) {
    if (!(error instanceof WgError) || error.problem === 'no_key' || error.problem === 'bad_key') throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return once<T>(method, params);
  }
}

export async function listPlayers(search: string, type: 'exact' | 'startswith', limit = 8) {
  const { data } = await call<WgPlayerRef[]>('account/list', { search, type, limit });
  return data.map(({ account_id, nickname }) => ({ account_id, nickname }));
}

const STAT_FIELDS = [
  'battles',
  'wins',
  'losses',
  'draws',
  'survived_battles',
  'damage_dealt',
  'damage_received',
  'frags',
  'battle_avg_xp',
  'avg_damage_blocked',
  'avg_damage_assisted',
  'max_damage',
  'max_damage_tank_id',
  'max_frags',
  'max_frags_tank_id',
  'max_xp',
  'max_xp_tank_id',
];
const ACCOUNT_FIELDS = [
  'account_id',
  'nickname',
  'created_at',
  'last_battle_time',
  'global_rating',
  ...['random', 'all'].flatMap((mode) => STAT_FIELDS.map((field) => `statistics.${mode}.${field}`)),
].join(',');

/** Больше ста аккаунтов за один запрос API не принимает. */
export const ACCOUNTS_PER_REQUEST = 100;

export async function getAccounts(accountIds: number[]) {
  const { data } = await call<Record<string, WgAccount | null>>('account/info', {
    account_id: accountIds.join(','),
    extra: 'statistics.random',
    fields: ACCOUNT_FIELDS,
  });
  return data;
}

export const getAccount = async (accountId: number) => (await getAccounts([accountId]))[accountId] ?? null;

export async function getTanks(accountId: number) {
  const { data } = await call<Record<string, WgTank[] | null>>('tanks/stats', {
    account_id: accountId,
    extra: 'random',
    fields: 'tank_id,mark_of_mastery,random.battles,random.wins,all.battles,all.wins',
  });
  return data[accountId] ?? [];
}

/** Танкопедия отдаётся страницами по 100 машин. */
export async function getVehicles() {
  const page = (page_no: number) =>
    call<Record<string, WgVehicle | null>>('encyclopedia/vehicles', {
      fields: 'tank_id,name,tier,type,nation',
      language: 'ru',
      limit: 100,
      page_no,
    });
  const first = await page(1);
  const found = Object.values(first.data);
  const pages = first.meta?.page_total ?? 1;
  // По три страницы за раз, чтобы не упереться в лимит запросов ключа.
  for (let start = 2; start <= pages; start += 3) {
    const numbers = [start, start + 1, start + 2].filter((n) => n <= pages);
    for (const next of await Promise.all(numbers.map(page))) found.push(...Object.values(next.data));
  }
  return found.filter((vehicle) => vehicle !== null);
}
