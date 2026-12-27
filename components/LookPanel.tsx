'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import {
  DEFAULT_LOOK,
  getLook,
  setLook,
  SKIN_HUE,
  SKIN_NAME,
  SKINS,
  subscribeLook,
  type Skin,
} from '@/lib/look';
import { prefersCalm } from '@/lib/motion';

/** Кнопка с палитрой: тема и цвет перекрашивают страницу и обе 3D-сцены. */
export function LookPanel() {
  const look = useSyncExternalStore(subscribeLook, getLook, () => DEFAULT_LOOK);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    addEventListener('keydown', onKey);
    addEventListener('pointerdown', onPress);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  const choose = (skin: Skin, event: MouseEvent) => {
    if (skin === look.skin) return;
    const apply = () => setLook({ skin, hue: SKIN_HUE[skin] });
    if (prefersCalm() || !document.startViewTransition) return apply();

    // Новая тема раскрывается кругом из точки нажатия
    const x = event.clientX || innerWidth - 60;
    const y = event.clientY || 60;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document
      .startViewTransition(apply)
      .ready.then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 650,
            easing: 'cubic-bezier(.3,.7,.2,1)',
            pseudoElement: '::view-transition-new(root)',
          },
        ),
      )
      .catch(() => {
        // Переход прерван следующим, тема уже применена.
      });
  };

  return (
    <div ref={box} className="look">
      <button
        ref={toggle}
        id="look"
        type="button"
        aria-label="Вид сайта"
        aria-expanded={open}
        aria-controls="sheet"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0 0 18c1.6 0 2.4-1 2.4-2.1 0-1.5-1.3-1.7-1.3-2.9 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3ZM7 13.2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4.2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
        </svg>
      </button>
      <div className={open ? 'sheet open' : 'sheet'} id="sheet" role="group" aria-label="Вид сайта">
        <span>Тема</span>
        <div className="pick">
          {SKINS.map((skin) => (
            <button
              key={skin}
              type="button"
              aria-pressed={skin === look.skin}
              onClick={(event) => choose(skin, event)}
            >
              {SKIN_NAME[skin]}
            </button>
          ))}
        </div>
        <label htmlFor="hue">Цвет акцента</label>
        <input
          type="range"
          className="hue"
          id="hue"
          min={0}
          max={360}
          value={look.hue}
          onChange={(event) => setLook({ skin: look.skin, hue: Number(event.target.value) })}
        />
      </div>
    </div>
  );
}
