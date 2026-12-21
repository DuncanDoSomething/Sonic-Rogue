import { describe, expect, it } from 'vitest';
import { Fighter, ULTIMATE_LEVEL } from '../src/data/fighters';
import { START_RINGS } from '../src/data/zones';
import { fighterFromSave, fighterToSave } from '../src/data/save';
import { TICKET_FOR, TRAIN_PRICE, payOptions, train, trainPrice, trainSlots, trainState, type Wallet } from '../src/data/training';

const wallet = (rings: number, train = 0, gold = 0, move = 0): Wallet => ({ rings, tickets: { train, move, gold } });

describe('training in de Sonic Factory', () => {
  it('vier vakjes: zijn eigen move en de alternatieven, Attack eerst en de ultimate laatst', () => {
    const s = trainSlots(new Fighter('sonic', 10));
    expect(s.map(x => x.orig)).toEqual(['spinAttack', 'homingAttack', 'spinDash', 'lightSpeed']);
    expect(s[1].options).toEqual(['homingAttack', 'homingChain', 'homingMark', 'blueTornado']);
    expect(s.every(x => x.now === x.orig)).toBe(true);
  });
  it('vaste prijzen (Duncan: je spaart ervoor, dan mag hij niet duurder worden); op wave 1 kun je nog niks kopen', () => {
    expect(TRAIN_PRICE).toEqual([260, 300, 450, 800]);
    expect([0, 1, 2, 3].map(trainPrice)).toEqual(TRAIN_PRICE);
    expect(START_RINGS).toBeLessThan(Math.min(...TRAIN_PRICE));
    // Attack en Move 1 te doen, Move 2 en de ultimate duur
    expect(TRAIN_PRICE[2]).toBeGreaterThan(TRAIN_PRICE[1] * 1.4);
    expect(TRAIN_PRICE[3]).toBeGreaterThan(TRAIN_PRICE[2] * 1.5);
  });
  it('kopen: rings eraf, de move erin, en daarna gratis terug te wisselen', () => {
    const f = new Fighter('sonic', 10), s = trainSlots(f)[1], w = wallet(1000);
    expect(trainState(f, s, 'homingMark', w)).toBe('buy');
    expect(train(f, s, 'homingMark', w)).toEqual({ rings: trainPrice(1) });
    expect(w.rings).toBe(1000 - trainPrice(1));
    expect(f.moves).toContain('homingMark');
    const s2 = trainSlots(f)[1];
    expect(trainState(f, s2, 'homingMark', w)).toBe('now');
    // terug naar zijn eigen move, en weer terug naar Homing Mark: allebei gratis
    expect(train(f, s2, 'homingAttack', w)).toEqual({ rings: 0 });
    expect(f.moves).toContain('homingAttack');
    expect(trainState(f, trainSlots(f)[1], 'homingMark', w)).toBe('free');
  });
  it('te weinig rings: niet; de ultimate pas vanaf level 25', () => {
    const f = new Fighter('sonic', 10), w = wallet(10);
    expect(trainState(f, trainSlots(f)[0], 'quickStep', w)).toBe('poor');
    expect(train(f, trainSlots(f)[0], 'quickStep', w)).toBeUndefined();
    expect(trainState(f, trainSlots(f)[3], 'superSonic', wallet(99999))).toBe('locked');
    expect(ULTIMATE_LEVEL).toBe(25);
    f.level = ULTIMATE_LEVEL - 1;
    expect(trainState(f, trainSlots(f)[3], 'superSonic', wallet(99999))).toBe('locked');
    f.level = ULTIMATE_LEVEL;
    expect(trainState(f, trainSlots(f)[3], 'superSonic', wallet(99999))).toBe('buy');
  });
  it('tickets in drie kleuren (Duncan, 21 dec 2026): groen een Attack, paars Move 1 en 2, goud de ultimate', () => {
    const f = new Fighter('sonic', 30), s = trainSlots(f);
    expect(TICKET_FOR).toEqual(['train', 'move', 'move', 'gold']);
    expect([0, 1, 2, 3].map(i => trainState(f, s[i], s[i].options[1], wallet(0, 1)))).toEqual(['ticket', 'poor', 'poor', 'poor']);
    expect([0, 1, 2, 3].map(i => trainState(f, s[i], s[i].options[1], wallet(0, 0, 0, 1)))).toEqual(['poor', 'ticket', 'ticket', 'poor']);
    expect([0, 1, 2, 3].map(i => trainState(f, s[i], s[i].options[1], wallet(0, 0, 1)))).toEqual(['poor', 'poor', 'poor', 'ticket']);
    const w = wallet(0, 1, 1, 1);
    expect(train(f, s[3], 'superSonic', w)).toEqual({ rings: 0, ticket: 'gold' });
    expect(train(f, s[1], s[1].options[1], w)).toEqual({ rings: 0, ticket: 'move' });
    expect(train(f, s[0], 'quickStep', w)).toEqual({ rings: 0, ticket: 'train' });
    expect(w.tickets).toEqual({ train: 0, move: 0, gold: 0 });
  });
  it('ticket en genoeg rings: je kiest zelf waarmee je betaalt (Duncan, 21 dec 2026)', () => {
    const f = new Fighter('sonic', 30), s = trainSlots(f), mv = (rings: number) => wallet(rings, 0, 0, 1);
    expect(payOptions(f, s[1], s[1].options[1], mv(1000))).toEqual(['rings', 'ticket']);
    expect(payOptions(f, s[1], s[1].options[1], mv(10))).toEqual(['ticket']);
    expect(payOptions(f, s[1], s[1].options[1], wallet(1000))).toEqual(['rings']);
    expect(payOptions(f, s[1], s[1].orig, mv(1000))).toEqual([]);
    const w = mv(1000);
    expect(train(f, s[1], s[1].options[1], w, 'rings')).toEqual({ rings: trainPrice(1) });
    expect(w).toEqual(mv(1000 - trainPrice(1)));
    // zonder keuze betaalt het ticket, zoals vroeger; rings kiezen met te weinig rings: dan toch het ticket
    expect(train(f, s[2], s[2].options[1], mv(1000))).toEqual({ rings: 0, ticket: 'move' });
    expect(train(f, s[3], s[3].options[1], wallet(10, 0, 1), 'rings')).toEqual({ rings: 0, ticket: 'gold' });
  });
  it('gekochte moves blijven in de save', () => {
    const f = new Fighter('tails', 12), w = wallet(5000);
    train(f, trainSlots(f)[2], 'powerGlove', w);
    train(f, trainSlots(f)[2], 'dummyRing', w);
    const g = fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f))));
    expect(g.owned.sort()).toEqual(['dummyRing', 'powerGlove']);
    expect(g.swaps).toEqual({ glovePunch: 'dummyRing' });
  });
});
