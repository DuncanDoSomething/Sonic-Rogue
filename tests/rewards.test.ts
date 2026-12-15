import { describe, expect, it } from 'vitest';
import { Fighter, MAX_BOOST, MOVES, MOVE_CHIP_POWER, movePower } from '../src/data/fighters';
import { BOSS_TIER_ODDS, REWARDS, TIERS, TIER_ODDS, emptyBuffs, levelUp, rollRewards, rollTier, type RewardCtx } from '../src/data/rewards';
import { rewardRings } from '../src/data/items';

function ctx(over: Partial<RewardCtx> = {}): RewardCtx {
  const party = [new Fighter('sonic', 10), new Fighter('tails', 10), new Fighter('amy', 10)];
  let rings = 0;
  return { player: party[0], party, wave: 10, buffs: emptyBuffs(), nextIsBoss: false, gainRings: n => { rings += n; void rings; }, ...over };
}
const R = (id: string) => REWARDS.find(r => r.id === id)!;

describe('reward-tiers', () => {
  it('de kansen tellen op tot 100%', () => {
    expect(TIERS.reduce((n, t) => n + TIER_ODDS[t], 0)).toBeCloseTo(1, 5);
  });
  it('rollTier volgt de kansen (en de minimale tier)', () => {
    expect(rollTier(() => 0)).toBe('common');
    expect(rollTier(() => 0.999)).toBe('ultraRare');
    expect(rollTier(() => 0, 'uncommon')).toBe('uncommon');
  });
  it('geen 100%-heal meer; de 50%-heal is rare', () => {
    expect(REWARDS.some(r => /100%/.test(r.desc(ctx())))).toBe(false);
    expect(R('heal50').tier).toBe('rare');
    expect(R('heal20').tier).toBe('uncommon');
  });
  it('3 verschillende rewards, altijd gevuld', () => {
    for (let i = 0; i < 200; i++) {
      const out = rollRewards(ctx());
      expect(out).toHaveLength(3);
      expect(new Set(out).size).toBe(3);
    }
  });
  it('na een Eggman Alarm: alles minstens uncommon', () => {
    for (let i = 0; i < 200; i++) expect(rollRewards(ctx(), 3, Math.random, 'uncommon').every(r => r.tier !== 'common')).toBe(true);
  });
});

describe('rewards', () => {
  it('Boost: Speed Shoes +1, Super Boost +2, niet als de meter vol is', () => {
    const c = ctx(); c.player.boost = 2;
    R('boost').apply(c); expect(c.player.boost).toBe(3);
    R('boost2').apply(c); expect(c.player.boost).toBe(5);
    c.player.boost = MAX_BOOST;
    expect(R('boost').available!(c)).toBe(false);
  });
  it('heals: niet als iedereen vol zit; je kiest wie; flat of %, wat hoger is', () => {
    const c = ctx();
    expect(R('heal20').available!(c)).toBe(false);
    c.party[1].hp = 1;
    expect(R('heal20').available!(c)).toBe(true);
    expect(R('heal20').canTarget!(c.party[0])).toBe(false);
    R('heal20').apply(c, c.party[1]);
    expect(c.party[1].hp).toBe(1 + Math.max(25, Math.ceil(c.party[1].maxHp * 0.25)));
  });
  it('na een boss is de kans op zeldzame rewards hoger', () => {
    expect(BOSS_TIER_ODDS.ultraRare).toBeGreaterThan(TIER_ODDS.ultraRare);
    expect(BOSS_TIER_ODDS.superRare).toBeGreaterThan(TIER_ODDS.superRare);
    expect(TIERS.reduce((n, t) => n + BOSS_TIER_ODDS[t], 0)).toBeCloseTo(1, 5);
  });
  it('buffs stapelen niet', () => {
    const c = ctx();
    R('magnet').apply(c); expect(c.buffs.magnetWaves).toBe(3); expect(R('magnet').available!(c)).toBe(false);
    R('invincible2').apply(c); expect(R('invincible').available!(c)).toBe(false);
  });
  it('Eggman Monitor: veel rings, team -25% HP maar niemand gaat KO', () => {
    let got = 0;
    const c = ctx({ gainRings: n => { got += n; } });
    c.party[1].hp = 3;
    R('eggman').apply(c);
    expect(got).toBe(rewardRings(10, 4));
    expect(c.party[0].hp).toBe(c.party[0].maxHp - Math.ceil(c.party[0].maxHp * 0.25));
    expect(c.party[1].hp).toBe(1);
  });
  it('Eggman Alarm komt niet voor een boss-wave', () => {
    expect(R('alarm').available!(ctx({ nextIsBoss: true }))).toBe(false);
  });
  it('Chaos Drive: +1 level voor wie je kiest; Emerald Shard: hele team', () => {
    const c = ctx();
    R('chaosDrive').apply(c, c.party[1]);
    expect(c.party.map(f => f.level)).toEqual([10, 11, 10]);
    R('shard').apply(c);
    expect(c.party.map(f => f.level)).toEqual([11, 12, 11]);
  });
  it('levelUp geeft de extra max-HP er ook bij als HP', () => {
    const f = new Fighter('knuckles', 10);
    const gap = f.maxHp - f.hp;
    levelUp(f);
    expect(f.maxHp - f.hp).toBe(gap);
  });
  it('Move Chip: Spin Attack +30, niet meer aangeboden als iedereen hem heeft', () => {
    const c = ctx();
    R('moveChip').apply(c, c.party[0]);
    expect(movePower(MOVES.spinAttack, c.party[0])).toBe(MOVES.spinAttack.power + MOVE_CHIP_POWER);
    expect(R('moveChip').canTarget!(c.party[0])).toBe(false);
    c.party.forEach(f => { f.spinChip = true; });
    expect(R('moveChip').available!(c)).toBe(false);
  });
});

import { RELICS, RELIC_LIST, rollRelics, rollEggman, rubySteps, rubyHit, startChoices, setLevel } from '../src/data/relics';
describe('relics', () => {
  it('elke relic heeft een naam, beschrijving en icoon; Eggman-relics hebben een nadeel', () => {
    for (const r of RELIC_LIST) {
      expect(r.name && r.desc && r.icon[0], r.id).toBeTruthy();
      if (r.type === 'eggman') expect(r.catch, r.id).toBeTruthy();
    }
  });
  it('rival-keuze: 2 verschillende, geen Eggman-relics, niks dat je al hebt, character-relics alleen met dat character', () => {
    for (let i = 0; i < 200; i++) {
      const owned = ['spring', 'airShoes'];
      const r = rollRelics(2, owned, ['sonic', 'tails']);
      expect(r).toHaveLength(2);
      expect(r[0].id).not.toBe(r[1].id);
      for (const x of r) {
        expect(x.type).not.toBe('eggman');
        expect(owned).not.toContain(x.id);
        if (x.hero) expect(['sonic', 'tails']).toContain(x.hero);
      }
    }
  });
  it('startkeuze: Speed, Fly, Power en Eggman; Eggman-keuze: 3 verschillende', () => {
    const s = startChoices(['sonic']);
    expect(s.map(r => r.type)).toEqual(['speed', 'fly', 'power', 'eggman']);
    const e = rollEggman(3, []);
    expect(new Set(e.map(r => r.id)).size).toBe(3);
    expect(e.every(r => r.type === 'eggman')).toBe(true);
  });
  it('Phantom Ruby: telt elk verhoogd stapje (verlaagde niet); 25% kans op 1 van 3 stats', () => {
    expect(rubySteps({ atk: 2, def: -3, spd: 1 })).toBe(3);
    expect(rubySteps({ atk: 0, def: 0, spd: 0 })).toBe(0);
    const dice = (...v: number[]) => () => v.shift()!;
    expect(rubyHit(dice(0.25, 0))).toBeUndefined();
    expect([0, 0.4, 0.99].map(x => rubyHit(dice(0.2, x)))).toEqual(['atk', 'def', 'spd']);
  });
  it('set-niveau: 3 en 5 relics van een type', () => {
    expect(setLevel(['spring', 'bounceBracelet'], 'speed')).toBe(0);
    expect(setLevel(['spring', 'bounceBracelet', 'airShoes'], 'speed')).toBe(3);
    expect(setLevel(['spring', 'bounceBracelet', 'airShoes', 'speedShoes', 'timeStone'], 'speed')).toBe(5);
    expect(RELICS.spring.type).toBe('speed');
  });
});
