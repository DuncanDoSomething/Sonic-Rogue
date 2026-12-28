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
  // (Duncan, 19 dec 2026: de eerste rival is altijd Emerl op wave 5, en die kan niet bij je team; de rival-tip komt pas bij een echte)
  emerl: "A {b}rival{/}! {s}Emerl{/} copies someone in your team. He can't join you, but other rivals can: beat them to {g}unlock them{/}!",
  boss: 'A {b}boss{/}! Its HP bar has {s}shields{/}: one hit breaks {n}one{/} shield, and that makes it {b}stronger{/}. Win for a {g}Chaos Emerald{/} and a {g}full heal{/}.',
  ko: 'Ouch! A teammate who goes down {b}stays down{/} until you beat the {s}zone boss{/}.',
  switch: 'Before every wave you can swap who fights, {g}for free{/}. You can turn this question off in {s}Settings{/}.',
  cap: '{b}Level cap{/}! Nobody levels past the cap of this zone (it shows under {s}STATS{/}). Extra EXP is {b}lost{/}, but {g}Level Up items still work{/}.',
  shop: 'Pick {n}one{/} {g}free reward{/}. On the left is the {s}shop{/}: {n}rings{/} buy hearts for your bag.',
  // (4 regels: dan blijft de box boven je teamhoofdjes)
  meter: () => `The {s}meter{/} on the left drains when you get {b}hit{/} or take {b}too long{/}. Win while it is {g}full{/} for an {n}S{/} rank! ${by('Click it (or {s}P{/}) for all ranks.', 'Click it for all ranks.', 'Tap it for all ranks.')}`,
  rank: 'Your first {s}rank{/}! Every wave you win gets one, and they pay {n}rings{/} when you reach the {s}Sonic Factory{/}.',
  // (komt direct na de duo-tip, dus niet weer "A duo battle!")
  duoRank: 'While the meter {n}glows gold{/}, an {n}SS{/} is still possible: win without getting hit at all!',
  // (Duncan, 19 dec 2026, na een speeltest als beginner) de kaart van je held, vóór de meter
  card: 'Your {s}card{/} is bottom right. {g}HP{/} is your health. {s}BOOST{/} pays for strong moves, a normal {s}Attack{/} fills it. The thin line is {n}EXP{/}.',
  // (de TEAM ULT pas als hij voor het eerst vol is: dan doet hij ertoe, en de kaart-tip blijft 4 regels)
  teamUlt: '{s}TEAM ULT{/} is full! Pick {s}Team{/} in the menu for a big {s}team move{/} with a teammate.',
  lowHp: 'Careful, your HP is {b}low{/}! Heal with a ring from {s}Items{/}, or {s}switch{/} to a fresh teammate.',
  // het tabje boven je kaart (alleen als het iets laat zien): een passive, na de andere tips van het begin
  passiveSpeed: "That tab above Sonic's card is his {s}passive{/}, {n}Sonic Speed{/}: the faster he is than the enemy, the harder he hits.",
  passiveLucky: "That tab above Amy's card is her {s}passive{/}, {n}Lucky Swing{/}: the more {s}ATK{/} she has, the more she {g}crits{/}.",
  passiveDebris: "That tab above Silver's card is his {s}passive{/}, {n}Psychokinesis{/}: every hit lifts {s}debris{/} that powers up his moves.",
  // (de Ring Bank in gewone woorden: Duncan wist zelf niet wat "10% in the Ring Bank" betekende)
  zoneRank: 'Zone clear! Your wave ranks make a {s}zone rank{/}: better ranks pay more {n}rings{/}. And saving pays: the {s}Ring Bank{/} adds {n}10%{/} of the rings you have (max {n}100{/}).',
  duo: () => `A {s}duo battle{/}! Two of you fight two enemies. Pick a move for each, then ${by('pick {s}which enemy{/} to hit (left/right, or click it)', 'pick {s}which enemy{/} to hit (left/right)', 'tap {s}the enemy{/} to hit')}.`,
  // (de eindbaas, deel 2: twee vuisten, en omdraaien kost niks)
  fists: () => `Watch out for the fist {b}behind you{/}! Turning around is {g}free{/}: ${by('press {s}B{/} or click a fist', `press {s}${controls.name('b')}{/}`, 'tap the other {s}fist{/}')}.`,
  // (de types in hun eigen kleur, zoals TYPE_WORD: SPEED blauw, FLY geel, POWER rood)
  relicSets: 'Relics have a type: {a}SPEED{/}, {o}FLY{/} or {x}POWER{/}. Get enough of one type for its {g}set bonus{/}! The bar {s}bottom left{/} shows how close you are.',
});
export type TipId = keyof typeof TIPS;
/** tips waarbij Tails serieus kijkt (gevaar), de rest is blij */
export const SERIOUS_TIPS: TipId[] = ['zone', 'rival', 'emerl', 'boss', 'ko', 'lowHp', 'fists'];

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
