// ---------------------------------------------------------------------------
// Relics: permanente effecten voor de hele run (zoals in Slay the Spire). Ontwerp: docs/design/relics.md.
// Elke relic is Speed, Fly, Power of neutraal; 3 of 5 van hetzelfde type geven een set-bonus.
// Waar ze vandaan komen: 1 uit 4 aan het begin van een run, 1 uit 2 na een rival (of elite),
// 1 uit 3 Eggman-relics na een main boss.
// Icons zijn tijdelijk (bestaande sprites) tot er echte relic-sprites zijn.
// ---------------------------------------------------------------------------

export type RelicType = 'speed' | 'fly' | 'power' | 'neutral' | 'eggman';
export type RelicTier = 'common' | 'uncommon' | 'rare' | 'eggman' | 'starter' | 'gizoid';

export interface RelicDef {
  id: string;
  name: string;
  type: RelicType;
  tier: RelicTier;
  desc: string;
  /** Eggman-relics: het nadeel */
  catch?: string;
  /** alleen aangeboden als dit character in je team zit */
  hero?: string;
  /** tijdelijk icoon: [texture, frame?] */
  icon: [string, string?];
}

const R = (id: string, name: string, type: RelicType, tier: RelicTier, desc: string, icon: [string, string?], extra: Partial<RelicDef> = {}): RelicDef =>
  ({ id, name, type, tier, desc, icon, ...extra });

export const RELIC_LIST: RelicDef[] = [
  // ---- Speed
  R('spring', 'Spring', 'speed', 'common', 'In rival and boss fights, the first attack on you has a 30% chance to miss.', ['ui', 'monitor_shoes']),
  R('bounceBracelet', 'Bounce Bracelet', 'speed', 'common', 'Every time you dodge, +1 Boost.', ['ui', 'ring_0']),
  R('airShoes', 'Air Shoes', 'speed', 'uncommon', '+5% crit chance for every SPD raise.', ['ui', 'monitor_shoes']),
  R('speedShoes', 'Speed Shoes', 'speed', 'uncommon', 'Your first attack each wave goes first and gives +1 Boost.', ['ui', 'monitor_shoes']),
  R('timeStone', 'Time Stone', 'speed', 'rare', 'Once per fight, below 30% HP, you get an extra turn.', ['mon_moon']),
  // ---- Fly
  R('rhythmBadge', 'Rhythm Badge', 'fly', 'common', 'Your attacks have a 30% chance to lower a random foe stat.', ['ui', 'sparkle_0']),
  R('jetAnklet', 'Jet Anklet', 'fly', 'common', 'Healing on your team is 20% stronger.', ['mon_tornado']),
  R('mysticMelody', 'Mystic Melody', 'fly', 'uncommon', "Once per fight, switching doesn't give the foe a free turn. Works 5 times.", ['mon_swap']),
  R('airNecklace', 'Air Necklace', 'fly', 'uncommon', 'Your chances x1.5: crits, stat drops, stuns, extra attacks. Not dodge.', ['mon_sparkle']),
  R('thunderShield', 'Thunder Shield', 'fly', 'rare', 'Your lowered stats jump to the foe the next turn.', ['ui', 'monitor_thunder']),
  // ---- Power
  R('powerGloves', 'Power Gloves', 'power', 'common', 'The first time you take damage each wave, get 25% of it back.', ['ui', 'monitor_power']),
  R('hammerGloves', 'Hammer Gloves', 'power', 'common', 'Crits and multi-hits do +10% damage but cost 2% HP.', ['mon_badswirl']),
  R('flameRing', 'Flame Ring', 'power', 'uncommon', '+20% damage, but lose 5% HP when your attack does not KO.', ['mon_bad2']),
  R('warriorFeather', 'Warrior Feather', 'power', 'uncommon', 'Crits heal the attacker 10% of their max HP.', ['mon_bad3']),
  R('lifeBelt', 'Life Belt', 'power', 'rare', 'Every HP change on your team: +1% damage (max +50%). Resets every zone.', ['ui', 'monitor_shield']),
  // ---- neutraal
  R('shovelClaw', 'Shovel Claw', 'neutral', 'common', '+20% rings from waves. 15% chance per wave to dig up a Health Ring.', ['ui', 'monitor_ring10']),
  R('magicGloves', 'Magic Gloves', 'neutral', 'common', 'Your first reroll on every reward screen is free.', ['ui', 'monitor_random']),
  R('expScope', 'EXP Scope', 'neutral', 'uncommon', '+1% EXP for every 10 rings you hold (max +50%).', ['ui', 'monitor_ring5']),
  R('chaoEgg', 'Chao Egg', 'neutral', 'uncommon', 'Hatches after 10 waves into a random rare relic.', ['chaosdrive']),
  R('sunglasses', 'Sunglasses', 'neutral', 'uncommon', "Zone effects don't affect your team.", ['mon_badmoon']),
  R('crystalRing', 'Crystal Ring', 'neutral', 'rare', 'Ultimates cost 1 Boost less.', ['ui', 'bigring_0']),
  R('ancientLight', 'Ancient Light', 'neutral', 'rare', 'Rival and boss fights: pick a stance, ATK +3 or DEF +3.', ['ui', 'sparkle_1']),
  R('healingRing', 'Healing Ring', 'neutral', 'rare', 'Every heal on your team hits the foe for 2% of your rings.', ['shard']),
  // ---- character-relics (tellen als uncommon, alleen met dat character in je team)
  R('chiliDog', 'Chili Dog', 'neutral', 'uncommon', 'When Sonic dodges, he counterattacks (80 power).', ['ui', 'oneup_sonic'], { hero: 'sonic' }),
  R('gloveSpring', 'Glove Spring', 'neutral', 'uncommon', 'After Glove Punch, the next attack of the teammate coming in does +30%.', ['ui', 'oneup_tails'], { hero: 'tails' }),
  R('fightingGloves', 'Fighting Gloves', 'neutral', 'uncommon', "After Guard, Knuckles' counter does 2x damage and his next attack ignores the foe's DEF boosts and half its DEF.", ['ui', 'oneup_knuckles'], { hero: 'knuckles' }),
  R('longHammer', 'Long Hammer', 'neutral', 'uncommon', 'Extra attack at ATK +6: 30% -> 50%.', ['ui', 'oneup_amy'], { hero: 'amy' }),
  R('chocolaRibbon', "Chocola's Ribbon", 'neutral', 'uncommon', 'When Chao Care heals the team, your fighter also gets +1 Boost.', ['ui', 'oneup_cream'], { hero: 'cream' }),
  R('inhibitorRings', 'Inhibitor Rings', 'neutral', 'uncommon', 'In duo battles Shadow does 50% more damage.', ['ui', 'oneup_shadow'], { hero: 'shadow' }),
  // ---- Eggman-relics (na een main boss): sterk, altijd met een nadeel
  R('eggEngine', 'Egg Engine', 'eggman', 'eggman', 'Every 2 waves: 50% chance your Boost meter starts full.', ['mon_eggman'], { catch: 'All healing is 25% weaker.' }),
  R('phantomRuby', 'Phantom Ruby', 'eggman', 'eggman', 'Your team does 35% more damage.', ['mon_alert'], { catch: '1 in 5 waves becomes a zone-boss fight.' }),
  R('deathEggBlueprint', 'Death Egg Blueprint', 'eggman', 'eggman', '4 reward monitors instead of 3.', ['ui', 'head_eggman'], { catch: 'Often 1-2 are Eggman Monitors.' }),
  R('eggMobileCore', 'Egg Mobile Core', 'eggman', 'eggman', 'Shop prices -50%.', ['mon_eggman'], { catch: 'You no longer heal after bosses.' }),
  R('emeraldReplica', 'Chaos Emerald Replica', 'eggman', 'eggman', 'Counts as an extra Chaos Emerald. +3% damage per emerald.', ['shard'], { catch: 'Bosses and rivals get 1 extra shield and trait.' }),
  R('mimicChip', 'Mimic Chip', 'eggman', 'eggman', 'Rival and boss fights: your team copies their traits.', ['mon_badswirl'], { catch: 'Your team has 50% less max HP.' }),
  R('eggAnchor', 'Egg Anchor', 'eggman', 'eggman', '+10% damage for every SPD stage you are below the foe.', ['mon_badmoon'], { catch: 'Priority moves lower your SPD by 1.' }),
  // ---- starter relics (alleen bij de start, zoals Neow; tellen mee voor de sets)
  R('lightShield', 'Light Shield', 'speed', 'starter', 'Waves 1-10: dodge the first hit each wave. Then +10% rings.', ['ui', 'monitor_shield']),
  R('timeAttack', 'Time Attack', 'speed', 'starter', 'Win in 3 turns: 2x rings. Every 10 wins: SPD +1 (max 3).', ['mon_moon']),
  R('ringEnergy', 'Ring Energy', 'speed', 'starter', '+1% damage per 25 rings you hold (max +50%).', ['ui', 'ring_0']),
  R('trainingWeights', 'Training Weights', 'speed', 'starter', 'Until wave 30: SPD -1 but +50% EXP. Then SPD +1.', ['ui', 'monitor_power']),
  R('bubbleShield', 'Bubble Shield', 'fly', 'starter', 'Waves 1-10: -40% damage taken. Then 50% chance of a Shield.', ['ui', 'monitor_shield']),
  R('masterShard', 'Master Emerald Shard', 'fly', 'starter', 'Before your 1st emerald: -15% damage. Then +8% damage per emerald.', ['shard']),
  R('tailsToolbox', "Tails' Toolbox", 'fly', 'starter', '+1 bag slot (+2 after wave 20). 2 items per fight.', ['ui', 'oneup_tails']),
  R('mysteryChaoEgg', 'Mystery Chao Egg', 'fly', 'starter', 'After wave 25, choose 1 of 3 rare relics.', ['chaosdrive']),
  R('flameShield', 'Flame Shield', 'power', 'starter', 'Waves 1-10: first attack 2x damage. Then +25% damage.', ['ui', 'monitor_thunder']),
  R('animalCapsule', 'Animal Capsule', 'power', 'starter', 'Every 10 badniks beaten: team damage +3% for good.', ['mon_badmoon']),
  R('darkGaiaShard', 'Dark Gaia Shard', 'power', 'starter', 'Team damage +30%, but max HP -15%.', ['mon_bad3']),
  R('rivalsChallenge', "Rival's Challenge", 'power', 'starter', 'More rivals (+1 shield). Each drops 1 of 3 good relics.', ['ui', 'head_eggman']),
  // ---- Gizoid Core: de drop van Emerl op wave 85 (je kiest het type; telt als een relic van dat type)
  R('gizoidSpeed', 'Gizoid Core', 'speed', 'gizoid', 'Counts as a Speed relic for your set.', ['chaosdrive']),
  R('gizoidFly', 'Gizoid Core', 'fly', 'gizoid', 'Counts as a Fly relic for your set.', ['chaosdrive']),
  R('gizoidPower', 'Gizoid Core', 'power', 'gizoid', 'Counts as a Power relic for your set.', ['chaosdrive']),
  R('badnikBattery', 'Badnik Battery', 'eggman', 'eggman', 'Basic Attack +1 Boost. Other moves cost 1 less.', ['mon_alert'], { catch: 'Hits on you give no Boost.' }),
];
export const RELICS: Record<string, RelicDef> = Object.fromEntries(RELIC_LIST.map(r => [r.id, r]));

// ---------------------------------------------------------------- set-bonussen
export type SetType = 'speed' | 'fly' | 'power';
export const SET_TYPES: SetType[] = ['speed', 'fly', 'power'];
export const SET_NAMES: Record<SetType, string> = { speed: 'Speed', fly: 'Fly', power: 'Power' };
export const SET_BONUS: Record<SetType, [string, string]> = {
  speed: ['The whole team has +15% chance to dodge attacks.', 'Faster than the foe: 10% chance of an extra turn (3 times per zone).'],
  fly: ['A healed teammate does +10% damage for 2 turns.', 'Every turn: a random stat of yours drops. Each drop: +2% damage for the rest of the run.'],
  power: ['15% chance that an attack on you does 30% less damage.', 'Heal 5% of the damage you deal.'],
};
/** Oude relic-ids uit een save die een andere naam kregen (Treasure Scope -> EXP Scope, Emerald Radar -> Healing Ring). */
export const RELIC_RENAMED: Record<string, string> = { treasureScope: 'expScope', emeraldRadar: 'healingRing' };
/** Kleur per type (rand van het icoon, kaarten): blauw, geel, rood, grijs, Eggman-rood. */
export const RELIC_COLOR: Record<RelicType, [number, number]> = {
  speed: [0x1a4ad8, 0x0a1a6a], fly: [0xe8b020, 0x7a5000], power: [0xe8443a, 0x7a1020], neutral: [0x8a94b4, 0x3a4060], eggman: [0x9a2a8a, 0x3a0a34],
};
export const TIER_LABEL: Record<RelicTier, string> = { common: 'COMMON', uncommon: 'UNCOMMON', rare: 'RARE', eggman: 'EGGMAN', starter: 'STARTER', gizoid: 'GIZOID' };

/** Hoeveel relics van dit type je hebt (bepaalt de set-bonus). */
export function setCount(relics: string[], type: SetType) {
  return relics.filter(id => RELICS[id]?.type === type).length;
}
/** Het set-niveau: 0, 3 of 5. */
export function setLevel(relics: string[], type: SetType): 0 | 3 | 5 {
  const n = setCount(relics, type);
  return n >= 5 ? 5 : n >= 3 ? 3 : 0;
}
export const hasRelic = (relics: string[], id: string) => relics.includes(id);

// ---------------------------------------------------------------- relics trekken
/** Kans per tier bij een rival/elite: common 60%, uncommon 30%, rare 10%. */
export const RELIC_ODDS: Array<[RelicTier, number]> = [['common', 0.6], ['uncommon', 0.3], ['rare', 0.1]];

/** Mag deze relic nog aangeboden worden? (nog niet in bezit, character-relic alleen met dat character) */
function available(r: RelicDef, owned: string[], party: string[]) {
  return !owned.includes(r.id) && (!r.hero || party.includes(r.hero));
}

function rollTier(rng: () => number): RelicTier {
  let x = rng();
  for (const [t, p] of RELIC_ODDS) { if (x < p) return t; x -= p; }
  return 'common';
}

/** n verschillende relics voor een rival/elite (geen Eggman-relics). */
export function rollRelics(n: number, owned: string[], party: string[], rng: () => number = Math.random, filter: (r: RelicDef) => boolean = () => true): RelicDef[] {
  const out: RelicDef[] = [];
  for (let i = 0; i < n; i++) {
    const want = rollTier(rng);
    const pool = (t: RelicTier) => RELIC_LIST.filter(r => r.tier === t && r.type !== 'eggman' && filter(r) && available(r, [...owned, ...out.map(o => o.id)], party));
    // tier leeg? dan een andere tier (eerst lager, dan hoger)
    const order: RelicTier[] = want === 'rare' ? ['rare', 'uncommon', 'common'] : want === 'uncommon' ? ['uncommon', 'common', 'rare'] : ['common', 'uncommon', 'rare'];
    for (const t of order) {
      const p = pool(t);
      if (p.length) { out.push(p[Math.floor(rng() * p.length)]); break; }
    }
  }
  return out;
}

/** n verschillende Eggman-relics (na een main boss). */
export function rollEggman(n: number, owned: string[], rng: () => number = Math.random): RelicDef[] {
  const pool = RELIC_LIST.filter(r => r.type === 'eggman' && !owned.includes(r.id));
  const out: RelicDef[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

/** De startkeuze: een random Speed-, Fly- en Power-starter relic en een random Eggman-relic. */
export function startChoices(_party: string[], rng: () => number = Math.random): RelicDef[] {
  const pick = (type: RelicType) => {
    const pool = STARTERS.filter(r => r.type === type);
    return pool[Math.floor(rng() * pool.length)];
  };
  return [pick('speed'), pick('fly'), pick('power'), rollEggman(1, [], rng)[0]];
}
/** Alle starter relics (de RANDOM-knop kiest hier een uit). */
export const STARTERS = RELIC_LIST.filter(r => r.tier === 'starter');
/** RANDOM op het startscherm: een willekeurige starter relic. */
export function randomStarter(rng: () => number = Math.random): RelicDef {
  return STARTERS[Math.floor(rng() * STARTERS.length)];
}
