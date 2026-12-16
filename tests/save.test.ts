import { describe, expect, it, beforeEach } from 'vitest';
import { FIGHTERS, Fighter, MOVES } from '../src/data/fighters';
import { ALTS, applyUpgrade, rollUpgrades, upgradesFor } from '../src/data/moveAlts';
import { clearRun, fighterFromSave, fighterToSave, loadRun, saveRun } from '../src/data/save';

// Vitest draait in Node: een simpele localStorage om de save te testen
const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  },
});

describe('Move Upgrades', () => {
  it('een upgrade vervangt de move, ook na opslaan en laden; onbekende moves vallen terug', () => {
    const f = new Fighter('amy', 30);
    expect(f.moves).toEqual(['spinAttack', 'hammerSmash', 'hammerTwirl', 'tornadoHammer']);
    applyUpgrade({ f, from: 'hammerSmash', to: 'heavyHammer' });
    f.focused = true;
    expect(fighterFromSave(fighterToSave(f)).focused).toBe(true);
    applyUpgrade({ f, from: 'tornadoHammer', to: 'roseTyphoon' });
    expect(f.moves).toEqual(['spinAttack', 'heavyHammer', 'hammerTwirl', 'roseTyphoon']);
    expect(f.ultId).toBe('roseTyphoon');
    expect(fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f)))).moves).toEqual(f.moves);
    const s = fighterToSave(f); s.swaps = { hammerSmash: 'bestaatNiet', spinAttack: 'heavyHammer' };
    expect(fighterFromSave(s).moves).toEqual(['spinAttack', 'hammerSmash', 'hammerTwirl', 'tornadoHammer']);
  });
  it('Chaos Drives, Move Polish en Chaos Fusion blijven bewaard (ook de extra HP)', () => {
    const f = new Fighter('amy', 30);
    f.drives.hp = 5; f.drives.atk = 2; f.polish.hammerSmash = 2; f.fused.push('heavyHammer'); f.hp = f.maxHp;
    const g = fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f))));
    expect([g.drives, g.polish, g.fused, g.hp, g.stat('atk')]).toEqual([f.drives, f.polish, f.fused, f.maxHp, f.stat('atk')]);
  });
  it('wat Cream in deze zone deed blijft bewaard (heals, schild, Guardian Chao), en een vorm met zijn beurten', () => {
    const f = new Fighter('cream', 30);
    f.healCount = 4; f.shieldHp = 12; f.chaoGuard = true;
    const g = fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f))));
    expect([g.healCount, g.shieldHp, g.chaoGuard]).toEqual([4, 12, true]);
    const s = new Fighter('sonic', 30);
    s.enterForm('superSonic'); s.formTurns = 2;
    const t = fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(s))));
    expect([t.form, t.formTurns]).toEqual(['superSonic', 2]);
  });
  it('elk alternatief hoort bij een move van dat character, en je krijgt nooit de move die je al hebt', () => {
    for (const [id, a] of Object.entries(ALTS)) {
      expect(MOVES[id], id).toBeTruthy();
      const d = FIGHTERS[a.hero];
      expect([...d.moves, d.ultimate], id).toContain(a.of);
    }
    const party = ['sonic', 'tails', 'amy'].map(h => new Fighter(h, 10));
    const u = rollUpgrades(3, party);
    expect(new Set(u.map(x => x.f)).size).toBe(3);
    applyUpgrade(u[0]);
    expect(upgradesFor(u[0].f).some(x => x.to === u[0].to)).toBe(false);
  });
});

describe('auto-save', () => {
  beforeEach(() => store.clear());

  it('een character komt precies zo terug als hij was opgeslagen', () => {
    const f = new Fighter('amy', 17);
    f.hp = 12; f.exp = 40; f.boost = 5; f.raise('atk');
    const back = fighterFromSave(fighterToSave(f));
    expect([back.def.id, back.level, back.hp, back.exp, back.boost, back.stages.atk]).toEqual(['amy', 17, 12, 40, 5, 1]);
  });

  it('run-statistieken (voor de run summary) blijven bewaard', () => {
    const f = new Fighter('tails', 12);
    f.runDmg = 900; f.runKos = 14; f.runDowns = 2;
    const back = fighterFromSave(fighterToSave(f));
    expect([back.runDmg, back.runKos, back.runDowns]).toEqual([900, 14, 2]);
  });

  it('Iron Fists (al gebruikt deze zone) blijft bewaard', () => {
    const k = new Fighter('knuckles', 20);
    k.sashUsed = true;
    expect(fighterFromSave(fighterToSave(k)).sashUsed).toBe(true);
    expect(fighterFromSave(fighterToSave(new Fighter('knuckles', 20))).sashUsed).toBe(false);
  });

  it('opslaan, laden en wissen', () => {
    expect(loadRun()).toBeNull();
    saveRun({ wave: 23, rings: 140, emeralds: 2, expShare: 0.5, bag: { healthRing: 2 }, rivalsMet: ['knuckles'], active: 1,
      party: [new Fighter('sonic', 20), new Fighter('tails', 19)].map(fighterToSave) });
    const s = loadRun()!;
    expect([s.wave, s.rings, s.emeralds, s.active, s.party.length]).toEqual([23, 140, 2, 1, 2]);
    clearRun();
    expect(loadRun()).toBeNull();
  });

  it('een kapotte save wordt genegeerd in plaats van te crashen', () => {
    store.set('sonicrogue_run', '{kapot');
    expect(loadRun()).toBeNull();
  });
});
