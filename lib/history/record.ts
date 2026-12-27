import 'server-only';
import type { Dossier } from '@/lib/dossier/types';
import { historyEnabled, saveSnapshot, trackPlayer } from './store';

/** Открытая страница ставит игрока на ежедневные снимки и сразу сохраняет его свежие цифры. */
export async function recordView(d: Dossier) {
  if (d.source !== 'live' || !historyEnabled()) return;
  try {
    await trackPlayer(d.accountId, d.nickname);
    await saveSnapshot(d);
  } catch (error) {
    console.error(`История ${d.nickname} не записана: ${(error as Error).message}`);
  }
}
