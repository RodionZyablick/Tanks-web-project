import type { StaticImageData } from 'next/image';
import type { ClassId } from '@/lib/dossier/types';
import ht from '@/assets/photos/ht.jpg';
import is2 from '@/assets/photos/is2.jpg';
import lt from '@/assets/photos/lt.jpg';
import mt from '@/assets/photos/mt.jpg';
import spg from '@/assets/photos/spg.jpg';
import su100 from '@/assets/photos/su100.jpg';
import su152 from '@/assets/photos/su152.jpg';
import t3485 from '@/assets/photos/t3485.jpg';
import td from '@/assets/photos/td.jpg';

type License = { name: string; url?: string };
export type Photo = {
  src: StaticImageData;
  /** Что на самом деле изображено */
  shows: string;
  file: string;
  author?: string;
  license: License;
};

const PUBLIC_DOMAIN: License = { name: 'общественное достояние' };
const CC0: License = { name: 'CC0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' };
const cc = (kind: 'by' | 'by-sa', version: string): License => ({
  name: `CC ${kind.toUpperCase()} ${version}`,
  url: `https://creativecommons.org/licenses/${kind}/${version}/`,
});

export const PHOTOS = {
  su100: {
    src: su100,
    shows: 'СУ-100',
    file: 'Hugh llewelyn Su-100 (6090313254).jpg',
    author: 'Hugh Llewelyn',
    license: cc('by-sa', '2.0'),
  },
  t3485: {
    src: t3485,
    shows: 'Т-34-85',
    file: 'T-34-85 Vienna.jpg',
    author: 'LeviJr00',
    license: cc('by', '4.0'),
  },
  is2: {
    src: is2,
    shows: 'ИС-2',
    file: 'TankBiathlon2016opening-10.jpg',
    author: 'Vitaly V. Kuzmin',
    license: cc('by-sa', '4.0'),
  },
  su152: {
    src: su152,
    shows: 'СУ-152',
    file: 'Советские самоходки СУ-152 преодолевают водную преграду.jpg',
    author: 'Владимир Гребнев',
    license: PUBLIC_DOMAIN,
  },
  lt: {
    src: lt,
    shows: 'M24 Chaffee',
    file: 'Light tank M24 Chaffee.jpg',
    author: 'Arkland',
    license: cc('by', '4.0'),
  },
  mt: {
    src: mt,
    shows: 'Leopard 1',
    file: 'Norwegian leopard 1 front in the snow.jpg',
    license: PUBLIC_DOMAIN,
  },
  ht: {
    src: ht,
    shows: 'ИС-2 и Т-34-85',
    file: 'Army2016demo-161.jpg',
    author: 'Vitaly V. Kuzmin',
    license: cc('by-sa', '4.0'),
  },
  td: {
    src: td,
    shows: 'Jagdpanther',
    file: 'German Jagdpanther Tank Destroyer (9817775236).jpg',
    author: 'Gary Todd',
    license: CC0,
  },
  spg: {
    src: spg,
    shows: 'M7 Priest',
    file: 'M7 Priest Gunfire Museum Brasschaat 13-03-2021 11-14-41.jpg',
    author: 'Paul Hermans',
    license: cc('by-sa', '4.0'),
  },
} satisfies Record<string, Photo>;

export type PhotoId = keyof typeof PHOTOS;
export const CLASS_PHOTO: Record<ClassId, PhotoId> = { td: 'td', ht: 'ht', mt: 'mt', spg: 'spg', lt: 'lt' };
