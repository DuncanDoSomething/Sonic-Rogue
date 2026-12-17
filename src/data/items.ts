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
  /** prijs als veelvoud van baseValue(wave) (zie hieronder) */
  priceMult: number;
  /** de prijs op deze wave; wordt ingevuld door shopStock() */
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
 * Heals en revives zoals de potions in PokéRogue (dezelfde hoeveelheden en prijzen): klein en goedkoop tot groot en duur.
 * De waves zijn omgerekend van hun 200 waves naar onze 90. Hyper Ring geneest minstens 100 in plaats van 200: onze
 * characters hebben ongeveer half zoveel HP, anders was hij altijd al een volle heal.
 */
const healer = (id: string, name: string, flat: number, part: number, priceMult: number, minWave: number, rings: number, extra: Partial<ItemDef> = {}): ItemDef =>
  ({ id, name, desc: `Heals ${flat} HP or ${Math.round(part * 100)}%`, short: `+${flat} HP or ${Math.round(part * 100)}%`, priceMult, minWave, rings, heals: [flat, part], use: f => `${f.name} recovered ${heal(f, flat, part)} HP!`, ...extra });
const reviver = (id: string, name: string, part: number, priceMult: number, minWave: number): ItemDef =>
  ({ id, name, desc: `Revives a KO teammate with ${Math.round(part * 100)}% HP`, short: `KO > ${Math.round(part * 100)}% HP`, priceMult, minWave, rings: 0, revive: part,
    use: f => { f.hp = Math.max(1, Math.ceil(f.maxHp * part)); f.cleanse(); return `${f.name} is back in the fight with ${f.hp} HP!`; } });

/** Vanaf de shop na deze wave is een Revive te koop. */
export const REVIVE_WAVE = 30;

export const ITEMS: Record<string, ItemDef> = {
  healthRing: healer('healthRing', 'Health Ring', 20, 0.1, 0.35, 1, 1),
  superRing:  healer('superRing', 'Super Ring', 50, 0.25, 0.8, 11, 2),
  hyperRing:  healer('hyperRing', 'Hyper Ring', 100, 0.5, 1.6, 31, 3),
  chiliDog:   healer('chiliDog', 'Chili Dog', 0, 1, 3, 51, 0, { desc: 'Fully heals HP', short: 'Full heal', use: f => `Delicious! ${f.name} recovered ${heal(f, 0, 1)} HP!` }),
  // (pas na wave 30: wie eerder KO gaat, blijft KO tot de zone-boss verslagen is)
  revive:     reviver('revive', 'Revive', 0.5, 4, REVIVE_WAVE),
  // statussen en verlaagde stats blijven aan je character hangen (ook op de bank) tot dit item of de zone-boss
  cureRing: { id: 'cureRing', name: 'Cure Ring', desc: 'Cures statuses and lowered stats', short: 'Cures ailments', priceMult: 1, minWave: 1, rings: 0, cure: true,
    use: f => { f.cleanse(); return `${f.name} feels fresh again!`; } },
};

// ---------------------------------------------------------------------------
// Geld, zoals in PokéRogue: één basisbedrag per wave, en zowel wat je verdient als wat
// dingen kosten is een veelvoud daarvan. Zo kunnen inkomen en prijzen nooit uit elkaar groeien.
// PokéRogue: (10 * wave + 175) ^ (1 + 0.005 * waveSet). Hier op onze schaal (minder rings per wave).
// ---------------------------------------------------------------------------
export function baseValue(wave: number) {
  const zone = Math.ceil(wave / 10) - 1;
  return Math.pow(2 * wave + 35, 1 + 0.005 * zone);
}
/** naar beneden afronden op 5 */
const round5 = (n: number) => Math.max(5, Math.floor(n / 5) * 5);

/** Rings voor het winnen van een wave (bosses x2, elites x1.5). */
export const WAVE_RINGS = 0.35;
export function waveRings(wave: number, kind: 'normal' | 'elite' | 'boss' = 'normal') {
  return round5(baseValue(wave) * WAVE_RINGS * (kind === 'boss' ? 2 : kind === 'elite' ? 1.5 : 1));
}
/** Rings uit een reward (Ring Monitor = 1, Eggman Monitor = 4). */
export function rewardRings(wave: number, mult: number) {
  return round5(baseValue(wave) * mult);
}
/** Alles in de shop kost zoveel keer de prijs uit PokéRogue (je houdt anders te veel rings over). */
export const PRICES = { shop: 1.4 };
export function priceAt(item: ItemDef, wave: number) {
  return round5(baseValue(wave) * item.priceMult * PRICES.shop);
}
/** Reroll van de rewards: wordt elke keer dubbel zo duur. */
export function rerollCost(wave: number, rerolls: number) {
  return round5(baseValue(wave) * 0.5) * 2 ** rerolls;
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
