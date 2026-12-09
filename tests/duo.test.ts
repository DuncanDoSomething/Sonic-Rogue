import { describe, expect, it } from 'vitest';
import { DUO_CHANCE_END, DUO_CHANCE_START, DUO_FOE_HP, DUO_SECOND_REWARD, TEAM_GAUGE_MAX, TEAM_MOVES, duoChance, teamMoveFor } from '../src/data/duo';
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
    expect(TEAM_MOVES).toHaveLength(15);
    for (let i = 0; i < HEROES.length; i++) for (let j = i + 1; j < HEROES.length; j++) {
      const tm = teamMoveFor(HEROES[i], HEROES[j]);
      expect(tm, `${HEROES[i]} + ${HEROES[j]}`).toBeDefined();
      expect(teamMoveFor(HEROES[j], HEROES[i])).toBe(tm);
    }
    expect(new Set(TEAM_MOVES.map(t => t.id)).size).toBe(15);
    expect(teamMoveFor('sonic', 'sonic')).toBeUndefined();
  });
});
