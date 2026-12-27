import { STATIC } from '@/lib/demo';
import type { ReactNode } from 'react';
import { PlayerSearch } from './PlayerSearch';
import { SiteNav } from './SiteNav';

/** Страница с одним сообщением и поиском: ошибки, пустые ответы, список совпадений. */
export function Message({
  title,
  text,
  query,
  versus,
  children,
}: {
  title: ReactNode;
  text: ReactNode;
  query?: string;
  /** Поиск ведёт на сравнение, см. PlayerSearch */
  versus?: string;
  children?: ReactNode;
}) {
  return (
    <>
      <SiteNav
        links={[
          { href: '/player/karpo1980', label: 'Пример досье' },
          ...(STATIC ? [] : [{ href: '/compare', label: 'Сравнить игроков' }]),
        ]}
      />
      <main className="page w">
        <h1>{title}</h1>
        <p>{text}</p>
        <PlayerSearch key={`${versus} ${query}`} initial={query} versus={versus} />
        {children}
      </main>
    </>
  );
}
