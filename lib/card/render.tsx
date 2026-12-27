import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactNode } from 'react';
import type { Comparison } from '@/lib/dossier/compare';
import type { Dossier } from '@/lib/dossier/types';
import { BATTLES, num, percent, words } from '@/lib/format';
import { fit, known, listUpTo } from './text';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const COLOR = { bg: '#0d0f1e', ink: '#eef0ff', mute: '#b9bdd8', acc: '#a0a6ff', acc2: '#00bbcb' };
const PAD = 64;
const WIDTH = size.width - PAD * 2;

const file = (name: string) => readFile(join(process.cwd(), 'assets/card', name));
let assets: Promise<[Buffer, Buffer, string]> | undefined;
const load = () =>
  (assets ??= Promise.all([
    file('unbounded-700.ttf'),
    file('onest-500.ttf'),
    file('su152.jpg').then((photo) => `data:image/jpeg;base64,${photo.toString('base64')}`),
  ]));

/** Общая рамка: фото, затемнение, название сайта. Satori понимает только flex. */
async function draw(children: ReactNode) {
  const [display, text, photo] = await load();
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: COLOR.bg,
        color: COLOR.ink,
        fontFamily: 'Onest',
        fontSize: 30,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- в карточке нет next/image */}
      <img src={photo} alt="" {...size} style={{ position: 'absolute', top: 0, left: 0 }} />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          ...size,
          backgroundImage:
            'linear-gradient(0deg, rgba(13,15,30,.75) 0%, rgba(13,15,30,0) 50%), linear-gradient(90deg, rgba(13,15,30,.96) 0%, rgba(13,15,30,.8) 45%, rgba(24,22,70,.3) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: size.width,
          height: 10,
          backgroundImage: `linear-gradient(90deg, ${COLOR.acc}, ${COLOR.acc2})`,
        }}
      />
      {children}
    </div>,
    {
      ...size,
      fonts: [
        { name: 'Unbounded', data: display, weight: 700, style: 'normal' },
        { name: 'Onest', data: text, weight: 500, style: 'normal' },
      ],
      // Без этого карточку закэшируют на год, а статистика меняется каждый день
      headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
    },
  );
}

/** Столбец на всю карточку. Фрагменты Satori не раскрывает, поэтому строки лежат прямо в нём. */
const Column = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      width: '100%',
      height: '100%',
      padding: `54px ${PAD}px 50px`,
    }}
  >
    {children}
  </div>
);
const Title = ({ children, fontSize }: { children: string; fontSize: number }) => (
  <div style={{ display: 'flex', fontFamily: 'Unbounded', fontSize, lineHeight: 1.15 }}>{children}</div>
);
const Small = ({ children }: { children: string }) => (
  <div style={{ display: 'flex', color: COLOR.mute }}>{children}</div>
);

export const siteCard = () =>
  draw(
    <Column>
      <Small>World of Tanks</Small>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <Title fontSize={92}>Танковое</Title>
        <Title fontSize={92}>досье</Title>
      </div>
      <Small>Введите ник: карьера, любимые машины и рекорды игрока</Small>
    </Column>,
  );

export function playerCard(d: Dossier) {
  const stats = [
    { value: percent(d.winrate), label: 'побед' },
    { value: num(d.avgDamage), label: 'средний урон' },
    { value: num(d.battles), label: words(d.battles, BATTLES) },
    ...(d.rating > 0 ? [{ value: num(d.rating), label: 'рейтинг WoT' }] : []),
  ];
  const gap = 44;
  // Число занимает всю ширину плитки, если подпись под ним короче
  const valueSize = fit(stats.map((stat) => stat.value).join(''), WIDTH - gap * (stats.length - 1), 50);
  const favourites = [...d.tanks]
    .sort((x, y) => y.battles - x.battles)
    .slice(0, 3)
    .map((tank) => tank.name);
  const list = listUpTo(favourites, 46);
  return draw(
    <Column>
      <Small>Танковое досье · World of Tanks</Small>
      <Title fontSize={fit(d.nickname, WIDTH, 112)}>{d.nickname}</Title>
      <div style={{ display: 'flex', gap }}>
        {stats.map(({ value, label }, index) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div
              style={{
                display: 'flex',
                fontFamily: 'Unbounded',
                fontSize: valueSize,
                color: index === 0 ? COLOR.acc : COLOR.ink,
              }}
            >
              {known(value)}
            </div>
            <Small>{label}</Small>
          </div>
        ))}
      </div>
      <Small>{list ? known(`Чаще всего играет: ${list}`) : ' '}</Small>
    </Column>,
  );
}

export function duelCard(a: Dossier, b: Dossier, { metrics, score }: Comparison) {
  const shown = ['Доля побед', 'Средний урон', 'Рейтинг WoT'].flatMap(
    (label) => metrics.find((metric) => metric.label === label) ?? [],
  );
  const longest = a.nickname.length > b.nickname.length ? a.nickname : b.nickname;
  const half = (WIDTH - 60) / 2;
  const cell = (text: string, wins: boolean, end = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: end ? 'flex-end' : 'flex-start',
        width: 350,
        fontFamily: 'Unbounded',
        fontSize: 44,
        color: wins ? COLOR.acc : COLOR.ink,
      }}
    >
      {known(text)}
    </div>
  );
  const nickSize = fit(longest, half, 60);
  return draw(
    <Column>
      <Small>Танковое досье · сравнение игроков</Small>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title fontSize={nickSize}>{a.nickname}</Title>
        <Title fontSize={nickSize}>{b.nickname}</Title>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', color: COLOR.acc2 }}>
        <Title fontSize={92}>{`${score.a} : ${score.b}`}</Title>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {shown.map((metric) => (
          <div
            key={metric.label}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            {cell(metric.a.text, metric.leader === 'a')}
            <Small>{metric.label}</Small>
            {cell(metric.b.text, metric.leader === 'b', true)}
          </div>
        ))}
      </div>
    </Column>,
  );
}
