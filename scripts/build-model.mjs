// Собирает assets/models/tank.glb: npm run model
import { statSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LINKS, layTrack, rollWheels, TRACK_Z, WHEEL_X } from '../lib/three/track.js';
import { Voxels } from './model/shade.mjs';
import { FACE, unwrap } from './model/shapes.mjs';
import { tank } from './model/tank.mjs';

// Экспортёр написан для браузера и читает результат через FileReader
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend();
    });
  }
};

const LOOK = {
  steel: { color: '#59604f', roughness: 0.75, metalness: 0.42 },
  dark: { color: '#2a2b29', roughness: 0.62, metalness: 0.75 },
  track: { color: '#4a4039', roughness: 0.7, metalness: 0.7 },
  rubber: { color: '#171817', roughness: 0.95, metalness: 0 },
  wood: { color: '#6b4d31', roughness: 0.9, metalness: 0 },
  glass: { color: '#cfe0e2', roughness: 0.08, metalness: 0.6 },
};
const paint = Object.fromEntries(
  Object.entries(LOOK).map(([name, look]) => [
    name,
    Object.assign(new T.MeshStandardMaterial({ ...look, vertexColors: true }), { name }),
  ]),
);

const nodes = tank();
const place = (name) => {
  const { parent, at } = nodes[name];
  const own = new T.Matrix4().makeTranslation(...at);
  return parent ? place(parent).multiply(own) : own;
};
const voxels = (names) => {
  const grid = new Voxels();
  for (const name of names)
    for (const { geo, matrix } of nodes[name].pieces) grid.add(geo, place(name).multiply(matrix));
  return grid;
};
const names = Object.keys(nodes);
const body = voxels(names.filter((name) => !['gun', 'barrel', 'link'].includes(name)));
const top = voxels(['turret', 'gun']);
// Подвижные детали затеняют только сами себя, иначе тень поворачивалась бы вместе с ними
const gridFor = (name) =>
  name === 'hull' || name.startsWith('arms')
    ? body
    : name === 'turret' || name === 'gun'
      ? top
      : voxels([name]);

const split = new TessellateModifier(0.36, 4);
const MUD = [0.74, 0.6, 0.47];

function finish(name) {
  const grid = gridFor(name);
  const world = place(name);
  const small = /wheel|idler|sprocket|arms/.test(name);
  const at = new T.Vector3();
  const n = new T.Vector3();
  const kinds = new Map();
  for (const { geo, kind, matrix } of nodes[name].pieces) {
    let g = unwrap(geo);
    if (!g.attributes.shade)
      g.setAttribute(
        'shade',
        new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(FACE), 1),
      );
    // Затенение хранится в вершинах, поэтому большие листы дробим
    const shade = g.attributes.shade;
    const rgb = new Float32Array(shade.count * 3);
    for (let i = 0; i < shade.count; i++) rgb.fill(shade.getX(i), i * 3, i * 3 + 3);
    g.deleteAttribute('shade');
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    for (const key of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
    if (kind === 'steel' && !small) g = split.modify(g);
    g.applyMatrix4(matrix);

    const p = g.attributes.position;
    const color = new Uint8Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(world);
      n.fromBufferAttribute(g.attributes.normal, i).normalize();
      const light = g.attributes.color.getX(i) * (0.16 + 0.84 * grid.open(at, n) ** 1.4);
      const wheel = /wheel|idler|sprocket/.test(name);
      const mud = name === 'link' ? 0 : wheel ? 0.55 : 0.7 * (1 - T.MathUtils.smoothstep(at.y, 0.45, 1.15));
      for (let j = 0; j < 3; j++) color[i * 4 + j] = Math.round(255 * light * (1 - mud * (1 - MUD[j])));
      color[i * 4 + 3] = 255;
    }
    g.setAttribute('color', new T.BufferAttribute(color, 4, true));
    kinds.set(kind, [...(kinds.get(kind) ?? []), g]);
  }
  return [...kinds].map(([kind, list]) => {
    const g = mergeVertices(mergeGeometries(list), 1e-4);
    // Нормали хватает одного байта на ось: файл заметно легче
    const from = g.attributes.normal;
    const to = new Int8Array(from.count * 3);
    for (let i = 0; i < from.count; i++) {
      n.fromBufferAttribute(from, i).normalize();
      to.set(
        [n.x, n.y, n.z].map((q) => Math.round(q * 127)),
        i * 3,
      );
    }
    g.setAttribute('normal', new T.BufferAttribute(to, 3, true));
    return { kind, geo: g };
  });
}

const root = Object.assign(new T.Group(), { name: 'tank' });
const made = {};
let triangles = 0;
let vertices = 0;
for (const name of names) {
  const parts = finish(name);
  const wheel = name.startsWith('wheel');
  const repeat = name === 'link' ? LINKS * 2 : wheel ? WHEEL_X.length : 1;
  for (const { geo } of parts) {
    triangles += (geo.index.count / 3) * repeat;
    vertices += geo.attributes.position.count;
  }
  // Звенья и катки одинаковы: в файле лежит одна деталь и список её положений
  const sides = [
    ['left', -TRACK_Z],
    ['right', TRACK_Z],
  ];
  if (wheel || name === 'link') {
    for (const [side, z] of sides.filter(([side]) => !wheel || name.endsWith(side)))
      for (const { kind, geo } of parts) {
        const many = new T.InstancedMesh(geo, paint[kind], wheel ? WHEEL_X.length : LINKS);
        many.name = `${wheel ? 'wheels' : 'track'}_${side}_${kind}`;
        (wheel ? rollWheels : layTrack)(many, 0, z);
        made.run.add(many);
      }
    continue;
  }
  const { parent, at } = nodes[name];
  const group = (made[name] = Object.assign(new T.Group(), { name }));
  group.position.set(...at);
  for (const { kind, geo } of parts)
    group.add(Object.assign(new T.Mesh(geo, paint[kind]), { name: `${name}_${kind}` }));
  (parent ? made[parent] : root).add(group);
}

// Нормали лежат в байтах, и экспортёр ворчит на округление в каждой сетке
const warn = console.warn;
console.warn = (...text) => String(text[0]).includes('normalized normal') || warn(...text);

const out = new URL('../assets/models/tank.glb', import.meta.url);
writeFileSync(out, Buffer.from(await new GLTFExporter().parseAsync(root, { binary: true })));
console.log(
  `tank.glb: ${Math.round(statSync(out).size / 1024)} КБ, треугольников ${triangles}, вершин ${vertices}`,
);
