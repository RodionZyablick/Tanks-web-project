import * as T from 'three';

const CELL = 0.04;
const REACH = 0.75;
const RAYS = 48;

/** Объёмная сетка занятых ячеек: по ней быстро проверяется, что заслоняет точку. */
export class Voxels {
  constructor() {
    this.cells = new Set();
  }
  key(x, y, z) {
    return (
      (Math.floor(x / CELL) + 512) * 1048576 +
      (Math.floor(y / CELL) + 512) * 1024 +
      (Math.floor(z / CELL) + 512)
    );
  }
  add(geo, matrix) {
    const p = geo.attributes.position;
    const [a, b, c, q] = Array.from({ length: 4 }, () => new T.Vector3());
    for (let i = 0; i < p.count; i += 3) {
      [a, b, c].forEach((v, j) => v.fromBufferAttribute(p, i + j).applyMatrix4(matrix));
      const n = Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (CELL * 0.6)) || 1;
      for (let u = 0; u <= n; u++)
        for (let v = 0; v <= n - u; v++) {
          q.copy(a).multiplyScalar(1 - (u + v) / n);
          q.addScaledVector(b, u / n).addScaledVector(c, v / n);
          this.cells.add(this.key(q.x, q.y, q.z));
        }
    }
    return this;
  }
  /** 1 на открытом месте, 0 в глухом углу. */
  open(at, normal) {
    const side = Math.abs(normal.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
    const x = side.cross(normal).normalize();
    const y = normal.clone().cross(x);
    const dir = new T.Vector3();
    let dark = 0;
    for (let i = 0; i < RAYS; i++) {
      const r = Math.sqrt((i + 0.5) / RAYS);
      const a = i * 2.39996;
      dir.copy(normal).multiplyScalar(Math.sqrt(1 - r * r));
      dir.addScaledVector(x, r * Math.cos(a)).addScaledVector(y, r * Math.sin(a));
      for (let t = CELL * 2; t < REACH; t += CELL * 0.9) {
        // Отступ по нормали, чтобы поверхность не затеняла саму себя
        const s = CELL * 0.9;
        const hit = this.cells.has(
          this.key(
            at.x + dir.x * t + normal.x * s,
            at.y + dir.y * t + normal.y * s,
            at.z + dir.z * t + normal.z * s,
          ),
        );
        if (hit) {
          dark += 1 - t / REACH;
          break;
        }
      }
    }
    return 1 - dark / RAYS;
  }
}
