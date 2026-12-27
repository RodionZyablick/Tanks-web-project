import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Message } from '@/components/Message';
import { findPlayers } from '@/lib/dossier/service';
import { cleanNickname, isNickname } from '@/lib/nickname';
import { PROBLEM_TEXT } from '@/lib/problems';

export const metadata: Metadata = { title: 'Поиск игрока', robots: { index: false } };

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = cleanNickname((Array.isArray(q) ? q[0] : q) ?? '');

  if (!isNickname(query)) {
    return (
      <Message
        title={query ? 'Такого ника не бывает' : 'Найдите игрока'}
        text="Ник состоит из латинских букв, цифр и подчёркиваний, от 3 до 24 знаков."
        query={query}
      />
    );
  }

  const { players, problem, exact } = await findPlayers(query);
  if (exact) redirect(`/player/${exact}`);

  if (problem) {
    const { title, text } = PROBLEM_TEXT[problem];
    return <Message title={title} text={text} query={query} />;
  }
  if (!players.length) {
    return (
      <Message
        title={`Игрок ${query} не найден`}
        text="На европейском сервере нет ников, которые так начинаются. Проверьте написание."
        query={query}
      />
    );
  }
  return (
    <Message
      title={`Ники на «${query}»`}
      text="Точного совпадения нет. Возможно, вы искали кого-то из этих игроков."
      query={query}
    >
      <ul className="found">
        {players.map((player) => (
          <li key={player}>
            <Link className="btn" href={`/player/${player}`} prefetch={false}>
              {player}
            </Link>
          </li>
        ))}
      </ul>
    </Message>
  );
}
