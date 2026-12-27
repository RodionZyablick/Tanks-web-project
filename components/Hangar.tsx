'use client';

import { useEffect, useRef, useState } from 'react';
import { accentRgb, getLook, subscribeLook } from '@/lib/look';
import { prefersCalm } from '@/lib/motion';
import type { HangarScene, PartId } from '@/lib/three/hangar';

type Part = { id: PartId; name: string; text: string };

export function Hangar({ number, gunNote }: { number: string; gunNote: string }) {
  const parts: Part[] = [
    {
      id: 'turret',
      name: 'Башня',
      text: 'Самая защищённая часть у большинства тяжёлых танков. Спрячьте корпус за бугром, и врагу останется только она. Слабое место сверху: командирская башенка.',
    },
    {
      id: 'gun',
      name: 'Орудие',
      text: `${gunNote} Перед выстрелом дождитесь полного сведения: на ходу и при повороте башни разброс растёт.`,
    },
    {
      id: 'hull',
      name: 'Корпус',
      text: 'Верхняя лобовая плита стоит под наклоном, поэтому держит удар лучше бортов и кормы. Доворот ромбом добавляет ей приведённой толщины.',
    },
    {
      id: 'run',
      name: 'Ходовая',
      text: 'Сбитая гусеница останавливает танк под огнём. Попадание в переднее или заднее колесо сбивает её чаще всего.',
    },
  ];
  const [active, setActive] = useState<PartId>('turret');
  const [apart, setApart] = useState(45);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<Partial<Record<PartId, HTMLButtonElement | null>>>({});
  const scene = useRef<HangarScene | null>(null);
  // Сцена читает значения каждый кадр, поэтому держим их в ref
  const live = useRef({ active, apart });

  useEffect(() => {
    live.current = { active, apart };
    scene.current?.glow(active);
  }, [active, apart]);

  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    let gone = false;
    let stop = () => {};

    const start = async () => {
      const [{ hangar }, model] = await Promise.all([
        import('@/lib/three/hangar'),
        import('@/lib/three/tank').then((tank) => tank.load()),
      ]);
      if (gone) return;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Трёхмерная модель танка в ангаре');
      box.append(canvas);
      try {
        const made = hangar(canvas, {
          calm: prefersCalm(),
          number,
          model,
          progress: () => live.current.apart / 100,
          dots: dots.current,
        });
        const paint = () => made.tint(accentRgb(getLook().hue));
        const unsubscribe = subscribeLook(paint);
        paint();
        made.glow(live.current.active);
        scene.current = made;
        setReady(true);
        stop = () => {
          unsubscribe();
          made.dispose();
          canvas.remove();
        };
      } catch (error) {
        canvas.remove();
        throw error;
      }
    };

    // Вторую сцену собираем, только когда до неё почти долистали
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        start().catch((error: unknown) => console.warn('3D недоступно', error));
      },
      { rootMargin: '900px' },
    );
    near.observe(box);

    return () => {
      gone = true;
      near.disconnect();
      stop();
      scene.current = null;
      setReady(false);
    };
  }, [number]);

  const shown = parts.find((part) => part.id === active);
  return (
    <section className="hangar" id="hangar">
      <div ref={stage} className={ready ? 'stage on' : 'stage'} />
      <div className="dots">
        {parts.map((part) => (
          <button
            key={part.id}
            type="button"
            ref={(node) => {
              dots.current[part.id] = node;
            }}
            aria-label={part.name}
            aria-pressed={part.id === active}
            onClick={() => setActive(part.id)}
          />
        ))}
      </div>
      <div className="w">
        <div>
          <h2>Разберите танк на узлы</h2>
          <label htmlFor="apart">Собран / разобран</label>
          <input
            type="range"
            id="apart"
            min={0}
            max={100}
            value={apart}
            onChange={(event) => setApart(Number(event.target.value))}
          />
          <div className="part" aria-live="polite">
            <h3>{shown?.name}</h3>
            <p>{shown?.text}</p>
          </div>
          <small>Модель придумана для этого сайта и не повторяет машину из игры. Танк можно крутить.</small>
        </div>
      </div>
    </section>
  );
}
