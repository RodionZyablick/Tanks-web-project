import { useId } from 'react';
import type { ClassId } from '@/lib/dossier/types';

type Shape = {
  wheels: number;
  left: number;
  right: number;
  hull: string;
  turret: string;
  /** Ствол: x, y, длина, толщина, наклон */
  gun: readonly [number, number, number, number, number];
};

const SHAPES: Record<ClassId, Shape> = {
  lt: {
    wheels: 5,
    left: 210,
    right: 690,
    hull: 'M185 236L275 186H680L712 236Z',
    turret: 'M360 186L392 142Q470 128 545 146L575 186Z',
    gun: [180, 154, 200, 11, 0],
  },
  mt: {
    wheels: 5,
    left: 150,
    right: 750,
    hull: 'M118 234L225 176H745L778 234Z',
    turret: 'M315 176Q325 108 430 100Q560 98 590 176Z',
    gun: [70, 132, 270, 14, 0],
  },
  ht: {
    wheels: 7,
    left: 110,
    right: 790,
    hull: 'M82 232L165 166H775L815 232Z',
    turret: 'M268 166L305 98Q335 80 430 78L575 88Q625 112 632 166Z',
    gun: [18, 116, 280, 20, 0],
  },
  td: {
    wheels: 6,
    left: 130,
    right: 770,
    hull: 'M92 234L190 186H760L796 234Z',
    turret: 'M190 186L345 116H640L745 186Z',
    gun: [10, 150, 270, 20, 0],
  },
  spg: {
    wheels: 6,
    left: 140,
    right: 760,
    hull: 'M110 234L190 188H750L785 234Z',
    turret: 'M455 188L490 82H735L752 188Z',
    gun: [190, 118, 310, 26, 17],
  },
};

/** Силуэт класса. Цвета приходят из CSS-переменных --a…--d кнопки. */
export function TankIcon({ kind }: { kind: ClassId }) {
  const clip = useId();
  const { wheels, left, right, hull, turret, gun } = SHAPES[kind];
  const [x, y, length, height, tilt] = gun;
  const step = (right - left - 104) / (wheels - 1);
  return (
    <svg viewBox="0 50 900 280" aria-hidden="true">
      <rect x={left} y="218" width={right - left} height="102" rx="51" fill="var(--c)" />
      <rect
        x={left + 7}
        y="225"
        width={right - left - 14}
        height="88"
        rx="44"
        fill="none"
        stroke="var(--d)"
        strokeWidth="4"
        strokeDasharray="9 7"
      />
      {Array.from({ length: wheels }, (_, index) => {
        const cx = left + 52 + step * index;
        return (
          <g key={index}>
            <circle cx={cx} cy="275" r="35" fill="var(--d)" />
            <circle cx={cx} cy="275" r="24" fill="var(--b)" />
            <circle cx={cx} cy="275" r="8" fill="var(--c)" />
          </g>
        );
      })}
      <g transform={`rotate(${tilt} ${x + length} ${y + height / 2})`}>
        <rect x={x} y={y} width={length + 30} height={height} fill="var(--b)" />
        <rect x={x} y={y} width={length + 30} height={height * 0.4} fill="var(--a)" />
        <rect x={x - 6} y={y - 5} width="40" height={height + 10} rx="3" fill="var(--d)" />
      </g>
      <path d={turret} fill="var(--a)" />
      <clipPath id={clip}>
        <path d={turret} />
      </clipPath>
      <path
        clipPath={`url(#${clip})`}
        d={`M0 ${y + height + 12}Q450 ${y + height - 8} 900 ${y - 14}V240H0Z`}
        fill="var(--b)"
      />
      <path d={hull} fill="var(--a)" />
      <path d={`M${left - 22} 216H${right + 18}L${right + 24} 236H${left - 34}Z`} fill="var(--b)" />
      <path d={`M${right - 190} 200h110M${right - 190} 208h110`} stroke="var(--d)" strokeWidth="3" />
    </svg>
  );
}
