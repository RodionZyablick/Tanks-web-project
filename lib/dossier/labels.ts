import type { ClassId } from './types';

export const CLASS_BY_TYPE: Record<string, ClassId> = {
  'AT-SPG': 'td',
  heavyTank: 'ht',
  mediumTank: 'mt',
  SPG: 'spg',
  lightTank: 'lt',
};

export const CLASS_LABEL: Record<ClassId, { name: string; on: string }> = {
  td: { name: 'ПТ-САУ', on: 'на ПТ-САУ' },
  ht: { name: 'Тяжёлые танки', on: 'на тяжёлых танках' },
  mt: { name: 'Средние танки', on: 'на средних танках' },
  spg: { name: 'САУ', on: 'на САУ' },
  lt: { name: 'Лёгкие танки', on: 'на лёгких танках' },
};

export const NATION_LABEL: Record<string, string> = {
  ussr: 'СССР',
  usa: 'США',
  germany: 'Германия',
  france: 'Франция',
  poland: 'Польша',
  uk: 'Великобритания',
  china: 'Китай',
  czech: 'Чехословакия',
  japan: 'Япония',
  italy: 'Италия',
  sweden: 'Швеция',
};
