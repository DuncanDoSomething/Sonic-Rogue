// ---------------------------------------------------------------------------
// Tails' tips: korte uitleg de eerste keer dat iets gebeurt (eerste zone-effect, eerste rival ...).
// Elke tip komt één keer; wat je al gezien hebt staat in localStorage. Uit te zetten in Settings.
// In de testmodus wordt niks bewaard, dus daar komen ze elke keer.
// ---------------------------------------------------------------------------
import { settings } from './settings';
import { TEST_MODE } from './testMode';
import { by, controls } from '../controls';

const KEY = 'sonicrogue_tips_seen';

/** (als functie: de tekst hangt af van waar je mee speelt) */
const tip = <K extends string>(t: Record<K, string | (() => string)>) => t;
export const TIPS = tip({
  zone: () => `This zone has {b}its own effect{/}! ${by('Press {s}B{/}', `Press {s}${controls.name('b')}{/}`, 'Tap {s}ZONE{/}')} to see what it does.`,
  rival: 'A {b}rival{/}! Beat them to {g}unlock them{/} for good. Afterwards they can even {g}join your team{/}.',
  boss: 'A {b}boss{/}! Its HP bar has {s}shields{/}: one hit breaks {n}one{/} shield, and that makes it {b}stronger{/}. Win for a {g}Chaos Emerald{/} and a {g}patch-up{/}.',
  ko: 'Ouch! A teammate who goes down {b}stays down{/} until you beat the {s}zone boss{/}.',
  switch: 'Before every wave you can swap who fights, {g}for free{/}. You can turn this question off in {s}Settings{/}.',
  cap: '{b}Level cap{/}! Nobody levels past the cap of this zone (it shows under {s}STATS{/}). Extra EXP is {b}lost{/}, but {g}Level Up items still work{/}.',
  shop: 'Pick {n}one{/} {g}free reward{/}. On the left is the {s}shop{/}: {n}rings{/} buy hearts for your bag.',
  meter: () => `See the {s}meter{/} on the left? It starts {g}full{/}. Getting {b}hit{/} or taking {b}too long{/} drains it. Win while it is full for an {n}S{/} rank! ${by('Click it (or press {s}P{/})', 'Click it', 'Tap it')} to see every rank.`,
  rank: 'Your first {s}rank{/}! Every wave you win gets one, and they pay {n}rings{/} when you reach the {s}Sonic Factory{/}.',
  duoRank: 'A {s}duo battle{/}! While the meter {n}glows gold{/}, you can still get an {n}SS{/}: win without getting hit at all!',
});
export type TipId = keyof typeof TIPS;
/** tips waarbij Tails serieus kijkt (gevaar), de rest is blij */
export const SERIOUS_TIPS: TipId[] = ['zone', 'rival', 'boss', 'ko'];

let seen: Set<string> | null = null;
function load(): Set<string> {
  if (seen) return seen;
  seen = new Set();
  if (TEST_MODE) return seen;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) for (const id of JSON.parse(raw) as string[]) seen.add(id);
  } catch { /* geen opslag: dan komen ze opnieuw */ }
  return seen;
}

/** Moet deze tip nu komen? (aan in Settings en nog niet gezien) */
export function tipDue(id: TipId) { return settings.tips === 0 && !load().has(id); }

export function markTip(...ids: TipId[]) {
  const s = load();
  ids.forEach(id => s.add(id));
  if (TEST_MODE) return;
  try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* negeren */ }
}
