import { BOARDS } from '../src/game/boards';
import { FORMATION_DEFS, RELIC_DEFS } from '../src/game/defs';
import { INSTRUMENT_DEFS } from '../src/game/instruments';
import { OMEN_DEFS } from '../src/game/omens';
const names=(items:Record<string,{name:string}>)=>Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.name]));
export const catalog={board:names(BOARDS),instrument:names(INSTRUMENT_DEFS),formation:names(FORMATION_DEFS),
  relic:names(RELIC_DEFS),omen:names(OMEN_DEFS)};

import { validDegree } from '../src/game/degrees';
export const validSetup=(s:{board:unknown;instrument:unknown;degree:unknown})=>
  typeof s.board==='string' && Object.hasOwn(BOARDS,s.board) &&
  typeof s.instrument==='string' && Object.hasOwn(INSTRUMENT_DEFS,s.instrument) && validDegree(s.degree);
