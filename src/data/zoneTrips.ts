// ---------------------------------------------------------------------------
// Tussen twee zones ga je naar de Sonic Factory (FactoryScene), waar je de volgende zone kiest. Vroeger liep je over een
// wereldkaart (een AI-plaatje: weg sinds de Factory live ging, Duncan 18 dec 2026). Hier staat alleen wanneer dat is.
// ---------------------------------------------------------------------------
import { FINAL_WAVE, WAVES_PER_ZONE, waveInZone } from './zones';

export interface MapTrip {
  /** zone waar je vandaan komt en waar je heen gaat (of 'final' voor het ruimtestation) */
  from: string;
  to: string;
  /** hoeveelste zone je nu ingaat (0 = de eerste); 'final' telt als na de laatste */
  step: number;
}

/**
 * Gaat deze wave eerst naar de Sonic Factory? Bij de eerste wave van elke zone behalve de eerste (van de vorige zone naar
 * de nieuwe), en bij de eindbaas op wave 90.
 */
export function mapTripFor(wave: number, order: string[]): MapTrip | undefined {
  if (wave <= 1 || wave > FINAL_WAVE) return undefined;
  const step = Math.floor((wave - 1) / WAVES_PER_ZONE);
  if (wave === FINAL_WAVE) return { from: order[step % order.length], to: 'final', step: order.length };
  if (waveInZone(wave) !== 1) return undefined;
  return { from: order[(step - 1) % order.length], to: order[step % order.length], step };
}
