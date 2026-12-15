import { FROST_TURNS, type Note } from './zoneFx';
// ---------------------------------------------------------------------------
// Fighters, moves en rewards. Alles wat "balans" is staat hier, zodat je
// getallen kunt tweaken zonder de battle-code aan te raken.
// ---------------------------------------------------------------------------

/** Hoe een move er in beeld uitziet. Player-moves en badnik-moves hebben eigen stijlen. */
export type MoveAnim =
  | 'robomissile' | 'spin' | 'homing' | 'dash' | 'punch' | 'fly'   // team
  | 'glide' | 'hammer' | 'twirl' | 'heal' | 'chao' | 'ultimate'
  | 'spear' | 'chaos'                               // Shadow
  | 'missile' | 'bomb' | 'laugh'                    // Eggman
  | 'shoot' | 'tackle' | 'lash' | 'slam' | 'charge' // badniks
  | 'warp';                                       // Gemerl: wegwarpen, bij de held verschijnen en ontploffen

// ---------------------------------------------------------------- types
/** Speed / Fly / Power, zoals de teams in Advance 3 en Heroes. Fly > Power > Speed > Fly. */
export type FighterType = 'speed' | 'fly' | 'power';
export const FIGHTER_TYPES: FighterType[] = ['speed', 'fly', 'power'];
export const TYPE_BEATS: Record<FighterType, FighterType> = { fly: 'power', power: 'speed', speed: 'fly' };
export const TYPE_STRONG = 1.5;   // aanvaller heeft voordeel
export const TYPE_WEAK = 0.67;    // aanvaller heeft nadeel
export function typeMultiplier(att?: FighterType, def?: FighterType) {
  if (!att || !def || att === def) return 1;
  return TYPE_BEATS[att] === def ? TYPE_STRONG : TYPE_BEATS[def] === att ? TYPE_WEAK : 1;
}

// ---------------------------------------------------------------- stat stages
/** ATK/DEF/SPD/ACC gaan in stappen van -6 t/m +6, net als in Pokémon. */
export type StageKey = 'atk' | 'def' | 'spd' | 'acc';
export type Stages = Record<StageKey, number>;
export const MAX_STAGE = 6;
export const STAGE_STEP = 0.25;
/** +1 = x1.25, +2 = x1.5 ... +6 = x2.5. Omlaag spiegelt: -1 = x0.8, -2 = x0.67 ... -6 = x0.4 (+1 en -1 heffen elkaar dus op). */
export function stageMultiplier(stage: number) {
  return stage >= 0 ? 1 + STAGE_STEP * stage : 1 / (1 + STAGE_STEP * -stage);
}
export const STAGE_NAMES: Record<StageKey, string> = { atk: 'attack', def: 'defense', spd: 'speed', acc: 'accuracy' };
export const emptyStages = (): Stages => ({ atk: 0, def: 0, spd: 0, acc: 0 });

// ---------------------------------------------------------------- boost
/** Boost-meter: sterke moves kosten Boost, Spin Attack en geraakt worden vullen hem weer. */
export const MAX_BOOST = 6;
export const START_BOOST = 3;
export const BOOST_ON_HIT = 1;          // als jij geraakt wordt
/** Vanaf dit level leert een character zijn ultimate (kost de hele meter). */
export const ULTIMATE_LEVEL = 30;

// ---------------------------------------------------------------- party
export const MAX_PARTY = 3;
/** Wie KO gaat, blijft KO tot de zone-boss verslagen is; dan staat hij weer op met dit deel van zijn HP. */
export const BOSS_REVIVE_HP = 0.5;
/**
 * Exp Share: na wave 10 krijgt de bank 50% van de EXP, na wave 20 80%.
 * Bewust nooit 100%: wie vecht, levelt het snelst.
 */
export const EXP_SHARE_STEPS: Array<[number, number]> = [[10, 0.3], [20, 0.5]];
/** Deel van de EXP dat teamleden op de bank krijgen, als je wave `cleared` net gehaald hebt. */
/** Elke Chaos Emerald geeft het team op de bank zoveel extra EXP (bovenop de Exp. Share). */
export const EMERALD_EXP_BONUS = 0.05;
/** Deel van de EXP voor de bank: Exp. Share plus de emeralds (nooit meer dan 100%). */
export function benchExpRate(expShare: number, emeralds: number) {
  return Math.min(1, expShare + EMERALD_EXP_BONUS * emeralds);
}
export function expShareAfter(cleared: number) {
  return EXP_SHARE_STEPS.reduce((rate, [wave, r]) => (cleared >= wave ? r : rate), 0);
}

// ---------------------------------------------------------------- passives
export type PassiveId = 'speedster' | 'sabotage' | 'flinch' | 'luckySwing' | 'chaoCare' | 'lifeform' | 'guardian';
export interface PassiveDef { id: PassiveId; name: string; desc: string; /** kans per klap (Sabotage van rival-Tails); zonder = altijd */ chance?: number; }
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  speedster:  { id: 'speedster', name: 'Sonic Speed', desc: '+1 SPD after every KO. The faster he is than the foe, the harder he hits (+25% per time as fast, up to +50%) and the more attacks he dodges (up to 35%).' },
  sabotage:   { id: 'sabotage', name: 'Sabotage', desc: 'Every hit Tails lands lowers a random stat of the foe by 1: ATK, DEF or SPD.' },
  flinch:     { id: 'flinch', name: 'Iron Fists', desc: 'His stat raises are doubled. Hits can make the foe flinch (20%). Once per zone he survives a KO with 1 HP, if he had more than half his HP.' },
  luckySwing: { id: 'luckySwing', name: 'Lucky Swing', desc: 'ATK +1: 39% crit chance. ATK +2: always crits. ATK +4: crits do 2x. ATK +6: 30% chance to attack again. She keeps her ATK raises when she switches out.' },
  chaoCare:   { id: 'chaoCare', name: 'Chao Care', desc: 'When a wave starts, the whole team heals 5% HP if Cream is on the field, or 1-5% if she is on the bench.' },
  guardian:   { id: 'guardian', name: 'Guardian', desc: 'Every hit he takes and every hit he lands raises his ATK by 1 for this wave (up to +6). He hits back with a quick counter when hit. Once per zone he has a 50% chance to survive a KO with 1 HP.' },
  lifeform:   { id: 'lifeform', name: 'Ultimate Lifeform', desc: 'Chaos Spear: in duo battles his hits also strike the other foe for 50%. Chaos Control: zone clocks stop for him (Frostbite, the wind, Wrong Notes). Every KO he lands gives him 1 Boost.' },
};
export const FLINCH_CHANCE = 0.2;
/** Guardian (Knuckles): per klap die hij krijgt én per klap die hij uitdeelt +1 ATK (tot het max; counters tellen niet),
 *  en hij slaat terug met COUNTER (of GUARD_COUNTER na Guard). */
export const GUARDIAN_MAX_ATK = 6;
/** Guardian: kans dat hij een KO-klap met 1 HP overleeft (één keer per zone). */
export const GUARDIAN_SURVIVE_CHANCE = 0.5;
export const isGuardian = (f: Fighter) => f.def.passive?.id === 'guardian';
/** Iron Fists: met 1 HP blijven staan werkt alleen als hij vóór de klap meer dan dit deel van zijn HP had. */
export const SASH_MIN_HP = 0.5;
/** Ultimate Lifeform (Shadow): zoveel Boost per KO die hij maakt. */
export const LIFEFORM_KO_BOOST = 1;
/** Ultimate Lifeform (Shadow) in een duo: zijn klap raakt de andere vijand ook, voor dit deel van de schade. */
export const CHAOS_SPEAR_SPLASH = 0.5;
export const chaosSpearSplash = (dealt: number) => Math.max(1, Math.ceil(dealt * CHAOS_SPEAR_SPLASH));
/** Chaos Control (Shadow, je eigen team): de zone-klokken (Frostbite, de wind, Wrong Note) stoppen voor hem. */
export const chaosControlled = (f: Fighter) => f.def.passive?.id === 'lifeform';
/** Sabotage van rival-Tails: kans per klap (de speelbare Tails: altijd). */
export const RIVAL_SABOTAGE_CHANCE = 0.5;
/** Sabotage (Tails): deze stats kan elke klap van hem verlagen (één, random). */
export const SABOTAGE_STATS: StageKey[] = ['atk', 'def', 'spd'];
/** Welke stat Sabotage verlaagt: random uit de stats die nog niet op -6 staan (undefined = alles al op de bodem). */
export function sabotageStat(target: Fighter, rng: () => number = Math.random): StageKey | undefined {
  const open = SABOTAGE_STATS.filter(k => target.stages[k] > -MAX_STAGE);
  return open.length ? open[Math.floor(rng() * open.length)] : undefined;
}
/** Heeft het doelwit een debuff? (een verlaagde stat, of gif/ijs) Voor Copter Dive. */
export function isDebuffed(f: Fighter) {
  return Object.values(f.stages).some(v => v < 0) || f.frozen > 0 || f.poison > 0;
}
/**
 * Bevroren (Snow Bot): FREEZE_TURNS beurten lang SPD FREEZE_SPD (telt als stage) en FREEZE_DMG schade.
 * Hij kan wel gewoon aanvallen. Net als gif en stat-verlagingen blijft het aan je character hangen (ook op de bank en
 * de volgende wave), tot een Cure Ring of de zone-boss.
 */
export const FREEZE_TURNS = 3;
export const FREEZE_SPD = -3;
export const FREEZE_DMG = 0.75;
/** Thunder Shoot: onder dit deel van zijn HP doet hij dubbel, erboven gaat zijn DEF omlaag. */
export const THUNDER_SPLIT = 0.5;
/** Knuckle Punch: kans op 2, 3, 4 of 5 klappen (zoals multi-hit moves in Pokémon). */
export const MULTI_HIT_ODDS: Array<[number, number]> = [[2, 0.35], [3, 0.35], [4, 0.15], [5, 0.15]];
export function multiHitCount(rng: () => number = Math.random) {
  let r = rng();
  for (const [n, p] of MULTI_HIT_ODDS) { if (r < p) return n; r -= p; }
  return MULTI_HIT_ODDS[MULTI_HIT_ODDS.length - 1][0];
}
export const CHAO_CARE_HEAL = 0.05;
/** Chao Care vanaf de bank: een willekeurig deel tussen 1% en 5% (hele procenten). */
export const CHAO_CARE_BENCH: [number, number] = [0.01, 0.05];
export function chaoCareBench(rng: () => number) {
  const [lo, hi] = CHAO_CARE_BENCH;
  return (Math.round(lo * 100) + Math.floor(rng() * (Math.round((hi - lo) * 100) + 1))) / 100;
}
export const BASE_CRIT = 0.0625;

// ---------------------------------------------------------------- counter-traits
/**
 * Counter-traits: eigenschappen die één soort build afstraffen (docs/design/difficulty.md). Badniks krijgen alleen de
 * mildere (lockOn, hardening, steady, quick); zone bosses twee vaste; rivals één, tegen een random character uit je team.
 */
export type CounterId = 'lockOn' | 'hardening' | 'steady' | 'quick' | 'critArmor' | 'nullField' | 'boostJammer' | 'antiHeal' | 'enrage';
export interface CounterDef { id: CounterId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const COUNTERS: Record<CounterId, CounterDef> = {
  lockOn:      { id: 'lockOn', name: 'Lock-On', desc: 'Its attacks never miss and can\'t be dodged.', short: "Can't miss or be dodged." },
  hardening:   { id: 'hardening', name: 'Hardening', desc: 'Every hit on it raises its DEF by 1.', short: 'Each hit on it: DEF +1.' },
  steady:      { id: 'steady', name: 'Steady', desc: 'It can\'t be stunned or frozen.', short: "Can't be stunned or frozen." },
  quick:       { id: 'quick', name: 'Quick', desc: 'It always goes first.', short: 'Always goes first.' },
  critArmor:   { id: 'critArmor', name: 'Crit Armor', desc: 'It can\'t be hit critically.', short: "Can't take crits." },
  nullField:   { id: 'nullField', name: 'Null Field', desc: 'Every turn, each raised stat of your fighter goes down by 1.', short: 'Your raised stats drop 1 each turn.' },
  boostJammer: { id: 'boostJammer', name: 'Boost Jammer', desc: 'While it\'s up, your moves cost 1 Boost more (not the basic Attack or ultimates).', short: 'Your moves cost +1 Boost.' },
  antiHeal:    { id: 'antiHeal', name: 'Anti-Heal', desc: 'While it\'s up, healing on your team is halved.', short: 'Your healing is halved.' },
  enrage:      { id: 'enrage', name: 'Enrage', desc: 'Below half HP its ATK goes up by 2.', short: 'Below half HP: ATK +2.' },
};
/** Rivals: de counter-trait die een character uit jouw team afstraft. */
export const COUNTER_FOR_HERO: Record<string, CounterId> = {
  sonic: 'lockOn', tails: 'steady', knuckles: 'hardening', amy: 'critArmor', cream: 'antiHeal', shadow: 'boostJammer',
};
/** Kies de counter-trait voor een rival: tegen een random character uit je team, nooit dezelfde als bij de vorige rival. */
export function rivalCounter(party: string[], last: CounterId | undefined, rng: () => number = Math.random): CounterId | undefined {
  const opts = [...new Set(party.map(h => COUNTER_FOR_HERO[h]).filter(Boolean))];
  const fresh = opts.filter(c => c !== last);
  const pool = fresh.length ? fresh : (Object.keys(COUNTERS) as CounterId[]).filter(c => c !== last && c !== 'enrage');
  return pool[Math.floor(rng() * pool.length)];
}
/** Kan dit doelwit verdoofd of bevroren worden? (Steady niet) */
export const canStun = (f: Fighter) => !f.counters.includes('steady');

// ---------------------------------------------------------------- badnik-eigenschappen
/**
 * Elke badnik speelt anders: een vaste eigenschap (trait) per soort. Moves met een bijeffect
 * (gif, bevriezen, Boost stelen) staan bij de moves zelf.
 */
export type TraitId = 'hardShell' | 'charger' | 'spikes' | 'piggyBank' | 'shellUp' | 'bomber' | 'mirror' | 'thief';
export interface TraitDef { id: TraitId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const TRAITS: Record<TraitId, TraitDef> = {
  hardShell: { id: 'hardShell', name: 'Hard Shell', desc: 'The first hit on it only does half damage.', short: 'First hit on it: half damage.' },
  charger:   { id: 'charger', name: 'Charge', desc: 'Every few turns it charges up. Its next attack does double damage.', short: 'Charges up, then hits 2x.' },
  spikes:    { id: 'spikes', name: 'Spikes', desc: 'Hitting it hurts: you take 1/8 of the damage you deal. It never KOs you.', short: 'Hitting it hurts you a bit.' },
  piggyBank: { id: 'piggyBank', name: 'Piggy Bank', desc: 'Its DEF rises every turn (up to +2), so hit it hard and fast. Drops double rings.', short: 'DEF +1 each turn (max +2). 2x rings.' },
  shellUp:   { id: 'shellUp', name: 'Shell Up', desc: 'When a shield breaks it hides in its shell: the next hit deals 50% less damage. It also charges up a Tank Slam that does 1.5x damage.', short: 'Shield breaks: hides, then Tank Slam.' },
  bomber:    { id: 'bomber', name: 'Bomb Toss', desc: 'It lights a bomb that goes off after 3 of its turns, for 35% of your fighter\'s max HP. Beat it first, switch, or Guard the blast.', short: 'Bomb: 35% HP after 3 turns.' },
  mirror:    { id: 'mirror', name: 'Mirror Shine', desc: 'Every other turn it shines: hits on it that turn bounce half of the damage back at you. Wait it out, switch, or hit it anyway.', short: 'Every other turn: reflects half.' },
  thief:     { id: 'thief', name: 'Ring Thief', desc: 'Every turn it steals some of your rings, and after 3 turns it flies off with them. Beat it in time to get them back with a bonus.', short: 'Steals rings, flees after 3 turns.' },
};
/** Bomb Toss (Kiki): na zoveel beurten van de vijand ontploft de bom, voor dit deel van de max-HP van je character. */
export const BOMB_FUSE = 3;
export const BOMB_DAMAGE = 0.35;
/** Mirror Shine (Mirror): zoveel van de schade kaatst terug als hij glimt. */
export const MIRROR_REFLECT = 0.5;
/** Ring Thief (Slot): steelt per beurt dit deel van je rings (minstens THIEF_MIN), vlucht na THIEF_TURNS beurten; terug met bonus. */
export const THIEF_STEAL = 0.1;
export const THIEF_MIN = 10;
export const THIEF_TURNS = 3;
export const THIEF_BONUS = 1.5;
export function thiefSteal(rings: number) { return Math.min(rings, Math.max(THIEF_MIN, Math.floor(rings * THIEF_STEAL))); }
/**
 * Einde van de beurt voor Kiki, Mirror en Slot (game en sim): de lont brandt, de spiegel gaat aan/uit,
 * de dief steelt (en vlucht na zijn laatste beurt). `fuse` = beurten tot de bom (-1 = geen bom).
 */
export function traitEndOfTurn(e: Fighter, rings: number) {
  const out = { fuse: -1, shine: undefined as boolean | undefined, stole: 0, fled: false };
  if (e.def.trait === 'bomber' && e.fuse > 0) { e.fuse--; out.fuse = e.fuse; }
  if (e.def.trait === 'mirror') { e.shining = !e.shining; out.shine = e.shining; }
  if (e.def.trait === 'thief' && e.thiefTurns > 0) {
    out.stole = thiefSteal(rings);
    e.stolen += out.stole;
    e.thiefTurns--;
    out.fled = e.thiefTurns === 0;
  }
  return out;
}
// ---------------------------------------------------------------- de eindbaas (Super Egg Robo Z, wave 90)
/** Type per fase: zo is geen team de hele tijd in het nadeel (en wisselen loont). */
export const FINAL_PHASE_TYPES: FighterType[] = ['power', 'speed', 'fly'];
/** Fase hoort bij het aantal gebroken schilden: elke 2 een fase verder. */
export function finalPhaseFor(segmentsTotal: number, hp: number, maxHp: number) {
  // schilden over: tel de grenzen (zelfde afronding als shieldCap) die nog onder de HP liggen
  const size = maxHp / segmentsTotal;
  let left = hp > 0 ? 1 : 0;
  for (let k = 1; k < segmentsTotal; k++) if (Math.round(size * k) < hp) left++;
  return Math.min(3, 1 + Math.floor((segmentsTotal - left) / 2));
}
/** Zet de nieuwe fase: ander type, ATK +1. Geeft true als de fase veranderde. */
export function enterFinalPhase(e: Fighter, phase: number) {
  if (phase <= e.phase) return false;
  // ATK +1 per fase (ook als één harde klap er twee overslaat)
  e.raise('atk', phase - e.phase);
  e.phase = phase;
  e.typeOverride = FINAL_PHASE_TYPES[phase - 1];
  return true;
}
/** Fase 1: raketten en klappen; fase 2: ook een salvo; fase 3: elke 2e beurt een salvo. */
function finalBossMove(e: Fighter): MoveDef {
  const t = e.foeTurns;
  if (e.phase >= 3) return t % 2 === 0 ? MOVES.roboBarrage : t % 4 === 1 ? MOVES.roboPunch : MOVES.roboMissile;
  if (e.phase === 2) return t % 3 === 0 ? MOVES.roboBarrage : t % 3 === 1 ? MOVES.roboMissile : MOVES.roboPunch;
  return t % 2 === 1 ? MOVES.roboMissile : MOVES.roboPunch;
}

/** Mirror Shine: zoveel van je schade kaatst terug (nooit KO). */
export function mirrorReflect(target: Fighter, attacker: Fighter, dealt: number) {
  if (!target.shining || dealt <= 0) return 0;
  return Math.max(0, Math.min(attacker.hp - 1, Math.ceil(dealt * MIRROR_REFLECT)));
}
/** Hard Shell / Shell Up: zoveel schade komt er door de schelp. */
export const SHELL_FACTOR = 0.5;
/** Spikes: de aanvaller krijgt dit deel van zijn schade terug. */
export const SPIKE_RECOIL = 1 / 8;
/** Charge: op beurt 2, 5, 8 ... laadt hij op; de aanval erna doet dubbele schade. */
export const CHARGE_EVERY = 3;
export const CHARGE_MULT = 2;
/** Opgeladen schade per eigenschap (Shell Tank's Tank Slam kan anders zijn dan Copter Octo). */
// Shell Tank laadt 3x op (bij elk schild), dus zijn Tank Slam is "maar" x1,5 (sim: x2 maakte de zone-boss te zwaar)
export const CHARGE_MULTS: Partial<Record<TraitId, number>> = { charger: CHARGE_MULT, shellUp: 1.5 };
export function chargeMult(f: Fighter) { return (f.def.trait && CHARGE_MULTS[f.def.trait]) || CHARGE_MULT; }
/** Gif (Sting Shot): elke beurt dit deel van je max-HP, zoveel beurten. */
export const POISON_FRAC = 1 / 16;

/** Piggy Bank: DEF stijgt elke beurt, tot deze stage. */
export const PIGGY_MAX_DEF = 2;

// ---------------------------------------------------------------- Shadow
/** Chao Blessing (Cream's ultimate): +50% schade voor het hele team, de volgende 5 beurten. Gevallen teamgenoten staan op met 50% HP. */
export const BLESS_BONUS = 0.5;
export const BLESS_TURNS = 5;
export const BLESS_REVIVE = 0.5;
/** Super Barrage: zolang de Super-kracht duurt, krijgt Shadow zelf 50% meer schade. */
export const SUPER_VULNERABLE = 1.5;
/** Zo vaak achter elkaar kan Super Shadow Barrage weer gratis worden door een KO. */
export const ULT_CHAIN_MAX = 2;

/** Sonic Speed: x1 bij gelijke snelheid, +25% per keer zo snel, max +50% (2x zo snel = +25%, 3x = +50%). */
export const SPEED_BONUS_PER_RATIO = 0.25;
export const SPEED_BONUS_CAP = 1.5;
/** (de sim zet deze om varianten te testen) */
export const PASSIVE_TUNING = { perRatio: SPEED_BONUS_PER_RATIO, cap: SPEED_BONUS_CAP };
export function speedBonus(attacker: Fighter, target: Fighter) {
  if (attacker.def.passive?.id !== 'speedster') return 1;
  const ratio = attacker.spd / Math.max(1, target.spd);
  return Math.min(PASSIVE_TUNING.cap, Math.max(1, 1 + PASSIVE_TUNING.perRatio * (ratio - 1)));
}

/**
 * Sonic Speed: hoe sneller Sonic is dan de aanvaller, hoe vaker hij ontwijkt.
 * 0% bij gelijke snelheid, +15% per keer zo snel, max 35% (dus 2x zo snel = 15%, 3x = 30%).
 */
export const DODGE_PER_RATIO = 0.15;
export const DODGE_CAP = 0.35;
export function dodgeChance(target: Fighter, attacker: Fighter) {
  if (target.def.passive?.id !== 'speedster' || attacker.has('lockOn')) return 0;
  const ratio = target.spd / Math.max(1, attacker.spd);
  return Math.min(DODGE_CAP, Math.max(0, DODGE_PER_RATIO * (ratio - 1)));
}

/**
 * Lucky Swing (Amy), in treden op haar ATK-stage:
 *  +1: extra crit-kans  ·  +2: altijd crit  ·  +4: crits doen 2x  ·  +6: kans op nog een aanval (dezelfde move).
 */
export const LUCKY_PER_STAGE = 0.33;
export const LUCKY_SURE_STAGE = 2;
export const LUCKY_DOUBLE_STAGE = 4;
export const LUCKY_MAX_CRIT = 2;
export const LUCKY_EXTRA_STAGE = 6;
export const LUCKY_EXTRA_CHANCE = 0.3;
export const CRIT_MULT = 1.5;
const lucky = (f: Fighter) => f.def.passive?.id === 'luckySwing';
export function critMult(attacker: Fighter) {
  // (Hammer Gloves: +0,25)
  return (lucky(attacker) && attacker.stage('atk') >= LUCKY_DOUBLE_STAGE ? LUCKY_MAX_CRIT : CRIT_MULT) + attacker.critPlus;
}
/** Critical-kans: 1/16, plus Lucky Swing (Amy). */
export function critChance(attacker: Fighter) {
  // Super Shadow: 100% crit zolang hij super is
  if (attacker.superTurns > 0) return 1;
  // Air Shoes (relic): +5% per SPD-verhoging; Air Necklace: alle kansen x1,5
  const shoes = attacker.spdCrit * Math.max(0, attacker.stage('spd'));
  if (!lucky(attacker)) return Math.min(1, (BASE_CRIT + shoes) * attacker.chanceMult);
  const atk = attacker.stage('atk');
  if (atk >= LUCKY_SURE_STAGE) return 1;
  return Math.min(1, (BASE_CRIT + LUCKY_PER_STAGE * Math.max(0, atk) + shoes) * attacker.chanceMult);
}
/** Waar Amy nu staat met Lucky Swing (voor het tabje boven haar HP-box), of null als het niks doet. */
export function luckyInfo(f: Fighter) {
  if (!lucky(f)) return null;
  const atk = f.stage('atk');
  if (atk <= 0) return null;
  const next = atk < LUCKY_SURE_STAGE ? { at: LUCKY_SURE_STAGE, what: 'she always crits' }
    : atk < LUCKY_DOUBLE_STAGE ? { at: LUCKY_DOUBLE_STAGE, what: `her crits do ${LUCKY_MAX_CRIT}x` }
    : atk < LUCKY_EXTRA_STAGE ? { at: LUCKY_EXTRA_STAGE, what: `${Math.round(LUCKY_EXTRA_CHANCE * 100)}% chance to swing again` } : null;
  return { atk, crit: critChance(f), mult: critMult(f), extra: atk >= LUCKY_EXTRA_STAGE ? LUCKY_EXTRA_CHANCE : 0, next };
}
/** Lucky Swing bij ATK +6: kans dat Amy nog een keer aanvalt met dezelfde move (niet met haar ultimate). */
export function luckyExtraChance(attacker: Fighter, move: MoveDef) {
  if (!lucky(attacker) || attacker.stage('atk') < LUCKY_EXTRA_STAGE) return 0;
  if ((move.cost ?? 0) >= MAX_BOOST || (move.power === 0 && !move.scaling)) return 0;
  return LUCKY_EXTRA_CHANCE;
}

export interface MoveDef {
  id: string;
  name: string;
  power: number;
  accuracy: number; // 0-100
  priority: number; // hoger = gaat eerst, ongeacht speed
  anim: MoveAnim;
  desc: string;
  /** korte uitleg voor het Fight-menu (C), zonder power, acc of Boost: die staan rechts */
  info?: string;
  /** Kleur van het projectiel bij 'shoot'. */
  tint?: number;
  /** Geneest de gebruiker met dit deel van zijn max-HP in plaats van aan te vallen. */
  heal?: number;
  /**
   * 'speed' = power hangt af van hoeveel sneller je bent dan het doelwit (zie speedPower).
   * 'stages' = power stijgt met elke stat stage van de gebruiker, plus of min (zie stagesPower).
   */
  scaling?: 'speed' | 'stages' | 'atk';
  /** Boost-kosten (0 = gratis). Gratis moves geven juist Boost: zie `boostGain`. */
  cost?: number;
  boostGain?: number;
  /** Stat stages die de gebruiker krijgt als de move raakt (bijv. Homing Attack: SPD +1). */
  selfStages?: Partial<Record<StageKey, number>>;
  /** Doelwit kan 1..n beurten niets doen: [min, max]. */
  stun?: [number, number];
  /** Stun werkt maar één keer per gevecht (daarna doet de move alleen schade). */
  stunOnce?: boolean;
  /** De volgende n aanvallen op de gebruiker missen gegarandeerd. */
  evade?: number;
  /** Altijd een critical hit. */
  alwaysCrit?: boolean;
  /** Staat de crit-kans al op 100%, dan is de power dubbel (Tornado Hammer). */
  critDouble?: boolean;
  /** Super Shadow: n beurten 100% crit en SUPER_VULNERABLE schade krijgen (de beurt van de ultimate telt mee). */
  superTurns?: number;
  /** Wordt weer gratis na een KO (Chaos Control: elke KO; de ultimate: als hij zelf de KO maakt). */
  resets?: 'anyKo' | 'ownKo';
  /** Genees-move die je ook op een teamgenoot kunt gebruiken (je kiest wie). */
  ally?: boolean;
  /** Geneest het hele team met dit deel van hun max-HP (en doet geen schade). */
  teamHeal?: number;
  /** Legt een slecht zone-effect CALM_TURNS beurten stil (zie zoneFx.ts). */
  clearField?: boolean;
  /** Chao Blessing: gevallen teamgenoten staan weer op met dit deel van hun max-HP. */
  revive?: number;
  /** Chao Blessing: je team doet de volgende BLESS_TURNS beurten BLESS_BONUS meer schade. */
  blessing?: boolean;
  /** Chao Cheer: wie er geneest wordt krijgt ook zoveel Boost. */
  allyBoost?: number;
  /** Homing Attack: gratis (de Boost komt terug) als hij een gewone vijand KO slaat, niet een boss of rival. */
  refundOnKo?: boolean;
  /** Copter Dive: dubbele power als het doelwit een debuff heeft (zie isDebuffed). */
  debuffDouble?: boolean;
  /** Glove Punch: na de klap wisselt de gebruiker met een teamgenoot (zoals U-turn). */
  pivot?: boolean;
  /** Thunder Shoot: doelwit boven THUNDER_SPLIT HP krijgt deze stat stages; eronder dubbele power. */
  thunder?: Partial<Record<StageKey, number>>;
  /** Kans (0-1) dat de stun lukt (Glove Punch: 50%). Zonder = altijd. */
  stunChance?: number;
  /** Knuckle Punch: raakt 2-5 keer (zie MULTI_HIT_ODDS). */
  multiHit?: boolean;
  /** Super Barrage: kost alle Boost (minstens `min`); power = base + per x de betaalde Boost. */
  boostAll?: { base: number; per: number; min: number };
  /** Duo battles: raakt beide vijanden (Super Combo, Thunder Shoot). */
  spread?: boolean;
  /** Een team-move (duo battles): vult de team-meter niet. */
  team?: boolean;
  /** Chaos Boost: geeft een random aantal Boost [min, max] in plaats van aan te vallen. */
  boostRange?: [number, number];
  /** Stat stages die het doelwit krijgt als de move raakt (Chao Attack: ATK -1). */
  targetStages?: Partial<Record<StageKey, number>>;
  /** Na gebruik verliest de gebruiker dit deel van zijn max-HP (kan hem KO slaan). */
  recoil?: number;
  /** Na gebruik zijn alle stat stages van de gebruiker weer 0 (oude Maximum Heat, rival-Knuckles). */
  spendStages?: boolean;
  /** Na gebruik is de ATK-stage van de gebruiker weer 0 (Maximum Heat-duik). */
  spendAtk?: boolean;
  /** Twee beurten: eerst opladen (de gebruiker kan geraakt worden), de beurt erna gaat `windup` af. */
  windup?: string;
  /** Guard: blokt de volgende klap deze beurt helemaal en countert. Niet twee keer achter elkaar. */
  guard?: boolean;
  /** Kan niet ontweken worden (de Maximum Heat-duik). */
  sure?: boolean;
  /** Een counter (Guardian): roept zelf geen counter op. */
  counter?: boolean;
  /** Vaste schade: dit deel van de max-HP van het doelwit, DEF en type tellen niet (Kiki's bom). */
  fixedFrac?: number;
  /** Geneest de gebruiker met dit deel van zijn max-HP als de move raakt (Hammer Twirl). */
  selfHeal?: number;
  /** Kans dat targetStages gebeurt (standaard altijd). */
  targetChance?: number;
  /** Badnik: steelt zoveel Boost als hij raakt (en je krijgt geen Boost voor de klap). */
  drainBoost?: number;
  /** Badnik: vergiftigt het doelwit zoveel beurten (POISON_FRAC per beurt). */
  poison?: number;
  /** Badnik: kans om het doelwit 1 beurt te bevriezen (één keer per gevecht). */
  freezeChance?: number;
  /** Badnik: laadt op in plaats van aan te vallen; de volgende aanval doet CHARGE_MULT schade. */
  charge?: boolean;
  /** 'speed'-power met een eigen tabel (Homing Attack 40-80), anders SPEED_POWER. */
  speedTable?: Array<[number, number]>;
  /** Negeert de DEF-boosts van het doelwit (Spin Dash). */
  ignoreDefBoost?: boolean;
  /** Fighting Gloves (Knuckles): dit deel van de DEF van het doelwit telt niet mee. */
  defPierce?: number;
  /** Kans op nog een gratis klap met dezelfde move (Homing Attack), één keer per beurt. */
  extraHit?: number;
  /** Korte naam van het bijeffect, voor het label onder de vijand-box ("POISON"). */
  tag?: string;
  /** Vijand (zone bosses): speelt `<prefix>_<foeAnim>` in plaats van zijn 'attack'-animatie. */
  foeAnim?: string;
}

export const MOVES: Record<string, MoveDef> = {
  // --- team
  spinAttack:   { id: 'spinAttack', info: 'A quick basic attack that builds Boost.', name: 'Attack', power: 40, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, desc: 'A quick basic attack. Free, and builds Boost.' },
  homingAttack: { id: 'homingAttack', info: 'Strikes first and raises SPD by 1. Hits harder the faster Sonic is. 50%: a second hit.', name: 'Homing Attack', power: 50, scaling: 'speed', speedTable: [[4, 80], [3, 70], [2, 60], [1, 50], [0, 40]], accuracy: 100, priority: 1, anim: 'homing', cost: 1, selfStages: { spd: 1 }, extraHit: 0.5, desc: 'Locks on and strikes first. Raises SPD by 1. Hits harder the faster Sonic is (40-80). 50% chance to home in for a second hit.' },
  spinDash:     { id: 'spinDash', info: "Hits harder the faster Sonic is than the foe. Ignores the foe's DEF boosts.", name: 'Light Speed Combo', power: 70, scaling: 'speed', accuracy: 100, priority: 0, anim: 'dash', cost: 2, ignoreDefBoost: true, desc: 'A flurry of punches and kicks too fast to see. The faster Sonic is than the foe, the harder it hits (50-150). Ignores the foe\'s DEF boosts.' },
  glovePunch:   { id: 'glovePunch', info: '50% chance to stun the foe for 2 turns (once per fight), then Tails swaps out.', name: 'Glove Punch', power: 70, accuracy: 100, priority: 0, anim: 'punch', cost: 3, stun: [2, 2], stunChance: 0.5, stunOnce: true, pivot: true, desc: 'Lets a boxing glove fly on its chain: 50% chance to stun the foe for 2 turns (once per fight). Then Tails swaps out for a teammate of your choice.' },
  glovePunchClassic: { id: 'glovePunchClassic', name: 'Glove Punch', power: 70, accuracy: 100, priority: 0, anim: 'punch', cost: 3, stun: [1, 1], stunChance: 0.5, stunOnce: true, desc: 'Pulls a boxing glove out of thin air, swings it on its chain and lets it fly. 50% chance to stun the foe for 1 turn (once per fight).' },
  glideAttack:  { id: 'glideAttack', name: 'Glide Attack', power: 45, accuracy: 100, priority: 0, anim: 'glide', cost: 1, selfStages: { atk: 1, def: -1 }, desc: 'Glides in fists first. Raises ATK by 1, lowers DEF by 1.' },
  drillPunch:   { id: 'drillPunch', info: 'Strikes first with 2-5 burning punches.', name: 'Knuckle Punch', power: 20, accuracy: 100, priority: 1, anim: 'punch', cost: 3, multiHit: true, desc: 'Rushes in with a flurry of burning punches: hits 2-5 times. Always strikes first.' },
  drillPunchClassic: { id: 'drillPunchClassic', name: 'Knuckle Punch', power: 80, accuracy: 100, priority: 1, anim: 'punch', cost: 3, desc: 'Rushes in and throws a burning Megaton Hook, the strongest fist on Angel Island. Always strikes first.' },
  cheeseAttack: { id: 'cheeseAttack', info: 'Cheese slams into the foe. Lowers its ATK by 1.', name: 'Chao Attack', power: 45, accuracy: 100, priority: 0, anim: 'chao', cost: 1, targetStages: { atk: -1 }, desc: 'Cream sends Cheese flying into the foe as a ball of energy. Lowers the foe\'s ATK by 1.' },
  chaoCheer:    { id: 'chaoCheer', info: 'Heals 30% HP and gives 1 Boost, to Cream or a teammate.', name: 'Chao Cheer', power: 0, accuracy: 100, priority: 0, anim: 'heal', heal: 0.3, allyBoost: 1, ally: true, cost: 2, desc: 'Heals 30% max HP and gives 1 Boost. Use it on Cream or on a teammate.' },
  hammerSmash:  { id: 'hammerSmash', info: 'A big hammer swing. Raises ATK by 1.', name: 'Piko Hammer', power: 60, accuracy: 100, priority: 0, anim: 'hammer', cost: 1, selfStages: { atk: 1 }, desc: 'Swings her Piko Piko Hammer down on the foe. Raises ATK by 1.' },
  hammerTwirl:  { id: 'hammerTwirl', info: 'Spins with her hammer and heals 25% HP.', name: 'Hammer Twirl', power: 80, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, selfHeal: 0.25, desc: 'Spins around with her hammer out and heals 25% of her max HP.' },
  chaosBoost:   { id: 'chaosBoost', info: 'Gains 3-6 Boost from the Chaos Emeralds.', name: 'Chaos Boost', power: 0, accuracy: 100, priority: 0, anim: 'chaos', boostRange: [3, 6], desc: 'Draws power from the Chaos Emeralds: gains 3-6 Boost. Costs nothing.' },
  chaosSpear:   { id: 'chaosSpear', name: 'Chaos Spear', power: 50, accuracy: 100, priority: 0, anim: 'spear', cost: 2, targetStages: { def: -1 }, info: 'Chaos spears pierce the foe: lowers its DEF by 1.', desc: 'Chaos spears hit and pierce the foe\'s armor: lowers its DEF by 1.' },
  chaosControl: { id: 'chaosControl', info: 'Stops time: ATK and SPD +1. Free again after every KO.', name: 'Chaos Control', power: 100, accuracy: 100, priority: 0, anim: 'chaos', cost: 4, resets: 'anyKo', selfStages: { atk: 1, spd: 1 }, desc: 'Stops time and strikes freely. Raises ATK and SPD by 1. Becomes free once after every KO Shadow lands.' },
  copterDive:   { id: 'copterDive', info: 'Strikes first. 2x damage if the foe has a lowered stat or a debuff.', name: 'Copter Dive', power: 50, accuracy: 100, priority: 1, anim: 'fly', cost: 1, debuffDouble: true, desc: 'Drills down on the foe and always strikes first. Does 2x damage if the foe has a lowered stat or another debuff.' },
  copterDiveClassic: { id: 'copterDiveClassic', name: 'Copter Dive', power: 50, accuracy: 100, priority: 1, anim: 'fly', cost: 1, targetStages: { spd: -1 }, desc: 'Drills down on the foe and always strikes first. Lowers its SPD by 1.' },
  // --- ultimates (kosten de hele Boost-meter, geleerd op ULTIMATE_LEVEL)
  lightSpeed:   { id: 'lightSpeed', info: 'Goes Super: SPD +3, and the foe misses its next 2 attacks on Sonic.', name: 'Super Combo', power: 150, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, spread: true, evade: 2, selfStages: { spd: 3 }, desc: 'Goes Super and strikes faster than light. Raises SPD by 3, and the foe misses its next 2 attacks on Sonic.' },
  thunderShoot: { id: 'thunderShoot', info: 'Foe above half HP: lowers its DEF by 1. Below half: 2x damage.', name: 'Thunder Shoot', power: 80, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, thunder: { def: -1 }, desc: 'Fires himself like a lightning bolt. Foe above half HP: lowers its DEF by 1. Below half HP: 2x damage.' },
  thunderShootClassic: { id: 'thunderShootClassic', name: 'Thunder Shoot', power: 80, accuracy: 100, priority: 2, anim: 'ultimate', cost: MAX_BOOST, stun: [1, 1], desc: 'Fires himself like a lightning bolt. Strikes first and stuns the foe for that turn.' },
  maximumHeat:  { id: 'maximumHeat', info: 'Charges for a turn, then dives: stronger per ATK stage. Resets his ATK.', name: 'Maximum Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, windup: 'heatDive', desc: 'Powers up for a turn, then meteor-dives the next turn: +25 power for every ATK stage. His ATK goes back to 0.' },
  heatDive:     { id: 'heatDive', name: 'Maximum Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', sure: true, spendAtk: true, desc: '' },
  maximumHeatClassic: { id: 'maximumHeatClassic', name: 'Maximum Heat', power: 100, scaling: 'stages', accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spendStages: true, desc: 'A meteor dive. +25 power for every stat stage Knuckles has, up or down; uses them all up.' },
  guard:        { id: 'guard', info: 'Goes first. Blocks the next hit and counters hard. Not twice in a row.', name: 'Guard', power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 2, guard: true, desc: 'Always goes first. Blocks the next hit this turn completely and counters it with a strong punch. Can\'t be used twice in a row.' },
  counterPunch: { id: 'counterPunch', name: 'Counter', power: 20, accuracy: 100, priority: 0, anim: 'punch', counter: true, desc: '' },
  guardCounter: { id: 'guardCounter', name: 'Counter', power: 70, accuracy: 100, priority: 0, anim: 'punch', counter: true, desc: '' },
  chaoAttack:   { id: 'chaoAttack', info: 'Heals the team and revives fallen teammates. Bad zone effects stop for 3 turns. Team +50% damage for 5 turns.', name: 'Chao Blessing', power: 0, accuracy: 100, priority: 1, anim: 'heal', teamHeal: 1, revive: BLESS_REVIVE, blessing: true, clearField: true, cost: MAX_BOOST,
    desc: 'Cheese and friends heal the team to full HP, revive fallen teammates with 50% HP and stop Heat, Frostbite, Mirror Ice or Winds for 3 turns. Your team then does 50% more damage for 5 turns.' },
  tornadoHammer:{ id: 'tornadoHammer', info: 'Always crits, 2x at ATK +2. Costs Amy 50% of her max HP.', name: 'Tornado Hammer', power: 120, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, critDouble: true, recoil: 0.5, desc: 'A hammer storm. Always crits; doubles once her crits are guaranteed (ATK +2). Costs Amy 50% max HP (KO if below half).' },
  superBarrage: { id: 'superBarrage', info: 'Spends all Boost, always crits. Then 2 turns Super: 100% crit, but +50% damage taken.', name: 'Super Barrage', power: 50, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, boostAll: { base: 50, per: 25, min: 2 }, alwaysCrit: true, superTurns: 2, desc: 'Goes Super and unloads a barrage with all his Boost (at least 2): 50 power +25 per Boost. Always crits. For 2 turns: 100% crit, but he takes 50% more damage (not refreshed while Super).' },
  superBarrageClassic: { id: 'superBarrageClassic', name: 'Super Barrage', power: 100, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, superTurns: 3, desc: 'Goes Super and unloads a barrage. Always crits. For 3 turns: 100% crit, but he takes 50% more damage.' },
  // --- Eggman (main boss)
  eggMissile: { id: 'eggMissile', name: 'Egg Missile', power: 40, accuracy: 95, priority: 0, anim: 'missile', desc: '' },
  eggBomb:    { id: 'eggBomb', name: 'Egg Bomb', power: 60, accuracy: 85, priority: 0, anim: 'bomb', desc: '' },
  roboMissile: { id: 'roboMissile', name: 'Robo Missile', power: 45, accuracy: 95, priority: 0, anim: 'robomissile', desc: '' },
  roboPunch:   { id: 'roboPunch', name: 'Robo Punch', power: 70, accuracy: 90, priority: 0, anim: 'tackle', desc: '' },
  roboBarrage: { id: 'roboBarrage', name: 'Missile Barrage', power: 85, accuracy: 85, priority: 0, anim: 'robomissile', desc: '' },
  eggLaugh:   { id: 'eggLaugh', name: 'Evil Laugh', power: 0, accuracy: 100, priority: 0, anim: 'laugh', selfStages: { atk: 1 }, desc: '' },
  // --- badniks
  stingShot:  { id: 'stingShot', tag: 'POISON', name: 'Sting Shot', power: 34, accuracy: 92, priority: 0, anim: 'shoot', poison: 3, desc: 'Poisons: 1/16 HP per turn for 3 turns.', tint: 0xb06aff },
  snowball:   { id: 'snowball', tag: 'FREEZE', name: 'Snowball', power: 34, accuracy: 95, priority: 0, anim: 'shoot', freezeChance: 0.25, desc: '25% chance to freeze you: SPD -3 and 25% less damage for 3 turns (once per fight).', tint: 0xffffff },
  drillRam:   { id: 'drillRam', name: 'Drill Ram', power: 42, accuracy: 88, priority: 0, anim: 'tackle', desc: '' },
  sharkRam:   { id: 'sharkRam', tag: 'BOOST DRAIN', name: 'Drill Ram', power: 38, accuracy: 90, priority: 0, anim: 'tackle', drainBoost: 1, desc: 'Steals 1 Boost.' },
  bodyCheck:  { id: 'bodyCheck', name: 'Body Check', power: 32, accuracy: 95, priority: 0, anim: 'tackle', desc: '' },
  bellySlide: { id: 'bellySlide', tag: 'FIRST STRIKE', name: 'Belly Slide', power: 32, accuracy: 95, priority: 1, anim: 'tackle', selfStages: { spd: 1 }, desc: 'Always goes first. Raises its SPD by 1.' },
  chargeUp:   { id: 'chargeUp', name: 'Charge Up', power: 0, accuracy: 100, priority: 0, anim: 'charge', charge: true, desc: 'Its next attack does double damage.' },
  tongueLash: { id: 'tongueLash', tag: 'ATK DOWN', name: 'Tongue Lash', power: 34, accuracy: 95, priority: 0, anim: 'lash', targetStages: { atk: -1 }, desc: 'Lowers your ATK by 1 until the fight ends.' },
  trumpetBlast:{ id: 'trumpetBlast', tag: 'ACC DOWN', name: 'Trumpet Blast', power: 36, accuracy: 92, priority: 0, anim: 'shoot', targetStages: { acc: -1 }, targetChance: 0.5, desc: '50% chance to lower your ACC by 1 until the fight ends.', tint: 0xffe070 },
  bombToss:   { id: 'bombToss', name: 'Bomb Toss', power: 30, accuracy: 95, priority: 0, anim: 'shoot', desc: '' },
  bombBlast:  { id: 'bombBlast', name: 'Bomb', power: 1, accuracy: 100, priority: 0, anim: 'shoot', fixedFrac: BOMB_DAMAGE, desc: '' },
  ringSnatch: { id: 'ringSnatch', name: 'Ring Snatch', power: 28, accuracy: 95, priority: 0, anim: 'tackle', desc: '' },
  prismBeam:  { id: 'prismBeam', name: 'Prism Beam', power: 34, accuracy: 92, priority: 0, anim: 'shoot', desc: '' },
  spikeBurst: { id: 'spikeBurst', name: 'Spike Burst', power: 44, accuracy: 88, priority: 0, anim: 'lash', desc: '' },
  shellCannon:{ id: 'shellCannon', name: 'Shell Cannon', power: 40, accuracy: 92, priority: 0, anim: 'shoot', desc: '', tint: 0x6aa8ff },
  tankSlam:   { id: 'tankSlam', name: 'Tank Slam', power: 55, accuracy: 85, priority: 0, anim: 'slam', desc: '' },
  // --- zone bosses (wave 10 / 30 / 50 / 70)
  stretchChaos: { id: 'stretchChaos', name: 'Stretch Chaos', power: 55, accuracy: 95, priority: 0, anim: 'lash', foeAnim: 'attack', desc: '' },
  chaosShot:    { id: 'chaosShot', tag: 'SPD DOWN', name: 'Chaos Shot', power: 45, accuracy: 95, priority: 0, anim: 'shoot', foeAnim: 'shot', targetStages: { spd: -1 }, targetChance: 0.5, desc: '50% chance to lower your SPD by 1 until the fight ends.', tint: 0x6ad8ff },
  chaosDolphin: { id: 'chaosDolphin', tag: 'FIRST STRIKE', name: 'Chaos Dolphin', power: 50, accuracy: 95, priority: 1, anim: 'tackle', foeAnim: 'dash', desc: 'Always goes first.' },
  solidKnuckle: { id: 'solidKnuckle', name: 'Solid Knuckle', power: 55, accuracy: 92, priority: 0, anim: 'lash', foeAnim: 'attack', desc: '' },
  devastator:   { id: 'devastator', name: 'Devastator', power: 65, accuracy: 88, priority: 0, anim: 'shoot', foeAnim: 'shot', desc: '', tint: 0xffe070 },
  busterDrill:  { id: 'busterDrill', name: 'Buster Drill', power: 60, accuracy: 90, priority: 0, anim: 'tackle', foeAnim: 'dash', desc: '' },
  gemerlPunch:  { id: 'gemerlPunch', name: 'Copy Punch', power: 55, accuracy: 95, priority: 0, anim: 'tackle', foeAnim: 'attack', desc: '' },
  gemerlBlast:  { id: 'gemerlBlast', tag: 'ATK DOWN', name: 'Energy Blast', power: 45, accuracy: 95, priority: 0, anim: 'shoot', foeAnim: 'shot', targetStages: { atk: -1 }, targetChance: 0.5, desc: '50% chance to lower your ATK by 1 until the fight ends.', tint: 0x6ad8ff },
  // Gemerl lost op in het licht, verschijnt vlak naast je en ontploft
  gemerlWarp:   { id: 'gemerlWarp', name: 'Warp Blast', power: 65, accuracy: 88, priority: 0, anim: 'warp', desc: '' },
  // --- Rouge (rival)
  beautyShock:  { id: 'beautyShock', name: 'Beauty Shock', power: 45, accuracy: 100, priority: 0, anim: 'fly', cost: 1, targetStages: { spd: -1 }, desc: 'Dives in with a sonic wave. Lowers the foe\'s SPD by 1.' },
  secretKick:   { id: 'secretKick', name: 'Secret Kick', power: 65, accuracy: 100, priority: 0, anim: 'punch', cost: 2, desc: 'Darts in for a hard kick.' },
  // --- status-moves voor de ritmes van badniks
  harden:     { id: 'harden', name: 'Harden', power: 0, accuracy: 100, priority: 0, anim: 'charge', selfStages: { def: 2 }, desc: 'Raises its DEF by 2.' },
  revUp:      { id: 'revUp', name: 'Rev Up', power: 0, accuracy: 100, priority: 0, anim: 'charge', selfStages: { atk: 1, spd: 1 }, desc: 'Raises its ATK and SPD by 1.' },
  // --- extra badniks (dec 2026)
  spikeThrust:{ id: 'spikeThrust', name: 'Spike Thrust', power: 36, accuracy: 95, priority: 0, anim: 'tackle', desc: '' },
  laserShot:  { id: 'laserShot', name: 'Laser Shot', power: 36, accuracy: 95, priority: 0, anim: 'shoot', desc: '', tint: 0xff60ff },
  clawPinch:  { id: 'clawPinch', name: 'Claw Pinch', power: 38, accuracy: 92, priority: 0, anim: 'lash', desc: '' },
  rollOut:    { id: 'rollOut', name: 'Roll Out', power: 36, accuracy: 95, priority: 0, anim: 'tackle', desc: '' },
  fireShot:   { id: 'fireShot', name: 'Fire Shot', power: 38, accuracy: 92, priority: 0, anim: 'shoot', desc: '', tint: 0xff8a3a },
  cannonShot: { id: 'cannonShot', name: 'Cannon Shot', power: 40, accuracy: 90, priority: 0, anim: 'shoot', desc: '', tint: 0xffd080 },
  zapShot:    { id: 'zapShot', tag: 'SPD DOWN', name: 'Zap', power: 32, accuracy: 95, priority: 0, anim: 'shoot', targetStages: { spd: -1 }, targetChance: 0.5, desc: '50% chance to lower your SPD by 1 until the fight ends.', tint: 0x9ad8ff },
  bellToll:   { id: 'bellToll', tag: 'DEF DOWN', name: 'Bell Toll', power: 32, accuracy: 95, priority: 0, anim: 'shoot', targetStages: { def: -1 }, targetChance: 0.5, desc: '50% chance to lower your DEF by 1 until the fight ends.', tint: 0xffe070 },
  tailSting:  { id: 'tailSting', tag: 'POISON', name: 'Tail Sting', power: 30, accuracy: 95, priority: 0, anim: 'lash', poison: 3, desc: 'Poisons: 1/16 HP per turn for 3 turns.' },
  diveBomb:   { id: 'diveBomb', name: 'Dive Bomb', power: 38, accuracy: 92, priority: 0, anim: 'tackle', desc: '' },
  bunnyHop:   { id: 'bunnyHop', tag: 'FIRST STRIKE', name: 'Bunny Hop', power: 32, accuracy: 95, priority: 1, anim: 'tackle', desc: 'Always goes first.' },
};

export interface Stats { hp: number; atk: number; def: number; spd: number; }

export interface FighterDef {
  id: string;
  name: string;
  /** korte naam voor de HP-box als de echte naam niet naast het type en level past */
  boxName?: string;
  /** Texture-atlas en animatie-prefix, bijv. atlas 'badniks' + prefix 'frog' -> anim 'frog_idle'. */
  atlas: string;
  animPrefix: string;
  base: Stats;    // stats op level 1
  growth: Stats;  // erbij per level
  moves: string[];
  expYield: number;
  scale: number;
  /** true = sprite kijkt op de sheet naar rechts (moet dus geflipt worden aan vijandkant). */
  facesRight?: boolean;
  /** vliegers zweven iets boven hun platform */
  hover?: number;
  type: FighterType;
  /** ultimate-move (alleen speelbare characters) */
  ultimate?: string;
  /** vaste eigenschap van het character (werkt ook als hij een rival is) */
  passive?: PassiveDef;
  /** Boost die Spin Attack hem geeft (standaard de boostGain van de move, 1) */
  spinGain?: number;
  /** vaste eigenschap van een badnik (zie TRAITS) */
  trait?: TraitId;
  /**
   * Vijand: vast ritme van moves (zoals de monsters in Slay the Spire), loopt rond. Een array op een plek = random
   * één daarvan. 'chargeUp' in het ritme = opladen (de "!"), de klap erna doet dubbel. Zonder patroon: random uit `moves`.
   */
  pattern?: Array<string | string[]>;
  /** vaste counter-traits (zie COUNTERS) */
  counters?: CounterId[];
  /** andere moves/passive als hij een vijand is (rival, of Shadow als boss) */
  rivalKit?: Partial<Pick<FighterDef, 'moves' | 'passive' | 'ultimate'>>;
  /** animaties die deze vijand niet heeft, naar een die hij wel heeft (Emerl: idle/run/spin/punch/special) */
  animMap?: Record<string, string>;
}

export const FIGHTERS: Record<string, FighterDef> = {
  // ------------------------------------------------------------- team
  sonic: {
    type: 'speed', ultimate: 'lightSpeed', passive: PASSIVES.speedster,
    id: 'sonic', name: 'Sonic', atlas: 'sonic', animPrefix: 'sonic', scale: 2,
    // HP en SPD omgedraaid: Sonic is veruit de snelste, ook als basis-stat
    base: { hp: 21, atk: 12, def: 7, spd: 21 },
    growth: { hp: 2.7, atk: 2.0, def: 1.2, spd: 2.8 },
    moves: ['spinAttack', 'homingAttack', 'spinDash'],
    expYield: 20, // alleen als rival
  },
  tails: {
    type: 'fly', ultimate: 'thunderShoot', passive: PASSIVES.sabotage,
    id: 'tails', name: 'Tails', atlas: 'tails', animPrefix: 'tails', scale: 2,
    base: { hp: 26, atk: 10, def: 8, spd: 16 },
    growth: { hp: 3.4, atk: 1.8, def: 1.3, spd: 1.9 },
    moves: ['spinAttack', 'copterDive', 'glovePunch'],
    // als rival een eigen set: een vijand heeft geen bank om naar te wisselen, Sabotage lukt maar de helft van de tijd,
    // en zijn ultimate komt als hij onder de helft zakt (Overcharge, zie RIVAL_TRAITS)
    rivalKit: { moves: ['spinAttack', 'copterDiveClassic', 'glovePunchClassic'], passive: { ...PASSIVES.sabotage, chance: RIVAL_SABOTAGE_CHANCE, desc: 'Every hit he lands has a 50% chance to lower a random stat by 1: ATK, DEF or SPD.' }, ultimate: 'thunderShootClassic' },
    expYield: 20, // alleen als rival
  },
  knuckles: {
    type: 'power', ultimate: 'maximumHeat', passive: PASSIVES.guardian,
    id: 'knuckles', name: 'Knuckles', atlas: 'knuckles', animPrefix: 'knuckles', scale: 2,
    base: { hp: 28, atk: 12, def: 10, spd: 7 },
    growth: { hp: 3.6, atk: 1.9, def: 1.6, spd: 1.1 },
    moves: ['spinAttack', 'guard', 'drillPunch'],
    // als rival houdt hij zijn oude set (anders worden de rival-gevechten weer zwaarder)
    rivalKit: { moves: ['spinAttack', 'glideAttack', 'drillPunchClassic'], passive: PASSIVES.flinch, ultimate: 'maximumHeatClassic' },
    expYield: 20, // alleen als rival
  },
  cream: {
    type: 'fly', ultimate: 'chaoAttack', passive: PASSIVES.chaoCare,
    id: 'cream', name: 'Cream', atlas: 'cream', animPrefix: 'cream', scale: 2,
    base: { hp: 25, atk: 9, def: 8, spd: 15 },
    growth: { hp: 3.3, atk: 1.7, def: 1.2, spd: 1.8 },
    moves: ['spinAttack', 'cheeseAttack', 'chaoCheer'],
    expYield: 20, // alleen als rival
  },
  amy: {
    type: 'power', ultimate: 'tornadoHammer', passive: PASSIVES.luckySwing,
    id: 'amy', name: 'Amy', atlas: 'amy', animPrefix: 'amy', scale: 2,
    // de harde hitter van het team: veel ATK, iets minder HP en SPD
    base: { hp: 25, atk: 15, def: 8, spd: 11 },
    growth: { hp: 3.3, atk: 2.5, def: 1.3, spd: 1.5 },
    moves: ['spinAttack', 'hammerSmash', 'hammerTwirl'],
    expYield: 20, // alleen als rival
  },
  shadow: {
    type: 'speed', ultimate: 'superBarrage', passive: PASSIVES.lifeform, spinGain: 2,
    id: 'shadow', name: 'Shadow', atlas: 'shadow', animPrefix: 'shadow', scale: 2,
    // net iets trager dan Sonic, en harder
    base: { hp: 20, atk: 14, def: 8, spd: 17 },
    growth: { hp: 2.6, atk: 2.2, def: 1.2, spd: 2.2 },
    moves: ['spinAttack', 'chaosBoost', 'chaosControl'],
    // als boss de oude set: een vijand heeft geen Boost, dus Chaos Boost en de schalende ultimate doen niks
    rivalKit: { moves: ['spinAttack', 'chaosSpear', 'chaosControl'], ultimate: 'superBarrageClassic' },
    expYield: 20, // alleen als rival
  },
  // ------------------------------------------------------------- badniks
  beetle:   { type: 'fly', id: 'beetle', name: 'Buzz Beetle', atlas: 'badniks', animPrefix: 'beetle', scale: 1.6, facesRight: true, hover: 26,
    base: { hp: 13, atk: 7, def: 5, spd: 11 }, growth: { hp: 2.4, atk: 1.3, def: 0.9, spd: 1.3 }, moves: ['bodyCheck', 'harden'], pattern: ['bodyCheck', 'bodyCheck', 'harden'], expYield: 8, trait: 'hardShell' },
  sharkjet: { type: 'speed', id: 'sharkjet', name: 'Shark Jet', atlas: 'badniks', animPrefix: 'sharkjet', scale: 1.5, hover: 30,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['sharkRam', 'bodyCheck'], pattern: ['sharkRam', 'bodyCheck'], expYield: 9 },
  octo:     { type: 'power', id: 'octo', name: 'Copter Octo', atlas: 'badniks', animPrefix: 'octo', scale: 1.5, hover: 22,
    base: { hp: 15, atk: 7, def: 6, spd: 7 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.0 }, moves: ['drillRam', 'bodyCheck'], pattern: ['drillRam', 'chargeUp', 'drillRam'], expYield: 9, trait: 'charger' },
  frog:     { type: 'speed', id: 'frog', name: 'Ribbit Bot', atlas: 'badniks', animPrefix: 'frog', scale: 1.8,
    base: { hp: 16, atk: 7, def: 7, spd: 6 }, growth: { hp: 2.8, atk: 1.3, def: 1.1, spd: 0.9 }, moves: ['tongueLash', 'bodyCheck'], pattern: ['bodyCheck', 'tongueLash', 'bodyCheck'], expYield: 9 },
  bee:      { type: 'fly', id: 'bee', name: 'Buzz Cannon', atlas: 'badniks', animPrefix: 'bee', scale: 1.5, hover: 18,
    base: { hp: 13, atk: 8, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.4, def: 0.9, spd: 1.2 }, moves: ['stingShot', 'bodyCheck'], pattern: ['stingShot', 'bodyCheck', 'bodyCheck'], expYield: 9 },
  snowman:  { type: 'power', id: 'snowman', name: 'Snow Bot', atlas: 'badniks', animPrefix: 'snowman', scale: 1.7, facesRight: true,
    base: { hp: 17, atk: 7, def: 6, spd: 5 }, growth: { hp: 2.8, atk: 1.3, def: 1.0, spd: 0.8 }, moves: ['snowball', 'bodyCheck'], pattern: ['snowball', 'bodyCheck', 'snowball'], expYield: 9 },
  pig:      { type: 'power', id: 'pig', name: 'Piggy Bank', atlas: 'badniks', animPrefix: 'pig', scale: 1.8, facesRight: true,
    base: { hp: 19, atk: 8, def: 7, spd: 6 }, growth: { hp: 3.0, atk: 1.4, def: 1.1, spd: 0.8 }, moves: ['bodyCheck'], expYield: 10, trait: 'piggyBank' },
  soldier:  { type: 'speed', id: 'soldier', name: 'Toy Trooper', atlas: 'badniks', animPrefix: 'soldier', scale: 1.7, facesRight: true,
    base: { hp: 15, atk: 9, def: 6, spd: 9 }, growth: { hp: 2.6, atk: 1.5, def: 1.0, spd: 1.2 }, moves: ['trumpetBlast', 'bodyCheck'], pattern: ['trumpetBlast', 'bodyCheck', 'bodyCheck'], expYield: 10 },
  penguin:  { type: 'speed', id: 'penguin', name: 'Top Hat Pengu', atlas: 'badniks', animPrefix: 'penguin', scale: 1.7,
    base: { hp: 16, atk: 8, def: 6, spd: 9 }, growth: { hp: 2.7, atk: 1.4, def: 1.0, spd: 1.2 }, moves: ['bellySlide'], expYield: 10 },
  mine:     { type: 'power', id: 'mine', name: 'Spike Mine', atlas: 'badniks', animPrefix: 'mine', scale: 1.6, hover: 16,
    base: { hp: 14, atk: 9, def: 8, spd: 4 }, growth: { hp: 2.4, atk: 1.5, def: 1.3, spd: 0.7 }, moves: ['spikeBurst', 'harden'], pattern: ['spikeBurst', 'harden'], expYield: 10, trait: 'spikes' },
  // Sonic Advance 1: badniks waar je op moet reageren
  kiki:     { type: 'speed', id: 'kiki', name: 'Kiki', atlas: 'badniks', animPrefix: 'kiki', scale: 1.7,
    base: { hp: 14, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.5, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['bombToss'], expYield: 10, trait: 'bomber' },
  mirror:   { type: 'power', id: 'mirror', name: 'Mirror', atlas: 'badniks', animPrefix: 'mirror', scale: 1.7, hover: 18,
    base: { hp: 15, atk: 7, def: 7, spd: 6 }, growth: { hp: 2.6, atk: 1.3, def: 1.1, spd: 0.9 }, moves: ['prismBeam'], expYield: 10, trait: 'mirror' },
  slot:     { type: 'fly', id: 'slot', name: 'Slot', atlas: 'badniks', animPrefix: 'slot', scale: 1.5, hover: 22,
    base: { hp: 13, atk: 6, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.1, def: 0.9, spd: 1.3 }, moves: ['ringSnatch'], expYield: 10, trait: 'thief' },
  // ---- extra badniks (dec 2026): bijna alle Advance-badniks, zo veel mogelijk in hun eigen zone (zie zones.ts)
  catcopter:  { type: 'fly', id: 'catcopter', name: 'Kitty Copter', atlas: 'badniks', animPrefix: 'catcopter', scale: 1.7, hover: 22,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['spikeThrust', 'revUp'], pattern: ['spikeThrust', 'revUp', 'spikeThrust'], expYield: 8 },
  purplejet:  { type: 'speed', id: 'purplejet', name: 'Raven Jet', atlas: 'badniks', animPrefix: 'purplejet', scale: 1.3, hover: 26,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['laserShot', 'diveBomb'], pattern: ['laserShot', 'laserShot', 'diveBomb'], expYield: 8 },
  leon:       { type: 'speed', id: 'leon', name: 'Leon', atlas: 'badniks', animPrefix: 'leon', scale: 1.2,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['tongueLash', 'bodyCheck'], pattern: ['tongueLash', 'bodyCheck', 'bodyCheck'], expYield: 9, counters: ['quick'] },
  tentou:     { type: 'fly', id: 'tentou', name: 'Tentou', atlas: 'badniks', animPrefix: 'tentou', scale: 2.1, hover: 18,
    base: { hp: 13, atk: 9, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.5, def: 0.9, spd: 1.2 }, moves: ['fireShot', 'revUp'], pattern: ['fireShot', 'revUp', 'fireShot'], expYield: 9 },
  gamigami:   { type: 'power', id: 'gamigami', name: 'Gamigami', atlas: 'badniks', animPrefix: 'gamigami', scale: 1.2,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['clawPinch', 'harden'], pattern: ['clawPinch', 'harden', 'clawPinch'], expYield: 10, trait: 'hardShell' },
  rhinotank:  { type: 'power', id: 'rhinotank', name: 'Rhinotank', atlas: 'badniks', animPrefix: 'rhinotank', scale: 1.3,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['drillRam'], pattern: ['drillRam', 'chargeUp', 'drillRam'], expYield: 10, trait: 'charger' },
  mogu:       { type: 'speed', id: 'mogu', name: 'Mogu', atlas: 'badniks', animPrefix: 'mogu', scale: 1.6,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['bodyCheck', 'harden'], pattern: ['bodyCheck', 'harden', 'bodyCheck'], expYield: 9, counters: ['hardening'] },
  fireball:   { type: 'speed', id: 'fireball', name: 'Fire Wisp', atlas: 'badniks', animPrefix: 'fireball', scale: 1.8, hover: 16,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['fireShot', 'revUp'], pattern: ['fireShot', 'fireShot', 'revUp'], expYield: 9 },
  domecannon: { type: 'power', id: 'domecannon', name: 'Dome Turret', atlas: 'badniks', animPrefix: 'domecannon', scale: 2.2, facesRight: true,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['cannonShot', 'harden'], pattern: ['harden', 'cannonShot', 'cannonShot'], expYield: 10, counters: ['lockOn'] },
  hanabii:    { type: 'power', id: 'hanabii', name: 'Hanabii', atlas: 'badniks', animPrefix: 'hanabii', scale: 1.2,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['fireShot'], expYield: 10, trait: 'bomber' },
  jelly:      { type: 'fly', id: 'jelly', name: 'Lava Jelly', atlas: 'badniks', animPrefix: 'jelly', scale: 1.5, hover: 18,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['zapShot', 'bodyCheck'], pattern: ['zapShot', 'bodyCheck', 'bodyCheck'], expYield: 10 },
  toycar:     { type: 'speed', id: 'toycar', name: 'Toy Racer', atlas: 'badniks', animPrefix: 'toycar', scale: 1.6, facesRight: true,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['rollOut', 'revUp'], pattern: ['rollOut', 'revUp', 'rollOut'], expYield: 10, counters: ['quick'] },
  pierrot:    { type: 'power', id: 'pierrot', name: 'Pierrot', atlas: 'badniks', animPrefix: 'pierrot', scale: 1.2,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['bodyCheck', 'revUp'], pattern: ['bodyCheck', ['bodyCheck', 'revUp']], expYield: 10, counters: ['steady'] },
  bell:       { type: 'fly', id: 'bell', name: 'Bell Bot', atlas: 'badniks', animPrefix: 'bell', scale: 1.4, hover: 20,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['bellToll', 'bodyCheck'], pattern: ['bellToll', 'bodyCheck', 'bodyCheck'], expYield: 10, counters: ['steady'] },
  rabbit:     { type: 'speed', id: 'rabbit', name: 'Bun-Bun', atlas: 'badniks', animPrefix: 'rabbit', scale: 1.2,
    base: { hp: 13, atk: 9, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.5, def: 0.9, spd: 1.2 }, moves: ['bunnyHop', 'revUp'], pattern: ['bunnyHop', 'bunnyHop', 'revUp'], expYield: 10 },
  mole:       { type: 'power', id: 'mole', name: 'Hermit Mole', atlas: 'badniks', animPrefix: 'mole', scale: 1.7,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['bodyCheck', 'harden'], pattern: ['harden', 'bodyCheck', 'bodyCheck'], expYield: 10, trait: 'hardShell' },
  mouse:      { type: 'speed', id: 'mouse', name: 'Robo Rat', atlas: 'badniks', animPrefix: 'mouse', scale: 2.1,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['bodyCheck', 'revUp'], pattern: ['bodyCheck', 'bodyCheck', 'revUp'], expYield: 10 },
  clam:       { type: 'power', id: 'clam', name: 'Clam Cannon', atlas: 'badniks', animPrefix: 'clam', scale: 1.6,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['laserShot', 'harden'], pattern: ['laserShot', 'harden', 'laserShot'], expYield: 10, counters: ['lockOn'], trait: 'hardShell' },
  crane:      { type: 'fly', id: 'crane', name: 'Crane Claw', atlas: 'badniks', animPrefix: 'crane', scale: 1.2, hover: 24,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['clawPinch', 'revUp'], pattern: ['clawPinch', 'clawPinch', 'revUp'], expYield: 10 },
  mantis:     { type: 'speed', id: 'mantis', name: 'Mantis', atlas: 'badniks', animPrefix: 'mantis', scale: 1.3,
    base: { hp: 13, atk: 9, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.5, def: 0.9, spd: 1.2 }, moves: ['clawPinch', 'revUp'], pattern: ['clawPinch', 'revUp', 'clawPinch'], expYield: 11, counters: ['quick'] },
  treetank:   { type: 'power', id: 'treetank', name: 'Pine Tank', atlas: 'badniks', animPrefix: 'treetank', scale: 1.4, facesRight: true,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['cannonShot'], pattern: ['cannonShot', 'chargeUp', 'cannonShot'], expYield: 11, counters: ['hardening'], trait: 'charger' },
  hammerhead: { type: 'speed', id: 'hammerhead', name: 'Hammerhead', atlas: 'badniks', animPrefix: 'hammerhead', scale: 1.2, hover: 18,
    base: { hp: 13, atk: 9, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.5, def: 0.9, spd: 1.2 }, moves: ['drillRam', 'revUp'], pattern: ['drillRam', 'revUp', 'drillRam'], expYield: 11, counters: ['quick'] },
  seal:       { type: 'speed', id: 'seal', name: 'Slider Seal', atlas: 'badniks', animPrefix: 'seal', scale: 1.6,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['bellySlide', 'bodyCheck'], pattern: ['bellySlide', 'bodyCheck', 'bellySlide'], expYield: 11 },
  redwalker:  { type: 'fly', id: 'redwalker', name: 'Dome Diver', atlas: 'badniks', animPrefix: 'redwalker', scale: 1.2, hover: 14,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['bodyCheck', 'harden'], pattern: ['bodyCheck', 'harden', 'bodyCheck'], expYield: 11, counters: ['hardening'] },
  kuraa:      { type: 'fly', id: 'kuraa', name: 'Kuraa', atlas: 'badniks', animPrefix: 'kuraa', scale: 1.2, hover: 18,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['zapShot', 'bodyCheck'], pattern: ['zapShot', 'bodyCheck'], expYield: 11, counters: ['lockOn'] },
  senbon:     { type: 'power', id: 'senbon', name: 'Senbon', atlas: 'badniks', animPrefix: 'senbon', scale: 1.6, hover: 14,
    base: { hp: 15, atk: 7, def: 6, spd: 8 }, growth: { hp: 2.6, atk: 1.3, def: 1.0, spd: 1.1 }, moves: ['spikeBurst', 'harden'], pattern: ['spikeBurst', 'harden'], expYield: 11, trait: 'spikes' },
  seaweed:    { type: 'speed', id: 'seaweed', name: 'Kelp Jet', atlas: 'badniks', animPrefix: 'seaweed', scale: 1.8, hover: 26,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['sharkRam', 'revUp'], pattern: ['sharkRam', 'sharkRam', 'revUp'], expYield: 11 },
  star:       { type: 'fly', id: 'star', name: 'Star Bot', atlas: 'badniks', animPrefix: 'star', scale: 1.2, hover: 22,
    base: { hp: 13, atk: 9, def: 5, spd: 10 }, growth: { hp: 2.4, atk: 1.5, def: 0.9, spd: 1.2 }, moves: ['spikeBurst', 'revUp'], pattern: ['spikeBurst', 'revUp', 'spikeBurst'], expYield: 12, trait: 'spikes' },
  greybat:    { type: 'fly', id: 'greybat', name: 'Stealth Bat', atlas: 'badniks', animPrefix: 'greybat', scale: 1.5, hover: 26,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['diveBomb', 'revUp'], pattern: ['diveBomb', 'diveBomb', 'revUp'], expYield: 12, counters: ['quick'] },
  spikeorb:   { type: 'power', id: 'spikeorb', name: 'Spike Orb', atlas: 'badniks', animPrefix: 'spikeorb', scale: 1.6, hover: 18,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['spikeBurst', 'harden'], pattern: ['spikeBurst', 'harden'], expYield: 12, trait: 'spikes' },
  shellwheel: { type: 'power', id: 'shellwheel', name: 'Roller Shell', atlas: 'badniks', animPrefix: 'shellwheel', scale: 1.5,
    base: { hp: 18, atk: 8, def: 8, spd: 5 }, growth: { hp: 2.9, atk: 1.4, def: 1.2, spd: 0.8 }, moves: ['rollOut', 'harden'], pattern: ['rollOut', 'harden', 'rollOut'], expYield: 12, counters: ['steady'], trait: 'hardShell' },
  mosquito:   { type: 'fly', id: 'mosquito', name: 'Mosqui', atlas: 'badniks', animPrefix: 'mosquito', scale: 2.2, hover: 22,
    base: { hp: 12, atk: 8, def: 5, spd: 13 }, growth: { hp: 2.3, atk: 1.4, def: 0.9, spd: 1.4 }, moves: ['tailSting', 'diveBomb'], pattern: ['tailSting', 'diveBomb', 'diveBomb'], expYield: 12, counters: ['lockOn'] },
  // ------------------------------------------------------------- boss
  // ------------------------------------------------------------- main bosses (wave 20, 40, 60, 80)
  eggman:   { type: 'power', id: 'eggman', name: 'Dr. Eggman', atlas: 'eggman', animPrefix: 'eggman', scale: 2, facesRight: true, hover: 26,
    base: { hp: 40, atk: 10, def: 10, spd: 6 }, growth: { hp: 5.0, atk: 1.7, def: 1.4, spd: 0.9 }, moves: ['eggMissile', 'eggBomb', 'eggLaugh'], expYield: 40, counters: ['enrage'] },
  // de eindbaas (wave 90): 3 fases, elke fase een ander type
  eggrobo:  { type: 'power', id: 'eggrobo', name: 'Super Egg Robo Z', boxName: 'Egg Robo Z', atlas: 'eggrobo', animPrefix: 'eggrobo', scale: 1,
    base: { hp: 60, atk: 11, def: 11, spd: 7 }, growth: { hp: 6.0, atk: 1.8, def: 1.5, spd: 1.0 }, moves: ['roboMissile', 'roboPunch', 'roboBarrage'], expYield: 60 },
  // ------------------------------------------------------------- zone bosses (wave 10 / 30 / 50 / 70), random volgorde
  chaos0:   { type: 'speed', id: 'chaos0', name: 'Chaos 0', atlas: 'chaos0', animPrefix: 'chaos0', scale: 2,
    base: { hp: 32, atk: 11, def: 8, spd: 11 }, growth: { hp: 4.6, atk: 1.9, def: 1.3, spd: 1.4 }, moves: ['stretchChaos', 'chaosShot', 'chaosDolphin'], pattern: ['chaosShot', 'stretchChaos', 'chaosDolphin'], expYield: 25, counters: ['critArmor', 'steady'] },
  gamma:    { type: 'power', id: 'gamma', name: 'Chaos Gamma', atlas: 'gamma', animPrefix: 'gamma', scale: 2,
    base: { hp: 32, atk: 10, def: 10, spd: 5 }, growth: { hp: 4.4, atk: 1.7, def: 1.4, spd: 0.8 }, moves: ['solidKnuckle', 'devastator', 'busterDrill'], pattern: ['solidKnuckle', 'chargeUp', 'devastator', 'busterDrill'], expYield: 25, counters: ['lockOn', 'hardening'], trait: 'charger' },
  gemerl:   { type: 'fly', id: 'gemerl', name: 'Gemerl', atlas: 'gemerl', animPrefix: 'gemerl', scale: 2,
    base: { hp: 30, atk: 10, def: 8, spd: 8 }, growth: { hp: 4.2, atk: 1.7, def: 1.2, spd: 1.2 }, moves: ['gemerlPunch', 'gemerlBlast', 'gemerlWarp'], pattern: ['gemerlPunch', 'gemerlBlast', 'gemerlWarp'], expYield: 25, counters: ['nullField', 'boostJammer'] },
  // Shell Tank: vroeger de zone-boss, nu een gewone (taaie) badnik in Hot Crater
  turtle:   { type: 'power', id: 'turtle', name: 'Shell Tank', atlas: 'badniks', animPrefix: 'turtle', scale: 1.8,
    base: { hp: 20, atk: 8, def: 9, spd: 6 }, growth: { hp: 3.0, atk: 1.4, def: 1.3, spd: 0.9 }, moves: ['shellCannon', 'tankSlam', 'harden'], pattern: ['shellCannon', 'harden', 'tankSlam'], expYield: 12, counters: ['steady'], trait: 'hardShell' },
  // ------------------------------------------------------------- Rouge: alleen als rival (nog niet speelbaar)
  rouge:    { type: 'fly', id: 'rouge', name: 'Rouge', atlas: 'rouge', animPrefix: 'rouge', scale: 2,
    // (dec 2026 sterker gemaakt: ze was veruit de makkelijkste rival)
    base: { hp: 26, atk: 14, def: 9, spd: 17 }, growth: { hp: 3.5, atk: 2.4, def: 1.4, spd: 2.2 }, moves: ['spinAttack', 'beautyShock', 'secretKick'], expYield: 20 },
};

/** Alle speelbare characters (en dus ook mogelijke rivals). */
export const HEROES = ['sonic', 'tails', 'knuckles', 'cream', 'amy', 'shadow'];
/** Deze characters zijn geen rival maar een main boss: verslaan = vrijspelen (zie zones.ts, MAIN_BOSSES). */
export const BOSS_HEROES = ['shadow'];
/** Characters die alleen als rival voorkomen (nog niet speelbaar). */
export const RIVAL_ONLY = ['rouge'];
export const RIVAL_HEROES = [...HEROES.filter(h => !BOSS_HEROES.includes(h)), ...RIVAL_ONLY];
/** Een character als vijand (rival of boss-Shadow): speelbaar of rival-only. */
export const isCharFoe = (id: string) => HEROES.includes(id) || RIVAL_ONLY.includes(id) || id === EMERL;

// ---------------------------------------------------------------- Emerl
/** Emerl (Gizoid): de vaste rival op wave 5 (en later een rematch). Hij kopieert een character uit je team. */
export const EMERL = 'emerl';
/** De animaties die elke Emerl-stijl heeft (zie tools/specs/emerl_*.json); Sonic-stijl ook heavy en dashattack. */
export const EMERL_ANIMS = ['idle', 'run', 'spin', 'punch', 'special', 'hurt', 'ko', 'heavy', 'dashattack'];
/** Hoeveel moves Emerl van je kan leren (Copycat). */
export const EMERL_COPY_MAX = 2;
/** Emerl als kopie van `hero`: diens type, stats en moves (zonder ultimate en passive), in Emerl's eigen sprites. */
export function emerlDef(hero: string): FighterDef {
  const h = FIGHTERS[hero];
  return {
    ...h, id: EMERL, name: 'Emerl', boxName: undefined, atlas: `emerl_${hero}`, animPrefix: `emerl_${hero}`, scale: 2,
    ultimate: undefined, passive: undefined, rivalKit: undefined, spinGain: undefined, expYield: 25,
    animMap: { victory: 'idle', heal: 'idle', charge: 'idle', guard: 'idle', homing: 'spin', twirl: 'spin', fly: 'spin',
      dash: hero === 'sonic' ? 'dashattack' : 'punch', glide: 'punch', hammer: 'special', chao: 'special', spear: 'special',
      chaos: 'special', ultimate: 'special', shoot: 'special' },
  };
}
/** (een standaard-Emerl, zodat FIGHTERS.emerl altijd bestaat; de battle zet hem per gevecht op een kopie) */
FIGHTERS[EMERL] = emerlDef('sonic');
/** Hoeveel Boost een klap steelt: Shark Jet's Drill Ram, en elke klap van Rouge (Boost Bandit). */
export const drainOf = (att: Fighter, move: MoveDef) => move.drainBoost ?? (att.rivalTrait === 'boostBandit' && move.power > 0 ? 1 : 0);

export class Fighter {
  readonly def: FighterDef;
  level: number;
  hp = 0;
  exp = 0;
  /** Stat stages uit rewards (-6..+6). Worden gereset na een zone-boss. */
  stages: Stages = emptyStages();
  /** Tijdelijke stages van de zone. Telt op bij `stages`. */
  field: Stages = emptyStages();
  /** Twinkle Snow (Frostbite): beurten in het veld tot hij bevriest (KO); op de bank warmt hij op. */
  cold = FROST_TURNS;
  /** Music Plant: de noten die hij al had (zonder te wisselen; alle 4 = Encore), deze beurt, en de vorige. */
  notes: Note[] = [];
  note?: Note;
  lastNote?: Note;
  /** deze beurt is zijn noot weggevallen (Harmony) */
  noteOff = false;
  /** de volgende beurt is zijn Encore (een extra beurt, geen noot) */
  encore = false;
  /** Ice Paradise: geen move twee keer achter elkaar */
  slippery = false;
  boost = START_BOOST;
  /** Aantal beurten dat hij nog verdoofd is (Glove Punch, Thunder Shoot). */
  stun = 0;
  /** Aantal aanvallen op hem die nog gegarandeerd missen (Light Speed Attack). */
  evade = 0;
  /** Iron Fists / Guardian (Knuckles): al een keer met 1 HP blijven staan deze zone. */
  sashUsed = false;
  /** Guardian: de vorige move (Guard mag niet twee keer achter elkaar). */
  lastMove = '';
  /** Guard staat aan deze beurt. */
  guarding = false;
  /** Fighting Gloves (Knuckles): na Guard graaft zijn volgende aanval door de DEF van de vijand. */
  clawReady = false;
  /** Maximum Heat: aan het opladen, volgende beurt de duik. */
  windup = '';
  /** Move Chip (reward): Spin Attack heeft +MOVE_CHIP_POWER power. */
  spinChip = false;
  /** Shadow: Chaos Control is gratis (na een KO). */
  chaosFree = false;
  /** Shadow: de ultimate is gratis (hij maakte er een KO mee), en hoe vaak achter elkaar. */
  ultFree = false;
  ultChain = 0;
  /** Super Barrage: hoeveel Boost hij er de laatste keer in stopte (bepaalt de power). */
  ultSpent = 0;
  /** Super Barrage: 100% crit en SUPER_VULNERABLE schade krijgen, tot hij zo vaak geraakt is (hij is dan weer gewone Shadow). */
  superTurns = 0;
  /** Boss-schilden (zoals PokéRogue): de HP-balk is in zoveel stukken verdeeld (0 = geen schilden). */
  segments = 0;
  /** Hard Shell / Shell Up: de volgende klap doet SHELL_FACTOR schade. */
  shell = false;
  /** Charge (Copter Octo, Shell Tank): de volgende aanval doet CHARGE_MULT schade. */
  charged = false;
  /** Bomb Toss: beurten tot de bom ontploft. */
  fuse = 0;
  /** Eindbaas: de fase (1-3). */
  phase = 1;
  /** run-statistieken voor de run summary: schade gedaan, KO's, keren neergegaan */
  runDmg = 0;
  runKos = 0;
  runDowns = 0;
  /** Mirror Shine: glimt deze beurt (schade kaatst terug). */
  shining = false;
  /** Gevlucht (Slot in een duo battle): telt als weg, maar geeft geen EXP of rings. */
  fled = false;
  /** Ring Thief: gestolen rings en beurten tot hij vlucht. */
  stolen = 0;
  thiefTurns = 0;
  /** Was hij al opgeladen toen hij zijn move van deze beurt koos? Alleen dan telt de lading (Shell Up laadt midden in een beurt op). */
  chargeReady = false;
  /** Hoeveel beurten deze vijand al gekozen heeft (voor het oplaad-ritme). */
  foeTurns = 0;
  /** Waar de vijand in zijn ritme (pattern) is. */
  patternStep = 0;
  /** Gif: nog zoveel beurten POISON_FRAC schade. */
  poison = 0;
  /** Bevroren (Snow Bot): nog zoveel beurten SPD FREEZE_SPD en FREEZE_DMG schade (zie FREEZE_TURNS). */
  frozen = 0;
  /** relics (zet de battle): Air Necklace (kansen x1,5) en Air Shoes (crit-kans per SPD-verhoging) */
  chanceMult = 1;
  spdCrit = 0;
  /** Fly Set (3): nog zoveel beurten +10% schade na een heal */
  healBuff = 0;
  /** Fighting Gloves (Knuckles): zoveel DEF kreeg hij deze wave van klappen (gaat er bij de volgende wave weer af) */
  glovesDef = 0;
  /** Rival-eigenschap (alleen als rival), en of zijn eenmalige truc al gebruikt is. */
  rivalTrait?: RivalTraitId;
  rivalUsed = false;

  constructor(id: string, level: number) {
    this.def = FIGHTERS[id];
    this.level = level;
    this.hp = this.maxHp;
    this.shell = this.def.trait === 'hardShell';
    if (this.def.trait === 'bomber') this.fuse = BOMB_FUSE;
    if (this.def.trait === 'thief') this.thiefTurns = THIEF_TURNS;
    this.counters = [...(this.def.counters ?? [])];
  }
  /** counter-traits van deze vijand (rivals krijgen er een bij de start van de wave) */
  counters: CounterId[] = [];
  has(c: CounterId) { return this.counters.includes(c); }
  /** Enrage: al boos geworden dit gevecht */
  enraged = false;
  /** Boost Jammer (+1) en Rhythm Badge (-1): zoveel Boost extra voor moves die Boost kosten (zet de battle) */
  costPlus = 0;
  /** relics (zet de battle voor je team): Crystal Ring, Hammer Gloves, Badnik Battery */
  ultMinus = 0;
  critPlus = 0;
  basicGainPlus = 0;
  /** Power Gloves: Basic Attack +10 power */
  basicPlus = 0;
  get trait(): TraitDef | undefined { return this.def.trait ? TRAITS[this.def.trait] : undefined; }

  get name() { return this.def.name; }
  anim(name: string) {
    // eindbaas: in de laatste fase het kapotte hoofd
    if (name === 'idle' && this.def.id === 'eggrobo' && this.phase >= 3) name = 'broken';
    // Mirror Shine: zolang hij glimt staat hij open (zijn 'attack'-frames)
    if (name === 'idle' && this.shining) name = 'attack';
    // Emerl: alles wat hij niet heeft wordt een van zijn eigen animaties
    const map = this.def.animMap;
    if (map) name = map[name] ?? (EMERL_ANIMS.includes(name) ? name : 'punch');
    return `${this.def.animPrefix}_${name}`;
  }
  /** Vijanden worden per zone sterker (HP, ATK, DEF; niet SPD), zie enemyScaling in zones.ts. */
  statMult = 1;
  stat(k: keyof Stats) {
    const v = this.def.base[k] + this.def.growth[k] * (this.level - 1);
    return Math.floor(k === 'spd' ? v * this.spdMult : v * this.statMult * (k === 'atk' ? this.atkMult : 1));
  }
  /** Badniks: extra ATK (zie foeMods in zones.ts). */
  atkMult = 1;
  /** Badniks: extra SPD (zie foeMods in zones.ts). */
  spdMult = 1;
  /** Boss-versie van een character (Shadow): meer HP. */
  hpMult = 1;
  get maxHp() { return Math.floor(this.stat('hp') * this.hpMult); }
  /** Totale stage (rewards + zone), begrensd op -6..+6. */
  stage(k: StageKey) {
    const field = this.field[k];
    // bevroren: SPD lager zolang het ijs er zit
    const ice = k === 'spd' && this.frozen > 0 ? FREEZE_SPD : 0;
    return Math.max(-MAX_STAGE, Math.min(MAX_STAGE, this.stages[k] + field + ice));
  }
  get atk() { return Math.floor(this.stat('atk') * stageMultiplier(this.stage('atk'))); }
  get dfn() { return Math.floor(this.stat('def') * stageMultiplier(this.stage('def'))); }
  /** DEF zonder boosts (verlagingen tellen wel): voor Spin Dash. */
  get dfnNoBoost() { return Math.floor(this.stat('def') * stageMultiplier(Math.min(0, this.stage('def')))); }
  get spd() { return Math.floor(this.stat('spd') * stageMultiplier(this.stage('spd'))); }
  /** Normaal het type uit de def; een boss kan tijdelijk een ander type krijgen (zie BOSS_TYPE_NEUTRAL). */
  typeOverride?: FighterType;
  get type() { return this.typeOverride ?? this.def.type; }
  /** Moves die je nu kunt kiezen: de vaste 3, plus de ultimate vanaf ULTIMATE_LEVEL. */
  get moves(): string[] {
    const base = [...this.def.moves, ...this.extraMoves];
    return this.def.ultimate && this.level >= ULTIMATE_LEVEL ? [...base, this.def.ultimate] : base;
  }
  /** Copycat (Emerl): moves die hij tijdens het gevecht van jou leerde */
  extraMoves: string[] = [];
  /** Is deze move nu gratis (Chaos Control na een KO, Super Shadow na een KO met de ultimate)? */
  isFree(m: MoveDef) {
    return (m.id === 'chaosControl' && this.chaosFree) || (m.id === this.def.ultimate && this.ultFree);
  }
  /** Wat de move nu kost (0 als hij gratis is). */
  costOf(m: MoveDef) {
    if (this.isFree(m)) return 0;
    if (m.boostAll) return Math.max(m.boostAll.min, this.boost);
    const c = m.cost ?? 0;
    // Crystal Ring: de ultimate 1 goedkoper
    if (c >= MAX_BOOST) return c - this.ultMinus;
    // Boost Jammer / Rhythm Badge: moves die Boost kosten 1 duurder / goedkoper (niet de basis-Attack en niet de ultimate)
    return c > 0 ? Math.max(0, Math.min(MAX_BOOST, c + this.costPlus)) : c;
  }
  /** Boost die de move oplevert (Shadow's Spin Attack: +2). */
  gainOf(m: MoveDef) { return (m.id === 'spinAttack' && this.def.spinGain ? this.def.spinGain : m.boostGain ?? 0) + (m.id === 'spinAttack' ? this.basicGainPlus : 0); }
  canUse(m: MoveDef) { return this.costOf(m) <= this.boost && !(m.guard && this.lastMove === m.id) && !this.slipped(m); }
  /**
   * Ice Paradise: dezelfde move als vorige beurt glijdt weg. De gratis basis-Attack mag wel als er niks anders te
   * betalen is (anders zit je vast).
   */
  slipped(m: MoveDef) {
    if (!this.slippery || this.lastMove !== m.id) return false;
    if ((m.cost ?? 0) > 0) return true;
    return this.moves.some(id => id !== m.id && MOVES[id] && this.costOf(MOVES[id]) <= this.boost && !(MOVES[id].guard && this.lastMove === id));
  }
  /** hoeveel Boost deze move nu echt kost (gratis = 0) */
  paysFor(m: MoveDef) { return Math.min(this.costOf(m), this.boost); }
  spendBoost(m: MoveDef) {
    const cost = this.costOf(m);
    if (m.boostAll) this.ultSpent = Math.min(cost, this.boost);
    // Inhibitor Rings: uitgegeven Boost telt, en bij een gratis move de Boost die hij had moeten kosten
    this.boostMoved += this.isFree(m) ? m.cost ?? 0 : Math.min(cost, this.boost);
    // een gratis move is daarna weer gewoon te betalen
    if (this.isFree(m)) { if (m.id === 'chaosControl') this.chaosFree = false; else this.ultFree = false; }
    this.boost = Math.max(0, this.boost - cost);
    this.gainBoost(this.gainOf(m));
  }
  /** Heeft hij een status of een verlaagde stat (die blijven tot een Cure Ring of de zone-boss)? */
  get ailing() { return this.stun > 0 || this.poison > 0 || this.frozen > 0 || Object.values(this.stages).some(v => v < 0); }
  /** Cure Ring / zone-boss verslagen: statussen en verlaagde stats weg (verhogingen blijven). */
  cleanse() {
    this.stun = 0; this.poison = 0; this.frozen = 0;
    for (const k of Object.keys(this.stages) as StageKey[]) this.stages[k] = Math.max(0, this.stages[k]);
  }
  gainBoost(n: number) {
    const before = this.boost;
    this.boost = Math.min(MAX_BOOST, this.boost + n);
    this.boostMoved += this.boost - before;
  }
  /** Boost die hij deze zone kreeg, uitgaf of gratis gebruikte (Inhibitor Rings van Shadow) */
  boostMoved = 0;
  /** Boost Bandit (rival-Rouge): gestolen Boost die ze bewaart */
  loot = 0;
  /** Verhoogt/verlaagt een stage. Geeft het bericht terug (of dat hij al op max/min zit). */
  raise(k: StageKey, by = 1): string {
    // Fired Up (Knuckles): stat-verhogingen tellen dubbel
    if (by > 0 && this.def.passive?.id === 'flinch') by *= 2;
    const before = this.stages[k];
    this.stages[k] = Math.max(-MAX_STAGE, Math.min(MAX_STAGE, before + by));
    if (this.stages[k] === before) return `${this.name}'s ${STAGE_NAMES[k]} won't go any ${by > 0 ? 'higher' : 'lower'}!`;
    return `${this.name}'s ${STAGE_NAMES[k]} ${by > 0 ? 'rose' : 'fell'}${Math.abs(by) > 1 ? ' sharply' : ''}!`;
  }
  get fainted() { return this.hp <= 0; }
  get expToNext() { return 6 + this.level * 5; }

  /** Geeft het aantal level-ups terug. Op de level cap vervalt de EXP (net als in PokeRogue). */
  gainExp(amount: number, cap = Infinity): number {
    let ups = 0;
    // op de cap: de EXP vervalt en de balk staat leeg
    if (this.level >= cap) { this.exp = 0; return 0; }
    this.exp += amount;
    while (this.exp >= this.expToNext) {
      if (this.level >= cap) { this.exp = 0; break; }
      this.exp -= this.expToNext;
      const before = this.maxHp;
      this.level++;
      this.hp += this.maxHp - before; // nieuwe max-HP komt er ook als HP bij
      ups++;
    }
    if (this.level >= cap) this.exp = 0;
    return ups;
  }
}

/**
 * Spin Dash-power op basis van snelheid, net als Electro Ball in Pokémon (r = jouw SPD / hun SPD),
 * een stap hoger omdat de move 3 Boost kost.
 */
export const SPEED_POWER: Array<[number, number]> = [[4, 150], [3, 120], [2, 90], [1, 70], [0, 50]];
export function speedPower(userSpd: number, targetSpd: number, table = SPEED_POWER) {
  const r = userSpd / Math.max(1, targetSpd);
  return table.find(([min]) => r >= min)![1];
}
/** Maximum Heat: +25 power per stat stage, of die nu omhoog of omlaag staat (max 300). */
export const STAGES_POWER_STEP = 25;
export const STAGES_POWER_MAX = 300;
export function stagesPower(base: number, user: Fighter) {
  const total = (['atk', 'def', 'spd', 'acc'] as StageKey[]).reduce((n, k) => n + Math.abs(user.stage(k)), 0);
  return Math.min(STAGES_POWER_MAX, base + STAGES_POWER_STEP * total);
}
/** De echte power van een move tegen dit doelwit. */
export const MOVE_CHIP_POWER = 30;
export function movePower(m: MoveDef, user: Fighter, target?: Fighter) {
  if (m.scaling === 'speed' && target) return speedPower(user.spd, target.spd, m.speedTable);
  if (m.scaling === 'stages') return stagesPower(m.power, user);
  if (m.scaling === 'atk') return Math.min(STAGES_POWER_MAX, m.power + STAGES_POWER_STEP * Math.max(0, user.stage('atk')));
  if (m.id === 'spinAttack') return m.power + (user.spinChip ? MOVE_CHIP_POWER : 0) + user.basicPlus;
  // Super Barrage: 50 + 25 per betaalde Boost
  if (m.boostAll) return m.boostAll.base + m.boostAll.per * (user.ultSpent || Math.max(m.boostAll.min, Math.min(MAX_BOOST, user.boost)));
  // Copter Dive: dubbel tegen een gedebuffde vijand; Thunder Shoot: dubbel onder de helft
  if (m.debuffDouble && target && isDebuffed(target)) return m.power * 2;
  if (m.thunder && target && target.hp < target.maxHp * THUNDER_SPLIT) return m.power * 2;
  return m.power;
}

export interface HitResult { damage: number; crit: boolean; missed: boolean; effect: number; }

/** Pokémon-achtige damage-formule, versimpeld. */
export function calcHit(attacker: Fighter, target: Fighter, move: MoveDef, rng: () => number = Math.random, bonusCrit = 0, dmgMult = 1): HitResult {
  let effect = typeMultiplier(attacker.type, target.type);
  if (move.fixedFrac) return { damage: Math.max(1, Math.ceil(target.maxHp * move.fixedFrac)), crit: false, missed: false, effect: 1 };
  // ultimates (hele Boost-meter) raken altijd, ook met een ACC-verlaging; andere moves niet
  const ultimate = (move.cost ?? 0) >= MAX_BOOST;
  const accuracy = move.accuracy * stageMultiplier(attacker.stage('acc'));
  if (!ultimate && !attacker.has('lockOn') && rng() * 100 >= accuracy) return { damage: 0, crit: false, missed: true, effect };
  const chance = Math.min(1, critChance(attacker) + bonusCrit);
  // Crit Armor: nooit een crit (ook niet met moves die altijd critten)
  const crit = (rng() < chance || !!move.alwaysCrit) && !target.has('critArmor');
  // een crit negeert een type-nadeel (zoals in Dokkan): nooit "not very effective"
  if (crit && effect < 1) effect = 1;
  // Tornado Hammer: crit-kans al op 100%? Dan dubbele power
  const power = movePower(move, attacker, target) * (move.critDouble && chance >= 1 ? 2 : 1);
  // Spin Dash: negeert de DEF-boosts van het doelwit (DEF-verlagingen tellen wel)
  const dfn = (move.ignoreDefBoost ? target.dfnNoBoost : target.dfn) * (1 - (move.defPierce ?? 0));
  const base = (((2 * attacker.level) / 5 + 2) * power * (attacker.atk / Math.max(1, dfn))) / 50 + 2;
  const roll = 0.85 + rng() * 0.15;
  // Weak Spot (Tails): verdoofde vijanden krijgen extra schade
  // Super Shadow: het doelwit krijgt meer schade
  const exposed = target.superTurns > 0 ? SUPER_VULNERABLE : 1;
  // bevroren: doet minder schade
  const ice = attacker.frozen > 0 ? FREEZE_DMG : 1;
  const dmg = base * roll * effect * speedBonus(attacker, target) * exposed * ice * dmgMult * (crit ? critMult(attacker) : 1);
  return { damage: Math.max(1, Math.floor(dmg)), crit, missed: false, effect };
}

// Rewards staan in rewards.ts.

/**
 * Boss-schilden, zoals in PokéRogue: de HP-balk is verdeeld in `segments` stukken. Een klap die over een grens
 * gaat, stopt precies op die grens: zo breek je één schild per klap. Alleen een hele harde klap breekt er meer:
 * wat er over is moet minstens 2x een stuk zijn voor het tweede schild, 4x voor het derde, enzovoort.
 * Geeft de echte schade terug en hoeveel schilden er braken.
 */
export function shieldCap(target: Fighter, damage: number): { damage: number; broken: number } {
  const n = target.segments;
  if (n < 2 || damage <= 0) return { damage, broken: 0 };
  const size = target.maxHp / n;
  const thr = (k: number) => Math.round(size * k);
  // eerstvolgende grens onder de huidige HP
  let k0 = 0;
  for (let k = n - 1; k >= 1; k--) if (thr(k) < target.hp) { k0 = k; break; }
  if (k0 === 0 || target.hp - damage > thr(k0)) return { damage, broken: 0 };
  const extra = damage - (target.hp - thr(k0));
  let bypass = 0;
  while (bypass < k0 && extra >= Math.round(size * 2 ** (bypass + 1))) bypass++;
  const landAt = bypass >= k0 ? 0 : thr(k0 - bypass);
  return { damage: Math.min(damage, target.hp - landAt), broken: bypass + 1 };
}

// ---------------------------------------------------------------- badnik-regels (BattleScene én sim gebruiken deze)
/** Vijand kiest zijn move met het ritme van zijn eigenschap: Charge laadt op beurt 2, 5, 8 ... op; Shell Up slaat na het opladen met Tank Slam. */
/**
 * Volgende move uit het ritme van een vijand (undefined = hij heeft geen ritme).
 * Opladen slaat hij over als hij al opgeladen is (dan eerst de klap).
 */
export function patternMove(e: Fighter, rng: () => number = Math.random): MoveDef | undefined {
  const p = e.def.pattern;
  if (!p?.length) return undefined;
  for (let tries = 0; tries < p.length; tries++) {
    const step = p[e.patternStep % p.length];
    e.patternStep++;
    const id = Array.isArray(step) ? step[Math.floor(rng() * step.length)] : step;
    const m = MOVES[id];
    if (m.charge && e.charged) continue;
    // status-move die niks meer doet (DEF al op +6): door naar de volgende
    if (m.power === 0 && m.selfStages && Object.entries(m.selfStages).every(([k, v]) => (v ?? 0) <= 0 || e.stages[k as StageKey] >= MAX_STAGE)) continue;
    return m;
  }
  return MOVES[e.def.moves[0]];
}

/**
 * Rival-AI (characters als vijand): gaat voor de KO als dat kan, zet eerst zijn stat-moves in,
 * heelt als hij laag staat, en kiest verder vaker zijn sterkste move dan een zwakke.
 */
/**
 * Kan een van zijn aanvallen je nu KO slaan? Dan die (de sterkste die het haalt). Voor rivals en zone bosses:
 * die breken hun ritme om het af te maken. (Opladen telt mee: na Charge Up doet alles dubbel.)
 */
export function koMove(e: Fighter, target: Fighter, rng: () => number = Math.random, chance = 0.85): MoveDef | undefined {
  const mult = e.charged ? chargeMult(e) : 1;
  const dmg = (m: MoveDef) => (m.power > 0 ? calcHit(e, target, { ...m, accuracy: 100 }, () => 0.5).damage * (m.multiHit ? 3 : 1) * mult : 0);
  const ko = e.def.moves.map(m => MOVES[m]).filter(m => dmg(m) >= target.hp).sort((a, b) => dmg(a) - dmg(b))[0];
  return ko && rng() < chance ? ko : undefined;
}

export function rivalMove(e: Fighter, target: Fighter, rng: () => number = Math.random): MoveDef {
  const moves = [...e.def.moves, ...e.extraMoves].map(m => MOVES[m]).filter(m => !m.windup || !e.def.ultimate);
  // verwachte schade (Knuckle Punch raakt gemiddeld ~3 keer)
  const dmg = (m: MoveDef) => (m.power > 0 ? calcHit(e, target, { ...m, accuracy: 100 }, () => 0.5).damage * (m.multiHit ? 3 : 1) : 0);
  const attacks = moves.filter(m => m.power > 0 || m.scaling).sort((a, b) => dmg(b) - dmg(a));
  const heal = moves.find(m => m.heal);
  if (heal && e.hp < e.maxHp * 0.4 && rng() < 0.7) return heal;
  const ko = koMove(e, target, rng);
  if (ko) return ko;
  // opgeladen (Boost Bandit): dan de hardste klap
  if (e.charged && attacks.length) return attacks[0];
  // stat-moves (Glide Attack, Piko Hammer, Beauty Shock) vroeg in het gevecht, zolang ze nog iets doen
  const setup = attacks.find(m => e.foeTurns <= 3 && (
    Object.entries(m.selfStages ?? {}).some(([k, v]) => (v ?? 0) > 0 && e.stages[k as StageKey] < 2) ||
    Object.entries(m.targetStages ?? {}).some(([k, v]) => (v ?? 0) < 0 && target.stages[k as StageKey] > -1)));
  if (setup && rng() < 0.6) return setup;
  const r = rng();
  return attacks[r < 0.6 ? 0 : r < 0.85 ? Math.min(1, attacks.length - 1) : Math.floor(rng() * attacks.length)] ?? moves[0];
}

export function traitMove(e: Fighter, normal: () => MoveDef): MoveDef {
  e.foeTurns++;
  if (e.def.id === 'eggrobo') return finalBossMove(e);
  if (e.def.trait === 'bomber' && e.fuse <= 0) { e.fuse = BOMB_FUSE; return MOVES.bombBlast; }
  if (e.def.trait === 'shellUp' && e.charged) return MOVES.tankSlam;
  // (met een eigen ritme zit het opladen al in het patroon)
  if (e.def.trait === 'charger' && !e.def.pattern && !e.charged && e.foeTurns % CHARGE_EVERY === 2) return MOVES.chargeUp;
  return normal();
}
/** Hard Shell / Shell Up: de klap gaat voor de helft door de schelp, en de schelp is weer weg. */
export function shellHit(target: Fighter, damage: number): { damage: number; cracked: boolean } {
  if (!target.shell || damage <= 0) return { damage, cracked: false };
  target.shell = false;
  return { damage: Math.max(1, Math.ceil(damage * SHELL_FACTOR)), cracked: true };
}
/** Spikes (Spike Mine): wie hem raakt krijgt een deel van de schade terug, maar gaat er nooit KO van. */
export function spikeRecoil(target: Fighter, attacker: Fighter, dealt: number) {
  if (target.def.trait !== 'spikes' || dealt <= 0 || attacker.fainted) return 0;
  return Math.max(0, Math.min(attacker.hp - 1, Math.max(1, Math.floor(dealt * SPIKE_RECOIL))));
}
export function poisonDamage(f: Fighter) { return Math.max(1, Math.floor(f.maxHp * POISON_FRAC)); }

// ---------------------------------------------------------------- rivals
/** Rivals zijn de uitdaging naast de bosses: 2 schilden en elk een eigen truc. */
export const RIVAL_SHIELDS = 2;
export type RivalTraitId = 'headStart' | 'overcharge' | 'ironWill' | 'chaoRevival' | 'warmedUp' | 'boostBandit' | 'copycat';
export interface RivalTraitDef { id: RivalTraitId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const RIVAL_TRAITS: Record<string, RivalTraitDef> = {
  sonic:    { id: 'headStart', name: 'Head Start', desc: 'Too fast: gets a free attack on you before the fight starts.', short: 'Free attack before the fight.' },
  tails:    { id: 'overcharge', name: 'Overcharge', desc: 'Once he drops below half HP he charges up. On the next turn he strikes first with Thunder Shoot and stuns you for that turn.', short: 'Below 50% HP: ultimate next turn.' },
  knuckles: { id: 'ironWill', name: 'Iron Will', desc: 'Survives one KO hit with 1 HP, no matter how much HP he had.', short: 'Survives one KO with 1 HP.' },
  cream:    { id: 'chaoRevival', name: 'Chao Revival', desc: 'Revives once with Chao Blessing (50% HP). Your team gets ATK -2 when she does.', short: 'Revives once; your ATK -2.' },
  amy:      { id: 'warmedUp', name: 'Warmed Up', desc: 'Starts the fight with ATK +1.', short: 'Starts with ATK +1.' },
  emerl:    { id: 'copycat', name: 'Copycat', desc: 'Copies your leader, and learns every move you use on it (up to 2).', short: 'Learns the moves you use.' },
  rouge:    { id: 'boostBandit', name: 'Boost Bandit', desc: 'Steals 3 Boost when the fight starts, and every hit has a 50% chance to steal 1 more. With 3 stolen Boost she charges up, and her next attack does 2x damage.', short: 'Steals Boost. At 3: next hit 2x.' },
};
export const RIVAL_REVIVE_HP = 0.5;
export const RIVAL_REVIVE_ATK = -2;
/** Rival klaarzetten (bij de start van de wave): schilden en zijn eigenschap. */
/** Een character als vijand (rival of boss-Shadow) krijgt zijn vijand-set (rivalKit). */
export function applyFoeKit(e: Fighter) {
  if (e.def.rivalKit) (e as { def: FighterDef }).def = { ...e.def, ...e.def.rivalKit, rivalKit: undefined };
}
export function applyRival(e: Fighter) {
  applyFoeKit(e);
  e.segments = Math.max(e.segments, RIVAL_SHIELDS);
  e.rivalTrait = RIVAL_TRAITS[e.def.id]?.id;
  if (e.rivalTrait === 'warmedUp') e.stages.atk = Math.max(e.stages.atk, 1);
  // Iron Will vervangt zijn gewone Iron Fists (anders overleeft hij twee keer)
  if (e.rivalTrait === 'ironWill') e.sashUsed = true;
}
/** Welke rival: liefst een nieuwe (en een die nog op slot zit), en nooit dezelfde twee keer achter elkaar. */
export function rivalOptions(others: string[], met: string[], isLocked: (id: string) => boolean): string[] {
  const last = met[met.length - 1];
  const notLast = others.filter(h => h !== last);
  const pool = notLast.length ? notLast : others;
  const fresh = pool.filter(h => !met.includes(h));
  const locked = fresh.filter(isLocked);
  return locked.length ? locked : fresh.length ? fresh : pool;
}
/**
 * Uit het veld: alle stat stages naar 0. Lucky Swing (Amy) houdt haar ATK, en met Inhibitor Rings (`keepRaises`) houdt
 * Shadow al zijn verhogingen. Wie KO is raakt alles kwijt.
 */
export function stagesAfterSwitch(f: Fighter, keepRaises = false) {
  const out = emptyStages();
  if (f.fainted) return out;
  if (keepRaises) for (const k of Object.keys(out) as StageKey[]) out[k] = Math.max(0, f.stages[k]);
  else if (f.def.passive?.id === 'luckySwing') out.atk = f.stages.atk;
  return out;
}
/** Boost Bandit (rival-Rouge): bij zoveel gestolen Boost laadt ze op (volgende aanval 2x). Geeft terug of ze nu oplaadt. */
export const BANDIT_LOOT = 3;
/** Zoveel steelt ze aan het begin van het gevecht, en de kans dat een klap er nog een steelt. */
export const BANDIT_START = 3;
export const BANDIT_CHANCE = 0.5;
/** Boost van `tgt` afpakken (nooit meer dan hij heeft); telt mee voor Boost Bandit. Geeft terug hoeveel. */
export function stealBoost(att: Fighter, tgt: Fighter, n: number) {
  const got = Math.max(0, Math.min(tgt.boost, n));
  tgt.boost -= got;
  if (att.rivalTrait === 'boostBandit') att.loot += got;
  return got;
}
export function banditCharge(e: Fighter) {
  if (e.rivalTrait !== 'boostBandit' || e.fainted || e.charged || e.loot < BANDIT_LOOT) return false;
  e.loot = 0;
  e.charged = true;
  return true;
}
/** Iron Will (rival-Knuckles): een klap die hem KO zou slaan laat hem één keer op 1 HP staan. */
export function ironWill(target: Fighter) {
  if (target.rivalTrait !== 'ironWill' || target.rivalUsed || target.hp > 0) return false;
  target.rivalUsed = true;
  target.hp = 1;
  return true;
}
/** Chao Revival (rival-Cream): één keer terug met de helft van haar HP. */
export function chaoRevival(target: Fighter) {
  if (target.rivalTrait !== 'chaoRevival' || target.rivalUsed || !target.fainted) return false;
  target.rivalUsed = true;
  target.hp = Math.ceil(target.maxHp * RIVAL_REVIVE_HP);
  return true;
}
