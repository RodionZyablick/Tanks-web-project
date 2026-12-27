import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/history/daily/route';
import { DEMO } from '@/lib/dossier/snapshots';
import type { Dossier } from '@/lib/dossier/types';
import type { Db } from '@/lib/history/connect';
import { inPeriod, periodSummary, pointOf, withCurrent, type Point } from '@/lib/history/progress';
import { recordView } from '@/lib/history/record';
import { dayTicks, niceTicks } from '@/lib/history/scale';
import { closeHistory, loadHistory, saveSnapshot, trackedPlayers, trackPlayer } from '@/lib/history/store';
import { startMock } from '../scripts/mock-wargaming.mjs';

const at = (day: string, battles: number, wins: number, damage = battles * 1000, rating = 5000): Point => ({
  day,
  battles,
  wins,
  damage,
  rating,
});
const today = new Date().toISOString();
const live = (changes: Partial<Dossier> = {}): Dossier => ({
  ...DEMO,
  source: 'live',
  accountId: 1,
  nickname: 'Test_Tanker',
  takenAt: today,
  ...changes,
});

describe('расчёт прогресса', () => {
  const points = [at('2026-10-01', 100, 50), at('2026-11-30', 200, 110), at('2026-12-27', 300, 180, 350_000)];

  it('считает результат именно за период, а не среднее за всё время', () => {
    expect(periodSummary(points.slice(1))).toEqual({
      from: '2026-11-30',
      to: '2026-12-27',
      battles: 100,
      winrate: 70,
      avgDamage: 1500,
      rating: 0,
    });
  });

  it('не делит на ноль, если боёв не было, и ждёт вторую точку', () => {
    const idle = periodSummary([at('2026-12-01', 5, 2), at('2026-12-02', 5, 2)]);
    expect(idle).toMatchObject({ battles: 0, winrate: null, avgDamage: null });
    expect(periodSummary(points.slice(0, 1))).toBeNull();
  });

  it('отбирает дни от последней точки', () => {
    expect(inPeriod(points, 27).map((p) => p.day)).toEqual(['2026-11-30', '2026-12-27']);
    expect(inPeriod(points, null)).toHaveLength(3);
  });

  it('заменяет сегодняшнюю точку свежей', () => {
    expect(withCurrent(points, at('2026-12-27', 301, 181)).map((p) => p.battles)).toEqual([100, 200, 301]);
  });
});

describe('деления осей', () => {
  it('накрывают все значения круглыми шагами', () => {
    expect(niceTicks([51.62, 52.03], 0.01)).toEqual({ ticks: [51.6, 51.8, 52, 52.2], digits: 1 });
    expect(niceTicks([8300, 10_000], 1).ticks).toEqual([8000, 8500, 9000, 9500, 10_000]);
  });
  it('работают для неизменного значения', () => {
    const { ticks } = niceTicks([6400, 6400], 1);
    expect(ticks[0]).toBeLessThan(6400);
    expect(ticks.at(-1)).toBeGreaterThan(6400);
  });
  it('не повторяют даты на короткой истории', () => {
    expect(dayTicks('2026-12-26', '2026-12-27', 5)).toEqual(['2026-12-26', '2026-12-27']);
  });
});

describe('база и ежедневный запуск', () => {
  let server: Server;
  beforeAll(async () => {
    server = (await startMock(0)) as Server;
    // Встроенная база запускается секунды, поэтому она одна на все тесты
    vi.stubEnv('DATABASE_URL', 'pglite:memory');
    await trackedPlayers(0);
  }, 60_000);
  afterAll(async () => {
    server.close();
    await closeHistory();
  });
  beforeEach(() => {
    vi.stubEnv('DATABASE_URL', 'pglite:memory');
    vi.stubEnv('CRON_SECRET', 'secret-for-tests');
    vi.stubEnv('WARGAMING_APP_ID', 'test');
    vi.stubEnv('WARGAMING_API_BASE', `http://127.0.0.1:${(server.address() as AddressInfo).port}/wot`);
  });
  afterEach(async () => {
    await (await (globalThis as { historyDb?: Promise<Db> }).historyDb)?.query('delete from history_players');
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const run = (secret = 'secret-for-tests') =>
    POST(new Request('http://site/', { method: 'POST', headers: { authorization: `Bearer ${secret}` } }));

  it('хранит один снимок в день, и старые цифры не затирают новые', async () => {
    await trackPlayer(1, 'Test_Tanker');
    const day = today.slice(0, 10);
    await saveSnapshot(live({ takenAt: `${day}T10:00:00.000Z`, battles: 100, wins: 50 }));
    await saveSnapshot(live({ takenAt: `${day}T12:00:00.000Z`, battles: 110, wins: 56 }));
    await saveSnapshot(live({ takenAt: `${day}T11:00:00.000Z`, battles: 105, wins: 53 }));
    const { points, simulated } = await loadHistory(1, true);
    expect(points).toEqual([pointOf(live({ takenAt: `${day}T12:00:00.000Z`, battles: 110, wins: 56 }))]);
    expect(simulated).toBe(false);
  });

  it('не смешивает случайные бои со всеми режимами', async () => {
    await trackPlayer(1, 'Test_Tanker');
    await saveSnapshot(live({ randomOnly: false }));
    expect((await loadHistory(1, true)).points).toEqual([]);
  });

  it('при просмотре записывает живые данные, но не сохранённое досье', async () => {
    await recordView(DEMO);
    await recordView(live());
    expect(await trackedPlayers(DEMO.accountId)).toEqual([1]);
    expect((await loadHistory(1, true)).points).toHaveLength(1);
  });

  it('снимает всех, пропуская игроков без боёв и удалённых, и допускает повтор', async () => {
    await trackPlayer(1, 'Test_Tanker');
    await trackPlayer(2, 'Test_Rookie');
    await trackPlayer(3, 'Test_AllModes');
    for (let i = 0; i < 2; i++) {
      const response = await run();
      expect(response.status).toBe(200);
      // Четвёртый игрок закреплён: karpo1980, в заглушке его нет
      expect(await response.json()).toEqual({ players: 4, saved: 2, skipped: 2, failed: 0 });
    }
    expect((await loadHistory(1, true)).points).toMatchObject([{ battles: 10_000, wins: 5200 }]);
    expect((await loadHistory(3, false)).points).toHaveLength(1);
  });

  it('сообщает планировщику о сбое API', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => new Response('', { status: 504 }));
    const response = await run();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ saved: 0, failed: 1 });
  });

  it('не запускается без верного секрета', async () => {
    expect((await run('wrong')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', '');
    expect((await run('')).status).toBe(503);
  });

  it('не роняет страницу, если база недоступна', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await closeHistory();
    vi.stubEnv('DATABASE_URL', 'postgresql://nobody@127.0.0.1:1/none');
    await expect(recordView(live())).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
  });
});
