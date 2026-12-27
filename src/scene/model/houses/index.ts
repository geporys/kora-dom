import { bp100 } from './bp-100';
import { kd02 } from './kd-02';
import { kd03 } from './kd-03';
import { kd04 } from './kd-04';
import { kd05 } from './kd-05';
import { kd07 } from './kd-07';
import { kd11 } from './kd-11';
import type { House } from '../types';

export const houses: Record<string, House> = {
  'bp-100': bp100,
  'kd-02': kd02,
  'kd-03': kd03,
  'kd-04': kd04,
  'kd-05': kd05,
  'kd-07': kd07,
  'kd-11': kd11,
};
