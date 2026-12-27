import type { ClassId, Dossier, TankLine } from './types';

export type CarPhotoId = 'su100' | 't3485' | 'is2' | 'su152' | ClassId;
export type Car = { tank: TankLine; photo: CarPhotoId };

/** Машины, для которых есть снимок их прототипа. */
const OWN_PHOTO: Record<string, CarPhotoId> = {
  'СУ-100': 'su100',
  'Т-34-85': 't3485',
  ИС: 'is2',
  'ИС-2': 'is2',
  'СУ-152': 'su152',
  'M24 Chaffee': 'lt',
  'Leopard 1': 'mt',
  Jagdpanther: 'td',
  'M7 Priest': 'spg',
};

/**
 * До четырёх карточек из десяти самых обкатанных машин: сначала те, чей прототип есть на фото,
 * затем остальные со снимком танка того же класса. Один снимок дважды не показываем.
 */
export function pickCars(d: Dossier, limit = 4): Car[] {
  const top = d.tanks.slice(0, 10);
  const used = new Set<CarPhotoId>();
  const cars: Car[] = [];
  const take = (photoOf: (tank: TankLine) => CarPhotoId | null | undefined) => {
    for (const tank of top) {
      const photo = photoOf(tank);
      if (cars.length === limit) return;
      if (!photo || used.has(photo) || cars.some((car) => car.tank === tank)) continue;
      used.add(photo);
      cars.push({ tank, photo });
    }
  };
  take((tank) => OWN_PHOTO[tank.name]);
  take((tank) => tank.classId);
  return cars.sort((a, b) => b.tank.battles - a.tank.battles);
}
