export type ClassId = 'td' | 'ht' | 'mt' | 'spg' | 'lt';

export type Totals = { battles: number; winrate: number };
export type Slice = Totals & { label: string };
export type TankLine = Totals & { name: string; tier: number; classId: ClassId | null };
export type RecordLine = { value: number; label: string; tank?: string };

/** Всё, что нужно странице игрока, независимо от источника данных. */
export type Dossier = {
  source: 'live' | 'snapshot';
  takenAt: string;
  accountId: number;
  nickname: string;
  createdAt: string;
  lastBattleAt: string;
  /** false, если API не выделил случайные бои и взята общая статистика */
  randomOnly: boolean;
  rating: number;
  battles: number;
  wins: number;
  losses: number;
  draws: number;
  winrate: number;
  avgDamage: number;
  frags: number;
  survivedPct: number;
  /** null, если делить не на что: танк ни разу не погиб или не получал урона */
  fragsPerDeath: number | null;
  damageRatio: number | null;
  avgXp: number;
  avgBlocked: number;
  avgAssisted: number;
  bestDamage: number;
  records: RecordLine[];
  /** Знаки классности: «Мастер», 1, 2, 3 степень, без знака */
  mastery: [number, number, number, number, number];
  awards: { kinds: number; total: number } | null;
  /** Машины по числу боёв, самые обкатанные первыми */
  tanks: TankLine[];
  byClass: (Slice & { classId: ClassId })[];
  byTier: (Slice & { tier: number })[];
  byNation: Slice[];
};
