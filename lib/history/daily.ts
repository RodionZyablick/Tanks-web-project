import 'server-only';
import { buildDossier } from '@/lib/dossier/build';
import { DEMO } from '@/lib/dossier/snapshots';
import { ACCOUNTS_PER_REQUEST, getAccounts } from '@/lib/wargaming/client';
import { pinPlayer, saveSnapshot, trackedPlayers } from './store';

export type DailyReport = { players: number; saved: number; skipped: number; failed: number };

/**
 * Снимает статистику всех отслеживаемых игроков. Повторный запуск в тот же день безопасен.
 * skipped: аккаунт удалён или без боёв, failed: API или база не ответили.
 */
export async function runDaily(): Promise<DailyReport> {
  await pinPlayer(DEMO.accountId, DEMO.nickname);
  const ids = await trackedPlayers(DEMO.accountId);
  const report: DailyReport = { players: ids.length, saved: 0, skipped: 0, failed: 0 };

  // Пачки идут по очереди, чтобы не упереться в лимит запросов ключа
  for (let start = 0; start < ids.length; start += ACCOUNTS_PER_REQUEST) {
    const batch = ids.slice(start, start + ACCOUNTS_PER_REQUEST);
    try {
      const accounts = await getAccounts(batch);
      const now = new Date();
      for (const id of batch) {
        const account = accounts[id];
        const dossier = account && buildDossier(account, [], [], now);
        if (!dossier) {
          report.skipped++;
          continue;
        }
        try {
          await saveSnapshot(dossier);
          report.saved++;
        } catch (error) {
          report.failed++;
          console.error(`История: снимок ${id} не записан, ${(error as Error).message}`);
        }
      }
    } catch (error) {
      report.failed += batch.length;
      console.error(`История: пачка из ${batch.length} игроков не загружена, ${(error as Error).message}`);
    }
  }
  return report;
}
