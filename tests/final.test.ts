import { describe, expect, it } from 'vitest';
import { FINAL_PHASE_TYPES, Fighter, MOVES, TYPE_BEATS, beaterOf, calcHit, enterFinalPhase, finalPhaseFor, learnFrom, learnShields, makeFists, makeLastEggman, onLastShield, resetRaise, shieldCap, shieldRage, startLearning, traitMove, typeMultiplier } from '../src/data/fighters';
import { BOSS_RULES, FISTS, LEARN, faceFist, fistOf, ownMoves, resetsRaise, ruleDeals, ruleMove, ruleNext, ruleNow, standRound, studying } from '../src/data/bossRules';
import { FINAL_BOSS_SHIELDS, FINAL_WAVE, isBossWave, isFinalWave } from '../src/data/zones';
import { buildSummary, formatRunTime } from '../src/data/summary';
import { FINAL_TALK, pickFinalTalk } from '../src/data/dialogue';
import { HEROES } from '../src/data/fighters';

describe('final boss: Super Egg Robo Z (wave 90)', () => {
  it('wave 90 is de laatste wave, en een boss-wave', () => {
    expect(FINAL_WAVE).toBe(90);
    expect(isFinalWave(90)).toBe(true);
    expect(isFinalWave(80)).toBe(false);
    expect(isBossWave(90)).toBe(true);
  });

  it('elke 2 kapotte schilden een fase verder (max fase 3)', () => {
    const e = new Fighter('eggrobo', 60);
    e.segments = FINAL_BOSS_SHIELDS;
    expect([0, 1, 2, 3, 4, 5].map(b => { e.shieldsBroken = b; return finalPhaseFor(e); })).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('fase klopt ook als de schild-grens afgerond is (zoals shieldCap afrondt)', () => {
    const e = new Fighter('eggrobo', 60);
    e.segments = FINAL_BOSS_SHIELDS;
    e.hp = Math.ceil(e.maxHp * 4 / 6) + 1; e.shieldsBroken = 1;
    const cap = shieldCap(e, 5);
    expect(cap.broken).toBe(1);
    expect(finalPhaseFor(e)).toBe(2);
  });

  it('nieuwe fase: ander type en ATK +1; terug of dezelfde fase doet niks', () => {
    const e = new Fighter('eggrobo', 60);
    e.typeOverride = FINAL_PHASE_TYPES[0];
    expect(e.type).toBe('power');
    expect(enterFinalPhase(e, 1)).toBeUndefined();
    expect(enterFinalPhase(e, 2)).toEqual({ from: undefined });
    expect(e.type).toBe('speed');
    expect(e.stages.atk).toBe(1);
    expect(enterFinalPhase(e, 2)).toBeUndefined();
    expect(enterFinalPhase(e, 3)).toBeDefined();
    expect(e.type).toBe('fly');
    expect(e.stages.atk).toBe(2);
    // fase 3: het kapotte hoofd
    expect(e.anim('idle')).toBe('eggrobo_broken');
  });

  it('kiest zijn aanvallen per fase, met de Missile Barrage vaker in fase 3', () => {
    const e = new Fighter('eggrobo', 60);
    const seq = (phase: number) => { e.phase = phase; return Array.from({ length: 6 }, (_, t) => { e.foeTurns = t; return traitMove(e)!.id; }); };
    expect(seq(1)).not.toContain('roboBarrage');
    expect(seq(2).filter(m => m === 'roboBarrage').length).toBe(2);
    expect(seq(3).filter(m => m === 'roboBarrage').length).toBe(3);
    for (const id of [...seq(1), ...seq(2), ...seq(3)]) expect(MOVES[id]).toBeDefined();
  });

  it('schilden: één klap breekt hooguit één schild', () => {
    const e = new Fighter('eggrobo', 60);
    e.segments = FINAL_BOSS_SHIELDS;
    const cap = shieldCap(e, e.maxHp);
    expect(cap.damage).toBeLessThan(e.maxHp);
    expect(e.hp - cap.damage).toBeGreaterThan(0);
  });
});

/** Super Egg Robo Z aan het begin van het gevecht, en een klap van een held */
const robo = () => { const e = new Fighter('eggrobo', 60); e.segments = FINAL_BOSS_SHIELDS; startLearning(e); e.hp = e.maxHp; return e; };
const hero = (id: string) => new Fighter(id, 60);
/** nooit missen, geen crit, gemiddelde roll */
const fixed = () => { const seq = [0, 0.999, 0.5]; let i = 0; return () => seq[i++ % 3]; };

describe('It Learns (Super Egg Robo Z)', () => {
  it('wat er van een type wint: Power van Speed, Fly van Power, Speed van Fly, en niks van Chaos', () => {
    for (const t of ['speed', 'fly', 'power'] as const) { expect(TYPE_BEATS[beaterOf(t)!]).toBe(t); expect(typeMultiplier(beaterOf(t)!, t)).toBeGreaterThan(1); }
    expect(beaterOf('chaos')).toBeUndefined();
  });

  it('begint als Power, en wordt elke fase het type dat wint van wie de meeste schade deed', () => {
    const e = robo(), sonic = hero('sonic'), tails = hero('tails');
    expect([e.type, e.phase]).toEqual(['power', 1]);
    learnFrom(e, sonic, 100); learnFrom(e, tails, 60); learnFrom(e, tails, 50);
    expect(studying(e.rule!)?.id).toBe('tails');
    expect(enterFinalPhase(e, 2)?.from?.name).toBe('Tails');
    expect(e.type).toBe(beaterOf(tails.type));
    expect(typeMultiplier(e.type, tails.type)).toBeGreaterThan(1);
    // de nieuwe fase begint weer op nul
    expect(studying(e.rule!)).toBeUndefined();
    learnFrom(e, sonic, 1);
    expect(enterFinalPhase(e, 3)?.from?.id).toBe('sonic');
    expect(e.type).toBe('power');
  });

  it('Silver (Chaos) telt niet mee: dan de volgende, en deed er verder niemand iets, dan zijn eigen volgorde', () => {
    const e = robo(), silver = hero('silver'), cream = hero('cream');
    learnFrom(e, silver, 500); learnFrom(e, cream, 1);
    expect(enterFinalPhase(e, 2)?.from?.id).toBe('cream');
    learnFrom(e, silver, 500);
    expect(studying(e.rule!)).toBeUndefined();
    expect(enterFinalPhase(e, 3)).toEqual({ from: undefined });
    expect(e.type).toBe(FINAL_PHASE_TYPES[2]);
  });

  it('INFO zegt van wie hij leert, wat hij wordt en over hoeveel schilden', () => {
    const e = robo(), now = () => ruleNow(e, onLastShield(e))!;
    expect(now().desc).toContain(`${LEARN.shields} more shields`);
    learnFrom(e, hero('knuckles'), 10);
    expect(now()).toEqual({ name: 'Studies Knuckles', desc: 'Turns {o}Fly{/} after 2 more shields, the type that beats Knuckles.' });
    e.shieldsBroken = 1; learnShields(e);
    expect(now().desc).toContain('the next shield');
    e.shieldsBroken = 4; enterFinalPhase(e, finalPhaseFor(e));
    expect(now().name).toBe('Last phase');
  });

  it('houdt zijn eigen aanvallen en wordt nog steeds kwaad van een kapot schild', () => {
    const e = robo();
    expect(ownMoves(e.rule!)).toBe(true);
    expect(traitMove(e)!.id).toMatch(/^robo/);
    e.shieldsBroken = 1;
    expect(shieldRage(e, 1, () => 0).raises).toEqual([['atk', 1]]);
    expect(BOSS_RULES.itLearns.last).toBeUndefined();
  });
});

describe('Two Fists (Hyper Eggrobo)', () => {
  const dmg = (att: Fighter, tgt: Fighter, id: string) => calcHit(att, tgt, MOVES[id], fixed()).damage;
  it('twee vuisten met eigen schilden, een deel van de HP van Super Egg Robo Z, en elk hun eigen type', () => {
    const e = robo(), [smash, jam] = makeFists(e);
    expect([smash.type, jam.type, fistOf(smash), fistOf(jam)]).toEqual(['power', 'fly', 'smash', 'jam']);
    for (const f of [smash, jam]) { expect(f.segments).toBe(FISTS.shields); expect(f.hp).toBe(f.maxHp); expect(Math.abs(f.maxHp - e.maxHp * FISTS.hp)).toBeLessThanOrEqual(1); expect(f.level).toBe(e.level); }
    // (Chaos Emerald Replica: elke vuist een schild erbij)
    expect(makeFists(e, 1).map(f => f.segments)).toEqual([FISTS.shields + 1, FISTS.shields + 1]);
    expect(fistOf(e)).toBeUndefined();
  });

  it('de vuist achter je doet 50% meer, de laatste die over is 30%, die voor je gewoon', () => {
    const [smash, jam] = makeFists(robo()), sonic = hero('sonic');
    faceFist(smash, jam);
    expect([ruleDeals(smash, sonic), ruleDeals(jam, sonic)]).toEqual([1, FISTS.behind]);
    const front = dmg(jam, sonic, 'fistJam');
    faceFist(jam, smash);
    expect([ruleDeals(smash, sonic), ruleDeals(jam, sonic)]).toEqual([FISTS.behind, 1]);
    expect(Math.abs(front - dmg(jam, sonic, 'fistJam') * FISTS.behind)).toBeLessThanOrEqual(1);
    faceFist(jam);
    expect(ruleDeals(jam, sonic)).toBe(FISTS.alone);
  });

  it('de Smash Fist slaat harder, de Jammer Fist haalt altijd een stat omlaag, en ze doen elke beurt hetzelfde', () => {
    const [smash, jam] = makeFists(robo());
    for (let i = 0; i < 4; i++) { expect([ruleMove(smash.rule!), ruleMove(jam.rule!)]).toEqual(['fistSmash', 'fistJam']); ruleNext(smash.rule!); ruleNext(jam.rule!, { lost: true }); }
    expect(MOVES.fistSmash.power).toBeGreaterThan(MOVES.fistJam.power);
    expect(MOVES.fistJam.sapChance).toBe(1);
  });

  it('is er nog een over, dan zet elke klap een verhoogde stat terug op 0', () => {
    const [smash, jam] = makeFists(robo()), amy = hero('amy');
    faceFist(smash, jam);
    expect([resetsRaise(smash.rule), resetsRaise(jam.rule), resetsRaise(undefined)]).toEqual([false, false, false]);
    faceFist(smash);
    expect(resetsRaise(smash.rule)).toBe(true);
    amy.stages.atk = 4; amy.stages.def = -2; amy.stages.spd = 1;
    expect(resetRaise(amy, () => 0.99)).toBe('spd');
    expect(resetRaise(amy, () => 0.99)).toBe('atk');
    expect(resetRaise(amy, () => 0.99)).toBeUndefined();
    expect(amy.stages).toMatchObject({ atk: 0, def: -2, spd: 0 });
  });

  it('wordt niet kwaad van een kapot schild', () => {
    const [smash] = makeFists(robo());
    smash.shieldsBroken = 1;
    expect(shieldRage(smash, 1).raises).toEqual([]);
    expect(BOSS_RULES.twoFists.last).toBeUndefined();
  });
});

describe('Last Stand (Eggman in zijn open cockpit)', () => {
  it('Speed, geen schilden (een grote klap kan alles eraf halen), en even sterk als Super Egg Robo Z', () => {
    const e = robo(), egg = makeLastEggman(e);
    expect([egg.type, egg.name, egg.segments]).toEqual(['speed', 'Dr. Eggman', new Fighter('beetle', 1).segments]);
    expect(shieldCap(egg, egg.maxHp).damage).toBe(egg.maxHp);
    expect(Math.abs(egg.maxHp - e.maxHp * FISTS.eggHp)).toBeLessThanOrEqual(1);
    expect(egg.atk).toBe(e.atk);
  });

  it('na 3 beurten ontploft de robot, en Eggman valt elke beurt gewoon aan', () => {
    const egg = makeLastEggman(robo()), r = egg.rule!, seen: Array<[string, boolean]> = [];
    for (let i = 0; i < FISTS.turns; i++) { seen.push([ruleNow(egg, false)!.name, standRound(r)]); expect(MOVES[ruleMove(r)].power).toBeGreaterThan(0); }
    expect(seen).toEqual([['3 turns left', false], ['2 turns left', false], ['1 turn left', true]]);
  });

  it('de drie delen samen hebben een par', () => {
    expect(new Set(['itLearns', 'twoFists', 'lastStand'].map(id => BOSS_RULES[id as 'itLearns'].par)).size).toBe(1);
  });
});

describe('Eggman op wave 90', () => {
  it('heeft een gesprekje voor elk speelbaar character, en Eggman begint', () => {
    for (const id of HEROES) {
      expect(FINAL_TALK[id]?.length, id).toBeGreaterThan(0);
      for (const ex of FINAL_TALK[id]) {
        expect(ex[0].who).toBe('rival');
        for (const l of ex) expect(l.text.length).toBeLessThanOrEqual(100);
      }
    }
    expect(pickFinalTalk('sonic', () => 0)).toBe(FINAL_TALK.sonic[0]);
    expect(pickFinalTalk('nobody')).toBeUndefined();
  });
});

describe('run summary', () => {
  it('neemt team, tas en run-statistieken over', () => {
    const a = new Fighter('sonic', 30), b = new Fighter('amy', 28);
    a.runDmg = 1234; a.runKos = 40; a.runDowns = 1; b.hp = 0;
    const s = buildSummary({ victory: false, wave: 57, rings: 321, emeralds: 3, bag: { healthRing: 2, revive: 0 }, timeMs: 3_725_000, defeatedBy: 'Enemy Buzz Bomber', party: [a, b] });
    expect(s.bag).toEqual({ healthRing: 2 });
    expect(s.defeatedBy).toBe('Enemy Buzz Bomber');
    expect(s.party[0]).toMatchObject({ id: 'sonic', level: 30, dmg: 1234, kos: 40, downs: 1, fainted: false });
    expect(s.party[1].fainted).toBe(true);
    expect(s.party[0].moves.length).toBeGreaterThanOrEqual(3);
    expect(formatRunTime(3_725_000)).toBe('1:02:05');
    expect(formatRunTime(65_000)).toBe('1:05');
    // gewonnen: geen "defeated by"
    expect(buildSummary({ victory: true, wave: 90, rings: 0, emeralds: 7, bag: {}, timeMs: 0, defeatedBy: 'x', party: [a] }).defeatedBy).toBeUndefined();
  });
});
