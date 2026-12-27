// Ступени качества: доля разрешения и сглаживание. Первая для сильных видеокарт.
export const STEPS = [
  { scale: 1, samples: 4 },
  { scale: 1, samples: 0 },
  { scale: 0.86, samples: 0 },
  { scale: 0.74, samples: 0 },
  { scale: 0.62, samples: 0 },
];
const SKIP = 12;
const FRAMES = 50;
// Чуть больше 1/60 секунды: столько в среднем занимает кадр, если пропущен каждый десятый
const SLOW = 0.0182;

/**
 * Следит за временем кадра и опускает качество по ступени, пока не выйдет 60 кадров в секунду.
 * Если две ступени подряд ничего не дали, дело не в видеокарте (например, экран на 30 Гц):
 * тогда качество возвращается и больше не меняется.
 */
export function pace(level = 0) {
  let seen = 0,
    sum = 0,
    before = 0,
    vain = 0,
    from = level,
    fixed = false;
  return {
    get level() {
      return level;
    },
    rest() {
      seen = sum = 0;
    },
    /** Принимает время кадра в секундах. Возвращает true, если ступень сменилась. */
    tick(seconds) {
      if (fixed || seconds > 0.2 || ++seen <= SKIP) return false;
      sum += seconds;
      if (seen < SKIP + FRAMES) return false;
      const mean = sum / FRAMES;
      seen = sum = 0;
      if (mean <= SLOW) {
        before = vain = 0;
        from = level;
        return false;
      }
      if (level === STEPS.length - 1) return false;
      vain = before && mean > before * 0.95 ? vain + 1 : 0;
      before = mean;
      if (vain === 2) {
        fixed = true;
        level = from;
        return true;
      }
      level++;
      return true;
    },
  };
}
