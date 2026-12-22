import type { Quest, Realm } from '../types';
import { realm01Basics } from './realm01-basics';
import { realm02Operators } from './realm02-operators';
import { realm03StringsMath } from './realm03-strings-math';
import { realm04Selection } from './realm04-selection';
import { realm05Loops } from './realm05-loops';
import { realm06Arrays } from './realm06-arrays';
import { realm07Subroutines } from './realm07-subroutines';
import { realm08Textfiles } from './realm08-textfiles';
import { realm09Algorithms } from './realm09-algorithms';
import { realm10UdtRandomFiles } from './realm10-udt-randomfiles';
import { realm11AdtRecursion } from './realm11-adt-recursion';
import { realm12OopBoss } from './realm12-oop-boss';

export const REALMS: Realm[] = [
  realm01Basics,
  realm02Operators,
  realm03StringsMath,
  realm04Selection,
  realm05Loops,
  realm06Arrays,
  realm07Subroutines,
  realm08Textfiles,
  realm09Algorithms,
  realm10UdtRandomFiles,
  realm11AdtRecursion,
  realm12OopBoss,
];

export const ALL_QUESTS: Quest[] = REALMS.flatMap((r) => r.quests);

export function getQuestById(id: string): Quest | undefined {
  return ALL_QUESTS.find((q) => q.id === id);
}

export function getRealmById(id: string): Realm | undefined {
  return REALMS.find((r) => r.id === id);
}
