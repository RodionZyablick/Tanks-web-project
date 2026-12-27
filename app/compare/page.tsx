import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Message } from '@/components/Message';
import { findPlayers } from '@/lib/dossier/service';
import { cleanNickname, isNickname } from '@/lib/nickname';
import { PROBLEM_TEXT } from '@/lib/problems';

export const metadata: Metadata = {
  title: 'Сравнение двух игроков World of Tanks',
  description: 'Выберите двух игроков и сравните долю побед, урон, классы и общие машины.',
  alternates: { canonical: '/compare' },
};

type Query = string | string[] | undefined;
type Props = { searchParams: Promise<{ a?: Query; b?: Query }> };

const one = (value: Query) => cleanNickname((Array.isArray(value) ? value[0] : value) ?? '');
const RULE = 'Ник состоит из латинских букв, цифр и подчёркиваний, от 3 до 24 знаков.';

/** Выбор игроков по очереди: сначала первый (?a=), затем соперник (?a=&b=). */
export default async function ComparePicker({ searchParams }: Props) {
  const query = await searchParams;
  const a = one(query.a);
  const b = one(query.b);

  // Первый игрок ещё не выбран точно: ищем его
  const first = !isNickname(a) ? undefined : (await findPlayers(a)).exact;
  const asked = first ? b : a;
  const versus = first ?? '';
  const who = first ? `Соперник для ${first}` : 'Кого сравниваем';

  if (!asked) {
    return (
      <Message
        title={who}
        text={first ? 'Введите ник второго игрока.' : 'Введите ник первого игрока, потом выберем соперника.'}
        versus={versus}
      />
    );
  }
  if (!isNickname(asked)) {
    return <Message title="Такого ника не бывает" text={RULE} query={asked} versus={versus} />;
  }
  if (first && asked.toLowerCase() === first.toLowerCase()) {
    return <Message title={who} text="Это тот же игрок. Введите ник соперника." versus={versus} />;
  }

  const { players, problem, exact } = await findPlayers(asked);
  if (first && exact) redirect(`/compare/${first}/${exact}`);
  if (problem) {
    const { title, text } = PROBLEM_TEXT[problem];
    return <Message title={title} text={text} query={asked} versus={versus} />;
  }
  const others = players.filter((player) => player !== first);
  if (!others.length) {
    return (
      <Message
        title={`Игрок ${asked} не найден`}
        text="На европейском сервере нет ников, которые так начинаются. Проверьте написание."
        query={asked}
        versus={versus}
      />
    );
  }
  return (
    <Message
      title={`Ники на «${asked}»`}
      text={first ? `Точного совпадения нет. Выберите соперника для ${first}.` : 'Выберите первого игрока.'}
      query={asked}
      versus={versus}
    >
      <ul className="found">
        {others.map((player) => (
          <li key={player}>
            <Link
              className="btn"
              href={first ? `/compare/${first}/${player}` : `/compare?a=${player}`}
              prefetch={false}
            >
              {player}
            </Link>
          </li>
        ))}
      </ul>
    </Message>
  );
}
