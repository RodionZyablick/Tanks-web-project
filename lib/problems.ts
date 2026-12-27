import type { WgProblem } from '@/lib/wargaming/errors';

export const PROBLEM_TEXT: Record<WgProblem, { title: string; text: string; status: number }> = {
  no_key: {
    title: 'Поиск игроков ещё не подключён',
    text: 'Сайту нужен ключ API Wargaming. Пока его нет, открыто только сохранённое досье karpo1980.',
    status: 503,
  },
  bad_key: {
    title: 'Wargaming не принял ключ сайта',
    text: 'Досье других игроков откроются, когда владелец сайта проверит ключ API.',
    status: 503,
  },
  rate_limited: {
    title: 'Слишком много запросов к Wargaming',
    text: 'Подождите минуту и попробуйте ещё раз.',
    status: 503,
  },
  unavailable: {
    title: 'API Wargaming не отвечает',
    text: 'Такое бывает во время обновления игры. Попробуйте ещё раз через несколько минут.',
    status: 502,
  },
};
