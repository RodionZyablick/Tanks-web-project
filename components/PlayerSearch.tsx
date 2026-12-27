'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { STATIC } from '@/lib/demo';
import { cleanNickname, isNickname } from '@/lib/nickname';

const WAIT_MS = 300;
const RULE = 'Ник состоит из латинских букв, цифр и подчёркиваний, от 3 до 24 знаков.';

type Reply = { players: string[]; message?: string };

/**
 * Поиск по нику с подсказками. Без JavaScript форма сама открывает /search или /compare.
 * versus: пустая строка выбирает первого игрока для сравнения, ник выбирает ему соперника.
 */
function SearchBox({
  initial = '',
  autoFocus = false,
  versus,
}: {
  initial?: string;
  autoFocus?: boolean;
  versus?: string;
}) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(initial);
  const [typed, setTyped] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(-1);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const nick = cleanNickname(value);
  useEffect(() => {
    if (!typed || !isNickname(nick)) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/players?q=${encodeURIComponent(nick)}`, { signal: abort.signal });
        setReply((await response.json()) as Reply);
        setPicked(-1);
        setOpen(true);
      } catch {
        // Подсказки необязательны: поиск по кнопке покажет причину сам.
      }
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [nick, typed]);

  const players = open && isNickname(nick) ? (reply?.players ?? []) : [];
  const hint =
    error ||
    (typed && isNickname(nick) && reply && !players.length && open
      ? (reply.message ?? 'Подсказок нет. Проверьте написание ника.')
      : '');

  const comparing = versus !== undefined;
  const action = comparing ? '/compare' : '/search';
  const field = comparing ? (versus ? 'b' : 'a') : 'q';
  const search = (q: string) => {
    const params = new URLSearchParams(versus ? { a: versus } : {});
    params.set(field, q);
    return `${action}?${params}`;
  };
  const page = (player: string) =>
    !comparing ? `/player/${player}` : versus ? `/compare/${versus}/${player}` : search(player);

  const go = (href: string) => {
    setOpen(false);
    startTransition(() => router.push(href));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = players[picked];
    if (chosen) return go(page(chosen));
    if (!isNickname(nick)) return setError(RULE);
    go(search(nick));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return setOpen(false);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !players.length) return;
    event.preventDefault();
    // Между последней и первой подсказкой стоит само поле ввода (-1)
    const size = players.length + 1;
    setPicked(((picked + 1 + step + size) % size) - 1);
  };

  return (
    <div
      className="find"
      id={comparing ? undefined : 'find'}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <form action={action} role="search" onSubmit={submit}>
        {versus && <input type="hidden" name="a" value={versus} />}
        <input
          type="text"
          name={field}
          value={value}
          placeholder={versus ? 'Ник соперника' : 'Ник игрока'}
          aria-label={`${versus ? 'Ник соперника' : 'Ник игрока'} на европейском сервере`}
          role="combobox"
          aria-expanded={players.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={picked >= 0 ? `${id}-${picked}` : undefined}
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={24}
          autoFocus={autoFocus}
          onChange={(event) => {
            setValue(event.target.value);
            setTyped(true);
            setError('');
            setPicked(-1);
          }}
          onKeyDown={onKeyDown}
        />
        <button className="btn go" disabled={pending}>
          {pending ? 'Ищем…' : versus ? 'Сравнить' : comparing ? 'Выбрать' : 'Найти'}
        </button>
      </form>
      <ul id={`${id}-list`} role="listbox" aria-label="Подходящие игроки" hidden={!players.length}>
        {players.map((player, index) => (
          <li
            key={player}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === picked}
            onPointerEnter={() => setPicked(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => go(page(player))}
          >
            {player}
          </li>
        ))}
      </ul>
      <p className="hint" id={`${id}-hint`} role="status">
        {hint}
      </p>
    </div>
  );
}

function SavedOnly() {
  return (
    <div className="act" style={{ pointerEvents: 'auto' }}>
      <Link className="btn go" href="/player/karpo1980">
        Открыть досье karpo1980
      </Link>
    </div>
  );
}

export const PlayerSearch: typeof SearchBox = STATIC ? SavedOnly : SearchBox;
