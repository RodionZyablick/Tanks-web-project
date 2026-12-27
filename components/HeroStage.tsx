'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { getLook, subscribeLook } from '@/lib/look';
import { prefersCalm } from '@/lib/motion';
import {
  boomSound,
  engineSpeed,
  hearScene,
  shotSound,
  soundOff,
  soundOn,
  subscribeSound,
  toggleSound,
} from '@/lib/sound';

const Shoot = createContext<(() => void) | null>(null);

/** На этой точке пролёта камера смотрит на орудие, и танк стреляет сам */
const GUN = 2;

/**
 * Первый экран с 3D-танком. Без WebGL на его месте остаётся фотография.
 * С подписями `tour` экран замирает, и прокрутка ведёт камеру вокруг танка.
 */
export function HeroStage({
  number,
  photo,
  tour,
  children,
}: {
  number: string;
  photo: ReactNode;
  tour?: { title: string; text: string }[];
  children: ReactNode;
}) {
  const ride = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [shoot, setShoot] = useState<(() => void) | null>(null);
  const beats = tour?.length ?? 0;

  useEffect(() => {
    const box = stage.current;
    const frame = hero.current;
    const road = ride.current;
    if (!box || !frame || !road) return;
    let gone = false;
    let stop = () => {};
    let travel = (_: number) => {};
    let fire = () => {};
    let beat = 0;
    const calm = prefersCalm();

    const follow = () => {
      const spare = road.offsetHeight - frame.offsetHeight;
      const passed = -road.getBoundingClientRect().top;
      // На низком экране сцена сначала докручивается до своего низа и только потом замирает
      const lead = Math.max(0, frame.offsetHeight - innerHeight);
      const way =
        beats > 0
          ? spare > 0
            ? Math.min(1, Math.max(0, (passed - lead) / spare)) * beats
            : 0
          : Math.min(1, Math.max(0, passed / frame.offsetHeight));
      travel(way);
      const next = beats > 0 ? Math.round(way) : 0;
      if (next === beat) return;
      if (next === GUN && beat < GUN) fire();
      beat = next;
      frame.dataset.beat = String(next);
    };
    follow();
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', follow);

    const seen = new IntersectionObserver((entries) => hearScene(entries.at(-1)?.isIntersecting ?? false), {
      threshold: 0.25,
    });

    void Promise.all([import('@/lib/three/field'), import('@/lib/three/tank').then((tank) => tank.load())])
      .then(([{ field }, model]) => {
        if (gone) return;
        const canvas = document.createElement('canvas');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Трёхмерный танк с номером ${number} на поле боя`);
        box.append(canvas);
        try {
          const scene = field(canvas, {
            calm,
            number,
            model,
            tour: beats > 0,
            onBoom: boomSound,
            onDrive: engineSpeed,
          });
          const paint = () => scene.mood(getLook().skin);
          const unsubscribe = subscribeLook(paint);
          paint();
          travel = scene.travel;
          fire = () => {
            if (scene.shoot()) shotSound();
          };
          follow();
          seen.observe(canvas);
          setShoot(() => fire);
          stop = () => {
            unsubscribe();
            scene.dispose();
            canvas.remove();
          };
        } catch (error) {
          canvas.remove();
          throw error;
        }
      })
      .catch((error: unknown) => console.warn('3D недоступно, показано фото', error));

    return () => {
      gone = true;
      removeEventListener('scroll', follow);
      removeEventListener('resize', follow);
      seen.disconnect();
      hearScene(false);
      stop();
      setShoot(null);
    };
  }, [number, beats]);

  return (
    <Shoot value={shoot}>
      <div ref={ride} className={beats > 0 ? 'ride' : undefined} id="start">
        <header ref={hero} className="hero">
          <div className="stage">{photo}</div>
          <div ref={stage} className={shoot ? 'stage on' : 'stage'} />
          {children}
          {tour?.map(({ title, text }, index) => (
            <div className="beat w" data-at={index + 1} key={title}>
              <b className="num">{title}</b>
              <p>{text}</p>
            </div>
          ))}
        </header>
      </div>
    </Shoot>
  );
}

/** Кнопки сцены: выстрел и звук. Появляются вместе с ней. */
export function StageButtons() {
  const shoot = useContext(Shoot);
  const sound = useSyncExternalStore(subscribeSound, soundOn, soundOff);
  if (!shoot) return null;
  return (
    <>
      <button type="button" className="btn go" onClick={shoot}>
        Выстрелить
      </button>
      <button type="button" className="btn" onClick={toggleSound}>
        {sound ? 'Выключить звук' : 'Включить звук'}
      </button>
    </>
  );
}
