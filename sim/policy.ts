// ---------------------------------------------------------------------------
// Een "redelijk goede speler" voor de simulatie. Geen perfecte AI: hij kijkt één beurt vooruit,
// weegt schade tegen Boost-kosten af, wisselt op type-voordeel en healt op tijd.
// Een echte speler kan beter (of slechter); kijk dus vooral naar VERSCHILLEN tussen characters en
// naar wat er verandert als je een getal aanpast, niet naar de precieze waves.
// ---------------------------------------------------------------------------
import { Fighter, isGuardian, DEBRIS_TAKEN, MAX_DEBRIS, usesDebris, MAX_BOOST, MOVES, MoveDef, ULTIMATE_LEVEL, calcHit, onLastShield, critChance, critMult, luckyExtraChance, dodgeChance, hitChance, meanHits, shieldCap, SPIKE_TAKEN, reachesSky, typeMultiplier } from '../src/data/fighters';
import { isBossWave } from '../src/data/zones';
import type { RewardDef } from '../src/data/rewards';
import { ITEMS, type ItemDef } from '../src/data/items';
import { train, trainPrice, trainSlots, trainState } from '../src/data/training';
import { DICE, FEEDBACK, HAND, RETURN, ROLL, bombSize, chillOf, climbIn, crushIn, freezeIn, isHigh, loadedBomb, onSpikes, ruleDeals, ruleMove, ruleTaken, strikeNext, turnsToSlam, FISTS, type BombSize } from '../src/data/bossRules';
import { WIND_CHANCE, WIND_MAYBE, WIND_SURE } from '../src/data/zoneFx';
import { RELICS, type RelicDef } from '../src/data/relics';
import { Battle, type Action, type Policy } from './engine';

/** rng-reeks voor calcHit: nooit missen, geen crit, gemiddelde roll */
function fixedRng() {
  const seq = [0, 0.999, 0.5];
  let i = 0;
  return () => seq[i++ % 3];
}

/**
 * Hoeveel er door de schilden van een boss heen komt, alleen om uit te rekenen: shieldCap telt een gebroken schild meteen bij het doelwit,
 * dus dat zetten we terug. (Tot 21 dec 2026 deed de sim dat niet: de speler dacht schilden kapot, en elke boss was te makkelijk.)
 */
function capped(tgt: Fighter, dmg: number) {
  const was = tgt.shieldsBroken, out = shieldCap(tgt, dmg).damage;
  tgt.shieldsBroken = was;
  return out;
}

/** Verwachte schade van een move (gemiste kans en crits meegerekend), na boss-schilden. */
export function expDamage(att: Fighter, tgt: Fighter, m: MoveDef, b?: Battle): number {
  if (m.power === 0 && !m.scaling) return 0;
  const mult = b && att === b.player && b.buffs.blessTurns > 0 ? 1.5 : 1;
  const hit = calcHit(att, tgt, m, fixedRng(), 0, mult);
  const crit = m.alwaysCrit ? 1 : critChance(att);
  const acc = hitChance(att, m) / 100;
  // Homing Attack: kans op een tweede klap
  const extra = 1 + (m.extraHit ?? 0) * (Battle.opts.extraMult ?? 1) + (m.extraHit ? 0 : luckyExtraChance(att, m));
  const cm = critMult(att);
  // Knuckle Punch: gemiddeld 3,1 klappen (en elke klap is +1 ATK voor de volgende)
  const hits = m.multiHit ? meanHits(m) * (isGuardian(att) && att.stage('atk') < 6 ? 1.25 : 1) : 1;
  const raw = hit.damage * (m.alwaysCrit ? cm : 1 + (cm - 1) * crit) * acc * extra * hits;
  return capped(tgt, Math.floor(raw));
}
/** Schade zonder crit en met de laagste roll: haalt hij het zeker? */
function minDamage(att: Fighter, tgt: Fighter, m: MoveDef, b: Battle): number {
  if (m.power === 0 && !m.scaling) return 0;
  const seq = [0, 0.999, 0];
  let i = 0;
  const mult = att === b.player && b.buffs.blessTurns > 0 ? 1.5 : 1;
  const hit = calcHit(att, tgt, m, () => seq[i++ % 3], 0, mult);
  const dmg = hit.damage * (m.alwaysCrit ? critMult(att) : 1);
  return capped(tgt, Math.floor(dmg));
}

/** Silver: hoeveel van de latere schade een brokstuk nu al waard is (0,35 tot 0,8 maakt weinig uit) */
const PIECE = 0.35;
const hpFrac = (f: Fighter) => Math.max(0, f.hp) / f.maxHp;
const hard = (b: Battle) => b.isBoss || b.elite || b.rival;

/** Aero Egg: kan `f` hem straks neerhalen, met zoveel Boost en als hij `last` net deed? (Ice Paradise: niet twee keer hetzelfde) */
const canDrop = (b: Battle, f: Fighter, boost: number, last = '') => f.moves.map(id => MOVES[id]).some(m => (m.power > 0 || !!m.scaling) && !m.windup && reachesSky(f, m) && f.costOf(m) <= boost && !(b.fieldEffect?.kind === 'mirror' && m.id === last && (m.cost ?? 0) > 0));
/** Aero Egg: wat zijn bommen samen kosten (de bank telt half: die komt na de boss weer op, maar is wel je reserve) */
const bombCost = (b: Battle) => b.party.filter(f => !f.fainted).reduce((n, f) => n + Math.min(f.hp, expDamage(b.enemy, f, MOVES.aeroBombs)) * (1 - dodgeChance(f, b.enemy)) * (f === b.player ? 1 : 0.5), 0);

/** Aero Egg: reken alsof hij beneden is (wat een move waard is hangt niet af van deze ene beurt) */
function grounded<T>(e: Fighter, fn: () => T): T {
  const r = e.rule;
  if (!r || !isHigh(e)) return fn();
  r.phase = 'low';
  const out = fn();
  r.phase = 'high';
  return out;
}
/** Egg Bomber Tank: de move van zo'n bom, en wat hij je team kost als `at` er staat (reusachtig raakt ook de bank; die telt half, want die komt na de boss weer op) */
const BOMB_MOVE: Record<BombSize, string> = { small: 'tankSmall', big: 'tankBig', huge: 'tankHuge' };
const tankCost = (b: Battle, size: BombSize, at: Fighter) => {
  const hit = (f: Fighter) => Math.min(f.hp, expDamage(b.enemy, f, MOVES[BOMB_MOVE[size]])) * (1 - dodgeChance(f, b.enemy));
  return hit(at) + (size === 'huge' ? b.party.filter(f => !f.fainted && f !== at).reduce((n, f) => n + hit(f) * 0.5, 0) : 0);
};
/** Hoeveel HP en hoeveel schilden een move een boss kost, met de kans erop: gemist, een gewone klap of een crit (een reeks klappen telt samen, en elk schild houdt er een tegen) */
function outcomes(b: Battle, p: Fighter, m: MoveDef): Array<[number, number, number]> {
  if (m.power <= 0 && !m.scaling && !m.boostAll) return [[1, 0, 0]];
  const e = b.enemy, rv = { ...b.rv }, spring = b.gloveSpringFor, relics = (b as unknown as { relicDamage: (a: Fighter, t: Fighter, m: MoveDef) => number }).relicDamage(p, e, m);
  b.rv = rv; b.gloveSpringFor = spring;
  const one = calcHit(p, e, m, fixedRng(), 0, (b.buffs.blessTurns > 0 ? 1.5 : 1) * relics).damage, cm = critMult(p), c = m.alwaysCrit ? 1 : critChance(p), acc = Math.min(1, hitChance(p, m) / 100);
  const n = m.multiHit ? Math.max(1, Math.round(meanHits(m))) : 1;
  const total = (d: number): [number, number] => {
    const hp = e.hp, was = e.shieldsBroken;
    for (let i = 0; i < n && e.hp > 0; i++) e.hp -= shieldCap(e, Math.floor(d)).damage;
    const out: [number, number] = [hp - Math.max(0, e.hp), e.shieldsBroken - was];
    e.hp = hp; e.shieldsBroken = was;
    return out;
  };
  return n > 1 ? [[1 - acc, 0, 0], [acc, ...total(one * (1 + (cm - 1) * c))]] : [[1 - acc, 0, 0], [acc * (1 - c), ...total(one)], [acc * c, ...total(one * cm)]];
}

/** Egg Saucer: de kans dat `p` met `boost` punten in `turns` beurten nog `need` schilden breekt (hij kiest elke beurt wat het beste is), en de move waarmee hij begint */
export function breakChance(b: Battle, p: Fighter, need: number, turns: number, boost = p.boost, last = p.lastMove): { chance: number; move?: MoveDef; by: Map<MoveDef, number> } {
  const by = new Map<MoveDef, number>(), e = b.enemy, was = p.boost, wasLast = p.lastMove;
  if (need <= 0) return { chance: 1, by };
  p.boost = boost; p.lastMove = last;
  const moves = p.moves.map(id => MOVES[id]).filter(m => p.canUse(m) && !m.windup && (m.power > 0 || !!m.scaling || !!m.boostAll || turns > 1));
  let best = 0, move: MoveDef | undefined;
  for (const m of moves) {
    const cost = p.paysFor(m), left = Math.min(MAX_BOOST, Math.max(0, boost - cost) + p.gainOf(m) + (m.boostRange ? Math.floor((m.boostRange[0] + m.boostRange[1]) / 2) : 0));
    let chance = 0;
    for (const [c, d, k] of outcomes(b, p, m)) {
      if (c <= 0) continue;
      if (k >= need || e.hp - d <= 0) { chance += c; continue; }
      if (turns <= 1) continue;
      const hp = e.hp, sb = e.shieldsBroken;
      e.hp -= d; e.shieldsBroken += k;
      chance += c * breakChance(b, p, need - k, turns - 1, left, m.id).chance;
      e.hp = hp; e.shieldsBroken = sb; p.boost = boost; p.lastMove = last;
    }
    by.set(m, chance);
    if (chance > best + 1e-6 || (move && Math.abs(chance - best) <= 1e-6 && p.costOf(m) < p.costOf(move))) { best = chance; move = m; }
  }
  p.boost = was; p.lastMove = wasLast;
  return { chance: best, move, by };
}
/** Egg Saucer: de kans dat er aan het eind van deze ronde een windstoot komt (dan laat de hand ook los) */
export const gustNow = (b: Battle) => {
  const clock = (b.relicState.wind ?? 0) + 1;
  return b.fieldEffect?.kind !== 'wind' || Battle.opts.noWind ? 0 : clock >= WIND_SURE ? 1 : clock === WIND_MAYBE ? WIND_CHANCE : 0;
};
/** Hyper Eggrobo: wat een vuist per beurt op `f` doet, zonder zijn bonus (achter je of alleen over). */
function fistHit(fist: Fighter, f: Fighter) {
  const r = fist.rule!, was = r.phase;
  r.phase = 'front';
  const n = expDamage(fist, f, MOVES[ruleMove(r)]) * (1 - dodgeChance(f, fist));
  r.phase = was;
  return n;
}
/** Hyper Eggrobo: is er nog maar een vuist over, met hooguit 2 schilden? Dan spaar je Boost, je ultimate en je team-move voor Eggman. */
export const saveUp = (b: Battle) => { const r = b.enemy.rule; return r?.id === 'twoFists' && r.phase === 'alone' && b.enemy.segments - b.enemy.shieldsBroken <= 2 && b.player.hp > foeDamage(b, b.player) * 1.3; };
/** Hyper Eggrobo: hoeveel beurten heeft `p` nog nodig voor deze vuist? (elk schild houdt minstens een klap tegen) */
function fistTurns(b: Battle, p: Fighter, fist: Fighter) {
  const was = b.enemy;
  b.enemy = fist;
  const best = Math.max(1, ...p.moves.map(id => MOVES[id]).filter(m => p.canUse(m) && !m.windup).map(m => expDamage(p, fist, m, b)));
  b.enemy = was;
  return Math.max(fist.segments - fist.shieldsBroken, fist.hp / best);
}
/**
 * Last Stand: hoeveel schade haalt `p` nog in `turns` beurten, en met welke move begint hij? Daarna is de robot weg, dus Boost bewaren heeft geen zin.
 */
export function rush(b: Battle, p: Fighter, turns: number, boost = p.boost, last = p.lastMove): { dmg: number; move?: MoveDef } {
  if (turns <= 0) return { dmg: 0 };
  const e = b.enemy, was = p.boost, wasLast = p.lastMove, atk = p.stages.atk;
  p.boost = boost; p.lastMove = last;
  let best: { dmg: number; move?: MoveDef } = { dmg: 0 };
  for (const m of p.moves.map(id => MOVES[id]).filter(x => p.canUse(x) && !x.heal && !x.teamHeal && !x.guard)) {
    const cost = p.paysFor(m), left = Math.min(MAX_BOOST, Math.max(0, boost - cost) + p.gainOf(m) + (m.boostRange ? Math.floor((m.boostRange[0] + m.boostRange[1]) / 2) : 0) + 1);
    let dmg = 0, after = turns - 1;
    if (m.windup) { if (turns < 2) continue; dmg = expDamage(p, e, MOVES[m.windup], b); after--; } else dmg = expDamage(p, e, m, b);
    // (een super form: de beurten erna slaat hij ongeveer twee keer zo hard)
    const later = m.form ? 2 : 1;
    p.stages.atk = Math.min(6, atk + (m.selfStages?.atk ?? 0));
    if (dmg < e.hp && after > 0) dmg += later * rush(b, p, after, left, m.id).dmg;
    p.stages.atk = atk; p.boost = boost; p.lastMove = last;
    if (dmg > best.dmg + 1e-6) best = { dmg, move: m };
  }
  p.boost = was; p.lastMove = wasLast;
  return best;
}
/** Last Stand: alles op Eggman, met wie er in de beurten die er nog zijn de meeste schade haalt (wisselen kost een beurt, na een KO komt de volgende er gratis in). */
function standPlay(b: Battle, foeHit: number): Action | undefined {
  const p = b.player, left = b.enemy.rule!.left ?? FISTS.turns, mates = b.party.filter(f => f !== p && !f.fainted), mine = rush(b, p, left);
  const lives = foeHit > 0 ? Math.max(1, Math.ceil(p.hp / foeHit)) : left;
  const next = (n: number) => mates.map(f => ({ f, dmg: rush(b, f, n).dmg })).sort((x, y) => y.dmg - x.dmg)[0];
  const stay = lives >= left ? mine.dmg : rush(b, p, lives).dmg + (next(left - lives)?.dmg ?? 0), swap = left > 1 ? next(left - 1) : undefined;
  if (swap && Math.min(b.enemy.hp, swap.dmg) > Math.min(b.enemy.hp, stay) * 1.15) return { kind: 'switch', to: swap.f };
  return mine.move ? { kind: 'move', move: mine.move } : undefined;
}

/** Gemiddelde schade die de vijand per beurt op `f` doet. (`avg` = over het hele gevecht, niet alleen deze beurt) */
function foeDamage(b: Battle, f: Fighter, avg = false) {
  // Hyper Eggrobo: allebei de vuisten, elk met zijn bonus van nu
  if (b.enemy.rule?.id === 'twoFists') return b.fists().filter(x => x.stun <= 0).reduce((n, x) => n + fistHit(x, f) * ruleDeals(x, f), 0);
  // Egg Saucer: zijn kanon of zijn vuist, niks in de beurt waarin hij grijpt of dichtknijpt, en bij zijn laatste schild de knal (die ontwijk je niet)
  if (b.enemy.rule?.id === 'bigHand') return avg ? expDamage(b.enemy, f, MOVES.saucerBeam) * 0.6 * (1 - dodgeChance(f, b.enemy)) : b.enemy.rule.armed ? Math.ceil(f.maxHp * HAND.blast) : expDamage(b.enemy, f, MOVES[ruleMove(b.enemy.rule, onLastShield(b.enemy))]) * (1 - dodgeChance(f, b.enemy));
  // Egg Bomber Tank: de bom die nu in zijn kanon zit (over het hele gevecht: iets tussen een kleine en een grote in)
  if (b.enemy.rule?.id === 'returnFire') return expDamage(b.enemy, f, MOVES[avg || Battle.opts.tankBlind ? 'tankSmall' : ruleMove(b.enemy.rule)]) * (avg ? 1.4 : 1) * (1 - dodgeChance(f, b.enemy));
  // Aero Egg: zijn staart, niks in de beurt waarin hij opstijgt, en bommen als hij boven hangt
  if (b.enemy.rule?.id === 'bombingRun') return expDamage(b.enemy, f, avg ? MOVES.aeroTail : MOVES[ruleMove(b.enemy.rule, onLastShield(b.enemy))]) * (1 - dodgeChance(f, b.enemy));
  // Hammer Down: hij doet alleen iets in de beurt van de klap, en dat is een KO (tenzij je ontwijkt)
  if (b.enemy.rule?.id === 'hammerDown') return turnsToSlam(b.enemy, false) === 0 ? f.maxHp * (1 - dodgeChance(f, b.enemy)) : 0;
  // Egg Hammer Tank II: de klap komt van de hamer (hij raakt altijd allebei je helden), de tank zelf stelt niks voor
  if (b.enemy.rule?.id === 'knockOff' || b.enemy.def.part) {
    const ham = b.foes.find(x => x.def.part && !x.fainted);
    return ham ? expDamage(ham, f, MOVES.hammerSwing) * (1 - dodgeChance(f, ham)) : expDamage(b.enemy, f, MOVES.tankBump);
  }
  // Egg Ball No.2: altijd dezelfde rol, zo hard als hij nu gaat (met zijn voorsprong in SPD op deze fighter)
  if (b.enemy.rule?.id === 'momentum') return expDamage(b.enemy, f, MOVES.eggRoll) * (1 - dodgeChance(f, b.enemy));
  // Egg Totem: in zijn beurt gooit hij altijd zijn schijf (de klap van Feedback komt van je eigen Boost-moves, zie `spark`)
  if (b.enemy.rule?.id === 'feedback') return expDamage(b.enemy, f, MOVES.discThrow) * (1 - dodgeChance(f, b.enemy));
  // Egg Cube: het speelgoed van de kant die boven ligt (allemaal even hard), of zijn bom als die deze beurt afgaat; Egg Chaser: zijn wielen of zijn stekelbal
  if (b.enemy.rule?.id === 'rollDice' || b.enemy.rule?.id === 'frostWheels') return expDamage(b.enemy, f, MOVES[ruleMove(b.enemy.rule)]) * (1 - dodgeChance(f, b.enemy));
  const moves = b.enemy.def.moves.map(m => MOVES[m]).filter(m => m.power > 0);
  if (!moves.length) return 0;
  return (moves.reduce((n, m) => n + expDamage(b.enemy, f, m), 0) / moves.length) * (1 - dodgeChance(f, b.enemy));
}

/** Egg Saucer (The Big Hand): zit er iemand in zijn vuist, dan alles op die 2 schilden (tenzij de wind het al doet); en bij zijn laatste schild een fighter in het
 *  veld die de knal overleeft. undefined = gewoon doen wat het meeste oplevert. */
function handPlay(b: Battle, usable: MoveDef[], mates: Fighter[], foeHit: number): Action | undefined {
  const p = b.player, e = b.enemy, r = e.rule!, last = onLastShield(e), blast = (f: Fighter) => Math.ceil(f.maxHp * HAND.blast);
  const guard = usable.find(m => m.guard && m.guardKind !== 'spike');
  const healthy = mates.filter(f => f.hp > blast(f)).sort((a, c) => matchup(b, c) - matchup(b, a))[0];
  if (r.armed) {
    // (hem nog verslaan is hierboven al bekeken)
    if (p.hp > blast(p)) return undefined;
    if (guard) return { kind: 'move', move: guard };
    const dash = usable.find(m => m.evade), cheer = usable.find(m => m.heal && p.hp + p.maxHp * m.heal > blast(p));
    if (healthy) return { kind: 'switch', to: healthy };
    if (cheer) return { kind: 'move', move: cheer, ally: p };
    if (dash) return { kind: 'move', move: dash };
    return undefined;
  }
  // de volgende klap kan zijn voorlaatste schild breken, en dan zit je bank in de vuist: zet eerst iemand neer die de knal overleeft
  const near = e.shieldsBroken === e.segments - 2, risky = near && p.hp <= blast(p) + foeHit;
  if (risky && !guard && healthy && healthy.hp > blast(healthy) * 1.15 && usable.some(m => outcomes(b, p, m).some(([c, , k]) => c > 0.2 && k > 0))) return { kind: 'switch', to: healthy };
  const left = crushIn(r, last), caught = b.party.filter(f => f.held);
  if (left === undefined) {
    // hij grijpt deze beurt, dus wisselen kost nu geen HP: iemand erin die straks wel twee schilden kan breken, of met meer HP
    if (!last && r.phase === 'reach' && mates.length) {
      const fit = mates.filter(f => hpFrac(f) > 0.5).sort((a, c) => matchup(b, c) - matchup(b, a))[0];
      if (hpFrac(p) < 0.45 && fit && hpFrac(fit) > 0.75) return { kind: 'switch', to: fit };
      // (tenzij de wind hem zo toch al losmaakt)
      if (gustNow(b) === 0) {
        const mine = breakChance(b, p, HAND.shields, HAND.turns).chance;
        const best = mates.filter(f => hpFrac(f) > 0.5).map(f => ({ f, c: breakChance(b, f, HAND.shields, HAND.turns).chance })).sort((a, c) => c.c - a.c)[0];
        if (best && best.c > mine + 0.4) return { kind: 'switch', to: best.f };
      }
    }
    return undefined;
  }
  const need = HAND.shields - (r.got ?? 0), gust = left > 1 ? gustNow(b) : 0;
  if (gust >= 1 || !caught.length) return undefined;
  const mine = breakChance(b, p, need, left);
  // wisselen met een teamgenoot die het veel beter kan (dat kost een beurt)
  if (left > 1) {
    const other = mates.filter(f => f.hp > foeHit * 1.2 && hpFrac(f) > 0.35).map(f => ({ f, c: breakChance(b, f, need, left - 1).chance })).sort((a, c) => c.c - a.c)[0];
    if (other && other.c > mine.chance + 0.35) return { kind: 'switch', to: other.f };
  }
  // (lukt het bijna nooit, dan speelt hij gewoon door)
  if (mine.move && mine.chance > (gust > 0 ? 0.35 : 0.2) && !(p.hp <= foeHit && hpFrac(p) < 0.25 && mates.length)) return { kind: 'move', move: mine.move };
  return undefined;
}

/** Twinkle Snow: over hoeveel beurten in het veld bevriest hij? (de Egg Chaser maakt je met elke rake klap nog kouder; 99 = hij krijgt het niet koud) */
const warmFor = (b: Battle, f: Fighter) => (b.getsCold(f) ? freezeIn(f.cold, chillOf(b.enemy.rule)) : 99);

/** Hoe goed past `f` tegen deze vijand (hoger = beter). */
function matchup(b: Battle, f: Fighter) {
  if (f.fainted) return -99;
  const off = typeMultiplier(f.type, b.enemy.type);
  const def = typeMultiplier(b.enemy.type, f.type);
  // (Silver raapt in een paar klappen puin op: reken met minstens 3 stuks, anders blijft hij altijd op de bank)
  const had = f.debris;
  if (usesDebris(f)) f.debris = Math.max(3, had);
  const best = grounded(b.enemy, () => Math.max(...f.moves.map(id => expDamage(f, b.enemy, MOVES[id]))));
  f.debris = had;
  const ttk = b.enemy.hp / Math.max(1, best);             // beurten om te winnen
  const ttd = Math.min(f.hp / Math.max(1, foeDamage(b, f, true)), warmFor(b, f));   // beurten tot KO (of tot hij bevriest)
  // (wie na één beurt al bevriest zet je er alleen in als er niemand anders is)
  return Math.min(3, ttd / Math.max(1, ttk)) + hpFrac(f) * 0.5 + (off - 1) * 0.3 - (def - 1) * 0.3 - (warmFor(b, f) <= 1 ? 3 : 0);
}

/** De kans dat deze move een stat van de vijand verlaagt (Egg Ball: dan doet zijn rol de helft). */
function lowers(b: Battle, p: Fighter, m: MoveDef) {
  if (m.guard || m.windup || m.form || m.boostRange || m.heal || m.teamHeal) return 0;
  const acc = hitChance(p, m) / 100, hits = m.multiHit ? meanHits(m) : 1, per = (c: number) => 1 - (1 - Math.min(1, c)) ** hits;
  const chances = [
    Object.values(m.targetStages ?? {}).some(v => (v ?? 0) < 0) ? m.targetChance ?? 1 : 0,
    m.power > 0 && p.def.passive?.id === 'sabotage' ? p.def.passive.chance ?? 1 : 0,
    m.power > 0 && b.relics.includes('rhythmBadge') ? per(0.3) : 0,
    m.sapChance ? per(m.sapChance) : 0,
    (m.blowRaises || m.stealRaises) && Object.values(b.enemy.stages).some(v => v > 0) ? 1 : 0,
  ];
  return acc * (1 - chances.reduce((n, c) => n * (1 - Math.min(1, c)), 1));
}

export const goodPlayer: Policy = {
  /**
   * Training (begin van elke zone): eerst de tickets, dan rings, maar er blijft genoeg over voor heals (anderhalve Super Ring;
   * eerst 2 Ring Monitors, maar sinds die kleiner zijn gaf de sim-speler bijna alles uit en had hij geen heals meer).
   * Het duurste vakje dat lukt (ultimate, Move 2, Move 1, Attack), bij een teamgenoot die daar nog zijn eigen move heeft.
   */
  train(b, wallet) {
    const reserve = Math.round(ITEMS.superRing.cost * 1.5);
    for (let n = 0; n < 12; n++) {
      const opts = b.party.flatMap(f => trainSlots(f).flatMap(s => s.now === s.orig ? s.options.slice(1).map(id => ({ f, s, id, st: trainState(f, s, id, wallet) })) : []));
      const usable = opts.filter(o => o.st === 'ticket' || (o.st === 'buy' && wallet.rings - trainPrice(o.s.i) >= reserve));
      if (!usable.length) return;
      usable.sort((a, z) => Number(z.st === 'ticket') - Number(a.st === 'ticket') || z.s.i - a.s.i);
      const best = usable.filter(o => o.st === usable[0].st && o.s.i === usable[0].s.i);
      const o = best[Math.floor(b.rng() * best.length)];
      train(o.f, o.s, o.id, wallet);
    }
  },
  item(b) {
    const p = b.player;
    const heals = ['chiliDog', 'hyperRing', 'superRing', 'healthRing'].filter(id => (b.bag[id] ?? 0) > 0);
    if ((b.bag.revive ?? 0) > 0 && hard(b)) {
      const down = b.party.find(f => f.fainted);
      if (down) return { id: 'revive', target: down };
    }
    // (Egg Saucer: deze beurt ontploft hij, dus zorg dat je fighter dat overleeft)
    if (b.enemy.rule?.armed && !Battle.opts.handBlind && b.enemy.stun <= 0) {
      const blast = Math.ceil(p.maxHp * HAND.blast);
      return p.hp <= blast ? heals.map(id => ({ id, target: p })).reverse().find(x => healsTo(ITEMS[x.id], p) * p.maxHp > blast) : undefined;
    }
    // (tegen Hammer Down helpt genezen niet: die klap is een KO, hoeveel HP je ook hebt)
    if (heals.length && b.enemy.rule?.id !== 'hammerDown' && hpFrac(p) < 0.35 && foeDamage(b, p) >= p.hp * 0.6) return { id: heals[0], target: p };
    return undefined;
  },

  action(b): Action {
    const p = b.player, e = b.enemy;
    const usable = p.moves.map(id => MOVES[id]).filter(m => p.canUse(m));
    const dmg = new Map(usable.map(m => [m, expDamage(p, e, m, b)]));
    const now = Math.max(1, ...usable.filter(m => m.id !== p.ultId).map(m => dmg.get(m)!));
    // (Egg Cube: elke beurt een andere kant, dus voor alles wat pas later telt gewoon een klap op een gemiddelde kant)
    const best = e.rule?.id === 'rollDice' ? now / ruleTaken(e) : now;
    const turnsLeft = Math.max(1, e.hp / (isHigh(e) ? Math.max(1, grounded(e, () => Math.max(...p.moves.map(id => MOVES[id]).filter(m => m.id !== p.ultId && p.costOf(m) <= p.boost).map(m => expDamage(p, e, m, b)), 1))) : best));
    // (Music Plant: heeft hij een Wrong Note, dan doet hij deze ronde niks)
    const out = e.stun > 0 || b.offBeat.has(e), foeHit = b.offBeat.has(e) ? 0 : foeDamage(b, p);
    const slam = e.rule?.id === 'hammerDown', ball = e.rule?.id === 'momentum' ? e.rule : undefined;
    // (de eerste drie machines met een regel komen na jouw move, behalve de Egg Ball bij zijn laatste schild; bij de andere telt SPD gewoon)
    const foeFirst = e.rule && ['hammerDown', 'knockOff', 'momentum'].includes(e.rule.id) ? !!ball && onLastShield(e) : e.rule?.phase === 'climb' || e.rule?.phase === 'high' || e.rule?.id === 'returnFire' || e.rule?.id === 'bigHand' ? false : e.spd > p.spd;
    // Aero Egg: hangt hij boven, dan haalt elke move die daar bij komt hem neer; stijgt hij deze beurt op, dan moet er straks iemand staan die dat kan
    const aero = e.rule?.id === 'bombingRun' && !Battle.opts.aeroBlind ? e.rule : undefined, high = isHigh(e), climbs = !!aero && !out && climbIn(aero, onLastShield(e)) === 0;
    const bombs = aero && (high || climbs) ? bombCost(b) : 0;
    const readyAfter = (m: MoveDef) => canDrop(b, p, Math.min(MAX_BOOST, Math.max(0, p.boost - p.costOf(m)) + p.gainOf(m)), m.id);
    const ult = p.ultId ? MOVES[p.ultId] : undefined;
    const canUlt = !!ult && p.level >= ULTIMATE_LEVEL && p.canUse(ult);
    // Egg Bomber Tank: hoe harder de klap, hoe groter de bom die de beurt erna terugkomt, behalve als hij er dan niet meer is (jij gaat altijd eerst).
    // `comeback` = wat die bom je team méér kost dan de kleinste
    const tank = e.rule?.id === 'returnFire' && !Battle.opts.tankBlind ? e.rule : undefined, shield = Math.round(e.maxHp / Math.max(1, e.segments));
    const blocks = !!tank && p.moves.some(id => MOVES[id].guard && MOVES[id].guardKind !== 'spike' && p.canUse(MOVES[id]));
    const comeback = (m: MoveDef) => {
      if (!tank) return 0;
      return outcomes(b, p, m).reduce((n, [chance, d]) => {
        const left = e.hp - d;
        if (chance <= 0 || left <= 0) return n;
        const lastThen = onLastShield(e) || left <= shield, fires = left > shield ? 1 : Math.min(1, Math.max(0, left / best - 0.8) * 2);
        const size = bombSize(d, shield, lastThen), low: BombSize = lastThen ? 'big' : 'small';
        // (kan hij hem straks blokken, dan valt het mee; een reusachtige raakt de bank dan nog wel)
        return n + chance * fires * (tankCost(b, size, p) - tankCost(b, low, p)) * (blocks ? 0.5 : 1);
      }, 0) * (Battle.opts.tankCare ?? 3);
    };
    // Egg Saucer: wat er te redden valt (de helden in zijn vuist), zie handPlay
    const hand = e.rule?.id === 'bigHand' && !Battle.opts.handBlind && !out ? e.rule : undefined;
    // Egg Totem: elk punt Boost zet een schijf aan. De laatste kost de klap zelf (en die kan je KO slaan), de andere brengen hem dichterbij
    const totem = e.rule?.id === 'feedback' && !out ? e.rule : undefined, zap = totem ? Math.ceil(p.maxHp * FEEDBACK.hit) : 0;
    const trips = (m: MoveDef) => p.paysFor(m) > 0 && strikeNext(totem, onLastShield(e), p.paysFor(m));
    const zapHit = zap * (1 - dodgeChance(p, e)), deadly = (m: MoveDef) => trips(m) && p.hp <= zap && zapHit > 0;
    const spark = (m: MoveDef) => (!totem ? 0 : trips(m) ? zapHit * 0.7 + (deadly(m) ? best * 3 : 0) : zapHit * 0.2 * p.paysFor(m) * Math.min(1, turnsLeft - 1));

    // Egg Cube: op zijn stekels kost elke klap een vast deel van je HP (een counter niet, en een super form voelt er niks van)
    const dice = e.rule?.id === 'rollDice' ? e.rule : undefined, prick = onSpikes(e) && !p.form ? Math.ceil(p.maxHp * DICE.spikes) : 0;
    const pricked = (m: MoveDef) => (!prick || m.guard || (m.power <= 0 && !m.scaling && !m.boostAll) ? 0 : Math.min(p.hp - 1, prick * (m.multiHit ? meanHits(m) : 1 + (m.extraHit ?? 0))));
    // (slaat zijn aanval je daarna KO, dan was het een dure klap)
    const spiked = (m: MoveDef) => { const n = pricked(m); return n * 1.2 + (n > 0 && foeHit > 0 && p.hp - n <= foeHit && p.hp > foeHit ? best * 0.8 : 0); };

    // 1. Cream's Chao Blessing: iemand KO of het team flink geraakt. Guardian Chao zet niemand overeind: die telt alleen wie nog staat,
    //    en gaat ook aan als de volgende klap haar KO slaat
    if (canUlt && ult!.teamHeal) {
      const teamHp = b.party.reduce((n, f) => n + hpFrac(f), 0) / b.party.length;
      const big = b.isBoss || !!b.rival, up = b.party.filter(f => !f.fainted), liveHp = up.reduce((n, f) => n + hpFrac(f), 0) / up.length;
      if (ult!.revive ? b.party.some(f => f.fainted) || teamHp < 0.55 : !b.buffs.guardTurns && (liveHp < (big ? 0.9 : 0.75) || (foeHit >= p.hp && hpFrac(p) < 0.75))) return { kind: 'move', move: ult! };
    }
    // Twinkle Snow: bevriest hij aan het eind van deze beurt, dan wisselen met iemand die dan nog wel warm is. Ook in de beurt waarin je wint loopt
    // de teller, behalve bij de boss: die sla je eerst neer als dat kan
    const colder = 1 + (out ? 0 : chillOf(e.rule)), freezes = b.coldNext(p) && p.cold <= colder;
    const warmMate = () => b.party.filter(f => f !== p && f !== b.partner && !f.fainted && !f.held && (!b.getsCold(f) || f.cold > colder)).sort((a, c) => matchup(b, c) - matchup(b, a))[0];
    if (freezes && !b.isBoss) { const to = warmMate(); if (to) return { kind: 'switch', to }; }
    // (Egg Chaser) in een blok ijs doet hij toch niks: iemand anders erin, op de bank smelt het ook
    if (p.iced > 0) {
      const to = warmMate();
      return to && (hpFrac(to) > 0.3 || foeHit >= p.hp) ? { kind: 'switch', to } : { kind: 'move', move: usable[0] ?? MOVES.spinAttack };
    }
    // 2. kan ik hem nu zeker KO slaan? Dan de goedkoopste move die dat doet (eerst slaan als hij sneller is)
    const kos = usable.filter(m => !m.heal && !m.teamHeal && !m.windup && minDamage(p, e, m, b) >= e.hp)
      .filter(m => !(m.recoil && p.hp <= Math.ceil(p.maxHp * m.recoil)));
    if (kos.length) {
      const needFirst = foeFirst && foeHit >= p.hp;
      // (met een lage ACC, in de Blizzard: liever de ultimate die altijd raakt)
      const safe = p.stage('acc') < 0 ? kos.filter(m => hitChance(p, m) >= 75) : kos, all = safe.length ? safe : kos;
      const ok = needFirst ? all.filter(m => m.priority > 0) : all;
      const list = ok.length ? ok : all;
      const eff = (m: MoveDef) => (m.refundOnKo && !hard(b) ? 0 : p.costOf(m));
      list.sort((a, c) => eff(a) - eff(c) || c.priority - a.priority);
      return { kind: 'move', move: list[0] };
    }
    // (Egg Chaser: een klap die je blokt maakt je niet kouder)
    if (freezes && b.isBoss) {
      const block = p.cold > 1 ? usable.find(m => m.guard && m.guardKind !== 'spike') : undefined, to = block ? undefined : warmMate();
      if (block) return { kind: 'move', move: block };
      if (to) return { kind: 'switch', to };
    }
    // 3. bijna KO en een gezonde teamgenoot: wisselen (KO blijft tot de zone-boss)
    const mates = b.party.filter(f => f !== p && !f.fainted && !f.held);
    if (hand) { const a = handPlay(b, usable, mates, foeHit); if (a) return a; }
    // Hammer Down: in de laatste oplaadbeurt (dan doet hij niks) iemand erin die de klap kan blokken
    const guards = (f: Fighter) => f.moves.some(id => MOVES[id].guard && MOVES[id].guardKind !== 'spike' && f.canUse(MOVES[id]));
    if (slam && turnsToSlam(e, onLastShield(e)) === 1 && !guards(p)) {
      const g = mates.find(guards);
      if (g) return { kind: 'switch', to: g };
    }
    // (Egg Cube op zijn stekels: ook als je klap jezelf zo laag brengt dat zijn aanval je neerslaat)
    if (!slam && mates.length && ((hpFrac(p) < 0.25 && foeHit >= p.hp) || (prick && hpFrac(p) < 0.5 && foeHit > 0 && foeHit >= p.hp - prick && !usable.some(m => m.guard)))) {
      const to = mates.sort((a, c) => matchup(b, c) - matchup(b, a))[0];
      if (hpFrac(to) > 0.5) return { kind: 'switch', to };
    }
    // Egg Bomber Tank: er zit een grote bom in, en een teamgenoot kan die veel beter hebben (type, DEF, ontwijken) of hem blokken
    if (tank && !out && loadedBomb(tank) === 'big' && mates.length && !usable.some(m => m.guard && m.guardKind !== 'spike')) {
      const loss = (f: Fighter) => Math.min(f.hp, foeDamage(b, f)), to = mates.filter(f => hpFrac(f) > 0.3).sort((a, c) => loss(a) - loss(c))[0];
      if (to && loss(p) - loss(to) > now * 0.7) return { kind: 'switch', to };
    }
    // Aero Egg: hij stijgt nu op, en wie er staat komt daar straks niet bij: iemand erin die dat wel kan (dat kost deze beurt geen schade)
    if (climbs && !usable.some(readyAfter)) {
      const to = mates.filter(f => hpFrac(f) > 0.2 && canDrop(b, f, f.boost)).sort((a, c) => matchup(b, c) - matchup(b, a))[0];
      if (to && bombs + expDamage(to, e, MOVES[to.moves[1]] ?? MOVES.spinAttack) > now) return { kind: 'switch', to };
    }
    // Last Stand: de klok loopt, dus gewoon zoveel mogelijk schade
    if (e.rule?.id === 'lastStand' && !Battle.opts.standBlind) { const a = standPlay(b, foeHit); if (a) return a; }
    // 4. Chao Cheer: Cream zelf, of een teamgenoot die het hard nodig heeft
    const cheer = usable.find(m => m.heal && m.ally);
    if (cheer) {
      if (hpFrac(p) < 0.4) return { kind: 'move', move: cheer, ally: p };
      const low = mates.filter(f => hpFrac(f) < 0.35).sort((a, c) => hpFrac(a) - hpFrac(c))[0];
      if (low && foeHit < p.hp * 0.5) return { kind: 'move', move: cheer, ally: low };
    }
    // 5. ultimate in een zwaar gevecht, of als het gevecht nog lang duurt
    // Super Sonic: in een zwaar gevecht meteen, en ook als het gevecht nog even duurt
    if (canUlt && ult!.form && (hard(b) || turnsLeft > 2.5)) return { kind: 'move', move: ult! };
    // (Aero Egg: komt hij er zonder ultimate niet bij en stijgt hij nu op, bewaar hem dan een beurt)
    const saveUlt = (climbs && canUlt && !ult!.teamHeal && !ult!.form && !ult!.windup && !readyAfter(ult!)) || ((Battle.opts.saveUp ?? 2) > 1 && saveUp(b));
    if (canUlt && !ult!.teamHeal && !saveUlt) {
      // All In: alleen als hij er (bijna) zeker aan gaat, of als ze toch al op omvallen staat
      const safe = ult!.allIn ? dmg.get(ult!)! >= e.hp * 0.95 || p.hp <= foeHit : !ult!.recoil || p.hp > Math.ceil(p.maxHp * ult!.recoil) + foeHit;
      // Super Barrage (alle Boost): pas met een (bijna) volle meter
      const full = !ult!.boostAll || p.boost >= MAX_BOOST - 1;
      // (Egg Cube: niet op zijn schild, en op zijn stekels alleen een ultimate die maar één keer raakt)
      const dud = dice?.phase === 'shield' || (prick > 0 && !!ult!.multiHit);
      if (safe && full && !dud && !deadly(ult!) && (hard(b) || turnsLeft > 2.5) && (p.isFree(ult!) || dmg.get(ult!)! - comeback(ult!) > now * (ult!.windup ? 2.2 : 1.4) || ult!.stun || (ult!.shock && e.shocked <= 0 && turnsLeft > 2.5) || (ult!.thunder && e.hp >= e.maxHp * 0.5 && hard(b)))) return { kind: 'move', move: ult! };
    }
    // 6. de rest: schade + wat de move later oplevert - wat de Boost waard is
    // (altijd de gewone Attack als maat, ook met een andere Attack: anders spaart hij te veel met een sterke)
    // (een boss die oplaadt neemt de helft: bewaar je Boost dan voor de beurt van de klap)
    const spin = grounded(e, () => expDamage(p, e, MOVES.spinAttack, b)) / ruleTaken(e);
    // (de Egg Cube: op zijn schild of zijn stekels bewaar je je Boost liever voor de kant van Eggman)
    // (Hyper Eggrobo: is de laatste vuist bijna stuk, spaar dan voor de 3 beurten met Eggman)
    const boostValue = spin * (hard(b) ? 0.35 : 0.7) * ((slam && ruleTaken(e) < 1) || (dice && dice.phase !== 'open') ? 1.5 : saveUp(b) ? Battle.opts.saveUp ?? 2 : 1);
    const later = Math.min(4, turnsLeft - 1);
    const score = (m: MoveDef) => {
      if (m.teamHeal || (m.heal && m.ally)) return -1e9;
      if (m.id === p.ultId) return -1e9;
      let v = dmg.get(m)!;
      // Aero Egg: neerhalen scheelt alle bommen; en stijgt hij nu op, bewaar dan een move die er straks bij komt (verdoven houdt hem een beurt beneden)
      if (high && dmg.get(m)! > 0) v += bombs;
      if (climbs) v += readyAfter(m) ? bombs * 0.8 : m.stun ? bombs * 0.4 : 0;
      // Guard: de klap van de vijand valt weg en de counter is sterker
      if (m.guard) {
        const c = expDamage(p, e, MOVES.counterPunch), pal = mates.length ? mates.reduce((n, f) => n + expDamage(f, e, MOVES[f.moves[1]] ?? MOVES.spinAttack), 0) / mates.length : 0;
        v = out ? 0 : m.guardKind === 'spike' ? foeHit * (1 - SPIKE_TAKEN) + expDamage(p, e, MOVES.spikeCounter) - c
          : m.guardKind === 'catch' ? foeHit + expDamage(p, e, MOVES.noUseThrow)
          : m.guardKind === 'tag' && mates.length ? foeHit + pal + expDamage(p, e, MOVES.guardCounter) - c : m.guardKind === 'team' ? foeHit * 1.7 : foeHit + expDamage(p, e, MOVES.guardCounter) - c;
        // (Guard zet zelf de laatste schijf aan en vangt dan die klap op, dus niet meer de schijf die hij daarna gooit)
        if (trips(m)) v += zapHit - foeHit;
        else v -= spark(m);
      } else v -= spark(m) + spiked(m);
      // Egg Bomber Tank: wat er volgende beurt terugkomt; en verdoof je hem nu, dan gaat zijn bom in zijn eigen kanon af
      v -= comeback(m);
      if (tank && !out && m.stun) v += (m.stunChance ?? 1) * shield * RETURN.backfire[loadedBomb(tank) ?? 'small'];
      if (m.soothe && !e.soothed) v += foeHit * 0.5;
      if (m.nurse) v += Math.min(...b.party.filter(f => !f.fainted).map(hpFrac)) < 0.95 ? p.maxHp * m.nurse * 0.6 : 0;
      if (m.sapChance) v += best * 0.08 * later;
      // Egg Ball: gaat er een stat omlaag vóór zijn rol, dan doet die de helft (zonder de bonus van zijn snelheid)
      if (ball && !ball.slow && !out && (!foeFirst || m.priority > 0)) v += lowers(b, p, m) * foeHit * (1 - ROLL.slowed / ruleDeals(e, p));
      if (m.selfStages?.atk && p.stage('atk') < 4) v += best * 0.25 * (p.def.passive?.id === 'flinch' ? 2 : 1) * later;
      if (m.selfStages?.spd && p.def.id === 'sonic' && p.spd < e.spd * 4) v += best * 0.15 * later;
      if (m.selfStages?.def) v -= foeHit * 0.2 * later;
      // Ice Paradise: wat zijn eigen stats doen, doen die van de ander ook
      if (b.fieldEffect?.kind === 'mirror' && !b.relics.includes('sunglasses')) {
        const foeAvg = foeDamage(b, p, true);
        if ((m.selfStages?.atk ?? 0) > 0) v -= foeAvg * 0.35 * later;
        if ((m.selfStages?.def ?? 0) > 0) v -= best * 0.25 * later;
        if ((m.selfStages?.spd ?? 0) > 0) v -= best * 0.1 * later;
      }
      if (m.stun && !out) v += foeHit * 2;
      // Mirage Dash: de volgende klap mist; Homing Mark: de volgende van een teamgenoot doet meer; Sonic Wind: zijn verhogingen weg
      if (m.evade && p.evade === 0) v += foeHit;
      if (m.mark && !e.markedBy) v += best * (b.duo ? 0.4 : 0.25) * Math.min(1, later);
      // Amy: Lucky Card is gemiddeld een halve Boost en wat HP/ATK, Cheer Hammer geeft ATK door, Team Twirl geneest iedereen, Hammer Storm krijgt Boost terug
      if (m.luckyCard) v += boostValue * 0.6 + best * 0.1;
      if (m.cheer && mates.length) v += best * 0.12 * later;
      if (m.teamTwirl) v += b.party.reduce((n, f) => n + (f.fainted ? 0 : Math.min(f.maxHp - f.hp, f.maxHp * m.teamTwirl!)), 0) * 0.4;
      // Silver: een brokstuk is later schade waard (Psycho Smash) en vangt een deel van een klap op; wie gooit is zijn puin kwijt
      if (usesDebris(p)) {
        const piece = Math.min(1, later) * (spin * ((MOVES.psychoSmash.perDebris ?? 0) / MOVES.spinAttack.power) * PIECE + foeHit * (1 - DEBRIS_TAKEN) * 0.4);
        const now = p.debris - (m.throwDebris || m.storm ? Math.min(p.debris, m.throwMax ?? MAX_DEBRIS) : 0), after = m.fillDebris ? MAX_DEBRIS : m.guard || m.storm ? now : Math.min(MAX_DEBRIS, now + 1 + (m.lift ?? 0));
        v += (after - p.debris) * piece;
        if (m.fillDebris) v += foeHit * (1 - DEBRIS_TAKEN) * 0.6;
        // Debris Storm: drie keer aan het eind van de beurt (wat er nog van komt als hij eerder neergaat telt niet)
        if (m.storm) v += e.storm > 0 ? -best : expDamage(p, e, { ...MOVES.stormHit, power: m.storm.power + m.storm.per * p.debris }, b) * Math.min(m.storm.turns, Math.max(0.5, turnsLeft));
      }
      if (m.critRefund) v += m.critRefund * boostValue * (m.alwaysCrit ? 1 : critChance(p));
      // Magic Hand: zijn verhogingen weg en voor ons; Spare Battery: ook Boost voor de bank
      if (m.stealRaises) v += best * 0.45 * Object.values(e.stages).reduce((n, x) => n + Math.max(0, x), 0);
      if (m.benchBoost && b.party.some(f => f !== p && !f.fainted && f.boost < MAX_BOOST)) v += m.benchBoost * boostValue * 0.7;
      if (m.blowRaises) v += best * 0.3 * Object.values(e.stages).reduce((n, x) => n + Math.max(0, x), 0);
      if (m.targetStages?.atk) v += foeHit * 0.2 * later;
      // Chaos Boost: Boost erbij; met Super Barrage is elke Boost 25 power (crit) waard
      if (m.boostRange) {
        const gain = Math.min((m.boostRange[0] + m.boostRange[1]) / 2, MAX_BOOST - p.boost);
        const per = ult?.boostAll && p.level >= ULTIMATE_LEVEL ? spin * 0.9 : boostValue;
        v += gain * per;
        if (m.teamBoost) v += b.party.reduce((n, f) => n + (f === p || f.fainted ? 0 : Math.min(m.teamBoost!, MAX_BOOST - f.boost)), 0) * boostValue * 0.6;
        if (m.focus && !p.focused) v += best * 0.45;
      }
      if (m.selfHeal) v += Math.min(p.maxHp - p.hp, p.maxHp * m.selfHeal) * 0.5;
      if (m.priority > 0 && foeFirst && foeHit >= p.hp) v += best;
      v -= p.costOf(m) * boostValue;
      // Boost boven de volle meter is niks waard
      v += Math.max(0, Math.min(p.gainOf(m), MAX_BOOST - p.boost + p.costOf(m))) * boostValue;
      return v;
    };
    const choice = usable.filter(m => score(m) > -1e8).sort((a, c) => score(c) - score(a))[0] ?? MOVES.spinAttack;
    return { kind: 'move', move: choice };
  },

  // Hyper Eggrobo: met welke vuist begin je? Die waarbij je tot ze allebei stuk zijn de minste schade krijgt (achter je +50%, de laatste +30%)
  face(b, fists) {
    const p = b.player, cost = (one: Fighter, two: Fighter) => {
      const h1 = fistHit(one, p), h2 = fistHit(two, p);
      return fistTurns(b, p, one) * (h1 + h2 * FISTS.behind) + fistTurns(b, p, two) * h2 * FISTS.alone;
    };
    return cost(fists[0], fists[1]) <= cost(fists[1], fists[0]) ? fists[0] : fists[1];
  },

  // duo: de vijand die hij zeker KO slaat, anders die met type-voordeel en de minste HP
  target(b, hero, foes) {
    const best = (f: Fighter) => Math.max(...hero.moves.map(id => MOVES[id]).filter(m => hero.canUse(m)).map(m => expDamage(hero, f, m, b)));
    // Egg Hammer Tank II: eerst de hamer eraf, tenzij deze held de tank nu al KO slaat
    const ham = foes.find(f => f.def.part), tank = foes.find(f => f.rule);
    if (ham) return tank && best(tank) >= tank.hp ? tank : ham;
    const ko = foes.filter(f => best(f) >= f.hp);
    if (ko.length) return ko.sort((x, y) => y.hp - x.hp)[0];
    return [...foes].sort((x, y) => (typeMultiplier(hero.type, y.type) - typeMultiplier(hero.type, x.type)) || (hpFrac(x) - hpFrac(y)))[0];
  },

  // duo: team-move zodra de meter vol is (support alleen als het team geraakt is, of er niets anders te doen is)
  teamMove(b, tm, heroes, foes) {
    if (tm.kind === 'support' && heroes.every(h => hpFrac(h) > 0.7) && foes.some(f => hpFrac(f) > 0.3)) return undefined;
    if (tm.both) return foes[0];
    return [...foes].sort((x, y) => y.hp - x.hp)[0];   // finisher: op de taaiste
  },

  next(b, alive) {
    return alive.sort((a, c) => matchup(b, c) - matchup(b, a))[0];
  },

  // relics: zeldzaamheid telt, en een set afmaken (3 of 5 van hetzelfde type) telt zwaar
  relic(b, options, eggman) {
    if (eggman) {
      // Eggman-relics: van goed naar slecht, gemeten met --exp egg=<id> (27 dec 2026). Wie er niet in staat komt achteraan
      // (tot die dag stonden de Mimic Chip en de Egg Anchor er niet in, en dan pakte hij die juist altijd als eerste: alle cijfers van hele runs
      // tussen 13 en 27 dec waren daardoor veel te somber).
      const order = ['phantomRuby', 'badnikBattery', 'eggMobileCore', 'eggEngine', 'mimicChip', 'emeraldReplica', 'deathEggBlueprint', 'eggAnchor'];
      const rank = (id: string) => { const n = order.indexOf(id); return n < 0 ? order.length : n; };
      return options.map((r, i) => [rank(r.id), i]).sort((x, y) => x[0] - y[0])[0][1];
    }
    const tier = { common: 1, uncommon: 2, rare: 3, eggman: 0, starter: 2, gizoid: 1 } as const;
    const score = (r: RelicDef) => {
      let sc = tier[r.tier];
      if (r.type === 'speed' || r.type === 'fly' || r.type === 'power') {
        const have = b.relics.filter(id => RELICS[id]?.type === r.type).length;
        if (have === 2 || have === 4) sc += 3;
        else sc += have * 0.5;
      }
      return sc;
    };
    return options.map((r, i) => [score(r), i]).sort((x, y) => y[0] - x[0])[0][1];
  },

  preWave(b) {
    const alive = b.party.filter(f => !f.fainted);
    const score = (f: Fighter) => matchup(b, f) + (f === b.player ? 0.15 : 0);
    return alive.sort((a, c) => score(c) - score(a))[0];
  },

  reward(b, choices: RewardDef[]) {
    const hurtest = b.party.filter(f => !f.fainted).sort((a, c) => hpFrac(a) - hpFrac(c))[0];
    const low = hurtest ? hpFrac(hurtest) : 1;
    const lowestLevel = [...b.party].sort((a, c) => a.level - c.level)[0];
    const teamHp = b.party.reduce((n, f) => n + hpFrac(f), 0) / b.party.length;
    const val = (r: RewardDef): number => {
      switch (r.id) {
        case 'heal50': return low < 0.5 ? 9.5 : low < 0.8 ? 5 : 1;
        case 'heal20': return low < 0.4 ? 8 : low < 0.7 ? 4 : 1;
        case 'echo': return 12;
        case 'fusion': return 11;
        case 'shard': return 9;
        case 'shareUp': case 'critLens': case 'impact': return 8;
        case 'level': return 7;
        case 'goldTicket': return 8;
        case 'trainTicket': return 6;
        case 'chaosDrive': return 6.5;
        case 'polish': return 6;
        case 'core_atk': return isBossWave(b.wave + 1) ? 6 : 5;
        case 'core_spd': case 'core_def': return 4.5;
        case 'boostRing': return b.player.boost <= 3 ? 4.5 : 2.5;
        case 'weather': return 4;
        case 'rings': return 3.5;
        case 'signal': return teamHp > 0.7 ? 3 : 1;
        case 'alarm': return teamHp > 0.8 ? 3 : 0;
        case 'eggman': return teamHp > 0.85 ? 2.5 : 0;
        default: return 1;
      }
    };
    let bestI = 0;
    choices.forEach((r, i) => { if (val(r) > val(choices[bestI])) bestI = i; });
    const r = choices[bestI];
    let target: Fighter | undefined;
    if (r.target === 'pick') {
      const ok = b.party.filter(f => r.canTarget?.(f) ?? true);
      if (r.id === 'level') target = lowestLevel;
      else if (['chaosDrive', 'polish', 'boostRing', 'fusion'].includes(r.id)) target = ok.includes(b.player) ? b.player : ok[0];
      else target = ok.sort((a, c) => hpFrac(a) - hpFrac(c))[0];
      target ??= b.party[0];
    }
    // (Move Polish en Chaos Fusion: de move met de meeste power)
    const move = target && r.moves ? [...r.moves(target)].sort((x, y) => MOVES[y].power - MOVES[x].power)[0] : undefined;
    return { i: bestI, target, move };
  },

  shop(b, stock: ItemDef[]) {
    const out: Array<{ item: ItemDef; target?: Fighter }> = [];
    let rings = b.rings;
    const heals = stock.filter(i => !i.revive && !i.cure).sort((a, c) => a.price! - c.price!);
    const revive = stock.find(i => i.revive);
    // KO's terughalen als je het kunt betalen (anders wacht je op de zone-boss)
    for (const f of b.party.filter(f => f.fainted)) {
      if (revive && rings >= revive.price! * 1.2) { out.push({ item: revive, target: f }); rings -= revive.price!; }
    }
    // wie onder de helft zit: het goedkoopste item dat hem weer boven 70% brengt
    for (const f of b.party.filter(f => !f.fainted && hpFrac(f) < 0.5).sort((a, c) => hpFrac(a) - hpFrac(c))) {
      // (het goedkoopste wat hem boven 70% brengt; kan dat niet in één keer, dan een paar kleine)
      let hp = f.hp;
      for (let n = 0; n < 4 && hp < f.maxHp * 0.7; n++) {
        const it = heals.find(i => i.price! <= rings && healsTo(i, f, hp) >= 0.7) ?? [...heals].reverse().find(i => i.price! <= rings);
        if (!it) break;
        out.push({ item: it, target: f }); rings -= it.price!; hp = healsTo(it, f, hp) * f.maxHp;
      }
    }
    // een reserve in de tas als er geld over is
    const bagged = Object.values(b.bag).reduce((n, v) => n + v, 0);
    if (bagged === 0 && heals.length) {
      const it = [...heals].reverse().find(i => i.price! * 2.5 <= rings);
      if (it) out.push({ item: it });
    }
    return out;
  },

  recruit() { return -1; },
};

/** Tot hoeveel % HP brengt dit item hem? */
function healsTo(i: ItemDef, f: Fighter, hp = f.hp) {
  const [flat, pct] = i.heals ?? [0, 0];
  return Math.min(1, (hp + Math.max(flat, f.maxHp * pct)) / f.maxHp);
}

