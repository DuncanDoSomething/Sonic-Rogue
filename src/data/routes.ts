// ---------------------------------------------------------------------------
// Routes (docs/design/routes.md): na elke zone kies je de volgende zone uit 2 open zones. Op zo'n keuzekaart is
// er altijd 1 Calm en 1 Wild zone. Wild = zwaardere gevechten, maar meer rings, betere kaarten en een relic van de boss.
// Calm (op een keuzekaart) = je team heelt 25% bij aankomst. Is er maar één zone open, dan is er geen keuze.
// ---------------------------------------------------------------------------
import { BOSS_TIER_ODDS, type Tier } from './rewards';

/** De zones na Route 99 en Leaf Forest, in niveaus: je kunt nooit vroeg naar een hoger niveau. */
export const ZONE_TIERS: string[][] = [
  ['sunset', 'musicplant', 'toy'],
  ['twinkle', 'iceparadise'],
  ['hotcrater', 'skycanyon'],
];
/** Route 99 en Leaf Forest liggen vast (zone 1 en 2). */
export const FIXED_ZONES = 2;

export const WILD = {
  /** vijanden (ook rivals en de boss) */
  foeHp: 1.15, foeAtk: 1.15,
  /** kans op een duo battle keer dit */
  duo: 2,
  /** rival: zoveel schilden extra */
  rivalShields: 1,
  /** rings na een gewonnen wave keer dit */
  rings: 1.5,
};
/** Calm op een keuzekaart: het team heelt zoveel van zijn max-HP bij aankomst. */
export const CALM_HEAL = 0.25;
/** Reward-kaarten in een Wild zone: gewone waves de boss-kansen, de boss zelf nog iets beter. */
export const WILD_TIER_ODDS: Record<Tier, number> = BOSS_TIER_ODDS;
export const WILD_BOSS_TIER_ODDS: Record<Tier, number> = { common: 0.45, uncommon: 0.3, rare: 0.17, superRare: 0.062, ultraRare: 0.018 };

export interface RouteOption { zone: string; wild: boolean }

/**
 * Welke zones je kunt kiezen aan het begin van zone-plek `step` (0 = de eerste zone). De plekken vóór `step`
 * staan al vast (gespeeld). 2 opties = een keuzekaart (1 Calm, 1 Wild); 1 optie = geen keuze; [] = vaste zone.
 */
export function routeOptions(order: string[], step: number, rng: () => number): RouteOption[] {
  if (step < FIXED_ZONES) return [];
  const open = order.slice(step);
  for (const tier of ZONE_TIERS) {
    const cand = tier.filter(z => open.includes(z));
    if (!cand.length) continue;
    if (cand.length === 1) return [{ zone: cand[0], wild: false }];
    // 2 van de open zones van dit niveau (geschud met de seed), en één daarvan is Wild
    const pool = [...cand];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const two = pool.slice(0, 2);
    const wild = rng() < 0.5 ? 0 : 1;
    return two.map((zone, i) => ({ zone, wild: i === wild }));
  }
  return [];
}

/** De gekozen zone op plek `step` zetten (hij ruilt met de zone die daar stond). */
export function applyRouteChoice(order: string[], step: number, zone: string): string[] {
  const out = [...order];
  const j = out.indexOf(zone);
  if (j < 0 || j === step) return out;
  [out[step], out[j]] = [out[j], out[step]];
  return out;
}
