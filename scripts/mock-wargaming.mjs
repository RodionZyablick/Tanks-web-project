/**
 * Локальная заглушка API Wargaming с выдуманными игроками Test_*.
 * Повторяет формат ответов, в том числе код 200 с ошибкой в теле.
 * Запуск: npm run mock, адрес http://127.0.0.1:4010/wot
 */
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const TYPES = ['heavyTank', 'mediumTank', 'lightTank', 'AT-SPG', 'SPG'];
const NATIONS = ['ussr', 'usa', 'germany'];
/** 120 машин, чтобы проверить загрузку второй страницы танкопедии. */
const VEHICLES = Array.from({ length: 120 }, (_, index) => ({
  tank_id: index + 1,
  name: `Тестовый танк ${index + 1}`,
  tier: (index % 10) + 1,
  type: TYPES[index % TYPES.length],
  nation: NATIONS[index % NATIONS.length],
}));

const stats = (battles) => ({
  battles,
  wins: Math.round(battles * 0.52),
  losses: Math.round(battles * 0.47),
  draws: battles - Math.round(battles * 0.52) - Math.round(battles * 0.47),
  survived_battles: Math.round(battles * 0.3),
  damage_dealt: battles * 1500,
  damage_received: battles * 1200,
  frags: battles,
  battle_avg_xp: 600,
  avg_damage_blocked: 410.5,
  avg_damage_assisted: 380.2,
  max_damage: battles ? 8200 : 0,
  max_damage_tank_id: battles ? 119 : null,
  max_frags: battles ? 7 : 0,
  max_frags_tank_id: battles ? 2 : null,
  max_xp: battles ? 2400 : 0,
  max_xp_tank_id: battles ? 3 : null,
});

const player = (account_id, nickname, statistics) => ({
  account_id,
  nickname,
  created_at: Date.UTC(2019, 4, 9) / 1000,
  last_battle_time: Date.UTC(2026, 11, 20) / 1000,
  global_rating: 6400,
  statistics,
});
const PLAYERS = [
  player(1, 'Test_Tanker', { random: stats(10_000), all: stats(12_000) }),
  player(2, 'Test_Rookie', { random: stats(0), all: stats(0) }),
  player(3, 'Test_AllModes', {
    all: {
      ...stats(500),
      wins: 281,
      losses: 214,
      damage_dealt: 610_000,
      battle_avg_xp: 655,
      max_damage: 5100,
    },
  }),
  player(4, 'Test_Down', {}),
  player(5, 'Test_Limit', {}),
];

const tanksOf = ({ statistics }) => {
  const { random, all } = statistics;
  if (!all?.battles) return null;
  // Машины 1–12 и 119 плюс одна, которой нет в танкопедии
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 119, 9999].map((tank_id, index) => {
    const battles = 700 - index * 45;
    const totals = { battles, wins: Math.round(battles * (0.45 + (index % 5) * 0.03)) };
    return { tank_id, mark_of_mastery: index % 5, all: totals, ...(random && { random: totals }) };
  });
};

const ok = (data, meta) => ({ status: 'ok', meta, data });
const fail = (code, message) => ({ status: 'error', error: { code, message, field: null, value: null } });

function answer(method, query) {
  const key = query.get('application_id');
  if (!key) return fail(402, 'APPLICATION_ID_NOT_SPECIFIED');
  if (key === 'bad') return fail(407, 'INVALID_APPLICATION_ID');

  if (method === 'account/list') {
    const search = (query.get('search') ?? '').toLowerCase();
    if (search.length < 3) return fail(407, 'NOT_ENOUGH_SEARCH_LENGTH');
    const exact = query.get('type') === 'exact';
    const found = PLAYERS.filter(({ nickname }) =>
      exact ? nickname.toLowerCase() === search : nickname.toLowerCase().startsWith(search),
    );
    return ok(
      found
        .slice(0, Number(query.get('limit') ?? 100))
        .map(({ account_id, nickname }) => ({ account_id, nickname })),
    );
  }

  if (method === 'encyclopedia/vehicles') {
    const limit = Number(query.get('limit') ?? 100);
    const page = Number(query.get('page_no') ?? 1);
    const items = VEHICLES.slice((page - 1) * limit, page * limit);
    return ok(Object.fromEntries(items.map((item) => [item.tank_id, item])), {
      count: items.length,
      total: VEHICLES.length,
      page_total: Math.ceil(VEHICLES.length / limit),
    });
  }

  const ids = (query.get('account_id') ?? '').split(',').map(Number);
  if (method === 'account/info' && ids.length > 1) {
    if (ids.length > 100) return fail(407, 'ACCOUNT_ID_LIST_LIMIT_EXCEEDED');
    const known = (id) => PLAYERS.find((item) => item.account_id === id && item.statistics.all) ?? null;
    return ok(Object.fromEntries(ids.map((id) => [id, known(id)])));
  }
  const [id] = ids;
  const found = PLAYERS.find(({ account_id }) => account_id === id);
  if (found?.nickname === 'Test_Down') return null;
  if (found?.nickname === 'Test_Limit') return fail(407, 'REQUEST_LIMIT_EXCEEDED');
  if (method === 'account/info') return ok({ [id]: found ?? null });
  if (method === 'tanks/stats') return ok({ [id]: found ? tanksOf(found) : null });
  return fail(404, 'METHOD_NOT_FOUND');
}

export function startMock(port = 4010) {
  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    const body = answer(pathname.replace(/^\/wot\/|\/$/g, ''), searchParams);
    response.writeHead(body ? 200 : 504, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body ?? {}));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await startMock();
  console.log('Заглушка API: http://127.0.0.1:4010/wot');
}
