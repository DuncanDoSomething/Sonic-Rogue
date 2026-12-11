// ---------------------------------------------------------------------------
// Balans-simulatie: een hele run zonder beeld, met dezelfde regels als BattleScene.ts.
// Alleen de logica (geen animaties, teksten of geluid). Verandert er iets aan de regels in de
// BattleScene, pas het dan hier ook aan; de getallen zelf komen uit src/data, dus tweaks daar
// gaan vanzelf mee.
//
// De keuzes van de speler (welke move, wie erin, welke reward) maakt een `Policy` (zie policy.ts).
// ---------------------------------------------------------------------------
import {
  BLESS_BONUS, BLESS_TURNS, BOOST_ON_HIT, BOSS_REVIVE_HP, chaoCareBench, CHAO_CARE_HEAL, FIGHTER_TYPES, FLINCH_CHANCE,
  Fighter, FIGHTERS, HEROES, MAX_BOOST, MAX_PARTY, MOVES, MoveDef, LIFEFORM_KO_BOOST, RIVAL_HEROES, isCharFoe, drainOf, SASH_MIN_HP, dodgeChance, StageKey, ULT_CHAIN_MAX,
  benchExpRate, calcHit, emptyStages, expShareAfter, shieldCap, FINAL_PHASE_TYPES, finalPhaseFor, enterFinalPhase,
  CHARGE_MULT, chargeMult, luckyExtraChance, isGuardian, GUARDIAN_MAX_ATK, GUARDIAN_SURVIVE_CHANCE, ELITE_IDS, RIVAL_REVIVE_ATK, applyRival, applyFoeKit, sabotageStat, multiHitCount, THUNDER_SPLIT, chaoRevival, ironWill, rivalOptions, type EliteId, PIGGY_MAX_DEF, regenTick, applyElite, poisonDamage, shellHit, spikeRecoil, traitMove, traitEndOfTurn, mirrorReflect, THIEF_BONUS,
} from '../src/data/fighters';
import {
  EMERALDS, MAIN_BOSS_BOOST, MAIN_BOSS_SHIELDS, SHADOW_BOSS_HP, ZONE_BOSS_HEAL, ZONE_BOSS_SHIELDS, ZoneEffect,
  enemyScaling, BADNIK_HP_MULT, BADNIK_ATK_MULT, START_RINGS, isBossWave, isEliteWave, isMainBossWave, mainBossFor, rivalChance, rivalLevelBonus, rollZoneOrder, zoneForWave, isFinalWave, FINAL_BOSS_SHIELDS, FINAL_BOSS_HP, FINAL_BOSS_ATK,
  rollZoneBosses, zoneBossFor,
} from '../src/data/zones';
import { BOSS_TIER_ODDS, HAMMER_CRIT, MAGNET_BONUS, RewardCtx, RewardDef, RunBuffs, SHIELD_FACTOR, TIER_ODDS, Tier, emptyBuffs, rollRewards } from '../src/data/rewards';
import { DUO_FOE_HP, DUO_SECOND_REWARD, TEAM_BLESS_BONUS, TEAM_GAUGE_MAX, duoChance, teamMoveFor, type TeamMoveDef } from '../src/data/duo';
import { BAG_SIZE, ITEMS, ITEMS_PER_FIGHT, ItemDef, bagCount, shopStock, waveRings } from '../src/data/items';

export type Rng = () => number;
/** Kleine, snelle RNG met een seed, zodat een run te herhalen is. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(rng: Rng, a: T[]) => a[Math.floor(rng() * a.length)];

/** Wat de speler deze beurt doet. */
export type Action =
  | { kind: 'move'; move: MoveDef; ally?: Fighter }
  | { kind: 'switch'; to: Fighter };

/** De beslissingen van de speler. */
export interface Policy {
  /** Gratis item gebruiken voor de beurt (1 per gevecht)? Geef het item en voor wie. */
  item(b: Battle): { id: string; target: Fighter } | undefined;
  action(b: Battle): Action;
  /** Wie erin na een KO. */
  next(b: Battle, alive: Fighter[]): Fighter;
  /** Gratis wissel voor de wave (Battle Style "Switch"): wie erin (of dezelfde). */
  preWave(b: Battle): Fighter;
  /** Welke reward (index) en voor wie. */
  reward(b: Battle, choices: RewardDef[]): { i: number; target?: Fighter };
  /** Shop na de rewards: welke items kopen en voor wie (undefined = in de tas). */
  shop(b: Battle, stock: ItemDef[]): Array<{ item: ItemDef; target?: Fighter }>;
  /** Rival verslagen en hij wil meedoen: wie gaat er weg (index), of -1 = niet. */
  recruit(b: Battle, newbie: Fighter): number;
  /** Duo battle: op welke vijand valt deze held aan? */
  target(b: Battle, hero: Fighter, foes: Fighter[]): Fighter;
  /** Duo battle: de team-meter is vol. De team-move nu gebruiken (en op wie)? undefined = niet. */
  teamMove(b: Battle, tm: TeamMoveDef, heroes: Fighter[], foes: Fighter[]): Fighter | undefined;
}

/** Wat we per run bijhouden voor de statistieken. */
export interface RunLog {
  party: string[];
  /** laatste wave die je haalde (de wave waarop je verloor) */
  reached: number;
  /** waar je op verloor: soort vijand */
  lostTo: string;
  lostKind: 'normal' | 'duo' | 'elite' | 'boss' | 'mainBoss' | 'final' | 'rival' | 'none';
  /** classic gewonnen (Super Egg Robo Z op wave 90 verslagen) */
  won?: boolean;
  /** per character: schade gedaan, KO's gemaakt, keren KO gegaan, beurten in het veld */
  per: Record<string, { dmg: number; kos: number; downs: number; turns: number; ults: number; level: number; moves: Record<string, number>; switches: number }>;
  /** gekozen rewards en gekochte items */
  picks: Record<string, number>;
  bought: Record<string, number>;
  itemsUsed: number;
  /** per wave-soort: gevechten en hoeveel HP-% het team gemiddeld verloor */
  fights: Record<string, { n: number; turns: number; hpLost: number }>;
  /** bosses: [wave, gewonnen?] */
  bosses: Array<{ wave: number; id: string; won: boolean; turns: number }>;
  rivals: Array<{ wave: number; id: string; won: boolean }>;
  /** level van je team (gemiddeld) per 10 waves, en het level van de vijand */
  levels: Array<{ wave: number; team: number; foe: number }>;
  /** duo battles: hoeveel, hoeveel gewonnen, en welke team-moves (en hoe vaak) */
  duo: { waves: number; won: number; teamMoves: Record<string, number>; gaugeAtEnd: number };
}

export class Battle {
  rng: Rng;
  party: Fighter[];
  player: Fighter;
  enemy!: Fighter;
  wave = 1;
  rings = START_RINGS;
  /** Ring Thief is deze wave gevlucht. */
  foeFled = false;
  bag: Record<string, number> = {};
  buffs: RunBuffs = emptyBuffs();
  emeralds = 0;
  expShare = 0;
  zoneOrder: string[];
  zoneBosses: string[];
  fieldCleared = false;
  fieldEffect?: ZoneEffect;
  rivalsMet: string[] = [];
  // per wave
  rival = false;
  elite = false;
  charFoe = false;
  foeUltUsed = false;
  foeBless = 0;
  waveFighters = new Set<Fighter>();
  stunUsed = new Set<string>();
  itemsUsed = 0;
  waveShield = false;
  dodgeFirst = false;
  waveMagnet = false;
  alarmWave = false;
  minTier: Tier = 'common';
  flinched = new Set<Fighter>();
  turn = 0;
  // duo battles
  /** Deze wave is een duo battle (2 tegen 2). */
  duo = false;
  /** Je tweede character in het veld (alleen in een duo). `player` is de eerste. */
  partner?: Fighter;
  /** De twee vijanden in een duo (`enemy` wijst tijdens een actie naar de vijand die meedoet). */
  foes: Fighter[] = [];
  /** Team-meter (blijft staan tussen duo battles). */
  teamGauge = 0;
  /** Friendship Heart: nog zoveel beurten meer schade. */
  teamBless = 0;
  /** Chaos Meteor liet de vijanden al een beurt overslaan. */
  skipUsed = false;
  log: RunLog;

  /** Experimenten met regels die niet in src/data staan (zie run.ts --exp). */
  static opts: { duoReward?: number; noDuo?: boolean; duoMult?: number; duoHp?: number; gaugeMax?: number; teamPower?: number; bossRandomType?: boolean; eggmanLevel?: number; noSash?: boolean; sashMin?: number; dodge?: [number, number]; noTraits?: boolean; noEliteTraits?: boolean; tankNoShell?: boolean; extraMult?: number; oldRivals?: boolean; rivalElite?: EliteId; rivalShields?: number; noRivalTraits?: boolean; onlyTrait?: string; noRivalLevel?: boolean; lateRivalMult?: number; guardMax?: number; sashChance?: number; badnikHp?: number; badnikAtk?: number; endless?: boolean; roboHp?: number; roboLevel?: number; roboAtk?: number } = {};

  constructor(partyIds: string[], private policy: Policy, seed: number, private maxWave = 200) {
    this.rng = seeded(seed);
    this.party = partyIds.map(id => new Fighter(id, 5));
    this.player = this.party[0];
    this.zoneOrder = rollZoneOrder(this.rng);
    this.zoneBosses = rollZoneBosses(this.rng);
    this.log = {
      party: partyIds, reached: 0, lostTo: '', lostKind: 'none', per: {}, fights: {}, bosses: [], rivals: [], levels: [], picks: {}, bought: {}, itemsUsed: 0,
      duo: { waves: 0, won: 0, teamMoves: {}, gaugeAtEnd: 0 },
    };
    for (const f of this.party) this.stat(f);
  }

  private stat(f: Fighter) {
    return (this.log.per[f.def.id] ??= { dmg: 0, kos: 0, downs: 0, turns: 0, ults: 0, level: f.level, moves: {}, switches: 0 });
  }
  get isBoss() { return isBossWave(this.wave); }
  get kind(): RunLog['lostKind'] {
    if (this.duo) return 'duo';
    if (this.rival) return 'rival';
    if (this.isBoss) return isFinalWave(this.wave) && !Battle.opts.endless ? 'final' : isMainBossWave(this.wave) ? 'mainBoss' : 'boss';
    return this.elite ? 'elite' : 'normal';
  }

  /** Speelt de hele run. */
  run(): RunLog {
    while (this.wave <= this.maxWave) {
      const won = this.playWave();
      if (!won) break;
      // classic: Super Egg Robo Z op wave 90 verslagen = run gewonnen
      if (isFinalWave(this.wave) && !Battle.opts.endless) { this.log.won = true; this.wave++; break; }
      this.wave++;
    }
    this.log.reached = this.wave;
    this.log.duo.gaugeAtEnd = this.teamGauge;
    for (const f of this.party) this.stat(f).level = f.level;
    return this.log;
  }

  // ------------------------------------------------------------------ wave
  private startWave() {
    this.party.forEach(f => {
      f.stun = 0; f.evade = 0; f.pierced = 0; f.shocked = 0; f.poison = 0; f.frozen = false; f.windup = ''; f.guarding = false; f.lastMove = '';
      for (const k of Object.keys(f.stages) as StageKey[]) f.stages[k] = Math.max(0, f.stages[k]);
      if (isGuardian(f)) f.stages.atk = 0;   // Guardian: zijn ATK geldt per wave
    });
    this.stunUsed.clear();
    this.itemsUsed = 0;
    this.waveShield = this.buffs.shieldWaves > 0;
    if (this.waveShield) this.buffs.shieldWaves--;
    this.dodgeFirst = this.buffs.dodgeNext || this.buffs.dodgeWaves > 0;
    this.buffs.dodgeNext = false;
    if (this.buffs.dodgeWaves > 0) this.buffs.dodgeWaves--;
    this.waveMagnet = this.buffs.magnetWaves > 0;
    if (this.waveMagnet) this.buffs.magnetWaves--;
    this.alarmWave = this.buffs.eliteNext && !isBossWave(this.wave);
    this.buffs.eliteNext = false;
    const zone = zoneForWave(this.wave, this.zoneOrder);
    const boss = isBossWave(this.wave);
    const finalBoss = boss && isFinalWave(this.wave) && !Battle.opts.endless;
    const rivalId = !finalBoss && this.rng() < rivalChance(this.wave) * (this.wave % 10 === 5 ? 1 : (Battle.opts.lateRivalMult ?? 1)) ? this.pickRival() : undefined;
    this.rival = !!rivalId;
    this.elite = (isEliteWave(this.wave) || this.alarmWave) && !this.rival && !boss;
    const mainBoss = boss && isMainBossWave(this.wave);
    const id = rivalId ?? (finalBoss ? 'eggrobo' : mainBoss ? mainBossFor(this.wave, this.party.map(f => f.def.id), this.rng) : boss ? zoneBossFor(this.wave, this.zoneBosses) : pick(this.rng, zone.enemies));
    this.enemy = new Fighter(id, 4 + Math.floor(0.65 * (this.wave - 1)) + (boss || this.elite ? 2 : 0) + (rivalId && !Battle.opts.noRivalLevel ? rivalLevelBonus(this.wave) : 0));
    this.charFoe = isCharFoe(id);
    if (!this.charFoe) {
      this.enemy.statMult = enemyScaling(this.wave);
      if (!boss) { this.enemy.hpMult = Battle.opts.badnikHp ?? BADNIK_HP_MULT; this.enemy.atkMult = Battle.opts.badnikAtk ?? BADNIK_ATK_MULT; }
      this.enemy.hp = this.enemy.maxHp;
    }
    this.waveFighters = new Set([this.player]);
    this.foeUltUsed = false;
    this.foeBless = 0;
    if (this.charFoe && boss) { applyFoeKit(this.enemy); this.enemy.hpMult = SHADOW_BOSS_HP; this.enemy.hp = this.enemy.maxHp; }
    if (boss) this.enemy.segments = finalBoss ? FINAL_BOSS_SHIELDS : mainBoss ? MAIN_BOSS_SHIELDS : ZONE_BOSS_SHIELDS;
    if (finalBoss) {
      this.enemy.phase = 1; this.enemy.typeOverride = FINAL_PHASE_TYPES[0];
      if (Battle.opts.roboLevel) this.enemy.level += Battle.opts.roboLevel;
      this.enemy.hpMult = Battle.opts.roboHp ?? FINAL_BOSS_HP;
      this.enemy.atkMult = Battle.opts.roboAtk ?? FINAL_BOSS_ATK;
      this.enemy.hp = this.enemy.maxHp;
    }
    if (this.elite && !Battle.opts.noEliteTraits) applyElite(this.enemy, pick(this.rng, ELITE_IDS));
    if (Battle.opts.noTraits) { this.enemy.shell = false; }
    if (rivalId) {
      this.rivalsMet.push(rivalId);
      if (!Battle.opts.oldRivals) {
        applyRival(this.enemy);
        if (Battle.opts.rivalShields !== undefined) this.enemy.segments = Battle.opts.rivalShields;
        if (Battle.opts.noRivalTraits) { this.enemy.rivalTrait = undefined; this.enemy.stages.atk = 0; this.enemy.sashUsed = false; }
        if (Battle.opts.onlyTrait && this.enemy.rivalTrait !== Battle.opts.onlyTrait) { this.enemy.rivalTrait = undefined; this.enemy.stages.atk = 0; this.enemy.sashUsed = false; }
      }
      if (Battle.opts.rivalElite) applyElite(this.enemy, Battle.opts.rivalElite);
    }
    if (id === 'eggman' || (boss && !mainBoss && Battle.opts.bossRandomType)) this.enemy.typeOverride = pick(this.rng, FIGHTER_TYPES);
    if (id === 'eggman' && Battle.opts.eggmanLevel) { this.enemy.level += Battle.opts.eggmanLevel; this.enemy.hp = this.enemy.maxHp; }
    this.applyZoneEffect(this.fieldCleared || finalBoss ? undefined : zone.effect);
    // Battle Style "Switch" (standaard): gratis wisselen voor elke wave behalve de eerste
    if (this.wave > 1 && this.party.filter(f => !f.fainted).length > 1) {
      const to = this.policy.preWave(this);
      if (to !== this.player && !to.fainted) this.switchTo(to);
    }
    this.duo = false; this.partner = undefined; this.foes = []; this.teamBless = 0; this.skipUsed = false;
    if (!boss && !this.rival && !this.elite && !Battle.opts.noDuo && this.party.filter(f => !f.fainted).length >= 2 && this.rng() < duoChance(this.wave) * (Battle.opts.duoMult ?? 1)) {
      this.startDuo(zone.enemies);
    }
    this.chaoCare();
    // rival-trucs: Head Start (gratis aanval), Ambush (jij begint verdoofd)
    if (this.rival && this.enemy.rivalTrait === 'headStart') {
      const move = this.pickEnemyMove();
      this.enemy.chargeReady = this.enemy.charged;
      this.act(this.enemy, this.player, move);
    } else if (this.rival && this.enemy.rivalTrait === 'ambush') this.player.stun = Math.max(this.player.stun, 1);
  }

  private applyZoneEffect(effect?: ZoneEffect) {
    for (const f of this.party) {
      f.field = emptyStages();
      for (const [k, v] of Object.entries(effect?.stages ?? {})) f.field[k as StageKey] = v;
    }
    this.fieldEffect = effect;
  }

  private chaoCare() {
    const cream = this.party.find(f => f.def.passive?.id === 'chaoCare' && !f.fainted);
    if (!cream) return;
    const heal = cream === this.player || cream === this.partner ? CHAO_CARE_HEAL : chaoCareBench(this.rng);
    for (const f of this.party) if (!f.fainted && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * heal));
  }

  private pickRival() {
    const others = RIVAL_HEROES.filter(h => !this.party.some(f => f.def.id === h) && FIGHTERS[h]);
    if (!others.length) return undefined;
    if (Battle.opts.oldRivals) {
      const fresh = others.filter(h => !this.rivalsMet.includes(h));
      return pick(this.rng, fresh.length ? fresh : others);
    }
    return pick(this.rng, rivalOptions(others, this.rivalsMet, () => false));
  }

  /** Eén wave spelen. true = gewonnen. */
  private playWave(): boolean {
    this.startWave();
    this.foeFled = false;
    if (this.duo) return this.playDuoWave();
    const kind = this.kind;
    if (this.player.fainted && !this.handleFaint()) return this.lose(kind, this.enemy.def.id);
    const hpBefore = this.teamHpFrac();
    const foeId = this.enemy.def.id;
    let turns = 0;
    const MAX_TURNS = 200;
    while (turns++ < MAX_TURNS) {
      this.turn++;
      // gratis item voor de beurt
      if (this.itemsUsed < ITEMS_PER_FIGHT) {
        const use = this.policy.item(this);
        if (use && (this.bag[use.id] ?? 0) > 0) {
          this.bag[use.id]--;
          ITEMS[use.id].use(use.target);
          this.itemsUsed++;
          this.log.itemsUsed++;
        }
      }
      // Maximum Heat: de beurt na het opladen gaat de duik vanzelf
      const dive = this.player.windup;
      this.player.windup = '';
      const a: Action = dive ? { kind: 'move', move: MOVES[dive] } : this.policy.action(this);
      if (a.kind === 'switch') {
        this.stat(this.player).switches++;
        this.switchTo(a.to);
        const move = this.pickEnemyMove();
        this.enemy.chargeReady = this.enemy.charged;
        this.act(this.enemy, this.player, move);
        this.tickSuper();
        if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
        this.endOfTurn();
        if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
        if (this.foeFled) { this.recordFight(kind, turns, hpBefore); return true; }
        continue;
      }
      this.runTurn(a.move, a.ally);
      if (this.enemy.fainted) {
        this.recordFight(kind, turns, hpBefore);
        if (this.isBoss) this.log.bosses.push({ wave: this.wave, id: foeId, won: true, turns });
        if (this.rival) this.log.rivals.push({ wave: this.wave, id: foeId, won: true });
        this.winWave();
        if (this.party.every(f => f.fainted)) return this.lose(kind, foeId);
        return true;
      }
      if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
      this.endOfTurn();
      if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
      // Slot is gevlucht met je rings: de wave is voorbij, zonder EXP en rings
      if (this.foeFled) { this.recordFight(kind, turns, hpBefore); return true; }
    }
    // te lang (zou niet moeten): telt als verloren
    this.log.lostTo = 'stalled';
    return this.lose(kind, `stalled:${foeId}`);
  }

  private teamHpFrac() {
    const alive = this.party;
    return alive.reduce((n, f) => n + Math.max(0, f.hp) / f.maxHp, 0) / alive.length;
  }
  private recordFight(kind: string, turns: number, hpBefore: number) {
    const s = (this.log.fights[kind] ??= { n: 0, turns: 0, hpLost: 0 });
    s.n++;
    s.turns += turns;
    s.hpLost += Math.max(0, hpBefore - this.teamHpFrac());
  }
  private lose(kind: RunLog['lostKind'], foe: string) {
    this.log.lostKind = kind;
    this.log.lostTo = foe;
    if (this.isBoss) this.log.bosses.push({ wave: this.wave, id: foe, won: false, turns: 0 });
    if (this.rival) this.log.rivals.push({ wave: this.wave, id: foe, won: false });
    return false;
  }

  // ------------------------------------------------------------------ beurt
  pickEnemyMove(): MoveDef {
    const e = this.enemy;
    if (this.charFoe && this.isBoss && e.def.ultimate && !this.foeUltUsed && e.hp < e.maxHp * 0.5) {
      this.foeUltUsed = true;
      return MOVES[e.def.ultimate];
    }
    const normal = () => {
      const all = e.def.moves.map(m => MOVES[m]);
      const sensible = all.filter(m => !(m.pierce && this.player.pierced > 0) && !(m.id === 'eggLaugh' && e.stage('atk') >= 2));
      const moves = sensible.length ? sensible : all;
      const hurt = e.hp < e.maxHp * 0.5;
      const usable = moves.filter(m => !m.heal || hurt);
      return pick(this.rng, usable.length ? usable : moves);
    };
    return Battle.opts.noTraits ? normal() : traitMove(e, normal);
  }

  private runTurn(playerMove: MoveDef, ally?: Fighter) {
    const enemyMove = this.pickEnemyMove();
    this.enemy.chargeReady = this.enemy.charged;
    const playerFirst = playerMove.priority !== enemyMove.priority ? playerMove.priority > enemyMove.priority : this.player.spd >= this.enemy.spd;
    const order: Array<'p' | 'e'> = playerFirst ? ['p', 'e'] : ['e', 'p'];
    this.flinched.clear();
    const user = this.player;
    for (const side of order) {
      if (side === 'p' && this.player !== user) continue;
      const [att, tgt, move] = side === 'p' ? [this.player, this.enemy, playerMove] : [this.enemy, this.player, enemyMove];
      if (att.fainted || tgt.fainted) continue;
      this.act(att, tgt, move, att === this.player ? ally : undefined);
      // Glove Punch (Tails): raak = wisselen met een teamgenoot (U-turn)
      if (side === 'p' && move.pivot && this.lastLanded && !att.fainted && !this.enemy.fainted) {
        const alive = this.party.filter(f => !f.fainted && f !== att);
        if (alive.length) this.switchTo(alive.length > 1 ? this.policy.next(this, alive) : alive[0]);
      }
    }
    this.flinched.clear();
    this.player.guarding = false;
    this.tickSuper();
  }

  private act(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter) {
    if (att === this.player) this.stat(att).turns++;
    if (att.stun > 0) { att.stun--; if (att.stun === 0) att.frozen = false; return; }
    if (this.flinched.has(att)) return;
    att.lastMove = move.id;
    const freeUse = att.isFree(move);
    if (att === this.player) {
      const mv = this.stat(att).moves;
      mv[move.id] = (mv[move.id] ?? 0) + 1;
      this.player.spendBoost(move);
      if (move.id === att.def.ultimate) this.stat(att).ults++;
    }
    const hammer = att === this.player && this.buffs.critTurns > 0;
    if (hammer) this.buffs.critTurns--;
    const critBonus = hammer ? HAMMER_CRIT : 0;
    const blessed = att === this.player ? this.buffs.blessTurns > 0 : this.foeBless > 0;
    if (att === this.player && blessed) this.buffs.blessTurns--;
    else if (blessed) this.foeBless--;
    let dmgBonus = blessed ? 1 + BLESS_BONUS : 1;
    if (this.duo && this.teamBless > 0 && this.party.includes(att)) dmgBonus *= 1 + TEAM_BLESS_BONUS;
    if (att !== this.player && att.charged && att.chargeReady && move.power > 0) { att.charged = false; dmgBonus *= chargeMult(att); }
    this.lastLanded = false;
    if (move.multiHit) {
      // Knuckle Punch: 2-5 klappen, stopt bij een KO of een misser
      const n = multiHitCount(this.rng);
      let hits = 0;
      for (let i = 0; i < n; i++) {
        this.lastLanded = false;
        this.doAttack(att, tgt, move, ally, critBonus, dmgBonus, freeUse);
        if (this.lastLanded) hits++;
        if (!this.lastLanded || att.fainted || tgt.fainted) break;
      }
      this.lastLanded = hits > 0;
    } else this.doAttack(att, tgt, move, ally, critBonus, dmgBonus, freeUse);
    att.ultSpent = 0;
    if (move.extraHit && this.lastLanded && !att.fainted && !tgt.fainted && this.rng() < move.extraHit) {
      // duo: de tweede Homing-klap kan naar de andere vijand
      const t2 = this.duo && this.party.includes(att) ? pick(this.rng, this.foes.filter(f => !f.fainted)) ?? tgt : tgt;
      if (this.duo) this.enemy = t2;
      this.doAttack(att, t2, { ...move, selfStages: undefined, extraHit: undefined }, ally, critBonus, dmgBonus * (Battle.opts.extraMult ?? 1), freeUse);
      if (this.duo) this.enemy = tgt;
    }
    // Lucky Swing (Amy) bij ATK +6: kans op dezelfde aanval nog een keer
    else if (this.lastLanded && !att.fainted && !tgt.fainted && this.rng() < luckyExtraChance(att, move)) {
      this.doAttack(att, tgt, { ...move, selfStages: undefined }, ally, critBonus, dmgBonus, freeUse);
    }
    // Chao Revival (rival-Cream): terug met de helft, jouw team ATK -2
    if (tgt === this.enemy && this.rival && chaoRevival(tgt)) for (const f of this.party) if (!f.fainted) f.raise('atk', RIVAL_REVIVE_ATK);
  }

  private lastLanded = false;
  private doAttack(att: Fighter, tgt: Fighter, move: MoveDef, ally: Fighter | undefined, critBonus: number, dmgBonus: number, freeUse: boolean) {
    const isPlayer = att === this.player;
    if (move.heal || move.teamHeal) return this.doHeal(att, move, ally ?? att);
    if (move.charge) { att.charged = true; return; }
    if (move.guard) { att.guarding = true; return; }
    if (move.windup) { att.windup = move.windup; return; }
    if (move.boostRange) { att.gainBoost(move.boostRange[0] + Math.floor(this.rng() * (move.boostRange[1] - move.boostRange[0] + 1))); return; }
    const hpHighBefore = tgt.hp >= tgt.maxHp * THUNDER_SPLIT;
    let hit = calcHit(att, tgt, move, this.rng, isPlayer ? critBonus : 0, dmgBonus);
    const status = move.power === 0;
    if (status) hit = { damage: 0, crit: false, missed: false, effect: 1 };
    if (!isPlayer && !hit.missed && this.party.includes(tgt)) {
      if (this.dodgeFirst) {
        this.dodgeFirst = false;
        hit = { ...hit, missed: true, damage: 0, crit: false };
      } else if (this.waveShield || this.buffs.shieldHit) {
        hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SHIELD_FACTOR)) };
        if (!this.waveShield) this.buffs.shieldHit = false;
      }
    }
    if (tgt.evade > 0) { tgt.evade--; hit = { ...hit, missed: true, damage: 0, crit: false }; }
    else if (!hit.missed && !status && !move.sure && (move.cost ?? 0) < MAX_BOOST && this.rng() < this.dodge(tgt, att)) hit = { ...hit, missed: true, damage: 0, crit: false };
    // Guard (Knuckles): de klap wordt helemaal geblokt
    let blocked = false;
    if (tgt.guarding && !hit.missed && !status) { tgt.guarding = false; blocked = true; hit = { ...hit, damage: 0, crit: false }; }
    // strike
    let broken = 0;
    let dealt = 0;
    if (!hit.missed && !status) {
      hit = { ...hit, damage: shellHit(tgt, hit.damage).damage };
      const cap = shieldCap(tgt, hit.damage);
      hit = { ...hit, damage: cap.damage };
      broken = cap.broken;
      const before = tgt.hp;
      tgt.hp = Math.max(0, tgt.hp - hit.damage);
      if (tgt.hp === 0 && !tgt.sashUsed && !Battle.opts.noSash && ((isGuardian(tgt) && this.rng() < (Battle.opts.sashChance ?? GUARDIAN_SURVIVE_CHANCE)) || (tgt.def.passive?.id === 'flinch' && before > tgt.maxHp * (Battle.opts.sashMin ?? SASH_MIN_HP)))) { tgt.hp = 1; tgt.sashUsed = true; }
      ironWill(tgt);
      dealt = before - tgt.hp;
      if (broken && tgt.def.id === 'eggrobo' && !tgt.fainted) enterFinalPhase(tgt, finalPhaseFor(FINAL_BOSS_SHIELDS, tgt.hp, tgt.maxHp));
      if (isPlayer) {
        this.stat(att).dmg += before - tgt.hp;
        if (tgt.fainted) this.stat(att).kos++;
      } else {
        if (!drainOf(att, move)) this.player.gainBoost(BOOST_ON_HIT);
        if (tgt.fainted) this.stat(tgt).downs++;
      }
    }
    // duo: elke klap die je duo geeft of krijgt vult de team-meter (team-moves zelf niet)
    if (this.duo && !hit.missed && !status && !move.team && (this.party.includes(att) || this.party.includes(tgt))) {
      this.teamGauge = Math.min(Battle.opts.gaugeMax ?? TEAM_GAUGE_MAX, this.teamGauge + 1);
    }
    if (broken && tgt.def.trait === 'shellUp' && !tgt.fainted && !Battle.opts.noTraits) { tgt.shell = !Battle.opts.tankNoShell; tgt.charged = true; }
    if (isPlayer && !Battle.opts.noTraits) att.hp -= spikeRecoil(tgt, att, dealt);
    if (isPlayer && !Battle.opts.noTraits) att.hp -= mirrorReflect(tgt, att, dealt);
    if (move.spendStages) att.stages = emptyStages();
    if (move.spendAtk) att.stages.atk = 0;
    if (move.recoil && !att.fainted) {
      att.hp = Math.max(0, att.hp - Math.ceil(att.maxHp * move.recoil));
      if (att.fainted && isPlayer) this.stat(att).downs++;
    }
    if (move.evade && !att.fainted) att.evade = move.evade;
    if (!hit.missed) {
      this.lastLanded = !status;
      if (move.selfHeal && !att.fainted && att.hp < att.maxHp) att.hp += Math.min(att.maxHp - att.hp, Math.ceil(att.maxHp * move.selfHeal));
      for (const [k, v] of Object.entries(move.selfStages ?? {})) if (!att.fainted) att.raise(k as StageKey, v);
      if (!move.targetChance || this.rng() < move.targetChance) {
        for (const [k, v] of Object.entries(move.targetStages ?? {})) if (!tgt.fainted) tgt.raise(k as StageKey, v);
      }
      if (drainOf(att, move) && !tgt.fainted && this.party.includes(tgt)) tgt.boost = Math.max(0, tgt.boost - drainOf(att, move));
      if (move.poison && !tgt.fainted) tgt.poison = move.poison;
      if (move.freezeChance && !tgt.fainted && !this.stunUsed.has('e:freeze') && this.rng() < move.freezeChance) {
        this.stunUsed.add('e:freeze');
        tgt.stun = Math.max(tgt.stun, 1);
        tgt.frozen = true;
      }
      if (att.def.passive?.id === 'flinch' && !tgt.fainted && this.rng() < FLINCH_CHANCE) this.flinched.add(tgt);
      const stunKey = isPlayer ? `p:${move.id}` : 'e:any';
      const once = move.stunOnce || !isPlayer;
      if (move.stun && !tgt.fainted && !(once && this.stunUsed.has(stunKey))) {
        if (once) this.stunUsed.add(stunKey);
        tgt.stun = Math.max(tgt.stun, move.stun[0] + Math.floor(this.rng() * (move.stun[1] - move.stun[0] + 1)));
      }
      if (move.shock && hpHighBefore && !tgt.fainted) { tgt.shocked = move.shock; tgt.freshTurns.add('shocked'); }
      if (move.refundOnKo && tgt.fainted && isPlayer && !isBossWave(this.wave) && !this.rival) att.gainBoost(move.cost ?? 0);
      if (move.pierce && !tgt.fainted) { tgt.pierced = move.pierce; tgt.freshTurns.add('pierced'); }
      // Sabotage (Tails): random stat van het doelwit -1
      if (att.def.passive?.id === 'sabotage' && !status && !blocked && !tgt.fainted) {
        const k = sabotageStat(tgt, this.rng);
        if (k) tgt.raise(k, -1);
      }
      // Guardian (Knuckles): elke klap die hij uitdeelt +1 ATK (counters niet)
      if (isGuardian(att) && !move.counter && !status && !blocked && !att.fainted && att.stage('atk') < (Battle.opts.guardMax ?? GUARDIAN_MAX_ATK)) att.raise('atk', 1);
    }
    if (move.superTurns && !att.fainted && att.superTurns <= 0) att.superTurns = move.superTurns;
    this.shadowAfter(att, tgt, move, freeUse);
    // Guardian (Knuckles): geraakt (of geblokt) = +1 ATK en meteen terugslaan
    if (isGuardian(tgt) && !move.counter && !status && !hit.missed && !tgt.fainted && !att.fainted) {
      if (tgt.stage('atk') < (Battle.opts.guardMax ?? GUARDIAN_MAX_ATK)) tgt.raise('atk', 1);
      const cm = MOVES[blocked ? 'guardCounter' : 'counterPunch'];
      if (cm.power > 0) this.doAttack(tgt, att, cm, undefined, 0, 1, false);
    }
  }

  private dodge(tgt: Fighter, att: Fighter) {
    const o = Battle.opts.dodge;
    if (!o || tgt.def.passive?.id !== 'speedster') return dodgeChance(tgt, att);
    return Math.min(o[1], Math.max(0, o[0] * (tgt.spd / Math.max(1, att.spd) - 1)));
  }

  private shadowAfter(att: Fighter, tgt: Fighter, move: MoveDef, freeUse: boolean) {
    const ult = move.id === att.def.ultimate;
    const ko = tgt.fainted && !att.fainted;
    if (ult && !freeUse) att.ultChain = 0;
    if (!ko) return;
    let resets = 0;
    if (att.moves.includes('chaosControl') && !att.chaosFree) { att.chaosFree = true; resets++; }
    if (ult && move.resets === 'ownKo' && !att.ultFree && att.ultChain < ULT_CHAIN_MAX) { att.ultFree = true; att.ultChain++; resets++; }
    void resets;
    if (att.def.passive?.id === 'lifeform') att.gainBoost(LIFEFORM_KO_BOOST);
  }

  private doHeal(att: Fighter, move: MoveDef, target: Fighter) {
    const isPlayer = att === this.player;
    if (move.teamHeal) {
      const team = isPlayer ? this.party.filter(f => !f.fainted) : [att];
      const down = isPlayer && move.revive ? this.party.filter(f => f.fainted) : [];
      for (const f of team) f.hp += Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * move.teamHeal));
      for (const f of down) f.hp = Math.max(1, Math.ceil(f.maxHp * move.revive!));
      if (move.blessing) { if (isPlayer) this.buffs.blessTurns = BLESS_TURNS; else this.foeBless = BLESS_TURNS; }
      if (move.clearField && isPlayer && this.fieldEffect) { this.applyZoneEffect(undefined); this.fieldCleared = true; }
      return;
    }
    target.hp += Math.min(target.maxHp - target.hp, Math.ceil(target.maxHp * (move.heal ?? 0)));
    if (move.allyBoost && target.boost < MAX_BOOST) target.gainBoost(move.allyBoost);
  }

  private tickSuper() {
    for (const f of [this.player, this.enemy]) if (f && f.superTurns > 0) f.superTurns--;
  }

  private endOfTurn() {
    for (const f of [this.player, this.enemy]) if (f && !f.fainted) f.tickTurns();
    const e = this.enemy;
    if (e && !e.fainted) {
      if (e.def.trait === 'piggyBank' && !Battle.opts.noTraits && e.stages.def < PIGGY_MAX_DEF) e.raise('def', 1);
      if (e.elite === 'enraged') e.raise('atk', 1);
      regenTick(e);
      if (!Battle.opts.noTraits) {
        const ev = traitEndOfTurn(e, this.rings);
        this.rings -= ev.stole;
        if (ev.fled) this.foeFled = true;
      }
    }
    const p = this.player;
    if (p.poison > 0 && !p.fainted) {
      p.hp = Math.max(0, p.hp - poisonDamage(p));
      p.poison--;
      if (p.fainted) { this.stat(p).downs++; return; }
    }
    const burn = this.fieldEffect?.burn;
    if (!burn || this.player.fainted || this.player.def.passive?.id === 'lifeform') return;
    this.player.hp = Math.max(0, this.player.hp - Math.max(1, Math.floor(this.player.maxHp * burn)));
    if (this.player.fainted) this.stat(this.player).downs++;
  }

  switchTo(next: Fighter, resetStages = true) {
    this.waveFighters.add(next);
    const prev = this.player;
    if (prev === next) return;
    if (resetStages) prev.stages = { ...emptyStages(), atk: prev.def.passive?.id === 'luckySwing' && !prev.fainted ? prev.stages.atk : 0 };
    prev.stun = 0;
    prev.frozen = false;
    prev.windup = '';
    prev.guarding = false;
    this.player = next;
  }

  private handleFaint(): boolean {
    const alive = this.party.filter(f => !f.fainted);
    if (!alive.length) return false;
    this.switchTo(alive.length > 1 ? this.policy.next(this, alive) : alive[0]);
    return true;
  }


  // ------------------------------------------------------------------ duo battles
  /** Duo battle opzetten: een tweede vijand uit de zone, beide 75% HP, en een tweede held in het veld. */
  private startDuo(enemies: string[]) {
    this.duo = true;
    this.log.duo.waves++;
    const second = new Fighter(pick(this.rng, enemies), this.enemy.level);
    second.statMult = this.enemy.statMult;
    second.hpMult = this.enemy.hpMult;
    second.atkMult = this.enemy.atkMult;
    this.foes = [this.enemy, second];
    for (const f of this.foes) { f.hpMult *= Battle.opts.duoHp ?? DUO_FOE_HP; f.hp = f.maxHp; }
    const others = this.party.filter(f => !f.fainted && f !== this.player);
    this.partner = others.length > 1 ? this.policy.next(this, others) : others[0];
    this.waveFighters.add(this.partner);
  }

  private heroes() { return [this.player, this.partner].filter((f): f is Fighter => !!f && !f.fainted); }
  private aliveFoes() { return this.foes.filter(f => !f.fainted); }
  private bench() { return this.party.filter(f => !f.fainted && f !== this.player && f !== this.partner); }

  /** Een held in het veld wisselen met de bank (stages weg, net als switchTo). */
  private swapActive(out: Fighter, inn: Fighter) {
    this.waveFighters.add(inn);
    out.stages = { ...emptyStages(), atk: out.def.passive?.id === 'luckySwing' && !out.fainted ? out.stages.atk : 0 };
    out.stun = 0; out.frozen = false; out.windup = ''; out.guarding = false;
    if (out === this.player) this.player = inn; else this.partner = inn;
  }

  /** Neergegane helden vervangen door de bank. false = niemand meer in het veld. */
  private duoFaints(): boolean {
    for (const h of [this.player, this.partner]) {
      if (!h || !h.fainted) continue;
      const b = this.bench();
      if (b.length) this.swapActive(h, b.length > 1 ? this.policy.next(this, b) : b[0]);
      else if (h === this.partner) this.partner = undefined;
    }
    if (this.player.fainted && this.partner && !this.partner.fainted) { this.player = this.partner; this.partner = undefined; }
    return !this.player.fainted;
  }

  private playDuoWave(): boolean {
    const kind: RunLog['lostKind'] = 'duo';
    const hpBefore = this.teamHpFrac();
    const foeId = this.foes.map(f => f.def.id).join('+');
    let turns = 0;
    while (turns++ < 200) {
      this.turn++;
      if (this.itemsUsed < ITEMS_PER_FIGHT) {
        const use = this.policy.item(this);
        if (use && (this.bag[use.id] ?? 0) > 0) { this.bag[use.id]--; ITEMS[use.id].use(use.target); this.itemsUsed++; this.log.itemsUsed++; }
      }
      this.duoTurn();
      const foes = this.aliveFoes();
      if (!foes.length) {
        this.recordFight(kind, turns, hpBefore);
        this.log.duo.won++;
        this.enemy = this.foes[0];
        if (!this.duoFaints() && this.party.every(f => f.fainted)) return this.lose(kind, foeId);
        this.duo = false; this.partner = undefined;
        if (this.player.fainted) { const a = this.party.filter(f => !f.fainted); if (!a.length) return this.lose(kind, foeId); this.player = a[0]; }
        this.winWave(this.foes.slice(1).filter(f => !f.fled));
        this.foes = [];
        if (this.party.every(f => f.fainted)) return this.lose(kind, foeId);
        return true;
      }
      if (!this.duoFaints()) return this.lose(kind, foeId);
      this.endOfTurnDuo();
      if (!this.duoFaints()) return this.lose(kind, foeId);
      if (!this.aliveFoes().length) { this.recordFight(kind, turns, hpBefore); this.duo = false; this.partner = undefined; this.foes = []; return true; }
    }
    return this.lose(kind, `stalled:${foeId}`);
  }

  /** Eén ronde in een duo: beide helden en beide vijanden kiezen, dan op volgorde van priority en speed. */
  private duoTurn() {
    type Act = { who: Fighter; hero: boolean; move: MoveDef; target: Fighter; ally?: Fighter; swap?: Fighter };
    const acts: Act[] = [];
    // team-move: meter vol en beide in het veld. Een gratis bonus: kost geen beurt, gaat meteen af aan het begin van de ronde.
    const both = this.heroes();
    const tm = both.length === 2 ? teamMoveFor(both[0].def.id, both[1].def.id) : undefined;
    const tmTarget = tm && this.teamGauge >= (Battle.opts.gaugeMax ?? TEAM_GAUGE_MAX) ? this.policy.teamMove(this, tm, both, this.aliveFoes()) : undefined;
    if (tm && tmTarget) {
      const lead = both[0].atk >= both[1].atk ? both[0] : both[1];
      this.doTeamMove(lead, lead === both[0] ? both[1] : both[0], tm, tmTarget);
      if (!this.aliveFoes().length || !this.heroes().length) return;
    }
    const heroes = this.heroes();
    {
      for (const h of heroes) {
        const target = this.policy.target(this, h, this.aliveFoes());
        const ctx = this.ctx(h, target);   // de policy kijkt naar b.player / b.enemy
        const dive = h.windup;
        h.windup = '';
        let a: Action = dive ? { kind: 'move', move: MOVES[dive] } : this.policy.action(this);
        ctx();
        if (a.kind === 'switch') {
          const b = this.bench();
          if (b.includes(a.to)) { acts.push({ who: h, hero: true, move: MOVES.spinAttack, target, swap: a.to }); continue; }
          a = { kind: 'move', move: MOVES.spinAttack };
        }
        acts.push({ who: h, hero: true, move: a.move, target, ally: a.ally });
      }
    }
    for (const e of this.aliveFoes()) {
      const hs = this.heroes();
      if (!hs.length) break;
      const target = pick(this.rng, hs);
      const restore = this.ctx(target, e);
      const move = this.pickEnemyMove();
      e.chargeReady = e.charged;
      restore();
      acts.push({ who: e, hero: false, move, target });
    }
    // wissels gaan eerst, net als in Pokémon
    const speed = (a: Act) => (a.swap ? 99 : a.move.priority) * 10000 + a.who.spd + this.rng() * 0.5;
    acts.sort((a, b) => speed(b) - speed(a));
    this.flinched.clear();
    for (const a of acts) {
      if (a.who.fainted) continue;
      if (a.swap) {
        if (!a.swap.fainted && this.bench().includes(a.swap) && (a.who === this.player || a.who === this.partner)) { this.stat(a.who).switches++; this.swapActive(a.who, a.swap); }
        continue;
      }
      if (a.hero && a.who !== this.player && a.who !== this.partner) continue;  // al gewisseld
      if (a.hero) {
        const target = a.target.fainted ? this.aliveFoes()[0] : a.target;
        if (!target) continue;
        const restore = this.ctx(a.who, target);
        this.act(a.who, target, a.move, a.ally);
        // Super Combo en Thunder Shoot raken in een duo beide vijanden
        const other = this.aliveFoes().find(f => f !== target);
        if (a.move.spread && other && !a.who.fainted && a.who.stun === 0) {
          this.enemy = other;
          this.doAttack(a.who, other, a.move, undefined, 0, 1, false);
        }
        // Glove Punch: wisselen met de bank (geen bank = geen wissel)
        if (a.move.pivot && this.lastLanded && !a.who.fainted) {
          const b = this.bench();
          if (b.length) this.swapActive(a.who, b.length > 1 ? this.policy.next(this, b) : b[0]);
        }
        restore();
      } else {
        if (!this.heroes().length) break;
        let target = a.target.fainted || (a.target !== this.player && a.target !== this.partner) ? pick(this.rng, this.heroes()) : a.target;
        if (!target) continue;
        // Guard (Knuckles) vangt ook een klap op zijn partner op
        const guard = this.heroes().find(h => h !== target && h.guarding);
        if (guard) target = guard;
        const restore = this.ctx(target, a.who);
        this.act(a.who, target, a.move);
        restore();
      }
    }
    this.flinched.clear();
    for (const h of [this.player, this.partner]) if (h) h.guarding = false;
    for (const f of [...this.heroes(), ...this.foes]) if (f.superTurns > 0) f.superTurns--;
  }

  /** Zet `player` en `enemy` tijdelijk op deze held en vijand (zo werkt alle bestaande logica). Geeft een herstel-functie. */
  private ctx(hero: Fighter, foe: Fighter) {
    const p = this.player, q = this.partner;
    const swapped = hero === q;
    if (swapped) { this.partner = p; this.player = hero; }
    this.enemy = foe;
    return () => {
      if (!swapped) return;
      // de held kan intussen gewisseld zijn (Glove Punch): zet de nieuwe terug op de partner-plek
      const now = this.player;
      this.player = this.partner!;
      this.partner = now;
    };
  }

  /** Een team-move: een gratis bonus (kost geen beurt), de meter is daarna leeg. */
  private doTeamMove(lead: Fighter, mate: Fighter, tm: TeamMoveDef, target: Fighter) {
    this.teamGauge = 0;
    this.log.duo.teamMoves[tm.id] = (this.log.duo.teamMoves[tm.id] ?? 0) + 1;
    const targets = tm.both ? this.aliveFoes() : [target.fainted ? this.aliveFoes()[0] : target].filter(Boolean);
    const move: MoveDef = { id: tm.id, name: tm.name, power: Math.round(tm.power * (Battle.opts.teamPower ?? 1)), accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, team: true,
      alwaysCrit: tm.alwaysCrit, critDouble: tm.critDouble, ignoreDefBoost: tm.ignoreDefBoost, desc: '' };
    const restore = this.ctx(lead, targets[0] ?? target);
    for (const t of targets) {
      if (t.fainted) continue;
      this.enemy = t;
      if (tm.power > 0) this.doAttack(lead, t, move, undefined, 0, this.teamBless > 0 ? 1 + TEAM_BLESS_BONUS : 1, false);
      if (t.fainted) continue;
      for (const [k, v] of Object.entries(tm.targetStages ?? {})) t.raise(k as StageKey, v);
      if (tm.stunChance && this.rng() < tm.stunChance) t.stun = Math.max(t.stun, 1);
      if (tm.shock) { t.shocked = tm.shock; t.freshTurns.add('shocked'); }
    }
    restore();
    if (tm.skipTurn && !this.skipUsed) { this.skipUsed = true; for (const t of this.aliveFoes()) t.stun = Math.max(t.stun, 1); }
    for (const h of [lead, mate]) {
      if (h.fainted) continue;
      if (tm.heal) h.hp = Math.min(h.maxHp, h.hp + Math.ceil(h.maxHp * tm.heal));
      if (tm.recoil) { h.hp = Math.max(0, h.hp - Math.ceil(h.maxHp * tm.recoil)); if (h.fainted) this.stat(h).downs++; }
      if (tm.boost) h.gainBoost(tm.boost);
      if (tm.buff && h.def.id === tm.buff.who) for (const [k, v] of Object.entries(tm.buff.stages)) h.raise(k as StageKey, v);
    }
    if (tm.shield) this.buffs.shieldHit = true;
    if (tm.bless) this.teamBless = tm.bless;
  }

  private endOfTurnDuo() {
    for (const f of [...this.heroes(), ...this.aliveFoes()]) f.tickTurns();
    if (this.teamBless > 0) this.teamBless--;
    for (const e of this.aliveFoes()) {
      if (e.def.trait === 'piggyBank' && !Battle.opts.noTraits && e.stages.def < PIGGY_MAX_DEF) e.raise('def', 1);
      if (e.elite === 'enraged') e.raise('atk', 1);
      regenTick(e);
      if (!Battle.opts.noTraits) {
        const ev = traitEndOfTurn(e, this.rings);
        this.rings -= ev.stole;
        // Slot vlucht: hij is weg (geen EXP of rings voor hem)
        if (ev.fled) { e.fled = true; e.hp = 0; }
      }
    }
    for (const p of this.heroes()) {
      if (p.poison > 0) { p.hp = Math.max(0, p.hp - poisonDamage(p)); p.poison--; if (p.fainted) { this.stat(p).downs++; continue; } }
      const burn = this.fieldEffect?.burn;
      if (burn && p.def.passive?.id !== 'lifeform') { p.hp = Math.max(0, p.hp - Math.max(1, Math.floor(p.maxHp * burn))); if (p.fainted) this.stat(p).downs++; }
    }
  }

  // ------------------------------------------------------------------ gewonnen
  private winWave(extraFoes: Fighter[] = []) {
    if (this.player.def.passive?.id === 'speedster' && !this.player.fainted) this.player.raise('spd', 1);
    // duo: de tweede vijand telt ook voor EXP en rings
    const extra = Battle.opts.duoReward ?? DUO_SECOND_REWARD;
    for (const e of extraFoes) {
      this.rings += Math.round(waveRings(this.wave, 'normal') * extra * (e.def.trait === 'piggyBank' && !Battle.opts.noTraits ? 2 : 1) * (this.waveMagnet ? 1 + MAGNET_BONUS : 1));
      if (e.stolen) this.rings += Math.round(e.stolen * THIEF_BONUS);
      const x = Math.round((e.def.expYield + e.level * 3) * extra);
      if (x <= 0) continue;
      if (!this.player.fainted) this.player.gainExp(x);
      this.teamExp(x);
    }
    const kind = isBossWave(this.wave) ? 'boss' : this.elite ? 'elite' : 'normal';
    this.minTier = this.alarmWave && !this.rival ? 'uncommon' : 'common';
    const piggy = this.enemy.def.trait === 'piggyBank' && !Battle.opts.noTraits ? 2 : 1;
    this.rings += Math.round(waveRings(this.wave, kind) * piggy * (this.waveMagnet ? 1 + MAGNET_BONUS : 1));
    if (this.enemy.stolen) this.rings += Math.round(this.enemy.stolen * THIEF_BONUS);
    const exp = this.enemy.def.expYield + this.enemy.level * 3;
    this.player.gainExp(exp);
    this.teamExp(exp);
    if (isBossWave(this.wave)) {
      this.party.forEach(f => { f.stages = emptyStages(); f.sashUsed = false; });
      this.fieldCleared = false;
      this.bossRecovery();
      if (this.emeralds < EMERALDS.length) this.emeralds++;
    }
    if (this.charFoe && !this.party.some(f => f.def.id === this.enemy.def.id)) {
      const newbie = new Fighter(this.enemy.def.id, this.enemy.level);
      newbie.field = { ...this.player.field };
      if (this.party.length < MAX_PARTY) { this.party.push(newbie); this.stat(newbie); }
      else {
        const out = this.policy.recruit(this, newbie);
        if (out >= 0) {
          const gone = this.party[out];
          this.party[out] = newbie;
          this.stat(newbie);
          this.stat(gone).level = gone.level;
          if (gone === this.player) this.player = newbie;
        }
      }
    }
    const share = expShareAfter(this.wave);
    if (share > this.expShare) this.expShare = share;
    if (this.player.fainted) {
      const alive = this.party.filter(f => !f.fainted);
      if (!alive.length) return;
      this.switchTo(alive.length > 1 ? this.policy.next(this, alive) : alive[0]);
    }
    if (this.wave % 10 === 0) {
      const alive = this.party;
      this.log.levels.push({ wave: this.wave, team: alive.reduce((n, f) => n + f.level, 0) / alive.length, foe: this.enemy.level });
    }
    this.rewards();
  }

  private teamExp(exp: number) {
    const fought = this.party.filter(f => f !== this.player && !f.fainted && this.waveFighters.has(f));
    const bench = this.party.filter(f => f !== this.player && !f.fainted && !this.waveFighters.has(f));
    const rate = benchExpRate(this.expShare, this.emeralds);
    const share = Math.max(1, Math.floor(exp * rate));
    for (const f of fought) f.gainExp(exp);
    if (rate > 0) for (const f of bench) f.gainExp(share);
  }

  private bossRecovery() {
    if (isMainBossWave(this.wave)) {
      this.party.forEach(f => { f.hp = f.maxHp; f.boost = Math.max(f.boost, MAIN_BOSS_BOOST); });
      return;
    }
    for (const f of this.party) {
      if (f.fainted) f.hp = Math.max(1, Math.ceil(f.maxHp * BOSS_REVIVE_HP));
      else if (f.hp < f.maxHp * ZONE_BOSS_HEAL) f.hp = Math.max(f.hp, Math.ceil(f.maxHp * ZONE_BOSS_HEAL));
    }
  }

  rewardCtx(): RewardCtx {
    return {
      player: this.player, party: this.party, wave: this.wave, buffs: this.buffs,
      nextIsBoss: isBossWave(this.wave + 1), gainRings: n => { this.rings += n; },
    };
  }

  private rewards() {
    const choices = rollRewards(this.rewardCtx(), 3, this.rng, this.minTier, isBossWave(this.wave) ? BOSS_TIER_ODDS : TIER_ODDS);
    // eerst de shop (zoals een speler meestal doet: healen voor je kiest), dan de reward
    for (const { item, target } of this.policy.shop(this, shopStock(this.wave))) {
      if (this.rings < item.price!) continue;
      if (!target && bagCount(this.bag) >= BAG_SIZE) continue;
      this.rings -= item.price!;
      this.log.bought[item.id] = (this.log.bought[item.id] ?? 0) + 1;
      if (target) item.use(target);
      else this.bag[item.id] = (this.bag[item.id] ?? 0) + 1;
    }
    const { i, target } = this.policy.reward(this, choices);
    choices[i].apply(this.rewardCtx(), target);
    this.log.picks[choices[i].id] = (this.log.picks[choices[i].id] ?? 0) + 1;
    this.minTier = 'common';
  }
}
