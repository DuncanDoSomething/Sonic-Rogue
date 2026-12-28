import { FROST_TURNS, type Note } from './zoneFx';
import { BOSS_RULES, DICE, FEEDBACK, FISTS, HAND, KNOCK, LEARN, cubeLook, isHigh, learned, onSpikes, ruleDeals, ruleDebuff, ruleTaken, startRule, studyHit, type BossRule, type FistKind, type RuleStep, type Studied } from './bossRules';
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
/** de driehoek */
export type BaseType = 'speed' | 'fly' | 'power';
/** 'chaos' = Silver: hij slaat iedereen neutraal, en iedereen hem (zijn upgrades kunnen een move wel een gewoon type geven) */
export type FighterType = BaseType | 'chaos';
export const FIGHTER_TYPES: BaseType[] = ['speed', 'fly', 'power'];
export const TYPE_BEATS: Record<BaseType, BaseType> = { fly: 'power', power: 'speed', speed: 'fly' };
/** Het type dat van dit type wint (undefined = CHAOS: daar wint niks van). */
export const beaterOf = (t: FighterType) => FIGHTER_TYPES.find(k => TYPE_BEATS[k] === t);
export const TYPE_STRONG = 1.5;   // aanvaller heeft voordeel
export const TYPE_WEAK = 0.67;    // aanvaller heeft nadeel
export function typeMultiplier(att?: FighterType, def?: FighterType) {
  if (!att || !def || att === def || att === 'chaos' || def === 'chaos') return 1;
  return TYPE_BEATS[att] === def ? TYPE_STRONG : TYPE_BEATS[def] === att ? TYPE_WEAK : 1;
}

// ---------------------------------------------------------------- stat stages
/** ATK/DEF/SPD/ACC gaan in stappen van -6 t/m +6, net als in Pokémon. */
export type StageKey = 'atk' | 'def' | 'spd' | 'acc';
export type Stages = Record<StageKey, number>;
export const MAX_STAGE = 6;
/**
 * Bosses (Duncan, 19 dec 2026): hun DEF gaat hooguit naar +2, anders worden sommige veel te taai. ATK en SPD mogen gewoon
 * tot +6 (kwade schilden, hun eigen moves). Zie Fighter.stageCap.
 */
export const BOSS_DEF_MAX = 2;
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
/** Vanaf dit level leert een character zijn ultimate (kost de hele meter). Was 30 (Duncan, 21 dec 2026: 25). */
export const ULTIMATE_LEVEL = 25;

// ---------------------------------------------------------------- party
export const MAX_PARTY = 3;
// (wie KO gaat, blijft KO tot de boss van de zone verslagen is: dan staat hij weer op met volle HP, zie bossRecovery)
/**
 * Exp Share: alleen van Emerl op wave 5, en dan krijgt de bank meteen 50% van de EXP (Duncan, 21 dec 2026; eerst 30% na
 * wave 10 en 50% na wave 20). Verlies je van Emerl, dan is je run voorbij, zoals bij elk ander gevecht.
 */
export const EXP_SHARE = 0.5;
/** EXP Share Up (de reward die de twee EXP Charms verving): de bank krijgt zoveel EXP erbij, en hij komt zo vaak. */
export const SHARE_UP = 0.25;
export const SHARE_UP_MAX = 2;
/** Elke Chaos Emerald geeft het team op de bank zoveel extra EXP (bovenop de Exp. Share). */
export const EMERALD_EXP_BONUS = 0.05;
/** Deel van de EXP voor de bank: Exp. Share, EXP Share Up en de emeralds (nooit meer dan 100%). */
export function benchExpRate(expShare: number, emeralds: number, shareUp = 0) {
  return Math.min(1, expShare + SHARE_UP * shareUp + EMERALD_EXP_BONUS * emeralds);
}

// ---------------------------------------------------------------- passives
export type PassiveId = 'speedster' | 'sabotage' | 'flinch' | 'luckySwing' | 'chaoCare' | 'lifeform' | 'guardian' | 'psychokinesis';
export interface PassiveDef { id: PassiveId; name: string; desc: string; /** kans per klap (Sabotage van rival-Tails); zonder = altijd */ chance?: number; }
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  speedster:  { id: 'speedster', name: 'Sonic Speed', desc: 'SPD +1 after every KO. The faster he is than the enemy, the more damage he deals (up to +50%) and the more attacks he dodges (up to 35%).' },
  sabotage:   { id: 'sabotage', name: 'Sabotage', desc: 'Every hit Tails lands lowers a random stat of the enemy by 1: ATK, DEF or SPD.' },
  flinch:     { id: 'flinch', name: 'Iron Fists', desc: 'His stat raises are doubled. Hits can make the enemy flinch (20%). Once per zone he survives a KO with 1 HP, if he had more than half his HP.' },
  luckySwing: { id: 'luckySwing', name: 'Lucky Swing', desc: 'ATK +1: 39% crit chance. ATK +2: always crits. ATK +4: crits deal 2x damage. ATK +6: 30% chance to attack again. She keeps her ATK raises when she switches out.' },
  chaoCare:   { id: 'chaoCare', name: 'Chao Care', desc: 'When a wave starts, the whole team heals 5% HP if Cream is on the field, or 1-5% if she is on the bench.' },
  guardian:   { id: 'guardian', name: 'Guardian', desc: 'Every hit he lands or takes raises his ATK by 1 for this wave (up to +6). He counterattacks when hit. Once per zone, 50% chance to survive a KO with 1 HP.' },
  lifeform:   { id: 'lifeform', name: 'Ultimate Lifeform', desc: "Chaos Spear: in duo battles, his hits also deal 50% damage to the other enemy. Chaos Control: Frostbite, Winds and Wrong Notes don't affect him. Every KO gives him 1 Boost." },
  psychokinesis: { id: 'psychokinesis', name: 'Psychokinesis', desc: 'Every attack he lands lifts 1 piece of debris (max 6). If he gets hit, 1 piece breaks and the hit deals half damage. His first hit each wave gives him SPD +1 from a {a}Speed{/} enemy, ATK +1 from {x}Power{/}, or +10% crit chance from {o}Fly{/}. He keeps these when he switches out.' },
};
/** Psychokinesis (Silver): zoveel brokstukken kan hij laten zweven, en zoveel schade komt er door een klap heen als er een breekt. */
export const MAX_DEBRIS = 6;
export const DEBRIS_TAKEN = 0.5;
export const usesDebris = (f: Fighter) => f.def.passive?.id === 'psychokinesis';
/** Na een rake aanval: eerst gooien (als de move dat doet), dan tilt hij er weer 1 op, plus wat de move extra geeft. */
export function liftDebris(f: Fighter, m: MoveDef) {
  if (m.throwDebris) { f.debrisThrown = debrisFor(f, m); f.debris -= f.debrisThrown; }
  // (een counter gooit alleen, hij tilt niks op)
  if (!m.counter) f.debris = Math.min(MAX_DEBRIS, f.debris + 1 + (m.lift ?? 0));
}
/** Zoveel brokstukken tellen mee voor deze move (Hold Smash gooit er hooguit 3, en houdt de rest). */
export const debrisFor = (f: Fighter, m: MoveDef) => Math.min(f.debris, m.throwMax ?? MAX_DEBRIS);
/** Het type waarmee een move telt: zijn eigen, of anders dat van de gebruiker. */
export const moveType = (f: Fighter, m: MoveDef): FighterType => m.type ?? f.type;
/** Het type-icoontje bij een move: alleen als die een eigen type kan hebben (Silver). Bij de anderen slaat elke move met hun eigen type. */
export const moveTypeIcon = (f: Pick<Fighter, 'def'> | undefined, m: MoveDef): FighterType | undefined => f?.def.type === 'chaos' && (m.power > 0 || m.type) ? m.type ?? 'chaos' : undefined;
/** Psychokinesis: zoveel crit-kans haalt hij uit een Fly-vijand (Duncan, 21 dec 2026; het was een willekeurige stat). Blijft net zo lang als zijn verhogingen. */
export const PSYCHO_CRIT = 0.1;
/** Psychokinesis: zijn eerste rake aanval van elke wave haalt energie uit de vijand (elke klap was in de sim te sterk). Wat hij krijgt hangt van het type af: SPD, ATK of crit-kans (undefined = niks). */
export function psychoStat(f: Fighter, target: Fighter): 'atk' | 'spd' | 'crit' | undefined {
  const t = target.type;
  if (t === 'fly') return 'crit';
  const k = t === 'speed' ? 'spd' : t === 'power' ? 'atk' : undefined;
  return k && f.stages[k] < MAX_STAGE ? k : undefined;
}

/** Debris Storm: zet het puin om dit doelwit heen (zie stormTick in de battle). */
export function startStorm(by: Fighter, target: Fighter, m: MoveDef) {
  target.storm = m.storm!.turns;
  target.stormPower = m.storm!.power + m.storm!.per * by.debris;
  target.stormBy = by;
  by.debrisThrown = by.debris;
  by.debris = 0;
}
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
  return Object.values(f.stages).some(v => v < 0) || f.frozen > 0 || f.poison > 0 || f.shocked > 0;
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
/** Homing Chain: hooguit zoveel klappen. */
export const CHAIN_MAX = 4;
export function hitCount(m: MoveDef, rng: () => number = Math.random) {
  if (!m.chain) return m.hits ?? multiHitCount(rng);
  let n = 1;
  while (n < CHAIN_MAX && rng() < m.chain) n++;
  return n;
}
/** Gemiddeld aantal klappen (voor de AI en de sim). */
export const meanHits = (m: MoveDef) => !m.multiHit ? 1 : m.chain ? 1 + m.chain + m.chain ** 2 + m.chain ** 3 : m.hits ?? 3.1;
/** Homing Mark: zoveel meer schade voor de volgende aanval van een teamgenoot. */
export const MARK_BONUS = 0.4;
/** Iron Jab (Knuckles): gratis DEF erbij, maar niet hoger dan dit. */
export const IRON_JAB_MAX = 3;
/** Spike Guard (Knuckles): dit deel van de klap komt er wel door. */
export const SPIKE_TAKEN = 0.35;
/** Team Guard (Knuckles): zoveel klappen op het team worden geblokt. */
export const TEAM_GUARD_HITS = 2;
/** Shared Heat (Knuckles): hooguit zoveel ATK gaat naar de volgende teamgenoot. */
export const HEAT_GIFT_MAX = 4;
/** Cheese Missile (Cream): hooguit zoveel power erbij. */
export const HEAL_POWER_MAX = 100;
/** Big Hug (Cream): het schild wordt nooit groter dan dit deel van iemands max-HP. */
export const HUG_SHIELD_MAX = 0.5;
/**
 * Vormen van een transform-ultimate: zoveel beurten altijd crit, `dodge` kans om te ontwijken (in plaats van zijn passive),
 * elke beurt een stat omhoog, en maar één aanval, die elke beurt harder wordt (`powers`: beurt 1, 2 en 3).
 */
export type FormId = 'superSonic' | 'superShadow' | 'espSilver';
export interface FormDef { name: string; turns: number; attack: string; /** elke beurt weer alle brokstukken (ESP Silver) */ debris?: boolean; powers: number[]; dodge: number; /** wat er elke beurt omhoog gaat */ raises: Partial<Record<StageKey, number>>; prefix: string }
/** animaties van een vorm (de rest is 'idle') */
const FORM_ANIMS: Record<string, string> = { run: 'run', spin: 'spin', dashfire: 'spin', hurt: 'hurt', victory: 'pose', charge: 'charge' };
/** power van de aanval per beurt: de laatste is de finisher */
export const FORM_POWERS = [80, 100, 150];
/** welke beurt van zijn vorm dit is (0, 1, 2) */
export const formTurn = (f: Fighter) => f.form ? Math.max(0, Math.min(FORMS[f.form].powers.length - 1, FORMS[f.form].turns - f.formTurns)) : 0;
/** "SPD +2 and ATK +1" */
export const formRaises = (fm: FormDef) => Object.entries(fm.raises).map(([k, v]) => `${k.toUpperCase()} +${v}`).join(' and ');
export const FORMS: Record<FormId, FormDef> = {
  // (Duncan, 19 dec 2026: 70% ontwijken, was 50%; de Speed Set doet er +15% bij, zie setDodge in BattleScene)
  superSonic: { name: 'Super Sonic', turns: 3, attack: 'superDash', powers: FORM_POWERS, dodge: 0.7, raises: { spd: 2, atk: 1 }, prefix: 'sonicss' },
  superShadow: { name: 'Super Shadow', turns: 3, attack: 'chaosNightmare', powers: FORM_POWERS, dodge: 0.7, raises: { atk: 2 }, prefix: 'shadowss' },
  // geen ontwijken, maar elke beurt 6 brokstukken (elke klap op hem is dus de helft), en maar een aanval: Mind Crush
  espSilver: { name: 'ESP Silver', turns: 3, attack: 'mindCrush', debris: true, powers: FORM_POWERS, dodge: 0, raises: { atk: 1 }, prefix: 'silveresp' },
};
/** Copter Drill: hoeveel stappen dit doelwit in totaal verlaagd is (gif en ijs tellen als 1). */
export const PER_DEBUFF_MAX = 160;
export function debuffSteps(f: Fighter) {
  return Object.values(f.stages).reduce((n, v) => n + Math.max(0, -v), 0) + (f.frozen > 0 ? 1 : 0) + (f.poison > 0 ? 1 : 0);
}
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
export type CounterId = 'lockOn' | 'hardening' | 'steady' | 'quick' | 'critArmor' | 'nullField' | 'boostJammer' | 'antiHeal';
export interface CounterDef { id: CounterId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const COUNTERS: Record<CounterId, CounterDef> = {
  lockOn:      { id: 'lockOn', name: 'Lock-On', desc: 'Its attacks never miss and can\'t be dodged.', short: "Can't miss or be dodged." },
  hardening:   { id: 'hardening', name: 'Hardening', desc: 'Its DEF rises by 1 for every 3 hits it takes.', short: 'DEF +1 for every 3 hits.' },
  steady:      { id: 'steady', name: 'Steady', desc: 'It can\'t be stunned or frozen.', short: "Can't be stunned or frozen." },
  quick:       { id: 'quick', name: 'Quick', desc: 'It always goes first.', short: 'Always goes first.' },
  critArmor:   { id: 'critArmor', name: 'Crit Armor', desc: 'Immune to critical hits.', short: "Can't take crits." },
  nullField:   { id: 'nullField', name: 'Null Field', desc: 'Every turn, all raised stats of your fighter drop by 1.', short: 'Your raised stats drop 1 each turn.' },
  boostJammer: { id: 'boostJammer', name: 'Boost Jammer', desc: 'Your moves cost 1 extra Boost (not basic Attacks or ultimates).', short: 'Your moves cost +1 Boost.' },
  antiHeal:    { id: 'antiHeal', name: 'Anti-Heal', desc: "Your team's healing is halved.", short: 'Your healing is halved.' },
};
/** Rivals: de counter-trait die een character uit jouw team afstraft. */
export const COUNTER_FOR_HERO: Record<string, CounterId> = {
  sonic: 'lockOn', tails: 'steady', knuckles: 'hardening', amy: 'critArmor', cream: 'antiHeal', shadow: 'boostJammer',
};
/** Kies de counter-trait voor een rival: tegen een random character uit je team, nooit dezelfde als bij de vorige rival. */
export function rivalCounter(party: string[], last: CounterId | undefined, rng: () => number = Math.random): CounterId | undefined {
  const opts = [...new Set(party.map(h => COUNTER_FOR_HERO[h]).filter(Boolean))];
  const fresh = opts.filter(c => c !== last);
  const pool = fresh.length ? fresh : (Object.keys(COUNTERS) as CounterId[]).filter(c => c !== last);
  return pool[Math.floor(rng() * pool.length)];
}
/** Hardening: na zoveel klappen DEF +1. */
export const HARDEN_HITS = 3;
/** Hij vangt een klap: is dit de derde? Dan gaat zijn DEF omhoog. */
export function hardenHit(f: Fighter): boolean {
  if (!f.has('hardening') || f.fainted || f.stage('def') >= 6 || ++f.hardHits < HARDEN_HITS) return false;
  f.hardHits = 0;
  return true;
}
/** Kan dit doelwit verdoofd of bevroren worden? (Steady niet) */
export const canStun = (f: Fighter) => !f.counters.includes('steady');
/** Kan de Egg Chaser hem in een blok ijs zetten? (Steady niet, en een super form breekt er gewoon doorheen) */
export const canIce = (f: Fighter) => canStun(f) && !f.form;

// ---------------------------------------------------------------- badnik-eigenschappen
/**
 * Elke badnik speelt anders: een vaste eigenschap (trait) per soort. Moves met een bijeffect
 * (gif, bevriezen, Boost stelen) staan bij de moves zelf.
 */
export type TraitId = 'hardShell' | 'charger' | 'spikes' | 'piggyBank' | 'shellUp' | 'bomber' | 'mirror' | 'thief';
export interface TraitDef { id: TraitId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const TRAITS: Record<TraitId, TraitDef> = {
  hardShell: { id: 'hardShell', name: 'Hard Shell', desc: 'The first hit it takes deals half damage.', short: 'The first hit deals half damage.' },
  charger:   { id: 'charger', name: 'Charge', desc: 'Charges up every few turns. Its next attack then deals double damage.', short: 'Charges up, then hits 2x.' },
  spikes:    { id: 'spikes', name: 'Spikes', desc: 'Attackers take 1/8 of the damage they deal (never a KO).', short: 'Attackers take 1/8 damage back.' },
  piggyBank: { id: 'piggyBank', name: 'Piggy Bank', desc: 'Its DEF rises every turn (up to +2). Drops a bag of rings when beaten.', short: 'DEF +1 each turn (max +2). Ring bag.' },
  shellUp:   { id: 'shellUp', name: 'Shell Up', desc: 'When a shield breaks, the next hit deals 50% less damage, and it charges a Tank Slam (1.5x damage).', short: 'Shield breaks: hides, then Tank Slam.' },
  bomber:    { id: 'bomber', name: 'Bomb Toss', desc: "Lights a bomb that explodes after 3 turns for 35% of your fighter's max HP. Guard blocks it.", short: 'Bomb: 35% HP after 3 turns.' },
  mirror:    { id: 'mirror', name: 'Mirror Shine', desc: 'Shines every other turn. While it shines, attackers take half of the damage they deal.', short: 'Every other turn: reflects half.' },
  thief:     { id: 'thief', name: 'Ring Thief', desc: 'Steals rings every turn and escapes after 3 turns. Beat it in time to get them back with a bonus.', short: 'Steals rings, flees after 3 turns.' },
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
// ---------------------------------------------------------------- de eindbaas (Super Egg Robo Z, wave 90; zijn regel is It Learns in bossRules.ts)
/** Zijn eerste type, en wat hij in de volgende fases wordt als er niemand is om van te leren (alleen Silver deed schade). */
export const FINAL_PHASE_TYPES: BaseType[] = ['power', 'speed', 'fly'];
/** Fase hoort bij het aantal gebroken schilden: elke 2 een fase verder (helen zet hem niet terug). */
export function finalPhaseFor(e: Fighter) {
  return Math.min(LEARN.phases, 1 + Math.floor(e.shieldsBroken / LEARN.shields));
}
/** Held `by` deed hem `dmg` schade: dat onthoudt hij voor zijn volgende fase. */
export function learnFrom(target: Fighter, by: Fighter, dmg: number) {
  if (target.rule?.id === 'itLearns' && dmg > 0) studyHit(target.rule, { id: by.def.id, name: by.name, into: beaterOf(by.type) }, dmg);
}
/** Na elke klap: hoeveel schilden nog tot zijn volgende fase (voor INFO). */
export function learnShields(e: Fighter) {
  if (e.rule?.id === 'itLearns') e.rule.left = Math.max(1, Math.min(LEARN.shields, e.phase * LEARN.shields - e.shieldsBroken));
}
/** Het begin van de eindbaas: fase 1, met zijn eigen type, en hij begint met kijken. */
export function startLearning(e: Fighter) {
  e.phase = 1;
  e.typeOverride = FINAL_PHASE_TYPES[0];
  e.rule = startRule('itLearns');
  learnShields(e);
}
/** Zet de nieuwe fase: ATK +1, en het type dat wint van de held die de meeste schade deed. Geeft terug van wie hij leerde (undefined = dezelfde fase). */
export function enterFinalPhase(e: Fighter, phase: number): { from?: Studied } | undefined {
  if (phase <= e.phase) return undefined;
  // ATK +1 per fase (ook als één harde klap er twee overslaat)
  e.raise('atk', phase - e.phase);
  e.phase = phase;
  const from = e.rule?.id === 'itLearns' ? learned(e.rule, phase) : undefined;
  e.typeOverride = from?.into ?? FINAL_PHASE_TYPES[phase - 1];
  learnShields(e);
  return { from };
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
/** Chao Blessing (Cream's ultimate): +50% schade voor het hele team, de volgende 5 beurten. Eén gevallen teamgenoot staat op met 50% HP. */
export const BLESS_BONUS = 0.5;
export const BLESS_TURNS = 5;
export const BLESS_REVIVE = 0.5;
/** Guardian Chao: zoveel beurten overleeft iedereen een KO (de beurt van de ultimate telt niet mee). */
export const GUARDIAN_TURNS = 5;
/** ... en dit deel van de schade krijgt je team dan nog maar. */
export const GUARDIAN_TAKEN = 0.5;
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
  // in een blok ijs ontwijk je niks
  if (target.iced > 0) return 0;
  // Super Sonic / Super Shadow: een vaste kans (70%), zijn passive telt er niet bij op (de Speed Set wel: BattleScene.setDodge)
  if (target.form) return attacker.has('lockOn') ? 0 : FORMS[target.form].dodge;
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
/** Crit-kans die hij er nu bij heeft, zonder de Air Necklace: Air Shoes (+5% per SPD-verhoging), Critical Lens, en wat Silver uit Fly-vijanden haalt. */
const addedCrit = (f: Fighter) => f.spdCrit * Math.max(0, f.stage('spd')) + f.critFlat + f.critUp;
/** Voor het stats-schermpje: zoveel crit-kans heeft hij boven op de basis (Amy's Lucky Swing niet, die heeft zijn eigen tabje). */
export const extraCrit = (f: Fighter) => addedCrit(f) * f.chanceMult;
export function critChance(attacker: Fighter) {
  // Super Shadow: 100% crit zolang hij super is
  if (attacker.superTurns > 0 || attacker.form || attacker.focused) return 1;
  // (Air Necklace: alle kansen x1,5)
  const plus = addedCrit(attacker);
  if (!lucky(attacker)) return Math.min(1, (BASE_CRIT + plus) * attacker.chanceMult);
  const atk = attacker.stage('atk');
  if (atk >= LUCKY_SURE_STAGE) return 1;
  return Math.min(1, (BASE_CRIT + LUCKY_PER_STAGE * Math.max(0, atk) + plus) * attacker.chanceMult);
}
/** Waar Amy nu staat met Lucky Swing (voor het tabje boven haar HP-box), of null als het niks doet. */
export function luckyInfo(f: Fighter) {
  if (!lucky(f)) return null;
  const atk = f.stage('atk');
  if (atk <= 0) return null;
  const next = atk < LUCKY_SURE_STAGE ? { at: LUCKY_SURE_STAGE, what: 'she always crits' }
    : atk < LUCKY_DOUBLE_STAGE ? { at: LUCKY_DOUBLE_STAGE, what: `her crits deal ${LUCKY_MAX_CRIT}x` }
    : atk < LUCKY_EXTRA_STAGE ? { at: LUCKY_EXTRA_STAGE, what: `${Math.round(LUCKY_EXTRA_CHANCE * 100)}% chance to swing again` } : null;
  return { atk, crit: critChance(f), mult: critMult(f), extra: atk >= LUCKY_EXTRA_STAGE ? LUCKY_EXTRA_CHANCE : 0, next };
}
/** Lucky Swing bij ATK +6: kans dat Amy nog een keer aanvalt met dezelfde move (niet met haar ultimate). */
export function luckyExtraChance(attacker: Fighter, move: MoveDef) {
  if (!lucky(attacker) || attacker.stage('atk') < LUCKY_EXTRA_STAGE) return 0;
  if ((move.cost ?? 0) >= MAX_BOOST || (move.power === 0 && !move.scaling)) return 0;
  return LUCKY_EXTRA_CHANCE;
}

/** Lucky Card: wat Amy kan trekken. Een kaart die ze niet kan gebruiken (volle HP, volle Boost, ATK op het max) doet niet mee. */
export type Card = 'atk' | 'heal' | 'boost';
export const CARD_HEAL = 0.1, CARD_BOOST = 2;
export function drawCard(f: Fighter, rng: () => number = Math.random): Card {
  const open = (['atk', 'heal', 'boost'] as Card[]).filter(c => c === 'atk' ? f.stages.atk < MAX_STAGE : c === 'heal' ? f.hp < f.maxHp : f.boost < MAX_BOOST);
  return open[Math.floor(rng() * open.length)] ?? 'atk';
}
/** Cheer Hammer: zoveel ATK past er hooguit in het cadeautje. */
export const CHEER_MAX = 2;
/** All In: dit deel van haar max-HP krijgt Amy terug als ze het doelwit KO slaat. */
export const ALL_IN_HEAL = 0.5;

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
  /** Deze move heeft een eigen type (Silvers upgrades), in plaats van dat van de gebruiker. */
  type?: FighterType;
  /** Silver: zoveel brokstukken extra (naast die ene van zijn passive). */
  lift?: number;
  /** Silver: zoveel power erbij per brokstuk dat hij heeft. */
  perDebris?: number;
  /** Silver: gooit al zijn puin. */
  throwDebris?: boolean;
  /** Hold Smash (met `throwDebris`): gooit er hooguit zoveel, de rest blijft zweven. */
  throwMax?: number;
  /** Storm Front: meteen alle brokstukken (ook als hij mist), en deze beurt breekt er geen een. */
  fillDebris?: boolean;
  /** Debris Storm: zijn puin draait zoveel beurten om het doelwit en raakt het aan het eind van elke beurt (power + per brokstuk). */
  storm?: { turns: number; power: number; per: number };
  /** (intern) deze klap tilt geen puin op: de tweede vijand bij een ultimate in een duo */
  noLift?: boolean;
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
  /** Chao Blessing: zoveel teamgenoten staan weer op (leeg = allemaal). Liggen er meer, dan kies jij. */
  reviveMax?: number;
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
  /** Bounce Attack: dubbele power als de gebruiker sinds zijn vorige beurt een aanval ontweek. */
  dodgeDouble?: boolean;
  /** Homing Chain: multi-hit waarbij elke klap deze kans heeft op nog een (max CHAIN_MAX). */
  chain?: number;
  /** Homing Mark: de volgende aanval van je team (Sonic zelf ook) op dit doelwit doet MARK_BONUS meer. */
  mark?: boolean;
  /** Soort Guard: 'tag' = na het blokken komt een teamgenoot erin met een gratis klap, 'spike' = hij vangt een deel op en slaat veel harder
   *  terug, 'team' = de volgende klappen op het hele team worden geblokt (ook na een wissel), 'catch' = Silver vangt de klap en gooit hem terug. */
  guardKind?: 'tag' | 'spike' | 'team' | 'catch';
  /** Treasure Dig: KO met deze move = dubbele rings van deze wave. */
  treasure?: boolean;
  /** Shared Heat (met `spendAtk`): de ATK-verhogingen gaan naar de volgende teamgenoot die erin komt (max HEAT_GIFT_MAX). */
  shareAtk?: boolean;
  /** Flower Toss: geneest de teamgenoot met de minste HP voor dit deel van zijn max-HP (bank ook). */
  nurse?: number;
  /** Cheese Missile: zoveel power erbij voor elke keer dat Cream iemand genas in deze zone (max HEAL_POWER_MAX). */
  healPower?: number;
  /** Chao Swarm: elke klap heeft deze kans om een willekeurige stat van het doelwit te verlagen. */
  sapChance?: number;
  /** Lullaby: de volgende aanval van het doelwit doet de helft. */
  soothe?: boolean;
  /** Brave Cheer (met `heal`): deze stats omhoog bij wie er genezen wordt. */
  allyStages?: Partial<Record<StageKey, number>>;
  /** Big Hug (met `heal`): wat er te veel genezen wordt, wordt een schild. */
  overheal?: boolean;
  /** Guardian Chao: GUARDIAN_TURNS beurten lang halve schade voor je team, en elke teamgenoot overleeft één KO met 1 HP. */
  guardian?: boolean;
  /** Iron Jab: `selfStages` gaat met deze move niet hoger dan dit. */
  stageCap?: number;
  /** Sonic Wind: alle verhoogde stats van het doelwit weg. */
  blowRaises?: boolean;
  /** Baton Dash (met `pivot`): wie erin komt krijgt alle verhoogde stats van de gebruiker. */
  baton?: boolean;
  /** Spare Battery: een willekeurige teamgenoot (liefst op de bank) krijgt ook zoveel Boost. */
  benchBoost?: number;
  /** Magic Hand (met `pivot`): alle verhoogde stats van het doelwit gaan naar wie erin komt. */
  stealRaises?: boolean;
  /** Lucky Card: trekt een kaart: ATK +1, 10% HP of +2 Boost (zie CARDS). */
  luckyCard?: boolean;
  /** Cheer Hammer: laat een cadeautje achter; de volgende teamgenoot die erin komt krijgt zoveel ATK (samen max CHEER_MAX). */
  cheer?: number;
  /** Hammer Storm: een crit geeft zoveel Boost terug. */
  critRefund?: number;
  /** Team Twirl: geneest het hele team met dit deel van hun max-HP als de move raakt. */
  teamTwirl?: number;
  /** All In: de gebruiker houdt 1 HP over; slaat ze het doelwit KO, dan krijgt ze ALL_IN_HEAL van haar max-HP terug. */
  allIn?: boolean;
  /** Thunder Field: zoveel beurten verliest het doelwit elke beurt een random stat, en kan hij er geen verhogen. */
  shock?: number;
  /** Ultimate die de gebruiker in een andere vorm zet (Super Sonic, zie FORMS). */
  form?: FormId;
  /** De gebruiker krijgt meteen nog een beurt (de vijanden slaan hun volgende beurt over). */
  extraTurn?: boolean;
  /** Een multi-hit met een vast aantal klappen (Twin Tails: 2). */
  hits?: number;
  /** Copter Drill: zoveel power erbij per stap die het doelwit verlaagd is (max PER_DEBUFF_MAX). */
  perDebuff?: number;
  /** Air Lift: wie er bij een `pivot` inkomt krijgt deze stat stages. */
  pivotStages?: Partial<Record<StageKey, number>>;
  /** Kans dat het doelwit schrikt en zijn beurt verliest (als hij nog niet was). */
  flinch?: number;
  /** Chaos Drain: geneest de gebruiker voor dit deel van de schade. */
  leech?: number;
  /** 'atk'-power: zoveel per ATK-verhoging (standaard STAGES_POWER_STEP). */
  atkStep?: number;
  /** Chaos Rampage: zoveel keer schade krijgen zolang hij super is (standaard SUPER_VULNERABLE). */
  superTaken?: number;
  /** Super Barrage: kost alle Boost (minstens `min`); power = base + per x de betaalde Boost. */
  boostAll?: { base: number; per: number; min: number };
  /** Duo battles: raakt beide vijanden (Super Combo, Thunder Shoot). */
  spread?: boolean;
  /** Een team-move (duo battles): vult de team-meter niet. */
  team?: boolean;
  /** Chaos Boost: geeft een random aantal Boost [min, max] in plaats van aan te vallen. */
  boostRange?: [number, number];
  /** Shared Chaos (met `boostRange`): zoveel Boost voor iedereen in je team, ook op de bank. */
  teamBoost?: number;
  /** Chaos Focus (met `boostRange`): de volgende aanval van de gebruiker is zeker een crit. */
  focus?: boolean;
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
  /** Vaste schade: dit deel van de max-HP van het doelwit, DEF en type tellen niet (Kiki's bom). 1 = altijd KO, zie isKo. */
  fixedFrac?: number;
  /** Een stap uit de vaste regel van een Eggman-boss (bossRules.ts). */
  rule?: RuleStep;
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
  /** de gratis Attack (of een alternatief ervoor): telt voor Move Chip en Badnik Battery */
  basic?: boolean;
  /** alternatieve move: speelt de animatie van deze move */
  animOf?: string;
}

export const MOVES: Record<string, MoveDef> = {
  // --- team
  spinAttack:   { id: 'spinAttack', basic: true, info: 'A quick basic attack that builds Boost.', name: 'Attack', power: 40, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, desc: 'A quick basic attack. Free, and builds Boost.' },
  homingAttack: { id: 'homingAttack', info: 'Strikes first and raises SPD by 1. Stronger the faster Sonic is. 50% chance to hit again.', name: 'Homing Attack', power: 50, scaling: 'speed', speedTable: [[4, 80], [3, 70], [2, 60], [1, 50], [0, 40]], accuracy: 100, priority: 1, anim: 'homing', cost: 1, selfStages: { spd: 1 }, extraHit: 0.5, desc: 'Locks on and strikes first. Raises SPD by 1. Hits harder the faster Sonic is (40-80). 50% chance to home in for a second hit.' },
  spinDash:     { id: 'spinDash', info: "Hits harder the faster Sonic is than the enemy. Ignores the enemy's DEF boosts.", name: 'Light Speed Combo', power: 70, scaling: 'speed', accuracy: 100, priority: 0, anim: 'dash', cost: 2, ignoreDefBoost: true, desc: 'A flurry of punches and kicks too fast to see. The faster Sonic is than the enemy, the harder it hits (50-150). Ignores the enemy\'s DEF boosts.' },
  glovePunch:   { id: 'glovePunch', info: '50% chance to stun the enemy for 2 turns (once per fight), then Tails swaps out.', name: 'Glove Punch', power: 70, accuracy: 100, priority: 0, anim: 'punch', cost: 3, stun: [2, 2], stunChance: 0.5, stunOnce: true, pivot: true, desc: 'Lets a boxing glove fly on its chain: 50% chance to stun the enemy for 2 turns (once per fight). Then Tails swaps out for a teammate of your choice.' },
  glovePunchClassic: { id: 'glovePunchClassic', name: 'Glove Punch', power: 70, accuracy: 100, priority: 0, anim: 'punch', cost: 3, stun: [1, 1], stunChance: 0.5, stunOnce: true, desc: 'Pulls a boxing glove out of thin air, swings it on its chain and lets it fly. 50% chance to stun the enemy for 1 turn (once per fight).' },
  glideAttack:  { id: 'glideAttack', name: 'Glide Attack', power: 45, accuracy: 100, priority: 0, anim: 'glide', cost: 1, selfStages: { atk: 1, def: -1 }, desc: 'Glides in fists first. Raises ATK by 1, lowers DEF by 1.' },
  drillPunch:   { id: 'drillPunch', info: 'Strikes first with 2-5 burning punches.', name: 'Knuckle Punch', power: 20, accuracy: 100, priority: 1, anim: 'punch', cost: 3, multiHit: true, desc: 'Rushes in with a flurry of burning punches: hits 2-5 times. Always strikes first.' },
  drillPunchClassic: { id: 'drillPunchClassic', name: 'Knuckle Punch', power: 80, accuracy: 100, priority: 1, anim: 'punch', cost: 3, desc: 'Rushes in and throws a burning Megaton Hook, the strongest fist on Angel Island. Always strikes first.' },
  cheeseAttack: { id: 'cheeseAttack', info: 'Cheese slams into the enemy. Lowers its ATK by 1.', name: 'Chao Attack', power: 45, accuracy: 100, priority: 0, anim: 'chao', cost: 1, targetStages: { atk: -1 }, desc: 'Cream sends Cheese flying into the enemy as a ball of energy. Lowers the enemy\'s ATK by 1.' },
  chaoCheer:    { id: 'chaoCheer', info: 'Heals 30% HP and gives 1 Boost, to Cream or a teammate.', name: 'Chao Cheer', power: 0, accuracy: 100, priority: 0, anim: 'heal', heal: 0.3, allyBoost: 1, ally: true, cost: 2, desc: 'Heals 30% max HP and gives 1 Boost. Use it on Cream or on a teammate.' },
  hammerSmash:  { id: 'hammerSmash', info: 'A big hammer swing. Raises ATK by 1.', name: 'Piko Hammer', power: 60, accuracy: 100, priority: 0, anim: 'hammer', cost: 1, selfStages: { atk: 1 }, desc: 'Swings her Piko Piko Hammer down on the enemy. Raises ATK by 1.' },
  hammerTwirl:  { id: 'hammerTwirl', info: 'Spins with her hammer and heals 25% HP.', name: 'Hammer Twirl', power: 80, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, selfHeal: 0.25, desc: 'Spins around with her hammer out and heals 25% of her max HP.' },
  chaosBoost:   { id: 'chaosBoost', info: 'Gains 3-6 Boost from the Chaos Emeralds.', name: 'Chaos Boost', power: 0, accuracy: 100, priority: 0, anim: 'chaos', boostRange: [3, 6], desc: 'Draws power from the Chaos Emeralds: gains 3-6 Boost. Costs nothing.' },
  chaosSpear:   { id: 'chaosSpear', name: 'Chaos Spear', power: 50, accuracy: 100, priority: 0, anim: 'spear', cost: 2, targetStages: { def: -1 }, info: 'Pierces the enemy and lowers its DEF by 1.', desc: 'Chaos spears hit and pierce the enemy\'s armor: lowers its DEF by 1.' },
  chaosControl: { id: 'chaosControl', info: 'Stops time. Raises ATK and SPD by 1. Costs no Boost after a KO.', name: 'Chaos Control', power: 100, accuracy: 100, priority: 0, anim: 'chaos', cost: 4, resets: 'anyKo', selfStages: { atk: 1, spd: 1 }, desc: 'Stops time and strikes freely. Raises ATK and SPD by 1. Becomes free once after every KO Shadow lands.' },
  copterDive:   { id: 'copterDive', info: 'Strikes first. 2x damage if the enemy has a lowered stat or a debuff.', name: 'Copter Dive', power: 50, accuracy: 100, priority: 1, anim: 'fly', cost: 1, debuffDouble: true, desc: 'Drills down on the enemy and always strikes first. Deals 2x damage if the enemy has a lowered stat or another debuff.' },
  copterDiveClassic: { id: 'copterDiveClassic', name: 'Copter Dive', power: 50, accuracy: 100, priority: 1, anim: 'fly', cost: 1, targetStages: { spd: -1 }, desc: 'Drills down on the enemy and always strikes first. Lowers its SPD by 1.' },
  // --- alternatieve moves (Move Upgrades, zie moveAlts.ts): vervangen een move van dat character; `animOf` = welke animatie ze lenen
  quickStep:    { id: 'quickStep', animOf: 'spinAttack', basic: true, info: 'Always goes first and raises SPD by 1. Builds Boost.', name: 'Quick Step', power: 40, accuracy: 95, priority: 1, anim: 'spin', boostGain: 1, selfStages: { spd: 1 }, desc: 'A quick jab that always goes first. Raises SPD by 1. Free, and builds Boost.' },
  blueTornado:  { id: 'blueTornado', animOf: 'homingAttack', info: "Strikes first. Sonic's SPD +1, the enemy's SPD -1. 50% chance to hit again.", name: 'Blue Tornado', power: 50, scaling: 'speed', speedTable: [[4, 80], [3, 70], [2, 60], [1, 50], [0, 40]], accuracy: 100, priority: 1, anim: 'homing', cost: 1, selfStages: { spd: 1 }, targetStages: { spd: -1 }, extraHit: 0.5, desc: "Spins around the enemy and strikes first. Raises Sonic's SPD by 1 and lowers the enemy's SPD by 1. Hits harder the faster Sonic is (40-80). 50% chance of a second hit." },
  bounceAttack: { id: 'bounceAttack', animOf: 'spinAttack', basic: true, info: '2x damage if Sonic dodged since his last turn. Builds Boost.', name: 'Bounce Attack', power: 50, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, dodgeDouble: true, desc: 'Bounces off the ground and lands on the enemy. Deals 2x damage if Sonic dodged an attack since his last turn. Free, and builds Boost.' },
  homingChain:  { id: 'homingChain', animOf: 'homingAttack', info: 'Strikes first and raises SPD by 1. Every hit has a 60% chance of another one (max 4).', name: 'Homing Chain', power: 50, scaling: 'speed', speedTable: [[4, 80], [3, 70], [2, 60], [1, 50], [0, 40]], accuracy: 100, priority: 1, anim: 'homing', cost: 1, selfStages: { spd: 1 }, multiHit: true, chain: 0.6, desc: 'Keeps homing in and always strikes first. Raises SPD by 1. Hits harder the faster Sonic is (40-80), and every hit has a 60% chance of another one, up to 4 hits.' },
  homingMark:   { id: 'homingMark', animOf: 'homingAttack', info: "Strikes first, SPD +1. 50% chance to hit again. Your team's next attack deals +40% damage.", name: 'Homing Mark', power: 50, scaling: 'speed', speedTable: [[4, 80], [3, 70], [2, 60], [1, 50], [0, 40]], accuracy: 100, priority: 1, anim: 'homing', cost: 1, selfStages: { spd: 1 }, extraHit: 0.5, mark: true, desc: "Strikes first and raises SPD by 1. Hits harder the faster Sonic is (40-80), with a 50% chance of a second hit. Leaves a target on the enemy: your team's next attack on it deals 40% more damage." },
  sonicWind:    { id: 'sonicWind', animOf: 'spinDash', info: "Stronger the faster Sonic is. Removes all of the enemy's stat raises.", name: 'Sonic Wind', power: 70, scaling: 'speed', accuracy: 100, priority: 0, anim: 'dash', cost: 2, ignoreDefBoost: true, blowRaises: true, desc: "Spins up a blast of wind that blows away every raised stat of the enemy. The faster Sonic is than the enemy, the harder it hits (50-150). Ignores the enemy's DEF boosts." },
  batonDash:    { id: 'batonDash', animOf: 'spinDash', info: 'Stronger the faster Sonic is. Then he swaps out and passes on his stat raises.', name: 'Baton Dash', power: 70, scaling: 'speed', accuracy: 100, priority: 0, anim: 'dash', cost: 2, ignoreDefBoost: true, pivot: true, baton: true, desc: "Hits and throws the baton: Sonic swaps out, and the teammate gets all his raised stats. The faster Sonic is than the enemy, the harder it hits (50-150). Ignores the enemy's DEF boosts." },
  superSonic:   { id: 'superSonic', info: 'Super for 3 turns, plus an extra turn. Always crits, 70% dodge, SPD +2 and ATK +1 every turn.', name: 'Super Sonic', power: 0, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, form: 'superSonic', extraTurn: true, desc: 'The power of the Chaos Emeralds! Super Sonic for 3 turns, and an extra turn. Always crits, dodges 70% of all attacks, SPD +2 and ATK +1 every turn. He only has Super Dash: 80, 100, then 150 power.' },
  superDash:    { id: 'superDash', info: 'Always crits, never misses. 80 power, then 100, then 150.', name: 'Super Dash', power: 80, accuracy: 100, priority: 1, anim: 'dash', alwaysCrit: true, sure: true, desc: 'A different attack every turn: 80 power, then 100, and a finisher of 150. Always crits and never misses. Free.' },
  superTempo:   { id: 'superTempo', info: 'Raises SPD by 2 and gives 2 Boost. Sonic gets another turn right away.', name: 'Super Tempo', power: 120, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, boostGain: 2, selfStages: { spd: 2 }, extraTurn: true, desc: 'Dances so fast that time slows down around him. Raises SPD by 2, gives 2 Boost, and Sonic gets another turn right away.' },
  powerGlove:   { id: 'powerGlove', animOf: 'glovePunch', info: 'A strong attack.', name: 'Power Glove', power: 120, accuracy: 100, priority: 0, anim: 'punch', cost: 2, desc: 'A bigger glove with a bigger spring, for a much stronger punch.' },
  thunderCannon: { id: 'thunderCannon', info: 'Deals 2x damage if the enemy is below half HP.', name: 'Thunder Cannon', power: 150, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, thunder: {}, desc: 'His hand cannon at full power fires one giant ball of lightning. Deals 2x damage if the enemy is below half HP.' },
  ironJab:      { id: 'ironJab', animOf: 'spinAttack', basic: true, info: 'Raises DEF by 1, up to +3. Builds Boost.', name: 'Iron Jab', power: 30, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, selfStages: { def: 1 }, stageCap: IRON_JAB_MAX, desc: 'A careful jab from behind his fists. Raises DEF by 1 (up to +3). Free, and builds Boost.' },
  megatonHook:  { id: 'megatonHook', animOf: 'drillPunch', info: "One huge punch. Strikes first and ignores the enemy's DEF boosts.", name: 'Megaton Hook', power: 100, accuracy: 100, priority: 1, anim: 'punch', cost: 3, ignoreDefBoost: true, desc: "The strongest fist on Angel Island: one huge punch that strikes first and ignores the enemy's DEF boosts." },
  heavyHammer:  { id: 'heavyHammer', animOf: 'hammerSmash', info: 'A heavier swing. Raises ATK by 2.', name: 'Heavy Hammer', power: 80, accuracy: 100, priority: 0, anim: 'hammer', cost: 2, selfStages: { atk: 2 }, desc: 'A hammer twice as heavy. Raises ATK by 2.' },
  roseTyphoon:  { id: 'roseTyphoon', info: "Always crits. Deals 2x damage at ATK +2. Lowers every enemy's DEF by 3.", name: 'Rose Typhoon', power: 100, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, critDouble: true, targetStages: { def: -3 }, spread: true, desc: 'A hammer storm. Always crits, deals 2x damage at ATK +2. Lowers the DEF of every enemy it hits by 3.' },
  earWhip:      { id: 'earWhip', animOf: 'spinAttack', basic: true, info: 'A stronger basic attack. Builds Boost.', name: 'Ear Whip', power: 60, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, desc: 'Whips the enemy with her ears, a lot harder than her normal Attack. Free, and builds Boost.' },
  pepRally:     { id: 'pepRally', animOf: 'chaoCheer', info: 'Heals 20% HP and gives 4 Boost, to Cream or a teammate.', name: 'Pep Rally', power: 0, accuracy: 100, priority: 0, anim: 'heal', heal: 0.2, allyBoost: 4, ally: true, cost: 3, desc: 'Heals 20% max HP and gives 4 Boost. Use it on Cream or on a teammate.' },
  chaosUpper:   { id: 'chaosUpper', animOf: 'spinAttack', basic: true, info: 'A stronger basic attack. Builds 2 Boost.', name: 'Chaos Upper', power: 60, accuracy: 95, priority: 0, anim: 'spin', boostGain: 2, desc: 'A hard uppercut. Free, and builds 2 Boost.' },
  chaosLance:   { id: 'chaosLance', animOf: 'chaosSpear', info: "Lowers the enemy's DEF by 2. Costs no Boost after a KO.", name: 'Chaos Spear', power: 100, accuracy: 100, priority: 0, anim: 'spear', cost: 2, resets: 'anyKo', targetStages: { def: -2 }, desc: "Chaos spears pierce the enemy: lowers its DEF by 2. Becomes free once after every KO Shadow lands." },
  // (tweede lichting: ook een paar kleine nieuwe regels, zie hits, perDebuff, pivotStages, flinch, leech, atkStep en superTaken)
  mirageDash:   { id: 'mirageDash', animOf: 'spinDash', info: "The enemy's next attack on Sonic misses.", name: 'Mirage Dash', power: 70, accuracy: 100, priority: 0, anim: 'dash', cost: 2, evade: 1, desc: "Runs so fast that only an afterimage stays behind: the enemy's next attack on Sonic misses." },
  twinTails:    { id: 'twinTails', animOf: 'spinAttack', basic: true, info: 'Hits twice, so Sabotage triggers twice. Builds Boost.', name: 'Twin Tails', power: 18, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, multiHit: true, hits: 2, desc: 'One slap per tail: hits twice. Free, and builds Boost.' },
  copterDrill:  { id: 'copterDrill', animOf: 'copterDive', info: "Strikes first. +20 power for each of the enemy's stat drops (max +160).", name: 'Copter Drill', power: 80, perDebuff: 20, accuracy: 100, priority: 1, anim: 'fly', cost: 1, desc: 'Strikes first and drills into every weak spot: +20 power for every step a stat of the enemy is lowered (max +160).' },
  airLift:      { id: 'airLift', animOf: 'copterDive', info: 'Strikes first. 2x damage to a debuffed enemy. Tails swaps out, and the teammate gets SPD +1.', name: 'Air Lift', power: 50, accuracy: 100, priority: 1, anim: 'fly', cost: 1, debuffDouble: true, pivot: true, pivotStages: { spd: 1 }, desc: 'Strikes first and flies in a teammate: Tails swaps out, and the teammate gets SPD +1. Deals 2x damage if the enemy has a lowered stat or a debuff.' },
  dummyRing:    { id: 'dummyRing', animOf: 'glovePunch', info: 'Always stuns for 1 turn (once per fight).', name: 'Dummy Ring', power: 70, accuracy: 100, priority: 0, anim: 'punch', cost: 2, stun: [1, 1], stunOnce: true, desc: 'A fake ring full of shocks: always stuns the enemy for 1 turn (once per fight).' },
  spareBattery: { id: 'spareBattery', animOf: 'spinAttack', basic: true, info: 'A random teammate also gets 1 Boost. Builds Boost.', name: 'Spare Battery', power: 40, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, benchBoost: 1, desc: 'A quick hit, and a charged battery for a random teammate: +1 Boost for both. Free.' },
  magicHand:    { id: 'magicHand', animOf: 'glovePunch', info: "Steals the enemy's stat raises. Tails swaps out and passes them to the teammate.", name: 'Magic Hand', power: 50, accuracy: 100, priority: 0, anim: 'punch', cost: 3, pivot: true, stealRaises: true, desc: 'A giant hand grabs every raised stat of the enemy. Then Tails swaps out, and the teammate gets them all.' },
  thunderField: { id: 'thunderField', info: "For 4 turns, the enemy's stats drop and can't rise. 2x damage below half HP.", name: 'Thunder Field', power: 80, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, thunder: {}, shock: 4, desc: 'Traps the enemy between lightning poles for 4 turns: it loses a random stat every turn, and it cannot raise any. Deals 2x damage to an enemy below half HP.' },
  oneTwo:       { id: 'oneTwo', animOf: 'spinAttack', basic: true, info: 'Hits twice, so Guardian raises ATK twice. Builds Boost.', name: 'One-Two', power: 18, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, multiHit: true, hits: 2, desc: 'A quick left and right: hits twice, so Guardian raises his ATK twice. Costs no Boost and builds Boost.' },
  heartThrob:   { id: 'heartThrob', animOf: 'spinAttack', basic: true, info: '20% chance the enemy flinches. Builds Boost.', name: 'Heart Throb', power: 45, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, flinch: 0.2, desc: 'A charming tap: 20% chance the enemy flinches. Free, and builds Boost.' },
  luckyCard:    { id: 'luckyCard', animOf: 'spinAttack', basic: true, info: 'Draws a random card: ATK +1, heal 10% HP or gain 2 Boost. Builds Boost.', name: 'Lucky Card', power: 35, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, luckyCard: true, desc: 'Attacks and draws a card from her lucky deck: ATK +1, heals 10% max HP, or +2 Boost. Costs no Boost.' },
  cheerHammer:  { id: 'cheerHammer', animOf: 'hammerSmash', info: "Raises Amy's ATK by 1. The next teammate to switch in also gets ATK +1.", name: 'Cheer Hammer', power: 60, accuracy: 100, priority: 0, anim: 'hammer', cost: 1, selfStages: { atk: 1 }, cheer: 1, desc: 'Raises her ATK by 1 and leaves a gift: the next teammate who comes in this fight gets ATK +1 too (up to +2). In a duo her partner gets it right away.' },
  hammerStorm:  { id: 'hammerStorm', animOf: 'hammerTwirl', info: 'Heals 20% HP. A crit gives 1 Boost back.', name: 'Hammer Storm', power: 120, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, selfHeal: 0.2, critRefund: 1, desc: 'A wild storm of hammer swings. Heals 20% of her max HP, and a crit gives 1 Boost back.' },
  teamTwirl:    { id: 'teamTwirl', animOf: 'hammerTwirl', info: 'Heals the whole team 20% HP.', name: 'Team Twirl', power: 80, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, teamTwirl: 0.2, desc: 'Her hearts fly to everyone: heals the whole team 20% of their max HP.' },
  allIn:        { id: 'allIn', info: 'Always crits, 2x damage at ATK +2. Amy drops to 1 HP, but a KO heals her by 50%.', name: 'All In', power: 180, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, critDouble: true, allIn: true, desc: 'Everything in one swing of a giant hammer. Always crits; doubles once her crits are guaranteed (ATK +2). Leaves Amy at 1 HP, but a KO heals her 50%.' },
  roseBarrage:  { id: 'roseBarrage', animOf: 'hammerSmash', info: 'Hits 3 times, and every hit can crit. The first hit raises ATK by 1.', name: 'Rose Barrage', power: 22, accuracy: 100, priority: 0, anim: 'hammer', cost: 1, multiHit: true, hits: 3, selfStages: { atk: 1 }, desc: 'Three quick swings, and every one of them can crit. The first one raises ATK by 1.' },
  dizzyTwirl:   { id: 'dizzyTwirl', animOf: 'hammerTwirl', info: '50% chance to stun for 1 turn (once per fight). Heals 20% HP.', name: 'Dizzy Twirl', power: 90, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, selfHeal: 0.2, stun: [1, 1], stunChance: 0.5, stunOnce: true, desc: 'Spins until everyone is dizzy: 50% chance to stun the enemy for 1 turn (once per fight). Heals 20% of her max HP.' },
  risingTwirl:  { id: 'risingTwirl', animOf: 'hammerTwirl', info: 'Raises ATK by 1 and heals 10% HP.', name: 'Rising Twirl', power: 80, accuracy: 100, priority: 0, anim: 'twirl', cost: 2, selfStages: { atk: 1 }, selfHeal: 0.1, desc: 'Every spin goes faster: raises ATK by 1 and heals 10% of her max HP.' },
  chaosDrain:   { id: 'chaosDrain', animOf: 'spinAttack', basic: true, info: 'Heals Shadow by 30% of damage dealt. Builds 2 Boost.', name: 'Chaos Drain', power: 40, accuracy: 95, priority: 0, anim: 'spin', boostGain: 2, leech: 0.3, desc: 'Takes energy from the enemy: heals Shadow for 30% of the damage. Free, and builds 2 Boost.' },
  bloodChaos:   { id: 'bloodChaos', animOf: 'chaosBoost', info: 'Fills the Boost meter and raises ATK by 2. Costs 10% of max HP.', name: 'Blood Chaos', power: 0, accuracy: 100, priority: 0, anim: 'chaos', boostRange: [MAX_BOOST, MAX_BOOST], selfStages: { atk: 2 }, recoil: 0.1, desc: 'Burns his own energy: fills his whole Boost meter and raises ATK by 2, but costs 10% of his max HP (never KOs him).' },
  sharedChaos:  { id: 'sharedChaos', animOf: 'chaosBoost', info: 'Gains 3-6 Boost. All teammates gain 2 Boost, even on the bench.', name: 'Shared Chaos', power: 0, accuracy: 100, priority: 0, anim: 'chaos', boostRange: [3, 6], teamBoost: 2, desc: 'Shares the power of the Chaos Emeralds: 3-6 Boost for Shadow and 2 for everyone else on the team, also on the bench. Costs nothing.' },
  chaosFocus:   { id: 'chaosFocus', animOf: 'chaosBoost', info: 'Gains 4-6 Boost, and his next attack always crits.', name: 'Chaos Focus', power: 0, accuracy: 100, priority: 0, anim: 'chaos', boostRange: [4, 6], focus: true, desc: 'Takes a breath and aims: gains 4-6 Boost, and his next attack always crits. Costs nothing.' },
  chaosRift:    { id: 'chaosRift', animOf: 'chaosControl', info: "Shadow swaps out. Your team's next attack deals +40% damage. Costs no Boost after a KO.", name: 'Chaos Rift', power: 120, accuracy: 100, priority: 0, anim: 'chaos', cost: 3, resets: 'anyKo', mark: true, pivot: true, desc: "Tears open a rift: Shadow swaps out, and your team's next attack on this enemy deals 40% more damage. Becomes free once after every KO Shadow lands." },
  superShadow:  { id: 'superShadow', info: 'Super for 3 turns, plus an extra turn. Always crits, 70% dodge, ATK +2 every turn.', name: 'Super Shadow', power: 0, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, form: 'superShadow', extraTurn: true, desc: 'Lets go of all control! Super Shadow for 3 turns, and an extra turn right away. Always crits, dodges 70% of all attacks and gets ATK +2 every turn. He only has Chaos Nightmare: 80, 100, then 150 power.' },
  chaosNightmare: { id: 'chaosNightmare', info: 'Always crits, never misses. 80 power, then 100, then 150.', name: 'Chaos Nightmare', power: 80, accuracy: 100, priority: 1, anim: 'chaos', alwaysCrit: true, sure: true, desc: 'A storm of kicks, then spears, then a blast: 80 power, then 100, and a finisher of 150. Always crits and never misses. Free.' },
  chaosSnap:    { id: 'chaosSnap', animOf: 'chaosControl', info: 'The enemy skips its next turn (once per fight). Costs no Boost after a KO.', name: 'Chaos Snap', power: 140, accuracy: 100, priority: 0, anim: 'chaos', cost: 4, resets: 'anyKo', stun: [1, 1], stunOnce: true, desc: 'Blinks to the enemy and back before it can react: it loses its next turn (once per fight). Becomes free once after every KO Shadow lands.' },
  tagGuard:     { id: 'tagGuard', animOf: 'guard', info: 'Goes first, blocks and counters. Then he swaps out, and the teammate gets a free hit.', name: 'Tag Guard', power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 2, guard: true, guardKind: 'tag', desc: 'Goes first, blocks the next hit and counters hard. Then Knuckles swaps out, and the teammate who comes in gets a free hit with a random move. Not twice in a row.' },
  spikeGuard:   { id: 'spikeGuard', animOf: 'guard', info: 'Goes first. The next hit deals only 35% damage, and he counters with 150 power.', name: 'Spike Guard', power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 2, guard: true, guardKind: 'spike', desc: 'Goes first and shows his spikes: takes 35% of the next hit, but counters with 150 power. Not twice in a row.' },
  teamGuard:    { id: 'teamGuard', animOf: 'guard', info: 'Goes first. Blocks the next 2 hits on your team, also after a switch.', name: 'Team Guard', power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 3, guard: true, guardKind: 'team', desc: 'Goes first and covers everyone: the next 2 hits on your team are blocked, also after a switch. Not twice in a row.' },
  spikeCounter: { id: 'spikeCounter', name: 'Spike Guard', power: 150, accuracy: 100, priority: 0, anim: 'punch', counter: true, desc: 'A counter with both fists.' },
  deepImpact:   { id: 'deepImpact', animOf: 'drillPunch', info: 'Strikes first, 2-5 hits. Every hit has a 50% chance to lower DEF by 1.', name: 'Deep Impact', power: 20, accuracy: 100, priority: 1, anim: 'punch', cost: 3, multiHit: true, targetStages: { def: -1 }, targetChance: 0.5, desc: 'Strikes first with 2-5 blows that crack armor: every hit has a 50% chance to lower the DEF of the enemy by 1.' },
  treasureDig:  { id: 'treasureDig', animOf: 'drillPunch', info: 'Strikes first. A KO also drops a bag of rings.', name: 'Treasure Dig', power: 80, accuracy: 100, priority: 1, anim: 'punch', cost: 2, treasure: true, desc: 'Digs under the enemy and strikes first. If it KOs the enemy, he finds treasure: a bag of rings.' },
  sharedHeat:   { id: 'sharedHeat', info: 'Charges, then dives, stronger per ATK raise. The next teammate gets his raises (max +4).', name: 'Shared Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, windup: 'sharedDive', desc: 'Charges for a turn, then dives, stronger for every ATK raise. The next teammate who switches in gets his ATK raises (up to +4).' },
  sharedDive:   { id: 'sharedDive', name: 'Shared Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', sure: true, spendAtk: true, shareAtk: true, desc: '' },
  flowerToss:   { id: 'flowerToss', animOf: 'spinAttack', basic: true, info: 'Heals the most hurt teammate 8% HP, also on the bench. Builds Boost.', name: 'Flower Toss', power: 40, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, nurse: 0.08, desc: 'Tosses a bunch of flowers. The most hurt teammate heals 8% of their max HP, also on the bench. Free, and builds Boost.' },
  cheeseMissile: { id: 'cheeseMissile', animOf: 'cheeseAttack', info: "Lowers the enemy's ATK by 1. +10 power for every time Cream healed in this zone (max +100).", name: 'Cheese Missile', power: 45, accuracy: 100, priority: 0, anim: 'chao', cost: 1, targetStages: { atk: -1 }, healPower: 10, desc: "Cheese is full of energy: +10 power for every time Cream healed someone in this zone (max +100). Lowers the enemy's ATK by 1." },
  chaoSwarm:    { id: 'chaoSwarm', animOf: 'cheeseAttack', info: 'Hits 3 times. Every hit has a 50% chance to lower a random stat of the enemy.', name: 'Chao Swarm', power: 22, accuracy: 100, priority: 0, anim: 'chao', cost: 1, multiHit: true, hits: 3, sapChance: 0.5, desc: 'Three Chao, three hits. Every one of them has a 50% chance to lower a random stat of the enemy by 1.' },
  lullaby:      { id: 'lullaby', animOf: 'cheeseAttack', info: "Lowers the enemy's ATK by 1, and its next attack deals half damage.", name: 'Lullaby', power: 45, accuracy: 100, priority: 0, anim: 'chao', cost: 1, targetStages: { atk: -1 }, soothe: true, desc: "Cheese sings the enemy sleepy: lowers its ATK by 1, and its next attack deals half damage." },
  braveCheer:   { id: 'braveCheer', animOf: 'chaoCheer', info: 'Heals 30% HP and raises ATK and DEF by 1, for Cream or a teammate.', name: 'Brave Cheer', power: 0, accuracy: 100, priority: 0, anim: 'heal', heal: 0.3, allyStages: { atk: 1, def: 1 }, ally: true, cost: 2, desc: 'Heals 30% max HP and raises ATK and DEF by 1. Use it on Cream or on a teammate.' },
  bigHug:       { id: 'bigHug', animOf: 'chaoCheer', info: 'Heals 45% HP and gives 1 Boost. Excess healing becomes a shield.', name: 'Big Hug', power: 0, accuracy: 100, priority: 0, anim: 'heal', heal: 0.45, allyBoost: 1, overheal: true, ally: true, cost: 2, desc: 'Heals 45% max HP and gives 1 Boost. Excess healing becomes a shield that absorbs damage (up to half of max HP). Can be used on Cream or a teammate.' },
  chaoArmy:     { id: 'chaoArmy', info: 'Hits all enemies and heals the whole team 40% HP. Stops zone effects for 3 turns.', name: 'Chao Army', power: 180, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, teamTwirl: 0.4, clearField: true, desc: 'Every Chao from the garden comes running over the enemies. Heals the whole team 40% of their max HP and stops Heat, Frostbite, Mirror Ice or Winds for 3 turns.' },
  guardianChao: { id: 'guardianChao', info: 'Fully heals the team. For 5 turns, everyone takes half damage and survives one KO.', name: 'Guardian Chao', power: 0, accuracy: 100, priority: 1, anim: 'heal', teamHeal: 1, guardian: true, cost: MAX_BOOST, desc: 'A Hero Chao watches over everyone: full heal, and for 5 turns your team takes half damage and every teammate survives one KO with 1 HP.' },
  instantHeat:  { id: 'instantHeat', info: 'Dives without charging. +20 power per ATK raise. Resets his ATK.', name: 'Instant Heat', power: 80, scaling: 'atk', atkStep: 20, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, sure: true, spendAtk: true, desc: 'Skips the warm-up and dives right away: +20 power for every ATK raise. His ATK goes back to 0.' },
  chaosRampage: { id: 'chaosRampage', info: 'Always crits, free after a KO (max 2 times). Super for 3 turns: 100% crit, takes 2x damage.', name: 'Chaos Rampage', power: 150, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, superTurns: 3, superTaken: 2, resets: 'ownKo', desc: 'Goes Super and does not stop. Always crits, and a KO makes it free again (max 2 times). For 3 turns: 100% crit, but he takes double damage.' },
  // --- ultimates (kosten de hele Boost-meter, geleerd op ULTIMATE_LEVEL)
  lightSpeed:   { id: 'lightSpeed', info: "Raises SPD by 3. The enemy's next 2 attacks on Sonic miss.", name: 'Super Combo', power: 150, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, spread: true, evade: 2, selfStages: { spd: 3 }, desc: 'Goes Super and strikes faster than light. Raises SPD by 3, and the enemy misses its next 2 attacks on Sonic.' },
  thunderShoot: { id: 'thunderShoot', info: 'Enemy above half HP: lowers its DEF by 1. Below half HP: deals 2x damage.', name: 'Thunder Shoot', power: 80, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, thunder: { def: -1 }, desc: 'Fires himself like a lightning bolt. Enemy above half HP: lowers its DEF by 1. Below half HP: 2x damage.' },
  thunderShootClassic: { id: 'thunderShootClassic', name: 'Thunder Shoot', power: 80, accuracy: 100, priority: 2, anim: 'ultimate', cost: MAX_BOOST, stun: [1, 1], desc: 'Fires himself like a lightning bolt. Strikes first and stuns the enemy for that turn.' },
  maximumHeat:  { id: 'maximumHeat', info: 'Charges for a turn, then dives. +25 power per ATK raise. Resets his ATK.', name: 'Maximum Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, windup: 'heatDive', desc: 'Powers up for a turn, then meteor-dives the next turn: +25 power for every ATK stage. His ATK goes back to 0.' },
  heatDive:     { id: 'heatDive', name: 'Maximum Heat', power: 100, scaling: 'atk', accuracy: 100, priority: 0, anim: 'ultimate', sure: true, spendAtk: true, desc: '' },
  maximumHeatClassic: { id: 'maximumHeatClassic', name: 'Maximum Heat', power: 100, scaling: 'stages', accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spendStages: true, desc: 'A meteor dive. +25 power for every stat stage Knuckles has, up or down; uses them all up.' },
  guard:        { id: 'guard', info: "Goes first. Blocks the next hit and counterattacks. Can't be used twice in a row.", name: 'Guard', power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 2, guard: true, desc: 'Always goes first. Blocks the next hit this turn completely and counters it with a strong punch. Can\'t be used twice in a row.' },
  counterPunch: { id: 'counterPunch', name: 'Counter', power: 20, accuracy: 100, priority: 0, anim: 'punch', counter: true, desc: '' },
  guardCounter: { id: 'guardCounter', name: 'Counter', power: 70, accuracy: 100, priority: 0, anim: 'punch', counter: true, desc: '' },
  chaoAttack:   { id: 'chaoAttack', info: 'Fully heals the team and revives 1 teammate. The team deals +50% damage for 5 turns.', name: 'Chao Blessing', power: 0, accuracy: 100, priority: 1, anim: 'heal', teamHeal: 1, revive: BLESS_REVIVE, reviveMax: 1, blessing: true, cost: MAX_BOOST,
    desc: 'Cheese and friends heal the team to full HP and revive one fallen teammate with 50% HP. Your team then deals 50% more damage for 5 turns.' },
  tornadoHammer:{ id: 'tornadoHammer', info: 'Always crits, 2x damage at ATK +2. Costs 50% of max HP.', name: 'Tornado Hammer', power: 120, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, critDouble: true, recoil: 0.5, desc: 'A hammer storm. Always crits; doubles once her crits are guaranteed (ATK +2). Costs Amy 50% max HP (KO if below half).' },
  grabAll:      { id: 'grabAll', info: 'A powerful combo. Lifts 3 pieces of debris.', name: 'Grab All', power: 60, accuracy: 100, priority: 0, anim: 'punch', cost: 1, lift: 2, desc: 'Launches the enemy with a combo, holds it in the air and breaks the ground open under it. Lifts 3 pieces of debris.' },
  psychoSmash:  { id: 'psychoSmash', info: 'Kicks all his debris at the enemy: +30 power per piece.', name: 'Psycho Smash', power: 50, accuracy: 100, priority: 0, anim: 'chaos', cost: 2, perDebris: 30, throwDebris: true, desc: 'Teleports around and kicks every piece of debris at the enemy: 50 power, +30 for every piece (230 with 6).' },
  meteorSmash:  { id: 'meteorSmash', info: '+25 power per piece of debris. The enemy skips its next turn (once per fight).', name: 'Meteor Smash', power: 120, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, perDebris: 25, throwDebris: true, lift: 2, stun: [1, 1], stunOnce: true, desc: 'It\'s no use! Beats the enemy through the air, then crushes it under a giant meteor: 120 power, +25 for every piece of debris. The enemy skips its next turn (once per fight). Silver starts over with 3 pieces.' },
  // Silvers alternatieven (docs/design/silver.md)
  teleportDash: { id: 'teleportDash', type: 'speed', animOf: 'spinAttack', basic: true, info: 'Always goes first. +5 power for every piece of debris he has. Builds Boost.', name: 'Teleport Dash', power: 40, accuracy: 95, priority: 1, anim: 'spin', boostGain: 1, perDebris: 5, desc: 'Blinks to the enemy and strikes before it can move. Always goes first: 40 power, +5 for every piece of debris he has. Free, and builds Boost.' },
  psychicKnife: { id: 'psychicKnife', type: 'power', animOf: 'spinAttack', basic: true, info: 'Hits twice, and every hit lifts 1 debris. Builds Boost.', name: 'Psychic Knife', power: 22, accuracy: 95, priority: 0, anim: 'spin', boostGain: 1, multiHit: true, hits: 2, desc: 'Two cuts with a blade of pure mind power, and every hit lifts 1 piece of debris. Free, and builds Boost.' },
  psychoshock:  { id: 'psychoshock', type: 'speed', animOf: 'grabAll', info: 'The enemy loses its next turn (once per fight). Lifts 1 debris.', name: 'Psychoshock', power: 60, accuracy: 100, priority: 0, anim: 'punch', cost: 1, stun: [1, 1], stunOnce: true, desc: 'A combo that ends in a psychic shock: the enemy loses its next turn (once per fight). Lifts 1 piece of debris.' },
  scrapMagnet:  { id: 'scrapMagnet', type: 'fly', animOf: 'grabAll', info: "Lowers the enemy's DEF by 1. Lifts 2 pieces of debris.", name: 'Scrap Magnet', power: 60, accuracy: 100, priority: 0, anim: 'punch', cost: 1, lift: 1, targetStages: { def: -1 }, desc: "Pulls the enemy in and tears off its armor: lowers its DEF by 1. Lifts 2 pieces of debris." },
  stormFront:   { id: 'stormFront', animOf: 'grabAll', info: 'Goes first. Refills debris to 6, and none of it breaks this turn.', name: 'Storm Front', power: 65, accuracy: 100, priority: 2, anim: 'punch', cost: 2, fillDebris: true, desc: 'Goes first. A storm lifts everything around him: straight to 6 pieces of debris. No piece breaks this turn, so every hit on him deals half damage.' },
  holdSmash:    { id: 'holdSmash', type: 'power', animOf: 'psychoSmash', info: 'Throws up to 3 pieces of debris: +35 power per piece.', name: 'Hold Smash', power: 50, accuracy: 100, priority: 0, anim: 'chaos', cost: 2, perDebris: 35, throwDebris: true, throwMax: 3, desc: 'Presses 3 pieces of debris together and kicks them through the enemy: 50 power, +35 for every piece (155 with 3).' },
  noUse:        { id: 'noUse', type: 'speed', animOf: 'psychoSmash', info: 'Goes first. Blocks the next hit and strikes back with up to 2 debris.', name: "It's No Use!", power: 0, accuracy: 100, priority: 3, anim: 'glide', cost: 2, guard: true, guardKind: 'catch', desc: 'Goes first and waits. Catches the next hit completely, then throws the enemy back with up to 2 pieces of debris: 80 power, +30 for every piece. Not twice in a row.' },
  noUseThrow:   { id: 'noUseThrow', type: 'speed', name: "It's No Use!", power: 80, accuracy: 100, priority: 0, anim: 'chaos', counter: true, perDebris: 30, throwDebris: true, throwMax: 2, desc: '' },
  debrisStorm:  { id: 'debrisStorm', type: 'fly', animOf: 'psychoSmash', info: 'Hits now, and his debris keeps hitting for 3 more turns, even from the bench.', name: 'Debris Storm', power: 60, accuracy: 100, priority: 0, anim: 'chaos', cost: 2, storm: { turns: 3, power: 30, per: 8 }, desc: 'All his debris slams into the enemy and keeps flying around it. For 3 turns it hits again at the end of the turn, also when Silver is on the bench: 30 power, +8 for every piece (78 with 6).' },
  stormHit:     { id: 'stormHit', type: 'fly', name: 'Debris Storm', power: 30, accuracy: 1000, priority: 0, anim: 'chaos', counter: true, desc: '' },
  grandMeteor:  { id: 'grandMeteor', info: '+40 power per piece of debris.', name: 'Grand Meteor', power: 120, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, spread: true, perDebris: 40, throwDebris: true, desc: 'Flies up into space and kicks a giant meteor down: 120 power, +40 for every piece of debris (360 with 6).' },
  espSilver:    { id: 'espSilver', info: 'ESP for 3 turns, plus an extra turn. Always crits, 6 debris and ATK +1 every turn.', name: 'ESP Silver', power: 0, accuracy: 100, priority: 1, anim: 'ultimate', cost: MAX_BOOST, form: 'espSilver', extraTurn: true, desc: 'ESP Silver for 3 turns, and an extra turn right away. Always crits, with 6 pieces of debris and ATK +1 every turn. His only move is Mind Crush (free): 80, 100, then 150 power. Ends if he switches out.' },
  mindCrush:    { id: 'mindCrush', info: 'Always crits, never misses. 80 power, then 100, then 150.', name: 'Mind Crush', power: 80, accuracy: 100, priority: 0, anim: 'chaos', alwaysCrit: true, sure: true, desc: 'Crushes the enemy with his mind. Harder every turn: 80, 100, then 150 power. Always crits and never misses.' },
  superBarrage: { id: 'superBarrage', info: 'Uses all Boost. Always crits. Super for 2 turns: 100% crit, but +50% damage taken.', name: 'Super Barrage', power: 50, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, boostAll: { base: 50, per: 25, min: 2 }, alwaysCrit: true, superTurns: 2, desc: 'Goes Super and unloads a barrage with all his Boost (at least 2): 50 power +25 per Boost. Always crits. For 2 turns: 100% crit, but he takes 50% more damage (not refreshed while Super).' },
  superBarrageClassic: { id: 'superBarrageClassic', name: 'Super Barrage', power: 100, accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, alwaysCrit: true, superTurns: 3, desc: 'Goes Super and unloads a barrage. Always crits. For 3 turns: 100% crit, but he takes 50% more damage.' },
  // --- Eggman (main boss)
  eggMissile: { id: 'eggMissile', name: 'Egg Missile', power: 40, accuracy: 95, priority: 0, anim: 'missile', desc: '' },
  eggBomb:    { id: 'eggBomb', name: 'Egg Bomb', power: 60, accuracy: 85, priority: 0, anim: 'bomb', desc: '' },
  roboMissile: { id: 'roboMissile', name: 'Robo Missile', power: 45, accuracy: 95, priority: 0, anim: 'robomissile', desc: '' },
  roboPunch:   { id: 'roboPunch', name: 'Robo Punch', power: 70, accuracy: 90, priority: 0, anim: 'tackle', desc: '' },
  roboBarrage: { id: 'roboBarrage', name: 'Missile Barrage', power: 85, accuracy: 85, priority: 0, anim: 'robomissile', desc: '' },
  // (de Hyper Eggrobo: elke vuist valt elke beurt aan, dus samen zoveel als een gewone boss; de Jammer Fist haalt met elke rake klap een stat omlaag)
  fistSmash:  { id: 'fistSmash', name: 'Mega Punch', power: 50, accuracy: 95, priority: 0, anim: 'bomb', rule: 'fist', desc: '' },
  fistJam:    { id: 'fistJam', name: 'Jammer Punch', power: 30, accuracy: 95, priority: 0, anim: 'bomb', rule: 'fist', sapChance: 1, desc: '' },
  hyperMines: { id: 'hyperMines', name: 'Egg Mines', power: 65, accuracy: 95, priority: 0, anim: 'bomb', rule: 'mines', desc: '' },
  eggLaugh:   { id: 'eggLaugh', name: 'Evil Laugh', power: 0, accuracy: 100, priority: 0, anim: 'laugh', selfStages: { atk: 1 }, desc: '' },
  // --- Eggman's bosses met een eigen regel (bossRules.ts). De klap van de Egg Hammer 3 komt altijd na jouw move
  hammerCharge: { id: 'hammerCharge', name: 'Raise Hammer', power: 0, accuracy: 100, priority: 0, anim: 'laugh', rule: 'charge', desc: '' },
  hammerDown:   { id: 'hammerDown', name: 'Hammer Down', power: 1, accuracy: 100, priority: -1, anim: 'bomb', rule: 'slam', fixedFrac: 1, desc: '' },
  hammerRepair: { id: 'hammerRepair', name: 'Repair', power: 0, accuracy: 100, priority: 0, anim: 'laugh', rule: 'heal', desc: '' },
  // (Egg Hammer Tank II: de hamer slaat, en raakt je allebei; daarna pas doet Eggman iets; zonder hamer botst hij alleen een beetje tegen je aan)
  hammerSwing:  { id: 'hammerSwing', name: 'Hammer Swing', power: 35, accuracy: 95, priority: 0, anim: 'bomb', rule: 'swing', desc: '' },
  hammerCrank:  { id: 'hammerCrank', name: 'Power Up', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'crank', desc: '' },
  tankShock:    { id: 'tankShock', name: 'Panic', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'shock', desc: '' },
  tankBump:     { id: 'tankBump', name: 'Bump', power: 15, accuracy: 95, priority: -1, anim: 'missile', rule: 'bump', desc: '' },
  // (Egg Ball No.2: rolt na jouw move, en bij zijn laatste schild vóór je gewone moves uit; priority-moves gaan dan nog eerst)
  eggRoll:      { id: 'eggRoll', name: 'Egg Roll', power: 45, accuracy: 95, priority: -1, anim: 'bomb', rule: 'roll', desc: '' },
  eggRush:      { id: 'eggRush', name: 'Egg Roll', power: 45, accuracy: 95, priority: 0.5, anim: 'bomb', rule: 'roll', desc: '' },
  // (Egg Totem: in zijn beurt gooit hij zijn bovenste schijf; Feedback is de klap die meteen komt als er genoeg schijven branden)
  discThrow:    { id: 'discThrow', name: 'Disc Throw', power: 35, accuracy: 95, priority: 0, anim: 'bomb', rule: 'throw', desc: '' },
  feedback:     { id: 'feedback', name: 'Feedback', power: 1, accuracy: 100, priority: 0, anim: 'bomb', rule: 'strike', fixedFrac: FEEDBACK.hit, desc: '' },
  // (Egg Cube: elke kant valt even hard aan, met zijn eigen speelgoed; op zijn bom-kant is dat de bom, en die gaat 2 beurten later af)
  cubePlane:    { id: 'cubePlane', name: 'Toy Plane', power: 40, accuracy: 95, priority: 0, anim: 'missile', rule: 'toy', desc: '' },
  cubeSpikes:   { id: 'cubeSpikes', name: 'Spiked Ball', power: 40, accuracy: 95, priority: 0, anim: 'missile', rule: 'toy', desc: '' },
  cubeRocket:   { id: 'cubeRocket', name: 'Egg Rocket', power: 40, accuracy: 95, priority: 0, anim: 'missile', rule: 'toy', desc: '' },
  cubeBomb:     { id: 'cubeBomb', name: 'Bomb Toss', power: 40, accuracy: 95, priority: 0, anim: 'missile', rule: 'toy', desc: '' },
  cubeBlast:    { id: 'cubeBlast', name: 'Bomb', power: 1, accuracy: 100, priority: 0, anim: 'bomb', rule: 'blast', fixedFrac: DICE.blast, desc: '' },
  // (Egg Chaser: om de beurt een stormloop met zijn wielen en zijn stekelbal, even hard, en een rake klap maakt je kouder: zie CHILL)
  chaserRush:   { id: 'chaserRush', name: 'Wheel Rush', power: 35, accuracy: 95, priority: 0, anim: 'bomb', rule: 'chill', desc: '' },
  chaserBall:   { id: 'chaserBall', name: 'Spiked Ball', power: 35, accuracy: 95, priority: 0, anim: 'missile', rule: 'chill', desc: '' },
  // (Aero Egg: een zwaai met zijn staart; opstijgen en de bommen komen na jouw move, dus je hebt altijd precies één beurt om hem neer te halen)
  aeroTail:     { id: 'aeroTail', name: 'Tail Swing', power: 60, accuracy: 95, priority: 0, anim: 'bomb', rule: 'tail', desc: '' },
  aeroClimb:    { id: 'aeroClimb', name: 'Climb', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'climb', desc: '' },
  aeroRise:     { id: 'aeroRise', name: 'Tail Swing', power: 60, accuracy: 95, priority: -1, anim: 'bomb', rule: 'tail', desc: '' },
  aeroBombs:    { id: 'aeroBombs', name: 'Bombing Run', power: 85, accuracy: 95, priority: -1, anim: 'bomb', rule: 'bombs', desc: '' },
  // (Egg Bomber Tank: elke beurt een bom, na jouw move, en hoe groter hoe harder je hem de beurt ervoor raakte: zie RETURN)
  tankSmall:    { id: 'tankSmall', name: 'Small Bomb', power: 30, accuracy: 95, priority: -1, anim: 'missile', rule: 'fire', desc: '' },
  tankBig:      { id: 'tankBig', name: 'Big Bomb', power: 90, accuracy: 95, priority: -1, anim: 'bomb', rule: 'fire', desc: '' },
  tankHuge:     { id: 'tankHuge', name: 'Huge Bomb', power: 90, accuracy: 95, priority: -1, anim: 'bomb', rule: 'huge', desc: '' },
  // Egg Saucer (The Big Hand): altijd na je move. Grijpen, dichtknijpen (KO voor wie erin zit), het kanon, een klap als er niemand te pakken is, en bij zijn
  // laatste schild iedereen grijpen en ontploffen (een vast deel van je max-HP; die knal kun je blokken, maar niet zomaar ontwijken)
  saucerGrab:   { id: 'saucerGrab', name: 'Big Hand', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'grab', desc: '' },
  saucerCrush:  { id: 'saucerCrush', name: 'Squeeze', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'crush', desc: '' },
  saucerBeam:   { id: 'saucerBeam', name: 'Laser Gun', power: 50, accuracy: 95, priority: -1, anim: 'missile', rule: 'beam', desc: '' },
  saucerPunch:  { id: 'saucerPunch', name: 'Big Punch', power: 60, accuracy: 95, priority: -1, anim: 'bomb', rule: 'punch', desc: '' },
  saucerSweep:  { id: 'saucerSweep', name: 'Big Hand', power: 0, accuracy: 100, priority: -1, anim: 'laugh', rule: 'sweep', desc: '' },
  saucerBlast:  { id: 'saucerBlast', name: 'Self-Destruct', power: 1, accuracy: 100, priority: -1, anim: 'bomb', rule: 'doom', fixedFrac: HAND.blast, sure: true, desc: '' },
  // --- badniks
  stingShot:  { id: 'stingShot', tag: 'POISON', name: 'Sting Shot', power: 34, accuracy: 92, priority: 0, anim: 'shoot', poison: 3, desc: 'Poisons: 1/16 HP per turn for 3 turns.', tint: 0xb06aff },
  snowball:   { id: 'snowball', tag: 'FREEZE', name: 'Snowball', power: 34, accuracy: 95, priority: 0, anim: 'shoot', freezeChance: 0.25, desc: '25% chance to freeze you: SPD -3 and 25% less damage for 3 turns (once per fight).', tint: 0xffffff },
  drillRam:   { id: 'drillRam', name: 'Drill Ram', power: 42, accuracy: 88, priority: 0, anim: 'tackle', desc: '' },
  sharkRam:   { id: 'sharkRam', tag: 'BOOST DRAIN', name: 'Drill Ram', power: 38, accuracy: 90, priority: 0, anim: 'tackle', drainBoost: 1, desc: 'Steals 1 Boost.' },
  bodyCheck:  { id: 'bodyCheck', name: 'Body Check', power: 32, accuracy: 95, priority: 0, anim: 'tackle', desc: '' },
  bellySlide: { id: 'bellySlide', tag: 'FIRST STRIKE', name: 'Belly Slide', power: 32, accuracy: 95, priority: 1, anim: 'tackle', selfStages: { spd: 1 }, desc: 'Always goes first. Raises its SPD by 1.' },
  chargeUp:   { id: 'chargeUp', name: 'Charge Up', power: 0, accuracy: 100, priority: 0, anim: 'charge', charge: true, desc: 'Its next attack deals double damage.' },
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
  beautyShock:  { id: 'beautyShock', name: 'Beauty Shock', power: 45, accuracy: 100, priority: 0, anim: 'fly', cost: 1, targetStages: { spd: -1 }, desc: 'Dives in with a sonic wave. Lowers the enemy\'s SPD by 1.' },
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

/** Chaos Drives (reward): een vast aantal base stat-punten per stuk, max 5 per stat per character. */
export type DriveStat = 'hp' | 'atk' | 'def' | 'spd';
export const DRIVE_ADD: Record<DriveStat, number> = { hp: 4, atk: 2, def: 2, spd: 2 };
export const DRIVE_MAX = 5;
/** Move Polish (reward): zoveel power per keer, max 3 keer per move. Per klap van een multi-hit minder. */
export const POLISH_MAX = 3;
export const polishStep = (m: MoveDef) => m.multiHit ? 3 : 8;
/** Chaos Fusion (reward): zoveel keer de getallen van een alternatieve move. */
export const FUSION = 1.5;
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
  /** een onderdeel van een boss (de hamer van de Egg Hammer Tank II): geen EXP, geen eigen woede bij een gebroken schild */
  part?: boolean;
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
    // (27 dec 2026 iets steviger, van HP 26 +3.4 en DEF +1.3: hij won van iedereen het minst vaak, 8% van de runs tegen 13% gemiddeld)
    base: { hp: 28, atk: 10, def: 8, spd: 16 },
    growth: { hp: 3.7, atk: 1.8, def: 1.4, spd: 1.9 },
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
    // net iets trager dan Sonic, en harder (27 dec 2026 een beetje HP erbij, van 20 +2.6: na Tails won hij het minst vaak)
    base: { hp: 22, atk: 14, def: 8, spd: 17 },
    growth: { hp: 2.8, atk: 2.2, def: 1.2, spd: 2.2 },
    moves: ['spinAttack', 'chaosBoost', 'chaosControl'],
    // als boss de oude set: een vijand heeft geen Boost, dus Chaos Boost en de schalende ultimate doen niks
    rivalKit: { moves: ['spinAttack', 'chaosSpear', 'chaosControl'], ultimate: 'superBarrageClassic' },
    expYield: 20, // alleen als rival
  },
  // (geen rival, vrij te spelen na de eindbaas: zie EXTRA_HEROES en docs/design/silver.md) een hedgehog: veel ATK en SPD, de minste HP; zijn puin vangt klappen op
  silver: {
    type: 'chaos', ultimate: 'meteorSmash', passive: PASSIVES.psychokinesis,
    id: 'silver', name: 'Silver', atlas: 'silver', animPrefix: 'silver', scale: 2,
    base: { hp: 20, atk: 15, def: 7, spd: 18 },
    growth: { hp: 2.6, atk: 2.4, def: 1.1, spd: 2.3 },
    moves: ['spinAttack', 'grabAll', 'psychoSmash'],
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
  snowman:  { type: 'power', id: 'snowman', name: 'Snow Bot', atlas: 'badniks', animPrefix: 'snowman', scale: 1.7,
    base: { hp: 17, atk: 7, def: 6, spd: 5 }, growth: { hp: 2.8, atk: 1.3, def: 1.0, spd: 0.8 }, moves: ['snowball', 'bodyCheck'], pattern: ['snowball', 'bodyCheck', 'snowball'], expYield: 9 },
  pig:      { type: 'power', id: 'pig', name: 'Piggy Bank', atlas: 'badniks', animPrefix: 'pig', scale: 1.8, facesRight: true,
    base: { hp: 19, atk: 8, def: 7, spd: 6 }, growth: { hp: 3.0, atk: 1.4, def: 1.1, spd: 0.8 }, moves: ['bodyCheck'], expYield: 10, trait: 'piggyBank' },
  soldier:  { type: 'speed', id: 'soldier', name: 'Toy Trooper', atlas: 'badniks', animPrefix: 'soldier', scale: 1.7,
    base: { hp: 15, atk: 9, def: 6, spd: 9 }, growth: { hp: 2.6, atk: 1.5, def: 1.0, spd: 1.2 }, moves: ['trumpetBlast', 'bodyCheck'], pattern: ['trumpetBlast', 'bodyCheck', 'bodyCheck'], expYield: 10 },
  penguin:  { type: 'speed', id: 'penguin', name: 'Top Hat Pengu', atlas: 'badniks', animPrefix: 'penguin', scale: 1.7, facesRight: true,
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
    base: { hp: 40, atk: 10, def: 10, spd: 6 }, growth: { hp: 5.0, atk: 1.7, def: 1.4, spd: 0.9 }, moves: ['eggMissile', 'eggBomb', 'eggLaugh'], expYield: 40 },
  // de hamer van de Egg Hammer Tank II: een eigen vijand naast de tank (zie makeHammer)
  eggHammer: { type: 'power', id: 'eggHammer', name: 'Hammer', atlas: 'eggbosses', animPrefix: 'eb_mallet', scale: 1, hover: 30, part: true,
    base: { hp: 40, atk: 10, def: 10, spd: 6 }, growth: { hp: 5.0, atk: 1.7, def: 1.4, spd: 0.9 }, moves: ['hammerSwing'], expYield: 0 },
  // de eindbaas (wave 90): 3 fases, elke fase een ander type
  eggrobo:  { type: 'power', id: 'eggrobo', name: 'Super Egg Robo Z', boxName: 'Egg Robo Z', atlas: 'eggrobo', animPrefix: 'eggrobo', scale: 1,
    base: { hp: 60, atk: 11, def: 11, spd: 7 }, growth: { hp: 6.0, atk: 1.8, def: 1.5, spd: 1.0 }, moves: ['roboMissile', 'roboPunch', 'roboBarrage'], expYield: 60 },
  // deel 2 van de eindbaas: de Hyper Eggrobo, met een eigen vijand per vuist, en daarna Eggman zelf in zijn open cockpit (zie makeFists en makeLastEggman)
  smashFist: { type: 'power', id: 'smashFist', name: 'Smash Fist', atlas: 'hyperrobo', animPrefix: 'hr_smash', scale: 2, hover: 1,
    base: { hp: 60, atk: 11, def: 11, spd: 7 }, growth: { hp: 6.0, atk: 1.8, def: 1.5, spd: 1.0 }, moves: ['fistSmash'], expYield: 0 },
  jammerFist: { type: 'fly', id: 'jammerFist', name: 'Jammer Fist', atlas: 'hyperrobo', animPrefix: 'hr_jam', scale: 2, hover: 1,
    base: { hp: 60, atk: 11, def: 11, spd: 7 }, growth: { hp: 6.0, atk: 1.8, def: 1.5, spd: 1.0 }, moves: ['fistJam'], expYield: 0 },
  hyperEggman: { type: 'speed', id: 'hyperEggman', name: 'Dr. Eggman', atlas: 'hyperrobo', animPrefix: 'hr_egg', scale: 2, hover: 1,
    base: { hp: 60, atk: 11, def: 11, spd: 7 }, growth: { hp: 6.0, atk: 1.8, def: 1.5, spd: 1.0 }, moves: ['hyperMines'], expYield: 60 },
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
/**
 * Speelbaar, maar (nog) geen rival: Silver. Vrij te spelen door de eindbaas te verslaan (Duncan, 19 dec 2026; FINAL_UNLOCKS in
 * unlocks.ts). Hij heeft nog geen Emerl-sprites: dan doet Emerl Shadow na.
 */
export const EXTRA_HEROES = ['silver'];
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
export function emerlDef(id: string): FighterDef {
  // (Silver heeft nog geen Emerl-sprites: dan doet hij Shadow na)
  const hero = EXTRA_HEROES.includes(id) ? 'shadow' : id, h = FIGHTERS[hero];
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
  /** De Aero Egg hangt nu buiten bereik (zet de battle, voor je hele team) */
  skyFoe = false;
  /** Egg Saucer: zit in zijn reuzenhand (The Big Hand in bossRules.ts), en kan er dus niet in komen */
  held = false;
  boost = START_BOOST;
  /** Aantal beurten dat hij nog verdoofd is (Glove Punch, Thunder Shoot). */
  stun = 0;
  /** Aantal aanvallen op hem die nog gegarandeerd missen (Light Speed Attack). */
  evade = 0;
  /** Bounce Attack: hij ontweek een aanval sinds zijn vorige beurt */
  dodged = false;
  /** Homing Mark: dit character heeft hem gemarkeerd (de volgende aanval van een ander doet meer) */
  markedBy = '';
  /** met welke Guard hij op wacht staat (zie MoveDef.guardKind) */
  guardMove = '';
  /** Lullaby (Cream): zijn volgende aanval doet de helft */
  soothed = false;
  /** Cream: hoe vaak ze iemand genas in deze zone (Cheese Missile) */
  healCount = 0;
  /** Big Hug: zoveel schade vangt zijn schild nog op */
  shieldHp = 0;
  /** Guardian Chao: overleeft de volgende KO met 1 HP (zolang `guardTurns` van de buffs loopt) */
  chaoGuard = false;
  /** Chaos Focus (Shadow): zijn volgende aanval is zeker een crit */
  focused = false;
  /** transform-ultimate: de vorm en hoeveel beurten nog */
  form: FormId | '' = '';
  formTurns = 0;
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
  /** Chaos Drives: hoe vaak elke stat permanent omhoog is (+DRIVE_ADD per keer, max DRIVE_MAX) */
  drives: Record<DriveStat, number> = { hp: 0, atk: 0, def: 0, spd: 0 };
  /** Move Polish: move-id -> hoe vaak gepoetst */
  polish: Record<string, number> = {};
  /** Chaos Fusion: deze alternatieve moves zijn 50% sterker */
  fused: string[] = [];
  /** Cores (reward): deze stats zijn nu x1,2 (zet de battle) */
  core: Partial<Record<DriveStat, number>> = {};
  /** Critical Lens (reward): vaste extra crit-kans (zet de battle) */
  critFlat = 0;
  /** Shadow: Chaos Control is gratis (na een KO). */
  chaosFree = false;
  /** Shadow: de ultimate is gratis (hij maakte er een KO mee), en hoe vaak achter elkaar. */
  ultFree = false;
  ultChain = 0;
  /** Super Barrage: hoeveel Boost hij er de laatste keer in stopte (bepaalt de power). */
  ultSpent = 0;
  /** Super Barrage: 100% crit en SUPER_VULNERABLE schade krijgen, tot hij zo vaak geraakt is (hij is dan weer gewone Shadow). */
  superTurns = 0;
  /** zoveel keer schade krijgen zolang hij super is (Chaos Rampage: 2) */
  superTaken = SUPER_VULNERABLE;
  /** Boss-schilden (zoals PokéRogue): de HP-balk is in zoveel stukken verdeeld (0 = geen schilden). */
  segments = 0;
  /** Hoeveel schilden al kapot zijn (van boven af). Kapot blijft kapot: heelt hij erboven, dan komt er geen schild terug. */
  shieldsBroken = 0;
  /** Lager maximum voor een stat dan MAX_STAGE (bosses: DEF tot BOSS_DEF_MAX). */
  stageCap: Partial<Record<StageKey, number>> = {};
  /** Hoe hoog deze stat hooguit kan (MAX_STAGE, of lager voor een boss). */
  stageMax(k: StageKey) { return Math.min(MAX_STAGE, this.stageCap[k] ?? MAX_STAGE); }
  /** Hard Shell / Shell Up: de volgende klap doet SHELL_FACTOR schade. */
  shell = false;
  /** Silver: brokstukken die om hem heen zweven (0 tot MAX_DEBRIS), en hoeveel hij er de laatste keer gooide */
  debris = 0;
  debrisThrown = 0;
  /** Psychokinesis: deze wave al iets uit een vijand gehaald, en de crit-kans die hij uit Fly-vijanden heeft (tot de zone-boss of tot hij KO gaat) */
  psychoDone = false;
  critUp = 0;
  /** Hardening: hoeveel klappen hij al ving (na HARDEN_HITS begint het opnieuw) */
  hardHits = 0;
  /** Storm Front: deze beurt breekt er geen brokstuk */
  debrisSafe = false;
  /** Debris Storm: zoveel beurten draait Silvers puin nog om dit doelwit, hoe hard, en van wie */
  storm = 0;
  stormPower = 0;
  stormBy?: Fighter;
  /** Charge (Copter Octo, Shell Tank): de volgende aanval doet CHARGE_MULT schade. */
  charged = false;
  /** Bomb Toss: beurten tot de bom ontploft. */
  fuse = 0;
  /** Eindbaas: de fase (1-3). */
  phase = 1;
  /** Eggman's boss met een vaste regel (bossRules.ts): waar hij nu in die regel is. */
  rule?: BossRule;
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
  /** In een blok ijs (Egg Chaser): nog zoveel beurten kan hij niks. Wisselen kan wel, en op de bank smelt het ijs ook (zie CHILL in bossRules.ts). */
  iced = 0;
  /** Thunder Field: nog zoveel beurten elke beurt een random stat omlaag, en niks kan omhoog. */
  shocked = 0;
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
  /** Eggman: onder de helft, de pinch-muziek speelt al */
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

  /** een andere naam in dit gevecht: Eggman's bosses heten naar hun machine (Duncan, 21 dec 2026: niet steeds "Dr. Eggman") */
  nameAs?: string;
  /** en korter waar weinig plek is (het HP-vakje, de INFO-kaart): "Hammer Tank" */
  boxAs?: string;
  get name() { return this.nameAs ?? this.def.name; }
  anim(name: string) {
    // Super Sonic: zijn eigen set (zweven, vliegen, geraakt); wat er niet is wordt zweven
    // (de klap die hem KO slaat ziet hij nog als Super; daarna neemt superKO het over)
    if (this.form && (this.hp > 0 || name === 'hurt')) return `${FORMS[this.form].prefix}_${name === 'victory' && this.form === 'superShadow' ? 'win' : FORM_ANIMS[name] ?? 'idle'}`;
    // eindbaas: in de laatste fase het kapotte hoofd
    if (name === 'idle' && this.def.id === 'eggrobo' && this.phase >= 3) name = 'broken';
    // Hammer Down: elke oplaadbeurt hangt de hamer een stap hoger (eigen frames per stand)
    if (this.rule?.id === 'hammerDown' && (name === 'idle' || name === 'hurt')) name += this.rule.pose;
    // Egg Hammer Tank II: zonder zijn hamer zit Eggman te schrikken
    if (this.rule?.id === 'knockOff' && this.rule.phase === 'down' && name === 'idle') name = 'open';
    // Egg Totem: de schijven die branden zijn fel, de rest is donker (eigen frames per aantal)
    if (this.rule?.id === 'feedback' && (name === 'idle' || name === 'hurt' || name === 'laugh')) name += this.rule.lit;
    // Egg Cube: de kant van de dobbelsteen die boven ligt
    if (this.rule?.id === 'rollDice' && (name === 'idle' || name === 'hurt' || name === 'laugh')) name += cubeLook(this.rule);
    // Egg Chaser: bij zijn laatste schild zijn zijn wielen bevroren
    if (this.rule?.id === 'frostWheels' && onLastShield(this) && (name === 'idle' || name === 'hurt' || name === 'laugh')) name += 'ice';
    // Aero Egg: zijn staart hangt los aan hem (AeroTail), dus zijn eigen frames zijn alleen de romp; neergestort ligt hij stil
    if (this.rule?.id === 'bombingRun' && (name === 'idle' || name === 'hurt' || name === 'laugh')) name = `${name === 'idle' && this.rule.phase === 'crash' ? 'wreck' : name}body`;
    // Egg Bomber Tank: zijn kanon hangt ook los (TankGun); na een bom in zijn eigen kanon is Eggman zwart van het roet, en bij zijn laatste schild zit er een gat in zijn koepel
    if (this.rule?.id === 'returnFire' && (name === 'idle' || name === 'hurt' || name === 'laugh')) name = `${name === 'idle' && this.rule.blown ? 'soot' : name}${onLastShield(this) ? 'hole' : 'body'}`;
    // Egg Saucer: zijn arm en zijn kanon hangen los (SaucerArm), dus zijn eigen frames zijn alleen de schotel. Heeft hij iemand vast, dan grijnst Eggman; na zijn zelfvernietiging is er een wrak
    if (this.rule?.id === 'bigHand' && (name === 'idle' || name === 'hurt' || name === 'laugh')) name = `${this.rule.blown ? 'dead' : name === 'idle' && this.rule.holds ? 'grip' : name}body`;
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
    const base = k === 'spd' ? v * this.spdMult : v * this.statMult * (k === 'atk' ? this.atkMult : 1), n = this.drives[k];
    return Math.floor((Math.floor(base) + DRIVE_ADD[k] * n) * (this.core[k] ?? 1));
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
  get moves(): string[] { return this.form ? [FORMS[this.form].attack] : this.learned; }
  /** al zijn eigen moves, ook als hij nu in een andere vorm zit */
  get learned(): string[] {
    const base = [...this.kit, ...this.extraMoves];
    return this.ultId && this.level >= ULTIMATE_LEVEL ? [...base, this.ultId] : base;
  }
  /** Copycat (Emerl): moves die hij tijdens het gevecht van jou leerde */
  extraMoves: string[] = [];
  /** Move Upgrades: gewone move-id -> het alternatief dat hij nu heeft (zie moveAlts.ts). */
  swaps: Record<string, string> = {};
  /** Training (training.ts): alternatieven die hij ooit kocht; die kan hij gratis weer nemen */
  owned: string[] = [];
  /** zijn gewone moves, met de upgrades erin */
  get kit(): string[] { return this.def.moves.map(m => this.swaps[m] ?? m); }
  get ultId(): string | undefined { return this.def.ultimate && (this.swaps[this.def.ultimate] ?? this.def.ultimate); }
  /** Is deze move nu gratis (Chaos Control na een KO, Super Shadow na een KO met de ultimate)? */
  isFree(m: MoveDef) {
    return (m.resets === 'anyKo' && this.chaosFree) || (m.id === this.ultId && this.ultFree);
  }
  /** In een andere vorm gaan (Super Sonic), of er weer uit. */
  enterForm(id: FormId) { this.form = id; this.formTurns = FORMS[id].turns; if (FORMS[id].debris) this.debris = MAX_DEBRIS; }
  leaveForm() { this.form = ''; this.formTurns = 0; }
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
  gainOf(m: MoveDef) { return (m.id === 'spinAttack' && this.def.spinGain ? this.def.spinGain : m.boostGain ?? 0) + (m.basic ? this.basicGainPlus : 0); }
  canUse(m: MoveDef) { return this.costOf(m) <= this.boost && !(m.guard && this.lastMove === m.id) && !this.slipped(m) && !this.tooLow(m); }
  /**
   * De Aero Egg hangt boven: een move die Boost kost en daar niet bij komt gaat nu niet. Wat ook werkt als hij mist mag nog wel (Mirage Dash,
   * Storm Front), en de gratis Attack ook: die mist, maar bouwt wel Boost op.
   */
  tooLow(m: MoveDef) { return this.skyFoe && m.power > 0 && (m.cost ?? 0) > 0 && !m.evade && !m.fillDebris && !reachesSky(this, m); }
  /**
   * Ice Paradise: dezelfde move als vorige beurt glijdt weg. De gratis basis-Attack mag wel als er niks anders te
   * betalen is (anders zit je vast).
   */
  slipped(m: MoveDef) {
    if (!this.slippery || this.lastMove !== m.id) return false;
    if ((m.cost ?? 0) > 0) return true;
    return this.moves.some(id => id !== m.id && MOVES[id] && this.costOf(MOVES[id]) <= this.boost && !(MOVES[id].guard && this.lastMove === id) && !this.tooLow(MOVES[id]));
  }
  /** hoeveel Boost deze move nu echt kost (gratis = 0) */
  paysFor(m: MoveDef) { return Math.min(this.costOf(m), this.boost); }
  spendBoost(m: MoveDef) {
    const cost = this.costOf(m);
    if (m.boostAll) this.ultSpent = Math.min(cost, this.boost);
    // Inhibitor Rings: uitgegeven Boost telt, en bij een gratis move de Boost die hij had moeten kosten
    this.boostMoved += this.isFree(m) ? m.cost ?? 0 : Math.min(cost, this.boost);
    // een gratis move is daarna weer gewoon te betalen
    if (this.isFree(m)) { if (m.resets === 'anyKo') this.chaosFree = false; else this.ultFree = false; }
    this.boost = Math.max(0, this.boost - cost);
    this.gainBoost(this.gainOf(m));
  }
  /** Heeft hij een status of een verlaagde stat (die blijven tot een Cure Ring of de zone-boss)? */
  get ailing() { return this.stun > 0 || this.iced > 0 || this.poison > 0 || this.frozen > 0 || Object.values(this.stages).some(v => v < 0); }
  /** Cure Ring / zone-boss verslagen: statussen en verlaagde stats weg (verhogingen blijven). */
  cleanse() {
    this.stun = 0; this.iced = 0; this.poison = 0; this.frozen = 0; this.shocked = 0;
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
    // Thunder Field: niks kan omhoog zolang hij onder stroom staat
    if (by > 0 && this.shocked > 0) return `${this.name}'s ${STAGE_NAMES[k]} can't rise!`;
    // Fired Up (Knuckles): stat-verhogingen tellen dubbel
    if (by > 0 && this.def.passive?.id === 'flinch') by *= 2;
    const before = this.stages[k];
    // (stond hij al boven zijn maximum, dan blijft dat zo: omhoog gaat dan niet, omlaag wel)
    this.stages[k] = Math.max(-MAX_STAGE, Math.min(Math.max(this.stageMax(k), before), before + by));
    if (this.stages[k] === before) return `${this.name}'s ${STAGE_NAMES[k]} won't go any ${by > 0 ? 'higher' : 'lower'}!`;
    if (by < 0) ruleDebuff(this);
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
/** Power van een move nu, met Move Polish en Chaos Fusion erbij. */
export function movePower(m: MoveDef, user: Fighter, target?: Fighter) {
  const p = rawPower(m, user, target);
  return p > 0 ? Math.round((p + (user.polish[m.id] ?? 0) * polishStep(m)) * fusionOf(user, m)) : p;
}
export const fusionOf = (f: Fighter, m: MoveDef) => f.fused.includes(m.id) ? FUSION : 1;
/** Wat de move extra kreeg, voor in het Fight-menu: "POLISH +16", "FUSED x1.5", of allebei: "PWR +16 x1.5" (leeg = niks). Hooguit 12 tekens: ernaast zit het terug-knopje. */
export function polishLabel(f: Fighter, m: MoveDef) {
  const add = (f.polish[m.id] ?? 0) * polishStep(m), fused = f.fused.includes(m.id);
  return add && fused ? `PWR +${add} x${FUSION}` : add ? `POLISH +${add}` : fused ? `FUSED x${FUSION}` : '';
}
function rawPower(m: MoveDef, user: Fighter, target?: Fighter) {
  if (user.form && m.id === FORMS[user.form].attack) return FORMS[user.form].powers[formTurn(user)];
  if (m.scaling === 'speed' && target) return speedPower(user.spd, target.spd, m.speedTable);
  if (m.scaling === 'stages') return stagesPower(m.power, user);
  if (m.scaling === 'atk') return Math.min(STAGES_POWER_MAX, m.power + (m.atkStep ?? STAGES_POWER_STEP) * Math.max(0, user.stage('atk')));
  // (Teleport Dash: ook per brokstuk)
  if (m.basic) return (m.power + (user.spinChip ? MOVE_CHIP_POWER : 0) + user.basicPlus + (m.perDebris ?? 0) * user.debris) * (m.dodgeDouble && user.dodged ? 2 : 1);
  // Super Barrage: 50 + 25 per betaalde Boost
  if (m.boostAll) return m.boostAll.base + m.boostAll.per * (user.ultSpent || Math.max(m.boostAll.min, Math.min(MAX_BOOST, user.boost)));
  // Copter Dive: dubbel tegen een gedebuffde vijand; Thunder Shoot: dubbel onder de helft
  if (m.healPower) return m.power + Math.min(HEAL_POWER_MAX, m.healPower * user.healCount);
  if (m.perDebuff && target) return m.power + Math.min(PER_DEBUFF_MAX, m.perDebuff * debuffSteps(target));
  if (m.debuffDouble && target && isDebuffed(target)) return m.power * 2;
  // Psycho Smash, Meteor Smash: per brokstuk harder
  if (m.perDebris) return m.power + m.perDebris * debrisFor(user, m);
  if (m.thunder && target && target.hp < target.maxHp * THUNDER_SPLIT) return m.power * 2;
  return m.power;
}

export interface HitResult { damage: number; crit: boolean; missed: boolean; effect: number; }

/**
 * Een insta-kill (Hammer Down): raakt hij, dan is het KO. Geen schild, relic, brokstuk of tweede kans maakt hem zachter
 * (Duncan, 21 dec 2026: met een relic overleefde je hem). Alleen ontwijken, missen of Guard helpt.
 */
export const isKo = (m: MoveDef) => (m.fixedFrac ?? 0) >= 1;
/** Mist deze move nooit, ook niet met een lage ACC? (ultimates, en wat "never misses" zegt: de aanvallen van een super form, de duik van Maximum Heat) */
export const neverMisses = (m: MoveDef) => (m.cost ?? 0) >= MAX_BOOST || !!m.sure;
/** Komt deze move bij een Aero Egg die boven hangt? Alleen FLY-moves, en alles wat nooit mist (ultimates, team moves, de aanvallen van een super form). */
export const reachesSky = (f: Fighter, m: MoveDef) => moveType(f, m) === 'fly' || neverMisses(m);
/** Gaat deze klap onder hem door? (hij hangt boven, en de move komt daar niet) */
export const passesUnder = (f: Fighter, target: Fighter, m: MoveDef) => isHigh(target) && !reachesSky(f, m);
/** De kans in % dat deze move raakt, met zijn ACC van nu (ontwijken telt niet mee). */
export const hitChance = (f: Fighter, m: MoveDef) => Math.min(100, neverMisses(m) ? 100 : m.accuracy * stageMultiplier(f.stage('acc')));
/** Pokémon-achtige damage-formule, versimpeld. */
export function calcHit(attacker: Fighter, target: Fighter, move: MoveDef, rng: () => number = Math.random, bonusCrit = 0, dmgMult = 1): HitResult {
  let effect = typeMultiplier(moveType(attacker, move), target.type);
  // een Aero Egg die boven hangt: daar komt alleen een FLY-move bij, of iets wat nooit mist
  if (passesUnder(attacker, target, move)) return { damage: 0, crit: false, missed: true, effect };
  // ultimates (hele Boost-meter) raken altijd, ook met een ACC-verlaging; andere moves niet
  const accuracy = move.accuracy * stageMultiplier(attacker.stage('acc')), sure = neverMisses(move);
  const misses = () => !sure && !attacker.has('lockOn') && rng() * 100 >= accuracy;
  // vaste schade (een bom mist nooit, van Kiki niet en van de Egg Cube niet; de klap van een andere boss wel, met een lagere ACC)
  if (move.fixedFrac) {
    const missed = !!move.rule && move.rule !== 'blast' && misses();
    return { damage: missed ? 0 : Math.max(1, Math.ceil(target.maxHp * move.fixedFrac)), crit: false, missed, effect: 1 };
  }
  if (misses()) return { damage: 0, crit: false, missed: true, effect };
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
  const exposed = target.superTurns > 0 ? target.superTaken : 1;
  // bevroren: doet minder schade
  const ice = attacker.frozen > 0 ? FREEZE_DMG : 1;
  // een Eggman-boss met een regel: minder schade tijdens het opladen, meer in de beurt van de klap; en de Egg Ball slaat harder hoe sneller hij rolt
  const dmg = base * roll * effect * speedBonus(attacker, target) * exposed * ice * ruleTaken(target) * ruleDeals(attacker, target) * dmgMult * (crit ? critMult(attacker) : 1);
  return { damage: Math.max(1, Math.floor(dmg)), crit, missed: false, effect };
}

// Rewards staan in rewards.ts.

/**
 * Boss-schilden, zoals in PokéRogue: de HP-balk is verdeeld in `segments` stukken. Een klap die over een grens
 * gaat, stopt precies op die grens: zo breek je één schild per klap. Alleen een hele harde klap breekt er meer:
 * wat er over is moet minstens 2x een stuk zijn voor het tweede schild, 4x voor het derde, enzovoort.
 * Een gebroken schild blijft weg (`shieldsBroken`): heelt de vijand weer boven die grens, dan telt hij niet meer.
 * Geeft de echte schade terug en hoeveel schilden er braken, en telt die meteen bij `target.shieldsBroken`.
 */
export function shieldCap(target: Fighter, damage: number, pierce = false): { damage: number; broken: number } {
  const n = target.segments;
  if (n < 2 || damage <= 0) return { damage, broken: 0 };
  const size = target.maxHp / n;
  const thr = (k: number) => Math.round(size * k);
  // eerstvolgende grens onder de huidige HP, van de schilden die nog heel zijn
  let k0 = 0;
  for (let k = n - 1 - target.shieldsBroken; k >= 1; k--) if (thr(k) < target.hp) { k0 = k; break; }
  if (k0 === 0 || target.hp - damage > thr(k0)) return { damage, broken: 0 };
  // `pierce` (team ults, Duncan 19 dec 2026: soms deden ze bijna niks omdat ze op een schild stopten): de hele klap komt
  // door, en elk schild waar hij overheen gaat breekt
  if (pierce) {
    const after = target.hp - damage;
    let low = k0;
    while (low > 1 && thr(low - 1) >= after) low--;
    target.shieldsBroken = Math.min(n - 1, n - low);
    return { damage, broken: k0 - low + 1 };
  }
  const extra = damage - (target.hp - thr(k0));
  let bypass = 0;
  while (bypass < k0 && extra >= Math.round(size * 2 ** (bypass + 1))) bypass++;
  const landAt = bypass >= k0 ? 0 : thr(k0 - bypass);
  // alles vanaf grens k0 - bypass is nu kapot (ook een grens waar gif of terugslag hem eerder al onder bracht)
  target.shieldsBroken = Math.min(n - 1, n - k0 + bypass);
  return { damage: Math.min(damage, target.hp - landAt), broken: bypass + 1 };
}

/**
 * De hamer van de Egg Hammer Tank II (bossRules.ts, KNOCK): even sterk als de tank, met een deel van zijn HP en zijn eigen schilden.
 * `extraShields`: wat een relic de boss erbij gaf (Chaos Emerald Replica), dat geldt ook voor de hamer. Elke keer dat Eggman hem
 * opnieuw bouwt is het een nieuwe: volle HP en schilden, en zijn ATK begint weer op +3. `startHammerTank`: het begin van het gevecht,
 * dan krijgt ook de tank zijn HP (`heroes`: met hoeveel helden je begint).
 */
export function startHammerTank(tank: Fighter, heroes: number, extraShields = 0): Fighter {
  tank.hpMult *= KNOCK.tankHp * (heroes < 2 ? KNOCK.alone : 1);
  tank.hp = tank.maxHp;
  return makeHammer(tank, extraShields);
}
export function makeHammer(tank: Fighter, extraShields = 0): Fighter {
  const h = new Fighter('eggHammer', tank.level);
  h.statMult = tank.statMult; h.atkMult = tank.atkMult; h.spdMult = tank.spdMult;
  h.hpMult = tank.hpMult * KNOCK.hammerHp;
  h.segments = KNOCK.shields + Math.max(0, extraShields);
  h.stages.atk = KNOCK.atk;
  h.hp = h.maxHp;
  return h;
}

/** Deel 2 van de eindbaas: even sterk als Super Egg Robo Z, met een deel van zijn HP (bossRules.ts, FISTS). */
function hyperPart(robo: Fighter, id: string, hp: number) {
  const f = new Fighter(id, robo.level);
  f.statMult = robo.statMult; f.atkMult = robo.atkMult; f.spdMult = robo.spdMult;
  f.hpMult = robo.hpMult * hp;
  f.hp = f.maxHp;
  return f;
}
/** De twee vuisten van de Hyper Eggrobo. `extraShields`: wat de Chaos Emerald Replica de boss erbij gaf, dat geldt voor elke vuist. */
export function makeFists(robo: Fighter, extraShields = 0): [Fighter, Fighter] {
  const fist = (id: string, kind: FistKind) => {
    const f = hyperPart(robo, id, FISTS.hp);
    f.segments = FISTS.shields + Math.max(0, extraShields);
    f.rule = { ...startRule('twoFists'), fist: kind };
    return f;
  };
  return [fist('smashFist', 'smash'), fist('jammerFist', 'jam')];
}
/** Eggman zelf in zijn open cockpit: een gewone HP-balk zonder schilden, en FISTS.turns beurten op de klok. */
export function makeLastEggman(robo: Fighter): Fighter {
  const f = hyperPart(robo, 'hyperEggman', FISTS.eggHp);
  f.rule = { ...startRule('lastStand'), left: FISTS.turns };
  return f;
}
/** De laatste vuist: zijn klap zet een van je verhoogde stats terug op 0. Geeft terug welke (undefined = er stond niks omhoog). */
export function resetRaise(f: Fighter, rng: () => number = Math.random): StageKey | undefined {
  const up = (Object.keys(f.stages) as StageKey[]).filter(k => f.stages[k] > 0), k = up[Math.floor(rng() * up.length)];
  if (k) f.stages[k] = 0;
  return k;
}

/** Vanaf zoveel schilden (bosses, geen rivals) krijgt het laatste schild de grote ENRAGE!-balk. */
export const LAST_SHIELD_FROM = 3;
/** Zit deze boss op zijn laatste schild? (dan verandert er iets aan zijn regel, zie bossRules.ts) */
export const onLastShield = (f: Fighter) => f.segments >= LAST_SHIELD_FROM && f.shieldsBroken >= f.segments - 1;
export const SHIELD_STATS = ['atk', 'def', 'spd'] as const;
/**
 * Gebroken schilden maken een boss of rival kwaad (zoals in PokéRogue): per schild +1 op ATK, DEF of SPD, random uit de
 * stats die nog niet op hun max staan. Aanroepen ná de klap (`target.hp` is de HP van nu). Super Egg Robo Z
 * ook, boven op zijn fases. Geeft terug welke stats hoeveel omhoog moeten, en of het laatste schild weg is.
 */
export function shieldRage(target: Fighter, broken: number, rng: () => number = Math.random): { raises: Array<[StageKey, number]>; last: boolean } {
  // (een onderdeel van een boss wordt niet kwaad: de hamer van de Hammer Tank groeit al elke beurt)
  if (!broken || target.fainted || target.segments < 2 || target.def.part) return { raises: [], last: false };
  // (het laatste schild breekt maar één keer: dan staan er nog segments - 1 kapot, en vóór deze klap nog niet)
  const all = target.segments - 1, last = target.segments >= LAST_SHIELD_FROM && target.shieldsBroken >= all && target.shieldsBroken - broken < all;
  const raises: Array<[StageKey, number]> = [], stats: ReadonlyArray<typeof SHIELD_STATS[number]> = target.rule ? BOSS_RULES[target.rule.id].rage : SHIELD_STATS;
  for (let i = 0; i < broken; i++) {
    const open = stats.filter(k => target.stages[k] + raises.filter(r => r[0] === k).reduce((n, r) => n + r[1], 0) < target.stageMax(k));
    if (!open.length) break;
    raises.push([open[Math.floor(rng() * open.length)], 1]);
  }
  return { raises, last };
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
    // status-move die niks meer doet (DEF al op +6, of een boss al op zijn maximum): door naar de volgende
    if (m.power === 0 && m.selfStages && Object.entries(m.selfStages).every(([k, v]) => (v ?? 0) <= 0 || e.stages[k as StageKey] >= e.stageMax(k as StageKey))) continue;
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
export function koMove(e: Fighter, target: Fighter, rng: () => number = Math.random, chance = 0.85, moves = e.def.moves.map(m => MOVES[m])): MoveDef | undefined {
  const mult = e.charged ? chargeMult(e) : 1;
  const dmg = (m: MoveDef) => (m.power > 0 ? calcHit(e, target, { ...m, accuracy: 100 }, () => 0.5).damage * (m.multiHit ? meanHits(m) : 1) * mult : 0);
  const ko = moves.filter(m => dmg(m) >= target.hp).sort((a, b) => dmg(a) - dmg(b))[0];
  return ko && rng() < chance ? ko : undefined;
}

/**
 * Een aanval die ook geneest (Hammer Twirl) doet dat bij een vijand maar voor zoveel: jou kost hij 2 Boost, een vijand niks, dus rival-Amy (en Emerl of Gemerl
 * met haar move) kon elke beurt 25% terugpakken. Met weinig schade kreeg je haar dan nooit klein.
 */
export const FOE_SELF_HEAL = 0.4;
/** Een vijand betaalt geen Boost. Een move die jou zoveel Boost of meer kost doet hij daarom nooit twee beurten achter elkaar (Chaos Control van boss-Shadow). */
export const FOE_REST_COST = 4;
export function rivalMove(e: Fighter, target: Fighter, rng: () => number = Math.random): MoveDef {
  const rested = (m: MoveDef) => (m.cost ?? 0) < FOE_REST_COST || m.id !== e.lastMove;
  const moves = [...e.def.moves, ...e.extraMoves].map(m => MOVES[m]).filter(m => (!m.windup || !e.def.ultimate) && rested(m));
  // verwachte schade (Knuckle Punch raakt gemiddeld ~3 keer)
  const dmg = (m: MoveDef) => (m.power > 0 ? calcHit(e, target, { ...m, accuracy: 100 }, () => 0.5).damage * (m.multiHit ? meanHits(m) : 1) : 0);
  const attacks = moves.filter(m => m.power > 0 || m.scaling).sort((a, b) => dmg(b) - dmg(a));
  const heal = moves.find(m => m.heal);
  if (heal && e.hp < e.maxHp * 0.4 && rng() < 0.7) return heal;
  const ko = koMove(e, target, rng, undefined, e.def.moves.map(m => MOVES[m]).filter(rested));
  if (ko) return ko;
  // opgeladen (Boost Bandit): dan de hardste klap
  if (e.charged && attacks.length) return attacks[0];
  // stat-moves (Glide Attack, Piko Hammer, Beauty Shock) vroeg in het gevecht, zolang ze nog iets doen
  const setup = attacks.find(m => e.foeTurns <= 3 && (
    Object.entries(m.selfStages ?? {}).some(([k, v]) => (v ?? 0) > 0 && e.stages[k as StageKey] < 2) ||
    Object.entries(m.targetStages ?? {}).some(([k, v]) => (v ?? 0) < 0 && target.stages[k as StageKey] > -1)));
  if (setup && rng() < 0.6) return setup;
  const r = rng();
  return attacks[r < 0.6 ? 0 : r < 0.85 ? Math.min(1, attacks.length - 1) : Math.floor(rng() * attacks.length)] ?? moves[0] ?? MOVES[e.def.moves[0]];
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
/**
 * Spikes (Spike Mine): wie hem raakt krijgt een deel van de schade terug, maar gaat er nooit KO van. De Egg Cube op zijn stekels: elke klap kost
 * een vast deel van je max-HP. Een counter niet (daar kies je niet voor), een super form voelt er niks van (die is in de games ook
 * onschendbaar), en bij de klap die hem neerslaat is het voorbij.
 */
export function spikeRecoil(target: Fighter, attacker: Fighter, dealt: number, counter = false) {
  if (dealt <= 0 || attacker.fainted) return 0;
  if (onSpikes(target)) return counter || attacker.form || target.fainted ? 0 : Math.max(0, Math.min(attacker.hp - 1, Math.ceil(attacker.maxHp * DICE.spikes)));
  if (target.def.trait !== 'spikes') return 0;
  return Math.max(0, Math.min(attacker.hp - 1, Math.max(1, Math.floor(dealt * SPIKE_RECOIL))));
}
export function poisonDamage(f: Fighter) { return Math.max(1, Math.floor(f.maxHp * POISON_FRAC)); }

// ---------------------------------------------------------------- rivals
/** Rivals zijn de uitdaging naast de bosses: 2 schilden en elk een eigen truc. */
export const RIVAL_SHIELDS = 2;
export type RivalTraitId = 'headStart' | 'overcharge' | 'ironWill' | 'chaoRevival' | 'warmedUp' | 'boostBandit' | 'copycat';
export interface RivalTraitDef { id: RivalTraitId; name: string; desc: string; /** zo kort mogelijk, voor de tooltip */ short: string; }
export const RIVAL_TRAITS: Record<string, RivalTraitDef> = {
  sonic:    { id: 'headStart', name: 'Head Start', desc: 'Attacks once before the fight starts.', short: 'Free attack before the fight.' },
  tails:    { id: 'overcharge', name: 'Overcharge', desc: 'Charges up below half HP. On the next turn, Thunder Shoot strikes first and stuns you.', short: 'Below 50% HP: ultimate next turn.' },
  knuckles: { id: 'ironWill', name: 'Iron Will', desc: 'Survives one KO with 1 HP.', short: 'Survives one KO with 1 HP.' },
  cream:    { id: 'chaoRevival', name: 'Chao Revival', desc: "Revives once with 50% HP and lowers your team's ATK by 2.", short: 'Revives once; your ATK -2.' },
  amy:      { id: 'warmedUp', name: 'Warmed Up', desc: 'Starts the fight with ATK +1.', short: 'Starts with ATK +1.' },
  emerl:    { id: 'copycat', name: 'Copycat', desc: 'Copies your leader and learns up to 2 of the moves you use.', short: 'Learns the moves you use.' },
  rouge:    { id: 'boostBandit', name: 'Boost Bandit', desc: 'Steals 3 Boost at the start of the fight, and each hit has a 50% chance to steal 1 more. At 3 stolen Boost, her next attack deals 2x damage.', short: 'Steals Boost. At 3: next hit 2x.' },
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
  // Psychokinesis (Silver): wat hij uit vijanden haalde blijft van hem
  else if (f.def.passive?.id === 'psychokinesis') for (const k of ['atk', 'def', 'spd'] as const) out[k] = Math.max(0, f.stages[k]);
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
