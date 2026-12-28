// ---------------------------------------------------------------------------
// Zones: elke zone duurt WAVES_PER_ZONE waves en heeft eigen badniks + achtergrond.
// De laatste wave van een zone is de zone-boss (Chaos Angel-achtergrond) en levert
// een Chaos Emerald op. Halverwege komt een sterkere "elite" badnik.
// ---------------------------------------------------------------------------

export const WAVES_PER_ZONE = 10;

import type { CounterId, StageKey } from './fighters';

/** Zone-effect: geldt zolang je in de zone bent (docs/design/mechanics.md §12.1). */
export interface ZoneEffect {
  name: string;
  desc: string;
  color: string;
  /** korte versie voor het label onder de wave-titel */
  short: string;
  /** welk effect het is (de regels staan in zoneFx.ts) */
  kind: 'heat' | 'gacha' | 'groove' | 'frostbite' | 'mirror' | 'wind';
  /** vaste stages op je team (geen enkel effect gebruikt ze nu nog) */
  stages?: Partial<Record<StageKey, number>>;
  /** schade per beurt als deel van je max-HP (1/16 = 0.0625) */
  burn?: number;
}

export const EFFECTS = {
  heat:      { kind: 'heat', name: 'HEAT', short: 'BURN', desc: 'Burns 1/16 HP each turn', color: '#ff8a3a', burn: 1 / 16 },
  gacha:     { kind: 'gacha', name: 'GACHAPOP', short: '', desc: 'Every wave the gacha machine drops a ball: rings, a team buff, or one of Eggman\'s tricks', color: '#ff7ad0' },
  groove:    { kind: 'groove', name: 'GROOVE', short: '', desc: 'Every turn everyone gets a note. Collect all 4 without switching for an Encore (an extra turn)', color: '#c08aff' },
  frostbite: { kind: 'frostbite', name: 'FROSTBITE', short: '', desc: 'After 5 turns on the field your character freezes (KO). Switch out to warm up: +2 per turn on the bench', color: '#9ad8ff' },
  mirror:    { kind: 'mirror', name: 'MIRROR ICE', short: '', desc: 'No move twice in a row, and stat changes from moves are mirrored to the other side', color: '#bff0ff' },
  wind:      { kind: 'wind', name: 'WINDS', short: '', desc: 'Every 3-4 turns a strong gust blows your character out and a random teammate in', color: '#e8eef8' },
} satisfies Record<string, ZoneEffect>;

/** Eén regel per effect voor How to Play. */
export const ZONE_HELP: Record<ZoneEffect['kind'], string> = {
  heat: 'burns 1/16 HP a turn', gacha: 'gacha ball each wave', groove: 'notes, all 4 = Encore',
  frostbite: '5 turns in = frozen', mirror: 'no move repeats', wind: 'gusts swap you out',
};

/** Uitleg bij het zone-chipje (met kleur-markup, zie richText.ts). */
export const ZONE_TIP: Record<ZoneEffect['kind'], string> = {
  heat: 'The heat burns your fighter for {b}1/16 HP{/} every turn.',
  gacha: 'Every wave the gacha machine drops a ball: {n}rings{/}, a {g}team buff{/}, or one of {b}Eggman\'s tricks{/}.',
  groove: 'Every turn everyone gets a note. Collect all {n}4{/} without switching for an {g}Encore{/}: an extra turn.',
  frostbite: 'After {n}5{/} turns on the field your fighter {b}freezes (KO){/}. Switch out to warm up: {g}+2{/} per turn on the bench.',
  mirror: '{b}No move twice in a row{/}, and stat changes from moves are {s}mirrored{/} to the other side.',
  wind: 'Every {n}3-4{/} turns a strong gust {b}blows your fighter out{/} and a random teammate in.',
};

export interface ZoneDef {
  id: string;
  name: string;
  backdrop: string;   // key in BACKDROPS (src/scenes/Backdrop.ts)
  enemies: string[];
  effect?: ZoneEffect;
}

/** Alle zones in hun vaste volgorde (oude saves zonder `zoneOrder` gebruiken die nog). */
/**
 * Badniks per zone: zo veel mogelijk uit hun eigen Advance-zone. Zit hun zone niet in de game, dan de zone die er het
 * meest op lijkt (Ocean Base -> Ice Paradise, Casino Paradise -> Toy Kingdom, Cyber Track/Techno Base -> Music Plant,
 * Chaos Angel/Egg Utopia/ruimte -> Sky Canyon, Neo Green Hill/Angel Island -> Leaf Forest).
 */
export const ZONES: ZoneDef[] = [
  { id: 'route99', name: 'Route 99', backdrop: 'route99', enemies: ['beetle', 'catcopter', 'purplejet'] },
  { id: 'leafforest', name: 'Leaf Forest', backdrop: 'leafforest', enemies: ['kiki', 'leon', 'tentou', 'gamigami', 'rhinotank'] },
  { id: 'sunset', name: 'Sunset Hill', backdrop: 'sunset', enemies: ['frog', 'bee', 'mogu'] },
  { id: 'hotcrater', name: 'Hot Crater', backdrop: 'hotcrater', enemies: ['turtle', 'fireball', 'domecannon', 'hanabii', 'jelly'], effect: EFFECTS.heat },
  { id: 'toy', name: 'Toy Kingdom', backdrop: 'toy', enemies: ['pig', 'soldier', 'toycar', 'pierrot', 'slot'], effect: EFFECTS.gacha },
  { id: 'musicplant', name: 'Music Plant', backdrop: 'musicplant', enemies: ['bell', 'rabbit', 'mole', 'mouse', 'clam', 'crane', 'mantis'], effect: EFFECTS.groove },
  { id: 'twinkle', name: 'Twinkle Snow', backdrop: 'twinkle', enemies: ['penguin', 'snowman', 'mine', 'treetank'], effect: EFFECTS.frostbite },
  { id: 'iceparadise', name: 'Ice Paradise', backdrop: 'iceparadise', enemies: ['hammerhead', 'seal', 'redwalker', 'kuraa', 'senbon', 'sharkjet', 'octo', 'seaweed'], effect: EFFECTS.mirror },
  { id: 'skycanyon', name: 'Sky Canyon', backdrop: 'skycanyon', enemies: ['star', 'greybat', 'spikeorb', 'mirror', 'shellwheel', 'mosquito'], effect: EFFECTS.wind },
];

export const EMERALDS = ['red', 'blue', 'yellow', 'green', 'white', 'cyan', 'purple'] as const;

/**
 * De intro-boss op wave 10: Eggman in de Egg Hammer 3, in Route 99 zelf. Een zone-boss (4 schilden), geen main boss.
 */
export const INTRO_BOSS = 'eggman';
/**
 * HP en ATK van de boss op wave 10: dit is de knop voor hoe zwaar hij is. Het was 1,25 en 1,2, en met Hammer Down (bossRules.ts) 1 en 1. Maar toen
 * eindigde 16% van alle runs hier (zonder Knuckles 1 op de 4), terwijl zone 1 bijna niet te verliezen hoort te zijn. Met 0,65 wint 96%, in een beurt of 8
 * (sim, 27 dec 2026). ATK telt niet voor zijn klap (die is een KO).
 */
export const INTRO_BOSS_MODS = { hp: 0.65, atk: 1 };
/** De counter-trait die Eggman per machine had voordat elke machine zijn eigen regel kreeg (bossRules.ts). Alleen nog voor de vergelijking in de sim (`noBossRules`). */
export const MACHINE_COUNTER: Record<string, CounterId> = {
  route99: 'lockOn', leafforest: 'critArmor', sunset: 'quick', musicplant: 'boostJammer', toy: 'nullField',
  twinkle: 'steady', iceparadise: 'lockOn', hotcrater: 'antiHeal', skycanyon: 'hardening',
};
/**
 * Zone bosses (wave 30, 50, 70): elke run in een random volgorde, en nooit twee keer dezelfde achter elkaar.
 * (Shell Tank was vroeger de enige zone-boss; nu een gewone badnik in Hot Crater.)
 */
export const ZONE_BOSSES = ['chaos0', 'gamma', 'gemerl'];
export const ZONE_BOSS_WAVES = 3;
export function rollZoneBosses(rng: () => number = Math.random): string[] {
  const out: string[] = [];
  for (let i = 0; i < ZONE_BOSS_WAVES; i++) {
    // eerst alle bosses één keer (geschud), daarna weer random; nooit dezelfde als de vorige
    const fresh = ZONE_BOSSES.filter(b => !out.includes(b) && b !== out[i - 1]);
    const pool = fresh.length ? fresh : ZONE_BOSSES.filter(b => b !== out[i - 1]);
    out.push(pool[Math.floor(rng() * pool.length)]);
  }
  return out;
}
/**
 * Een extra zone-boss op een gewone wave (Eggman Alarm): nooit dezelfde als de vorige zone-boss
 * en ook niet de zone-boss die nog aan het eind van deze zone wacht.
 */
export function extraZoneBoss(wave: number, bosses: string[], last: string | undefined, rng: () => number = Math.random): string {
  const ahead = zoneBossFor(Math.ceil(wave / WAVES_PER_ZONE) * WAVES_PER_ZONE, bosses);
  const pool = ZONE_BOSSES.filter(b => b !== last && b !== ahead);
  const from = pool.length ? pool : ZONE_BOSSES.filter(b => b !== last);
  return from[Math.floor(rng() * from.length)] ?? ZONE_BOSSES[0];
}
/** De zone-boss van een boss-wave: wave 10 de intro-boss, 30 -> 1e, 50 -> 2e, ... */
export function zoneBossFor(wave: number, bosses: string[]): string {
  if (wave <= WAVES_PER_ZONE) return INTRO_BOSS;
  const i = Math.floor((wave - 1) / (WAVES_PER_ZONE * 2)) - 1;
  // (oude saves hebben er vier, de eerste was voor wave 10)
  const list = bosses.slice(-ZONE_BOSS_WAVES);
  return list[Math.max(0, i) % list.length] ?? ZONE_BOSSES[0];
}

/**
 * Zone-volgorde per run: Route 99 en Leaf Forest staan altijd vooraan, daarna wordt er geschud
 * binnen poules, zodat de zware zones aan het eind blijven. Een blok (array) blijft bij elkaar:
 * Music Plant en Toy Kingdom komen altijd direct na elkaar (in willekeurige volgorde).
 */
export const ZONE_START = ['route99', 'leafforest'];
export const ZONE_POOLS: Array<Array<string | string[]>> = [
  ['sunset', ['musicplant', 'toy']],   // midden
  ['twinkle', 'iceparadise'],          // midden-laat
  ['hotcrater', 'skycanyon'],          // eind
];
export const DEFAULT_ZONE_ORDER = ZONES.map(z => z.id);

export function rollZoneOrder(rng: () => number = Math.random): string[] {
  const shuffle = <T>(a: T[]) => {
    const out = [...a];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return [...ZONE_START, ...ZONE_POOLS.flatMap(pool => shuffle(pool).flatMap(u => (Array.isArray(u) ? shuffle(u) : [u])))];
}

/** Zone van een wave. `order` = de volgorde van deze run (zie rollZoneOrder). */
export function zoneForWave(wave: number, order: string[] = DEFAULT_ZONE_ORDER): ZoneDef {
  const id = order[Math.floor((wave - 1) / WAVES_PER_ZONE) % order.length];
  return ZONES.find(z => z.id === id) ?? ZONES[0];
}
export function waveInZone(wave: number) { return ((wave - 1) % WAVES_PER_ZONE) + 1; }
export function isBossWave(wave: number) { return waveInZone(wave) === WAVES_PER_ZONE; }
/** Classic mode eindigt op deze wave, met de eindbaas (Super Egg Robo Z). */
export const FINAL_WAVE = 90;
export function isFinalWave(wave: number) { return wave === FINAL_WAVE; }
export function isEliteWave(wave: number) { return waveInZone(wave) === Math.ceil(WAVES_PER_ZONE / 2); }
/** Elke tweede boss (wave 20, 40, 60, 80) is een main boss: daarna is het hele team weer fit. */
export function isMainBossWave(wave: number) { return isBossWave(wave) && wave % (WAVES_PER_ZONE * 2) === 0; }
/**
 * Main bosses: wave 20 en 60 Eggman, wave 40 en 80 Shadow (zit Shadow al in je team, dan Eggman).
 * Shadow verslaan speelt hem vrij.
 */
/**
 * Main bosses (wave 20, 40, 60, 80): altijd Eggman, behalve met een kleine kans Shadow,
 * als een legendary in Pokémon. Zit Shadow al in je team, dan is het gewoon Eggman.
 */
export const SHADOW_BOSS_CHANCE = 0.1;
export function mainBossFor(_wave: number, party: string[] = [], rng: () => number = Math.random): string {
  return !party.includes('shadow') && rng() < SHADOW_BOSS_CHANCE ? 'shadow' : 'eggman';
}
/** Vijanden (behalve rivals) worden vanaf de derde zone elke zone zoveel sterker (HP, ATK, DEF). */
export const ENEMY_ZONE_SCALING = 0.08;
/** Rings waarmee een run begint (een eerste item in de shop). */
export const START_RINGS = 100;
/**
 * Badniks (gewone waves en elites, geen bosses) hebben extra HP en ATK, zodat ze geen voer zijn.
 * Duncan koos eerst "heel zwaar", toen 1,5x HP / 1,5x ATK, en nu 1,3x HP / 1,5x ATK (badniks doen echt schade, maar
 * zijn niet te taai), met Piggy Bank tot DEF +2. Sim, 1.000 runs per team:
 *   HP 1,5x ATK 1,5x -> gem. wave 54, mediaan 50, 6% haalt wave 90, 3,7 beurten, 8,3% HP per gevecht
 *   HP 1,3x ATK 1,5x -> gem. wave 62, mediaan 59, 10% haalt wave 90, 3,4 beurten, 7,7% HP per gevecht (gekozen)
 * De schalen uit de sim (150 runs per team, nov 2026, nog zonder Kiki/Mirror/Slot), voor als we willen bijstellen:
 *   HP 1x   ATK 1x    -> 3,2 beurten, 6,0% HP-verlies per gevecht, gem. wave 86
 *   HP 1,4x ATK 1,1x  -> 3,9 beurten, 7,5%, gem. wave 73 (midden)
 *   HP 1,6x ATK 1x    -> 4,3 beurten, 7,8%, gem. wave 69
 *   HP 1,5x ATK 1,25x -> 4,0 beurten, 7,9%, gem. wave 66 (zwaar)
 *   HP 2x   ATK 1,5x  -> 4,7 beurten, 9,2%, gem. wave 46 (heel zwaar)
 */
export const BADNIK_HP_MULT = 1.3;
export const BADNIK_ATK_MULT = 1.5;
/**
 * Moeilijkheid: hoe sterk vijanden zijn. NORMAL = de game zoals hij nu live staat. HARD = de nieuwe, zwaardere
 * getallen (docs/design/difficulty.md), getuned met de sim; die komen pas live samen met de relics.
 * In de game: ?hard achter de URL. Wave 1-9 is altijd NORMAL: daar leer je het spel; vanaf de zone-boss op wave 10 telt de moeilijkheid.
 */
export interface Difficulty {
  /** badniks: HP, ATK en SPD keer dit */
  badnikHp: number; badnikAtk: number; badnikSpd: number;
  /** HP/ATK/DEF van badniks en bosses: +zoneScaling per zone, vanaf zone `scalingFrom` (1 = de eerste zone) */
  zoneScaling: number; scalingFrom: number;
  /** zone bosses en main bosses: HP en ATK keer dit */
  bossHp: number; bossAtk: number;
  /** rivals (characters): HP en ATK keer dit */
  rivalHp: number; rivalAtk: number;
  /** badnik-HP groeit zoveel per zone, vanaf zone `badnikHpFrom` (tot hoogstens `badnikHpMax`) */
  badnikHpGrow?: number; badnikHpFrom?: number; badnikHpMax?: number;
  /** badnik-ATK met een eigen groei per zone (anders: zoneScaling) */
  badnikAtkScaling?: number; badnikAtkFrom?: number;
  /** rivals (en Shadow als boss): HP/ATK/DEF +rivalScaling per zone, vanaf zone `rivalFrom` */
  rivalScaling?: number; rivalFrom?: number;
}
export const NORMAL: Difficulty = { badnikHp: 1.3, badnikAtk: 1.5, badnikSpd: 1, zoneScaling: 0.08, scalingFrom: 3, bossHp: 1, bossAtk: 1, rivalHp: 1, rivalAtk: 1 };
// getuned met de sim (dec 2026, 4000 runs, zonder relics): zone 1 ~2% dood (de boss op wave 10), zone 2-4 ~41%,
// zone 5-8 ~41%, ~12% wint. Meer HP dan ATK (alleen ATK omhoog maakte runs korter, niet spannender);
// zone bosses (~8 beurten) en main bosses (~10) zijn de muren, rivals iets minder dan eerst.
// dec 2026: badniks slaan net zo hard als op NORMAL (ATK 1,5 en +8% per zone vanaf zone 3), maar met de HP van HARD.
// Getuned MET relics (sim, 4000 runs): ~10% wint; dood in zone 2-4 ~45%, zone 5-8 ~42%. HP/DEF (en boss-ATK)
// groeien 8% per zone vanaf zone 3. Opnieuw kijken als de rest van de relics erin zit (dan wordt het makkelijker).
// (gebroken schilden maken bosses sterker, zie shieldRage; te zwaar? bossHp 1.6 was in de sim ongeveer even zwaar als ervoor)
// HARD is de standaard; ?normal in de URL geeft het oude NORMAL (zone 1 is altijd NORMAL, zie foeMods).
// 16 dec 2026, na een testrun van Duncan: gewone badniks duurden te lang (zone 2: 3,4 beurten, 36% langer dan 3). Nu hebben ze in elke
// zone de HP van zone 1 (1,3; vanaf zone 5 +0,04 per zone) en slaan ze harder (1,9 in plaats van 1,5). Een gevecht duurt 2 a 3 beurten.
// 27 dec 2026, de balansronde met alle nieuwe bosses erin (docs/design/difficulty.md): de sim-speler koos sinds 13 dec altijd eerst de Mimic Chip, dus de game
// leek veel zwaarder dan hij was (7% wint, in het echt 35%). Bosses gingen van HP 1,8 en ATK 1,3 naar 2,4 en 1,5, en rivals van HP 1,2 naar 1,7, en ze groeien nu
// ook per zone mee. Nu wint 14%, en de runs eindigen voor 4% in zone 1, 38% in zone 2-4, 34% in zone 5-8 en 10% in de laatste zone. De badniks bleven zoals ze waren.
export const HARD: Difficulty = { badnikHp: 1.3, badnikHpGrow: 0.04, badnikHpFrom: 5, badnikAtk: 1.9, badnikSpd: 1.25, zoneScaling: 0.08, scalingFrom: 3, bossHp: 2.4, bossAtk: 1.5, rivalHp: 1.7, rivalAtk: 1,
  rivalScaling: 0.08, badnikAtkScaling: 0.08, badnikAtkFrom: 3 };
const normalFlag = () => { try { return new URLSearchParams(window.location.search).has('normal'); } catch { return false; } };
/** de actieve moeilijkheid (de sim zet hier zijn experimenten in) */
export const DIFF: Difficulty = { ...(typeof window !== 'undefined' && normalFlag() ? NORMAL : HARD) };
export type FoeKind = 'badnik' | 'boss' | 'rival';
/** Vermenigvuldigers voor een vijand op deze wave. */
export function foeMods(wave: number, kind: FoeKind, d: Difficulty = DIFF) {
  // zone 1 (ook de boss op wave 10) altijd NORMAL: zone 1 is niet te verliezen, HARD begint in zone 2
  const dd = wave <= WAVES_PER_ZONE ? NORMAL : d;
  const zone = Math.floor((wave - 1) / WAVES_PER_ZONE) + 1;
  const stat = kind === 'rival' ? 1 + (dd.rivalScaling ?? 0) * Math.max(0, zone - (dd.rivalFrom ?? dd.scalingFrom) + 1) : 1 + dd.zoneScaling * Math.max(0, zone - dd.scalingFrom + 1);
  if (kind === 'badnik') {
    // eigen ATK-groei: zo dat ATK (= stat x atk) groeit met badnikAtkScaling in plaats van zoneScaling
    const atkGrow = dd.badnikAtkScaling === undefined ? stat : 1 + dd.badnikAtkScaling * Math.max(0, zone - (dd.badnikAtkFrom ?? dd.scalingFrom) + 1);
    const hp = Math.min(dd.badnikHpMax ?? Infinity, dd.badnikHp + (dd.badnikHpGrow ?? 0) * Math.max(0, zone - (dd.badnikHpFrom ?? 2) + 1));
    return { stat, hp, atk: dd.badnikAtk * atkGrow / stat, spd: dd.badnikSpd };
  }
  if (kind === 'boss') return { stat, hp: dd.bossHp, atk: dd.bossAtk, spd: 1 };
  return { stat, hp: wave <= WAVES_PER_ZONE ? FIRST_RIVAL_HP : dd.rivalHp, atk: dd.rivalAtk, spd: 1 };
}
export function enemyScaling(wave: number) {
  const zone = Math.floor((wave - 1) / WAVES_PER_ZONE);
  return 1 + ENEMY_ZONE_SCALING * Math.max(0, zone - 1);
}
/**
 * Shadow als boss: zijn HP (boven op bossHp) en ATK keer dit, en op wave 20 allebei nog eens keer `first`. Verder groeit hij per zone mee zoals de rivals
 * (rivalScaling). Zo is hij overal ongeveer even zwaar als Eggman op die wave (sim, 27 dec 2026: 85%, 83%, 84% en 81% wint op wave 20, 40, 60 en 80). Eerst was
 * hij op wave 20 een loterij (59%, een starter-team minder dan de helft).
 */
export const SHADOW_BOSS = { hp: 1.4, atk: 0.7, first: 0.75 };
export const shadowBossMods = (wave: number) => { const x = wave <= WAVES_PER_ZONE * 2 ? SHADOW_BOSS.first : 1; return { hp: SHADOW_BOSS.hp * x, atk: SHADOW_BOSS.atk * x }; };
/** Boss-schilden (stukken HP-balk): zone-bosses en main bosses. */
export const ZONE_BOSS_SHIELDS = 4;
export const MAIN_BOSS_SHIELDS = 5;
/** De eindbaas: 6 schilden, elke 2 gebroken schilden een nieuwe fase (3 fases). */
export const FINAL_BOSS_SHIELDS = 6;
/** Super Egg Robo Z: iets minder HP maar hardere klappen dan de groei zou geven. Na hem komt de Hyper Eggrobo nog, en die krijgt een deel van deze HP (FISTS in
 *  bossRules.ts): samen ongeveer 14 beurten, en 60% van wie hier komt wint (sim, 27 dec 2026; met 0,55 was dat 78%). */
export const FINAL_BOSS_HP = 0.9;
export const FINAL_BOSS_ATK = 1.3;
/** Na een main boss staat iedereen op minstens zoveel Boost. */
export const MAIN_BOSS_BOOST = 3;

/**
 * Rivals: altijd op wave 5, 15, 25, 35, ... (de 5e wave van elke zone). Elites zijn uit de game (dec 2026):
 * rivals zijn interessanter om tegen te vechten. Rivals staan niet boven je level.
 */
export const FIRST_RIVAL_WAVE = 5;
export const RIVAL_CHANCE = 1;
/** De rival in zone 1 (wave 5) is zachter: geen counter-trait en zoveel levels lager (zone 1 is niet te verliezen). */
export const FIRST_RIVAL_LEVEL_DOWN = 2;
/** ... maar hij heeft wel evenveel extra HP als de andere rivals: anders is Emerl al weg voordat hij een move van je heeft gekopieerd (3 beurten in plaats van 2). */
export const FIRST_RIVAL_HP = 1.7;
export function canHaveRival(wave: number) { return wave >= FIRST_RIVAL_WAVE && isEliteWave(wave); }
export function rivalChance(wave: number) {
  if (isBossWave(wave) || wave < FIRST_RIVAL_WAVE) return 0;
  return isEliteWave(wave) ? RIVAL_CHANCE : 0;
}
/** Rivals staan op jouw niveau (de schilden maken ze al zwaarder). */
export function rivalLevelBonus(_wave: number) { return 0; }

/** Level van een vijand op deze wave (bosses, extra zone-bosses en elites +2). */
export function foeLevelFor(wave: number, big = false) { return 4 + Math.floor(0.65 * (wave - 1)) + (big ? 2 : 0); }
/** Level cap: het hoogste vijand-level van de zone (de zone-boss) + 3. EXP daarboven vervalt; level-up items gaan er wel overheen. */
export const LEVEL_CAP_MARGIN = 3;
export function levelCap(wave: number) {
  const zoneEnd = Math.ceil(Math.max(1, wave) / WAVES_PER_ZONE) * WAVES_PER_ZONE;
  return foeLevelFor(zoneEnd, true) + LEVEL_CAP_MARGIN;
}
