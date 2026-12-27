import * as T from 'three';

// Форма гусеницы. Её читают и сборщик модели, и сайт, поэтому она лежит отдельно
export const LINKS = 86;
export const TRACK_Z = 1.34;
export const WHEEL_R = 0.405;
export const WHEEL_X = [0, 1, 2, 3, 4, 5].map((i) => -2.25 + i * 0.9);
const curve = new T.CatmullRomCurve3(
  [
    [-2.3, 0.07],
    [-1.2, 0.06],
    [0, 0.06],
    [1.2, 0.06],
    [2.25, 0.07],
    [2.85, 0.3],
    [3.22, 0.62],
    [3.1, 0.93],
    [2.75, 1.0],
    [1.5, 0.945],
    [0, 0.93],
    [-1.5, 0.945],
    [-2.75, 0.98],
    [-3.12, 0.9],
    [-3.2, 0.6],
    [-2.85, 0.28],
  ].map((p) => new T.Vector3(p[0], p[1], 0)),
  true,
  'catmullrom',
  0.5,
);
export const PITCH = curve.getLength() / LINKS;

// Гусеница повторяет саму себя через каждое звено, поэтому хватает таблицы на один шаг
const STEPS = 24;
let table = null;
function poses() {
  if (table) return table;
  table = new Float32Array(LINKS * STEPS * 4);
  for (let i = 0; i < LINKS * STEPS; i++) {
    const p = curve.getPointAt(i / (LINKS * STEPS)),
      t = curve.getTangentAt(i / (LINKS * STEPS));
    // Звено лежит наружной стороной от катков: развёрнуто на пол-оборота к касательной
    table.set([p.x, p.y, -t.x, -t.y], i * 4);
  }
  return table;
}

/** Расставляет звенья InstancedMesh после того, как танк проехал d. */
export function layTrack(mesh, d, z) {
  const from = poses(),
    to = mesh.instanceMatrix.array,
    all = LINKS * STEPS,
    shift = Math.round((-d / PITCH) * STEPS);
  for (let i = 0; i < LINKS; i++) {
    const a = ((((i * STEPS + shift) % all) + all) % all) * 4,
      b = i * 16;
    to.fill(0, b, b + 16);
    to[b] = to[b + 5] = from[a + 2];
    to[b + 1] = from[a + 3];
    to[b + 4] = -from[a + 3];
    to[b + 10] = to[b + 15] = 1;
    to[b + 12] = from[a];
    to[b + 13] = from[a + 1];
    to[b + 14] = z;
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** Ставит опорные катки одного борта, повёрнутые на пройденный путь d. */
export function rollWheels(mesh, d, z) {
  const turn = new T.Matrix4().makeRotationZ(-d / WHEEL_R);
  WHEEL_X.forEach((x, i) => mesh.setMatrixAt(i, turn.setPosition(x, 0.5, z)));
  mesh.instanceMatrix.needsUpdate = true;
}
