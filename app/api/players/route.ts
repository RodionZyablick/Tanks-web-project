import { searchPlayers } from '@/lib/dossier/service';
import { cleanNickname, isNickname } from '@/lib/nickname';
import { PROBLEM_TEXT } from '@/lib/problems';

/** Подсказки для поиска: GET /api/players?q=karpo */
export async function GET(request: Request) {
  const query = cleanNickname(new URL(request.url).searchParams.get('q') ?? '');
  if (!isNickname(query)) {
    return Response.json({ players: [], message: 'Введите от 3 знаков ника.' }, { status: 400 });
  }
  const { players, problem } = await searchPlayers(query);
  if (!problem) return Response.json({ players });
  const { title, status } = PROBLEM_TEXT[problem];
  // Если нашлось сохранённое досье, подсказка полезна и без API
  return Response.json({ players, message: `${title}.` }, { status: players.length ? 200 : status });
}
