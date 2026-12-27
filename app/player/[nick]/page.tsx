import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { after } from 'next/server';
import { Suspense } from 'react';
import { ArmorLab } from '@/components/ArmorLab';
import { ClassTabs } from '@/components/ClassTabs';
import { Career } from '@/components/dossier/Career';
import { Cars } from '@/components/dossier/Cars';
import { KeyTiles } from '@/components/dossier/KeyTiles';
import { Progress } from '@/components/dossier/Progress';
import { Records } from '@/components/dossier/Records';
import { Footer } from '@/components/Footer';
import { Hangar } from '@/components/Hangar';
import { HeroStage, StageButtons } from '@/components/HeroStage';
import { Message } from '@/components/Message';
import { Motion } from '@/components/Motion';
import { SiteNav } from '@/components/SiteNav';
import { StatCuts } from '@/components/StatCuts';
import { STATIC } from '@/lib/demo';
import { PHOTOS } from '@/lib/content/photos';
import { classesTitle, heroLine, tourLines } from '@/lib/dossier/copy';
import { getDossier } from '@/lib/dossier/service';
import { BATTLES, longDate, num, percent, words } from '@/lib/format';
import { recordView } from '@/lib/history/record';
import { hullNumber, isNickname } from '@/lib/nickname';
import { PROBLEM_TEXT } from '@/lib/problems';

type Props = { params: Promise<{ nick: string }> };

const SECTIONS = [
  { href: '#road', label: 'Карьера' },
  { href: '#progress', label: 'Прогресс' },
  { href: '#cars', label: 'Машины' },
  { href: '#hangar', label: 'Ангар' },
  { href: '#stat', label: 'Разбор' },
  { href: '#rec', label: 'Рекорды' },
  { href: '#classes', label: 'Классы' },
  { href: '#armor', label: 'Броня' },
];

async function load({ params }: Props) {
  const { nick } = await params;
  if (!isNickname(nick)) notFound();
  const result = await getDossier(nick);
  if (result.status === 'not_found') notFound();
  return { nick, result };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { nick, result } = await load(props);
  if (result.status !== 'ok') return { title: nick, robots: { index: false } };
  const { nickname, battles, winrate, avgDamage } = result.dossier;
  return {
    title: `${nickname}: досье игрока World of Tanks`,
    description: `${num(battles)} ${words(battles, BATTLES)}, ${percent(winrate)} побед, ${num(avgDamage)} среднего урона. Любимые машины, рекорды и разбор по классам.`,
    alternates: { canonical: `/player/${nickname}` },
  };
}

export default async function PlayerPage(props: Props) {
  const { nick, result } = await load(props);

  if (result.status === 'problem') {
    const { title, text } = PROBLEM_TEXT[result.problem];
    return <Message title={title} text={text} query={nick} />;
  }
  if (result.status === 'no_battles') {
    return (
      <Message
        title={`У ${result.nickname} пока нет боёв`}
        text="Аккаунт есть, но показывать нечего. Досье появится после первого случайного боя."
      />
    );
  }

  const { dossier: d, problem } = result;
  // Ник без учёта регистра один и тот же, а адрес у страницы должен быть один
  if (d.nickname !== nick) redirect(`/player/${d.nickname}`);

  // Запись истории не задерживает страницу и не ломает её при сбое базы
  after(() => recordView(d));

  const number = hullNumber(d.nickname);
  const cuts = [
    { name: 'Классы', items: d.byClass },
    { name: 'Уровни', items: d.byTier },
    { name: 'Нации', items: d.byNation },
  ];
  const profile = `https://worldoftanks.eu/ru/community/accounts/${d.accountId}-${d.nickname}/`;

  return (
    <>
      <SiteNav brand={d.nickname} links={SECTIONS} />
      <HeroStage
        number={number}
        tour={tourLines(d)}
        photo={<Image className="fallback" src={PHOTOS.is2.src} alt="" fill sizes="100vw" preload />}
      >
        <div className="w say">
          <h1 className={d.nickname.length > 11 ? 'long' : undefined}>{d.nickname}</h1>
          <p>{heroLine(d)}</p>
          <div className="act">
            <StageButtons />
            <a className="btn" href="#road">
              Открыть досье
            </a>
            {!STATIC && (
              <Link className="btn" href={`/compare?a=${d.nickname}`}>
                Сравнить
              </Link>
            )}
          </div>
        </div>
        <div className="key">
          <div className="w">
            <KeyTiles d={d} />
          </div>
        </div>
      </HeroStage>

      <main>
        {d.source === 'snapshot' && (
          <div className="w">
            <p className="note">
              Это сохранённые данные от {longDate(d.takenAt)}.{' '}
              {problem && !STATIC && `${PROBLEM_TEXT[problem].title}.`}
            </p>
          </div>
        )}
        <Career d={d} />
        <section className="band" id="progress">
          <div className="w">
            <h2>Как меняется игра {d.nickname}</h2>
            <Suspense fallback={<p className="note">Загружаем историю…</p>}>
              <Progress d={d} />
            </Suspense>
          </div>
        </section>
        <Cars d={d} />
        <Hangar
          number={number}
          gunNote={`За бой ${d.nickname} наносит в среднем ${num(d.avgDamage)} урона.`}
        />
        {d.byClass.length > 0 && (
          <section className="band" id="stat">
            <div className="w">
              <h2>{classesTitle(d)}</h2>
              <p>Переключите разрез и сравните, где боёв больше и где чаще приходит победа.</p>
              <StatCuts cuts={cuts} average={d.winrate} />
            </div>
          </section>
        )}
        <Records d={d} />
        <section className="band" id="classes">
          <div className="w">
            <h2>Пять классов и счёт {d.nickname} на каждом</h2>
            <p>Нажмите на силуэт: там работа класса в бою, типичная ошибка и результат аккаунта.</p>
            <ClassTabs byClass={d.byClass} />
          </div>
        </section>
        <ArmorLab />
      </main>

      <Footer>
        <p>
          {d.source === 'live' ? (
            <>
              Данные из API Wargaming, обновляются раз в 10 минут. Сверить можно с{' '}
              <a href={profile}>официальным профилем {d.nickname}</a>.
            </>
          ) : (
            <>
              Данные взяты из <a href={profile}>официального профиля {d.nickname}</a> {longDate(d.takenAt)}.
            </>
          )}{' '}
          {d.randomOnly
            ? 'Учтены только случайные бои.'
            : 'Wargaming не выделил случайные бои, поэтому учтены все режимы.'}
        </p>
      </Footer>
      <Motion />
    </>
  );
}
