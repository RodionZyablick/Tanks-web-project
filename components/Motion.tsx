'use client';

import { useEffect } from 'react';
import { growBars, prefersCalm, riseChildren } from '@/lib/motion';

/**
 * Параллакс фотографий, наклон карточек и появление блоков для серверной разметки.
 * Элементы помечены data-par, data-rise и data-grow.
 */
export function Motion() {
  useEffect(() => {
    if (prefersCalm()) return;
    const gone = new AbortController();
    const { signal } = gone;

    const layers = [...document.querySelectorAll<HTMLElement>('[data-par]')];
    let queued = 0;
    const move = () => {
      queued = 0;
      for (const layer of layers) {
        const box = layer.parentElement!.getBoundingClientRect();
        if (box.bottom <= 0 || box.top >= innerHeight) continue;
        const offset = (box.top + box.height / 2 - innerHeight / 2) / (innerHeight + box.height);
        layer.style.transform = `translateY(${(offset * -0.22 * box.height).toFixed(1)}px)`;
      }
    };
    addEventListener('scroll', () => (queued ||= requestAnimationFrame(move)), { passive: true, signal });
    move();

    for (const card of document.querySelectorAll<HTMLElement>('.car')) {
      const photo = card.querySelector<HTMLElement>('.pic');
      if (!photo) continue;
      card.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'mouse') return;
          const box = card.getBoundingClientRect();
          const x = (event.clientX - box.left) / box.width - 0.5;
          const y = (event.clientY - box.top) / box.height - 0.5;
          card.style.transform = `rotateY(${x * 9}deg) rotateX(${-y * 9}deg)`;
          photo.style.transform = `translate(${-x * 22}px,${-y * 22}px)`;
        },
        { signal },
      );
      card.addEventListener(
        'pointerleave',
        () => {
          card.style.transform = photo.style.transform = '';
        },
        { signal },
      );
    }

    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          seen.unobserve(target);
          if (target.hasAttribute('data-grow')) growBars(target);
          else riseChildren(target);
        }
      },
      { threshold: 0.15 },
    );
    document.querySelectorAll('[data-rise],[data-grow]').forEach((block) => seen.observe(block));

    return () => {
      gone.abort();
      seen.disconnect();
      cancelAnimationFrame(queued);
    };
  }, []);
  return null;
}
