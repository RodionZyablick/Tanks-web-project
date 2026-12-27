/** Поля ответов API, которые использует сайт. Справка: https://developers.wargaming.net/reference/ */
export type WgEnvelope<T> =
  | { status: 'ok'; data: T; meta?: { count?: number; total?: number; page_total?: number } }
  | { status: 'error'; error: { code: number; message: string; field?: string | null } };

export type WgPlayerRef = { account_id: number; nickname: string };

export type WgStats = {
  battles: number;
  wins: number;
  losses: number;
  draws: number;
  survived_battles: number;
  damage_dealt: number;
  damage_received: number;
  frags: number;
  battle_avg_xp: number;
  avg_damage_blocked: number;
  avg_damage_assisted: number;
  max_damage: number;
  max_damage_tank_id: number | null;
  max_frags: number;
  max_frags_tank_id: number | null;
  max_xp: number;
  max_xp_tank_id: number | null;
};

export type WgAccount = {
  account_id: number;
  nickname: string;
  created_at: number;
  last_battle_time: number;
  global_rating: number;
  statistics: { random?: WgStats | null; all: WgStats };
};

type WgTankTotals = { battles: number; wins: number };
export type WgTank = {
  tank_id: number;
  mark_of_mastery: number;
  random?: WgTankTotals | null;
  all: WgTankTotals;
};

export type WgVehicle = { tank_id: number; name: string; tier: number; type: string; nation: string };
