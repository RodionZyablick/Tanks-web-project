import { createHash, timingSafeEqual } from 'node:crypto';
import { runDaily } from '@/lib/history/daily';
import { historyEnabled } from '@/lib/history/store';
import { hasKey } from '@/lib/wargaming/client';

export const maxDuration = 300;

const digest = (text: string) => createHash('sha256').update(text).digest();

function allowed(request: Request, secret: string) {
  const sent = request.headers.get('authorization') ?? '';
  return timingSafeEqual(digest(sent), digest(`Bearer ${secret}`));
}

/** Ежедневные снимки: POST с заголовком Authorization: Bearer CRON_SECRET. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return Response.json({ message: 'Не задан CRON_SECRET.' }, { status: 503 });
  if (!allowed(request, secret)) return Response.json({ message: 'Неверный секрет.' }, { status: 401 });
  if (!historyEnabled()) return Response.json({ message: 'Не задан DATABASE_URL.' }, { status: 503 });
  if (!hasKey()) return Response.json({ message: 'Не задан WARGAMING_APP_ID.' }, { status: 503 });
  try {
    const report = await runDaily();
    // Код ошибки нужен планировщику: по нему видно, что запуск надо повторить
    return Response.json(report, { status: report.failed ? 502 : 200 });
  } catch (error) {
    console.error('История: ежедневный запуск не удался.', error);
    return Response.json({ message: 'База данных не отвечает.' }, { status: 502 });
  }
}
