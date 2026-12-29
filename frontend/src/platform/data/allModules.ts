import { MODULE_01 } from '../../modules/module-01/module01';
import { MODULE_02 } from '../../modules/module-02/module02';
import { MODULE_03 } from '../../modules/module-03/module03';
import { MODULE_04 } from '../../modules/module-04/module04';
import { MODULE_05 } from '../../modules/module-05/module05';
import { MODULE_06 } from '../../modules/module-06/module06';
import { MODULE_07 } from '../../modules/module-07/module07';
import { MODULE_08 } from '../../modules/module-08/module08';
import { MODULE_09 } from '../../modules/module-09/module09';
import { MODULE_10 } from '../../modules/module-10/module10';
import { MODULE_11 } from '../../modules/module-11/module11';
import { MODULE_12 } from '../../modules/module-12/module12';
import { MODULE_13 } from '../../modules/module-13/module13';
import { MODULE_14 } from '../../modules/module-14/module14';
import { MODULE_15 } from '../../modules/module-15/module15';
import { MODULE_16 } from '../../modules/module-16/module16';
import { MODULE_17 } from '../../modules/module-17/module17';
import { MODULE_18 } from '../../modules/module-18/module18';
import type { CourseModule } from '../types/platform';

export const ALL_MODULES: Record<number, CourseModule> = {
  1: MODULE_01,
  2: MODULE_02,
  3: MODULE_03,
  4: MODULE_04,
  5: MODULE_05,
  6: MODULE_06,
  7: MODULE_07,
  8: MODULE_08,
  9: MODULE_09,
  10: MODULE_10,
  11: MODULE_11,
  12: MODULE_12,
  13: MODULE_13,
  14: MODULE_14,
  15: MODULE_15,
  16: MODULE_16,
  17: MODULE_17,
  18: MODULE_18,
};

export function getModuleByNumber(moduleNumber: number): CourseModule {
  return ALL_MODULES[moduleNumber] || MODULE_01;
}
