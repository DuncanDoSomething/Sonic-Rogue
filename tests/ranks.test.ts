import { describe, expect, it } from 'vitest';
import { FIRST_RIVAL_PAR, PAR, parFor, payPerPoint, ringBank, waveRank, zoneLetter, zonePay, zonePoints, type Rank } from '../src/data/ranks';

describe('rank per wave (Duncan, 19 dec 2026)', () => {
  it('S = binnen de par zonder klap, A = binnen de par, B = gewonnen, C = iemand KO', () => {
    expect(waveRank({ turns: 2, par: 2, hurt: false, ko: false })).toBe('S');
    expect(waveRank({ turns: 1, par: 2, hurt: true, ko: false })).toBe('A');
    expect(waveRank({ turns: 3, par: 2, hurt: false, ko: false })).toBe('B');
    expect(waveRank({ turns: 1, par: 2, hurt: false, ko: true })).toBe('C');
  });
  it('duo (Duncan): SS = geen klap (5 punten), S = binnen 2 beurten, A = binnen 3, B = gewonnen', () => {
    expect(waveRank({ turns: 5, par: 2, hurt: false, ko: false, duo: true })).toBe('SS');
    expect(waveRank({ turns: 2, par: 2, hurt: true, ko: false, duo: true })).toBe('S');
    expect(waveRank({ turns: 3, par: 2, hurt: true, ko: false, duo: true })).toBe('A');
    expect(waveRank({ turns: 4, par: 2, hurt: true, ko: false, duo: true })).toBe('B');
    expect(waveRank({ turns: 1, par: 2, hurt: false, ko: true, duo: true })).toBe('C');
    expect(zonePoints(['SS', 'S'])).toBe(8);
  });
  it('bosses hebben een langere par dan badniks', () => {
    expect(PAR.normal).toBe(2);
    expect(PAR.boss).toBeGreaterThan(PAR.normal);
    // (`mainBoss` is alleen nog Shadow, een kort gevecht: elke machine van Eggman heeft een eigen par)
    expect(PAR.mainBoss).toBeGreaterThan(PAR.normal);
    expect(PAR.final).toBeGreaterThan(PAR.boss);
    // de rival van zone 1 is zachter, dus daar is de par korter; andere gevechten hebben in elke zone dezelfde
    expect([5, 15, 85].map(w => parFor('rival', w))).toEqual([FIRST_RIVAL_PAR, PAR.rival, PAR.rival]);
    expect([5, 15].map(w => parFor('normal', w))).toEqual([PAR.normal, PAR.normal]);
  });
  it('punten stapelen (S 3, A 2, B 1, C 0); de letter is het gemiddelde', () => {
    const z: Rank[] = ['S', 'A', 'A', 'B', 'S', 'C', 'B', 'A', 'S', 'A'];
    expect(zonePoints(z)).toBe(19);
    expect(zoneLetter(z)).toBe('A');
    expect(zoneLetter(Array(10).fill('S'))).toBe('S');
    expect(zoneLetter(Array(10).fill('C'))).toBe('C');
  });
  it('uitbetaling: punten x rings per punt (10 na zone 1, +3 per zone), plus 10% Ring Bank (max 100)', () => {
    expect([1, 2, 9].map(payPerPoint)).toEqual([10, 13, 34]);
    expect(ringBank(340)).toBe(34);
    expect(ringBank(5000)).toBe(100);
    const p = zonePay(Array(10).fill('A'), 2, 340, 1.5);
    expect(p).toMatchObject({ points: 20, perPoint: 13, bonus: 390, bank: 34, total: 424, letter: 'A' });
  });
});
