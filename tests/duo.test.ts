import { describe, expect, it } from 'vitest';
import { CREAM_BLESS, DUO_CHANCE_END, DUO_CHANCE_START, DUO_FOE_HP, DUO_SECOND_REWARD, TEAM_GAUGE_MAX, TEAM_MOVES, duoChance, soloParts, soloPower, teamMoveFor } from '../src/data/duo';
import { HEROES } from '../src/data/fighters';

describe('duo battles', () => {
  it('wave 1 is altijd 1 tegen 1; daarna groeit de kans van 10% naar 30% op wave 90', () => {
    expect(duoChance(1)).toBe(0);
    expect(duoChance(2)).toBeCloseTo(DUO_CHANCE_START);
    expect(duoChance(90)).toBeCloseTo(DUO_CHANCE_END);
    expect(duoChance(150)).toBeCloseTo(DUO_CHANCE_END);
    expect(duoChance(46)).toBeGreaterThan(duoChance(20));
  });
  it('vijanden in een duo: 75% HP; de tweede geeft 25% EXP en rings; meter vol bij 12', () => {
    expect(DUO_FOE_HP).toBe(0.75);
    expect(DUO_SECOND_REWARD).toBe(0.25);
    expect(TEAM_GAUGE_MAX).toBe(12);
  });
  it('elk paar van de zes characters heeft precies één team-move (15)', () => {
    const done = TEAM_MOVES.filter(t => t.pair.every(id => HEROES.includes(id)));   // (Silver is nog in aanbouw)
    expect(done).toHaveLength(15);
    for (let i = 0; i < HEROES.length; i++) for (let j = i + 1; j < HEROES.length; j++) {
      const tm = teamMoveFor(HEROES[i], HEROES[j]);
      expect(tm, `${HEROES[i]} + ${HEROES[j]}`).toBeDefined();
      expect(teamMoveFor(HEROES[j], HEROES[i])).toBe(tm);
    }
    expect(new Set(TEAM_MOVES.map(t => t.id)).size).toBe(TEAM_MOVES.length);
    expect(teamMoveFor('sonic', 'sonic')).toBeUndefined();
    for (const id of HEROES) expect(teamMoveFor('silver', id)?.debris, `silver + ${id}`).toBe(3);   // (Silver, in ?test)
  });
  it('solo: alle stats gaan naar wie er staat, en een blast legt zijn kracht op één vijand', () => {
    const toss = teamMoveFor('sonic', 'tails')!, race = teamMoveFor('sonic', 'knuckles')!, lone = teamMoveFor('shadow', 'knuckles')!;
    expect(soloParts(toss)).toEqual([['sonic', 'SPD +1'], ['tails', 'ENEMY: RANDOM STAT -1']]);
    expect(soloParts(race)).toEqual([['sonic', 'SPD +1'], ['knuckles', 'ATK +1']]);
    expect(soloParts(lone)).toEqual([['shadow', 'ENEMY SKIPS A TURN'], ['knuckles', 'ATK +2']]);
    expect(soloPower(toss)).toBe(110);
    expect(soloPower(race)).toBe(race.power);
    expect(TEAM_MOVES.filter(t => t.pair.includes('shadow')).every(t => t.name === 'Lone Wolf' && t.skipTurn)).toBe(true);
  });
  it('elke team-move heeft van allebei iets (uitleg per character, kort genoeg voor de titelkaart)', () => {
    for (const tm of TEAM_MOVES) {
      expect(tm.parts?.map(([who]) => who).sort(), tm.name).toEqual([...tm.pair].sort());
      expect(tm.parts!.reduce((n, [, what]) => n + what.length * 8 + 20, 14), tm.name).toBeLessThanOrEqual(480);
    }
  });

  it('elke team-move met Cream: haar heal en 4 beurten 50% meer schade voor je team (Duncan, 20 dec 2026)', () => {
    expect(CREAM_BLESS).toEqual({ bless: 4, blessBonus: 0.5 });
    const withCream = TEAM_MOVES.filter(tm => tm.pair.includes('cream'));
    expect(withCream.length).toBe(6);
    for (const tm of withCream) {
      expect(tm.heal, tm.name).toBeGreaterThan(0);
      expect([tm.bless, tm.blessBonus], tm.name).toEqual([4, 0.5]);
      expect(tm.parts!.find(([who]) => who === 'cream')![1], tm.name).toContain('DMG +50%');
    }
    // zonder Cream geen schade-bonus
    for (const tm of TEAM_MOVES.filter(t => !t.pair.includes('cream'))) expect(tm.bless, tm.name).toBeUndefined();
  });
});
