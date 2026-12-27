import { duelCard, siteCard } from '@/lib/card/render';
import { compare } from '@/lib/dossier/compare';
import { getDossier } from '@/lib/dossier/service';
import { isNickname } from '@/lib/nickname';

export { contentType, size } from '@/lib/card/render';
export const alt = 'Сравнение двух игроков: счёт, доля побед, средний урон и рейтинг';

export default async function CompareImage({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  if (!isNickname(a) || !isNickname(b)) return siteCard();
  const [left, right] = await Promise.all([getDossier(a), getDossier(b)]);
  if (left.status !== 'ok' || right.status !== 'ok') return siteCard();
  return duelCard(left.dossier, right.dossier, compare(left.dossier, right.dossier));
}
