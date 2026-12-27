'use client';

import { STATIC } from '@/lib/demo';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LookPanel } from './LookPanel';

export type NavLink = { href: string; label: string };

export function SiteNav({ brand = 'Танковое досье', links = [] }: { brand?: string; links?: NavLink[] }) {
  const [current, setCurrent] = useState('');
  const anchors = links.flatMap((link) => (link.href.startsWith('#') ? link.href.slice(1) : [])).join(' ');

  useEffect(() => {
    if (!anchors) return;
    const spy = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          setCurrent((id) => (isIntersecting ? target.id : id === target.id ? '' : id));
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    for (const id of anchors.split(' ')) {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    }
    return () => spy.disconnect();
  }, [anchors]);

  return (
    <nav aria-label="Разделы">
      <Link className="brand" href="/">
        {brand}
      </Link>
      <div className="links">
        {links.map(({ href, label }) =>
          href.startsWith('#') ? (
            <a key={href} href={href} aria-current={href === `#${current}` || undefined}>
              {label}
            </a>
          ) : (
            <Link key={href} href={href}>
              {label}
            </Link>
          ),
        )}
      </div>
      {!STATIC && (
        <Link className="home" href="/#find" aria-label="Найти игрока">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5l5 5" />
          </svg>
        </Link>
      )}
      <LookPanel />
    </nav>
  );
}
