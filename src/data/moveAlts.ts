// ---------------------------------------------------------------------------
// Move Upgrades: alternatieven voor de moves van je characters (docs/design/move-upgrades.md). Je kiest er een als
// reward en hij vervangt die move, de hele run. De moves zelf staan bij MOVES in fighters.ts.
// ---------------------------------------------------------------------------
import { MOVES, type Fighter } from './fighters';
import type { Tier } from './rewards';

/** Wat het alternatief van de move maakt: harder, behulpzamer, of een andere speelstijl. */
export type AltRole = 'damage' | 'utility' | 'style';
export const ROLE_LABEL: Record<AltRole, [string, string]> = {
  damage: ['MORE DAMAGE', '#ff8a7a'], utility: ['MORE UTILITY', '#7cf07c'], style: ['NEW STYLE', '#d8a0ff'],
};
export interface AltDef { hero: string; of: string; role: AltRole }

/** alternatief -> van wie, welke move het vervangt, en de rol */
export const ALTS: Record<string, AltDef> = {
  quickStep:      { hero: 'sonic', of: 'spinAttack', role: 'utility' },
  bounceAttack:   { hero: 'sonic', of: 'spinAttack', role: 'style' },
  homingChain:    { hero: 'sonic', of: 'homingAttack', role: 'damage' },
  homingMark:     { hero: 'sonic', of: 'homingAttack', role: 'utility' },
  mirageDash:     { hero: 'sonic', of: 'spinDash', role: 'utility' },
  blueTornado:    { hero: 'sonic', of: 'homingAttack', role: 'style' },
  sonicWind:      { hero: 'sonic', of: 'spinDash', role: 'utility' },
  batonDash:      { hero: 'sonic', of: 'spinDash', role: 'utility' },
  superSonic:     { hero: 'sonic', of: 'lightSpeed', role: 'style' },
  superTempo:     { hero: 'sonic', of: 'lightSpeed', role: 'style' },
  twinTails:      { hero: 'tails', of: 'spinAttack', role: 'style' },
  spareBattery:   { hero: 'tails', of: 'spinAttack', role: 'utility' },
  copterDrill:    { hero: 'tails', of: 'copterDive', role: 'damage' },
  airLift:        { hero: 'tails', of: 'copterDive', role: 'utility' },
  dummyRing:      { hero: 'tails', of: 'glovePunch', role: 'utility' },
  powerGlove:     { hero: 'tails', of: 'glovePunch', role: 'damage' },
  magicHand:      { hero: 'tails', of: 'glovePunch', role: 'style' },
  thunderCannon:  { hero: 'tails', of: 'thunderShoot', role: 'damage' },
  thunderField:   { hero: 'tails', of: 'thunderShoot', role: 'utility' },
  oneTwo:         { hero: 'knuckles', of: 'spinAttack', role: 'style' },
  ironJab:        { hero: 'knuckles', of: 'spinAttack', role: 'utility' },
  megatonHook:    { hero: 'knuckles', of: 'drillPunch', role: 'damage' },
  tagGuard:       { hero: 'knuckles', of: 'guard', role: 'utility' },
  spikeGuard:     { hero: 'knuckles', of: 'guard', role: 'damage' },
  teamGuard:      { hero: 'knuckles', of: 'guard', role: 'utility' },
  deepImpact:     { hero: 'knuckles', of: 'drillPunch', role: 'utility' },
  treasureDig:    { hero: 'knuckles', of: 'drillPunch', role: 'style' },
  sharedHeat:     { hero: 'knuckles', of: 'maximumHeat', role: 'utility' },
  instantHeat:    { hero: 'knuckles', of: 'maximumHeat', role: 'style' },
  heartThrob:     { hero: 'amy', of: 'spinAttack', role: 'utility' },
  luckyCard:      { hero: 'amy', of: 'spinAttack', role: 'style' },
  cheerHammer:    { hero: 'amy', of: 'hammerSmash', role: 'utility' },
  hammerStorm:    { hero: 'amy', of: 'hammerTwirl', role: 'damage' },
  teamTwirl:      { hero: 'amy', of: 'hammerTwirl', role: 'utility' },
  roseBarrage:    { hero: 'amy', of: 'hammerSmash', role: 'style' },
  dizzyTwirl:     { hero: 'amy', of: 'hammerTwirl', role: 'utility' },
  risingTwirl:    { hero: 'amy', of: 'hammerTwirl', role: 'style' },
  heavyHammer:    { hero: 'amy', of: 'hammerSmash', role: 'damage' },
  roseTyphoon:    { hero: 'amy', of: 'tornadoHammer', role: 'utility' },
  allIn:          { hero: 'amy', of: 'tornadoHammer', role: 'damage' },
  earWhip:        { hero: 'cream', of: 'spinAttack', role: 'damage' },
  flowerToss:     { hero: 'cream', of: 'spinAttack', role: 'utility' },
  cheeseMissile:  { hero: 'cream', of: 'cheeseAttack', role: 'damage' },
  chaoSwarm:      { hero: 'cream', of: 'cheeseAttack', role: 'style' },
  lullaby:        { hero: 'cream', of: 'cheeseAttack', role: 'utility' },
  braveCheer:     { hero: 'cream', of: 'chaoCheer', role: 'style' },
  bigHug:         { hero: 'cream', of: 'chaoCheer', role: 'utility' },
  chaoArmy:       { hero: 'cream', of: 'chaoAttack', role: 'damage' },
  guardianChao:   { hero: 'cream', of: 'chaoAttack', role: 'utility' },
  pepRally:       { hero: 'cream', of: 'chaoCheer', role: 'utility' },
  chaosDrain:     { hero: 'shadow', of: 'spinAttack', role: 'utility' },
  bloodChaos:     { hero: 'shadow', of: 'chaosBoost', role: 'damage' },
  sharedChaos:    { hero: 'shadow', of: 'chaosBoost', role: 'utility' },
  chaosFocus:     { hero: 'shadow', of: 'chaosBoost', role: 'style' },
  chaosRift:      { hero: 'shadow', of: 'chaosControl', role: 'utility' },
  superShadow:    { hero: 'shadow', of: 'superBarrage', role: 'style' },
  chaosSnap:      { hero: 'shadow', of: 'chaosControl', role: 'utility' },
  chaosRampage:   { hero: 'shadow', of: 'superBarrage', role: 'damage' },
  chaosUpper:     { hero: 'shadow', of: 'spinAttack', role: 'damage' },
  chaosLance:     { hero: 'shadow', of: 'chaosControl', role: 'style' },
  teleportDash:   { hero: 'silver', of: 'spinAttack', role: 'damage' },
  psychicKnife:   { hero: 'silver', of: 'spinAttack', role: 'utility' },
  psychoshock:    { hero: 'silver', of: 'grabAll', role: 'utility' },
  scrapMagnet:    { hero: 'silver', of: 'grabAll', role: 'damage' },
  stormFront:     { hero: 'silver', of: 'grabAll', role: 'style' },
  holdSmash:      { hero: 'silver', of: 'psychoSmash', role: 'damage' },
  noUse:          { hero: 'silver', of: 'psychoSmash', role: 'style' },
  debrisStorm:    { hero: 'silver', of: 'psychoSmash', role: 'utility' },
  grandMeteor:    { hero: 'silver', of: 'meteorSmash', role: 'damage' },
  espSilver:      { hero: 'silver', of: 'meteorSmash', role: 'style' },
};

/** Hoe zeldzaam: de Attack uncommon, gewone moves rare, ultimates super rare. */
export function altTier(id: string): Tier {
  const of = ALTS[id].of;
  return MOVES[of].basic ? 'uncommon' : MOVES[of].anim === 'ultimate' || MOVES[of].blessing ? 'superRare' : 'rare';
}
export interface MoveUpgrade { f: Fighter; from: string; to: string }
/** Alle upgrades die dit character nu nog kan krijgen (niet de move die hij al heeft). */
export function upgradesFor(f: Fighter): MoveUpgrade[] {
  return Object.entries(ALTS).filter(([id, a]) => a.hero === f.def.id && f.swaps[a.of] !== id)
    .map(([id, a]) => ({ f, from: f.swaps[a.of] ?? a.of, to: id }));
}
/** n verschillende upgrades voor je team; liefst voor verschillende characters. */
export function rollUpgrades(n: number, party: Fighter[], rng: () => number = Math.random, tiers?: Tier[]): MoveUpgrade[] {
  const pool = party.flatMap(upgradesFor).filter(u => !tiers || tiers.includes(altTier(u.to)));
  const out: MoveUpgrade[] = [];
  while (out.length < n && pool.length) {
    const fresh = pool.filter(u => !out.some(o => o.f === u.f));
    const from = fresh.length ? fresh : pool;
    const u = from[Math.floor(rng() * from.length)];
    out.push(u);
    pool.splice(pool.indexOf(u), 1);
  }
  return out;
}
export function applyUpgrade(u: MoveUpgrade) { u.f.swaps[ALTS[u.to].of] = u.to; }
/** Memory Chip: de oude move terug in plaats van dit alternatief. */
export function undoUpgrade(f: Fighter, alt: string) { delete f.swaps[ALTS[alt].of]; }
