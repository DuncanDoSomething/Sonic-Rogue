import { describe, expect, it } from 'vitest';
import { RICH, charColors, textWidth, wrapColors } from '../src/scenes/richText';

/** De gekleurde stukjes van een regel, met hun kleur. */
const colored = (line: string) => {
  const c = charColors(line), out: Array<[string, string]> = [];
  for (let i = 0; i < line.length; i++) {
    if (!c[i]) continue;
    const last = out[out.length - 1];
    if (last && c[i - 1] === c[i]) last[0] += line[i]; else out.push([line[i], c[i]!]);
  }
  return out;
};

describe('kleuren in uitlegtekst', () => {
  it('haakjes en leestekens om een getal krijgen geen kleur (Duncan, 21 dec 2026)', () => {
    expect(colored('10% chance of an extra turn (3 times per zone).')).toEqual([['10%', RICH.num], ['3', RICH.num]]);
    expect(colored('Raises SPD by 1. Every hit (max 4).')).toEqual([['Raises', RICH.good], ['SPD', RICH.stat], ['1', RICH.num], ['4', RICH.num]]);
  });
  it('woorden houden hun kleur, ook "Never misses" en getallen met + en %', () => {
    expect(colored('Never misses! +15% dodge.')).toEqual([['Never', RICH.good], ['misses', RICH.good], ['+15%', RICH.num], ['dodge', RICH.good]]);
    expect(colored('Costs 2 Boost:')).toEqual([['Costs', RICH.bad], ['2', RICH.num], ['Boost', RICH.stat]]);
  });
  it('wat er geneest is groen, ook het getal en de HP erachter, maar wat het kost niet (Duncan, 21 dec 2026)', () => {
    const green = (line: string) => colored(line).filter(([, c]) => c === RICH.good).map(([t]) => t);
    expect(green('Heal 25% HP (min 25 HP)')).toEqual(['Heal', '25%', 'HP', '25', 'HP']);
    expect(green('Heals 20% HP. Costs 10% HP.')).toEqual(['Heals', '20%', 'HP']);
    expect(green('Heals 10% of its max HP every 3 turns.')).toEqual(['Heals', '10%']);
    expect(green('Takes 50% damage. Lowers ATK by 1.')).toEqual([]);
  });
  it('"fi" en "fl" zijn in het lettertype samen één letter breed, dus na "first" komt er geen gat', () => {
    expect(['first', 'fly', 'Fly', 'SPD +1 ', 'fighter flies'].map(textWidth)).toEqual([32, 16, 24, 56, 88]);
  });
  it('een getal op de volgende regel hoort nog bij het woord ervoor, en markup gaat voor', () => {
    const rows = wrapColors('Heals the team 20% HP', 15);
    expect(rows.map(r => r.line)).toEqual(['Heals the team', '20% HP']);
    expect(rows[1].colors[0]).toBe(RICH.good);
    expect(wrapColors('Heals {b}20%{/} HP', 30)[0].colors[6]).toBe(RICH.bad);
  });
});
