// ---------------------------------------------------------------------------
// Auto-save: aan het begin van elke wave wordt de run opgeslagen in localStorage (en na de Sonic Factory, en bij Save & Quit
// in de Factory). Bij Game Start kun je dan verder waar je was: in de Factory als je daar stopte, anders in het gevecht.
// Game over = save weg.
// ---------------------------------------------------------------------------
import { FORMS, Fighter, MOVES, type DriveStat, type FormId, type Stages } from './fighters';
import { ALTS } from './moveAlts';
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
  cold?: number; notes?: string[]; lastNote?: string; encore?: boolean; /** Silver */ debris?: number; critUp?: number; /** Inhibitor Rings */ boostMoved?: number; /** Chaos Focus */ focused?: boolean; /** Cheese Missile, Big Hug, Guardian Chao */ healCount?: number; shieldHp?: number; chaoGuard?: boolean; /** Move Upgrades */ swaps?: Record<string, string>; /** Training: ooit gekochte moves */ owned?: string[]; drives?: Partial<Record<DriveStat, number>>; polish?: Record<string, number>; fused?: string[]; /** Super Sonic: de vorm en hoeveel beurten nog */ form?: [FormId, number]; }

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
  relicState?: { fakeRings?: number; lifeBelt?: number | boolean; chaoEgg?: number; timeAttack?: number; capsule?: number; lastBoss?: string; heatGift?: number; emerlShare?: boolean; emerlMove?: string;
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
  /** team-meter voor team-moves (blijft staan tussen gevechten) */
  teamGauge?: number;
  /** rank per gewonnen wave van deze zone (SS/S/A/B/C), uitbetaald in de Sonic Factory (data/ranks.ts) */
  zoneRanks?: string[];
  /** Save & Quit in de Sonic Factory van het begin van de run: Continue begint daar weer */
  startHub?: boolean;
  /** de Sonic Factory van deze wave was al geweest: Continue gaat meteen het gevecht in (anders eerst weer de Factory) */
  hubDone?: boolean;
  party: SavedFighter[];
}

export function fighterToSave(f: Fighter): SavedFighter {
  return { id: f.def.id, level: f.level, exp: f.exp, hp: f.hp, boost: f.boost, stages: { ...f.stages }, sash: f.sashUsed, chip: f.spinChip,
    chaosFree: f.chaosFree || undefined, ultFree: f.ultFree || undefined, ultChain: f.ultChain || undefined,
    dmg: f.runDmg || undefined, kos: f.runKos || undefined, downs: f.runDowns || undefined,
    stun: f.stun || undefined, poison: f.poison || undefined, frozen: f.frozen || undefined,
    cold: f.cold !== FROST_TURNS ? f.cold : undefined, notes: f.notes.length ? [...f.notes] : undefined, lastNote: f.lastNote, encore: f.encore || undefined,
    debris: f.debris || undefined, critUp: f.critUp || undefined, boostMoved: f.boostMoved || undefined, swaps: Object.keys(f.swaps).length ? { ...f.swaps } : undefined, owned: f.owned.length ? [...f.owned] : undefined,
    drives: Object.values(f.drives).some(n => n) ? { ...f.drives } : undefined, polish: Object.keys(f.polish).length ? { ...f.polish } : undefined, fused: f.fused.length ? [...f.fused] : undefined,
    form: f.form ? [f.form, f.formTurns] : undefined, focused: f.focused || undefined,
    healCount: f.healCount || undefined, shieldHp: f.shieldHp || undefined, chaoGuard: f.chaoGuard || undefined };
}

export function fighterFromSave(s: SavedFighter): Fighter {
  const f = new Fighter(s.id, s.level);
  f.exp = s.exp;
  // (vóór de HP: een HP-drive maakt het maximum hoger)
  f.drives = { ...f.drives, ...(s.drives ?? {}) };
  f.polish = { ...(s.polish ?? {}) };
  f.fused = [...(s.fused ?? [])];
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
  f.debris = s.debris ?? 0;
  f.critUp = s.critUp ?? 0;
  f.boostMoved = s.boostMoved ?? 0;
  f.focused = !!s.focused;
  f.healCount = s.healCount ?? 0;
  f.shieldHp = s.shieldHp ?? 0;
  f.chaoGuard = !!s.chaoGuard;
  if (s.form && FORMS[s.form[0]] && f.hp > 0) { f.enterForm(s.form[0]); f.formTurns = s.form[1]; }
  // (een move die niet meer bestaat valt gewoon terug op de oude)
  for (const [from, to] of Object.entries(s.swaps ?? {})) if (MOVES[to] && ALTS[to]?.of === from) f.swaps[from] = to;
  // (oude saves: wat er nu in een vakje zit telt ook als gekocht)
  f.owned = [...new Set([...(s.owned ?? []), ...Object.values(f.swaps)])].filter(id => ALTS[id]?.hero === f.def.id);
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

/**
 * De tutorial aanbieden bij je eerste GAME START (Duncan, 19 dec 2026): dat gebeurt één keer, of nooit als je hem al via
 * How to Play deed.
 */
const OFFER_KEY = 'sonicrogue_tutorial_offered';
export function tutorialOffered() { try { return localStorage.getItem(OFFER_KEY) === '1'; } catch { return true; } }
export function markTutorialOffered() { try { localStorage.setItem(OFFER_KEY, '1'); } catch { /* geen opslag */ } }

/**
 * De NEW!-sticker op PATCH NOTES (Duncan, 28 dec 2026): die hangt er tot je de notes van deze update opent. Bij de volgende update
 * (een nieuwe `id` in patchNotes.ts) hangt hij er weer, bij iedereen. In de testmodus onthoudt hij het tot je herlaadt.
 */
const NOTES_KEY = 'sonicrogue_notes_seen';
let notesRead = '';
export function patchNotesRead(id: string) {
  if (notesRead === id) return true;
  if (TEST_MODE) return false;
  try { return localStorage.getItem(NOTES_KEY) === id; } catch { return false; }
}
export function markPatchNotesRead(id: string) {
  notesRead = id;
  if (TEST_MODE) return;
  try { localStorage.setItem(NOTES_KEY, id); } catch { /* geen opslag */ }
}
