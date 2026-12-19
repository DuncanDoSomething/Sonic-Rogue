import { describe, expect, it } from 'vitest';
import { Fighter } from '../src/data/fighters';
import { START_RINGS } from '../src/data/zones';
import { fighterFromSave, fighterToSave } from '../src/data/save';
import { TRAIN_PRICE, train, trainPrice, trainSlots, trainState, type Wallet } from '../src/data/training';

const wallet = (rings: number, train = 0, gold = 0): Wallet => ({ rings, tickets: { train, gold } });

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
  it('te weinig rings: niet; de ultimate pas vanaf level 30', () => {
    const f = new Fighter('sonic', 10), w = wallet(10);
    expect(trainState(f, trainSlots(f)[0], 'quickStep', w)).toBe('poor');
    expect(train(f, trainSlots(f)[0], 'quickStep', w)).toBeUndefined();
    expect(trainState(f, trainSlots(f)[3], 'superSonic', wallet(99999))).toBe('locked');
    f.level = 30;
    expect(trainState(f, trainSlots(f)[3], 'superSonic', wallet(99999))).toBe('buy');
  });
  it('tickets: een Training Ticket betaalt een Attack, een Golden Ticket elk ander vakje', () => {
    const f = new Fighter('sonic', 30), s = trainSlots(f);
    expect([0, 1, 2, 3].map(i => trainState(f, s[i], s[i].options[1], wallet(0, 1, 0)))).toEqual(['ticket', 'poor', 'poor', 'poor']);
    expect([0, 1, 2, 3].map(i => trainState(f, s[i], s[i].options[1], wallet(0, 0, 1)))).toEqual(['poor', 'ticket', 'ticket', 'ticket']);
    const w = wallet(0, 1, 1);
    expect(train(f, s[3], 'superSonic', w)).toEqual({ rings: 0, ticket: 'gold' });
    expect(w.tickets).toEqual({ train: 1, gold: 0 });
    expect(train(f, trainSlots(f)[0], 'quickStep', w)).toEqual({ rings: 0, ticket: 'train' });
    expect(w.tickets).toEqual({ train: 0, gold: 0 });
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
