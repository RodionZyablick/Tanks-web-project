import type { Dossier } from '@/lib/dossier/types';
import { longDate } from '@/lib/format';
import { pointOf, withCurrent, type Point } from '@/lib/history/progress';
import { historyEnabled, loadHistory } from '@/lib/history/store';
import { ProgressChart } from '../ProgressChart';

type History = { points: Point[]; simulated: boolean };

async function read(d: Dossier): Promise<History | null> {
  try {
    return await loadHistory(d.accountId, d.randomOnly);
  } catch (error) {
    console.error(`История ${d.nickname} не загружена: ${(error as Error).message}`);
    return null;
  }
}

/** Содержимое раздела «Прогресс». Сбой базы не мешает остальному досье. */
export async function Progress({ d }: { d: Dossier }) {
  if (!historyEnabled()) {
    return <p className="note">История на этом сайте пока не ведётся, поэтому графика здесь нет.</p>;
  }
  const history = await read(d);
  if (!history) {
    return <p className="note">Историю сейчас не удалось загрузить. Обновите страницу через минуту.</p>;
  }

  // В сохранённом досье средний урон округлён, поэтому к настоящим снимкам его не подмешиваем
  const points =
    d.source === 'live' || history.points.length === 0
      ? withCurrent(history.points, pointOf(d))
      : history.points;

  if (points.length < 2) {
    return (
      <p className="note">
        Пока есть одна точка: {longDate(points[0]!.day)}. График появится, когда добавится снимок за другой
        день.
      </p>
    );
  }
  return <ProgressChart points={points} simulated={history.simulated} />;
}
