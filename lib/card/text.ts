/** Ширина знака в долях кегля, с запасом по таблице шрифта Unbounded 700. */
const advance = (sign: string) =>
  /[MWmw%]/.test(sign) ? 1.36 : /[\s,.ijlI1_]/.test(sign) ? 0.53 : /[A-Z0]/.test(sign) ? 0.98 : 0.9;

/** Кегль не больше max, при котором строка заголовочным шрифтом помещается в ширину. */
export function fit(text: string, width: number, max: number) {
  const ems = [...text].reduce((sum, sign) => sum + advance(sign), 0);
  return ems > 0 ? Math.min(max, Math.floor(width / ems)) : max;
}

/** Столько названий, сколько помещается в одну строку подписи. */
export function listUpTo(names: string[], limit: number) {
  let line = '';
  for (const name of names) {
    const next = line ? `${line}, ${name}` : name;
    if (next.length > limit) break;
    line = next;
  }
  return line;
}

/**
 * Оставляет только знаки, которые есть в assets/card/*.ttf.
 * Ради незнакомого знака next/og пошёл бы за шрифтом в интернет прямо во время запроса.
 */
export const known = (text: string) =>
  text
    .replace(/\u202f/g, '\u00a0')
    .replace(/[^\u0020-\u007e\u00a0«»·À-žЁА-яё–—…№−]/g, (sign) =>
      sign.normalize('NFD').replace(/[^\u0020-\u007e]/g, ''),
    );
