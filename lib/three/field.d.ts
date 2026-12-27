import type { TankModel } from './tank';

export type SceneOptions = {
  calm: boolean;
  number: string;
  /** Загруженная модель, см. load() в tank.js */
  model: TankModel;
};
export type FieldOptions = SceneOptions & {
  /** Камера облетает танк по прокрутке, а не просто поднимается */
  tour?: boolean;
  /** Далёкий залп: где вспыхнуло, от -0.55 слева до 0.55 справа */
  onBoom?(side: number): void;
  /** Скорость танка от 0 до 1, каждый кадр */
  onDrive?(speed: number): void;
};
export type FieldScene = {
  /** Место на пути камеры: 0 это первый экран, дальше по единице на точку */
  travel(value: number): void;
  /** false, если орудие ещё перезаряжается */
  shoot(): boolean;
  mood(name: 'dusk' | 'frost' | 'ember'): void;
  dispose(): void;
};
export function field(canvas: HTMLCanvasElement, options: FieldOptions): FieldScene;
