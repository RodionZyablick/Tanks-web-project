import type { SceneOptions } from './field';

export type PartId = 'turret' | 'gun' | 'hull' | 'run';
export type HangarScene = {
  glow(part: PartId): void;
  /** Цвет подсветки, каналы от 0 до 1 */
  tint(rgb: [number, number, number]): void;
  dispose(): void;
};
export function hangar(
  canvas: HTMLCanvasElement,
  options: SceneOptions & {
    /** 0 собран, 1 полностью разобран */
    progress(): number;
    /** Кнопки на узлах: сцена двигает их вслед за моделью */
    dots: Partial<Record<PartId, HTMLElement | null>>;
  },
): HangarScene;
