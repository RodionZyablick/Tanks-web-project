import * as T from 'three';
import { blot, canvasTex, rnd } from './texture';

// Затенение в вершинах темнит краску, поэтому сам цвет взят с запасом
const LIFT = new T.Color(1.55, 1.55, 1.5);

// Текстуры рисуются один раз на обе сцены
let made = null;
function textures() {
  if (made) return made;
  const paint = canvasTex(1024, (g, s) => {
    g.fillStyle = '#59604f';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++)
      blot(g, rnd() * s, rnd() * s, 30 + rnd() * 120, i % 3 ? 'rgba(38,42,34,.22)' : 'rgba(126,126,104,.2)');
    for (let i = 0; i < 46; i++) blot(g, rnd() * s, rnd() * s, 20 + rnd() * 90, 'rgba(214,218,212,.4)');
    for (let i = 0; i < 90; i++) {
      const x = rnd() * s,
        y = rnd() * s,
        h = 30 + rnd() * 150,
        q = g.createLinearGradient(0, y, 0, y + h);
      q.addColorStop(0, 'rgba(84,46,24,.42)');
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.fillRect(x, y, 1 + rnd() * 5, h);
    }
    for (let i = 0; i < 420; i++) {
      g.strokeStyle = i % 4 ? 'rgba(20,22,20,.35)' : 'rgba(190,194,190,.5)';
      g.lineWidth = 0.5 + rnd();
      g.beginPath();
      const x = rnd() * s,
        y = rnd() * s;
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 24);
      g.stroke();
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.07)';
      g.fillRect(rnd() * s, rnd() * s, 2, 2);
    }
  });
  const bump = canvasTex(
    512,
    (g, s) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 26000; i++) {
        const v = (90 + rnd() * 90) | 0;
        g.fillStyle = `rgba(${v},${v},${v},.5)`;
        g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 3, 1 + rnd() * 3);
      }
      for (let i = 0; i < 50; i++) blot(g, rnd() * s, rnd() * s, 6 + rnd() * 14, 'rgba(30,30,30,.5)');
    },
    false,
  );
  return (made = { paint, bump });
}

export function materials() {
  const { paint, bump } = textures();
  // Цвет вершин хранит затенение, потёртости и грязь из модели
  const std = (o) => new T.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    steel: () =>
      std({
        color: LIFT,
        map: paint,
        bumpMap: bump,
        bumpScale: 1.4,
        roughnessMap: bump,
        roughness: 1,
        metalness: 0.42,
      }),
    dark: () => std({ color: '#3b3d3a', bumpMap: bump, bumpScale: 1.5, roughness: 0.62, metalness: 0.75 }),
    track: () => std({ color: '#6a5c51', bumpMap: bump, bumpScale: 2, roughness: 0.7, metalness: 0.7 }),
    rubber: () => std({ color: '#171817', bumpMap: bump, roughness: 0.95, metalness: 0 }),
    wood: () => std({ color: '#6b4d31', bumpMap: bump, roughness: 0.9 }),
    glass: () =>
      std({ color: '#cfe0e2', roughness: 0.08, metalness: 0.6, emissive: '#ffdca8', emissiveIntensity: 0.5 }),
  };
}
