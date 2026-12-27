/**
 * Схема истории. Команды можно выполнять повторно, поэтому сайт прогоняет их при первом подключении.
 * Блокировка нужна, чтобы два сервера, запущенных одновременно, не создавали таблицы наперегонки.
 */
export const SCHEMA = `
begin;
select pg_advisory_xact_lock(1980);

create table if not exists history_players (
  account_id bigint primary key,
  nickname   text not null,
  viewed_at  timestamptz not null default now()
);

create table if not exists history_snapshots (
  account_id  bigint not null references history_players on delete cascade,
  day         date not null,
  taken_at    timestamptz not null,
  random_only boolean not null,
  battles     integer not null check (battles > 0),
  wins        integer not null,
  damage      bigint not null,
  rating      integer not null,
  simulated   boolean not null default false,
  primary key (account_id, day)
);

commit;
`;
