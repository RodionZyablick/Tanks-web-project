import * as T from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

/** Доля яркости плоских граней. Фаски светлее: краска на кромках стёрта до металла. */
export const FACE = 0.76;

/** Раскладка текстуры по преобладающей оси: масштаб краски одинаков на всех деталях. */
export function unwrap(geo, k = 0.32) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    uv.set(c >= a && c >= b ? [x * k, y * k] : a >= b ? [z * k, y * k] : [x * k, z * k], i * 2);
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return g;
}

/** Усечённая пирамида со снятыми фасками: низ [x0, x1, z], верх [x0, x1, z], размер фаски. */
export function wedge(low, high, y0, y1, bevel = 0.018) {
  const v = [];
  for (const [side, y] of [
    [low, y0],
    [high, y1],
  ])
    for (const [i, s] of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ])
      v.push(new T.Vector3(side[i], y, s * side[2]));

  const points = [];
  for (let i = 0; i < 8; i++) {
    const floor = i & 4;
    const next = [floor + ((i + 1) & 3), floor + ((i + 3) & 3), i ^ 4];
    const edges = next.map((j) => v[j].clone().sub(v[i]).normalize().multiplyScalar(bevel));
    for (const [a, b] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ])
      points.push(v[i].clone().add(edges[a]).add(edges[b]));
  }
  const g = new ConvexGeometry(points);
  g.computeVertexNormals();

  const faces = [
    [0, 1, 2],
    [4, 5, 6],
    [0, 1, 5],
    [2, 3, 7],
    [1, 2, 6],
    [3, 0, 4],
  ].map(([a, b, c]) => v[b].clone().sub(v[a]).cross(v[c].clone().sub(v[a])).normalize());
  const n = g.attributes.normal;
  const shade = new Float32Array(n.count);
  const at = new T.Vector3();
  for (let i = 0; i < n.count; i++) {
    at.fromBufferAttribute(n, i);
    shade[i] = faces.some((f) => Math.abs(f.dot(at)) > 0.999) ? FACE : 1;
  }
  g.setAttribute('shade', new T.BufferAttribute(shade, 1));
  return g;
}

export const box = (a, b, c, bevel = Math.min(a, b, c) * 0.16) =>
  wedge([-a / 2, a / 2, c / 2], [-a / 2, a / 2, c / 2], -b / 2, b / 2, bevel);

/** Простой брусок без фасок: для деталей, которых в кадре сотни. */
export const slab = (a, b, c) => new T.BoxGeometry(a, b, c);

/** Цилиндр с фасками на торцах. */
export function cyl(top, bottom, h, n = 24, bevel = Math.min(top, bottom, h) * 0.12) {
  const g = new T.LatheGeometry(
    [
      [0.0001, -h / 2],
      [bottom - bevel, -h / 2],
      [bottom - bevel, -h / 2],
      [bottom, -h / 2 + bevel],
      [bottom, -h / 2 + bevel],
      [top, h / 2 - bevel],
      [top, h / 2 - bevel],
      [top - bevel, h / 2],
      [top - bevel, h / 2],
      [0.0001, h / 2],
    ].map((p) => new T.Vector2(...p)),
    n,
  );
  // Каждое кольцо задано дважды, чтобы грань между торцом и стенкой осталась чёткой
  const flat = g.toNonIndexed();
  const p = flat.attributes.position;
  const keep = [];
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    if (b.sub(a).cross(c.sub(a)).length() > 1e-9) keep.push(i, i + 1, i + 2);
  }
  const out = new T.BufferGeometry();
  const pos = [];
  const nor = [];
  const slope = (bottom - top) / (h - 2 * bevel);
  for (let i = 0; i < keep.length; i += 3) {
    const tri = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(p, keep[i + j]));
    const n0 = tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
    for (const q of tri) {
      pos.push(q.x, q.y, q.z);
      const r = Math.hypot(q.x, q.z);
      const wall = Math.abs(n0.y - slope) < 0.12 && r > 0.001 && Math.abs(q.y) <= h / 2 - bevel + 1e-6;
      const m = wall ? new T.Vector3(q.x / r, slope, q.z / r).normalize() : n0;
      nor.push(m.x, m.y, m.z);
    }
  }
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return out;
}

export const tube = (points, r, n = 24, sides = 5) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, sides);

export const ring = (r, thick, n = 24) => new T.TorusGeometry(r, thick, 5, n);
