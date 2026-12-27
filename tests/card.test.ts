import { describe, expect, it } from 'vitest';
import { fit, known, listUpTo } from '@/lib/card/text';

describe('текст карточки', () => {
  it('короткий ник не крупнее предела, самый широкий помещается в строку', () => {
    expect(fit('abc', 1072, 112)).toBe(112);
    // W самый широкий знак шрифта: 1,36 кегля
    expect(fit('W'.repeat(24), 1072, 112) * 1.36 * 24).toBeLessThanOrEqual(1072);
    expect(fit('', 1072, 112)).toBe(112);
  });

  it('список машин обрывается на целом названии', () => {
    expect(listUpTo(['ИС-7', 'Об. 140', 'T110E5'], 13)).toBe('ИС-7, Об. 140');
    expect(listUpTo([], 13)).toBe('');
  });

  it('оставляет только знаки из шрифта карточки', () => {
    expect(known('Löwe, Об. 140, 48,18%')).toBe('Löwe, Об. 140, 48,18%');
    expect(known('34\u202f112')).toBe('34\u00a0112');
    expect(known('Tiger 虎 ǔ')).toBe('Tiger  u');
  });
});
