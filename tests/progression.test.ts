import { describe, expect, it } from 'vitest';
import { BAG_SIZE, ITEMS, bagCount, baseValue, formatRings, priceAt, rerollCost, shopStock, waveRings } from '../src/data/items';
import { Fighter } from '../src/data/fighters';
import { zoneBossFor, rollZoneBosses, ZONE_BOSSES, ZONE_POOLS, canHaveRival, isBossWave, isMainBossWave, rollZoneOrder, zoneForWave, ZONES } from '../src/data/zones';
import { isUnlocked } from '../src/data/unlocks';
import { expShareAfter } from '../src/data/fighters';

describe('shop', () => {
  it('prijzen en inkomen groeien samen mee met de wave (basisbedrag zoals PokéRogue)', () => {
    expect(priceAt(ITEMS.healthRing, 1)).toBe(10);
    expect(priceAt(ITEMS.healthRing, 50)).toBeGreaterThan(priceAt(ITEMS.healthRing, 20) * 1.5);
    // een volle heal (Chili Dog) kost altijd ongeveer 8 gewonnen waves
    for (const w of [1, 20, 50, 90]) {
      const ratio = priceAt(ITEMS.chiliDog, w) / waveRings(w);
      expect(ratio).toBeGreaterThan(6.5);
      expect(ratio).toBeLessThan(11.5);
    }
    expect(waveRings(30, 'boss')).toBeGreaterThan(waveRings(30));
    expect(baseValue(90)).toBeGreaterThan(baseValue(1) * 6);
  });
  it('reroll wordt elke keer dubbel zo duur', () => {
    expect(rerollCost(10, 1)).toBe(rerollCost(10, 0) * 2);
  });

  it('de shop gebruikt de prijs van de huidige zone', () => {
    const stock = shopStock(15);
    expect(stock.find(i => i.id === 'healthRing')?.price).toBe(priceAt(ITEMS.healthRing, 15));
  });
  it('er valt nooit iets uit de shop: alleen meer keuze', () => {
    let had: string[] = [];
    for (let w = 1; w <= 90; w++) {
      const ids = shopStock(w).map(i => i.id);
      expect(had.every(id => ids.includes(id)), `wave ${w}`).toBe(true);
      had = ids;
    }
    expect(had).toEqual(Object.keys(ITEMS));
    expect(shopStock(1).map(i => i.id)).toEqual(['healthRing', 'cureRing']);
    // Revive pas in de shop na wave 30
    expect(shopStock(29).map(i => i.id)).not.toContain('revive');
    expect(shopStock(30).map(i => i.id)).toContain('revive');
  });

  it('healing gaat in procenten en de tas heeft maar 2 plekken', () => {
    const f = new Fighter('sonic', 30);
    f.hp = 1;
    ITEMS.healthRing.use(f);
    expect(f.hp).toBe(1 + Math.max(20, Math.ceil(f.maxHp * 0.1)));
    expect(BAG_SIZE).toBe(2);
    expect(bagCount({ healthRing: 1, revive: 1 })).toBe(2);
  });

  it('Revive: 50% HP, duurder dan een volle heal', () => {
    expect(priceAt(ITEMS.revive, 21)).toBeGreaterThan(priceAt(ITEMS.chiliDog, 21));
    const f = new Fighter('tails', 20);
    f.hp = 0;
    ITEMS.revive.use(f);
    expect(f.hp).toBe(Math.ceil(f.maxHp / 2));
  });
});

describe('ring-teller', () => {
  it('grote aantallen worden kort (max 4 tekens) en naar beneden afgerond', () => {
    expect([0, 595, 9999, 10000, 14000, 999999, 1000000, 1590000, 45600000, 3190000000].map(formatRings))
      .toEqual(['0', '595', '9999', '10K', '14K', '999K', '1M', '1.5M', '45M', '3.1B']);
  });
});

describe('zones en rivals', () => {
  it('wave 10 is een boss, wave 11 een nieuwe zone', () => {
    expect(isBossWave(10)).toBe(true);
    expect(zoneForWave(11).id).not.toBe(zoneForWave(10).id);
  });

  it('na de laatste zone begint de rij opnieuw', () => {
    expect(zoneForWave(ZONES.length * 10 + 1).id).toBe(ZONES[0].id);
  });

  it('random zones: Route 99 en Leaf Forest eerst, daarna geschud per poule', () => {
    for (let seed = 0; seed < 50; seed++) {
      let x = seed + 1;
      const rng = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
      const order = rollZoneOrder(rng);
      expect(order.slice(0, 2)).toEqual(['route99', 'leafforest']);
      expect([...order].sort()).toEqual(ZONES.map(z => z.id).sort());
      // elke poule blijft bij elkaar: Sky Canyon en Hot Crater altijd aan het eind
      let at = 2;
      for (const pool of ZONE_POOLS) {
        const ids = pool.flat();
        expect([...order.slice(at, at + ids.length)].sort()).toEqual([...ids].sort());
        at += ids.length;
      }
      // Music Plant en Toy Kingdom altijd direct na elkaar
      expect(Math.abs(order.indexOf('musicplant') - order.indexOf('toy'))).toBe(1);
      expect(zoneForWave(21, order).id).toBe(order[2]);
    }
  });

  it('wave 10 is altijd Eggman (Egg Hammer 3); 30, 50 en 70 zijn drie verschillende zone bosses', () => {
    for (let i = 0; i < 20; i++) {
      const b = rollZoneBosses();
      expect(zoneBossFor(10, b)).toBe('eggman');
      expect([30, 50, 70].map(w => zoneBossFor(w, b)).sort()).toEqual([...ZONE_BOSSES].sort());
    }
    // oude save met vier bosses: 30 blijft de tweede
    expect([30, 50, 70].map(w => zoneBossFor(w, ['chaos0', 'gamma', 'gemerl', 'chaos0']))).toEqual(['gamma', 'gemerl', 'chaos0']);
  });
  it('main bosses op 20, 40, 60, 80; zone-bosses op 10, 30, 50, 70', () => {
    expect([10, 20, 30, 40, 50, 60, 70, 80].map(isMainBossWave)).toEqual([false, true, false, true, false, true, false, true]);
    expect(isMainBossWave(25)).toBe(false);
  });

  it('rivals op 5, 15, 25, 35, ...', () => {
    expect([5, 14, 15, 20, 25, 35].map(canHaveRival)).toEqual([true, false, true, false, true, true]);
  });
});

describe('unlocks', () => {
  it('Sonic, Tails en Amy zijn speelbaar vanaf het begin, Knuckles en Cream niet', () => {
    expect(['sonic', 'tails', 'amy'].map(isUnlocked)).toEqual([true, true, true]);
    expect(['knuckles', 'cream'].map(isUnlocked)).toEqual([false, false]);
  });
});

describe('Exp Share', () => {
  it('0% tot wave 10, dan 50%, na wave 20 100%', () => {
    expect([1, 9, 10, 15, 19, 20, 55].map(expShareAfter)).toEqual([0, 0, 0.3, 0.3, 0.3, 0.5, 0.5]);
  });
});

describe('heals: flat of procent, wat hoger is', () => {
  it('vroeg in de run geeft het vaste getal de doorslag', () => {
    const f = new Fighter('sonic', 5);
    f.hp = 1;
    ITEMS.healthRing.use(f);
    expect(f.hp).toBe(Math.min(f.maxHp, 21));
  });
});

describe('level cap', () => {
  it('de cap is het hoogste vijand-level van de zone (de zone-boss) + 3', async () => {
    const { levelCap, foeLevelFor } = await import('../src/data/zones');
    expect(levelCap(1)).toBe(foeLevelFor(10, true) + 3);
    expect(levelCap(10)).toBe(levelCap(1));
    expect(levelCap(11)).toBe(foeLevelFor(20, true) + 3);
    expect(levelCap(11)).toBeGreaterThan(levelCap(10));
  });
  it('op de cap vervalt EXP; wie eronder zit, levelt tot de cap en niet verder', () => {
    const f = new Fighter('amy', 13);
    const ups = f.gainExp(10000, 14);
    expect(ups).toBe(1);
    expect(f.level).toBe(14);
    expect(f.exp).toBe(0);
    expect(f.gainExp(500, 14)).toBe(0);
    expect(f.level).toBe(14);
    expect(f.exp).toBe(0);
    // zonder cap gewoon door
    expect(new Fighter('amy', 13).gainExp(10000)).toBeGreaterThan(1);
  });
});

describe('seeded run', () => {
  it('zelfde seed + wave geeft dezelfde rolls; een andere wave of stroom niet', async () => {
    const { streamFor, STREAM } = await import('../src/data/rng');
    const a = streamFor(1234, 7, STREAM.wave), b = streamFor(1234, 7, STREAM.wave);
    const ra = [a(), a(), a()], rb = [b(), b(), b()];
    expect(ra).toEqual(rb);
    expect(streamFor(1234, 8, STREAM.wave)()).not.toBe(ra[0]);
    expect(streamFor(1234, 7, STREAM.rewards)()).not.toBe(ra[0]);
    for (const x of ra) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
});
