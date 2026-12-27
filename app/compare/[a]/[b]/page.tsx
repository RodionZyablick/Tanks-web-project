import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { after } from 'next/server';
import { Backdrop } from '@/components/dossier/Backdrop';
import { Duel } from '@/components/dossier/Duel';
import { Footer } from '@/components/Footer';
import { Message } from '@/components/Message';
import { Motion } from '@/components/Motion';
import { PlayerSearch } from '@/components/PlayerSearch';
import { SiteNav } from '@/components/SiteNav';
import { compare, duelTitle, ENOUGH } from '@/lib/dossier/compare';
import { getDossier } from '@/lib/dossier/service';
import type { Dossier } from '@/lib/dossier/types';
import { longDate, num, percent } from '@/lib/format';
import { recordView } from '@/lib/history/record';
import { isNickname } from '@/lib/nickname';
import { PROBLEM_TEXT } from '@/lib/problems';

type Props = { params: Promise<{ a: string; b: string }> };

async function load({ params }: Props) {
  const { a, b } = await params;
  if (!isNickname(a) || !isNickname(b)) notFound();
  if (a.toLowerCase() === b.toLowerCase()) redirect(`/compare?a=${a}`);
  const [left, right] = await Promise.all([getDossier(a), getDossier(b)]);
  return { a, b, left, right };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { a, b, left, right } = await load(props);
  if (left.status !== 'ok' || right.status !== 'ok')
    return { title: `${a} и ${b}: сравнение`, robots: { index: false } };
  const [x, y] = [left.dossier, right.dossier];
  const side = (d: Dossier) =>
    `${d.nickname}: ${percent(d.winrate)} побед, ${num(d.avgDamage)} среднего урона`;
  return {
    title: `${x.nickname} и ${y.nickname}: сравнение игроков World of Tanks`,
    description: `${side(x)}. ${side(y)}.`,
    alternates: { canonical: `/compare/${x.nickname}/${y.nickname}` },
  };
}

export default async function ComparePage(props: Props) {
  const { a, b, left, right } = await load(props);

  // Если одно досье не открылось, говорим какое и предлагаем заменить именно его
  for (const [nick, other, result] of [
    [b, a, right],
    [a, b, left],
  ] as const) {
    if (result.status === 'ok') continue;
    if (result.status === 'problem') {
      const { title, text } = PROBLEM_TEXT[result.problem];
      return <Message title={title} text={text} query={nick} versus={other} />;
    }
    return result.status === 'no_battles' ? (
      <Message
        title={`У ${result.nickname} пока нет боёв`}
        text={`Сравнивать нечего. Выберите другого соперника для ${other}.`}
        versus={other}
      />
    ) : (
      <Message
        title={`Игрок ${nick} не найден`}
        text={`Проверьте ник или выберите другого соперника для ${other}.`}
        query={nick}
        versus={other}
      />
    );
  }
  if (left.status !== 'ok' || right.status !== 'ok') return null;

  const [x, y] = [left.dossier, right.dossier];
  if (x.nickname !== a || y.nickname !== b) redirect(`/compare/${x.nickname}/${y.nickname}`);
  after(() => Promise.all([recordView(x), recordView(y)]));

  const result = compare(x, y);
  const names: [string, string] = [x.nickname, y.nickname];
  const saved = [x, y].filter((d) => d.source === 'snapshot');

  return (
    <>
      <SiteNav
        brand="Сравнение"
        links={[
          { href: '#score', label: 'Показатели' },
          { href: '#by-class', label: 'Классы' },
          ...(result.tanks.length ? [{ href: '#common', label: 'Общие машины' }] : []),
          { href: '#rival', label: 'Другой соперник' },
        ]}
      />
      <header className="par versus">
        <Backdrop photo="ht" />
        <div className="w">
          <h1 className="sr">
            {x.nickname} и {y.nickname}: сравнение игроков
          </h1>
          <div
            className="pair"
            style={{ '--n': Math.max(x.nickname.length, y.nickname.length) } as CSSProperties}
          >
            {([x, y] as const).map((d, index) => (
              <Link key={d.nickname} href={`/player/${d.nickname}`} className={index ? 'b' : 'a'}>
                <b className="num">{d.nickname}</b>
                <span>открыть досье</span>
              </Link>
            ))}
            <p className="num total">
              <span className="sr">Счёт по показателям: </span>
              {result.score.a} : {result.score.b}
            </p>
          </div>
        </div>
      </header>

      <main>
        <section className="band" id="score">
          <div className="w">
            <h2>{duelTitle(x, y, result)}</h2>
            <p>
              Знак ▲ стоит у лучшего значения. Число боёв в счёт не идёт: больше боёв не значит лучше игра.
            </p>
            {result.mixedModes && (
              <p className="note">
                Для одного из игроков Wargaming не выделил случайные бои, у него учтены все режимы.
              </p>
            )}
            {saved.map((d) => (
              <p className="note" key={d.nickname}>
                Данные {d.nickname} сохранены {longDate(d.takenAt)}, с тех пор они могли измениться.
              </p>
            ))}
            <Duel names={names} rows={result.metrics} caption="Показатели двух игроков" label="Показатель" />
          </div>
        </section>
        {result.classes.length > 0 && (
          <section className="band" id="by-class">
            <div className="w">
              <h2>Доля побед по классам</h2>
              <p>Лучший отмечен, только если у обоих на классе от {ENOUGH} боёв.</p>
              <Duel names={names} rows={result.classes} caption="Доля побед по классам" label="Класс" />
            </div>
          </section>
        )}
        {result.tanks.length > 0 && (
          <section className="band" id="common">
            <div className="w">
              <h2>Машины, на которых играли оба</h2>
              <p>Доля побед на одной и той же технике. Выше стоят машины, которые обкатаны у обоих.</p>
              <Duel names={names} rows={result.tanks} caption="Доля побед на общих машинах" label="Машина" />
            </div>
          </section>
        )}
        <section className="band" id="rival">
          <div className="w">
            <h2>Сравнить {x.nickname} с другим игроком</h2>
            <div className="gap">
              <PlayerSearch versus={x.nickname} />
            </div>
          </div>
        </section>
      </main>
      <Footer>
        <p>Данные из API Wargaming, обновляются раз в 10 минут.</p>
      </Footer>
      <Motion />
    </>
  );
}
