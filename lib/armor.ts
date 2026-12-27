/** Упрощённая модель пробития из World of Tanks. */
export type Shell = 'ap' | 'apcr' | 'heat';
export type Shot = { angle: number; armor: number; penetration: number; caliber: number; shell: Shell };
export type Verdict = 'pierced' | 'maybe' | 'blocked' | 'ricochet';

export const SHELLS: Record<Shell, { name: string; normalization: number; ricochet: number }> = {
  ap: { name: 'Бронебойный', normalization: 5, ricochet: 70 },
  apcr: { name: 'Подкалиберный', normalization: 2, ricochet: 70 },
  heat: { name: 'Кумулятивный', normalization: 0, ricochet: 85 },
};
export const SPREAD = 0.25;

export function resolveShot({ angle, armor, penetration, caliber, shell }: Shot) {
  const { normalization, ricochet } = SHELLS[shell];
  const kinetic = shell !== 'heat';
  // Калибр вдвое больше брони усиливает нормализацию, втрое отменяет рикошет.
  const turn = kinetic && caliber >= 2 * armor ? (normalization * 1.4 * caliber) / armor : normalization;
  const effective = armor / Math.cos((Math.max(0, angle - turn) * Math.PI) / 180);
  const bounces = angle >= ricochet && !(kinetic && caliber > 3 * armor);
  const verdict: Verdict = bounces
    ? 'ricochet'
    : effective <= penetration * (1 - SPREAD)
      ? 'pierced'
      : effective > penetration * (1 + SPREAD)
        ? 'blocked'
        : 'maybe';
  return { verdict, effective };
}
