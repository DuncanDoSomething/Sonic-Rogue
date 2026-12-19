import { describe, expect, it } from 'vitest';
import { applyRouteChoice, routeOptions } from '../src/data/routes';
import { rollBall, rollNote, windGust } from '../src/data/zoneFx';
import { Fighter, MOVES } from '../src/data/fighters';
import { mulberry32 } from '../src/data/rng';

const ORDER = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon'];

describe('routes', () => {
  it('Route 99 en Leaf Forest liggen vast', () => {
    expect(routeOptions(ORDER, 0, mulberry32(1))).toEqual([]);
    expect(routeOptions(ORDER, 1, mulberry32(1))).toEqual([]);
  });
  it('een keuzekaart heeft 2 zones uit het laagste open niveau: 1 Calm en 1 Wild', () => {
    for (let seed = 1; seed < 50; seed++) {
      const o = routeOptions(ORDER, 2, mulberry32(seed));
      expect(o).toHaveLength(2);
      expect(o.filter(x => x.wild)).toHaveLength(1);
      for (const x of o) expect(['sunset', 'musicplant', 'toy']).toContain(x.zone);
    }
  });
  it('met één open zone in het niveau: geen keuze en nooit Wild (nooit vroeg naar een hoger niveau)', () => {
    const o = routeOptions(ORDER, 4, mulberry32(3));
    expect(o).toEqual([{ zone: 'toy', wild: false }]);
  });
  it('de gekozen zone ruilt naar zijn plek', () => {
    expect(applyRouteChoice(ORDER, 2, 'toy').slice(2, 5)).toEqual(['toy', 'musicplant', 'sunset']);
  });
  it('zelfde seed = zelfde keuze', () => {
    expect(routeOptions(ORDER, 2, mulberry32(7))).toEqual(routeOptions(ORDER, 2, mulberry32(7)));
  });
});

describe('zone-effecten', () => {
  it('Wrong Note nooit twee keer achter elkaar', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 200; i++) expect(rollNote('wrong', rng)).not.toBe('wrong');
  });
  it('de Eggman Jackpot en de -10% HP-bal komen niet op de eerste wave van Toy Kingdom', () => {
    const rng = mulberry32(9);
    for (let i = 0; i < 500; i++) expect(rollBall(rng, true)).not.toMatch(/^egg[23]$/);
    // daarna wel
    const later = new Set(Array.from({ length: 500 }, () => rollBall(rng, false)));
    expect(later.has('egg2')).toBe(true);
  });
  it('windklok: op 3 een kans, op 4 altijd', () => {
    expect(windGust(2, () => 0)).toBe(false);
    expect(windGust(3, () => 0)).toBe(true);
    expect(windGust(3, () => 0.9)).toBe(false);
    expect(windGust(4, () => 0.9)).toBe(true);
  });
  it('Ice Paradise: niet twee keer dezelfde move, de basis-Attack wel als er niks anders kan', () => {
    const f = new Fighter('sonic', 10);
    f.slippery = true;
    f.boost = 6;
    f.lastMove = 'homingAttack';
    expect(f.canUse(MOVES.homingAttack)).toBe(false);
    f.lastMove = 'spinAttack';
    expect(f.canUse(MOVES.spinAttack)).toBe(false);
    f.boost = 0;
    expect(f.canUse(MOVES.spinAttack)).toBe(true);
  });
});
