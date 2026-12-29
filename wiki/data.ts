// ---------------------------------------------------------------------------
// Wat de wiki uit de game haalt, klaar om te laten zien: helden met hun stats, de boss van elke zone, wanneer een zone komt, en de datum.
// Alles komt uit src/data, dus na elke build kloppen de cijfers weer.
// ---------------------------------------------------------------------------
import { ALTS } from '../src/data/moveAlts';
import { BOSS_RULES } from '../src/data/bossRules';
import { FIGHTERS, Fighter, MOVES, ULTIMATE_LEVEL, beaterOf, type BaseType, type FighterType } from '../src/data/fighters';
import { PATCH } from '../src/data/patchNotes';
import { RELICS, type RelicDef } from '../src/data/relics';
import { FINAL_BOSS_SHIELDS, FINAL_WAVE, MAIN_BOSS_SHIELDS, WAVES_PER_ZONE, ZONES, ZONE_BOSS_SHIELDS, ZONE_POOLS, ZONE_START, isMainBossWave, levelCap } from '../src/data/zones';
import { BOSS_GUIDES, type BossGuide } from './content/bosses';
import { HERO_GUIDES } from './content/heroes';
import { SECRETS, slugOf, titleCase, type Secret } from './html';

/** De game staat een map boven de wiki. */
export const GAME = '@/../';
/** "28 DEC 2026" -> "28 Dec 2026": de datum van de laatste patch. */
export const UPDATED = titleCase(PATCH.date);
export const PATCH_NAME = titleCase(PATCH.name);

// ---------------------------------------------------------------- helden
export const HERO_IDS = Object.keys(HERO_GUIDES);
export const heroPath = (h: string) => `heroes/${HERO_GUIDES[h].slug ?? h}/`;
/** Alle moves van een held: Attack, zijn twee moves en zijn ultimate. */
export const heroMoves = (h: string) => [...FIGHTERS[h].moves, FIGHTERS[h].ultimate!];
/** De nieuwe versies van een move, uit de training. */
export const newVersions = (h: string, move: string) => Object.entries(ALTS).filter(([, a]) => a.hero === h && a.of === move);

export const STATS: Array<[string, 'maxHp' | 'atk' | 'dfn' | 'spd']> = [['HP', 'maxHp'], ['ATK', 'atk'], ['DEF', 'dfn'], ['SPD', 'spd']];
/** Je begint op level 5, en hoger dan de level cap van de laatste zone kom je bijna niet. Het schuifje begint waar je ultimate opengaat. */
export const LEVEL = { min: 5, max: levelCap(FINAL_WAVE), start: ULTIMATE_LEVEL };
export function statsAt(hero: string, level: number): number[] {
  const f = new Fighter(hero, level);
  return STATS.map(([, k]) => f[k]);
}
/** De hoogste van alle helden op het hoogste level: zo lang is een volle balk. */
export const STAT_MAX = STATS.map((_, i) => Math.max(...HERO_IDS.map(h => statsAt(h, LEVEL.max)[i])));

// ---------------------------------------------------------------- zones
export const ZONE_IDS = [...ZONE_START, ...ZONE_POOLS.flat(2)];
export const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));
export const zonePath = (z: string) => `zones/${slugOf(zoneById[z].name)}/`;

/** De groepen van een run: zones die op een vaste plek komen, en waar je kiest. `from` en `to` zijn de plekken (1 = je eerste zone). */
export interface Stretch { from: number; to: number; zones: string[] }
export const STRETCHES: Stretch[] = [...ZONE_START.map(z => [z]), ...ZONE_POOLS.map(p => p.flat())].reduce<Stretch[]>((all, zones) => {
  const from = (all[all.length - 1]?.to ?? 0) + 1;
  return [...all, { from, to: from + zones.length - 1, zones }];
}, []);
export const stretchOf = (z: string) => STRETCHES.find(s => s.zones.includes(z))!;
/** "21-50": de waves waarin deze zone kan komen. */
export const wavesOf = (s: Stretch) => `${(s.from - 1) * WAVES_PER_ZONE + 1}-${s.to * WAVES_PER_ZONE}`;
const ORDER = ['', 'first', 'second', 'third'];
const nth = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;
/** "Your 3rd, 4th or 5th zone" */
export function placeOf(z: string): string {
  const { from, to } = stretchOf(z);
  if (from === to) return `Always your ${ORDER[from] ?? nth(from)} zone`;
  const places = Array.from({ length: to - from + 1 }, (_, i) => nth(from + i));
  return `Your ${places.slice(0, -1).join(', ')} or ${places[places.length - 1]} zone`;
}

// ---------------------------------------------------------------- bosses
export const bossPath = (b: BossGuide) => `bosses/${b.slug}/`;
export const bossOf = (zone: string) => BOSS_GUIDES.find(b => b.zone === zone)!;
/** Op welke wave je hem tegenkomt: wave 10 in de eerste zone, daarna de main boss-wave van de groep waar zijn zone in zit. */
export function waveOf(b: BossGuide): number {
  if (b.secret === 'final') return FINAL_WAVE;
  const { from, to } = stretchOf(b.zone), ends = Array.from({ length: to - from + 1 }, (_, i) => (from + i) * WAVES_PER_ZONE);
  return ends.find(isMainBossWave) ?? ends[0];
}
export function shieldsOf(b: BossGuide): string {
  const own = b.secret === 'final' ? FINAL_BOSS_SHIELDS : BOSS_RULES[b.rule].shields ?? (isMainBossWave(waveOf(b)) ? MAIN_BOSS_SHIELDS : ZONE_BOSS_SHIELDS);
  return b.shields2 ? `${own} + ${b.shields2}` : `${own}`;
}
export const typesOf = (b: BossGuide): BaseType[] => [BOSS_RULES[b.rule].type, ...(b.type2 ? [b.type2] : [])];
/** Welke types je mee wilt nemen: die winnen van de zijne. */
export const bring = (types: FighterType[]) => types.map(t => beaterOf(t)!);

/** Nieuw in de laatste patch: die krijgen een NEW-sticker, en staan op de voorpagina. */
export const isNew = (zone: string) => PATCH.bosses.some(p => p.zone === zone);
export const NEW_BOSSES = BOSS_GUIDES.filter(b => isNew(b.zone));

// ---------------------------------------------------------------- relics
/** Alle relics. De Gizoid Core zit er drie keer in (voor elk type een), op de wiki is dat er één. */
export const RELIC_ROWS: RelicDef[] = Object.values(RELICS).filter(r => r.id !== 'gizoidFly' && r.id !== 'gizoidPower');
export const relicIcon = (r: RelicDef) => (r.icon[0] === 'shard' ? 'shard' : r.icon.filter(Boolean).join('__'));

// ---------------------------------------------------------------- spoilers
const heroesOf = (s: Secret) => HERO_IDS.filter(h => HERO_GUIDES[h].secret === s);
const finalBosses = BOSS_GUIDES.filter(b => b.secret === 'final');
/** De namen die een geheim verklappen, de langste eerst. */
export const SECRET_NAMES: Record<Secret, string[]> = {
  shadow: ['Super Shadow', ...heroesOf('shadow').map(h => FIGHTERS[h].name)],
  silver: heroesOf('silver').map(h => FIGHTERS[h].name),
  final: finalBosses.flatMap(b => [b.name, ...(b.part2 ? [b.part2.name] : [])]),
};
/** Ook zijn moves, zijn passive en zijn eigen relic horen erbij. (Een boss heeft geen eigen woorden: "Two Fists" zegt zonder naam niks.) */
export const SECRET_WORDS = Object.fromEntries(SECRETS.map(s => [s, [...SECRET_NAMES[s], ...heroesOf(s).flatMap(h => [
  FIGHTERS[h].passive!.name,
  ...heroMoves(h).filter(m => m !== 'spinAttack').map(m => MOVES[m].name),
  ...Object.entries(ALTS).filter(([, a]) => a.hero === h).map(([m]) => MOVES[m].name),
  ...Object.values(RELICS).filter(r => r.hero === h).map(r => r.name),
])]])) as Record<Secret, string[]>;
/** Verklapt deze tekst een geheim, en welk? */
export const secretIn = (text: string): Secret | undefined => SECRETS.find(s => SECRET_WORDS[s].some(w => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)));
