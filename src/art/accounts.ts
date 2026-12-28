import { RELIC_DEFS, RECEIPT_RELICS } from '../game/relics';
import type { Term } from '../game/propositions';
import { hash } from './rough';
import { accounts } from './relics/accounts';
import { drawRelic, relicMarkup } from './relics/kit';

// The Ledger can be read while the ordinary cabinet drawings are still being fetched.
const samples = new Map<string,string>();
export function receiptArt(i:number) {
  const id = RECEIPT_RELICS[i] as keyof typeof accounts;
  const { rarity } = RELIC_DEFS[id];
  let plate=samples.get(id);
  if (!plate) {
    plate=drawRelic(accounts[id],hash('relic:'+id),rarity);
    samples.set(id,plate);
  }
  return relicMarkup(plate,rarity,0,id);
}

const stamps: Record<Term,string> = {
  time:'M9 5H31M9 35H31M12 5Q12 15 19 19V21Q12 25 12 35M28 5Q28 15 21 19V21Q28 25 28 35M14 10L20 14L26 10M14 34Q20 26 26 34M20 23V25',
  hand:'M14 33Q7 26 5 18Q6 14 10 18L13 23L11 10Q12 6 15 9L18 18V6Q20 2 22 6L23 18L26 9Q29 6 30 10L28 21L32 16Q35 14 35 18L28 33ZM14 26Q17 21 24 23M15 36H28',
  blind:'M4 20Q20 -1 36 20Q20 41 4 20ZM14 20A6 6 0 1 0 26 20A6 6 0 1 0 14 20M9 33L31 6M19 19H21',
  research:'M7 22A13 13 0 1 0 33 22A13 13 0 1 0 7 22M17 6A3 3 0 1 0 23 6A3 3 0 1 0 17 6M20 10V35M7 22H33M10 32L30 12M13 17L27 28',
  apprentice:'M5 34L14 23L25 11L35 5L31 16L17 29ZM14 23L17 29M25 11L31 16M20 34H35M24 30H35',
  collector:'M4 16L11 8H29L36 16L20 34ZM4 16H36M11 8L15 16L20 34L25 16L29 8M15 16L20 8L25 16',
  shelf:'M6 34V6H34V34ZM6 20H34M11 9V17M14 9V17M18 9L21 17M26 10V17M30 10V17M9 35V37M31 35V37',
  quiet:'M25 5C7 0 0 25 16 33Q30 39 35 24Q13 28 25 5ZM29 9L30 13L34 14L30 15L29 19L28 15L24 14L28 13Z',
  loan:'M9 5H31V35H9ZM12 9H28M12 13H28M12 17H23M13 26Q17 15 19 25Q18 32 15 30Q13 26 25 27M28 22V32M25 23Q32 23 26 28Q23 31 31 30',
  everything:'M4 13H36V32H4ZM4 13L11 6H29L36 13M4 18H36M17 16H23V22H17ZM8 22V29H13M32 22V29H27M15 26H25',
  named:'M8 32Q8 26 16 24L17 20Q11 16 14 10Q18 3 25 8Q31 15 23 20L24 24Q32 26 32 32ZM12 32L19 27L24 32M17 14H18M23 14H24',
};
const edges = [
  stamps.time, 'M20 4Q14 13 9 21A12 12 0 1 0 31 21L20 4ZM14 22Q11 28 19 30',
  'M11 28L7 15L13 6L28 5L32 18L25 28ZM18 28V35H23V28M13 20L23 10M18 21L25 14',
  'M13 35V19H27V35ZM20 18Q10 14 21 4Q29 14 20 18M20 17V22M13 23L18 26L20 24L25 29L27 25',
  'M5 29L24 10L32 17L13 36ZM24 10L29 5L37 12L32 17M6 35H3M18 34H35M24 29H32',
  'M18 35Q1 28 12 13L17 20Q24 16 19 4Q33 13 30 23Q28 33 18 35ZM19 34Q13 28 23 21Q27 29 19 34Z',
];
function stamp(d:string) {
  return `<svg aria-hidden="true" data-engraved="true" viewBox="0 0 48 48" class="dp-stamp" fill="none" stroke="currentColor">
    <circle cx="24" cy="24" r="23"/><circle cx="24" cy="24" r="20.5" stroke-width="2" stroke-dasharray=".7 2"/>
    <path d="${d}" transform="translate(6 6) scale(.9)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
export const seal = (i:number) => stamp(edges[i]);
export const termSeal = (kind:Term) => stamp(stamps[kind]);

const rewards = {
  money: 'M6 24V31C6 37 30 37 30 31V26M6 27C6 33 30 33 30 27M6 23C6 29 30 29 30 23M6 24Q6 21 12 20M34 15A11 11 0 1 1 12 15A11 11 0 1 1 34 15ZM31 15A8 8 0 1 1 15 15A8 8 0 1 1 31 15ZM23 9V21M20 12H25M20 18H25',
  actions: stamps.time,
  slots: stamps.hand,
  auspices: 'M20 4L23 16L36 20L23 23L20 36L17 23L4 20L17 16ZM9 9L14 14M31 9L26 14M9 31L14 26M31 31L26 26M20 18V22M18 20H22',
  base: 'M5 21L14 12H26L35 21L26 33H14ZM5 21H35M14 12L11 21L17 33M26 12L29 21L23 33M16 7H24M20 3V11',
};
export const rewardSeal = (kind:keyof typeof rewards) => stamp(rewards[kind]);

// The glass runs out once. The crack and spilled sand stay legible at the size of a relic.
export const brokenGlass = `<svg viewBox="0 0 64 64" aria-hidden="true" data-engraved="true"
  fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M10 6H54V10H10ZM10 53H54V57H10ZM14 10V27L12 32M17 10V27L12 32M14 37L17 34V53H14ZM47 10V53H50V10"/>
  <path d="M20 10C20 22 23 26 30 30V33Q18 39 20 53H44Q45 43 39 38L42 36L36 35L39 32L34 33V30Q45 23 44 10Z"/>
  <path d="M23 16Q25 24 32 27Q39 23 41 16Q33 20 23 16ZM21 52Q26 50 31 45Q37 50 43 52Z" fill="currentColor" stroke="none"/>
  <path d="M32 30V32M32 35V36M32 39V41M34 33L29 37L25 36L23 42M7 26L3 24M7 34L2 36M4 47L10 41L9 48ZM56 51L60 46L61 52Z"/>
  <path d="M4 60H42M46 60H57M20 13H44M23 44L22 48M39 41L41 46M52 28L56 25L55 32Z" stroke-width=".9"/>
</svg>`;
