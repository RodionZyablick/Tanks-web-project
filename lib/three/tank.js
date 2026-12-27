import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { materials } from './materials';
import { canvasTex, rnd } from './texture';
import { layTrack, rollWheels, TRACK_Z } from './track';

const FILE = new URL('../../assets/models/tank.glb', import.meta.url);
const SMALL_WHEEL = 0.3;
let file = null;

/** Модель скачивается один раз, обе сцены берут геометрию из одного файла. */
export function load() {
  file ??= new GLTFLoader()
    .loadAsync(FILE.href)
    .then((gltf) => gltf.scene.getObjectByName('tank') ?? gltf.scene);
  // Неудачу не запоминаем: следующая страница попробует ещё раз
  file.catch(() => (file = null));
  return file;
}

function decal(text) {
  return canvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(236,236,228,.9)';
    g.font = '800 104px "Arial Narrow",Arial';
    g.textAlign = 'center';
    g.fillText(text, s / 2, 165, s - 12);
    // Краска стёрта царапинами
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 240; i++) g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 9, 1 + rnd() * 2);
  });
}

/** Собирает танк из загруженной модели: свои материалы, номер на башне, ход и подсветка узлов. */
export function build(model, number) {
  const root = model.clone(true);
  root.position.set(0, 0, 0);
  const part = (name) => root.getObjectByName(name);
  const parts = { hull: part('hull'), turret: part('turret'), gun: part('gun'), run: part('run') };
  const make = materials();
  const mats = {};
  const owner = (o) => {
    while (o && !Object.values(parts).includes(o)) o = o.parent;
    return o?.name ?? 'hull';
  };
  root.traverse((o) => {
    if (!o.isMesh) return;
    const kind = o.name.split('_').pop();
    o.material = mats[`${owner(o)}_${kind}`] ??= make[kind]();
    o.castShadow = kind !== 'glass';
    o.receiveShadow = true;
    // Рамка InstancedMesh не знает о движении звеньев
    if (o.isInstancedMesh) o.frustumCulled = false;
  });

  const plate = new T.MeshStandardMaterial({
    map: decal(number),
    transparent: true,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  for (const s of [-1, 1]) {
    const o = new T.Mesh(new T.PlaneGeometry(0.72, 0.72), plate);
    o.position.set(-1.53, 0.29, s * 0.737);
    o.rotation.set(s > 0 ? -0.1 : 0.1, s > 0 ? 0 : Math.PI, 0);
    parts.turret.add(o);
  }

  // Металл и штифты звена двигаются вместе, поэтому делят один список положений
  const sides = ['left', 'right'].map((side) => {
    const all = (prefix) => parts.run.children.filter((o) => o.name.startsWith(`${prefix}_${side}_`));
    const share = (list) => {
      for (const o of list) o.instanceMatrix = list[0].instanceMatrix;
      return list[0];
    };
    return {
      z: side === 'left' ? -TRACK_Z : TRACK_Z,
      track: share(all('track')),
      wheels: share(all('wheels')),
      ends: [part(`idler_${side}`), part(`sprocket_${side}`)],
    };
  });
  let last = null;
  const drive = (d) => {
    if (d === last) return;
    last = d;
    for (const { z, track, wheels, ends } of sides) {
      layTrack(track, d, z);
      rollWheels(wheels, d, z);
      for (const o of ends) o.rotation.z = -d / SMALL_WHEEL;
    }
  };
  drive(0);

  const hi = new T.Color('#8d97ff');
  let cur = null;
  const glow = (name) => {
    cur = name;
    for (const key in mats) {
      if (key.endsWith('glass')) continue;
      const on = key.startsWith(`${name}_`);
      mats[key].emissive.set(on ? hi : '#000');
      mats[key].emissiveIntensity = on ? 0.28 : 0;
    }
  };
  return {
    root,
    parts,
    barrel: part('barrel'),
    muzzle: part('muzzle'),
    drive,
    glow,
    tint: (c) => {
      hi.copy(c);
      glow(cur);
    },
  };
}
