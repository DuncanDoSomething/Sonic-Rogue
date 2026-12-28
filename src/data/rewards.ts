// ---------------------------------------------------------------------------
// Rewards na elke wave: 3 monitors, elk met een zeldzaamheid (zoals in PokéRogue).
// Healen zit vooral in de shop (en kost rings); rewards zijn voor kracht, geld en tijdelijke buffs.
// ---------------------------------------------------------------------------
import { DRIVE_ADD, DRIVE_MAX, Fighter, ULTIMATE_LEVEL, MAX_BOOST, MOVES, POLISH_MAX, SHARE_UP, SHARE_UP_MAX, polishStep, type DriveStat, type MoveDef } from './fighters';
import { ALTS, type MoveUpgrade } from './moveAlts';
import type { ZoneEffect } from './zones';
import { HEAL_FACTOR, heal, rewardRings } from './items';

export type Tier = 'common' | 'uncommon' | 'rare' | 'superRare' | 'ultraRare';
export const TIERS: Tier[] = ['common', 'uncommon', 'rare', 'superRare', 'ultraRare'];
/**
 * Kans per kaart. Eerst precies die van PokéRogue (75 / 19 / 4.7 / 1.2 / 0.1); spelers vonden rare te zeldzaam (Duncan,
 * 18 dec 2026). Eerst 65 / 24 / 8 / 2.5 / 0.5, maar in de sim maakte dat het spel flink makkelijker; nu ertussenin
 * (19 dec): een rare-of-beter kaart per wave 23% (was 17%).
 */
export const TIER_ODDS: Record<Tier, number> = { common: 0.7, uncommon: 0.215, rare: 0.065, superRare: 0.017, ultraRare: 0.003 };
/** Na een boss (en in Wild zones): meer kans op de zeldzame tiers. */
export const BOSS_TIER_ODDS: Record<Tier, number> = { common: 0.55, uncommon: 0.28, rare: 0.12, superRare: 0.042, ultraRare: 0.008 };
export const TIER_NAME: Record<Tier, string> = { common: 'COMMON', uncommon: 'UNCOMMON', rare: 'RARE', superRare: 'SUPER RARE', ultraRare: 'ULTRA RARE' };
export const TIER_COLOR: Record<Tier, number> = { common: 0x9aa4c4, uncommon: 0x4ade5a, rare: 0x4aa8ff, superRare: 0xc06aff, ultraRare: 0xf2c230 };

/** Tijdelijke effecten van rewards. Geen van allen stapelt: zolang er een actief is, wordt hij niet aangeboden. */
export interface RunBuffs {
  /** de volgende klap op je team doet de helft (Bubble Shield-relic, Guardian Cheer; de Shield-reward is nu een relic) */
  shieldHit: boolean;
  /** Shield+: aantal waves (vanaf de volgende) waarin alle schade gehalveerd is */
  shieldWaves: number;
  /** Invincibility: de eerste aanval in de volgende wave mist */
  dodgeNext: boolean;
  /** Invincibility+: in zoveel waves mist de eerste aanval */
  dodgeWaves: number;
  /** Magnet Shield: dubbele rings uit zoveel waves */
  magnetWaves: number;
  /** Amy's Hammer: +20% crit-kans voor zoveel beurten */
  critTurns: number;
  /** Eggman Alarm: de volgende vijand is een elite, en daarna krijg je minstens uncommon rewards */
  eliteNext: boolean;
  /** Chao Blessing (Cream's ultimate): je team doet meer schade, nog zoveel beurten */
  blessTurns: number;
  /** Guardian Chao: halve schade en iedereen overleeft één KO, nog zoveel beurten */
  guardTurns: number;
  /** Cores (common): het team heeft nog zoveel waves +20% van die stat */
  cores: Record<CoreStat, number>;
  /** Radio Signal: nog zoveel waves meer kans op duo battles */
  signal: number;
  /** EXP Share Up (max 2, de hele run): de bank krijgt per stuk 25% EXP erbij. Verving de EXP Charm en de Super EXP Charm. */
  shareUp: number;
  /** Critical Lens (max 2) en Impact Ring (max 3), de hele run */
  critLens: number; impact: number;
  /** Chaos Echo: elke aanval krijgt een echo */
  echo: boolean;
  /** Training (training.ts): Training Tickets (een Attack gratis), Move Tickets (Move 1 of 2) en Golden Tickets (de ultimate) */
  trainTickets: number; moveTickets: number; goldTickets: number;
}
export type CoreStat = 'atk' | 'def' | 'spd';
export const CORE_BOOST = 0.2;
export const CORE_WAVES = 5;
export const SIGNAL_WAVES = 10;
export const SIGNAL_DUO = 2;
/** Weather Machine in Heat en Mirror Ice: zoveel beurten geen zone-effect */
export const WEATHER_TURNS = 5;
export const CRIT_LENS = 0.1;
export const CRIT_LENS_MAX = 2;
export const IMPACT_FLINCH = 0.05;
export const IMPACT_MAX = 3;
export const ECHO_PART = 0.25;
export const BOOST_RING = 3;
/** Chaos Echo: niet achter ultimates, multi-hits en moves zonder klap (heals, Guard) aan. */
export const canEcho = (f: Fighter, m: MoveDef) => m.power > 0 && !m.multiHit && !m.heal && !m.teamHeal && !m.guard && !m.counter && m.id !== f.ultId;
/** De echo zelf: alleen schade, geen bijeffecten. */
export const echoOf = (m: MoveDef): MoveDef => ({ ...m, selfStages: undefined, targetStages: undefined, extraHit: undefined, recoil: undefined, stun: undefined, poison: undefined, freezeChance: undefined, spendAtk: undefined, spendStages: undefined, superTurns: undefined, selfHeal: undefined, evade: undefined,
  nurse: undefined, sapChance: undefined, soothe: undefined, shareAtk: undefined,
  luckyCard: undefined, cheer: undefined, teamTwirl: undefined, critRefund: undefined, benchBoost: undefined });
/** Na elke wave: de Cores en het Radio Signal tellen af. */
export function tickWaveBuffs(b: RunBuffs) {
  for (const k of ['atk', 'def', 'spd'] as const) if (b.cores[k] > 0) b.cores[k]--;
  if (b.signal > 0) b.signal--;
}
export const emptyBuffs = (): RunBuffs => ({
  shieldHit: false, shieldWaves: 0, dodgeNext: false, dodgeWaves: 0, magnetWaves: 0, critTurns: 0, eliteNext: false, blessTurns: 0, guardTurns: 0,
  cores: { atk: 0, def: 0, spd: 0 }, signal: 0, shareUp: 0, critLens: 0, impact: 0, echo: false,
  trainTickets: 0, moveTickets: 0, goldTickets: 0,
});
export const HAMMER_CRIT = 0.2;
export const MAGNET_BONUS = 1;
export const EGGMAN_DAMAGE = 0.25;
export const SHIELD_FACTOR = 0.5;

export interface RewardCtx {
  player: Fighter;
  party: Fighter[];
  wave: number;
  buffs: RunBuffs;
  /** volgende wave is een boss (dan geen Eggman Alarm) */
  nextIsBoss: boolean;
  gainRings: (n: number) => void;
  /** rings die je nu hebt (Double or Nothing) */
  rings?: number;
  /** de speler kan zelf kiezen (niet in de sim): nodig voor de ruil, de gok en de Memory Chip */
  interactive?: boolean;
  /** relics die je kunt ruilen */
  relics?: number;
  /** het zone-effect waar Weather Machine nu iets aan heeft, en wat hij dan doet */
  zoneReset?: { kind: ZoneEffect['kind']; run: () => string };
}

export interface RewardDef {
  id: string;
  name: string;
  tier: Tier;
  desc: (c: RewardCtx) => string;
  /** één korte regel (max 25 tekens) als er 4 kaarten zijn; anders geldt `desc` */
  short?: (c: RewardCtx) => string;
  /** frame in de ui-atlas of een losse afbeelding (mon_*, chaosdrive, ...); '{hero}' = id van je character */
  icon: string;
  /** hoe vaak hij binnen zijn tier komt (standaard 1; 0 = nooit vanzelf) */
  weight?: number;
  /** '+' op het icoon (de sterkere versie van een monitor) */
  plus?: boolean;
  /** false = niet aanbieden (al actief, niemand heeft het nodig, ...) */
  available?: (c: RewardCtx) => boolean;
  /** 'pick' = je kiest een teamgenoot; die komt dan als `target` binnen */
  target?: 'pick';
  /** wie je mag kiezen bij target 'pick' */
  canTarget?: (f: Fighter) => boolean;
  /** wat deze teamgenoot ermee krijgt, voor op zijn kaart ("ATK 88 > 91") */
  preview?: (f: Fighter) => string;
  /** je kiest ook een move van die teamgenoot: deze mogen */
  moves?: (f: Fighter) => string[];
  /** wat die move wordt ("PWR 60 > 68") */
  movePreview?: (f: Fighter, move: string) => string;
  /** elke keer dat hij gerold wordt een eigen versie (welke move-upgrade, welke kleur Chaos Drive) */
  roll?: (c: RewardCtx, rng: () => number) => RewardDef;
  /** Move Upgrade: deze ene */
  upgrade?: MoveUpgrade;
  apply: (c: RewardCtx, target?: Fighter, move?: string) => string;
}

/** Kan genezen worden: niet KO en niet vol. */
const hurt = (f: Fighter) => !f.fainted && f.hp < f.maxHp;

/** Precies één level erbij (de nieuwe max-HP komt er ook als HP bij). */
export function levelUp(f: Fighter) {
  const before = f.maxHp;
  f.level++;
  if (!f.fainted) f.hp += f.maxHp - before;
}

/** "Amy's", "Tails'" */
const owner = (f: Fighter) => f.name + (f.name.endsWith('s') ? "'" : "'s");
const pickOf = <T>(list: T[], rng: () => number) => list[Math.floor(rng() * list.length)];

/** Cores (zoals de X-items in PokéRogue): +20% op een stat voor het hele team, 5 waves. Dezelfde nog een keer = alleen de teller weer vol; verschillende stats werken samen. */
const core = (stat: CoreStat, name: string): RewardDef => ({
  id: `core_${stat}`, name, tier: 'common', icon: `core_${stat}`, desc: c => c.buffs.cores[stat] > 0 ? `Team ${stat.toUpperCase()} +${Math.round(CORE_BOOST * 100)}%: back to ${CORE_WAVES} waves` : `Team ${stat.toUpperCase()} +${Math.round(CORE_BOOST * 100)}% for the next ${CORE_WAVES} waves`,
  short: () => `Team ${stat.toUpperCase()} +${Math.round(CORE_BOOST * 100)}%, ${CORE_WAVES} waves`,
  apply: c => { c.buffs.cores[stat] = CORE_WAVES; return `${name}! The team gets +${Math.round(CORE_BOOST * 100)}% ${stat.toUpperCase()} for ${CORE_WAVES} waves.`; },
});

/** Chaos Drives (zoals vitamins in PokéRogue): permanent een stat omhoog bij één teamgenoot, met een maximum per stat. */
export const DRIVES: Array<{ stat: DriveStat; color: string; icon: string }> = [
  { stat: 'atk', color: 'Red', icon: 'drive_atk' }, { stat: 'spd', color: 'Purple', icon: 'drive_spd' },
  { stat: 'def', color: 'Green', icon: 'chaosdrive' }, { stat: 'hp', color: 'Yellow', icon: 'drive_hp' },
];
const statNow = (f: Fighter, k: DriveStat) => k === 'hp' ? f.maxHp : f.stat(k);
function drive(d: (typeof DRIVES)[number]): RewardDef {
  const k = d.stat, K = k.toUpperCase();
  const can = (f: Fighter) => f.drives[k] < DRIVE_MAX;
  return {
    id: 'chaosDrive', name: `${d.color} Drive`, tier: 'uncommon', icon: d.icon, weight: 3, desc: () => `${K} +${DRIVE_ADD[k]} for one teammate, for the whole run`, short: () => `${K} +${DRIVE_ADD[k]} for one teammate`, target: 'pick',
    available: c => c.party.some(can), canTarget: can,
    preview: f => { const a = statNow(f, k); f.drives[k]++; const b = statNow(f, k); f.drives[k]--; return `${K} ${a} > ${b}`; },
    apply: (_c, t) => { const a = t!.maxHp; t!.drives[k]++; if (!t!.fainted) t!.hp += t!.maxHp - a; return `${owner(t!)} ${K} rose permanently! (${t!.drives[k]}/${DRIVE_MAX})`; },
  };
}

/**
 * Moves zijn geen rewards meer: je koopt ze in de training in de Sonic Factory (training.ts, Duncan 18 dec 2026).
 * Na een zone-boss krijg je daarom gewone boss-rewards plus een ticket: na wave 10, 30 en 70 een Training Ticket,
 * na wave 50 een Golden Ticket (zo kan elke run een ultimate krijgen, zoals vroeger de ultimates van wave 50).
 */
export const GOLD_WAVE = 50;
export function bossTicket(wave: number): 'train' | 'gold' { return wave === GOLD_WAVE ? 'gold' : 'train'; }

/** moves met power (geen genezing, Guard of Chaos Boost) */
const powered = (f: Fighter) => f.learned.filter(m => MOVES[m].power > 0);

export const REWARDS: RewardDef[] = [
  // ---- common
  core('atk', 'Power Core'), core('spd', 'Speed Core'), core('def', 'Guard Core'),
  { id: 'rings', name: 'Ring Monitor', tier: 'common', icon: 'monitor_ring10', desc: c => `+${rewardRings(c.wave, 1)} rings`,
    apply: c => { const n = rewardRings(c.wave, 1); c.gainRings(n); return `Got ${n} rings!`; } },
  { id: 'boostRing', name: 'Boost Ring', tier: 'common', icon: 'monitor_shoes', desc: () => `Boost +${BOOST_RING} for one teammate`, target: 'pick',
    available: c => c.party.some(f => !f.fainted && f.boost < MAX_BOOST), canTarget: f => !f.fainted && f.boost < MAX_BOOST,
    preview: f => `BOOST ${f.boost} > ${Math.min(MAX_BOOST, f.boost + BOOST_RING)}`,
    apply: (_c, t) => { t!.gainBoost(BOOST_RING); return `${owner(t!)} Boost shot up!`; } },
  { id: 'heal20', name: 'Ring Bundle', tier: 'common', icon: 'monitor_ring5', desc: () => 'Heal 25% HP (min 25 HP)', target: 'pick',
    available: c => c.party.some(hurt), canTarget: hurt, preview: f => healPreview(f, 25, 0.25),
    apply: (_c, t) => `${t!.name} healed ${heal(t!, 25, 0.25)} HP!` },
  { id: 'signal', name: 'Radio Signal', tier: 'common', icon: 'mon_alert', desc: () => `Duo battles ${SIGNAL_DUO}x as likely for ${SIGNAL_WAVES} waves (more EXP)`, short: () => `${SIGNAL_DUO}x duo battles, ${SIGNAL_WAVES} waves`,
    available: c => c.buffs.signal === 0 && c.party.length > 1,
    apply: c => { c.buffs.signal = SIGNAL_WAVES; return `Badniks are coming in pairs for the next ${SIGNAL_WAVES} waves!`; } },
  // ---- uncommon
  { ...drive(DRIVES[0]), name: 'Chaos Drive',
    available: c => DRIVES.some(d => c.party.some(f => f.drives[d.stat] < DRIVE_MAX)),
    roll: (c, rng) => drive(pickOf(DRIVES.filter(d => c.party.some(f => f.drives[d.stat] < DRIVE_MAX)), rng)) },
  { id: 'polish', name: 'Move Polish', tier: 'uncommon', icon: 'movechip', weight: 2, desc: () => `Raises the power of one move (max ${POLISH_MAX} times)`, short: () => "Raises one move's power", target: 'pick',
    available: c => c.party.some(f => powered(f).some(m => (f.polish[m] ?? 0) < POLISH_MAX)), canTarget: f => powered(f).some(m => (f.polish[m] ?? 0) < POLISH_MAX),
    moves: f => powered(f).filter(m => (f.polish[m] ?? 0) < POLISH_MAX), movePreview: (f, m) => `+${polishStep(MOVES[m])} POWER  ${(f.polish[m] ?? 0) + 1}/${POLISH_MAX}`,
    apply: (_c, t, m) => { m ??= powered(t!).find(x => (t!.polish[x] ?? 0) < POLISH_MAX)!; t!.polish[m] = (t!.polish[m] ?? 0) + 1; return `${owner(t!)} ${MOVES[m].name} got stronger!`; } },
  { id: 'heal50', name: '1-Up', tier: 'uncommon', icon: 'oneup_{hero}', weight: 2, desc: () => 'Heal 50% HP (min 60 HP)', target: 'pick',
    available: c => c.party.some(hurt), canTarget: hurt, preview: f => healPreview(f, 60, 0.5),
    apply: (_c, t) => `1-Up! ${t!.name} healed ${heal(t!, 60, 0.5)} HP!` },
  { id: 'bet', name: 'Double or Nothing', tier: 'uncommon', icon: 'bigring_0', desc: () => 'Bet your rings: win double or lose them', short: () => 'Bet your rings on a coin',
    available: c => !!c.interactive && (c.rings ?? 0) >= 20, apply: () => '' },
  // (alleen nog via Death Egg Blueprint)
  { id: 'eggman', name: 'Eggman Monitor', tier: 'uncommon', icon: 'mon_eggman', weight: 0,
    desc: c => `+${rewardRings(c.wave, 4)} rings, team -25% HP`,
    available: c => c.party.some(f => !f.fainted && f.hp > 1),
    apply: c => {
      const n = rewardRings(c.wave, 4);
      c.gainRings(n);
      // niemand gaat er KO van: minimaal 1 HP
      c.party.filter(f => !f.fainted).forEach(f => { f.hp = Math.max(1, f.hp - Math.ceil(f.maxHp * EGGMAN_DAMAGE)); });
      return `Eggman's trap! Your team lost 25% HP, but you got ${n} rings.`;
    } },
  // ---- rare
  { id: 'trainTicket', name: 'Training Ticket', tier: 'rare', icon: 'ticket_train', weight: 1, desc: () => 'A free Attack at the training', short: () => 'A free Attack',
    apply: c => { c.buffs.trainTickets++; return 'Got a Training Ticket! Trade it for a new Attack in the Sonic Factory.'; } },
  // (het paarse ticket, voor Move 1 en Move 2: Duncan, 21 dec 2026)
  { id: 'moveTicket', name: 'Move Ticket', tier: 'rare', icon: 'ticket_move', weight: 1, desc: () => 'A free Move 1 or Move 2 at the training', short: () => 'A free Move 1 or Move 2',
    apply: c => { c.buffs.moveTickets++; return 'Got a Move Ticket! Trade it for a new Move 1 or Move 2 in the Sonic Factory.'; } },
  { id: 'trade', name: "Rouge's Trade", tier: 'rare', icon: 'type_fly', weight: 1.5, desc: () => 'Swap a relic for a random one of the same rarity', short: () => 'Swap one of your relics',
    available: c => !!c.interactive && (c.relics ?? 0) > 0, apply: () => '' },
  { id: 'level', name: 'Level Capsule', tier: 'uncommon', icon: 'monitor_random', weight: 2, desc: () => '+1 level for one teammate', target: 'pick',
    preview: f => `LV ${f.level} > ${f.level + 1}`,
    apply: (_c, t) => { levelUp(t!); return `${t!.name} grew to Lv.${t!.level}!`; } },
  // (de twee EXP Charms werden één reward voor de bank, die twee keer kan komen: Duncan, 21 dec 2026)
  { id: 'shareUp', name: 'EXP Share Up', tier: 'rare', icon: 'monitor_ring5', weight: 1.5, desc: c => `Bench +${Math.round(SHARE_UP * 100)}% EXP for the whole run (${c.buffs.shareUp}/${SHARE_UP_MAX})`, short: () => `Bench +${Math.round(SHARE_UP * 100)}% EXP, whole run`,
    available: c => c.buffs.shareUp < SHARE_UP_MAX, apply: c => { c.buffs.shareUp++; return `The Exp. Share got stronger: your bench gets ${Math.round(SHARE_UP * 100)}% more EXP for the rest of the run!`; } },
  { id: 'critLens', name: 'Critical Lens', tier: 'rare', icon: 'mon_tornado', weight: 2, desc: c => `Team +${Math.round(CRIT_LENS * 100)}% crit chance (${c.buffs.critLens}/${CRIT_LENS_MAX})`, short: () => `Team +${Math.round(CRIT_LENS * 100)}% crit chance`,
    available: c => c.buffs.critLens < CRIT_LENS_MAX, apply: c => { c.buffs.critLens++; return `The team gets +${Math.round(CRIT_LENS * 100)}% crit chance for the rest of the run!`; } },
  { id: 'weather', name: 'Weather Machine', tier: 'rare', icon: 'mon_moon', weight: 1.5, short: () => 'Resets the zone effect',
    desc: c => ({ frostbite: 'Frostbite: the whole team is warm again', wind: 'The wind clock goes back to 0', heat: `No Heat for ${WEATHER_TURNS} turns`, mirror: `No Mirror Ice for ${WEATHER_TURNS} turns`, gacha: '', groove: '' })[c.zoneReset?.kind ?? 'heat'],
    available: c => !!c.zoneReset, apply: c => c.zoneReset!.run() },
  // ---- super rare
  { id: 'goldTicket', name: 'Golden Ticket', tier: 'superRare', icon: 'ticket_gold', weight: 1, desc: () => 'A free ultimate at the training', short: () => 'A free ultimate',
    apply: c => { c.buffs.goldTickets++; return 'Got a Golden Ticket! Trade it for a new ultimate in the Sonic Factory.'; } },
  // (de keuze zelf doet het gevecht: het relic-kaartje, 1 uit 2)
  { id: 'capsule', name: 'Relic Capsule', tier: 'superRare', icon: 'capsule', weight: 1.5, desc: () => 'Pick 1 of 2 relics', short: () => 'Pick 1 of 2 relics',
    available: c => !!c.interactive, apply: () => '' },
  { id: 'shard', name: 'Emerald Shard', tier: 'rare', icon: 'shard', weight: 2, desc: () => 'Whole team +1 level',
    apply: c => { c.party.forEach(levelUp); return 'A shard of the Master Emerald! The whole team grew a level.'; } },
  { id: 'impact', name: 'Impact Ring', tier: 'superRare', icon: 'monitor_power', weight: 1.5, desc: c => `All attacks have a +${Math.round(IMPACT_FLINCH * 100)}% flinch chance (${c.buffs.impact}/${IMPACT_MAX})`, short: () => `+${Math.round(IMPACT_FLINCH * 100)}% flinch on all attacks`,
    available: c => c.buffs.impact < IMPACT_MAX, apply: c => { c.buffs.impact++; return `Your attacks have a ${Math.round(IMPACT_FLINCH * c.buffs.impact * 100)}% chance to make the enemy flinch!`; } },
  { id: 'alarm', name: 'Eggman Alarm', tier: 'superRare', icon: 'mon_alert', weight: 0, desc: () => 'Next fight: a zone boss',
    available: c => !c.buffs.eliteNext && !c.nextIsBoss,
    apply: c => { c.buffs.eliteNext = true; return 'Eggman sounded the alarm! The next enemy is a zone boss. Beat it for boss rewards.'; } },
  // ---- ultra rare
  { id: 'fusion', name: 'Chaos Fusion', tier: 'ultraRare', icon: 'emerald_fusion', desc: () => '+50% power for one of your trained moves', short: () => '1.5x power for a new move', target: 'pick',
    available: c => c.party.some(f => fusable(f).length > 0), canTarget: f => fusable(f).length > 0,
    moves: f => fusable(f), movePreview: () => 'x1.5!',
    apply: (_c, t, m) => { m ??= fusable(t!)[0]; t!.fused.push(m); return `${owner(t!)} ${MOVES[m].name} is fused with Chaos energy!`; } },
  { id: 'echo', name: 'Chaos Echo', tier: 'ultraRare', icon: 'mon_swap', desc: () => `Normal attacks hit again for ${Math.round(ECHO_PART * 100)}% damage`, short: () => `Attacks hit again for ${Math.round(ECHO_PART * 100)}%`,
    available: c => !c.buffs.echo, apply: c => { c.buffs.echo = true; return "Your team's normal attacks now hit again!"; } },
];
function fusable(f: Fighter) { return f.learned.filter(m => ALTS[m] && MOVES[m].power > 0 && !f.fused.includes(m)); }
export function healPreview(f: Fighter, flat: number, part: number) { return `HP ${f.hp} > ${Math.min(f.maxHp, f.hp + Math.ceil(Math.max(flat, f.maxHp * part) * HEAL_FACTOR.value))}`; }

/** Tier trekken; `min` = minimaal deze tier (na een Eggman Alarm). */
export function rollTier(rng: () => number = Math.random, min: Tier = 'common', odds: Record<Tier, number> = TIER_ODDS): Tier {
  const allowed = TIERS.slice(TIERS.indexOf(min));
  const total = allowed.reduce((n, t) => n + odds[t], 0);
  let r = rng() * total;
  for (const t of allowed) { r -= odds[t]; if (r < 0) return t; }
  return allowed[allowed.length - 1];
}

/**
 * 3 verschillende rewards. Per kaart een tier; is er in die tier niks beschikbaar, dan een tier lager
 * (en anders hoger), zodat je nooit een lege kaart krijgt.
 */
export function rollRewards(c: RewardCtx, n = 3, rng: () => number = Math.random, min: Tier = 'common', odds: Record<Tier, number> = TIER_ODDS): RewardDef[] {
  const out: RewardDef[] = [];
  const free = (t: Tier) => REWARDS.filter(r => r.tier === t && (r.weight ?? 1) > 0 && !out.some(o => o.id === r.id) && (r.available?.(c) ?? true));
  for (let i = 0; i < n; i++) {
    const t = rollTier(rng, min, odds);
    const idx = TIERS.indexOf(t);
    const order = [...TIERS.slice(0, idx + 1).reverse(), ...TIERS.slice(idx + 1)].filter(x => TIERS.indexOf(x) >= TIERS.indexOf(min));
    const fallback = [...order, ...TIERS.filter(x => !order.includes(x))];
    for (const tier of fallback) {
      const pool = free(tier);
      if (!pool.length) continue;
      let x = rng() * pool.reduce((sum, r) => sum + (r.weight ?? 1), 0);
      const r = pool.find(q => (x -= q.weight ?? 1) < 0) ?? pool[pool.length - 1];
      out.push(r.roll ? r.roll(c, rng) : r);
      break;
    }
  }
  return out;
}
