import { describe, expect, it } from 'vitest';
import {
  Fighter, MAX_BOOST, MAX_STAGE, MOVES, START_BOOST, ULTIMATE_LEVEL,
  calcHit, stageMultiplier, typeMultiplier, TYPE_STRONG, TYPE_WEAK, speedPower, movePower,
  speedBonus, critChance, BASE_CRIT, stagesPower, STAGES_POWER_MAX, RIVAL_SABOTAGE_CHANCE, FIGHTERS,
  SUPER_VULNERABLE, FREEZE_DMG, FREEZE_SPD, FREEZE_TURNS, HEROES, RIVAL_HEROES, ULT_CHAIN_MAX, LIFEFORM_KO_BOOST, dodgeChance, DODGE_CAP, DODGE_PER_RATIO, shieldCap, benchExpRate, BLESS_BONUS, CHAO_CARE_HEAL, chaoCareBench, isGuardian, GUARDIAN_SURVIVE_CHANCE, critMult, luckyExtraChance, luckyInfo, applyRival, RIVAL_SHIELDS, RIVAL_TRAITS, rivalOptions, ironWill, chaoRevival,
  hitCount, meanHits, drainOf, banditCharge, stealBoost, BANDIT_START, shieldRage, stagesAfterSwitch, FORMS, sabotageStat, isDebuffed, drawCard, multiHitCount, MULTI_HIT_ODDS, applyFoeKit, HEAL_POWER_MAX, GUARDIAN_TURNS, GUARDIAN_TAKEN,
  BOSS_DEF_MAX, shellHit, traitMove, patternMove, rivalMove, rivalCounter, COUNTER_FOR_HERO, canStun, chaosControlled, chaosSpearSplash, calcHit as calcHitCT, dodgeChance as dodgeCT, chargeMult, CHARGE_MULT, spikeRecoil, poisonDamage, PIGGY_MAX_DEF,
} from '../src/data/fighters';
import { DEBRIS_TAKEN, FOE_REST_COST, HARDEN_HITS, hardenHit, MAX_DEBRIS, EXTRA_HEROES, debrisFor, moveType, extraCrit, PSYCHO_CRIT, psychoStat, emerlDef, liftDebris, startStorm, usesDebris } from '../src/data/fighters';
import { ALTS } from '../src/data/moveAlts';
import { inhibitorDmg } from '../src/data/relics';
import { mulberry32 } from '../src/data/rng';
import { fighterFromSave, fighterToSave } from '../src/data/save';
import { FIRST_RIVAL_HP, HARD, mainBossFor, MAIN_BOSS_SHIELDS, SHADOW_BOSS, SHADOW_BOSS_CHANCE, enemyScaling, foeMods, rivalChance, rivalLevelBonus, shadowBossMods } from '../src/data/zones';

/** Vaste "random": geeft steeds dezelfde waarde terug, zodat de uitkomst voorspelbaar is. */
const fixed = (v: number) => () => v;

describe('stat stages', () => {
  it('+1 tot +6 geeft 25% per stap', () => {
    expect(stageMultiplier(0)).toBe(1);
    expect(stageMultiplier(1)).toBe(1.25);
    expect(stageMultiplier(2)).toBe(1.5);
    expect(stageMultiplier(3)).toBe(1.75);
    expect(stageMultiplier(6)).toBe(2.5);
  });

  it('omlaag spiegelt omhoog: -1 heft +1 precies op', () => {
    for (let n = 1; n <= 6; n++) expect(stageMultiplier(n) * stageMultiplier(-n)).toBeCloseTo(1);
    expect(stageMultiplier(-6)).toBeCloseTo(0.4);
  });

  it('stages gaan nooit voorbij +6 of -6', () => {
    const f = new Fighter('sonic', 10);
    for (let i = 0; i < 10; i++) f.raise('atk');
    expect(f.stages.atk).toBe(MAX_STAGE);
    expect(f.raise('atk')).toContain("won't go any higher");
    for (let i = 0; i < 20; i++) f.raise('atk', -1);
    expect(f.stages.atk).toBe(-MAX_STAGE);
  });

  it('zone-effect telt op bij de reward-stages', () => {
    const f = new Fighter('sonic', 10);
    const base = f.spd;
    f.raise('spd');
    f.field.spd = -1; // Twinkle Snow
    expect(f.stage('spd')).toBe(0);
    expect(f.spd).toBe(base);
  });
});

describe('types (Fly > Power > Speed > Fly)', () => {
  it('voordeel, nadeel en neutraal', () => {
    expect(typeMultiplier('fly', 'power')).toBe(TYPE_STRONG);
    expect(typeMultiplier('power', 'speed')).toBe(TYPE_STRONG);
    expect(typeMultiplier('speed', 'fly')).toBe(TYPE_STRONG);
    expect(typeMultiplier('power', 'fly')).toBe(TYPE_WEAK);
    expect(typeMultiplier('speed', 'speed')).toBe(1);
  });

  it('elk speelbaar character en elke badnik heeft een type', () => {
    for (const id of ['sonic', 'tails', 'knuckles', 'cream', 'amy', 'beetle', 'turtle']) {
      expect(['speed', 'fly', 'power']).toContain(new Fighter(id, 5).type);
    }
  });
});

describe('damage', () => {
  it('mist als de rol boven de accuracy ligt', () => {
    const r = calcHit(new Fighter('sonic', 10), new Fighter('frog', 10), MOVES.spinAttack, fixed(0.99));
    expect(r.missed).toBe(true);
    expect(r.damage).toBe(0);
  });

  it('moves die Boost kosten missen nooit (zonder ACC-debuff)', () => {
    for (const m of Object.values(MOVES).filter(m => (m.cost ?? 0) > 0)) expect(m.accuracy).toBe(100);
    expect(calcHit(new Fighter('sonic', 10), new Fighter('frog', 10), MOVES.spinDash, fixed(0.99)).missed).toBe(false);
  });

  it('type-voordeel doet meer schade dan neutraal', () => {
    const sonic = new Fighter('sonic', 10);
    const vsFly = calcHit(sonic, new Fighter('beetle', 10), MOVES.spinAttack, fixed(0.5));   // speed > fly
    const vsSpeed = calcHit(sonic, new Fighter('frog', 10), MOVES.spinAttack, fixed(0.5));   // neutraal
    expect(vsFly.effect).toBe(TYPE_STRONG);
    expect(vsSpeed.effect).toBe(1);
  });

  it('ATK +2 doet meer schade dan ATK 0', () => {
    const a = new Fighter('knuckles', 20);
    const target = new Fighter('pig', 20);
    const before = calcHit(a, target, MOVES.spinAttack, fixed(0.5)).damage;
    a.raise('atk'); a.raise('atk');
    expect(calcHit(a, target, MOVES.spinAttack, fixed(0.5)).damage).toBeGreaterThan(before);
  });

  it('ACC -1 (Sky Canyon) kan een anders zekere treffer laten missen', () => {
    const a = new Fighter('sonic', 10);
    a.field.acc = -1; // 95 * 0.8 = 76
    expect(calcHit(a, new Fighter('bee', 10), MOVES.spinAttack, fixed(0.85)).missed).toBe(true);
  });
});

describe('boost', () => {
  it('begint op START_BOOST en Spin Attack vult hem', () => {
    const f = new Fighter('sonic', 5);
    expect(f.boost).toBe(START_BOOST);
    f.spendBoost(MOVES.spinAttack);
    expect(f.boost).toBe(START_BOOST + 1);
  });

  it('sterke moves kosten Boost en kunnen niet zonder', () => {
    const f = new Fighter('sonic', 5);
    f.boost = 1;
    expect(f.canUse(MOVES.spinDash)).toBe(false);
    f.boost = 2;
    f.spendBoost(MOVES.spinDash);
    expect(f.boost).toBe(0);
  });

  it('nooit boven MAX_BOOST', () => {
    const f = new Fighter('tails', 5);
    for (let i = 0; i < 20; i++) f.gainBoost(1);
    expect(f.boost).toBe(MAX_BOOST);
  });

  it('ultimate pas vanaf ULTIMATE_LEVEL en kost de hele meter', () => {
    const f = new Fighter('amy', ULTIMATE_LEVEL - 1);
    expect(f.moves).toHaveLength(3);
    f.level = ULTIMATE_LEVEL;
    expect(f.moves).toContain('tornadoHammer');
    expect(MOVES.tornadoHammer.cost).toBe(MAX_BOOST);
  });
});

describe('Spin Dash schaalt met snelheid (Electro Ball)', () => {
  it('power per snelheids-verhouding', () => {
    expect(speedPower(10, 20)).toBe(50);   // trager
    expect(speedPower(20, 20)).toBe(70);   // even snel
    expect(speedPower(40, 20)).toBe(90);   // 2x
    expect(speedPower(60, 20)).toBe(120);  // 3x
    expect(speedPower(80, 20)).toBe(150);  // 4x of meer
  });

  it('Speed Shoes maken Spin Dash sterker', () => {
    const sonic = new Fighter('sonic', 11), boss = new Fighter('turtle', 11);
    const before = movePower(MOVES.spinDash, sonic, boss);
    for (let i = 0; i < 4; i++) sonic.raise('spd');
    expect(movePower(MOVES.spinDash, sonic, boss)).toBeGreaterThan(before);
  });

  it('andere moves houden hun vaste power', () => {
    expect(movePower(MOVES.spinAttack, new Fighter('sonic', 5), new Fighter('frog', 5))).toBe(MOVES.spinAttack.power);
  });
});

describe('moves en passives', () => {
  it('Homing Attack geeft SPD +1', () => {
    expect(MOVES.homingAttack.selfStages).toEqual({ spd: 1 });
  });

  it('Sonic Speed: +25% per keer zo snel, max +50%', () => {
    const sonic = new Fighter('sonic', 20), slow = new Fighter('turtle', 20);
    expect(speedBonus(sonic, sonic)).toBe(1);
    expect(speedBonus(sonic, slow)).toBeCloseTo(Math.min(1.5, 1 + 0.25 * (sonic.spd / slow.spd - 1)));
    for (let i = 0; i < 6; i++) sonic.raise('spd');
    expect(speedBonus(sonic, slow)).toBe(1.5);
    expect(speedBonus(new Fighter('tails', 20), slow)).toBe(1);   // alleen Sonic
  });

  it('Lucky Swing: +1 meer crit-kans, +2 altijd crit, +4 crits 2x, +6 kans op nog een aanval', () => {
    const amy = new Fighter('amy', 10);
    expect(critChance(amy)).toBe(BASE_CRIT);
    amy.raise('atk');
    expect(critChance(amy)).toBeCloseTo(BASE_CRIT + 0.33);
    amy.raise('atk');
    expect(critChance(amy)).toBe(1);
    expect(critMult(amy)).toBe(1.5);
    expect(luckyExtraChance(amy, MOVES.hammerSmash)).toBe(0);
    amy.raise('atk'); amy.raise('atk');
    expect(critMult(amy)).toBe(2);
    expect(luckyExtraChance(amy, MOVES.hammerSmash)).toBe(0);
    amy.raise('atk'); amy.raise('atk');
    expect(luckyExtraChance(amy, MOVES.hammerSmash)).toBe(0.3);
    expect(luckyExtraChance(amy, MOVES.tornadoHammer)).toBe(0);   // niet met haar ultimate
    expect(luckyExtraChance(new Fighter('knuckles', 10), MOVES.spinAttack)).toBe(0);
  });

  it('Lucky Swing-tabje: niks op +0, daarna crit-kans, 2x en de extra klap, met de volgende trede', () => {
    const amy = new Fighter('amy', 10);
    expect(luckyInfo(amy)).toBeNull();
    amy.raise('atk');
    expect(luckyInfo(amy)).toMatchObject({ atk: 1, mult: 1.5, extra: 0, next: { at: 2 } });
    amy.raise('atk'); amy.raise('atk'); amy.raise('atk');
    expect(luckyInfo(amy)).toMatchObject({ atk: 4, crit: 1, mult: 2, extra: 0, next: { at: 6 } });
    amy.raise('atk'); amy.raise('atk');
    expect(luckyInfo(amy)).toMatchObject({ atk: 6, extra: 0.3, next: null });
    expect(luckyInfo(new Fighter('sonic', 10))).toBeNull();
    const sonic = new Fighter('sonic', 10); for (let i = 0; i < 6; i++) sonic.raise('atk');
    expect(critChance(sonic)).toBe(BASE_CRIT);
    expect(critMult(sonic)).toBe(1.5);
  });

  it('een crit negeert een type-nadeel, maar een type-voordeel blijft', () => {
    const always = () => 0;   // raakt en crit altijd
    const knux = new Fighter('knuckles', 20);
    // zoek een doelwit waar knuckles slecht tegen is en een waar hij goed tegen is
    const weak = HEROES.map(id => new Fighter(id, 20)).find(t => typeMultiplier(knux.type, t.type) < 1)!;
    const strong = HEROES.map(id => new Fighter(id, 20)).find(t => typeMultiplier(knux.type, t.type) > 1)!;
    expect(calcHit(knux, weak, MOVES.spinAttack, always).effect).toBe(1);
    expect(calcHit(knux, weak, MOVES.spinAttack, () => 0.5).effect).toBeLessThan(1);   // geen crit: wel nadeel
    expect(calcHit(knux, strong, MOVES.spinAttack, always).effect).toBeGreaterThan(1);
  });

  it('elke passive hoort bij het juiste character', () => {
    expect(new Fighter('sonic', 5).def.passive?.id).toBe('speedster');
    expect(new Fighter('knuckles', 5).def.passive?.id).toBe('guardian');
    expect(new Fighter('amy', 5).def.passive?.id).toBe('luckySwing');
  });
});

describe('nieuwe moves en ultimates', () => {
  it('Glide Attack: ATK +1, DEF -1; Piko Hammer: ATK +1', () => {
    expect(MOVES.glideAttack.selfStages).toEqual({ atk: 1, def: -1 });
    expect(MOVES.hammerSmash.selfStages).toEqual({ atk: 1 });
  });
  it('Glove Punch kost 3, 50% kans op 2 beurten stun (één keer per gevecht, ook bij rival-Tails) en wisselt Tails daarna; Thunder Shoot verdooft niet meer', () => {
    expect(MOVES.glovePunch.cost).toBe(3);
    expect(MOVES.glovePunch.stun).toEqual([2, 2]);
    expect(MOVES.glovePunch.stunChance).toBe(0.5);
    expect(MOVES.glovePunchClassic.stunChance).toBe(0.5);
    expect(MOVES.glovePunch.stunOnce).toBe(true);   // een boss elke keer opnieuw verdoven was te sterk
    expect(MOVES.glovePunch.pivot).toBe(true);
    expect(MOVES.thunderShoot.stun).toBeUndefined();
    expect(MOVES.thunderShoot.thunder).toEqual({ def: -1 });
  });
  it('Knuckle Punch gaat eerst; Maximum Heat laadt op en de duik maakt zijn ATK op', () => {
    expect(MOVES.drillPunch.priority).toBeGreaterThan(0);
    expect(MOVES.maximumHeat.windup).toBe('heatDive');
    expect(MOVES.heatDive.spendAtk).toBe(true);
    expect(MOVES.heatDive.sure).toBe(true);
  });
  it('Tornado Hammer kost Amy 50% max-HP; Hammer Twirl geneest haar 25%', () => {
    expect(MOVES.tornadoHammer.recoil).toBe(0.5);
    expect(MOVES.hammerTwirl.selfHeal).toBe(0.25);
  });
  it('Tails is sterker: Glove Punch 70, Copter Dive 50, Thunder Shoot 80', () => {
    expect([MOVES.glovePunch.power, MOVES.copterDive.power, MOVES.thunderShoot.power]).toEqual([70, 50, 80]);
  });
  it('Chao Cheer kan op een teamgenoot; Chao Blessing geneest iedereen en doet geen schade', () => {
    expect(MOVES.chaoCheer.ally).toBe(true);
    expect(MOVES.chaoAttack.teamHeal).toBe(1);
    expect(MOVES.chaoAttack.power).toBe(0);
  });
  it('Maximum Heat: +25 power per stage, plus én min tellen allebei', () => {
    const k = new Fighter('knuckles', 30);
    expect(stagesPower(100, k)).toBe(100);
    k.stages.atk = 2; k.stages.def = -2;
    expect(stagesPower(100, k)).toBe(200);
    k.stages = { atk: 6, def: -6, spd: 6, acc: 6 };
    expect(stagesPower(100, k)).toBe(STAGES_POWER_MAX);
  });
  it('Tornado Hammer is altijd een crit, en dubbel zo sterk als de crit-kans al 100% is', () => {
    const amy = new Fighter('amy', 30);
    const foe = new Fighter('beetle', 30);
    const normal = calcHit(amy, foe, MOVES.tornadoHammer, fixed(0.99));
    expect(normal.crit).toBe(true);
    amy.stages.atk = 4; // 6,25% + 4 x 25% = 100%
    const maxed = calcHit(amy, foe, MOVES.tornadoHammer, fixed(0.99));
    const noDouble = calcHit(amy, foe, { ...MOVES.tornadoHammer, alwaysCrit: false, critDouble: false }, fixed(0));
    expect(maxed.damage).toBeGreaterThan(noDouble.damage * 1.8);
  });
  it('rival-Tails: Sabotage 50%, Glove Punch verdooft 1 beurt, Thunder Shoot slaat eerst en verdooft 1 beurt', () => {
    const tails = new Fighter('tails', 20);
    expect(tails.def.passive?.chance).toBeUndefined();   // de speelbare Tails: altijd
    applyRival(tails);
    expect(tails.rivalTrait).toBe('overcharge');
    expect(tails.def.passive?.chance).toBe(RIVAL_SABOTAGE_CHANCE);
    expect(MOVES.glovePunchClassic).toMatchObject({ stun: [1, 1], stunChance: 0.5 });
    const ult = MOVES[tails.def.ultimate!];
    expect(ult.stun).toEqual([1, 1]);
    expect(ult.priority).toBeGreaterThan(MOVES.copterDive.priority);
    expect(ult.priority).toBeLessThan(MOVES.guard.priority);   // Guard blokt hem nog
  });
  it('Light Speed Attack laat de vijand 2x missen', () => {
    expect(MOVES.lightSpeed.evade).toBe(2);
  });
  it('alle zes characters hebben een passive', () => {
    expect(['sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow'].map(id => FIGHTERS[id].passive?.id))
      .toEqual(['speedster', 'sabotage', 'guardian', 'luckySwing', 'chaoCare', 'lifeform']);
  });
});

describe('rework Tails, Shadow en Knuckles (9 dec)', () => {
  it('Sabotage: een random stat (ATK, DEF of SPD) die nog niet op -6 staat', () => {
    const foe = new Fighter('beetle', 20);
    expect(sabotageStat(foe, fixed(0))).toBe('atk');
    expect(sabotageStat(foe, fixed(0.99))).toBe('spd');
    foe.stages.atk = -6; foe.stages.def = -6;
    expect(sabotageStat(foe, fixed(0))).toBe('spd');
    foe.stages.spd = -6;
    expect(sabotageStat(foe, fixed(0))).toBeUndefined();
  });
  it('Copter Dive: 50, dubbel tegen een vijand met een debuff (verlaagde stat, gif of ijs)', () => {
    const tails = new Fighter('tails', 20);
    const foe = new Fighter('beetle', 20);
    expect(isDebuffed(foe)).toBe(false);
    expect(movePower(MOVES.copterDive, tails, foe)).toBe(50);
    foe.stages.def = -1;
    expect(isDebuffed(foe)).toBe(true);
    expect(movePower(MOVES.copterDive, tails, foe)).toBe(100);
    foe.stages.def = 1; foe.poison = 2;
    expect(movePower(MOVES.copterDive, tails, foe)).toBe(100);
    foe.poison = 0; foe.frozen = 1;
    expect(movePower(MOVES.copterDive, tails, foe)).toBe(100);
  });
  it('Thunder Shoot: dubbel onder de halve HP', () => {
    const tails = new Fighter('tails', 30);
    const foe = new Fighter('beetle', 30);
    expect(movePower(MOVES.thunderShoot, tails, foe)).toBe(80);
    foe.hp = Math.floor(foe.maxHp * 0.4);
    expect(movePower(MOVES.thunderShoot, tails, foe)).toBe(160);
  });
  it('Bevroren: 3 beurten SPD -3 en 25% minder schade; statussen blijven tot cleanse()', () => {
    expect(FREEZE_TURNS).toBe(3);
    const sonic = new Fighter('sonic', 20), b = new Fighter('beetle', 20);
    const before = calcHit(sonic, b, MOVES.spinAttack, fixed(0.5)).damage;
    sonic.frozen = 3;
    expect(sonic.stage('spd')).toBe(FREEZE_SPD);
    expect(calcHit(sonic, b, MOVES.spinAttack, fixed(0.5)).damage).toBeCloseTo(before * FREEZE_DMG, -1);
    sonic.poison = 2; sonic.stages.def = -2; sonic.stages.atk = 1;
    expect(sonic.ailing).toBe(true);
    sonic.cleanse();
    expect([sonic.frozen, sonic.poison, sonic.stages.def, sonic.stages.atk, sonic.ailing]).toEqual([0, 0, 0, 1, false]);
  });
  it('Knuckle Punch: 2-5 klappen van 20 power (35/35/15/15%)', () => {
    expect(MOVES.drillPunch.power).toBe(20);
    expect(MOVES.drillPunch.multiHit).toBe(true);
    expect(MULTI_HIT_ODDS.reduce((n, [, p]) => n + p, 0)).toBeCloseTo(1);
    expect([0, 0.34, 0.36, 0.69, 0.71, 0.84, 0.86, 0.999].map(r => multiHitCount(fixed(r)))).toEqual([2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('Super Barrage kost alle Boost (minstens 2): 50 + 25 per Boost', () => {
    const sh = new Fighter('shadow', 30);
    const ult = MOVES.superBarrage;
    sh.boost = 1;
    expect(sh.canUse(ult)).toBe(false);
    sh.boost = 2;
    expect(sh.canUse(ult)).toBe(true);
    expect(movePower(ult, sh)).toBe(100);
    sh.boost = 6;
    expect(movePower(ult, sh)).toBe(200);
    sh.spendBoost(ult);
    expect(sh.boost).toBe(0);
    expect(sh.ultSpent).toBe(6);
    expect(movePower(ult, sh)).toBe(200);   // de power hoort bij de betaalde Boost
    expect(ult.resets).toBeUndefined();
  });
  it('Chaos Boost: gratis, 3-6 Boost', () => {
    expect(MOVES.chaosBoost.cost).toBeUndefined();
    expect(MOVES.chaosBoost.boostRange).toEqual([3, 6]);
  });
  it('als vijand de oude sets: rival-Tails, rival-Knuckles en boss-Shadow', () => {
    const t = new Fighter('tails', 20); applyRival(t);
    expect(t.def.moves).toEqual(['spinAttack', 'copterDiveClassic', 'glovePunchClassic']);
    expect(t.def.passive?.id).toBe('sabotage');
    expect(t.def.ultimate).toBe('thunderShootClassic');
    const k = new Fighter('knuckles', 20); applyRival(k);
    expect(k.def.moves).toContain('drillPunchClassic');
    const sh = new Fighter('shadow', 30); applyFoeKit(sh);
    expect(sh.def.moves).toEqual(['spinAttack', 'chaosSpear', 'chaosControl']);
    expect(sh.def.ultimate).toBe('superBarrageClassic');
    expect(sh.def.passive?.id).toBe('lifeform');
  });
});

describe('Move Upgrades zijn echt upgrades', () => {
  // (Duncan: geen enkele nieuwe move mag gewoon slechter zijn dan de oude)
  const of = (id: string) => MOVES[ALTS[id].of];
  it('wie in dat slot een stat verhoogt, blijft dat doen', () => {
    for (const id of ['homingChain', 'homingMark', 'blueTornado']) expect([id, MOVES[id].selfStages?.spd, MOVES[id].priority, MOVES[id].cost]).toEqual([id, 1, 1, 1]);
    for (const id of ['cheerHammer', 'heavyHammer', 'roseBarrage']) expect(MOVES[id].selfStages?.atk ?? 0, id).toBeGreaterThanOrEqual(of(id).selfStages!.atk!);
    for (const id of ['hammerStorm', 'dizzyTwirl']) expect(MOVES[id].selfHeal, id).toBe(0.2);
  });
  it('een nieuwe Attack bouwt net zoveel Boost op als de oude', () => {
    for (const [id, a] of Object.entries(ALTS)) if (MOVES[id].basic) { const f = new Fighter(a.hero, 30); expect(f.gainOf(MOVES[id]), id).toBe(f.gainOf(of(id))); }
  });
});

describe('Amy: nieuwe moves', () => {
  it('Lucky Card geeft nooit een kaart die ze niet kan gebruiken', () => {
    const a = new Fighter('amy', 20);
    const all = () => new Set(Array.from({ length: 30 }, (_, i) => drawCard(a, () => i / 30)));
    a.hp = 1; a.boost = 0;
    expect(all()).toEqual(new Set(['atk', 'heal', 'boost']));
    a.hp = a.maxHp; a.boost = MAX_BOOST;
    expect(all()).toEqual(new Set(['atk']));
    a.stages.atk = MAX_STAGE; a.boost = 2;
    expect(all()).toEqual(new Set(['boost']));
  });
  it('de vijf nieuwe moves vervangen de goede move, en All In verdubbelt bij ATK +2', () => {
    expect(['luckyCard', 'cheerHammer', 'hammerStorm', 'teamTwirl', 'allIn'].map(id => ALTS[id].of)).toEqual(['spinAttack', 'hammerSmash', 'hammerTwirl', 'hammerTwirl', 'tornadoHammer']);
    const a = new Fighter('amy', 40), e = new Fighter('knuckles', 80);
    const plain = calcHit(a, e, MOVES.allIn, () => 0.5).damage;
    a.stages.atk = 2;
    expect(calcHit(a, e, MOVES.allIn, () => 0.5).damage).toBeGreaterThan(plain * 2);
  });
});

describe('Shadow: nieuwe moves', () => {
  it('Chaos Focus: de volgende aanval is zeker een crit', () => {
    const s = new Fighter('shadow', 30);
    expect(critChance(s)).toBeLessThan(0.2);
    s.focused = true;
    expect(critChance(s)).toBe(1);
  });
  it('Super Shadow: zelfde vorm-regels als Super Sonic, maar met ATK en Chaos Nightmare', () => {
    const s = new Fighter('shadow', 40);
    s.enterForm('superShadow');
    expect([s.formTurns, s.moves.join(), critChance(s), dodgeChance(s, new Fighter('sonic', 40)), s.anim('idle')]).toEqual([3, 'chaosNightmare', 1, 0.7, 'shadowss_idle']);
    expect(FORMS.superShadow.raises).toEqual({ atk: 2 });
    expect(s.canUse(MOVES.chaosNightmare)).toBe(true);
  });
  it('Shared Chaos geeft hem net zoveel als Chaos Boost, en de rest van het team ook wat', () => {
    expect([MOVES.sharedChaos.boostRange, MOVES.sharedChaos.teamBoost]).toEqual([MOVES.chaosBoost.boostRange, 2]);
    expect(['sharedChaos', 'chaosFocus', 'chaosRift', 'superShadow'].map(id => ALTS[id].of)).toEqual(['chaosBoost', 'chaosBoost', 'chaosControl', 'superBarrage']);
  });
});

describe('Tails: nieuwe moves', () => {
  it('Thunder Field: niks kan omhoog zolang hij onder stroom staat, omlaag wel', () => {
    const e = new Fighter('sonic', 20);
    e.stages.atk = 1;
    e.shocked = 2;
    expect(e.raise('atk', 2)).toContain("can't");
    e.raise('atk', -1);
    expect(e.stages.atk).toBe(0);
    expect(isDebuffed(e)).toBe(true);
    e.shocked = 0;
    e.raise('atk', 2);
    expect(e.stages.atk).toBe(2);
  });
  it('Spare Battery, Magic Hand en Thunder Field vervangen de goede move', () => {
    expect([MOVES.spareBattery.benchBoost, MOVES.magicHand.pivot, MOVES.magicHand.stealRaises, MOVES.thunderField.shock]).toEqual([1, true, true, 4]);
    expect(['spareBattery', 'magicHand', 'thunderField'].map(id => ALTS[id].of)).toEqual(['spinAttack', 'glovePunch', 'thunderShoot']);
  });
});

describe('balans-update', () => {
  it('Sonic is het snelst van de cast, Knuckles het traagst', () => {
    const lv = (id: string) => new Fighter(id, 30);
    const others = ['tails', 'knuckles', 'amy', 'cream'].map(id => lv(id).spd);
    expect(lv('sonic').spd).toBeGreaterThan(Math.max(...others));
    expect(lv('knuckles').spd).toBe(Math.min(...others, lv('sonic').spd));
  });
  it('Light Speed Attack: 150 power en SPD +3; Spin Dash kost 2; Glide Attack kost 1', () => {
    expect(MOVES.lightSpeed.power).toBe(150);
    expect(MOVES.lightSpeed.selfStages).toEqual({ spd: 3 });
    expect(MOVES.spinDash.cost).toBe(2);
    expect(MOVES.glideAttack.cost).toBe(1);
  });
  it('Fired Up: rival-Knuckles (oude set) krijgt stat-verhogingen dubbel, verlagingen niet', () => {
    const k = new Fighter('knuckles', 10);
    applyRival(k);
    k.raise('atk', 1); k.raise('def', -1);
    expect([k.stages.atk, k.stages.def]).toEqual([2, -1]);
    const a = new Fighter('amy', 10);
    a.raise('atk', 1);
    expect(a.stages.atk).toBe(1);
  });
  it('ultimates raken altijd, ook met ACC -6; andere moves kunnen dan missen', () => {
    const sonic = new Fighter('sonic', 30), foe = new Fighter('beetle', 30);
    sonic.stages.acc = -6;
    expect(calcHit(sonic, foe, MOVES.lightSpeed, fixed(0.99)).missed).toBe(false);
    expect(calcHit(sonic, foe, MOVES.homingAttack, fixed(0.99)).missed).toBe(true);
  });
});

describe('Shadow', () => {
  it('speed-type, Ultimate Lifeform, en zijn kit', () => {
    const d = FIGHTERS.shadow;
    expect(d.type).toBe('speed');
    expect(d.passive?.id).toBe('lifeform');
    expect(d.moves).toEqual(['spinAttack', 'chaosBoost', 'chaosControl']);
    expect(d.ultimate).toBe('superBarrage');
    expect(HEROES).toContain('shadow');
  });
  it('Spin Attack: 40 power, maar +2 Boost in plaats van +1', () => {
    const sh = new Fighter('shadow', 10);
    const so = new Fighter('sonic', 10);
    expect(MOVES.spinAttack.power).toBe(40);
    sh.boost = 0; so.boost = 0;
    sh.spendBoost(MOVES.spinAttack); so.spendBoost(MOVES.spinAttack);
    expect([sh.boost, so.boost]).toEqual([2, 1]);
  });
  it('Chaos Spear kost 2 en verlaagt de DEF van het doelwit met 1', () => {
    expect(MOVES.chaosSpear.cost).toBe(2);
    expect(MOVES.chaosSpear.targetStages).toEqual({ def: -1 });
  });
  it('Chaos Control: 100 power, kost 4, gratis na een KO (en dan weer betalen)', () => {
    const sh = new Fighter('shadow', 10);
    expect(MOVES.chaosControl.power).toBe(100);
    sh.boost = 0;
    expect(sh.canUse(MOVES.chaosControl)).toBe(false);
    sh.chaosFree = true;
    expect(sh.canUse(MOVES.chaosControl)).toBe(true);
    expect(sh.costOf(MOVES.chaosControl)).toBe(0);
    sh.spendBoost(MOVES.chaosControl);
    expect(sh.chaosFree).toBe(false);
    expect(sh.boost).toBe(0);
    expect(sh.canUse(MOVES.chaosControl)).toBe(false);
  });
  it('Super Barrage: altijd crit, daarna 2 beurten 100% crit maar dubbele schade krijgen', () => {
    const sh = new Fighter('shadow', 30);
    const foe = new Fighter('beetle', 30);
    expect(sh.moves).toContain('superBarrage');
    expect(calcHit(sh, foe, MOVES.superBarrage, fixed(0.99)).crit).toBe(true);
    expect(MOVES.superBarrage.superTurns).toBe(2);
    sh.boost = 6;
    // super: elke aanval crit, en geen dubbele power zoals bij Tornado Hammer
    sh.superTurns = 3;
    expect(critChance(sh)).toBe(1);
    expect(calcHit(sh, foe, MOVES.spinAttack, fixed(0.9)).crit).toBe(true);
    const a = calcHit(sh, foe, MOVES.superBarrage, fixed(0.5)).damage;
    sh.superTurns = 0;
    const b = calcHit(sh, foe, MOVES.superBarrage, fixed(0.5)).damage;
    expect(a).toBe(b);
    // terwijl hij super is krijgt hij zelf meer schade
    const before = calcHit(foe, sh, MOVES.bodyCheck, fixed(0.5)).damage;
    sh.superTurns = 2;
    expect(calcHit(foe, sh, MOVES.bodyCheck, fixed(0.5)).damage).toBeCloseTo(before * SUPER_VULNERABLE, -1);
  });
  it('na de ultimate is hij weer gewone Shadow (alleen de Super-kracht blijft)', () => {
    const sh = new Fighter('shadow', 30);
    sh.superTurns = 2;
    expect(sh.anim('idle')).toBe('shadow_idle');
    expect(SUPER_VULNERABLE).toBe(1.5);
  });
  it('Chaos Spear doet ook schade (50 power) en raakt altijd; Chaos Control geeft ATK en SPD +1', () => {
    expect(MOVES.chaosSpear.power).toBe(50);
    expect(MOVES.chaosSpear.accuracy).toBe(100);
    expect(MOVES.chaosControl.selfStages).toEqual({ atk: 1, spd: 1 });
  });
  it('Ultimate Lifeform: zone-stages en stat-verlagingen werken gewoon op hem; Chaos Spear = 50% splash', () => {
    const sh = new Fighter('shadow', 20);
    sh.field.spd = -1;
    expect(sh.stage('spd')).toBe(-1);
    sh.raise('atk', -1);
    expect(sh.stages.atk).toBe(-1);
    expect(chaosControlled(sh)).toBe(true);
    expect(chaosControlled(new Fighter('sonic', 20))).toBe(false);
    expect(chaosSpearSplash(40)).toBe(20);
    expect(chaosSpearSplash(1)).toBe(1);
  });
});

describe('bosses', () => {
  it('main bosses: altijd Eggman, met 10% kans Shadow (niet als hij al in je team zit)', () => {
    expect(SHADOW_BOSS_CHANCE).toBe(0.1);
    expect(mainBossFor(20, [], () => 0.5)).toBe('eggman');
    expect(mainBossFor(40, [], () => 0.05)).toBe('shadow');
    expect(mainBossFor(40, ['sonic', 'shadow'], () => 0.05)).toBe('eggman');
    expect(FIGHTERS.eggman.moves).toEqual(['eggMissile', 'eggBomb', 'eggLaugh']);
  });
  it('Shadow is geen rival meer, alleen een boss', () => {
    expect(HEROES).toContain('shadow');
    expect(RIVAL_HEROES).not.toContain('shadow');
  });
  it('Super Barrage wordt hooguit 2x achter elkaar gratis', () => {
    expect(ULT_CHAIN_MAX).toBe(2);
  });
});

describe('boss-schilden (PokéRogue)', () => {
  it('Homing Chain: elke klap 60% kans op nog een, hooguit 4', () => {
    const seq = (...v: number[]) => { let i = 0; return () => v[i++] ?? 0.99; };
    expect(hitCount(MOVES.homingChain, seq(0.9))).toBe(1);
    expect(hitCount(MOVES.homingChain, seq(0.1, 0.5, 0.7))).toBe(3);
    expect(hitCount(MOVES.homingChain, () => 0)).toBe(4);
    expect(meanHits(MOVES.homingChain)).toBeCloseTo(2.176);
  });
  it('Bounce Attack: dubbele power na een ontwijking', () => {
    const f = new Fighter('sonic', 30);
    expect(movePower(MOVES.bounceAttack, f)).toBe(50);
    f.dodged = true;
    expect(movePower(MOVES.bounceAttack, f)).toBe(100);
  });
  it('Super Sonic: altijd crit, vaste 70% ontwijken (niet bij zijn passive op), maar één aanval; zijn eigen moves blijven bewaard', () => {
    const f = new Fighter('sonic', 40), slow = new Fighter('knuckles', 5);
    const own = f.learned;
    f.enterForm('superSonic');
    expect(critChance(f)).toBe(1);
    expect(dodgeChance(f, slow)).toBe(0.7);
    expect(f.moves).toEqual(['superDash']);
    expect(f.learned).toEqual(own);
    expect(f.anim('idle')).toBe('sonicss_idle');
    expect(f.canUse(MOVES.superDash)).toBe(true);
    const g = fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f))));
    expect([g.form, g.formTurns]).toEqual(['superSonic', 3]);
    f.leaveForm();
    expect(f.moves).toEqual(own);
    expect(f.anim('idle')).toBe('sonic_idle');
  });
  it('per gebroken schild een random stat +1; bij het laatste schild van een boss `last`; bij een KO niets', () => {
    const f = new Fighter('eggman', 20);
    f.segments = 4;
    f.hp = Math.round(f.maxHp * 0.75); f.shieldsBroken = 1;
    expect(shieldRage(f, 1, () => 0)).toEqual({ raises: [['atk', 1]], last: false });
    expect(shieldRage(f, 0)).toEqual({ raises: [], last: false });
    f.hp = Math.round(f.maxHp / 4); f.shieldsBroken = 3;
    expect(shieldRage(f, 2, () => 0.99)).toEqual({ raises: [['spd', 1], ['spd', 1]], last: true });
    // een stat op het max doet niet meer mee
    f.stages.spd = 6;
    expect(shieldRage(f, 1, () => 0.99).raises).toEqual([['def', 1]]);
    f.hp = 0;
    expect(shieldRage(f, 1).raises).toEqual([]);
    // rival: 2 schilden, dus geen grote balk
    const r = new Fighter('amy', 20); applyRival(r); r.hp = Math.round(r.maxHp / 2);
    expect(shieldRage(r, 1, () => 0)).toEqual({ raises: [['atk', 1]], last: false });
    const robo = new Fighter('eggrobo', 20); robo.segments = 6; robo.hp = Math.round(robo.maxHp / 2);
    expect(shieldRage(robo, 1, () => 0).raises).toEqual([['atk', 1]]);
  });
  const boss = () => {
    const f = new Fighter('eggman', 20);
    f.segments = 4;
    f.hp = f.maxHp;
    return f;
  };
  it('zonder schilden verandert er niks', () => {
    const f = new Fighter('beetle', 20);
    expect(shieldCap(f, 9999)).toEqual({ damage: 9999, broken: 0 });
  });
  it('een klap binnen hetzelfde schild doet gewoon zijn schade', () => {
    const f = boss();
    expect(shieldCap(f, 5)).toEqual({ damage: 5, broken: 0 });
  });
  it('een klap over de grens stopt precies op de grens: één schild', () => {
    const f = boss();
    const size = f.maxHp / 4;
    const r = shieldCap(f, Math.ceil(size * 1.5));
    expect(r.broken).toBe(1);
    expect(f.hp - r.damage).toBe(Math.round(size * 3));
  });
  it('een team ult (pierce) gaat dwars door de schilden: de hele klap, en elk schild waar hij overheen gaat breekt', () => {
    const f = boss();
    const size = f.maxHp / 4;
    const r = shieldCap(f, Math.ceil(size * 1.5), true);   // over 1 grens, de hele klap komt door
    expect(r).toEqual({ damage: Math.ceil(size * 1.5), broken: 1 });
    expect(f.shieldsBroken).toBe(1);
    const g = boss();
    const r2 = shieldCap(g, Math.ceil(size * 2.5), true);  // over 2 grenzen
    expect(r2).toEqual({ damage: Math.ceil(size * 2.5), broken: 2 });
    expect(g.shieldsBroken).toBe(2);
    const h = boss();
    expect(shieldCap(h, h.maxHp + 50, true)).toEqual({ damage: h.maxHp + 50, broken: 3 });   // alles weg, ook de boss zelf
  });
  it('bosses: DEF hooguit +2 (ook uit kwade schilden), ATK en SPD gewoon tot +6', () => {
    const f = boss();
    f.stageCap = { def: BOSS_DEF_MAX };
    f.raise('def', 5);
    expect(f.stages.def).toBe(2);
    f.raise('atk', 6);
    expect(f.stages.atk).toBe(6);
    f.raise('def', -1);
    expect(f.stages.def).toBe(1);
    f.stages.def = 2; f.stages.spd = 6;
    f.hp = Math.round(f.maxHp * 0.75);
    expect(shieldRage(f, 2, () => 0.5).raises).toEqual([]);   // ATK op +6, DEF op +2, SPD op +6: niks meer open
  });
  it('alleen een hele harde klap breekt er twee (2x een schild over)', () => {
    const f = boss();
    const size = f.maxHp / 4;
    const r = shieldCap(f, Math.ceil(size * 3.2));   // 1 schild tot de grens + 2,2 schild over
    expect(r.broken).toBe(2);
    expect(f.hp - r.damage).toBe(Math.round(size * 2));
  });
  it('het laatste stuk kan gewoon leeg', () => {
    const f = boss();
    f.hp = Math.round((f.maxHp / 4) * 1) - 1;          // onder de laatste grens
    expect(shieldCap(f, 9999).damage).toBe(9999);
    expect(MAIN_BOSS_SHIELDS).toBe(5);
  });
  it('een kapot schild blijft kapot: helen erboven geeft geen nieuw schild, en ENRAGE komt maar één keer', () => {
    const f = boss(), size = f.maxHp / 4;
    // eerste schild breekt
    let r = shieldCap(f, Math.ceil(size * 1.2));
    expect(r.broken).toBe(1);
    f.hp -= r.damage;
    expect(f.shieldsBroken).toBe(1);
    // hij heelt helemaal: de grens van 75% telt niet meer, de klap gaat door tot de grens van 50%
    f.hp = f.maxHp;
    r = shieldCap(f, Math.ceil(size * 1.5));
    expect(r.broken).toBe(0);
    expect(r.damage).toBe(Math.ceil(size * 1.5));
    f.hp -= r.damage;
    r = shieldCap(f, Math.ceil(size));
    expect(r.broken).toBe(1);
    f.hp -= r.damage;
    expect(f.hp).toBe(Math.round(size * 2));
    expect(f.shieldsBroken).toBe(2);
    // laatste schild: ENRAGE
    r = shieldCap(f, Math.ceil(size * 1.2));
    f.hp -= r.damage;
    expect(shieldRage(f, r.broken, () => 0).last).toBe(true);
    // weer helen en opnieuw raken: geen schilden meer, geen ENRAGE, geen stats
    f.hp = f.maxHp;
    r = shieldCap(f, Math.ceil(size * 3.5));
    expect(r).toEqual({ damage: Math.ceil(size * 3.5), broken: 0 });
    expect(shieldRage(f, r.broken)).toEqual({ raises: [], last: false });
  });
});

describe('balans: zones, rivals en EXP', () => {
  it('vijanden worden vanaf zone 3 per zone 8% sterker (HP, ATK, DEF; SPD niet)', () => {
    expect([1, 20, 21, 31, 80].map(enemyScaling)).toEqual([1, 1, 1.08, 1.16, 1.48]);
    const a = new Fighter('beetle', 30), b = new Fighter('beetle', 30);
    b.statMult = enemyScaling(41);
    expect(b.atk).toBeGreaterThan(a.atk);
    expect(b.maxHp).toBeGreaterThan(a.maxHp);
    expect(b.spd).toBe(a.spd);
  });
  it('rivals groeien vanaf zone 3 ook per zone mee, en Emerl op wave 5 heeft evenveel extra HP als de rest', () => {
    const stat = (w: number) => foeMods(w, 'rival', HARD).stat;
    expect([stat(5), stat(15)]).toEqual([1, 1]);
    expect(stat(25)).toBeCloseTo(1 + HARD.rivalScaling!);
    expect(stat(85)).toBeCloseTo(1 + 7 * HARD.rivalScaling!);
    expect(foeMods(5, 'rival', HARD).hp).toBe(FIRST_RIVAL_HP);
    expect(foeMods(15, 'rival', HARD).hp).toBe(HARD.rivalHp);
    // zone 1 blijft verder NORMAL, ook de boss (die heeft zijn eigen knop)
    expect(foeMods(10, 'boss', HARD).hp).toBe(1);
    expect(foeMods(20, 'boss', HARD).hp).toBe(HARD.bossHp);
  });
  it('Shadow als boss is op wave 20 zachter dan later', () => {
    expect(shadowBossMods(20)).toEqual({ hp: SHADOW_BOSS.hp * SHADOW_BOSS.first, atk: SHADOW_BOSS.atk * SHADOW_BOSS.first });
    for (const w of [40, 60, 80]) expect(shadowBossMods(w), String(w)).toEqual({ hp: SHADOW_BOSS.hp, atk: SHADOW_BOSS.atk });
  });
  it('rivals: altijd op waves die op 5 eindigen (ook wave 5: Emerl), nooit op gewone waves of een boss, op jouw level', () => {
    expect([5, 10, 14, 15, 16, 25, 31, 35, 40].map(rivalChance)).toEqual([1, 0, 0, 1, 0, 1, 0, 1, 0]);
    expect([15, 30, 49, 50].map(rivalLevelBonus)).toEqual([0, 0, 0, 0]);
  });
  it('Ultimate Lifeform geeft 1 Boost per KO', () => {
    expect(LIFEFORM_KO_BOOST).toBe(1);
  });
});

describe('Chaos Emeralds: EXP voor de bank', () => {
  it('+5% per emerald bovenop de Exp. Share, nooit boven 100%', () => {
    expect(benchExpRate(0, 0)).toBe(0);
    expect(benchExpRate(0.3, 1)).toBeCloseTo(0.35);
    expect(benchExpRate(0.5, 7)).toBeCloseTo(0.85);
    expect(benchExpRate(0.9, 7)).toBe(1);
  });
});

describe('Cream: Chao Blessing', () => {
  it('maakt de schade van je team 50% hoger', () => {
    const fixed = () => 0.5;
    const plain = calcHit(new Fighter('knuckles', 20), new Fighter('frog', 20), MOVES.drillPunch, fixed);
    const blessed = calcHit(new Fighter('knuckles', 20), new Fighter('frog', 20), MOVES.drillPunch, fixed, 0, 1 + BLESS_BONUS);
    expect(blessed.damage / plain.damage).toBeCloseTo(1.5, 1);
  });
  it('Chao Attack verlaagt de ATK van het doelwit, Chao Cheer kost 2 en geeft 1 Boost', () => {
    expect(MOVES.cheeseAttack.targetStages).toEqual({ atk: -1 });
    expect(MOVES.chaoCheer.cost).toBe(2);
    expect(MOVES.chaoCheer.allyBoost).toBe(1);
    expect(FIGHTERS.cream.moves).toContain('cheeseAttack');
  });
});

describe('Knuckles: Guardian', () => {
  it('speler-Knuckles heeft Guard en Guardian; als rival houdt hij zijn oude set', () => {
    const k = new Fighter('knuckles', 10);
    expect(k.def.moves).toEqual(['spinAttack', 'guard', 'drillPunch']);
    expect(isGuardian(k)).toBe(true);
    const r = new Fighter('knuckles', 10);
    applyRival(r);
    expect(r.def.moves).toContain('glideAttack');
    expect(r.def.passive?.id).toBe('flinch');
    expect(FIGHTERS.knuckles.passive?.id).toBe('guardian');   // de rival verandert de speler-versie niet
  });
  it('Guard kan niet twee keer achter elkaar; de counter is zwak, na Guard sterk', () => {
    const k = new Fighter('knuckles', 10);
    k.boost = 6;
    expect(k.canUse(MOVES.guard)).toBe(true);
    k.lastMove = 'guard';
    expect(k.canUse(MOVES.guard)).toBe(false);
    expect(MOVES.counterPunch.power).toBeLessThan(MOVES.guardCounter.power);
    expect(GUARDIAN_SURVIVE_CHANCE).toBe(0.5);
  });
  it('Maximum Heat-duik: +25 power per ATK-stage', () => {
    const k = new Fighter('knuckles', 10);
    expect(movePower(MOVES.heatDive, k)).toBe(100);
    k.raise('atk', 4);
    expect(movePower(MOVES.heatDive, k)).toBe(200);
  });
});

describe('Move Upgrades van Knuckles en Cream', () => {
  it('elke Guard gaat eerst en kan nooit twee keer achter elkaar', () => {
    const k = new Fighter('knuckles', 10);
    k.boost = 6;
    for (const id of ['guard', 'tagGuard', 'spikeGuard', 'teamGuard']) {
      expect(MOVES[id].guard, id).toBe(true);
      expect(MOVES[id].priority, id).toBeGreaterThan(0);
      k.lastMove = '';
      expect(k.canUse(MOVES[id]), id).toBe(true);
      k.lastMove = id;
      expect(k.canUse(MOVES[id]), id).toBe(false);
    }
  });
  it('Cheese Missile: +10 power per heal, nooit meer dan +100', () => {
    const f = new Fighter('cream', 10);
    expect(movePower(MOVES.cheeseMissile, f)).toBe(45);
    f.healCount = 3;
    expect(movePower(MOVES.cheeseMissile, f)).toBe(75);
    f.healCount = 99;
    expect(movePower(MOVES.cheeseMissile, f)).toBe(45 + HEAL_POWER_MAX);
  });
  it('het hele team helen: Guardian Chao redt iedereen een keer, Chao Army raakt allebei', () => {
    expect(MOVES.guardianChao.guardian).toBe(true);
    expect([GUARDIAN_TURNS, GUARDIAN_TAKEN]).toEqual([5, 0.5]);
    // alleen Chao Blessing zet iemand weer op de been (maar één), en alleen Chao Army legt het zone-effect stil
    expect([MOVES.chaoAttack.reviveMax, MOVES.guardianChao.revive, MOVES.chaoArmy.revive]).toEqual([1, undefined, undefined]);
    expect([MOVES.chaoAttack.clearField, MOVES.guardianChao.clearField, MOVES.chaoArmy.clearField]).toEqual([undefined, undefined, true]);
    expect(MOVES.guardianChao.ultimate).toBe(MOVES.chaoAttack.ultimate);
    expect(MOVES.chaoArmy.power).toBe(180);
  });
  it('Super Sonic en Super Shadow: de aanval wordt elke beurt harder (80, 100, 150), altijd een crit, 50% ontwijken', () => {
    const foe = new Fighter('frog', 30);
    for (const [hero, form] of [['sonic', 'superSonic'], ['shadow', 'superShadow']] as const) {
      const f = new Fighter(hero, 30), m = MOVES[FORMS[form].attack], seen: number[] = [];
      f.enterForm(form);
      for (; f.formTurns > 0; f.formTurns--) seen.push(movePower(m, f, foe));
      expect(seen, form).toEqual([80, 100, 150]);
      expect([m.alwaysCrit, m.sure, FORMS[form].dodge], form).toEqual([true, true, 0.7]);
    }
    expect(FORMS.superSonic.raises).toEqual({ spd: 2, atk: 1 });
  });
});

describe('Cream: Chao Care', () => {
  it('5% in het veld, vanaf de bank willekeurig 1% tot 5%', () => {
    expect(CHAO_CARE_HEAL).toBe(0.05);
    expect(chaoCareBench(() => 0)).toBe(0.01);
    expect(chaoCareBench(() => 0.999)).toBe(0.05);
    expect(chaoCareBench(() => 0.5)).toBe(0.03);
  });
});

describe('nieuwe kits (balance-ronde 2)', () => {
  it('Sonic Speed: ontwijken loopt op met hoe snel hij is, max 35%', () => {
    const sonic = new Fighter('sonic', 20), foe = new Fighter('frog', 20);
    expect(dodgeChance(new Fighter('tails', 20), foe)).toBe(0);    // alleen Sonic
    const ratio = sonic.spd / foe.spd;
    expect(dodgeChance(sonic, foe)).toBeCloseTo(Math.min(DODGE_CAP, DODGE_PER_RATIO * (ratio - 1)));
    sonic.stages.spd = 6;
    expect(dodgeChance(sonic, foe)).toBe(DODGE_CAP);
    const fast = new Fighter('sonic', 5); fast.stages.spd = -6;
    expect(dodgeChance(fast, new Fighter('sharkjet', 30))).toBe(0);  // trager: nooit
  });
  it('Homing Attack: 40-80 op snelheid, SPD +1, 50% kans op een tweede klap; Copter Dive verlengt een stun', () => {
    const sonic = new Fighter('sonic', 20);
    expect(movePower(MOVES.homingAttack, sonic, new Fighter('sonic', 20))).toBe(50);     // even snel
    expect(movePower(MOVES.homingAttack, sonic, new Fighter('turtle', 20))).toBe(70);    // 3x zo snel
    expect(speedPower(10, 20, MOVES.homingAttack.speedTable)).toBe(40);
    expect(speedPower(99, 20, MOVES.homingAttack.speedTable)).toBe(80);
    expect(MOVES.homingAttack.selfStages).toEqual({ spd: 1 });
    expect(MOVES.homingAttack.extraHit).toBe(0.5);
    expect(MOVES.homingAttack.refundOnKo).toBeUndefined();
  });
  it('Amy: meer HP en DEF', () => {
    expect(FIGHTERS.amy.base).toMatchObject({ hp: 25, def: 8 });
    expect(FIGHTERS.amy.growth).toMatchObject({ hp: 3.3, def: 1.3 });
  });
});

describe('badnik-eigenschappen (enemy-variatie)', () => {
  it('elke badnik is anders: een eigenschap of een move met een bijeffect', () => {
    const badniks = ['beetle', 'sharkjet', 'octo', 'frog', 'bee', 'snowman', 'pig', 'soldier', 'penguin', 'mine', 'turtle'];
    for (const id of badniks) {
      const d = FIGHTERS[id];
      const special = d.trait || d.moves.some(m => MOVES[m].tag);
      expect(special, id).toBeTruthy();
    }
  });

  it('Hard Shell: alleen de eerste klap gaat voor de helft door', () => {
    const b = new Fighter('beetle', 10);
    expect(b.shell).toBe(true);
    expect(shellHit(b, 41)).toEqual({ damage: 21, cracked: true });
    expect(shellHit(b, 41)).toEqual({ damage: 41, cracked: false });
    expect(new Fighter('frog', 10).shell).toBe(false);
  });

  it('Charge zonder ritme: laadt op beurt 2, 5, 8 op en nooit twee keer achter elkaar', () => {
    // een charger zonder eigen ritme (alle huidige chargers hebben er een; dit is de oude regel)
    const o = new Fighter('octo', 10);
    (o as { def: typeof o.def }).def = { ...o.def, pattern: undefined };
    const normal = () => MOVES.bodyCheck;
    const picks: string[] = [];
    for (let t = 1; t <= 8; t++) {
      const m = traitMove(o, normal);
      picks.push(m.id);
      if (m.charge) o.charged = true; else o.charged = false;
    }
    expect(picks).toEqual(['bodyCheck', 'chargeUp', 'bodyCheck', 'bodyCheck', 'chargeUp', 'bodyCheck', 'bodyCheck', 'chargeUp']);
    // al opgeladen (bijv. omdat hij verdoofd was): dan eerst gewoon aanvallen
    const o2 = new Fighter('octo', 10); (o2 as { def: typeof o2.def }).def = { ...o2.def, pattern: undefined };
    o2.foeTurns = 1; o2.charged = true;
    expect(traitMove(o2, normal).id).toBe('bodyCheck');
    expect(chargeMult(o)).toBe(CHARGE_MULT);
  });

  it('Ritme: Copter Octo slaat, laadt op en slaat dan dubbel, en dat loopt rond', () => {
    const o = new Fighter('octo', 10);
    const picks: string[] = [];
    for (let t = 1; t <= 6; t++) {
      const m = traitMove(o, () => patternMove(o)!);
      picks.push(m.id);
      o.charged = !!m.charge;
    }
    expect(picks).toEqual(['drillRam', 'chargeUp', 'drillRam', 'drillRam', 'chargeUp', 'drillRam']);
    // al opgeladen: het opladen wordt overgeslagen
    const o2 = new Fighter('octo', 10); o2.patternStep = 1; o2.charged = true;
    expect(patternMove(o2)!.id).toBe('drillRam');
  });

  it('Ritme: Harden wordt overgeslagen als DEF al op +6 staat', () => {
    const m = new Fighter('mine', 10);
    m.stages.def = 6; m.patternStep = 1;
    expect(patternMove(m)!.id).toBe('spikeBurst');
  });

  it('elke move in een ritme bestaat, en elke badnik met een ritme heeft die moves in zijn lijst', () => {
    for (const [id, d] of Object.entries(FIGHTERS)) {
      for (const step of d.pattern ?? []) {
        for (const mv of Array.isArray(step) ? step : [step]) {
          expect(MOVES[mv], `${id}: ${mv}`).toBeTruthy();
          if (mv !== 'chargeUp') expect(d.moves, `${id}: ${mv}`).toContain(mv);
        }
      }
    }
  });

  it('rival-AI gaat voor de KO als dat kan', () => {
    const k = new Fighter('knuckles', 20), s = new Fighter('sonic', 20);
    s.hp = 1;
    const picks = new Set(Array.from({ length: 20 }, (_, i) => rivalMove(k, s, () => (i % 10) / 20).id));
    for (const id of picks) expect(MOVES[id].power, id).toBeGreaterThan(0);
  });

  it('een vijand doet een dure move (4+ Boost) nooit twee beurten achter elkaar, ook niet voor de KO', () => {
    const sh = new Fighter('shadow', 20), s = new Fighter('sonic', 20);
    applyFoeKit(sh);
    const picks = (last: string) => { sh.lastMove = last; return new Set(Array.from({ length: 40 }, (_, i) => rivalMove(sh, s, mulberry32(i)).id)); };
    expect(MOVES.chaosControl.cost).toBeGreaterThanOrEqual(FOE_REST_COST);
    expect(picks('spinAttack')).toContain('chaosControl');
    expect(picks('chaosControl')).not.toContain('chaosControl');
    s.hp = 1;
    expect(picks('chaosControl')).not.toContain('chaosControl');
  });

  it('Shell Up: na het opladen slaat Shell Tank met Tank Slam (x1,5)', () => {
    // Shell Tank is nu een gewone badnik (Hard Shell); Shell Up blijft bestaan voor bosses
    const t = new Fighter('turtle', 20);
    (t as { def: typeof t.def }).def = { ...t.def, trait: 'shellUp' };
    t.charged = true;
    expect(traitMove(t, () => MOVES.shellCannon).id).toBe('tankSlam');
    expect(chargeMult(t)).toBe(1.5);
  });

  it('Spikes: 1/8 van je schade terug, maar nooit KO', () => {
    const mine = new Fighter('mine', 10), sonic = new Fighter('sonic', 10);
    expect(spikeRecoil(mine, sonic, 80)).toBe(10);
    expect(spikeRecoil(mine, sonic, 3)).toBe(1);
    sonic.hp = 1;
    expect(spikeRecoil(mine, sonic, 80)).toBe(0);
    expect(spikeRecoil(new Fighter('frog', 10), new Fighter('sonic', 10), 80)).toBe(0);
  });

  it('gif doet 1/16 van je max-HP', () => {
    const s = new Fighter('knuckles', 20);
    expect(poisonDamage(s)).toBe(Math.floor(s.maxHp / 16));
    expect(MOVES.stingShot.poison).toBe(3);
  });

  it('Shark Jet steelt Boost, Top Hat Pengu gaat altijd eerst', () => {
    expect(MOVES[FIGHTERS.sharkjet.moves[0]].drainBoost).toBe(1);
    expect(MOVES[FIGHTERS.penguin.moves[0]].priority).toBe(1);
    expect(FIGHTERS.pig.trait).toBe('piggyBank');
    expect(PIGGY_MAX_DEF).toBe(2);
  });
});

describe('Spin Dash negeert DEF-boosts', () => {
  it('een vijand met DEF +6 krijgt even veel schade als zonder, DEF-verlagingen tellen wel', () => {
    const rng = () => 0.5;
    const sonic = new Fighter('sonic', 20);
    const plain = new Fighter('pig', 20), boosted = new Fighter('pig', 20), lowered = new Fighter('pig', 20);
    for (let i = 0; i < 6; i++) boosted.raise('def');
    lowered.raise('def', -2);
    const dmg = (t: Fighter, m = MOVES.spinDash) => calcHit(sonic, t, { ...m, accuracy: 1000 }, rng).damage;
    expect(dmg(boosted)).toBe(dmg(plain));
    expect(dmg(lowered)).toBeGreaterThan(dmg(plain));
    // een gewone move merkt de DEF-boost wel
    expect(dmg(boosted, MOVES.spinAttack)).toBeLessThan(dmg(plain, MOVES.spinAttack));
  });
});

describe('rivals', () => {
  it('2 schilden en een eigen truc per character', () => {
    for (const id of ['sonic', 'tails', 'knuckles', 'cream', 'amy']) {
      const r = new Fighter(id, 20);
      applyRival(r);
      expect(r.segments, id).toBe(RIVAL_SHIELDS);
      expect(r.rivalTrait, id).toBe(RIVAL_TRAITS[id].id);
    }
    const amy = new Fighter('amy', 20); applyRival(amy);
    expect(amy.stage('atk')).toBe(1);
  });

  it('Rouge (Boost Bandit): steelt nooit meer dan je hebt, en het telt mee', () => {
    const r = new Fighter('rouge', 20), s = new Fighter('sonic', 20); applyRival(r);
    s.boost = 2;
    expect(stealBoost(r, s, BANDIT_START)).toBe(2);
    expect([s.boost, r.loot]).toEqual([0, 2]);
    expect(stealBoost(r, s, 1)).toBe(0);
    s.boost = 5;
    expect(stealBoost(r, s, BANDIT_START)).toBe(3);
    expect([s.boost, r.loot]).toEqual([2, 5]);
  });
  it('Rouge (Boost Bandit): bij 3 gestolen Boost is ze opgeladen, niet eerder', () => {
    const r = new Fighter('rouge', 20); applyRival(r);
    expect(drainOf(r, MOVES.secretKick)).toBe(1);
    r.loot = 2;
    expect(banditCharge(r)).toBe(false);
    r.loot = 3;
    expect(banditCharge(r)).toBe(true);
    expect([r.charged, r.loot, chargeMult(r)]).toEqual([true, 0, 2]);
    // opgeladen: de hardste klap
    expect(rivalMove(r, new Fighter('knuckles', 60), () => 0.99).id).toBe('secretKick');
  });
  it('Inhibitor Rings: gekregen, uitgegeven en gratis Boost tellen; overloop niet', () => {
    const s = new Fighter('shadow', 30);
    s.boost = 5; s.boostMoved = 0;
    s.gainBoost(3);                        // maar 1 past er nog bij
    expect(s.boostMoved).toBe(1);
    s.spendBoost(MOVES.chaosControl);      // kost 4
    expect([s.boost, s.boostMoved]).toEqual([2, 5]);
    s.chaosFree = true;
    s.spendBoost(MOVES.chaosControl);      // gratis: telt als 4
    expect([s.boost, s.boostMoved]).toEqual([2, 9]);
    expect(inhibitorDmg(9)).toBeCloseTo(0.18);
    expect(inhibitorDmg(99)).toBe(0.5);
    s.stages.atk = 2; s.stages.def = -1;
    expect(stagesAfterSwitch(s, true)).toMatchObject({ atk: 2, def: 0 });
    expect(stagesAfterSwitch(s)).toMatchObject({ atk: 0, def: 0 });
    s.hp = 0;
    expect(stagesAfterSwitch(s, true).atk).toBe(0);
  });

  it('nooit twee keer achter elkaar dezelfde rival', () => {
    const others = ['tails', 'knuckles', 'cream'];
    expect(rivalOptions(others, ['tails', 'knuckles', 'cream'], () => false)).not.toContain('cream');
    expect(rivalOptions(others, ['knuckles'], () => false)).toEqual(['tails', 'cream']);
    expect(rivalOptions(['tails'], ['tails'], () => false)).toEqual(['tails']);   // geen keus
    expect(rivalOptions(others, [], id => id === 'cream')).toEqual(['cream']);    // op slot gaat voor
  });

  it('Iron Will: één keer op 1 HP, ook als hij bijna leeg was; daarna niet meer', () => {
    const k = new Fighter('knuckles', 20); applyRival(k);
    k.hp = 0;
    expect(ironWill(k)).toBe(true);
    expect(k.hp).toBe(1);
    k.hp = 0;
    expect(ironWill(k)).toBe(false);
    expect(k.sashUsed).toBe(true);   // geen extra Iron Fists
  });

  it('Chao Revival: één keer terug met de helft van haar HP', () => {
    const c = new Fighter('cream', 20); applyRival(c);
    c.hp = 0;
    expect(chaoRevival(c)).toBe(true);
    expect(c.hp).toBe(Math.ceil(c.maxHp / 2));
    c.hp = 0;
    expect(chaoRevival(c)).toBe(false);
    const normal = new Fighter('cream', 20); normal.hp = 0;
    expect(chaoRevival(normal)).toBe(false);   // alleen als rival
  });
});

describe('counter-traits', () => {
  it('Lock-On mist nooit en kan niet ontweken worden', () => {
    const g = new Fighter('gamma', 30), sonic = new Fighter('sonic', 30);
    sonic.stages.spd = 6;
    expect(dodgeCT(sonic, g)).toBe(0);
    expect(calcHitCT(g, sonic, { ...MOVES.devastator, accuracy: 1 }, () => 0.99).missed).toBe(false);
  });

  it('Crit Armor: nooit een crit, ook niet met moves die altijd critten', () => {
    const c = new Fighter('chaos0', 30), amy = new Fighter('amy', 30);
    expect(calcHitCT(amy, c, MOVES.tornadoHammer, () => 0).crit).toBe(false);
  });

  it('Steady: kan niet verdoofd worden', () => {
    expect(canStun(new Fighter('chaos0', 10))).toBe(false);
    expect(canStun(new Fighter('beetle', 10))).toBe(true);
  });

  it('Boost Jammer: moves die Boost kosten worden 1 duurder, Attack en ultimates niet', () => {
    const amy = new Fighter('amy', 30);
    amy.costPlus = 1;
    expect(amy.costOf(MOVES.hammerSmash)).toBe((MOVES.hammerSmash.cost ?? 0) + 1);
    expect(amy.costOf(MOVES.spinAttack)).toBe(0);
    expect(amy.costOf(MOVES.tornadoHammer)).toBe(MOVES.tornadoHammer.cost);
  });

  it('rival-counter: tegen een character uit je team, nooit twee keer dezelfde achter elkaar', () => {
    const party = ['sonic', 'amy'];
    let last: ReturnType<typeof rivalCounter>;
    for (let i = 0; i < 30; i++) {
      const c = rivalCounter(party, last, () => (i * 0.37) % 1)!;
      expect([COUNTER_FOR_HERO.sonic, COUNTER_FOR_HERO.amy]).toContain(c);
      expect(c).not.toBe(last);
      last = c;
    }
    // maar één character: dan een andere counter dan de vorige
    expect(rivalCounter(['sonic'], 'lockOn', () => 0)).not.toBe('lockOn');
  });
});

describe('Silver: puin verzamelen', () => {
  it('elke rake aanval tilt 1 stuk op, Grab All 3, en nooit meer dan 6', () => {
    const f = new Fighter('silver', 20);
    expect(usesDebris(f)).toBe(true);
    liftDebris(f, MOVES.spinAttack);
    expect(f.debris).toBe(1);
    liftDebris(f, MOVES.grabAll);
    expect(f.debris).toBe(4);
    liftDebris(f, MOVES.grabAll);
    expect(f.debris).toBe(MAX_DEBRIS);
  });

  it('Psycho Smash: meer kracht per stuk, en daarna is alles weg (op het nieuwe stuk na)', () => {
    const f = new Fighter('silver', 20), m = MOVES.psychoSmash;
    expect(movePower(m, f)).toBe(m.power);
    f.debris = 6;
    expect(movePower(m, f)).toBe(m.power + 6 * m.perDebris!);
    liftDebris(f, m);
    expect([f.debris, f.debrisThrown]).toEqual([1, 6]);
  });

  it('Meteor Smash begint opnieuw met 3 stukken; het schild halveert de klap', () => {
    const f = new Fighter('silver', 40);
    f.debris = 5;
    liftDebris(f, MOVES.meteorSmash);
    expect(f.debris).toBe(3);
    expect(DEBRIS_TAKEN).toBe(0.5);
  });

  it('het puin blijft bewaard in de save', () => {
    const f = new Fighter('silver', 20);
    f.debris = 4;
    expect(fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f)))).debris).toBe(4);
  });

  it('Hold Smash gooit er hooguit 3 en houdt de rest; de counter van It\'s No Use! tilt niks op', () => {
    const f = new Fighter('silver', 20), m = MOVES.holdSmash;
    f.debris = 5;
    expect(debrisFor(f, m)).toBe(3);
    expect(movePower(m, f)).toBe(m.power + 3 * m.perDebris!);
    liftDebris(f, m);
    expect(f.debris).toBe(3);                                     // 5 - 3, en 1 erbij
    liftDebris(f, MOVES.noUseThrow);
    expect(f.debris).toBe(1);
  });

  it('Teleport Dash: 5 power per stuk, en hij houdt ze; Psychic Knife slaat twee keer', () => {
    const f = new Fighter('silver', 20);
    f.debris = 6;
    expect(movePower(MOVES.teleportDash, f)).toBe(MOVES.teleportDash.power + 30);
    liftDebris(f, MOVES.teleportDash);
    expect(f.debris).toBe(6);
    expect(hitCount(MOVES.psychicKnife)).toBe(2);
  });

  it('Debris Storm: zijn puin gaat naar de vijand, 3 beurten lang', () => {
    const f = new Fighter('silver', 20), e = new Fighter('beetle', 20), m = MOVES.debrisStorm;
    f.debris = 4;
    startStorm(f, e, m);
    expect([e.storm, e.stormPower, e.stormBy]).toEqual([3, m.storm!.power + 4 * m.storm!.per, f]);
    expect(f.debris).toBe(0);
  });

  it('type CHAOS: hij slaat iedereen neutraal en iedereen hem; zijn upgrades geven een move een gewoon type', () => {
    const f = new Fighter('silver', 20);
    expect(f.type).toBe('chaos');
    for (const t of ['speed', 'fly', 'power', 'chaos'] as const) { expect(typeMultiplier('chaos', t)).toBe(1); expect(typeMultiplier(t, 'chaos')).toBe(1); }
    const types = Object.fromEntries(Object.keys(ALTS).filter(a => ALTS[a].hero === 'silver').map(a => [a, moveType(f, MOVES[a])]));
    expect(types).toEqual({ teleportDash: 'speed', psychicKnife: 'power', psychoshock: 'speed', scrapMagnet: 'fly', stormFront: 'chaos', holdSmash: 'power', noUse: 'speed', debrisStorm: 'fly', grandMeteor: 'chaos', espSilver: 'chaos' });
    expect([moveType(f, MOVES.noUseThrow), moveType(f, MOVES.stormHit)]).toEqual(['speed', 'fly']);   // (de klap terug, en de storm aan het eind van de beurt)
    // Hold Smash is Power: sterk tegen Speed, zwak tegen Fly
    const eff = (foe: string, m: string) => calcHit(f, new Fighter(foe, 20), MOVES[m], fixed(0.5)).effect;
    expect([eff('sharkjet', 'holdSmash'), eff('beetle', 'holdSmash'), eff('sharkjet', 'psychoSmash')]).toEqual([TYPE_STRONG, TYPE_WEAK, 1]);
    // de anderen slaan gewoon met hun eigen type
    expect(moveType(new Fighter('amy', 20), MOVES.hammerSmash)).toBe('power');
  });

  it('Psychokinesis: Speed geeft SPD, Power geeft ATK (tot +6), Fly 10% crit-kans; hij houdt het als hij wisselt', () => {
    const f = new Fighter('silver', 20), foe = (id: string) => new Fighter(id, 20);
    expect(psychoStat(f, foe('sharkjet'))).toBe('spd');
    expect(psychoStat(f, foe('octo'))).toBe('atk');
    expect(psychoStat(f, foe('beetle'))).toBe('crit');
    const base = critChance(f); f.critUp = 2 * PSYCHO_CRIT;
    expect(critChance(f) - base).toBeCloseTo(0.2);
    // op de statkaart: alles bij elkaar (Critical Lens, Air Shoes per SPD-verhoging), en keer de Air Necklace
    expect(extraCrit(f)).toBeCloseTo(0.2);
    const g = new Fighter('sonic', 20); expect(extraCrit(g)).toBe(0);
    Object.assign(g, { critFlat: 0.1, spdCrit: 0.05, chanceMult: 1.5 }); g.stages.spd = 2;
    expect(extraCrit(g)).toBeCloseTo(0.3);
    expect(fighterFromSave(JSON.parse(JSON.stringify(fighterToSave(f)))).critUp).toBeCloseTo(0.2);   // (Save & Quit midden in een zone)
    f.stages.atk = MAX_STAGE;
    expect(psychoStat(f, foe('octo'))).toBeUndefined();
    f.stages = { atk: 3, def: -2, spd: 1, acc: -1 };
    expect(stagesAfterSwitch(f)).toEqual({ atk: 3, def: 0, spd: 1, acc: 0 });   // (verhogingen blijven, verlagingen gaan weg)
  });

  it('ESP Silver: 3 beurten, alleen Mind Crush, elke klap raak-crit, niet ontwijken maar wel meteen 6 brokstukken', () => {
    const f = new Fighter('silver', 40), e = new Fighter('beetle', 40);
    f.enterForm('espSilver');
    expect(f.moves).toEqual(['mindCrush']);
    expect([f.formTurns, f.debris]).toEqual([3, MAX_DEBRIS]);
    expect(critChance(f)).toBe(1);
    expect(dodgeChance(f, e)).toBe(0);
    const powers = [3, 2, 1].map(t => { f.formTurns = t; return movePower(MOVES.mindCrush, f, e); });
    expect(powers).toEqual([80, 100, 150]);
    f.leaveForm();
    expect(f.moves).toContain('grabAll');
  });

  it('speelbaar maar geen rival (vrij na de eindbaas), en Emerl kopieert hem nog niet', () => {
    expect(EXTRA_HEROES).toContain('silver');
    expect(HEROES).not.toContain('silver');
    expect(RIVAL_HEROES).not.toContain('silver');
    expect(emerlDef('silver').type).toBe(FIGHTERS.shadow.type);
  });
});

describe('Hardening', () => {
  it('pas na elke derde klap gaat zijn DEF 1 omhoog', () => {
    const f = new Fighter('beetle', 20);
    f.counters = ['hardening'];
    const ups = Array.from({ length: 7 }, () => hardenHit(f));
    expect(HARDEN_HITS).toBe(3);
    expect(ups).toEqual([false, false, true, false, false, true, false]);
  });
  it('zonder Hardening, of met DEF al op +6: niks', () => {
    const a = new Fighter('beetle', 20), b = new Fighter('beetle', 20);
    b.counters = ['hardening']; b.stages.def = 6;
    for (let i = 0; i < 6; i++) { expect(hardenHit(a)).toBe(false); expect(hardenHit(b)).toBe(false); }
  });
});
