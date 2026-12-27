export const SKINS = ['dusk', 'frost', 'ember'] as const;
export type Skin = (typeof SKINS)[number];
export type Look = { skin: Skin; hue: number };

export const SKIN_NAME: Record<Skin, string> = { dusk: 'Сумерки', frost: 'Мороз', ember: 'Угли' };
export const SKIN_HUE: Record<Skin, number> = { dusk: 280, frost: 262, ember: 48 };
export const DEFAULT_LOOK: Look = { skin: 'dusk', hue: SKIN_HUE.dusk };

const KEY = 'karpo-look';

/** Ставит сохранённую тему до первой отрисовки, чтобы страница не мигала. */
export const LOOK_SCRIPT = `try{var a=JSON.parse(localStorage.getItem('${KEY}')),s=${JSON.stringify(SKINS)}[a[0]];if(s&&a[1]>=0&&a[1]<=360){var r=document.documentElement;r.dataset.skin=s;r.style.setProperty('--h',a[1])}}catch(e){}`;

let current: Look | null = null;
const listeners = new Set<() => void>();

function stored(): Look {
  try {
    const [index, hue] = JSON.parse(localStorage.getItem(KEY) ?? '[]') as [number?, number?];
    const skin = SKINS[index ?? -1];
    if (skin && typeof hue === 'number' && hue >= 0 && hue <= 360) return { skin, hue };
  } catch {
    // Хранилище закрыто или повреждено: остаётся тема по умолчанию.
  }
  return DEFAULT_LOOK;
}

export const getLook = () => (current ??= stored());

export function setLook(look: Look) {
  current = look;
  const root = document.documentElement;
  root.dataset.skin = look.skin;
  root.style.setProperty('--h', String(look.hue));
  try {
    localStorage.setItem(KEY, JSON.stringify([SKINS.indexOf(look.skin), look.hue]));
  } catch {
    // Без хранилища тема действует до перезагрузки.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeLook(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Цвет подсветки ангара: переводит оттенок страницы в каналы sRGB от 0 до 1. */
export function accentRgb(hue: number): [number, number, number] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return [0.55, 0.6, 1];
  context.fillStyle = `oklch(.72 .17 ${hue})`;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
