import * as T from 'three';

// Свой генератор вместо Math.random: танк получается одинаковым при каждой загрузке
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function canvasTex(size, draw, color = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = T.SRGBColorSpace;
  return t;
}
export const blot = (g, x, y, r, c) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, 'transparent');
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
