import { describe, expect, it } from 'vitest';
import { wrapColors } from '../src/scenes/richText';
import { Fighter, MAX_BOOST, MOVES, calcHit, canIce, canStun, dodgeChance, hitChance, isKo, makeHammer, neverMisses, onLastShield, passesUnder, reachesSky, shieldCap, shieldRage, spikeRecoil, startHammerTank } from '../src/data/fighters';
import { BOMBING, BOSS_RULES, CHILL, DICE, FEEDBACK, HAMMER, HAND, KNOCK, RETURN, ROLL, backfire, bombSize, bombsAway, chargesFor, chillOf, climbIn, crushIn, cubeLook, discsFor, discsLit, discsOff, freezeIn, frostRound, hammerBack, hammerDue, hammerOff, handCrush, handGrab, handOpens, handRound, handShields, holding, iceChance, iceHit, isHigh, knockDown, lightDiscs, loadCannon, loadedBomb, reload, onSpikes, rollDice, ruleDeals, ruleFor, ruleMove, ruleNext, ruleNow, rulePose, ruleRoundEnd, ruleTaken, sidesFor, snowShields, spdAhead, startRule, strikeNext, turnsToSlam, type RulePhase } from '../src/data/bossRules';

const boss = () => {
  const e = new Fighter('eggman', 11);
  e.segments = 4; e.typeOverride = 'power'; e.rule = startRule('hammerDown'); e.hp = e.maxHp;
  return e;
};
/** nooit missen, geen crit, gemiddelde roll */
const fixed = () => { const seq = [0, 0.999, 0.5]; let i = 0; return () => seq[i++ % 3]; };

describe('Hammer Down (Egg Hammer 3)', () => {
  it('alleen Route 99 heeft hem, met een vast type', () => {
    expect(ruleFor('route99')?.id).toBe('hammerDown');
    expect(ruleFor('route99')?.type).toBe('power');
    // (elke zone heeft zijn eigen machine met een eigen regel)
    const zones = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon'];
    expect(new Set(zones.map(z => ruleFor(z)?.id)).size).toBe(zones.length);
    expect(ruleFor('nergens')).toBeUndefined();
  });

  it('twee beurten opladen, dan de klap, dan repareren, en weer van voren af aan', () => {
    const e = boss(), seen: string[] = [];
    for (let i = 0; i < 5; i++) { seen.push(ruleMove(e.rule!)); ruleNext(e.rule!); }
    expect(seen).toEqual(['hammerCharge', 'hammerCharge', 'hammerDown', 'hammerRepair', 'hammerCharge']);
  });

  it('bij het laatste schild een oplaadbeurt minder, ook als dat midden in het opladen breekt', () => {
    const e = boss();
    expect(chargesFor(false)).toBe(2); expect(chargesFor(true)).toBe(1);
    e.shieldsBroken = 3;
    expect(onLastShield(e)).toBe(true);
    expect(turnsToSlam(e, true)).toBe(1);
    ruleNext(e.rule!, { last: true });
    expect(e.rule!.phase).toBe('slam');
    // tweede oplaadbeurt en dan pas het laatste schild: gewoon de klap
    e.rule = startRule('hammerDown'); ruleNext(e.rule);
    expect(turnsToSlam(e, true)).toBe(1);
    ruleNext(e.rule, { last: true });
    expect(e.rule.phase).toBe('slam');
  });

  it('beurt kwijt = opnieuw opladen, uit elke stap', () => {
    for (const steps of [1, 2, 3]) {
      const e = boss();
      for (let i = 0; i < steps; i++) ruleNext(e.rule!);
      ruleNext(e.rule!, { lost: true });
      expect([e.rule!.phase, e.rule!.turn], `na ${steps}`).toEqual(['charge', 1]);
    }
  });

  it('neemt 50% tijdens het opladen, 150% in de beurt van de klap, en gewoon 100% bij het repareren of verdoofd', () => {
    const e = boss(), sonic = new Fighter('sonic', 10);
    const hit = () => calcHit(sonic, e, MOVES.spinAttack, fixed()).damage;
    const plain = (() => { const r = e.rule; e.rule = undefined; const d = hit(); e.rule = r; return d; })();
    expect(ruleTaken(e)).toBe(HAMMER.chargeTaken);
    expect(Math.abs(hit() - plain * 0.5)).toBeLessThanOrEqual(1);
    ruleNext(e.rule!); expect(ruleTaken(e)).toBe(0.5);
    ruleNext(e.rule!); expect(ruleTaken(e)).toBe(1.5);
    expect(Math.abs(hit() - plain * 1.5)).toBeLessThanOrEqual(2);
    e.stun = 1; expect(ruleTaken(e)).toBe(1); e.stun = 0;
    ruleNext(e.rule!); expect(ruleTaken(e)).toBe(1);
  });

  it('de klap is een KO, welk type of hoeveel DEF je ook hebt, en komt na jouw move', () => {
    const e = boss();
    for (const id of ['sonic', 'tails', 'knuckles', 'cream', 'amy', 'shadow', 'silver']) {
      const f = new Fighter(id, 12); f.stages.def = 6;
      expect(calcHit(e, f, MOVES.hammerDown, fixed()).damage, id).toBe(f.maxHp);
    }
    expect(MOVES.hammerDown.priority).toBeLessThan(MOVES.spinAttack.priority);
  });

  it('niets maakt de klap zachter (Lullaby en ijs ook niet), maar met een lagere ACC kan hij wel missen (Kiki\'s bom mist nooit)', () => {
    const e = boss(), f = new Fighter('cream', 12);
    expect(isKo(MOVES.hammerDown)).toBe(true);
    for (const id of ['bombBlast', 'eggMissile', 'hammerSwing']) expect(isKo(MOVES[id]), id).toBe(false);
    e.frozen = 2;
    expect(calcHit(e, f, MOVES.hammerDown, fixed(), 0, 0.5).damage).toBe(f.maxHp);
    e.frozen = 0;
    e.stages.acc = -2;
    expect(calcHit(e, f, MOVES.hammerDown, () => 0.99).missed).toBe(true);
    expect(calcHit(e, f, MOVES.bombBlast, () => 0.99).missed).toBe(false);
  });

  it('de hamer hangt elke oplaadbeurt hoger, en ligt op zijn voet als hij verdoofd is of repareert', () => {
    const e = boss(), poses: number[] = [];
    for (let i = 0; i < 4; i++) { poses.push(rulePose(e, false)); ruleNext(e.rule!); }
    expect(poses).toEqual([1, 2, 3, 0]);
    e.stun = 1; expect(rulePose(e, false)).toBe(0);
    // met nog één schild meteen op stand 2
    e.stun = 0; expect(rulePose(e, true)).toBe(2);
  });

  it('INFO zegt wat hij deze beurt doet', () => {
    const e = boss(), names: string[] = [];
    for (let i = 0; i < 4; i++) { names.push(ruleNow(e, false)!.name); ruleNext(e.rule!); }
    expect(names).toEqual(['Charging 1/2', 'Charging 2/2', 'Slam this turn', 'Repairing']);
    expect(ruleNow(e, true)!.name).toBe('Charging 1/1');
    e.stun = 1; expect(ruleNow(e, false)).toBeUndefined();
    expect(BOSS_RULES.hammerDown.desc(false)).toContain('2 turns');
    expect(BOSS_RULES.hammerDown.desc(true)).toContain('1 turn,');
  });

  it('een gebroken schild geeft DEF of SPD, nooit ATK (die telt niet voor een KO-klap)', () => {
    const e = boss(); e.shieldsBroken = 1;
    for (const r of [0, 0.4, 0.99]) expect(shieldRage(e, 1, () => r).raises[0][0]).not.toBe('atk');
  });
});

describe('Knock Off the Hammer (Egg Hammer Tank II)', () => {
  const pair = (heroes = 2, extra = 0) => {
    const tank = new Fighter('eggman', 18);
    tank.segments = 5 + extra; tank.typeOverride = 'speed'; tank.rule = startRule('knockOff');
    const plain = tank.maxHp, ham = startHammerTank(tank, heroes, extra);
    return { tank, ham, plain };
  };

  it('Leaf Forest: de tank is SPEED, de hamer POWER, met ATK +3 en 2 schilden', () => {
    const { tank, ham } = pair();
    expect(ruleFor('leafforest')?.type).toBe('speed');
    expect([ham.type, ham.stages.atk, ham.segments, ham.def.part]).toEqual(['power', KNOCK.atk, 2, true]);
    expect(ham.hp / tank.maxHp).toBeCloseTo(KNOCK.hammerHp, 1);
    // Chaos Emerald Replica: ook de hamer krijgt er een schild bij; en met nog maar een held hebben ze allebei minder HP
    expect(pair(2, 1).ham.segments).toBe(3);
    expect(pair(1).tank.maxHp).toBeLessThan(pair(1).plain);
  });

  it('zolang de hamer er is neemt de tank 80% minder, en de hamer zelf gewoon alles', () => {
    const { tank, ham } = pair(), sonic = new Fighter('sonic', 18);
    const hit = (t: Fighter) => calcHit(sonic, t, { ...MOVES.spinAttack, power: 200 }, fixed()).damage;
    const covered = hit(tank);
    hammerOff(tank.rule!, false);
    expect(covered / hit(tank)).toBeCloseTo(KNOCK.tankTaken, 1);
    expect(ruleTaken(ham)).toBe(1);
  });

  it('hamer eraf: eerst schrikken, dan 2 zwakke beurten, en dan is hij terug (bij het laatste schild na 1)', () => {
    for (const [last, bumps] of [[false, 2], [true, 1]] as const) {
      const { tank } = pair(), r = tank.rule!;
      expect(ruleMove(r)).toBe('hammerCrank');
      hammerOff(r, last);
      const seen: string[] = [];
      for (let i = 0; i < 9 && !hammerDue(r); i++) { seen.push(ruleMove(r)); ruleNext(r); }
      expect(seen).toEqual(['tankShock', ...Array(bumps).fill('tankBump')]);
      hammerBack(r);
      expect([r.phase, ruleMove(r)]).toEqual(['up', 'hammerCrank']);
    }
  });

  it('is Eggman verdoofd, dan bouwt hij die beurt niet verder', () => {
    const r = pair().tank.rule!;
    hammerOff(r, false); ruleNext(r);
    ruleNext(r, { lost: true }); expect(r.turn).toBe(2);
    ruleNext(r); expect(r.turn).toBe(1);
  });

  it('een grote klap slaat de hamer er niet in één keer af, twee wel', () => {
    const { ham } = pair();
    const one = shieldCap(ham, Math.round(ham.maxHp * 0.9)).damage;
    expect(one).toBeLessThan(ham.maxHp); ham.hp -= one;
    expect(shieldCap(ham, Math.round(ham.maxHp * 0.9)).damage).toBeGreaterThanOrEqual(ham.hp);
  });

  it('een nieuwe hamer begint weer bij ATK +3, en een gebroken schild maakt hem niet kwaad', () => {
    const { tank, ham } = pair();
    ham.raise('atk', 2); expect(ham.stages.atk).toBe(5);
    expect(makeHammer(tank).stages.atk).toBe(KNOCK.atk);
    ham.shieldsBroken = 1;
    expect(shieldRage(ham, 1).raises).toEqual([]);
  });

  it('Eggman doet altijd pas iets na de hamer, en zijn eigen bots is veel zwakker', () => {
    for (const id of ['hammerCrank', 'tankShock', 'tankBump']) expect(MOVES[id].priority, id).toBeLessThan(MOVES.hammerSwing.priority);
    expect(MOVES.tankBump.power).toBeLessThan(MOVES.hammerSwing.power / 2);
  });

  it('de teksten op de balk passen (hooguit 37 tekens)', () => {
    for (const r of Object.values(BOSS_RULES)) { expect(r.banner.length, r.id).toBeLessThanOrEqual(37); expect((r.last ?? '').length, r.id).toBeLessThanOrEqual(37); }
  });
});

describe('Momentum (Egg Ball No.2)', () => {
  const ball = (spd = 0) => {
    const e = new Fighter('eggman', 31);
    e.segments = 5; e.typeOverride = 'speed'; e.rule = startRule('momentum'); e.hp = e.maxHp; e.stages.spd = spd;
    return e;
  };
  const roll = (e: Fighter, f: Fighter) => calcHit(e, f, MOVES[ruleMove(e.rule!, onLastShield(e))], fixed()).damage;

  it('Sunset Hill: een SPEED-machine met meer HP dan een gewone main boss, en elk gebroken schild maakt hem sneller', () => {
    expect([ruleFor('sunset')?.id, ruleFor('sunset')?.type, ruleFor('sunset')?.hp]).toEqual(['momentum', 'speed', ROLL.hp]);
    expect(BOSS_RULES.momentum.gainSpd).toBe(1);
    const e = ball(); e.shieldsBroken = 1;
    for (const r of [0, 0.5, 0.99]) expect(shieldRage(e, 1, () => r).raises).toEqual([['spd', 1]]);
  });

  it('10% harder per SPD-verhoging die hij voor ligt; je eigen SPD telt eraf, en achterliggen maakt hem niet zachter', () => {
    const f = new Fighter('shadow', 31), base = roll(ball(), f);
    expect(Math.abs(roll(ball(4), f) - base * 1.4)).toBeLessThanOrEqual(1);
    expect(Math.abs(roll(ball(6), f) - base * 1.6)).toBeLessThanOrEqual(1);
    f.stages.spd = 3;
    expect(spdAhead(ball(4), f)).toBe(1);
    expect(ruleDeals(ball(4), f)).toBeCloseTo(1.1);
    expect(ruleDeals(ball(1), f)).toBe(1);
  });

  it('gaat er een stat van hem omlaag, dan doet die rol de helft, zonder de bonus, en de beurt erna weer gewoon', () => {
    const f = new Fighter('tails', 31), e = ball(5);
    e.raise('def', -1);
    expect(ruleDeals(e, f)).toBe(ROLL.slowed);
    ruleNext(e.rule!);
    expect(ruleDeals(e, f)).toBeCloseTo(1.5);
    // zijn eigen verhoging telt niet, en een stat die al op zijn laagst staat ook niet
    e.raise('spd', 1); expect(e.rule!.slow).toBe(false);
    e.stages.atk = -6; e.raise('atk', -1); expect(e.rule!.slow).toBe(false);
    // na zijn rol verlaagd (laatste schild): dat telt niet meer mee voor de volgende beurt
    e.raise('acc', -1); expect(e.rule!.slow).toBe(true);
    ruleRoundEnd(e); expect(e.rule!.slow).toBe(false);
  });

  it('hij rolt na jouw move, en bij zijn laatste schild vóór je gewone moves maar na priority-moves en Guard', () => {
    const e = ball();
    expect(ruleMove(e.rule!, onLastShield(e))).toBe('eggRoll');
    e.shieldsBroken = 4;
    expect(ruleMove(e.rule!, onLastShield(e))).toBe('eggRush');
    expect(MOVES.eggRoll.priority).toBeLessThan(MOVES.spinAttack.priority);
    expect(MOVES.eggRush.priority).toBeGreaterThan(MOVES.spinAttack.priority);
    for (const id of ['homingAttack', 'guard']) expect(MOVES[id].priority, id).toBeGreaterThan(MOVES.eggRush.priority);
    expect(MOVES.eggRush.power).toBe(MOVES.eggRoll.power);
  });

  it('INFO zegt hoe hard zijn rol nu is', () => {
    const e = ball();
    expect(ruleNow(e, false, 0)).toEqual({ name: 'Roll', desc: 'Moves after you.' });
    expect(ruleNow(e, true, 3)).toEqual({ name: 'Roll +30%', desc: 'SPD +3 over your fighter. Moves before you.' });
    e.rule!.slow = true;
    expect(ruleNow(e, false, 3)!.name).toBe('Roll -50%');
  });
});

describe('Feedback (Egg Totem)', () => {
  const totem = (lit = 0) => {
    const e = new Fighter('eggman', 31);
    e.segments = 5; e.typeOverride = 'fly'; e.rule = startRule('feedback'); e.hp = e.maxHp; e.rule.lit = lit;
    return e;
  };

  it('Music Plant: een FLY-machine, en zijn beurt is altijd zijn schijf gooien', () => {
    expect([ruleFor('musicplant')?.id, ruleFor('musicplant')?.type, ruleFor('musicplant')?.hp]).toEqual(['feedback', 'fly', FEEDBACK.hp]);
    const e = totem();
    for (let i = 0; i < 4; i++) { expect(ruleMove(e.rule!, onLastShield(e))).toBe('discThrow'); ruleNext(e.rule!); }
  });

  it('elk punt Boost zet een schijf aan; de derde zet de klap in gang, en daarna begint het opnieuw', () => {
    const r = totem().rule!;
    expect([lightDiscs(r, false, 1), lightDiscs(r, false, 1), lightDiscs(r, false, 1)]).toEqual([false, false, true]);
    expect(r.lit).toBe(3);
    discsOff(r);
    expect([lightDiscs(r, false, 2), r.lit]).toEqual([false, 2]);
    expect([lightDiscs(r, false, 2), r.lit]).toEqual([true, 3]);
  });

  it('een move van 3 Boost of meer laat hem altijd terugslaan, en wat hij te veel kostte telt niet door', () => {
    for (const boost of [3, 4, 6]) for (const lit of [0, 1, 2]) {
      const r = totem(lit).rule!;
      expect([discsLit(r, false, boost), lightDiscs(r, false, boost), r.lit], `${boost} Boost, ${lit} aan`).toEqual([3 - lit, true, 3]);
    }
  });

  it('bij zijn laatste schild zijn twee schijven genoeg, en dan gaat de derde niet meer aan', () => {
    expect([discsFor(false), discsFor(true)]).toEqual([3, 2]);
    const r = totem().rule!;
    expect([lightDiscs(r, true, 1), lightDiscs(r, true, 1)]).toEqual([false, true]);
    for (const boost of [2, 6]) { const q = totem().rule!; expect([lightDiscs(q, true, boost), q.lit]).toEqual([true, 2]); }
  });

  it('wat er in het Fight-menu staat klopt altijd, ook als zijn laatste schild breekt terwijl er al schijven branden', () => {
    const e = totem(1);
    expect(strikeNext(e.rule, false)).toBe(false);
    // deze move breekt zijn laatste schild: geteld wordt wat er vóór de move gold, dus nog geen klap (wel meteen het "!")
    expect(lightDiscs(e.rule!, false, 1)).toBe(false);
    e.shieldsBroken = 4;
    expect([e.rule!.lit, strikeNext(e.rule, onLastShield(e))]).toEqual([2, true]);
    expect([lightDiscs(e.rule!, onLastShield(e), 1), e.rule!.lit]).toEqual([true, 3]);
    for (const last of [false, true]) for (let lit = 0; lit <= 2; lit++) for (let boost = 1; boost <= 6; boost++) {
      const r = totem(lit).rule!, told = strikeNext(r, last, boost), n = discsLit(r, last, boost);
      expect([lightDiscs(r, last, boost), r.lit], `${lit} aan, ${boost} Boost, laatste ${last}`).toEqual([told, lit + n]);
      // (de klap komt precies als er genoeg branden)
      expect(told).toBe(r.lit >= discsFor(last));
    }
  });

  it('telt wat de move echt kost: gratis is niets, en Rhythm Badge scheelt een schijf', () => {
    const f = new Fighter('amy', 31), hammer = MOVES.hammerSmash, twirl = MOVES.hammerTwirl;
    f.boost = 6;
    expect([f.paysFor(MOVES.spinAttack), f.paysFor(hammer), f.paysFor(twirl)]).toEqual([0, 1, 2]);
    f.costPlus = -1;
    expect([f.paysFor(hammer), f.paysFor(twirl)]).toEqual([0, 1]);
  });

  it('zijn beurt kwijt = alle schijven uit; een gewone beurt of een kapot schild niet', () => {
    const e = totem(2);
    ruleNext(e.rule!); expect(e.rule!.lit).toBe(2);
    e.shieldsBroken = 1; ruleRoundEnd(e); expect(e.rule!.lit).toBe(2);
    ruleNext(e.rule!, { lost: true }); expect(e.rule!.lit).toBe(0);
  });

  it('de klap is altijd 25% van je max-HP, wat voor type, DEF of schild je ook hebt', () => {
    const e = totem(3);
    for (const id of ['sonic', 'knuckles', 'cream', 'silver']) {
      const f = new Fighter(id, 31);
      e.stages.atk = 6; f.stages.def = 6;
      const hit = calcHit(e, f, MOVES.feedback, fixed());
      expect([hit.damage, hit.crit, hit.missed], id).toEqual([Math.ceil(f.maxHp * 0.25), false, false]);
    }
    // het is geen insta-kill: een schild of relic maakt hem dus gewoon zachter
    expect(isKo(MOVES.feedback)).toBe(false);
  });

  it('een gebroken schild geeft hem ATK of DEF, nooit SPD', () => {
    const e = totem(); e.shieldsBroken = 1;
    for (const r of [0, 0.3, 0.6, 0.99]) expect(['atk', 'def']).toContain(shieldRage(e, 1, () => r).raises[0][0]);
  });

  it('INFO telt de schijven en waarschuwt voor de klap; de schijven zijn te zien in zijn frames', () => {
    const e = totem();
    expect(ruleNow(e, false)).toEqual({ name: 'Discs 0/3', desc: 'Strikes back when you spend 3 Boost.' });
    e.rule!.lit = 1;
    expect(ruleNow(e, false)).toEqual({ name: 'Discs 1/3', desc: 'Strikes back when you spend 2 more Boost.' });
    e.rule!.lit = 2;
    expect(ruleNow(e, false)).toEqual({ name: 'Discs 2/3', desc: 'Your next Boost move sets off a strike for 25% of your max HP.' });
    expect(ruleNow(e, true)!.name).toBe('Discs 2/2');
    expect([e.anim('idle'), e.anim('hurt'), e.anim('laugh')].map(k => k.split('_').pop())).toEqual(['idle2', 'hurt2', 'laugh2']);
  });
});

describe('Roll the Dice (Egg Cube)', () => {
  const cube = (side: RulePhase = 'shut') => {
    const e = new Fighter('eggman', 31);
    e.segments = 5; e.typeOverride = 'power'; e.rule = startRule('rollDice'); e.hp = e.maxHp; e.rule.phase = side;
    return e;
  };
  /** elke keer dezelfde reeks worpen */
  const seeded = (n: number) => { let a = n >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  /** een gewone ronde: hij rolt en doet zijn beurt; geeft de kant terug */
  const round = (r: ReturnType<typeof startRule>, last: boolean, rng: () => number) => { rollDice(r, last, 0, rng); const side = r.phase; ruleNext(r, { last }); return side; };

  it('Toy Kingdom: een POWER-machine, dicht tot zijn eerste worp', () => {
    expect([ruleFor('toy')?.id, ruleFor('toy')?.type, ruleFor('toy')?.hp]).toEqual(['rollDice', 'power', DICE.hp]);
    expect(cube().rule!.phase).toBe('shut');
  });

  it('elke ronde een andere kant, nooit twee keer dezelfde, en elke kant komt even vaak', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = cube().rule!, rng = seeded(seed), seen = Array.from({ length: 30 }, () => round(r, false, rng));
      seen.forEach((s, i) => { expect(['shield', 'spikes', 'open']).toContain(s); if (i) expect(s, `seed ${seed}, worp ${i}`).not.toBe(seen[i - 1]); });
      for (const s of sidesFor(false)) expect(seen.filter(x => x === s).length, `${s}, seed ${seed}`).toBe(10);
    }
  });

  it('de kant die boven ligt bepaalt wat jouw klap doet: Shield de helft, Eggman anderhalf keer, de rest gewoon', () => {
    const f = new Fighter('sonic', 31), dmg = (side: RulePhase, stun = 0) => { const e = cube(side); e.stun = stun; return calcHit(f, e, MOVES.spinAttack, fixed()).damage; };
    const base = dmg('spikes');
    expect(dmg('bomb')).toBe(base);
    expect(Math.abs(dmg('shield') - base * DICE.shieldTaken)).toBeLessThanOrEqual(1);
    expect(Math.abs(dmg('open') - base * DICE.openTaken)).toBeLessThanOrEqual(1);
    // (verdoofd blijft hij op zijn kant liggen, dus die telt dan gewoon)
    expect([dmg('shield', 1), dmg('open', 1)]).toEqual([dmg('shield'), dmg('open')]);
  });

  it('een klap op de stekels kost 25% van je max-HP, maar nooit je laatste HP', () => {
    const e = cube('spikes'), f = new Fighter('amy', 31);
    f.hp = f.maxHp;
    const prick = Math.ceil(f.maxHp * DICE.spikes);
    // (elke klap van een multi-hit telt, en hoe hard hij is maakt niet uit)
    for (const dealt of [1, 40, 300]) expect(spikeRecoil(e, f, dealt)).toBe(prick);
    f.hp = prick; expect(spikeRecoil(e, f, 10)).toBe(prick - 1);
    f.hp = 1; expect(spikeRecoil(e, f, 10)).toBe(0);
  });

  it('gratis op de stekels: een misser, een counter, een super form en de klap die hem neerslaat; en de andere kanten prikken niet', () => {
    const e = cube('spikes'), f = new Fighter('knuckles', 31);
    f.hp = f.maxHp;
    expect([spikeRecoil(e, f, 0), spikeRecoil(e, f, 50, true)]).toEqual([0, 0]);
    for (const side of ['shut', 'shield', 'open', 'bomb'] as const) expect([onSpikes(cube(side)), spikeRecoil(cube(side), f, 50)], side).toEqual([false, 0]);
    f.form = 'super'; expect(spikeRecoil(e, f, 50)).toBe(0);
    f.form = undefined; e.hp = 0; expect(spikeRecoil(e, f, 50)).toBe(0);
  });

  it('verliest hij een beurt, dan blijft hij precies één ronde liggen, of je hem nu vóór of tijdens zijn beurt stopt', () => {
    const rng = seeded(3);
    // verdoofd in de ronde zelf: de volgende keer blijft hij liggen, daarna rolt hij weer
    let r = cube().rule!; rollDice(r, false, 0, rng);
    let side = r.phase; ruleNext(r, { lost: true });
    expect([rollDice(r, false, 0, rng), r.phase]).toEqual([false, side]);
    ruleNext(r); expect(rollDice(r, false, 0, rng)).toBe(true); expect(r.phase).not.toBe(side);
    // al verdoofd voor de ronde begint: nu blijft hij liggen, en voor die beurt niet nog een keer
    r = cube().rule!; rollDice(r, false, 0, rng); ruleNext(r); side = r.phase;
    expect([rollDice(r, false, 1, rng), r.phase]).toEqual([false, side]);
    ruleNext(r, { lost: true });
    expect(rollDice(r, false, 0, rng)).toBe(true);
    // twee beurten kwijt = twee rondes
    r = cube().rule!; rollDice(r, false, 0, rng); ruleNext(r);
    const stays = [2, 1, 0, 0].map(out => { const rolled = rollDice(r, false, out, rng); ruleNext(r, { lost: out > 0 }); return !rolled; });
    expect(stays).toEqual([true, true, false, false]);
    // en is hij nog dicht, dan rolt hij altijd (anders had hij geen kant)
    r = cube().rule!; expect([rollDice(r, false, 1, rng), r.phase === 'shut']).toEqual([true, false]);
  });

  it('is zijn laatste schild stuk, dan is de volgende kant altijd de bom, en daarna zit die gewoon in de zak', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = cube().rule!, rng = seeded(seed);
      round(r, false, rng); round(r, false, rng);
      const seen = Array.from({ length: 24 }, () => round(r, true, rng));
      expect(seen[0], `seed ${seed}`).toBe('bomb');
      seen.forEach((s, i) => { if (i) expect(s).not.toBe(seen[i - 1]); });
      for (const s of sidesFor(true)) expect(seen.filter(x => x === s).length, `${s}, seed ${seed}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('de bom gaat twee beurten na de worp af, in plaats van zijn aanval; tot dan geen tweede', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = cube().rule!, rng = seeded(seed); round(r, false, rng);
      let thrown = -9;
      for (let i = 0; i < 40; i++) {
        rollDice(r, true, 0, rng);
        const move = ruleMove(r, true);
        if (move === 'cubeBomb') { expect(i - thrown, `seed ${seed}`).toBeGreaterThanOrEqual(DICE.fuse); thrown = i; }
        if (i === thrown + 1) expect([r.bomb, move !== 'cubeBlast'], `seed ${seed}`).toEqual([1, true]);
        if (i === thrown + 2) expect([r.bomb, move], `seed ${seed}`).toEqual([0, 'cubeBlast']); else expect(move).not.toBe('cubeBlast');
        ruleNext(r, { last: true });
        // (net gegooid: de lont is vers; net ontploft: hij is weg)
        if (i === thrown) expect(r.bomb).toBe(DICE.fuse);
        if (i === thrown + 2) expect(r.bomb).toBeUndefined();
      }
      expect(thrown).toBeGreaterThan(0);
    }
  });

  it('is hij de beurt kwijt waarin de bom af zou gaan, dan is de bom weg; is hij hem bij de worp kwijt, dan gooit hij niet', () => {
    const e = cube('bomb'), r = e.rule!; r.wild = true;
    ruleNext(r, { lost: true }); expect(r.bomb).toBeUndefined();
    r.bomb = 0; expect(ruleMove(r, true)).toBe('cubeBlast');
    ruleNext(r, { lost: true }); expect(r.bomb).toBeUndefined();
    // (verdoofd tikt de lont gewoon door)
    r.bomb = 2; rollDice(r, true, 1, () => 0); expect(r.bomb).toBe(1);
  });

  it('de knal kost 35% van je max-HP, wat voor type of DEF je ook hebt, en is geen crit', () => {
    const e = cube('open'); e.rule!.bomb = 0; e.stages.atk = 6;
    for (const id of ['sonic', 'tails', 'knuckles', 'silver']) {
      const f = new Fighter(id, 31); f.stages.def = 6;
      const hit = calcHit(e, f, MOVES.cubeBlast, fixed());
      expect([hit.damage, hit.crit, hit.missed], id).toEqual([Math.ceil(f.maxHp * DICE.blast), false, false]);
    }
    expect(isKo(MOVES.cubeBlast)).toBe(false);
  });

  it('hij valt elke beurt even hard aan, met het speelgoed van zijn kant (de raket als de bom al van zijn veer af is)', () => {
    const e = cube(), toys = (['shield', 'spikes', 'open', 'bomb'] as const).map(side => { e.rule!.phase = side; return ruleMove(e.rule!); });
    expect(toys).toEqual(['cubeRocket', 'cubeSpikes', 'cubePlane', 'cubeBomb']);
    expect(new Set(toys.map(t => `${MOVES[t].power} ${MOVES[t].accuracy} ${MOVES[t].priority}`)).size).toBe(1);
    expect([cubeLook(e.rule!), ruleMove(e.rule!)]).toEqual(['bomb', 'cubeBomb']);
    e.rule!.bomb = 1; expect([cubeLook(e.rule!), ruleMove(e.rule!)]).toEqual(['tossed', 'cubeRocket']);
    expect(e.anim('idle').split('_').pop()).toBe('idletossed');
    e.rule!.phase = 'spikes'; expect([e.anim('idle'), e.anim('hurt'), e.anim('laugh')].map(k => k.split('_').pop())).toEqual(['idlespikes', 'hurtspikes', 'laughspikes']);
  });

  it('INFO noemt de kant die boven ligt, ook als hij verdoofd is, en de bom pas als die meedoet', () => {
    const e = cube('spikes');
    expect(ruleNow(e, false)).toEqual({ name: 'Spikes side', desc: 'Each hit costs you 25% of your max HP, but never KOs. Counters are safe.' });
    e.stun = 1; expect(ruleNow(e, false)!.name).toBe('Spikes side');
    expect((['shut', 'shield', 'open', 'bomb'] as const).map(side => ruleNow(cube(side), false)!.name)).toEqual(['Closed', 'Shield side', 'Eggman side', 'Bomb side']);
    const d = BOSS_RULES.rollDice.desc;
    expect([/bomb/i.test(d(false)), /bomb/i.test(d(true))]).toEqual([false, true]);
  });
});

describe('Frost Wheels (Egg Chaser)', () => {
  const chaser = () => {
    const e = new Fighter('eggman', 44);
    e.segments = 5; e.typeOverride = 'speed'; e.rule = startRule('frostWheels'); e.hp = e.maxHp;
    return e;
  };

  it('Twinkle Snow: een SPEED-machine met meer HP dan een gewone main boss', () => {
    expect([ruleFor('twinkle')?.id, ruleFor('twinkle')?.type, ruleFor('twinkle')?.hp]).toEqual(['frostWheels', 'speed', CHILL.hp]);
    expect(CHILL.hp).toBeGreaterThan(1);
  });

  it('een gebroken schild geeft hem ATK of SPD, nooit DEF (dan zou het gevecht alleen maar langer en kouder worden)', () => {
    const e = chaser(); e.shieldsBroken = 1;
    expect(new Set([0, 0.3, 0.6, 0.99].map(r => shieldRage(e, 1, () => r).raises[0][0]))).toEqual(new Set(['atk', 'spd']));
  });

  it('om de beurt zijn wielen en zijn stekelbal, even hard en even raak; een verloren beurt schuift niet door', () => {
    const r = chaser().rule!, seen = Array.from({ length: 4 }, () => { const m = ruleMove(r); ruleNext(r); return m; });
    expect(seen).toEqual(['chaserRush', 'chaserBall', 'chaserRush', 'chaserBall']);
    ruleNext(r, { lost: true });
    expect(ruleMove(r)).toBe('chaserRush');
    const same = (id: string) => [MOVES[id].power, MOVES[id].accuracy, MOVES[id].priority, MOVES[id].rule];
    expect(same('chaserRush')).toEqual(same('chaserBall'));
    expect(MOVES.chaserRush.rule).toBe('chill');
  });

  it('een rake klap haalt 1 van je Frostbite-teller af, ook bij zijn laatste schild, en andere bosses niets', () => {
    expect([chillOf(chaser().rule), chillOf(undefined), chillOf(startRule('rollDice'))]).toEqual([1, 0, 0]);
  });

  it('freezeIn telt precies de beurten tot de KO, als elke klap raak is', () => {
    for (let cold = 1; cold <= CHILL.max + 2; cold++) {
      // (eerst de klap, tot 0, en aan het eind van de beurt nog 1)
      let left = cold, n = 0;
      while (left > 0) { left = Math.max(0, left - CHILL.hit) - 1; n++; }
      expect(freezeIn(cold, CHILL.hit), `teller ${cold}`).toBe(n);
    }
    // (al op 0 door de klap van deze beurt: aan het eind ervan is het zover)
    expect(freezeIn(0, 1)).toBe(1);
  });

  it('het blok ijs: 15% per rake klap, en na een blok 4 beurten niet', () => {
    const r = chaser().rule!, next = () => { frostRound(r); return iceChance(r); };
    expect([iceChance(r), iceChance(undefined), iceChance(startRule('rollDice'))]).toEqual([0.15, 0, 0]);
    // (raak in beurt 0: in beurt 1 en 2 zit je vast, beurt 3 en 4 ben je vrij, en pas in beurt 5 kan het weer)
    iceHit(r);
    expect([iceChance(r), next(), next(), next(), next(), next()]).toEqual([0, 0, 0, 0, 0, 0.15]);
  });

  it('wie vastzit kan niet ontwijken, Steady en super-vormen kunnen niet vast komen te zitten', () => {
    const f = (id: string) => new Fighter(id, 30);
    const s = f('sonic'); s.iced = 2;
    expect([dodgeChance(s), s.ailing]).toEqual([0, true]);
    s.cleanse(); expect(s.iced).toBe(0);
    expect(canIce(s)).toBe(true);
    s.form = 'super'; expect(canIce(s)).toBe(false);
    for (const id of ['sonic', 'tails', 'knuckles', 'cream', 'amy', 'shadow', 'silver']) expect(canIce(f(id)), id).toBe(canStun(f(id)));
  });

  it('een gebroken schild geeft 1 Frostbite terug, maar pas aan het begin van de volgende beurt', () => {
    const r = chaser().rule!;
    expect(frostRound(r)).toEqual({ warm: 0, acc: 0 });
    snowShields(r, 1, false);
    expect([frostRound(r).warm, frostRound(r).warm]).toEqual([1, 0]);
    // (twee schilden in één klap: 2 terug)
    snowShields(r, 1, false); snowShields(r, 1, false);
    expect(frostRound(r).warm).toBe(2);
  });

  it('de Blizzard begint bij zijn laatste schild, haalt elke beurt 1 ACC van je team af, en stopt bij -6', () => {
    const r = chaser().rule!;
    snowShields(r, 1, false);
    expect([r.blizzard, frostRound(r).acc]).toEqual([undefined, 0]);
    snowShields(r, 1, true);
    expect(r.blizzard).toBe(0);
    expect(Array.from({ length: 8 }, () => frostRound(r).acc)).toEqual([1, 2, 3, 4, 5, 6, 6, 6]);
  });

  it('de Blizzard maakt je moves onzekerder, maar een ultimate mist nooit', () => {
    const f = new Fighter('sonic', 30), gewoon = MOVES.spinAttack, ult = Object.values(MOVES).find(m => (m.cost ?? 0) >= MAX_BOOST && m.power > 0)!;
    const eerst = hitChance(f, gewoon);
    f.field.acc = -1; expect(hitChance(f, gewoon)).toBeCloseTo(eerst * 0.8, 5);
    f.field.acc = -6; expect(hitChance(f, gewoon)).toBeCloseTo(eerst * 0.4, 5);
    expect([neverMisses(gewoon), neverMisses(ult), hitChance(f, ult)]).toEqual([false, true, 100]);
    const e = chaser(), raak = (m: typeof ult) => !calcHit(f, e, m, () => 0.999).missed;
    expect([raak(gewoon), raak(ult)]).toEqual([false, true]);
  });

  it('INFO zegt hoe lang je fighter het nog volhoudt, en of het blok ijs nu kan', () => {
    const e = chaser(), say = (cold: number | undefined, last = false) => ruleNow(e, last, 0, cold)!;
    expect(say(7)).toEqual({ name: 'Ice block: 15% per hit', desc: 'Frostbite KOs your fighter in 4 turns if every hit lands.' });
    expect(say(5, true).desc).toBe('Frostbite KOs your fighter in 3 turns if every hit lands.');
    expect(say(2).desc).toBe('Frostbite KOs your fighter this turn if its hit lands.');
    expect([say(1).desc, say(0).desc]).toEqual(Array(2).fill('Frostbite KOs your fighter at the end of this turn.'));
    expect(say(undefined).desc).toBe("Your fighter doesn't get cold.");
    iceHit(e.rule!); frostRound(e.rule!);
    expect(say(5).name).toBe('No ice block for 4 turns');
    // (verdoofd doet hij niks, dus dan staat er ook niks)
    e.stun = 1; expect(ruleNow(e, false, 0, 5)).toBeUndefined();
    const { desc: d, lastTitle, banner, last } = BOSS_RULES.frostWheels;
    expect([/Blizzard/.test(d(false)), /Blizzard/.test(d(true)), lastTitle]).toEqual([false, true, 'BLIZZARD!']);
    for (const t of [banner, last!]) expect(t.length, t).toBeLessThanOrEqual(37);
  });
});

describe('Bombing Run (Aero Egg)', () => {
  const aero = () => {
    const e = new Fighter('eggman', 44);
    e.segments = 5; e.typeOverride = 'fly'; e.rule = startRule('bombingRun'); e.hp = e.maxHp;
    return e;
  };
  /** n beurten achter elkaar, met zijn bommen erbij: welke moves doet hij? */
  const beurten = (r: ReturnType<typeof startRule>, n: number, last = false) => Array.from({ length: n }, () => {
    const m = ruleMove(r, last);
    if (m === 'aeroBombs' && r.phase === 'high') bombsAway(r);
    ruleNext(r, { last });
    return m;
  });

  it('Ice Paradise: een FLY-machine met meer HP, en een gebroken schild geeft hem ATK of DEF', () => {
    expect([ruleFor('iceparadise')?.id, ruleFor('iceparadise')?.type, ruleFor('iceparadise')?.hp]).toEqual(['bombingRun', 'fly', BOMBING.hp]);
    const e = aero(); e.shieldsBroken = 1;
    expect(new Set([0, 0.3, 0.6, 0.99].map(r => shieldRage(e, 1, () => r).raises[0][0]))).toEqual(new Set(['atk', 'def']));
  });

  it('elke derde beurt stijgt hij op en de beurt erna vallen de bommen, de eerste keer al in beurt 2', () => {
    expect(beurten(aero().rule!, 7)).toEqual(['aeroTail', 'aeroClimb', 'aeroBombs', 'aeroTail', 'aeroClimb', 'aeroBombs', 'aeroTail']);
    const r = aero().rule!, seen: (number | undefined)[] = [];
    for (let i = 0; i < 4; i++) { seen.push(climbIn(r, false)); beurten(r, 1); }
    // (volgende beurt, deze beurt, hij hangt boven, en weer de volgende)
    expect(seen).toEqual([1, 0, undefined, 1]);
  });

  it('opstijgen en bommen komen na al je moves: je hebt altijd precies een beurt om hem neer te halen', () => {
    for (const id of ['aeroClimb', 'aeroRise', 'aeroBombs']) expect(MOVES[id].priority, id).toBeLessThan(0);
    expect(MOVES.aeroClimb.power).toBe(0);
  });

  it('neergehaald: geen bommen, die beurt is hij kwijt, en hij begint opnieuw te tellen', () => {
    const r = aero().rule!; beurten(r, 2);
    expect(isHigh({ rule: r })).toBe(true);
    knockDown(r);
    expect([isHigh({ rule: r }), r.phase, climbIn(r, false)]).toEqual([false, 'crash', undefined]);
    beurten(r, 1);
    expect([r.phase, climbIn(r, false)]).toEqual(['low', 2]);
    expect(beurten(r, 4)).toEqual(['aeroTail', 'aeroTail', 'aeroClimb', 'aeroBombs']);
  });

  it('een verloren beurt: op de grond wacht hij, daarboven komt hij zonder bommen naar beneden', () => {
    const r = aero().rule!; beurten(r, 1);
    ruleNext(r, { lost: true });
    expect(ruleMove(r)).toBe('aeroClimb');
    beurten(r, 1); ruleNext(r, { lost: true });
    expect([r.phase, ruleMove(r)]).toEqual(['low', 'aeroTail']);
  });

  it('bij zijn laatste schild valt hij aan en stijgt hij in dezelfde beurt op, om de beurt', () => {
    const r = aero().rule!; beurten(r, 3);
    // (het schild breekt net na zijn bommen: nog een beurt op de grond)
    expect([climbIn(r, true), MOVES.aeroRise.power]).toEqual([1, MOVES.aeroTail.power]);
    ruleNext(r, { last: true });
    expect(climbIn(r, true)).toBe(0);
    expect(beurten(r, 5, true)).toEqual(['aeroRise', 'aeroBombs', 'aeroRise', 'aeroBombs', 'aeroRise']);
  });

  it('boven komen alleen FLY-moves en alles wat nooit mist bij hem', () => {
    const e = aero(), up = (id: string, m: string) => reachesSky(new Fighter(id, 40), MOVES[m]);
    e.rule!.phase = 'high';
    expect(['spinAttack', 'copterDive', 'glovePunch', 'powerGlove'].map(m => up('tails', m))).toEqual([true, true, true, true]);
    expect(['spinAttack', 'cheeseAttack'].map(m => up('cream', m))).toEqual([true, true]);
    expect(['spinAttack', 'grabAll', 'scrapMagnet', 'debrisStorm'].map(m => up('silver', m))).toEqual([false, false, true, true]);
    expect([up('sonic', 'homingAttack'), up('knuckles', 'drillPunch'), up('amy', 'hammerSmash'), up('shadow', 'chaosControl')]).toEqual([false, false, false, false]);
    expect([up('sonic', 'lightSpeed'), up('knuckles', 'heatDive'), up('amy', 'tornadoHammer'), up('shadow', 'chaosNightmare')]).toEqual([true, true, true, true]);
    const s = new Fighter('sonic', 40), hits = (m: typeof MOVES.spinAttack) => !calcHit(s, e, m, () => 0.5).missed;
    expect([hits(MOVES.spinAttack), hits({ ...MOVES.spinAttack, sure: true })]).toEqual([false, true]);
    // (op de grond raakt alles hem gewoon)
    e.rule!.phase = 'low';
    expect([hits(MOVES.spinAttack), passesUnder(s, e, MOVES.spinAttack)]).toEqual([true, false]);
  });

  it('wat Boost kost en hem niet kan raken gaat op slot, de gewone Attack niet', () => {
    const f = (id: string) => { const x = new Fighter(id, 40); x.boost = MAX_BOOST; x.skyFoe = true; return x; };
    const kan = (id: string, m: string) => f(id).canUse(MOVES[m]);
    expect([kan('sonic', 'homingAttack'), kan('sonic', 'spinDash'), kan('amy', 'hammerSmash'), kan('shadow', 'chaosControl')]).toEqual([false, false, false, false]);
    // (Attack geeft nog steeds Boost, en deze twee doen ook iets als ze missen)
    expect([kan('sonic', 'spinAttack'), kan('sonic', 'mirageDash'), kan('silver', 'stormFront')]).toEqual([true, true, true]);
    expect([kan('knuckles', 'guard'), kan('knuckles', 'maximumHeat'), kan('cream', 'chaoCheer'), kan('shadow', 'chaosBoost'), kan('sonic', 'lightSpeed'), kan('tails', 'copterDive')]).toEqual(Array(6).fill(true));
    const s = f('sonic'); s.skyFoe = false;
    expect(s.canUse(MOVES.homingAttack)).toBe(true);
  });

  it('INFO telt af, en de teksten passen', () => {
    const e = aero(), r = e.rule!, now = (last = false) => ruleNow(e, last)?.name;
    expect(now()).toBe('Climbs next turn');
    beurten(r, 1); expect(now()).toBe('Climbs this turn');
    beurten(r, 1); expect(now()).toBe('Out of reach');
    knockDown(r); expect(now()).toBe('Knocked down');
    beurten(r, 1); expect(now()).toBe('Climbs in 2 turns');
    const { banner, last, desc: d } = BOSS_RULES.bombingRun;
    for (const t of [banner, last!]) expect(t.length, t).toBeLessThanOrEqual(37);
    for (const t of [banner, last, d(false), d(true)]) expect(t, t).not.toMatch(/;|foe/);
    // (INFO: wat hij nu doet en de regel samen, in regels van 26 letters: bij 12 regels past de uitleg niet meer en staan er alleen namen)
    for (const laatste of [false, true]) for (const phase of ['low', 'climb', 'high', 'crash'] as const) {
      r.phase = phase; r.turn = 1;
      const rows = [ruleNow(e, laatste)!.desc, d(laatste)].flatMap(t => wrapColors(t, 26));
      expect(rows.length, `${phase} ${laatste}`).toBeLessThanOrEqual(11);
      expect(rows.map(x => x.line).join(' ')).not.toMatch(/[{}]/);
    }
  });
});

describe('Return Fire (Egg Bomber Tank)', () => {
  const tank = (level = 57) => {
    const e = new Fighter('eggman', level);
    e.segments = 5; e.typeOverride = 'power'; e.rule = startRule('returnFire'); e.hp = e.maxHp;
    return e;
  };

  it('Hot Crater: een POWER-machine met meer HP, en een gebroken schild geeft hem ATK of DEF', () => {
    expect([ruleFor('hotcrater')?.id, ruleFor('hotcrater')?.type, ruleFor('hotcrater')?.hp]).toEqual(['returnFire', 'power', RETURN.hp]);
    const e = tank(); e.shieldsBroken = 1;
    expect(new Set([0, 0.3, 0.6, 0.99].map(r => shieldRage(e, 1, () => r).raises[0][0]))).toEqual(new Set(['atk', 'def']));
  });

  it('hoe harder je hem raakt, hoe groter de bom: groot vanaf een half schild, reusachtig boven een heel schild', () => {
    const sizes = (last: boolean) => [0, 49, 50, 100, 101, 400].map(n => bombSize(n, 100, last));
    expect(sizes(false)).toEqual(['small', 'small', 'big', 'big', 'huge', 'huge']);
    // (bij zijn laatste schild een maat groter, ook als je hem niet raakt)
    expect(sizes(true)).toEqual(['big', 'big', 'huge', 'huge', 'huge', 'huge']);
  });

  it('een klap die precies een schild breekt is nooit reusachtig, ook als een schild geen heel aantal HP is', () => {
    for (let level = 40; level < 65; level++) {
      const e = tank(level), shield = e.maxHp / e.segments;
      for (let i = 0; i < 3; i++) {
        const { damage, broken } = shieldCap(e, Math.ceil(shield * 1.6));
        e.hp -= damage;
        expect([broken, bombSize(damage, shield, false)], `level ${level}`).toEqual([1, 'big']);
      }
    }
  });

  it('alles van een beurt telt samen, en de volgende beurt begint hij weer leeg', () => {
    const e = tank(), r = e.rule!, shield = e.maxHp / e.segments;
    expect([loadedBomb(r), ruleMove(r)]).toEqual(['small', 'tankSmall']);
    loadCannon(r, shield * 0.3); loadCannon(r, shield * 0.3);
    // (de bom die er al in zit verandert niet meer)
    expect(ruleMove(r)).toBe('tankSmall');
    ruleNext(r, {});
    expect([loadedBomb(r), ruleNow(e, false)?.name]).toEqual([undefined, 'Empty cannon']);
    reload(r, shield, false);
    expect([ruleMove(r), r.load]).toEqual(['tankBig', 0]);
    ruleNext(r, {}); reload(r, shield, false);
    expect(ruleMove(r)).toBe('tankSmall');
    loadCannon(r, shield); loadCannon(r, shield * 0.2); ruleNext(r, {}); reload(r, shield, false);
    expect(ruleMove(r)).toBe('tankHuge');
  });

  it('een grote en een reusachtige bom doen drie keer de schade, en hij vuurt altijd na je move', () => {
    expect([MOVES.tankBig.power, MOVES.tankHuge.power].map(p => p / MOVES.tankSmall.power)).toEqual([RETURN.times, RETURN.times]);
    for (const id of ['tankSmall', 'tankBig', 'tankHuge']) expect(MOVES[id].priority, id).toBeLessThan(0);
  });

  it('zijn beurt kwijt: de bom gaat in zijn eigen kanon af, hoe groter hoe meer schild, en Eggman is zwart tot de volgende bom', () => {
    const e = tank(), r = e.rule!;
    expect((['small', 'big', 'huge'] as const).map(size => { r.phase = size; return backfire(r, 100); })).toEqual([25, 50, 100]);
    // (een reusachtige bom breekt altijd precies een schild)
    const cap = shieldCap(e, backfire(r, e.maxHp / e.segments));
    expect(cap.broken).toBe(1);
    r.blown = true;
    expect(e.anim('idle')).toMatch(/_sootbody$/);
    e.shieldsBroken = 4;
    expect([e.anim('idle'), e.anim('hurt')].map(a => a.replace(/^.*_/, ''))).toEqual(['soothole', 'hurthole']);
    ruleNext(r, { lost: true }); reload(r, 100, true);
    expect([e.anim('idle').replace(/^.*_/, ''), loadedBomb(r)]).toEqual(['idlehole', 'big']);
  });

  it('INFO zegt welke bom er nu in zit, en de teksten passen', () => {
    const e = tank(), r = e.rule!, { banner, last, desc: d } = BOSS_RULES.returnFire;
    for (const t of [banner, last!]) expect(t.length, t).toBeLessThanOrEqual(37);
    for (const t of [banner, last, d(false), d(true)]) expect(t, t).not.toMatch(/;|foe/);
    for (const laatste of [false, true]) for (const phase of ['small', 'big', 'huge', 'spent'] as const) {
      r.phase = phase;
      expect(ruleNow(e, laatste)!.name.toLowerCase()).toContain(phase === 'spent' ? 'empty' : phase);
      const rows = [ruleNow(e, laatste)!.desc, d(laatste)].flatMap(t => wrapColors(t, 26));
      expect(rows.length, `${phase} ${laatste}`).toBeLessThanOrEqual(11);
      expect(rows.map(x => x.line).join(' ')).not.toMatch(/[{}]/);
    }
  });
});

describe('The Big Hand (Egg Saucer)', () => {
  const saucer = (level = 57) => {
    const e = new Fighter('eggman', level);
    e.segments = HAND.segments; e.typeOverride = 'fly'; e.rule = startRule('bigHand'); e.hp = e.maxHp;
    return e;
  };
  const team = () => ['sonic', 'tails', 'amy'].map(id => new Fighter(id, 57));
  /** een beurt zoals de battle hem speelt: de hand telt je bank, hij doet zijn move, en gaat door naar de volgende stap */
  const beurt = (r: ReturnType<typeof startRule>, party: Fighter[], o: { lost?: boolean; last?: boolean } = {}) => {
    const bank = party.slice(1).filter(f => !f.fainted && !f.held);
    handRound(r, bank.length);
    const m = ruleMove(r, o.last);
    if (!o.lost) {
      if (m === 'saucerGrab') handGrab(r, [bank[0]]);
      else if (m === 'saucerSweep') handGrab(r, bank, true);
      else if (m === 'saucerCrush') { for (const f of party) if (f.held) f.hp = 0; handCrush(r, party); }
    }
    ruleNext(r, o);
    return m;
  };
  const vast = (party: Fighter[]) => party.map(f => f.held);

  it('Sky Canyon: een FLY-machine met zeven dunnere schilden, en een gebroken schild geeft hem ATK of DEF', () => {
    const def = ruleFor('skycanyon')!;
    expect([def.id, def.type, def.hp, def.shields]).toEqual(['bigHand', 'fly', HAND.hp, HAND.segments]);
    const e = saucer(); e.shieldsBroken = 1;
    expect(new Set([0, 0.3, 0.6, 0.99].map(r => shieldRage(e, 1, () => r).raises[0][0]))).toEqual(new Set(['atk', 'def']));
  });

  it('grijpen, twee beurten vasthouden en dan dichtknijpen: die held is KO, en de beurt daarna grijpt hij de volgende', () => {
    const p = team(), r = saucer().rule!;
    expect(beurt(r, p)).toBe('saucerGrab');
    expect([vast(p), holding(r), crushIn(r, false)]).toEqual([[false, true, false], true, 2]);
    expect(beurt(r, p)).toBe('saucerBeam');
    expect(crushIn(r, false)).toBe(1);
    expect(beurt(r, p)).toBe('saucerCrush');
    expect([p.map(f => f.fainted), vast(p), holding(r), crushIn(r, false)]).toEqual([[false, true, false], [false, false, false], false, undefined]);
    expect(beurt(r, p)).toBe('saucerGrab');
    expect(vast(p)).toEqual([false, false, true]);
  });

  it('twee schilden en hij laat los: deze beurt schiet hij alleen nog, de volgende beurt grijpt hij weer', () => {
    const p = team(), r = saucer().rule!;
    // (schilden die braken voor hij iemand vast had tellen niet)
    expect(handShields(r, 2)).toBe(false);
    beurt(r, p);
    expect([r.got, handShields(r, 1), r.got]).toEqual([0, false, 1]);
    beurt(r, p);
    expect(handShields(r, 1)).toBe(true);
    handOpens(r, p);
    expect([vast(p), holding(r), ruleMove(r)]).toEqual([[false, false, false], false, 'saucerBeam']);
    ruleNext(r, {});
    expect(beurt(r, p)).toBe('saucerGrab');
    // (en dan begint het tellen opnieuw)
    expect([r.got, crushIn(r, false)]).toEqual([0, 2]);
    // twee in een klap mag ook
    expect(handShields(r, 2)).toBe(true);
  });

  it('een beurt kwijt: hij telt niet af, en niemand gaat KO', () => {
    const p = team(), r = saucer().rule!;
    beurt(r, p, { lost: true });
    expect([vast(p), holding(r)]).toEqual([[false, false, false], false]);
    beurt(r, p); beurt(r, p);
    expect(crushIn(r, false)).toBe(1);
    beurt(r, p, { lost: true });
    expect([crushIn(r, false), p[1].fainted, p[1].held]).toEqual([1, false, true]);
    expect(beurt(r, p)).toBe('saucerCrush');
  });

  it('niemand op je bank: de hand slaat op je fighter', () => {
    const p = team(), r = saucer().rule!;
    p[1].hp = p[2].hp = 0;
    expect([beurt(r, p), beurt(r, p)]).toEqual(['saucerPunch', 'saucerPunch']);
    expect(MOVES.saucerPunch.power).toBeGreaterThan(0);
  });

  it('hij komt altijd na je move, en grijpen of dichtknijpen doet je fighter geen schade', () => {
    for (const id of ['saucerGrab', 'saucerBeam', 'saucerCrush', 'saucerPunch', 'saucerSweep', 'saucerBlast']) expect(MOVES[id].priority, id).toBeLessThan(0);
    for (const id of ['saucerGrab', 'saucerCrush', 'saucerSweep']) expect(MOVES[id].power, id).toBe(0);
  });

  it('zijn laatste schild: hij pakt je hele bank, en de beurt daarna ontploft hij, ook als de wind de hand openmaakt', () => {
    const p = team(), r = saucer().rule!;
    beurt(r, p);
    // (een van de twee zat al in de vuist)
    expect(beurt(r, p, { last: true })).toBe('saucerSweep');
    expect([vast(p), r.armed, crushIn(r, true)]).toEqual([[false, true, true], true, undefined]);
    expect(handShields(r, 2)).toBe(false);
    handOpens(r, p);
    expect([vast(p), ruleMove(r, true)]).toEqual([[false, false, false], 'saucerBlast']);
    // (verdoofd: het aftellen staat stil)
    ruleNext(r, { last: true, lost: true });
    expect(beurt(r, p, { last: true })).toBe('saucerBlast');
  });

  it('de knal kost de helft van je max-HP, hoe sterk je ook bent, en je ontwijkt hem niet met geluk', () => {
    const e = saucer(); e.rule!.armed = true;
    const hit = (f: Fighter) => calcHit(e, f, MOVES.saucerBlast, () => 0.5);
    const s = new Fighter('sonic', 57), k = new Fighter('knuckles', 57);
    k.raise('def', 6, k);
    expect([s, k].map(f => hit(f).damage)).toEqual([s, k].map(f => Math.ceil(f.maxHp * HAND.blast)));
    expect([MOVES.saucerBlast.sure, isKo(MOVES.saucerBlast)]).toEqual([true, false]);
  });

  it('INFO telt mee, en de teksten passen', () => {
    const e = saucer(), r = e.rule!, p = team(), now = (last = false) => ruleNow(e, last)?.name;
    handRound(r, 2); expect(now()).toBe('Grabs this turn');
    handRound(r, 0); expect(now()).toBe('Punches this turn');
    beurt(r, p); expect(now()).toBe('Shields 0/2');
    handShields(r, 1); expect(now()).toBe('Shields 1/2');
    // (verdoofd: zijn tijd staat stil, en dat staat er ook)
    e.stun = 1; expect(ruleNow(e, false)).toEqual({ name: 'Shields 1/2', desc: 'Loses this turn. Still 2 turns left to free your teammate.' });
    expect(ruleNow(e, true)).toBeUndefined();
    expect(wrapColors(`${ruleNow(e, false)!.desc}`, 26).length + wrapColors(BOSS_RULES.bigHand.desc(false), 26).length).toBeLessThanOrEqual(11);
    e.stun = 0;
    handOpens(r, p); expect(now()).toBe('Open hand');
    expect(now(true)).toBe('Grabs your whole bench');
    handGrab(r, p.slice(1), true); expect(now(true)).toBe('Explodes this turn');
    const { banner, last, desc: d } = BOSS_RULES.bigHand;
    for (const t of [banner, last!]) expect(t.length, t).toBeLessThanOrEqual(37);
    for (const t of [banner, last, d(false), d(true)]) expect(t, t).not.toMatch(/;|foe/);
    const staten: Partial<typeof r>[] = [{ phase: 'reach', prey: 2 }, { phase: 'reach', prey: 0 }, { phase: 'hold', holds: 1, left: 2 }, { phase: 'hold', holds: 1, left: 1 }, { phase: 'limp' }, { phase: 'doom', armed: true, holds: 2 }];
    for (const laatste of [false, true]) for (const st of staten) {
      e.rule = { ...startRule('bigHand'), ...st };
      const rows = [ruleNow(e, laatste)!.desc, d(laatste)].flatMap(t => wrapColors(t, 26));
      expect(rows.length, `${st.phase} ${laatste}`).toBeLessThanOrEqual(11);
      expect(rows.map(x => x.line).join(' ')).not.toMatch(/[{}]/);
    }
  });
});
