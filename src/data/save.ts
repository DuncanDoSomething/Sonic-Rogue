// ---------------------------------------------------------------------------
// Auto-save: aan het begin van elke wave wordt de run opgeslagen in localStorage.
// Bij Game Start kun je dan verder waar je was. Game over = save weg.
// ---------------------------------------------------------------------------
import { Fighter, type Stages } from './fighters';
import { TEST_MODE } from './testMode';
import type { RunBuffs } from './rewards';

const KEY = 'sonicrogue_run';
const VERSION = 1;

export interface SavedFighter { id: string; level: number; exp: number; hp: number; boost: number; stages: Stages; sash?: boolean; chip?: boolean;
  /** Shadow: Chaos Control / Super Barrage gratis, en de ketting */
  chaosFree?: boolean; ultFree?: boolean; ultChain?: number;
  /** run summary: schade, KO's, keren neergegaan */
  dmg?: number; kos?: number; downs?: number; }

export interface RunSave {
  v: number;
  wave: number;
  rings: number;
  emeralds: number;
  expShare: number;
  bag: Record<string, number>;
  rivalsMet: string[];
  /** relics van deze run (ids, zie relics.ts) */
  relics?: string[];
  /** relic-tellers: Life Belt deze zone gebruikt, Chao Egg waves, Phantom Ruby vorige wave */
  relicState?: { lifeBelt?: boolean; chaoEgg?: number; rubyLast?: boolean; timeAttack?: number; capsule?: number; lastBoss?: string; emerlShare?: boolean; emerlMove?: string };
  /** counter-trait van de vorige rival */
  lastRivalCounter?: string;
  /** Chao Blessing heeft het zone-effect weggehaald (tot de zone-boss) */
  fieldCleared?: boolean;
  /** tijdelijke effecten van rewards (Shield, Magnet, ...) */
  buffs?: Partial<RunBuffs>;
  /** zone-ids in de volgorde van deze run (oude saves: de vaste volgorde) */
  zoneOrder?: string[];
  /** zone bosses van deze run (wave 10, 30, 50, 70) */
  zoneBosses?: string[];
  /** seed van de run: vijanden en rewards per wave komen hieruit (Save & Quit rolt niks opnieuw) */
  seed?: number;
  /** speeltijd van de run in ms (voor de run summary) */
  timeMs?: number;
  /** index in `party` van wie er vecht */
  active: number;
  /** team-meter voor duo battles (blijft staan tussen duo's) */
  teamGauge?: number;
  party: SavedFighter[];
}

export function fighterToSave(f: Fighter): SavedFighter {
  return { id: f.def.id, level: f.level, exp: f.exp, hp: f.hp, boost: f.boost, stages: { ...f.stages }, sash: f.sashUsed, chip: f.spinChip,
    chaosFree: f.chaosFree || undefined, ultFree: f.ultFree || undefined, ultChain: f.ultChain || undefined,
    dmg: f.runDmg || undefined, kos: f.runKos || undefined, downs: f.runDowns || undefined };
}

export function fighterFromSave(s: SavedFighter): Fighter {
  const f = new Fighter(s.id, s.level);
  f.exp = s.exp;
  f.hp = Math.max(0, Math.min(f.maxHp, s.hp));
  f.boost = s.boost;
  f.stages = { ...f.stages, ...s.stages };
  f.sashUsed = !!s.sash;
  f.spinChip = !!s.chip;
  f.chaosFree = !!s.chaosFree;
  f.ultFree = !!s.ultFree;
  f.ultChain = s.ultChain ?? 0;
  f.runDmg = s.dmg ?? 0;
  f.runKos = s.kos ?? 0;
  f.runDowns = s.downs ?? 0;
  return f;
}

/** Leest de save; bij een kapotte of oude save komt er niks terug (dan begin je gewoon opnieuw). */
export function loadRun(): RunSave | null {
  if (TEST_MODE) return null; // testmodus raakt je echte run niet aan
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as RunSave;
    if (s.v !== VERSION || !Array.isArray(s.party) || !s.party.length) return null;
    return s;
  } catch {
    return null;
  }
}

export function saveRun(s: Omit<RunSave, 'v'>) {
  if (TEST_MODE) return;
  try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...s })); } catch { /* geen opslag: dan maar niet */ }
}

export function clearRun() {
  if (TEST_MODE) return;
  try { localStorage.removeItem(KEY); } catch { /* negeren */ }
}
