'use client';

import { useState } from 'react';
import { resolveShot, SHELLS, SPREAD, type Shell, type Shot, type Verdict } from '@/lib/armor';

const PRESETS: { name: string; shot: Shot }[] = [
  { name: 'Прямой угол', shot: { angle: 0, armor: 100, penetration: 175, caliber: 100, shell: 'ap' } },
  { name: 'Ромбом', shot: { angle: 45, armor: 120, penetration: 175, caliber: 100, shell: 'ap' } },
  { name: 'Рикошет', shot: { angle: 75, armor: 100, penetration: 250, caliber: 100, shell: 'ap' } },
  { name: 'Тонкий борт', shot: { angle: 75, armor: 30, penetration: 175, caliber: 122, shell: 'ap' } },
];

const SLIDERS = [
  { key: 'angle', name: 'Угол от нормали', unit: '°', min: 0, max: 85, step: 1 },
  { key: 'armor', name: 'Толщина брони', unit: ' мм', min: 10, max: 300, step: 5 },
  { key: 'penetration', name: 'Пробитие снаряда', unit: ' мм', min: 50, max: 400, step: 5 },
  { key: 'caliber', name: 'Калибр', unit: ' мм', min: 20, max: 180, step: 1 },
] as const;

const same = (a: Shot, b: Shot) => (Object.keys(a) as (keyof Shot)[]).every((key) => a[key] === b[key]);

function explain(verdict: Verdict, shot: Shot, effective: number) {
  const metal = `На пути снаряда ${Math.round(effective)} мм.`;
  const worst = Math.round(shot.penetration * (1 - SPREAD));
  const top = Math.round(shot.penetration * (1 + SPREAD));
  switch (verdict) {
    case 'pierced':
      return { title: 'Пробитие', text: `${metal} Даже при худшем разбросе он пробьёт ${worst} мм.` };
    case 'maybe':
      return {
        title: 'Как повезёт',
        text: `${metal} Пробитие в этом выстреле будет от ${worst} до ${top} мм.`,
      };
    case 'blocked':
      return { title: 'Не пробил', text: `${metal} Даже при лучшем разбросе он пробьёт только ${top} мм.` };
    case 'ricochet':
      return {
        title: 'Рикошет',
        text: `Угол ${shot.angle}° слишком острый: снаряд отскочит, каким бы ни было пробитие.`,
      };
  }
}

const TRACE: Record<Verdict, string> = {
  pierced: '#ff8a5c',
  maybe: '#ffd9a8',
  blocked: '#fff',
  ricochet: '#fff',
};

function ShotPicture({ shot, verdict }: { shot: Shot; verdict: Verdict }) {
  const x = 300;
  const y = 190;
  const a = (shot.angle * Math.PI) / 180;
  const plate = 12 + shot.armor * 0.3;
  const size = 6 + shot.caliber * 0.09;
  const end =
    verdict === 'pierced'
      ? [640, y]
      : verdict === 'ricochet'
        ? [x - Math.cos(2 * a) * 330, y - Math.sin(2 * a) * 330]
        : [x + Math.min((plate / Math.cos(a)) * 0.6, 330), y];
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Схема попадания снаряда в плиту">
      <g transform={`rotate(${shot.angle} ${x} ${y})`}>
        <rect x={x} y="-260" width={plate} height="900" fill="#7a82ad" />
        <rect x={x} y="-260" width="5" height="900" fill="#dfe3ff" />
      </g>
      <path
        d={`M${x} ${y}L${(x - Math.cos(a) * 120).toFixed(2)} ${(y - Math.sin(a) * 120).toFixed(2)}`}
        stroke="#b9bfe0"
        strokeWidth="2"
        strokeDasharray="6 6"
      />
      <path
        d={`M0 ${y}H${x}L${end.map((value) => value!.toFixed(2)).join(' ')}`}
        fill="none"
        stroke={TRACE[verdict]}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d={`M90 ${y - size}h46q26 2 40 ${size}q-14 ${size - 2} -40 ${size}h-46z`} fill="#ffb36b" />
      <circle cx={x} cy={y} r="9" fill={TRACE[verdict]} />
    </svg>
  );
}

export function ArmorLab() {
  const [shot, setShot] = useState<Shot>(PRESETS[1]!.shot);
  const { verdict, effective } = resolveShot(shot);
  const { title, text } = explain(verdict, shot, effective);

  return (
    <section className="band" id="armor">
      <div className="w">
        <h2>Наклон брони решает исход выстрела</h2>
        <p>
          Чем острее угол, тем больше металла на пути снаряда. Наклоните плиту и смените снаряд: результат
          считается сразу.
        </p>
        <div className="lab">
          <div className="view">
            <ShotPicture shot={shot} verdict={verdict} />
            <div className="out" aria-live="polite">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
          <div className="ctl">
            <div className="set" role="group" aria-label="Готовые ситуации">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={same(preset.shot, shot)}
                  onClick={() => setShot(preset.shot)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
            {SLIDERS.map(({ key, name, unit, ...range }) => (
              <div key={key}>
                <label htmlFor={`shot-${key}`}>
                  {name} <output>{`${shot[key]}${unit}`}</output>
                </label>
                <input
                  type="range"
                  id={`shot-${key}`}
                  {...range}
                  value={shot[key]}
                  onChange={(event) => setShot({ ...shot, [key]: Number(event.target.value) })}
                />
              </div>
            ))}
            <div className="set" role="group" aria-label="Тип снаряда">
              {(Object.keys(SHELLS) as Shell[]).map((shell) => (
                <button
                  key={shell}
                  type="button"
                  aria-pressed={shell === shot.shell}
                  onClick={() => setShot({ ...shot, shell })}
                >
                  {SHELLS[shell].name}
                </button>
              ))}
            </div>
          </div>
        </div>
        <small>
          Упрощённая модель: разброс пробития ±25%, нормализация ББ 5° и БП 2°, рикошет от 70° (кумулятив от
          85°). Если калибр ББ или БП больше брони в три раза, рикошета нет. Экраны и падение пробития с
          дистанцией не учтены.
        </small>
      </div>
    </section>
  );
}
