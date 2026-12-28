/**
 * Een rank per wave, uitbetaald per zone (Duncans idee, 19 dec 2026; ontwerp in docs/design/rings.md).
 * S = binnen de par en de vijand heeft niemand van je team geraakt, A = binnen de par, B = gewonnen, C = iemand ging KO.
 * Duo battles (Duncan): SS = de vijanden raakten je niet (5 punten), S = binnen 2 beurten, A = binnen 3, B = gewonnen.
 * Zo is een duo kiezen ook om de punten de moeite waard, niet alleen om de EXP.
 * De punten van een zone (SS 5, S 3, A 2, B 1, C 0) betalen rings als je de Sonic Factory in komt, met de Ring Bank erbij.
 * De game (BattleScene) en de sim (sim/engine.ts) gebruiken allebei deze regels.
 */
import { WAVES_PER_ZONE } from './zones';

export type Rank = 'SS' | 'S' | 'A' | 'B' | 'C';
export const RANKS: Rank[] = ['SS', 'S', 'A', 'B', 'C'];
export const RANK_POINTS: Record<Rank, number> = { SS: 5, S: 3, A: 2, B: 1, C: 0 };

/** Soort gevecht, voor de par. */
export type FightKind = 'normal' | 'elite' | 'duo' | 'rival' | 'boss' | 'mainBoss' | 'final';
/**
 * Binnen zoveel beurten = A (of S). Uit de sim: ongeveer 3 van de 4 gewonnen gevechten halen het. Op 27 dec 2026 opnieuw gemeten, want na de
 * balansronde duren rivals en bosses langer (eerst: rival 3, zone-boss 7, main boss 8, eindbaas 13).
 * - `mainBoss` is alleen nog Shadow, een kort en hard gevecht: elke machine van Eggman heeft zijn eigen par (BOSS_RULES in bossRules.ts).
 * - `final`: Super Egg Robo Z, de twee vuisten en Eggman samen tellen als één gevecht.
 */
export const PAR: Record<FightKind, number> = { normal: 2, elite: 2, duo: 2, rival: 6, boss: 9, mainBoss: 6, final: 16 };
/** De rival van zone 1 (Emerl op wave 5) is zachter, dus daar ben je ook sneller klaar. */
export const FIRST_RIVAL_PAR = 3;
/** De par van een gevecht op deze wave (een machine met een eigen regel heeft zijn eigen par). */
export const parFor = (kind: FightKind, wave: number) => (kind === 'rival' && wave <= WAVES_PER_ZONE ? FIRST_RIVAL_PAR : PAR[kind]);
/** Duo: binnen de par = S, nog een beurt later = A. */
export const DUO_A_EXTRA = 1;
/** Time Attack (starter-relic): de par is zoveel beurten langer. */
export const TIME_ATTACK_PAR = 1;

export interface WaveRun { turns: number; par: number; hurt: boolean; ko: boolean; duo?: boolean }
export function waveRank({ turns, par, hurt, ko, duo }: WaveRun): Rank {
  if (ko) return 'C';
  if (duo) {
    if (!hurt) return 'SS';
    return turns <= par ? 'S' : turns <= par + DUO_A_EXTRA ? 'A' : 'B';
  }
  if (turns > par) return 'B';
  return hurt ? 'A' : 'S';
}

export function zonePoints(ranks: Rank[]) {
  return ranks.reduce((n, r) => n + RANK_POINTS[r], 0);
}
/** De letter van de zone: het gemiddelde (S vanaf 2,6, A vanaf 1,8, B vanaf 1). Alleen voor het gevoel; de rings volgen de punten. */
export function zoneLetter(ranks: Rank[]): Rank {
  if (!ranks.length) return 'C';
  const avg = zonePoints(ranks) / ranks.length;
  return avg >= 2.6 ? 'S' : avg >= 1.8 ? 'A' : avg >= 1 ? 'B' : 'C';
}

/**
 * Rings per punt: 10 na zone 1, 3 meer per zone (34 na zone 9). Eerst 15 + 3: dan had de sim-speler na zone 1 al
 * 470 rings (was 244). Even 8,5 + 2,5, maar Duncan bedoelde met "nerfen" de reward-kaarten met rings (zie RING_MONITOR in items.ts).
 */
export const PAY = { base: 10, perZone: 3 };
export function payPerPoint(zone: number) {
  return PAY.base + PAY.perZone * (Math.max(1, zone) - 1);
}
/** Ring Bank: als je de Sonic Factory in komt, 10% rente op wat je meebrengt (hooguit 100). */
export const RING_BANK = { rate: 0.1, max: 100 };
export function ringBank(rings: number) {
  return Math.min(RING_BANK.max, Math.floor(Math.max(0, rings) * RING_BANK.rate));
}

/** (`carried`: wat je meebracht, voor de uitleg achter RING BANK op het scherm: "10% OF 340") */
export interface ZonePay { points: number; perPoint: number; mult: number; bonus: number; bank: number; carried: number; total: number; letter: Rank }
/**
 * De uitbetaling van een zone. `mult`: Wild zone x1.5, Shovel Claw x1.2, Light Shield x1.1 (die tellen samen op).
 * `rings`: wat je meebrengt (voor de Ring Bank, vóór de uitbetaling).
 */
export function zonePay(ranks: Rank[], zone: number, rings: number, mult = 1): ZonePay {
  const points = zonePoints(ranks), perPoint = payPerPoint(zone);
  const bonus = Math.round(points * perPoint * mult), bank = ringBank(rings);
  return { points, perPoint, mult, bonus, bank, carried: Math.max(0, rings), total: bonus + bank, letter: zoneLetter(ranks) };
}
