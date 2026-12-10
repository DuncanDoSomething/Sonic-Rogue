// ---------------------------------------------------------------------------
// Duo battles (2 tegen 2): wanneer ze komen, de team-meter en de team-moves per duo.
// Ontwerp: docs/design/duo-battles.md. De getallen zijn een eerste gok; de sim stelt ze af.
// ---------------------------------------------------------------------------
import type { StageKey } from './fighters';

/** Random duo's: vanaf wave 2 (wave 1 is altijd 1 tegen 1), de kans groeit van 10% naar 30% op wave 90. */
export const DUO_FIRST_WAVE = 2;
export const DUO_CHANCE_START = 0.1;
export const DUO_CHANCE_END = 0.3;
export const DUO_CHANCE_END_WAVE = 90;
export function duoChance(wave: number) {
  if (wave < DUO_FIRST_WAVE) return 0;
  const t = Math.min(1, (wave - DUO_FIRST_WAVE) / (DUO_CHANCE_END_WAVE - DUO_FIRST_WAVE));
  return DUO_CHANCE_START + (DUO_CHANCE_END - DUO_CHANCE_START) * t;
}
/** Elke vijand in een duo heeft dit deel van zijn gewone HP. */
export const DUO_FOE_HP = 0.75;
/** De tweede vijand geeft dit deel van zijn EXP en rings (volle EXP voor beide maakte de game veel te makkelijk). */
export const DUO_SECOND_REWARD = 0.25;

/** Team-meter: +1 per klap die je duo geeft of krijgt, vol bij TEAM_GAUGE_MAX. Blijft staan tussen duo battles. */
export const TEAM_GAUGE_MAX = 12;

export type TeamMoveKind = 'blast' | 'finisher' | 'support';
export interface TeamMoveDef {
  id: string;
  name: string;
  /** de twee characters (volgorde maakt niet uit) */
  pair: [string, string];
  kind: TeamMoveKind;
  /** power per doelwit (0 = doet geen schade) */
  power: number;
  /** raakt beide vijanden (anders één doelwit) */
  both?: boolean;
  alwaysCrit?: boolean;
  /** Tornado Hammer-regel: dubbel als de crit-kans van de aanvaller al 100% is */
  critDouble?: boolean;
  ignoreDefBoost?: boolean;
  /** stat stages voor elk geraakt doelwit */
  targetStages?: Partial<Record<StageKey, number>>;
  /** kans per doelwit op 1 beurt verdoofd */
  stunChance?: number;
  /** beide vijanden slaan 1 beurt over (één keer per gevecht) */
  skipTurn?: boolean;
  /** Shocked (zoals Thunder Shoot) op het doelwit, zoveel beurten */
  shock?: number;
  /** beide teamgenoten verliezen dit deel van hun max-HP */
  recoil?: number;
  /** beide teamgenoten genezen dit deel van hun max-HP */
  heal?: number;
  /** de volgende klap op je team doet de helft */
  shield?: boolean;
  /** je team doet TEAM_BLESS_BONUS meer schade, zoveel beurten */
  bless?: number;
  /** Boost voor beide teamgenoten */
  boost?: number;
  /** stat stages voor één van de twee */
  buff?: { who: string; stages: Partial<Record<StageKey, number>> };
  desc: string;
}
/** Friendship Heart: zoveel meer schade voor je team. */
export const TEAM_BLESS_BONUS = 0.25;

export const TEAM_MOVES: TeamMoveDef[] = [
  { id: 'tornadoToss', name: 'Tornado Toss', pair: ['sonic', 'tails'], kind: 'blast', power: 70, both: true, desc: 'Tails throws Sonic, who homes in on both foes.' },
  { id: 'doubleSpinDash', name: 'Double Spin Dash', pair: ['sonic', 'knuckles'], kind: 'finisher', power: 160, ignoreDefBoost: true, desc: 'Two spin dashes at once. Ignores DEF boosts.' },
  { id: 'hammerLaunch', name: 'Hammer Launch', pair: ['sonic', 'amy'], kind: 'finisher', power: 140, alwaysCrit: true, desc: "Amy's hammer launches Sonic. Always crits." },
  { id: 'cheeseDash', name: 'Cheese Dash', pair: ['sonic', 'cream'], kind: 'support', power: 80, heal: 0.2, desc: 'Cheese heals both 20%, then Sonic dashes in.' },
  { id: 'rivalRush', name: 'Rival Rush', pair: ['sonic', 'shadow'], kind: 'blast', power: 80, both: true, targetStages: { def: -1 }, desc: 'Blue and black, hit after hit. Lowers both foes\' DEF by 1.' },
  { id: 'skyDrop', name: 'Sky Drop', pair: ['tails', 'knuckles'], kind: 'finisher', power: 150, desc: 'Tails flies Knuckles up, and Knuckles meteor-dives.' },
  { id: 'copterHammer', name: 'Copter Hammer', pair: ['tails', 'amy'], kind: 'blast', power: 70, both: true, stunChance: 0.3, desc: 'Amy rides along and hammers down from above. 30% chance to stun.' },
  { id: 'flightFormation', name: 'Flight Formation', pair: ['tails', 'cream'], kind: 'support', power: 0, targetStages: { acc: -1 }, both: true, heal: 0.15, desc: "Both foes' ACC -1, and both teammates heal 15%." },
  { id: 'thunderSpear', name: 'Thunder Spear', pair: ['tails', 'shadow'], kind: 'finisher', power: 130, shock: 3, desc: 'A chaos spear charged with lightning. Shocks the foe.' },
  { id: 'powerSmash', name: 'Power Smash', pair: ['knuckles', 'amy'], kind: 'finisher', power: 170, recoil: 0.15, desc: 'Fist and hammer at once. Both lose 15% HP.' },
  { id: 'guardianCheer', name: 'Guardian Cheer', pair: ['knuckles', 'cream'], kind: 'support', power: 0, shield: true, buff: { who: 'knuckles', stages: { atk: 2 } }, desc: 'Shields the team: the next hit deals 50% less damage. Knuckles ATK +2.' },
  { id: 'chaosMeteor', name: 'Chaos Meteor', pair: ['knuckles', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, desc: 'Knuckles slams, Shadow stops time: both foes skip a turn (once per fight).' },
  { id: 'friendshipHeart', name: 'Friendship Heart', pair: ['amy', 'cream'], kind: 'support', power: 0, heal: 0.3, bless: 3, desc: 'Heals both 30%, and your team does 25% more damage for 3 turns.' },
  { id: 'roseBarrage', name: 'Rose Barrage', pair: ['amy', 'shadow'], kind: 'finisher', power: 150, critDouble: true, desc: 'Shadow holds the foe still, Amy swings. Doubles once her crits are guaranteed.' },
  { id: 'chaoControl', name: 'Chao Control', pair: ['cream', 'shadow'], kind: 'support', power: 0, boost: 3, targetStages: { spd: -1 }, both: true, desc: "Both teammates +3 Boost, both foes' SPD -1." },
];
export function teamMoveFor(a: string, b: string): TeamMoveDef | undefined {
  return TEAM_MOVES.find(t => (t.pair[0] === a && t.pair[1] === b) || (t.pair[0] === b && t.pair[1] === a));
}
