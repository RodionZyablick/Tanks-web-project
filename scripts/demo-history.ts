/**
 * Заполняет встроенную базу выдуманной историей игрока Test_Tanker из заглушки API.
 * Запуск при остановленном сайте: npm run demo-history. В настоящий Postgres не пишет.
 */
import { connect, isEmbedded } from '../lib/history/connect.ts';

const url = process.env.DATABASE_URL?.trim() || 'pglite:.data/history';
if (!isEmbedded(url)) {
  console.error('DATABASE_URL указывает на настоящую базу. Выдуманные данные туда не записываются.');
  process.exit(1);
}

const DAYS = 120;
let seed = 1980;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const db = await connect(url);
await db.query(
  `insert into history_players (account_id, nickname) values (1, 'Test_Tanker') on conflict (account_id) do nothing`,
);
await db.query('delete from history_snapshots where account_id = 1');

// Идём назад от сегодняшних цифр заглушки, чтобы история сошлась с ними
let [battles, wins, damage, rating] = [10_000, 5200, 15_000_000, 6400];
let saved = 0;
for (let ago = 1; ago <= DAYS; ago++) {
  const played = random() < 0.25 ? 0 : Math.round(4 + random() * 22);
  const form = 0.535 + 0.05 * Math.sin(ago / 14);
  battles -= played;
  wins -= Math.round(played * (form + (random() - 0.5) * 0.2));
  damage -= Math.round(played * (1650 + 220 * Math.sin(ago / 14) + (random() - 0.5) * 500));
  rating -= played ? Math.round((random() - 0.38) * 14) : 0;
  // Изредка снимка нет: так бывает, если планировщик не сработал
  if (random() < 0.05) continue;
  const taken = new Date(Date.now() - ago * 86_400_000).toISOString();
  await db.query(
    `insert into history_snapshots
       (account_id, day, taken_at, random_only, battles, wins, damage, rating, simulated)
     values (1, $1, $2, true, $3, $4, $5, $6, true)`,
    [taken.slice(0, 10), taken, battles, wins, damage, rating],
  );
  saved++;
}
await db.close();
console.log(`Готово: ${saved} выдуманных снимков Test_Tanker.`);
