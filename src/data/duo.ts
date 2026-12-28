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

/**
 * Team-meter, vol bij TEAM_GAUGE_MAX; blijft staan tussen gevechten. In een duo: +1 per klap die je geeft of krijgt.
 * In een solo-gevecht: +1 per aanval die je doet (geraakt worden telt niet), en dan kies je met welke teamgenoot je de team-move
 * doet. In een duo is hij gratis, solo kost hij je beurt (gratis maakte het spel veel te makkelijk: 16% in plaats van 7% winst).
 */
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
  /** beide teamgenoten verliezen dit deel van hun max-HP */
  recoil?: number;
  /** beide teamgenoten genezen dit deel van hun max-HP */
  heal?: number;
  /** de volgende klap op je team doet de helft */
  shield?: boolean;
  /** je team doet meer schade (blessBonus, anders TEAM_BLESS_BONUS), zoveel beurten */
  bless?: number;
  blessBonus?: number;
  /** Boost voor beide teamgenoten */
  boost?: number;
  /** zoveel brokstukken voor Silver (ook als hij op de bank zit) */
  debris?: number;
  /** stat stages voor één van de twee, of voor allebei */
  buffs?: Array<{ who: string; stages: Partial<Record<StageKey, number>> }>;
  /** elk geraakt doelwit verliest 1 stap van een random stat (Tails' Sabotage) */
  sabotage?: boolean;
  /** deze held ontwijkt de volgende aanval */
  evade?: string;
  /** wat elk van de twee toevoegt, kort, voor de titelkaart en de uitleg bij Team */
  parts?: Array<[string, string]>;
  desc: string;
}
/** Meer schade voor je team uit een team move (als die zelf niks zegt). */
export const TEAM_BLESS_BONUS = 0.25;
/**
 * Cream's deel van elke team move (Duncan, 20 dec 2026: alleen een kleine heal was te weinig, je koos altijd een ander): bovenop haar
 * heal doen de helden in het veld 50% meer schade, 4 beurten.
 */
export const CREAM_BLESS = { bless: 4, blessBonus: 0.5 } as const;

/**
 * Elke team move heeft iets van allebei: Sonic is snelheid en Boost, Tails saboteert en vindt zwakke plekken, Knuckles is
 * kracht en bescherming, Amy is crits en klappen, en Cream zorgt voor je team. Shadow werkt niet samen: met elke partner doet
 * hij Lone Wolf (de tijd stilzetten), en wat zijn partner ervan vindt is het tweede effect.
 */
export const TEAM_MOVES: TeamMoveDef[] = [
  { id: 'tornadoToss', name: 'Tornado Toss', pair: ['sonic', 'tails'], kind: 'blast', power: 70, both: true, sabotage: true, buffs: [{ who: 'both', stages: { spd: 1 } }],
    parts: [['sonic', 'TEAM SPD +1'], ['tails', 'ENEMIES: RANDOM STAT -1']], desc: 'Hits both enemies and lowers a random stat of each. Team SPD +1.' },
  { id: 'doubleSpinDash', name: 'Double Spin Dash', pair: ['sonic', 'knuckles'], kind: 'finisher', power: 160, ignoreDefBoost: true,
    buffs: [{ who: 'sonic', stages: { spd: 1 } }, { who: 'knuckles', stages: { atk: 1 } }],
    parts: [['sonic', 'SONIC SPD +1'], ['knuckles', 'KNUCKLES ATK +1']], desc: 'Ignores DEF raises. The race fires them up: Sonic SPD +1, Knuckles ATK +1.' },
  { id: 'hammerLaunch', name: 'Hammer Launch', pair: ['sonic', 'amy'], kind: 'finisher', power: 140, alwaysCrit: true, evade: 'sonic',
    parts: [['sonic', 'DODGES THE NEXT HIT'], ['amy', 'ALWAYS CRITS']], desc: "Always crits. Sonic runs from Amy's hug and dodges the next attack." },
  { id: 'cheeseDash', name: 'Cheese Dash', pair: ['sonic', 'cream'], kind: 'support', power: 80, heal: 0.2, boost: 2, ...CREAM_BLESS,
    parts: [['sonic', 'BOTH +2 BOOST'], ['cream', 'HEAL 20%, DMG +50%']], desc: 'One strong hit. Heals both 20%, both +2 Boost, and your team deals 50% more damage for 4 turns.' },
  { id: 'loneSonic', name: 'Lone Wolf', pair: ['sonic', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, buffs: [{ who: 'sonic', stages: { spd: 2 } }],
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['sonic', 'SONIC SPD +2']], desc: 'Shadow stops time and hits both enemies. They skip a turn (once per fight). Sonic wants to outdo him: SPD +2.' },
  { id: 'skyDrop', name: 'Sky Drop', pair: ['tails', 'knuckles'], kind: 'finisher', power: 150, targetStages: { def: -2 }, buffs: [{ who: 'knuckles', stages: { atk: 1 } }],
    parts: [['tails', 'WEAK SPOT: DEF -2'], ['knuckles', 'KNUCKLES ATK +1']], desc: "Tails finds the weak spot: the enemy's DEF -2. Knuckles ATK +1." },
  { id: 'copterHammer', name: 'Copter Hammer', pair: ['tails', 'amy'], kind: 'blast', power: 70, both: true, stunChance: 0.4, sabotage: true,
    parts: [['tails', 'ENEMIES: RANDOM STAT -1'], ['amy', '40% STUN']], desc: 'Hits both enemies, lowers a random stat of each, and has a 40% chance to stun.' },
  { id: 'flightFormation', name: 'Flight Formation', pair: ['tails', 'cream'], kind: 'support', power: 0, targetStages: { acc: -1 }, both: true, heal: 0.15, boost: 2, ...CREAM_BLESS,
    parts: [['tails', 'ENEMIES ACC -1, +2 BOOST'], ['cream', 'HEAL 15%, DMG +50%']], desc: "Both enemies' ACC -1. Heals both 15%, both +2 Boost, and your team deals 50% more damage for 4 turns." },
  { id: 'loneTails', name: 'Lone Wolf', pair: ['tails', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, targetStages: { def: -1 },
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['tails', 'ENEMIES DEF -1']], desc: 'Shadow stops time and hits both enemies. They skip a turn (once per fight). Tails takes notes: the enemies\' DEF -1.' },
  { id: 'powerSmash', name: 'Power Smash', pair: ['knuckles', 'amy'], kind: 'finisher', power: 170, recoil: 0.15, buffs: [{ who: 'both', stages: { atk: 1 } }],
    parts: [['knuckles', 'KNUCKLES ATK +1'], ['amy', 'AMY ATK +1']], desc: 'The hardest hit of all. Both ATK +1, but both lose 15% HP.' },
  { id: 'guardianCheer', name: 'Guardian Cheer', pair: ['knuckles', 'cream'], kind: 'support', power: 0, shield: true, heal: 0.15, buffs: [{ who: 'knuckles', stages: { atk: 2 } }], ...CREAM_BLESS,
    parts: [['knuckles', 'NEXT HIT HALF, ATK +2'], ['cream', 'HEAL 15%, DMG +50%']], desc: 'The next hit deals 50% less damage, and Knuckles ATK +2. Heals both 15%, and your team deals 50% more damage for 4 turns.' },
  { id: 'loneKnuckles', name: 'Lone Wolf', pair: ['knuckles', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, buffs: [{ who: 'knuckles', stages: { atk: 2 } }],
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['knuckles', 'KNUCKLES ATK +2']], desc: 'Shadow stops time and hits both enemies. They skip a turn (once per fight). Knuckles is furious: ATK +2.' },
  // (Amy's deel was +25% schade voor 3 beurten; nu Cream +50% geeft, juicht Amy ze allebei op: ATK +1)
  { id: 'friendshipHeart', name: 'Friendship Heart', pair: ['amy', 'cream'], kind: 'support', power: 0, heal: 0.3, ...CREAM_BLESS, buffs: [{ who: 'both', stages: { atk: 1 } }],
    parts: [['cream', 'HEAL 30%, DMG +50%'], ['amy', 'BOTH ATK +1']], desc: 'Heals both 30%, both ATK +1, and your team deals 50% more damage for 4 turns.' },
  { id: 'loneAmy', name: 'Lone Wolf', pair: ['amy', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, buffs: [{ who: 'both', stages: { atk: 1 } }],
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['amy', 'BOTH ATK +1']], desc: 'Shadow stops time and hits both enemies. They skip a turn (once per fight). Amy cheers him on anyway: both ATK +1.' },
  { id: 'loneCream', name: 'Lone Wolf', pair: ['cream', 'shadow'], kind: 'blast', power: 75, both: true, skipTurn: true, heal: 0.2, ...CREAM_BLESS,
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['cream', 'HEAL 20%, DMG +50%']], desc: 'Shadow stops time and hits both enemies. They skip a turn (once per fight). Cream looks after both of them: heals 20%, and your team deals 50% more damage for 4 turns.' },
  // Silver (nog in aanbouw): zijn krachten tillen zijn teamgenoot op, en daarna heeft hij weer puin
  { id: 'psychoPinball', name: 'Psycho Pinball', pair: ['sonic', 'silver'], kind: 'blast', power: 75, both: true, debris: 3, buffs: [{ who: 'sonic', stages: { spd: 1 } }],
    parts: [['sonic', 'SONIC SPD +1'], ['silver', 'SILVER +3 DEBRIS']], desc: 'Sonic bounces from rock to rock, through both enemies. Sonic SPD +1, and Silver gets 3 pieces of debris.' },
  { id: 'scrapCannon', name: 'Scrap Cannon', pair: ['tails', 'silver'], kind: 'finisher', power: 140, targetStages: { def: -2 }, debris: 3,
    parts: [['tails', 'WEAK SPOT: DEF -2'], ['silver', 'SILVER +3 DEBRIS']], desc: "Tails fires Silver's rocks at the weak spot: the enemy's DEF -2. Silver gets 3 pieces of debris." },
  { id: 'meteorPunch', name: 'Meteor Punch', pair: ['knuckles', 'silver'], kind: 'finisher', power: 160, ignoreDefBoost: true, debris: 3, buffs: [{ who: 'knuckles', stages: { atk: 1 } }],
    parts: [['knuckles', 'KNUCKLES ATK +1'], ['silver', 'SILVER +3 DEBRIS']], desc: 'Ignores DEF raises. Knuckles ATK +1, and Silver gets 3 pieces of debris.' },
  { id: 'homeRun', name: 'Home Run', pair: ['amy', 'silver'], kind: 'finisher', power: 130, alwaysCrit: true, debris: 3,
    parts: [['amy', 'ALWAYS CRITS'], ['silver', 'SILVER +3 DEBRIS']], desc: 'Silver pitches, Amy hits. Always crits. Silver gets 3 pieces of debris.' },
  { id: 'flowerOrbit', name: 'Flower Orbit', pair: ['cream', 'silver'], kind: 'support', power: 0, shield: true, heal: 0.2, debris: 3, ...CREAM_BLESS,
    parts: [['cream', 'HEAL 20%, DMG +50%'], ['silver', 'SHIELD, +3 DEBRIS']], desc: 'Heals both 20%, the next hit deals 50% less damage, and your team deals 50% more damage for 4 turns. Silver gets 3 pieces of debris.' },
  { id: 'loneSilver', name: 'Lone Wolf', pair: ['shadow', 'silver'], kind: 'blast', power: 75, both: true, skipTurn: true, debris: 3,
    parts: [['shadow', 'ENEMIES SKIP A TURN'], ['silver', 'SILVER +3 DEBRIS']], desc: 'Hits both enemies. They skip a turn (once per fight). Silver gets 3 pieces of debris.' },
];
/**
 * De korte uitleg van een team-move, voor een solo-gevecht: er staat maar één held in het veld, dus alle stats gaan naar hem,
 * en er is maar één vijand.
 */
export function soloParts(tm: TeamMoveDef): Array<[string, string]> {
  return (tm.parts ?? []).map(([who, what]) => [who, what.replace(/\b(SONIC|KNUCKLES|KNUX|AMY|TEAM|BOTH) (SPD|ATK|DEF)/g, '$2').replace('ENEMIES SKIP', 'ENEMY SKIPS').replace('ENEMIES', 'ENEMY')]);
}
/** Solo: een move die in een duo beide vijanden raakt, legt al zijn kracht op die ene. */
export const SOLO_BLAST = 1.6;
export const soloPower = (tm: TeamMoveDef) => (tm.both ? Math.round(tm.power * SOLO_BLAST / 5) * 5 : tm.power);
export function teamMoveFor(a: string, b: string): TeamMoveDef | undefined {
  return TEAM_MOVES.find(t => (t.pair[0] === a && t.pair[1] === b) || (t.pair[0] === b && t.pair[1] === a));
}
