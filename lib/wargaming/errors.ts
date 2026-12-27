export type WgProblem = 'no_key' | 'bad_key' | 'rate_limited' | 'unavailable';

/** Ошибка API с понятной причиной. Адрес запроса сюда не попадает: в нём есть ключ. */
export class WgError extends Error {
  constructor(
    readonly problem: WgProblem,
    readonly detail: string,
  ) {
    super(`Wargaming API: ${problem} (${detail})`);
    this.name = 'WgError';
  }
}

const KEY_ERRORS = new Set([
  'APPLICATION_ID_NOT_SPECIFIED',
  'INVALID_APPLICATION_ID',
  'INVALID_IP_ADDRESS',
  'APPLICATION_IS_BLOCKED',
]);

export function problemOf(message: string): WgProblem {
  if (KEY_ERRORS.has(message)) return 'bad_key';
  if (message === 'REQUEST_LIMIT_EXCEEDED') return 'rate_limited';
  return 'unavailable';
}
