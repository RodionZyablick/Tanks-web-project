/** Ник в World of Tanks: от 3 до 24 латинских букв, цифр и подчёркиваний. */
const NICKNAME = /^[A-Za-z0-9_]{3,24}$/;

export const cleanNickname = (value: string) => value.trim();
export const isNickname = (value: string) => NICKNAME.test(value);

/** Бортовой номер для 3D-танка: последние цифры ника или его первые буквы. */
export function hullNumber(nickname: string) {
  const digits = nickname.match(/\d{2,}/g)?.at(-1);
  return digits ? digits.slice(-4) : nickname.replace(/_/g, '').slice(0, 4).toUpperCase() || '01';
}
