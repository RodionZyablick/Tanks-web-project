/**
 * Просит работающий сайт сделать ежедневные снимки. Эту команду запускает планировщик.
 * Запуск: npm run daily. Адрес сайта берётся из SITE_URL, секрет из CRON_SECRET.
 */
const site = process.env.SITE_URL || 'http://localhost:3000';
const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error('Впишите CRON_SECRET в .env.local.');
  process.exit(1);
}
try {
  const response = await fetch(new URL('/api/history/daily', site), {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  });
  console.log(response.status, await response.text());
  if (!response.ok) process.exitCode = 1;
} catch (error) {
  console.error(`Сайт ${site} не отвечает: ${error.cause?.code ?? error.message}`);
  process.exitCode = 1;
}
