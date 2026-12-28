// ---------------------------------------------------------------------------
// Losse getallen proberen in de sim, zonder ze in de game te veranderen:
//   npm run sim -- --set "RULES.hammerDown.hp:0.85;MOVES.slam.power:50;FISTS.turns:4;FIGHTERS.sonic.base.hp:20;DIFF.bossHp:2"
// Elk object uit bossRules.ts mag ook (FISTS, HAND, CHILL, ...). Getallen die los in een bestand staan kunnen niet.
// ---------------------------------------------------------------------------
import * as bossRules from '../src/data/bossRules';
import { FIGHTERS, MOVES, PASSIVE_TUNING } from '../src/data/fighters';
import { ITEMS } from '../src/data/items';
import { EGGMAN, RELICS } from '../src/data/relics';
import { DIFF, INTRO_BOSS_MODS, NORMAL, SHADOW_BOSS } from '../src/data/zones';
import { Battle } from './engine';

const KNOBS: Record<string, unknown> = { ...bossRules, RULES: bossRules.BOSS_RULES, MOVES, FIGHTERS, ITEMS, RELICS, EGGMAN, DIFF, NORMAL, INTRO_BOSS_MODS, SHADOW_BOSS, PASSIVE_TUNING, OPTS: Battle.opts };

/** 'none' haalt een veld weg, true/false en getallen worden wat ze zijn, de rest blijft tekst. */
const value = (v: string) => (v === 'true' ? true : v === 'false' ? false : v === 'none' ? undefined : v.trim() === '' || Number.isNaN(Number(v)) ? v : Number(v));

/** Past de lijst toe, en geeft terug hoe je alles weer terugzet. */
export function tune(list: string): () => void {
  const undo: Array<() => void> = [];
  for (const kv of list.split(/[;,]/).map(x => x.trim()).filter(Boolean)) {
    const [path, v] = kv.split(':'), keys = path.split('.'), last = keys.pop()!;
    const obj = keys.reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], KNOBS) as Record<string, unknown> | undefined;
    if (!obj || v === undefined) throw new Error(`onbekend getal ${kv}`);
    const had = last in obj, old = obj[last];
    undo.unshift(() => { if (had) obj[last] = old; else delete obj[last]; });
    obj[last] = value(v);
  }
  return () => undo.forEach(f => f());
}
