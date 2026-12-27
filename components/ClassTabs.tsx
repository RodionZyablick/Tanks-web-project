'use client';

import Image from 'next/image';
import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { CLASS_GUIDE, TRAITS } from '@/lib/content/classes';
import { CLASS_PHOTO, PHOTOS } from '@/lib/content/photos';
import { CLASS_LABEL } from '@/lib/dossier/labels';
import type { Dossier } from '@/lib/dossier/types';
import { BATTLES, num, percent, words } from '@/lib/format';
import { TankIcon } from './TankIcon';

export function ClassTabs({ byClass }: { byClass: Dossier['byClass'] }) {
  // Открываем класс, на котором игрок провёл больше всего боёв
  const favourite = CLASS_GUIDE.findIndex((guide) => guide.id === byClass[0]?.classId);
  const [active, setActive] = useState(Math.max(0, favourite));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const guide = CLASS_GUIDE[active] ?? CLASS_GUIDE[0]!;
  const photo = PHOTOS[CLASS_PHOTO[guide.id]];
  const totals = byClass.find((item) => item.classId === guide.id);
  const strongest = Math.max(...guide.traits);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + CLASS_GUIDE.length) % CLASS_GUIDE.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Классы техники" onKeyDown={onKeyDown}>
        {CLASS_GUIDE.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-controls="class-pane"
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
          >
            <TankIcon kind={item.id} />
            {CLASS_LABEL[item.id].name}
          </button>
        ))}
      </div>
      <div className="pane" role="tabpanel" id="class-pane" aria-labelledby={`tab-${guide.id}`}>
        <Image
          key={guide.id}
          src={photo.src}
          alt={`Фото: ${photo.shows}`}
          sizes="(max-width: 760px) 94vw, 660px"
        />
        <div>
          <h3>
            {totals
              ? `${num(totals.battles)} ${words(totals.battles, BATTLES)}, ${percent(totals.winrate)} побед`
              : 'На этом классе боёв ещё не было'}
          </h3>
          <p>{guide.role}</p>
          <p>
            <b>Частая ошибка.</b> {guide.mistake}
          </p>
          <div className="bars">
            {TRAITS.map((trait, index) => (
              <div key={trait} style={{ display: 'contents' }}>
                <span>{trait}</span>
                <i
                  className={guide.traits[index] === strongest ? 'max' : undefined}
                  style={{ '--v': `${guide.traits[index]}%` } as CSSProperties}
                />
              </div>
            ))}
          </div>
          <small>Полосы: условная оценка класса в среднем. На фото {photo.shows}.</small>
        </div>
      </div>
    </>
  );
}
