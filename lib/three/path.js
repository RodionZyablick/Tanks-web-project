import * as T from 'three';

const M = T.MathUtils;

// Поворот танка, в котором его видно на первом экране
export const REST = Math.PI + 1.02;

// Точки пролёта в осях танка: угол вокруг него, расстояние, высота камеры и куда она смотрит.
// Между точками камера идёт по дуге, поэтому никогда не проходит сквозь броню.
const STOPS = [
  { a: -0.551, r: 13.6, y: 1.9, at: [0, 1.2, 0], off: [-0.23, -0.07] },
  { a: -1.12, r: 9, y: 0.95, at: [0.4, 1.15, -0.9], off: [-0.27, -0.03] },
  { a: -0.36, r: 10.4, y: 1.5, at: [2.6, 1.75, 0], off: [-0.24, 0] },
  { a: -2.42, r: 9.2, y: 4.4, at: [0.2, 1.5, 0], off: [-0.2, 0] },
];
export const LAST = STOPS.length - 1;

/** Положение камеры на пути q от 0 до LAST. На каждой точке камера ненадолго задерживается. */
export function flight(q, narrow, out) {
  const i = Math.min(LAST - 1, Math.floor(q)),
    f = M.smootherstep(q - i, 0.12, 0.88),
    a = STOPS[i],
    b = STOPS[i + 1],
    mix = (x, y) => x + (y - x) * f,
    far = (s) => (narrow ? (s === STOPS[0] ? 21.5 : s.r * 1.7) : s.r),
    // На узком экране подпись стоит под танком, на широком слева от него
    off = (s, k) => (narrow ? [-0.07, s === STOPS[0] ? -0.13 : 0.13][k] : s.off[k]),
    turn = REST + mix(a.a, b.a) * -1,
    r = mix(far(a), far(b));
  out.pos.set(Math.cos(turn) * r, mix(a.y, b.y), -Math.sin(turn) * r);
  const x = mix(a.at[0], b.at[0]),
    z = mix(a.at[2], b.at[2]);
  out.at.set(
    x * Math.cos(REST) + z * Math.sin(REST),
    mix(a.at[1], b.at[1]),
    z * Math.cos(REST) - x * Math.sin(REST),
  );
  out.off = [mix(off(a, 0), off(b, 0)), mix(off(a, 1), off(b, 1))];
  return out;
}
