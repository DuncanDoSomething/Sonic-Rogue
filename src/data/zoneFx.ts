// ---------------------------------------------------------------------------
// Zone-effecten die meer doen dan een stat (docs/design/mechanics.md §12.1):
// Toy Kingdom: Gachapop, Music Plant: Feel the Groove, Twinkle Snow: Frostbite,
// Ice Paradise: Slippery Mirror Ice, Sky Canyon: Strong Winds. (Hot Crater: Burn, zie zones.ts)
// Hier staan de regels en getallen; BattleScene laat ze zien.
// ---------------------------------------------------------------------------

import type { ZoneEffect } from './zones';

// ------------------------------------------------------------ Twinkle Snow: Frostbite
/** Beurten in het veld voor je character bevriest (KO). */
export const FROST_TURNS = 5;
/** Per beurt op de bank warmt hij zoveel op (tot FROST_TURNS). */
export const FROST_WARM = 2;

// ------------------------------------------------------------ Chao Army (Cream's nieuwe ultimate)
/** Zoveel beurten liggen de slechte zone-effecten stil (de beurt van de ultimate zelf telt niet mee). */
export const CALM_TURNS = 3;
/** Welke effecten dat zijn: alleen de slechte. De gacha en de noten zijn (ook) goed voor je, die blijven. */
export const CALM_KINDS: Array<ZoneEffect['kind']> = ['heat', 'frostbite', 'mirror', 'wind'];

// ------------------------------------------------------------ Sky Canyon: Strong Winds
/** Op beurt 3 van de windklok 50% kans op een windstoot, op beurt 4 altijd. */
export const WIND_MAYBE = 3;
export const WIND_SURE = 4;
export const WIND_CHANCE = 0.5;
/** Blaast de wind deze beurt? `clock` = beurten sinds de vorige windstoot, deze beurt meegeteld. */
export function windGust(clock: number, rng: () => number) {
  return clock >= WIND_SURE || (clock === WIND_MAYBE && rng() < WIND_CHANCE);
}

// ------------------------------------------------------------ Music Plant: Feel the Groove
export type Note = 'staccato' | 'syncope' | 'breather' | 'wrong';
export const NOTES: Note[] = ['staccato', 'syncope', 'breather', 'wrong'];
export const NOTE_INFO: Record<Note, { name: string; desc: string; color: number; hex: string }> = {
  staccato: { name: 'STACCATO!', desc: 'Your attack splits into 2 hits of 60% power.', color: 0x6ad8ff, hex: '#6ad8ff' },
  syncope:  { name: 'SYNCOPE!', desc: 'Turn order flips for you: the slower one goes first.', color: 0xc08aff, hex: '#c08aff' },
  breather: { name: 'BREATHER!', desc: 'Heal 1/8 of your max HP at the end of the turn.', color: 0x7cf07c, hex: '#7cf07c' },
  wrong:    { name: 'WRONG NOTE!', desc: 'You are stunned this turn (never twice in a row).', color: 0xff9a5a, hex: '#ff9a5a' },
};
export const STACCATO_POWER = 0.6;
export const BREATHER_HEAL = 1 / 8;
/** Random noot; Wrong Note nooit twee keer achter elkaar. */
export function rollNote(last: Note | undefined, rng: () => number): Note {
  const pool = last === 'wrong' ? NOTES.filter(n => n !== 'wrong') : NOTES;
  return pool[Math.floor(rng() * pool.length)] ?? 'staccato';
}

// ------------------------------------------------------------ Toy Kingdom: Gachapop
export type Ball = 'rings' | 'sonic' | 'egg1' | 'egg2' | 'chao' | 'egg3';
/** chip = korte tekst op het zone-chipje onder de wave-titel; short = nog korter, voor een duo (dan zweven de vijanden onder het chipje) */
export const BALL_INFO: Record<Ball, { name: string; line: string; chip: string; short: string; good: boolean; rare: boolean; color: number }> = {
  rings: { name: 'RING BALL', chip: '3x BAGS', short: '3 RING BAGS', line: '3 bags of rings if you win', good: true, rare: false, color: 0xffd23a },
  sonic: { name: 'SONIC BALL', chip: 'TEAM +1 STATS!', short: '+1 STATS', line: 'Team ATK, SPD and DEF +1', good: true, rare: false, color: 0x3a6aff },
  egg1:  { name: 'EGGMAN BALL', chip: 'STATS RESET', short: 'RESET', line: 'Your stat changes are removed', good: false, rare: false, color: 0xe8443a },
  egg2:  { name: 'EGGMAN BALL', chip: 'TEAM -10% HP!', short: '-10% HP', line: 'Your whole team takes 10% damage', good: false, rare: false, color: 0xe8443a },
  chao:  { name: 'JACKPOT!', chip: 'JACKPOT!', short: 'JACKPOT', line: 'A Chao brings you a prize', good: true, rare: true, color: 0x9ad8ff },
  egg3:  { name: 'EGGMAN JACKPOT', chip: 'REVERSED', short: 'REVERSED', line: "Stats flip, can't switch 3 turns", good: false, rare: true, color: 0x8a1020 },
};
export const GACHA_RINGS = 3;
export const GACHA_HURT = 0.1;
export const GACHA_LOCK = 3;
/** Kansen: de 4 gewone ballen samen 90%, de 2 zeldzame samen 10%. */
export const GACHA_COMMON = 0.9;
/** Een bal trekken. `first` = eerste wave van de zone: dan geen Eggman Jackpot en geen -10% HP (egg2). */
export function rollBall(rng: () => number, first: boolean): Ball {
  const common: Ball[] = first ? ['rings', 'sonic', 'egg1'] : ['rings', 'sonic', 'egg1', 'egg2'];
  const rare: Ball[] = first ? ['chao'] : ['chao', 'egg3'];
  if (rng() < GACHA_COMMON) return common[Math.floor(rng() * common.length)] ?? 'rings';
  return rare[Math.floor(rng() * rare.length)] ?? 'chao';
}
/** Chao Jackpot: 50% een random common relic, anders rings (zoveel als 4 Ring Monitors, groeit met de wave). */
export const JACKPOT_RING_MONITORS = 4;
