// ---------------------------------------------------------------------------
// Auto-save: aan het begin van elke wave wordt de run opgeslagen in localStorage.
// Bij Game Start kun je dan verder waar je was. Game over = save weg.
// ---------------------------------------------------------------------------
import { Fighter, type Stages } from './fighters';
import { TEST_MODE } from './testMode';
import type { RunBuffs } from './rewards';
import { FROST_TURNS, NOTES, type Note } from './zoneFx';

const KEY = 'sonicrogue_run';
const VERSION = 1;

export interface SavedFighter { id: string; level: number; exp: number; hp: number; boost: number; stages: Stages; sash?: boolean; chip?: boolean;
  /** Shadow: Chaos Control / Super Barrage gratis, en de ketting */
  chaosFree?: boolean; ultFree?: boolean; ultChain?: number;
  /** run summary: schade, KO's, keren neergegaan */
  dmg?: number; kos?: number; downs?: number;
  /** statussen blijven aan je character hangen (ook tussen waves), tot een Cure Ring of de zone-boss */
  stun?: number; poison?: number; frozen?: number;
  /** zone-tellers: Frostbite (beurten tot hij bevriest), Music Plant (verzamelde noten, vorige noot, Encore klaar) */
  cold?: number; notes?: string[]; lastNote?: string; encore?: boolean; /** Inhibitor Rings */ boostMoved?: number; }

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
  /**
   * relic-tellers: Life Belt (% schade deze zone), Chao Egg waves, Mystic Melody (keer gebruikt),
   * Fly Set 5 (% schade voor de hele run), Speed Set 5 (extra beurten deze zone)
   */
  relicState?: { fakeRings?: number; lifeBelt?: number | boolean; chaoEgg?: number; timeAttack?: number; capsule?: number; lastBoss?: string; emerlShare?: boolean; emerlMove?: string;
    melody?: number; flyDmg?: number; speedExtra?: number;
    /** Sky Canyon: beurten op de windklok (loopt door over waves) */
    wind?: number };
  /** counter-trait van de vorige rival */
  lastRivalCounter?: string;
  /** Chao Blessing: nog zoveel beurten geen (slecht) zone-effect */
  zoneCalm?: number;
  /** oude saves: het zone-effect was weg tot de zone-boss */
  fieldCleared?: boolean;
  /** tijdelijke effecten van rewards (Shield, Magnet, ...) */
  buffs?: Partial<RunBuffs>;
  /** zone-ids in de volgorde van deze run (oude saves: de vaste volgorde) */
  zoneOrder?: string[];
  /** routes: zones die je als Wild koos (zie routes.ts) */
  wild?: string[];
  /** de zone-plek waarvoor de route al gekozen is (na herladen niet nog een keer kiezen) */
  routeStep?: number;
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
    dmg: f.runDmg || undefined, kos: f.runKos || undefined, downs: f.runDowns || undefined,
    stun: f.stun || undefined, poison: f.poison || undefined, frozen: f.frozen || undefined,
    cold: f.cold !== FROST_TURNS ? f.cold : undefined, notes: f.notes.length ? [...f.notes] : undefined, lastNote: f.lastNote, encore: f.encore || undefined,
    boostMoved: f.boostMoved || undefined };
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
  f.stun = s.stun ?? 0;
  f.poison = s.poison ?? 0;
  f.frozen = s.frozen ?? 0;
  f.cold = s.cold ?? FROST_TURNS;
  f.notes = (s.notes ?? []).filter((n): n is Note => (NOTES as string[]).includes(n));
  f.lastNote = s.lastNote && (NOTES as string[]).includes(s.lastNote) ? s.lastNote as Note : undefined;
  f.encore = !!s.encore;
  f.boostMoved = s.boostMoved ?? 0;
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
