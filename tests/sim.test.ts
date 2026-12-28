import { describe, expect, it } from 'vitest';
import { Battle } from '../sim/engine';
import { goodPlayer } from '../sim/policy';
import { Fighter, MOVES, type StageKey } from '../src/data/fighters';
import { ZONES } from '../src/data/zones';

// De balans-simulatie (sim/) moet blijven werken als er moves of characters veranderen.
describe('balans-simulatie', () => {
  it('speelt een paar korte runs zonder te crashen, en is herhaalbaar met dezelfde seed', () => {
    for (const team of [['sonic', 'tails', 'amy'], ['knuckles', 'cream', 'shadow']]) {
      const a = new Battle(team, goodPlayer, 7, 25).run();
      const b = new Battle(team, goodPlayer, 7, 25).run();
      expect(a.reached).toBeGreaterThan(1);
      expect(a.reached).toBe(b.reached);
      expect(Object.keys(a.per)).toEqual(expect.arrayContaining(team));
    }
  });
});

// De Mimic Chip kopieert de stat-verhogingen van vijanden, en Mirror Ice die van moves: samen mogen ze nooit blijven kopieren.
describe('Mimic Chip en Mirror Ice', () => {
  const ice = ZONES.find(z => z.id === 'iceparadise')!.effect;
  /** Rival-Amy tegen Sonic, met of zonder de chip, in Ice Paradise of niet. */
  const fight = (o: { chip?: boolean; ice?: boolean; relics?: string[]; rival?: boolean }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const b = new Battle(['sonic', 'tails', 'cream'], goodPlayer, 3, 30) as any;
    b.relics = [...(o.chip === false ? [] : ['mimicChip']), ...(o.relics ?? [])];
    b.wave = 25; b.rival = o.rival ?? true; b.fieldEffect = o.ice ? ice : undefined;
    b.enemy = new Fighter('amy', 20);
    b.player.level = 20; b.player.hp = b.player.maxHp;
    const stages = () => [b.player, b.enemy].map((f: Fighter) => ({ ...f.stages }));
    /** Een move die zijn eigen stats verandert, en verder niks doet (en dus nooit mist). */
    const use = (who: Fighter, tgt: Fighter, selfStages: Partial<Record<StageKey, number>>) =>
      b.doAttack(who, tgt, { ...MOVES.harden, selfStages }, undefined, 0, 1, true);
    return { b, stages, use };
  };
  const plus = (o: Partial<Record<StageKey, number>>) => ({ atk: 0, def: 0, spd: 0, acc: 0, ...o });

  it('een verhoging van een rival krijgt je fighter ook, een verlaging niet, en zonder chip of rival gebeurt er niks', () => {
    const a = fight({});
    a.use(a.b.enemy, a.b.player, { atk: 2, def: -1 });
    expect(a.stages()).toEqual([plus({ atk: 2 }), plus({ atk: 2, def: -1 })]);
    // andersom niet: wat jij erbij krijgt is van jou
    a.use(a.b.player, a.b.enemy, { spd: 1 });
    expect(a.stages()).toEqual([plus({ atk: 2, spd: 1 }), plus({ atk: 2, def: -1 })]);
    for (const o of [{ chip: false }, { rival: false }]) {
      const c = fight(o);
      c.use(c.b.enemy, c.b.player, { atk: 2 });
      expect(c.stages()).toEqual([plus({}), plus({ atk: 2 })]);
    }
  });
  it('in Ice Paradise gaat elke verhoging precies een keer rond, van welke kant hij ook komt', () => {
    // jouw move: het ijs geeft hem aan de vijand, en de chip pakt hem niet nog een keer terug
    const mine = fight({ ice: true });
    mine.use(mine.b.player, mine.b.enemy, { spd: 1 });
    expect(mine.stages()).toEqual([plus({ spd: 1 }), plus({ spd: 1 })]);
    // zijn move: het ijs geeft hem al aan jou, dus de chip niet ook nog eens
    const his = fight({ ice: true });
    his.use(his.b.enemy, his.b.player, { atk: 1 });
    expect(his.stages()).toEqual([plus({ atk: 1 }), plus({ atk: 1 })]);
    // om en om: elke move telt een keer, voor allebei
    for (let i = 0; i < 2; i++) { his.use(his.b.player, his.b.enemy, { def: 1 }); his.use(his.b.enemy, his.b.player, { def: 1 }); }
    expect(his.stages()).toEqual([plus({ atk: 1, def: 4 }), plus({ atk: 1, def: 4 })]);
  });
  it('wat niet van een move komt spiegelt het ijs niet: dat kopieert de chip gewoon, en met de Sunglasses ook de moves', () => {
    const rage = fight({ ice: true });
    rage.b.raise(rage.b.enemy, 'def', 1);
    expect(rage.stages()).toEqual([plus({ def: 1 }), plus({ def: 1 })]);
    const shades = fight({ ice: true, relics: ['sunglasses'] });
    shades.use(shades.b.enemy, shades.b.player, { atk: 1 });
    expect(shades.stages()).toEqual([plus({ atk: 1 }), plus({ atk: 1 })]);
    shades.use(shades.b.player, shades.b.enemy, { spd: 1 });
    expect(shades.stages()).toEqual([plus({ atk: 1, spd: 1 }), plus({ atk: 1 })]);
  });
});
