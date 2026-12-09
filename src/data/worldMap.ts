// ---------------------------------------------------------------------------
// Wereldkaart: na elke zone-boss loopt je character over de kaart naar de volgende zone (MapScene).
// De kaart is assets/menu/world_map.png (686x226, gemaakt met tools/build_world_map.py) en wordt op 1x getoond.
// ---------------------------------------------------------------------------
import { FINAL_WAVE, WAVES_PER_ZONE, waveInZone } from './zones';

/** Schaal waarmee de kaart getoond wordt (1x: net zo fijn als de tekst en de HUD; 2x was te grof). */
export const MAP_SCALE = 1;

/** Plek van elke zone op de kaart (in pixels van world_map.png), plus het ruimtestation van de eindbaas. */
export const MAP_SPOTS: Record<string, [number, number]> = {
  route99: [54, 64],
  leafforest: [110, 150],
  sunset: [160, 48],
  toy: [238, 104],
  musicplant: [312, 170],
  twinkle: [344, 70],
  iceparadise: [418, 134],
  skycanyon: [530, 56],
  hotcrater: [488, 164],
  final: [644, 108],
};

export interface MapTrip {
  /** zone waar je vandaan komt en waar je heen gaat (of 'final' voor het ruimtestation) */
  from: string;
  to: string;
  /** hoeveelste zone je nu ingaat (0 = de eerste); 'final' telt als na de laatste */
  step: number;
}

/**
 * Moet er voor deze wave een stukje kaart getoond worden? Bij de eerste wave van elke zone behalve de eerste
 * (van de vorige zone naar de nieuwe), en bij de eindbaas op wave 90 (naar het ruimtestation).
 */
export function mapTripFor(wave: number, order: string[]): MapTrip | undefined {
  if (wave <= 1 || wave > FINAL_WAVE) return undefined;
  const step = Math.floor((wave - 1) / WAVES_PER_ZONE);
  if (wave === FINAL_WAVE) return { from: order[step % order.length], to: 'final', step: order.length };
  if (waveInZone(wave) !== 1) return undefined;
  return { from: order[(step - 1) % order.length], to: order[step % order.length], step };
}
