// ---------------------------------------------------------------------------
// Items voor de shop en je tas. Betere items komen vrij naarmate je verder komt
// (minWave), net als in PokéRogue.
// ---------------------------------------------------------------------------
import type { Fighter } from './fighters';

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  /** één korte regel voor in de shop (max 18 tekens) */
  short: string;
  /** vaste prijs in rings (sinds 19 dec 2026 groeit hij niet meer mee met de wave, zoals goud in Slay the Spire) */
  cost: number;
  /** de prijs in de shop; wordt ingevuld door shopStock() */
  price?: number;
  minWave: number;
  /** aantal ring-icoontjes op de shop-knop (0 = chili dog-icoon via 1-up) */
  rings: number;
  /** Revive: werkt alleen op een KO-teamgenoot, met dit deel van zijn max-HP */
  revive?: number;
  /** heal: minstens zoveel HP, of dit deel van de max-HP (wat het meeste is) */
  heals?: [flat: number, part: number];
  /** Cure Ring: haalt statussen (stun, gif, ijs) en verlaagde stats weg, in plaats van te genezen */
  cure?: boolean;
  use: (f: Fighter) => string;
}

/**
 * Geneest een vast aantal HP of een deel van de max-HP, wat het meeste is (zoals potions in PokéRogue).
 * Zo zijn heals vroeg in de run ook de moeite waard.
 */
/** Anti-Heal (counter-trait): de battle zet dit op 0,5 zolang zo'n vijand staat. */
export const HEAL_FACTOR = { value: 1 };
export function heal(f: Fighter, flat: number, part: number) {
  const h = Math.min(f.maxHp - f.hp, Math.ceil(Math.max(flat, Math.ceil(f.maxHp * part)) * HEAL_FACTOR.value));
  f.hp += h;
  return h;
}

/** Je tas heeft maar zoveel plekken (zoals potions in Slay the Spire), anders is healen te makkelijk. */
export const BAG_SIZE = 2;
/** Items uit je tas kosten geen beurt, maar je mag er maar zoveel per gevecht gebruiken. */
export const ITEMS_PER_FIGHT = 1;
export function bagCount(bag: Record<string, number>) {
  return Object.values(bag).reduce((n, v) => n + v, 0);
}

/**
 * Heals en revives zoals de potions in PokéRogue (dezelfde hoeveelheden): klein en goedkoop tot groot en duur.
 * De waves zijn omgerekend van hun 200 waves naar onze 90. Hyper Ring geneest minstens 100 in plaats van 200: onze
 * characters hebben ongeveer half zoveel HP, anders was hij altijd al een volle heal.
 * Prijzen zijn vast (Duncan, 19 dec 2026), ongeveer wat ze in zone 3 kostten: een heal geneest een deel van je max-HP,
 * dus hij groeit mee met je team terwijl de prijs gelijk blijft.
 */
const healer = (id: string, name: string, flat: number, part: number, cost: number, minWave: number, rings: number, extra: Partial<ItemDef> = {}): ItemDef =>
  ({ id, name, desc: `Heals ${Math.round(part * 100)}% HP (at least ${flat} HP)`, short: `+${Math.round(part * 100)}% HP (min ${flat})`, cost, minWave, rings, heals: [flat, part], use: f => `${f.name} recovered ${heal(f, flat, part)} HP!`, ...extra });
const reviver = (id: string, name: string, part: number, cost: number, minWave: number): ItemDef =>
  ({ id, name, desc: `Revives a KO teammate with ${Math.round(part * 100)}% HP`, short: `Revive at ${Math.round(part * 100)}% HP`, cost, minWave, rings: 0, revive: part,
    use: f => { f.hp = Math.max(1, Math.ceil(f.maxHp * part)); f.cleanse(); return `${f.name} is back in the fight with ${f.hp} HP!`; } });

/** Vanaf de shop na deze wave is een Revive te koop. */
export const REVIVE_WAVE = 30;

export const ITEMS: Record<string, ItemDef> = {
  healthRing: healer('healthRing', 'Health Ring', 20, 0.1, 45, 1, 1),
  superRing:  healer('superRing', 'Super Ring', 50, 0.25, 100, 11, 2),
  hyperRing:  healer('hyperRing', 'Hyper Ring', 100, 0.5, 200, 31, 3),
  chiliDog:   healer('chiliDog', 'Chili Dog', 0, 1, 380, 51, 0, { desc: 'Fully heals HP', short: 'Full heal', use: f => `Delicious! ${f.name} recovered ${heal(f, 0, 1)} HP!` }),
  // (pas na wave 30: wie eerder KO gaat, blijft KO tot de zone-boss verslagen is)
  revive:     reviver('revive', 'Revive', 0.5, 500, REVIVE_WAVE),
  // statussen en verlaagde stats blijven aan je character hangen (ook op de bank) tot dit item of de zone-boss
  cureRing: { id: 'cureRing', name: 'Cure Ring', desc: 'Cures status effects and stat drops', short: 'Cures ailments', cost: 125, minWave: 1, rings: 0, cure: true,
    use: f => { f.cleanse(); return `${f.name} feels fresh again!`; } },
};

// ---------------------------------------------------------------------------
// Geld, zoals in PokéRogue: één basisbedrag per wave, en zowel wat je verdient als wat
// dingen kosten is een veelvoud daarvan. Zo kunnen inkomen en prijzen nooit uit elkaar groeien.
// PokéRogue: (10 * wave + 175) ^ (1 + 0.005 * waveSet). Hier op onze schaal (minder rings per wave).
// ---------------------------------------------------------------------------
/** naar beneden afronden op 5 */
const round5 = (n: number) => Math.max(5, Math.floor(n / 5) * 5);
const zoneOf = (wave: number) => Math.max(1, Math.ceil(wave / 10));

/**
 * Rings komen sinds 19 dec 2026 niet meer na elke wave: je verdient ze met je rank per wave, uitbetaald per zone in de
 * Sonic Factory (zie ranks.ts). Wat er nog los te vinden is, groeit een beetje per zone:
 * een Ring Monitor 45 in zone 1, +7 per zone (eerst 60 + 10; Duncan: zonder rings per wave was die reward-kaart te veel waard);
 * een Eggman Monitor 4 keer zoveel.
 */
export const RING_MONITOR = { base: 45, perZone: 7 };
export function rewardRings(wave: number, mult: number) {
  return round5(mult * (RING_MONITOR.base + RING_MONITOR.perZone * (zoneOf(wave) - 1)));
}
/** Een zakje rings (Piggy Bank verslagen, Treasure Dig, de ring-bal van de Gachapop): een halve Ring Monitor. */
export function ringBag(wave: number) {
  return rewardRings(wave, 0.5);
}
/** De prijs in de shop: vast. */
export function priceAt(item: ItemDef, _wave?: number) {
  return item.cost;
}
/** Reroll van de rewards: 45, en elke keer dubbel zo duur (elke wave weer 45). */
export const REROLL = 45;
export function rerollCost(_wave: number, rerolls: number) {
  return REROLL * 2 ** rerolls;
}

/** De shop: alles wat op deze wave vrij is. Er valt niets weg: je kiest zelf tussen klein en goedkoop of groot en duur. */
export function shopStock(wave: number): ItemDef[] {
  return Object.values(ITEMS).filter(i => wave >= i.minWave).map(i => ({ ...i, price: priceAt(i, wave) }));
}

/**
 * Rings kort genoeg voor de teller (max 4 tekens): 9999, 10K, 999K, 1.2M, 45M, 3.1B ...
 * Altijd naar beneden afgerond, zodat je nooit meer lijkt te hebben dan je hebt.
 */
export function formatRings(n: number): string {
  n = Math.max(0, Math.floor(n));
  if (n < 10000) return `${n}`;
  const units: Array<[string, number]> = [['T', 1e12], ['B', 1e9], ['M', 1e6], ['K', 1e3]];
  for (const [u, v] of units) {
    if (n < v) continue;
    const x = n / v;
    return x < 10 ? `${Math.floor(x * 10) / 10}${u}` : `${Math.floor(x)}${u}`;
  }
  return `${n}`;
}
