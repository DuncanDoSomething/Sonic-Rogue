// ---------------------------------------------------------------------------
// Balans-simulatie: een hele run zonder beeld, met dezelfde regels als BattleScene.ts.
// Alleen de logica (geen animaties, teksten of geluid). Verandert er iets aan de regels in de
// BattleScene, pas het dan hier ook aan; de getallen zelf komen uit src/data, dus tweaks daar
// gaan vanzelf mee.
//
// De keuzes van de speler (welke move, wie erin, welke reward) maakt een `Policy` (zie policy.ts).
// ---------------------------------------------------------------------------
import {
  BLESS_BONUS, BLESS_TURNS, GUARDIAN_TURNS, GUARDIAN_TAKEN, BOOST_ON_HIT, BOSS_DEF_MAX, chaoCareBench, CHAO_CARE_HEAL, FIGHTER_TYPES, FLINCH_CHANCE,
  Fighter, FIGHTERS, HEROES, DEBRIS_TAKEN, MAX_DEBRIS, liftDebris, psychoStat, startStorm, usesDebris, MAX_BOOST, MAX_PARTY, MOVES, MoveDef, LIFEFORM_KO_BOOST, RIVAL_HEROES, isCharFoe, drainOf, patternMove, rivalMove, koMove, EMERL, emerlDef, EMERL_COPY_MAX, EXP_SHARE_STEPS, rivalCounter, canStun, hitCount, FORMS, MARK_BONUS, SUPER_VULNERABLE, isDebuffed, type CounterId, SASH_MIN_HP, dodgeChance, StageKey, ULT_CHAIN_MAX,
  benchExpRate, calcHit, emptyStages, expShareAfter, shieldCap, FINAL_PHASE_TYPES, finalPhaseFor, enterFinalPhase,
  CHARGE_MULT, COUNTERS, stagesAfterSwitch, shieldRage, banditCharge, stealBoost, BANDIT_START, BANDIT_CHANCE, FREEZE_TURNS, chargeMult, luckyExtraChance, drawCard, CARD_HEAL, CARD_BOOST, CHEER_MAX, ALL_IN_HEAL, SPIKE_TAKEN, TEAM_GUARD_HITS, HEAT_GIFT_MAX, HUG_SHIELD_MAX, isGuardian, GUARDIAN_MAX_ATK, GUARDIAN_SURVIVE_CHANCE, RIVAL_REVIVE_ATK, applyRival, applyFoeKit, sabotageStat, THUNDER_SPLIT, chaoRevival, ironWill, rivalOptions, PIGGY_MAX_DEF, poisonDamage, shellHit, spikeRecoil, traitMove, traitEndOfTurn, mirrorReflect, THIEF_BONUS, hardenHit,
} from '../src/data/fighters';
import {
  EMERALDS, MAIN_BOSS_BOOST, MAIN_BOSS_SHIELDS, SHADOW_BOSS_HP, ZONE_BOSS_SHIELDS, ZoneEffect,
  foeMods, INTRO_BOSS, INTRO_BOSS_MODS, MACHINE_COUNTER, START_RINGS, isBossWave, isEliteWave, isMainBossWave, mainBossFor, rivalChance, rivalLevelBonus, rollZoneOrder, zoneForWave, isFinalWave, FINAL_BOSS_SHIELDS, FINAL_BOSS_HP, FINAL_BOSS_ATK,
  rollZoneBosses, zoneBossFor, extraZoneBoss, FIRST_RIVAL_LEVEL_DOWN,
  levelCap,
  foeLevelFor, waveInZone,
} from '../src/data/zones';
import { CALM_KINDS, CALM_TURNS } from '../src/data/zoneFx';
import { BOSS_TIER_ODDS, HAMMER_CRIT, MAGNET_BONUS, RewardCtx, RewardDef, RunBuffs, SHIELD_FACTOR, TIER_ODDS, Tier, emptyBuffs, rollRewards } from '../src/data/rewards';
import { DUO_FOE_HP, DUO_SECOND_REWARD, TEAM_BLESS_BONUS, TEAM_GAUGE_MAX, duoChance, soloPower, teamMoveFor, type TeamMoveDef } from '../src/data/duo';
import { rewardRings, ringBag, BAG_SIZE, ITEMS, ITEMS_PER_FIGHT, ItemDef, bagCount, shopStock, HEAL_FACTOR } from '../src/data/items';
import { PAR, TIME_ATTACK_PAR, waveRank, zonePay, type FightKind, type Rank } from '../src/data/ranks';
import { SIGIL_PER, STAR_POST_HEAL, DISCOUNT, FAKE_EMERALD_MONITORS, SCARF_HEAT, GOGGLES_DMG, SHIELD_RELIC_BOOST, SHIELD_RELIC_TAKEN, SHARD_NONE, SHARD_PER, SHARD_TAKEN, REPLICA_PER, inhibitorDmg, RELICS, RELIC_LIST, RelicDef, rollEggman, rollRelics, rubySteps, rubyHit, RUBY_DMG, RUBY_GUARD, setLevel, startChoices } from '../src/data/relics';
import { CORE_BOOST, CRIT_LENS, ECHO_PART, EXP_CHARM, IMPACT_FLINCH, REWARDS, SIGNAL_DUO, SUPER_EXP, bossTicket, canEcho, echoOf, tickWaveBuffs } from '../src/data/rewards';
import type { Wallet } from '../src/data/training';

export type Rng = () => number;
/** Uit het veld: alle stages terug naar 0 (Amy houdt haar ATK). Stun, gif en ijs gaan mee naar de bank. */
function dropStages(f: Fighter, keepRaises = false) {
  f.stages = stagesAfterSwitch(f, keepRaises);
  f.glovesDef = 0;
  f.dodged = false;
  f.leaveForm();
}
const raisesOf = (f: Fighter) => (Object.entries(f.stages) as Array<[StageKey, number]>).filter(([, v]) => v > 0);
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
const isAttack = (m: MoveDef) => (m.power > 0 || !!m.scaling || !!m.boostAll) && !m.heal && !m.teamHeal && !m.guard && !m.charge;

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
  reward(b: Battle, choices: RewardDef[]): { i: number; target?: Fighter; move?: string };
  /** Shop na de rewards: welke items kopen en voor wie (undefined = in de tas). */
  shop(b: Battle, stock: ItemDef[]): Array<{ item: ItemDef; target?: Fighter }>;
  /** Rival verslagen en hij wil meedoen: wie gaat er weg (index), of -1 = niet. */
  recruit(b: Battle, newbie: Fighter): number;
  /** Duo battle: op welke vijand valt deze held aan? */
  target(b: Battle, hero: Fighter, foes: Fighter[]): Fighter;
  /** Duo battle: de team-meter is vol. De team-move nu gebruiken (en op wie)? undefined = niet. */
  teamMove(b: Battle, tm: TeamMoveDef, heroes: Fighter[], foes: Fighter[]): Fighter | undefined;
  /** Welke relic (index), of -1 = overslaan. */
  relic(b: Battle, options: RelicDef[], eggman: boolean): number;
  /** De training in de Sonic Factory (begin van elke zone): moves kopen met rings en tickets (training.ts). */
  train?(b: Battle, wallet: Wallet): void;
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
  /** hoe vaak elke rank (S/A/B/C) */
  ranks?: Record<string, number>;
  rivals: Array<{ wave: number; id: string; won: boolean }>;
  /** level van je team (gemiddeld) per 10 waves, en het level van de vijand */
  levels: Array<{ wave: number; team: number; foe: number }>;
  /** duo battles: hoeveel, hoeveel gewonnen, en welke team-moves (en hoe vaak) */
  byZone: Record<number, { n: number; turns: number; long: number; hpLost: number }>;
  duo: { waves: number; won: number; teamMoves: Record<string, number>; gaugeAtEnd: number; soloMoves?: number };
  /** relics aan het eind van de run (in de volgorde waarin je ze kreeg) */
  relics: string[];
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
  /** Chao Army: nog zoveel beurten geen slecht zone-effect (`calmFresh`: de beurt van de ultimate telt niet mee) */
  zoneCalm = 0;
  calmFresh = false;
  fieldEffect?: ZoneEffect;
  rivalsMet: string[] = [];
  // per wave
  rival = false;
  /** rank per wave (src/data/ranks.ts): de waves van deze zone, uitbetaald aan het begin van de volgende */
  zoneRanks: Rank[] = [];
  private waveHurt = false;
  /** was deze wave een duo (de duo staat al uit als winWave de rank telt) */
  private waveDuo = false;
  private downsAtStart = 0;
  elite = false;
  charFoe = false;
  foeUltUsed = false;
  /** wie rival-Tails met Thunder Shoot verdoofde: alleen voor die beurt */
  ultStun?: Fighter;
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
  teamBlessBonus = TEAM_BLESS_BONUS;
  /** Chaos Meteor liet de vijanden al een beurt overslaan. */
  skipUsed = false;
  log: RunLog;
  // relics (zie src/data/relics.ts en BattleScene)
  relics: string[] = [];
  relicState: { lifeBelt?: number; melody?: number; flyDmg?: number; speedExtra?: number; chaoEgg?: number; timeAttack?: number; capsule?: number; lastBoss?: string; heatGift?: number; emerlMove?: string } = {};
  emerlUses: Record<string, number> = {};
  emerlDrained = false;
  private emerlSafe() { return this.enemy?.def.id === EMERL && this.wave <= 10; }
  rv = { speedShoes: false, spring: false, melody: false, timeStone: false, powerGloves: false, turns: 0, ruby: false, lightShield: false, flame: false, shield: false, goggles: false };
  timeStopped = new Set<Fighter>();
  gloveSpringFor?: Fighter;
  lastCrit = false;
  has(id: string) { return this.relics.includes(id); }
  set(t: 'speed' | 'fly' | 'power') { return setLevel(this.relics, t); }
  emeraldPower() { return this.emeralds + (this.has('emeraldReplica') ? 1 : 0); }
  bagSize() { return BAG_SIZE + (this.has('tailsToolbox') ? (this.wave > 20 ? 2 : 1) : 0); }
  itemsPerFight() { return ITEMS_PER_FIGHT + (this.has('tailsToolbox') ? 1 : 0); }

  /** Experimenten met regels die niet in src/data staan (zie run.ts --exp). */
  static opts: { noCatch?: boolean; eggPick?: string; noRelics?: boolean; noEggman?: boolean; noStartRelic?: boolean; giveRelics?: string[]; randomRelics?: boolean; noCounters?: boolean; duoReward?: number; noDuo?: boolean; duoMult?: number; duoHp?: number; gaugeMax?: number; noSoloTeam?: boolean; soloFree?: boolean; teamPower?: number; bossRandomType?: boolean; eggmanLevel?: number; introBoss?: string; introMods?: { hp: number; atk: number }; introCounter?: CounterId; noMachine?: boolean; noRage?: boolean; noSash?: boolean; sashMin?: number; dodge?: [number, number]; noTraits?: boolean; tankNoShell?: boolean; extraMult?: number; oldRivals?: boolean; rivalShields?: number; noRivalTraits?: boolean; onlyTrait?: string; noRivalLevel?: boolean; noCap?: boolean; lateRivalMult?: number; guardMax?: number; sashChance?: number; badnikHp?: number; badnikAtk?: number; endless?: boolean; roboHp?: number; roboLevel?: number; roboAtk?: number } = {};

  constructor(partyIds: string[], private policy: Policy, seed: number, private maxWave = 200) {
    this.rng = seeded(seed);
    this.party = partyIds.map(id => new Fighter(id, 5));
    this.player = this.party[0];
    this.zoneOrder = rollZoneOrder(this.rng);
    this.zoneBosses = rollZoneBosses(this.rng);
    this.log = {
      party: partyIds, reached: 0, lostTo: '', lostKind: 'none', per: {}, fights: {}, bosses: [], rivals: [], levels: [], picks: {}, bought: {}, itemsUsed: 0,
      byZone: {}, duo: { waves: 0, won: 0, teamMoves: {}, gaugeAtEnd: 0 }, relics: [],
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
    // start-relic: 1 uit 4 (Tails' keuze), of een vaste set voor een experiment
    for (const id of Battle.opts.giveRelics ?? []) this.addRelic(id);
    // (de startkeuze is willekeurig: de policy kan starters niet goed vergelijken, zo komt elke starter even vaak voor)
    if (!Battle.opts.noRelics && !Battle.opts.noStartRelic && !Battle.opts.giveRelics) { const o = startChoices(this.party.map(f => f.def.id), this.rng); this.addRelic(o[Math.floor(this.rng() * o.length)].id); }
    while (this.wave <= this.maxWave) {
      const won = this.playWave();
      if (!won) break;
      // classic: Super Egg Robo Z op wave 90 verslagen = run gewonnen
      if (isFinalWave(this.wave) && !Battle.opts.endless) { this.log.won = true; this.wave++; break; }
      this.wave++;
    }
    this.log.reached = this.wave;
    this.log.relics = [...this.relics];
    this.log.duo.gaugeAtEnd = this.teamGauge;
    for (const f of this.party) this.stat(f).level = f.level;
    return this.log;
  }

  // ------------------------------------------------------------------ wave
  /** De Sonic Factory aan het begin van elke zone (en van de run): de policy traint (training.ts). */
  private training() {
    const wallet: Wallet = { rings: this.rings, tickets: { train: this.buffs.trainTickets, gold: this.buffs.goldTickets } };
    this.policy.train?.(this, wallet);
    this.rings = wallet.rings;
    this.buffs.trainTickets = wallet.tickets.train;
    this.buffs.goldTickets = wallet.tickets.gold;
  }

  /** Hoe vaak ging je team al KO (voor de C). */
  private downsNow() { return this.party.reduce((n, f) => n + this.stat(f).downs, 0); }
  /** De par van dit gevecht, zoals in de game (BattleScene.parNow). */
  private parNow() {
    const kind: FightKind = isFinalWave(this.wave) && !Battle.opts.endless ? 'final' : isMainBossWave(this.wave) ? 'mainBoss'
      : this.isBoss || this.rv.ruby || this.alarmWave ? 'boss' : this.rival ? 'rival' : this.waveDuo ? 'duo' : this.elite ? 'elite' : 'normal';
    return PAR[kind] + (this.has('timeAttack') ? TIME_ATTACK_PAR : 0);
  }
  /** Een zone is klaar: de rings van je ranks (en de Ring Bank) erbij, vóór de training. */
  private payZone() {
    if (!this.zoneRanks.length) return;
    const zone = Math.ceil((this.wave - 1) / 10);
    const mult = (this.has('shovelClaw') ? 1.2 : 1) * (this.has('lightShield') && zone > 1 ? 1.1 : 1);
    this.rings += zonePay(this.zoneRanks, zone, this.rings, mult).total;
    this.zoneRanks = [];
  }

  private startWave() {
    // (de training gaat pas na zone 1 open: niet bij het begin van de run)
    if (waveInZone(this.wave) === 1) { this.payZone(); if (this.wave > 1) this.training(); }
    this.waveHurt = false;
    this.waveDuo = false;
    this.downsAtStart = this.downsNow();
    this.party.forEach(f => {
      // stun, gif, ijs en verlaagde stats blijven hangen tot een Cure Ring of de zone-boss
      f.evade = 0; f.psychoDone = false; f.windup = ''; f.guarding = false; f.lastMove = '';
      if (isGuardian(f)) f.stages.atk = Math.min(0, f.stages.atk);   // Guardian: zijn ATK geldt per wave
      if (f.glovesDef) { f.stages.def -= f.glovesDef; f.glovesDef = 0; }
    });
    this.stunUsed.clear();
    this.gift = 0;
    this.teamGuard = 0; this.tagged = false; this.treasure = false;
    this.itemsUsed = 0;
    this.waveShield = this.buffs.shieldWaves > 0;
    if (this.waveShield) this.buffs.shieldWaves--;
    this.dodgeFirst = this.buffs.dodgeNext || this.buffs.dodgeWaves > 0;
    this.buffs.dodgeNext = false;
    if (this.buffs.dodgeWaves > 0) this.buffs.dodgeWaves--;
    this.waveMagnet = this.buffs.magnetWaves > 0;
    if (this.waveMagnet) this.buffs.magnetWaves--;
    this.alarmWave = this.buffs.eliteNext && !isBossWave(this.wave) && !isEliteWave(this.wave);
    if (this.alarmWave) this.buffs.eliteNext = false;
    this.rv = { speedShoes: true, spring: true, melody: true, timeStone: true, powerGloves: true, turns: 0, ruby: false, lightShield: true, flame: true, shield: false, goggles: true };
    this.timeStopped.clear(); this.gloveSpringFor = undefined;
    if (this.alarmWave) this.rv.ruby = true;
    const zone = zoneForWave(this.wave, this.zoneOrder);
    const boss = isBossWave(this.wave);
    const finalBoss = boss && isFinalWave(this.wave) && !Battle.opts.endless;
    const challenge = this.has('rivalsChallenge') && !boss && this.wave > 10 ? 0.1 : 0;
    const rivalId = this.wave === 5 || (this.wave === 85 && !Battle.opts.endless) ? EMERL : !finalBoss && this.rng() < rivalChance(this.wave) * (this.wave % 10 === 5 ? 1 : (Battle.opts.lateRivalMult ?? 1)) + challenge ? this.pickRival() : undefined;
    this.emerlUses = {}; this.emerlDrained = false;
    if (rivalId === EMERL) {
      const mates = this.party.filter(f => !f.fainted && f !== this.player);
      FIGHTERS[EMERL] = emerlDef((this.wave <= 10 || !mates.length ? this.player : pick(this.rng, mates)).def.id);
    }
    this.rival = !!rivalId;
    if (this.rival) this.rv.ruby = false;
    const ruby = this.rv.ruby;
    this.elite = false;
    const mainBoss = boss && isMainBossWave(this.wave);
    const id = rivalId ?? (finalBoss ? 'eggrobo' : mainBoss ? mainBossFor(this.wave, this.party.map(f => f.def.id), this.rng) : boss ? (this.wave <= 10 && Battle.opts.introBoss) || zoneBossFor(this.wave, this.zoneBosses) : ruby ? extraZoneBoss(this.wave, this.zoneBosses, this.relicState.lastBoss, this.rng) : pick(this.rng, zone.enemies));
    if ((boss && !mainBoss && !finalBoss) || ruby) this.relicState.lastBoss = id;
    this.enemy = new Fighter(id, foeLevelFor(this.wave, !!(boss || this.elite || ruby)) + (rivalId && !Battle.opts.noRivalLevel ? rivalLevelBonus(this.wave) : 0));
    this.charFoe = isCharFoe(id);
    {
      const m = foeMods(this.wave, this.charFoe ? 'rival' : boss || ruby ? 'boss' : 'badnik');
      this.enemy.statMult = m.stat; this.enemy.hpMult = m.hp; this.enemy.atkMult = m.atk; this.enemy.spdMult = m.spd;
      if (!this.charFoe && !boss && !ruby) { if (Battle.opts.badnikHp) this.enemy.hpMult = Battle.opts.badnikHp; if (Battle.opts.badnikAtk) this.enemy.atkMult = Battle.opts.badnikAtk; }
      if (boss && id === INTRO_BOSS && this.wave <= 10) { const im = Battle.opts.introMods ?? INTRO_BOSS_MODS; this.enemy.hpMult *= im.hp; this.enemy.atkMult *= im.atk; }
      this.enemy.hp = this.enemy.maxHp;
    }
    this.waveFighters = new Set([this.player]);
    this.foeUltUsed = false;
    this.ultStun = undefined;
    this.foeBless = 0;
    if (this.charFoe && boss) { applyFoeKit(this.enemy); this.enemy.hpMult = SHADOW_BOSS_HP * foeMods(this.wave, 'boss').hp; this.enemy.hp = this.enemy.maxHp; }
    if (boss) this.enemy.segments = finalBoss ? FINAL_BOSS_SHIELDS : mainBoss ? MAIN_BOSS_SHIELDS : ZONE_BOSS_SHIELDS;
    if (ruby) this.enemy.segments = ZONE_BOSS_SHIELDS;
    if (boss || ruby) this.enemy.stageCap = { def: BOSS_DEF_MAX };
    if (finalBoss) {
      this.enemy.phase = 1; this.enemy.typeOverride = FINAL_PHASE_TYPES[0];
      if (Battle.opts.roboLevel) this.enemy.level += Battle.opts.roboLevel;
      this.enemy.hpMult = Battle.opts.roboHp ?? FINAL_BOSS_HP;
      this.enemy.atkMult = Battle.opts.roboAtk ?? FINAL_BOSS_ATK;
      this.enemy.hp = this.enemy.maxHp;
    }
    if (Battle.opts.noTraits) { this.enemy.shell = false; }
    if (Battle.opts.noCounters) this.enemy.counters = [];
    this.updateAuras();
    if (rivalId) {
      this.rivalsMet.push(rivalId);
      if (!Battle.opts.noCounters && this.wave > 10) {
        const c = rivalCounter(this.party.map(f => f.def.id), this.lastRivalCounter, this.rng);
        if (c) { this.enemy.counters = [c]; this.lastRivalCounter = c; }
      }
      if (!Battle.opts.oldRivals) {
        applyRival(this.enemy);
        if (rivalId === EMERL && this.wave > 10 && this.relicState.emerlMove && !this.enemy.moves.includes(this.relicState.emerlMove)) this.enemy.extraMoves.push(this.relicState.emerlMove);
        if (this.has('rivalsChallenge')) this.enemy.segments += 1;
        if (Battle.opts.rivalShields !== undefined) this.enemy.segments = Battle.opts.rivalShields;
        if (Battle.opts.noRivalTraits) { this.enemy.rivalTrait = undefined; this.enemy.stages.atk = 0; this.enemy.sashUsed = false; }
        if (Battle.opts.onlyTrait && this.enemy.rivalTrait !== Battle.opts.onlyTrait) { this.enemy.rivalTrait = undefined; this.enemy.stages.atk = 0; this.enemy.sashUsed = false; }
      }
      // de rival in zone 1 is zachter: geen counter-trait (zie hierboven) en 2 levels lager
      if (this.wave <= 10) { this.enemy.level = Math.max(1, this.enemy.level - FIRST_RIVAL_LEVEL_DOWN); this.enemy.hp = this.enemy.maxHp; }
    }
    if (id === 'eggman' && !Battle.opts.noCounters && !Battle.opts.noMachine) {
      const mc = (this.wave <= 10 && Battle.opts.introCounter) || MACHINE_COUNTER[zone.id];
      if (mc && !this.enemy.has(mc)) this.enemy.counters.push(mc);
    }
    if ((boss || ruby || rivalId) && this.has('emeraldReplica')) {
      this.enemy.segments += 1;
      const extra = (Object.keys(COUNTERS) as CounterId[]).filter(c => !this.enemy.has(c));
      if (extra.length) this.enemy.counters.push(pick(this.rng, extra));
    }
    if (id === 'eggman' || (boss && !mainBoss && Battle.opts.bossRandomType)) this.enemy.typeOverride = pick(this.rng, FIGHTER_TYPES);
    if (id === 'eggman' && Battle.opts.eggmanLevel) { this.enemy.level += Battle.opts.eggmanLevel; this.enemy.hp = this.enemy.maxHp; }
    this.applyZoneEffect(this.zoneCalm > 0 || finalBoss ? undefined : zone.effect);
    // Battle Style "Switch" (standaard): gratis wisselen voor elke wave behalve de eerste
    if (this.wave > 1 && this.party.filter(f => !f.fainted).length > 1) {
      const to = this.policy.preWave(this);
      if (to !== this.player && !to.fainted) this.switchTo(to);
    }
    this.duo = false; this.partner = undefined; this.foes = []; this.teamBless = 0; this.skipUsed = false;
    if (!boss && !ruby && !this.rival && !this.elite && !Battle.opts.noDuo && this.party.filter(f => !f.fainted).length >= 2 && this.rng() < duoChance(this.wave) * (Battle.opts.duoMult ?? 1) * (this.buffs.signal > 0 ? SIGNAL_DUO : 1)) {
      this.startDuo(zone.enemies);
    }
    this.chaoCare();
    this.relicWaveStart();
    if (this.rival && this.enemy.rivalTrait === 'boostBandit') stealBoost(this.enemy, this.player, BANDIT_START);
    // rival-truc: Head Start (gratis aanval)
    if (this.rival && this.enemy.rivalTrait === 'headStart') {
      const move = this.pickEnemyMove();
      this.enemy.chargeReady = this.enemy.charged;
      this.act(this.enemy, this.player, move);
    }
  }

  private applyZoneEffect(effect?: ZoneEffect) {
    for (const f of this.party) {
      f.field = emptyStages();
      if (!this.has('sunglasses')) for (const [k, v] of Object.entries(effect?.stages ?? {})) f.field[k as StageKey] = v;
    }
    this.fieldEffect = effect;
  }

  // ------------------------------------------------------------------ relics
  addRelic(id: string) {
    if (!RELICS[id] || this.relics.includes(id)) return;
    this.relics.push(id);
    if (id === 'chaoEgg') this.relicState.chaoEgg = 0;
    if (id === 'fakeEmerald') this.rings += rewardRings(this.wave, FAKE_EMERALD_MONITORS);
    if (id === 'inhibitorRings') this.party.forEach(f => { f.boostMoved = 0; });
    if (id === 'sunglasses') this.applyZoneEffect(this.fieldEffect);
    this.applyRelicStats();
  }
  /** Relic-keuze (de policy kiest). */
  private offer(options: RelicDef[], eggman: boolean) {
    if (!options.length) return;
    const i = Battle.opts.randomRelics ? Math.floor(this.rng() * options.length) : this.policy.relic(this, options, eggman);
    if (i >= 0) this.addRelic(options[i].id);
  }
  applyRelicStats() {
    for (const f of this.party) {
      f.critFlat = CRIT_LENS * this.buffs.critLens;
      f.core = Object.fromEntries((['atk', 'def', 'spd'] as const).map(k => [k, this.buffs.cores[k] > 0 ? 1 + CORE_BOOST : 1]));
      f.ultMinus = this.has('crystalRing') ? 1 : 0;
      f.basicGainPlus = this.has('badnikBattery') ? 1 : 0;
      f.chanceMult = this.has('airNecklace') ? 1.5 : 1;
      f.spdCrit = this.has('airShoes') ? 0.05 : 0;
      f.hpMult = (this.has('darkGaiaShard') ? 0.85 : 1) * (this.has('mimicChip') ? 0.5 : 1);
      f.hp = Math.min(f.hp, f.maxHp);
    }
  }
  private relicWaveStart() {
    this.applyRelicStats();
    const rk = this.has('phantomRuby') ? rubyHit(this.rng) : undefined;
    if (rk) for (const f of this.party) f.stages[rk] = 0;
    const field = this.duo ? this.heroes() : [this.player];
    const team = this.party.filter(f => !f.fainted);
    if (this.has('trainingWeights')) for (const f of team) { if (this.wave <= 30) { if (f.stages.spd <= 0) f.stages.spd = Math.min(f.stages.spd, -1); } else f.stages.spd = Math.max(f.stages.spd, 1); }
    const ta = Math.min(3, Math.floor((this.relicState.timeAttack ?? 0) / 10));
    if (this.has('timeAttack') && ta > 0) for (const f of team) f.stages.spd = Math.max(f.stages.spd, ta);
    if (this.has('bubbleShield') && this.wave > 10 && this.rng() < 0.5) this.buffs.shieldHit = true;
    if (this.has('eggEngine') && this.wave % 2 === 0 && this.rng() < 0.5) for (const f of field) if (!f.fainted) f.gainBoost(MAX_BOOST);
    const big = isBossWave(this.wave) || this.rv.ruby || !!this.rival;
    for (const f of this.party) f.counters = [];
    if (this.has('dashPanel') && big && !this.player.fainted) this.player.gainBoost(1);
    if (this.has('mimicChip') && big) { const t = [...new Set(this.foesUp().flatMap(f => f.counters))]; for (const f of this.party) f.counters = [...t]; }
    // Ancient Light: de sim kiest altijd Attack
    if (this.has('ancientLight') && big) for (const f of field) if (!f.fainted) f.raise('atk', 3);
  }
  /** Air Necklace: kansen van je team x1,5 */
  teamChance(att: Fighter, p: number) { return this.party.includes(att) && this.has('airNecklace') ? Math.min(1, p * 1.5) : p; }
  private hpTick(f: Fighter) { if (this.has('lifeBelt') && this.party.includes(f)) this.relicState.lifeBelt = Math.min(50, (this.relicState.lifeBelt ?? 0) + 1); }
  private onHealed(f: Fighter, h: number) {
    if (h <= 0 || !this.party.includes(f)) return;
    this.hpTick(f);
    if (this.set('fly') >= 3) f.healBuff = 2;
    const foe = this.foesUp()[0];
    if (this.has('healingRing') && foe && foe.hp > 1) foe.hp -= Math.min(foe.hp - 1, Math.max(1, Math.floor(this.rings * 0.02)));
  }
  private heal(f: Fighter, amount: number) {
    const h = Math.min(f.maxHp - f.hp, Math.ceil(amount * this.healFactor()));
    if (h <= 0 || f.fainted) return;
    f.hp += h;
    this.onHealed(f, h);
  }
  /** Begin van een beurt: Thunder Shield, Fly Set (5), Speed Set (5) */
  private turnStart() {
    const heroes = (this.duo ? this.heroes() : [this.player]).filter(f => !f.fainted);
    const foe = this.foesUp()[0];
    if (!foe) return;
    for (const f of heroes) {
      if (this.has('cyanSigil') && usesDebris(f) && f.debris < MAX_DEBRIS) f.debris++;
      if (this.has('thunderShield')) for (const k of Object.keys(f.stages) as StageKey[]) if (f.stages[k] < 0) { foe.raise(k, f.stages[k]); f.stages[k] = 0; }
      if (this.set('fly') >= 5) {
        const open = (['atk', 'def', 'spd', 'acc'] as StageKey[]).filter(k => f.stages[k] > -6);
        if (open.length) { f.raise(pick(this.rng, open), -1); this.relicState.flyDmg = (this.relicState.flyDmg ?? 0) + 2; }
      }
    }
    if (this.set('speed') >= 5 && heroes.some(f => f.spd > foe.spd) && (this.relicState.speedExtra ?? 0) < 3 && this.rng() < 0.1) {
      this.relicState.speedExtra = (this.relicState.speedExtra ?? 0) + 1;
      for (const f of this.foesUp()) this.timeStopped.add(f);
    }
  }
  private statusTurns(tgt: Fighter, n: number) { return this.party.includes(tgt) && this.has('antidote') ? Math.max(1, n - 1) : n; }
  private relicDamage(att: Fighter, tgt: Fighter, move: MoveDef) {
    // alle procenten tellen op (zoals in de game); alleen de echte "2x" van Flame Shield vermenigvuldigt
    let m = 1;
    if (this.has('phantomRuby')) m += RUBY_DMG * rubySteps(att.stages);
    if (this.has('emeraldReplica')) m += REPLICA_PER * this.emeraldPower();
    if (this.has('flameRing')) m += 0.2;
    if (this.has('lifeBelt')) m += (this.relicState.lifeBelt ?? 0) / 100;
    m += (this.relicState.flyDmg ?? 0) / 100;
    if (att.healBuff > 0 && this.set('fly') >= 3) m += 0.1;
    if (this.has('eggAnchor')) m += 0.1 * Math.max(0, tgt.stage('spd') - att.stage('spd'));
    if (this.has('inhibitorRings') && att.def.id === 'shadow') m += inhibitorDmg(att.boostMoved);
    if (this.has('cyanSigil') && usesDebris(att)) m += SIGIL_PER * att.debris;
    if (this.gloveSpringFor === att && isAttack(move)) { this.gloveSpringFor = undefined; m += 0.3; }
    if (this.has('ridersGoggles') && isAttack(move) && this.rv.goggles) { this.rv.goggles = false; m += GOGGLES_DMG; }
    if (this.has('ringEnergy')) m += Math.min(0.5, Math.floor(this.rings / 25) * 0.01);
    if (this.has('masterShard')) m += this.emeraldPower() === 0 ? SHARD_NONE : SHARD_PER * this.emeraldPower();
    if (this.has('flameShield') && this.wave > 10) m += 0.25;
    if (this.has('animalCapsule')) m += 0.03 * Math.floor((this.relicState.capsule ?? 0) / 10);
    if (this.has('darkGaiaShard')) m += 0.3;
    if (this.has('flameShield') && isAttack(move) && this.wave <= 10 && this.rv.flame) { this.rv.flame = false; m *= 2; }
    return m;
  }
  private relicWaveEnd() {
    if (this.has('shovelClaw') && this.rng() < 0.15 && bagCount(this.bag) < this.bagSize()) this.bag.healthRing = (this.bag.healthRing ?? 0) + 1;
    if (this.has('starPost') && this.rival) for (const f of this.party) if (!f.fainted) this.heal(f, Math.ceil(f.maxHp * STAR_POST_HEAL));
    if (this.has('fishingRod') && isBossWave(this.wave) && !isFinalWave(this.wave) && bagCount(this.bag) < this.bagSize()) { const it = pick(this.rng, shopStock(this.wave)); this.bag[it.id] = (this.bag[it.id] ?? 0) + 1; }
    if (this.has('mysteryChaoEgg') && this.wave >= 25) {
      this.relics = this.relics.filter(id => id !== 'mysteryChaoEgg');
      this.offer(rollRelics(3, this.relics, this.party.map(f => f.def.id), this.rng, r => r.tier === 'rare'), false);
    }
    if (this.has('chaoEgg')) {
      this.relicState.chaoEgg = (this.relicState.chaoEgg ?? 0) + 1;
      if (this.relicState.chaoEgg >= 10) {
        this.relics = this.relics.filter(id => id !== 'chaoEgg');
        const rare = RELIC_LIST.filter(r => r.tier === 'rare' && !this.relics.includes(r.id));
        if (rare.length) this.addRelic(pick(this.rng, rare).id);
      }
    }
    if (Battle.opts.noRelics) return;
    // 1 uit 3 na een rival, 1 uit 3 Eggman-relics na een main boss
    const mainBoss = isMainBossWave(this.wave) && !isFinalWave(this.wave);
    if (this.enemy.def.id === EMERL) {
      if (this.wave > 10) this.offer(['gizoidSpeed', 'gizoidFly', 'gizoidPower'].map(id => RELICS[id]).filter(r => !this.relics.includes(r.id)), false);
      return;
    }
    if (mainBoss && Battle.opts.eggPick) { if (!this.has(Battle.opts.eggPick)) this.addRelic(Battle.opts.eggPick); }
    else if (mainBoss && !Battle.opts.noEggman) this.offer(rollEggman(3, this.relics, this.rng), true);
    else if (this.rival && this.has('rivalsChallenge')) this.offer(rollRelics(3, this.relics, this.party.map(f => f.def.id), this.rng, r => r.tier !== 'common'), false);
    else if (this.rival && this.enemy.def.id !== EMERL) this.offer(rollRelics(3, this.relics, this.party.map(f => f.def.id), this.rng), false);
  }

  /** counter-traits: Boost Jammer en Anti-Heal zolang zo'n vijand staat */
  lastRivalCounter?: CounterId;
  private foesUp(): Fighter[] { return this.duo ? this.aliveFoes() : this.enemy && !this.enemy.fainted ? [this.enemy] : []; }
  private updateAuras() {
    const jam = this.foesUp().some(f => f.has('boostJammer')) ? 1 : 0;
    const battery = this.has('badnikBattery') ? 1 : 0;
    for (const f of this.party) f.costPlus = jam - battery;
    HEAL_FACTOR.value = this.healFactor();
  }
  private healFactor() { return (this.foesUp().some(f => f.has('antiHeal')) ? 0.5 : 1) * (this.has('eggEngine') && !Battle.opts.noCatch ? 0.75 : 1) * (this.has('jetAnklet') ? 1.2 : 1); }

  private chaoCare() {
    const cream = this.party.find(f => f.def.passive?.id === 'chaoCare' && !f.fainted);
    if (!cream) return;
    const heal = cream === this.player || cream === this.partner ? CHAO_CARE_HEAL : chaoCareBench(this.rng);
    if (!this.party.some(f => !f.fainted && f.hp < f.maxHp)) return;
    for (const f of this.party) if (!f.fainted && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * heal * this.healFactor()));
    cream.healCount++;
    if (this.has('chocolaRibbon') && !this.player.fainted) this.player.gainBoost(1);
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
    /** gewonnen: boeken, en is er nog iemand over? */
    const won = () => {
      this.recordFight(kind, turns, hpBefore);
      if (this.isBoss) this.log.bosses.push({ wave: this.wave, id: foeId, won: true, turns });
      if (this.rival) this.log.rivals.push({ wave: this.wave, id: foeId, won: true });
      this.winTick();
      this.winWave();
      return this.party.every(f => f.fainted) ? this.lose(kind, foeId) : true;
    };
    while (turns++ < MAX_TURNS) {
      this.turn++;
      this.updateAuras();
      // gratis item voor de beurt
      if (this.itemsUsed < this.itemsPerFight()) {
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
        // Spring: één keer per gevecht geen gratis beurt voor de vijand
        if (this.has('mysticMelody') && this.rv.melody && (this.relicState.melody ?? 0) < 5) { this.rv.melody = false; this.relicState.melody = (this.relicState.melody ?? 0) + 1; continue; }
        const move = this.pickEnemyMove();
        this.enemy.chargeReady = this.enemy.charged;
        this.act(this.enemy, this.player, move);
        this.tickSuper();
        if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
        this.endOfTurn();
        if (this.enemy.fainted) return won();
        this.calmTick();
        if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
        if (this.foeFled) { this.recordFight(kind, turns, hpBefore); return true; }
        continue;
      }
      this.runTurn(a.move, a.ally);
      if (this.enemy.fainted) return won();
      if (this.player.fainted && !this.handleFaint()) return this.lose(kind, foeId);
      this.endOfTurn();
      // (Debris Storm kan hem aan het eind van de beurt nog neerslaan)
      if (this.enemy.fainted) return won();
      this.calmTick();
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
    // gewone badniks per zone: hoeveel beurten, hoe vaak langer dan 3, en hoeveel HP het kost
    if (kind === 'normal') { const z = (this.log.byZone[Math.ceil(this.wave / 10)] ??= { n: 0, turns: 0, long: 0, hpLost: 0 }); z.n++; z.turns += turns; if (turns > 3) z.long++; z.hpLost += Math.max(0, hpBefore - this.teamHpFrac()); }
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
    // boss-Shadow en rival-Tails (Overcharge): onder de helft één keer de ultimate
    if (this.charFoe && (this.isBoss || e.rivalTrait === 'overcharge') && e.def.ultimate && !this.foeUltUsed && e.hp < e.maxHp * 0.5) {
      this.foeUltUsed = true;
      return MOVES[e.def.ultimate];
    }
    const normal = () => {
      const learned = e.def.id === 'gemerl' ? this.relicState.emerlMove : undefined;
      if (learned && MOVES[learned] && e.foeTurns % 3 === 0) return MOVES[learned];
      if (this.isBoss && !this.charFoe && e.def.pattern) { const ko = koMove(e, this.player, this.rng); if (ko) return ko; }
      const pm = patternMove(e, this.rng);
      if (pm) return pm;
      if (this.charFoe) return rivalMove(e, this.player, this.rng);
      const all = e.def.moves.map(m => MOVES[m]);
      const sensible = all.filter(m => !(m.id === 'eggLaugh' && e.stage('atk') >= 2));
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
    this.rv.turns++;
    this.turnStart();
    const shoes = this.has('speedShoes') && this.rv.speedShoes && isAttack(playerMove);
    if (shoes) this.rv.speedShoes = false;
    const playerFirst = shoes ? true : this.enemy.has('quick') ? false : playerMove.priority !== enemyMove.priority ? playerMove.priority > enemyMove.priority : this.player.spd >= this.enemy.spd;
    const order: Array<'p' | 'e'> = playerFirst ? ['p', 'e'] : ['e', 'p'];
    // solo: een team-move kost je beurt (met soloFree niet)
    const teamed = this.soloTeamMove() && !Battle.opts.soloFree;
    if (this.enemy.fainted) return;
    this.flinched.clear();
    const user = this.player;
    for (const side of order) {
      if (side === 'p' && (this.player !== user || teamed)) continue;
      const [att, tgt, move] = side === 'p' ? [this.player, this.enemy, playerMove] : [this.enemy, this.player, enemyMove];
      if (att.fainted || tgt.fainted) continue;
      this.act(att, tgt, move, att === this.player ? ally : undefined);
      // solo: elke aanval die je doet vult de team-meter (geraakt worden niet)
      if (side === 'p' && isAttack(move) && this.party.length > 1 && !Battle.opts.noSoloTeam) this.teamGauge = Math.min(Battle.opts.gaugeMax ?? TEAM_GAUGE_MAX, this.teamGauge + 1);
      const e = this.enemy;
      if (side === 'e' && this.tagged) {
        this.tagged = false;
        const alive = this.party.filter(f => !f.fainted && f !== this.player);
        if (!this.player.fainted && !e.fainted && alive.length) { this.switchTo(alive.length > 1 ? this.policy.next(this, alive) : alive[0]); this.tagHit(this.player, e); }
      }
      if (side === 'p' && e.rivalTrait === 'copycat' && !e.fainted && !e.moves.includes(move.id) && (move.cost ?? 0) < MAX_BOOST && !move.ally && !move.fillDebris && !move.storm && move.guardKind !== 'catch' && e.extraMoves.length < EMERL_COPY_MAX) e.extraMoves.push(move.id);
      if (this.emerlDrained && !e.fainted) e.hp = 0;
      if (side === 'p' && shoes && !att.fainted) att.gainBoost(1);
      // Glove Punch (Tails): raak = wisselen met een teamgenoot (U-turn)
      if (side === 'p' && move.pivot && this.lastLanded && !att.fainted && !this.enemy.fainted) {
        const alive = this.party.filter(f => !f.fainted && f !== att);
        const baton = move.baton ? raisesOf(att) : move.stealRaises ? this.stolen : [];
        if (!alive.length && move.stealRaises) for (const [k, v] of baton) att.raise(k, v);
        if (alive.length) { this.switchTo(alive.length > 1 ? this.policy.next(this, alive) : alive[0]); for (const [k, v] of baton) this.player.raise(k, v); for (const [k, v] of Object.entries(move.pivotStages ?? {})) this.player.raise(k as StageKey, v ?? 0); if (this.has('gloveSpring')) this.gloveSpringFor = this.player; }
      }
    }
    this.flinched.clear();
    this.player.guarding = false;
    this.player.debrisSafe = false;
    this.tickSuper();
  }

  private act(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter) {
    if (att === this.player) this.stat(att).turns++;
    if (att.def.id === EMERL && move.id !== 'spinAttack') this.emerlUses[move.id] = (this.emerlUses[move.id] ?? 0) + 1;
    if (this.timeStopped.has(att)) { this.timeStopped.delete(att); return; }
    if (att.stun > 0) { att.stun--; return; }
    if (this.flinched.has(att)) return;
    att.lastMove = move.id;
    const freeUse = att.isFree(move);
    if (att === this.player) {
      const mv = this.stat(att).moves;
      mv[move.id] = (mv[move.id] ?? 0) + 1;
      if (this.has('shield') && att.paysFor(move) >= SHIELD_RELIC_BOOST) this.rv.shield = true;
      this.player.spendBoost(move);
      if (move.id === att.ultId) this.stat(att).ults++;
    }
    const hammer = att === this.player && this.buffs.critTurns > 0;
    if (hammer) this.buffs.critTurns--;
    const critBonus = hammer ? HAMMER_CRIT : 0;
    const blessed = att === this.player ? this.buffs.blessTurns > 0 : this.foeBless > 0;
    if (att === this.player && blessed) this.buffs.blessTurns--;
    else if (blessed) this.foeBless--;
    let dmgBonus = blessed ? 1 + BLESS_BONUS : 1;
    if (this.teamBless > 0 && this.party.includes(att)) dmgBonus *= 1 + this.teamBlessBonus;
    if (att !== this.player && att.charged && att.chargeReady && move.power > 0) { att.charged = false; dmgBonus *= chargeMult(att); }
    if (att.soothed && isAttack(move)) { att.soothed = false; dmgBonus *= 0.5; }
    if (tgt.markedBy && this.party.includes(att) && isAttack(move)) { tgt.markedBy = ''; dmgBonus *= 1 + MARK_BONUS; }
    if (this.party.includes(att)) {
      const aimed = this.has('ridersGoggles') && isAttack(move) && this.rv.goggles;
      dmgBonus *= this.relicDamage(att, tgt, move);
      if (aimed) move = { ...move, accuracy: 1000, sure: true };
    }
    this.lastLanded = false;
    this.lastCrit = false;
    if (move.multiHit) {
      // Knuckle Punch: 2-5 klappen, stopt bij een KO of een misser
      const n = hitCount(move, this.rng);
      let hits = 0;
      for (let i = 0; i < n; i++) {
        this.lastLanded = false;
        // (een eigen verhoging maar één keer, na de eerste rake klap)
        this.doAttack(att, tgt, hits ? { ...move, selfStages: undefined } : move, ally, critBonus, dmgBonus, freeUse);
        if (this.lastLanded) hits++;
        if (!this.lastLanded || att.fainted || tgt.fainted) break;
      }
      this.lastLanded = hits > 0;
    } else this.doAttack(att, tgt, move, ally, critBonus, dmgBonus, freeUse);
    att.ultSpent = 0;
    att.dodged = false;
    if (isAttack(move)) att.focused = false;
    if (move.extraTurn && !att.fainted && this.party.includes(att)) for (const f of this.foesUp()) this.timeStopped.add(f);
    const extraHit = move.extraHit ? this.teamChance(att, move.extraHit) : 0;
    if (extraHit && this.lastLanded && !att.fainted && !tgt.fainted && this.rng() < extraHit) {
      // duo: de tweede Homing-klap kan naar de andere vijand
      const t2 = this.duo && this.party.includes(att) ? pick(this.rng, this.foes.filter(f => !f.fainted)) ?? tgt : tgt;
      if (this.duo) this.enemy = t2;
      this.doAttack(att, t2, { ...move, selfStages: undefined, extraHit: undefined }, ally, critBonus, dmgBonus * (Battle.opts.extraMult ?? 1), freeUse);
      if (this.duo) this.enemy = tgt;
    }
    // Lucky Swing (Amy) bij ATK +6: kans op dezelfde aanval nog een keer
    else if (this.lastLanded && !att.fainted && !tgt.fainted && this.rng() < this.luckyChance(att, move)) {
      this.doAttack(att, tgt, { ...move, selfStages: undefined }, ally, critBonus, dmgBonus, freeUse);
    }
    if (this.buffs.echo && this.lastLanded && this.party.includes(att) && !att.fainted && !tgt.fainted && canEcho(att, move)) this.doAttack(att, tgt, echoOf(move), undefined, critBonus, dmgBonus * ECHO_PART, freeUse);
    if (this.party.includes(att) && isAttack(move) && !att.fainted) {
      if (this.has('flameRing') && !tgt.fainted && att.hp > 1) { att.hp -= Math.min(att.hp - 1, Math.max(1, Math.ceil(att.maxHp * 0.05))); this.hpTick(att); }
      if (this.has('eggAnchor') && move.priority > 0) att.raise('spd', -1);
    }
    // Chao Revival (rival-Cream): terug met de helft, jouw team ATK -2
    if (tgt === this.enemy && this.rival && chaoRevival(tgt)) for (const f of this.party) if (!f.fainted) f.raise('atk', RIVAL_REVIVE_ATK);
  }

  private luckyChance(att: Fighter, move: MoveDef) {
    const c = luckyExtraChance(att, move);
    return this.teamChance(att, c > 0 && this.party.includes(att) && this.has('longHammer') ? Math.max(c, 0.5) : c);
  }
  private formFresh = new Set<Fighter>();
  private tickForm(f: Fighter) {
    if (!f?.form || this.formFresh.delete(f)) return;
    const fm = FORMS[f.form];
    f.formTurns--;
    if (f.formTurns > 0 && !f.fainted) { if (fm.debris) f.debris = MAX_DEBRIS; for (const [k, v] of Object.entries(fm.raises)) f.raise(k as StageKey, v); } else f.leaveForm();
  }
  private lastLanded = false;
  private doAttack(att: Fighter, tgt: Fighter, move: MoveDef, ally: Fighter | undefined, critBonus: number, dmgBonus: number, freeUse: boolean) {
    const isPlayer = att === this.player;
    if (move.heal || move.teamHeal) return this.doHeal(att, move, ally ?? att);
    if (move.charge) { att.charged = true; return; }
    if (move.guard) { att.guardMove = move.id; if (move.guardKind === 'team') this.teamGuard = TEAM_GUARD_HITS; else att.guarding = true; return; }
    if (move.windup) { att.windup = move.windup; return; }
    if (move.form) { att.enterForm(move.form); this.formFresh.add(att); for (const [k, v] of Object.entries(FORMS[move.form].raises)) att.raise(k as StageKey, v); return; }
    if (move.boostRange) { att.gainBoost(move.boostRange[0] + Math.floor(this.rng() * (move.boostRange[1] - move.boostRange[0] + 1))); if (move.recoil) { att.hp -= Math.min(att.hp - 1, Math.ceil(att.maxHp * move.recoil)); if (this.party.includes(att)) this.hpTick(att); } for (const [k, v] of Object.entries(move.selfStages ?? {})) att.raise(k as StageKey, v ?? 0);
      if (move.teamBoost && this.party.includes(att)) for (const f of this.party) if (f !== att && !f.fainted) f.gainBoost(move.teamBoost);
      if (move.focus) att.focused = true;
      return; }
    if (move.fillDebris) { att.debrisSafe = true; att.debris = MAX_DEBRIS; }
    const hpHighBefore = tgt.hp >= tgt.maxHp * THUNDER_SPLIT;
    let hit = calcHit(att, tgt, move, this.rng, isPlayer ? critBonus : 0, dmgBonus);
    const status = move.power === 0;
    if (status) hit = { damage: 0, crit: false, missed: false, effect: 1 };
    const drain = att.rivalTrait === 'boostBandit' && this.rng() >= BANDIT_CHANCE ? 0 : drainOf(att, move);
    const hero = this.party.includes(att);
    const big = isBossWave(this.wave) || this.rv.ruby || !!this.rival;
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.has('spring') && this.rv.spring && big) {
      this.rv.spring = false;
      if (this.rng() < 0.3) hit = { ...hit, missed: true, damage: 0, crit: false };
    }
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.set('power') >= 3 && this.rng() < 0.15) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * 0.7)) };
    const hammerHit = hero && !hit.missed && !status && this.has('hammerGloves') && (hit.crit || !!move.multiHit);
    if (hammerHit) hit = { ...hit, damage: Math.max(1, Math.round(hit.damage * 1.1)) };
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.has('lightShield') && this.wave <= 10 && this.rv.lightShield) { this.rv.lightShield = false; hit = { ...hit, missed: true, damage: 0, crit: false }; }
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.has('bubbleShield') && this.wave <= 10) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * 0.6)) };
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.has('masterShard') && this.emeraldPower() === 0) hit = { ...hit, damage: Math.ceil(hit.damage * SHARD_TAKEN) };
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.has('phantomRuby')) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * (1 - RUBY_GUARD * rubySteps(tgt.stages)))) };
    if (!hero && !hit.missed && !status && this.party.includes(tgt) && this.buffs.guardTurns > 0) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * GUARDIAN_TAKEN)) };
    if (!isPlayer && !hit.missed && this.party.includes(tgt)) {
      if (this.dodgeFirst) {
        this.dodgeFirst = false;
        hit = { ...hit, missed: true, damage: 0, crit: false };
      } else if (this.waveShield || this.buffs.shieldHit) {
        hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SHIELD_FACTOR)) };
        if (!this.waveShield) this.buffs.shieldHit = false;
      }
    }
    let dodged = false;
    if (tgt.evade > 0) { tgt.evade--; hit = { ...hit, missed: true, damage: 0, crit: false }; dodged = true; }
    else if (!hit.missed && !status && !move.sure && (move.cost ?? 0) < MAX_BOOST && this.rng() < this.dodge(tgt, att) + (this.party.includes(tgt) && this.set('speed') >= 3 && !att.has('lockOn') ? 0.15 : 0)) { hit = { ...hit, missed: true, damage: 0, crit: false }; dodged = true; }
    if (dodged) tgt.dodged = true;
    if (dodged && this.party.includes(tgt) && this.has('bounceBracelet') && !tgt.fainted) tgt.gainBoost(1);
    if (dodged && this.party.includes(tgt) && tgt.def.id === 'sonic' && this.has('chiliDog') && !tgt.fainted && !att.fainted && !move.counter) this.doAttack(tgt, att, { ...MOVES.counterPunch, power: 80 }, undefined, 0, this.relicDamage(tgt, att, MOVES.counterPunch), false);
    // Guard (Knuckles): de klap wordt helemaal geblokt
    let blocked = false, spiked = false, covered = false, caught = false;
    if (tgt.guarding && !hit.missed && !status) {
      tgt.guarding = false;
      const kind = MOVES[tgt.guardMove]?.guardKind;
      caught = kind === 'catch';
      if (kind === 'spike') { spiked = true; hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SPIKE_TAKEN)), crit: false }; }
      else { blocked = true; hit = { ...hit, damage: 0, crit: false }; this.tagged = kind === 'tag' && this.party.includes(tgt) && this.party.some(x => x !== tgt && x !== this.partner && !x.fainted); }
    } else if (this.teamGuard > 0 && !hit.missed && !status && this.party.includes(tgt)) { this.teamGuard--; blocked = covered = true; hit = { ...hit, damage: 0, crit: false }; }
    if (this.rv.shield && !isPlayer && !hit.missed && !blocked && !status && this.party.includes(tgt)) { this.rv.shield = false; hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SHIELD_RELIC_TAKEN)) }; }
    // Psychokinesis (Silver): een brokstuk breekt en vangt een deel van de klap op
    if (usesDebris(tgt) && tgt.debris > 0 && !hit.missed && !blocked && !status) { if (!tgt.debrisSafe) tgt.debris--; hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * DEBRIS_TAKEN)) }; }
    // strike
    let broken = 0;
    let dealt = 0;
    if (!hit.missed && !status) {
      hit = { ...hit, damage: shellHit(tgt, hit.damage).damage };
      const cap = shieldCap(tgt, hit.damage, !!move.team);
      hit = { ...hit, damage: cap.damage };
      broken = cap.broken;
      const soak = Math.min(tgt.shieldHp, hit.damage);
      if (soak > 0) { tgt.shieldHp -= soak; hit = { ...hit, damage: hit.damage - soak }; }
      const before = tgt.hp;
      tgt.hp = Math.max(0, tgt.hp - hit.damage);
      if (!isPlayer && before > tgt.hp && this.party.includes(tgt)) this.waveHurt = true;
      if (tgt.hp === 0 && tgt.chaoGuard && this.buffs.guardTurns > 0) { tgt.hp = 1; tgt.chaoGuard = false; }
      if (tgt.hp === 0 && !tgt.sashUsed && !Battle.opts.noSash && ((isGuardian(tgt) && this.rng() < (Battle.opts.sashChance ?? GUARDIAN_SURVIVE_CHANCE)) || (tgt.def.passive?.id === 'flinch' && before > tgt.maxHp * (Battle.opts.sashMin ?? SASH_MIN_HP)))) { tgt.hp = 1; tgt.sashUsed = true; }
      ironWill(tgt);
      if (tgt.hp === 0 && this.party.includes(tgt) && this.emerlSafe() && !this.party.some(f => f !== tgt && !f.fainted)) { tgt.hp = 1; this.emerlDrained = true; }
      dealt = before - tgt.hp;
      if (dealt > 0 && !tgt.fainted) {
        if (hardenHit(tgt)) tgt.raise('def', 1);
        if (!this.party.includes(tgt) && !Battle.opts.noRage) for (const [k, v] of shieldRage(tgt, broken, this.rng).raises) tgt.raise(k, v);
      }
      if (broken && tgt.def.id === 'eggrobo' && !tgt.fainted) enterFinalPhase(tgt, finalPhaseFor(tgt));
      if (isPlayer) {
        this.stat(att).dmg += before - tgt.hp;
        if (tgt.fainted) this.stat(att).kos++;
      } else {
        if (!drain && (!this.has('badnikBattery') || Battle.opts.noCatch)) this.player.gainBoost(BOOST_ON_HIT);
        if (tgt.fainted) this.stat(tgt).downs++;
      }
    }
    // duo: elke klap die je duo geeft of krijgt vult de team-meter (team-moves zelf niet)
    if (this.duo && !hit.missed && !status && !move.team && (this.party.includes(att) || this.party.includes(tgt))) {
      this.teamGauge = Math.min(Battle.opts.gaugeMax ?? TEAM_GAUGE_MAX, this.teamGauge + 1);
    }
    if (broken && tgt.def.trait === 'shellUp' && !tgt.fainted && !Battle.opts.noTraits) { tgt.shell = !Battle.opts.tankNoShell; tgt.charged = true; }
    if (isPlayer && !Battle.opts.noTraits) {
      const back = spikeRecoil(tgt, att, dealt) + mirrorReflect(tgt, att, dealt);
      att.hp -= back;
      if (back > 0) this.waveHurt = true;
    }
    if (!hero && dealt > 0 && this.party.includes(tgt)) {
      this.hpTick(tgt);
      if (this.has('powerGloves') && this.rv.powerGloves && !tgt.fainted) { this.rv.powerGloves = false; this.heal(tgt, Math.ceil(dealt * 0.25)); }
      if (tgt.def.id === 'knuckles' && this.has('fightingGloves') && !tgt.fainted && tgt.stages.def < 6) { const b = tgt.stages.def; tgt.raise('def', 1); tgt.glovesDef += tgt.stages.def - b; }
    }
    if (hero && dealt > 0 && !att.fainted) {
      if (hammerHit && att.hp > 1) { att.hp -= Math.min(att.hp - 1, Math.max(1, Math.ceil(att.maxHp * 0.02))); this.hpTick(att); }
      if (this.set('power') >= 5) this.heal(att, Math.max(1, Math.ceil(dealt * 0.05)));
    }
    if (move.spendStages) att.stages = emptyStages();
    if (move.shareAtk && this.party.includes(att)) this.relicState.heatGift = Math.min(HEAT_GIFT_MAX, Math.max(0, att.stages.atk));
    if (move.spendAtk) att.stages.atk = 0;
    if (move.recoil && !att.fainted) {
      att.hp = Math.max(0, att.hp - Math.ceil(att.maxHp * move.recoil));
      if (att.fainted && isPlayer) this.stat(att).downs++;
    }
    if (move.evade && !att.fainted) att.evade = Math.max(att.evade, move.evade);
    if (!hit.missed) {
      this.lastLanded = !status;
      if (hit.crit) this.lastCrit = true;
      if (hit.crit && hero && this.has('warriorFeather') && !att.fainted) this.heal(att, Math.ceil(att.maxHp * 0.1));
      if (move.selfHeal && !att.fainted && att.hp < att.maxHp) att.hp += Math.min(att.maxHp - att.hp, Math.ceil(att.maxHp * move.selfHeal * (isPlayer ? this.healFactor() : 1)));
      if (move.leech && dealt > 0 && !att.fainted) this.heal(att, Math.max(1, Math.ceil(dealt * move.leech)));
      if (move.nurse && isPlayer) { const f = this.party.filter(x => !x.fainted && x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (f) { this.heal(f, Math.ceil(f.maxHp * move.nurse)); att.healCount++; } }
      if (move.treasure && isPlayer && tgt.fainted) this.treasure = true;
      if (move.sapChance && !tgt.fainted && this.rng() < this.teamChance(att, move.sapChance)) { const k = sabotageStat(tgt, this.rng); if (k) tgt.raise(k, -1); }
      if (move.soothe && !tgt.fainted) tgt.soothed = true;
      if (move.clearField && isPlayer) this.calmZone();
      if (move.teamTwirl && isPlayer) att.healCount++;
      if (move.teamTwirl && isPlayer) for (const f of this.party) if (!f.fainted) f.hp += Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * move.teamTwirl * this.healFactor()));
      if (move.critRefund && hit.crit && isPlayer && !att.fainted) att.gainBoost(move.critRefund);
      for (const [k, v] of Object.entries(move.selfStages ?? {})) {
        if (!att.fainted && !(move.stageCap && att.stages[k as StageKey] >= move.stageCap)) att.raise(k as StageKey, v ?? 0);
      }
      if (!move.targetChance || this.rng() < this.teamChance(att, move.targetChance)) {
        for (const [k, v] of Object.entries(move.targetStages ?? {})) if (!tgt.fainted) tgt.raise(k as StageKey, v);
      }
      if (drain && !tgt.fainted && this.party.includes(tgt)) stealBoost(att, tgt, drain);
      if (move.poison && !tgt.fainted) tgt.poison = this.statusTurns(tgt, move.poison);
      if (move.freezeChance && !tgt.fainted && canStun(tgt) && !this.stunUsed.has('e:freeze') && this.rng() < move.freezeChance) {
        this.stunUsed.add('e:freeze');
        tgt.frozen = this.statusTurns(tgt, FREEZE_TURNS);
      }
      if (att.def.passive?.id === 'flinch' && !tgt.fainted && this.rng() < FLINCH_CHANCE) this.flinched.add(tgt);
      else if (move.flinch && !tgt.fainted && this.rng() < this.teamChance(att, move.flinch)) this.flinched.add(tgt);
      else if (!move.flinch && this.buffs.impact > 0 && hero && isAttack(move) && !tgt.fainted && this.rng() < this.teamChance(att, IMPACT_FLINCH * this.buffs.impact)) this.flinched.add(tgt);
      const stunKey = isPlayer ? `p:${move.id}` : 'e:any';
      const foeUlt = !isPlayer && move.id === att.ultId;
      const once = !foeUlt && (move.stunOnce || !isPlayer);
      if (move.stun && !tgt.fainted && canStun(tgt) && !(once && this.stunUsed.has(stunKey)) && (!move.stunChance || this.rng() < this.teamChance(att, move.stunChance))) {
        if (once) this.stunUsed.add(stunKey);
        if (foeUlt && tgt.stun <= 0) this.ultStun = tgt;
        tgt.stun = Math.max(tgt.stun, move.stun[0] + Math.floor(this.rng() * (move.stun[1] - move.stun[0] + 1)));
      }
      if (move.thunder && hpHighBefore && !tgt.fainted) for (const [k, v] of Object.entries(move.thunder)) tgt.raise(k as StageKey, v ?? 0);
      if (move.refundOnKo && tgt.fainted && isPlayer && !isBossWave(this.wave) && !this.rival) att.gainBoost(move.cost ?? 0);
      if (move.stealRaises) { this.stolen = tgt.fainted ? [] : raisesOf(tgt); for (const [k] of this.stolen) tgt.stages[k] = 0; }
      // Sabotage (Tails): random stat van het doelwit -1
      if (att.def.passive?.id === 'sabotage' && !status && !blocked && !tgt.fainted && (att.def.passive.chance === undefined || this.rng() < att.def.passive.chance)) {
        const k = sabotageStat(tgt, this.rng);
        if (k) tgt.raise(k, -1);
      }
      // Psychokinesis: elke rake aanval is ook een stat erbij, naar het type van de vijand
      if (usesDebris(att) && !att.psychoDone && !move.counter && !move.noLift && !status && !blocked && !att.fainted) { const k = psychoStat(att, tgt, this.rng); if (k) { att.psychoDone = true; att.raise(k, 1); } }
      // Debris Storm: wie blijft staan krijgt zijn puin om zich heen
      if (move.storm && !blocked && !tgt.fainted) startStorm(att, tgt, move);
      if (usesDebris(att) && (!move.counter || move.throwDebris) && !move.noLift && !status && !blocked && !att.fainted) liftDebris(att, move);
      // Guardian (Knuckles): elke klap die hij uitdeelt +1 ATK (counters niet)
      if (isGuardian(att) && !move.counter && !status && !blocked && !att.fainted && att.stage('atk') < (Battle.opts.guardMax ?? GUARDIAN_MAX_ATK)) att.raise('atk', 1);
      // Rhythm Badge: 30% kans per klap op een random stat -1
      if (hero && this.has('rhythmBadge') && !status && !blocked && !tgt.fainted && this.rng() < this.teamChance(att, 0.3)) { const k = sabotageStat(tgt, this.rng); if (k) tgt.raise(k, -1); }
    }
    if (move.mark && !hit.missed && !tgt.fainted) tgt.markedBy = att.def.id;
    if (move.blowRaises && !hit.missed && !tgt.fainted) for (const k of Object.keys(tgt.stages) as StageKey[]) tgt.stages[k] = Math.min(0, tgt.stages[k]);
    if (move.shock && !hit.missed && !tgt.fainted) tgt.shocked = move.shock;
    if (move.luckyCard && isPlayer && !att.fainted) {
      const card = drawCard(att, this.rng);
      if (card === 'atk') att.raise('atk', 1); else if (card === 'heal') this.heal(att, Math.ceil(att.maxHp * CARD_HEAL)); else att.gainBoost(CARD_BOOST);
    }
    if (move.cheer && !hit.missed && isPlayer) {
      const mate = this.duo ? this.heroes().find(f => f !== att && !f.fainted) : undefined;
      if (mate) mate.raise('atk', move.cheer); else this.gift = Math.min(CHEER_MAX, this.gift + move.cheer);
    }
    if (move.allIn && !att.fainted) {
      if (att.hp > 1) { att.hp = 1; if (isPlayer) this.hpTick(att); }
      if (tgt.fainted && isPlayer) this.heal(att, Math.ceil(att.maxHp * ALL_IN_HEAL));
    }
    if (move.benchBoost && this.party.includes(att)) { const open = this.party.filter(f => f !== att && !f.fainted && f.boost < MAX_BOOST), bench = open.filter(f => f !== this.partner), m = pick(this.rng, bench.length ? bench : open); if (m) m.gainBoost(move.benchBoost); }
    if (move.superTurns && !att.fainted && att.superTurns <= 0) { att.superTurns = move.superTurns; att.superTaken = move.superTaken ?? SUPER_VULNERABLE; }
    this.shadowAfter(att, tgt, move, freeUse);
    if (!hero && this.party.includes(tgt) && !tgt.fainted && !att.fainted && tgt.hp < tgt.maxHp * 0.3 && this.has('timeStone') && this.rv.timeStone) { this.rv.timeStone = false; for (const f of this.foesUp()) this.timeStopped.add(f); }
    // It's No Use! (Silver): gevangen, en teruggesmeten
    if (caught && !tgt.fainted && !att.fainted && !move.counter) this.doAttack(tgt, att, MOVES.noUseThrow, undefined, 0, this.has('cyanSigil') ? 1 + SIGIL_PER * tgt.debris : 1, false);
    // Guardian (Knuckles): geraakt (of geblokt) = +1 ATK en meteen terugslaan
    if (isGuardian(tgt) && !move.counter && !status && !hit.missed && !tgt.fainted && !att.fainted) {
      if (tgt.stage('atk') < (Battle.opts.guardMax ?? GUARDIAN_MAX_ATK)) tgt.raise('atk', 1);
      const cm = MOVES[spiked ? 'spikeCounter' : blocked && !covered ? 'guardCounter' : 'counterPunch'];
      if (cm.power > 0) this.doAttack(tgt, att, cm, undefined, 0, 1, false);
    }
  }

  private dodge(tgt: Fighter, att: Fighter) {
    const o = Battle.opts.dodge;
    if (!o || tgt.def.passive?.id !== 'speedster') return dodgeChance(tgt, att);
    return Math.min(o[1], Math.max(0, o[0] * (tgt.spd / Math.max(1, att.spd) - 1)));
  }

  private shadowAfter(att: Fighter, tgt: Fighter, move: MoveDef, freeUse: boolean) {
    const ult = move.id === att.ultId;
    const ko = tgt.fainted && !att.fainted;
    if (ult && !freeUse) att.ultChain = 0;
    if (!ko) return;
    let resets = 0;
    if (att.moves.some(m => MOVES[m].resets === 'anyKo') && !att.chaosFree) { att.chaosFree = true; resets++; }
    if (ult && move.resets === 'ownKo' && !att.ultFree && att.ultChain < ULT_CHAIN_MAX) { att.ultFree = true; att.ultChain++; resets++; }
    void resets;
    if (att.def.passive?.id === 'lifeform') att.gainBoost(LIFEFORM_KO_BOOST);
  }

  private doHeal(att: Fighter, move: MoveDef, target: Fighter) {
    const isPlayer = att === this.player;
    if (move.teamHeal) {
      const team = isPlayer ? this.party.filter(f => !f.fainted) : [att];
      // (Chao Blessing: maar één; de speler kiest de sterkste)
      const down = (isPlayer && move.revive ? this.party.filter(f => f.fainted) : []).sort((a, b) => b.level - a.level).slice(0, move.reviveMax ?? 9);
      for (const f of team) f.hp += Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * move.teamHeal * (this.party.includes(f) ? this.healFactor() : 1)));
      for (const f of down) f.hp = Math.max(1, Math.ceil(f.maxHp * move.revive!));
      att.healCount++;
      if (move.guardian && isPlayer) { for (const f of team) f.chaoGuard = true; this.guardFresh = true; this.buffs.guardTurns = GUARDIAN_TURNS; }
      if (move.blessing) { if (isPlayer) this.buffs.blessTurns = BLESS_TURNS; else this.foeBless = BLESS_TURNS; }
      return;
    }
    const full = Math.ceil(target.maxHp * (move.heal ?? 0) * (this.party.includes(target) ? this.healFactor() : 1)), h = Math.min(target.maxHp - target.hp, full);
    target.hp += h;
    if (h > 0) att.healCount++;
    if (move.overheal) target.shieldHp = Math.max(target.shieldHp, Math.min(Math.ceil(target.maxHp * HUG_SHIELD_MAX), target.shieldHp + full - h));
    for (const [k, v] of Object.entries(move.allyStages ?? {})) target.raise(k as StageKey, v ?? 0);
    if (move.allyBoost && target.boost < MAX_BOOST) target.gainBoost(move.allyBoost);
  }

  private tickSuper() {
    for (const f of [this.player, this.enemy]) if (f && f.superTurns > 0) f.superTurns--;
    this.tickForm(this.player);
  }

  /** Gif, ijs en de Fly Set: één beurt verder (ook op de beurt waarin je wint; `safe`: dan laat het gif 1 HP over). */
  private statusTick(p: Fighter, safe = false) {
    if (p.fainted) return;
    if (p.poison > 0) {
      // (gif telt niet voor de rank: alleen echte schade van de vijand, zoals in de game)
      p.hp = Math.max(safe ? 1 : 0, p.hp - poisonDamage(p));
      p.poison--;
      this.hpTick(p);
      if (p.fainted) { this.stat(p).downs++; return; }
    }
    if (p.frozen > 0) p.frozen--;
    if (p.healBuff > 0) p.healBuff--;
  }
  /** Chao Army: het slechte zone-effect ligt CALM_TURNS beurten stil. */
  private calmZone() {
    const bad = zoneForWave(this.wave, this.zoneOrder).effect;
    if (bad && CALM_KINDS.includes(bad.kind)) { this.applyZoneEffect(undefined); this.zoneCalm = CALM_TURNS; this.calmFresh = true; }
  }
  /** De tellers aan het eind van een ronde: Guardian Chao, en na CALM_TURNS beurten komt het zone-effect terug. */
  private guardFresh = false;
  private calmTick() {
    if (this.guardFresh) this.guardFresh = false; else if (this.buffs.guardTurns > 0 && --this.buffs.guardTurns === 0) for (const f of this.party) f.chaoGuard = false;
    if (this.calmFresh) { this.calmFresh = false; return; }
    if (this.zoneCalm <= 0) return;
    this.zoneCalm--;
    if (!this.zoneCalm) this.applyZoneEffect(zoneForWave(this.wave, this.zoneOrder).effect);
  }

  /** de verhoogde stats die Magic Hand net te pakken kreeg */
  private stolen: ReturnType<typeof raisesOf> = [];
  /** Thunder Field: elke beurt een random stat omlaag */
  private shockTick(e: Fighter) {
    if (e.shocked <= 0) return;
    e.shocked--;
    const k = sabotageStat(e, this.rng);
    if (k) e.raise(k, -1);
  }

  /** Debris Storm: Silvers puin raakt de vijand aan het eind van de beurt, ook als hij op de bank zit */
  private stormTick(e: Fighter) {
    if (e.storm <= 0 || !e.stormBy || e.fainted) return;
    e.storm--;
    const by = e.stormBy, hit = calcHit(by, e, { ...MOVES.stormHit, power: e.stormPower }, this.rng, 0, 1 + (this.has('cyanSigil') ? SIGIL_PER * by.debris : 0)), cap = shieldCap(e, hit.damage), before = e.hp;
    e.hp = Math.max(0, e.hp - cap.damage);
    this.stat(by).dmg += before - e.hp;
    if (e.fainted) { this.stat(by).kos++; return; }
    if (cap.broken) {
      if (e.def.id === 'eggrobo') enterFinalPhase(e, finalPhaseFor(e));
      if (!Battle.opts.noRage) for (const [k, v] of shieldRage(e, cap.broken, this.rng).raises) e.raise(k, v);
    }
  }

  private endOfTurn() {
    if (this.teamBless > 0) this.teamBless--;
    if (this.ultStun) { if (this.ultStun.stun > 0) this.ultStun.stun--; this.ultStun = undefined; }
    const e = this.enemy;
    if (e && !e.fainted) { this.shockTick(e); this.stormTick(e); }
    if (e?.fainted) return;
    if (e) {
      if (e.def.trait === 'piggyBank' && !Battle.opts.noTraits && e.stages.def < PIGGY_MAX_DEF) e.raise('def', 1);
      if (e.has('nullField') && this.player && !this.player.fainted) for (const k of Object.keys(this.player.stages) as StageKey[]) if (this.player.stages[k] > 0) this.player.stages[k]--;
      if (!Battle.opts.noTraits) {
        const ev = traitEndOfTurn(e, this.rings);
        this.rings -= ev.stole;
        if (ev.fled) this.foeFled = true;
      }
    }
    this.statusTick(this.player);
    this.heatTick(this.player);
    if (e) banditCharge(e);
  }
  /** Hot Crater: de hitte (`safe`: laat minstens 1 HP over). Ook op de beurt waarin je wint, behalve na de zone-boss. */
  private heatTick(p: Fighter, safe = false) {
    const burn = (this.fieldEffect?.burn ?? 0) * (this.has('winterScarf') ? SCARF_HEAT : 1);
    if (!burn || p.fainted || this.has('sunglasses')) return;
    p.hp = Math.max(safe ? 1 : 0, p.hp - Math.max(1, Math.floor(p.maxHp * burn)));
    if (p.fainted) this.stat(p).downs++;
  }
  /** De beurt waarin je wint telt ook: gif, ijs, hitte en de tellers (je laatste held blijft staan). */
  private winTick() {
    const last = this.party.filter(f => !f.fainted).length <= 1;
    this.statusTick(this.player, last);
    if (!this.isBoss) this.heatTick(this.player, last);
    this.calmTick();
  }

  /** Inhibitor Rings: Shadow houdt zijn verhogingen als hij wisselt */
  private keepRaises(f: Fighter) { return f.def.id === 'shadow' && this.has('inhibitorRings'); }
  switchTo(next: Fighter, resetStages = true) {
    this.waveFighters.add(next);
    const prev = this.player;
    if (prev === next) return;
    if (resetStages) dropStages(prev, this.keepRaises(prev));
    prev.windup = '';
    prev.guarding = false;
    this.player = next;
    this.openGift(next);
  }
  /** Cheer Hammer: zoveel ATK zit er in het cadeautje voor wie erin komt */
  private gift = 0;
  private openGift(f: Fighter) {
    if (this.gift && !f.fainted) { f.raise('atk', this.gift); this.gift = 0; }
    if (this.relicState.heatGift && !f.fainted && f.def.id !== 'knuckles') { f.raise('atk', this.relicState.heatGift); this.relicState.heatGift = 0; }
  }
  private teamGuard = 0;
  private tagged = false;
  private treasure = false;
  /** Tag Guard: wie erin komt slaat gratis met een willekeurige move */
  private tagHit(f: Fighter, e: Fighter) {
    const moves = f.learned.map(id => MOVES[id]).filter(m => isAttack(m) && !m.windup && !m.pivot && (m.cost ?? 0) < MAX_BOOST);
    const m = pick(this.rng, moves.length ? moves : [MOVES.spinAttack]), n = m.multiHit ? hitCount(m, this.rng) : 1;
    for (let i = 0; i < n && !e.fainted; i++) this.doAttack(f, e, i ? { ...m, selfStages: undefined } : m, undefined, 0, 1, true);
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
    this.waveDuo = true;
    this.log.duo.waves++;
    const second = new Fighter(pick(this.rng, enemies), this.enemy.level);
    second.statMult = this.enemy.statMult; second.spdMult = this.enemy.spdMult;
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
    dropStages(out, this.keepRaises(out));
    out.windup = ''; out.guarding = false;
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
      if (this.itemsUsed < this.itemsPerFight()) {
        const use = this.policy.item(this);
        if (use && (this.bag[use.id] ?? 0) > 0) { this.bag[use.id]--; ITEMS[use.id].use(use.target); this.itemsUsed++; this.log.itemsUsed++; }
      }
      this.duoTurn();
      let ended = false;
      if (this.aliveFoes().length) {
        if (!this.duoFaints()) return this.lose(kind, foeId);
        this.endOfTurnDuo();
        this.calmTick();
        ended = true;
      }
      if (!this.aliveFoes().length && (!ended || this.foes.some(f => f.stormBy && !f.fled))) {
        this.recordFight(kind, turns, hpBefore);
        this.log.duo.won++;
        this.enemy = this.foes[0];
        if (!this.duoFaints() && this.party.every(f => f.fainted)) return this.lose(kind, foeId);
        this.duo = false; this.partner = undefined;
        if (this.player.fainted) { const a = this.party.filter(f => !f.fainted); if (!a.length) return this.lose(kind, foeId); this.player = a[0]; }
        this.winTick();
        this.winWave(this.foes.slice(1).filter(f => !f.fled));
        this.foes = [];
        if (this.party.every(f => f.fainted)) return this.lose(kind, foeId);
        return true;
      }
      if (!this.duoFaints()) return this.lose(kind, foeId);
      if (!this.aliveFoes().length) { this.recordFight(kind, turns, hpBefore); this.duo = false; this.partner = undefined; this.foes = []; return true; }
    }
    return this.lose(kind, `stalled:${foeId}`);
  }

  /** Eén ronde in een duo: beide helden en beide vijanden kiezen, dan op volgorde van priority en speed. */
  private duoTurn() {
    this.rv.turns++;
    this.turnStart();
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
    const speed = (a: Act) => (a.swap ? 99 : a.who.has('quick') ? 50 : a.move.priority) * 10000 + a.who.spd + this.rng() * 0.5;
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
          this.doAttack(a.who, other, { ...a.move, power: a.move.power + (a.move.perDebris ?? 0) * a.who.debrisThrown, perDebris: undefined, throwDebris: undefined, noLift: true, selfStages: undefined, teamTwirl: undefined, clearField: undefined }, undefined, 0, 1, false);
        }
        // Glove Punch: wisselen met de bank (geen bank = geen wissel)
        if (a.move.pivot && this.lastLanded && !a.who.fainted) {
          const b = this.bench();
          if (b.length) { const nx = b.length > 1 ? this.policy.next(this, b) : b[0]; const baton = a.move.baton ? raisesOf(a.who) : a.move.stealRaises ? this.stolen : []; this.swapActive(a.who, nx); for (const [k, v] of baton) nx.raise(k, v); for (const [k, v] of Object.entries(a.move.pivotStages ?? {})) nx.raise(k as StageKey, v ?? 0); if (this.has('gloveSpring')) this.gloveSpringFor = nx; }
          else if (a.move.stealRaises) for (const [k, v] of this.stolen) a.who.raise(k, v);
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
        if (this.tagged) { this.tagged = false; const b = this.bench(); if (b.length && !target.fainted && !a.who.fainted) { const nx = b.length > 1 ? this.policy.next(this, b) : b[0]; this.swapActive(target, nx); const back = this.ctx(nx, a.who); this.tagHit(nx, a.who); back(); } }
      }
    }
    this.flinched.clear();
    for (const h of [this.player, this.partner]) if (h) { h.guarding = false; h.debrisSafe = false; }
    for (const f of [...this.heroes(), ...this.foes]) if (f.superTurns > 0) f.superTurns--;
    for (const f of this.heroes()) this.tickForm(f);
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
      if (tm.power > 0) this.doAttack(lead, t, move, undefined, 0, this.teamBless > 0 ? 1 + this.teamBlessBonus : 1, false);
      if (t.fainted) continue;
      for (const [k, v] of Object.entries(tm.targetStages ?? {})) t.raise(k as StageKey, v);
      if (tm.sabotage) { const k = sabotageStat(t, this.rng); if (k) t.raise(k, -1); }
      if (tm.stunChance && canStun(t) && this.rng() < tm.stunChance) t.stun = Math.max(t.stun, 1);
    }
    restore();
    if (tm.skipTurn && !this.skipUsed) { this.skipUsed = true; for (const t of this.aliveFoes()) if (canStun(t)) t.stun = Math.max(t.stun, 1); }
    for (const h of [lead, mate]) {
      if (h.fainted) continue;
      if (tm.heal) h.hp = Math.min(h.maxHp, h.hp + Math.ceil(h.maxHp * tm.heal));
      if (tm.recoil) { h.hp = Math.max(0, h.hp - Math.ceil(h.maxHp * tm.recoil)); if (h.fainted) this.stat(h).downs++; }
      if (tm.boost) h.gainBoost(tm.boost);
      if (tm.debris && usesDebris(h)) h.debris = Math.min(MAX_DEBRIS, h.debris + tm.debris);
      for (const b of tm.buffs ?? []) if (b.who === 'both' || b.who === h.def.id) for (const [k, v] of Object.entries(b.stages)) h.raise(k as StageKey, v);
      if (tm.evade === h.def.id) h.evade = Math.max(h.evade, 1);
    }
    if (tm.shield) this.buffs.shieldHit = true;
    if (tm.bless) { this.teamBless = tm.bless; this.teamBlessBonus = tm.blessBonus ?? TEAM_BLESS_BONUS; }
  }

  /**
   * Team-move in een solo-gevecht, met een teamgenoot van de bank: gratis, alle stats gaan naar wie er staat.
   * Een goede speler bewaart hem voor een rival of boss als die eraan komt.
   */
  private soloTeamMove(): boolean {
    const p = this.player, e = this.enemy;
    if (this.duo || Battle.opts.noSoloTeam || this.teamGauge < (Battle.opts.gaugeMax ?? TEAM_GAUGE_MAX)) return false;
    const big = this.isBoss || !!this.rival, next = this.wave % 5 === 0 ? 0 : 5 - this.wave % 5;
    if (!big && next <= 2) return false;
    const hurt = p.hp / p.maxHp < 0.5;
    const options = this.party.filter(f => f !== p && !f.fainted).map(mate => ({ mate, tm: teamMoveFor(p.def.id, mate.def.id)! })).filter(o => o.tm);
    if (!options.length) return false;
    const score = (tm: TeamMoveDef) => soloPower(tm) * (tm.alwaysCrit ? 1.5 : 1) + (tm.skipTurn ? 50 : 0) + (tm.heal ?? 0) * (hurt ? 400 : 60) + (tm.shield ? 30 : 0) + (tm.bless ? 60 * (tm.blessBonus ?? TEAM_BLESS_BONUS) / TEAM_BLESS_BONUS : 0) + (tm.buffs?.length ?? 0) * 20;
    const { mate, tm } = options.sort((a, b) => score(b.tm) - score(a.tm))[0];
    this.teamGauge = 0;
    this.log.duo.soloMoves = (this.log.duo.soloMoves ?? 0) + 1;
    if (tm.power > 0) this.doAttack(p, e, { id: tm.id, name: tm.name, power: Math.round(soloPower(tm) * (Battle.opts.teamPower ?? 1)), accuracy: 100, priority: 0, anim: 'ultimate', cost: MAX_BOOST, team: true, alwaysCrit: tm.alwaysCrit, critDouble: tm.critDouble, ignoreDefBoost: tm.ignoreDefBoost, desc: '' },
      undefined, 0, this.teamBless > 0 ? 1 + this.teamBlessBonus : 1, false);
    if (!e.fainted) {
      for (const [k, v] of Object.entries(tm.targetStages ?? {})) e.raise(k as StageKey, v);
      if (tm.sabotage) { const k = sabotageStat(e, this.rng); if (k) e.raise(k, -1); }
      if (tm.stunChance && canStun(e) && this.rng() < tm.stunChance) e.stun = Math.max(e.stun, 1);
      if (tm.skipTurn && !this.skipUsed && canStun(e)) { this.skipUsed = true; e.stun = Math.max(e.stun, 1); }
    }
    for (const f of [p, mate]) {
      if (tm.heal) f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * tm.heal));
      if (tm.recoil) f.hp = Math.max(1, f.hp - Math.ceil(f.maxHp * tm.recoil));
      if (tm.boost) f.gainBoost(tm.boost);
      if (tm.debris && usesDebris(f)) f.debris = Math.min(MAX_DEBRIS, f.debris + tm.debris);
    }
    if (tm.bless) { this.teamBless = tm.bless; this.teamBlessBonus = tm.blessBonus ?? TEAM_BLESS_BONUS; }
    if (tm.evade) p.evade = Math.max(p.evade, 1);
    for (const b of tm.buffs ?? []) for (const [k, v] of Object.entries(b.stages)) p.raise(k as StageKey, v);
    if (tm.shield) this.buffs.shieldHit = true;
    return true;
  }

  private endOfTurnDuo() {
    if (this.teamBless > 0) this.teamBless--;
    this.updateAuras();
    for (const e of this.aliveFoes()) {
      this.shockTick(e);
      this.stormTick(e);
      if (e.fainted) continue;
      if (e.def.trait === 'piggyBank' && !Battle.opts.noTraits && e.stages.def < PIGGY_MAX_DEF) e.raise('def', 1);
      if (!Battle.opts.noTraits) {
        const ev = traitEndOfTurn(e, this.rings);
        this.rings -= ev.stole;
        // Slot vlucht: hij is weg (geen EXP of rings voor hem)
        if (ev.fled) { e.fled = true; e.hp = 0; }
      }
    }
    for (const p of this.heroes()) {
      if (p.poison > 0) { p.hp = Math.max(0, p.hp - poisonDamage(p)); p.poison--; this.hpTick(p); if (p.fainted) { this.stat(p).downs++; continue; } }
      if (p.frozen > 0) p.frozen--;
      if (p.healBuff > 0) p.healBuff--;
      this.heatTick(p);
    }
  }

  // ------------------------------------------------------------------ gewonnen
  private winWave(extraFoes: Fighter[] = []) {
    if (this.player.def.passive?.id === 'speedster' && !this.player.fainted) this.player.raise('spd', 1);
    // duo: de tweede vijand telt ook voor EXP en rings
    const extra = Battle.opts.duoReward ?? DUO_SECOND_REWARD;
    for (const e of extraFoes) {
      // (rings komen uit je zone-rank; een Piggy Bank laat wel een zak rings vallen)
      if (e.def.trait === 'piggyBank' && !Battle.opts.noTraits) this.rings += ringBag(this.wave);
      if (e.stolen) this.rings += Math.round(e.stolen * THIEF_BONUS);
      const x = Math.round((e.def.expYield + e.level * 3) * extra);
      if (x <= 0) continue;
      if (!this.player.fainted) this.player.gainExp(x, this.cap());
      this.teamExp(x);
    }
    this.minTier = this.alarmWave && !this.rival ? 'uncommon' : 'common';
    // de rank van deze wave (src/data/ranks.ts)
    const rank = waveRank({ turns: this.rv.turns, par: this.parNow(), hurt: this.waveHurt, ko: this.downsNow() > this.downsAtStart, duo: this.waveDuo });
    this.zoneRanks.push(rank);
    (this.log.ranks ??= { SS: 0, S: 0, A: 0, B: 0, C: 0 })[rank]++;
    const quick = this.has('timeAttack') && (rank === 'SS' || rank === 'S' || rank === 'A');
    if (quick) this.relicState.timeAttack = (this.relicState.timeAttack ?? 0) + 1;
    if (this.has('animalCapsule') && !this.charFoe && !isBossWave(this.wave) && !this.rv.ruby) this.relicState.capsule = (this.relicState.capsule ?? 0) + 1 + extraFoes.length;
    // na een wave alleen zakjes rings: Piggy Bank en Treasure Dig (de rest komt uit je zone-rank)
    const bags = (this.enemy.def.trait === 'piggyBank' && !Battle.opts.noTraits ? 1 : 0) + (this.treasure ? 1 : 0);
    this.rings += Math.round(bags * ringBag(this.wave) * (this.waveMagnet ? 1 + MAGNET_BONUS : 1));
    if (this.enemy.stolen) this.rings += Math.round(this.enemy.stolen * THIEF_BONUS);
    const exp = Math.round((this.enemy.def.expYield + this.enemy.level * 3) * (1 + (this.buffs.expCharm ? EXP_CHARM : 0) + (this.buffs.superExp ? SUPER_EXP : 0)) * (this.has('trainingWeights') && this.wave <= 30 ? 1.5 : 1) * (this.has('expScope') ? 1 + Math.min(0.5, Math.floor(this.rings / 10) / 100) : 1));
    this.player.gainExp(exp, this.cap());
    this.teamExp(exp);
    if (isBossWave(this.wave)) {
      this.party.forEach(f => { f.stages = emptyStages(); f.cleanse(); f.glovesDef = 0; f.sashUsed = false; f.leaveForm(); f.healCount = 0; f.shieldHp = 0; f.chaoGuard = false; }); this.buffs.guardTurns = 0;
      this.relicState.heatGift = 0;
      this.relicState.lifeBelt = 0;
      this.party.forEach(f => { f.boostMoved = 0; });
      this.relicState.speedExtra = 0;
      this.zoneCalm = 0;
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
    if (this.enemy.def.id === EMERL && this.wave <= 10) {
      if (!this.emerlDrained) this.expShare = Math.max(this.expShare, EXP_SHARE_STEPS[0][1]);
      const learned = Object.entries(this.emerlUses).sort((a, b) => b[1] - a[1])[0]?.[0] ?? this.enemy.moves.find(m => m !== 'spinAttack');
      if (learned) this.relicState.emerlMove = learned;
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
    this.relicWaveEnd();
    this.rewards();
  }

  private teamExp(exp: number) {
    const fought = this.party.filter(f => f !== this.player && !f.fainted && this.waveFighters.has(f));
    const bench = this.party.filter(f => f !== this.player && !f.fainted && !this.waveFighters.has(f));
    const rate = benchExpRate(this.expShare, this.emeraldPower());
    const share = Math.max(1, Math.floor(exp * rate));
    for (const f of fought) f.gainExp(exp, this.cap());
    if (rate > 0) for (const f of bench) f.gainExp(share, this.cap());
  }
  /** level cap van de zone (zie levelCap in zones.ts) */
  private cap() { return Battle.opts.noCap ? Infinity : levelCap(this.wave); }

  /** Na elke boss het hele team vol (ook KO); na een main boss ook minstens MAIN_BOSS_BOOST Boost (zoals BattleScene). */
  private bossRecovery() {
    if (this.has('eggMobileCore')) return;
    const main = isMainBossWave(this.wave);
    this.party.forEach(f => { f.hp = f.maxHp; if (main) f.boost = Math.max(f.boost, MAIN_BOSS_BOOST); });
  }

  rewardCtx(): RewardCtx {
    return {
      player: this.player, party: this.party, wave: this.wave, buffs: this.buffs,
      nextIsBoss: isBossWave(this.wave + 1), gainRings: n => { this.rings += n; },
    };
  }

  private rewards() {
    // zone-boss verslagen: een ticket voor de training (wave 50 een Golden Ticket); moves zijn geen rewards meer
    if (isBossWave(this.wave) && !isMainBossWave(this.wave)) { if (bossTicket(this.wave) === 'gold') this.buffs.goldTickets++; else this.buffs.trainTickets++; }
    const choices = rollRewards(this.rewardCtx(), this.has('deathEggBlueprint') ? 4 : 3, this.rng, this.minTier, isBossWave(this.wave) || this.rv.ruby ? BOSS_TIER_ODDS : TIER_ODDS);
    // Death Egg Blueprint: 20% twee, 60% één Eggman Monitor
    const egg = REWARDS.find(r => r.id === 'eggman');
    if (this.has('deathEggBlueprint') && egg) {
      const roll = this.rng();
      let n = (roll < 0.2 ? 2 : roll < 0.8 ? 1 : 0) - choices.filter(r => r === egg).length;
      for (let i = choices.length - 1; i >= 0 && n > 0; i--) if (choices[i] !== egg) { choices[i] = egg; n--; }
    }
    const stock = shopStock(this.wave).map(i => i.price ? { ...i, price: Math.ceil(i.price * (this.has('eggMobileCore') ? 0.5 : 1) * (this.has('discountCard') ? DISCOUNT : 1)) } : i);
    // eerst de shop (zoals een speler meestal doet: healen voor je kiest), dan de reward
    for (const { item, target } of this.policy.shop(this, stock)) {
      if (this.rings < item.price!) continue;
      if (!target && bagCount(this.bag) >= this.bagSize()) continue;
      this.rings -= item.price!;
      this.log.bought[item.id] = (this.log.bought[item.id] ?? 0) + 1;
      if (target) item.use(target);
      else this.bag[item.id] = (this.bag[item.id] ?? 0) + 1;
    }
    const { i, target, move } = this.policy.reward(this, choices);
    tickWaveBuffs(this.buffs);
    choices[i].apply(this.rewardCtx(), target, move);
    this.log.picks[choices[i].id] = (this.log.picks[choices[i].id] ?? 0) + 1;
    this.minTier = 'common';
  }
}
