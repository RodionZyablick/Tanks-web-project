'use client';

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { BATTLES, longDate, num, percent, shortDate, signed, words } from '@/lib/format';
import { dayTime, daysBetween, inPeriod, periodSummary, type Point } from '@/lib/history/progress';
import { dayTicks, niceTicks } from '@/lib/history/scale';

type Metric = {
  name: string;
  title: string;
  of: (point: Point) => number;
  show: (value: number) => string;
  change: (value: number) => string;
  minStep: number;
};

const METRICS: Metric[] = [
  {
    name: 'Победы',
    title: 'Доля побед за всё время',
    of: (p) => (p.wins / p.battles) * 100,
    show: percent,
    change: (value) => `${signed(value, 2)} п. п.`,
    minStep: 0.01,
  },
  {
    name: 'Урон',
    title: 'Средний урон за всё время',
    of: (p) => p.damage / p.battles,
    show: num,
    change: (value) => signed(value, 0),
    minStep: 1,
  },
  {
    name: 'Рейтинг',
    title: 'Личный рейтинг',
    of: (p) => p.rating,
    show: num,
    change: (value) => signed(value, 0),
    minStep: 1,
  },
  {
    name: 'Бои',
    title: 'Всего боёв',
    of: (p) => p.battles,
    show: num,
    change: (value) => signed(value, 0),
    minStep: 1,
  },
];

const PERIODS = [
  { name: '30 дней', days: 30 },
  { name: '90 дней', days: 90 },
  { name: 'Вся история', days: null },
];

const HEIGHT = 300;
const PAD = { top: 16, right: 18, bottom: 34, left: 62 };

/** Нужны минимум две точки. */
export function ProgressChart({ points, simulated }: { points: Point[]; simulated: boolean }) {
  const [metric, setMetric] = useState(METRICS[0]!);
  const [days, setDays] = useState<number | null>(null);
  const span = daysBetween(points[0]!.day, points.at(-1)!.day);
  const periods = PERIODS.filter((period) => period.days === null || period.days < span);

  // После перерыва в снимках в коротком периоде может остаться одна точка, линию из неё не провести
  const selected = inPeriod(points, days);
  const shown = selected.length > 1 ? selected : points.slice(-2);
  const summary = periodSummary(shown)!;

  return (
    <>
      <p>
        С {longDate(summary.from)} по {longDate(summary.to)}{' '}
        {summary.battles > 0
          ? `сыграно ${num(summary.battles)} ${words(summary.battles, BATTLES)}.`
          : 'новых боёв не было.'}
      </p>
      <div className="facts" aria-live="polite">
        <div className="tile">
          <b className="num">{summary.winrate === null ? '—' : percent(summary.winrate)}</b>
          <span>побед в боях этого периода</span>
        </div>
        <div className="tile">
          <b className="num">{summary.avgDamage === null ? '—' : num(summary.avgDamage)}</b>
          <span>урона в среднем за бой этого периода</span>
        </div>
        <div className="tile">
          <b className="num">{signed(summary.rating, 0)}</b>
          <span>изменение личного рейтинга</span>
        </div>
      </div>

      <div className="picks">
        <div className="set" role="group" aria-label="Показатель">
          {METRICS.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item === metric}
              onClick={() => setMetric(item)}
            >
              {item.name}
            </button>
          ))}
        </div>
        {periods.length > 1 && (
          <div className="set" role="group" aria-label="Период">
            {periods.map((period) => (
              <button
                key={period.name}
                type="button"
                aria-pressed={period.days === days}
                onClick={() => setDays(period.days)}
              >
                {period.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <figure className="tile chart">
        <figcaption>
          <b>{metric.title}</b>
          <span>
            {metric.show(metric.of(shown.at(-1)!))}, за период{' '}
            {metric.change(metric.of(shown.at(-1)!) - metric.of(shown[0]!))}
          </span>
          {simulated && <em>Выдуманные данные для проверки сайта</em>}
        </figcaption>
        <Line key={`${metric.name} ${days}`} points={shown} metric={metric} />
        <details>
          <summary>Показать таблицей</summary>
          <div className="scroll" tabIndex={0} role="region" aria-label="Таблица снимков">
            <table>
              <thead>
                <tr>
                  <th scope="col">Дата</th>
                  {METRICS.map((item) => (
                    <th scope="col" key={item.name}>
                      {item.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.toReversed().map((point) => (
                  <tr key={point.day}>
                    <th scope="row">{shortDate(point.day)}</th>
                    {METRICS.map((item) => (
                      <td key={item.name}>{item.show(item.of(point))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </figure>
    </>
  );
}

function Line({ points, metric }: { points: Point[]; metric: Metric }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, []);

  const values = points.map(metric.of);
  const { ticks, digits } = niceTicks(values, metric.minStep);
  const low = ticks[0]!;
  const high = ticks.at(-1)!;
  const start = dayTime(points[0]!.day);
  const span = dayTime(points.at(-1)!.day) - start;
  const x = (day: string) => PAD.left + ((dayTime(day) - start) / span) * (width - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + ((high - value) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);

  const dots = points.map((point, i) => ({ x: x(point.day), y: y(values[i]!) }));
  const path = dots.map((dot, i) => `${i ? 'L' : 'M'}${dot.x.toFixed(1)} ${dot.y.toFixed(1)}`).join('');
  const last = points.length - 1;
  const dates = dayTicks(points[0]!.day, points[last]!.day, width < 520 ? 3 : 5);
  const tick = (value: number) =>
    metric.show === percent
      ? `${value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`
      : num(value);

  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const frame = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - frame.left) / frame.width) * width;
    let nearest = 0;
    dots.forEach((dot, i) => {
      if (Math.abs(dot.x - at) < Math.abs(dots[nearest]!.x - at)) nearest = i;
    });
    setActive(nearest);
  };
  const step = (event: KeyboardEvent) => {
    const now = active ?? last;
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, next)));
  };

  const current = active ?? last;
  const dot = dots[current]!;
  const reading = `${longDate(points[current]!.day)}: ${metric.show(values[current]!)}`;

  return (
    <div
      className="plot"
      ref={box}
      tabIndex={0}
      role="slider"
      aria-label={`${metric.title}. Стрелки переключают даты`}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={current}
      aria-valuetext={reading}
      onKeyDown={step}
      onFocus={() => setActive((now) => now ?? last)}
      onBlur={() => setActive(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        aria-hidden="true"
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setActive(null)}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} />
            <text x={PAD.left - 10} y={y(value)} dy="0.35em" textAnchor="end">
              {tick(value)}
            </text>
          </g>
        ))}
        {dates.map((day, i) => (
          <text
            key={day}
            x={x(day)}
            y={HEIGHT - 8}
            textAnchor={i === 0 ? 'start' : i === dates.length - 1 ? 'end' : 'middle'}
          >
            {shortDate(day)}
          </text>
        ))}
        {active !== null && (
          <line className="cross" x1={dot.x} x2={dot.x} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
        )}
        <path d={path} />
        {/* На короткой истории видно каждый снимок, на длинной точки слились бы в полосу */}
        {points.length <= 14 && dots.map((item) => <circle key={item.x} cx={item.x} cy={item.y} r="4" />)}
        <circle cx={dot.x} cy={dot.y} r="6" />
      </svg>
      {active !== null && (
        <div
          className={dot.x > width / 2 ? 'tip left' : 'tip'}
          style={{ left: `${(dot.x / width) * 100}%`, top: `${(PAD.top / HEIGHT) * 100}%` }}
          aria-hidden="true"
        >
          <b>{metric.show(values[current]!)}</b>
          <span>{longDate(points[current]!.day)}</span>
        </div>
      )}
    </div>
  );
}
