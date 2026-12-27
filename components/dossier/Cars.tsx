import Image from 'next/image';
import { Rows } from '@/components/Rows';
import { PHOTOS } from '@/lib/content/photos';
import { pickCars } from '@/lib/dossier/cars';
import { tanksTitle } from '@/lib/dossier/copy';
import type { Dossier } from '@/lib/dossier/types';
import { BATTLES, num, percent, roman, words } from '@/lib/format';

export function Cars({ d }: { d: Dossier }) {
  const top = d.tanks.slice(0, 10);
  if (!top.length) return null;
  const cars = pickCars(d);
  return (
    <section className="band" id="cars">
      <div className="w">
        <h2>{tanksTitle(d).replace(/ (?=[A-Z0-9]{1,2}\b)/g, '\u00a0')}</h2>
        <p>
          На фото настоящие машины: прототип танка из игры или машина того же класса. Ниже самые обкатанные
          танки аккаунта.
        </p>
        {cars.length === 4 && (
          <div className="cars" data-rise>
            {cars.map(({ tank, photo }) => {
              const { src, shows } = PHOTOS[photo];
              return (
                <article className="car" key={tank.name}>
                  <div className="pic">
                    <Image src={src} alt={`Фото: ${shows}`} fill sizes="(max-width: 760px) 94vw, 640px" />
                  </div>
                  <div className="cap">
                    <h3>{tank.name}</h3>
                    {num(tank.battles)} {words(tank.battles, BATTLES)}, {percent(tank.winrate)} побед
                    {shows !== tank.name && <small>На фото {shows}</small>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <ol className="sheetlist" data-grow>
          <Rows
            items={top.map((tank) => ({ ...tank, label: `${tank.name}, ${roman(tank.tier)}` }))}
            average={d.winrate}
          />
        </ol>
        <small>
          Полоса показывает число боёв, справа доля побед. ▲ отмечает машины выше среднего по аккаунту, то
          есть больше {percent(d.winrate)}.
        </small>
      </div>
    </section>
  );
}
