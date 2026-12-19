// ---------------------------------------------------------------------------
// Een "redelijk goede speler" voor de simulatie. Geen perfecte AI: hij kijkt één beurt vooruit,
// weegt schade tegen Boost-kosten af, wisselt op type-voordeel en healt op tijd.
// Een echte speler kan beter (of slechter); kijk dus vooral naar VERSCHILLEN tussen characters en
// naar wat er verandert als je een getal aanpast, niet naar de precieze waves.
// ---------------------------------------------------------------------------
import { Fighter, isGuardian, DEBRIS_TAKEN, MAX_DEBRIS, usesDebris, MAX_BOOST, MOVES, MoveDef, ULTIMATE_LEVEL, calcHit, critChance, critMult, luckyExtraChance, dodgeChance, meanHits, shieldCap, SPIKE_TAKEN, typeMultiplier } from '../src/data/fighters';
import { isBossWave } from '../src/data/zones';
import type { RewardDef } from '../src/data/rewards';
import { ITEMS, type ItemDef } from '../src/data/items';
import { train, trainPrice, trainSlots, trainState } from '../src/data/training';
import { RELICS, type RelicDef } from '../src/data/relics';
import { Battle, type Action, type Policy } from './engine';

/** rng-reeks voor calcHit: nooit missen, geen crit, gemiddelde roll */
function fixedRng() {
  const seq = [0, 0.999, 0.5];
  let i = 0;
  return () => seq[i++ % 3];
}

/** Verwachte schade van een move (gemiste kans en crits meegerekend), na boss-schilden. */
export function expDamage(att: Fighter, tgt: Fighter, m: MoveDef, b?: Battle): number {
  if (m.power === 0 && !m.scaling) return 0;
  const mult = b && att === b.player && b.buffs.blessTurns > 0 ? 1.5 : 1;
  const hit = calcHit(att, tgt, m, fixedRng(), 0, mult);
  const crit = m.alwaysCrit ? 1 : critChance(att);
  const acc = (m.cost ?? 0) >= MAX_BOOST ? 1 : Math.min(1, m.accuracy / 100);
  // Homing Attack: kans op een tweede klap
  const extra = 1 + (m.extraHit ?? 0) * (Battle.opts.extraMult ?? 1) + (m.extraHit ? 0 : luckyExtraChance(att, m));
  const cm = critMult(att);
  // Knuckle Punch: gemiddeld 3,1 klappen (en elke klap is +1 ATK voor de volgende)
  const hits = m.multiHit ? meanHits(m) * (isGuardian(att) && att.stage('atk') < 6 ? 1.25 : 1) : 1;
  const raw = hit.damage * (m.alwaysCrit ? cm : 1 + (cm - 1) * crit) * acc * extra * hits;
  return shieldCap(tgt, Math.floor(raw)).damage;
}
/** Schade zonder crit en met de laagste roll: haalt hij het zeker? */
function minDamage(att: Fighter, tgt: Fighter, m: MoveDef, b: Battle): number {
  if (m.power === 0 && !m.scaling) return 0;
  const seq = [0, 0.999, 0];
  let i = 0;
  const mult = att === b.player && b.buffs.blessTurns > 0 ? 1.5 : 1;
  const hit = calcHit(att, tgt, m, () => seq[i++ % 3], 0, mult);
  const dmg = hit.damage * (m.alwaysCrit ? critMult(att) : 1);
  return shieldCap(tgt, Math.floor(dmg)).damage;
}

/** Silver: hoeveel van de latere schade een brokstuk nu al waard is (0,35 tot 0,8 maakt weinig uit) */
const PIECE = 0.35;
const hpFrac = (f: Fighter) => Math.max(0, f.hp) / f.maxHp;
const hard = (b: Battle) => b.isBoss || b.elite || b.rival;

/** Gemiddelde schade die de vijand per beurt op `f` doet. */
function foeDamage(b: Battle, f: Fighter) {
  const moves = b.enemy.def.moves.map(m => MOVES[m]).filter(m => m.power > 0);
  if (!moves.length) return 0;
  return (moves.reduce((n, m) => n + expDamage(b.enemy, f, m), 0) / moves.length) * (1 - dodgeChance(f, b.enemy));
}

/** Hoe goed past `f` tegen deze vijand (hoger = beter). */
function matchup(b: Battle, f: Fighter) {
  if (f.fainted) return -99;
  const off = typeMultiplier(f.type, b.enemy.type);
  const def = typeMultiplier(b.enemy.type, f.type);
  // (Silver raapt in een paar klappen puin op: reken met minstens 3 stuks, anders blijft hij altijd op de bank)
  const had = f.debris;
  if (usesDebris(f)) f.debris = Math.max(3, had);
  const best = Math.max(...f.moves.map(id => expDamage(f, b.enemy, MOVES[id])));
  f.debris = had;
  const ttk = b.enemy.hp / Math.max(1, best);             // beurten om te winnen
  const ttd = f.hp / Math.max(1, foeDamage(b, f));        // beurten tot KO
  return Math.min(3, ttd / Math.max(1, ttk)) + hpFrac(f) * 0.5 + (off - 1) * 0.3 - (def - 1) * 0.3;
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
    if (heals.length && hpFrac(p) < 0.35 && foeDamage(b, p) >= p.hp * 0.6) return { id: heals[0], target: p };
    return undefined;
  },

  action(b): Action {
    const p = b.player, e = b.enemy;
    const usable = p.moves.map(id => MOVES[id]).filter(m => p.canUse(m));
    const dmg = new Map(usable.map(m => [m, expDamage(p, e, m, b)]));
    const best = Math.max(1, ...usable.filter(m => m.id !== p.ultId).map(m => dmg.get(m)!));
    const turnsLeft = Math.max(1, e.hp / best);
    const foeHit = foeDamage(b, p);
    const foeFirst = e.spd > p.spd;
    const ult = p.ultId ? MOVES[p.ultId] : undefined;
    const canUlt = !!ult && p.level >= ULTIMATE_LEVEL && p.canUse(ult);

    // 1. Cream's Chao Blessing: iemand KO of het team flink geraakt. Guardian Chao zet niemand overeind: die telt alleen wie nog staat,
    //    en gaat ook aan als de volgende klap haar KO slaat
    if (canUlt && ult!.teamHeal) {
      const teamHp = b.party.reduce((n, f) => n + hpFrac(f), 0) / b.party.length;
      const big = b.isBoss || !!b.rival, up = b.party.filter(f => !f.fainted), liveHp = up.reduce((n, f) => n + hpFrac(f), 0) / up.length;
      if (ult!.revive ? b.party.some(f => f.fainted) || teamHp < 0.55 : !b.buffs.guardTurns && (liveHp < (big ? 0.9 : 0.75) || (foeHit >= p.hp && hpFrac(p) < 0.75))) return { kind: 'move', move: ult! };
    }
    // 2. kan ik hem nu zeker KO slaan? Dan de goedkoopste move die dat doet (eerst slaan als hij sneller is)
    const kos = usable.filter(m => !m.heal && !m.teamHeal && !m.windup && minDamage(p, e, m, b) >= e.hp)
      .filter(m => !(m.recoil && p.hp <= Math.ceil(p.maxHp * m.recoil)));
    if (kos.length) {
      const needFirst = foeFirst && foeHit >= p.hp;
      const ok = needFirst ? kos.filter(m => m.priority > 0) : kos;
      const list = ok.length ? ok : kos;
      const eff = (m: MoveDef) => (m.refundOnKo && !hard(b) ? 0 : p.costOf(m));
      list.sort((a, c) => eff(a) - eff(c) || c.priority - a.priority);
      return { kind: 'move', move: list[0] };
    }
    // 3. bijna KO en een gezonde teamgenoot: wisselen (KO blijft tot de zone-boss)
    const mates = b.party.filter(f => f !== p && !f.fainted);
    if (hpFrac(p) < 0.25 && foeHit >= p.hp && mates.length) {
      const to = mates.sort((a, c) => matchup(b, c) - matchup(b, a))[0];
      if (hpFrac(to) > 0.5) return { kind: 'switch', to };
    }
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
    if (canUlt && !ult!.teamHeal) {
      // All In: alleen als hij er (bijna) zeker aan gaat, of als ze toch al op omvallen staat
      const safe = ult!.allIn ? dmg.get(ult!)! >= e.hp * 0.95 || p.hp <= foeHit : !ult!.recoil || p.hp > Math.ceil(p.maxHp * ult!.recoil) + foeHit;
      // Super Barrage (alle Boost): pas met een (bijna) volle meter
      const full = !ult!.boostAll || p.boost >= MAX_BOOST - 1;
      if (safe && full && (hard(b) || turnsLeft > 2.5) && (p.isFree(ult!) || dmg.get(ult!)! > best * (ult!.windup ? 2.2 : 1.4) || ult!.stun || (ult!.shock && e.shocked <= 0 && turnsLeft > 2.5) || (ult!.thunder && e.hp >= e.maxHp * 0.5 && hard(b)))) return { kind: 'move', move: ult! };
    }
    // 6. de rest: schade + wat de move later oplevert - wat de Boost waard is
    // (altijd de gewone Attack als maat, ook met een andere Attack: anders spaart hij te veel met een sterke)
    const spin = expDamage(p, e, MOVES.spinAttack, b);
    const boostValue = spin * (hard(b) ? 0.35 : 0.7);
    const later = Math.min(4, turnsLeft - 1);
    const score = (m: MoveDef) => {
      if (m.teamHeal || (m.heal && m.ally)) return -1e9;
      if (m.id === p.ultId) return -1e9;
      let v = dmg.get(m)!;
      // Guard: de klap van de vijand valt weg en de counter is sterker
      if (m.guard) {
        const c = expDamage(p, e, MOVES.counterPunch), pal = mates.length ? mates.reduce((n, f) => n + expDamage(f, e, MOVES[f.moves[1]] ?? MOVES.spinAttack), 0) / mates.length : 0;
        v = e.stun > 0 ? 0 : m.guardKind === 'spike' ? foeHit * (1 - SPIKE_TAKEN) + expDamage(p, e, MOVES.spikeCounter) - c
          : m.guardKind === 'catch' ? foeHit + expDamage(p, e, MOVES.noUseThrow)
          : m.guardKind === 'tag' && mates.length ? foeHit + pal + expDamage(p, e, MOVES.guardCounter) - c : m.guardKind === 'team' ? foeHit * 1.7 : foeHit + expDamage(p, e, MOVES.guardCounter) - c;
      }
      if (m.soothe && !e.soothed) v += foeHit * 0.5;
      if (m.nurse) v += Math.min(...b.party.filter(f => !f.fainted).map(hpFrac)) < 0.95 ? p.maxHp * m.nurse * 0.6 : 0;
      if (m.sapChance) v += best * 0.08 * later;
      if (m.selfStages?.atk && p.stage('atk') < 4) v += best * 0.25 * (p.def.passive?.id === 'flinch' ? 2 : 1) * later;
      if (m.selfStages?.spd && p.def.id === 'sonic' && p.spd < e.spd * 4) v += best * 0.15 * later;
      if (m.selfStages?.def) v -= foeHit * 0.2 * later;
      if (m.stun && e.stun === 0) v += foeHit * 2;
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

  // duo: de vijand die hij zeker KO slaat, anders die met type-voordeel en de minste HP
  target(b, hero, foes) {
    const best = (f: Fighter) => Math.max(...hero.moves.map(id => MOVES[id]).filter(m => hero.canUse(m)).map(m => expDamage(hero, f, m, b)));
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
      // Eggman-relics: deze volgorde (sterkste voordeel, minst pijnlijke nadeel eerst)
      const order = ['phantomRuby', 'badnikBattery', 'emeraldReplica', 'eggEngine', 'deathEggBlueprint', 'eggMobileCore'];
      return options.map((r, i) => [order.indexOf(r.id), i]).sort((x, y) => x[0] - y[0])[0][1];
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
        case 'superExp': return 10;
        case 'shard': return 9;
        case 'expCharm': case 'critLens': case 'impact': return 8;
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

