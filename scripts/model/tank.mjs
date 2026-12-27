import * as T from 'three';
import { PITCH, TRACK_Z, WHEEL_R, WHEEL_X } from '../../lib/three/track.js';
import { box, cyl, ring, slab, tube, wedge } from './shapes.mjs';

const H = Math.PI / 2;
const { smoothstep } = T.MathUtils;

/**
 * Танк из деталей. Возвращает узлы: { имя: { at, parent, pieces: [{ geo, kind }] } }.
 * Начало координат стоит на земле под центром машины, нос смотрит по +X.
 */
export function tank() {
  const nodes = {};
  const node = (name, parent = null, at = [0, 0, 0]) => (nodes[name] = { parent, at, pieces: [] });
  const add = (name, geo, kind, at = [0, 0, 0], turn = [0, 0, 0]) => {
    const flat = geo.index ? geo.toNonIndexed() : geo;
    const m = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(...turn)),
      new T.Vector3(1, 1, 1),
    );
    nodes[name].pieces.push({ geo: flat, kind, matrix: m });
  };
  const both = (make) => [-1, 1].forEach(make);

  hull();
  turret();
  gun();
  running();
  return nodes;

  function hull() {
    node('hull');
    add('hull', wedge([-2.75, 2.35, 0.98], [-3.05, 3.05, 0.98], 0.42, 1.02, 0.03), 'steel');
    add('hull', wedge([-3.1, 3.05, 1.55], [-2.75, 1.75, 1.2], 1.02, 1.62, 0.028), 'steel');
    // Сварные швы по стыкам лобовых листов
    add('hull', tube(wave([3.06, 1.03, -1.5], [3.06, 1.03, 1.5]), 0.022, 60), 'steel');
    both((s) => add('hull', tube(wave([3.02, 1.05, s * 1.53], [1.78, 1.6, s * 1.2]), 0.017, 45), 'steel'));
    both((s) => {
      add('hull', box(6.5, 0.045, 0.74), 'steel', [0, 1.05, s * 1.36]);
      add('hull', box(0.5, 0.045, 0.74), 'steel', [3.42, 0.95, s * 1.36], [0, 0, -0.45]);
      add('hull', box(0.45, 0.045, 0.74), 'steel', [-3.4, 0.97, s * 1.36], [0, 0, 0.4]);
      // Подкрылки, петли и болты
      add('hull', box(6.3, 0.09, 0.02), 'steel', [0, 1.0, s * 1.72]);
      for (let i = 0; i < 16; i++) bolt([-3 + i * 0.4, 1.0, s * 1.735], [s * H, 0, 0], 0.018);
      for (const x of [2.1, 2.9, -2.9])
        add('hull', wedge([-0.16, 0.12, 0.012], [-0.02, 0.02, 0.012], 0, 0.2, 0.004), 'steel', [
          x,
          1.07,
          s * 1.66,
        ]);
      for (const x of [-1.9, -0.55, 0.8]) {
        add('hull', box(1.05, 0.27, 0.3, 0.02), 'steel', [x, 1.21, s * 1.56]);
        add('hull', box(1.08, 0.03, 0.33), 'steel', [x, 1.35, s * 1.56]);
        for (const q of [-0.3, 0.3]) {
          add('hull', box(0.06, 0.12, 0.03), 'dark', [x + q, 1.27, s * 1.725]);
          add('hull', cyl(0.012, 0.012, 0.09, 8), 'dark', [x + q, 1.2, s * 1.735], [0, 0, H]);
        }
        for (const q of [-0.42, 0, 0.42]) bolt([x + q, 1.37, s * 1.5], [0, 0, 0], 0.016);
      }
      for (const x of [-3.3, -2.8]) {
        add('hull', cyl(0.2, 0.2, 0.46, 24), 'steel', [x, 1.42, s * 0.62], [H, 0, 0]);
        for (const q of [-0.14, 0, 0.14]) add('hull', ring(0.203, 0.012), 'dark', [x, 1.42, s * 0.62 + q]);
        add('hull', cyl(0.035, 0.035, 0.05, 10), 'dark', [x, 1.63, s * 0.62]);
      }
      // Фары в защитной скобе
      add('hull', cyl(0.13, 0.1, 0.13), 'dark', [2.62, 1.36, s], [0, 0, -H]);
      add('hull', cyl(0.105, 0.105, 0.02), 'glass', [2.695, 1.36, s], [0, 0, -H]);
      add('hull', ring(0.118, 0.016), 'steel', [2.7, 1.36, s], [0, H, 0]);
      for (const q of [-0.17, 0.17])
        add(
          'hull',
          tube(
            [
              [2.45, 1.24, s + q],
              [2.62, 1.5, s + q],
              [2.86, 1.44, s + q],
              [2.9, 1.1, s + q],
            ],
            0.013,
            18,
          ),
          'dark',
        );
      // Буксирные крюки спереди и сзади
      add('hull', ring(0.1, 0.032, 20), 'dark', [2.95, 0.85, s * 0.62]);
      add('hull', box(0.1, 0.2, 0.16), 'steel', [2.84, 0.86, s * 0.62]);
      add('hull', ring(0.09, 0.028, 20), 'dark', [-3.05, 0.8, s * 0.62]);
      add('hull', cyl(0.075, 0.09, 0.5), 'dark', [-3.05, 1.2, s * 0.3], [0, 0, 1.2]);
      add('hull', cyl(0.055, 0.055, 0.02), 'rubber', [-3.29, 1.29, s * 0.3], [0, 0, 1.2]);
      const cable = [
        [2.1, 1.52, s * 0.75],
        [1.2, 1.67, s * 1.12],
        [-0.5, 1.66, s * 1.15],
        [-1.9, 1.67, s * 1.05],
        [-2.4, 1.68, s * 0.7],
      ];
      add('hull', tube(cable, 0.026, 32), 'dark');
      for (const [x, y, z] of [cable[0], cable[4]])
        add('hull', ring(0.055, 0.018, 16), 'dark', [x, y + 0.02, z], [H, 0, 0]);
      for (const x of [0.9, -0.9]) add('hull', box(0.05, 0.05, 0.12), 'dark', [x, 1.67, s * 1.13]);
    });
    // Запасные траки на лбу
    for (let i = 0; i < 5; i++) {
      const z = -0.46 + i * 0.23;
      add('hull', box(0.55, 0.07, 0.2), 'track', [2.48, 1.31, z], [0, 0, -0.43]);
      for (const q of [-0.13, 0.13])
        add('hull', box(0.06, 0.06, 0.19), 'track', [2.51 + q * 0.91, 1.36 - q * 0.42, z], [0, 0, -0.43]);
    }
    add('hull', box(0.05, 0.03, 1.25), 'steel', [2.53, 1.41, 0], [0, 0, -0.43]);
    // Люк и приборы механика-водителя
    add('hull', cyl(0.27, 0.27, 0.05), 'steel', [1.42, 1.64, 0.55]);
    add('hull', ring(0.27, 0.014), 'steel', [1.42, 1.63, 0.55], [H, 0, 0]);
    add('hull', box(0.2, 0.08, 0.1), 'dark', [1.62, 1.68, 0.55]);
    add('hull', box(0.015, 0.045, 0.16), 'glass', [1.725, 1.68, 0.55]);
    // Моторный отсек: рама, жалюзи, болты
    add('hull', box(1.12, 0.03, 1.66), 'steel', [-2.07, 1.63, 0]);
    for (let i = 0; i < 11; i++)
      add('hull', box(0.05, 0.05, 0.7), 'dark', [-1.62 - i * 0.09, 1.655, 0.39], [0, 0, 0.5]);
    for (let i = 0; i < 11; i++)
      add('hull', box(0.05, 0.05, 0.7), 'dark', [-1.62 - i * 0.09, 1.655, -0.39], [0, 0, 0.5]);
    for (let i = 0; i < 6; i++) both((s) => bolt([-1.57 - i * 0.2, 1.65, s * 0.79], [0, 0, 0], 0.017));
    // Лопата на полке
    add('hull', cyl(0.022, 0.022, 1.35, 8), 'wood', [-0.2, 1.42, 1.38], [0, 0, H]);
    add('hull', box(0.3, 0.025, 0.2), 'dark', [0.62, 1.42, 1.38]);
    add('hull', cyl(1.12, 1.16, 0.08, 56), 'dark', [0.2, 1.65, 0]);
    // Лом с другого борта
    add('hull', cyl(0.018, 0.018, 1.6, 8), 'dark', [0, 1.42, -1.38], [0, 0, H]);
  }

  function turret() {
    node('turret', null, [0.2, 1.68, 0]);
    const lathe = new T.LatheGeometry(
      new T.SplineCurve(
        [
          [1.02, 0],
          [1.15, 0.06],
          [1.17, 0.2],
          [1.08, 0.4],
          [0.86, 0.58],
          [0.5, 0.68],
          [0.001, 0.71],
        ].map((p) => new T.Vector2(...p)),
      ).getPoints(18),
      72,
    );
    const p = lathe.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      // Литьё неровное: лёгкая волна по поверхности ловит блики
      const rough = 1 + 0.006 * Math.sin(x * 11 + y * 7) * Math.cos(z * 9 - y * 5);
      p.setX(i, x * (x > 0 ? 1.22 : 1.3) * rough);
      p.setZ(i, z * (1 - 0.13 * smoothstep(x, 0, 1.2)) * rough);
    }
    lathe.computeVertexNormals();
    seal(lathe, 72);
    add('turret', lathe, 'steel');
    add('turret', wedge([-1.95, -1.1, 0.74], [-1.9, -1, 0.7], 0.1, 0.52, 0.03), 'steel');
    // Командирская башенка с приборами по кругу
    add('turret', cyl(0.33, 0.36, 0.2, 36), 'steel', [-0.3, 0.74, 0.42]);
    add('turret', cyl(0.27, 0.27, 0.05, 32), 'dark', [-0.3, 0.86, 0.42]);
    add('turret', box(0.18, 0.03, 0.03), 'steel', [-0.3, 0.9, 0.42]);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const at = [-0.3 + Math.cos(a) * 0.33, 0.79, 0.42 + Math.sin(a) * 0.33];
      add('turret', box(0.1, 0.06, 0.13), 'glass', at, [0, -a, 0]);
      add('turret', box(0.13, 0.02, 0.17), 'steel', [at[0], 0.83, at[2]], [0, -a, 0]);
    }
    // Люк заряжающего, вентилятор, перископ
    add('turret', cyl(0.27, 0.27, 0.06, 32), 'steel', [-0.25, 0.69, -0.45]);
    add('turret', ring(0.27, 0.02), 'dark', [-0.25, 0.72, -0.45], [H, 0, 0]);
    add('turret', box(0.16, 0.03, 0.03), 'dark', [-0.2, 0.735, -0.45], [0, 0.6, 0]);
    both((s) => add('turret', box(0.09, 0.05, 0.06), 'dark', [-0.53, 0.7, -0.45 + s * 0.1]));
    add('turret', cyl(0.1, 0.12, 0.16), 'steel', [0.5, 0.66, -0.4]);
    add('turret', box(0.012, 0.05, 0.1), 'glass', [0.6, 0.68, -0.4]);
    add('turret', cyl(0.13, 0.17, 0.09), 'steel', [-0.85, 0.6, 0]);
    both((s) => {
      const rail = [
        [0.35, 0.38, s * 1.02],
        [0.3, 0.42, s * 1.15],
        [-0.1, 0.43, s * 1.2],
        [-0.55, 0.42, s * 1.12],
        [-0.6, 0.38, s * 0.98],
      ];
      add('turret', tube(rail, 0.02), 'dark');
      add('turret', cyl(0.045, 0.045, 0.1, 12), 'steel', [0.75, 0.5, s * 0.55], [s * 0.5, 0, -0.5]);
      for (let i = 0; i < 4; i++) bolt([-1.2 - i * 0.2, 0.53, s * 0.6], [0, 0, 0], 0.018, 'turret');
    });
    // Ящик и скатка брезента на корме башни
    add('turret', box(0.3, 0.26, 1.1, 0.02), 'steel', [-2.1, 0.3, 0]);
    add('turret', cyl(0.1, 0.1, 1.15, 16), 'wood', [-2.08, 0.52, 0], [H, 0, 0]);
    for (const z of [-0.35, 0.35]) add('turret', ring(0.105, 0.012, 20), 'dark', [-2.08, 0.52, z]);
    // Зенитный пулемёт и антенна
    add('turret', cyl(0.03, 0.04, 0.32, 10), 'dark', [-0.3, 1.02, 0.42]);
    add('turret', box(0.62, 0.12, 0.1), 'dark', [-0.25, 1.2, 0.42]);
    add('turret', cyl(0.022, 0.022, 0.9, 10), 'dark', [0.45, 1.22, 0.42], [0, 0, H]);
    add('turret', cyl(0.036, 0.036, 0.12, 10), 'dark', [0.86, 1.22, 0.42], [0, 0, H]);
    add('turret', box(0.18, 0.2, 0.13), 'steel', [-0.15, 1.16, 0.55]);
    both((s) => add('turret', box(0.03, 0.14, 0.03), 'dark', [-0.6, 1.16, 0.42 + s * 0.05]));
    add('turret', cyl(0.006, 0.016, 2.1, 6), 'dark', [-0.95, 1.5, -0.55], [0, 0, 0.08]);
    add('turret', cyl(0.045, 0.055, 0.1, 12), 'dark', [-0.88, 0.53, -0.55]);
  }

  function gun() {
    node('gun', 'turret', [1.22, 0.3, 0]);
    add('gun', cyl(0.3, 0.3, 0.82, 40), 'steel', [0.05, 0, 0], [H, 0, 0]);
    add('gun', cyl(0.17, 0.25, 0.5, 32), 'steel', [0.42, 0, 0], [0, 0, -H]);
    add('gun', ring(0.18, 0.018), 'dark', [0.66, 0, 0], [0, H, 0]);
    add('gun', cyl(0.035, 0.045, 0.24, 14), 'dark', [0.38, 0.05, -0.31], [0, 0, -H]);
    add('gun', cyl(0.045, 0.045, 0.05, 14), 'glass', [0.32, 0.08, 0.31], [0, 0, -H]);
    both((s) => {
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + i * 0.45;
        const at = [0.05 + Math.cos(a) * 0.22, Math.sin(a) * 0.22, s * 0.415];
        bolt(at, [s * H, 0, 0], 0.018, 'gun');
      }
    });

    node('barrel', 'gun');
    add('barrel', cyl(0.088, 0.125, 3.5, 32, 0.004), 'steel', [2.3, 0, 0], [0, 0, -H]);
    add('barrel', cyl(0.135, 0.135, 0.5, 32), 'steel', [2.75, 0, 0], [0, 0, -H]);
    for (const x of [2.53, 2.97]) add('barrel', ring(0.137, 0.01), 'dark', [x, 0, 0], [0, H, 0]);
    // Двухкамерный дульный тормоз: щёки сверху и снизу, просветы по бокам
    for (const [x, r, w] of [
      [4.02, 0.125, 0.1],
      [4.22, 0.155, 0.06],
      [4.44, 0.15, 0.09],
    ])
      add('barrel', cyl(r, r, w, 28), 'dark', [x, 0, 0], [0, 0, -H]);
    both((s) => add('barrel', box(0.42, 0.055, 0.17), 'dark', [4.23, s * 0.105, 0]));
    add('barrel', cyl(0.072, 0.072, 0.42, 20), 'rubber', [4.23, 0, 0], [0, 0, -H]);
    add('barrel', cyl(0.062, 0.062, 0.02, 20), 'rubber', [4.485, 0, 0], [0, 0, -H]);
    node('muzzle', 'barrel', [4.6, 0, 0]);
  }

  function running() {
    node('run');
    both((s) => {
      const side = s > 0 ? 'right' : 'left';
      wheel(`wheel_${side}`, 0, 0, s, WHEEL_R);
      wheel(`idler_${side}`, 2.88, 0.65, s, 0.3);
      sprocket(`sprocket_${side}`, -2.88, 0.63, s, 0.3);
      // Балансиры за катками
      node(`arms_${side}`, 'run');
      for (let i = 0; i < 6; i++) {
        const x = WHEEL_X[i];
        add(`arms_${side}`, box(0.46, 0.12, 0.08), 'dark', [x + 0.18, 0.58, s * 1.03], [0, 0, 0.4]);
      }
    });
    // Звеньев в кадре 172, поэтому они собраны из простых брусков
    node('link');
    add('link', slab(PITCH * 0.9, 0.034, 0.6), 'track', [0, -0.004, 0]);
    add('link', slab(PITCH * 0.2, 0.045, 0.6), 'track', [0, 0.03, 0]);
    both((s) => {
      add('link', slab(PITCH * 0.75, 0.03, 0.05), 'track', [0, 0.024, s * 0.26]);
    });
    add('link', new T.CylinderGeometry(0.017, 0.017, 0.66, 5), 'dark', [PITCH * 0.47, 0, 0], [H, 0, 0]);
    add(
      'link',
      new T.CylinderGeometry(0.02, 0.055, 0.12, 4),
      'track',
      [0, -0.075, 0],
      [Math.PI, Math.PI / 4, 0],
    );
  }

  function disc(name, r, s) {
    for (const d of [-0.13, 0.13]) {
      add(name, cyl(r, r, 0.17, 24), 'rubber', [0, 0, d], [H, 0, 0]);
      add(name, cyl(r * 0.83, r * 0.83, 0.185, 24), 'steel', [0, 0, d], [H, 0, 0]);
    }
    add(name, ring(r * 0.8, r * 0.035, 24), 'steel', [0, 0, s * 0.225]);
    add(name, cyl(r * 0.44, r * 0.6, 0.06, 20), 'steel', [0, 0, s * 0.24], [s * H, 0, 0]);
    add(name, cyl(r * 0.24, r * 0.3, 0.15, 12), 'dark', [0, 0, s * 0.27], [s * H, 0, 0]);
  }
  function wheel(name, x, y, s, r) {
    node(name, 'run', [x, y, s * TRACK_Z]);
    disc(name, r, s);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const at = (q, z) => [Math.cos(a) * r * q, Math.sin(a) * r * q, s * z];
      add(name, box(r * 0.3, r * 0.07, 0.03), 'steel', at(0.66, 0.235), [0, 0, a]);
      add(name, cyl(r * 0.05, r * 0.05, 0.03, 6), 'dark', at(0.36, 0.28), [H, 0, 0]);
    }
  }
  function sprocket(name, x, y, s, r) {
    node(name, 'run', [x, y, s * TRACK_Z]);
    disc(name, r, s);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      both((q) =>
        add(
          name,
          box(0.075, 0.06, 0.03),
          'dark',
          [Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04, q * 0.235],
          [0, 0, a],
        ),
      );
    }
  }
  function bolt(at, turn, r, name = 'hull') {
    add(name, new T.CylinderGeometry(r * 0.8, r, r, 6), 'steel', at, turn);
  }
  /** Неровный валик сварки между двумя точками. */
  function wave(a, b) {
    return Array.from({ length: 31 }, (_, i) => {
      const k = i / 30;
      return a.map((q, j) => q + (b[j] - q) * k + Math.sin(i * 2.6 + j) * 0.005);
    });
  }
}

/** У тела вращения первый и последний столбец совпадают: общая нормаль убирает шов. */
function seal(lathe, segments) {
  const n = lathe.attributes.normal;
  const rows = n.count / (segments + 1);
  for (let j = 0; j < rows; j++) {
    const last = segments * rows + j;
    const v = new T.Vector3().fromBufferAttribute(n, j).add(new T.Vector3().fromBufferAttribute(n, last));
    v.normalize();
    n.setXYZ(j, v.x, v.y, v.z);
    n.setXYZ(last, v.x, v.y, v.z);
  }
}
