import { playerCard, siteCard } from '@/lib/card/render';
import { getDossier } from '@/lib/dossier/service';
import { isNickname } from '@/lib/nickname';

export { contentType, size } from '@/lib/card/render';
export const alt = 'Карточка игрока: доля побед, средний урон, бои и рейтинг';

export default async function PlayerImage({ params }: { params: Promise<{ nick: string }> }) {
  const { nick } = await params;
  const result = isNickname(nick) ? await getDossier(nick) : null;
  // Нет игрока или API молчит: отдаём карточку сайта, а не сломанную картинку
  return result?.status === 'ok' ? playerCard(result.dossier) : siteCard();
}
