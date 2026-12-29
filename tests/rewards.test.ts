import { describe, expect, it } from 'vitest';
import { DRIVE_ADD, DRIVE_MAX, Fighter, MAX_BOOST, MOVES, critChance, movePower, polishLabel } from '../src/data/fighters';
import { wrapChars } from '../src/scenes/richText';
import { BOSS_TIER_ODDS, CORE_WAVES, REWARDS, TIERS, TIER_ODDS, canEcho, echoOf, emptyBuffs, levelUp, rollRewards, rollTier, GOLD_WAVE, bossTicket, tickWaveBuffs, type RewardCtx } from '../src/data/rewards';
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
    expect(rollTier(() => 0.9995)).toBe('ultraRare');
    expect(rollTier(() => 0, 'uncommon')).toBe('uncommon');
  });
  it('geen 100%-heal; rare en hoger vaker dan in PokéRogue (spelers vonden ze te zeldzaam), maar niet te vaak', () => {
    expect(REWARDS.some(r => /100%/.test(r.desc(ctx())))).toBe(false);
    expect(TIERS.map(t => TIER_ODDS[t])).toEqual([0.7, 0.215, 0.065, 0.017, 0.003]);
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
  it('Boost Ring: +3 voor wie je kiest, niet als iedereen vol zit', () => {
    const c = ctx(); c.party[1].boost = 2;
    R('boostRing').apply(c, c.party[1]); expect(c.party[1].boost).toBe(5);
    c.party.forEach(f => { f.boost = MAX_BOOST; });
    expect(R('boostRing').available!(c)).toBe(false);
  });
  it('elke uitleg past op een balk: 2 regels van 25 tekens', () => {
    const c = ctx({ interactive: true, zoneReset: { kind: 'frostbite', run: () => '' } });
    for (const r of REWARDS) for (let i = 0; i < 40; i++) {
      const x = r.roll && r.available!(c) ? r.roll(c, Math.random) : r;
      expect(wrapChars(x.desc(c), 25).length, `${x.name}: ${x.desc(c)}`).toBeLessThanOrEqual(2);
      // met 4 kaarten: één regel
      expect(wrapChars((x.short ?? x.desc)(c), 25).length, `${x.name} kort`).toBe(1);
    }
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
  it('Cores: 5 waves; dezelfde nog een keer zet alleen de teller terug, verschillende werken samen', () => {
    const c = ctx();
    R('core_atk').apply(c);
    tickWaveBuffs(c.buffs); tickWaveBuffs(c.buffs);
    expect(c.buffs.cores).toEqual({ atk: CORE_WAVES - 2, def: 0, spd: 0 });
    expect(R('core_atk').available?.(c) ?? true).toBe(true);
    R('core_atk').apply(c); R('core_spd').apply(c);
    expect(c.buffs.cores).toEqual({ atk: CORE_WAVES, def: 0, spd: CORE_WAVES });
  });
  it('Chaos Drive: vaste base stats erbij, max 5 per stat', () => {
    const c = ctx(), f = c.party[0], was = { atk: f.stat('atk'), hp: f.maxHp };
    for (let i = 0; i < 300; i++) { const d = R('chaosDrive').roll!(c, Math.random); if (d.canTarget!(f)) d.apply(c, f); }
    expect(Object.values(f.drives)).toEqual([DRIVE_MAX, DRIVE_MAX, DRIVE_MAX, DRIVE_MAX]);
    expect(f.stat('atk')).toBe(was.atk + DRIVE_ADD.atk * DRIVE_MAX);
    expect(f.maxHp).toBe(was.hp + DRIVE_ADD.hp * DRIVE_MAX);
    c.party.slice(1).forEach(g => { g.drives = { ...f.drives }; });
    expect(R('chaosDrive').available!(c)).toBe(false);
  });
  it('moves zijn geen rewards meer (die koop je in de training); een zone-boss geeft een ticket, wave 50 een Golden Ticket', () => {
    for (const id of ['attackUp', 'moveUp', 'ultUp', 'memory', 'keepMoves']) expect(REWARDS.some(r => r.id === id), id).toBe(false);
    for (let i = 0; i < 300; i++) expect(rollRewards(ctx({ interactive: true })).some(r => !!r.upgrade)).toBe(false);
    expect([10, 30, GOLD_WAVE, 70].map(bossTicket)).toEqual(['train', 'train', 'gold', 'train']);
  });
  it('Training Ticket, Move Ticket (paars, rare) en Golden Ticket: tellen op in je buffs', () => {
    const c = ctx();
    R('trainTicket').apply(c); R('trainTicket').apply(c); R('moveTicket').apply(c); R('goldTicket').apply(c);
    expect([c.buffs.trainTickets, c.buffs.moveTickets, c.buffs.goldTickets]).toEqual([2, 1, 1]);
    expect(['trainTicket', 'moveTicket', 'goldTicket'].map(id => R(id).tier)).toEqual(['rare', 'rare', 'superRare']);
    expect(R('capsule').available!(ctx())).toBe(false);
    expect(R('capsule').available!(ctx({ interactive: true }))).toBe(true);
  });
  it('de derde regel in het Fight-menu past naast het terug-knopje (hooguit 12 tekens), ook met Move Polish en Chaos Fusion samen', () => {
    const f = new Fighter('amy', 30), label = (id: string, n: number, fused: boolean) => { f.polish = n ? { [id]: n } : {}; f.fused = fused ? [id] : []; return polishLabel(f, MOVES[id]); };
    expect([label('hammerSmash', 0, false), label('hammerSmash', 2, false), label('hammerSmash', 0, true), label('hammerSmash', 3, true)]).toEqual(['', 'POLISH +16', 'FUSED x1.5', 'PWR +24 x1.5']);
    for (const id of Object.keys(MOVES)) for (const n of [0, 1, 2, 3]) for (const fused of [false, true]) expect(label(id, n, fused).length, id).toBeLessThanOrEqual(12);
  });

  it('Move Polish: +8 power, max 3 per move; Chaos Fusion x1,5, alleen op nieuwe moves en maar één keer', () => {
    const c = ctx(), f = c.party[2], m = MOVES.hammerSmash;
    for (let i = 0; i < 3; i++) R('polish').apply(c, f, 'hammerSmash');
    expect(movePower(m, f)).toBe(m.power + 24);
    expect(R('polish').moves!(f)).not.toContain('hammerSmash');
    expect(R('fusion').available!(c)).toBe(false);
    f.swaps.hammerSmash = 'heavyHammer';
    expect(R('fusion').moves!(f)).toEqual(['heavyHammer']);
    R('fusion').apply(c, f, 'heavyHammer');
    expect(movePower(MOVES.heavyHammer, f)).toBe(MOVES.heavyHammer.power * 1.5);
    expect(R('fusion').available!(c)).toBe(false);
  });
  it('Critical Lens: +10% crit-kans erbij', () => {
    const f = new Fighter('sonic', 20), was = critChance(f);
    f.critFlat = 0.2;
    expect(critChance(f)).toBeCloseTo(was + 0.2);
  });
  it('Chaos Echo: niet bij ultimates, multi-hits en heals, en zonder bijeffecten', () => {
    const f = new Fighter('knuckles', 40);
    expect(canEcho(f, MOVES.spinAttack)).toBe(true);
    for (const id of ['drillPunch', 'guard', f.ultId!]) expect(canEcho(f, MOVES[id]), id).toBe(false);
    expect(echoOf(MOVES.homingAttack).selfStages).toBeUndefined();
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
  it('Level Capsule: +1 level voor wie je kiest; Emerald Shard: hele team', () => {
    const c = ctx();
    R('level').apply(c, c.party[1]);
    expect(c.party.map(f => f.level)).toEqual([10, 11, 10]);
    R('shard').apply(c);
    expect(c.party.map(f => f.level)).toEqual([11, 12, 11]);
  });
  it('level-up items: Level Capsule is uncommon, Emerald Shard is rare', () => {
    expect(R('level').tier).toBe('uncommon');
    expect(R('shard').tier).toBe('rare');
  });
  it('levelUp geeft de extra max-HP er ook bij als HP', () => {
    const f = new Fighter('knuckles', 10);
    const gap = f.maxHp - f.hp;
    levelUp(f);
    expect(f.maxHp - f.hp).toBe(gap);
  });
});

import { EGGMAN, RELICS, RELIC_LIST, rollRelics, rollEggman, rubySteps, rubyHit, startChoices, setLevel } from '../src/data/relics';
describe('relics', () => {
  it('elke relic heeft een naam, beschrijving en icoon; Eggman-relics hebben een nadeel', () => {
    for (const r of RELIC_LIST) {
      expect(r.name && r.desc && r.icon[0], r.id).toBeTruthy();
      if (r.type === 'eggman') expect(r.catch, r.id).toBeTruthy();
      // (spelers wisten niet wat "par" betekent: wij schrijven "turns", 29 dec 2026)
      expect(`${r.desc} ${r.catch ?? ''}`, r.id).not.toMatch(/\bpar\b/i);
    }
  });
  it('de tekst van de Eggman-relics noemt de getallen die de game gebruikt', () => {
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    expect(RELICS.mimicChip.catch).toContain(`${pct(1 - EGGMAN.mimicHp)} less max HP`);
    expect(RELICS.mimicChip.desc).toContain('traits and stat raises');
    expect(RELICS.eggMobileCore.catch).toContain(`to ${pct(EGGMAN.coreHeal)} HP`);
    expect(RELICS.eggEngine.catch).toContain(`${pct(1 - EGGMAN.engineHeal)} weaker`);
    expect(RELICS.eggEngine.desc).toContain(`${pct(EGGMAN.engineChance)} chance`);
    expect(RELICS.emeraldReplica.desc).toContain(`+${pct(EGGMAN.replicaPer)} damage per emerald`);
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
