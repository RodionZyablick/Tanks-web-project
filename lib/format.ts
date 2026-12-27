const integer = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const decimal = (digits: number) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const two = decimal(2);
const one = decimal(1);
const plural = new Intl.PluralRules('ru');
const date = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export const num = (value: number) => integer.format(value);
export const percent = (value: number) => `${two.format(value)}%`;
export const fixed1 = (value: number) => one.format(value);
export const fixed2 = (value: number) => two.format(value);
export const longDate = (iso: string) => date.format(new Date(iso)).replace(/\s?г\.$/, ' года');

/** Форма слова для числа: words(3, ['бой', 'боя', 'боёв']) → «боя». */
export function words(value: number, forms: readonly [string, string, string]) {
  const rule = plural.select(value);
  return rule === 'one' ? forms[0] : rule === 'few' ? forms[1] : forms[2];
}
export const BATTLES = ['бой', 'боя', 'боёв'] as const;

export function shortMillions(value: number) {
  return value >= 1e6 ? `${one.format(value / 1e6)} млн` : num(value);
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
export const roman = (tier: number) => ROMAN[tier] ?? String(tier);

const dayMonth = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
});
/** «5 янв. 27»: год нужен, потому что история бывает длиннее двенадцати месяцев. */
export const shortDate = (iso: string) => dayMonth.format(new Date(iso)).replace(/\s?г\.$/, '');

/** Изменение со знаком: «+12», «−0,35», «0». */
export const signed = (value: number, digits: number) =>
  new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: 'exceptZero',
  })
    .format(value)
    .replace('-', '−');
