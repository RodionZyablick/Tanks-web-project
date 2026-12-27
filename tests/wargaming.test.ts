import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildDossier } from '@/lib/dossier/build';
import { getAccount, getTanks, getVehicles, listPlayers } from '@/lib/wargaming/client';
import { startMock } from '../scripts/mock-wargaming.mjs';

let server: Server;
beforeAll(async () => {
  server = (await startMock(0)) as Server;
});
afterAll(() => void server.close());

beforeEach(() => {
  vi.stubEnv('WARGAMING_APP_ID', 'test');
  vi.stubEnv('WARGAMING_API_BASE', `http://127.0.0.1:${(server.address() as AddressInfo).port}/wot`);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function dossierOf(nickname: string) {
  const [player] = await listPlayers(nickname, 'exact');
  const [account, tanks, vehicles] = await Promise.all([
    getAccount(player!.account_id),
    getTanks(player!.account_id),
    getVehicles(),
  ]);
  return buildDossier(account!, tanks, vehicles);
}

describe('клиент API', () => {
  it('ищет по началу ника и точно', async () => {
    expect(await listPlayers('test_', 'startswith')).toHaveLength(5);
    expect(await listPlayers('test_tanker', 'exact')).toEqual([{ account_id: 1, nickname: 'Test_Tanker' }]);
    expect(await listPlayers('nobody', 'exact')).toEqual([]);
  });

  it('собирает все страницы танкопедии', async () => {
    expect(await getVehicles()).toHaveLength(120);
  });

  it('без ключа не обращается к сети', async () => {
    vi.stubEnv('WARGAMING_APP_ID', ' ');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(listPlayers('test', 'exact')).rejects.toMatchObject({ problem: 'no_key' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('различает неверный ключ, лимит и сбой', async () => {
    await expect(getAccount(5)).rejects.toMatchObject({ problem: 'rate_limited' });
    await expect(getAccount(4)).rejects.toMatchObject({ problem: 'unavailable' });
    vi.stubEnv('WARGAMING_APP_ID', 'bad');
    await expect(getAccount(1)).rejects.toMatchObject({ problem: 'bad_key' });
  });

  it('повторяет запрос один раз после сбоя сети', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(Response.json({ status: 'ok', data: [] }));
    vi.stubGlobal('fetch', fetch);
    expect(await listPlayers('test', 'exact')).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('не показывает ключ в тексте ошибки', async () => {
    vi.stubEnv('WARGAMING_APP_ID', 'secret-key');
    await expect(getAccount(5)).rejects.toSatisfy((error: Error) => !error.message.includes('secret-key'));
  });
});

describe('сборка досье', () => {
  it('берёт случайные бои', async () => {
    expect(await dossierOf('Test_Tanker')).toMatchObject({
      source: 'live',
      randomOnly: true,
      battles: 10_000,
      winrate: 52,
      avgDamage: 1500,
      damageRatio: 1.25,
      survivedPct: 30,
      records: [{ tank: 'Тестовый танк 119' }, {}, {}],
    });
  });

  it('пропускает танк без названия, но считает его знак', async () => {
    const dossier = (await dossierOf('Test_Tanker'))!;
    expect(dossier.tanks).toHaveLength(13);
    expect(dossier.mastery.reduce((sum, count) => sum + count)).toBe(14);
  });

  it('без случайных боёв берёт общую статистику', async () => {
    expect(await dossierOf('Test_AllModes')).toMatchObject({ randomOnly: false, battles: 500 });
  });

  it('возвращает null для аккаунта без боёв', async () => {
    expect(await dossierOf('Test_Rookie')).toBeNull();
  });
});
