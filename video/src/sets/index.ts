// Every drawn set, by id. The ids match lib/marketing/story-sets.js (the world_* ids are the street).
import { FOOD_SETS } from './food';
import { FOOD2_SETS } from './food2';
import { FREIGHT_SETS } from './freight';
import { FREIGHT2_SETS } from './freight2';
import { HOME_SETS } from './home';
import { HOME2_SETS } from './home2';
import { OFFICE_SETS } from './office';
import { OFFICE2_SETS } from './office2';
import { TRADES_SETS } from './trades';
import { TRADES2_SETS } from './trades2';
import type { SetDef } from './types';

export const ALL_SETS: SetDef[] = [
  ...HOME_SETS, ...HOME2_SETS, ...TRADES_SETS, ...TRADES2_SETS, ...FOOD_SETS, ...FOOD2_SETS,
  ...FREIGHT_SETS, ...FREIGHT2_SETS, ...OFFICE_SETS, ...OFFICE2_SETS,
];
export const SET_BY_ID: Record<string, SetDef> = Object.fromEntries(ALL_SETS.map((s) => [s.id, s]));
