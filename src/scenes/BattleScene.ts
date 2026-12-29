import Phaser from 'phaser';
import { DEBRIS_TAKEN, MAX_DEBRIS, canIce, hitChance, debrisFor, moveType, moveTypeIcon, PSYCHO_CRIT, extraCrit, psychoStat, liftDebris, startStorm, usesDebris, formRaises, shieldRage, FOE_SELF_HEAL, onLastShield, makeHammer, startHammerTank, type FighterDef, BLESS_BONUS, BLESS_TURNS, GUARDIAN_TURNS, GUARDIAN_TAKEN, BOOST_ON_HIT, FIGHTER_TYPES, EMERALD_EXP_BONUS, benchExpRate, LIFEFORM_KO_BOOST, chaosControlled, chaosSpearSplash, SASH_MIN_HP, dodgeChance, speedBonus, luckyInfo, isGuardian, GUARDIAN_MAX_ATK, GUARDIAN_SURVIVE_CHANCE, RIVAL_SHIELDS, RIVAL_TRAITS, RIVAL_REVIVE_ATK, applyRival, stagesAfterSwitch, banditCharge, BANDIT_LOOT, BANDIT_START, BANDIT_CHANCE, stealBoost, applyFoeKit, sabotageStat, hardenHit, HARDEN_HITS, hitCount, FORMS, SPIKE_TAKEN, TEAM_GUARD_HITS, HEAT_GIFT_MAX, HEAL_POWER_MAX, HUG_SHIELD_MAX, MARK_BONUS, SUPER_VULNERABLE, THUNDER_SPLIT, FREEZE_TURNS, FREEZE_DMG, FREEZE_SPD, chaoRevival, ironWill, rivalOptions, ULT_CHAIN_MAX, shieldCap, FIGHTERS, Fighter, HEROES, RIVAL_HEROES, MAX_BOOST, MOVES, MoveDef, StageKey, ULTIMATE_LEVEL, calcHit, critChance, isKo, BOSS_DEF_MAX, chaoCareBench, CHAO_CARE_HEAL, emptyStages, FLINCH_CHANCE, MAX_PARTY, movePower, passesUnder, polishLabel, reachesSky, stageMultiplier, typeMultiplier, chargeMult, luckyExtraChance, PIGGY_MAX_DEF, SHELL_FACTOR, poisonDamage, shellHit, spikeRecoil, traitMove, traitEndOfTurn, mirrorReflect, THIEF_BONUS, FINAL_PHASE_TYPES, finalPhaseFor, enterFinalPhase, isCharFoe, drainOf, patternMove, rivalMove, koMove, EMERL, emerlDef, EMERL_COPY_MAX, EXP_SHARE, SHARE_UP, SHARE_UP_MAX, COUNTERS, rivalCounter, canStun, isDebuffed, type CounterId, type Card, drawCard, CARD_HEAL, CARD_BOOST, CHEER_MAX, ALL_IN_HEAL, TRAITS, startLearning, learnFrom, learnShields, makeFists, makeLastEggman, resetRaise } from '../data/fighters';
import { INTRO_BOSS, INTRO_BOSS_MODS, ZONE_TIP, DEFAULT_ZONE_ORDER, EMERALDS, MAIN_BOSS_BOOST, MAIN_BOSS_SHIELDS, shadowBossMods, ZONE_BOSS_SHIELDS, ZONES, mainBossFor, foeMods, START_RINGS, isBossWave, isEliteWave, isMainBossWave, rivalChance, rivalLevelBonus, foeLevelFor, levelCap, rollZoneOrder, waveInZone, zoneForWave, isFinalWave, FINAL_BOSS_SHIELDS, FINAL_BOSS_HP, FINAL_BOSS_ATK, ZONE_BOSSES, rollZoneBosses, zoneBossFor, extraZoneBoss, FIRST_RIVAL_LEVEL_DOWN } from '../data/zones';
import { buildSummary } from '../data/summary';
import { FINAL_UNLOCKS, isUnlocked, unlock } from '../data/unlocks';
import { STREAM, newSeed, pickWith, shuffleWith, streamFor } from '../data/rng';
import { clearRun, fighterFromSave, fighterToSave, saveRun, type RunSave } from '../data/save';
import type { ZoneEffect } from '../data/zones';
import { mapTripFor } from '../data/zoneTrips';
import { WILD, WILD_BOSS_TIER_ODDS, WILD_TIER_ODDS, applyRouteChoice, routeOptions, type RouteOption } from '../data/routes';

/** true = bosses krijgen jouw type. Met een party van 3 kun je wisselen, dus nu uit. */
const BOSS_TYPE_NEUTRAL = false;
import { Backdrop } from './Backdrop';
import { BAG_SIZE, HEAL_FACTOR, ITEMS, ITEMS_PER_FIGHT, ItemDef, bagCount, rerollCost, shopStock, ringBag, rewardRings } from '../data/items';
import { PAR, RANKS, TIME_ATTACK_PAR, parFor, waveRank, zonePay, zonePoints, type FightKind, type Rank } from '../data/ranks';
import { RankMeter, rankFlash } from './rankMeter';
import { scoreWindow } from './scoreWindow';
import type { StartRelic } from './tailsGift';
import { zoneResults } from './zoneResults';
import { BOSS_TIER_ODDS, CORE_BOOST, CRIT_LENS, ECHO_PART, HAMMER_CRIT, IMPACT_FLINCH, MAGNET_BONUS, REWARDS, SHIELD_FACTOR, SIGNAL_DUO, WEATHER_TURNS, GOLD_WAVE, bossTicket, TIER_COLOR, TIER_ODDS, TIER_NAME, canEcho, echoOf, emptyBuffs, healPreview, rollRewards, tickWaveBuffs, type CoreStat, type RewardCtx, type RewardDef, type RunBuffs, type Tier } from '../data/rewards';
import { battleTimeScale, charDelay, holdFactor, settings } from '../data/settings';
import { addHelpButton, addMenuButton } from './ui';
import { HUD, RingCounter, checkerBand, sonicPanel, tooltip } from './hud';
import { richText, richLine, wrapChars, RICH } from './richText';
import { EnemyPanel, shortName } from './enemyPanel';
import { batonCatch, batonDash, blueTornado, bounceAttack, homingChain, homingMark, mirageDash, quickStep, sonicWind } from './sonicMoves';
import { homingAttack, lightSpeedCombo, sonicAttack, superCombo } from './sonicBasics';
import { allIn, amyAttack, cheerHammer, dizzyTwirl, giftOpen, giftStand, hammerStorm, hammerTwirl, heartThrob, heavyHammer, luckyCard, pikoHammer, risingTwirl, roseBarrage, roseTyphoon, teamTwirl, tornadoHammer } from './amyMoves';
import { badnikAttack } from './badnikMoves';
import { DebrisOrbit, TEAL, TEAL_DEEP, debrisTint, type Rock } from './debris';
import { grabAll, meteorSmash, psychoSmash, silverAttack } from './silverMoves';
import { absorbFx, debrisStorm, grandMeteor, gust, holdSmash, noUseStance, noUseThrow, psychicKnife, psychoshock, scrapMagnet, stormFront, stormStrike, teleportDash } from './silverAlts';
import { espAura, espBoost, espEnd, espKO, espTransform, mindCrush } from './silverEsp';
import { airLift, copterDive, copterDrill, dummyRing, fieldZap, glovePunch, magicGift, magicHand, powerGlove, spareBattery, tailsAttack, thunderCannon, thunderField, thunderPoles, thunderShoot, twinTails } from './tailsMoves';
import { superAttack, superKO } from './superTurns';
import { superAura, superBoost, superSonicEnd, superSonicTransform, superTempo } from './superSonic';
import { ZonePanel, type ZoneInfo, type ZoneRow } from './zonePanel';
import { addTypeButton, buildTypeChart } from './typeChart';
import { type VoiceKey, audio, MusicKey } from '../audio';
import { endless, glideAttack, movers, nudge, stopMoving, type HeroCtx } from './heroMoves';
import { bigHug, blessing, braveCheer, chaoArmy, chaoAttack, chaoCheer, chaoSwarm, cheeseMissile, creamAttack, earWhip, flowerToss, lullaby, pepRally } from './creamMoves';
import { pickTalk, pickFinalTalk } from '../data/dialogue';
import { playTalk, type TalkHandle } from './talk';
import { bigText, cutIn, fxOnce, hearts, shockwave, type UltCtx } from './ultimates';
import { chaosBoost as emerlBoost, chaosControl as emerlControl, chaosSpear as emerlSpear, chaosSplash } from './shadowMoves';
import { bloodChaos, chaosBoost, chaosControl, chaosDrain, chaosFocus, chaosRift, chaosSnap, chaosSpears, chaosUpper, shadowAttack, sharedChaos } from './chaosMoves';
import { counterPunch, deepImpact, guardCounter, guardStance, heatCatch, heatCharge, heatDive, instantHeat, ironJab, knucklePunch, knucklesAttack, megatonHook, oneTwo, sharedDive, spikeCounter, treasureDig } from './knucklesMoves';
import { chaosNightmare, chaosRampage, superBarrage, superShadowEnd, superShadowTransform } from './superShadow';
import { AERO_SKY, AERO_TILT, AeroTail, BOSS_PLATFORM, BallSpin, DiscGlow, HammerChain, SaucerArm, TankGun, ToyBomb, WheelSnow, aeroClimb, aeroCrash, aeroEnter, aeroFall, aeroLand, aeroRestart, aeroSmoke, aeroWreck, armFree, armGrab, armGust, armLand, armPunch, armSqueeze, ballRoll, bombRun, bombSpot, chaserEnter, cubeRoll, cubeStay, discLight, discThrow, discsOut, eggmanFlees, gunPop, hammerCrank, hammerMove, hammerRepair, hammerSlam, hammerSweep, hammerSwing, maceShot, machineDefeat, machineFor, malletBack, malletDown, saucerAlarm, saucerBeam, saucerBlast, saucerEnter, saucerSmoke, tailSwing, tankBackfire, tankBump, tankEnter, tankLoad, tankMortar, tankPop, tankShot, tankSmoke, totemStrike, toyBlast, toyDud, toyPlane, toyPunch, toyRocket, toyToss, wheelRush, type MachineCtx, type MachineDef } from './eggBosses';
import { BOSS_RULES, CHILL, DICE, HAMMER, HAND, KNOCK, backfire, bombSize, bombsAway, chargesFor, chillOf, climbIn, crushIn, cubeLook, frostRound, iceChance, iceHit, snowShields, discsFor, discsLit, discsOff, hammerBack, hammerDue, hammerOff, handCrush, handGrab, handOpens, handRound, handShields, holding, isHigh, knockDown, lightDiscs, loadCannon, loadedBomb, reload, rollDice, ruleDeals, ruleDebuff, ruleFor, ruleMove, ruleNext, rulePose, ruleRoundEnd, ruleTaken, sidesFor, spdAhead, startRule, strikeNext, turnsToSlam, type RulePhase, FISTS, LEARN, faceFist, fistOf, ownMoves, resetsRaise, standRound, type Studied } from '../data/bossRules';
import { Blizzard, blockHeight, IceBlock } from './frostFx';
import { TEST_MODE } from '../data/testMode';
import { stanceCards, mimicCutIn, bigBanner } from './relicFx';
import { moveUpgradeScreen } from './moveUpgrade';
import { costLabel as kitCost, powerLabel } from '../data/moveLabels';
import { mateTile, moveTile, pickScreen, type PickItem, type PickOptions } from './pickScreen';
import { applyUpgrade, rollUpgrades, type MoveUpgrade } from '../data/moveAlts';
import { CALM_KINDS, CALM_TURNS, FROST_TURNS, FROST_WARM, BREATHER_HEAL, NOTES, NOTE_INFO, STACCATO_POWER, GACHA_RINGS, GACHA_HURT, GACHA_LOCK, BALL_INFO, JACKPOT_RING_MONITORS, rollBall, rollNote, windGust, WIND_SURE, type Ball, type Note } from '../data/zoneFx';
import { FrostBadge, NoteBox, gachaPop, makeZoneIcons } from './zoneHud';
import { TestMenu, type Luck, type WaveCfg } from './testMenu';
import { SIGIL_PER, STAR_POST_HEAL, DISCOUNT, FAKE_EMERALD_MONITORS, SCARF_TURNS, SCARF_HEAT, GOGGLES_DMG, SHIELD_RELIC_BOOST, SHIELD_RELIC_TAKEN, SHARD_NONE, SHARD_PER, SHARD_TAKEN, EGGMAN, inhibitorDmg, RELICS, RELIC_RENAMED, RELIC_LIST, type SetType, RELIC_COLOR, SET_TYPES, SET_NAMES, SET_BONUS, TIER_LABEL, setLevel, setCount, SET_SHORT, rubySteps, rubyHit, RUBY_DMG, RUBY_GUARD, rollRelics, rollEggman, startChoices, type RelicDef } from '../data/relics';
import { DUO_FOE_HP, DUO_SECOND_REWARD, TEAM_BLESS_BONUS, TEAM_GAUGE_MAX, duoChance, soloParts, soloPower, teamMoveFor, type TeamMoveDef } from '../data/duo';
import { Film, artOf } from './films/film';
import { FILMS } from './films';
import { BattleCamera, markField, markHud } from './battleCamera';
import { COCKPIT, HyperStage, UNDER, dropMines, fistPunch, slimBox } from './hyperStage';
import { HERO_COLORS, HERO_TEXT, TYPE_BAR, relicColors, relicText, KIT, bold, darkGlass, glass, plate, bottomBar, boldBar, medallion, slab, slant, outline, text, titleBanner, centerIn, glassTitle } from './uiKit';
import { BACK, KeyBar, backArrow, keyBar, liveText, type KeyBtn } from './keyBar';
import { by, controls, onlyPicks } from '../controls';
import { startAmbience } from './ambience';
import { BattleLog, logFace } from './battleLog';
import { HudTabs } from './hudTabs';
import { gridWindow, type GridItem } from './gridWindow';
import { SetBar, SET_H, SET_W, setBarWidth, setBonuses, setLabel } from './setBar';
import { heroesReveal, waveCard, zoneIntro } from './waveCards';
import { TutorialCoach, tailsTip, type TutorialHost } from './tutorial';
import { SERIOUS_TIPS, TIPS, markTip, tipDue, type TipId } from '../data/tips';
import { CALLOUT, STATUS_COL, STATUS_WORD, TIER_MARK, calloutWord, errorLabel, hasMarkup, plain, plainTag, richMsg, statTag, statusTag, wordTag, type StatusCode } from './callouts';

const W = 480;
const H = 270;
const FONT = '"Press Start 2P", monospace';
const PANEL_Y = 222;
/** kleur van het HP-spoor achter de balk: bij schade (blijft even staan) en bij healen (loopt voor) */
const HP_TRAIL_HURT = 0xff8a6a;
const HP_TRAIL_HEAL = 0xb8ffc4;
/** glans over het woord BOOST bij een volle meter: kern, rand van de glans, gewone kleur */
const BOOST_SHINE = ['#ffffff', '#c8f4ff', '#6ad8ff'];
/** y van de HP-balk in de info-boxen */
const BOX_BAR_Y = 21;
/** Reward-scherm (het hele scherm): de shop als lijst links, de rewards als brede balken rechts, en daaronder REROLL en SKIP. */
const SHOP = { x: 8, y: 52, w: 178, h: 208 };
/** tekens per regel uitleg op een reward-balk (max 2 regels, zie tests/rewards.test.ts) */
const REWARD_COLS = 25;
const REWARDS_UI = { x: 200, y: 51, w: 264, h: 178 };
const ROLL_UI = { y: 237, h: 21 };
/** tabje boven een relic-kaart: de kleur van de zeldzaamheid */
const RELIC_TIER_TAB: Record<string, [number, number]> = { common: [0x8a94b4, 0x3a4060], uncommon: [0x2aa84a, 0x0a5a20], rare: [0xe8b020, 0x7a5000], eggman: [0x9a2a8a, 0x3a0a34], starter: [0x1a4ad8, 0x0a1a6a], gizoid: [0xf09030, 0x7a3a00] };
/** kleur van een move-naam op de gouden selectie (normaal, te duur, gratis, ultimate) */
/** Silver's moves (C2): balk in de kleur van het type (boven, onder) */
const MOVE_ON_GOLD: Record<string, string> = { '#ffffff': '#281060', '#6a74a8': '#8a6a30', '#6aff8a': '#0a6a20', '#ffb030': '#a03000' };
/** de characters met een eigen stem en hoofdje (ook als ze nog niet speelbaar zijn) */
const CAST = ['sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow', 'silver'];
/** commando-knoppen rechts onderin (2 x 2) */
const CMD_BTN = { w: 80, h: 16, at: (i: number) => ({ x: 300 + (i % 2) * 88 - Math.floor(i / 2) * 4, y: PANEL_Y + 9 + Math.floor(i / 2) * 19 }) };
const CMD_ICONS: Record<string, string> = { Fight: 'monitor_power', Party: 'oneup_sonic', Items: 'monitor_ring10', Run: 'monitor_shoes', Team: 'monitor_random' };
/** tas: tegelmaat en waar het uitlegvak staat */
const BAG_KEYS: KeyBtn[] = [{ k: 'z', label: 'USE' }, { k: 'c', label: 'TOSS', col: 'dark' }, BACK];
const BAG_UI = { tw: 104, th: 76, dx: 266, dy: 74 };

const PLAYER_POS = { x: 118, y: 208 };
/** Hoger dan dit komen de losse woorden boven een blok ijs niet: daar begint het HP-vak van de vijand. */
const ICE_LID = 84;
/** Duo battles: je twee characters links (de leider iets naar achteren), de twee vijanden rechts, elk op één groot platform. */
/** Vlakkleuren (boven, onder) van het tabje onder de vijand-box, per tekstkleur uit enemyBadge(). */
const BADGE_FILL: Record<string, [number, number]> = {
  '#ff7a2a': [KIT.orange, KIT.orangeDark],   // BOSS
  '#ff4a5a': [KIT.red, KIT.redDark],         // RIVAL
  '#c08aff': [0x9a5ad8, 0x4a1a7a],           // ELITE
  trait: [0x1a9ab8, 0x0a3a5a],               // eigenschap / bijeffect (HARD SHELL, POISON, ...)
};
/** wat de eigenschap van een rival doet, op zijn kaartje aan het begin van het gevecht (Sonic en Rouge krijgen het hunne op het moment zelf) */
const RIVAL_CARD_LINE: Record<string, string> = {
  overcharge: 'Below {b}half HP{/} he charges up. Next turn: his {b}ultimate{/}!', ironWill: 'Survives {b}one KO{/} with {n}1 HP{/}.',
  chaoRevival: 'Comes back {b}once{/} with {n}50% HP{/}. Your team: {s}ATK{/} {b}-2{/}.', warmedUp: 'Starts the fight with {s}ATK{/} {b}+1{/}.', copycat: '{b}Learns the moves{/} you use on it, up to {n}2{/}.',
};
/** buffs van de vijand, of die je juist dwarszitten: rood in het BUFFS-venster */
const BAD_BUFFS = new Set(['poison', 'frozen', 'bomb', 'shine', 'thief', 'foeBless', 'loot', 'charged', 'shell', 'alarm']);
/** hoe lang een keuze-knop als "Yes" bij wisselen donker blijft (ms) */
const HOLD_MS = 650;
const DUO_HERO_POS = [{ x: 86, y: 198 }, { x: 174, y: 208 }];
const DUO_FOE_POS = [{ x: 296, y: 114 }, { x: 380, y: 122 }];
/** Egg Hammer Tank II: de hamer hangt voor de tank, aan zijn ketting */
const HAMMER_TANK_POS = [{ x: 290, y: 122 }, { x: 376, y: 128 }];
const DUO_PLATFORMS = [{ x: 130, y: 204, w: 236, h: 30 }, { x: 338, y: 120, w: 192, h: 24 }];
/** Duo: kaarten in Star Rail-stijl. Jouw team rechtsonder (naast elkaar), de vijanden linksboven, met de TEAM-strook erboven. */
const CARD_W = 112, CARD_H = 37, CARD_GAP = 6;
const CARD_X0_HERO = 480 - 2 * (CARD_W + CARD_GAP) - 2, CARD_Y_HERO = 184;
const CARD_X0_FOE = 6, CARD_Y_FOE = 27;
/** het portret-vak op een kaart */
const CARD_FACE_X = 6, CARD_FACE_W = 34;
/** waar in zijn frame het gezicht van een grote vijand zit (linksboven van het vakje); de rest vindt cardFaceKey zelf */
const CARD_FACE_AT: Record<string, { x: number; y: number }> = { eb_hammer2: { x: 13, y: 13 } };
/** textures van de speelbare characters (zie bodyHeight) */
/** Creams moves waarbij Cheese of een Chao het werk doet */
/** Aanvallen van Eggman's machines die hun eigen aanloop hebben */
const OWN_WINDUP = new Set(['roll', 'chill', 'tail', 'fire', 'beam', 'punch', 'doom', 'fist', 'mines']);
/** Moves waarbij je held op zijn plek blijft (genezen, blokken, opladen, veranderen): daar hoeft hij geen aanloop voor te nemen. */
const STAYS = (m: MoveDef) => !!(m.heal || m.teamHeal || m.charge || m.guard || m.windup || m.form || m.boostRange);
/** Is dit Eggman zelf? (in zijn eigen machine, of in de cockpit van de Hyper Eggrobo) */
const isEggman = (f: Fighter) => f.def.id === 'eggman' || f.def.id === 'hyperEggman';
const CHAO_MOVES = new Set(['spinAttack', 'cheeseAttack', 'cheeseMissile', 'chaoSwarm', 'lullaby']);
const CHARACTER_TEXTURES = new Set(['superkit', 'sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow', 'shadowfx', 'knucklesball', 'shadowball', 'sonicidle', 'amyidle', 'tailssit', 'amyvictory', 'sonicbosswin', 'sbmoves', 'sonicfx', 'tailsfx', 'amyfx', 'shadowkit', 'knuxkit', 'creamkit', 'silver']);
/** lichaamshoogte van een character in sprite-pixels */
const CHARACTER_BODY = 38;
/** De gewone Attack van elk character. */
const ATTACKS: Record<string, (c: HeroCtx) => Promise<void>> = { sonic: sonicAttack, tails: tailsAttack, knuckles: knucklesAttack, amy: amyAttack, cream: creamAttack, shadow: shadowAttack, silver: silverAttack };
/** Shadows oplaad-moves (zonder doelwit). */
const CHARGES: Record<string, typeof chaosBoost> = { chaosBoost, sharedChaos, chaosFocus, bloodChaos };
/** Moves waarbij hij tussen de klappen door in beweging blijft (geen idle en geen pauze). */
const FLOWING = new Set(['homingChain', 'twinTails', 'roseBarrage', 'oneTwo', 'drillPunch', 'deepImpact', 'chaoSwarm', 'psychicKnife']);
/** Creams genees-moves (zonder doelwit). */
const CHEERS: Record<string, typeof chaoCheer> = { chaoCheer, pepRally, braveCheer, bigHug };
/** Moves met een eigen animatie (heroMoves.ts en <character>Moves.ts): move-id -> [van wie, animatie]. */
const HERO_MOVES: Record<string, [string, (c: HeroCtx) => Promise<void>]> = {
  grabAll: ['silver', grabAll],
  psychoSmash: ['silver', psychoSmash],
  meteorSmash: ['silver', meteorSmash],
  teleportDash: ['silver', teleportDash],
  psychicKnife: ['silver', psychicKnife],
  psychoshock: ['silver', psychoshock],
  scrapMagnet: ['silver', scrapMagnet],
  holdSmash: ['silver', holdSmash],
  stormFront: ['silver', stormFront],
  debrisStorm: ['silver', debrisStorm],
  noUseThrow: ['silver', noUseThrow],
  grandMeteor: ['silver', grandMeteor],
  mindCrush: ['silver', mindCrush],
  oneTwo: ['knuckles', oneTwo],
  ironJab: ['knuckles', ironJab],
  counterPunch: ['knuckles', counterPunch],
  guardCounter: ['knuckles', guardCounter],
  spikeCounter: ['knuckles', spikeCounter],
  megatonHook: ['knuckles', megatonHook],
  deepImpact: ['knuckles', deepImpact],
  treasureDig: ['knuckles', treasureDig],
  heatDive: ['knuckles', heatDive],
  sharedDive: ['knuckles', sharedDive],
  instantHeat: ['knuckles', instantHeat],
  maximumHeatClassic: ['knuckles', instantHeat],
  flowerToss: ['cream', flowerToss],
  earWhip: ['cream', earWhip],
  cheeseMissile: ['cream', cheeseMissile],
  chaoSwarm: ['cream', chaoSwarm],
  lullaby: ['cream', lullaby],
  chaoArmy: ['cream', chaoArmy],
  chaosUpper: ['shadow', chaosUpper],
  chaosDrain: ['shadow', chaosDrain],
  chaosSpear: ['shadow', chaosSpears],
  chaosLance: ['shadow', chaosSpears],
  chaosControl: ['shadow', chaosControl],
  chaosSnap: ['shadow', chaosSnap],
  chaosRift: ['shadow', chaosRift],
  superBarrage: ['shadow', superBarrage],
  superBarrageClassic: ['shadow', superBarrage],
  chaosRampage: ['shadow', chaosRampage],
  chaosNightmare: ['shadow', chaosNightmare],
  heartThrob: ['amy', heartThrob],
  luckyCard: ['amy', luckyCard],
  heavyHammer: ['amy', heavyHammer],
  cheerHammer: ['amy', cheerHammer],
  roseBarrage: ['amy', roseBarrage],
  hammerStorm: ['amy', hammerStorm],
  teamTwirl: ['amy', teamTwirl],
  dizzyTwirl: ['amy', dizzyTwirl],
  risingTwirl: ['amy', risingTwirl],
  tornadoHammer: ['amy', tornadoHammer],
  roseTyphoon: ['amy', roseTyphoon],
  allIn: ['amy', allIn],
  twinTails: ['tails', twinTails],
  spareBattery: ['tails', spareBattery],
  copterDrill: ['tails', copterDrill],
  airLift: ['tails', airLift],
  powerGlove: ['tails', powerGlove],
  dummyRing: ['tails', dummyRing],
  magicHand: ['tails', magicHand],
  thunderShoot: ['tails', thunderShoot],
  thunderShootClassic: ['tails', thunderShoot],
  thunderCannon: ['tails', thunderCannon],
  thunderField: ['tails', thunderField],
  homingAttack: ['sonic', homingAttack],
  lightSpeed: ['sonic', superCombo],
  quickStep: ['sonic', quickStep],
  bounceAttack: ['sonic', bounceAttack],
  homingChain: ['sonic', homingChain],
  homingMark: ['sonic', homingMark],
  blueTornado: ['sonic', blueTornado],
  mirageDash: ['sonic', mirageDash],
  sonicWind: ['sonic', sonicWind],
  batonDash: ['sonic', batonDash],
  superTempo: ['sonic', superTempo],
  superDash: ['sonic', superAttack],
  copterDive: ['tails', copterDive],
  copterDiveClassic: ['tails', copterDive],
  glovePunchClassic: ['tails', glovePunch],
  drillPunchClassic: ['knuckles', knucklePunch],
  glideAttack: ['knuckles', glideAttack],
  hammerSmash: ['amy', pikoHammer],
  cheeseAttack: ['cream', chaoAttack],
  spinDash: ['sonic', lightSpeedCombo],
  glovePunch: ['tails', glovePunch],
  drillPunch: ['knuckles', knucklePunch],
  hammerTwirl: ['amy', hammerTwirl],
};
const ENEMY_POS = { x: 352, y: 132 };
/** Egg Cube: het tagje onder hem per kant (wat die met jouw klappen doet), in de kleur van het woord dat bij zo'n klap opkomt. */
const SIDE_TAG: Partial<Record<RulePhase, [string, string]>> = {
  shield: [`SHIELD -${Math.round((1 - DICE.shieldTaken) * 100)}% DMG`, '#8ad8ff'], spikes: [`SPIKES -${Math.round(DICE.spikes * 100)}% HP`, '#ff9a9a'],
  open: [`EGGMAN +${Math.round((DICE.openTaken - 1) * 100)}% DMG`, '#ff9a3a'], bomb: ['BOMB', '#ff6a5a'],
};

/** Wat een move kost of oplevert, voor het menu ("Boost 3", "Boost +2", "Boost ALL (2+)", "FREE"). */
function costLabel(p: Fighter, m: MoveDef, word: string) {
  if (p.isFree(m)) return word === 'BOOST' ? 'FREE!' : 'FREE';
  if (m.boostAll) return `${word} ALL (${m.boostAll.min}+)`;
  if (m.boostRange) return `${word} +${m.boostRange[0]}-${m.boostRange[1]}`;
  if (m.cost) return `${word} ${m.cost}`;
  return p.gainOf(m) ? `${word} +${p.gainOf(m)}` : '';
}
/** kleuren voor een gedimde uitleg (een set-bonus die nog niet actief is): alles even grijsblauw */
const DIM_RICH: Record<string, string> = Object.fromEntries(Object.values(RICH).map(c => [c, '#a8b0d8']));
/** Een move die schade doet (geen heal, charge, guard of status). */
/** "50% more damage" of "2x damage" zolang iemand super is */
const superRisk = (f: Fighter) => f.superTaken >= 2 ? `${f.superTaken}x damage` : `${Math.round((f.superTaken - 1) * 100)}% more damage`;
/** verhoogde stats van iemand (Baton Dash) */
const raisesOf = (f: Fighter) => (Object.entries(f.stages) as Array<[StageKey, number]>).filter(([, v]) => v > 0);
const isAttack = (m: MoveDef) => (m.power > 0 || !!m.scaling || !!m.boostAll) && !m.heal && !m.teamHeal && !m.guard && !m.charge;

/** Vast in een blok ijs (Egg Chaser): je beurt voorbij laten gaan. Geen echte move, hij staat in geen enkele lijst. */
const WAIT: MoveDef = { id: 'wait', name: 'Wait', power: 0, accuracy: 100, priority: 0, anim: 'charge', desc: '' };

type MenuState = 'busy' | 'command' | 'fight' | 'bag' | 'reward' | 'gameover' | 'choice' | 'target' | 'relic';

/** Duo battles: één plek in het veld (een held of een vijand), met zijn sprite, box en thuisplek. */
interface Slot { f: Fighter; spr: Phaser.GameObjects.Sprite; box: InfoBox; home: { x: number; y: number }; gone?: boolean }
/** Iemand in de vuist van de Egg Saucer, met de sprite die daar hangt. */
interface Gripped { f: Fighter; spr: Phaser.GameObjects.Sprite }
/** Wat een held in een duo deze ronde doet. `auto` = niet zelf gekozen (verdoofd, Maximum Heat-duik). */
interface DuoPick { slot: number; move: MoveDef; target: number; ally?: Fighter; swap?: Fighter; auto?: boolean }

/** De aanval achter een team-move. */
const teamMoveDef = (tm: TeamMoveDef): MoveDef => ({ id: tm.id, name: tm.name, power: tm.power, accuracy: 100, priority: 0, anim: 'spin', cost: MAX_BOOST, team: true, sure: true,
  alwaysCrit: tm.alwaysCrit, critDouble: tm.critDouble, ignoreDefBoost: tm.ignoreDefBoost, desc: tm.desc });

/** Een regel in een keuze-lijstje (ja/nee, wie wissel je in, ...). */
interface ChoiceRow { label: string; /** pas te kiezen na een korte pauze (donker tot dan), zoals "Yes" bij wisselen */ hold?: boolean; right?: string; head?: string; disabled?: boolean; /** Boost-meter van een teamgenoot */ boost?: number; /** een teamgenoot: dan toont de keuze het party-scherm met kaarten */ fighter?: Fighter; }

interface InfoBox {
  root: Phaser.GameObjects.Container;
  name: Phaser.GameObjects.Text;
  level: Phaser.GameObjects.Text;
  bar: Phaser.GameObjects.Rectangle;
  barW: number;
  hpText?: Phaser.GameObjects.Text;
  exp?: Phaser.GameObjects.Rectangle;
  shownHp: number;
  /** level waarvoor de EXP-balk nu getekend is; zolang de animatie loopt blijft setBox eraf */
  expAnimating?: boolean;
  typeIcon: Phaser.GameObjects.Image;
  boostPips?: Phaser.GameObjects.Rectangle[];
  badge?: Phaser.GameObjects.Text;
  badgeBg?: Phaser.GameObjects.Graphics;
  /** counter-traits van de vijand: paarse tabjes links naast het label */
  counterTags?: Phaser.GameObjects.Container;
  /** waar het label oorspronkelijk staat (rechts onder de box); de rijen tags worden daarvandaan gevuld */
  badgeHome?: { x: number; y: number };
  /** vaste status-tag (STN 2, PSN 3) en wat hij nu laat zien */
  statusTag?: Phaser.GameObjects.Container;
  statusSig?: string;
  statusFighter?: Fighter;
  /** handtekening van de vijand-tags (label, status, glimmen, ...): alleen opnieuw indelen als die verandert */
  tagSig?: string;
  /** hover-uitleg van het label (ook voor de counter-tabjes) */
  showTip?: () => void;
  /** jouw kant: tabje boven de box met Sonic Speed's schadebonus van dit moment */
  speedTag?: Phaser.GameObjects.Text;
  speedTagBg?: Phaser.GameObjects.Graphics;
  portrait?: Phaser.GameObjects.Image;
  segments?: Phaser.GameObjects.Graphics;
  /** compacte box (duo): hoofdje van het character */
  head?: Phaser.GameObjects.Image;
  /** duo-kaart (Star Rail-stijl): portret links, type-icoon in de hoek ervan, de zone-marker eronder */
  card?: { w: number; h: number; hero: boolean; face: Phaser.GameObjects.Image };
  /** smal kaartje boven een vuist van de Hyper Eggrobo (alleen type, naam en HP-balk), zie slimBox in hyperStage.ts */
  slim?: { w: number; h: number; hit: Phaser.GameObjects.Zone };
  /** stuk achter de HP-balk: blijft bij schade even hangen en loopt dan leeg (bij healen loopt het juist voor) */
  trail?: Phaser.GameObjects.Rectangle;
  /** volle Boost-meter: er twinkelen ring-glinsters (uit Sonic Advance) over de blokjes */
  boostFx?: { full: boolean; letters?: Phaser.GameObjects.Text[] };
  /** het woord BOOST voor de blokjes */
  boostLabel?: Phaser.GameObjects.Text;
  /** hoeveel Boost-blokjes er nu getekend zijn (om nieuwe te laten poppen) */
  shownBoost?: number;
  /** x waar de box hoort te staan (schudden gaat daaromheen) */
  baseX?: number;
  hpTweens?: Phaser.Tweens.Tween[];
}

export class BattleScene extends Phaser.Scene implements TutorialHost {
  private partyIds: string[] = ['sonic'];
  /** je team (max 3); `player` is wie er nu vecht */
  private party: Fighter[] = [];
  /** deel van de EXP voor de bank (0 tot wave 10, dan 50%, na wave 20 100%) */
  private expShare = 0;
  private choiceLayer?: Phaser.GameObjects.Container;
  private choiceRows: ChoiceRow[] = [];
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private cmdButtons!: Phaser.GameObjects.Graphics;
  private cmdIcons: Phaser.GameObjects.Image[] = [];
  private fightSel!: Phaser.GameObjects.Graphics;
  /** het party-scherm als de keuze over je team gaat (zie partyCards) */
  private partyUi?: { refresh: () => void };
  private choiceCancel = true;
  private choiceResolve?: (i: number) => void;
  private partyHeads: Phaser.GameObjects.Image[] = [];
  private player!: Fighter;
  private enemy!: Fighter;
  private wave = 1;
  /** true als de huidige wave een rival-gevecht is (een ander character in plaats van een badnik) */
  private rival = false;
  /** save waarmee deze run verder gaat (Continue op het title screen) */
  private saved?: RunSave;
  /** wanneer de run begon (Date.now, min de al gespeelde tijd uit de save) */
  private runStart = 0;
  /** wie je laatste character neerhaalde (run summary) */
  private defeatedBy = '';
  /** wie deze beurt geflinched is (Knuckles' Iron Fists) */
  private flinched = new Set<Fighter>();
  /** moves met `stunOnce` die deze wave al verdoofd hebben (per kant: 'p:glovePunch' / 'e:glovePunch') */
  private stunUsed = new Set<string>();
  /** extra crit-kans voor de aanval die nu loopt (Amy's Hammer) */
  private critBonus = 0;
  /** testmodus: sneltoetsen-paneel en "volgende wave is een rival" */
  private testPanel?: Phaser.GameObjects.Container;
  private forceRival = false;
  /** Chao Blessing: het zone-effect blijft weg tot de zone-boss verslagen is */
  /** Chao Army: nog zoveel beurten geen (slecht) zone-effect; `calmFresh` = net gebruikt, deze beurt telt niet mee */
  private zoneCalm = 0;
  private calmFresh = false;
  /** tijdelijke effecten van rewards (Shield, Magnet, ...), worden mee opgeslagen */
  private buffs: RunBuffs = emptyBuffs();
  /** deze wave: alle schade op je team gehalveerd (Shield+) */
  private waveShield = false;
  /** deze wave: de eerste aanval op je team mist (Invincibility) */
  private dodgeFirst = false;
  /** deze wave: +50% rings (Magnet Shield) */
  private waveMagnet = false;
  /** deze wave is een Eggman Alarm-elite: daarna minstens uncommon rewards */
  private alarmWave = false;
  /** items uit de tas gebruikt in dit gevecht */
  private itemsUsed = 0;
  /** de vijand van deze wave is een elite (+2 levels, meer rings) */
  private elite = false;
  /** minimale tier voor de rewards van nu */
  private minTier: Tier = 'common';
  private fieldEffect?: ZoneEffect;
  private fieldText!: Phaser.GameObjects.Text;
  private fieldBg!: Phaser.GameObjects.Graphics;
  /** V: het ENEMY-paneel (alles over de vijand(en)) */
  private enemyPanel!: EnemyPanel;
  private zonePanel!: ZonePanel;
  private statsLayer!: Phaser.GameObjects.Container;
  /** rivals die je deze run al bent tegengekomen */
  private rivalsMet: string[] = [];
  /** counter-trait van de vorige rival (de volgende krijgt nooit dezelfde) */
  private lastRivalCounter?: CounterId;
  private rings = 0;
  private emeralds = 0;
  /** zone-volgorde van deze run (Route 99, Leaf Forest, dan geschud per poule) */
  private zoneOrder: string[] = DEFAULT_ZONE_ORDER;
  /** zone bosses van deze run (wave 10, 30, 50, 70), random en nooit twee keer dezelfde achter elkaar */
  private zoneBosses: string[] = rollZoneBosses();
  private backdrop!: Backdrop;
  private platformGfx!: Phaser.GameObjects.Graphics;
  private emeraldSlots: Phaser.GameObjects.Sprite[] = [];
  /** relics van deze run (ids, zie relics.ts) */
  private relics: string[] = [];
  /** relic-tellers die in de save meegaan */
  private relicState: { fakeRings?: number; lifeBelt?: number | boolean; chaoEgg?: number; timeAttack?: number; capsule?: number; lastBoss?: string; heatGift?: number; emerlShare?: boolean; emerlMove?: string;
    melody?: number; flyDmg?: number; speedExtra?: number; wind?: number } = {};
  /** Emerl (wave 5): hoe vaak hij elke move gebruikte, en of hij zijn energie verloor (dan geen drop) */
  private emerlUses: Record<string, number> = {};
  private emerlCopy?: Fighter;
  /** relic-vlaggen per wave/gevecht */
  private rv = { speedShoes: false, spring: false, melody: false, timeStone: false, powerGloves: false, turns: 0, ruby: false, lightShield: false, flame: false, shield: false, goggles: false };
  /** Time Stone / Speed Set (5): deze vijanden slaan hun volgende beurt over (= jij een extra beurt) */
  private timeStopped = new Map<Fighter, 'stone' | 'speed' | 'encore'>();
  /** zone-effecten (zoneFx.ts): HUD boven de fighters, de gacha-bal van deze wave, hoeveel beurten je niet mag wisselen */
  private zoneMarks = new Map<Fighter, { notes?: NoteBox; frost?: FrostBadge }>();
  private gacha?: Ball;
  private gachaLock = 0;
  /** routes: zones die je als Wild koos */
  private wildZones: string[] = [];
  /** zone-plek waarvoor de route al gekozen is */
  private routeStep = -1;
  private wildTag?: Phaser.GameObjects.Text;
  private wildBg?: Phaser.GameObjects.Graphics;
  /** Chao Jackpot: wat erin zat (voor het chipje) */
  private gachaPrize?: 'relic' | 'rings';
  /** testmenu/tests: deze bal op de volgende wave */
  private forceBall?: Ball;
  /** Music Plant: wie deze ronde zijn Encore speelt (het kastje blijft vol tot de ronde om is) */
  private encoreNow = new Set<Fighter>();
  /** Music Plant: voor welke ronde de noten al getrokken zijn */
  private grooveKey = '';
  /** telt elke ronde (ook een wissel of item die een beurt kost) */
  private roundNo = 0;
  /** Staccato: de tweede klap (geen cut-in, geen tekst) */
  private staccatoSecond = false;
  private gloveSpringFor?: Fighter;
  /** RELICS, BUFFS en BATTLE LOG, rechts van de emerald-teller */
  private hudTabs!: HudTabs;
  /** wat er in dit gevecht gebeurde (zie battleLog.ts) */
  private log = new BattleLog(() => this.party, () => (this.duo || this.fisted ? this.foeSlots.map(sl => sl.f) : this.enemy ? [this.enemy] : []));
  private emeraldIcon!: Phaser.GameObjects.Sprite;
  private emeraldCount!: Phaser.GameObjects.Text;
  /** open relic-keuze: toetsen gaan daarheen */
  private relicPick?: { key: (k: string) => void; keyUp?: (k: string) => void; /** alleen info (relic-overzicht): geen spam-bescherming */ info?: boolean };
  /** stopt de sfeer-deeltjes van de huidige zone */
  private ambStop?: () => void;
  private ambKey = '';
  private shieldFx?: Phaser.GameObjects.Sprite;
  /** duo: de bubbel om je tweede held */
  private shieldFx2?: Phaser.GameObjects.Sprite;
  /** index van de laatst gebruikte move, zodat Fight daar weer opent */
  private lastMove = 0;

  private hero!: Phaser.GameObjects.Sprite;
  private foe!: Phaser.GameObjects.Sprite;
  private foeHome = { x: ENEMY_POS.x, y: ENEMY_POS.y };
  /** het zweven, per sprite (niet per beurt: dan bleef er wel eens een lopen van een vorige vijand, en die trok de volgende de lucht in) */
  private hovers = new Map<Phaser.GameObjects.Sprite, Phaser.Tweens.Tween>();
  /** thuisplek van wie er nu aan zet is (in een duo verschilt die per held) */
  private heroHome = { x: PLAYER_POS.x, y: PLAYER_POS.y };
  /** veld-camera (zoomt mee) + stilstaande HUD-camera */
  private cam!: BattleCamera;
  /** tijdens een team-move-cutscene: say() doet niks (het tekstvak is dan toch weg) */
  private quietSay = false;
  /**
   * Wat er na de film nog te zien moet zijn (ENRAGE!, stats die veranderen). Tijdens de film is de HUD weg: een balk die dan
   * komt zie je niet, en het beeld staat seconden stil.
   */
  private afterFilm: Array<() => Promise<unknown>> = [];
  private async playAfterFilm() { for (const f of this.afterFilm.splice(0)) await f(); }
  // ---- duo battles
  /** Deze wave is een duo battle (2 tegen 2). */
  private duo = false;
  /** Rank per wave (data/ranks.ts, Duncan 19 dec 2026): de waves van deze zone, uitbetaald als je de Sonic Factory in komt. */
  private zoneRanks: Rank[] = [];
  /** deze wave: raakte de vijand iemand van je team, ging er iemand KO, en wie stond er aan het begin */
  private waveHurt = false;
  private waveKO = false;
  /** was deze wave een duo battle (de duo is aan het eind al voorbij als de rank geteld wordt) */
  private waveDuo = false;
  private aliveAtStart = new Set<Fighter>();
  /** de rank-meter links in het veld (de tension-meter van Sonic Rush) */
  private meter?: RankMeter;
  /** Testmodus/tests: de volgende wave wordt een duo (als dat kan). */
  private forceDuo = false;
  /** Team-meter: +1 per klap die je duo geeft of krijgt, blijft staan tussen duo battles. */
  private teamGauge = 0;
  /** Een team move (Cream, Friendship Heart): nog zoveel rondes meer schade voor je team. */
  private teamBless = 0;
  /** hoeveel meer schade (de team move die hem gaf zegt hoeveel), en van welke move */
  private teamBlessBonus = TEAM_BLESS_BONUS;
  private teamBlessFrom = '';
  /** Chaos Meteor heeft de vijanden al een beurt laten overslaan. */
  private skipUsed = false;
  private heroSlots: Slot[] = [];
  private foeSlots: Slot[] = [];
  private duoPicks: DuoPick[] = [];
  /** welke held nu een actie kiest (0 of 1) */
  private duoPicking = 0;
  /** doelwit kiezen: voor welke move (of team-move), en welke vijand staat geselecteerd */
  private targetFor?: { move?: MoveDef; ally?: Fighter; team?: TeamMoveDef };
  private targetIdx = 0;
  /** alles wat alleen in een duo in beeld is (boxen, team-meter, tweede sprites) */
  private duoUi: Phaser.GameObjects.GameObject[] = [];
  /** de tweede held en vijand (blijven na het winnen nog even staan voor de overwinning) */
  private duoSprites: Phaser.GameObjects.Sprite[] = [];
  /** de partner die na een gewonnen duo bleef staan: is de volgende wave weer een duo, dan vecht hij gewoon verder */
  private keptPartner?: { f: Fighter; spr: Phaser.GameObjects.Sprite };
  private gaugePips: Phaser.GameObjects.Rectangle[] = [];
  private gaugeLabel?: Phaser.GameObjects.Text;
  private soloGauge: Phaser.GameObjects.GameObject[] = [];
  private targetFx: Phaser.GameObjects.GameObject[] = [];
  private turnMarker?: Phaser.GameObjects.Triangle;
  /** de boxen en sprites van een gewone wave (die van een duo worden erover gezet) */
  private single?: { pBox: InfoBox; eBox: InfoBox; hero: Phaser.GameObjects.Sprite; foe: Phaser.GameObjects.Sprite };
  /** extra rings en EXP van de tweede vijand (DUO_SECOND_REWARD) */
  private duoExtra = { rings: 0, exp: 0 };

  private pBox!: InfoBox;
  private eBox!: InfoBox;
  private msg!: Phaser.GameObjects.Text;
  /** tekst met kleur-markup ({e}45 EXP{/}): losse tekst-objecten over het tekstvak heen */
  private msgRich!: Phaser.GameObjects.Container;
  private cmdHints!: Phaser.GameObjects.Container;
  /** de V-toets onderin: label + gloed (in een duo ademt hij tot je het paneel een keer opent) */
  private enemyHint?: { label: Phaser.GameObjects.Text; glow: Phaser.GameObjects.Graphics; rest: string };
  /** staat de uitleg van de team move in het tekstvak? */
  private teamInfoOn = false;
  private waveText!: Phaser.GameObjects.Text;
  private ringText!: RingCounter;
  private ringIcon!: Phaser.GameObjects.Sprite;
  /** welke buffs er al waren (komt er een bij, dan licht de knop op) */
  private buffKeys = new Set<string>();
  /** de tas rechtsboven (met uitleg bij hover) */
  private bagTray?: Phaser.GameObjects.Container;
  private hudTip?: Phaser.GameObjects.Container;
  private hudSig = '';
  /** oefengevecht met Tails als gids (vanaf How to Play op het titelscherm) */
  private tutorialMode = false;
  private tut?: TutorialCoach;
  /** tutorial: de vijand kan pas vallen als Tails zegt dat je hem mag afmaken */
  private tutGuard = false;
  /** open tip van Tails (Z of klik sluit hem) */
  private tipBox?: { close(): void };
  /** rival-gesprekje dat nu in beeld is */
  private talkBox?: TalkHandle;

  private menu: MenuState = 'busy';
  private cursor = 0;
  private cmdLayer!: Phaser.GameObjects.Container;
  private cmdItems: Phaser.GameObjects.Text[] = [];
  private cmdHits: Phaser.GameObjects.Zone[] = [];
  private leaveTeam() { if (this.menu === 'command' && this.cursor === 3) { this.cursor = 0; this.refreshCursor(); } }
  private fightLayer!: Phaser.GameObjects.Container;
  private fightItems: Phaser.GameObjects.Text[] = [];
  private fightGlows: Array<Phaser.GameObjects.Triangle | Phaser.GameObjects.Image> = [];
  private moveInfo!: Phaser.GameObjects.Text;
  private pointer!: Phaser.GameObjects.Sprite;
  private rewardLayer?: Phaser.GameObjects.Container;
  private rewardCards: Phaser.GameObjects.Container[] = [];
  private rewardChoices: RewardDef[] = [];
  /** in het reward-scherm: 0 = de gratis rewards, 1 = de shop, 2 = REROLL en SKIP eronder */
  private rewardRow = 0;
  private rerolls = 0;
  /** seed van de run, en de random-stroom van deze wave (vijand, rival, duo, ...) en van het begin van de wave (relic-kansjes) */
  private seed = 0;
  /** rewards van dit scherm (rerolls lopen in dezelfde stroom door) */
  private rewardRng: () => number = Math.random;
  private wr: () => number = Math.random;
  private sr: () => number = Math.random;
  private rng(stream: number) { return this.tutorialMode ? Math.random : streamFor(this.seed, this.wave, stream); }
  /** REROLL en SKIP onder de rewards */
  private rollButtons: Phaser.GameObjects.Container[] = [];
  /** de blauwe onderbalk (weg tijdens het reward-scherm) */
  private panelBar!: Phaser.GameObjects.Graphics;
  private shopButtons: Phaser.GameObjects.Container[] = [];
  private shopItems: ItemDef[] = [];

  /** je tas: item-id -> aantal */
  private bag: Record<string, number> = {};
  private bagLayer!: Phaser.GameObjects.Container;
  private bagItems: Phaser.GameObjects.Container[] = [];
  private bagIds: string[] = [];
  private bagInfo!: Phaser.GameObjects.Text;
  private bagHint!: KeyBar;
  /** De tas is open vanuit het reward-scherm om een item weg te gooien (Z gooit weg, X terug). */
  private tossMode = false;
  private tossReturn = { cursor: 0, row: 0 };

  /** stats-paneel (C in het hoofdmenu) */

  /** move-info (C) */
  private infoLayer!: Phaser.GameObjects.Container;
  private infoBg!: Phaser.GameObjects.Graphics;
  private infoTitle!: Phaser.GameObjects.Text;
  /** uitleg van de move, in kleur (zie richText) */
  private infoBody!: Phaser.GameObjects.Container;

  constructor() { super('Battle'); }

  init(data: { party?: string[]; starter?: string; save?: RunSave; tutorial?: boolean }) {
    this.saved = data.save;
    this.tutorialMode = !!data.tutorial;
    this.partyIds = data.party?.length ? data.party : [data.starter ?? 'sonic'];
    this.cmdItems = [];
    this.cmdHits = [];
    // de scene wordt hergebruikt: lijsten met objecten van het vorige gevecht leegmaken
    this.cmdIcons = [];
    this.nameTabs = [];
    this.tabFollow = [];
    this.bagSlots = [];
    this.partyUi = undefined;
    this.fightItems = [];
    this.moveTypes = [];
    this.bagItems = [];
    this.rewardCards = [];
    this.shopButtons = [];
    this.rollButtons = [];
    this.rewardLayer = undefined;
    this.bag = {};
  }

  // ---------------------------------------------------------------- setup
  update(_t: number, dt: number) {
    this.watchScreen();
    this.updateHoldRows();
    if (this.hero && this.foe) { this.updateStatusFx(dt); this.updateIdle(dt); this.updateDebris(dt); if (!this.bombing) { this.refreshHudExtras(); this.refreshStatus(); this.updateZoneMarks(); } this.tut?.update(); }
    // WILD!-tabje: altijd gelijk met de zone (en weg als de wave-titel weg is)
    if (this.wildTag?.active && this.wildTag.visible !== (this.isWild() && this.waveText.visible)) this.refreshWildTag();
    for (const [c, l] of this.tabFollow) c.setVisible(l.visible);
    if (this.enemyPanel?.open && this.menu !== 'command' && this.menu !== 'fight') this.enemyPanel.close();
    if (this.zonePanel?.open && this.menu !== 'command' && this.menu !== 'fight') this.zonePanel.close();
    if (this.enemyHint?.label.active) {
      const glow = this.duo && !this.enemyPanel.seen;
      this.enemyHint.glow.setVisible(glow);
      this.enemyHint.label.setColor(glow ? '#ffd23a' : this.enemyHint.rest);
    }
    // het pijltje in het tekstvak: de tweede held van een duo kiest (terug naar de eerste)
    this.boxBack?.setVisible(!this.relicPick && !this.testMenu && this.menu === 'command' && this.duo && this.duoPicks.some(p => !p.auto));
    if (this.targetHits.length && this.menu !== 'target') this.clearTargetHits();
    // De tags bij een Eggman-machine horen bij het veld, maar gaan met de interface mee weg en terug: anders zweven ze door de ruimte (Super Dash, Grand Meteor)
    const hud = this.cameras.getCamera('hud')?.alpha ?? 1;
    for (const t of [this.rollTag, this.diceTag, this.coldTag, this.aeroTag, this.tankTag, this.hammerTag, ...this.gripTags]) if (t && t.alpha !== hud) t.setAlpha(hud);
    if (this.stage) this.stageFrame(this.stage, dt, hud);
  }

  /**
   * Idle in lagen, zoals Advance 2/3: eerst gewoon staan, na een paar seconden ongeduldig (voet tikken,
   * schaduwboksen...), en als je nog langer wacht gaan ze zitten of liggen. Zodra er iets gebeurt staan ze weer.
   */
  private idleState = new Map<Phaser.GameObjects.Sprite, { t: number; stage: number }>();
  private updateIdle(dt: number) {
    const waiting = this.menu === 'command' || this.menu === 'fight' || this.menu === 'bag';
    const pairs: Array<[Phaser.GameObjects.Sprite, Fighter | undefined]> = this.duo
      ? this.heroSlots.filter(sl => !sl.gone).map(sl => [sl.spr, sl.f] as [Phaser.GameObjects.Sprite, Fighter])
      : [[this.hero, this.player]];
    if (this.charFoe) pairs.push([this.foe, this.enemy]);
    for (const [spr, f] of pairs) {
      if (!f || f.fainted || f.iced > 0) continue;
      const st = this.idleState.get(spr) ?? { t: 0, stage: 0 };
      this.idleState.set(spr, st);
      const key = spr.anims.currentAnim?.key;
      // Alleen animaties die hij echt heeft: Emerl kreeg voor wait/sit/nap zijn klap terug en een super-vorm zijn idle.
      // Daardoor brak elke klap van Emerl na een beeldje af, en stond Super Sonic stil zodra de vijand aan de beurt was.
      const own = (n: string) => { const k = f.anim(n); return k.endsWith(`_${n}`) ? k : ''; };
      const idle = f.anim('idle'), wait = own('wait'), sit = own('sit'), nap = own('nap');
      const inIdle = key === idle || key === wait || key === sit || key === nap;
      if (!waiting || !inIdle) {
        // actie begint terwijl hij zit/ligt: meteen weer opstaan
        if (!waiting && (key === sit || key === nap)) spr.play(idle);
        st.t = 0; st.stage = 0;
        continue;
      }
      st.t += dt;
      if (st.stage === 0 && st.t > 4500 && !this.anims.exists(wait)) {
        st.stage = 1; // geen ongeduld-animatie (Sonic): meteen door naar zitten/liggen later
      } else if (st.stage === 0 && st.t > 4500 && key === idle) {
        st.stage = 1;
        spr.play(wait);
        spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => { if (spr.anims.currentAnim?.key === wait) spr.play(idle); });
      } else if (st.stage === 1 && st.t > 14000 && this.anims.exists(sit) && key === idle) {
        st.stage = 2;
        spr.play(sit);
        spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => { if (spr.anims.currentAnim?.key === sit) spr.play(this.anims.exists(nap) ? nap : idle); });
      }
    }
  }

  create() {
    // (de scene wordt hergebruikt: na Save & Quit in de Sonic Factory hangen deze nog van de vorige run)
    this.events.off('mapdone');
    this.events.off('hubquit');
    // gestopt midden in een duo: alles van dat duo is weg, anders zoekt update() naar sprites die niet meer bestaan
    this.duo = false;
    this.stage = undefined; this.robo = undefined; this.stageKeep = undefined; this.headsDim = 1;
    this.quietSay = false; this.afterFilm = [];
    this.seenTraits = new Set();
    this.heroSlots = []; this.foeSlots = [];
    this.hammerChain = undefined; this.hammerTag = undefined; this.ballSpin = undefined; this.rollTag = undefined; this.discGlow = undefined; this.pops.clear(); this.popRows.clear();
    this.toyBomb = undefined; this.diceTag = undefined; this.diceKey = ''; this.diceRolling = false;
    this.wheelSnow = undefined; this.coldTag = undefined; this.coldWord = ['', '']; this.coldBack = false;
    this.blizzard = undefined; this.iceBlocks.clear();
    this.aeroTail = undefined; this.aeroTag = undefined; this.aeroAt = 'low'; this.bombing = undefined;
    this.tankGun = undefined; this.tankTag = undefined; this.tankKey = '';
    this.saucerArm = undefined; this.gripped = []; this.gripTags = [];
    this.duoPicks = []; this.duoPicking = 0;
    this.duoUi = []; this.duoSprites = [];
    this.keptPartner = undefined;
    this.gaugePips = []; this.gaugeLabel = undefined; this.soloGauge = [];
    this.headsAway = false;
    // (een venster dat open stond toen de scene stopte, is weg: anders gaat er geen enkel venster meer open)
    this.relicPick = undefined;
    this.targetFx = []; this.turnMarker = undefined;
    this.teamBless = 0;
    this.machine = undefined;
    this.plat = []; this.platTweens = [];
    this.heroHome = { ...PLAYER_POS };
    this.hovers.clear();
    this.dodging.clear();
    this.menu = 'busy';
    this.statusFx = new Map();
    this.idleState = new Map();
    makeZoneIcons(this);
    this.zoneMarks = new Map();
    this.wildTag = undefined;
    this.wildBg = undefined;
    this.moveInfoRich = undefined;
    this.encoreNow = new Set();
    this.gacha = undefined;
    this.gachaLock = 0;
    this.grooveKey = '';
    this.roundNo = 0;
    this.wave = 1;
    this.rings = START_RINGS;
    this.zoneRanks = [];
    this.emeralds = 0;
    this.emeraldSlots = [];
    this.shieldFx = undefined;
    this.ambStop = undefined;
    this.ambKey = '';
    this.lastMove = 0;
    this.rival = false;
    this.rivalsMet = [];
    this.lastRivalCounter = undefined;
    this.relics = [];
    this.relicState = {};
    this.buffKeys = new Set();
    this.bagTray = undefined;
    this.hudTip = undefined;
    this.hudSig = '';
    const follow = () => {
      // de bubbel volgt je character, ook tijdens aanvallen
      if (this.duo && this.heroSlots.length) {
        // duo: één bubbel per held (het schild geldt voor het hele team)
        ([[this.shieldFx, this.heroSlots[0]], [this.shieldFx2, this.heroSlots[1]]] as const).forEach(([fx, sl]) => {
          if (!fx) return;
          if (!sl || sl.gone) { fx.setVisible(false); return; }
          fx.setPosition(sl.spr.x, this.center(sl.spr).y).setVisible(sl.spr.visible);
        });
      } else {
        const hero = this.bombing?.spr ?? this.hero;
        if (this.shieldFx) this.shieldFx.setPosition(hero.x, this.center(hero).y).setVisible(hero.visible);
        // net een duo gewonnen: de partner staat er nog, met zijn bubbel
        const kp = this.keptPartner;
        if (this.shieldFx2 && kp?.spr.active) this.shieldFx2.setPosition(kp.spr.x, this.center(kp.spr).y).setVisible(kp.spr.visible);
      }
    };
    this.events.on('update', follow);
    this.events.once('shutdown', () => this.events.off('update', follow));
    this.party = this.partyIds.map(id => new Fighter(id, 5));
    this.player = this.party[0];
    this.expShare = 0;
    this.zoneCalm = 0;
    this.calmFresh = false;
    this.winTickDue = false;
    this.teamGauge = 0;   // (anders begon een nieuwe run met de meter van de vorige)
    this.wildZones = [];
    this.resultsOpen = false;
    this.routeStep = -1;
    this.buffs = emptyBuffs();
    this.alarmWave = false;
    this.zoneOrder = rollZoneOrder();
    this.zoneBosses = rollZoneBosses();
    const sv = this.saved;
    this.seed = sv?.seed ?? newSeed();
    this.runStart = Date.now() - (sv?.timeMs ?? 0);
    this.defeatedBy = '';
    this.resumeInBattle = !!sv?.hubDone;
    this.hubDone = false;
    this.inStartHub = false;
    if (sv) {
      this.party = sv.party.map(fighterFromSave);
      this.player = this.party[sv.active] ?? this.party.find(f => !f.fainted) ?? this.party[0];
      this.wave = sv.wave;
      this.rings = sv.rings;
      this.zoneRanks = (sv.zoneRanks ?? []).filter((r): r is Rank => (RANKS as string[]).includes(r));
      this.emeralds = sv.emeralds;
      this.bag = { ...sv.bag };
      this.rivalsMet = [...sv.rivalsMet];
      this.lastRivalCounter = sv.lastRivalCounter as CounterId | undefined;
      this.relics = (sv.relics ?? []).map(id => RELIC_RENAMED[id] ?? id).filter(id => RELICS[id]);
      this.relicState = { ...(sv.relicState ?? {}) };
      // Exp Share: alleen van Emerl op wave 5 (een oude save die al een Exp Share had, houdt hem: nu 50%)
      this.expShare = this.relicState.emerlShare || (sv.expShare ?? 0) > 0 ? EXP_SHARE : 0;
      // (oude saves: het effect was tot de zone-boss weg)
      this.zoneCalm = sv.zoneCalm ?? (sv.fieldCleared ? CALM_TURNS : 0);
      this.wildZones = [...(sv.wild ?? [])];
      this.routeStep = sv.routeStep ?? -1;
      this.buffs = { ...emptyBuffs(), ...(sv.buffs ?? {}) };
      // (oude saves: elke EXP Charm werd een EXP Share Up)
      const old = this.buffs as { expCharm?: boolean; superExp?: boolean };
      if (old.expCharm || old.superExp) this.buffs.shareUp = Math.min(SHARE_UP_MAX, this.buffs.shareUp + Number(!!old.expCharm) + Number(!!old.superExp));
      delete old.expCharm; delete old.superExp;
      this.teamGauge = sv.teamGauge ?? 0;
      // oude saves hebben nog geen zone-volgorde: dan de vaste
      const ok = sv.zoneOrder?.length && sv.zoneOrder.every(id => ZONES.some(z => z.id === id));
      this.zoneOrder = ok ? sv.zoneOrder! : DEFAULT_ZONE_ORDER;
      this.zoneBosses = sv.zoneBosses?.length && sv.zoneBosses.every(id => ZONE_BOSSES.includes(id)) ? sv.zoneBosses : rollZoneBosses();
    }
    this.cam = new BattleCamera(this, W, H, PANEL_Y);
    this.zonePanel = new ZonePanel(this, () => this.zoneInfo(), () => this.toggleZone(false));
    this.enemyPanel = new EnemyPanel(this, {
      duo: () => this.duo,
      foes: () => this.duo || this.fisted
        ? this.aliveFoeSlots().map(sl => ({ f: sl.f, spr: sl.spr, root: sl.box.root }))
        : this.enemy && !this.enemy.fainted ? [{ f: this.enemy, spr: this.foe, root: this.eBox.root }] : [],
      team: () => (this.duo ? this.aliveHeroSlots().map(sl => sl.f) : [this.player]),
      mech: f => this.mechEntries(f),
      rank: () => {
        const r = this.duo ? undefined : this.enemyRank();
        return r ? { text: r, color: ({ BOSS: '#ff7a2a', ELITE: '#c08aff', RIVAL: '#ff4a5a' } as Record<string, string>)[r] ?? '#ffffff' } : undefined;
      },
      popTop: spr => this.popTop(spr),
      toScreen: (x, y) => this.cam.toScreen(x, y),
      foeBless: () => this.foeBless,
      cold: f => (this.getsCold(f) ? f.cold : undefined),
    });
    this.cameras.main.fadeIn(250, 0, 0, 0);
    this.backdrop = new Backdrop(this, PANEL_Y, 0);
    this.platformGfx = this.add.graphics().setDepth(1);
    this.plat = [];
    this.platTweens = [];

    // sprites op de sheets kijken naar links; jouw kant kijkt naar rechts
    this.hero = this.add.sprite(PLAYER_POS.x, PLAYER_POS.y, this.player.def.atlas)
      .setOrigin(0.5, 1).setScale(this.player.def.scale).setFlipX(true).setDepth(5);
    this.hero.play(this.player.anim('idle'));

    this.foe = this.add.sprite(W + 80, ENEMY_POS.y, 'badniks').setOrigin(0.5, 1).setDepth(4);

    this.drawHud();
    this.drawPanel();
    this.bindInput();
    this.tut = undefined;
    if (this.tutorialMode) {
      // vaste oefen-setup: een heart in de tas, en niks wordt opgeslagen
      this.bag = { healthRing: 1 };
      this.tutGuard = true;
      this.tut = new TutorialCoach(this, this);
    }
    this.testPanel = undefined;
    if (TEST_MODE) this.drawTestBadge();

    // verdiende Chaos Emeralds uit een save meteen tonen
    this.updateEmeraldCounter();
    
    // nieuwe run: de Sonic Factory, waar Tails je de start-relic geeft (tailsGift.ts), dan spring je de monitor van de eerste
    // zone in en begint wave 1 (niet in de tutorial, en niet als je een run voortzet). Na de Factory is het scherm dicht
    // (de Heroes-panelen) en gaat de zone-wipe van wave 1 vanaf daar verder.
    // Save & Quit in die eerste Factory: Continue begint daar weer (Tails alleen als je de start-relic nog niet had)
    if ((!sv || sv.startHub) && !this.tutorialMode && !(window as unknown as { __skipStartRelic?: boolean }).__skipStartRelic) {
      this.inStartHub = true;
      void this.showMap('', this.zoneOrder[0], 0, undefined, true, this.relics.length ? undefined : this.startGift()).then(() => { this.inStartHub = false; this.freshRun = true; this.fromHub = true; return this.startWave(); });
    } else this.startWave();
  }

  /** net begonnen: de omroeper telt af bij de eerste wave */
  private freshRun = false;
  /** net uit de Sonic Factory aan het begin van de run: het scherm is al dicht (de zone-wipe begint dicht) */
  private fromHub = false;
  /** Continue na Save & Quit in een gevecht: de Sonic Factory van die wave was al geweest, dus meteen het gevecht in */
  private resumeInBattle = false;
  /** de Sonic Factory van deze wave is al geweest (gaat mee in de save, zie resumeInBattle) */
  private hubDone = false;
  /** we staan in de Sonic Factory van het begin van de run (Save & Quit daar: Continue begint daar weer) */
  private inStartHub = false;
  /**
   * Battle speed geldt alleen tijdens een aanval: tweens, timers en de animatie van de
   * aanvaller. Idle-animaties, de ring en de rest van de HUD blijven op normale snelheid.
   */
  private setActionSpeed(attacker: Phaser.GameObjects.Sprite | null) {
    const t = attacker ? battleTimeScale() : 1;
    this.cam.speed = battleTimeScale();
    this.tweens.timeScale = t;
    this.time.timeScale = t;
    this.hero.anims.timeScale = attacker === this.hero ? t : 1;
    this.foe.anims.timeScale = attacker === this.foe ? t : 1;
    for (const h of this.hovers.values()) h.timeScale = 1 / t; // zweven blijft rustig
  }

  /** Pauzemenu (drie streepjes / M): Resume, Settings, How to Play, Save & Quit. */
  private openPause() {
    this.scene.pause();
    this.scene.launch('Pause', {
      from: this.scene.key, quitLabel: this.tutorialMode ? 'Quit Tutorial' : undefined,
      // links in het pauzemenu: waar je bent en hoe je run ervoor staat
      info: {
        zone: this.tutorialMode ? 'Tutorial' : isFinalWave(this.wave) ? 'Final Battle' : zoneForWave(this.wave, this.zoneOrder).name, wave: this.wave,
        rings: this.rings, emeralds: this.emeralds,
        team: this.party.map(f => ({ id: f.def.id, level: f.level, fainted: f.fainted })),
      },
    });
  }

  /** Platforms in de kleuren van de huidige zone. */
  /** Waar de platforms nu staan (jouw kant, vijand-kant); bij een overgang 1v1 <-> duo schuiven ze hier vloeiend naartoe. */
  private plat: Array<{ x: number; y: number; w: number; h: number }> = [];
  private platTweens: Phaser.Tweens.Tween[] = [];
  private platTargets() {
    // (de Hyper Eggrobo heeft zijn eigen platforms)
    if (this.stage) return [];
    return this.duo ? DUO_PLATFORMS.map(p => ({ ...p }))
      : [{ x: PLAYER_POS.x, y: PLAYER_POS.y, w: 140, h: 22 }, this.machine
        // Eggman's machine: een lager en groter platform
        ? { x: ENEMY_POS.x - (this.machine.dx ?? 0), y: ENEMY_POS.y + BOSS_PLATFORM.dy, w: this.machine.wide ?? BOSS_PLATFORM.w, h: BOSS_PLATFORM.h }
        : { x: ENEMY_POS.x, y: ENEMY_POS.y, w: 112, h: 16 }];
  }
  /** Platforms naar de vorm van nu (1v1 of duo); met `ms` groeien/krimpen ze erheen. */
  private drawPlatforms(ms = 0) {
    const to = this.platTargets();
    this.platTweens.forEach(t => t.stop());
    this.platTweens = [];
    if (this.plat.length !== to.length) this.plat = to.map(p => ({ ...p }));
    if (ms > 0) {
      this.platTweens = this.plat.map((p, i) => this.tweens.add({ targets: p, ...to[i], duration: ms, ease: 'Back.easeOut', easeParams: [1.1], onUpdate: () => this.paintPlatforms() }));
    } else this.plat.forEach((p, i) => Object.assign(p, to[i]));
    this.paintPlatforms();
  }
  private paintPlatforms() {
    const st = this.backdrop.platform;
    const g = this.platformGfx.clear();
    for (const { x, y, w, h } of this.plat) {
      g.fillStyle(st.shadow, 0.45).fillEllipse(x, y + 3, w + 10, h + 6);
      g.fillStyle(st.side).fillEllipse(x, y, w, h);
      g.fillStyle(st.top).fillEllipse(x, y - 3, w - 8, h - 7);
    }
  }

  /** Partner springt het veld in: spin-sprong vanaf links, stofwolkje en een kleine veer bij het landen. */
  private async hopIn(spr: Phaser.GameObjects.Sprite, f: Fighter, to: { x: number; y: number }) {
    const spin = f.anim('spin');
    if (this.anims.exists(spin)) spr.play(spin);
    spr.setPosition(-40, to.y).setAlpha(1);
    this.tween({ targets: spr, y: to.y - 34, duration: 230, ease: 'Sine.easeOut', yoyo: true });
    await this.tween({ targets: spr, x: to.x, duration: 460, ease: 'Sine.easeOut' });
    spr.setY(to.y).play(f.anim('idle'));
    this.dust(to.x, to.y - 2, 6);
    const base = f.def.scale;
    await this.tween({ targets: spr, scaleX: base * 1.14, scaleY: base * 0.86, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    spr.setScale(base);
  }

  /** Partner springt het veld uit naar links (en vervaagt). */
  private async hopOut(spr: Phaser.GameObjects.Sprite, f?: Fighter) {
    const spin = f?.anim('spin');
    spr.setFlipX(false);
    if (spin && this.anims.exists(spin)) spr.play(spin);
    this.dust(spr.x, spr.y - 2, 4);
    this.tween({ targets: spr, y: spr.y - 30, duration: 200, ease: 'Sine.easeOut', yoyo: true });
    await this.tween({ targets: spr, x: -50, duration: 420, ease: 'Sine.easeIn' });
  }

  /** Wissel naar de achtergrond van deze wave (zone of boss). */
  private setBackdrop(key: string, fadeMs: number) {
    this.backdrop.show(key, fadeMs);
    // nieuwe kleuren; een lopende overgang 1v1 <-> duo niet afbreken
    if (this.platTweens.some(t => t.isPlaying())) this.paintPlatforms(); else this.drawPlatforms();
    this.setDecor(key);
  }

  /** Sfeer van de zone: blaadjes, vonkjes, sneeuw, ballonnen... (zie ambience.ts). De vorige vervaagt. */
  private setDecor(key: string) {
    if (key === this.ambKey && this.ambStop) return;   // zelfde zone: gewoon doorlopen
    this.ambKey = key;
    this.ambStop?.();
    this.ambStop = startAmbience(this, key);
  }

  /** Groene shield-bubbel om je character zolang er een schild (relic, Shield+, Guardian Cheer) actief is. */
  private updateShield() {
    const someone = this.duo ? this.aliveHeroSlots().length > 0 : !!this.player && !this.player.fainted;
    const on = someone && (this.waveShield || this.buffs.shieldHit || this.rv.shield || this.teamGuard > 0 || this.buffs.guardTurns > 0 || (this.player?.shieldHp ?? 0) > 0);
    const bubble = () => this.add.sprite(this.hero.x, this.hero.y, 'fx_shield_0').setScale(2).setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD).setDepth(7).play('shield');
    if (on && !this.shieldFx) this.shieldFx = bubble();
    else if (!on && this.shieldFx) { this.shieldFx.destroy(); this.shieldFx = undefined; }
    // tweede bubbel: je partner in een duo, of de partner die na een gewonnen duo nog naast je staat
    const second = (this.duo && this.heroSlots.length > 1) || (!!this.keptPartner && !this.keptPartner.f.fainted && this.keptPartner.spr.active);
    if (on && second && !this.shieldFx2) this.shieldFx2 = bubble();
    else if ((!on || !second) && this.shieldFx2) { this.shieldFx2.destroy(); this.shieldFx2 = undefined; }
  }

  /** Actieve reward-effecten, voor de icoontjes links in beeld. */
  private activeBuffs(): Array<{ key: string; icon: string; name: string; desc: string; count?: number; pct?: number; tint?: number }> {
    const b = this.buffs;
    const out: Array<{ key: string; icon: string; name: string; desc: string; count?: number; /** een schade-bonus: het percentage staat naast het icoontje */ pct?: number; tint?: number }> = [];
    const n = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;
    if (this.waveShield) out.push({ key: 'shieldW', icon: 'monitor_shield', name: 'Shield+', desc: 'All damage to your team is halved this wave.' });
    if (b.shieldWaves) out.push({ key: 'shieldN', icon: 'monitor_shield', name: 'Shield+', desc: `Half damage in the next ${n(b.shieldWaves, 'wave')}.`, count: b.shieldWaves });
    if (this.rv.shield) out.push({ key: 'shieldR', icon: 'monitor_shield', name: 'Shield', desc: `The next hit on your team this fight deals ${Math.round((1 - SHIELD_RELIC_TAKEN) * 100)}% less damage.` });
    if (b.shieldHit) out.push({ key: 'shield', icon: 'monitor_shield', name: 'Half Damage', desc: 'The next hit on your team deals half damage.' });
    if (this.dodgeFirst) out.push({ key: 'dodge', icon: 'monitor_power', name: 'Invincibility', desc: 'The first attack on your team this wave misses.' });
    const dodge = b.dodgeWaves || (b.dodgeNext ? 1 : 0);
    if (dodge) out.push({ key: 'dodgeN', icon: 'monitor_power', name: 'Invincibility', desc: `The first attack in the next ${n(dodge, 'wave')} misses.`, count: dodge });
    const magnet = b.magnetWaves + (this.waveMagnet ? 1 : 0);
    if (magnet) out.push({ key: 'magnet', icon: 'monitor_thunder', name: 'Magnet Shield', desc: `Double rings for ${n(magnet, 'more wave')}${this.waveMagnet ? ', this one included' : ''}.`, count: magnet });
    for (const [k, name] of [['atk', 'Power Core'], ['spd', 'Speed Core'], ['def', 'Guard Core']] as const) if (b.cores[k]) out.push({ key: `core_${k}`, icon: `core_${k}`, name, desc: `Team ${k.toUpperCase()} +${Math.round(CORE_BOOST * 100)}% for ${n(b.cores[k], 'more wave')}.`, count: b.cores[k] });
    if (b.signal) out.push({ key: 'signal', icon: 'mon_alert', name: 'Radio Signal', desc: `${SIGNAL_DUO}x duo battles for ${n(b.signal, 'more wave')}.`, count: b.signal });
    if (b.shareUp) out.push({ key: 'shareUp', icon: 'monitor_ring5', name: 'EXP Share Up', desc: `Your bench gets +${Math.round(SHARE_UP * b.shareUp * 100)}% EXP for the whole run (${b.shareUp}/${SHARE_UP_MAX}).` });
    if (b.critLens) out.push({ key: 'critLens', icon: 'mon_tornado', name: 'Critical Lens', desc: `Team +${Math.round(CRIT_LENS * b.critLens * 100)}% crit chance for the whole run.`, count: b.critLens });
    if (b.impact) out.push({ key: 'impact', icon: 'monitor_power', name: 'Impact Ring', desc: `Your attacks have a ${Math.round(IMPACT_FLINCH * b.impact * 100)}% chance to make the enemy flinch.`, count: b.impact });
    if (b.echo) out.push({ key: 'echo', icon: 'mon_swap', name: 'Chaos Echo', desc: `Your attacks hit again for ${Math.round(ECHO_PART * 100)}% (not ultimates or multi-hits).` });
    if (b.trainTickets) out.push({ key: 'trainTicket', icon: 'ticket_train', name: 'Training Ticket', desc: 'A free Attack at the training in the Sonic Factory.', count: b.trainTickets });
    if (b.moveTickets) out.push({ key: 'moveTicket', icon: 'ticket_move', name: 'Move Ticket', desc: 'A free Move 1 or Move 2 at the training in the Sonic Factory.', count: b.moveTickets });
    if (b.goldTickets) out.push({ key: 'goldTicket', icon: 'ticket_gold', name: 'Golden Ticket', desc: 'A free ultimate at the training in the Sonic Factory.', count: b.goldTickets });
    if (b.critTurns) out.push({ key: 'crit', icon: 'mon_tornado', name: "Amy's Hammer", desc: `+${Math.round(HAMMER_CRIT * 100)}% crit chance for your next ${n(b.critTurns, 'turn')}.`, count: b.critTurns });
    if (this.alarmWave) out.push({ key: 'alarm', icon: 'mon_alert', name: 'Eggman Alarm', desc: 'This enemy is an elite. Beat it for uncommon-or-better rewards.' });
    if (b.eliteNext) out.push({ key: 'alarmN', icon: 'mon_alert', name: 'Eggman Alarm', desc: 'The next enemy is a zone boss. Beat it for boss loot.' });
    const p = this.player;
    if (p?.superTurns > 0) out.push({ key: 'super', icon: 'shadowfx:ssh_idle_0', name: 'Super power', desc: `100% crit, but ${p.name} takes ${superRisk(p)}. ${n(p.superTurns, 'turn')} left, this one included.`, count: p.superTurns });
    if (p?.form) { const fm = FORMS[p.form]; out.push({ key: 'form', icon: fm.debris ? 'silver:dbr_rock_0' : 'emeralds:emerald_yellow_0', tint: fm.debris ? 0x40f0d8 : undefined, name: fm.name, desc: `Always crits${fm.debris ? `, and gets all ${MAX_DEBRIS} pieces of debris` : `, dodges ${Math.round(fm.dodge * 100)}% of all attacks`} and gets ${formRaises(fm)} every turn. ${n(p.formTurns, 'turn')} left.`, count: p.formTurns }); }
    if (this.teamGuard > 0) out.push({ key: 'teamGuard', icon: 'head_knuckles', name: 'Team Guard', desc: `The next ${n(this.teamGuard, 'hit')} on your team ${this.teamGuard === 1 ? 'is' : 'are'} blocked.`, count: this.teamGuard });
    if (this.relicState.heatGift) out.push({ key: 'heatGift', icon: 'head_knuckles', tint: 0xffa060, name: 'Shared Heat', desc: `The next teammate who comes in gets ATK +${this.relicState.heatGift}.`, count: this.relicState.heatGift });
    if (p?.shieldHp > 0) out.push({ key: 'hug', icon: 'head_cream', name: 'Big Hug', desc: `Absorbs ${p.shieldHp} more damage for ${p.name}.` });
    if (b.guardTurns) out.push({ key: 'chaoGuard', icon: 'creamkit:cheese_icon', tint: 0xfff0a0, name: 'Guardian Chao', desc: `Your team takes half damage for ${n(b.guardTurns, 'more turn')}.${p?.chaoGuard ? ` ${p.name} survives the next KO with 1 HP.` : ''}`, count: b.guardTurns });
    if (p?.focused) out.push({ key: 'focus', icon: 'shadowfx:sh_rune_pink_0', name: 'Chaos Focus', desc: `${p.name}'s next attack always crits.` });
    const free = p?.chaosFree ? p.moves.map(m => MOVES[m]).find(m => m.resets === 'anyKo') : undefined;
    if (free) out.push({ key: 'chaosFree', icon: 'emeralds:emerald_green_0', name: free.name, desc: 'Free to use: costs no Boost.' });
    if (p?.ultFree && p.ultId && p.moves.includes(p.ultId)) out.push({ key: 'ultFree', icon: 'shadowfx:ssh_spear_2', name: MOVES[p.ultId].name, desc: `Free to use: costs no Boost (${p.ultChain}/${ULT_CHAIN_MAX} in a row).` });
    // vijand-effecten: in een duo van béíde vijanden (this.enemy is daar de vijand die net aan de beurt was)
    const foes = this.foesUp();
    for (const f of foes) if (f?.storm > 0) out.push({ key: 'storm', icon: 'silver:dbr_big_0', tint: 0x9afff0, name: 'Debris Storm', desc: `Silver's debris hits ${f.name} at the end of the turn (${f.stormPower} power). ${n(f.storm, 'turn')} left.`, count: f.storm });
    if (b.blessTurns) out.push({ key: 'blessing', icon: 'creamkit:cheese_icon', name: 'Chao Blessing', desc: `Your team deals ${Math.round(BLESS_BONUS * 100)}% more damage for ${n(b.blessTurns, 'more turn')}.`, count: b.blessTurns });
    if (this.teamBless > 0) out.push({ key: 'teamBless', icon: 'head_cream', name: this.teamBlessFrom || 'Team Move', desc: `Your team deals ${Math.round(this.teamBlessBonus * 100)}% more damage for ${n(this.teamBless, 'more turn')}.`, count: this.teamBless });
    if (this.foeBless) out.push({ key: 'foeBless', icon: 'creamkit:cheese_icon', name: 'Chao Blessing', desc: `The enemy deals ${Math.round(BLESS_BONUS * 100)}% more damage for ${n(this.foeBless, 'more turn')}.`, count: this.foeBless });
    if (this.zoneCalm > 0) out.push({ key: 'bless', icon: 'head_cream', name: 'Calm Zone', desc: `No ${zoneForWave(this.wave, this.zoneOrder).effect?.name ?? 'zone effect'} for ${n(this.zoneCalm, 'more turn')}.`, count: this.zoneCalm });
    // de Egg Chaser: zijn Blizzard, en het blok ijs waar je in vastzit
    const snow = this.snowStep();
    if (snow) out.push({ key: 'blizzard', icon: 'snowflake', tint: 0x9ad8ff, name: 'Blizzard', desc: `Your team has ACC -${snow}. ${snow < CHILL.accMax ? `It drops by ${CHILL.acc} every turn.` : "It can't drop any lower."} Ultimates never miss.`, count: snow });
    if (p?.iced > 0 && !p.fainted) out.push({ key: 'iced', icon: 'eggbosses:eb_fx_blocks_0', tint: 0xffffff, name: 'Ice Block', desc: `${p.name} is trapped in ice and can't attack or dodge. ${n(p.iced, 'turn')} left.`, count: p.iced });
    // badnik-effecten op jou
    if (p?.poison > 0 && !p.fainted) out.push({ key: 'poison', icon: 'badniks:bee_idle_0', tint: 0xc07aff, name: 'Poisoned', desc: `${p.name} loses ${poisonDamage(p)} HP at the end of every turn. ${n(p.poison, 'turn')} left.`, count: p.poison });
    if (p?.frozen > 0 && !p.fainted) out.push({ key: 'frozen', icon: 'badniks:snowman_idle_0', tint: 0x9ad8ff, name: 'Frozen', desc: `${p.name} has SPD ${FREEZE_SPD} and deals ${Math.round((1 - FREEZE_DMG) * 100)}% less damage. ${n(p.frozen, 'turn')} left.`, count: p.frozen });
    if (p && usesDebris(p) && p.debris > 0 && !p.fainted) out.push({ key: 'debris', icon: 'silver:dbr_rock_0', tint: 0xffffff, name: 'Debris', desc: `${p.name} has ${p.debris}/${MAX_DEBRIS} pieces${this.debrisUse(p)}. If he gets hit, ${p.debrisSafe ? 'nothing breaks this turn' : '1 piece breaks'} and the hit deals ${Math.round((1 - DEBRIS_TAKEN) * 100)}% less damage.`, count: p.debris });
    if (p?.critUp && !p.fainted) out.push({ key: 'psychoCrit', icon: 'type_fly', name: 'Psychokinesis', desc: `${p.name} has +${Math.round(p.critUp * 100)}% crit chance from Fly enemies. Resets after the zone boss.` });
    // relics en sets die meetellen
    if (p?.healBuff > 0 && !p.fainted) out.push({ key: 'flyHeal', icon: 'type_fly', name: 'Fly Set', desc: `${p.name} was healed: +10% damage for ${n(p.healBuff, 'more turn')}.`, count: p.healBuff });
    const belt = this.lifeBeltPct();
    if (this.hasRelic('lifeBelt') && belt > 0) out.push({ key: 'lifeBelt', icon: 'monitor_shield', name: 'Life Belt', desc: `Your team deals +${belt}% damage (max 50%). Resets after the zone boss.`, pct: belt });
    const steps = p && !p.fainted && this.hasRelic('phantomRuby') ? rubySteps(p.stages) : 0;
    if (steps > 0) out.push({ key: 'ruby', icon: 'mon_alert', name: 'Phantom Ruby', desc: `${p.name}'s raised stats (${steps} steps) give +${Math.round(steps * RUBY_DMG * 100)}% damage and -${Math.round(steps * RUBY_GUARD * 100)}% damage taken.`, pct: Math.round(steps * RUBY_DMG * 100) });
    const rings = p && p.def.id === 'shadow' && this.hasRelic('inhibitorRings') ? Math.round(inhibitorDmg(p.boostMoved) * 100) : 0;
    if (rings > 0) out.push({ key: 'inhibitor', icon: 'oneup_shadow', name: 'Inhibitor Rings', desc: `Shadow deals +${rings}% damage (max 50%). Resets after the zone boss.`, pct: rings });
    // Ring Energy: hoeveel je rings nu waard zijn
    const energy = this.hasRelic('ringEnergy') ? Math.round(this.ringEnergyDmg() * 100) : 0;
    if (energy > 0) out.push({ key: 'ringEnergy', icon: 'ring_0', name: 'Ring Energy', desc: `Your ${this.rings} rings give your team +${energy}% damage (max +50%).`, pct: energy });
    if ((this.relicState.flyDmg ?? 0) > 0) out.push({ key: 'flyDmg', icon: 'type_fly', name: 'Fly Set', desc: `Your team deals +${this.relicState.flyDmg}% damage for the rest of the run.`, pct: this.relicState.flyDmg });
    for (const e of foes) {
      if (e.def.trait === 'bomber') out.push({ key: 'bomb', icon: 'badniks:bomb_idle_0', tint: 0xffffff, name: e.fuse === 0 ? 'Bomb incoming!' : 'Lit bomb', desc: e.fuse === 0 ? `The bomb goes off on its next turn, for 35% of your fighter's max HP. Beat it, switch, or Guard it!` : `The bomb goes off in ${n(e.fuse, 'turn')}, then it lights a new one.`, count: e.fuse });
      const lit = e.rule?.bomb;
      if (lit !== undefined) out.push({ key: 'bomb', icon: 'eggbosses:eb_fx_toybomb_0', tint: 0xffffff, name: lit === 0 ? 'Bomb incoming!' : 'Lit bomb', desc: `The bomb goes off ${lit === 0 ? 'on its next turn' : `in ${n(lit, 'turn')}`}, for ${Math.round(DICE.blast * 100)}% of your fighter's max HP. Guard it, or stun the ${e.name} on that turn!`, count: lit });
      if (e.shining) out.push({ key: 'shine', icon: 'badniks:mirror_attack_0', tint: 0xffffff, name: 'Shining!', desc: 'Hits on it this turn bounce half of the damage back at you. It stops shining after its turn.' });
      if (e.def.trait === 'thief') out.push({ key: 'thief', icon: 'badniks:slot_idle_0', tint: 0xffffff, name: 'Ring thief', desc: `It has ${e.stolen} of your rings and flies off in ${n(e.thiefTurns, 'turn')}. Beat it to get them back with a bonus!`, count: e.thiefTurns });
      // (het eerste plaatje van zijn rust-animatie: bij rivals en zone-bazen heet dat anders dan bij een badnik)
      const still = this.anims.get(`${e.def.animPrefix}_idle`)?.frames[0], face = still ? `${still.textureKey}:${still.textureFrame}` : `${e.def.atlas}:${e.def.animPrefix}_idle_0`;
      if (e.rivalTrait === 'boostBandit' && e.loot > 0) out.push({ key: 'loot', icon: face, tint: 0xffffff, name: 'Boost Bandit', desc: `Rouge has ${e.loot}/${BANDIT_LOOT} of your Boost. Her hits steal 1 more ${Math.round(BANDIT_CHANCE * 100)}% of the time. At ${BANDIT_LOOT} she charges up for a 2x attack.`, count: e.loot });
      if (e.charged) out.push({ key: 'charged', icon: face, tint: 0xff9a3a, name: 'Charged up!', desc: `The enemy's next attack deals ${chargeMult(e)}x damage.` });
      if (e.shell) out.push({ key: 'shell', icon: face, tint: 0x8ad8ff, name: 'Shell', desc: `The next hit on the enemy deals ${Math.round(SHELL_FACTOR * 100)}% damage.` });
    }
    return out;
  }

  /** Plaatje uit de ui-atlas of een los plaatje (mon_*). */
  private hudIcon(key: string) {
    // (het midden van het plaatje: een sprite heeft zijn anker op zijn voet)
    if (key.includes(':')) { const [tex, frame] = key.split(':'); return this.add.image(0, 0, tex, frame).setOrigin(0.5); }
    return this.textures.exists(key) ? this.add.image(0, 0, key) : this.add.image(0, 0, 'ui', key);
  }

  /** Simpele tooltip (titel + tekst): ook in de kleuren van de rest (getallen goud, stats cyaan, ...). */
  private showHudTip(x: number, y: number, title: string, body: string, right = false, sub?: [string, string]) {
    this.richTip(x, y, title, [{ text: body }], right, sub);
  }
  /**
   * Tooltip met kleur (zoals de kit-schermen): titel goud, per stuk een gekleurd kopje (SIDE EFFECT in oranje,
   * 3 RELICS in de set-kleur) en de tekst met getallen goud, stats cyaan, wat goed is groen en nadelen oranje.
   * `dim` = nog niet actief (grijs).
   */
  private richTip(x: number, y: number, title: string, parts: Array<{ label?: string; color?: string; text: string; dim?: boolean }>, right = false, sub?: [string, string]) {
    this.hideHudTip();
    // Heroes bold: blauw schuin vak met zwarte rand, en de tekst ook met een randje
    const w = 206, cols = 22, lh = 11, lean = 6, tx = 13;
    const c = markHud(this.add.container(x, y).setDepth(48));
    const body = this.add.container(0, 0);
    let ty = 7;
    const line = (t: string, col: string) => { body.add(text(this, tx, ty, t, col, 8, '#000000', 3)); ty += 12; };
    line(title, KIT.textGold);
    if (sub) line(sub[0], sub[1]);
    for (const p of parts) {
      ty += 3;
      if (p.label) line(p.label, p.dim ? '#8a92b8' : p.color ?? RICH.good);
      ty += richText(this, tx, ty, p.dim ? plain(p.text) : p.text, cols, lh, p.dim ? '#a8b0d8' : '#ffffff', body, p.dim ? DIM_RICH : undefined, '#000000') * lh;
    }
    const h = ty + 5;
    // korte uitleg (RINGS 100): het vak niet breder dan de tekst
    const fit = Math.min(w, Math.max(48, Math.ceil(body.getBounds().width) + 2 * tx - 2));
    c.add([bold(this.add.graphics(), 0, 0, fit, h, KIT.blue, KIT.blueDark, lean), body]);
    const full = fit + lean + 2;
    if (right) c.x = x - full;
    c.x = Math.max(4, Math.min(W - 2 - full, c.x));
    if (c.y + h > H - 4) c.y = H - 4 - h;
    this.hudTip = c;
  }
  /** De tooltip-delen van een relic: wat hij doet, en (Eggman) het nadeel. */
  /** De tekst van een relic; bij Fake Emerald met het echte aantal rings van deze wave (of wat hij je gaf). */
  private relicDesc(r: RelicDef) {
    if (r.id === 'fakeEmerald') {
      if (this.relics.includes(r.id)) return `You got ${this.relicState.fakeRings ?? 'a lot of'} rings. It does nothing else.`;
      return `Get ${rewardRings(this.wave, FAKE_EMERALD_MONITORS)} rings right now. It does nothing else.`;
    }
    // relics die meegroeien: wat hij nu doet erachter (Duncan: "(Currently: +X%)"), alleen als je hem hebt
    const now = this.relics.includes(r.id) ? this.relicNow(r.id) : undefined;
    return now ? `${r.desc} (Currently: ${now})` : r.desc;
  }
  /** Wat een relic nu doet, voor relics die met iets meegroeien (rings, emeralds, badniks, HP-wissels, Boost). */
  private relicNow(id: string): string | undefined {
    const pct = (v: number) => `+${Math.round(v)}%`;
    switch (id) {
      case 'expScope': return `${pct(Math.min(50, Math.floor(this.rings / 10)))} EXP`;
      case 'ringEnergy': return `${pct(Math.min(50, Math.floor(this.rings / 25)))} DMG`;
      case 'lifeBelt': return `${pct(this.lifeBeltPct())} DMG`;
      case 'healingRing': return `${Math.max(1, Math.floor(this.rings * 0.02))} damage per heal`;
      case 'masterShard': { const e = this.emeraldPower(); return e ? `${pct(SHARD_PER * e * 100)} DMG` : `${Math.round(SHARD_NONE * 100)}% DMG, +20% damage taken`; }
      case 'emeraldReplica': return `${pct(EGGMAN.replicaPer * this.emeraldPower() * 100)} DMG`;
      case 'animalCapsule': { const n = Number(this.relicState.capsule ?? 0); return `${pct(3 * Math.floor(n / 10))} DMG, ${n % 10}/10 to the next`; }
      case 'timeAttack': { const n = Number(this.relicState.timeAttack ?? 0); return n < 30 ? `SPD +${Math.floor(n / 10)}, ${n % 10}/10 to the next` : 'SPD +3'; }
      case 'inhibitorRings': { const sh = this.party.find(f => f.def.id === 'shadow'); return sh ? `${pct(inhibitorDmg(sh.boostMoved) * 100)} DMG` : undefined; }
    }
    return undefined;
  }
  private relicTipParts(r: RelicDef) {
    return [{ text: this.relicDesc(r) }, ...(r.catch ? [{ label: 'SIDE EFFECT', color: RICH.bad, text: r.catch }] : [])];
  }
  /** Character-relic: "Amy exclusive" in de kleur van het character. */
  /** Onder de naam in de relic-tooltip: bij welke set hij hoort (SPEED, FLY, POWER, ...), en of hij van één character is. */
  private relicTypeSub(r: RelicDef): [string, string] {
    const col: Record<string, string> = { speed: '#6ad8ff', fly: '#ffd23a', power: '#ff6a5a', neutral: '#c8cee8', eggman: '#e88ad8' };
    const hero = r.hero ? ` - ${(FIGHTERS[r.hero]?.name ?? r.hero).toUpperCase()} ONLY` : '';
    return [`${r.type.toUpperCase()}${hero}`, col[r.type] ?? '#ffffff'];
  }
  private relicSub(r: RelicDef): [string, string] | undefined {
    if (!r.hero) return undefined;
    const col = Phaser.Display.Color.ValueToColor((HERO_COLORS[r.hero] ?? [KIT.blue])[0]).lighten(15).rgba;
    return [`${FIGHTERS[r.hero]?.name ?? r.hero} exclusive`, col];
  }
  /** Tas-uitleg: een regel per item met het icoon, het aantal en wat het doet. `rx` = rechterkant. */
  private showBagTip(rx: number, ty: number, items: string[], used: boolean) {
    this.hideHudTip();
    // Heroes bold, net als de andere uitlegvakjes
    const w = 200, lean = 6, x0 = 13;
    const c = this.add.container(0, ty).setDepth(48);
    const parts: Phaser.GameObjects.GameObject[] = [text(this, x0, 7, 'BAG', KIT.textGold, 8, '#000000', 3)];
    let y = 20;
    // tekst in de gewone kleuren (zoals de textbox): heals groen, getallen goud, stats cyaan
    const rich = (x: number, t: string, base = '#ffffff') => {
      const body = this.add.container(0, 0);
      const n = richText(this, x, y, this.colorize(t), Math.floor((w - x - 8) / 8), 11, base, body, undefined, '#000000');
      parts.push(body);
      return n * 11;
    };
    if (!items.length) y += rich(x0, 'Empty. Buy items in the shop after a wave.') + 4;
    for (const id of new Set(items)) {
      const icon = this.shopIcon(id, false)[0] as Phaser.GameObjects.Image;
      icon.setPosition(x0 + 8, y + 4).setScale(Math.min(1, 15 / icon.width, 14 / icon.height));
      parts.push(icon);
      if (this.bag[id] > 1) parts.push(this.add.text(x0 + 17, y + 11, `${this.bag[id]}`, { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#281060', strokeThickness: 3 }).setOrigin(1, 1));
      y += Math.max(14, rich(x0 + 24, ITEMS[id].desc)) + 6;
    }
    if (items.length) y += rich(x0, used ? '{b}You already used an item this fight.{/}' : `Free action, {n}${this.itemsPerFight()}{/} per fight.`, '#b8c4ff') + 4;
    if (items.length && this.menu === 'reward') y += rich(x0, by('{s}Click{/} or press {s}C{/} to toss one.', `Press {s}${controls.name('c')}{/} to toss one.`, '{s}Tap{/} to toss one.'), '#b8c4ff') + 4;
    const h = y + 4;
    c.add([bold(this.add.graphics(), 0, 0, w, h, KIT.blue, KIT.blueDark, lean), ...parts]);
    c.x = Math.max(4, rx - w - lean - 2);
    this.hudTip = c;
  }

  private hideHudTip() { this.hudTip?.destroy(); this.hudTip = undefined; }

  /** Wat deze vijand speciaal maakt, als losse regels: naam (in de kleur van zijn label) en een korte uitleg. */
  private mechEntries(e: Fighter | undefined = this.enemy): Array<{ name: string; color: string; desc: string }> {
    if (!e) return [];
    const out: Array<{ name: string; color: string; desc: string }> = [];
    if (e.trait) out.push({ name: e.trait.name, color: '#7ef0ff', desc: e.trait.short });
    if (e.rule) out.push({ name: BOSS_RULES[e.rule.id].name, color: '#ff9a5a', desc: BOSS_RULES[e.rule.id].desc(onLastShield(e)) });
    const rt = this.rival && e.rivalTrait ? RIVAL_TRAITS[e.def.id] : undefined;
    if (rt) out.push({ name: rt.name, color: '#ffb08a', desc: rt.short });
    for (const c of e.counters) out.push({ name: COUNTERS[c].name, color: '#e2b8ff', desc: COUNTERS[c].short });
    if (this.rival) out.push({ name: 'Rival', color: '#ffb08a', desc: `Has ${RIVAL_SHIELDS} shields.` });
    if (!this.charFoe && e.def.id !== 'eggman') for (const m of e.def.moves.map(id => MOVES[id]).filter(m => m.tag && m.desc)) out.push({ name: m.name, color: '#7ef0ff', desc: m.desc });
    return out;
  }
  /** Tooltip met de mechanics van de vijand: Heroes bold-plaat, namen gekleurd, uitleg eronder. */
  private showMechTip(rx: number, y: number, title: string, entries: Array<{ name: string; color: string; desc: string }>) {
    this.hideHudTip();
    const w = 244;
    const c = markHud(this.add.container(0, y).setDepth(48));
    const parts: Phaser.GameObjects.GameObject[] = [text(this, 14, 7, title, KIT.textGold, 8, '#000000', 3)];
    let ty = 22;
    for (const en of entries) {
      parts.push(text(this, 14, ty, en.name.toUpperCase(), en.color, 8, '#000000', 3));
      // uitleg in de gewone kleuren (getallen goud, stats cyaan, ...), met een zwarte rand op het rode vlak
      const body = this.add.container(0, 0);
      const n = richText(this, 14, ty + 12, this.colorize(en.desc), Math.floor((w - 30) / 8), 11, '#ffffff', body, undefined, '#000000');
      parts.push(body);
      ty += 13 + n * 11 + 3;
    }
    const g = this.add.graphics();
    bold(g, 0, 0, w, ty + 3, 0xa83a3a, 0x4a1018, 8);
    c.add([g, ...parts]);
    c.x = Math.max(2, Math.min(W - w - 12, rx - w));
    if (y + ty + 6 > PANEL_Y) c.y = Math.max(2, PANEL_Y - ty - 8);
    this.hudTip = c;
  }

  /** Hover (of tik) = uitleg. `right`: tx is de rechterkant van het vakje (voor dingen rechts in beeld). */
  private hoverTip(obj: Phaser.GameObjects.GameObject, tx: number, ty: number, title: string, body: () => string, right = false) {
    this.tipOn(obj, () => this.showHudTip(tx, ty, title, body(), right));
  }

  /** Uitleg bij een icoontje: met de muis zolang je erop staat; bij aanraken blijft hij staan tot je (ergens anders) tikt. */
  private tipOn(obj: Phaser.GameObjects.GameObject, show: () => void) {
    let mine: Phaser.GameObjects.Container | undefined;
    obj.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) show(); });
    obj.on('pointerout', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.hideHudTip(); });
    obj.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.tappedAt = p.downTime;
      const open = p.wasTouch && !!mine && this.hudTip === mine;
      this.hideHudTip();
      if (open) return;
      show();
      mine = this.hudTip;
    });
  }
  /** de laatste tik die zelf iets openzette (stats, uitleg, een paneel): diezelfde tik mag het niet meteen weer sluiten */
  private tappedAt = -1;
  /** Ergens anders tikken of klikken (gewoon op het veld) sluit wat er openstaat: uitleg, statkaarten, move-info en het ENEMY- en ZONE-paneel. */
  private tapAway(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (this.tappedAt === p.downTime) return;
    if (p.wasTouch) this.hideHudTip();
    if (this.enemyPanel.open && !over.some(o => this.enemyPanel.owns(o))) { this.enemyPanel.close(); if (!over.length) audio.sfx('back'); }
    if (this.zonePanel.open) this.toggleZone(false);
    if (!over.some(o => this.cmdHits.includes(o as Phaser.GameObjects.Zone))) this.leaveTeam();
    if (this.infoLayer.visible) this.toggleMoveInfo(false);
    else if (this.statsLayer.visible) this.toggleStats(false);
  }

  /**
   * De BUFFS-knop licht op als er een buff bijkomt, en je tas staat rechtsboven. Wordt elke frame gecheckt,
   * maar alleen opnieuw gebouwd als er echt iets veranderd is.
   */
  private refreshHudExtras() {
    const buffs = this.activeBuffs();
    if (buffs.some(b => !this.buffKeys.has(b.key))) this.hudTabs?.pulse('buffs');
    this.buffKeys = new Set(buffs.map(b => b.key));
    const sig = JSON.stringify([this.bag, this.itemsUsed, this.menu === 'reward', this.duo, !!this.rewardLayer, !!this.fieldText?.text]);
    if (sig === this.hudSig) return;
    this.hudSig = sig;
    this.hideHudTip();

    // tas: elk item een eigen vakje (this.bagSize()), grijs als je dit gevecht al een item gebruikte
    this.bagTray?.destroy();
    // in een duo links naast de ringteller: daaronder zweeft de tweede vijand (zeker als de camera inzoomt)
    // (in het reward-scherm ook: eronder staan de rewards)
    const beside = this.duo || !!this.rewardLayer;
    // (in het reward-scherm zakken de tas en de ringteller 2 px: dan staan TEAM en TOSS er met hun onderkant gelijk naast, met
    // lucht tot de knoppen bovenin; tas, ringteller en knoppen op één lijn)
    const top = this.rewardLayer ? 19 : 17, TH = RingCounter.H - 2;
    this.ringText.setY(top);
    const tx = W - 24 - RingCounter.W - (beside ? RingCounter.W + 4 : 0), ty = beside ? top : top + RingCounter.H + 4;
    const tray = this.add.container(tx, ty).setDepth(42);
    // Heroes bold: blauw vlak (even hoog als de ringteller), elk vakje een klein schuin bold-vakje
    const trayBg = this.add.graphics();
    bold(trayBg, 0, 0, RingCounter.W - 4, TH, 0x3a6af0, 0x0a1a7a, 7);
    tray.add(trayBg);
    const items = Object.keys(ITEMS).flatMap(id => Array(this.bag[id] ?? 0).fill(id) as string[]);
    const used = this.itemsUsed >= this.itemsPerFight();
    // (Tails' Toolbox: meer vakjes, dan smaller)
    // (is de Toolbox weg terwijl de tas vol zat, dan blijven je items gewoon zichtbaar)
    const slots = Math.max(this.bagSize(), items.length);
    const step = slots > 2 ? Math.floor((RingCounter.W - 6) / slots) : 26;
    for (let i = 0; i < slots; i++) {
      const sx = RingCounter.W / 2 + (i - (slots - 1) / 2) * step;
      const sw = Math.min(20, step - 3);
      bold(trayBg, sx - sw / 2 + 1, (TH - 14) / 2, sw - 2, 14, 0x1a2470, 0x06082a, 3);
      const id = items[i];
      if (!id) continue;
      const icon = this.shopIcon(id, false)[0] as Phaser.GameObjects.Image;
      icon.setPosition(sx, TH / 2).setScale(Math.min(1, 15 / icon.width, 14 / icon.height)).setAlpha(used ? 0.35 : 1);
      tray.add(icon);
    }
    const hit = this.add.zone(0, 0, RingCounter.W, 24).setOrigin(0).setInteractive({ useHandCursor: true });
    tray.add(hit);
    // in het reward-scherm: zichtbaar knopje om een item weg te gooien (C of klik) en links daarvan TEAM (je hele team
    // bekijken), met hun onderkant gelijk met de tas (Duncan: zo zitten ze niet meer tegen BATTLE LOG aan)
    if (this.rewardLayer) {
      tray.add(keyBar(this, -8, TH - 15, [{ k: 'i', label: 'TEAM', act: () => { if (this.menu === 'reward') { this.hideHudTip(); this.openTeam(); } } },
        ...(items.length ? [{ k: 'c', label: 'TOSS', col: 'dark' as const, act: () => { if (this.menu === 'reward') { this.hideHudTip(); this.openTossBag(); } } }] : [])], { align: 'right', up: 4, down: 8 }));
    }
    // uitleg links van de tas: per item het icoontje met wat het doet (de namen zeggen weinig)
    const show = () => this.showBagTip(tx - 3, ty, items, used);
    hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) show(); });
    hit.on('pointerout', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.hideHudTip(); });
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.tappedAt = p.downTime;
      if (this.menu === 'command') { this.hideHudTip(); audio.sfx('confirm'); this.openBag(); }
      else if (this.menu === 'reward' && items.length) { this.hideHudTip(); this.openTossBag(); }
      else if (this.hudTip) this.hideHudTip(); else show();
    });
    this.bagTray = tray;
  }

  private makeInfoBox(x: number, y: number, w: number, isPlayer: boolean): InfoBox {
    const root = markHud(this.add.container(x, y).setDepth(20));
    // hoog genoeg dat het type-icoontje (16 px) binnen de rand past
    const h = isPlayer ? 45 : 32;
    let portrait: Phaser.GameObjects.Image | undefined;
    const g = this.add.graphics();
    // schuine glass-plaat met een accentstreep: cyaan voor jou, rood voor de vijand
    plate(g, 0, 0, w - 8, h, isPlayer ? KIT.cyan : 0xff6a5a);
    const barX = 34, barY = BOX_BAR_Y, barW = w - barX - 8;
    g.fillStyle(HUD.outline).fillRect(barX - 2, barY - 2, barW + 4, 8);
    g.fillStyle(HUD.pipEmpty).fillRect(barX - 1, barY - 1, barW + 2, 6);
    root.add(g);
    root.add(this.add.text(10, barY - 1, 'HP', { fontFamily: FONT, fontSize: '8px', color: HUD.label }));
    const bar = this.add.rectangle(barX, barY, barW, 4, 0x4ade5a).setOrigin(0, 0);
    const name = this.add.text(8, 7, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' });
    // jouw kant krijgt het character-icoontje links naast de box
    if (isPlayer) {
      // goal post (zoals aan het eind van een act) links naast de box: het portret in het bord, onderkant van het
      // bord gelijk met de box, de paal loopt erachter weg (zie tools/build_goalposts.py)
      portrait = this.add.image(-3, h + 14, `goal_${this.player.def.id}`).setOrigin(1, 1);
      this.signId = this.player.def.id;
      root.add(portrait);
    }
    const level = this.add.text(w - 8, 7, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(1, 0);
    // (jouw kant: op het naambalkje boven het tekstvak, dan is hier plek voor de noten en de sneeuwvlok)
    const typeIcon = this.add.image(0, 3, 'type_speed').setOrigin(0, 0).setVisible(!isPlayer);
    root.add([bar, name, level, typeIcon]);
    const box: InfoBox = { root, name, level, bar, barW, shownHp: 0, typeIcon, portrait };
    if (!isPlayer) {
      // net als in PokéRogue: BOSS-label naast het level, en de HP-balk in stukken
      box.badgeBg = this.add.graphics();
      // Heroes-stijl: wit met zwarte rand op een gekleurd bold-vlak (BOSS oranje, RIVAL rood, eigenschap blauwgroen)
      // rechterkant van het tabje in het verlengde van de schuine rechterrand van de box
      box.badge = text(this, w - 22, h + 3, '', KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      box.segments = this.add.graphics();
      box.counterTags = this.add.container(0, 0);
      root.add([box.badgeBg, box.badge, box.counterTags, box.segments]);
      // hover/tik op het label: wat deze vijand speciaal maakt
      box.badge.setInteractive({ useHandCursor: true });
      const show = () => {
        const ents = this.mechEntries();
        if (ents.length && this.enemy) this.showMechTip(root.x + w - 6, root.y + h + 16, this.enemy.name.toUpperCase(), ents);
      };
      box.showTip = show;
      this.tipOn(box.badge, show);
      // op de box zelf klikken: het ENEMY-paneel
      const hit = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!this.duo && (this.menu === 'command' || this.menu === 'fight')) { this.tappedAt = p.downTime; this.toggleEnemy(); } });
      root.addAt(hit, 0);
    }
    if (isPlayer) {
      // Passive-tabje boven de box, links (rechts staat het zone-effect), alleen als het iets doet:
      // Sonic Speed (extra schade) en Lucky Swing (Amy's crits)
      box.speedTagBg = this.add.graphics();
      // Heroes-stijl: wit met zwarte rand op een gekleurd bold-vlak (zie updateSpeedTag)
      box.speedTag = text(this, 19, -14, '', KIT.text, 8, '#000000', 3).setOrigin(0, 0);
      root.add([box.speedTagBg, box.speedTag]);
      box.speedTag.setInteractive({ useHandCursor: true });
      const showSpeed = () => {
        const p = this.player, e = this.enemy;
        if (!p || !e) return;
        const l = luckyInfo(p);
        if (l) {
          const parts = [`${Math.round(l.crit * 100)}% crit chance`];
          if (l.mult > 1.5) parts.push(`crits deal ${l.mult}x`);
          if (l.extra) parts.push(`${Math.round(l.extra * 100)}% chance to swing again`);
          const next = l.next ? ` At ATK +${l.next.at}: ${l.next.what}.` : '';
          this.showHudTip(root.x + 6, root.y - 72, 'LUCKY SWING', `ATK +${l.atk}: ${parts.join(', ')}.${next}`, false);
          return;
        }
        if (p.def.passive?.id !== 'speedster') return;
        const dmg = Math.round((speedBonus(p, e) - 1) * 100), dodge = Math.round(dodgeChance(p, e) * 100);
        this.showHudTip(root.x + 6, root.y - 72, 'SONIC SPEED',
          `${p.name} is ${(p.spd / Math.max(1, e.spd)).toFixed(1)}x as fast as ${e.name}: +${dmg}% damage and ${dodge}% dodge chance.`, false);
      };
      this.tipOn(box.speedTag, showSpeed);
      // Boost-meter: 6 blokjes onder de HP-balk
      box.boostLabel = this.add.text(8, 30, 'BOOST', { fontFamily: FONT, fontSize: '8px', color: '#6ad8ff' });
      root.add(box.boostLabel);
      box.boostPips = Array.from({ length: MAX_BOOST }, (_, i) => this.add.rectangle(52 + i * 9, 31, 7, 6, HUD.pipEmpty).setOrigin(0).setStrokeStyle(1, HUD.outline));
      root.add(box.boostPips);
      box.hpText = this.add.text(w - 8, 30, '', { fontFamily: FONT, fontSize: '8px', color: '#cfd6ee' }).setOrigin(1, 0);
      g.fillStyle(HUD.pipEmpty).fillRect(8, 39, w - 16, 2);
      // (neon-oranje: de streep onder de box is ook cyaan, daar viel hij tegen weg; Duncan, 21 dec 2026)
      box.exp = this.add.rectangle(8, 39, 0, 2, HUD.exp).setOrigin(0, 0);
      root.add([box.hpText, box.exp]);
    }
    this.juiceBox(box);
    return box;
  }

  private drawHud() {
    // (even breed als die van jou: dan past een lange naam met het type en het level erachter)
    this.eBox = this.makeInfoBox(10, 26, 178, false);
    this.pBox = this.makeInfoBox(W - 186, 171, 178, true);
    // zone-effect rechts boven je box, zodat het nooit over de hoofdjes van je team valt
    // zone-effect als bold-tabje rechtsboven de box (een rij hoger dan het passive-tabje, zodat ze elkaar niet raken)
    this.fieldBg = markHud(this.add.graphics().setDepth(20));
    this.fieldText = text(this, W - 16, 145, '', KIT.text, 8, '#000000', 3).setOrigin(1, 0).setDepth(20);
    markHud(this.fieldText);
    // je team als kleine hoofdjes boven het portret (donker = KO)
    this.partyHeads = this.party.map(() => markHud(this.add.image(0, 154, 'ui', 'head_sonic').setOrigin(0, 0).setDepth(20)));
    markHud(addMenuButton(this, W - 12, 10, () => this.openPause()).setDepth(21));
    markHud(addHelpButton(this, W - 12, 30, () => this.openHelp()).setDepth(21));
    markHud(addTypeButton(this, W - 12, 50, () => this.toggleTypeChart()).setDepth(21));
    this.waveText = this.add.text(W - 24, 5, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#281060', strokeThickness: 3 })
      .setOrigin(1, 0).setDepth(20);
    markHud(this.waveText);
    // ring-teller in Sonic-stijl; boven het reward-scherm zodat je ziet wat je kunt kopen
    this.ringText = new RingCounter(this, W - 24 - RingCounter.W, 17);
    // de rank-meter links in het veld (niet in de tutorial)
    this.meter?.destroy();
    this.meter = this.tutorialMode ? undefined : new RankMeter(this, 6, 88);
    // aanklikken of erop staan: wat de meter doet, en je ranks van deze zone tot nu toe
    if (this.meter) markHud(this.add.zone(2, 64, 34, 122).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(19)).on('pointerdown', (p: Phaser.Input.Pointer) => { this.tappedAt = p.downTime; this.openScore(); });
    this.ringText.root.setDepth(42);
    this.ringIcon = this.ringText.ring.setDepth(42);
    // hover: het precieze aantal (de teller kort grote getallen af: 12K, 3.4M)
    const ringHit = this.add.zone(W - 24 - RingCounter.W, 17, RingCounter.W, RingCounter.H).setOrigin(0).setDepth(43).setInteractive();
    // uitleg direct links van de teller
    this.hoverTip(ringHit, W - 24 - RingCounter.W - 3, 17, 'RINGS', () => `{n}${this.rings.toLocaleString('en-US')}{/}`, true);
    // Chaos Emeralds: één emerald met een teller (in de kleur van de laatste die je kreeg); daarachter de relics
    this.emeraldIcon = markHud(this.add.sprite(13, 13, 'emeralds', 'emerald_white_0').setDepth(20));
    this.emeraldCount = markHud(text(this, 23, 7, '0/7', KIT.text, 8, '#000000', 3).setDepth(20));
    // hover: wat de emeralds doen (extra EXP voor de bank)
    const emHit = this.add.zone(4, 2, 40, 22).setOrigin(0).setDepth(43).setInteractive();
    this.hoverTip(emHit, 8, 26, 'CHAOS EMERALDS', () =>
      `{n}${this.emeralds}/${EMERALDS.length}{/}. Each one gives your bench {g}+${Math.round(EMERALD_EXP_BONUS * 100)}% EXP{/}. ` +
      `Bench EXP now: {n}${Math.round(benchExpRate(this.expShare, this.emeraldPower(), this.buffs.shareUp) * 100)}%{/}.`);
    this.ringText.setText(`${this.rings}`);
    const tab = (act: () => void) => (p: Phaser.Input.Pointer) => { this.tappedAt = p.downTime; this.hideHudTip(); act(); };
    this.hudTabs = markHud(new HudTabs(this, 53, 6, [
      { id: 'relics', label: 'RELICS', colors: [KIT.orange, KIT.orangeDark], act: tab(() => this.openRelicList()) },
      { id: 'buffs', label: 'BUFFS', colors: [KIT.green, KIT.greenDark], act: tab(() => this.openBuffList()) },
      { id: 'log', label: 'BATTLE LOG', colors: [0x8a4ae0, 0x3a1478], act: tab(() => this.openLog()) },
    ]).setDepth(20).setVisible(!this.tutorialMode));
  }

  private drawPanel() {
    // onderbalk: goud geblokte rand (finish-vlag), blauw, en een crème tekstvak zoals in de Chao Garden
    const g = this.panelBar = this.add.graphics().setDepth(30);
    this.panelBase(g);
    // tekstvak: donker glas met dezelfde helling als de knoppen
    darkGlass(g, 4, PANEL_Y + 8, 288, H - PANEL_Y - 10);
    // drie regels passen precies in het tekstvak (lange rewards en shop-uitleg)
    this.msg = this.add.text(12, PANEL_Y + 12, '', {
      fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 3, wordWrap: { width: 272 },
    }).setDepth(31);
    // schaduwtje i.p.v. een rand: een rand maakt elke regel hoger en dan past de derde regel niet meer
    this.msg.setShadow(1, 1, '#0a0a30', 0);
    // gekleurde tekst ligt over het tekstvak; elke nieuwe tekst of verbergen ruimt hem op
    this.msgRich = this.add.container(0, 0).setDepth(31);
    const setText = this.msg.setText.bind(this.msg), setVis = this.msg.setVisible.bind(this.msg);
    this.msg.setText = (v: string | string[]) => { this.msgRich.removeAll(true); return setText(v); };
    this.msg.setVisible = (v: boolean) => { this.msgRich.setVisible(v); return setVis(v); };

    // Command-menu (Fight / Party / Items / Team); Team = in een duo de team-move, in 1v1 het team-overzicht
    this.cmdLayer = this.add.container(0, 0).setDepth(31).setVisible(false);
    // vier glanzende schuine knoppen met een monitor-icoontje (Sonic Advance); de gekozen knop wordt goud
    this.cmdButtons = this.add.graphics();
    this.cmdLayer.add(this.cmdButtons);
    ['Fight', 'Party', 'Items', 'Team'].forEach((label, i) => {
      const { x, y } = CMD_BTN.at(i);
      const icon = this.add.image(x + 21, y + 8, 'ui', CMD_ICONS[label]).setScale(0.6);
      const t = outline(this.add.text(x + 33, y + 4, label, { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }), '#0a0a30', 3);
      // (raakvlakken die op elkaar aansluiten: je kunt niet tussen de knoppen tikken)
      const low = i > 1, hit = this.add.zone(x - 4, low ? PANEL_Y + 27 : PANEL_Y + 3, i % 2 ? W - x + 4 : 88, low ? H - PANEL_Y - 27 : 24).setOrigin(0).setInteractive({ useHandCursor: true });
      // (verschijnt het menu onder je muis, door op het pijltje terug te klikken, dan telt dat niet als aanwijzen)
      hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (p.event.type !== 'mousedown' && this.menu === 'command' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshCursor(); } });
      hit.on('pointerdown', () => { if (this.menu !== 'command') return; if (this.cursor !== i) { this.cursor = i; this.refreshCursor(); } this.confirm(); });
      // Team laat in het tekstvak zien wat je team-move doet; ga je van de knop af, dan staan de toetsjes er weer
      if (i === 3) hit.on('pointerout', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.leaveTeam(); });
      this.cmdHits.push(hit);
      this.cmdItems.push(t);
      this.cmdIcons.push(icon);
      this.cmdLayer.add([icon, t, hit]);
    });

    // Fight-menu (moves + info)
    this.fightLayer = this.add.container(0, 0).setDepth(32).setVisible(false);
    const fg = this.add.graphics();
    this.panelBase(fg);
    darkGlass(fg, 4, PANEL_Y + 8, 330, H - PANEL_Y - 10);
    sonicPanel(fg, 338, PANEL_Y + 8, 136, H - PANEL_Y - 10, 'blue');
    this.fightLayer.add(fg);
    this.nameTabs.push(this.makeNameTab(this.fightLayer));
    // gouden balk achter de gekozen move
    this.fightSel = this.add.graphics();
    this.fightLayer.add(this.fightSel);
    this.moveInfo = this.add.text(346, PANEL_Y + 12, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 3 });
    this.fightLayer.add(this.moveInfo);

    // tik op het info-vak = move-info (zelfde als C)
    const infoHit = this.add.zone(338, PANEL_Y + 8, 136, H - PANEL_Y - 10).setOrigin(0).setInteractive({ useHandCursor: true });
    infoHit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.menu === 'fight') { this.tappedAt = p.downTime; this.toggleMoveInfo(); } });
    this.fightHint = liveText(this.add.text(346, PANEL_Y + 35, '', { fontFamily: FONT, fontSize: '8px', color: HUD.muted }), () => by('Hold C: info', `Hold ${controls.name('c')}: info`.slice(0, 15), 'Tap for info'));
    // terug: een pijltje helemaal rechtsonder in het kader (het raakvlak loopt door tot de hoek van het scherm)
    this.fightLayer.add([infoHit, this.fightHint, backArrow(this, 448, PANEL_Y + 29, () => controls.press('x'), [8, 8, 12, 8], true)]);

    // Move-info paneel boven het menu
    this.infoLayer = this.add.container(0, 0).setDepth(34).setVisible(false);
    // het vak groeit mee met de tekst (zie updateMoveInfo)
    this.infoBg = this.add.graphics();
    this.infoTitle = this.add.text(18, PANEL_Y - 66, '', { fontFamily: FONT, fontSize: '8px', color: '#f2c230' });
    this.infoBody = this.add.container(18, PANEL_Y - 50);
    this.infoLayer.add([this.infoBg, this.infoTitle, this.infoBody]);

    // Stats (C ingedrukt houden, of tik op je HP-box): twee grote kaarten, jij en de vijand (zie toggleStats)
    this.statsLayer = this.add.container(0, 0).setDepth(34).setVisible(false);
    this.cmdHints = this.keyHints(12, PANEL_Y + 31);
    this.cmdLayer.add(this.cmdHints);
    // naamtabje boven het tekstvak: wie er nu kiest (in een duo wisselt het per held)
    this.nameTabs.push(this.makeNameTab(this.cmdLayer));
    // (net onder de box: anders vangt dit vlak de muis weg van het notenkastje dat erin staat)
    const statsHit = markHud(this.add.zone(this.pBox.root.x, this.pBox.root.y, 178, 45).setOrigin(0).setDepth(19.9)).setInteractive({ useHandCursor: true });
    statsHit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.menu === 'command' && !this.duo) this.tapStats(p); });
    this.statsHit = statsHit;

    // Tas (Items)
    this.bagLayer = this.add.container(0, 0).setDepth(33).setVisible(false);
    // Sonic Advance-stijl: glanzend blauwe schuine platen over het gevecht heen, links je items als grote
    // tegels (lege plekken in je tas ook), rechts wat het gekozen item doet
    const dim = this.add.rectangle(0, 0, W, H, 0x05061a, 0.72).setOrigin(0).setInteractive();
    const bg = this.add.graphics();
    glass(bg, BAG_UI.dx, BAG_UI.dy, 196, 140, false, 12);
    glass(bg, 8, 236, 456, 24, false, 6);
    const title = glassTitle(this, 'ITEMS', 10);
    this.bagBig = this.add.container(BAG_UI.dx + 40, BAG_UI.dy + 38);
    this.bagName = text(this, BAG_UI.dx + 70, BAG_UI.dy + 33, '', KIT.textGold, 8, '#0a0a30', 3);
    this.bagInfo = this.add.text(BAG_UI.dx + 18, BAG_UI.dy + 70, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 4, wordWrap: { width: 176 } });
    this.bagUses = text(this, BAG_UI.dx + 14, BAG_UI.dy + 124, '', KIT.textCyan);
    this.boxBack = backArrow(this, 261, PANEL_Y + 30, () => controls.press('x'), [8, 8, 8, 8], true).setDepth(33).setVisible(false);
    this.bagHint = keyBar(this, 24, 240, BAG_KEYS, { up: 8, down: 14 });
    this.bagLayer.add([dim, bg, title.g, title.t, this.bagBig, this.bagName, this.bagInfo, this.bagUses, this.bagHint]);

    // cursor: een draaiend ringetje
    this.pointer = this.add.sprite(0, 0, 'ui', 'ring_0').setOrigin(0, 0).setScale(0.5).setDepth(35).play('ring_spin');
  }

  /** Team-knop in 1v1: grijs, niet knipperend (in een duo zet duoCommand hem weer aan). */
  private teamButtonOff() {
    const t = this.cmdItems[3];
    if (!t) return;
    this.tweens.killTweensOf(t);
    t.setAlpha(1).setText('Team').setColor('#4a5888').setData('col', '#4a5888');
    this.cmdIcons[3]?.setAlpha(0.4);
  }

  /** Met wie kun je in een solo-gevecht een team-move doen? */
  private teamMates() { return this.duo || this.tutorialMode || this.trapped() ? [] : this.freeMates().filter(f => teamMoveFor(this.player.def.id, f.def.id)); }
  private soloReady() { return this.teamGauge >= TEAM_GAUGE_MAX && this.teamMates().length > 0; }
  /** Team-knop in een solo-gevecht: grijs zonder teamgenoot, en goud (knipperend) als de meter vol is. */
  private teamButtonSolo() {
    this.teamButtonOff();
    const t = this.cmdItems[3];
    if (!t || !this.teamMates().length) return;
    const ready = this.soloReady(), col = ready ? '#ffd23a' : '#8a94e0';
    t.setColor(col).setData('col', col);
    this.cmdIcons[3]?.setAlpha(1);
    if (ready) this.tweens.add({ targets: t, alpha: 0.45, duration: 380, yoyo: true, repeat: -1 });
  }

  /** De commando-knoppen: glas, de gekozen goud en iets naar boven; de tekstkleur van buiten (Team klaar = goud) blijft. */
  private drawCmdButtons() {
    this.drawCommandRow();
  }

  /** Duo, cursor op Team: in het tekstvak wat de team move van deze twee doet, met wat elk van hen toevoegt in zijn eigen kleur. */
  private teamInfo() {
    const heroes = this.duo ? this.aliveHeroSlots() : [];
    const tm = this.cursor === 3 && heroes.length === 2 ? teamMoveFor(heroes[0].f.def.id, heroes[1].f.def.id) : undefined;
    const mates = this.cursor === 3 ? this.teamMates() : [];
    this.cmdHints.setVisible(!tm && !mates.length);
    if (mates.length) {
      // solo: de meter, en met wie je straks kunt
      this.teamInfoOn = true;
      this.msg.setText('');
      const full = this.soloReady(), put = (x: number, i: number, t: string, col: string) => { const o = text(this, x, this.msg.y - 1 + i * 12, t, col).setShadow(1, 1, '#0a0a30', 0); this.msgRich.add(o); return x + o.width + 8; };
      put(put(this.msg.x, 0, 'TEAM MOVE', KIT.textGold), 0, full ? 'READY!' : `${this.teamGauge}/${TEAM_GAUGE_MAX}`, full ? RICH.good : '#b8c0ff');
      put(this.msg.x, 1, full ? 'It takes your turn. With:' : 'Every attack adds 1. With:', KIT.text);
      let x = this.msg.x;
      for (const m of mates) x = put(x, 2, m.name.toUpperCase(), HERO_TEXT[m.def.id]);
      return;
    }
    if (!tm) {
      if (this.teamInfoOn) this.msg.setText(this.duo ? `What will ${(this.heroSlots[this.duoPicking]?.f ?? this.player).name} do?` : this.askText());
      this.teamInfoOn = false;
      return;
    }
    this.teamInfoOn = true;
    this.msg.setText('');
    const row = (i: number, bits: Array<[string, string]>) => {
      let x = this.msg.x;
      for (const [t, col] of bits) { const o = text(this, x, this.msg.y - 1 + i * 12, t, col).setShadow(1, 1, '#0a0a30', 0); this.msgRich.add(o); x += o.width + 8; }
    };
    const full = this.teamGauge >= TEAM_GAUGE_MAX;
    row(0, [[tm.name.toUpperCase(), KIT.textGold], full ? [tm.power ? `PWR ${tm.power}${tm.both ? ' BOTH' : ''}` : 'SUPPORT', RICH.good] : [`${this.teamGauge}/${TEAM_GAUGE_MAX}`, '#b8c0ff']]);
    if (tm.parts) tm.parts.forEach(([who, what], i) => row(i + 1, [[FIGHTERS[who].name.toUpperCase(), HERO_TEXT[who]], [what, KIT.text]]));
    else { const c = this.colorize(tm.desc), r = richMsg(this, this.msgRich, this.msg.x, this.msg.y + 11, c, 272, 11); r.show(r.total); }
  }

  private drawCommandRow() {
    const g = this.cmdButtons;
    g.clear();
    this.cmdItems.forEach((t, i) => {
      const sel = i === this.cursor;
      const { x, y } = CMD_BTN.at(i);
      glass(g, x, y, CMD_BTN.w, CMD_BTN.h, sel, 6);
      if (t.style.color !== KIT.textNavy) t.setData('col', t.style.color);
      outline(t.setColor(sel ? KIT.textNavy : (t.getData('col') as string) ?? '#ffffff'), '#0a0a30', sel ? 0 : 3);
      // Party: de 1-Up van wie er nu vecht. Wait (vast in een blok ijs): het klokje van de beurtenteller
      if (t.text === 'Wait') this.cmdIcons[i].setTexture('rankfx', 'clock').setScale(1);
      else this.cmdIcons[i].setTexture('ui', t.text === 'Party' && this.player ? `oneup_${this.player.def.id}` : CMD_ICONS[t.text] ?? CMD_ICONS.Run).setScale(0.6);
    });
  }

  /** Naambalkje (hoofdje, naam en type) linksboven het tekstvak; zit in een menu-laag, dus het verdwijnt met het menu. */
  private nameTabs: Array<{ head: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; type: Phaser.GameObjects.Image; arrow: Phaser.GameObjects.Graphics }> = [];
  /** naamtabjes en het menu waar ze bij horen (zichtbaar als dat menu zichtbaar is) */
  private tabFollow: Array<[Phaser.GameObjects.Container, Phaser.GameObjects.Container]> = [];
  private makeNameTab(layer: Phaser.GameObjects.Container) {
    const x = 4, y = PANEL_Y + 8;
    const tab = this.add.graphics();
    // hoog genoeg voor het hoofdje en het type van 16 px, en breed genoeg voor de langste naam (KNUCKLES) met het pijltje erachter
    glass(tab, x + 10, y - 20, 132, 18, false, 6);
    const head = this.add.image(x + 27, y - 11, 'ui', 'head_sonic');
    const name = this.add.text(x + 40, y - 16, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#0a0a30', strokeThickness: 3 });
    // eigen container naast het menu: het menu schuift in (slideIn), het naamtabje blijft gewoon staan
    const type = this.add.image(0, y - 11, 'type_speed'), arrow = this.add.graphics();
    const c = this.add.container(0, 0, [tab, head, name, type, arrow]).setDepth(layer.depth);
    this.tabFollow.push([c, layer]);
    return { head, name, type, arrow };
  }
  /** wie er nu aan de beurt is om te kiezen */
  private updateNameTabs() {
    const f = this.duo ? this.heroSlots[this.duoPicking]?.f ?? this.player : this.player;
    if (!f) return;
    for (const t of this.nameTabs) {
      t.head.setFrame(`head_${f.def.id}`);
      t.name.setText(f.name.toUpperCase());
      // links het hoofdje, rechts het type met (1 tegen 1) een pijltje ervoor: groen omhoog = voordeel, oranje omlaag = nadeel; de naam in het midden
      centerIn(t.name, 40, t.type.y - 8, 72, 17);
      const x = 133, y = t.type.y, eff = !this.duo && this.enemy && !this.enemy.fainted ? typeMultiplier(f.type, this.enemy.type) : 1;
      t.type.setTexture(`type_${f.type}`).setX(x);
      t.arrow.clear();
      if (eff !== 1) {
        const up = eff > 1, tri = (p: number) => up ? t.arrow.fillTriangle(x - 20 - p, y + 3 + p, x - 12 + p, y + 3 + p, x - 16, y - 4 - p) : t.arrow.fillTriangle(x - 20 - p, y - 3 - p, x - 12 + p, y - 3 - p, x - 16, y + 4 + p);
        t.arrow.fillStyle(HUD.outline); tri(1);
        t.arrow.fillStyle(up ? 0x3cd85a : 0xff8a2a); tri(0);
      }
    }
  }

  /** pijltje terug rechtsonder in het tekstvak (zie update) */
  private boxBack?: Phaser.GameObjects.Container;
  /** "C stats  I info  V enemy  B zone" als kleine toetsjes; ook om op te klikken of te tikken (bij aanraken staat het woord zelf op het toetsje). */
  /** de toetsjes opnieuw tekenen (tussen twee vuisten is B omdraaien in plaats van ZONE) */
  private drawHints?: () => void;
  private keyHints(x: number, y: number) {
    const c = this.add.container(0, 0);
    const draw = this.drawHints = () => {
      if (!c.scene) return;
      c.removeAll(true);
      const g = this.add.graphics();
      c.add(g);
      let cx = x;
      const rows: Array<[string, string, (p: Phaser.Input.Pointer) => void]> = [
        ['c', 'stats', p => this.tapStats(p)], ['i', 'info', () => this.openTeam()],
        ['v', 'enemy', () => this.toggleEnemy()], ['b', this.fistsUp().length > 1 ? 'turn' : 'zone', () => this.turnKey()],
      ];
      for (const [k, label, act] of rows) {
        const touch = controls.look === 'touch', key = touch ? label : controls.name(k), cap = key.length * 8 + 3, w = touch ? cap : cap + 4 + label.length * 8;
        if (k === 'v') {
          // gloed achter de V-toets: ademt in een duo (zie update)
          const glow = this.add.graphics();
          glow.fillStyle(0xffd23a, 0.2).fillRoundedRect(cx - 3, y - 4, w + 5, 17, 3);
          glow.lineStyle(1, 0xffd23a, 1).strokeRoundedRect(cx - 3, y - 4, w + 5, 17, 3);
          c.add(glow);
          this.tweens.add({ targets: glow, alpha: 0.2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          this.enemyHint = { label: undefined as unknown as Phaser.GameObjects.Text, glow, rest: touch ? '#ffffff' : '#8a94e0' };
        }
        g.fillStyle(KIT.navy).fillRect(cx, y - 1, cap, 11);
        g.fillGradientStyle(KIT.glassTop, KIT.glassTop, KIT.glassBottom, KIT.glassBottom, 1).fillRect(cx + 1, y, cap - 2, 9);
        g.fillStyle(0xffffff, 0.4).fillRect(cx + 1, y, cap - 2, 1);
        const cap1 = this.add.text(cx + 2, y + 1, key, { fontFamily: FONT, fontSize: '8px', color: '#ffffff' });
        c.add(cap1);
        const lab = touch ? cap1 : this.add.text(cx + cap + 4, y + 1, label, { fontFamily: FONT, fontSize: '8px', color: '#8a94e0' });
        // (de raakvlakken sluiten op elkaar aan en lopen door tot de rand van het scherm)
        const hit = this.add.zone(cx - 6, y - 7, w + 13, H - y + 7).setOrigin(0).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.menu !== 'command') return; this.tappedAt = p.downTime; act(p); });
        c.add([lab, hit]);
        if (k === 'v' && this.enemyHint) this.enemyHint.label = lab;
        cx += w + 14;
      }
    };
    draw();
    c.once(Phaser.GameObjects.Events.DESTROY, controls.onChange(draw));
    return c;
  }

  /** Blauwe onderbalk met de goud geblokte rand erboven. */
  private panelBase(g: Phaser.GameObjects.Graphics) {
    g.fillGradientStyle(HUD.blueTop, HUD.blueTop, HUD.blueBottom, HUD.blueBottom, 1).fillRect(0, PANEL_Y, W, H - PANEL_Y);
    checkerBand(g, 0, PANEL_Y, W, 2, 3);
    g.fillStyle(HUD.outline).fillRect(0, PANEL_Y + 6, W, 1);
  }

  /** Tas (Items): elk item als grote glanzende tegel (met het aantal), daarna lege tegels voor de vrije plekken. */
  private bagSlots: Phaser.GameObjects.Container[] = [];
  private bagBig!: Phaser.GameObjects.Container;
  private bagName!: Phaser.GameObjects.Text;
  private bagUses!: Phaser.GameObjects.Text;
  private buildBagItems() {
    this.bagItems.forEach(t => t.destroy());
    this.bagSlots.forEach(t => t.destroy());
    this.bagItems = [];
    this.bagSlots = [];
    this.bagIds = Object.keys(ITEMS).filter(id => (this.bag[id] ?? 0) > 0);
    const free = Math.max(0, this.bagSize() - bagCount(this.bag));
    const tile = (i: number) => this.add.container(16 + (i % 2) * 122 - Math.floor(i / 2) * 6, 56 + Math.floor(i / 2) * 88);
    this.bagIds.forEach((id, i) => {
      const c = tile(i);
      const g = this.add.graphics().setName('bg');
      const icon = this.shopIcon(id, false)[0] as Phaser.GameObjects.Image;
      icon.setPosition(BAG_UI.tw / 2 + 6, 30).setScale(2);
      const name = text(this, BAG_UI.tw / 2 + 4, 56, ITEMS[id].name, KIT.text, 8, '#0a0a30', 3).setOrigin(0.5, 0).setName('name');
      // aantal alleen als je er meer dan één van hebt
      const count = text(this, BAG_UI.tw - 2, 8, this.bag[id] > 1 ? `x${this.bag[id]}` : '', KIT.text, 8, '#0a0a30', 3).setOrigin(1, 0);
      const hit = this.add.zone(0, 0, BAG_UI.tw + 10, BAG_UI.th).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'bag' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshCursor(); } });
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.menu !== 'bag') return;
        const was = this.cursor === i;
        this.cursor = i;
        if (onlyPicks(p, was)) { audio.sfx('cursormove'); this.refreshCursor(); } else this.confirm();
      });
      c.add([g, icon, name, count, hit]);
      this.bagItems.push(c);
      this.bagLayer.add(c);
    });
    for (let k = 0; k < free; k++) {
      const c = tile(this.bagIds.length + k);
      const g = this.add.graphics();
      slant(g, -2, -2, BAG_UI.tw + 4, BAG_UI.th + 4, 10, KIT.navy, KIT.navy, 0.8);
      slant(g, 0, 0, BAG_UI.tw, BAG_UI.th, 10, 0x1a2470, 0x0a0e38, 0.8);
      c.add([g, text(this, BAG_UI.tw / 2 + 4, BAG_UI.th / 2 - 4, 'EMPTY', '#5a6aa8').setOrigin(0.5, 0)]);
      this.bagSlots.push(c);
      this.bagLayer.add(c);
    }
  }

  /** gekozen tegel goud, de rest blauw; rechts groot wat het item doet */
  private refreshBag() {
    this.bagItems.forEach((c, i) => {
      const sel = i === this.cursor;
      const g = c.getByName('bg') as Phaser.GameObjects.Graphics;
      g.clear();
      glass(g, 0, 0, BAG_UI.tw, BAG_UI.th, sel);
      (c.getByName('name') as Phaser.GameObjects.Text).setColor(sel ? KIT.textNavy : KIT.text).setStroke(sel ? '#fff4b0' : '#0a0a30', sel ? 0 : 3);
      this.glideY(c, 56 + Math.floor(i / 2) * 88 - (sel ? 3 : 0));
    });
    this.bagBig.removeAll(true);
    const used = this.itemsUsed >= this.itemsPerFight();
    this.setBagRich(this.bagUses, this.tossMode ? 'Pick one to toss.' : used ? '{b}Used up this fight.{/}' : `Left this fight: {n}${this.itemsPerFight() - this.itemsUsed}/${this.itemsPerFight()}{/}`, KIT.textCyan);
    if (!this.bagIds.length) { this.bagName.setText('EMPTY BAG'); this.setBagRich(this.bagInfo, 'Your bag is empty. Visit the {s}shop{/} after a wave!'); return; }
    const id = this.bagIds[this.cursor];
    const it = ITEMS[id];
    const big = this.shopIcon(id, false)[0] as Phaser.GameObjects.Image;
    big.setScale(big.scale * 3);
    this.bagBig.add(big);
    this.bagName.setText(it.name.toUpperCase());
    this.setBagRich(this.bagInfo, this.colorize(it.desc));
  }

  /** Tekst in het Items-scherm in de gewone kleuren: de oude tekst blijft (voor de plek), de kleur staat erover. */
  private bagRich = new Map<Phaser.GameObjects.Text, Phaser.GameObjects.Container>();
  private setBagRich(t: Phaser.GameObjects.Text, src: string, base = '#ffffff') {
    t.setText(plain(src)).setAlpha(0);
    let c = this.bagRich.get(t);
    if (!c || !c.active) { c = this.add.container(0, 0); this.bagRich.set(t, c); t.parentContainer?.add(c); }
    c.removeAll(true);
    richText(this, t.x, t.y, src, Math.floor(((t.style.wordWrapWidth as number) || 220) / 8), 12, base, c);
  }

  /** Stats open of dicht met een klik of tik (blijven staan tot je ergens anders tikt). */
  private tapStats(p: Phaser.Input.Pointer, who?: Fighter) { this.tappedAt = p.downTime; this.toggleStats(undefined, who); }
  /** C in het hoofdmenu: je stats en stat changes. */
  private statsHit?: Phaser.GameObjects.Zone;
  /** wiens stats er nu open staan (in een duo kun je op elke box klikken) */
  private statsWho?: Fighter;
  private toggleStats(force?: boolean, who?: Fighter) {
    const p = who ?? this.player;
    // op een andere box klikken terwijl de stats open zijn: meteen die van hem
    const show = force ?? (!this.statsLayer.visible || (this.statsWho !== p));
    const wasOpen = this.statsLayer.visible;
    this.statsLayer.setVisible(show && (this.menu === 'command' || this.menu === 'fight'));
    if (!this.statsLayer.visible) { this.statsWho = undefined; return; }
    // (een klik op je HP-box terwijl INFO open staat: nooit twee panelen over elkaar)
    this.enemyPanel.close();
    this.statsWho = p;
    this.buildStatCards(p);
    if (!wasOpen) { this.statsLayer.setAlpha(0); this.tweens.add({ targets: this.statsLayer, alpha: 1, duration: 120 }); }
  }

  /** Extra crit-kans in hele procenten: die krijgt een eigen rij op de statkaart, alleen als hij er iets bij heeft (Duncan, 22 dec 2026). */
  private critPct(f: Fighter) { return Math.round(extraCrit(f) * 100); }
  /** De twee statkaarten (Heroes bold): naam, type, ATK DEF ACC / SPD EVA DMG / CRIT, en passive of mechanics. */
  private buildStatCards(p: Fighter) {
    this.statsLayer.removeAll(true);
    const e = this.enemy;
    const card = (x: number, y: number, f: Fighter, foe: boolean, cw = 240) => {
      // onderaan: de mechanics van de vijand (gekleurd, elk op een eigen regel) of je passive
      const extra = foe ? this.mechEntries(f).map(m => [m.name, m.color]) : f.def.passive ? [[`Passive: ${f.def.passive.name}`, '#d8def8']] : [];
      const crit = foe ? 0 : this.critPct(f), low = crit ? 13 : 0;
      const g = this.add.graphics();
      bold(g, x, y, cw, 50 + low + extra.length * 11 + (extra.length ? 4 : 0), foe ? 0xa83a3a : KIT.blue, foe ? 0x4a1018 : KIT.blueDark, 8);
      this.statsLayer.add(g);
      const nameLv = text(this, x + 14, y + 6, `${shortName(f)}  Lv.${f.level}`, KIT.textGold, 8, '#000000', 3);
      this.statsLayer.add(nameLv);
      // jouw team: de level cap van deze zone erachter (rood als je erop zit)
      if (!foe && !this.tutorialMode) {
        const cap = this.levelCap();
        this.statsLayer.add(text(this, nameLv.x + nameLv.width - 3, y + 6, `/${cap}`, f.level >= cap ? '#ff7a6a' : '#9aa6d8', 8, '#000000', 3));
      }
      const ty = text(this, x + cw - 10, y + 6, f.type.toUpperCase(), KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      // (lange naam: dan alleen het type-icoontje, anders staat het over het level heen)
      const full = nameLv.x + nameLv.width + (foe ? 0 : 24) < ty.x - ty.width - 18;
      ty.setVisible(full);
      this.statsLayer.add([ty, this.add.image(full ? ty.x - ty.width - 9 : ty.x - 6, y + 10, `type_${f.type}`)]);
      // stages zoals in PokeRogue (groen omhoog, rood omlaag, - is niks); EVA = kans om te ontwijken
      const other = foe ? p : e;
      const eva = other ? Math.round((dodgeChance(f, other) + (foe ? 0 : this.setDodge(f, other))) * 100) : 0;
      const rows: Array<[string, string, string]> = (['atk', 'def', 'acc', 'spd'] as StageKey[]).map(k => {
        const v = f.stage(k);
        return [k.toUpperCase(), v > 0 ? `+${v}` : v < 0 ? `${v}` : '-', v > 0 ? '#7cf07c' : v < 0 ? '#ff6a5a' : '#c0c8e8'];
      });
      rows.push(['EVA', eva ? `${eva}%` : '-', eva ? '#6ad8ff' : '#c0c8e8']);
      // DMG (alleen je team): wat al je relics samen aan schade geven
      if (!foe) { const dm = Math.round((this.relicDmgBonus(f) - 1) * 100); rows.push(['DMG', dm ? `${dm > 0 ? '+' : ''}${dm}%` : '-', dm > 0 ? '#ffd23a' : dm < 0 ? '#ff6a5a' : '#c0c8e8']); }
      if (crit) rows.push(['CRIT', `+${crit}%`, '#ffd23a']);
      rows.forEach(([k, v, col], i) => {
        const cx = x + 16 + (i % 3) * Math.round((cw - 30) / 3), cy = y + 22 + Math.floor(i / 3) * 13;
        this.statsLayer.add([text(this, cx, cy, k, KIT.text, 8, '#000000', 3), text(this, cx + (k.length > 3 ? 36 : 30), cy, v, col, 8, '#000000', 3)]);
      });
      extra.forEach(([t, col], i) => this.statsLayer.add(text(this, x + 14 - i, y + 50 + low + i * 11, t, col, 8, '#000000', 3)));
    };
    // duo: een overzicht van iedereen in het veld (vijanden links, je duo rechts)
    if (this.duo || this.fisted) {
      let fy = 22;
      for (const sl of this.foeSlots.filter(s => !s.gone && !s.f.fainted)) { card(8, fy, sl.f, true, 222); fy += 54 + this.mechEntries(sl.f).length * 11 + 8; }
      let hy = 62;
      for (const sl of this.heroSlots.filter(s => !s.gone && !s.f.fainted)) { card(W - 236, hy, sl.f, false, 222); hy += 54 + (sl.f.def.passive ? 11 : 0) + (this.critPct(sl.f) ? 13 : 0) + 8; }
      if (this.fisted) card(W - 236, this.critPct(p) ? 105 : 118, p, false, 222);
      return;
    }
    if (e && !e.fainted) card(14, 30, e, true);
    // (met de CRIT-rij erbij een rij hoger, anders valt hij over je HP-balk)
    card(W - 260, this.critPct(p) ? 105 : 118, p, false);
  }
  /** I in het hoofdmenu: de kit van je team (passive, moves, ultimate). Pijltjes wisselen van teamgenoot. */
  private openTeam() {
    this.toggleStats(false);
    audio.sfx('confirm');
    this.scene.pause();
    this.scene.launch('Team', { from: this.scene.key, party: this.party, index: this.party.indexOf(this.player) });
  }

  /** C in het Fight-menu: uitleg over de move waar je op staat. */
  private toggleMoveInfo(force?: boolean) {
    const show = force ?? !this.infoLayer.visible;
    const wasOpen = this.infoLayer.visible;
    this.infoLayer.setVisible(show && this.menu === 'fight');
    if (this.infoLayer.visible) this.updateMoveInfo();
    // de moves vloeien over in de uitleg (en terug), de statkaarten komen erbij
    if (this.infoLayer.visible !== wasOpen) {
      this.tweens.killTweensOf(this.infoLayer);
      if (this.infoLayer.visible) { this.infoLayer.setAlpha(0); this.tweens.add({ targets: this.infoLayer, alpha: 1, duration: 140 }); }
      this.fightItems.forEach(t => this.tweens.add({ targets: t, alpha: this.infoLayer.visible ? 0 : 1, duration: 140 }));
      this.fightGlows.forEach(t => this.tweens.add({ targets: t, alpha: this.infoLayer.visible ? 0 : 1, duration: 140 }));
      this.moveTypes.forEach(t => this.tweens.add({ targets: t, alpha: this.infoLayer.visible ? 0 : 1, duration: 140 }));
      this.fightSel.setAlpha(this.infoLayer.visible ? 0 : 1);
      this.pointer.setAlpha(this.infoLayer.visible ? 0 : 1);
    }
    this.toggleStats(this.infoLayer.visible);
  }

  /** Rechts in het Fight-paneel: PWR/ACC/BOOST in de stat-kleur, de getallen goud (rood als je hem niet kunt betalen). */
  private moveInfoRich?: Phaser.GameObjects.Container;
  private fightHint?: Phaser.GameObjects.Text;
  private setMoveInfo(text: string, usable = true, extra = '', extraCol: string = RICH.good) {
    // (een gepoetste move: die regel komt op de plek van de toets-hint)
    this.fightHint?.setVisible(!extra);
    this.moveInfo.setText(text).setVisible(false);
    if (!this.moveInfoRich || !this.moveInfoRich.active) { this.moveInfoRich = this.add.container(0, 0); this.fightLayer.add(this.moveInfoRich); }
    this.moveInfoRich.removeAll(true);
    text.split('\n').forEach((l, i) => {
      const forced = usable ? undefined : l.split(' ').map(() => '#ff7a6a');
      richLine(this, this.moveInfo.x, this.moveInfo.y + i * 11, l, '#ffffff', this.moveInfoRich, forced);
    });
    // Move Polish / Chaos Fusion: een groene derde regel (die power zit al in het getal erboven)
    if (extra) richLine(this, this.moveInfo.x, this.moveInfo.y + text.split('\n').length * 11, extra, extraCol, this.moveInfoRich, extra.split(' ').map(() => extraCol));
  }

  private updateMoveInfo() {
    const m = MOVES[this.player.moves[this.cursor]];
    if (!m) return;
    this.infoTitle.setText(m.name);
    const p = this.player;
    const cost = `   ${costLabel(p, m, 'Boost')}`.replace(/^ +$/, '');
    const stats = m.teamHeal ? `Heals the team ${Math.round(m.teamHeal * 100)}% HP${cost}`
      : m.heal ? `Heals ${Math.round(m.heal * 100)}% HP${cost}`
      : m.boostRange ? `Powers up${cost}`
      : m.power === 0 ? `Status move   Never misses${cost}`
      : `Power ${movePower(m, this.player, this.enemy)}   Acc ${m.accuracy}%${m.priority > 0 ? '   First' : ''}${cost}`;
    // getallen goud, stats cyaan, wat de move doet groen, nadelen oranje
    void stats;
    // de uitleg komt op de plek van de moves (power, acc en Boost staan rechts al)
    this.infoBody.removeAll(true);
    this.infoTitle.setText('');
    this.infoBg.clear();
    darkGlass(this.infoBg, 4, PANEL_Y + 8, 330, H - PANEL_Y - 10);
    richText(this, 0, 0, m.info ?? m.desc, 38, 11, '#ffffff', this.infoBody);
    this.infoBody.setPosition(16, PANEL_Y + 13);
  }

  private fightHits: Phaser.GameObjects.Zone[] = [];
  private buildFightItems() {
    this.fightItems.forEach(t => t.destroy());
    this.fightItems = [];
    this.fightHits.forEach(t => t.destroy());
    this.fightHits = [];
    this.fightGlows.forEach(g => g.destroy());
    this.fightGlows = [];
    const ids = [...this.player.moves];
    while (ids.length < 4) ids.push('');
    // hoe breed een move is, met zijn pijltje erbij; kolom 2 schuift op als er links een lange naam staat (Light Speed Combo)
    // (Silver, C2 van Duncan: elke move een balk in zijn typekleur, de naam erin; de type-pijl moet dan ook in de balk passen)
    const typed = this.typedMenu(), shift = typed ? 4 : 0;
    const wide = (i: number) => { const m = MOVES[ids[i]]; return (m ? m.name.length * 8 + 14 + (typed ? 16 : 0) : 8) + shift; };
    const col2 = Math.max(170, Math.min(24 + Math.max(wide(0), wide(2)) + 16, 326 - Math.max(wide(1), wide(3))));
    ids.forEach((id, i) => {
      // te weinig Boost = grijs; de ultimate is goud
      const m = id ? MOVES[id] : undefined;
      // gratis (Shadow na een KO) = groen
      const color = !m || !this.player.canUse(m) ? '#6a74a8' : this.player.isFree(m) ? '#6aff8a' : m.anim === 'ultimate' ? '#ffb030' : '#ffffff';
      const t = this.add.text((i % 2 ? col2 : 24) + shift, PANEL_Y + 15 + Math.floor(i / 2) * 15, m ? m.name : '-',
        { fontFamily: FONT, fontSize: '8px', color }).setData('col', color).setData('wide', wide(i) - shift);
      outline(t, '#0a0a30', 3);
      if (id) {
        // het hele vakje rond de naam doet mee, niet alleen de letters
        const right = i % 2, low = i > 1, split = col2 - 10;
        const hit = this.add.zone(right ? split : 2, low ? PANEL_Y + 27 : PANEL_Y + 5, right ? 336 - split : split - 2, low ? H - PANEL_Y - 27 : 22).setOrigin(0).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => { if (this.menu === 'fight' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshCursor(); } });
        hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
          // (met de uitleg open sluit een tik die alleen, zie tapAway)
          if (this.menu !== 'fight' || this.infoLayer.visible) return;
          const was = this.cursor === i;
          this.cursor = i;
          if (onlyPicks(p, was)) { audio.sfx('cursormove'); this.refreshCursor(); } else this.confirm();
        });
        this.fightHits.push(hit);
        this.fightLayer.add(hit);
      }
      this.fightItems.push(t);
      this.fightLayer.add(t);
    });
    this.refreshFightArrows();
  }

  /** Tegen wie de type-pijltjes naast je moves gelden: in een duo het doelwit dat je (nu) kiest, anders de vijand. */
  private arrowTarget(): Fighter {
    if (!this.duo) return this.enemy;
    const sl = this.foeSlots[this.targetIdx];
    if (sl && !sl.gone && !sl.f.fainted) return sl.f;
    return this.foeSlots.find(x => !x.gone && !x.f.fainted)?.f ?? this.enemy;
  }

  /** Silver: zijn moves hebben elk een eigen type (zie moveTypeIcon); dan staat elke move in een balk in die typekleur. */
  private typedMenu() { return this.player.moves.some(id => id && moveTypeIcon(this.player, MOVES[id])); }
  /**
   * C2 (Duncan, 19 dec 2026): bij Silver staat elke move in een schuine balk in de kleur van zijn type (snelheid blauw,
   * vliegen oranje, kracht rood, CHAOS paars), zonder icoontje. De gekozen balk is fel met een gouden rand, de rest
   * gedimd; de namen blijven wit en het ringetje is weg. De type-pijl staat in de balk achter de naam (refreshFightArrows).
   * Later die dag (Duncan: "de gouden balk zie je niet echt goed"): de gouden rand is rondom fel (een verloop naar donker
   * goud viel onderin weg), met een donkere rand eromheen; de gekozen balk wordt lichter en de rest donkerder.
   */
  private drawMoveTypes() {
    this.moveTypes.forEach(o => o.destroy());
    this.moveTypes = [];
    if (!this.typedMenu()) return;
    // (de linkerbalken stoppen net voor waar de rechterkolom begint)
    const right = this.fightItems.filter((t, i) => i % 2 === 1 && MOVES[this.player.moves[i]]).map(t => t.x - 21);
    const split = Math.min(...right, 324), at = this.fightLayer.getIndex(this.fightSel) + 1;
    const bars: Phaser.GameObjects.Graphics[] = [];
    this.player.moves.forEach((id, i) => {
      const m = id ? MOVES[id] : undefined, t = this.fightItems[i];
      if (!m || !t) return;
      const own = moveTypeIcon(this.player, m) ?? this.player.type, [top, bottom] = TYPE_BAR[own] ?? TYPE_BAR.chaos;
      const on = i === this.cursor, dim = !this.player.canUse(m), x = t.x - 21, y = t.y - 3, w = (i % 2 ? 324 : split - 8) - x, g = this.add.graphics();
      const lit = (c: number) => Phaser.Display.Color.ValueToColor(c).lighten(14).color;
      if (on) {
        // (een donkere rand, dan fel goud rondom, dan de typekleur iets lichter met een glansrandje)
        slant(g, x - 3, y - 3, w + 6, 19, 5, KIT.ink);
        // (een gouden FLY-balk krijgt een witte rand, zoals een gouden knop: anders zie je de gouden niet)
        if (own === 'fly') slant(g, x - 2, y - 2, w + 4, 17, 5, 0xffffff, 0xd8e0ff);
        else slant(g, x - 2, y - 2, w + 4, 17, 5, 0xfff07a, 0xffc020);
        slant(g, x, y, w, 13, 5, lit(top), lit(bottom));
        g.fillStyle(0xffffff, 0.6).fillRect(x + 6, y + 1, w - 4, 1);
      } else {
        slant(g, x - 2, y - 2, w + 4, 17, 5, KIT.navy);
        slant(g, x, y, w, 13, 5, top, bottom, dim ? 0.25 : 0.45);
        g.fillStyle(0xffffff, 0.15).fillRect(x + 6, y + 1, w - 4, 1);
      }
      // (de gekozen balk als laatste: de rijen liggen 2 px uit elkaar, anders valt zijn gouden rand onder de buren weg)
      if (on) bars.push(g); else bars.unshift(g);
      this.moveTypes.push(g);
    });
    this.fightLayer.addAt(bars, at);
    if (this.infoLayer.visible) this.moveTypes.forEach(o => o.setAlpha(0));
  }
  private moveTypes: Array<Phaser.GameObjects.Graphics | Phaser.GameObjects.Image> = [];
  private refreshFightArrows() {
    this.fightGlows.forEach(g => g.destroy());
    this.fightGlows = [];
    const foe = this.arrowTarget();
    this.player.moves.forEach((id, i) => {
      const m = id ? MOVES[id] : undefined;
      const t = this.fightItems[i];
      // (It's No Use!: de klap terug heeft een type, de move zelf doet geen schade)
      if (!m || !t || m.heal || (m.power <= 0 && m.guardKind !== 'catch') || !this.player.canUse(m)) return;
      const eff = typeMultiplier(moveType(this.player, m), foe.type);
      if (eff === 1) return;
      // een pixel-pijl met een steel (BootScene), midden op de letters
      const arrow = this.add.image(Math.round(t.x + t.width + 2), Math.round(t.y - 1), eff > 1 ? 'arrow_up' : 'arrow_down').setOrigin(0, 0);
      this.fightGlows.push(arrow);
      this.fightLayer.add(arrow);
    });
  }

  // ---------------------------------------------------------------- input
  /** Tot wanneer Z / spatie / Enter / X nog niks doen: een scherm dat net opent kun je niet per ongeluk doorklikken. */
  private confirmLock = 0;
  private screenSig = '';
  /** Elke frame: opent er een nieuw keuzescherm (menu, rewards, relic-keuze, Tails-tip), dan even een korte pauze voor bevestigen. */
  private watchScreen() {
    const sig = `${this.menu}|${this.tipBox ? 1 : 0}|${this.relicPick ? 1 : 0}`;
    if (sig === this.screenSig) return;
    this.screenSig = sig;
    if ((window as unknown as { __noInputLock?: boolean }).__noInputLock) return; // e2e-tests drukken direct
    const ms = this.holdChoice() ? 0 : this.guardedScreen() ? 650 : this.tipBox ? 350 : this.menu === 'busy' ? 0 : 200;
    if (ms) this.confirmLock = this.time.now + ms;
  }
  /** Keuzeschermen waar je niet per ongeluk iets mag kiezen: relics en vragen (rewards niet, net als in PokeRogue). */
  private guardedScreen() { return !this.holdChoice() && !this.relicPick?.info && (!!this.relicPick || this.menu === 'relic' || this.menu === 'choice'); }
  /** een keuze met een "hold"-regel (Yes bij wisselen): No kan meteen, Yes pas als hij niet meer donker is */
  private holdChoice() { return this.menu === 'choice' && this.choiceRows?.some(r => r.hold); }
  /** vanaf wanneer (echte tijd) de hold-regels van de huidige keuze te kiezen zijn */
  private choiceReadyAt = 0;
  /** "Yes" is te kiezen: de pauze is voorbij en je drukte niet net nog (wie blijft spammen, houdt hem donker) */
  private holdReady(pressing = false) {
    // (tijdens de druk zelf kijken we naar de druk daarvoor)
    const now = performance.now(), last = pressing ? this.prevConfirmPress : this.lastConfirmPress;
    return now >= this.choiceReadyAt && now - last >= 300;
  }
  private prevConfirmPress = 0;
  /** elke frame: "Yes" donker zolang hij niet te kiezen is */
  private updateHoldRows() { if (this.holdChoice()) this.partyUi?.refresh(); }
  /** wanneer (echte tijd) er voor het laatst op bevestigen/terug gedrukt werd: wie blijft spammen, kiest op een keuzescherm niks */
  private lastConfirmPress = 0;

  private bindInput() {
    const kb = this.input.keyboard!;
    kb.removeAllListeners();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => this.tapAway(p, over));
    kb.on('keyup', (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'c') return;
      if (this.relicPick?.keyUp) { this.relicPick.keyUp('c'); return; }
      if (this.menu === 'fight' && this.infoLayer.visible) this.toggleMoveInfo(false);
      else if (this.statsLayer.visible) this.toggleStats(false);
    });
    kb.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (this.resultsOpen) return;
      // type-overzicht open: elke bevestig/terug-toets (of T) sluit het, verder niks
      if (this.typeChart) {
        if (!e.repeat && ['z', 'enter', ' ', 'x', 'escape', 'backspace', 't'].includes(k)) this.toggleTypeChart(false);
        return;
      }
      // (in de testmodus is T al het sneltoetsen-lijstje; daar alleen het knopje)
      if (k === 't' && !TEST_MODE && !e.repeat && !this.talkBox && !this.tut?.talking) { this.toggleTypeChart(true); return; }
      // bevestigen / terug: ingedrukt houden herhaalt niet (eerst loslaten), en vlak na het openen van een scherm telt het nog niet
      if (['z', 'enter', ' ', 'x', 'escape', 'backspace'].includes(k)) {
        if (e.repeat) return;
        this.watchScreen();
        const now = performance.now(), since = now - this.lastConfirmPress;
        this.prevConfirmPress = this.lastConfirmPress;
        this.lastConfirmPress = now;
        if (this.time.now < this.confirmLock && !this.talkBox && !this.cardSkip) return;
        // keuzeschermen: alleen een rustige druk telt (minstens 300 ms na de vorige); blijf je spammen, dan gebeurt er niks
        const noLock = (window as unknown as { __noInputLock?: boolean }).__noInputLock;
        if (this.guardedScreen() && !this.talkBox && !this.cardSkip && !this.tipBox && since < 300 && !noLock) return;
      }
      // tip van Tails open: Z / X sluit hem, verder niks
      if (this.talkBox) {
        if (['z', 'enter', ' '].includes(k)) this.talkBox.next();
        else if (['x', 'escape', 'backspace'].includes(k)) this.talkBox.skip();
        return;
      }
      if (this.tipBox) {
        if (['z', 'enter', ' ', 'x', 'escape', 'backspace'].includes(k)) this.tipBox.close();
        return;
      }
      // een kaartje (LEVEL UP!, NEW RELIC!, ...) staat in beeld: Z / spatie / Enter slaat hem over
      if (this.cardSkip && ['z', 'enter', ' '].includes(k)) { this.cardSkip(); return; }
      // tutorial: als Tails praat, gaat Z verder (M opent het pauzemenu, verder niks)
      if (this.tut?.talking) {
        if (['z', 'enter', ' '].includes(k)) this.tut.next();
        else if (k === 'm' || k === 'escape') this.openPause();
        return;
      }
      if (this.testMenu) { this.testMenu.key(k); return; }
      if (this.relicPick) { this.relicPick.key(k); return; }
      if (TEST_MODE && this.testKey(k)) return;
      if (this.menu === 'choice') {
        if (['arrowup', 'w', 'arrowleft', 'a'].includes(k)) this.moveChoice(-1);
        else if (['arrowdown', 's', 'arrowright', 'd'].includes(k)) this.moveChoice(1);
        else if (['z', 'enter', ' '].includes(k)) this.pickChoice(this.cursor);
        else if (['x', 'escape', 'backspace'].includes(k) && this.choiceCancel) this.endChoice(-1);
        return;
      }
      // ZONE-paneel open: B, X of Z sluit het (andere schermen openen mag, dan gaat het eerst dicht)
      if (this.zonePanel.open) {
        if (['b', 'z', 'enter', ' ', 'x', 'escape', 'backspace'].includes(k)) { if (!e.repeat) this.toggleZone(false); return; }
        if (['c', 'i', 'm', 'h', 'v'].includes(k)) this.zonePanel.close();
        else return;
      }
      // ENEMY-paneel open: pijltjes kiezen een vijand, Z = meer uitleg, X = terug; andere schermen sluiten het eerst
      if (this.enemyPanel.open) {
        if (this.enemyPanel.key(k)) {
          audio.sfx(['z', 'enter', ' '].includes(k) ? 'confirm' : ['x', 'escape', 'backspace'].includes(k) ? 'back' : 'cursormove');
          return;
        }
        if (['c', 'i', 'm', 'h', 'b'].includes(k)) this.toggleEnemy(false);
      }
      if (['arrowleft', 'a'].includes(k)) this.moveCursor(-1, 0);
      else if (['arrowright', 'd'].includes(k)) this.moveCursor(1, 0);
      else if (['arrowup', 'w'].includes(k)) this.moveCursor(0, -1);
      else if (['arrowdown', 's'].includes(k)) this.moveCursor(0, 1);
      else if (['z', 'enter', ' '].includes(k)) this.confirm();
      // Esc: het pauzemenu, tenzij er nog iets open staat om eerst te sluiten (stats, veld, een submenu)
      else if (k === 'escape' && ((this.menu === 'command' && !this.statsLayer.visible && !this.enemyPanel.open) || this.menu === 'reward')) this.openPause();
      else if (['x', 'escape', 'backspace'].includes(k)) this.back();
      // C ingedrukt houden: statkaarten (en in Fight de uitleg van de move); loslaten = weg
      else if (k === 'c' && this.menu === 'fight') { if (!e.repeat) this.toggleMoveInfo(true); }
      else if (k === 'c' && this.menu === 'command') { if (!e.repeat) this.toggleStats(true); }
      else if (k === 'c' && this.menu === 'reward') this.openTossBag();
      else if (k === 'c' && this.menu === 'bag') void this.tossItem();
      else if (k === 'i' && (this.menu === 'command' || this.menu === 'reward')) this.openTeam();
      else if (k === 'v' && (this.menu === 'command' || this.menu === 'fight')) this.toggleEnemy();
      else if (k === 'b' && (this.menu === 'command' || this.menu === 'fight')) { if (!e.repeat) this.turnKey(); }
      else if (k === 'j') this.openRelicList();
      else if (k === 'k') this.openBuffList();
      else if (k === 'l') this.openLog();
      else if (k === 'p') this.openScore();
      else if (k === 'h') this.openHelp();
      else if (k === 'm') this.openPause();
    });
  }

  private moveCursor(dx: number, dy: number) {
    const before = `${this.cursor}/${this.rewardRow}`;
    this.moveCursorInner(dx, dy);
    if (`${this.cursor}/${this.rewardRow}` !== before) audio.sfx('cursormove');
  }

  private moveCursorInner(dx: number, dy: number) {
    if (this.menu === 'target') {
      const alive = this.foeSlots.map((sl, i) => (sl.gone ? -1 : i)).filter(i => i >= 0);
      // (links hangt de Smash Fist, rechts de Jammer Fist)
      if (this.fisted) { const to = dx < 0 ? 0 : dx > 0 ? 1 : 1 - this.targetIdx; if (alive.includes(to) && to !== this.targetIdx) { this.targetIdx = to; this.showTargetFx(); } return; }
      if (alive.length > 1 && (dx || dy)) { this.targetIdx = alive.find(i => i !== this.targetIdx) ?? this.targetIdx; this.showTargetFx(); }
      return;
    }
    if (this.menu === 'command' || this.menu === 'fight' || this.menu === 'bag') {
      let col = this.cursor % 2, row = Math.floor(this.cursor / 2);
      col = Phaser.Math.Clamp(col + dx, 0, 1);
      row = Phaser.Math.Clamp(row + dy, 0, 1);
      const next = row * 2 + col;
      if (this.menu === 'fight' && !this.player.moves[next]) return; // moves = de 3 vaste + de ultimate
      if (this.menu === 'bag' && next >= this.bagIds.length) return;
      this.cursor = next;
      this.refreshCursor();
    } else if (this.menu === 'reward') {
      // shop links, rewards rechts: links/rechts wisselt (naar wat er ongeveer naast staat), op/neer loopt door de lijst
      const cards = this.rewardCards.length, shop = this.shopButtons.length;
      const go = (row: number, i: number) => { this.rewardRow = row; this.cursor = i; };
      if (this.rewardRow === 2) {
        // REROLL en SKIP: naast elkaar onder de rewards
        if (dy < 0) go(0, cards - 1);
        else if (dy > 0) go(0, 0);
        else if (dx > 0) go(2, 1);
        else if (this.cursor === 1) go(2, 0);
        else if (shop) go(1, shop - 1);
      } else if (dx !== 0) {
        if (dx < 0 && this.rewardRow === 0 && shop) go(1, Math.min(shop - 1, Math.floor((this.cursor + 0.5) / cards * shop)));
        else if (dx > 0 && this.rewardRow === 1) go(0, Math.min(cards - 1, Math.floor((this.cursor + 0.5) / shop * cards)));
      } else if (this.rewardRow === 1) go(1, Phaser.Math.Wrap(this.cursor + dy, 0, shop));
      else if (this.cursor + dy < 0 || this.cursor + dy >= cards) go(2, 0);
      else go(0, this.cursor + dy);
      this.refreshCursor();
    }
  }

  private refreshCursor() {
    this.pointer.setVisible(this.menu === 'fight');
    if (this.menu === 'command' || this.menu === 'fight') this.updateNameTabs();
    if (this.menu === 'command') {
      this.drawCmdButtons();
      this.teamInfo();
    } else if (this.menu === 'fight') {
      const t = this.fightItems[this.cursor], typed = this.typedMenu();
      // gekozen move: dezelfde gouden glas-balk als de commando-knoppen, de tekst donker (in een donkere tint van zijn eigen kleur)
      // (Silver: zijn typekleur-balk wordt fel met een gouden rand, de naam blijft wit, en geen ringetje)
      this.fightSel.clear();
      if (!typed) glass(this.fightSel, t.x - 15, t.y - 3, Math.min(Math.max(146, (t.getData('wide') as number) + 17), 324 - (t.x - 15)), 13, true, 5);
      this.fightItems.forEach((f, i) => {
        const base = (f.getData('col') as string) ?? '#ffffff', gold = i === this.cursor && !typed;
        outline(f.setColor(gold ? MOVE_ON_GOLD[base] ?? KIT.textNavy : base), '#0a0a30', gold ? 0 : 3);
      });
      this.drawMoveTypes();
      if (typed) this.pointer.setVisible(false);
      else this.movePointer(t.x - 11, t.y, 'fight');
      const m = MOVES[this.player.moves[this.cursor]];
      const p = this.player;
      const boost = costLabel(p, m, 'BOOST') || 'BOOST 0';
      const acc = Math.round(hitChance(this.player, m));
      const hint = this.ruleHint(m);
      this.setMoveInfo(m.heal ? `HEAL ${Math.round(m.heal * 100)}%\n${boost}` : m.power === 0 ? `STATUS\n${boost}` : `PWR ${movePower(m, this.player, this.enemy)} ACC ${acc}\n${boost}`, this.player.canUse(m), hint?.[0] ?? polishLabel(this.player, m), hint?.[1] ?? RICH.good);
      if (this.infoLayer.visible) this.updateMoveInfo();
    } else if (this.menu === 'bag') {
      this.refreshBag();
    } else if (this.menu === 'reward') {
      this.rewardCards.forEach((c, i) => {
        const sel = this.rewardRow === 0 && i === this.cursor;
        this.glideX(c, (c.getData('x0') as number) - (sel ? 5 : 0));
        (c.getByName('sel') as Phaser.GameObjects.Graphics).setVisible(sel);
      });
      this.shopButtons.forEach((b, i) => {
        const sel = this.rewardRow === 1 && i === this.cursor;
        (b.getByName('sel') as Phaser.GameObjects.Graphics).setVisible(sel);
        this.glideX(b, (b.getData('x0') as number) + (sel ? 3 : 0));
      });
      this.rollButtons.forEach((b, i) => (b.getByName('sel') as Phaser.GameObjects.Graphics).setVisible(this.rewardRow === 2 && i === this.cursor));
    }
  }

  /** Het ring-cursortje glijdt naar zijn nieuwe plek (binnen hetzelfde menu); bij een ander menu springt het er meteen heen. */
  private pointerKey = '';
  private pointerTween?: Phaser.Tweens.Tween;
  private movePointer(x: number, y: number, key: string) {
    this.pointerTween?.stop();
    const glide = this.pointerKey === key && this.pointer.visible && (this.pointer.x !== x || this.pointer.y !== y);
    this.pointerKey = key;
    if (!glide) { this.pointer.setPosition(x, y); return; }
    this.pointerTween = this.tweens.add({ targets: this.pointer, x, y, duration: 80, ease: 'Cubic.easeOut' });
  }

  /** Iets (een kaart, een shop-knop) soepel naar een nieuwe hoogte; een eigen tween, zodat andere animaties erop blijven lopen. */
  private glideY(o: Phaser.GameObjects.Container, y: number) {
    if (o.getData('toY') === y) return;
    o.setData('toY', y);
    (o.getData('yTween') as Phaser.Tweens.Tween | undefined)?.stop();
    o.setData('yTween', this.tweens.add({ targets: o, y, duration: 110, ease: 'Cubic.easeOut' }));
  }

  /** Hetzelfde, maar dan opzij (de balken in het reward-scherm). */
  private glideX(o: Phaser.GameObjects.Container, x: number) {
    if (o.getData('toX') === x) return;
    o.setData('toX', x);
    (o.getData('xTween') as Phaser.Tweens.Tween | undefined)?.stop();
    o.setData('xTween', this.tweens.add({ targets: o, x, duration: 110, ease: 'Cubic.easeOut' }));
  }

  /** Een paneel schuift er met een kleine fade in. */
  private slideIn(layer: Phaser.GameObjects.Container, dy = 8) {
    (layer.getData('inTween') as Phaser.Tweens.Tween | undefined)?.stop();
    layer.setY(dy).setAlpha(0);
    layer.setData('inTween', this.tweens.add({ targets: layer, y: 0, alpha: 1, duration: 150, ease: 'Cubic.easeOut' }));
  }

  /** Tutorial: mag deze actie nu? Zo niet, dan schudt Tails nee. Buiten de tutorial mag alles. */
  private tutOk(action: string) {
    if (!this.tut || this.tut.allows(action)) return true;
    audio.sfx('errorclick');
    this.tut.nudge();
    return false;
  }

  private confirm() {
    if (this.menu === 'command' && !this.tutOk(`cmd:${this.cursor}`)) return;
    if (this.menu === 'fight' && this.player.moves[this.cursor] && !this.tutOk(`move:${this.player.moves[this.cursor]}`)) return;
    // (Team kan in 1v1 niet: dan alleen het fout-geluid van het labeltje)
    const noTeam = this.menu === 'command' && this.cursor === 3 && !this.duo && !this.soloReady();
    if ((this.menu === 'command' && !noTeam) || this.menu === 'fight' || this.menu === 'bag') audio.sfx('confirm');
    if (this.menu === 'command') {
      if (this.cursor === 0 && this.trapped()) void this.runTurn(WAIT);
      else if (this.cursor === 0) this.openFight();
      else if (this.cursor === 1 && this.duo) void this.duoSwitchPick();
      else if (this.cursor === 1) this.switchInBattle();
      else if (this.cursor === 2) this.openBag();
      else if (this.duo) this.teamCommand();
      else void this.soloTeamCommand();
    } else if (this.menu === 'fight') {
      const id = this.player.moves[this.cursor];
      if (!id) return;
      if (!this.player.canUse(MOVES[id])) {
        this.cameras.main.shake(80, 0.002);
        if (MOVES[id].guard && this.player.lastMove === id) this.errorTag('Not twice in a row');
        else if (this.player.slipped(MOVES[id])) this.errorTag('Too slippery: not twice in a row');
        else if (this.player.tooLow(MOVES[id])) this.errorTag('Out of reach');
        else audio.sfx('errorclick');
        return;
      }
      this.lastMove = this.cursor; this.toggleMoveInfo(false);
      const move = MOVES[id];
      if (this.duo) void this.duoChooseMove(move);
      else if (move.ally && this.party.filter(f => !f.fainted).length > 1) this.pickHealTarget(move);
      // (Hyper Eggrobo: met welke vuist begin je? Je held draait zich ernaartoe)
      else if (this.fistsUp().length > 1 && move.power > 0 && !move.spread && !STAYS(move)) this.openTarget({ move });
      else this.runTurn(move);
    } else if (this.menu === 'target') {
      void this.confirmTarget();
    } else if (this.menu === 'bag') {
      const id = this.bagIds[this.cursor];
      if (id && this.tossMode) void this.tossItem();
      else if (id) this.useItem(id);
    } else if (this.menu === 'reward') {
      if (this.rewardRow === 0) void this.pickReward(this.cursor);
      else if (this.rewardRow === 1) void this.buyItem(this.cursor);
      else if (this.cursor === 0) void this.reroll();
      else void this.skipReward();
    }
  }

  private back() {
    if (this.zonePanel.open) { this.toggleZone(false); return; }
    if (this.menu === 'reward') { if (this.rewardRow !== 2 || this.cursor !== 1) { this.rewardRow = 2; this.cursor = 1; audio.sfx('cursormove'); this.refreshCursor(); } return; }
    if (['fight', 'bag'].includes(this.menu) || this.statsLayer.visible) audio.sfx('back');
    if (this.enemyPanel.open) { this.toggleEnemy(false); return; }
    if (this.menu === 'target') { audio.sfx('back'); this.clearTargetFx(); if (this.targetFor?.team) this.openCommand(3); else this.openFight(); return; }
    if (this.menu === 'command' && this.duo && this.duoPicking > 0 && !this.statsLayer.visible) { audio.sfx('back'); this.duoUndoPick(); return; }
    if (this.menu === 'command' && this.statsLayer.visible) this.toggleStats(false);
    else if (this.menu === 'fight' && this.infoLayer.visible) this.toggleMoveInfo(false);
    else if (this.menu === 'fight') this.openCommand(0);
    else if (this.menu === 'bag' && this.tossMode) this.closeTossBag();
    else if (this.menu === 'bag') this.openCommand(2);
  }

  private openCommand(cursor = 0) {
    this.tidy();
    this.updateCounterAuras();
    this.log.command();
    // Music Plant: een nieuwe ronde = nieuwe noten (je ziet ze voor je kiest)
    if (this.enemy && !this.enemy.fainted) this.grooveRoll();
    if (this.duo) { this.duoCommand(cursor); return; }
    this.battleView();
    // Maximum Heat: de beurt na het opladen duikt Knuckles vanzelf
    // (zit hij vast in een blok ijs, dan is het opladen voor niks geweest)
    const dive = this.player && !this.player.fainted && !this.trapped() ? this.player.windup : '';
    if (dive && !this.enemy?.fainted) { this.player.windup = ''; void this.runTurn(MOVES[dive]); return; }
    if (this.player) this.player.windup = '';
    this.rankTick();
    this.menu = 'command';
    this.cursor = cursor;
    // 1v1: de Team-knop is grijs en doet niks (team-moves zijn alleen in een duo); niet knipperen
    this.teamButtonSolo();
    this.fightLayer.setVisible(false);
    this.bagLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    this.statsLayer.setVisible(false);
    if (!this.cmdLayer.visible) this.slideIn(this.cmdLayer);
    this.cmdLayer.setVisible(true);
    this.cmdItems[0].setText(this.trapped() ? 'Wait' : 'Fight');
    this.msg.setVisible(true).setText(this.askText());
    this.refreshCursor();
    this.tut?.event('command');
  }

  /** Zit deze fighter vast in een blok ijs? Dan kun je alleen wachten, wisselen of een item gebruiken. */
  private trapped(f = this.player) { return !this.duo && !!f && f.iced > 0 && !f.fainted; }
  /** De vraag in het tekstvak als jij aan de beurt bent. */
  private askText() {
    const p = this.player;
    if (!this.trapped()) return `What will ${p.name} do?`;
    // (één regel: daaronder staan de toetsen. Hoeveel beurten nog staat ook in het tagje boven je HP-vak)
    return `Trapped in ice! ${this.benchReady(p) ? 'Switch or wait?' : `${p.iced} turn${p.iced === 1 ? '' : 's'} left.`}`;
  }

  private openFight() {
    this.statsLayer.setVisible(false);
    this.menu = 'fight';
    // cursor begint op de laatst gebruikte move (gereset na een boss)
    this.cursor = this.player.moves[this.lastMove] ? this.lastMove : 0;
    this.buildFightItems();
    // niet opnieuw inschuiven als het paneel al stond (terug uit het kiezen van een doelwit)
    if (!this.fightLayer.visible) this.slideIn(this.fightLayer);
    this.fightLayer.setVisible(true);
    this.msg.setVisible(false);
    this.refreshCursor();
  }

  private openBag() {
    this.statsLayer.setVisible(false);
    this.menu = 'bag';
    this.cursor = 0;
    this.buildBagItems();
    this.slideIn(this.bagLayer);
    this.bagLayer.setVisible(true);
    this.cmdLayer.setVisible(false);
    this.msg.setVisible(false);
    this.refreshCursor();
  }

  /**
   * Item uit je tas: kost geen beurt (zoals potions in Slay the Spire), maar je mag er maar
   * this.itemsPerFight() per gevecht gebruiken. Heals kies je zelf voor wie.
   */
  /**
   * Een item weggooien (C in de tas, of in het reward-scherm). In de tas het item onder de cursor,
   * in het reward-scherm kies je welk. Daarna terug naar waar je was.
   */
  /** Reward-scherm: de tas onderin openen om een item weg te gooien. */
  private openTossBag() {
    if (!bagCount(this.bag)) { audio.sfx('errorclick'); return; }
    audio.sfx('confirm');
    this.tossMode = true;
    this.tossReturn = { cursor: this.cursor, row: this.rewardRow };
    this.openBag();
    // boven de teamstrook van het reward-scherm
    this.bagLayer.setDepth(47);
    this.pointer.setDepth(48);
    this.bagHint.set([{ k: 'z', label: 'TOSS' }, BACK]);
    this.refreshBag();
  }
  private closeTossBag(tossed?: string) {
    this.tossMode = false;
    this.bagHint.set(BAG_KEYS);
    this.bagLayer.setVisible(false).setDepth(33);
    this.pointer.setDepth(35);
    this.menu = 'reward';
    this.cursor = this.tossReturn.cursor;
    this.rewardRow = this.tossReturn.row;
    this.refreshCursor();
    if (tossed) this.rewardNote(`Tossed the ${ITEMS[tossed].name}.`);
  }

  private async tossItem() {
    const from = this.menu;
    // vanuit het reward-scherm (tas in "weggooi"-stand): meteen weg, geen extra vraag
    if (from === 'bag' && this.tossMode) {
      const id = this.bagIds[this.cursor];
      if (!id) return;
      this.bag[id]--;
      if (this.bag[id] <= 0) delete this.bag[id];
      audio.sfx('back');
      this.closeTossBag(id);
      return;
    }
    const ids = Object.keys(ITEMS).filter(id => (this.bag[id] ?? 0) > 0);
    if (!ids.length) { audio.sfx('errorclick'); return; }
    if (from === 'bag') this.bagLayer.setVisible(false);
    let id: string | undefined;
    if (from === 'bag') {
      const cur = this.bagIds[this.cursor];
      const yes = await this.choose(`Toss the ${ITEMS[cur].name}?`, [{ label: 'Toss it' }, { label: 'Keep it' }], true);
      if (yes === 0) id = cur;
    } else {
      const rows = ids.map(i => ({ label: ITEMS[i].name, right: this.bag[i] > 1 ? `x${this.bag[i]}` : '' }));
      const pick = await this.choose('Toss which item?', [...rows, { label: 'Keep them' }], true);
      if (pick >= 0 && pick < ids.length) id = ids[pick];
    }
    if (id) {
      this.bag[id]--;
      if (this.bag[id] <= 0) delete this.bag[id];
      audio.sfx('back');
    }
    if (from === 'bag') {
      this.openBag();
      if (id) this.setBagRich(this.bagInfo, `Tossed the ${ITEMS[id].name}.`);
    } else {
      this.menu = 'reward';
      this.refreshCursor();
      if (id) this.msg.setText(`Tossed the ${ITEMS[id].name}.`);
    }
  }

  private async useItem(id: string) {
    if (!this.tutOk(`item:${id}`)) return;
    const item = ITEMS[id];
    let target = this.player;
    if (this.itemsUsed >= this.itemsPerFight()) { this.errorTag('No more items this fight'); return; }
    // Cure Ring: haalt statussen en verlaagde stats weg (ook van wie er op de bank zit)
    if (item.cure) {
      const can = (f: Fighter) => !f.fainted && f.ailing;
      if (!this.party.some(can)) { this.errorTag('Nobody needs it'); return; }
      this.bagLayer.setVisible(false);
      if (this.party.filter(can).length > 1 || !can(this.player)) {
        const i = await this.choose(`${item.name}: cure who?`, this.party.map(f => this.partyRow(f, !can(f))), true);
        if (i < 0) { this.openBag(); return; }
        target = this.party[i];
      }
    } else if (!item.revive) {
      const can = (f: Fighter) => !f.fainted && f.hp < f.maxHp;
      if (!this.party.some(can)) { this.errorTag('Everyone is at full HP'); return; }
      this.bagLayer.setVisible(false);
      if (this.party.filter(can).length > 1 || !can(this.player)) {
        const i = await this.pickHealTarget2(`${item.name}: heal who?`, true);
        if (i < 0) { this.openBag(); return; }
        target = this.party[i];
      }
    }
    if (item.revive) {
      if (!this.party.some(f => f.fainted)) { this.errorTag('Nobody is down'); return; }
      this.bagLayer.setVisible(false);
      const i = await this.pickReviveTarget('Revive who?', true);
      if (i < 0) { this.openBag(); return; }
      target = this.party[i];
    }
    this.menu = 'busy';
    this.pointer.setVisible(false);
    this.bag[id]--;
    await this.say(`${this.player.name} used a ${item.name}!`, 150);
    if (target === this.player) {
      const sp = this.add.sprite(this.hero.x, this.hero.y - 40, 'ui', 'sparkle_0').setDepth(25).setScale(2).play('sparkle');
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    }
    HEAL_FACTOR.value = this.healFactor();
    const hp0 = target.hp;
    this.log.item(this.player, item.name, target);
    const text = item.use(target);
    HEAL_FACTOR.value = 1;
    this.itemsUsed++;
    if (item.cure) {
      this.refreshStatus(false);
      this.burst(this.center(this.sprOf(target)).x, this.center(this.sprOf(target)).y, 0x7cf0c0, 14);
      if (target === this.player || this.heroSlots.some(sl => sl.f === target && !sl.gone)) this.popWord(target, 'CURED!', '#7cf0c0');
    }
    this.tut?.event('item');
    audio.sfx('heal1');
    this.refreshPartyHeads();
    // in het veld: een groen getal boven je character; op de bank (of een revive): de regel tekst, in kleur
    const healed = target.hp - hp0;
    if (target === this.player && healed > 0 && hp0 > 0) {
      this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `+${healed}`, '#7cf07c');
      hearts(this, this.hero.x, this.hero.y - this.bodyHeight(this.hero) * 0.6, 5, 0x7cf07c);
      await this.setBox(this.pBox, this.player, true);
      await this.wait(350);
    } else {
      await this.setBox(this.pBox, this.player, true);
      await this.say(text, 350);
    }
    if (healed > 0 && hp0 > 0) await this.onHealed(target, healed);
    this.openCommand(2);
  }

  /** Teamgenoot kiezen om te genezen (KO of al vol = grijs). `extra` = bijv. "Keep in bag". */
  private pickHealTarget2(title: string, cancel: boolean, extra?: ChoiceRow): Promise<number> {
    const rows = this.party.map(f => this.partyRow(f, f.fainted || f.hp >= f.maxHp));
    if (extra) rows.push(extra);
    return this.choose(title, rows, cancel);
  }

  private errLabel?: Phaser.GameObjects.Container;
  /** Fout bij een knop: rood labeltje boven de cursor, met het fout-geluidje. Het menu blijft gewoon staan. */
  private errorTag(msg: string) {
    audio.sfx('errorclick');
    this.errLabel?.destroy();
    // boven de knop / move / item die je koos
    let ax = W / 2, ay = PANEL_Y;
    if (this.menu === 'command') { const b = CMD_BTN.at(this.cursor); ax = b.x + CMD_BTN.w / 2; ay = b.y - 1; }
    else if (this.menu === 'fight' && this.fightItems[this.cursor]) { const t = this.fightItems[this.cursor]; ax = t.x + 58; ay = t.y - 4; }
    else if (this.menu === 'reward') { const o = [this.rewardCards, this.shopButtons, this.rollButtons][this.rewardRow][this.cursor]; if (o) { ax = o.x; ay = o.y - o.height / 2 + 1; } }
    else if (this.menu === 'bag' && this.bagItems[this.cursor]) { const it = this.bagItems[this.cursor]; ax = this.bagLayer.x + it.x + BAG_UI.tw / 2; ay = this.bagLayer.y + it.y - 2; }
    const c = markHud(errorLabel(this, msg).setDepth(60));
    const half = c.getBounds().width / 2;
    c.setPosition(Phaser.Math.Clamp(ax, half + 4, W - half - 4), ay);
    this.errLabel = c;
    this.tweens.add({ targets: c, scale: { from: 0.6, to: 1 }, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1400, duration: 250, onComplete: () => { c.destroy(); if (this.errLabel === c) this.errLabel = undefined; } });
  }
  /** Getallen in kleur voor het tekstvak: HP groen, rings goud, EXP lichtblauw, Boost en stats cyaan. */
  /**
   * Kleur in het tekstvak: rings goud, heals en goede effecten groen, Boost/stats cyaan, nadelen oranje, beurten/waves
   * goud, en de tier (UNCOMMON, RARE...) in zijn eigen kleur. Elke regel kleurt alleen tekst die nog geen kleur heeft.
   */
  private colorize(t: string) {
    const rules: Array<[RegExp, string]> = [
      [/\b(SUPER RARE|ULTRA RARE|UNCOMMON|COMMON|RARE)\b/g, 't'],
      [/-\d+%? HP/g, 'b'],
      [/Heals? \d+ HP\s+or \d+%/gi, 'g'],
      [/\+?\d+x? rings/gi, 'r'],
      [/half damage/gi, 'g'],
      [/Dodge (?:the next attack|1st hit)/gi, 'g'],
      [/\+\d+% crit/gi, 'g'],
      [/\+\d+ levels?/gi, 'g'],
      [/Fully heals HP|full heal/gi, 'g'],
      [/Cures status effects and stat drops/gi, 'g'],
      [/Boost [+-]\d+|\+?\d+\+? Boost/gi, 's'],
      [/\+\d+ power/gi, 's'],
      [/\b(?:ATK|DEF|SPD|ACC) [+-]\d+/g, 's'],
      [/\+?\d+%? EXP/g, 'e'],
      [/\+?\d+%? HP/g, 'g'],
      // het minimum van een heal: "+10% HP (min 20)", alleen het getal
      // (geen (?<=...) in een regex: Safari van voor 16.4 kent dat niet, en dan start het gevecht daar niet)
      [/\(min \d+\)/g, 'm'],
      [/Zone boss\s+fight/gi, 'b'],
      [/\d+ (?:more )?(?:turns?|waves?)/gi, 'n'],
    ];
    let out = t;
    for (const [re, code] of rules) {
      // alleen in de stukken die nog geen markup hebben
      out = out.split(/(\{[a-z]\}[\s\S]*?\{\/\})/).map(part => /^\{[a-z]\}/.test(part) ? part
        : part.replace(re, m => code === 't' ? `{${TIER_MARK[m] ?? 'n'}}${m}{/}` : code === 'm' ? m.replace(/\d+/, '{g}$&{/}') : `{${code}}${m}{/}`)).join('');
    }
    return out;
  }
  /** Tekst meteen in het tekstvak (reward-scherm, shop), met kleur. */
  private setMsg(t: string) {
    this.sayGen++;
    const c = this.colorize(t);
    if (!hasMarkup(c)) { this.msg.setText(c); return; }
    this.msg.setText('');
    const r = richMsg(this, this.msgRich, this.msg.x, this.msg.y, c, 272, 11);
    r.show(r.total);
  }

  private async flash(text: string) {
    this.menu = 'busy';
    this.pointer.setVisible(false);
    await this.say(text, 1100);
    this.openCommand(this.cursor);
  }

  private toStarter() {
    this.menu = 'busy';
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('CharSelect'));
  }

  // ---------------------------------------------------------------- helpers
  /** (tijdens een film is de HUD weg: de pauzes na een klap zijn daar kort, anders staat het beeld stil) */
  private wait(ms: number) { return new Promise<void>(r => this.time.delayedCall(this.quietSay ? ms * 0.4 : ms, () => r())); }

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>(r => this.tweens.add({ ...cfg, onComplete: () => r(), onStop: () => r() }));
  }

  /** Speelt een animatie één keer af en wacht tot hij klaar is (als hij bestaat). */
  private playOnce(spr: Phaser.GameObjects.Sprite, key: string) {
    if (!this.anims.exists(key)) return Promise.resolve();
    return new Promise<void>(r => {
      let done = false;
      const finish = () => { if (!done) { done = true; r(); } };
      spr.play(key);
      spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, finish);
      // vangnet: als iets anders de animatie onderbreekt, niet eeuwig blijven wachten
      const anim = this.anims.get(key);
      // frames met een eigen duur (intro, KO) tellen mee
      const extra = anim.frames.reduce((n, f) => n + (f.duration || 0), 0);
      this.time.delayedCall((anim.frames.length / anim.frameRate) * 1000 + extra + 250, finish);
    });
  }

  /** elke nieuwe tekst telt op; een typemachine die nog loopt stopt dan */
  private sayGen = 0;
  private async say(text: string, hold = 650) {
    // tijdens een team-move-cutscene is de HUD weg: geen berichten die de combo laten stilstaan
    if (this.quietSay) return;
    this.cmdLayer.setVisible(false);
    this.fightLayer.setVisible(false);
    this.bagLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    this.statsLayer.setVisible(false);
    this.msg.setVisible(true).setText('');
    // tekstsnelheid staat los van de battle-snelheid: echte tijd, niet this.time
    const d = charDelay();
    const gen = ++this.sayGen;
    if (!hasMarkup(text)) text = this.colorize(text);
    if (hasMarkup(text)) {
      // gekleurde tekst: losse stukjes, die we per teken laten verschijnen
      const r = richMsg(this, this.msgRich, this.msg.x, this.msg.y, text, 272, 11);
      if (d === 0) r.show(r.total);
      else for (let i = 1; i <= r.total && gen === this.sayGen; i++) { r.show(i); await this.realWait(d); }
    } else if (d === 0) this.msg.setText(text);
    else for (let i = 1; i <= text.length && gen === this.sayGen; i++) {
      this.msg.setText(text.slice(0, i));
      await this.realWait(d);
    }
    await this.realWait(hold * holdFactor());
  }

  /** wacht in echte tijd (niet versneld door battle speed), maar staat stil bij pauze */
  private realWait(ms: number) {
    return new Promise<void>(r => this.time.delayedCall(ms * this.time.timeScale, () => r()));
  }
  /** Wachten dat Z / spatie / Enter (of een klik) kan inkorten: voor kaartjes zoals LEVEL UP!. */
  private cardSkip?: () => void;
  private skippableWait(ms: number) {
    return new Promise<void>(r => {
      let done = false;
      const finish = () => { if (done) return; done = true; this.cardSkip = undefined; this.input.off('pointerdown', finish); r(); };
      this.cardSkip = finish;
      this.input.once('pointerdown', finish);
      this.time.delayedCall(ms * this.time.timeScale, finish);
    });
  }

  // ---------------------------------------------------------------- tags bij de HP-boxen
  /** De status die we laten zien (er is er maar één tegelijk). */
  private statusOf(f?: Fighter): { code: StatusCode; turns: number } | undefined {
    if (!f || f.fainted) return undefined;
    if (f.iced > 0) return { code: 'ICE', turns: f.iced };
    if (f.stun > 0) return { code: 'STN', turns: f.stun };
    if (f.frozen > 0) return { code: 'FRZ', turns: f.frozen };
    if (f.poison > 0) return { code: 'PSN', turns: f.poison };
    if (f.shocked > 0) return { code: 'SHK', turns: f.shocked };
    return undefined;
  }
  /** alle zichtbare boxen met hun fighter (ook in een duo) */
  private boxPairs(): Array<[InfoBox, Fighter]> {
    if (this.duo) return [...this.heroSlots, ...this.foeSlots].filter(sl => !sl.gone).map(sl => [sl.box, sl.f] as [InfoBox, Fighter]);
    const out: Array<[InfoBox, Fighter]> = [];
    if (this.pBox && this.player) out.push([this.pBox, this.player]);
    if (this.fisted) for (const sl of this.foeSlots) { if (!sl.gone) out.push([sl.box, sl.f]); }
    else if (this.eBox && this.enemy) out.push([this.eBox, this.enemy]);
    return out;
  }
  /**
   * Status-tags bijwerken (elke frame, maar er gebeurt alleen iets als er iets veranderde): een nieuwe status plopt als
   * woord boven de sprite (STUNNED) en vliegt dan naar zijn vaste plek bij de HP-box (STN 2); de teller loopt af en
   * hij verdwijnt als de status weg is.
   */
  private refreshStatus(announce = true) {
    for (const [box, f] of this.boxPairs()) {
      const st = this.statusOf(f);
      const sig = st ? `${st.code}${st.turns}` : '';
      const same = box.statusFighter === f;
      if (sig !== (box.statusSig ?? '') || !same) {
        const prev = same ? box.statusSig ?? '' : '';
        box.statusSig = sig; box.statusFighter = f;
        const old = box.statusTag;
        if (st && old && same && prev.slice(0, 3) === st.code) {
          (old.getData('num') as Phaser.GameObjects.Text).setText(String(st.turns));
          this.tweens.add({ targets: old, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 1.25, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        } else {
          if (old) {
            box.statusTag = undefined;
            this.tweens.add({ targets: old, scaleX: 0, scaleY: 0, alpha: 0, duration: 200, ease: 'Back.easeIn', onComplete: () => old.destroy() });
          }
          if (st) {
            const tag = statusTag(this, st.code, st.turns, !!box.card || !!box.slim);
            box.root.add(tag); box.statusTag = tag;
            this.placeStatus(box, f);
            // (een status die al liep maar achter een andere zat, plopt niet opnieuw)
            const already = f.poison > 0 && st.code === 'PSN' && prev !== '' && prev.slice(0, 3) !== 'PSN';
            if (announce && same && !already && box.root.visible && box.root.alpha > 0) this.flyStatus(box, f, st.code, tag);
          } else this.placeStatus(box, f);
        }
      }
      // je eigen status plakt tegen het passive-tabje (dat kan van breedte veranderen)
      if (!box.badge && box.statusTag && !box.statusTag.getData('flying')) this.placeStatus(box, f);
      if (box.badge && box === this.eBox) {
        const tsig = this.foeTagSig(f);
        if (tsig !== box.tagSig) this.layoutFoeTags(box, f);
      }
    }
  }
  /** STUNNED boven de sprite, die krimpt en naar de vaste tag vliegt; daar plopt de tag op. */
  private flyStatus(box: InfoBox, f: Fighter, code: StatusCode, tag: Phaser.GameObjects.Container) {
    this.log.word(f, STATUS_WORD[code], STATUS_COL[code]);
    const spr = this.sprOf(f);
    const pop = markHud(wordTag(this, STATUS_WORD[code], STATUS_COL[code]));
    // (het telt mee bij de losse woorden zolang het boven hem staat, anders komen die er precies achter)
    const spot = this.popSpot(spr);
    this.time.delayedCall(140 + 90 + 750 + 240, spot.leave);
    const at = this.stage ? this.cam.toScreen(spot.x, spot.y) : spot;
    pop.setPosition(at.x, at.y).setScale(0).setDepth(58);
    tag.setAlpha(0).setData('flying', true);
    const tx = box.root.x + tag.x + (tag.getData('w') as number) / 2 - 6, ty = box.root.y + tag.y + 4;
    this.tweens.chain({ targets: pop, tweens: [
      { scale: 1.15, duration: 140, ease: 'Back.easeOut' },
      { scale: 1, duration: 90 },
      { x: tx, y: ty, scale: 0.6, alpha: 0.2, duration: 320, delay: 750, ease: 'Cubic.easeIn' },
    ], onComplete: () => pop.destroy() });
    this.time.delayedCall(140 + 90 + 750 + 260, () => {
      if (!tag.active) return;
      tag.setData('flying', false).setAlpha(1);
      this.tweens.add({ targets: tag, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 1.25, to: 1 }, duration: 180, ease: 'Back.easeOut' });
    });
  }
  /** Vaste plek van de status-tag: bij de vijand in de rij tags, bij jou rechts tegen het passive-tabje. */
  /** Het type van een vijand: klein, direct links van zijn level; staat daar een status (duo), dan links van de status. */
  private placeTypeIcon(box: InfoBox) {
    const ic = box.typeIcon, lv = box.level, tag = box.statusTag;
    if (!ic.visible || box.slim) return;
    const left = box.card && tag && lv.alpha < 0.5 ? tag.x + (tag.getData('off') as number) : lv.x - lv.width;
    ic.setPosition(left - 2, box.card ? 18 : 4);
  }
  private placeStatus(box: InfoBox, f: Fighter) {
    if (box.badge) { this.layoutFoeTags(box, f); return; }
    const tag = box.statusTag;
    if (!tag) { this.time.delayedCall(this.duo ? 210 : 0, () => { if (!box.statusTag) { box.level.setAlpha(1); this.placeTypeIcon(box); } }); return; }
    // (een vuist van de Hyper Eggrobo: onder zijn kaartje, want erboven staat BEHIND YOU)
    if (box.slim) { tag.setPosition(box.slim.w - (tag.getData('w') as number) + 6, box.slim.h + 3); return; }
    // duo: de status staat in de compacte box op de plek van "Lv.13" (zoals de oude Pokémon-spellen)
    if (this.duo) {
      const lv = box.level;
      const right = lv.originX === 1 ? lv.x : lv.x + lv.width;
      // (op een kaart iets hoger: het HP-getal staat er vlak onder)
      tag.setPosition(right - (tag.getData('w') as number) + (box.card ? 3 : 8), lv.y);
      lv.setAlpha(0);
      this.placeTypeIcon(box);
      return;
    }
    const sp = box.speedTag;
    // (het vlak van het passive-tabje eindigt op tekst + 7; 3px ertussen; het vlak van de status begint 6 voor de tekst)
    const x = sp && sp.text ? sp.x + sp.width + 7 + 3 + 6 : 14;
    tag.setPosition(x, -13);
  }
  /** Icoontjes onder de vijand-box: counter-traits (paars), de eigenschap van de badnik en moves met een bijeffect (blauwgroen). */
  traitIcons(f: Fighter): Array<{ key: string; name: string; desc: string; short?: string; num?: number; dim?: boolean; glow?: boolean; rule?: boolean }> {
    const out: Array<{ key: string; name: string; desc: string; short?: string; num?: number; dim?: boolean; glow?: boolean; rule?: boolean }> = [];
    const live = !f.fainted;
    // de regel van een Eggman-boss, met hoeveel beurten het nog duurt tot de klap, de knal (net als de lont van een bom) of tot hij opstijgt, of hoeveel schijven er branden
    if (f.rule) out.push({ key: `trait_${f.rule.id}`, name: BOSS_RULES[f.rule.id].name, desc: BOSS_RULES[f.rule.id].desc(onLastShield(f)), num: live ? turnsToSlam(f, onLastShield(f)) ?? f.rule.bomb ?? (climbIn(f.rule, onLastShield(f)) || undefined) ?? (f.rule.lit || undefined) ?? f.rule.left : undefined, rule: true });
    const t = f.def.trait ? TRAITS[f.def.trait] : undefined;
    // (met de stand erbij: de lont van de bom, hoeveel beurten de dief nog heeft, of de schelp er nog is, of de spiegel glimt)
    if (t) out.push({ key: `trait_${t.id}`, name: t.name, desc: t.desc, short: t.short,
      num: live && t.id === 'bomber' && f.fuse >= 0 ? f.fuse : live && t.id === 'thief' && f.thiefTurns > 0 ? f.thiefTurns : undefined,
      dim: t.id === 'hardShell' && !f.shell, glow: t.id === 'mirror' && f.shining });
    if (!this.charFoe && f.def.id !== 'eggman') {
      const seen = new Set<string>();
      for (const m of f.def.moves.map(id => MOVES[id]).filter(m => m?.tag && m.desc)) {
        if (seen.has(m.tag!)) continue;
        seen.add(m.tag!);
        const key = `trait_${m.tag!.toLowerCase().replace(/ (\w)/g, (_, c: string) => c.toUpperCase())}`;
        out.push({ key: this.textures.exists(key) ? key : 'trait_quick', name: m.name, desc: m.desc });
      }
    }
    for (const id of f.counters) out.push({ key: `trait_${id}`, name: COUNTERS[id].name, desc: COUNTERS[id].desc, short: COUNTERS[id].short, num: id === 'hardening' && f.hardHits ? f.hardHits : undefined });
    return out;
  }
  private foeTagSig(f: Fighter) {
    const info = this.enemyBadge();
    return [info.text, this.foeBless, JSON.stringify(this.traitIcons(f)), this.eBox.statusTag ? 1 : 0].join('|');
  }
  /**
   * Tags onder de vijand-box: eerst de rij onder de box vullen, van rechts naar links (rang, status, label, counters);
   * past de volgende niet meer, dan een nieuwe rij (6px naar links, langs de schuine rand).
   */
  private layoutFoeTags(box: InfoBox, f: Fighter) {
    const bd = box.badge!;
    box.badgeHome ??= { x: bd.x, y: bd.y };
    const home = box.badgeHome;
    const info = this.enemyBadge();
    const label = info.text;
    box.tagSig = this.foeTagSig(f);
    bd.setText(label);
    box.badgeBg!.clear();
    box.counterTags!.removeAll(true);
    const rank = label === 'BOSS' || label === 'RIVAL' || label === 'ELITE';
    type Item = { w: number; place: (right: number, y: number) => void };
    const tagItem = (name: string, top: number, bottom: number): Item => {
      const t = text(this, 0, 0, name, KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      return { w: t.width + 16, place: (right, y) => {
        t.setPosition(right - 5, y - 1);
        const g = this.add.graphics();
        bold(g, right - t.width - 16, y - 2, t.width + 16, 13, top, bottom, 6);
        t.setInteractive({ useHandCursor: true });
        this.tipOn(t, () => box.showTip?.());
        box.counterTags!.add([g, t]);
      } };
    };
    const items: Item[] = [];
    const badge: Item | undefined = label ? { w: bd.width + 16, place: (right, y) => {
      bd.setPosition(right - 5, y - 1);
      const [top, bottom] = BADGE_FILL[info.color] ?? BADGE_FILL.trait;
      bold(box.badgeBg!, right - bd.width - 16, y - 2, bd.width + 16, 13, top, bottom, 6);
    } } : undefined;
    const st = box.statusTag;
    const status: Item | undefined = st ? { w: st.getData('w') as number, place: (right, y) => {
      st.setPosition(right - (st.getData('w') as number) + 6, y);
    } } : undefined;
    const bless: Item | undefined = this.foeBless > 0 && box === this.eBox ? tagItem(`BLESS ${this.foeBless}`, KIT.pink, KIT.pinkDark) : undefined;
    if (rank) items.push(...[badge, status].filter((x): x is Item => !!x));
    else items.push(...[status, badge].filter((x): x is Item => !!x));
    if (bless) items.push(bless);
    // traits: een icoontje per stuk (aanwijzen = uitleg; de eerste keer staan ze op een kaartje aan het begin van het gevecht)
    for (const ic of this.traitIcons(f).reverse()) items.push({ w: 17, place: (right, y) => {
      if (ic.glow) box.counterTags!.add(this.add.rectangle(right - 8, y + 4, 20, 20, 0xfff2a0).setStrokeStyle(1, 0xb08a20));
      const im = this.add.image(right - 8, y + 4, ic.key).setAlpha(ic.dim ? 0.4 : 1).setInteractive({ useHandCursor: true });
      this.tipOn(im, () => this.richTip(box.root.x + right - 8, box.root.y + y + 18, ic.name.toUpperCase(), [{ text: this.colorize(ic.desc) }]));
      box.counterTags!.add(im);
      // (de stand: Hardening telt naar 3, de bom en de dief tellen af)
      if (ic.num !== undefined) box.counterTags!.add(text(this, right + 2, y + 15, `${ic.num}`, KIT.textGold, 8, '#000000', 3).setOrigin(1, 1));
    } });
    // (tot de linkerrand van het scherm)
    const rootX = box.baseX ?? box.root.x;
    const lim = 8 - rootX;
    let row = 0, right = home.x + 7;
    for (const it of items) {
      const rowRight = home.x + 7 - row * 6;
      if (right - it.w < lim && right !== rowRight) { row++; right = home.x + 7 - row * 6; }
      it.place(right, home.y + row * 15);
      right -= it.w + 3;
    }
  }

  private hpColor(frac: number) { return frac > 0.5 ? 0x4ade5a : frac > 0.2 ? 0xf2c230 : 0xe8443a; }

  private setBox(box: InfoBox, f: Fighter, animate: boolean) {
    // (Eggman's machine: een te lange naam krijgt in het vakje zijn korte naam, zoals Super Egg Robo Z daar Egg Robo Z heet)
    box.name.setText(f.boxAs ?? f.def.boxName ?? f.name);
    box.head?.setFrame(`head_${f.def.id}`);
    if (box === this.pBox) this.refreshPartyHeads();
    if (box.card) this.setCardFace(box, f);
    if ((box.card || box.slim) && box.segments) {
      box.segments.clear().fillStyle(HUD.outline);
      for (let i = 1; i < f.segments - f.shieldsBroken; i++) box.segments.fillRect(box.bar.x + (box.barW * i) / f.segments - 1, box.bar.y, 2, 4);
    }
    if (box.badge) {
      box.tagSig = undefined;
      this.layoutFoeTags(box, f);
      // boss-balk in stukken: elk stuk is een schild (zie shieldCap)
      box.segments!.clear();
      if (f.segments > 1) {
        box.segments!.fillStyle(HUD.outline);
        // (alleen de schilden die nog heel zijn: een kapot schild komt niet terug, ook niet als hij heelt)
        for (let i = 1; i < f.segments - f.shieldsBroken; i++) box.segments!.fillRect(34 + (box.barW * i) / f.segments - 1, BOX_BAR_Y, 2, 4);
      }
    }
    this.setBoostPips(box, f.boost);
    // level cap gehaald: het level in goud (dan zie je meteen dat hij niet verder groeit)
    if (!box.expAnimating) box.level.setText(`Lv.${f.level}`).setColor(this.party.includes(f) && f.level >= this.levelCap() ? KIT.textGold : '#ffffff');
    if (box.slim) box.typeIcon.setTexture(`type_${f.type}_s`);
    else if (box.typeIcon.visible) { box.typeIcon.setTexture(`type_${f.type}_s`).setOrigin(1, 0); this.placeTypeIcon(box); }
    const target = Math.max(0, f.hp);
    const apply = (hp: number) => {
      const frac = hp / f.maxHp;
      box.bar.width = Math.max(0, box.barW * frac);
      box.bar.fillColor = this.hpColor(frac);
      box.hpText?.setText(box.card ? `${Math.ceil(hp)}` : `${Math.ceil(hp)}/${f.maxHp}`);
    };
    if (box.exp && !box.expAnimating) box.exp.width = this.expWidth(f.exp / f.expToNext);
    const trail = box.trail;
    const toW = Math.max(0, box.barW * target / f.maxHp);
    const running = !!box.hpTweens?.some(t => !(t.isFinished() || t.isDestroyed() || t.isPendingRemove()));
    // zelfde HP als waar hij al heen loopt (bijv. een setBox om de naam of Boost te verversen): de animatie laten lopen
    if (target === box.shownHp && running) return Promise.resolve();
    box.hpTweens?.forEach(t => t.stop());
    box.hpTweens = [];
    if (box.baseX !== undefined) box.root.x = box.baseX;
    if (!animate || target === box.shownHp) {
      box.shownHp = target; apply(target);
      if (trail) trail.width = toW;
      return Promise.resolve();
    }
    const hurt = target < box.shownHp;
    const lost = (box.shownHp - target) / f.maxHp;
    const from = { v: box.shownHp };
    box.shownHp = target;
    if (trail) {
      if (hurt) {
        // het spoor begint waar de balk nu staat, blijft even hangen en loopt dan leeg
        trail.fillColor = HP_TRAIL_HURT;
        trail.width = Math.max(trail.width, box.bar.width);
        box.hpTweens.push(this.tweens.add({ targets: trail, width: toW, delay: 380, duration: 450, ease: 'Quad.easeIn' }));
      } else {
        // healen: het lichtgroene stuk staat meteen op de nieuwe stand, de balk loopt erheen
        trail.fillColor = HP_TRAIL_HEAL;
        trail.width = toW;
      }
    }
    if (hurt) {
      // witte flits op de balk en de box schudt even (hoe harder de klap, hoe meer)
      box.bar.setFillStyle(0xffffff);
      const amp = Phaser.Math.Clamp(1 + lost * 8, 1, 4);
      // (de boxen van de Hyper Eggrobo schuiven intussen soms mee met de camera)
      const x0 = box.root.x, base = () => box.baseX ?? x0;
      const shake = { t: 0 };
      box.hpTweens.push(this.tweens.add({ targets: shake, t: 1, duration: 220, onUpdate: () => {
        box.root.x = base() + Math.sin(shake.t * Math.PI * 6) * amp * (1 - shake.t);
      }, onComplete: () => { box.root.x = base(); } }));
    }
    // de balk zakt snel (bij schade), het getal telt rustig mee
    box.hpTweens.push(this.tweens.add({ targets: box.bar, width: toW, delay: hurt ? 60 : 0, duration: hurt ? 220 : 600, ease: hurt ? 'Cubic.easeOut' : 'Sine.easeOut',
      onStart: () => { box.bar.fillColor = this.hpColor(target / f.maxHp); } }));
    return new Promise<void>(resolve => {
      const t = this.tweens.add({ targets: from, v: target, duration: 450, ease: 'Sine.easeOut',
        onUpdate: () => {
          const frac = from.v / f.maxHp;
          box.hpText?.setText(box.card ? `${Math.ceil(from.v)}` : `${Math.ceil(from.v)}/${f.maxHp}`);
          if (!hurt || box.bar.fillColor !== 0xffffff) box.bar.fillColor = this.hpColor(Math.min(frac, target / f.maxHp + 0.0001));
        },
        onComplete: () => { apply(target); resolve(); }, onStop: () => resolve() });
      box.hpTweens!.push(t);
    });
  }

  /** Eén ring-glinster (het sterretje van een opgepakte ring) ergens op de Boost-meter. */
  private boostSparkle(root: Phaser.GameObjects.Container, pips: Phaser.GameObjects.Rectangle[]) {
    const p = pips[Phaser.Math.Between(0, pips.length - 1)];
    const sp = this.add.sprite(p.x + Phaser.Math.Between(-4, 4), p.y + Phaser.Math.Between(-5, 4), 'ui', 'sparkle_0').play('sparkle');
    root.add(sp);
    sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  }

  /** Boost-blokjes: nieuwe vullen met een popje, een volle meter wordt goud en glinstert. */
  private setBoostPips(box: InfoBox, boost: number) {
    const pips = box.boostPips;
    if (!pips) return;
    const before = box.shownBoost ?? boost;
    box.shownBoost = boost;
    const full = boost >= MAX_BOOST;
    pips.forEach((pip, i) => {
      pip.setFillStyle(i < boost ? (full ? HUD.pipFull : HUD.pip) : HUD.pipEmpty);
      if (i >= before && i < boost) {
        this.tweens.killTweensOf(pip);
        pip.setScale(1.8);
        // eindigt altijd precies op 1 (Back schiet even door; zonder dit bleef een blokje soms kleiner)
        this.tweens.add({ targets: pip, scale: 1, duration: 260, delay: (i - before) * 45, ease: 'Back.easeOut', onComplete: () => pip.setScale(1), onStop: () => pip.setScale(1) });
      }
    });
    if (box.boostFx) {
      const wasFull = box.boostFx.full;
      box.boostFx.full = full;
      if (full !== wasFull) {
        box.boostLabel?.setVisible(!full);
        box.boostFx.letters?.forEach(t => t.setVisible(full).setColor(BOOST_SHINE[2]));
      }
      // net vol: alle blokjes nog een keer samen, als een golfje
      // pas na de popjes (anders begint het golfje halverwege een popje en blijft dat blokje te klein)
      const after = 260 + (boost - before) * 45;
      if (full && !wasFull && before < boost) pips.forEach((pip, i) => this.tweens.add({ targets: pip, scaleY: { from: 1, to: 1.5 }, duration: 90, delay: after + i * 35, yoyo: true, onComplete: () => pip.setScale(1) }));
    }
  }

  private expWidth(frac: number) { return Math.max(0, Math.min(1, frac)) * (this.pBox.barW + 26); }

  /**
   * EXP-balk loopt vloeiend vol, zoals in Pokémon. Bij een level-up loopt hij helemaal vol,
   * flitst, het level telt op en de balk begint weer bij 0 voor het volgende stuk.
   */
  private async animateExp(fromLevel: number, fromExp: number) {
    const p = this.player;
    const box = this.pBox;
    const bar = box.exp!;
    const need = (lvl: number) => 6 + lvl * 5; // zelfde formule als Fighter.expToNext
    let lvl = fromLevel;
    bar.width = this.expWidth(fromExp / need(lvl));
    while (lvl < p.level) {
      await this.tween({ targets: bar, width: this.expWidth(1), duration: 500, ease: 'Linear' });
      lvl++;
      box.level.setText(`Lv.${lvl}`).setColor(lvl >= this.levelCap() ? KIT.textGold : '#ffffff');
      if (lvl === fromLevel + 1) audio.sfx('levelup', { volume: 0.8 });
      // level-up flits op de box + glinster
      bar.fillColor = 0xffffff;
      this.tweens.add({ targets: box.level, scale: 1.4, duration: 120, yoyo: true });
      const sp = markHud(this.add.sprite(box.root.x + box.barW, box.root.y + 8, 'ui', 'sparkle_0').setDepth(25)).setScale(2).play('sparkle');
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      // nieuwe max-HP direct tonen
      this.setBox(box, p, true);
      await this.wait(160);
      bar.fillColor = HUD.exp;
      bar.width = 0;
    }
    const finalW = this.expWidth(p.exp / p.expToNext);
    const dur = Math.max(150, 500 * (finalW - bar.width) / this.expWidth(1));
    await this.tween({ targets: bar, width: finalW, duration: dur, ease: 'Linear' });
    box.expAnimating = false;
    this.setBox(box, p, false);
  }

  private burst(x: number, y: number, color = 0xffffff, n = 10, depth = 15) {
    for (let i = 0; i < n; i++) {
      const p = this.add.image(x, y, 'px').setTint(color).setDepth(depth);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const d = 14 + Math.random() * 18;
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 380, onComplete: () => p.destroy() });
    }
  }

  /** Een los cijfer of woord in het veld. Op het grote veld van de Hyper Eggrobo komt het op de HUD-camera: van ver zou het anders half zo groot zijn. */
  private onScreen(t: Phaser.GameObjects.Text) {
    if (!this.stage || this.cam.hud.alpha <= 0.5) return t;
    const p = this.cam.toScreen(t.x, t.y);
    return markHud(t.setPosition(p.x, p.y));
  }
  private popNumber(x: number, y: number, text: string, color: string) {
    // (een vuist van de Hyper Eggrobo: boven hem hangt zijn kaartje, dus ernaast, aan de kant van je held)
    const fist = this.fisted ? this.foeSlots.find(sl => Math.abs(sl.spr.x - x) < 1 && y < sl.home.y - 60) : undefined;
    if (fist) { x = fist.home.x - Math.sign(fist.home.x - this.heroHome.x) * 68; y = fist.home.y - 80; }
    // (een hoge boss: boven zijn kop valt het getal achter de knoppen, dus dan rechts naast hem)
    if (this.tallFoe() && y < this.foeHome.y - 60 && Math.abs(x - this.foe.x) < 6) { x = this.foeHome.x + 56; y = this.foeHome.y - 46; }
    // (de Aero Egg buiten bereik hangt tegen de rand van het beeld: ook rechts naast zijn kop)
    if (this.aeroAt === 'high' && y < this.foeHome.y - 60 && Math.abs(x - this.foe.x) < 6) { x = this.foeHome.x + 28; y = this.foeHome.y - 44; }
    const t = this.onScreen(this.add.text(x, y, text, { fontFamily: FONT, fontSize: '8px', color }).setOrigin(0.5).setDepth(25).setShadow(1, 1, '#000', 0));
    this.tweens.add({ targets: t, y: t.y - 18, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Sine.easeOut', onComplete: () => t.destroy() });
  }

  // ---------------------------------------------------------------- callouts en pops (i.p.v. het tekstvak)
  /** hoogste callout van de aanval die nu loopt (3 = CRITICAL, 2 = SUPER, 1 = n HITS): lagere slaan we over */
  private calloutRank = 0;
  private lastCallout?: { c: Phaser.GameObjects.Container; at: number };
  /**
   * Groot woord boven een sprite (stijl A) dat erin slaat, terugveert en wegzweeft. Staat er nog een (bv. CRITICAL!),
   * dan schuift die omhoog en vervaagt (SHIELD BREAK! erachteraan). `at` = een eigen plek in plaats van boven zijn hoofd.
   */
  private callout(spr: Phaser.GameObjects.Sprite, word: string, col: string, rank = 0, sparkle = false, at?: { x: number; y: number }) {
    if (rank && rank < this.calloutRank) return;
    if (rank) this.calloutRank = rank;
    const c0 = this.center(spr), up = spr === this.foe && this.aeroAt === 'high';
    // (de Aero Egg buiten bereik: eronder, want boven hem houdt het beeld op)
    // (de Huge Bomb raakt ze allemaal tegelijk: over ze heen, want erboven komen hun eigen tagjes)
    let x = at ? at.x : up ? this.foeHome.x - 22 : c0.x, y = at ? at.y : up ? this.foeHome.y + 18 : c0.y - (spr === this.foe && this.aeroAt === 'crash' ? 26 : this.bombing && this.tankGun && spr !== this.foe ? 20 : 40);
    const prev = this.lastCallout;
    if (prev && prev.c.active && this.time.now - prev.at < 1100) {
      this.tweens.killTweensOf(prev.c);
      this.tweens.add({ targets: prev.c, y: prev.c.y - 22, alpha: 0, duration: 380, ease: 'Sine.easeOut', onComplete: () => prev.c.destroy() });
    }
    // (op de HUD-camera: dan ligt hij boven de tas en de buff-tegels; tijdens een aanval staat de camera op het hele veld)
    const hudOn = this.cam.hud.alpha > 0.5;
    if (this.stage && hudOn) ({ x, y } = this.cam.toScreen(x, y));
    const c = (hudOn ? markHud : markField)(calloutWord(this, word, col).setDepth(58).setScale(2.6).setAlpha(0));
    // (hij blijft op 1,15x staan; links in het veld van de Hyper Eggrobo hangt de meter)
    const half = c.getBounds().width / 2.6 / 2, wide = half * 1.15 + 4, left = this.stage ? 28 : 0;
    // (een hoge boss: rechts boven hem liggen je items, dus een woord op die hoogte schuift naar links; een lang woord zakt eronder)
    const high = this.tallFoe() && spr === this.foe && y < 84;
    c.setPosition(Phaser.Math.Clamp(high && half < 90 ? Math.min(x, this.foeHome.x + 32 - half) : x, left + wide, W - wide), Math.max(high && half >= 90 ? 84 : 24, y));
    this.lastCallout = { c, at: this.time.now };
    this.tweens.chain({ targets: c, tweens: [
      { scale: 0.9, alpha: 1, duration: 110, ease: 'Quad.easeIn' },
      { scale: 1.15, duration: 140, ease: 'Back.easeOut' },
      { y: c.y - 16, alpha: 0, duration: 600, delay: 380, ease: 'Sine.easeIn' },
    ], onComplete: () => c.destroy() });
    if (sparkle) this.time.delayedCall(110, () => {
      for (let i = 0; i < 5; i++) {
        const sp = (hudOn ? markHud : markField)(this.add.sprite(c.x + Phaser.Math.Between(-52, 52), c.y + Phaser.Math.Between(-12, 10), 'ui', 'sparkle_0').setDepth(59)).play({ key: 'sparkle', delay: i * 45 });
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      }
    });
  }
  /** de sprite van een fighter (ook in een duo) */
  private sprOf(f: Fighter) {
    const sl = [...this.heroSlots, ...this.foeSlots].find(x => x.f === f);
    if (sl) return sl.spr;
    return this.party.includes(f) ? this.hero : this.foe;
  }
  /** de HP-box van een fighter (ook in een duo) */
  private boxOf(f: Fighter) {
    const sl = [...this.heroSlots, ...this.foeSlots].find(x => x.f === f);
    if (sl) return sl.box;
    return this.party.includes(f) ? this.pBox : this.eBox;
  }
  /**
   * Waar pops boven iemand komen: boven de plek waar hij normaal staat, niet waar hij net heen sprong
   * (Knuckle Punch: anders vliegen de ATK-tagjes boven de zwevende vijand uit beeld).
   */
  private popTop(spr: Phaser.GameObjects.Sprite) {
    const sl = [...this.heroSlots, ...this.foeSlots].find(x => x.spr === spr);
    const home = sl ? sl.home : spr === this.hero ? this.heroHome : spr === this.foe ? this.foeHome : { x: spr.x, y: spr.y };
    // (in een blok ijs: boven het blok, maar niet over het HP-vak van de vijand linksboven)
    if (spr === this.hero && this.trapped()) return { x: home.x, y: Math.max(ICE_LID, home.y - blockHeight(this.player) * spr.scaleY - 14) };
    return { x: home.x, y: home.y - this.bodyHeight(spr) - 14 };
  }
  /** Staat er nu een hoge boss? (de Egg Totem altijd, de Egg Cube zolang er speelgoed op zijn veer staat) */
  private tallFoe() { return !!this.machine?.tall && !this.duo && this.bodyHeight(this.foe) > 80; }
  /** Een hoge boss: boven hem hangen de ringen en je items, dus daar komen de woorden links naast hem, onder elkaar. Hangt de Aero Egg boven, dan eronder. */
  private besideTop(spr: Phaser.GameObjects.Sprite) {
    // (de Hyper Eggrobo: boven elke vuist hangt zijn kaartje, dus daar aan de kant van je held; en naast Eggman's cockpit)
    const fist = this.fisted ? this.foeSlots.find(sl => sl.spr === spr) : undefined;
    if (fist) return { x: fist.home.x - Math.sign(fist.home.x - this.heroHome.x) * 96, y: fist.home.y - 62 };
    if (spr !== this.foe) return undefined;
    if (this.stage) return { x: this.foeHome.x + 92, y: 72 };
    // (en ligt hij neergestort op zijn platform, dan links van hem: boven hem staat KNOCKED DOWN!)
    // (links van de Egg Saucer hangt zijn hand, dus daar rechts)
    if (this.saucerArm) return { x: this.foeHome.x + 82, y: this.foeHome.y - 60 };
    return this.tallFoe() ? { x: this.foeHome.x - 84, y: this.foeHome.y - 62 } : this.aeroAt === 'high' ? { x: this.foeHome.x - 22, y: this.foeHome.y + 38 } : this.aeroAt === 'crash' ? { x: this.foeHome.x - 104, y: this.foeHome.y - 52 } : undefined;
  }
  /** de woorden die nu boven een sprite staan: hun hoogte op het veld */
  private popRows = new Map<Phaser.GameObjects.Sprite, Array<{ y: number }>>();
  /** Een vrije plek voor het volgende woord boven een sprite: boven de woorden die er al staan, en past dat niet meer dan eronder. */
  private popSpot(spr: Phaser.GameObjects.Sprite, up = 0) {
    const rows = this.popRows.get(spr) ?? [], beside = this.besideTop(spr), top = beside ?? this.popTop(spr);
    this.popRows.set(spr, rows);
    // boven het notenkastje / de sneeuwvlok (zone-effecten) beginnen de pops een rij hoger
    // (niet over de knoppen rechtsboven: in een duo hangen de items en ringen daar lager)
    // (op het grote veld van de Hyper Eggrobo telt hoe ver de camera staat: 16 pixels in beeld zijn van ver 32 in het veld)
    const view = this.stage && this.cam.home, gap = view ? 16 / view.z : 16;
    const lid = view ? view.y + (34 - H / 2) / view.z : this.duo && top.x > 280 ? 48 : spr === this.hero && this.trapped() ? ICE_LID : 34, base = beside ? top.y : Math.max(lid, top.y - up);
    const free = (y: number) => rows.every(r => Math.abs(r.y - y) >= gap);
    let y = base;
    while (!beside && y >= lid && !free(y)) y -= gap;
    if (beside || y < lid) for (y = base; !free(y);) y += gap;
    const row = { y };
    rows.push(row);
    return {
      x: top.x, y, lid: view ? 34 : lid,
      leave: () => { const i = rows.indexOf(row); if (i >= 0) rows.splice(i, 1); },
      // omhoog wegzweven kan alleen als er niks boven staat, geen ander woord en geen HP-vak (en dan houdt hij onderweg ook die ruimte bezet)
      rise: () => { if (y - 14 < lid || rows.some(r => r !== row && r.y < y && y - r.y < 32)) return false; row.y = y - 7; return true; },
    };
  }
  /** de pops die nu in beeld zijn: die gaan weg zodra het party-scherm opengaat (anders zweven ze over de kaarten) */
  private pops = new Set<Phaser.GameObjects.Container>();
  /** Een tagje dat boven een sprite plopt, even blijft staan en dan omhoog wegzweeft. `up` = zoveel hoger (als er een groot woord onder komt). */
  private popAbove(spr: Phaser.GameObjects.Sprite, obj: Phaser.GameObjects.Container, delay = 0, up = 0) {
    const { x, y, lid, leave, rise } = this.popSpot(spr, up), hop = this.hopX, half = obj.getBounds().width / 2;
    // op de HUD-camera (zoals de callouts): anders valt de pop van de achterste duo-vijand achter je tas.
    // Hij volgt elke frame de veld-camera (zoom/pan), zodat hij boven de fighter blijft staan.
    const hudOn = this.cam.hud.alpha > 0.5;
    const lift = { v: 0 };
    const place = () => {
      if (!obj.active) return;
      // (een los woord zweeft niet voor het INFO-paneel of je stats)
      obj.setVisible(!this.enemyPanel.open && !this.statsLayer.visible);
      if (!hudOn) { obj.y = y - lift.v; return; }
      const p = this.cam.toScreen(spr === this.hero ? x + this.hopX - hop : x, y);
      // (Hyper Eggrobo: een lang woord blijft helemaal in beeld)
      if (this.stage && p.x > 0 && p.x < W) p.x = Phaser.Math.Clamp(p.x, half + 4, W - half - 4);
      obj.setPosition(p.x, Math.max(lid, p.y) - lift.v);
    };
    (hudOn ? markHud : markField)(obj.setPosition(x, y).setScale(0).setDepth(hudOn ? 57 : 39));
    this.pops.add(obj);
    place();
    const stop = () => { this.events.off('update', place); };
    this.events.on('update', place);
    this.events.once('shutdown', stop);
    const done = () => { stop(); this.events.off('shutdown', stop); this.pops.delete(obj); obj.destroy(); leave(); };
    this.tweens.chain({ targets: obj, tweens: [
      { scale: 1.15, duration: 140, delay, ease: 'Back.easeOut' },
      { scale: 1, duration: 90 },
      { alpha: 0, duration: 320, delay: 900, ease: 'Sine.easeIn' },
    ], onComplete: done });
    // (staat er nog een woord boven, dan vervaagt hij op zijn plek: anders schuift hij erdoorheen)
    this.time.delayedCall(delay + 140 + 90 + 900, () => { if (obj.active && rise()) this.tweens.add({ targets: lift, v: 14, duration: 320, ease: 'Sine.easeIn' }); });
  }
  /** kort woord boven een fighter (HALF, FREE!, HUNG ON!) */
  private popWord(f: Fighter, word: string, col: string) { this.log.word(f, word, col); this.popAbove(this.sprOf(f), wordTag(this, word, col)); }

  /** Grote "MISS" (of een ander woord) die even opspringt naast het doelwit en dan vervaagt. */
  private popMiss(x: number, y: number, word = 'MISS') {
    const t = this.onScreen(this.add.text(x, y, word, {
      fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#0a1450', strokeThickness: 5, align: 'center',
    }).setOrigin(0.5).setDepth(25).setScale(0.4));
    y = t.y;
    this.tweens.add({ targets: t, scale: 1, y: y - 10, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: y - 22, delay: 750, duration: 350, onComplete: () => t.destroy() });
  }

  /**
   * Sonic ontwijkt: op het moment van de klap schiet hij als blauwe bal schuin naar achteren, met nabeelden,
   * een witte flits op de plek waar hij stond en snelheidsstrepen. Daarna landt hij weer op zijn plek.
   */
  /** Waar een sprite hoort te staan (zijn plek op het platform), los van waar hij nu toevallig is. */
  private homeOf(spr: Phaser.GameObjects.Sprite) {
    const sl = [...this.heroSlots, ...this.foeSlots].find(x => x.spr === spr);
    return sl ? sl.home : spr === this.hero ? this.heroHome : spr === this.foe ? this.foeHome : undefined;
  }

  /** wie er nu aan het ontwijken is (een move die mist hoeft hem dan niet terug te zetten: dat doet hij zelf) */
  private dodging = new Set<Phaser.GameObjects.Sprite>();
  private async dodgeFx(spr: Phaser.GameObjects.Sprite, f: Fighter, away: number) {
    this.dodging.add(spr);
    // (terug naar zijn plek, niet naar waar hij nu is: begon een tweede ontwijk terwijl hij nog in de lucht hing,
    // dan landde hij in de lucht; Duncan zag Sonic na het dodgen zweven)
    const home = this.homeOf(spr);
    const x0 = home?.x ?? spr.x, y0 = home?.y ?? spr.y, sx = spr.scaleX, sy = spr.scaleY;
    const c = this.center(spr);
    audio.sfx('dash', { volume: 0.7 });
    // witte flits van zijn silhouet, die uitdijt (hier stond hij net nog)
    const flash = this.add.sprite(x0, y0, spr.texture.key, spr.frame.name).setOrigin(0.5, 1).setScale(sx, sy)
      .setFlipX(spr.flipX).setTintFill(0xffffff).setAlpha(0.9).setDepth(spr.depth + 1);
    this.tweens.add({ targets: flash, alpha: 0, scaleX: sx * 1.35, scaleY: sy * 1.2, duration: 280, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    shockwave(this, c.x, c.y, 0x6ad8ff, 30, 240);
    // snelheidsstrepen die de andere kant op flitsen
    for (let i = 0; i < 7; i++) {
      const y = c.y + Phaser.Math.Between(-30, 26);
      const len = Phaser.Math.Between(28, 64);
      const line = this.add.image(x0 - away * 10, y, 'px').setOrigin(away > 0 ? 1 : 0, 0.5).setDisplaySize(len, i % 3 ? 1 : 2)
        .setTint(i % 2 ? 0xffffff : 0x8af0ff).setAlpha(0.9).setDepth(spr.depth - 1).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: line, x: line.x + away * Phaser.Math.Between(50, 90), alpha: 0, duration: 220, delay: i * 18, ease: 'Quad.easeOut', onComplete: () => line.destroy() });
    }
    // nabeelden langs zijn pad
    const trail = this.time.addEvent({ delay: 22, repeat: 14, callback: () => this.ghost(spr, Math.random() < 0.5 ? 0x6ad8ff : 0x3a6aff) });
    if (this.anims.exists(f.anim('spin'))) spr.play(f.anim('spin'));
    // DODGE!
    const t = this.onScreen(this.add.text(x0 - away * 4, y0 - this.bodyHeight(spr) - 6, 'DODGE!', {
      fontFamily: FONT, fontSize: '16px', color: '#8af0ff', stroke: '#0a1450', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(25).setScale(0.3).setAngle(-6 * away));
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 16, delay: 700, duration: 350, onComplete: () => t.destroy() });
    // wegschieten (schuin naar achteren en omhoog), even hangen met een glinster, terug en landen
    await this.tween({ targets: spr, x: x0 + away * 46, y: y0 - 34, duration: 120, ease: 'Quad.easeOut' });
    const apex = this.center(spr);
    for (let i = 0; i < 4; i++) {
      const st = this.add.image(apex.x, apex.y, 'star').setTint(0xcff6ff).setDepth(spr.depth + 1).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      this.tweens.add({ targets: st, x: apex.x + Math.cos(a) * 18, y: apex.y + Math.sin(a) * 18, scale: 0.2, alpha: 0, duration: 260, onComplete: () => st.destroy() });
    }
    await this.wait(110);
    await this.tween({ targets: spr, x: x0, y: y0, duration: 190, ease: 'Quad.easeIn' });
    trail.remove();
    spr.setPosition(x0, y0);
    this.dodging.delete(spr);
    if (!f.fainted) spr.play(f.anim('idle'));
    this.land(spr, sx);
  }

  /** Geraakt: de sprite flitst twee keer helemaal wit (zoals in Sonic Battle en Pokémon); een tint die hij had (bevroren) komt terug. */
  private hitFlash(target: Phaser.GameObjects.Sprite) {
    const times = [55, 45, 55];
    return new Promise<void>(resolve => {
      let i = 0;
      const next = () => {
        if (!target.active) { resolve(); return; }
        if (i === times.length) { resolve(); return; }
        this.whiteFlash(target, i % 2 === 0);
        if (i === times.length - 1) this.time.delayedCall(times[i++], () => { this.whiteFlash(target, false); next(); });
        else this.time.delayedCall(times[i++], next);
      };
      next();
    });
  }

  /**
   * Sprite wit maken (on) of terug (off). Telt mee hoeveel flitsen er tegelijk lopen (snelle klappen achter elkaar,
   * het impact-frame) en onthoudt de echte kleur alleen bij de eerste; pas als de laatste klaar is komt die terug.
   * Zo raakt een bevroren sprite zijn blauwe tint niet kwijt.
   */
  private whiteFlash(s: Phaser.GameObjects.Sprite, on: boolean) {
    if (!s.active) return;
    const n: number = s.getData('whiteN') ?? 0;
    if (on) {
      if (n === 0) s.setData('whiteBase', s.isTinted && !s.tintFill ? s.tintTopLeft : undefined);
      s.setData('whiteN', n + 1);
      s.setTintFill(0xffffff);
      return;
    }
    if (n === 0) return;
    s.setData('whiteN', n - 1);
    if (n - 1 > 0) return;
    const base = s.getData('whiteBase') as number | undefined;
    if (base !== undefined) s.setTint(base); else s.clearTint();
  }

  /**
   * Crit of super effective klap van jouw team: een impact-frame zoals in anime en vechtgames. Heel even wordt het
   * veld donker en zijn aanvaller en doelwit witte silhouetten, dan knalt er een dubbele schokgolf (Sonic Advance 3) uit.
   * Een crit krijgt er actielijnen bij die naar het doelwit schieten, duurt iets langer en heeft gouden ringen.
   * Loopt op echte tijd, zodat het samenvalt met de hit-stop.
   */
  private bigHitFx(x: number, y: number, aSpr: Phaser.GameObjects.Sprite, tSpr: Phaser.GameObjects.Sprite, crit: boolean) {
    const anim = crit ? 'sa_ring_gold' : 'sa_ring';
    const ring = (scale: number, alpha: number, delay: number) => {
      const sp = this.add.sprite(x, y, 'safx', crit ? 8 : 0).setScale(scale).setAlpha(alpha).setDepth(17).setVisible(false);
      this.time.delayedCall(delay, () => { if (sp.active) sp.setVisible(true).play({ key: anim, repeat: 0 }); });
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    };
    // Screen Flashes uit (Settings): geen donker frame, actielijnen of witte silhouetten, alleen de schokgolf
    const flashes = settings.flashes === 0;
    const seen = this.stage ? this.cam.area : { x: 0, y: 0, w: W, h: H }, edge = this.stage ? 60 : 0;
    const dark = flashes ? this.add.rectangle(seen.x - edge, seen.y - edge, seen.w + edge * 2, seen.h + edge * 2, 0x05061a, 0.85).setOrigin(0).setDepth(3.5) : undefined;
    const lines = crit && flashes ? this.add.graphics().setDepth(3.6) : undefined;
    if (lines) { this.drawSpeedLines(lines, x, y); window.setTimeout(() => { if (lines.active) this.drawSpeedLines(lines, x, y); }, 70); }
    const sprs = flashes ? [aSpr, tSpr].filter(s => s.active) : [];
    sprs.forEach(s => this.whiteFlash(s, true));
    window.setTimeout(() => {
      dark?.destroy();
      lines?.destroy();
      sprs.forEach(s => this.whiteFlash(s, false));
      if (!this.sys.isActive()) return;
      ring(crit ? 2.8 : 2.4, 1, 0);
      ring(crit ? 3.8 : 3.2, 0.55, 60);
      if (crit) ring(4.6, 0.3, 120);
    }, crit ? 150 : 110);
  }

  /** Anime-actielijnen: witte spieën vanaf de rand van het beeld die naar (x, y) toe wijzen, in hele pixels. */
  private drawSpeedLines(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    g.clear();
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.18;
      const inner = 34 + Math.random() * 36;      // waar de punt stopt, rond het doelwit
      const outer = 320;
      const half = (0.012 + Math.random() * 0.02);  // halve breedte van de spie (hoek)
      const tip = { x: Math.round(x + Math.cos(a) * inner), y: Math.round(y + Math.sin(a) * inner) };
      const p1 = { x: Math.round(x + Math.cos(a - half) * outer), y: Math.round(y + Math.sin(a - half) * outer) };
      const p2 = { x: Math.round(x + Math.cos(a + half) * outer), y: Math.round(y + Math.sin(a + half) * outer) };
      g.fillStyle(i % 3 === 0 ? 0xfff2a0 : 0xffffff, 0.9).fillTriangle(tip.x, tip.y, p1.x, p1.y, p2.x, p2.y);
    }
  }

  /** Midden van een sprite (origin zit onderaan). */
  /**
   * Hoe hoog iemand er echt uitziet. Character-atlassen hebben vaste cellen zo hoog als het grootste frame
   * (Knuckles' vuurpunch), dus displayHeight is daar te veel: dan rekenen we met een vaste lichaamshoogte.
   */
  private bodyHeight(s: Phaser.GameObjects.Sprite) {
    return CHARACTER_TEXTURES.has(s.texture.key) ? CHARACTER_BODY * s.scaleY : s.displayHeight;
  }
  private center(s: Phaser.GameObjects.Sprite) {
    // (de Aero Egg: zijn staart hangt rechtsonder, dus het midden van de machine zelf zit linksboven)
    if (s === this.foe && this.machine?.key === 'aero') return { x: s.x - 20, y: s.y - 42 };
    // (de vuisten van de Hyper Eggrobo, en Eggman in zijn cockpit: precies het midden)
    if (s.texture.key === 'hyperrobo') return { x: s.x, y: s.y - 47 };
    return { x: s.x, y: s.y - (CHARACTER_TEXTURES.has(s.texture.key) ? this.bodyHeight(s) * 0.45 : s.displayHeight * 0.4) };
  }

  // ---------------------------------------------------------------- flow
  // ---------------------------------------------------------------- rank per wave (data/ranks.ts)
  /** De par van dit gevecht; Time Attack: een beurt langer. */
  private parNow() {
    const kind: FightKind = isFinalWave(this.wave) ? 'final' : isMainBossWave(this.wave) ? 'mainBoss'
      : isBossWave(this.wave) || this.rv.ruby || this.alarmWave ? 'boss' : this.rival ? 'rival' : this.duo ? 'duo' : this.elite ? 'elite' : 'normal';
    // (een Eggman-boss met een eigen regel heeft zijn eigen par: opladen en repareren kost beurten)
    const rule = this.enemy?.rule ?? this.foeSlots.find(sl => sl.f.rule)?.f.rule;
    return (rule ? BOSS_RULES[rule.id].par : parFor(kind, this.wave)) + (this.hasRelic('timeAttack') ? TIME_ATTACK_PAR : 0);
  }
  /** Ging er deze wave iemand KO (ook als hij weer op de been is geholpen)? */
  private koThisWave() { return this.waveKO || this.party.some(f => f.fainted && this.aliveAtStart.has(f)); }
  /** Nieuwe beurt: de beurt die eraan komt op de meter, en is de par al voorbij? */
  private rankTick() {
    if (!this.meter) return;
    const par = this.parNow(), next = this.rv.turns + 1;
    this.meter.turn(next, par);
    this.meter.set(waveRank({ turns: next, par, hurt: this.waveHurt, ko: this.koThisWave(), duo: this.waveDuo }));
  }
  /**
   * De vijand raakte iemand van je team (een klap, zijn stekels of een weerkaatsing): geen S meer. Alleen echte schade van
   * de vijand telt (Duncan): gif en andere statussen niet, en zone-effecten zoals de gachapop of de hitte ook niet. Een KO
   * (ook door frostbite) is meteen een C, zie rankKO.
   */
  private rankHurt() {
    if (this.waveHurt) return;
    this.waveHurt = true;
    this.meter?.set(waveRank({ turns: this.rv.turns, par: this.parNow(), hurt: true, ko: this.koThisWave(), duo: this.waveDuo }));
  }
  private rankKO() {
    this.waveKO = true;
    this.meter?.set('C');
  }
  /** Het SCORE-venster (klik op de meter, of P): alle ranks met wat je ervoor moet doen, en je ranks van deze zone. */
  private openScore() {
    if (!this.meter || !this.canOpenWindow()) return;
    this.closePanels();
    const w = scoreWindow(this, { duo: this.waveDuo, par: this.parNow(), zone: [...this.zoneRanks], now: this.meter.current }, () => { this.relicPick = undefined; });
    this.relicPick = { info: true, key: w.key };
  }
  /** de zone-uitslag (GOT THROUGH) staat in beeld */
  private resultsOpen = false;
  /** Een zone is klaar: de uitslag en de rings erbij, vóór de Sonic Factory. Wild x1.5, Shovel Claw x1.2, Light Shield x1.1. */
  private async payZone() {
    const ranks = this.zoneRanks, zone = Math.ceil((this.wave - 1) / 10);
    const cleared = zoneForWave(this.wave - 1, this.zoneOrder);
    const wild = this.wildZones.includes(cleared.id), shovel = this.hasRelic('shovelClaw'), light = this.hasRelic('lightShield') && zone > 1;
    const mult = (wild ? WILD.rings : 1) * (shovel ? 1.2 : 1) * (light ? 1.1 : 1);
    // (de tabjes op GOT THROUGH: WILD in het rood, een relic in zijn eigen kleur)
    const relicTab = (id: string, label: string, short: string) => { const [top, bottom] = relicColors(RELICS[id]); return { label, short, top, bottom }; };
    const mults = [
      ...(wild ? [{ label: `WILD x${WILD.rings}`, short: `WILD x${WILD.rings}`, top: KIT.red, bottom: KIT.redDark }] : []),
      ...(shovel ? [relicTab('shovelClaw', 'SHOVEL CLAW x1.2', 'SHOVEL x1.2')] : []),
      ...(light ? [relicTab('lightShield', 'LIGHT SHIELD x1.1', 'LIGHT x1.1')] : []),
    ];
    const pay = zonePay(ranks, zone, this.rings, mult);
    this.cmdLayer.setVisible(false);
    this.pointer.setVisible(false);
    this.meter?.setVisible(false);
    // (zolang de uitslag staat, doen de toetsen van het gevecht niks: zoneResults luistert zelf naar Z)
    this.resultsOpen = true;
    await zoneResults(this, { leader: this.player.def.id, zoneName: cleared.name, firstWave: this.wave - ranks.length, ranks: [...ranks], pay, mults });
    this.resultsOpen = false;
    this.meter?.setVisible(true);
    this.rings += pay.total;
    this.ringText.setText(`${this.rings}`);
    await this.tip('zoneRank');
    this.zoneRanks = [];
    this.autoSave();
  }

  /** Auto-save: de run zoals hij nu is, zodat je na het sluiten verder kunt bij deze wave. */
  private autoSave(wave = this.wave) {
    if (this.tutorialMode) return; // oefenen telt niet
    saveRun({
      wave, rings: this.rings, emeralds: this.emeralds, expShare: this.expShare,
      bag: { ...this.bag }, rivalsMet: [...this.rivalsMet], lastRivalCounter: this.lastRivalCounter, relics: [...this.relics], relicState: { ...this.relicState }, zoneCalm: this.zoneCalm || undefined, wild: this.wildZones.length ? [...this.wildZones] : undefined, routeStep: this.routeStep >= 0 ? this.routeStep : undefined, buffs: { ...this.buffs }, zoneOrder: [...this.zoneOrder], zoneBosses: [...this.zoneBosses], seed: this.seed, timeMs: Date.now() - this.runStart,
      active: Math.max(0, this.party.indexOf(this.player)), party: this.party.map(fighterToSave), teamGauge: this.teamGauge, zoneRanks: [...this.zoneRanks],
      // waar Continue je neerzet: de Sonic Factory van het begin, of meteen het gevecht (de Factory van deze wave was al)
      startHub: this.inStartHub || undefined, hubDone: wave === this.wave && this.hubDone ? true : undefined,
    });
  }

  private async startWave() {
    this.enemyPanel.reset();
    // (Continue na Save & Quit in het gevecht: de Sonic Factory van deze wave sla je over, je gaat meteen dat gevecht weer in)
    const skipHub = this.resumeInBattle;
    this.resumeInBattle = false;
    this.hubDone = skipHub;
    this.autoSave();
    this.skipUsed = false;
    this.showSoloGauge();
    // zelfde seed + wave = zelfde vijand na Save & Quit
    this.wr = this.rng(STREAM.wave);
    this.sr = this.rng(STREAM.waveStart);
    this.menu = 'busy';
    this.clearStage();
    this.log.reset();
    this.cam.reset(300);
    // nieuwe zone (of de eindbaas): eerst de Sonic Factory, waar je de volgende zone kiest
    const trip = this.tutorialMode || skipHub ? undefined : mapTripFor(this.wave, this.zoneOrder);
    // een zone is klaar: eerst de uitslag (ranks, RANK BONUS, RING BANK), dan pas de Sonic Factory
    if (trip && this.zoneRanks.length) await this.payZone();
    if (trip) {
      // routes: na Leaf Forest kies je de volgende zone (1 Calm, 1 Wild); met maar één open zone geen keuze
      const opts = trip.to === 'final' || this.routeStep === trip.step ? [] : routeOptions(this.zoneOrder, trip.step, this.rng(STREAM.route));
      if (opts.length > 1) {
        const pick = (await this.showMap(trip.from, trip.to, trip.step, opts)) ?? opts[0];
        this.zoneOrder = applyRouteChoice(this.zoneOrder, trip.step, pick.zone);
        if (pick.wild && !this.wildZones.includes(pick.zone)) this.wildZones.push(pick.zone);
        this.routeStep = trip.step;
        this.autoSave();
      } else {
        if (opts.length === 1) this.zoneOrder = applyRouteChoice(this.zoneOrder, trip.step, opts[0].zone);
        await this.showMap(trip.from, this.zoneOrder[trip.step] ?? trip.to, trip.step);
      }
      // de Factory is geweest: Save & Quit vanaf nu = Continue gaat meteen dit gevecht in
      this.hubDone = true;
      this.autoSave();
    }
    // na de kaart is het scherm al dicht (de Heroes-panelen vegen dicht over de kaart): zoneIntro hieronder gaat
    // verder vanaf dat dichte scherm; komt er geen zone-titel (de eindbaas), dan vegen ze alleen open
    if (trip && (this.tutorialMode || waveInZone(this.wave) !== 1)) await heroesReveal(this, battleTimeScale());
    // nieuwe zone: de Sonic Heroes-wipe (de achtergrond wisselt als het scherm dicht is)
    if (!this.tutorialMode && waveInZone(this.wave) === 1) {
      const z = zoneForWave(this.wave, this.zoneOrder);
      const covered = !!trip || this.fromHub;
      this.fromHub = false;
      await zoneIntro(this, z.name, Math.floor((this.wave - 1) / 10) + 1, this.wave, battleTimeScale(), () => this.setBackdrop(z.backdrop, 0), covered);
    }
    // nieuwe wave: het bord draait terug van het peace-handje naar wie er vecht
    void this.goalSign(this.player.def.id);
    this.foeFled = false;
    // stun, gif, ijs en verlaagde stats blijven aan je character hangen (ook op de bank en de volgende wave),
    // tot een Cure Ring of de zone-boss
    this.party.forEach(f => {
      f.evade = 0;
      f.psychoDone = false;
      if (isGuardian(f)) f.stages.atk = Math.min(0, f.stages.atk);   // Guardian: zijn ATK uit klappen geldt per wave
      // Fighting Gloves: de DEF uit klappen geldt ook per wave
      if (f.glovesDef) { f.stages.def -= f.glovesDef; f.glovesDef = 0; }
      f.windup = ''; f.guarding = false; f.lastMove = '';
      f.note = undefined; f.noteOff = false;
    });
    for (const f of this.encoreNow) f.notes = [];
    this.encoreNow.clear();
    this.stunUsed.clear();
    this.gift = 0;
    this.teamGuard = 0;
    this.tagged = false;
    this.treasure = false;
    this.itemsUsed = 0;
    this.waveShield = this.buffs.shieldWaves > 0;
    if (this.waveShield) this.buffs.shieldWaves--;
    this.dodgeFirst = this.buffs.dodgeNext || this.buffs.dodgeWaves > 0;
    this.buffs.dodgeNext = false;
    if (this.buffs.dodgeWaves > 0) this.buffs.dodgeWaves--;
    this.waveMagnet = this.buffs.magnetWaves > 0;
    if (this.waveMagnet) this.buffs.magnetWaves--;
    // Eggman Alarm: deze wave een zone-boss (niet op een boss- of rival-wave: dan schuift hij door)
    this.alarmWave = this.buffs.eliteNext && !isBossWave(this.wave) && !isEliteWave(this.wave);
    if (this.alarmWave) this.buffs.eliteNext = false;
    this.rv = { speedShoes: true, spring: true, melody: true, timeStone: true, powerGloves: true, turns: 0, ruby: false, lightShield: true, flame: true, shield: false, goggles: true };
    this.timeStopped.clear();
    this.gloveSpringFor = undefined;
    if (this.alarmWave && !this.tutorialMode && !this.forceFoe) this.rv.ruby = true;
    // rank: nieuwe wave, de meter weer vol (de par volgt bij de eerste beurt, als de vijand er is)
    this.waveHurt = false;
    this.waveKO = false;
    this.waveDuo = false;
    this.aliveAtStart = new Set(this.party.filter(f => !f.fainted));
    this.meter?.reset(PAR.normal);
    this.updateShield();
    this.pointer.setVisible(false);
    this.cmdLayer.setVisible(false);
    this.msg.setVisible(true).setText('');
    // vijand-box pas tonen als de vijand er is; jouw box meteen gevuld
    this.eBox.root.setAlpha(0);
    this.setBox(this.pBox, this.player, false);
    const zone = zoneForWave(this.wave, this.zoneOrder);
    const boss = isBossWave(this.wave);
    // rivals: vaak op waves die op 5 eindigen, en later soms ook op een gewone wave
    // wave 90: de laatste boss, Super Egg Robo Z (dan nooit een rival)
    const finalBoss = boss && isFinalWave(this.wave) && !this.tutorialMode && !this.forceFoe;
    // wave 5: altijd Emerl (de intro-rival), daarna de gewone rivals
    const emerlWave = !this.forceFoe && !this.tutorialMode && (this.wave === 5 || this.wave === 85);
    const rivalId = emerlWave ? EMERL : !this.forceFoe && !finalBoss && (this.forceRival || (!this.tutorialMode && this.wr() < rivalChance(this.wave) + this.challengeChance())) ? this.pickRival() : undefined;
    this.emerlUses = {};
    this.forceRival = false;
    this.rival = !!rivalId;
    if (this.rival) this.rv.ruby = false;
    const ruby = this.rv.ruby;
    // (elites zijn uit de game: wave 5 van elke zone is een rival, de Eggman Alarm geeft een zone-boss)
    const elite = false;
    this.elite = elite;
    // een speciaal gevecht krijgt de klassieke titelkaart (een gewone wave niet, anders wordt het te veel)
    if (!this.tutorialMode && waveInZone(this.wave) !== 1 && (boss || this.rival || elite)) {
      // (de eindbaas vecht niet meer in de zone van wave 81-89, maar in de Final Battle: zo heet hij ook bovenin)
      await waveCard(this, boss ? 'BOSS!' : this.rival ? 'RIVAL!' : 'ELITE!', this.wave, finalBoss ? 'Final Battle' : zone.name, battleTimeScale());
    }
    if (ruby) await waveCard(this, 'BOSS!', this.wave, zone.name, battleTimeScale());
    // main boss (wave 20, 40, ...): Eggman of Shadow; zone-boss: die van de zone
    const mainBoss = boss && isMainBossWave(this.wave) && !this.tutorialMode;
    const id = this.forceFoe ?? (this.tutorialMode ? 'beetle' : undefined) ?? rivalId ?? (finalBoss ? 'eggrobo' : mainBoss ? mainBossFor(this.wave, this.party.map(f => f.def.id), this.mainBossRoll) : boss ? zoneBossFor(this.wave, this.zoneBosses) : ruby ? extraZoneBoss(this.wave, this.zoneBosses, this.relicState.lastBoss, this.wr) : pickWith(zone.enemies, this.wr));
    // Emerl kopieert je leider (type, stats, moves) in zijn eigen sprites
    // (wave 85: een willekeurige teamgenoot, liefst niet je leider)
    if (id === EMERL) {
      const mates = this.party.filter(f => !f.fainted && f !== this.player);
      this.emerlCopy = this.wave <= 10 || !mates.length ? this.player : pickWith(mates, this.wr);
      FIGHTERS[EMERL] = emerlDef(this.emerlCopy.def.id);
    }
    // onthouden welke zone-boss je het laatst zag (een extra zone-boss is nooit dezelfde)
    if ((boss && !mainBoss && !finalBoss) || ruby) this.relicState.lastBoss = id;
    // vijanden stijgen ~0,65 level per wave; jij blijft dan net iets voor (bosses/elites +2, rivals op gelijk niveau)
    this.enemy = new Fighter(id, this.tutorialMode ? 3 : foeLevelFor(this.wave, boss || elite || ruby) + (rivalId ? rivalLevelBonus(this.wave) : 0));
    this.charFoe = isCharFoe(id);
    // badniks en bosses worden per zone sterker; rivals alleen via de moeilijkheid (zie foeMods / DIFF in zones.ts)
    if (!this.tutorialMode) {
      const m = foeMods(this.wave, this.charFoe ? 'rival' : boss || ruby ? 'boss' : 'badnik');
      this.enemy.statMult = m.stat; this.enemy.hpMult = m.hp; this.enemy.atkMult = m.atk; this.enemy.spdMult = m.spd;
      if (boss && id === INTRO_BOSS && this.wave <= 10) { this.enemy.hpMult *= INTRO_BOSS_MODS.hp; this.enemy.atkMult *= INTRO_BOSS_MODS.atk; }
      this.enemy.hp = this.enemy.maxHp;
    }
    // wie deze wave meevecht, krijgt de volle EXP
    this.waveFighters = new Set([this.player]);
    this.foeUltUsed = false;
    this.foeUltReady = false;
    this.ultStun = undefined;
    this.foeBless = 0;
    // boss-Shadow: meer HP; bosses krijgen schilden (stukken HP-balk)
    if (this.charFoe && boss) { applyFoeKit(this.enemy); const sm = shadowBossMods(this.wave); this.enemy.hpMult = sm.hp * foeMods(this.wave, 'boss').hp; this.enemy.atkMult *= sm.atk; this.enemy.hp = this.enemy.maxHp; }
    if (boss && !this.tutorialMode) this.enemy.segments = id === 'eggrobo' ? FINAL_BOSS_SHIELDS : mainBoss ? MAIN_BOSS_SHIELDS : ZONE_BOSS_SHIELDS;
    if (ruby) this.enemy.segments = ZONE_BOSS_SHIELDS;
    // (een boss wordt niet eindeloos taai: DEF hooguit +2, ATK en SPD tot +6)
    if (boss || ruby) this.enemy.stageCap = { def: BOSS_DEF_MAX };
    // elites krijgen een random extra eigenschap (Armored, Enraged, Regenerating, Swift)
    this.forceFoe = undefined;
    if (rivalId) {
      this.rivalsMet.push(rivalId); applyRival(this.enemy);
      // counter-trait tegen een random character uit je team (nooit dezelfde als bij de vorige rival)
      // (de rival in zone 1 is zachter: geen counter-trait en 2 levels lager)
      const c = this.wave <= 10 ? undefined : rivalCounter(this.party.map(f => f.def.id), this.lastRivalCounter, this.wr);
      if (c) { this.enemy.counters = [c]; this.lastRivalCounter = c; }
      if (this.wave <= 10) { this.enemy.level = Math.max(1, this.enemy.level - FIRST_RIVAL_LEVEL_DOWN); this.enemy.hp = this.enemy.maxHp; }
    }
    // Eggman's machine heeft een eigen regel (zie bossRules.ts), dus geen counter-trait
    const rule = id === 'eggman' && !this.tutorialMode ? ruleFor(zone.id) : undefined;
    this.discSaid = this.iceSaid = this.iceTold = this.warmTold = this.snowTold = this.ammoSaid = this.blownSaid = false;
    this.tankGun?.destroy();
    this.tankGun = undefined;
    this.tankKey = '';
    this.aeroTail?.destroy();
    this.aeroTail = undefined;
    this.aeroAt = 'low';
    this.clearGrip();
    for (const f of this.party) f.skyFoe = f.held = false;
    // (de Egg Chaser brengt zijn eigen kou mee: ligt de zone nog stil, dan begint hij meteen weer)
    this.coldBack = rule?.id === 'frostWheels' && this.zoneCalm > 0;
    if (this.coldBack) this.zoneCalm = 0;
    if (rule) { this.enemy.rule = startRule(rule.id); if (rule.shields) this.enemy.segments = rule.shields; if (rule.hp) { this.enemy.hpMult *= rule.hp; this.enemy.hp = this.enemy.maxHp; } }
    // Chaos Emerald Replica (Eggman): bosses en rivals een schild en een counter-trait extra
    if ((boss || ruby || rivalId) && !this.tutorialMode && this.hasRelic('emeraldReplica')) {
      this.enemy.segments += 1;
      // (geen Quick voor een boss met een eigen regel: zijn klap komt altijd na jouw move)
      const extra = (Object.keys(COUNTERS) as CounterId[]).filter(c => !this.enemy.has(c) && !(rule && c === 'quick'));
      if (extra.length) this.enemy.counters.push(pickWith(extra, this.wr));
    }
    // zone-bosses zijn type-neutraal zolang je maar 1 character hebt (anders is een boss voor sommigen onmogelijk)
    if (boss && BOSS_TYPE_NEUTRAL) this.enemy.typeOverride = this.player.type;
    // Eggman bouwt zijn Egg Mobile elke keer anders: een random type (anders is één type altijd sterk tegen hem),
    // maar een machine met een eigen regel heeft een vast type
    if (id === 'eggman') this.enemy.typeOverride = rule ? rule.type : pickWith(FIGHTER_TYPES, this.wr);
    // Eggman vecht in de machine van deze zone (Egg Hammer Tank II in Leaf Forest, ...)
    this.machine = id === 'eggman' && !this.tutorialMode ? machineFor(zone.id) : undefined;
    // (de boss heet naar zijn machine: "Egg Hammer Tank II", niet steeds "Dr. Eggman"; Eggman zelf praat nog wel)
    if (this.machine) { this.enemy.nameAs = this.machine.name; this.enemy.boxAs = this.machine.boxName; }
    if (this.machine) {
      const m = this.machine;
      (this.enemy as { def: FighterDef }).def = { ...this.enemy.def, atlas: 'eggbosses', animPrefix: `eb_${m.key}`, scale: m.scale, facesRight: false, hover: m.hover };
    }
    // Super Egg Robo Z begint als POWER, en wordt per fase het type dat wint van je beste held (It Learns)
    if (id === 'eggrobo') {
      startLearning(this.enemy);
      this.enemy.hpMult = FINAL_BOSS_HP; this.enemy.atkMult = FINAL_BOSS_ATK; this.enemy.hp = this.enemy.maxHp;
    }

    // Wild zone: vijanden sterker (ook rivals en de boss), rivals een schild extra
    const wild = this.isWild();
    if (wild) {
      this.enemy.hpMult *= WILD.foeHp; this.enemy.atkMult *= WILD.foeAtk; this.enemy.hp = this.enemy.maxHp;
      if (this.rival) this.enemy.segments += WILD.rivalShields;
    }
    // duo battle: een tweede vijand uit de zone (niet bij bosses, rivals, elites of in de tutorial)
    this.duo = false;
    // (geen duo als er een extra zone-boss komt: Phantom Ruby / Eggman Alarm; bosses zijn in een duo te zwak)
    const canDuo = !boss && !ruby && !this.rival && !elite && !this.tutorialMode && this.party.filter(f => !f.fainted).length >= 2;
    const duoNow = canDuo && (this.forceDuo || this.duoRoll() < duoChance(this.wave) * (wild ? WILD.duo : 1) * (this.buffs.signal > 0 ? SIGNAL_DUO : 1));
    this.forceDuo = false;
    let duoSecond: Fighter | undefined;
    // Egg Hammer Tank II: ook een 2 tegen 2, met de hamer als eigen vijand (de rank blijft die van een main boss)
    if (rule?.id === 'knockOff') {
      duoSecond = startHammerTank(this.enemy, this.party.filter(f => !f.fainted).length, this.enemy.segments - MAIN_BOSS_SHIELDS);
      this.duo = true;
    } else if (duoNow) {
      duoSecond = new Fighter(pickWith(zone.enemies, this.wr), this.enemy.level);
      duoSecond.statMult = this.enemy.statMult; duoSecond.hpMult = this.enemy.hpMult; duoSecond.atkMult = this.enemy.atkMult; duoSecond.spdMult = this.enemy.spdMult;
      // minder max-HP (zo duurt een duo niet twee keer zo lang), maar ze beginnen wel vol
      for (const f of [this.enemy, duoSecond]) { f.hpMult *= DUO_FOE_HP; f.hp = f.maxHp; }
      this.duo = true;
      this.waveDuo = true;
      this.meter?.reset(PAR.duo, true);
    }
    // vorige wave was een duo: is deze dat niet, dan loopt de partner nu weg (anders blijft hij staan)
    // (bij de Egg Hammer Tank II ook: voor een boss kies je altijd zelf wie er vechten)
    if (!this.duo || rule?.id === 'knockOff') await this.clearDuoLeftovers();

    // nieuwe zone: achtergrond wisselen + zone-titel; boss-wave: Chaos Angel
    const firstOfZone = waveInZone(this.wave) === 1;
    // main bosses in de ruimte: X-Zone (wave 20, 60) en XX (wave 40, 80, en altijd bij Shadow)
    // (Eggman in zijn machine vecht in de zone zelf, waar die machine thuishoort)
    const space = id === 'shadow' || this.wave % 40 === 0 ? 'xx' : 'xzone';
    this.setBackdrop(id === 'eggrobo' ? 'finalspace' : this.machine ? zone.backdrop : mainBoss ? space : boss || ruby ? 'chaosangel' : zone.backdrop, this.wave === 1 ? 0 : 600);
    // de eindbaas vecht zonder zone-effect (alleen jij tegen hem)
    this.applyZoneEffect(this.zoneCalm > 0 || id === 'eggrobo' ? undefined : zone.effect);
    audio.playMusic(id === 'eggrobo' ? 'finalboss' : id === 'eggman' ? 'eggman' : boss || ruby || this.rival ? 'boss' : (zone.backdrop as MusicKey));
    const zoneName = id === 'eggrobo' ? 'Final Battle' : zone.name;
    this.waveText.setText(`${zoneName} - Wave ${this.wave}`);
    this.hero.play(this.player.anim('idle'));
    // (de zone-titel staat in de Heroes-wipe aan het begin van de wave, zie zoneIntro)
    // (het zone-effect staat als chipje onder de wave-titel; hover geeft de uitleg)
    if (firstOfZone && zone.effect && !this.zoneCalm) await this.tip('zone');
    const d = this.enemy.def;
    this.waveText.setText(this.tutorialMode ? by('TUTORIAL  -  M: quit', `TUTORIAL  -  ${controls.name('m')}: quit`, 'TUTORIAL') : `${zoneName} - Wave ${this.wave}`);
    this.refreshWildTag();
    this.ringText.setText(`${this.rings}`);

    if (this.duo && duoSecond) { await this.duoIntro(duoSecond); return; }
    this.stopHover(this.foe);
    this.tweens.killTweensOf(this.foe);
    this.foeHome = { x: ENEMY_POS.x - (this.machine?.dx ?? 0), y: ENEMY_POS.y - (d.hover ?? 0) + (this.machine ? BOSS_PLATFORM.dy + this.machine.dy : 0) };
    this.aeroLow = { ...this.foeHome };
    // (de machines zetten hun eigen ankerpunt per frame; alle anderen staan met hun voeten op de grond)
    this.foe.setTexture(d.atlas).setOrigin(0.5, 1).setAlpha(1).setAngle(0).clearTint().setScale(d.scale)
      .setFlipX(!!d.facesRight).setPosition(W + 80, this.foeHome.y).setVisible(true);
    // zone bosses met een eigen opkomst (Gemerl start op): hij komt al binnen in het eerste frame daarvan
    const hasIntro = (boss || ruby) && !this.charFoe && this.anims.exists(this.enemy.anim('intro'));
    if (hasIntro) { this.foe.play(this.enemy.anim('intro')); this.foe.anims.pause(); }
    else this.foe.play(this.enemy.anim('idle'));
    this.eBox.root.setAlpha(0);
    this.setBox(this.eBox, this.enemy, false);
    this.setBox(this.pBox, this.player, false);
    this.hero.play(this.player.anim('idle'));

    if (this.rival && id === 'rouge') audio.voice('rougehi');
    const counting = this.freshRun ? this.raceCount() : undefined;
    this.freshRun = false;
    if (this.machine && this.enemy.rule?.id === 'frostWheels') await chaserEnter(this.machineCtx(() => {}, false), this.machine);
    else if (this.machine && this.enemy.rule?.id === 'bombingRun') await aeroEnter(this.aeroCtx(), this.machine);
    else if (this.machine && this.enemy.rule?.id === 'returnFire') await tankEnter(this.machineCtx(() => {}, false), this.machine, this.tankGun ??= new TankGun(this));
    else if (this.machine && this.enemy.rule?.id === 'bigHand') await saucerEnter(this.machineCtx(() => {}, false), this.machine, this.saucerArm ??= new SaucerArm(this));
    else await this.tween({ targets: this.foe, x: this.foeHome.x, duration: 700, ease: 'Cubic.easeOut' });
    await counting;
    // daarna de opkomst zelf, dan pas de idle
    if (hasIntro) {
      await this.playOnce(this.foe, this.enemy.anim('intro'));
      this.foe.play(this.enemy.anim('idle'));
    }
    this.startHover();
    this.tweens.add({ targets: this.eBox.root, alpha: 1, duration: 250 });
    if (boss) this.cameras.main.shake(300, 0.006);
    // (rivals en bosses: de Heroes-titelkaart staat er al; de oude rode banner met het hoofdje is weg)
    if (this.rival) { await this.rivalTalk('intro'); if (id === 'rouge') audio.voice('rougesee'); }
    else if (id === 'eggrobo') await this.finalTalk();
    if (id === 'shadow' && boss) audio.voice('shadowlaugh');
    else if (id === 'eggman') audio.voice('eggmanlaugh');
    const rt = this.rival && this.enemy.rivalTrait ? RIVAL_TRAITS[this.enemy.def.id] : undefined;
    // (rivals: de Heroes-kaarten en het gesprekje zeggen het al, geen extra "wants to battle"-melding)
    if (!this.rival) await this.say(id === 'shadow' && boss ? 'Shadow blocks the way! "Show me what you\'ve got."'
      : id === 'eggrobo' ? 'Super Egg Robo Z, Dr. Eggman\'s ultimate weapon, attacks!'
      : id === 'eggman' && this.machine ? `Dr. Eggman attacks in the ${this.machine.name}! (${this.enemy.type.toUpperCase()} type) "Hohoho! You won't get past me!"`
      : id === 'eggman' ? `Dr. Eggman appeared in a ${this.enemy.type.toUpperCase()} type Egg Mobile! "Hohoho! You won't get past me!"`
      : boss ? `Watch out! ${this.enemy.name} appeared!` : elite ? `A strong ${this.enemy.name} appeared!` : `A wild ${this.enemy.name} appeared!`, 500);
    // Eggman's boss met een eigen regel: die staat op een grote balk, en dan begint hij
    await this.ruleIntro();
    // rival-trait als kaartje in de rival-kleur (Head Start krijgt zijn kaartje op het moment zelf)
    await this.traitCard();
    if (id === EMERL && this.wave <= 10) await this.say(`Tails: "That robot... it's copying ${this.player.name}!"`, 600);
    else if (id === EMERL) {
      await this.say(`Tails: "Emerl is back! And now it's copying ${this.emerlCopy?.name ?? this.player.name}!"`, 600);
      // hij weet nog wat hij op wave 5 van je leerde
      const old = this.relicState.emerlMove;
      if (old && MOVES[old] && !this.enemy.moves.includes(old)) { this.enemy.extraMoves.push(old); await this.say(`Emerl still remembers ${MOVES[old].name}!`, 500); }
    }
    if (id === 'gemerl' && this.relicState.emerlMove && MOVES[this.relicState.emerlMove]) await this.say(`Gemerl remembers ${MOVES[this.relicState.emerlMove].name} from your fight with Emerl!`, 600);
    // (counter-traits: de paarse tags staan al bij de vijand, hover geeft de uitleg)
    this.updateCounterAuras();
    await this.relicWaveStart();
    // de start-relic: RELICS licht op (en een set die aangaat); NEW RELIC! stond al bij Tails in de Sonic Factory
    if (this.pendingRelic) { const p = this.pendingRelic; this.pendingRelic = undefined; await this.relicCards(p.id, p.before, p.quiet ? async () => undefined : undefined); }
    // Battle Style "Switch": voor elke wave (behalve de eerste) gratis wisselen
    // (Emerl kan niet bij je team: hij krijgt een eigen tip, de rival-tip komt bij de eerste rival die je kunt vrijspelen)
    if (this.rival && id === EMERL) await this.tip('emerl');
    else if (this.rival && HEROES.includes(id) && !isUnlocked(id)) await this.tip('rival');
    else if (boss) await this.tip('boss');
    // Toy Kingdom: eerst de gachapop-bal (de Eggman Jackpot kan wisselen verbieden)
    await this.gachaRoll();
    if (this.wave > 1 && settings.battleStyle === 0 && this.gachaLock <= 0 && this.party.filter(f => !f.fainted).length > 1) {
      await this.tip('switch');
      // de hoofdjes van je team even weg zolang de vraag staat (Duncan: ze stonden er "een beetje awkward")
      await this.fadeHeads(true);
      const yes = await this.choose(`Will you switch\ncharacters?`, [{ label: 'Yes', hold: true }, { label: 'No' }], true);
      if (yes === 0) {
        const i = await this.pickTeammate('Who goes in?', true);
        if (i >= 0) await this.switchTo(this.party[i]);
      }
      await this.fadeHeads(false);
    }
    await this.relicFieldStart();
    await this.windStart();
    await this.chaoCare();
    // rival-trucs aan het begin: Boost Bandit (Rouge pakt je Boost) en Head Start (Sonic valt meteen aan)
    if (this.rival && this.enemy.rivalTrait === 'boostBandit') await this.banditStart();
    if (this.rival && this.enemy.rivalTrait === 'headStart') {
      await this.foeBanner('HEAD START!', 'Sonic gets a {b}free attack{/} before you can move!', 'victory');
      const move = this.pickEnemyMove();
      this.enemy.chargeReady = this.enemy.charged;
      await this.act(this.enemy, this.player, move);
      if (this.player.fainted) { if (await this.handleFaint()) { await this.roundStart(); this.openCommand(); } return; }
    }
    // Tails legt eerst je kaart uit, dan de meter, en als laatste wat er in het veld opvalt: het tabje van een passive
    // (Duncan, 19 dec 2026: dat pas na de rest van het begin) en een held met weinig HP
    await this.tip('card');
    if (this.meter) await this.tip('meter');
    await this.roundStart();
    this.openCommand();
  }

  /** Een nieuwe ronde, vlak voor je kiest: de Egg Cube rolt, de kou van de Egg Chaser, een nieuwe bom in de Egg Bomber Tank, de Egg Saucer kan weer grijpen, en dan de tips die in het veld opkomen. */
  private async roundStart() {
    await this.diceRoll();
    await this.chaserRound();
    await this.tankRound();
    if (this.enemy?.rule?.id === 'bigHand' && !this.enemy.fainted) handRound(this.enemy.rule, this.freeMates().length);
    await this.fieldTips();
  }
  /** Tips die in het veld opkomen: een held voor het eerst onder de 30% HP, en het tabje van een passive (na de andere). */
  private async fieldTips() {
    if (this.tutorialMode) return;
    const low = this.fieldHeroes().find(f => !f.fainted && f.hp < f.maxHp * 0.3);
    // (staat Tails zelf laag, dan zegt hij "I'm")
    if (low) await this.tip('lowHp', low.def.id === 'tails'
      ? "Careful, I'm low on {b}HP{/}! Heal me with a ring from {s}Items{/}, or {s}switch{/} to a fresh teammate."
      : `Careful, {b}${low.name}{/} is low on {b}HP{/}! Heal with a ring from {s}Items{/}, or {s}switch{/} to a fresh teammate.`);
    if (this.teamGauge >= TEAM_GAUGE_MAX && (this.duo || this.soloReady())) await this.tip('teamUlt');
    const kind = this.passiveTipId();
    if (kind) await this.tip(kind);
  }
  /** Welke passive-tip bij het tabje boven je kaart hoort (het tabje staat er alleen als het iets laat zien). */
  private passiveTipId(): TipId | undefined {
    if (this.duo || !this.speedTagText) return undefined;
    const id = this.player?.def.passive?.id;
    return id === 'speedster' ? 'passiveSpeed' : id === 'luckySwing' ? 'passiveLucky' : id === 'psychokinesis' ? 'passiveDebris' : undefined;
  }

  /** Chao Care (Cream): als de wave begint geneest het hele team 10% (Cream in het veld) of 5% (Cream op de bank). */
  private async chaoCare() {
    const cream = this.party.find(f => f.def.passive?.id === 'chaoCare' && !f.fainted);
    if (!cream) return;
    const onField = cream === this.player || (this.duo && this.heroSlots.some(sl => sl.f === cream && !sl.gone));
    const hurt = this.party.filter(f => !f.fainted && f.hp < f.maxHp);
    if (!hurt.length) return;
    const heal = onField ? CHAO_CARE_HEAL : chaoCareBench(this.careRoll);
    for (const f of hurt) f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * heal * this.healFactor()));
    const careHealed = hurt;
    cream.healCount++;
    audio.sfx('heal1');
    this.sparkles(this.hero);
    this.refreshPartyHeads();
    if (!onField) {
      // vanaf de bank: Cream's hoofdje in de HUD licht groen op
      const icon = this.partyHeads[this.party.indexOf(cream)], at = this.headSpot(cream);
      if (icon && at) {
        icon.setTintFill(0x7cf07c);
        hearts(this, at.x, at.y - 4, 3, 0x7cf07c);
        this.time.delayedCall(260, () => icon.clearTint());
      }
    }
    // Chocola's Ribbon: ook +1 Boost (staat als tweede regel op hetzelfde kaartje, niet in het tekstvak)
    const ribbon = this.hasRelic('chocolaRibbon') && !this.player.fainted;
    if (ribbon) { this.player.gainBoost(1); this.relicFlash('chocolaRibbon'); }
    await this.setBox(this.pBox, this.player, true);
    // Heroes-kaartje in plaats van een regel in het tekstvak
    await this.heroCard(cream, 'CHAO CARE', [`+${Math.round(heal * 100)}% HP`, ribbon ? '+1 BOOST' : ''], { hold: ribbon ? 1000 : 800, lineColor: RICH.good, lineColor2: RICH.stat });
    await this.onHealedTeam(careHealed);
  }

  /**
   * Elke beurt opruimen: eindeloze tweens op dingen die al weg zijn (een pijltje, een gloed) stoppen niet vanzelf, en worden er in een lange run
   * honderden. En een vangnet: wie na een beurt niet op zijn plek staat, gaat er alsnog heen.
   */
  private tidy() {
    for (const tw of this.tweens.getTweens()) {
      const on = (tw as Phaser.Tweens.Tween).targets as Phaser.GameObjects.GameObject[] | undefined;
      if (on?.length && endless(tw) && on.every(o => o instanceof Phaser.GameObjects.GameObject && !o.scene)) tw.remove();
    }
    const at = (spr: Phaser.GameObjects.Sprite | undefined, home: { x: number; y: number }, hover = 0) => {
      // (is hij nog onderweg, dan komt hij er zo wel)
      if (!spr?.visible || movers(this, spr).some(tw => !endless(tw))) return;
      if (Math.abs(spr.x - home.x) > 2 || spr.y > home.y + 2 || spr.y < home.y - 2 - (hover ? 4 : 0)) this.settle(spr, home, hover);
    };
    if (this.duo) { for (const sl of [...this.heroSlots, ...this.foeSlots]) if (!sl.gone && !sl.f.fainted) at(sl.spr, sl.home, sl.f.def.hover); }
    else if (this.fisted) { at(this.hero, this.heroHome); for (const sl of this.aliveFoeSlots()) at(sl.spr, sl.home, sl.f.def.hover); }
    else { at(this.hero, this.heroHome); if (this.enemy && !this.enemy.fainted) at(this.foe, this.foeHome, this.aeroAt === 'crash' ? 0 : this.enemy.def.hover); }
  }
  private stopHover(spr: Phaser.GameObjects.Sprite) { this.hovers.get(spr)?.stop(); this.hovers.delete(spr); }
  /** Terug op zijn plek, en zweven als hij een vlieger is. */
  private settle(spr: Phaser.GameObjects.Sprite, home: { x: number; y: number }, hover?: number) {
    this.stopHover(spr);
    // Wat hem tijdens een move nog verplaatst of draait stopt hier. (Op 2x/3x snelheid kon zo'n beweging door het stilstaan bij een
    // klap later klaar zijn dan de move zelf: dan bleef hij scheef of op zijn kop staan.)
    stopMoving(this, spr);
    spr.setAngle(0).setPosition(home.x, home.y);
    if (hover) this.hovers.set(spr, this.tweens.add({ targets: spr, y: home.y - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  }
  private startHover() {
    // (een neergestorte Aero Egg blijft scheef op zijn platform liggen, en van een Egg Saucer die zichzelf opblies is alleen nog een wrak over)
    const down = this.aeroAt === 'crash';
    this.settle(this.foe, this.foeHome, down || (this.enemy.rule?.id === 'bigHand' && this.enemy.rule.blown) ? 0 : this.enemy.def.hover);
    if (down) this.foe.setRotation(AERO_TILT);
  }

  /** Wie er nu in het veld staan, met hun sprite (bij de bommen van de Aero Egg je hele team). */
  private onField(): Array<[Phaser.GameObjects.Sprite, Fighter | undefined]> {
    if (this.duo) return [...this.heroSlots, ...this.foeSlots].map(sl => [sl.spr, sl.gone ? undefined : sl.f]);
    if (this.fisted) return [[this.hero, this.player], ...this.foeSlots.map(sl => [sl.spr, sl.gone ? undefined : sl.f] as [Phaser.GameObjects.Sprite, Fighter | undefined])];
    return [...(this.bombing ? this.heroSlots.map(sl => [sl.spr, sl.f] as [Phaser.GameObjects.Sprite, Fighter]) : [[this.hero, this.player] as [Phaser.GameObjects.Sprite, Fighter]]), [this.foe, this.enemy]];
  }

  /** Status-effecten in beeld: sterretjes bij een stun, een gouden schim zolang Light Speed werkt. */
  private statusFx = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Image[]>();
  private statusClock = 0;
  private frozenFx = new Set<Phaser.GameObjects.Sprite>();
  /** Intentie-icoontje boven een opgeladen vijand ("!" in een oranje bolletje). */
  private intentFx?: Phaser.GameObjects.Container;
  private updateStatusFx(dt: number) {
    this.updateIntent();
    if (!this.bombing) this.updateSpeedTag();
    this.statusClock += dt;
    this.ruleSmoke(dt);
    this.hammerFrame();
    this.ballFrame(dt);
    this.totemFrame(dt);
    this.diceFrame(dt);
    this.chaserFrame(dt);
    this.aeroFrame(dt);
    this.tankFrame(dt);
    this.saucerFrame(dt);
    const pairs = this.onField();
    for (const [spr, f] of pairs) {
      if (!spr) continue;
      const stunned = !!f && f.stun > 0 && !f.fainted && spr.visible;
      let stars = this.statusFx.get(spr);
      if (stunned && !stars) {
        stars = [0, 1, 2].map(() => this.add.image(0, 0, 'star').setTint(0xfff27a).setDepth(19));
        this.statusFx.set(spr, stars);
      } else if (!stunned && stars) {
        stars.forEach(st => st.destroy());
        this.statusFx.delete(spr);
        stars = undefined;
      }
      // vast in een blok ijs: het blok gaat overal met hem mee, ook als hij wisselt. Is zijn teller op 0 of is hij KO, dan breekt het
      const iced = !!f && f.iced > 0 && !f.fainted && spr.visible, block = this.iceBlocks.get(spr);
      if (block && (!iced || block.f !== f)) { block.end(block.f === f && spr.visible); this.iceBlocks.delete(spr); this.frozenFx.delete(spr); if (!spr.tintFill) spr.clearTint(); }
      if (iced) {
        let b = this.iceBlocks.get(spr);
        if (!b) { this.iceBlocks.set(spr, b = new IceBlock(this, f, this.iceFresh === f)); this.iceFresh = undefined; }
        b.update(spr, f.iced, dt);
      }
      // bevroren: de sprite is ijsblauw (en eventuele sterretjes ook)
      const frozen = !!f && f.frozen > 0 && !f.fainted && spr.visible && !iced;
      if (frozen !== this.frozenFx.has(spr)) {
        if (frozen) { this.frozenFx.add(spr); spr.setTint(0x9ad8ff); } else { this.frozenFx.delete(spr); spr.clearTint(); }
      }
      if (stars) {
        stars.forEach(st => st.setTint(frozen ? 0xcff0ff : 0xfff27a));
        const top = spr.y - this.bodyHeight(spr) - 4;
        stars.forEach((st, i) => {
          const a = this.statusClock / 260 + (i / 3) * Math.PI * 2;
          st.setPosition(spr.x + Math.cos(a) * 14, top + Math.sin(a) * 4).setDepth(Math.sin(a) > 0 ? 19 : spr.depth - 1);
        });
      }
      if (f && f.evade > 0 && !f.fainted && Math.floor(this.statusClock / 140) !== Math.floor((this.statusClock - dt) / 140)) {
        this.ghost(spr, 0xffd23a);
      }
      // bevroren: af en toe een ijsvlokje
      if (frozen && Math.floor(this.statusClock / 300) !== Math.floor((this.statusClock - dt) / 300)) {
        const flake = this.add.image(spr.x + Phaser.Math.Between(-12, 12), spr.y - Phaser.Math.Between(6, this.bodyHeight(spr)), 'px').setTint(0xcff0ff).setScale(2).setDepth(17);
        this.tweens.add({ targets: flake, y: flake.y + 10, alpha: 0, duration: 700, onComplete: () => flake.destroy() });
      }
      // Super Sonic: zijn aura brandt achter hem
      const aura = this.formGlow.get(spr);
      if (f?.form && !f.fainted && spr.visible) this.formGlow.set(spr, f.form === 'espSilver' ? espAura(this, spr, aura, this.statusClock) : superAura(this, spr, aura, this.statusClock, f.form === 'superShadow' ? 0xff8a5a : undefined));
      else if (aura) { aura.destroy(); this.formGlow.delete(spr); }
      // Homing Mark: het vizier blijft op hem staan tot een teamgenoot raakt
      this.markFx(spr, !!f?.markedBy && !f.fainted && spr.visible && spr.alpha > 0.5);
      // Thunder Field: de palen blijven om hem heen staan
      const field = this.fields.get(spr);
      if (f && f.shocked > 0 && !f.fainted && spr.visible) this.fields.set(spr, thunderPoles(this, spr.depth + 1, field, this.statusClock, this.spotOf(spr)));
      else if (field) { field.destroy(); this.fields.delete(spr); }
      this.syncGift();
      // Super Shadow: gouden schimmen en vonkjes
      if (f && (f.superTurns > 0 || f.form) && !f.fainted && spr.visible && Math.floor(this.statusClock / 160) !== Math.floor((this.statusClock - dt) / 160)) {
        const p = this.add.image(spr.x + Phaser.Math.Between(-14, 14), spr.y - Phaser.Math.Between(4, 40), 'px').setTint(f.form === 'espSilver' ? 0x40f0d8 : 0xfff6a0).setScale(f.form === 'espSilver' ? 2 : 1).setDepth(17).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: p, y: p.y - 22, alpha: 0, duration: 420, onComplete: () => p.destroy() });
      }
    }
  }

  // ---------------------------------------------------------------- de Hyper Eggrobo (deel 2 en 3 van de eindbaas, zie hyperStage.ts)
  // Deel 2 is één tegen twee: de vuisten staan in `foeSlots`, en `focus` zet degene die meedoet op this.enemy/this.foe/this.eBox, net als in een
  // duo. Waar je held naar kijkt staat in hun regel (faceFist: 'front', 'behind' of 'alone'). In deel 3 is Eggman weer een gewone vijand.
  /** zijn podium, zolang hij er is */
  private stage?: HyperStage;
  /** Super Egg Robo Z, waar hij uit voortkwam: zijn level en stats tellen ook voor de vuisten en voor Eggman */
  private robo?: Fighter;
  /** het grote HP-vak en de sprite van de vijand (die komen terug voor Eggman), en waar je eigen HP-vak stond */
  private stageKeep?: { eBox: InfoBox; foe: Phaser.GameObjects.Sprite; at: { x: number; y: number } };
  private boxAt?: { x: number; y: number };
  private fistHits: Phaser.GameObjects.Zone[] = [];
  /** de hoofdjes van je team: links onderin, of rechts zodra je held daar staat (dan staat je HP-vak links). Ze faden uit, wisselen van kant en komen terug */
  private headsDim = 1;
  private headsRight = false;
  /** Vecht je nu tegen de twee vuisten? */
  private get fisted() { return this.stage?.part === 'fists'; }
  /** De vuisten die nog staan, die waar je held naar kijkt eerst. */
  private fistsUp(): Slot[] { return this.fisted ? this.aliveFoeSlots().sort((a, b) => Number(b.f === this.enemy) - Number(a.f === this.enemy)) : []; }
  /** De vuist waar je held naar kijkt (ook als de andere net slaat). */
  private frontFist() { return this.fisted ? this.foeSlots.find(sl => !sl.gone && sl.f.rule?.phase !== 'behind') : undefined; }

  /** Elke frame: het podium, je HP-vak (dat gaat opzij als je held rechts in beeld staat) en de hoofdjes van je team. */
  private stageFrame(stage: HyperStage, dt: number, hud: number) {
    // (de panelen van V en C staan op dezelfde plek als de kaartjes en de klok)
    const panel = this.enemyPanel.open || this.statsLayer.visible, choosing = ['command', 'fight', 'target'].includes(this.menu) && !panel && this.fisted;
    const egg = stage.part === 'egg' && this.enemy?.def.id === 'hyperEggman' ? { spr: this.foe, home: this.foeHome } : undefined;
    stage.tick(dt, { pick: choosing, front: this.frontFist()?.spr, hero: this.hero, egg, hud: panel ? 0 : hud });
    const two = choosing && this.aliveFoeSlots().length > 1;
    for (const z of [...this.fistHits, ...this.foeSlots.flatMap(sl => (sl.box.slim ? [sl.box.slim.hit] : []))]) if (z.input) z.input.enabled = two;
    const at = this.boxAt, keep = this.stageKeep, r = this.pBox.root;
    if (at && keep) {
      const to = stage.heroRight ? { x: 40, y: 162 } : keep.at, k = 1 - Math.exp(-dt / 70), x0 = Math.round(at.x), y0 = Math.round(at.y);
      at.x += (to.x - at.x) * k; at.y += (to.y - at.y) * k;
      const dx = Math.round(at.x) - x0, dy = Math.round(at.y) - y0;
      if (dx || dy) { r.x += dx; r.y += dy; this.pBox.baseX = (this.pBox.baseX ?? x0) + dx; this.statsHit?.setPosition(Math.round(at.x), Math.round(at.y)); }
    }
    const swap = stage.heroRight !== this.headsRight, dim = Phaser.Math.Clamp(this.headsDim + (swap ? -dt : dt) / 130, 0, 1);
    if (dim !== this.headsDim) { this.headsDim = dim; for (const h of this.partyHeads) h.setAlpha(((h.getData('a') as number | undefined) ?? 1) * dim); }
    if (swap && !dim) { this.headsRight = stage.heroRight; const o = this.headsAt(); this.partyHeads.forEach((h, i) => h.setX(o.x + i * 18)); }
  }

  /** Waar de rij hoofdjes van je team begint. */
  private headsAt(right = this.headsRight) { return this.stage ? { x: right ? W - 72 : 16, y: 194 } : { x: W - 186 - 54, y: 154 }; }
  /** De plek in het veld achter het hoofdje van een teamgenoot op de bank (daar vliegt een heal of zijn Boost heen). In een duo zijn de hoofdjes weg. */
  private headSpot(f: Fighter) {
    const i = this.party.indexOf(f), icon = this.partyHeads[i];
    if (!icon?.visible) return undefined;
    const o = this.headsAt(this.stage?.heroRight);
    return this.cam.toField(o.x + i * 18 + icon.displayWidth / 2, o.y + icon.displayHeight / 2);
  }

  /**
   * De camera voor wat er nu gebeurt: normaal gewoon het hele veld. Bij de vuisten van ver als je kiest, en van dichtbij bij wie er slaat of geraakt
   * wordt. Bij Eggman in zijn cockpit dichtbij, behalve als je held een aanloop nam.
   */
  private battleView(att?: Fighter, tgt?: Fighter) {
    const st = this.stage;
    if (!st) { this.cam.reset(); return; }
    // (een team-move film heeft zijn eigen beeld)
    if (this.quietSay) return;
    if (st.part === 'egg') { if (this.heroHome.x !== PLAYER_POS.x) st.go('close'); return; }
    const sl = this.foeSlots.find(x => x.f === att || x.f === tgt);
    st.go(!att ? 'far' : !sl || sl.home.x > this.heroHome.x ? 'front' : 'back');
  }
  /** Het veld in spiegelbeeld (zie HyperStage.turn): de vuisten staan eerst netjes stil op hun plek, want wat ze nog verplaatst rekent met de oude kant. */
  private flipStage() {
    for (const sl of this.foeSlots) if (!sl.gone) this.settle(sl.spr, sl.home, sl.f.fainted ? 0 : sl.f.def.hover);
    this.stage?.turn();
  }
  /** Je held draait zich om naar deze vuist (dat kost niks): de andere is nu achter hem. */
  private turnTo(sl: Slot) {
    if (!this.fisted || sl.gone || sl.f.fainted || sl.f.rule?.phase !== 'behind') return;
    this.flipStage();
    this.focus(undefined, sl);
    faceFist(sl.f, this.aliveFoeSlots().find(x => x !== sl)?.f);
    audio.sfx('jump', { volume: 0.35 });
    this.tweens.add({ targets: this.hero, y: this.heroHome.y - 9, duration: 75, yoyo: true, ease: 'Quad.easeOut' });
    // (de kracht en de type-pijltjes naast je moves gelden voor wie er nu voor je staat)
    if (this.menu === 'command' || this.menu === 'fight') this.refreshCursor();
    if (this.menu === 'fight') this.refreshFightArrows();
  }
  /** B: omdraaien zolang er twee vuisten zijn, anders het ZONE-paneel. */
  private turnKey() { const other = this.fistsUp()[1]; if (other && !this.enemyPanel.open) this.turnTo(other); else this.toggleZone(); }
  /** Een vuist (of zijn kaartje) aangetikt: omdraaien, of hem kiezen als doelwit. */
  private tapFist(i: number, p: Phaser.Input.Pointer) {
    const sl = this.foeSlots[i];
    if (!this.fisted || !sl || sl.gone || sl.f.fainted) return;
    if (this.menu === 'target') { this.targetIdx = i; void this.confirmTarget(); }
    else if (this.menu === 'command' || this.menu === 'fight') { this.tappedAt = p.downTime; this.turnTo(sl); }
  }
  /**
   * Je held slaat de vuist die achter hem zit (een counter, of de tweede klap van een move die ze allebei raakt): alleen in beeld draait hij zich even
   * om, de regel verandert er niet van. Geeft terug hoe hij weer terugdraait.
   */
  private aboutFace() {
    if (!this.fisted || this.foeHome.x > this.heroHome.x) return undefined;
    this.flipStage();
    return () => { if (this.fisted) this.flipStage(); };
  }

  /** Een vuist is aan de beurt. */
  private async fistActs(sl: Slot) {
    if (!this.fisted || sl.gone || sl.f.fainted || this.player.fainted) return;
    const was = this.foeSlots.find(x => x.f === this.enemy);
    this.focus(undefined, sl);
    const move = this.pickEnemyMove();
    sl.f.chargeReady = sl.f.charged;
    await this.act(sl.f, this.player, move);
    if (this.tagged) await this.tagOut();
    if (was && was !== sl && !was.gone && !was.f.fainted) this.focus(undefined, was);
    await this.fistCheck();
  }
  /** Is er net een vuist kapot? Dan ontploft hij, en je held kijkt naar de laatste die over is. */
  private async fistCheck() {
    const st = this.stage;
    if (!st || !this.fisted) return;
    for (const sl of this.foeSlots.filter(x => !x.gone && x.f.fainted)) {
      sl.gone = true;
      this.stopHover(sl.spr);
      stopMoving(this, sl.spr);
      const to = sl.home.x > this.heroHome.x ? 'front' : 'back';
      if (st.view !== to) { st.go(to, 350); await this.wait(220); }
      const on = st.fists.find(x => x.spr === sl.spr), said = this.say(`${this.who(sl.f)} was destroyed!`, 300);
      if (on) await st.breakFist(on, ms => this.wait(ms));
      await said;
    }
    const left = this.aliveFoeSlots(), sl = left[0];
    if (left.length !== 1 || sl.f.rule?.phase === 'alone') return;
    if (sl.home.x < this.heroHome.x) this.flipStage();
    this.focus(undefined, sl);
    faceFist(sl.f);
    this.drawHints?.();
    st.go('far');
    await this.wait(250);
    await this.foeBanner('LAST FIST!', `Hits {b}${Math.round((FISTS.alone - 1) * 100)}%{/} harder, resets raised stats`, 'idle', '#ffe14a', undefined, sl.f, 1900);
  }
  /** Is de vijand neer? (bij de vuisten: allebei) */
  private async foesDown() {
    if (!this.fisted) return this.enemy.fainted;
    await this.fistCheck();
    return !this.fistsUp().length;
  }
  /** Na een wissel of een team move is de vijand aan de beurt (bij de vuisten: elke vuist die nog staat). */
  private async foesAct() {
    if (this.fisted) { for (const sl of this.fistsUp()) await this.fistActs(sl); return; }
    const move = this.pickEnemyMove();
    this.enemy.chargeReady = this.enemy.charged;
    await this.act(this.enemy, this.player, move);
  }
  /** Super Combo, Thunder Shoot en zo raken allebei de vuisten, en Shadow's Chaos Spear vliegt door naar de andere (net als in een duo). */
  private async spreadFists(att: Fighter, hit: Fighter, move: MoveDef) {
    const other = this.aliveFoeSlots().find(sl => sl.f !== hit), was = this.foeSlots.find(sl => sl.f === hit);
    if (!other || att.fainted || !this.lastLanded) return;
    if (!move.spread) {
      if (this.lastDealt <= 0 || !chaosControlled(att)) return;
      this.stage!.go('far', 300);
      await this.chaosSpearHit({ f: att, spr: this.hero, box: this.pBox, home: this.heroHome }, other);
      return;
    }
    this.focus(undefined, other);
    // (wat maar één keer hoort te gebeuren zat al in de eerste klap)
    this.echoHit = true;
    await this.doAttack(att, other.f, { ...move, power: move.power + (move.perDebris ?? 0) * att.debrisThrown, perDebris: undefined, throwDebris: undefined, noLift: true, selfStages: undefined, teamTwirl: undefined, clearField: undefined }, undefined, 'multi');
    this.echoHit = false;
    if (was) this.focus(undefined, was);
  }

  /** Het einde van een ronde: hoe het afliep, de tellers van de beurt, en dan mag je weer kiezen (`cursor`: waar het menu dan staat). */
  private async endRound(cursor = 0) {
    await this.tickSuper();
    if (this.blownUp()) { await this.handleFaint(); return; }
    // (hij kan ook in zijn eigen beurt neergaan: een counter, een bom in zijn eigen kanon, of zijn zelfvernietiging)
    if (await this.foesDown()) { this.winTickDue = true; await this.winWave(); return; }
    if (!this.player.fainted) {
      await this.endOfTurn();
      if (await this.foesDown()) { await this.winWave(); return; }
    }
    if (this.player.fainted) { if (!(await this.handleFaint())) return; }
    else if (this.foeFled) { await this.fleeWave(); return; }
    if (await this.standTick()) return;
    await this.roundStart();
    this.openCommand(cursor);
  }
  /** Eggman's laatste beurten: de klok gaat er een omlaag. true = de tijd is om, en dat kost je de run. */
  private async standTick() {
    const r = this.enemy?.rule, st = this.stage;
    if (r?.id !== 'lastStand' || !st || this.enemy.fainted) return false;
    const up = standRound(r);
    st.go('close');
    if (!up) { st.countdown(r.left); await this.wait(300); return false; }
    this.menu = 'busy';
    audio.stopMusic(500);
    audio.voice('eggmanlaugh');
    this.foe.play(this.enemy.anim('laugh'));
    await this.say('Dr. Eggman: "Time\'s up! We go down together!"', 500);
    const c = this.machineCtx(() => {}, false);
    await st.explode(c.tween, c.wait, false);
    this.foe.setVisible(false);
    this.eBox.root.setAlpha(0);
    for (const f of this.party) if (!f.fainted) { f.hp = 0; f.runDowns++; }
    this.setBox(this.pBox, this.player, false);
    this.refreshPartyHeads();
    this.defeatedBy = 'Hyper Eggrobo';
    void this.goDown(this.player, this.hero);
    await this.say('The Hyper Eggrobo blew itself up!', 900);
    await this.loseRun();
    return true;
  }
  /** Tussen twee delen van de eindbaas: de tellers van de beurt lopen gewoon af, maar er geneest niemand. false = je laatste held ging neer. */
  private async partDone() {
    this.menu = 'busy';
    this.flinched.clear();
    this.timeStopped.clear();
    if (this.winTickDue) { this.winTickDue = false; await this.statusTick(this.lastStanding()); await this.guardianTick(); await this.calmTick(); }
    return this.player.fainted ? this.handleFaint() : true;
  }

  /** Super Egg Robo Z is kapot, maar Eggman geeft niet op: de Hyper Eggrobo stijgt op, meteen en zonder genezing (deel 2). */
  private async hyperRise() {
    const robo = this.enemy;
    await this.roboWreck();
    await this.say('Super Egg Robo Z was destroyed!', 450);
    if (!(await this.partDone())) return;
    await this.say('Dr. Eggman: "You haven\'t won yet! Behold, the Hyper Eggrobo!"', 500);
    this.cameras.main.flash(500, 255, 255, 255);
    this.openStage(robo);
    audio.playMusic('finalboss');
    const c = this.machineCtx(() => {}, false);
    await this.stage!.rise(c.tween, c.wait);
    for (const sl of this.foeSlots) this.settle(sl.spr, sl.home, sl.f.def.hover);
    await this.ruleIntro();
    await this.tip('fists');
    await this.roundStart();
    this.openCommand();
  }
  /** Het podium met de twee vuisten: links de Smash Fist, rechts de Jammer Fist, en je held kijkt eerst naar rechts. */
  private openStage(robo: Fighter) {
    this.robo = robo;
    this.stopHover(this.foe);
    this.foe.setVisible(false);
    this.eBox.root.setVisible(false);
    this.pBox.portrait?.setVisible(false);
    const at = { x: this.pBox.baseX ?? this.pBox.root.x, y: this.pBox.root.y };
    this.stageKeep = { eBox: this.eBox, foe: this.foe, at };
    this.boxAt = { ...at };
    this.ambStop?.(); this.ambStop = undefined; this.ambKey = '';
    const st = this.stage = new HyperStage(this, this.cam);
    this.drawPlatforms();
    // (Chaos Emerald Replica: een schild extra, ook voor de vuisten)
    this.foeSlots = makeFists(robo, robo.segments - FINAL_BOSS_SHIELDS).map((f, i) => {
      const home = HyperStage.home(i === 1), spr = this.add.sprite(home.x, home.y, f.def.atlas).setOrigin(0.5, 1).setScale(f.def.scale).setDepth(4).play(f.anim('idle'));
      const box: InfoBox = slimBox(this), sl: Slot = { f, spr, box, home };
      this.juiceBox(box);
      this.setBox(box, f, false);
      box.slim!.hit.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapFist(i, p));
      st.addFist({ kind: fistOf(f)!, spr, home, box, up: () => !sl.gone && !f.fainted });
      return sl;
    });
    const [smash, jam] = this.foeSlots;
    faceFist(jam.f, smash.f);
    this.focus(undefined, jam);
    // de vuisten zelf kun je ook aantikken (je kiest altijd van ver, en daar hangen ze steeds op dezelfde plek in beeld)
    this.fistHits = [115, 365].map((x, i) => {
      const z = markHud(this.add.zone(x, 136, 78, 66).setDepth(19)).setInteractive({ useHandCursor: true });
      z.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapFist(i, p));
      z.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch && this.menu === 'target' && this.targetIdx !== i) { this.targetIdx = i; this.showTargetFx(); } });
      return z;
    });
    this.drawHints?.();
    this.updateCounterAuras();
    this.refreshPartyHeads();
  }
  private dropFists() {
    for (const sl of this.foeSlots) { this.stopHover(sl.spr); stopMoving(this, sl.spr); sl.box.root.destroy(); sl.spr.destroy(); }
    for (const z of this.fistHits) z.destroy();
    this.foeSlots = []; this.fistHits = [];
    if (this.stage) this.stage.fists = [];
  }
  /** Allebei de vuisten kapot: het midden gaat open, en Eggman zelf hangt recht boven je held (deel 3). Hij houdt het nog 3 beurten vol. */
  private async eggmanOpen() {
    const st = this.stage!, keep = this.stageKeep!;
    if (!(await this.partDone())) return;
    st.go('far', 500);
    await this.wait(380);
    this.cam.snap();
    st.shift();
    this.hero.x += UNDER.x - this.heroHome.x;
    this.heroHome = { ...UNDER };
    this.hopX = UNDER.x;
    this.dropFists();
    this.enemy = makeLastEggman(this.robo!);
    this.eBox = keep.eBox;
    this.foe = keep.foe;
    this.foeHome = { ...COCKPIT };
    this.foe.setTexture(this.enemy.def.atlas, 'hr_egg_idle_0').setOrigin(0.5, 1).setScale(this.enemy.def.scale).setDepth(4).setFlipX(false).setAngle(0).setAlpha(1).clearTint().setVisible(false);
    this.drawHints?.();
    this.updateCounterAuras();
    audio.playMusic('eggmanpinch');
    const c = this.machineCtx(() => {}, false);
    await st.openUp(this.foe, c.tween, c.wait);
    this.foe.play(this.enemy.anim('idle'));
    this.startHover();
    this.setBox(this.eBox, this.enemy, false);
    const box = this.eBox.root;
    box.setVisible(true).setAlpha(1).setX(-200);
    await this.tween({ targets: box, x: this.eBox.baseX ?? 10, duration: 420, ease: 'Back.easeOut' });
    await this.ruleIntro();
    st.countdown(this.enemy.rule!.left);
    await this.wait(400);
    await this.roundStart();
    this.openCommand();
  }
  /** Eggman verslagen: de Hyper Eggrobo stort neer, en dat is het einde van de run. */
  private async winHyper() {
    this.menu = 'busy';
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    audio.stopMusic(800);
    audio.voice('eggmandefeat');
    this.foe.play(this.enemy.anim('ko'));
    const c = this.machineCtx(() => {}, false);
    await this.stage!.explode(c.tween, c.wait, true);
    this.foe.setVisible(false);
    await this.theEnd('The Hyper Eggrobo was destroyed!');
  }
  /** Alles van de Hyper Eggrobo weg (een nieuwe wave, of een ander gevecht uit het testmenu). */
  private clearStage() {
    const st = this.stage, keep = this.stageKeep;
    if (!st) return;
    this.dropFists();
    if (keep) { this.eBox = keep.eBox; this.foe = keep.foe; this.pBox.root.setPosition(keep.at.x, keep.at.y); this.pBox.baseX = keep.at.x; this.statsHit?.setPosition(keep.at.x, keep.at.y); }
    this.stopHover(this.foe);
    st.destroy();
    this.stage = undefined; this.robo = undefined; this.stageKeep = undefined; this.boxAt = undefined; this.headsDim = 1; this.headsRight = false;
    this.eBox.root.setVisible(true).setAlpha(0).setX(this.eBox.baseX ?? 10);
    this.foe.setVisible(false).setDepth(4);
    this.pBox.portrait?.setVisible(true);
    this.heroHome = { ...PLAYER_POS };
    this.hopX = PLAYER_POS.x;
    stopMoving(this, this.hero);
    this.hero.setPosition(PLAYER_POS.x, PLAYER_POS.y);
    this.drawHints?.();
    this.refreshPartyHeads();
    this.drawPlatforms();
  }
  /** deel 3: waar je held nu thuis is, ook halverwege een sprong (de woorden boven zijn hoofd springen mee) */
  private hopX = PLAYER_POS.x;
  /** Een sprong naar een andere plek op de platforms. */
  private hopTo(s: Phaser.GameObjects.Sprite, x: number, y: number, ms: number, lift = 40) {
    const from = { x: s.x, y: s.y }, a = { t: 0 };
    return this.tween({ targets: a, t: 1, duration: ms, onUpdate: () => { s.setPosition(from.x + (x - from.x) * a.t, from.y + (y - from.y) * a.t - Math.sin(a.t * Math.PI) * lift); this.hopX = s.x; } });
  }
  private async hops(to: { x: number; y: number }) {
    const s = this.hero, p = this.player, mid = (s.x + to.x) / 2, spin = p.anim('spin');
    stopMoving(this, s);
    if (this.anims.exists(spin)) s.play(spin);
    for (const x of [mid, to.x]) { audio.sfx('jump', { volume: 0.3 }); await this.hopTo(s, x, to.y, 230); this.dust(x, to.y - 2, 3); }
    s.setPosition(to.x, to.y).play(p.anim('idle'));
    this.hopX = to.x;
  }
  /** Deel 3: Eggman hangt recht boven je held, en elke move komt van links. Dus springt hij eerst twee platforms terug voor een aanloop. */
  private async runUp() {
    if (this.stage?.part !== 'egg' || this.heroHome.x === PLAYER_POS.x || this.player.fainted) return;
    this.heroHome = { ...PLAYER_POS };
    this.stage.go('front', 450);
    await this.hops(PLAYER_POS);
  }
  /** En na zijn move weer onder de cockpit. */
  private async backUnder() {
    if (this.stage?.part !== 'egg' || this.heroHome.x === UNDER.x || this.player.fainted || this.enemy.fainted) return;
    this.heroHome = { ...UNDER };
    this.stage.go('close', 450);
    await this.hops(UNDER);
  }

  // ---------------------------------------------------------------- duo battles (2 tegen 2)
  // Alle bestaande aanvalscode werkt met this.player/this.enemy, this.hero/this.foe en this.pBox/this.eBox.
  // In een duo zet `focus` die vóór elke actie op de held en vijand die meedoen; zo hoeft die code niet te veranderen.

  private focus(h?: Slot, e?: Slot) {
    if (h) { this.player = h.f; this.hero = h.spr; this.pBox = h.box; this.heroHome = h.home; }
    if (e) { this.enemy = e.f; this.foe = e.spr; this.eBox = e.box; this.foeHome = e.home; }
  }
  private aliveHeroSlots() { return this.heroSlots.filter(sl => !sl.gone && !sl.f.fainted); }
  private aliveFoeSlots() { return this.foeSlots.filter(sl => !sl.gone && !sl.f.fainted); }
  private firstFoeIdx() { return Math.max(0, this.foeSlots.findIndex(sl => !sl.gone && !sl.f.fainted)); }
  /** (1v1) Wie er van je bank in kan komen: niet KO, en niet in de vuist van de Egg Saucer. */
  private freeMates() { return this.party.filter(f => f !== this.player && !f.fainted && !f.held); }
  /** Waarom er niemand kan helpen of inwisselen. */
  private noMate() { const held = this.party.filter(f => f.held && !f.fainted); return held.length ? `The hand has ${held.map(f => f.name).join(' and ')}` : 'Nobody else can fight'; }
  /** Teamgenoten op de bank die kunnen vechten (niet in het veld, niet KO). */
  private benchFighters() { return this.party.filter(f => !f.fainted && !this.heroSlots.some(sl => !sl.gone && sl.f === f)); }

  /** Compacte box voor een duo: naam, level, type en HP; jouw kant ook het hoofdje, Boost en HP in getallen. */
  /**
   * Duo-kaart (Star Rail-stijl): portret links met het type-icoon in de hoek, rechts naam, level, Boost en HP.
   * Levert dezelfde velden als een gewone box, zodat setBox, de HP-animatie, de status en de Boost-popjes gewoon werken.
   */
  private makeCardBox(x: number, y: number, isPlayer: boolean): InfoBox {
    const root = markHud(this.add.container(x, y).setDepth(20));
    // (vijanden 3 px hoger: dan past hun type tussen een naam van twee regels en de HP-balk, met lucht erboven en eronder)
    const w = CARD_W, h = isPlayer ? CARD_H : CARD_H + 3;
    const g = this.add.graphics();
    if (isPlayer) bold(g, 0, 0, w, h, 0x2a4ad8, 0x0a1258, 6);
    else bold(g, 0, 0, w, h, 0xc8343a, 0x4a0a18, 6);
    // portret-vak
    g.fillStyle(0x000000, 0.35).fillRect(CARD_FACE_X, 2, CARD_FACE_W, h - 4);
    const tx = CARD_FACE_X + CARD_FACE_W + 4, barY = h - 6, barW = w - tx - 4;
    g.fillStyle(HUD.outline).fillRect(tx - 1, barY - 1, barW + 2, 6);
    g.fillStyle(HUD.pipEmpty).fillRect(tx, barY, barW, 4);
    root.add(g);
    const face = this.add.image(CARD_FACE_X + CARD_FACE_W / 2, h - 2, 'ui', 'head_sonic').setOrigin(0.5, 1);
    const bar = this.add.rectangle(tx, barY, barW, 4, 0x4ade5a).setOrigin(0, 0);
    // vijanden: lange namen over twee regels ("Top Hat / Pengu"); het level staat daaronder
    const name = this.add.text(tx, 2, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 0, wordWrap: { width: w - tx + 2 } });
    const level = this.add.text(w - 3, isPlayer ? 11 : 21, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(1, 0);
    // type-icoon (klein) direct links van het level, net als in de gewone box; bij jouw helden staat het op het naambalkje
    const typeIcon = this.add.image(0, 18, 'type_speed_s').setOrigin(1, 0).setVisible(!isPlayer);
    root.add([face, bar, name, level, typeIcon]);
    const box: InfoBox = { root, name, level, bar, barW, shownHp: 0, typeIcon, card: { w, h, hero: isPlayer, face } };
    // (een boss in een 2 tegen 2: zijn schilden als streepjes op de balk)
    if (!isPlayer) { box.segments = this.add.graphics(); root.add(box.segments); }
    if (isPlayer) {
      box.boostPips = Array.from({ length: MAX_BOOST }, (_, i) => this.add.rectangle(tx + i * 6, 22, 4, 5, HUD.pipEmpty).setOrigin(0).setStrokeStyle(1, HUD.outline));
      box.hpText = this.add.text(w - 4, 21, '', { fontFamily: FONT, fontSize: '8px', color: '#cfd6ee' }).setOrigin(1, 0);
      root.add([...box.boostPips, box.hpText]);
      const hit = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(hit);
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        const sl = this.heroSlots.find(x => x.box === box);
        if (this.menu === 'command' && sl && !sl.gone) this.tapStats(p, sl.f);
      });
    } else {
      const hit = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(hit);
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.menu === 'command' || this.menu === 'fight') { this.tappedAt = p.downTime; this.toggleEnemy(); } });
    }
    this.juiceBox(box);
    this.duoUi.push(root);
    return box;
  }
  /** Het portret op een kaart: jouw characters hun portret, de vijanden hun eigen sprite (zie cardFaceKey). */
  private setCardFace(box: InfoBox, f: Fighter) {
    const card = box.card!;
    card.face.setTexture(this.cardFaceKey(f, card.hero, card.h - 4)).setFlipX(false).setCrop().setOrigin(0.5, 1);
  }

  /**
   * Het portret van een duo-kaart als eigen plaatje van precies het vakje (CARD_FACE_W x h), één keer gemaakt per sprite.
   * Vroeger sneden we het hele frame bij: lege ruimte in het frame telde mee, dus Raven Jet hing half uit zijn vakje en
   * Silver liet alleen zijn stekels zien. Nu telt alleen het deel met echte pixels:
   * - past de sprite, dan staat hij in het midden op de bodem;
   * - te breed: de voorkant blijft in beeld (vijanden kijken naar links), er gaat vooral van de achterkant af;
   * - te hoog: het hoofd blijft, de voeten vallen weg.
   * Helden: hun portret, een buste van 40 hoog met het gezicht bovenin. Is hij hoger (Silver, 57), dan vallen de puntjes
   * van de stekels weg in plaats van zijn gezicht.
   */
  private cardFaceKey(f: Fighter, hero: boolean, h: number) {
    const id = f.def.id, port = `portrait_${id}`;
    const portrait = hero && this.textures.exists(port);
    const atlasFrame = `${f.def.animPrefix}_idle_0`;
    const [tex, frame] = portrait ? [port, '__BASE'] : this.textures.get(f.def.atlas).has(atlasFrame) ? [f.def.atlas, atlasFrame] : ['ui', `head_${id}`];
    const flip = !portrait && tex !== 'ui' && !!f.def.facesRight;
    const key = `cardface_${tex}_${frame}_${flip ? 'f' : 'n'}_${h}`;
    if (this.textures.exists(key)) return key;
    const fr = this.textures.getFrame(tex, frame);
    const fw = fr.cutWidth, fh = fr.cutHeight;
    // het frame los, in de stand zoals hij in beeld staat (gespiegeld als hij naar rechts kijkt)
    const src = document.createElement('canvas');
    src.width = fw; src.height = fh;
    const sc = src.getContext('2d')!;
    if (flip) { sc.translate(fw, 0); sc.scale(-1, 1); }
    sc.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fw, fh, 0, 0, fw, fh);
    const W = CARD_FACE_W;
    let sx: number, sy: number, cw: number, ch: number, dx: number, dy: number;
    if (portrait) {
      cw = Math.min(W, fw); ch = Math.min(h, fh);
      sx = Math.floor((fw - cw) / 2); sy = Math.max(0, fh - 40);
      dx = Math.floor((W - cw) / 2); dy = 0;
    } else {
      // het deel met echte pixels
      const px = sc.getImageData(0, 0, fw, fh).data;
      let x0 = fw, y0 = fh, x1 = 0, y1 = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        if (px[(y * fw + x) * 4 + 3] === 0) continue;
        if (x < x0) x0 = x;
        if (x >= x1) x1 = x + 1;
        if (y < y0) y0 = y;
        if (y >= y1) y1 = y + 1;
      }
      if (x1 <= x0) { x0 = 0; y0 = 0; x1 = fw; y1 = fh; }
      const bw = x1 - x0, bh = y1 - y0;
      cw = Math.min(W, bw); ch = Math.min(h, bh);
      sx = bw <= W ? x0 : x0 + Math.round((bw - W) * 0.25);
      sy = y0;
      dx = Math.floor((W - cw) / 2); dy = h - ch;
      // een machine: Eggman in zijn stoel, niet de punt van de machine
      const at = CARD_FACE_AT[f.def.animPrefix];
      if (at) { sx = at.x; sy = at.y; cw = Math.min(W, fw - sx); ch = Math.min(h, fh - sy); dx = 0; dy = 0; }
    }
    const out = this.textures.createCanvas(key, W, h)!;
    const ctx = out.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, cw, ch, dx, dy, cw, ch);
    out.refresh();
    return key;
  }

  private makeCompactBox(x: number, y: number, w: number, isPlayer: boolean): InfoBox {
    const root = markHud(this.add.container(x, y).setDepth(20));
    const h = isPlayer ? 39 : 32;
    const g = this.add.graphics();
    plate(g, 0, 0, w - 8, h, isPlayer ? KIT.cyan : 0xff6a5a);
    const barX = isPlayer ? 46 : 34, barY = isPlayer ? 20 : BOX_BAR_Y, barW = w - barX - 8;
    g.fillStyle(HUD.outline).fillRect(barX - 2, barY - 2, barW + 4, 8);
    g.fillStyle(HUD.pipEmpty).fillRect(barX - 1, barY - 1, barW + 2, 6);
    root.add(g);
    const textX = isPlayer ? 26 : 8;
    root.add(this.add.text(textX, barY - 1, 'HP', { fontFamily: FONT, fontSize: '8px', color: HUD.label }));
    const bar = this.add.rectangle(barX, barY, barW, 4, 0x4ade5a).setOrigin(0, 0);
    const name = this.add.text(textX, 7, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' });
    const level = this.add.text(w - 8, 7, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(1, 0);
    // zelfde maat als in de gewone box (geschaald pixel-art wordt vlekkerig)
    const typeIcon = this.add.image(0, 4, 'type_speed').setOrigin(0, 0);
    root.add([bar, name, level, typeIcon]);
    const box: InfoBox = { root, name, level, bar, barW, shownHp: 0, typeIcon };
    if (isPlayer) {
      box.head = this.add.image(5, 6, 'ui', 'head_sonic').setOrigin(0, 0);
      // geen BOOST-woord in een duo (dan past HP van drie cijfers ernaast); de blokjes zijn even groot als in een 1v1
      box.boostPips = Array.from({ length: MAX_BOOST }, (_, i) => this.add.rectangle(textX + i * 9, 30, 7, 6, HUD.pipEmpty).setOrigin(0).setStrokeStyle(1, HUD.outline));
      // iets van de rechterrand af: de plaat loopt daar schuin
      box.hpText = this.add.text(w - 14, 29, '', { fontFamily: FONT, fontSize: '8px', color: '#cfd6ee' }).setOrigin(1, 0);
      root.add([box.head, ...box.boostPips, box.hpText]);
      // klik op de box: de stats van dit character
      const hit = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(hit);
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        const sl = this.heroSlots.find(x => x.box === box);
        if (this.menu === 'command' && sl && !sl.gone) this.tapStats(p, sl.f);
      });
    }
    this.juiceBox(box);
    this.duoUi.push(root);
    return box;
  }

  /** HP-spoor achter de balk, Boost-blokjes die vanuit hun midden kunnen poppen, en de glinsters voor een volle meter. */
  private juiceBox(box: InfoBox) {
    const { root, bar } = box;
    box.trail = this.add.rectangle(bar.x, bar.y, 0, bar.height, HP_TRAIL_HURT).setOrigin(0, 0);
    root.addAt(box.trail, root.getIndex(bar));
    box.baseX = root.x;
    const pips = box.boostPips;
    if (pips?.length) {
      for (const pip of pips) pip.setOrigin(0.5).setPosition(pip.x + pip.width / 2, pip.y + pip.height / 2);
      const fx: NonNullable<InfoBox['boostFx']> = { full: false };
      box.boostFx = fx;
      // het woord BOOST: bij een volle meter glijdt er een glans over de letters (elk een eigen tekstje)
      const label = box.boostLabel;
      if (label) {
        const letters = label.text.split('').map((ch, i) => this.add.text(label.x + i * 8, label.y, ch, { fontFamily: FONT, fontSize: '8px', color: BOOST_SHINE[2] }).setVisible(false));
        root.addAt(letters, root.getIndex(label) + 1);
        fx.letters = letters;
        const sweep = { p: -2 };
        const tw = this.tweens.add({ targets: sweep, p: letters.length + 1, duration: 900, repeat: -1, repeatDelay: 500, onUpdate: () => {
          if (!root.active) { tw.stop(); return; }
          if (!fx.full) return;
          letters.forEach((t, i) => {
            const d = Math.abs(i - sweep.p);
            const c = BOOST_SHINE[d < 0.7 ? 0 : d < 1.5 ? 1 : 2];
            if (t.style.color !== c) t.setColor(c);
          });
        } });
      }
      // elke paar frames een kans op een glinster op een willekeurig blokje (tot de box weg is)
      const timer = this.time.addEvent({ delay: 90, loop: true, callback: () => {
        if (!root.active) { timer.remove(); return; }
        if (fx.full && Math.random() < 0.55) this.boostSparkle(root, pips);
      } });
    }
  }

  /** Team-meter: strook boven je twee boxen, goud gevulde blokjes. */
  private drawGauge(solo = false) {
    // gouden strook boven de twee kaarten (Star Rail-stijl); in een solo-gevecht tussen je box en de knoppen
    // (solo: de randen lopen door in die van de HP-box erboven, het woord begint onder HP en BOOST en de blokjes eindigen net voor de rand; duo: hetzelfde, boven de twee kaarten)
    const x = solo ? W - 188 : CARD_X0_HERO + 7, y = solo ? 218 : CARD_Y_HERO - 13, w = solo ? 170 : 2 * CARD_W + CARD_GAP - 4, h = solo ? 10 : 9, d = solo ? 32.5 : 20;
    const g = markHud(this.add.graphics().setDepth(d)), left = 10, px = solo ? 82 : 78, step = solo ? 7 : 12;
    bold(g, x, y, w, h, 0xffd23a, 0xb06a00, 2);
    this.gaugeLabel = markHud(this.add.text(x + left + 32, y + (solo ? 2 : 1), '', { fontFamily: FONT, fontSize: '8px', color: '#3a1a00' }).setOrigin(0.5, 0).setDepth(d + 0.1));
    this.gaugePips = Array.from({ length: TEAM_GAUGE_MAX }, (_, i) => markHud(this.add.rectangle(x + px + i * step + (step - 2) / 2, y + h / 2, step - 2, 6, HUD.pipEmpty).setStrokeStyle(1, 0x3a1a00).setDepth(d + 0.1)));
    (solo ? this.soloGauge : this.duoUi).push(g, this.gaugeLabel, ...this.gaugePips);
    this.updateGauge();
  }
  /** De team-meter in een solo-gevecht: alleen als er iemand is om een team-move mee te doen. */
  private showSoloGauge(on = !this.duo && !this.tutorialMode && this.party.length > 1) {
    for (const o of this.soloGauge) { this.tweens.killTweensOf(o); o.destroy(); }
    if (this.soloGauge.length) { this.gaugePips = []; this.gaugeLabel = undefined; }
    this.soloGauge = [];
    if (on) { this.drawGauge(true); this.updateGauge(); }
  }
  private updateGauge() {
    const full = this.teamGauge >= TEAM_GAUGE_MAX;
    this.gaugePips.forEach((p, i) => p.setFillStyle(i < this.teamGauge ? (full ? 0xfff27a : HUD.pipFull) : HUD.pipEmpty));
    if (this.gaugeLabel) {
      this.tweens.killTweensOf(this.gaugeLabel);
      this.gaugeLabel.setAlpha(1).setText(full ? 'READY!' : 'TEAM ULT');
      if (full) this.tweens.add({ targets: this.gaugeLabel, alpha: 0.35, duration: 380, yoyo: true, repeat: -1 });
    }
  }
  private gainGauge() {
    if (this.teamGauge >= TEAM_GAUGE_MAX) return;
    this.teamGauge++;
    this.updateGauge();
    const pip = this.gaugePips[this.teamGauge - 1];
    if (pip) this.tweens.add({ targets: pip, scale: { from: 2, to: 1 }, duration: 220, ease: 'Back.easeOut' });
    if (this.teamGauge >= TEAM_GAUGE_MAX) audio.sfx('ringchime', { volume: 0.6 });
  }

  private startSlotHover(sl: Slot) { this.settle(sl.spr, sl.home, sl.f.def.hover); }

  /** Duo battle beginnen: beide vijanden komen binnen, je leider schuift naar achteren en je kiest wie meevecht. */
  private async duoIntro(second: Fighter) {
    this.single = { pBox: this.pBox, eBox: this.eBox, hero: this.hero, foe: this.foe };
    // de gewone box vervaagt, de compacte duo-boxen komen ervoor in de plaats
    const oldBox = this.pBox.root;
    this.tweens.add({ targets: oldBox, alpha: 0, duration: 200, onComplete: () => oldBox.setVisible(false).setAlpha(1) });
    this.eBox.root.setVisible(false);
    this.teamBless = 0;
    this.skipUsed = false;
    this.duoPicks = [];
    this.duoPicking = 0;
    this.drawPlatforms(550);
    this.refreshPartyHeads();
    this.stopHover(this.foe);
    this.tweens.killTweensOf(this.foe);
    // twee duo's achter elkaar: de partner staat er nog (en vecht gewoon verder); de rest van de vorige duo weg
    const kept = this.keptPartner && !this.keptPartner.f.fainted && this.keptPartner.f !== this.player && this.party.includes(this.keptPartner.f) ? this.keptPartner : undefined;
    // stond er een partner die nu niet meedoet, dan is hij uit het veld geweest: stats terug
    if (this.keptPartner && this.keptPartner !== kept && this.keptPartner.f !== this.player) this.dropStages(this.keptPartner.f);
    this.keptPartner = undefined;
    for (const spr of this.duoSprites) if (spr !== kept?.spr) spr.destroy();
    this.duoSprites = kept ? [kept.spr] : [];
    const foe2 = this.add.sprite(W + 120, 0, second.def.atlas).setOrigin(0.5, 1);
    this.duoSprites.push(foe2);
    this.statsHit?.disableInteractive();
    // (Egg Hammer Tank II: de hamer hangt vooraan, de tank houdt de gewone vijand-sprite)
    const boss = this.enemy.rule ? this.enemy : undefined;
    this.foeSlots = (boss ? [second, boss] : [this.enemy, second]).map((f, i) => {
      const spr = f === second ? foe2 : this.foe;
      const pos = (boss ? HAMMER_TANK_POS : DUO_FOE_POS)[i];
      const home = { x: pos.x, y: pos.y - (f.def.hover ?? 0) };
      spr.setTexture(f.def.atlas).setOrigin(0.5, 1).setAlpha(1).setAngle(0).clearTint().setScale(f.def.scale).setFlipX(!!f.def.facesRight)
        .setPosition(W + 80 + i * 50, home.y).setVisible(true).setDepth(4 + i * 0.1);
      spr.play(f.anim('idle'));
      const box = this.makeCardBox(CARD_X0_FOE + i * (CARD_W + CARD_GAP), CARD_Y_FOE, false);
      box.root.setAlpha(0);
      return { f, spr, box, home };
    });
    // je leider: compacte box en naar zijn plek achteraan
    const lead: Slot = { f: this.player, spr: this.hero, box: this.makeCardBox(CARD_X0_HERO, CARD_Y_HERO, true), home: { ...DUO_HERO_POS[0] } };
    this.heroSlots = [lead];
    this.focus(lead, this.foeSlots[0]);
    this.showSoloGauge(false);
    this.drawGauge();
    // de camera niet zo ver omlaag dat de vijanden achter de ringteller en de tas verdwijnen
    this.cam.capY = H / 2;
    for (const sl of this.foeSlots) this.setBox(sl.box, sl.f, false);
    this.setBox(lead.box, lead.f, false);
    lead.box.root.setAlpha(0);
    this.tweens.add({ targets: lead.box.root, alpha: 1, duration: 260, delay: 120 });
    this.tween({ targets: this.hero, x: lead.home.x, y: lead.home.y, duration: 450, ease: 'Sine.easeInOut' });
    await Promise.all(this.foeSlots.map(sl => this.tween({ targets: sl.spr, x: sl.home.x, duration: 700, ease: 'Cubic.easeOut' })));
    for (const sl of this.foeSlots) { this.startSlotHover(sl); this.tweens.add({ targets: sl.box.root, alpha: 1, duration: 250 }); }
    if (boss && this.machine) {
      this.cameras.main.shake(300, 0.006);
      audio.voice('eggmanlaugh');
      await this.say(`Dr. Eggman attacks in the ${this.machine.name}! "Hohoho! You won't get past me!"`, 500);
      this.focus(undefined, this.foeSlots[1]);
      await this.ruleIntro();
      await this.traitCard();
    } else await this.say(`A wild ${this.foeSlots[0].f.name} and a wild ${second.name} appeared! It's a duo battle!`, 600);
    this.updateCounterAuras();
    await this.relicWaveStart();
    if (boss) await this.tip('boss');
    // met 3 in je team kun je eerst je leider wisselen; daarna kies je wie meevecht (niet als het duo al staat)
    if (!kept && settings.battleStyle === 0 && this.party.filter(f => !f.fainted).length > 2) {
      const yes = await this.choose(`Will you switch\ncharacters?`, [{ label: 'Yes', hold: true }, { label: 'No' }], true);
      if (yes === 0) {
        const i = await this.pickTeammate('Who goes in?', true);
        if (i >= 0) { await this.switchTo(this.party[i]); lead.f = this.player; }
      }
    }
    const others = this.party.filter(f => !f.fainted && f !== lead.f);
    const partner: Fighter | undefined = kept ? kept.f : others.length > 1 ? this.party[await this.pickTeammate(`Who fights with\n${lead.f.name}?`, false)] : others[0];
    // (een boss met nog maar één held: dan vecht die alleen)
    if (!partner) {
      this.updateShield();
      await this.say(`${lead.f.name} has to do this alone!`, 400);
      await this.duoReady();
      return;
    }
    const pos = DUO_HERO_POS[1];
    const spr2 = kept ? kept.spr : this.add.sprite(-40, pos.y, partner.def.atlas).setOrigin(0.5, 1).setScale(partner.def.scale).setFlipX(true).setDepth(6);
    spr2.setAlpha(1).clearTint();
    if (kept) spr2.play(partner.anim('idle'));
    if (!kept) this.duoSprites.push(spr2);
    const slot2: Slot = { f: partner, spr: spr2, box: this.makeCardBox(CARD_X0_HERO + CARD_W + CARD_GAP, CARD_Y_HERO, true), home: { ...pos } };
    this.heroSlots.push(slot2);
    this.setBox(slot2.box, partner, false);
    if (!kept) { slot2.box.root.setAlpha(0); this.tweens.add({ targets: slot2.box.root, alpha: 1, duration: 260, delay: 200 }); }
    this.waveFighters.add(partner);
    if (!kept) {
      this.callIn(partner.def.id);
      await this.hopIn(spr2, partner, pos);
    } else this.tween({ targets: spr2, x: pos.x, y: pos.y, duration: 250, ease: 'Quad.easeOut' });
    this.updateShield();
    await this.say(kept ? `${lead.f.name} and ${partner.name} fight on together!` : `Go, ${lead.f.name} and ${partner.name}!`, 300);
    await this.duoReady();
  }
  /** De helden staan er: zone-bal, Chao Care en tips, en dan jouw eerste keuze. */
  private async duoReady() {
    await this.relicFieldStart();
    // Toy Kingdom: ook in een duo een gachapop-bal (nu beide helden in het veld staan)
    await this.gachaRoll();
    await this.chaoCare();
    for (const sl of this.heroSlots) this.setBox(sl.box, sl.f, false);
    // je eerste duo: Tails legt uit hoe het werkt (een vijand kiezen) en de gouden gloed van de SS
    await this.tip('duo');
    // (een boss heeft gewoon de rank van een boss)
    if (this.meter && this.waveDuo) await this.tip('duoRank');
    await this.roundStart();
    this.openCommand();
  }

  /** Klein wit pijltje boven de held die nu een actie kiest. */
  private showTurnMarker(sl: Slot) {
    this.hideTurnMarker();
    // boven het hoofd van wat je echt ziet (Tails' staarten en Cream's oren tellen anders mee in de frame)
    const top = this.visibleTop(sl.spr);
    const y = top.y - 12;
    this.turnMarker = this.add.triangle(top.x, y, 0, 0, 12, 0, 6, 8, 0xffffff).setStrokeStyle(2, HUD.outline).setDepth(22);
    this.tweens.add({ targets: this.turnMarker, y: y + 3, duration: 300, yoyo: true, repeat: -1 });
  }
  private hideTurnMarker() { if (this.turnMarker) this.tweens.killTweensOf(this.turnMarker); this.turnMarker?.destroy(); this.turnMarker = undefined; }
  /** Per frame: welk deel echt pixels heeft (de bovenste rij, en het midden van het bovenste stuk = het hoofd). */
  private frameTops = new Map<string, { cx: number; y0: number }>();
  /** Midden en bovenkant van het zichtbare deel van een sprite, in de wereld. */
  private visibleTop(spr: Phaser.GameObjects.Sprite) {
    const fr = spr.frame, key = `${spr.texture.key}:${fr.name}`;
    let b = this.frameTops.get(key);
    if (!b) {
      const W0 = fr.width, H0 = fr.height;
      let y0 = H0;
      for (let y = 0; y < H0 && y0 === H0; y++) for (let x = 0; x < W0; x++) if (this.textures.getPixelAlpha(x, y, spr.texture.key, fr.name) > 0) { y0 = y; break; }
      // het hoofd: de pixels in de bovenste ~12 rijen (anders trekken staarten en oren het midden opzij)
      let sx = 0, n = 0;
      for (let y = y0; y < Math.min(H0, y0 + 12); y++) for (let x = 0; x < W0; x++) if (this.textures.getPixelAlpha(x, y, spr.texture.key, fr.name) > 0) { sx += x; n++; }
      b = { cx: n ? sx / n : W0 / 2, y0: y0 === H0 ? 0 : y0 };
      this.frameTops.set(key, b);
    }
    const cx = spr.flipX ? fr.width - b.cx : b.cx;
    return { x: spr.x + (cx - spr.displayOriginX) * Math.abs(spr.scaleX), y: spr.y + (b.y0 - spr.displayOriginY) * Math.abs(spr.scaleY) };
  }

  /** Wie er kiest: iets groter (een kleine zoom), de ander iets donkerder, en een gouden rand om zijn box. Zonder `sl`: alles weer gewoon. */
  private pickerOutline?: Phaser.GameObjects.Graphics;
  private pickTweens = new Map<Phaser.GameObjects.Sprite, Phaser.Tweens.Tween>();
  private highlightPicker(sl?: Slot) {
    if (this.pickerOutline) this.tweens.killTweensOf(this.pickerOutline);
    this.pickerOutline?.destroy();
    this.pickerOutline = undefined;
    // de camera schuift een klein stukje naar wie er kiest
    if (sl) this.cam.look(this.center(sl.spr), 1.08, 500);
    for (const h of this.heroSlots) {
      if (h.gone) continue;
      const on = h === sl;
      const base = h.f.def.scale;
      this.pickTweens.get(h.spr)?.stop();
      this.pickTweens.set(h.spr, this.tweens.add({ targets: h.spr, scaleX: (on ? base * 1.08 : base) * Math.sign(h.spr.scaleX || 1), scaleY: on ? base * 1.08 : base, duration: 160, ease: 'Quad.easeOut' }));
      if (sl && !on && !h.f.fainted) h.spr.setTint(0xa8aec8); else if (!h.f.frozen) h.spr.clearTint();
    }
    if (!sl) return;
    // gouden rand om de box van wie er kiest; volgt de schuine glass-plaat (plate in makeCompactBox: 162 x 39,
    // 8 px schuin, met een donker randje van 2 px eromheen)
    const r = sl.box.root;
    const g = markHud(this.add.graphics().setDepth(21));
    const c = sl.box.card;
    const L = c ? 6 : 8, X = r.x - 3, Y = r.y - 3, BW = (c ? c.w : 162) + 6, BH = (c ? c.h : 39) + 6;
    g.lineStyle(2, 0xffd23a, 1).strokePoints([
      { x: X + L, y: Y }, { x: X + L + BW, y: Y }, { x: X + BW, y: Y + BH }, { x: X, y: Y + BH },
    ], true, true);
    this.tweens.add({ targets: g, alpha: 0.4, duration: 420, yoyo: true, repeat: -1 });
    this.pickerOutline = g;
  }

  /** Command-menu in een duo: voor elke held om de beurt (wie verdoofd is of duikt, slaat het kiezen over). */
  private duoCommand(cursor = 0) {
    while (this.duoPicking < this.heroSlots.length) {
      const sl = this.heroSlots[this.duoPicking];
      if (sl.gone || sl.f.fainted) { this.duoPicking++; continue; }
      if (sl.f.windup) {
        const m = MOVES[sl.f.windup];
        sl.f.windup = '';
        this.duoPicks.push({ slot: this.duoPicking, move: m, target: this.firstFoeIdx(), auto: true });
        this.duoPicking++;
        continue;
      }
      if (sl.f.stun > 0 || sl.f.iced > 0) { this.duoPicks.push({ slot: this.duoPicking, move: MOVES.spinAttack, target: this.firstFoeIdx(), auto: true }); this.duoPicking++; continue; }
      break;
    }
    if (this.duoPicking >= this.heroSlots.length) { void this.runDuoTurn(); return; }
    const sl = this.heroSlots[this.duoPicking];
    this.focus(sl, this.foeSlots[this.firstFoeIdx()]);
    this.rankTick();
    this.menu = 'command';
    this.cursor = cursor;
    this.fightLayer.setVisible(false);
    this.bagLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    this.statsLayer.setVisible(false);
    if (!this.cmdLayer.visible) this.slideIn(this.cmdLayer);
    this.cmdLayer.setVisible(true);
    const ready = this.teamGauge >= TEAM_GAUGE_MAX && this.aliveHeroSlots().length === 2;
    this.cmdItems[3].setText('Team').setColor(ready ? '#ffd23a' : '#8a94e0').setData('col', ready ? '#ffd23a' : '#8a94e0');
    this.cmdIcons[3]?.setAlpha(1);
    // (team-move klaar: de Team-knop wordt goud en knippert; geen tweede regel over de toets-hints heen)
    this.msg.setVisible(true).setText(`What will ${sl.f.name} do?`);
    this.tweens.killTweensOf(this.cmdItems[3]);
    this.cmdItems[3].setAlpha(1);
    if (ready) this.tweens.add({ targets: this.cmdItems[3], alpha: 0.45, duration: 380, yoyo: true, repeat: -1 });
    this.showTurnMarker(sl);
    this.highlightPicker(sl);
    this.refreshCursor();
  }

  private storePick(p: DuoPick) {
    this.duoPicks.push(p);
    this.duoPicking++;
    this.hideTurnMarker();
    this.openCommand(0);
  }
  /** X bij de tweede held: terug naar de keuze van de eerste. */
  private duoUndoPick() {
    let i = this.duoPicks.length - 1;
    while (i >= 0 && this.duoPicks[i].auto) i--;
    if (i < 0) return;
    this.duoPicking = this.duoPicks[i].slot;
    this.duoPicks = this.duoPicks.slice(0, i);
    this.openCommand(0);
  }

  /** Een move gekozen: genezen kiest een teamgenoot, een aanval kiest een doelwit (als er twee vijanden staan). */
  private async duoChooseMove(move: MoveDef) {
    let ally: Fighter | undefined;
    if (move.ally && this.party.filter(f => !f.fainted).length > 1) {
      const i = await this.choose('Heal who?', this.party.map(f => this.partyRow(f, f.fainted)), true);
      if (i < 0) { this.openFight(); return; }
      ally = this.party[i];
    }
    const alive = this.foeSlots.map((sl, i) => (sl.gone || sl.f.fainted ? -1 : i)).filter(i => i >= 0);
    const aims = move.power > 0 && !move.spread && !move.windup && !move.guard;
    if (aims && alive.length > 1) { this.openTarget({ move, ally }); return; }
    this.storePick({ slot: this.duoPicking, move, target: alive[0] ?? 0, ally });
  }

  private openTarget(tf: { move?: MoveDef; ally?: Fighter; team?: TeamMoveDef }) {
    this.targetFor = tf;
    this.menu = 'target';
    if (this.fisted) this.targetIdx = this.foeSlots.findIndex(sl => sl.f === this.enemy);
    else if (this.foeSlots[this.targetIdx]?.gone || this.foeSlots[this.targetIdx]?.f.fainted) this.targetIdx = this.firstFoeIdx();
    // een move richten: het movepaneel blijft staan (met het cursortje op de gekozen move), zodat de
    // type-pijltjes laten zien hoe de moves uitpakken tegen het doelwit dat je nu kiest
    const aimMove = !tf.team;
    this.fightLayer.setVisible(aimMove);
    this.cmdLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    this.pointer.setVisible(aimMove);
    this.showTargetFx();
    this.addTargetHits();
  }
  /** Een vijand aanwijzen met de muis of je vinger: hijzelf of zijn kaart. */
  private targetHits: Phaser.GameObjects.Zone[] = [];
  private clearTargetHits() { this.targetHits.forEach(z => z.destroy()); this.targetHits = []; }
  private addTargetHits() {
    this.clearTargetHits();
    // (de vuisten hebben hun eigen vlakken, zie openStage)
    if (this.fisted) return;
    this.foeSlots.forEach((sl, i) => {
      if (sl.gone || sl.f.fainted) return;
      const h = Math.max(48, this.bodyHeight(sl.spr) + 24), r = sl.box.root, card = sl.box.card;
      const zones = [this.add.zone(sl.home.x, sl.home.y + 8 - h / 2, 78, h).setDepth(22)];
      if (card) zones.push(markHud(this.add.zone(r.x + card.w / 2, r.y + card.h / 2, card.w, card.h).setDepth(22)));
      for (const z of zones) {
        z.setInteractive({ useHandCursor: true });
        z.on('pointerover', () => { if (this.menu === 'target' && this.targetIdx !== i) { this.targetIdx = i; this.showTargetFx(); } });
        z.on('pointerdown', () => { if (this.menu === 'target') { this.targetIdx = i; void this.confirmTarget(); } });
      }
      this.targetHits.push(...zones);
    });
  }
  /** Doelwit: gouden ring onder zijn voeten en een pijl die er van links naar wijst. */
  private showTargetFx() {
    this.clearTargetFx();
    const sl = this.foeSlots[this.targetIdx];
    // (Hyper Eggrobo: je held draait zich om; de gouden rand, de pijl en de gloed tekent het podium zelf)
    if (this.fisted) {
      this.turnTo(sl);
      this.msg.setVisible(false);
      this.drawTargetPick(this.targetFor?.move);
      this.refreshFightArrows();
      return;
    }
    const ground = { x: sl.home.x, y: sl.home.y + (sl.f.def.hover ?? 0) };
    const ring = this.add.graphics().setDepth(2);
    ring.lineStyle(2, 0xffd23a, 1).strokeEllipse(ground.x, ground.y - 2, 66, 12);
    ring.lineStyle(1, 0xffffff, 0.8).strokeEllipse(ground.x, ground.y - 2, 58, 8);
    this.tweens.add({ targets: ring, alpha: 0.35, duration: 380, yoyo: true, repeat: -1 });
    const ax = sl.spr.x - sl.spr.displayWidth / 2 - 12, ay = sl.home.y - this.bodyHeight(sl.spr) * 0.55;
    const arrow = this.add.triangle(ax, ay, 0, 0, 0, 16, 11, 8, 0xffd23a).setStrokeStyle(2, HUD.outline).setDepth(22);
    this.tweens.add({ targets: arrow, x: ax + 4, duration: 300, yoyo: true, repeat: -1 });
    this.targetFx = [ring, arrow];
    // en een gouden gloed om zijn kaart linksboven
    const card = sl.box.card;
    if (card) {
      const r = sl.box.root, L = 6, X = r.x - 3, Y = r.y - 3, BW = card.w + 6, BH = card.h + 6;
      const pts = [{ x: X + L, y: Y }, { x: X + L + BW, y: Y }, { x: X + BW, y: Y + BH }, { x: X, y: Y + BH }];
      const glow = markHud(this.add.graphics().setDepth(21));
      glow.fillStyle(0xffd23a, 0.22).fillPoints(pts, true).lineStyle(4, 0xffd23a, 0.35).strokePoints(pts, true, true);
      glow.lineStyle(2, 0xfff6b0, 1).strokePoints(pts, true, true);
      this.tweens.add({ targets: glow, alpha: 0.45, duration: 380, yoyo: true, repeat: -1 });
      this.targetFx.push(glow);
    }
    audio.sfx('cursormove');
    const tf = this.targetFor;
    if (tf?.team) {
      this.msg.setVisible(true).setText(`${tf.team.name}!\nPick an enemy.`);
      this.drawTargetPick();
      return;
    }
    // een move richten: rechts in het movepaneel de vijanden zelf; de pijltjes bij de moves gelden voor hem
    this.msg.setVisible(false);
    this.drawTargetPick(tf?.move);
    this.refreshFightArrows();
  }
  private clearTargetFx() { this.targetFx.forEach(o => o.destroy()); this.targetFx = []; this.targetPick?.destroy(); this.targetPick = undefined; }
  private targetPick?: Phaser.GameObjects.Container;
  /** Wie val je aan? De vijanden zelf in het kader rechtsonder; de gekozen staat op goud. Een pijltje als je move sterk of zwak is. */
  private drawTargetPick(move?: MoveDef) {
    const y = PANEL_Y + 8, h = H - PANEL_Y - 10, g = this.add.graphics(), c = this.targetPick = markHud(this.add.container(0, 0).setDepth(33));
    sonicPanel(g, 338, y, 136, h, 'blue');
    c.add([g, this.add.zone(338, y, 136, h).setOrigin(0).setInteractive()]);
    this.foeSlots.forEach((sl, i) => {
      if (sl.gone || sl.f.fainted) return;
      const w = 50, x = 342 + i * (w + 2), ty = y + 4, th = h - 9, on = i === this.targetIdx, f = sl.f;
      g.fillStyle(on ? KIT.gold : HUD.outline).fillRect(x, ty, w, th);
      g.fillGradientStyle(on ? 0xfff0a0 : 0x2a44c8, on ? 0xfff0a0 : 0x2a44c8, on ? 0xe89a00 : 0x0c1250, on ? 0xe89a00 : 0x0c1250, 1).fillRect(x + 2, ty + 2, w - 4, th - 4);
      // zijn eigen sprite, met zijn voeten op de rand
      const im = this.add.image(x + w / 2, ty + th - 2, f.def.atlas, `${f.def.animPrefix}_idle_0`).setOrigin(0.5, 1).setFlipX(!!f.def.facesRight);
      im.setScale(Math.min(1, (th - 3) / im.height, (w - 6) / im.width));
      if (!on) im.setTint(0x9aa4d8);
      c.add(im);
      const eff = move && move.power > 0 ? typeMultiplier(moveType(this.player, move), f.type) : 1;
      if (eff !== 1) c.add(this.add.triangle(x + 5, ty + 5, 0, eff > 1 ? 6 : 0, 8, eff > 1 ? 6 : 0, 4, eff > 1 ? 0 : 6, eff > 1 ? 0x3cd85a : 0xff8a2a).setOrigin(0, 0).setStrokeStyle(1, HUD.outline));
      const hit = this.add.zone(x - 1, y, w + 2, h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch && this.menu === 'target' && this.targetIdx !== i) { this.targetIdx = i; this.showTargetFx(); } });
      hit.on('pointerdown', () => { if (this.menu === 'target') { this.targetIdx = i; void this.confirmTarget(); } });
      c.add(hit);
    });
    c.add(backArrow(this, 448, PANEL_Y + 29, () => controls.press('x'), [8, 18, 12, 8], true));
  }
  private async confirmTarget() {
    const tf = this.targetFor;
    if (!tf) return;
    this.clearTargetFx();
    audio.sfx('confirm');
    if (tf.team) { await this.doTeamMoveGame(tf.team, this.targetIdx); return; }
    if (this.fisted) { this.turnTo(this.foeSlots[this.targetIdx]); await this.runTurn(tf.move!, tf.ally); return; }
    this.storePick({ slot: this.duoPicking, move: tf.move!, target: this.targetIdx, ally: tf.ally });
  }

  /** Party in een duo: deze held wisselt met de bank (kost zijn beurt). */
  private async duoSwitchPick() {
    const bench = this.benchFighters();
    if (!bench.length) { this.errorTag('Nobody on the bench can fight'); return; }
    if (this.gachaLock > 0) { this.errorTag(`Locked in: ${this.gachaLock} more turn${this.gachaLock > 1 ? 's' : ''}`); return; }
    const i = await this.choose(`Switch ${this.player.name}\nwith who?`, this.party.map(f => this.partyRow(f, !bench.includes(f))), true);
    if (i < 0) { this.openCommand(1); return; }
    // Mystic Melody: ook in een duo kost de wissel dan geen beurt (hij wisselt meteen, en wie erin komt kiest nog iets)
    if (this.freeSwitch()) {
      this.menu = 'busy';
      this.hideTurnMarker();
      await this.duoSwap(this.heroSlots[this.duoPicking], this.party[i]);
      await this.melodyToast();
      this.openCommand(0);
      return;
    }
    this.storePick({ slot: this.duoPicking, move: MOVES.spinAttack, target: this.firstFoeIdx(), swap: this.party[i] });
  }

  /** Team in het menu: de team-move van dit duo, als de meter vol is (een gratis bonus, kost geen beurt). */
  private teamCommand() {
    const heroes = this.aliveHeroSlots();
    const tm = heroes.length === 2 ? teamMoveFor(heroes[0].f.def.id, heroes[1].f.def.id) : undefined;
    if (!tm) { this.errorTag('Needs both on the field'); return; }
    if (this.teamGauge < TEAM_GAUGE_MAX) { this.errorTag(`Team gauge ${this.teamGauge}/${TEAM_GAUGE_MAX}`); return; }
    const alive = this.foeSlots.map((sl, i) => (sl.gone || sl.f.fainted ? -1 : i)).filter(i => i >= 0);
    if (!tm.both && tm.power > 0 && alive.length > 1) { this.openTarget({ team: tm }); return; }
    void this.doTeamMoveGame(tm, alive[0] ?? 0);
  }

  /** Team in een solo-gevecht: meter vol = kies met wie je de team-move doet. Dit kost je beurt. */
  private async soloTeamCommand() {
    if (this.tutorialMode) { this.errorTag('Duo battles only'); return; }
    if (this.trapped()) { this.errorTag('Trapped in ice'); return; }
    const mates = this.teamMates();
    if (!mates.length) { this.errorTag(this.party.length > 1 ? this.noMate() : 'You need a teammate'); return; }
    if (!this.soloReady()) { this.errorTag(`Team gauge ${this.teamGauge}/${TEAM_GAUGE_MAX}`); return; }
    const i = await this.teamPick(mates);
    if (i < 0) { this.openCommand(3); return; }
    await this.doSoloTeamMove(teamMoveFor(this.player.def.id, mates[i].def.id)!, mates[i]);
  }

  /** Met wie? Per teamgenoot een kaart in de kleuren van het duo: hun Advance 3-art, de naam van de move en wat hij doet. */
  private teamPick(mates: Fighter[]): Promise<number> {
    this.endChoice();
    this.cmdLayer.setVisible(false); this.fightLayer.setVisible(false); this.pointer.setVisible(false);
    this.menu = 'choice';
    this.choiceRows = mates.map(f => ({ label: f.name }));
    this.choiceCancel = true;
    this.choiceTexts = [];
    this.choiceReadyAt = performance.now() + ((window as unknown as { __noInputLock?: boolean }).__noInputLock ? 0 : HOLD_MS);
    this.screenSig = '';
    const c = this.choiceLayer = this.add.container(0, 0).setDepth(46);
    c.add(this.add.rectangle(0, 0, W, H, 0x05061a, 0.8).setOrigin(0).setInteractive());
    const banner = titleBanner(this, 'TEAM', KIT.gold, KIT.goldDark);
    c.add([banner.g, banner.t]);
    const me = this.player.def.id, cw = 196, ch = 170, gap = 24, x0 = Math.round((W - (mates.length * (cw + gap) - gap)) / 2) - 8, y0 = 54;
    const cards = mates.map((f, i) => {
      const id = f.def.id, tm = teamMoveFor(me, id)!, key = [me, id].sort().join('_'), card = this.add.container(x0 + i * (cw + gap), y0 + 40).setAlpha(0);
      const edge = this.add.graphics(), g = this.add.graphics(), [a1, a2] = HERO_COLORS[me], [b1, b2] = HERO_COLORS[id];
      slant(g, 0, 0, cw, ch, 18, a1, a2);
      // de rechterhelft in de kleur van je teamgenoot, met een witte naad
      slant(g, cw / 2, 0, cw / 2, ch, 18, b1, b2);
      slant(g, cw / 2 + 11, 0, 3, 108, 11, 0xffffff);
      g.fillStyle(0xffffff, 0.08);
      for (let x = 0; x < cw; x += 10) g.fillTriangle(x + 18, 0, x + 23, 0, x + 5, ch);
      card.add([edge, g]);
      if (this.textures.exists(`duo_${key}`)) { const im = this.add.image(cw / 2 + 12, 106, `duo_${key}`).setOrigin(0.5, 1); card.add(im.setScale(Math.min(1, 98 / im.height))); }
      else for (const [n, who] of [me, id].entries()) { const im = this.add.image(cw / 2 + (n ? 56 : -32), 106, ...artOf(who)).setOrigin(0.5, 1); card.add(im.setScale((who === 'shadow' ? 92 : 82) / im.height)); }
      const plate = this.add.graphics();
      slab(plate, 4, 108, cw - 4, 17, true, 8);
      card.add([plate, centerIn(text(this, 0, 0, tm.name.toUpperCase(), KIT.textNavy, 8), 4, 108, cw - 4, 17, 8)]);
      const dark = this.add.graphics();
      slant(dark, 1, 126, cw - 2, 43, 4, 0x060818, 0x060818, 0.78);
      card.add([dark, text(this, cw / 2 + 2, 132, tm.power ? `PWR ${soloPower(tm)}` : 'SUPPORT', RICH.good).setOrigin(0.5, 0)]);
      soloParts(tm).forEach(([who, what], n) => card.add(text(this, cw / 2 + 2, 144 + n * 11, what, HERO_TEXT[who]).setOrigin(0.5, 0)));
      const hit = this.add.zone(0, 0, cw + 18, ch).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'choice' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); } });
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapChoice(p, i));
      card.add(hit);
      c.add(card);
      this.tweens.add({ targets: card, alpha: 1, duration: 200, delay: i * 50 });
      return { card, edge };
    });
    const bar = bottomBar(this, '> TEAM UP WITH WHO?', '', 232);
    c.add([bar.g, bar.l, bar.r, this.pickKeys(true)]);
    this.cursor = 0;
    const refresh = () => cards.forEach((k, i) => {
      const sel = i === this.cursor;
      k.edge.clear();
      slant(k.edge, -3, -3, cw + 6, ch + 6, 18, sel ? KIT.gold : KIT.ink);
      (k.card.getData('lift') as Phaser.Tweens.Tween | undefined)?.stop();
      k.card.setData('lift', this.tweens.add({ targets: k.card, y: y0 - (sel ? 8 : 0), duration: 160, ease: 'Cubic.easeOut' }));
    });
    this.partyUi = { refresh };
    refresh();
    audio.sfx('whoosh', { volume: 0.35 });
    return new Promise(res => { this.choiceResolve = res; });
  }

  /** Een held wisselen met iemand van de bank (dezelfde animatie als een gewone wissel). */
  private async duoSwap(sl: Slot, next: Fighter, gust = false) {
    this.focus(sl);
    await this.switchTo(next, true, gust);
    sl.f = next;
    this.setBox(sl.box, next, false);
  }

  /** Een ronde in een duo: jouw keuzes en die van de vijanden, op volgorde van priority en speed. */
  private async runDuoTurn() {
    this.grooveRoll();
    this.rv.turns++;
    this.roundNo++;
    this.log.round();
    this.menu = 'busy';
    this.pointer.setVisible(false);
    this.toggleEnemy(false);
    this.hideTurnMarker();
    this.highlightPicker();
    this.cmdLayer.setVisible(false);
    this.fightLayer.setVisible(false);
    await this.turnStartRelics();
    type Act = { hero: boolean; slot: Slot; who: Fighter; move: MoveDef; target: number; ally?: Fighter; swap?: Fighter };
    const acts: Act[] = this.duoPicks.map(p => {
      const sl = this.heroSlots[p.slot];
      return { hero: true, slot: sl, who: sl.f, move: p.move, target: p.target, ally: p.ally, swap: p.swap };
    });
    for (const fs of this.aliveFoeSlots()) {
      const hs = Phaser.Utils.Array.GetRandom(this.aliveHeroSlots());
      this.focus(hs, fs);
      const move = this.pickEnemyMove();
      fs.f.chargeReady = fs.f.charged;
      acts.push({ hero: false, slot: fs, who: fs.f, move, target: this.heroSlots.indexOf(hs) });
    }
    // Speed Shoes: ook in een duo gaat je eerste aanval van de wave eerst (de eerste die je koos)
    const shoes = this.hasRelic('speedShoes') && this.rv.speedShoes ? acts.find(a => a.hero && !a.swap && isAttack(a.move)) : undefined;
    if (shoes) this.rv.speedShoes = false;
    // wissels eerst, dan priority, dan speed
    const tier = (a: Act) => (a.swap ? 99 : a === shoes ? 90 : a.who.has('quick') ? 50 : a.move.priority);
    const tieBreak = new Map(acts.map(a => [a, Math.random()]));
    // Music Plant: tussen iemand met Syncope en iemand zonder gaat de langzaamste eerst
    acts.sort((a, b) => {
      if (tier(a) !== tier(b)) return tier(b) - tier(a);
      const flip = this.noteOn(a.who, 'syncope') !== this.noteOn(b.who, 'syncope');
      const d = flip ? a.who.spd - b.who.spd : b.who.spd - a.who.spd;
      return d || tieBreak.get(b)! - tieBreak.get(a)!;
    });
    this.flinched.clear();
    for (const a of acts) {
      if (!this.aliveFoeSlots().length || !this.aliveHeroSlots().length) break;
      if (a.hero) {
        if (a.slot.gone || a.slot.f !== a.who || a.who.fainted) continue;
        if (a.swap) {
          if (!a.swap.fainted && this.benchFighters().includes(a.swap)) await this.duoSwap(a.slot, a.swap);
          continue;
        }
        let ts = this.foeSlots[a.target];
        if (!ts || ts.gone || ts.f.fainted) ts = this.aliveFoeSlots()[0];
        this.focus(a.slot, ts);
        this.lastLanded = false;
        this.lastDealt = 0;
        await this.act(a.who, ts.f, a.move, a.ally);
        if (a === shoes && !a.who.fainted) this.shoesBoost(a.who);
        // Super Combo en Thunder Shoot raken in een duo beide vijanden
        const other = this.aliveFoeSlots().find(x => x !== ts);
        // Ultimate Lifeform (Shadow): zijn klap raakt de andere vijand ook, voor 50%
        if (!a.move.spread && other && this.lastLanded && this.lastDealt > 0 && !a.who.fainted && chaosControlled(a.who)) await this.chaosSpearHit(a.slot, other);
        if (a.move.spread && other && this.lastLanded && !a.who.fainted) {
          this.focus(a.slot, other);
          // (wat maar één keer hoort te gebeuren zat al in de eerste klap)
          const perDebris = a.move.perDebris ?? 0;
          this.echoHit = true;
          await this.doAttack(a.who, other.f, { ...a.move, power: a.move.power + perDebris * a.who.debrisThrown, perDebris: undefined, throwDebris: undefined, noLift: true, selfStages: undefined, teamTwirl: undefined, clearField: undefined }, undefined, 'multi');
          this.echoHit = false;
        }
        // Glove Punch: Tails wisselt met de bank (geen bank = geen wissel)
        if (a.move.pivot && this.lastLanded && !a.who.fainted && a.slot.f === a.who && this.gachaLock <= 0) {
          const bench = this.benchFighters();
          if (bench.length) {
            await this.say(`${a.who.name} swaps out!`, 300);
            const next = bench.length > 1 ? this.party[await this.choose('Who comes in?', this.party.map(f => this.partyRow(f, !bench.includes(f))), false)] : bench[0];
            const baton = this.handsOver(a.who, a.move);
            await this.duoSwap(a.slot, next);
            if (baton.length) await this.batonPass(next, baton, !!a.move.stealRaises);
            for (const [k, v] of Object.entries(a.move.pivotStages ?? {})) await this.changeStage(next, k as StageKey, v ?? 0);
            if (this.hasRelic('gloveSpring')) this.gloveSpringFor = next;
          } else await this.keepStolen(a.who, a.move);
        } else await this.keepStolen(a.who, a.move);
        await this.duoFoesDown();
      } else {
        if (a.slot.gone || a.who.fainted) continue;
        let hs = this.heroSlots[a.target];
        if (!hs || hs.gone || hs.f.fainted) hs = Phaser.Utils.Array.GetRandom(this.aliveHeroSlots());
        // (een boss met een eigen regel kiest pas nu: ging zijn hamer er deze ronde af, dan schrikt hij)
        this.focus(hs, a.slot);
        const move = a.who.rule ? this.pickEnemyMove() : a.move;
        // de hamer van de Egg Hammer Tank II raakt je hele duo: eerst wie vooraan staat, dan de ander
        const up = this.aliveHeroSlots(), both = move.rule === 'swing' && up.length > 1;
        if (both) hs = up.reduce((p, q) => (q.home.x > p.home.x ? q : p));
        // Guard (Knuckles) springt voor zijn partner (die hamer houdt hij dus voor allebei tegen). Niet als de vijand deze beurt niks doet of
        // iets anders dan een aanval: dan stond er "Knuckles jumps in front of Tails!" en laadde Eggman alleen op
        const strikes = isAttack(move) && a.who.stun <= 0 && a.who.iced <= 0 && !this.flinched.has(a.who) && !this.timeStopped.has(a.who);
        const guard = strikes ? up.find(x => x.f.guarding && (both || x !== hs)) : undefined;
        let goBack: (() => Promise<void>) | undefined;
        if (guard) {
          const mate = both ? up.find(x => x !== guard)! : hs;
          await this.say(`${guard.f.name} jumps in front of ${mate.f.name}!`, 300);
          if (!both) this.tween({ targets: guard.spr, x: (guard.home.x + mate.home.x) / 2 + 10, duration: 140, yoyo: true, hold: 300 });
          else if (guard.home.x < mate.home.x) goBack = await this.stepUp(guard, mate);
          hs = guard;
        }
        const also = both && !guard ? up.find(x => x !== hs) : undefined;
        this.focus(hs, a.slot);
        this.alsoHit = also;
        await this.act(a.who, hs.f, move);
        this.alsoHit = undefined;
        await goBack?.();
        for (const x of [hs, also]) if (x?.f.fainted) await this.goDown(x.f, x.spr);
        if (this.tagged) {
          this.tagged = false;
          const bench = this.benchFighters();
          if (bench.length && !hs.f.fainted && !a.who.fainted) {
            await this.say(`${hs.f.name} swaps out!`, 300);
            const next = bench.length > 1 ? this.party[await this.choose('Who comes in?', this.party.map(f => this.partyRow(f, !bench.includes(f))), false)] : bench[0];
            await this.duoSwap(hs, next);
            this.focus(hs, a.slot);
            await this.tagHit(next);
          }
        }
        await this.duoFoesDown();
      }
    }
    this.flinched.clear();
    for (const sl of this.heroSlots) {
      sl.f.guarding = false;
      sl.f.debrisSafe = false;
      if (!sl.gone && !sl.f.fainted && sl.spr.anims.currentAnim?.key.endsWith('_guard')) sl.spr.play(sl.f.anim('idle'));
    }
    await this.duoTickSuper();
    if (!this.aliveFoeSlots().length) { await this.winRoundTick(); await this.duoWin(); return; }
    if (!(await this.duoFaints())) return;
    await this.duoEndOfTurn();
    if (!this.aliveFoeSlots().length) { await this.duoWin(); return; }
    if (!(await this.duoFaints())) return;
    this.duoPicks = [];
    this.duoPicking = 0;
    await this.roundStart();
    this.openCommand(0);
  }

  /** Guard tegen een klap op allebei: hij gaat voor zijn partner staan en blijft daar tot de klap geweest is (roep dan aan wat je terugkrijgt). */
  private async stepUp(guard: Slot, mate: Slot) {
    const { home, spr } = guard, depth = spr.depth;
    guard.home = { x: mate.home.x + 28, y: mate.home.y + 1 };
    spr.setDepth(mate.spr.depth + 0.05);
    await this.tween({ targets: spr, ...guard.home, duration: 160, ease: 'Quad.easeOut' });
    return async () => {
      guard.home = home;
      this.focus(guard);
      await this.tween({ targets: spr, ...home, duration: 180, ease: 'Quad.easeInOut' });
      spr.setDepth(depth);
    };
  }

  /**
   * Chaos Spear (Ultimate Lifeform): een speer naar de andere vijand, 50% van de hele klap van Shadow, ook als de eerste vijand daar
   * KO van ging (Duncan, 20 dec 2026: eerst telde alleen de HP die hij nog had).
   */
  private async chaosSpearHit(from: Slot, to: Slot) {
    const f = to.f;
    const a = this.center(from.spr), b = this.center(to.spr);
    this.log.move(from.f, f, 'Chaos Spear', false);
    await chaosSplash(this, a.x, a.y - 6, b.x, b.y);
    const cap = shieldCap(f, Math.max(1, Math.round(chaosSpearSplash(this.lastDealt) * ruleTaken(f))));
    const before = f.hp;
    f.hp = Math.max(0, f.hp - cap.damage);
    from.f.runDmg += before - f.hp;
    this.log.hit(f, before - f.hp, { broken: cap.broken });
    this.hitFlash(to.spr);
    this.popNumber(to.spr.x, to.spr.y - this.bodyHeight(to.spr) - 4, `-${before - f.hp}`, '#ff8ad8');
    this.callout(to.spr, 'CHAOS SPEAR!', CALLOUT.super, 2);
    audio.sfx('enemyhit', { volume: 0.6 });
    if (cap.broken) { this.shieldBreakFx(to.box, f, cap.broken); audio.sfx('monitorbreak', { volume: 0.7 }); }
    await this.setBox(to.box, f, true);
    await this.wait(350);
    if (cap.broken && !f.fainted) await this.shieldBroke(f, cap.broken);
    // een KO met de speer telt ook voor zijn Boost
    if (f.hp === 0 && from.f.boost < MAX_BOOST) {
      from.f.gainBoost(LIFEFORM_KO_BOOST);
      this.setBox(from.box, from.f, false);
      this.popWord(from.f, `+${LIFEFORM_KO_BOOST} BOOST`, '#6ad8ff');
    }
  }

  private async duoTickSuper() {
    for (const sl of [...this.heroSlots, ...this.foeSlots]) {
      const f = sl.f;
      if (sl.gone || f.superTurns <= 0) continue;
      f.superTurns--;
      // (het Super-icoontje verdwijnt vanzelf)
    }
    for (const sl of this.aliveHeroSlots()) await this.tickForm(sl.f);
  }

  /** Einde van een ronde in een duo: tellers, de vijanden (Piggy Bank, Slot...) en gif/hitte voor je helden. */
  private async duoEndOfTurn() {
    if (this.teamBless > 0) this.teamBless--;
    for (const fs of this.aliveFoeSlots()) {
      const hs = this.aliveHeroSlots()[0];
      if (!hs) break;
      this.focus(hs, fs);
      this.foeFled = false;
      await this.foeEndOfTurn();
      if (this.foeFled) { await this.duoFoeFlee(fs); this.foeFled = false; }
    }
    await this.duoFoesDown();
    for (const hs of this.aliveHeroSlots()) {
      this.focus(hs, this.aliveFoeSlots()[0] ?? this.foeSlots[0]);
      await this.heroEndOfTurn();
    }
    if (this.aliveFoeSlots().length) await this.zoneRoundEnd();
    else await this.zoneWinTick();
  }

  /** Vijanden die net neergingen: ontploffen en uit beeld. */
  private async duoFoesDown() {
    if (await this.hammerTankDown()) return;
    for (const sl of this.foeSlots) {
      if (sl.gone || !sl.f.fainted) continue;
      sl.gone = true;
      this.stopHover(sl.spr);
      this.updateCounterAuras();
      if (!this.player.fainted) this.player.runKos++;
      const c = this.center(sl.spr);
      const boom = this.add.sprite(c.x, c.y + 10, 'badniks').setOrigin(0.5, 1).setScale(sl.f.def.scale * 1.1).setDepth(16);
      boom.play('explosion');
      boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
      audio.sfx('monitorbreak');
      this.burst(c.x, c.y, 0xf2c230, 18);
      this.tween({ targets: sl.box.root, alpha: 0, duration: 300 });
      this.time.delayedCall(120, () => sl.spr.setVisible(false));
      await this.wait(450);
      await this.say(`Enemy ${sl.f.name} was destroyed!`, 300);
    }
  }
  /** Slot vlucht met je rings: hij is weg (geen EXP of rings voor hem). */
  private async duoFoeFlee(sl: Slot) {
    sl.f.fled = true;
    sl.gone = true;
    this.stopHover(sl.spr);
    sl.spr.play(sl.f.anim('attack'));
    audio.sfx('dash', { volume: 0.6 });
    this.tween({ targets: sl.spr, y: sl.spr.y - 140, x: sl.spr.x + 60, alpha: 0, duration: 600, ease: 'Quad.easeIn' });
    this.tween({ targets: sl.box.root, alpha: 0, duration: 300 });
    await this.wait(650);
    sl.spr.setVisible(false);
    await this.say(`${sl.f.name} flew off with ${sl.f.stolen} of your rings!`, 500);
  }

  /** Helden die neergingen: iemand van de bank erin, of die plek blijft leeg. false = iedereen is neer (game over). */
  private async duoFaints(): Promise<boolean> {
    for (const sl of this.heroSlots) {
      if (sl.gone || !sl.f.fainted) continue;
      sl.f.runDowns++;
      this.defeatedBy = this.who(this.aliveFoeSlots()[0]?.f ?? this.foeSlots[0].f);
      this.focus(sl);
      await this.goDown(sl.f, sl.spr);
      this.setBox(sl.box, sl.f, false);
      await this.say(`${sl.f.name} is down!`, 400);
      const bench = this.benchFighters();
      if (bench.length && this.aliveFoeSlots().length) {
        const next = bench.length > 1 ? this.party[await this.choose(`Who replaces\n${sl.f.name}?`, this.party.map(f => this.partyRow(f, !bench.includes(f))), false)] : bench[0];
        await this.duoSwap(sl, next);
      } else {
        sl.gone = true;
        this.dropStages(sl.f);
        this.tween({ targets: [sl.box.root, sl.spr], alpha: 0.35, duration: 250 });
      }
    }
    if (!this.aliveHeroSlots().length) { await this.loseRun(); return false; }
    return true;
  }

  /** Een team-move: een gratis bonus, kost geen beurt. Daarna kiezen je helden gewoon verder. */
  private async doTeamMoveGame(tm: TeamMoveDef, targetIdx: number) {
    this.menu = 'busy';
    this.pointer.setVisible(false);
    this.cmdLayer.setVisible(false);
    this.fightLayer.setVisible(false);
    this.hideTurnMarker();
    this.highlightPicker();
    const heroes = this.aliveHeroSlots();
    if (heroes.length < 2) { this.openCommand(0); return; }
    const lead = heroes[0].f.atk >= heroes[1].f.atk ? heroes[0] : heroes[1];
    const mate = heroes.find(h => h !== lead)!;
    if (FILMS[tm.id]) this.log.team(lead.f, mate.f, tm.name);
    this.teamGauge = 0;
    this.updateGauge();
    this.msg.setText('');
    const targets = tm.both ? this.aliveFoeSlots() : [this.foeSlots[targetIdx]].filter(sl => sl && !sl.gone && !sl.f.fainted);
    const move = teamMoveDef(tm);
    // de film: de HUD (boxen, tekstvak, menu's) gaat weg en stand-ins spelen de scène (Z / spatie = overslaan)
    this.cam.reset(200);
    this.quietSay = true;
    this.tweens.add({ targets: this.cam.hud, alpha: 0, duration: 150 });
    const film = new Film({
      scene: this, cam: this.cam, heroes: heroes.map(h => ({ id: h.f.def.id, spr: h.spr, home: h.home })),
      foes: [...targets, ...this.aliveFoeSlots().filter(x => !targets.includes(x))].map(x => x.spr), parts: tm.parts,
    });
    const script = FILMS[tm.id];
    // een duo zonder eigen film krijgt alleen de titelkaart, en dan de gewone aanval
    if (!script) { await film.part(() => film.titleCard(lead.f.def.id, mate.f.def.id, `${tm.name.toUpperCase()}!`, tm.parts)); film.end(); this.quietSay = false; this.cam.hud.setAlpha(1); }
    if (script && !tm.power) await film.part(() => script.play(film, () => {}));
    const hit: Slot[] = [];
    for (const [i, t] of targets.entries()) {
      if (t.f.fainted) continue;
      this.focus(lead, t);
      this.critBonus = 0; this.chargedHit = false;
      this.dmgBonus = this.teamBless > 0 ? 1 + this.teamBlessBonus : 1;
      if (tm.power > 0) {
        this.calloutRank = 0;
        // de film speelt tot en met de klap (strike doet de schade); overgeslagen = meteen de klap
        if (script) await this.doAttack(lead.f, t.f, move, undefined, 'multi', async strike => {
          if (i === 0) await film.part(() => script.play(film, strike));
          else if (script.second) await film.part(() => script.second!(film, strike));
          strike();
        });
        else await this.doAttack(lead.f, t.f, move);
      }
      if (!t.f.fainted) hit.push(t);
    }
    this.dmgBonus = 1;
    if (script) {
      await this.duoFoesDown();
      if (script.outro) await film.part(() => script.outro!(film));
      film.end();
      this.quietSay = false;
      this.cam.reset(1); this.cam.snap();
      this.tweens.add({ targets: this.cam.hud, alpha: 1, duration: 200 });
      await this.playAfterFilm();
    }
    for (const t of hit) {
      for (const [k, v] of Object.entries(tm.targetStages ?? {})) await this.changeStage(t.f, k as StageKey, v);
      if (tm.sabotage) { const k = sabotageStat(t.f); if (k) await this.changeStage(t.f, k, -1); }
      if (tm.stunChance && canStun(t.f) && this.luckRoll() < this.teamChance(lead.f, tm.stunChance)) { t.f.stun = Math.max(t.f.stun, 1); this.refreshStatus(); await this.wait(400); }
    }
    await this.duoFoesDown();
    if (tm.skipTurn && !this.skipUsed && this.aliveFoeSlots().length) {
      this.skipUsed = true;
      for (const t of this.aliveFoeSlots()) if (canStun(t.f)) { t.f.stun = Math.max(t.f.stun, 1); this.popWord(t.f, 'TIME STOP', '#9adfff'); }
      await this.wait(500);
    }
    for (const h of [lead, mate]) {
      if (h.f.fainted) continue;
      this.focus(h);
      if (tm.heal && h.f.hp < h.f.maxHp) {
        const n = Math.min(h.f.maxHp - h.f.hp, Math.ceil(h.f.maxHp * tm.heal));
        h.f.hp += n;
        hearts(this, h.spr.x, h.spr.y - this.bodyHeight(h.spr) * 0.6, 5, 0x7cf07c);
        this.popNumber(h.spr.x, h.spr.y - this.bodyHeight(h.spr) - 4, `+${n}`, '#7cf07c');
      }
      if (tm.recoil) {
        const cost = Math.ceil(h.f.maxHp * tm.recoil);
        h.f.hp = Math.max(0, h.f.hp - cost);
        this.hitFlash(h.spr);
        this.popNumber(h.spr.x, h.spr.y - this.bodyHeight(h.spr) - 4, `-${cost}`, '#ff9a5a');
      }
      if (tm.boost) { h.f.gainBoost(tm.boost); this.popWord(h.f, `+${tm.boost} BOOST`, '#6ad8ff'); }
      if (tm.debris && usesDebris(h.f)) h.f.debris = Math.min(MAX_DEBRIS, h.f.debris + tm.debris);
      if (tm.bless) this.popWord(h.f, `+${Math.round((tm.blessBonus ?? TEAM_BLESS_BONUS) * 100)}% DMG`, '#e85a9a');
      if (tm.evade === h.f.def.id) { h.f.evade = Math.max(h.f.evade, 1); this.popWord(h.f, 'DODGE READY', '#ffd23a'); await this.wait(350); }
      for (const b of tm.buffs ?? []) if (b.who === 'both' || b.who === h.f.def.id) for (const [k, v] of Object.entries(b.stages)) await this.changeStage(h.f, k as StageKey, v);
      await this.setBox(h.box, h.f, true);
    }
    // (de effecten zijn pops per held; het schild zie je om je team heen)
    if (tm.shield) { this.buffs.shieldHit = true; this.updateShield(); }
    if (tm.bless) this.blessTeam(tm);
    if (tm.heal || tm.recoil || tm.boost || tm.shield || tm.bless) await this.wait(500);
    if (!this.aliveFoeSlots().length) { await this.duoWin(); return; }
    if (!(await this.duoFaints())) return;
    this.openCommand(0);
  }

  /** Meer schade voor je team uit een team move (Cream: +50%, 4 beurten); een nieuwe vervangt de oude. */
  private blessTeam(tm: TeamMoveDef) {
    this.teamBless = tm.bless ?? 0;
    this.teamBlessBonus = tm.blessBonus ?? TEAM_BLESS_BONUS;
    this.teamBlessFrom = tm.name;
  }

  /**
   * Team-move in een solo-gevecht: een teamgenoot komt van de bank mee in de film, en gaat daarna weer terug. Alle stats gaan naar
   * wie er in het veld staat; HP en Boost krijgen ze allebei. Dit kost je beurt: daarna is de vijand (in een duo is hij gratis).
   */
  private async doSoloTeamMove(tm: TeamMoveDef, mate: Fighter) {
    const p = this.player, e = this.enemy;
    this.log.round();
    this.log.team(p, mate, tm.name);
    this.menu = 'busy';
    this.pointer.setVisible(false);
    this.cmdLayer.setVisible(false);
    this.teamGauge = 0;
    this.updateGauge();
    this.msg.setText('');
    // (Hyper Eggrobo: de film speelt met de vuist waar je naar kijkt; een team move voor allebei raakt de andere zodra hij klaar is)
    const st = this.stage, other = tm.both && tm.power > 0 ? this.fistsUp()[1] : undefined, power = soloPower(tm);
    if (st) st.film(true); else this.cam.reset(200);
    this.quietSay = true;
    this.tweens.add({ targets: this.cam.hud, alpha: 0, duration: 150 });
    const film = new Film({ scene: this, cam: this.cam, foes: [this.foe], parts: soloParts(tm),
      heroes: [{ id: p.def.id, spr: this.hero, home: DUO_HERO_POS[0] }, { id: mate.def.id, home: DUO_HERO_POS[1] }] });
    const script = FILMS[tm.id]!;
    if (!tm.power) await film.part(() => script.play(film, () => {}));
    else {
      this.critBonus = 0; this.chargedHit = false;
      this.dmgBonus = this.teamBless > 0 ? 1 + this.teamBlessBonus : 1;
      this.calloutRank = 0;
      await this.doAttack(p, e, { ...teamMoveDef(tm), power }, undefined, 'multi', async strike => { await film.part(() => script.play(film, strike)); strike(); });
      this.dmgBonus = 1;
    }
    if (script.outro) await film.part(() => script.outro!(film));
    film.end();
    this.quietSay = false;
    if (st) { st.film(false); st.go(this.fisted ? 'far' : 'close', 1); } else this.cam.reset(1);
    this.cam.snap();
    this.hero.setVisible(true).play(p.anim('idle'));
    this.tweens.add({ targets: this.cam.hud, alpha: 1, duration: 200 });
    await this.aeroStance();
    await this.handStance();
    if (other && !other.f.fainted) await this.filmEcho(p, other, { ...teamMoveDef(tm), power });
    await this.playAfterFilm();
    await this.backUnder();
    if (!e.fainted) {
      for (const [k, v] of Object.entries(tm.targetStages ?? {})) await this.changeStage(e, k as StageKey, v);
      if (tm.sabotage) { const k = sabotageStat(e); if (k) await this.changeStage(e, k, -1); }
      if (tm.stunChance && canStun(e) && this.luckRoll() < this.teamChance(p, tm.stunChance)) { e.stun = Math.max(e.stun, 1); this.refreshStatus(); await this.wait(400); }
      if (tm.skipTurn && !this.skipUsed && canStun(e)) { this.skipUsed = true; e.stun = Math.max(e.stun, 1); this.refreshStatus(); this.popWord(e, 'TIME STOP', '#9adfff'); await this.wait(500); }
    }
    await this.ruleStance();
    for (const f of [p, mate]) {
      if (tm.heal && f.hp < f.maxHp) {
        const n = Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * tm.heal));
        f.hp += n;
        if (f === p) {
          hearts(this, this.hero.x, this.hero.y - this.bodyHeight(this.hero) * 0.6, 5, 0x7cf07c);
          this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `+${n}`, '#7cf07c');
        }
      }
      if (tm.recoil) {
        // (de team-move zelf slaat nooit iemand neer)
        const cost = Math.min(f.hp - 1, Math.ceil(f.maxHp * tm.recoil));
        f.hp -= cost;
        if (f === p && cost > 0) { this.hitFlash(this.hero); this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${cost}`, '#ff9a5a'); }
      }
      if (tm.boost) f.gainBoost(tm.boost);
      if (tm.debris && usesDebris(f)) f.debris = Math.min(MAX_DEBRIS, f.debris + tm.debris);
    }
    if (tm.boost) this.popWord(p, `+${tm.boost} BOOST`, '#6ad8ff');
    if (tm.bless) { this.blessTeam(tm); this.popWord(p, `+${Math.round(this.teamBlessBonus * 100)}% DMG`, '#e85a9a'); }
    if (tm.evade) { p.evade = Math.max(p.evade, 1); this.popWord(p, 'DODGE READY', '#ffd23a'); await this.wait(350); }
    for (const b of tm.buffs ?? []) for (const [k, v] of Object.entries(b.stages)) await this.changeStage(p, k as StageKey, v);
    if (tm.shield) { this.buffs.shieldHit = true; this.updateShield(); }
    this.refreshPartyHeads();
    await this.setBox(this.pBox, p, true);
    if (tm.heal || tm.recoil || tm.boost || tm.shield || tm.bless) await this.wait(400);
    if (await this.foesDown()) { this.winTickDue = true; await this.winWave(); return; }
    // de beurt van de vijand, en dan het einde van de ronde (zoals na een wissel)
    this.rv.turns++;
    this.roundNo++;
    this.log.close();
    await this.foesAct();
    await this.endRound();
  }
  /** Een team move voor twee vijanden raakt ook de vuist achter je: als de film klaar is, slaat de klap daar in. */
  private async filmEcho(p: Fighter, sl: Slot, move: MoveDef) {
    const was = this.foeSlots.find(x => x.f === this.enemy);
    this.focus(undefined, sl);
    this.critBonus = 0; this.chargedHit = false; this.calloutRank = 0;
    this.dmgBonus = this.teamBless > 0 ? 1 + this.teamBlessBonus : 1;
    await this.doAttack(p, sl.f, move, undefined, 'multi', async strike => {
      this.stage!.go(sl.home.x > this.heroHome.x ? 'front' : 'back', 400);
      await this.wait(320);
      const c = this.center(sl.spr);
      shockwave(this, c.x, c.y, 0xffffff, 90, 320);
      audio.sfx('bigexplosion', { volume: 0.6 });
      strike();
    });
    this.dmgBonus = 1;
    if (was) this.focus(undefined, was);
  }

  /** Duo gewonnen: de partner stapt opzij, het veld wordt weer gewoon, en dan de beloning (tweede vijand: een deel). */
  private async duoWin() {
    this.cam.reset(600);
    this.tut?.event('win');
    this.hideTurnMarker();
    this.clearTargetFx();
    const [a, b] = this.foeSlots, tank = this.hammerTank()?.tank;
    if (tank) await this.tankDefeat();
    const primary = tank ?? (!a.f.fled ? a : b);
    const extra = primary === a ? b : a;
    this.foeFled = primary.f.fled;
    if (!extra.f.fled && !extra.f.def.part) {
      const e = extra.f;
      const back = e.stolen ? Math.round(e.stolen * THIEF_BONUS) : 0;
      this.duoExtra = {
        // (rings komen uit je zone-rank; een Piggy Bank laat wel een zak rings vallen)
        rings: (e.def.trait === 'piggyBank' ? ringBag(this.wave) : 0) + back,
        exp: Math.round((e.def.expYield + e.level * 3) * DUO_SECOND_REWARD),
      };
    }
    // wie blijft er staan? Die krijgt de gewone sprite en box (voor de EXP); de partner staat er nog naast
    const single = this.single!;
    const alive = this.aliveHeroSlots();
    const keep = alive.find(sl => sl.spr === single.hero) ?? alive[0];
    if (keep.spr !== single.hero) {
      single.hero.setTexture(keep.f.def.atlas).setScale(keep.f.def.scale).setFlipX(true).clearTint().setAlpha(1)
        .setPosition(keep.home.x, keep.home.y).setDepth(keep.spr.depth).play(keep.f.anim('idle'));
      keep.spr.setVisible(false);
    }
    for (const sl of this.foeSlots) this.stopHover(sl.spr);
    this.player = keep.f;
    this.hero = single.hero;
    this.pBox = single.pBox;
    this.eBox = single.eBox;
    this.foe = single.foe;
    this.enemy = primary.f;
    if (tank) this.foe.setVisible(false).setAlpha(1);
    this.heroHome = { ...(keep?.home ?? { x: single.hero.x, y: single.hero.y }) };
    this.foeHome = { x: ENEMY_POS.x, y: ENEMY_POS.y };
    // ook de partner juicht (en zegt iets), net na de leider; hij blijft staan voor een eventuele volgende duo
    const boss = isBossWave(this.wave);
    const other = alive.find(sl => sl !== keep && sl.spr !== single.hero);
    this.keptPartner = other ? { f: other.f, spr: other.spr } : undefined;
    // de partner juicht tegelijk met de leider en blijft net zo lang in zijn pose: pas als de leider weer iets
    // anders doet (de volgende wave), gaat hij ook terug naar idle
    const partners = alive.filter(sl => sl !== keep);
    if (partners.length) {
      const hero = single.hero;
      let cheered = false;
      const cheer = () => {
        if (cheered) return;
        cheered = true;
        for (const sl of partners) {
          const win = sl.f.anim('bosswin');
          if (sl.spr.active) sl.spr.play(boss && this.anims.exists(win) ? win : sl.f.anim('victory'));
          this.time.delayedCall(450, () => this.victoryVoice(sl.f));
        }
      };
      const isWin = (key: string) => key === keep.f.anim('victory') || key === keep.f.anim('bosswin');
      const onStart = (a: Phaser.Animations.Animation) => {
        if (isWin(a.key)) { this.time.delayedCall(120, cheer); return; }
        if (!cheered) return;
        hero.off(Phaser.Animations.Events.ANIMATION_START, onStart);
        for (const sl of partners) if (sl.spr.active && !sl.f.fainted) sl.spr.play(sl.f.anim('idle'));
      };
      hero.on(Phaser.Animations.Events.ANIMATION_START, onStart);
      // vangnet: juicht de leider om wat voor reden ook niet, dan de partner toch
      this.time.delayedCall(2500, cheer);
    }
    this.endDuoHud();
    this.pBox.root.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.pBox.root, alpha: 1, duration: 260, delay: 120 });
    this.eBox.root.setVisible(true).setAlpha(0);
    void this.goalSign(this.player.def.id, false);
    this.setBox(this.pBox, this.player, false);
    this.refreshPartyHeads();
    await this.finishWin({ x: (DUO_FOE_POS[0].x + DUO_FOE_POS[1].x) / 2, y: DUO_FOE_POS[0].y - 24 });
  }

  /** De HUD van de duo weg (boxen, team-meter, pijltjes); de sprites blijven nog staan voor de overwinning. */
  private endDuoHud() {
    this.duo = false;
    this.cam.capY = undefined;
    // duo-boxen en team-meter vervagen in plaats van in één frame te verdwijnen
    const ui = this.duoUi;
    this.duoUi = [];
    for (const o of ui) this.tweens.add({ targets: o, alpha: 0, duration: 220, onComplete: () => o.destroy() });
    this.gaugePips = [];
    this.gaugeLabel = undefined;
    this.heroSlots = [];
    this.foeSlots = [];
    this.hammerChain?.destroy(); this.hammerChain = undefined;
    this.hammerTag?.destroy(); this.hammerTag = undefined;
    this.duoPicks = [];
    this.duoPicking = 0;
    this.teamBless = 0;
    this.clearTargetFx();
    this.hideTurnMarker();
    // terug naar 1v1: de Team-knop knippert niet meer door (dat gaf een knipperende knop na een team-move)
    this.teamButtonOff();
    this.statsHit?.setInteractive({ useHandCursor: true });
    this.highlightPicker();
    this.updateShield();
    this.showSoloGauge();
  }

  /**
   * Testmodus: een nieuwe wave midden in een duo (9, 5, START in het testmenu). Eerst terug naar de gewone HUD, zoals na
   * een gewonnen duo; anders bleven de duo-kaarten staan, was je eigen HP-box weg en stonden de hoofdjes erboven.
   */
  private abandonDuo() {
    const single = this.single;
    if (!this.duo || !single) return;
    const alive = this.aliveHeroSlots();
    const keep = alive.find(sl => sl.spr === single.hero) ?? alive[0];
    if (keep && keep.spr !== single.hero) {
      single.hero.setTexture(keep.f.def.atlas).setScale(keep.f.def.scale).setFlipX(true).clearTint().setAlpha(1)
        .setPosition(keep.home.x, keep.home.y).setDepth(keep.spr.depth).play(keep.f.anim('idle'));
      keep.spr.setVisible(false);
    }
    for (const sl of this.foeSlots) this.stopHover(sl.spr);
    if (keep) this.player = keep.f;
    this.hero = single.hero;
    this.pBox = single.pBox;
    this.eBox = single.eBox;
    this.foe = single.foe;
    this.heroHome = { ...(keep?.home ?? { x: single.hero.x, y: single.hero.y }) };
    // de partner loopt bij de nieuwe wave weg (clearDuoLeftovers), de tweede vijand ook
    const other = alive.find(sl => sl !== keep && sl.spr !== single.hero);
    this.keptPartner = other ? { f: other.f, spr: other.spr } : undefined;
    this.endDuoHud();
    this.pBox.root.setVisible(true).setAlpha(1);
    this.eBox.root.setVisible(true);
    void this.goalSign(this.player.def.id, false);
    this.setBox(this.pBox, this.player, false);
    this.refreshPartyHeads();
  }

  /** Begin van de volgende wave: de partner loopt weg, je held gaat terug naar de gewone plek, gewone platforms. */
  private async clearDuoLeftovers() {
    if (!this.duoSprites.length && this.heroHome.x === PLAYER_POS.x && this.heroHome.y === PLAYER_POS.y) return;
    const sprites = this.duoSprites;
    this.duoSprites = [];
    const partner = this.keptPartner;
    // de partner gaat uit het veld: zijn stat-veranderingen zijn weg (Amy houdt haar ATK, zoals bij een wissel)
    if (partner) this.dropStages(partner.f);
    this.keptPartner = undefined;
    this.updateShield();   // de bubbel van de partner gaat met hem mee weg
    const leaving = sprites.filter(spr => spr.visible).map(spr => spr === partner?.spr
      ? this.hopOut(spr, partner.f)
      : this.tween({ targets: spr, x: -60, alpha: 0, duration: 300 }));
    // het grote duo-platform krimpt terug terwijl je held naar zijn gewone plek loopt
    this.heroHome = { x: PLAYER_POS.x, y: PLAYER_POS.y };
    this.drawPlatforms(500);
    await Promise.all([...leaving, this.tween({ targets: this.hero, x: PLAYER_POS.x, y: PLAYER_POS.y, duration: 450, ease: 'Sine.easeInOut' })]);
    sprites.forEach(spr => spr.destroy());
    this.hero.setDepth(5);
    this.updateShield();
  }

  // ---------------------------------------------------------------- testmodus (?test in de URL)
  /** Testmenu (T in ?test) en de geluk-instelling (ALWAYS: al je kansen raken, NEVER: geen enkele). */
  private testMenu?: TestMenu;
  private luck: Luck = 'normal';
  private testRivalId?: string;
  /** Dobbelsteen voor een kans; `good` = als hij lukt is dat goed voor jou (de luck-instelling van het testmenu). */
  private luckRoll(good = true) {
    if (this.luck === 'always') return good ? 0 : 0.9999;
    if (this.luck === 'never') return good ? 0.9999 : 0;
    return Math.random();
  }
  private openTestMenu() {
    this.menu = 'busy';
    this.pointer.setVisible(false);
    const close = () => { this.testMenu?.destroy(); this.testMenu = undefined; };
    const host = {
      scene: this as Phaser.Scene,
      party: () => this.party,
      active: () => (this.duo ? this.heroSlots.filter(sl => !sl.gone).map(sl => sl.f) : [this.player]),
      relics: () => this.relics,
      toggleRelic: (id: string) => {
        if (this.relics.includes(id)) this.relics = this.relics.filter(r => r !== id);
        else { this.relics.push(id); if (id === 'chaoEgg') this.relicState.chaoEgg = 0; }
        this.applyRelicStats();
      },
      addMember: (id: string) => {
        if (this.party.length >= MAX_PARTY || this.party.some(f => f.def.id === id)) return;
        this.party.push(new Fighter(id, this.player.level));
        this.partyHeads.push(markHud(this.add.image(0, 154, 'ui', `head_${id}`).setOrigin(0, 0).setDepth(20)));
        this.applyRelicStats();
      },
      wave: () => this.wave,
      luck: () => this.luck,
      setLuck: (l: Luck) => { this.luck = l; },
      rings: () => this.rings,
      addRings: (n: number) => { this.rings = Math.max(0, this.rings + n); this.ringText.setText(`${this.rings}`); },
      bag: () => this.bag,
      setBag: (id: string, n: number) => { if (n > 0) this.bag[id] = n; else delete this.bag[id]; },
      gauge: (full: boolean) => { this.teamGauge = full ? TEAM_GAUGE_MAX : 0; this.updateGauge(); },
      resetItemsUsed: () => { this.itemsUsed = 0; },
      foe: () => this.enemy,
      refresh: () => {
        if (!this.duo) { this.setBox(this.pBox, this.player, false); if (this.enemy) this.setBox(this.eBox, this.enemy, false); }
        this.refreshPartyHeads(); this.refreshStatus(false);
      },
      start: (cfg: WaveCfg) => {
        close();
        this.abandonDuo();
        this.forceRival = cfg.rival; this.testRivalId = cfg.rivalId; this.forceDuo = cfg.duo;
        // (kies je zelf een zone, dan wil je de machine van die zone zien, en niet toevallig Shadow)
        this.forceFoe = cfg.foe ?? (cfg.zone && isMainBossWave(cfg.wave) ? 'eggman' : undefined);
        this.wave = cfg.wave;
        this.testLevels(cfg.wave);
        // testmenu ZONE: die zone op de plek van deze wave in de zone-volgorde; GACHA: de bal
        if (cfg.zone) {
          const order = [...this.zoneOrder], i = Math.floor((cfg.wave - 1) / 10) % order.length, j = order.indexOf(cfg.zone);
          if (j >= 0 && i !== j) { [order[i], order[j]] = [order[j], order[i]]; this.zoneOrder = order; }
        }
        this.forceBall = cfg.ball;
        // testmenu WILD: de zone van deze wave wordt Wild
        const zid = zoneForWave(cfg.wave, this.zoneOrder).id;
        if (cfg.wild && !this.wildZones.includes(zid)) this.wildZones.push(zid);
        if (!cfg.wild) this.wildZones = this.wildZones.filter(z => z !== zid);
        this.stopHover(this.foe);
        void this.startWave();
      },
      hotkey: (k: string) => { close(); this.openCommand(); this.testKey(k); },
      close: () => { close(); audio.sfx('back'); this.openCommand(); },
    };
    this.testMenu = new TestMenu(host);
  }

  /** Label linksonder in beeld zodat je altijd ziet dat je in de testmodus zit. */
  private drawTestBadge() {
    // (links onder de set-icoontjes: bovenin staan de knoppen en de wave-titel)
    const t = markHud(this.add.text(4, 182, '', { fontFamily: FONT, fontSize: '8px', color: '#ff6a5a', stroke: '#000000', strokeThickness: 3, lineSpacing: -2 }).setDepth(20));
    liveText(t, () => by('TEST\nT:menu', `TEST\n${controls.name('t')}:menu`, 'TEST\nmenu')).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.testKey('t'));
  }

  /**
   * Naar een boss springen: je team krijgt het level dat het daar normaal ook heeft (in de sim net zo hoog als de boss), en na wave 20
   * elke 5 waves een level extra, want zo zonder relics en upgrades is hij veel te zwaar (sim, wave 40: 73% winst op Lv 31, 95% op Lv 35,
   * en 93% in een echte run).
   */
  private testLevels(wave: number) {
    if (!isBossWave(wave)) return;
    const lv = foeLevelFor(wave, true) + Math.max(0, Math.round((wave - 20) / 5));
    for (const f of this.party) if (f.level < lv && !f.fainted) { f.level = lv; f.exp = 0; f.hp = f.maxHp; }
  }

  /** Sneltoetsen. Geeft true terug als de toets door de testmodus is afgehandeld. */
  private testKey(k: string): boolean {
    if (k === 't') {
      // het testmenu: alleen als je een actie kiest (anders loopt er iets door elkaar)
      if (this.menu === 'command' && !this.duoPicking) this.openTestMenu();
      return true;
    }
    if (k === 'u' && this.menu === 'command') {
      // U: Move Upgrade (1 uit 3). Alleen in de testmodus: de rewards die hem geven komen nog
      this.menu = 'busy';
      void this.offerUpgrades().then(() => this.openCommand());
      return true;
    }
    if ((k === 'r' || k === 'e') && this.menu === 'command') {
      // R: relic-keuze (1 uit 2), E: Eggman-relic-keuze (1 uit 3)
      this.menu = 'busy';
      const opts = k === 'r' ? rollRelics(2, this.relics, this.party.map(f => f.def.id)) : rollEggman(3, this.relics);
      void this.chooseRelic(opts, k === 'r' ? 'CHOOSE A RELIC' : 'EGGMAN RELIC', { skip: k === 'r' })
        .then(async pick => { if (pick) await this.gainRelic(pick.id); this.openCommand(); });
      return true;
    }
    if (!/^[0-9]$/.test(k)) return false;
    if (this.menu !== 'command') return true; // alleen als je een actie kiest, anders loopt er iets door elkaar
    const done = (text: string) => { this.setBox(this.pBox, this.player, false); this.refreshPartyHeads(); void this.flash(`TEST: ${text}`); };
    const jump = (wave: number) => {
      this.menu = 'busy';
      this.stopHover(this.foe);
      this.abandonDuo();
      this.wave = wave;
      void this.startWave();
    };
    switch (k) {
      case '1': this.party.forEach(f => { f.boost = MAX_BOOST; }); this.teamGauge = TEAM_GAUGE_MAX; this.updateGauge(); done('full Boost and team gauge.'); break;
      case '2':
        // +10 levels (zo kun je snel genoeg levelen voor een latere wave, bijv. de eindbaas op 90)
        this.party.forEach(f => { const before = f.maxHp; f.level += 10; f.exp = 0; if (!f.fainted) f.hp = Math.min(f.maxHp, f.hp + f.maxHp - before); });
        done(`team +10 levels (${this.player.name} is Lv.${this.player.level}).`);
        break;
      case '3':
        this.menu = 'busy';
        if (this.duo) { this.pointer.setVisible(false); this.cmdLayer.setVisible(false); this.hideTurnMarker(); this.foeSlots.forEach(sl => { sl.f.hp = 0; }); void this.duoFoesDown().then(() => this.duoWin()); break; }
        this.enemy.hp = 0; this.setBox(this.eBox, this.enemy, false);
        if (this.fisted) { this.cmdLayer.setVisible(false); void this.foesDown().then(down => { if (down) void this.winWave(); else this.openCommand(); }); break; }
        void this.winWave(); break;
      case '4': this.party.forEach(f => { f.hp = f.maxHp; }); done('team healed and revived.'); break;
      case '5': {
        if (isBossWave(this.wave)) { void this.flash('TEST: this is already the boss.'); break; }
        const to = Math.ceil(this.wave / 10) * 10;
        this.testLevels(to);
        jump(to);
        break;
      }
      case '6': this.forceRival = true; void this.flash('TEST: the next wave is a rival.'); break;
      case '7':
        this.menu = 'busy';
        this.player.hp = 0;
        this.setBox(this.pBox, this.player, false);
        void this.handleFaint().then(async ok => { if (ok) { await this.roundStart(); this.openCommand(); } });
        break;
      case '8': this.rings += 1000; this.ringText.setText(`${this.rings}`); done('+1000 rings.'); break;
      case '9': jump(Math.ceil(this.wave / 10) * 10 + 1); break;
      case '0': this.forceDuo = true; void this.flash('TEST: the next wave is a duo battle (if it can be).'); break;
    }
    return true;
  }

  /** Naam zoals hij in berichten staat: "Tails", "Enemy Buzz Beetle", "Rival Knuckles", "The Smash Fist". */
  private who(f: Fighter) { return f.def.id === 'eggHammer' ? 'The hammer' : `${f === this.player ? '' : fistOf(f) ? 'The ' : this.rival ? 'Rival ' : this.charFoe || isEggman(f) ? '' : 'Enemy '}${f.name}`; }

  /** Eén actie: eerst kijken of hij verdoofd is of flinchte, anders aanvallen. */
  private async act(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter) {
    this.log.close();
    // Egg Totem (Feedback): hoeveel Boost kost deze move echt? (gratis = 0), en zat hij vóór de move al op zijn laatste schild?
    const boost = this.party.includes(att) ? att.paysFor(move) : 0, totem = boost > 0 ? this.foesUp().find(f => f.rule?.id === 'feedback') : undefined, was = !!totem && onLastShield(totem);
    const lit = att.rule?.lit ?? 0, due = att.rule?.bomb === 0;
    const lost = (await this.actInner(att, tgt, move, ally)) === 'lost';
    // (Egg Bomber Tank: zijn beurt kwijt met een bom in zijn kanon, dan gaat die daar af)
    if (lost && loadedBomb(att.rule) && !att.fainted) await this.cannonBlows(att);
    // Eggman's boss: na zijn beurt door naar de volgende stap van zijn regel (beurt kwijt = opnieuw opladen)
    if (att.rule && !att.fainted) {
      ruleNext(att.rule, { lost, last: onLastShield(att) });
      if (!lost && BOSS_RULES[att.rule.id].gainSpd) await this.ruleFaster(att);
      // (Egg Totem: zijn beurt kwijt = de schijven die brandden zijn nu uit)
      if (lost && lit && att.rule.id === 'feedback') await this.discsDark(att, lit);
      // (Egg Cube: zijn bom zou deze beurt afgaan, maar hij kan niks doen)
      if (lost && due) await this.bombDud(att);
    }
    if (hammerDue(att.rule) && !att.fainted) await this.hammerRebuild();
    else if (att.rule?.id === 'knockOff') this.hammerCount();
    await this.ruleStance(lost && !!att.rule);
    await this.aeroStance();
    await this.handStance();
    await this.backUnder();
    this.log.close();
    if (totem && !lost) await this.feedback(totem, att, boost, was);
  }
  /** 'lost' = hij verloor zijn beurt (verdoofd, geschrokken, de tijd stond stil) */
  private async actInner(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter): Promise<'lost' | void> {
    // Time Stone: deze vijand verliest zijn beurt
    if (this.timeStopped.has(att)) {
      const why = this.timeStopped.get(att);
      this.timeStopped.delete(att);
      this.popWord(att, why === 'speed' ? 'TOO SLOW' : why === 'encore' ? 'ENCORE' : 'TIME STOP', '#9adfff');
      this.log.lost(att);
      await this.say(why === 'speed' ? `${this.who(att)} can't keep up! Your team gets an extra turn!`
        : why === 'encore' ? `Encore! ${this.who(att)} has to sit this one out!` : `Time stopped! ${this.who(att)} loses its turn!`, 450);
      await this.wait(550);
      return 'lost';
    }
    // vast in een blok ijs: deze beurt is hij kwijt
    if (att.iced > 0) { await this.iceTurn(att); return 'lost'; }
    if (move === WAIT) return 'lost';
    if (att.stun > 0) {
      att.stun--;
      this.hitFlash(att === this.player ? this.hero : this.foe);
      // wie zijn beurt mist: STUNNED plopt boven hem (de tag telt af)
      this.popWord(att, 'STUNNED', STATUS_COL.STN);
      this.log.lost(att);
      await this.wait(600);
      return 'lost';
    }
    if (this.flinched.has(att)) {
      this.popWord(att, 'FLINCHED', '#ffffff');
      this.log.lost(att);
      await this.wait(600);
      return 'lost';
    }
    // Music Plant: Wrong Note = deze beurt verdoofd (Steady kan niet verdoofd worden)
    if (this.noteOn(att, 'wrong') && canStun(att) && !chaosControlled(att)) {
      this.hitFlash(this.sprOf(att));
      this.popWord(att, 'WRONG NOTE', NOTE_INFO.wrong.hex);
      this.log.lost(att);
      await this.say(`${this.who(att)} hit a wrong note and lost the beat!`, 400);
      return 'lost';
    }
    att.lastMove = move.id;
    if (att.def.id === EMERL && move.id !== 'spinAttack') this.emerlUses[move.id] = (this.emerlUses[move.id] ?? 0) + 1;
    // gratis gebruikt (Chaos Control / Super Barrage na een KO)? Dan geen cut-in bij een kettingreactie
    this.freeUse = att.isFree(move);
    // Shield: een move van 3+ Boost = schild tegen de volgende klap dit gevecht (stapelt niet)
    if (att === this.player && this.hasRelic('shield') && !this.rv.shield && att.paysFor(move) >= SHIELD_RELIC_BOOST) {
      this.rv.shield = true; this.updateShield(); this.relicFlash('shield'); this.relicToast('shield', 'SHIELD UP', RICH.stat);
      audio.sfx('shield', { volume: 0.5 });
    }
    if (att === this.player) { this.player.spendBoost(move); this.setBox(this.pBox, this.player, false); }
    const hammer = att === this.player && this.buffs.critTurns > 0;
    if (hammer) this.buffs.critTurns--;
    this.critBonus = hammer ? HAMMER_CRIT : 0;
    // Chao Blessing: elke beurt van die kant telt (ook de move die het niet gebruikt)
    const blessed = att === this.player ? this.buffs.blessTurns > 0 : this.foeBless > 0;
    if (att === this.player && blessed) this.buffs.blessTurns--;
    else if (blessed) this.foeBless--;
    this.dmgBonus = blessed ? 1 + BLESS_BONUS : 1;
    // een team move met Cream: je team doet een paar rondes meer schade (de helden in het veld, ook in een solo-gevecht)
    if (this.teamBless > 0 && this.party.includes(att)) this.dmgBonus *= 1 + this.teamBlessBonus;
    // Charge: de opgeladen aanval doet dubbele schade (ook als hij mist is de lading op)
    this.chargedHit = att !== this.player && att.charged && att.chargeReady && move.power > 0;
    if (this.chargedHit) { att.charged = false; this.dmgBonus *= chargeMult(att); }
    // Homing Mark: een teamgenoot van wie hem markeerde raakt harder (één aanval)
    if (tgt.markedBy && this.party.includes(att) && isAttack(move)) {
      tgt.markedBy = '';
      this.dmgBonus *= 1 + MARK_BONUS;
      this.popWord(tgt, `ON TARGET +${Math.round(MARK_BONUS * 100)}%`, '#7cf07c');
    }
    // Lullaby: slaperig, dus de helft van de schade
    if (att.soothed && isAttack(move) && !isKo(move)) { att.soothed = false; this.dmgBonus *= 0.5; this.popWord(att, 'HALF ASLEEP', '#b8a0ff'); }
    if (this.party.includes(att)) {
      const aimed = this.hasRelic('ridersGoggles') && isAttack(move) && this.rv.goggles;
      this.dmgBonus *= this.relicDamage(att, tgt, move);
      if (aimed) move = { ...move, accuracy: 1000, sure: true };
    }
    this.lastLanded = false;
    this.lastCrit = false;
    if (this.noteOn(att, 'staccato') && this.staccatoMove(move)) await this.staccato(att, tgt, move, ally);
    else if (move.multiHit) await this.multiAttack(att, tgt, move);
    else await this.doAttack(att, tgt, move, ally);
    att.ultSpent = 0;
    att.dodged = false;
    if (isAttack(move)) att.focused = false;
    // Super Tempo / Super Sonic: meteen nog een beurt (de vijanden komen er niet tussen)
    if (move.extraTurn && !att.fainted && this.party.includes(att)) for (const f of this.foesUp()) this.timeStopped.set(f, 'speed');
    // Homing Attack: kans op nog een klap (één keer per beurt, zonder extra SPD); Air Necklace: x1,5
    const extraHit = move.extraHit ? this.teamChance(att, move.extraHit) : 0;
    if (extraHit && this.lastLanded && !att.fainted && !tgt.fainted && this.extraRoll() < extraHit) {
      await this.doAttack(att, tgt, { ...move, selfStages: undefined, extraHit: undefined }, ally, true);
    }
    // Lucky Swing (Amy) bij ATK +6: kans dat ze dezelfde aanval nog een keer doet
    else if (this.lastLanded && !att.fainted && !tgt.fainted && this.extraRoll() < this.luckyChance(att, move)) {
      await this.doAttack(att, tgt, { ...move, selfStages: undefined }, ally, 'lucky');
    }
    // Chaos Echo (reward): een echo van 25% achter elke gewone aanval aan (niet bij ultimates en multi-hits)
    if (this.buffs.echo && this.lastLanded && this.party.includes(att) && !this.party.includes(tgt) && !att.fainted && !tgt.fainted && canEcho(att, move)) {
      const base = this.dmgBonus;
      this.dmgBonus = base * ECHO_PART;
      this.popWord(tgt, 'ECHO!', '#b08aff');
      await this.doAttack(att, tgt, echoOf(move), undefined, 'multi');
      this.dmgBonus = base;
      this.lastLanded = true;
    }
    if (this.party.includes(att) && isAttack(move) && !att.fainted) {
      // Flame Ring: een aanval die niet KO slaat kost 5% HP (nooit KO)
      if (this.hasRelic('flameRing') && !tgt.fainted && att.hp > 1) {
        const burn = Math.min(att.hp - 1, Math.max(1, Math.ceil(att.maxHp * 0.05)));
        att.hp -= burn;
        const spr = this.sprOf(att);
        this.hitFlash(spr); this.relicFlash('flameRing');
        this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${burn}`, '#ff9a5a');
        this.relicToast('flameRing', `BURN -${burn}`, RICH.bad);
        await this.setBox(this.boxOf(att), att, true);
        this.hpTick(att);
        await this.wait(300);
      }
      // Egg Anchor (Eggman): een priority-move kost je SPD -1
      if (this.hasRelic('eggAnchor') && move.priority > 0) {
        this.relicFlash('eggAnchor');
        await this.changeStage(att, 'spd', -1, 'Egg Anchor! ');
      }
    }
    // Chao Revival (rival-Cream): één keer terug, en jouw team ATK -2
    if (tgt === this.enemy && this.rival && chaoRevival(tgt)) await this.rivalRevive();
  }

  /** Music Plant: een move die schade doet (en geen oplaad-/guard-/heal-move is) kan Staccato. */
  private staccatoMove(m: MoveDef) {
    return m.power > 0 && !m.heal && !m.teamHeal && !m.charge && !m.guard && !m.windup && !m.boostRange && !m.counter;
  }
  /**
   * Staccato: de aanval in 2 klappen van 60%. Wat één keer gebeurt (Boost, terugslag, Maximum Heat die ATK opmaakt,
   * eigen stats, Super) zit alleen in de tweede klap; crit-kans en bijeffecten op het doelwit gelden per klap.
   */
  private async staccato(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter) {
    this.popWord(att, 'STACCATO!', NOTE_INFO.staccato.hex);
    const base = this.dmgBonus;
    this.dmgBonus = base * STACCATO_POWER;
    const first: MoveDef = { ...move, recoil: undefined, spendAtk: undefined, spendStages: undefined, evade: undefined, superTurns: undefined, selfStages: undefined, selfHeal: undefined,
      luckyCard: undefined, cheer: undefined, teamTwirl: undefined, clearField: undefined, allIn: undefined, benchBoost: undefined, nurse: undefined, shareAtk: undefined };
    if (move.multiHit) await this.multiAttack(att, tgt, first);
    else await this.doAttack(att, tgt, first, ally);
    const landed = this.lastLanded;
    if (!att.fainted && !tgt.fainted) {
      this.dmgBonus = base * STACCATO_POWER;
      this.staccatoSecond = true;
      if (move.multiHit) await this.multiAttack(att, tgt, move);
      else await this.doAttack(att, tgt, move, ally, 'multi');
      this.staccatoSecond = false;
    }
    this.lastLanded = landed || this.lastLanded;
    this.dmgBonus = base;
  }

  private cardsFaded: Phaser.GameObjects.Container[] = [];
  /** Duo: de HP-kaarten van de vijanden doorzichtig maken (false) of weer terughalen (true). */
  private foeCards(show: boolean) {
    if (this.stage) { this.stage.dim = !show && this.fisted; return; }
    if (show) {
      if (this.cardsFaded.length) this.tweens.add({ targets: this.cardsFaded.filter(r => r.active), alpha: 1, duration: 90 });
      this.cardsFaded = [];
    } else if (this.duo) {
      this.cardsFaded = this.aliveFoeSlots().map(sl => sl.box.root);
      this.tweens.add({ targets: this.cardsFaded, alpha: 0.16, duration: 140 });
    }
  }
  /** Hoe ver in een multi-hit we zijn (voor de animatie: alleen de eerste is de grote aanloop). */
  private combo?: 'first' | 'mid' | 'last';
  /** de eigen verhoging van deze reeks is al geweest (Homing Chain, Rose Barrage) */
  private comboRaised = false;
  /** Knuckle Punch: 2-5 klappen achter elkaar; stopt als het doelwit neergaat of hij mist. */
  private async multiAttack(att: Fighter, tgt: Fighter, move: MoveDef) {
    const n = hitCount(move);
    this.comboRaised = false;
    let hits = 0;
    for (let i = 0; i < n; i++) {
      this.combo = i === 0 ? 'first' : i === n - 1 ? 'last' : 'mid';
      this.lastLanded = false;
      await this.doAttack(att, tgt, move, undefined, i > 0 ? 'multi' : false);
      if (this.lastLanded) hits++;
      if (!this.lastLanded || att.fainted || tgt.fainted || i === n - 1) break;
    }
    const ended = this.combo;
    this.combo = undefined;
    // eerder gestopt dan gepland: nog even naar huis springen
    const spr = att === this.player ? this.hero : this.foe;
    const home = att === this.player ? this.heroHome : this.foeHome;
    if (ended !== 'last' && !att.fainted && (Math.abs(spr.x - home.x) > 2 || Math.abs(spr.y - home.y) > 2)) {
      spr.play(att.anim('spin'));
      await this.tween({ targets: spr, x: (home.x + spr.x) / 2, y: home.y - 60, duration: 240, ease: 'Quad.easeOut' });
      await this.tween({ targets: spr, x: home.x, y: home.y, duration: 220, ease: 'Quad.easeIn' });
      spr.play(att.anim('idle'));
    }
    this.lastLanded = hits > 0;
    if (hits > 1) { this.callout(this.sprOf(tgt), `${hits} HITS!`, CALLOUT.hits, 1); await this.wait(400); }
  }

  private async rivalRevive() {
    const e = this.enemy;
    await this.wait(300);
    await this.foeBanner('CHAO REVIVAL!', `${e.name} is back with {g}${Math.round(e.hp / e.maxHp * 100)}% HP{/}! Your team gets {s}ATK{/} {b}${RIVAL_REVIVE_ATK}{/}.`, 'cheer');
    audio.sfx('heal1');
    const c = this.center(this.foe);
    hearts(this, c.x, c.y - 10, 10, 0xffa8d8);
    this.burst(c.x, c.y, 0xffd2ef, 16);
    this.foe.setAlpha(1).play(e.anim('idle'));
    this.popNumber(this.foe.x, this.foe.y - this.bodyHeight(this.foe) - 4, `+${e.hp}`, '#7cf07c');
    await this.setBox(this.eBox, e, true);
    for (const f of this.party) if (!f.fainted && f !== this.player) f.raise('atk', RIVAL_REVIVE_ATK);
    if (!this.player.fainted) await this.changeStage(this.player, 'atk', RIVAL_REVIVE_ATK, 'Chao Revival! ');
  }
  /** De laatste aanval raakte (voor de extra Homing Attack). */
  private lastLanded = false;
  /** Main boss Eggman: de machine van deze zone (zie eggBosses.ts); undefined = de gewone Egg Mobile. */
  private machine?: MachineDef;
  /** De hele klap van de laatste act() op het doelwit, ook wat voorbij zijn laatste HP ging (voor Chaos Spear, Shadow in een duo). */
  private lastDealt = 0;
  /** de laatste klap was een crit (voor de Power Set) */
  private lastCrit = false;
  /** Dobbelsteen voor de extra Homing Attack en Lucky Swing (de tests zetten hem vast). */
  private extraRoll = () => this.luckRoll(true);

  /** De vijand is een character (rival, of Shadow als boss): KO-pose, character-aanvallen, idles. */
  private charFoe = false;
  /** Boss-Shadow heeft zijn ultimate deze wave al gebruikt. */
  private foeUltUsed = false;
  /** Overcharge (rival-Tails): hij is onder de helft gezakt en zijn ultimate komt de volgende beurt */
  private foeUltReady = false;
  /** wie hij met die ultimate verdoofde: alleen voor die beurt */
  private ultStun?: Fighter;
  /**
   * Kaartje in een rival-gevecht: onder zijn HP-box, in zijn kleur, met zijn hoofdje, wat het is en in een paar regels wat het doet
   * (met kleur-markup). Schuift van links in beeld; Z of een klik kan hem inkorten.
   */
  private async foeCard(title: string, what: string, o: { e?: Fighter; hold?: number; onShow?: () => void; colors?: [number, number]; icon?: (x: number, y: number) => Phaser.GameObjects.Image } = {}) {
    const e = o.e ?? this.enemy, [top, bottom] = o.colors ?? HERO_COLORS[e.def.id] ?? [KIT.red, KIT.redDark];
    const x = 8, y = 80, w = 244, c = markHud(this.add.container(-w - 30, 0).setDepth(58)).setName('foeCard');
    const g = this.add.graphics(), body = this.add.container(0, 0);
    const n = richText(this, x + 61, y + 25, what, 22, 11, '#ffffff', body, undefined, '#000000'), h = Math.max(52, 29 + n * 11);
    bold(g, x, y, w, h, top, bottom, 10);
    medallion(g, x + 32, y + h / 2, 19);
    const bar = this.barPlate(g, x + 58, y + 5, w - 62, 15, 5, top, bottom);
    const face = o.icon?.(x + 32, y + h / 2) ?? logFace(this, e, x + 32, y + h / 2, 32).setScale(this.textures.get('ui').has(`head_${e.def.id}`) ? 2 : 1);
    c.add([g, face, centerIn(text(this, 0, 0, title, bar.col, 8, bar.stroke, 3), x + 58, y + 5, w - 62, 15, 5), body]);
    audio.sfx('confirm2', { volume: 0.7 });
    await this.tween({ targets: c, x: 0, duration: 240, ease: 'Back.easeOut' });
    o.onShow?.();
    // (lang genoeg om te lezen: meer tekst = langer)
    await this.skippableWait(o.hold ?? 900 + plain(what).length * 22);
    await this.tween({ targets: c, x: -w - 30, duration: 180, ease: 'Cubic.easeIn' });
    c.destroy();
  }
  /**
   * Wat een boss of rival kan, aan het begin van het gevecht: per trait het icoontje dat straks onder zijn HP-balk staat, de naam en
   * wat het doet. Een gewone badnik krijgt zo'n kaartje alleen als je zijn trait deze run nog niet zag.
   */
  private async traitCard() {
    const e = this.enemy, rt = this.rival && e.rivalTrait ? RIVAL_TRAITS[e.def.id] : undefined, big = this.rival || isBossWave(this.wave) || this.rv.ruby;
    const rows: Array<{ icon: string; name: string; what: string; col: string }> = [];
    // (Sonic en Rouge laten hun truc meteen zien, dat is kaartje genoeg)
    if (rt && !['headStart', 'boostBandit'].includes(rt.id)) rows.push({ icon: 'trait_rival', name: rt.name, what: RIVAL_CARD_LINE[rt.id] ?? rt.short, col: '#ffb08a' });
    // (een gewone badnik: alleen wat je deze run nog niet zag)
    // (de regel van een Eggman-boss stond al op de grote balk)
    for (const ic of this.traitIcons(e)) if (!ic.rule && (big || !this.seenTraits.has(ic.name))) rows.push({ icon: ic.key, name: ic.name, what: ic.short ?? ic.desc, col: e.counters.some(c => ic.key === `trait_${c}`) ? '#e2b8ff' : '#7ef0ff' });
    this.traitIcons(e).forEach(ic => this.seenTraits.add(ic.name));
    if (!rows.length || this.tutorialMode) return;
    const [top, bottom] = HERO_COLORS[e.def.id] ?? [0x6a2ac0, 0x24104e], x = 8, y = 80, w = 262;
    const c = markHud(this.add.container(-w - 30, 0).setDepth(58)).setName('foeCard'), g = this.add.graphics(), body = this.add.container(0, 0);
    let ty = y + 26;
    for (const r of rows) {
      body.add([this.add.image(x + 22, ty + 9, r.icon), text(this, x + 35, ty - 1, r.name.toUpperCase(), r.col, 8, '#000000', 3)]);
      ty += 11 + richText(this, x + 35, ty + 10, this.colorize(r.what), 28, 11, '#ffffff', body, undefined, '#000000') * 11 + 5;
    }
    const h = ty - y;
    bold(g, x, y, w, h, top, bottom, 10);
    const bar = this.barPlate(g, x + 30, y + 5, w - 38, 15, 5, top, bottom), face = logFace(this, e, x + 20, y + 11, 24).setScale(1);
    c.add([g, face, centerIn(text(this, 0, 0, `${e.name.toUpperCase()}${e.name.endsWith('s') ? "'" : "'S"} TRAIT${rows.length > 1 ? 'S' : ''}`, bar.col, 8, bar.stroke, 3), x + 30, y + 5, w - 38, 15, 5), body]);
    audio.sfx('confirm2', { volume: 0.7 });
    await this.tween({ targets: c, x: 0, duration: 240, ease: 'Back.easeOut' });
    await this.skippableWait(1000 + rows.reduce((n, r) => n + plain(r.what).length, 0) * 24);
    await this.tween({ targets: c, x: -w - 30, duration: 180, ease: 'Cubic.easeIn' });
    c.destroy();
  }
  /** traits die je deze run al op een kaartje zag */
  private seenTraits = new Set<string>();
  /** Iets groots van de vijand (rival-trucs, Enrage): in een rival-gevecht een kaartje, bij een boss de grote balk met hemzelf erop. */
  private foeBanner(title: string, sub: string, pose: string, subColor = '#ffffff', onShow?: () => void, e = this.enemy, hold?: number): Promise<void> {
    if (this.quietSay) { this.afterFilm.push(() => this.foeBanner(title, sub, pose, subColor, onShow, e, hold)); return Promise.resolve(); }
    if (this.rival) return this.foeCard(title, sub, { e, onShow });
    return bigBanner(this, {
      hold, title, sub: plain(sub).toUpperCase(), subColor, onShow, colors: HERO_COLORS[e.def.id] ?? [KIT.red, KIT.redDark],
      art: (x, _mid, floor) => {
        // (Eggman's machines hebben hun anker in de frames zelf en zijn groter; en wat er los aan hangt, een staart, een kanon of een hand, zit er hier aan vast)
        const machine = e.def.atlas === 'eggbosses', hyper = e.def.atlas === 'hyperrobo', own = this.anims.exists(e.anim(pose)) ? e.anim(pose) : e.anim('idle'), whole = own.replace(/(body|hole)$/, '');
        const key = machine && this.anims.exists(whole) ? whole : own;
        const s = this.add.sprite(x + (machine ? 6 : 4), floor + (machine ? 3 : 0), e.def.atlas);
        if (machine) { s.play(key); s.setScale(Math.min(0.8, 96 / s.height, 84 / s.width)); }
        else s.setOrigin(0.5, 1).setScale(hyper ? 1.6 : e.def.scale);
        // (Eggman in zijn cockpit kijkt recht vooruit, en de Smash Fist stoot al naar rechts)
        return s.setFlipX(hyper ? e.def.id === 'jammerFist' : !machine && !e.def.facesRight).play(pose === 'laugh' ? { key, repeat: -1 } : key);
      },
    });
  }
  /** Boost Bandit (rival-Rouge): 3 gestolen Boost = opgeladen, met een waarschuwing. Haar volgende aanval doet 2x schade. */
  private async bandit() {
    const e = this.enemy;
    if (!this.rival || !banditCharge(e)) return;
    audio.sfx('speedup', { volume: 0.7 });
    this.chargeFx(this.foe);
    await this.foeBanner('CHARGED UP!', `Rouge's next attack deals {b}2x damage{/}!`, 'fly');
  }
  /** Boost Bandit: aan het begin van het gevecht pakt ze meteen 3 Boost af van wie er in het veld staat. */
  private async banditStart() {
    if (this.player.boost <= 0) return;
    const e = this.enemy, who = this.player;
    const n = stealBoost(e, who, BANDIT_START);
    audio.voice('rougegiggle');
    // dezelfde grote balk als de Mimic Chip, met Rouge zelf erop; je Boost-meter loopt leeg zodra hij staat
    await this.foeBanner('BOOST BANDIT!', `Rouge stole {b}${n} Boost{/} from ${who.name}! At {n}${BANDIT_LOOT}{/} she charges up.`, 'victory', '#6ad8ff', () => {
      audio.sfx('statdown', { volume: 0.7 });
      void this.setBox(this.pBox, who, true);
    });
  }
  /** Overcharge: onder de helft laadt hij op, met een waarschuwing. Dan kun je nog blokken, wisselen of een item gebruiken. */
  private async overcharge() {
    const e = this.enemy;
    if (!this.rival || e.rivalTrait !== 'overcharge' || e.fainted || this.foeUltUsed || this.foeUltReady || e.hp >= e.maxHp * 0.5) return;
    this.foeUltReady = true;
    const c = this.center(this.foe);
    this.burst(c.x, c.y, 0xf8f070, 16);
    audio.sfx('speedup', { volume: 0.7 });
    await this.foeBanner('OVERCHARGE!', `Next turn: {b}${MOVES[e.def.ultimate!].name}{/}! It goes first and {b}stuns{/} you.`, 'victory', '#fff2a0');
  }

  /** Chao Blessing van een rival-Cream: zoveel beurten doet de vijand meer schade. */
  private foeBless = 0;
  /** Schade-vermenigvuldiger voor de aanval van deze beurt (Chao Blessing, Charge). */
  private dmgBonus = 1;
  /** De aanval van deze beurt is opgeladen (Charge). */
  private chargedHit = false;

  /** Dobbelstenen voor de keuze van de main boss en Sonic's ontwijken (de tests zetten ze vast). */
  private mainBossRoll = () => this.wr();
  private dodgeRoll = () => this.luckRoll(true);
  /** kans-worp voor een duo battle (de e2e-tests zetten hem vast, zodat een gewone test nooit toevallig een duo krijgt) */
  private duoRoll = () => this.wr();
  /** Testmodus/tests: deze vijand (en elite-eigenschap) op de volgende wave. */
  private forceFoe?: string;
  /** Dobbelsteen voor bijeffecten van badnik-moves (bevriezen, Trumpet Blast). */
  private effectRoll = (good = true) => this.luckRoll(good);

  /** Wie er deze wave in het veld stond (krijgen allemaal de volle EXP, zoals in Pokémon). */
  private waveFighters = new Set<Fighter>();

  /** De move die nu bezig is was gratis (Shadow). */
  private freeUse = false;
  /** de klap op de tweede vijand bij een ultimate in een duo (Silver houdt die kort) */
  private echoHit = false;

  /** Speed Shoes: +1 Boost voor je eerste aanval van de wave. */
  private shoesBoost(f: Fighter) {
    f.gainBoost(1); this.setBox(this.boxOf(f), f, false); this.relicFlash('speedShoes');
    this.relicToast('speedShoes', '+1 BOOST', RICH.stat);
  }
  private async runTurn(playerMove: MoveDef, ally?: Fighter) {
    this.tut?.event(`move:${playerMove.id}`);
    this.toggleEnemy(false);
    this.menu = 'busy';
    this.pointer.setVisible(false);
    this.grooveRoll();
    const enemyMove = this.pickEnemyMove();
    this.enemy.chargeReady = this.enemy.charged;
    this.rv.turns++;
    this.roundNo++;
    this.log.round();
    await this.turnStartRelics();
    // Speed Shoes: je eerste aanval van de wave gaat eerst (en geeft +1 Boost)
    const shoes = this.hasRelic('speedShoes') && this.rv.speedShoes && isAttack(playerMove);
    if (shoes) this.rv.speedShoes = false;
    // Quick (counter-trait): de vijand gaat altijd eerst (met Mimic Chip kan jij hem ook hebben)
    // Music Plant: Syncope draait het om voor wie hem heeft (de langzaamste gaat eerst)
    const sync = this.noteOn(this.player, 'syncope') !== this.noteOn(this.enemy, 'syncope');
    const playerFirst = shoes ? true : this.enemy.has('quick') && !this.enemy.fainted ? false : this.player.has('quick') ? true : playerMove.priority !== enemyMove.priority
      ? playerMove.priority > enemyMove.priority
      : sync ? this.player.spd <= this.enemy.spd : this.player.spd >= this.enemy.spd;

    const order: Array<'p' | 'e' | Slot> = playerFirst ? ['p', 'e'] : ['e', 'p'];
    // (Hyper Eggrobo: ze slaan allebei, en de vuist achter je komt altijd na die waar je naar kijkt)
    const [front, behind] = this.fistsUp();
    if (front) order[order.indexOf('e')] = front;
    if (behind) order.splice(!playerFirst && this.player.spd >= behind.f.spd ? 2 : order.indexOf(front) + 1, 0, behind);

    this.flinched.clear();
    const user = this.player;
    for (const side of order) {
      if (typeof side !== 'string') { await this.fistActs(side); continue; }
      // wie er staat bepalen we pas nu: na Glove Punch kan er een ander in het veld staan
      if (side === 'p' && this.player !== user) continue;
      // (Egg Saucer: wat zijn hand doet hangt af van jouw move, en hij komt altijd als laatste)
      const [att, tgt, move] = side === 'p' ? [this.player, this.enemy, playerMove] : [this.enemy, this.player, this.enemy.rule?.id === 'bigHand' ? this.pickEnemyMove() : enemyMove];
      if (att.fainted || tgt.fainted) continue;
      if (this.fisted) { this.lastLanded = false; this.lastDealt = 0; }
      await this.act(att, tgt, move, att === this.player ? ally : undefined);
      if (this.fisted && side === 'p') { await this.spreadFists(att, tgt, move); await this.fistCheck(); }
      // team-meter: elke aanval die je doet telt (in een duo gaat het per klap, zie doAttack)
      if (side === 'p' && isAttack(move) && this.soloGauge.length) this.gainGauge();
      // Tag Guard: Knuckles blokte, dus een teamgenoot komt erin en slaat gratis terug
      if (side === 'e' && this.tagged) await this.tagOut();
      // Copycat (Emerl): leert de moves die je op hem gebruikt
      const e = this.enemy;
      if (side === 'p' && e.rivalTrait === 'copycat' && !e.fainted && !e.moves.includes(move.id) && (move.cost ?? 0) < MAX_BOOST && !move.ally && !move.fillDebris && !move.storm && move.guardKind !== 'catch' && e.extraMoves.length < EMERL_COPY_MAX) {
        e.extraMoves.push(move.id);
        this.burst(this.center(this.foe).x, this.center(this.foe).y, 0xffd23a, 10);
        await this.say(`Emerl copied ${move.name}!`, 450);
      }
      if (side === 'p' && shoes && !att.fainted) this.shoesBoost(att);
      // Glove Punch (Tails): raak = wisselen met een teamgenoot naar keuze, zoals U-turn
      if (side === 'p' && move.pivot && this.lastLanded && !att.fainted && !this.enemy.fainted && this.gachaLock <= 0 && this.freeMates().length) {
        const baton = this.handsOver(att, move);
        await this.pivotOut();
        if (baton.length) await this.batonPass(this.player, baton, !!move.stealRaises);
        for (const [k, v] of Object.entries(move.pivotStages ?? {})) await this.changeStage(this.player, k as StageKey, v ?? 0);
        if (this.hasRelic('gloveSpring')) this.gloveSpringFor = this.player;
      } else if (side === 'p') await this.keepStolen(att, move);
    }
    this.flinched.clear();
    ruleRoundEnd(this.enemy);
    this.player.guarding = false;
    this.player.debrisSafe = false;
    // niemand viel aan: de guard-pose weer los
    if (this.hero.anims.currentAnim?.key.endsWith('_guard')) this.hero.play(this.player.anim('idle'));
    await this.endRound();
  }

  /** Tag Guard ving een klap: een teamgenoot komt erin en slaat gratis terug. */
  private async tagOut() {
    this.tagged = false;
    if (!this.player.fainted && !this.enemy.fainted && this.benchReady(this.player)) { await this.pivotOut(); await this.tagHit(this.player); await this.backUnder(); }
  }

  private async doAttack(att: Fighter, tgt: Fighter, move: MoveDef, ally?: Fighter, again: boolean | 'lucky' | 'counter' | 'multi' | 'set' = false,
    anim?: (strike: () => void, how: { missed: boolean; dodged: boolean }) => Promise<void>) {
    const isPlayer = att === this.player;
    // tijdens moves staat de camera stil op het hele veld (terug van de duo-keuze); bij de Hyper Eggrobo duikt hij naar wie er meedoet
    this.battleView(att, tgt);
    if (again !== 'multi') this.calloutRank = 0;
    // (Eggman in zijn open cockpit hangt recht boven je held: die neemt een aanloop voor elke move die naar hem toe gaat)
    const run = isPlayer && !anim && !STAYS(move) ? this.runUp() : undefined;
    // (de Aero Egg: elke bom is een eigen aanval, met een eigen regel in het logboek)
    if (move.rule === 'bombs' && !anim) return this.bombTeam(att, move);
    if (move.rule === 'huge' && !anim) return this.hugeBomb(att, move);
    // (de Egg Saucer: zijn hand pakt iemand van je bank, of knijpt dicht; dat gaat niet over je fighter)
    if (move.rule === 'grab' || move.rule === 'sweep' || move.rule === 'crush') return this.bigHand(att, move);
    this.log.move(att, tgt, move.name, again === 'multi', again === 'counter' ? (move.rule === 'strike' ? '' : 'COUNTER!') : again === 'lucky' ? 'LUCKY!' : again === true ? 'AGAIN!' : '');
    if (move.rule === 'charge') return this.ruleCharge(att);
    if (move.rule === 'heal') return this.ruleRepair(att);
    if (move.rule === 'crank') return this.hammerPower();
    if (move.rule === 'shock') return this.tankPanic();
    // (de Aero Egg stijgt op: meer doet hij deze beurt niet, zie aeroStance)
    if (move.rule === 'climb') return;
    // Eggman's boss: hoeveel hij deze klap neemt (de helft tijdens het opladen, 150% in de beurt van zijn klap)
    const taken = ruleTaken(tgt);
    // de Egg Ball: hoeveel harder of zachter deze rol doet (zijn SPD kan hierna veranderen)
    // (en de vuist die achter je hangt, of de laatste die over is, slaat harder)
    const deals = move.rule === 'roll' || move.rule === 'fist' ? ruleDeals(att, tgt) : 1;
    if (move.rule === 'blast') await this.say('The bomb explodes!', 100);
    else if (move.rule === 'doom') await this.say('Dr. Eggman: "If I can\'t win, nobody wins!"', 300);
    else if (!again) await this.say(move.spendAtk && !move.cost ? `${this.who(att)} dives down with ${move.name}!` : `${this.who(att)} used ${move.name}${move.name.endsWith('!') ? '' : '!'}`, 150);
    else if (again !== 'multi') {
      // nog een keer: een pop boven de aanvaller in plaats van een regel tekst
      const [w, c] = again === 'counter' && move.id === 'noUseThrow' ? ['CAUGHT!', '#40f0d8'] : again === 'counter' ? (move.name === 'Chili Counter' ? ['COUNTER!', '#4a8aff'] : [move.power >= MOVES.guardCounter.power ? 'HARD COUNTER!' : 'COUNTER!', '#ff6a3a'])
        : again === 'lucky' ? ['LUCKY!', '#e85a9a'] : again === 'set' ? ['POWER SET!', '#e8443a'] : ['AGAIN!', '#6ad8ff'];
      // (de klap van de Egg Totem: groot, en met een regel tekst, want hij komt midden in jouw beurt)
      if (move.rule === 'strike') { this.callout(this.sprOf(att), 'FEEDBACK!', '#ffe14a'); await this.say(`${this.who(att)} strikes back!`, 150); }
      else { this.popWord(att, w, c); await this.wait(250); }
    }
    if (move.heal || move.teamHeal) return this.doHeal(att, move, ally ?? att);
    if (move.charge) return this.doCharge(att);
    if (move.guard) return this.doGuard(att, move);
    if (move.windup) return this.doWindup(att, move);
    if (move.form) return this.doTransform(att, move);
    if (move.boostRange) return this.doChaosBoost(att, move);
    if (move.fillDebris) att.debrisSafe = true;
    // Thunder Shoot: kijkt naar de HP van vóór de klap (boven de helft = DEF omlaag, eronder dubbele power)
    const hpHighBefore = tgt.hp >= tgt.maxHp * THUNDER_SPLIT;
    // (testmenu LUCK: bij ALWAYS/NEVER raken en critten de aanvallen van je team altijd / nooit)
    const rng = this.party.includes(att) && this.luck !== 'normal' ? () => this.luckRoll(true) : Math.random;
    // Fighting Gloves (Knuckles): de eerste aanval na Guard graaft door de DEF (boosts weg, de helft van de rest ook)
    const clawed = att.clawReady && !move.counter && move.power > 0 && this.party.includes(att) && this.hasRelic('fightingGloves');
    if (clawed) att.clawReady = false;
    let hit = calcHit(att, tgt, clawed ? { ...move, ignoreDefBoost: true, defPierce: 0.5 } : move, rng, isPlayer ? this.critBonus : 0, this.dmgBonus);
    // status-move (Chaos Spear): raakt altijd en doet geen schade, alleen het effect
    const status = move.power === 0;
    if (status) hit = { damage: 0, crit: false, missed: false, effect: 1 };
    // Boost stelen: Drill Ram altijd, rival-Rouge met een kans per klap
    const drain = att.rivalTrait === 'boostBandit' && this.effectRoll(false) >= BANDIT_CHANCE ? 0 : drainOf(att, move);
    let hungOn = false;
    let chaoSaved = false;
    let ironWilled = false;
    // insta-kill: niets hieronder maakt hem zachter, en er gaat ook geen schild aan op (zie isKo)
    let ko = isKo(move);
    // rewards: Invincibility (eerste aanval mist) en Shield (halve schade) beschermen je team
    let guard = '';
    // Spring: in rival- en boss-gevechten heeft de eerste aanval op je team 30% kans om te missen
    if (!isPlayer && !hit.missed && !status && this.party.includes(tgt) && this.hasRelic('spring') && this.rv.spring && this.bigFight()) {
      this.rv.spring = false;
      if (this.luckRoll() < 0.3) { hit = { ...hit, missed: true, damage: 0, crit: false }; guard = 'Spring!'; this.relicFlash('spring'); }
    }
    // Power Set (3): 15% kans dat een aanval op je team 30% minder schade doet
    let powerSoak = false;
    if (!isPlayer && !hit.missed && !status && !ko && this.party.includes(tgt) && this.set('power') >= 3 && this.luckRoll() < 0.15) {
      hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * 0.7)) };
      powerSoak = true;
    }
    // Hammer Gloves: crits en multi-hits van je team doen +10% (en kosten 2% HP, zie hieronder)
    const hammerHit = isPlayer && !hit.missed && !status && this.party.includes(att) && this.hasRelic('hammerGloves') && (hit.crit || !!move.multiHit);
    if (hammerHit) hit = { ...hit, damage: Math.max(1, Math.round(hit.damage * 1.1)) };
    // Light Shield (start): waves 1-10 mist de eerste klap op je team
    if (!isPlayer && !hit.missed && !status && this.party.includes(tgt) && this.hasRelic('lightShield') && this.wave <= 10 && this.rv.lightShield) {
      this.rv.lightShield = false; hit = { ...hit, missed: true, damage: 0, crit: false }; guard = 'Light Shield!'; this.relicFlash('lightShield');
    }
    // Bubble Shield (start): waves 1-10 40% minder schade
    if (!isPlayer && !hit.missed && !status && !ko && this.party.includes(tgt) && this.hasRelic('bubbleShield') && this.wave <= 10) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * 0.6)) };
    // Master Emerald Shard (start): tot je eerste emerald ook 20% meer schade
    if (!isPlayer && !hit.missed && !status && !ko && this.party.includes(tgt) && this.hasRelic('masterShard') && this.emeraldPower() === 0) hit = { ...hit, damage: Math.ceil(hit.damage * SHARD_TAKEN) };
    // Phantom Ruby: 3% minder schade per verhoogd stapje
    if (!isPlayer && !hit.missed && !status && !ko && this.party.includes(tgt) && this.hasRelic('phantomRuby')) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * (1 - RUBY_GUARD * rubySteps(tgt.stages)))) };
    // Guardian Chao: halve schade zolang hij er is
    if (!this.party.includes(att) && !hit.missed && !status && !ko && this.party.includes(tgt) && this.buffs.guardTurns > 0) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * GUARDIAN_TAKEN)) };
    if (!isPlayer && !hit.missed && this.party.includes(tgt)) {
      if (this.dodgeFirst) {
        this.dodgeFirst = false;
        hit = { ...hit, missed: true, damage: 0, crit: false };
        guard = 'Invincibility!';
      } else if (!ko && (this.waveShield || this.buffs.shieldHit)) {
        hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SHIELD_FACTOR)) };
        guard = this.waveShield ? 'The shield took half the damage!' : 'The shield took half the damage and broke!';
        if (!this.waveShield) this.buffs.shieldHit = false;
      }
    }
    // Light Speed Attack: de volgende aanvallen op Sonic missen gegarandeerd
    let dodged = false;
    // (een move die alleen de gebruiker sterker maakt, zoals Harden, kun je niet ontwijken)
    // (en vast in een blok ijs kun je nergens heen)
    if (tgt.evade > 0 && tgt.iced <= 0 && !(status && move.selfStages && !move.targetStages)) { tgt.evade--; hit = { ...hit, missed: true, damage: 0, crit: false }; dodged = true; }
    // (Super Sonic: een vaste 50%, de Speed Set telt er niet bij op)
    // Sonic Speed: hoe sneller Sonic is dan de aanvaller, hoe vaker hij ontwijkt (ultimates raken altijd)
    else if (!hit.missed && !status && !move.sure && (move.cost ?? 0) < MAX_BOOST && this.dodgeRoll() < dodgeChance(tgt, att) + this.setDodge(tgt, att)) {
      hit = { ...hit, missed: true, damage: 0, crit: false };
      // (ontweek hij door Sonic Speed of door de Speed Set?)
      guard = tgt.form ? FORMS[tgt.form].name : dodgeChance(tgt, att) > 0 ? 'Sonic Speed!' : 'Speed Set!';
      if (guard === 'Speed Set!') this.setFlash('speed');
      dodged = true;
    }
    if (dodged) tgt.dodged = true;
    if (guard.startsWith('The shield')) audio.sfx('shield', { volume: 0.6 });
    // Guard (Knuckles): de klap wordt helemaal geblokt
    let blocked = false, spiked = false, covered = false, caught = false;
    if (tgt.guarding && !hit.missed && !status) {
      tgt.guarding = false; guard = '';
      const kind = MOVES[tgt.guardMove]?.guardKind;
      caught = kind === 'catch';
      // Spike Guard: de helft komt erdoor; Tag Guard: hierna komt er een teamgenoot in (niemand op de bank: gewoon terugslaan)
      if (kind === 'spike') { spiked = true; ko = false; hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SPIKE_TAKEN)), crit: false }; }
      else { blocked = true; hit = { ...hit, damage: 0, crit: false }; this.tagged = kind === 'tag' && this.party.includes(tgt) && this.benchReady(tgt); }
    } else if (this.teamGuard > 0 && !hit.missed && !status && this.party.includes(tgt)) {
      // Team Guard: de volgende klappen op het team, ook na een wissel
      this.teamGuard--; blocked = covered = true; guard = ''; hit = { ...hit, damage: 0, crit: false };
    }
    // Shield (relic): pas op als de klap echt raakt (niet na ontwijken of Guard)
    if (this.rv.shield && !isPlayer && !hit.missed && !blocked && !status && !ko && this.party.includes(tgt)) {
      this.rv.shield = false;
      hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * SHIELD_RELIC_TAKEN)) };
      if (!guard) { guard = 'Shield relic'; audio.sfx('shield', { volume: 0.6 }); }
      this.relicToast('shield', `-${Math.round((1 - SHIELD_RELIC_TAKEN) * 100)}% DAMAGE`, RICH.good);
    }
    // Psychokinesis (Silver): een brokstuk vangt een deel van de klap op en breekt (zie strike)
    const rocky = usesDebris(tgt) && tgt.debris > 0 && !hit.missed && !blocked && !status && !ko;
    if (rocky) hit = { ...hit, damage: Math.max(1, Math.ceil(hit.damage * DEBRIS_TAKEN)) };
    // ontwijken: op het moment van de klap schiet hij weg (zie dodgeFx)
    let dodgeAnim: Promise<void> | undefined;
    const dodgeSpr = isPlayer ? this.foe : this.hero;
    // van welke kant komt de klap? Jij slaat altijd naar rechts, een vijand naar links, behalve de vuist die achter je hangt
    const side = isPlayer || this.foeHome.x < this.heroHome.x ? 1 : -1;
    let struck = false, missShown = false;
    let shieldsBroken = 0;
    let shellCracked = false;
    let dealt = 0;
    const strike = () => {
      if (hit.missed && dodged && !dodgeAnim) dodgeAnim = this.dodgeFx(dodgeSpr, tgt, side);
      // (Eggman's machines doen er even over om terug te gaan: dan staat MISS er al op het moment dat hij ernaast slaat)
      // (bommen op je hele team: recht boven wie er gemist wordt, want naast hem staat je teamgenoot; de Huge Bomb raakt ze tegelijk, dus daar staat de middelste
      // hoger. Over een bom van de Egg Bomber Tank spring je heen, dan hangt het woord naast de plek waar je stond, anders valt het achter het HP-vak)
      if (hit.missed && !dodged && move.rule && !missShown) { missShown = true; if (move.rule === 'bombs' || move.rule === 'huge') this.popMiss(dodgeSpr.x, dodgeSpr.y - (move.rule === 'huge' && tgt === this.bombing?.f ? 92 : 66)); else if (move.rule === 'fire') this.popMiss(dodgeSpr.x + 34, this.heroHome.y - this.bodyHeight(dodgeSpr) * 0.7); else this.popMiss(dodgeSpr.x + (isPlayer ? -30 : -side * 34), dodgeSpr.y - this.bodyHeight(dodgeSpr) * 0.7); }
      if (hit.missed || struck) return;
      struck = true;
      this.foeCards(true);
      // (een move die alleen de gebruiker zelf sterker maakt, zoals Harden, laat het doelwit niet flitsen)
      if (status) { if (!move.selfStages || move.targetStages) this.hitFlash(isPlayer ? this.foe : this.hero); return; }
      if (blocked) { this.blockFx(isPlayer ? this.foe : this.hero, caught); return; }
      if (rocky) {
        if (!tgt.debrisSafe) tgt.debris--;
        this.orbits.get(isPlayer ? this.foe : this.hero)?.block(-side, tgt.debrisSafe);
        this.popWord(tgt, `BLOCKED ${Math.round((1 - DEBRIS_TAKEN) * 100)}%`, '#40f0d8');
      }
      // Hard Shell / Shell Up: de schelp vangt de helft op
      const shell = shellHit(tgt, hit.damage);
      if (shell.cracked) { hit = { ...hit, damage: shell.damage }; shellCracked = true; }
      // boss-schilden: één schild per klap (tenzij de klap heel hard is); een team ult gaat er dwars doorheen
      const cap = shieldCap(tgt, hit.damage, !!move.team);
      if (cap.damage !== hit.damage || cap.broken) { hit = { ...hit, damage: cap.damage }; shieldsBroken = cap.broken; }
      // Big Hug: het schild vangt eerst op
      const soak = ko ? 0 : Math.min(tgt.shieldHp, hit.damage);
      if (soak > 0) { tgt.shieldHp -= soak; hit = { ...hit, damage: hit.damage - soak }; this.popWord(tgt, `SHIELD -${soak}`, '#9adfff'); audio.sfx('shield', { volume: 0.6 }); }
      const hpBefore = tgt.hp;
      tgt.hp = Math.max(0, tgt.hp - hit.damage);
      dealt = hpBefore - tgt.hp;
      if (dealt > 0 && !isPlayer && this.party.includes(tgt)) this.rankHurt();
      // (de hele klap, niet alleen wat er nog aan HP was: een KO met 50 schade over geeft Chaos Spear die 50 ook)
      this.lastDealt += hit.damage;
      // Guardian Chao: één KO overleven
      if (tgt.hp === 0 && !ko && tgt.chaoGuard && this.buffs.guardTurns > 0) { tgt.hp = 1; tgt.chaoGuard = false; chaoSaved = true; }
      // Guardian (Knuckles): één keer per zone een kans om met 1 HP te blijven staan
      if (tgt.hp === 0 && !ko && isGuardian(tgt) && !tgt.sashUsed && this.surviveRoll() < GUARDIAN_SURVIVE_CHANCE) { tgt.hp = 1; tgt.sashUsed = true; hungOn = true; }
      // Iron Fists (oude Knuckles): één keer per zone met 1 HP blijven staan, als hij vóór de klap meer dan de helft had
      if (tgt.hp === 0 && !ko && tgt.def.passive?.id === 'flinch' && !tgt.sashUsed && hpBefore > tgt.maxHp * SASH_MIN_HP) { tgt.hp = 1; tgt.sashUsed = true; hungOn = true; }
      // Iron Will (rival-Knuckles): één keer op 1 HP, hoeveel HP hij ook had
      if (ironWill(tgt)) { hungOn = true; ironWilled = true; }
      // tutorial: niemand van je team gaat neer, en de vijand pas bij de laatste stap
      if (this.tutorialMode && tgt.hp === 0 && (this.party.includes(tgt) || this.tutGuard)) tgt.hp = 1;
      // Aero Egg: één klap daarboven en hij stort neer (te zien zodra deze klap klaar is, zie aeroStance)
      if (tgt.hp > 0 && isHigh(tgt)) { knockDown(tgt.rule!); this.syncSky(); }
      // Egg Bomber Tank: alles wat hij deze beurt aan je team kwijt is wordt zijn volgende bom
      if (this.party.includes(att)) loadCannon(tgt.rule, dealt);
      // Super Egg Robo Z: wie doet de meeste schade? (in zijn volgende fase wint zijn type van die held)
      if (this.party.includes(att)) learnFrom(tgt, att, dealt);
      // run summary: schade van jouw team
      if (isPlayer) att.runDmg += hpBefore - tgt.hp;
      this.log.hit(tgt, dealt, { crit: hit.crit, super: hit.effect > 1, broken: shieldsBroken });
      const spr = isPlayer ? this.foe : this.hero;
      const c = this.center(spr);
      this.burst(c.x, c.y, hit.crit ? 0xf2c230 : 0xffffff, hit.crit ? 16 : 10);
      if (move.id !== att.ultId) {
        this.impactFx(att, c.x, c.y, hit.crit, side);
        this.knockback(spr, side, hit.crit);
      }
      // crit of super effective van jouw team: een extra harde inslag en iets langer stilstaan
      const bigHit = isPlayer && !status && move.id !== att.ultId && (hit.crit || hit.effect > 1);
      if (bigHit) this.bigHitFx(c.x, c.y, isPlayer ? this.hero : this.foe, spr, hit.crit);
      // crits staan het langst stil, dan voelen ze het zwaarst
      this.hitStop(bigHit ? (hit.crit ? 190 : 130) : hit.crit ? 120 : 55);
      // CRITICAL! boven het doelwit (Tornado Hammer doet dat zelf al)
      // callouts: maar één woord tegelijk (CRITICAL > SUPER > n HITS); een schild dat breekt komt er 0,3 s achteraan
      const later = (ms: number, fn: () => void) => window.setTimeout(() => { if (this.sys.isActive()) fn(); }, ms);
      const tspr = spr;
      if (hit.crit && (!move.alwaysCrit || att.form === 'espSilver')) later(bigHit ? 150 : 0, () => this.callout(tspr, 'CRITICAL!', isPlayer ? CALLOUT.crit : CALLOUT.foeCrit, 3, true));
      if (hit.effect > 1) later(bigHit ? 150 : 0, () => this.callout(tspr, 'SUPER!', CALLOUT.super, 2));
      if (hit.damage > 0) this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${hit.damage}`, hit.crit ? '#f2c230' : '#ffffff');
      this.cameras.main.shake(hit.crit ? 220 : 120, hit.crit ? 0.008 : 0.004);
      if (isPlayer) {
        // crit: het crit-geluid in plaats van de gewone klap (valt samen met het impact-frame)
        if (hit.crit) audio.sfx('crit', { volume: 0.85 });
        else audio.sfx(isBossWave(this.wave) ? 'bosshit' : 'enemyhit', { volume: 0.8 });
        if (isEggman(tgt) && shieldsBroken && !tgt.fainted) audio.voice('eggmanlittle');
        else if (isEggman(tgt) && Math.random() < 0.4) audio.voice('eggmanow', 0.8);
      } else {
        // een vijand crit jou: ook het crit-geluid
        if (hit.crit) audio.sfx('crit', { volume: 0.85 });
        else audio.sfx('hurtrings', { volume: 0.7 });
        // Shark Jet's Drill Ram en Rouge (Boost Bandit): geen Boost voor de klap (ze stelen er juist een, zie hieronder)
        // (Badnik Battery: geen Boost als je geraakt wordt)
        if (!drain && !this.hasRelic('badnikBattery')) this.player.gainBoost(BOOST_ON_HIT);
      }
      this.hitFlash(spr);
      if (shieldsBroken) {
        this.shieldBreakFx(isPlayer ? this.eBox : this.pBox, tgt, shieldsBroken);
        const n = shieldsBroken;
        later(hit.crit || hit.effect > 1 ? 450 : 60, () => this.callout(tspr, n > 1 ? `${n} SHIELDS BREAK!` : 'SHIELD BREAK!', CALLOUT.shield));
      }
      if (!isPlayer) this.hero.play(this.player.anim('hurt'));
      else if (this.charFoe || this.anims.exists(this.enemy.anim('hurt'))) this.foe.play(this.enemy.anim('hurt'));
      this.setBox(isPlayer ? this.eBox : this.pBox, tgt, true);
      if (guard) { this.burst(c.x, c.y, 0x7cf07c, 12); this.updateShield(); }
      // (staat er al een groot SUPER! of CRITICAL!, dan komt het woordje pas als dat weg is)
      if (move.rule === 'chill') this.chill(att, tgt, hit.crit || hit.effect > 1 ? 1150 : 0);
      // (de vuist achter je, of de laatste: meteen bij de klap, en boven SUPER! of CRITICAL! als dat er ook komt)
      if (move.rule === 'fist' && deals !== 1) {
        const word = `${att.rule?.phase === 'behind' ? 'BACK ATTACK ' : ''}+${Math.round((deals - 1) * 100)}%`;
        this.log.word(tgt, word, '#ff9a3a');
        later(120, () => this.popAbove(tspr, wordTag(this, word, '#ff9a3a'), 0, hit.crit || hit.effect > 1 ? 42 : 0));
      }
    };

    if (run) await run;
    this.setActionSpeed(isPlayer ? this.hero : this.foe);
    // Super Barrage die gratis is na een KO: geen cut-in, hij is nog super en gaat meteen door
    if (move.id === att.ultId && (isPlayer || this.charFoe) && !(this.freeUse && move.resets) && !this.staccatoSecond && !(this.echoHit && usesDebris(att))) await cutIn(this, att.def.id, move.name);
    // duo: de kaarten van de vijanden hangen voor de actie, dus die zijn doorzichtig tot de klap raakt (daarna zie je de HP zakken)
    if (isPlayer && !anim && this.combo !== 'mid' && this.combo !== 'last') this.foeCards(false);
    if (anim) await anim(strike, { missed: hit.missed, dodged });
    else if (isPlayer) {
      // (de Aero Egg hangt buiten bereik: een move die er niet bij kan gaat onder hem door)
      const under = passesUnder(att, tgt, move) ? this.underFoe(move) : undefined, back = this.aboutFace();
      await this.charAttack(this.hero, this.player, under ?? this.foe, this.heroHome, 1, move, strike, hit.missed);
      under?.destroy();
      back?.();
    }
    else if (this.charFoe) await this.charAttack(this.foe, this.enemy, this.hero, this.foeHome, -1, move, strike, hit.missed);
    else { this.foeDodged = dodged; this.foeBlocked = blocked; await this.foeAttack(move, strike, hit.missed); this.foeDodged = this.foeBlocked = false; }
    this.foeCards(true);

    // Storm Front: alle brokstukken, ook als de storm zelf mist
    if (move.fillDebris) { att.debris = MAX_DEBRIS; this.setBox(this.boxOf(att), att, false); this.popWord(att, 'FULL DEBRIS', '#40f0d8'); }
    if (hit.missed) for (const o of this.orbits.values()) o.hold = false;
    // (bommen op je hele team: iedereen is al geraakt, dus de rest gaat vlot achter elkaar)
    const bomb = move.rule === 'bombs' || move.rule === 'huge';
    if (!isPlayer && !hit.missed && !blocked) { await this.wait(bomb ? 60 : 350); if (!this.player.fainted) this.hero.play(this.player.anim('idle')); }
    if (blocked) { if (tgt.def.id === 'knuckles' && Math.random() < 0.5) audio.voice('knucklesha'); if (!caught) this.callout(this.sprOf(tgt), 'BLOCK!', CALLOUT.block); await this.wait(caught ? 120 : 350); }
    // Homing Chain: tussen de klappen door geen pauzes
    const chained = FLOWING.has(move.id) && !hit.missed && !!this.combo && this.combo !== 'last' && !tgt.fainted;
    if (isPlayer && (this.charFoe || this.anims.exists(this.enemy.anim('hurt'))) && !hit.missed) { await this.wait(chained ? 60 : 350); if (!this.enemy.fainted) this.foe.play(this.enemy.anim('idle')); }
    this.setActionSpeed(null);
    // Egg Saucer: na zijn zelfvernietiging is er niks meer van hem over
    if (move.rule === 'doom') await this.afterBlast(att, tgt);
    // Aero Egg: uit de lucht geslagen stort hij meteen neer (bij een reeks klappen na de laatste, en in een team-move film erna)
    if (isPlayer && !hit.missed) await this.aeroStance();
    // Thunder Field: meteen onder stroom, dan sluiten de palen die blijven staan aan op de animatie (zie ook shockTick)
    if (move.shock && !hit.missed && !tgt.fainted) tgt.shocked = move.shock;
    if (hit.missed) this.log.tag(dodged ? 'DODGED' : 'MISSED', dodged ? '#2a9ae8' : '#8a94b4');
    else if (blocked) this.log.tag('BLOCKED', '#2a8ac8');
    if (hit.missed) {
      // MISS naast het doelwit, in plaats van een geluid; ontweken = DODGE! (en wachten tot hij terug is)
      const spr = isPlayer ? this.foe : this.hero;
      if (dodged) {
        dodgeAnim ??= this.dodgeFx(dodgeSpr, tgt, side);
        await dodgeAnim;
      } else if (passesUnder(att, tgt, move)) this.popMiss(this.foeHome.x - 4, this.foeHome.y + 24, 'OUT OF\nREACH!');
      else if (!missShown) this.popMiss(spr.x + (isPlayer ? -30 : -side * 34), spr.y - this.bodyHeight(spr) * 0.7);
      // (Cheese of een Chao die mist kijkt je vragend aan)
      if (att.def.id === 'cream' && isPlayer && CHAO_MOVES.has(move.id)) audio.voice('chaohuh');
      // DODGE! boven wie ontweek; Air Shoes / Light Shield laten hun relic zien, Invincibility een pop
      // (bij Eggman's machines niet nog een keer: die doen er even over om terug te gaan, en het woord stond er al bij het wegschieten)
      if (dodged && !move.rule) this.callout(spr, 'DODGE!', CALLOUT.dodge);
      if (guard === 'Spring!') { audio.sfx('spring'); this.relicToast('spring', 'MISSED!', RICH.good); }
      else if (guard === 'Light Shield!') this.relicToast('lightShield', 'MISSED!', RICH.good);
      else if (guard === 'Invincibility!') this.popWord(tgt, 'INVINCIBLE', '#ffd23a');
      await this.wait(bomb ? 60 : 400);
      // Bounce Bracelet: ontwijken = +1 Boost
      if (dodged && this.party.includes(tgt) && this.hasRelic('bounceBracelet') && !tgt.fainted) {
        tgt.gainBoost(1); this.setBox(this.boxOf(tgt), tgt, false); this.relicFlash('bounceBracelet');
        this.relicToast('bounceBracelet', '+1 BOOST', RICH.stat);
      }
      // Chili Dog (Sonic): ontwijkt hij, dan slaat hij terug (80 power)
      if (dodged && (again !== 'counter' || move.rule === 'strike') && this.party.includes(tgt) && tgt.def.id === 'sonic' && this.hasRelic('chiliDog') && !tgt.fainted && !att.fainted) {
        this.relicFlash('chiliDog');
        const saved = [this.dmgBonus, this.critBonus, this.chargedHit] as const;
        this.dmgBonus = this.relicDamage(tgt, att, MOVES.counterPunch); this.critBonus = 0; this.chargedHit = false;
        await this.doAttack(tgt, att, { ...MOVES.counterPunch, name: 'Chili Counter', power: 80 }, undefined, 'counter');
        [this.dmgBonus, this.critBonus, this.chargedHit] = saved;
      }
    }
    if (clawed && !hit.missed && !blocked) { this.relicFlash('fightingGloves'); this.relicToast('fightingGloves', 'ARMOR PIERCED', RICH.good); }
    if (powerSoak) { this.setFlash('power'); this.popWord(tgt, '-30%', '#ff8a7a'); }
    if (shellCracked) this.popWord(tgt, 'HALF', '#8ad8ff');
    if (taken !== 1 && !hit.missed && !blocked && !status && again !== 'multi') this.popWord(tgt, taken === 0.5 ? 'HALF' : `${taken < 1 ? '-' : '+'}${Math.round(Math.abs(taken - 1) * 100)}%`, taken < 1 ? '#8ad8ff' : '#ff9a3a');
    if (deals !== 1 && move.rule !== 'fist' && !hit.missed && !blocked) this.popWord(tgt, `${deals < 1 ? '-' : '+'}${Math.round(Math.abs(deals - 1) * 100)}%`, deals < 1 ? '#8ad8ff' : '#ff9a3a');
    if (this.chargedHit && !hit.missed && !blocked) this.popWord(att, `x${chargeMult(att)}!`, '#ff6a3a');
    else if (this.chargedHit) this.popWord(att, 'WASTED', '#ffffff');
    if (shellCracked || this.chargedHit) await this.wait(300);
    if (shieldsBroken) {
      audio.sfx('monitorbreak', { volume: 0.7 });
      await this.wait(400);
      // Super Egg Robo Z: na elke 2 schilden een nieuwe fase (ander type, ATK +1, in fase 3 een kapot hoofd)
      await this.roboLearns(tgt);
      // Shell Up (Shell Tank): kruipt in zijn schelp en laadt Tank Slam op
      if (tgt.def.trait === 'shellUp' && !tgt.fainted) {
        tgt.shell = true;
        tgt.charged = true;
        this.chargeFx(isPlayer ? this.foe : this.hero);
        await this.say(`${this.who(tgt)} hid in its shell and is charging up a Tank Slam!`, 500);
      }
    }
    // Spikes (Spike Mine, en de stekel-kant van de Egg Cube): wie hem raakt prikt zichzelf (nooit KO)
    const spikes = isPlayer ? spikeRecoil(tgt, att, dealt, !!move.counter) : 0;
    if (spikes > 0) {
      att.hp -= spikes;
      this.rankHurt();
      const prick = async () => {
        audio.sfx('spikes', { volume: 0.7 });
        this.hitFlash(this.hero);
        this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${spikes}`, '#ff9a9a');
        this.popWord(att, 'SPIKES', '#ff9a9a');
        await this.setBox(this.pBox, att, true);
        // (midden in een reeks die doorloopt staat hij niet stil)
        await this.wait(chained ? 60 : 300);
      };
      // (in een team-move film is je kaart er niet: dan zie je het zodra de film klaar is)
      if (this.quietSay) this.afterFilm.push(prick); else await prick();
    }
    // Mirror Shine: glimt hij, dan kaatst de helft terug (nooit KO)
    const reflect = isPlayer ? mirrorReflect(tgt, att, dealt) : 0;
    if (reflect > 0) {
      att.hp -= reflect;
      this.rankHurt();
      audio.sfx('shield', { volume: 0.6 });
      this.hitFlash(this.hero);
      this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${reflect}`, '#9adfff');
      this.popWord(att, 'REFLECT', '#9adfff');
      await this.setBox(this.pBox, att, true);
      await this.wait(300);
    }
    // Life Belt: elke HP-verandering in je team telt
    if (spikes > 0) this.hpTick(att);
    if (reflect > 0) this.hpTick(att);
    if (!isPlayer && dealt > 0 && this.party.includes(tgt)) {
      this.hpTick(tgt);
      // Power Gloves: de eerste klap per wave: 25% ervan komt terug
      if (this.hasRelic('powerGloves') && this.rv.powerGloves && !tgt.fainted) {
        this.rv.powerGloves = false;
        this.relicFlash('powerGloves');
        await this.healFighter(tgt, Math.ceil(dealt * 0.25), 'powerGloves');
      }
    }
    if (isPlayer && dealt > 0 && this.party.includes(att) && !att.fainted) {
      // Hammer Gloves: de crit / multi-hit kost 2% HP (nooit KO)
      if (hammerHit && att.hp > 1) {
        const cost = Math.min(att.hp - 1, Math.max(1, Math.ceil(att.maxHp * 0.02)));
        att.hp -= cost;
        const spr = this.sprOf(att);
        this.popNumber(spr.x + 14, spr.y - this.bodyHeight(spr) - 4, `-${cost}`, '#ff9a5a');
        this.relicFlash('hammerGloves');
        this.setBox(this.boxOf(att), att, false);
        this.hpTick(att);
      }
      // Power Set (5): 5% van je schade komt terug als HP
      if (this.set('power') >= 5 && att.hp < att.maxHp) {
        this.setFlash('power');
        await this.healFighter(att, Math.max(1, Math.ceil(dealt * 0.05)), 'powerSet', true);
      }
    }
    if (move.spendAtk && att.stages.atk !== 0) {
      // Shared Heat: zijn ATK wacht op de volgende teamgenoot
      if (move.shareAtk && this.party.includes(att)) this.relicState.heatGift = Math.min(HEAT_GIFT_MAX, Math.max(0, att.stages.atk));
      att.stages.atk = 0;
      this.statArrows(isPlayer ? this.hero : this.foe, false);
      this.popAbove(this.sprOf(att), statTag(this, 'ATK', 0, 'RESET'));
      await this.wait(400);
    }
    if (move.spendStages && Object.values(att.stages).some(v => v !== 0)) {
      att.stages = { atk: 0, def: 0, spd: 0, acc: 0 };
      this.statArrows(isPlayer ? this.hero : this.foe, false);
      this.popWord(att, 'STATS RESET', '#ffffff');
      await this.wait(400);
    }
    if (move.recoil && !att.fainted) {
      const cost = Math.ceil(att.maxHp * move.recoil);
      att.hp = Math.max(0, att.hp - cost);
      if (this.party.includes(att)) this.hpTick(att);
      const spr = isPlayer ? this.hero : this.foe;
      this.hitFlash(spr);
      await this.setBox(isPlayer ? this.pBox : this.eBox, att, true);
      if (att.fainted) {
        spr.play(att.anim('ko'));
        await this.say(`${att.name} gave it everything and went down!`, 600);
      } else {
        this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${cost}`, '#ff9a5a');
        await this.wait(350);
      }
    }
    // Light Speed Attack geeft Sonic zijn ontwijk-beurten, ook als hij zelf mist
    if (move.evade && !att.fainted) {
      att.evade = Math.max(att.evade, move.evade);
      this.popWord(att, 'TOO FAST', '#6ad8ff');
      await this.wait(300);
    }
    // geraakt: crit/effectiviteit, en daarna de bijeffecten van de move (dit hing per ongeluk aan de
    // evade-check hierboven, waardoor Light Speed zijn SPD +3 nooit gaf)
    if (!hit.missed) {
      this.lastLanded = !status;
      if (hit.crit) this.lastCrit = true;
      // duo: elke klap die je duo geeft of krijgt vult de team-meter (team-moves zelf niet)
      if (this.duo && !status && !move.team && (this.party.includes(att) || this.party.includes(tgt))) this.gainGauge();
      // Warrior Feather: een crit geneest de aanvaller 10%
      if (hit.crit && this.party.includes(att) && this.hasRelic('warriorFeather') && !att.fainted && att.hp < att.maxHp) {
        this.relicFlash('warriorFeather');
        await this.healFighter(att, Math.ceil(att.maxHp * 0.1), 'warriorFeather');
      }
      if (!status) await this.wait(chained ? 30 : bomb ? 60 : hit.crit || hit.effect !== 1 ? 500 : 250);
      // moves die de gebruiker genezen als ze raken (Hammer Twirl)
      if (move.selfHeal && !att.fainted && att.hp < att.maxHp) {
        const h = Math.min(att.maxHp - att.hp, Math.ceil(att.maxHp * move.selfHeal * (this.party.includes(att) ? this.healFactor() : FOE_SELF_HEAL)));
        att.hp += h;
        const spr = isPlayer ? this.hero : this.foe;
        hearts(this, spr.x, spr.y - this.bodyHeight(spr) * 0.6, 6, 0x7cf07c);
        this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c');
        await this.setBox(isPlayer ? this.pBox : this.eBox, att, true);
        await this.wait(250);
        if (this.party.includes(att)) await this.onHealed(att, h);
      }
      // Team Twirl: het hele team geneest mee (de bank ook)
      if (move.teamTwirl && isPlayer) await this.healTeam(move.teamTwirl);
      // Chao Army: het zone-effect ligt even stil
      if (move.clearField && isPlayer) await this.calmZone();
      // Hammer Storm: een crit geeft Boost terug
      if (move.critRefund && hit.crit && isPlayer && !att.fainted && att.boost < MAX_BOOST) {
        att.gainBoost(move.critRefund);
        this.setBox(this.boxOf(att), att, false);
        this.popWord(att, `+${move.critRefund} BOOST`, RICH.stat);
        await this.wait(250);
      }
      // Flower Toss: wie er het slechtst aan toe is geneest een beetje (bank ook)
      if (move.nurse && isPlayer) await this.nurse(att, move.nurse);
      // Treasure Dig: KO = dubbele rings
      if (move.treasure && isPlayer && tgt.fainted) { this.treasure = true; this.popWord(att, 'TREASURE!', RICH.num); }
      // Chao Swarm: elke klap kan een willekeurige stat verlagen (en de Jammer Fist altijd, tenzij je blokt)
      if (move.sapChance && !tgt.fainted && !blocked && this.effectRoll(this.party.includes(att)) < this.teamChance(att, move.sapChance)) { const k = sabotageStat(tgt, () => this.effectRoll(false)); if (k) await this.changeStage(tgt, k, -1); }
      // de laatste vuist van de Hyper Eggrobo: elke rake klap zet ook een verhoogde stat van je terug
      if (dealt > 0 && !tgt.fainted && resetsRaise(att.rule)) {
        const k = resetRaise(tgt, () => this.effectRoll(false));
        if (k) { this.statArrows(this.sprOf(tgt), false); audio.sfx('statdown', { volume: 0.6 }); this.popAbove(this.sprOf(tgt), statTag(this, k.toUpperCase(), 0, 'RESET')); this.setBox(this.boxOf(tgt), tgt, false); await this.wait(450); }
      }
      // Lullaby: zijn volgende aanval doet de helft
      if (move.soothe && !tgt.fainted) { tgt.soothed = true; this.popWord(tgt, 'SLEEPY...', '#b8a0ff'); await this.wait(300); }
      // Chaos Drain: een deel van de schade terug als HP
      if (move.leech && dealt > 0 && !att.fainted && att.hp < att.maxHp) await this.healFighter(att, Math.max(1, Math.ceil(dealt * move.leech)), move.id);
      // moves die je eigen stats verhogen (Homing Attack: SPD +1)
      // (bij een reeks klappen maar één keer, na de eerste; Iron Jab maar tot een maximum)
      const raises = move.multiHit && this.combo && this.comboRaised ? [] : Object.entries(move.selfStages ?? {}).filter(([k]) => !move.stageCap || att.stages[k as StageKey] < move.stageCap);
      if (move.multiHit && this.combo) this.comboRaised = true;
      for (const [k, v] of raises) {
        // Ice Paradise: de andere kant krijgt dezelfde verandering (en dan dus niet ook nog eens van de Mimic Chip)
        const ice = this.mirrors(att, tgt);
        if (!att.fainted) await this.changeStage(att, k as StageKey, v ?? 0, '', this.fieldHeroes().filter(f => !ice || f !== tgt));
        if (ice) await this.mirrorStage(tgt, k as StageKey, v ?? 0);
      }
      // moves die de stats van het doelwit verlagen (Chao Attack: ATK -1); sommige maar met een kans (Trumpet Blast)
      if (!move.targetChance || this.effectRoll(this.party.includes(att)) < this.teamChance(att, move.targetChance)) {
        for (const [k, v] of Object.entries(move.targetStages ?? {})) {
          if (!tgt.fainted) await this.changeStage(tgt, k as StageKey, v);
        }
      }
      // Shark Jet en Rouge: stelen Boost
      if (drain && !tgt.fainted && tgt.boost > 0 && this.party.includes(tgt)) {
        const n = stealBoost(att, tgt, drain);
        if (att.def.id === 'rouge') audio.voice('rougegiggle');
        this.setBox(this.pBox, tgt, false);
        audio.sfx('statdown', { volume: 0.6 });
        this.popWord(tgt, `-${n} BOOST`, '#6ad8ff');
        if (att.rivalTrait === 'boostBandit') this.popWord(att, `BOOST ${Math.min(att.loot, BANDIT_LOOT)}/${BANDIT_LOOT}`, '#6ad8ff');
        await this.wait(350);
      }
      // Buzz Cannon: gif
      if (move.poison && !tgt.fainted) {
        const fresh = tgt.poison <= 0;
        tgt.poison = this.statusTurns(tgt, move.poison);
        this.burst(this.center(this.hero).x, this.center(this.hero).y, 0xb06aff, 8);
        // de status-tag bij de HP-box laat het zien (POISONED plopt en vliegt naar PSN 3)
        this.refreshStatus(fresh);
        await this.wait(500);
      }
      // Snow Bot: kans om te bevriezen (één keer per gevecht)
      if (move.freezeChance && !tgt.fainted && canStun(tgt) && !this.stunUsed.has('e:freeze') && this.effectRoll(!this.party.includes(tgt)) < move.freezeChance) {
        this.stunUsed.add('e:freeze');
        tgt.frozen = this.statusTurns(tgt, FREEZE_TURNS);
        this.burst(this.center(this.hero).x, this.center(this.hero).y, 0xcff0ff, 12);
        audio.sfx('freeze', { volume: 0.8 });
        this.refreshStatus();
        await this.wait(500);
      }
      // Egg Chaser: een rake klap kan je fighter vastzetten in een blok ijs
      if (move.rule === 'chill' && !blocked && !tgt.fainted && this.effectRoll(false) < iceChance(att.rule)) await this.trap(att, tgt);
      if (ironWilled) await this.foeBanner('IRON WILL!', `${tgt.name} survives the KO with {n}1 HP{/}! Works only once.`, 'victory', '#ffffff', undefined, tgt);
      else if (hungOn) { this.popWord(tgt, 'HUNG ON!', '#ffd23a'); await this.wait(450); }
      if (chaoSaved) { audio.voice('chaohappy'); this.popWord(tgt, 'CHAO SAVED YOU!', '#7cf07c'); audio.sfx('heal1', { volume: 0.7 }); hearts(this, this.sprOf(tgt).x, this.sprOf(tgt).y - 40, 8, 0x7cf07c); await this.wait(500); }
      // Iron Fists (Knuckles): kans dat het doelwit zijn beurt verliest
      if (att.def.passive?.id === 'flinch' && !tgt.fainted && this.luckRoll(this.party.includes(att)) < FLINCH_CHANCE) this.flinched.add(tgt);
      // Impact Ring (reward): elke aanval van je team kan laten schrikken
      else if (move.flinch && !tgt.fainted && this.effectRoll(this.party.includes(att)) < this.teamChance(att, move.flinch)) this.flinched.add(tgt);
      else if (!move.flinch && this.buffs.impact > 0 && this.party.includes(att) && !this.party.includes(tgt) && isAttack(move) && !tgt.fainted && this.luckRoll(true) < this.teamChance(att, IMPACT_FLINCH * this.buffs.impact)) this.flinched.add(tgt);
      // verdoven (Glove Punch één keer per gevecht, Thunder Shoot altijd)
      // een vijand (rival-Tails) verdooft je maar één keer per gevecht, anders kom je er nooit meer tussen
      // (zijn ultimate staat daar los van: die komt maar één keer, met een waarschuwing)
      const foeUlt = !isPlayer && move.id === att.ultId;
      const stunKey = isPlayer ? `p:${move.id}` : 'e:any';
      const once = !foeUlt && (move.stunOnce || !isPlayer);
      if (move.stun && !tgt.fainted && !canStun(tgt)) { this.popWord(tgt, 'IMMUNE', '#ffffff'); await this.wait(350); }
      // (Glove Punch: maar 50% kans; Air Necklace x1,5. Mislukt hij, dan mag hij het later nog eens proberen)
      else if (move.stun && !tgt.fainted && !(once && this.stunUsed.has(stunKey)) && (!move.stunChance || this.effectRoll(this.party.includes(att)) < this.teamChance(att, move.stunChance))) {
        if (once) this.stunUsed.add(stunKey);
        if (foeUlt && tgt.stun <= 0) this.ultStun = tgt;
        tgt.stun = Math.max(tgt.stun, Phaser.Math.Between(move.stun[0], move.stun[1]));
        audio.sfx('enemyhit', { volume: 0.5 });
        this.refreshStatus();
        await this.wait(500);
      }
      // Hardening (counter-trait): elke derde klap op hem = DEF +1
      // (Mimic Chip: jouw team kan het ook hebben)
      if (!hit.missed && !status && hardenHit(tgt)) await this.changeStage(tgt, 'def', 1, 'Hardening! ');
      // Eggman in het nauw (onder de helft): de pinch-muziek van Sonic Advance 2
      if (tgt.def.id === 'eggman' && !tgt.enraged && !tgt.fainted && tgt.hp < tgt.maxHp / 2) { tgt.enraged = true; audio.playMusic('eggmanpinch'); audio.voice('eggmanpay'); }
      // gebroken schilden maken een boss of rival kwaad: per schild een random stat omhoog (bij het laatste schild van een boss met een balk)
      if (shieldsBroken && !this.party.includes(tgt)) await this.shieldBroke(tgt, shieldsBroken);
      // Thunder Shoot: doelwit boven de helft = DEF omlaag; eronder dubbele power
      if (move.thunder && hpHighBefore && !tgt.fainted) {
        for (const [k, v] of Object.entries(move.thunder)) await this.changeStage(tgt, k as StageKey, v ?? 0);
      } else if (move.thunder && !hpHighBefore) {
        this.popWord(tgt, 'x2!', '#f8f070');
        await this.wait(300);
      }
      // Homing Attack: een gewone vijand KO = de Boost komt terug
      if (move.refundOnKo && tgt.fainted && isPlayer && !isBossWave(this.wave) && !this.rival && (move.cost ?? 0) > 0) {
        att.gainBoost(move.cost ?? 0);
        this.setBox(this.pBox, att, false);
        this.popWord(att, 'FREE!', RICH.good);
        await this.wait(300);
      }
      // Magic Hand: alle verhoogde stats van het doelwit in de hand, voor Sabotage er een verlaagt; wie erin komt krijgt ze (zie handsOver)
      if (move.stealRaises && !tgt.fainted) {
        this.stolen = raisesOf(tgt);
        for (const [k] of this.stolen) tgt.stages[k] = 0;
        if (this.stolen.length) { ruleDebuff(tgt); this.statArrows(this.sprOf(tgt), false); audio.voice('tailshehe'); this.popWord(tgt, 'GOTCHA!', '#ffd23a'); this.setBox(this.boxOf(tgt), tgt, false); await this.wait(450); }
      }
      // Sabotage (Tails): elke klap verlaagt een random stat van het doelwit (ATK, DEF of SPD)
      // (rival-Tails: maar 50% kans)
      // Psychokinesis (Silver): elke rake aanval tilt puin op (counters niet)
      // Debris Storm: wie blijft staan krijgt zijn puin om zich heen
      if (move.storm && !blocked && !tgt.fainted) { startStorm(att, tgt, move); this.popWord(tgt, `${tgt.storm} MORE TURNS`, '#40f0d8'); }
      if (usesDebris(att) && (!move.counter || move.throwDebris) && !move.noLift && !status && !blocked && !att.fainted) {
        liftDebris(att, move);
        const o = this.orbits.get(this.sprOf(att));
        if (o) { const at = this.spotOf(this.sprOf(tgt)); o.from = { x: at.x, y: at.y }; o.hold = false; }
        this.setBox(this.boxOf(att), att, false); // (het tellertje meteen bij)
      }
      // Psychokinesis (Silver): hij haalt ook energie uit de vijand; welke stat omhoog gaat hangt van het type af
      // (alleen zijn eerste rake aanval van de wave)
      if (usesDebris(att) && !att.psychoDone && !move.counter && !move.noLift && !status && !blocked && !att.fainted) {
        const k = psychoStat(att, tgt);
        if (k) att.psychoDone = true;
        // (midden in een reeks klappen loopt het door, anders valt het ritme weg)
        const take = async () => {
          await absorbFx(this, this.center(this.sprOf(tgt)), this.center(this.sprOf(att)), tgt.type);
          if (k === 'crit') await this.raiseCrit(att); else if (k) await this.changeStage(att, k, 1);
        };
        if (k && this.combo && this.combo !== 'last') void take(); else if (k) await take();
      }
      if (att.def.passive?.id === 'sabotage' && !status && !blocked && !tgt.fainted
        && (att.def.passive.chance === undefined || this.effectRoll(this.party.includes(att)) < att.def.passive.chance)) {
        const k = sabotageStat(tgt);
        if (k) await this.changeStage(tgt, k, -1, 'Sabotage! ');
      }
      // Rhythm Badge: 30% kans per klap dat een random stat van de vijand 1 omlaag gaat (Air Necklace: 45%)
      if (this.party.includes(att) && this.hasRelic('rhythmBadge') && !status && !blocked && !tgt.fainted && this.luckRoll() < this.teamChance(att, 0.3)) {
        const k = sabotageStat(tgt);
        if (k) { this.relicFlash('rhythmBadge'); await this.changeStage(tgt, k, -1, 'Rhythm Badge! '); }
      }
      // Guardian (Knuckles): elke klap die hij uitdeelt is ook +1 ATK (counters niet)
      if (isGuardian(att) && !move.counter && !status && !blocked && !att.fainted && att.stage('atk') < GUARDIAN_MAX_ATK) {
        await this.changeStage(att, 'atk', 1, 'Guardian! ');
      }
    }
    // Homing Mark: het vizier blijft op het doelwit staan
    if (move.mark && !hit.missed && !tgt.fainted) { tgt.markedBy = att.def.id; this.popWord(tgt, 'MARKED', '#7cf07c'); await this.wait(300); }
    // Sonic Wind: alle verhoogde stats van het doelwit waaien weg
    if (move.blowRaises && !hit.missed && !tgt.fainted) {
      const up = (Object.keys(tgt.stages) as StageKey[]).filter(k => tgt.stages[k] > 0);
      for (const k of up) tgt.stages[k] = 0;
      if (up.length) ruleDebuff(tgt);
      if (up.length) { this.statArrows(this.sprOf(tgt), false); this.popWord(tgt, 'BLOWN AWAY', '#9adfff'); audio.sfx('statdown', { volume: 0.7 }); this.setBox(this.boxOf(tgt), tgt, false); await this.wait(450); }
    }
    // Thunder Field: het doelwit staat een paar beurten onder stroom (zie shockTick)
    if (move.shock && !hit.missed && !tgt.fainted) await this.wait(500);
    // Lucky Card: de kaart die ze in de animatie omdraaide (ook als ze mist)
    if (move.luckyCard && isPlayer && !att.fainted) {
      const card = this.card ?? drawCard(att, this.effectRng);
      this.card = undefined;
      if (card === 'atk') await this.changeStage(att, 'atk', 1);
      else if (card === 'heal') await this.healFighter(att, Math.ceil(att.maxHp * CARD_HEAL), '');
      else { att.gainBoost(CARD_BOOST); this.setBox(this.boxOf(att), att, false); audio.sfx('statup', { volume: 0.5 }); this.popWord(att, `+${CARD_BOOST} BOOST`, RICH.stat); }
      await this.wait(300);
    }
    // Cheer Hammer: een cadeautje voor de volgende teamgenoot (in een duo meteen voor haar partner)
    if (move.cheer && !hit.missed && isPlayer) {
      const mateSlot = this.duo ? this.aliveHeroSlots().find(sl => sl.f !== att) : undefined;
      if (mateSlot) { await giftOpen(this, mateSlot.spr, this.bodyHeight(mateSlot.spr)); await this.changeStage(mateSlot.f, 'atk', move.cheer); }
      else if (this.party.some(f => f !== att && !f.fainted)) this.gift = Math.min(CHEER_MAX, this.gift + move.cheer);
    }
    // All In: alles gegeven, 1 HP over; een KO geeft haar weer moed
    if (move.allIn && !att.fainted) {
      const cost = att.hp - 1;
      if (cost > 0) {
        att.hp = 1;
        if (isPlayer) this.hpTick(att);
        const spr = this.sprOf(att);
        this.hitFlash(spr);
        await this.setBox(this.boxOf(att), att, true);
        this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${cost}`, '#ff9a5a');
        await this.wait(350);
      }
      if (tgt.fainted && isPlayer) { this.popWord(att, 'JACKPOT!', '#ffd23a'); await this.healFighter(att, Math.ceil(att.maxHp * ALL_IN_HEAL), ''); await this.wait(300); }
    }
    // Spare Battery: een teamgenoot krijgt ook Boost
    const mate = move.benchBoost ? this.batteryFor : undefined;
    if (move.benchBoost && mate && mate.boost < MAX_BOOST) {
      mate.gainBoost(move.benchBoost);
      const icon = this.partyHeads[this.party.indexOf(mate)], at = icon?.visible ? { x: icon.x + icon.displayWidth / 2, y: icon.y - 6 } : { x: this.sprOf(att).x, y: this.sprOf(att).y - 90 };
      audio.sfx('statup', { volume: 0.5 });
      const tag = markHud(wordTag(this, `${icon?.visible ? '' : `${mate.name.toUpperCase()} `}+${move.benchBoost} BOOST`, '#6ad8ff')).setPosition(at.x, at.y - 8).setDepth(40).setScale(0);
      this.tweens.chain({ targets: tag, tweens: [{ scale: 1, duration: 140, ease: 'Back.easeOut' }, { y: at.y - 18, alpha: 0, delay: 700, duration: 220 }], onComplete: () => tag.destroy() });
      if (this.duo) { const sl = this.heroSlots.find(x => x.f === mate); if (sl) this.setBox(sl.box, mate, false); }
      await this.wait(350);
    }
    // Super Barrage: Shadow blijft een paar beurten super (ook als hij mist)
    // Super-kracht: telt vanaf de eerste ultimate; een ketting erachteraan verlengt hem niet
    if (move.superTurns && !att.fainted && att.superTurns > 0) {
      // (de teller staat bij het Super-icoontje)
    } else if (move.superTurns && !att.fainted) {
      att.superTurns = move.superTurns;
      att.superTaken = move.superTaken ?? SUPER_VULNERABLE;
      await this.say(`${att.name} has Super power! 100% crit, but he takes ${superRisk(att)} for ${move.superTurns} turns.`, 450);
    }
    await this.shadowAfter(att, tgt, move, isPlayer);
    // Time Stone: één keer per gevecht, onder 30% HP: een extra beurt (de vijanden slaan hun volgende beurt over)
    if (!isPlayer && this.party.includes(tgt) && !tgt.fainted && !att.fainted && tgt.hp < tgt.maxHp * 0.3 && this.hasRelic('timeStone') && this.rv.timeStone) {
      this.rv.timeStone = false;
      for (const f of this.foesUp()) this.timeStopped.set(f, 'stone');
      this.relicFlash('timeStone');
      this.relicToast('timeStone', 'EXTRA TURN', RICH.good);
      await this.wait(450);
    }
    // It's No Use! (Silver): hij ving de klap, en smijt de vijand terug
    if (caught && !tgt.fainted && !att.fainted && !move.counter) {
      const saved = [this.dmgBonus, this.critBonus, this.chargedHit] as const;
      this.dmgBonus = this.party.includes(tgt) ? this.relicDmgBonus(tgt) : 1; this.critBonus = 0; this.chargedHit = false;
      await this.doAttack(tgt, att, MOVES.noUseThrow, undefined, 'counter');
      [this.dmgBonus, this.critBonus, this.chargedHit] = saved;
    }
    // Guardian (Knuckles): geraakt (of geblokt) = +1 ATK voor deze wave, en meteen terugslaan
    if (isGuardian(tgt) && !move.counter && !status && !hit.missed && !tgt.fainted && !att.fainted && !this.enemy.fainted) {
      if (tgt.stage('atk') < GUARDIAN_MAX_ATK) await this.changeStage(tgt, 'atk', 1, 'Guardian! ');
      const back = async () => {
        if (tgt.fainted || att.fainted) return;
        if (this.duo) this.focus(this.heroSlots.find(sl => sl.f === att || sl.f === tgt), this.foeSlots.find(sl => sl.f === att || sl.f === tgt));
        const saved = [this.dmgBonus, this.critBonus, this.chargedHit] as const;
        // Fighting Gloves: de counter na een block doet 2x
        const claws = blocked && this.party.includes(tgt) && this.hasRelic('fightingGloves');
        if (claws) this.relicFlash('fightingGloves');
        this.dmgBonus = claws ? 2 : 1; this.critBonus = 0; this.chargedHit = false;
        // (Team Guard: alleen zijn gewone tik terug)
        await this.doAttack(tgt, att, MOVES[spiked ? 'spikeCounter' : blocked && !covered ? 'guardCounter' : 'counterPunch'], undefined, 'counter');
        [this.dmgBonus, this.critBonus, this.chargedHit] = saved;
      };
      // (vast in een blok ijs kan hij niet terugslaan. Na een team-move: pas als de film weg is, anders slaat hij onzichtbaar terug)
      if (tgt.iced > 0) return;
      if (this.quietSay) this.afterFilm.push(back); else await back();
    }
  }

  /**
   * Shadow na zijn aanval: een KO maakt Chaos Control weer gratis (en Super Barrage, als die de KO maakte,
   * tot ULT_CHAIN_MAX keer achter elkaar). Ultimate Lifeform: elke KO geeft hem ook 1 Boost.
   */
  private async shadowAfter(att: Fighter, tgt: Fighter, move: MoveDef, isPlayer: boolean) {
    const ult = move.id === att.ultId;
    const ko = tgt.fainted && !att.fainted;
    // de ketting telt vanaf de laatste keer dat hij de ultimate met Boost betaalde: max ULT_CHAIN_MAX keer gratis,
    // daarna weer 6 Boost (een andere move ertussen zet de teller niet terug)
    if (ult && !this.freeUse) att.ultChain = 0;
    if (!ko) return;
    const resets: string[] = [];
    const free = att.moves.find(m => MOVES[m].resets === 'anyKo');
    if (free && !att.chaosFree) {
      att.chaosFree = true;
      resets.push(MOVES[free].name);
    }
    if (ult && move.resets === 'ownKo' && !att.ultFree && att.ultChain < ULT_CHAIN_MAX) {
      att.ultFree = true;
      att.ultChain++;
      resets.push(`${move.name}|${att.ultChain}/${ULT_CHAIN_MAX}`);
    }
    const lifeform = att.def.passive?.id === 'lifeform' && att.boost < MAX_BOOST;
    if (!resets.length && !lifeform) return;
    const spr = isPlayer ? this.hero : this.foe;
    const c = this.center(spr);
    shockwave(this, c.x, c.y, 0xff3a4a, 46, 320);
    audio.sfx('ringchime', { volume: 0.6 });
    // een rival betaalt geen Boost, dus de berichten alleen voor je eigen Shadow
    if (!isPlayer) return;
    // (welke move weer gratis is staat bij de buff-icoontjes; hier alleen een pop)
    if (resets.length) { const chain = resets.map(r => r.split('|')[1]).find(Boolean); this.popWord(att, chain ? `FREE! ${chain}` : 'FREE!', RICH.good); }
    if (lifeform) {
      att.gainBoost(LIFEFORM_KO_BOOST);
      this.setBox(this.pBox, att, false);
      this.popWord(att, `+${LIFEFORM_KO_BOOST} BOOST`, '#6ad8ff');
    }
    await this.wait(400);
  }

  /** Boss-schild breekt: scherfjes uit de HP-balk bij de grens waar de klap stopte. */
  /** Een vijand is kwaad om zijn schild: per schild een stat omhoog, en bij het laatste van een boss de balk met wat er aan zijn regel verandert. */
  private async shieldBroke(e: Fighter, broken: number) {
    const rage = shieldRage(e, broken, this.rageRoll), chaser = e.rule?.id === 'frostWheels';
    // (Egg Chaser: een schild kapot = je fighter krijgt het straks weer wat warmer, en na zijn laatste steekt de Blizzard op)
    if (chaser) snowShields(e.rule!, broken, rage.last);
    // (Egg Saucer: genoeg schilden stuk, dan laat de hand los; na zijn laatste breekt zijn kanon af)
    if (e.rule?.id === 'bigHand' && !e.fainted) {
      if (handShields(e.rule, broken)) handOpens(e.rule, this.party);
      await this.handStance();
      const pop = async () => { if (this.machine && this.saucerArm) gunPop(this.machineCtx(() => {}, false), this.machine, this.saucerArm); };
      if (rage.last) { if (this.quietSay) this.afterFilm.push(pop); else await pop(); }
    }
    // (de eindbaas verandert niks aan zijn regel bij het laatste schild: Super Egg Robo Z wordt gewoon kwaad, en de vuisten niet)
    const change = e.rule && BOSS_RULES[e.rule.id].last;
    if (rage.last && (rage.raises.length || change)) {
      const k = [...new Set(rage.raises.map(r => r[0].toUpperCase()))].join(' + ');
      await this.foeBanner((e.rule && BOSS_RULES[e.rule.id].lastTitle) || 'ENRAGE!', change ?? `Last shield down! {b}${k} up!{/}`, e.def.id === 'eggman' ? 'laugh' : 'idle', RICH.num, undefined, e);
    }
    if (chaser && rage.last) { if (this.quietSay) this.afterFilm.push(() => this.blizzardStart(e)); else await this.blizzardStart(e); }
    for (const [k, v] of rage.raises) await this.changeStage(e, k, v, 'Shield break! ');
  }
  private shieldBreakFx(box: InfoBox, f: Fighter, n: number) {
    const small = box.card ?? box.slim, x = box.root.x + (small ? box.bar.x : 34) + (box.barW * Math.max(0, f.hp)) / f.maxHp;
    const y = box.root.y + (small ? box.bar.y : BOX_BAR_Y) + 2;
    const flash = this.add.rectangle(x, y, 10, 10, 0xffffff, 0.9).setDepth(45).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, scaleX: 4, scaleY: 2, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
    for (let i = 0; i < 8 + n * 4; i++) {
      const sh = this.add.rectangle(x, y, Phaser.Math.Between(2, 4), Phaser.Math.Between(2, 4), Phaser.Utils.Array.GetRandom([0x8ad8ff, 0xffffff, 0x50f8f8]))
        .setDepth(45).setAngle(Phaser.Math.Between(0, 90));
      this.tweens.add({ targets: sh, x: x + Phaser.Math.Between(-30, 30), y: y + Phaser.Math.Between(-24, 18), angle: sh.angle + 180, alpha: 0,
        duration: Phaser.Math.Between(300, 520), ease: 'Quad.easeOut', onComplete: () => sh.destroy() });
    }
  }

  /** Glinsters rond een sprite (genezen). */
  private sparkles(spr: Phaser.GameObjects.Sprite) {
    const c = this.center(spr);
    for (let i = 0; i < 6; i++) {
      this.time.delayedCall(i * 90, () => {
        const sp = this.add.sprite(c.x + Phaser.Math.Between(-18, 18), c.y + Phaser.Math.Between(-20, 14), 'ui', 'sparkle_0').setDepth(15);
        sp.play('sparkle');
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      });
    }
  }

  /**
   * Genees-moves: juich-animatie, glinsters, HP erbij.
   * Chao Cheer geneest `target` (Cream zelf of een teamgenoot), Chao Blessing het hele team.
   */
  private async doHeal(att: Fighter, move: MoveDef, target: Fighter) {
    const isPlayer = att === this.player;
    const spr = isPlayer ? this.hero : this.foe;
    // Chao Blessing: er staat er maar één op (liggen er twee, dan kies jij wie)
    const down = isPlayer && move.revive ? await this.whoRevives(move) : [];
    this.setActionSpeed(spr);
    if (isPlayer && move.teamHeal) {
      await cutIn(this, att.def.id, move.name);
      const icons = this.party.filter(f => f !== att).flatMap(f => this.headSpot(f) ?? []);
      const others = this.duo ? this.heroSlots.filter(sl => !sl.gone && sl.spr !== spr).map(sl => sl.spr) : [];
      await blessing({ scene: this, s: spr, dir: 1, icons, others }, !!move.guardian);
    } else if (att.def.id === 'cream') {
      // Chao Cheer: Cheese cirkelt om wie er geneest wordt (op de bank: om zijn hoofdje in de HUD)
      const partner = this.duo && target !== att ? this.heroSlots.find(sl => sl.f === target && !sl.gone) : undefined;
      const icon = isPlayer && target !== att && !partner ? this.partyHeads[this.party.indexOf(target)] : undefined;
      const to = (icon && this.headSpot(target)) ?? this.center(partner?.spr ?? spr);
      await (CHEERS[move.id] ?? chaoCheer)({ scene: this, s: spr, dir: isPlayer ? 1 : -1, to, small: !!icon });
      if (icon) { icon.setTintFill(0x7cf07c); this.time.delayedCall(160, () => this.refreshPartyHeads()); }
    } else {
      const anim = this.playOnce(spr, att.anim('cheer'));
      audio.sfx('heal1');
      this.sparkles(spr);
      // Cheese vliegt naar wie er geneest wordt (op de bank: naar zijn hoofdje in de HUD)
      const cheese = this.add.sprite(spr.x + 18, spr.y - 46, 'fx').setDepth(26).setScale(1.6).play('cheese_fly');
      const icon = isPlayer && target !== att ? this.partyHeads[this.party.indexOf(target)] : undefined;
      const to = (icon && this.headSpot(target)) ?? { x: spr.x, y: spr.y - this.bodyHeight(spr) - 10 };
      cheese.setFlipX(to.x < cheese.x);
      await this.tween({ targets: cheese, x: to.x, y: to.y, duration: 380, ease: 'Sine.easeInOut' });
      hearts(this, to.x, to.y, 6, 0x7cf07c);
      this.burst(to.x, to.y, 0x7cf07c, 8);
      if (icon) { icon.setTintFill(0x7cf07c); this.time.delayedCall(160, () => this.refreshPartyHeads()); }
      await anim;
      this.tweens.add({ targets: cheese, alpha: 0, y: cheese.y - 16, duration: 250, onComplete: () => cheese.destroy() });
      await this.wait(150);
    }
    this.setActionSpeed(null);
    spr.play(att.anim('idle'));

    if (move.teamHeal) {
      const team = isPlayer ? this.party.filter(f => !f.fainted) : [att];
      // eerst de gevallen teamgenoten weer op de been (Chao Blessing)
      let total = 0;
      const healed: Fighter[] = [];
      for (const f of team) {
        const h = Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * move.teamHeal * (this.party.includes(f) ? this.healFactor() : 1)));
        f.hp += h;
        total += h;
        if (h > 0) healed.push(f);
      }
      for (const f of down) { f.hp = Math.max(1, Math.ceil(f.maxHp * move.revive!)); f.cleanse(); }
      if (total > 0) this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${total}`, '#7cf07c');
      await this.setBox(isPlayer ? this.pBox : this.eBox, att, true);
      await this.say(isPlayer ? 'The whole team is back to full HP!' : `${this.who(att)} is back to full HP!`, 500);
      if (isPlayer) await this.onHealedTeam(healed);
      if (healed.length) att.healCount++;
      if (move.guardian) {
        for (const f of team) f.chaoGuard = true;
        this.buffs.guardTurns = GUARDIAN_TURNS;
        this.guardFresh = true;
        this.updateShield();
        await this.say(`A Chao watches over you for {n}${GUARDIAN_TURNS}{/} turns: {g}half damage{/}, and everyone survives {g}one KO{/}!`, 700);
      }
      if (down.length) {
        this.refreshPartyHeads();
        await this.say(`${down.map(f => f.name).join(' and ')} ${down.length > 1 ? 'are' : 'is'} back on ${down.length > 1 ? 'their' : 'the'} feet with ${Math.round(move.revive! * 100)}% HP!`, 500);
      }
      if (move.blessing) {
        if (isPlayer) this.buffs.blessTurns = BLESS_TURNS; else this.foeBless = BLESS_TURNS;
        await this.say(`The Chao cheer ${isPlayer ? 'your team' : this.who(att)} on: ${Math.round(BLESS_BONUS * 100)}% more damage for ${BLESS_TURNS} turns!`, 500);
      }
      return;
    }

    const h = Math.min(target.maxHp - target.hp, Math.ceil(target.maxHp * (move.heal ?? 0) * (this.party.includes(target) ? this.healFactor() : 1)));
    target.hp += h;
    if (h > 0 && target === att) this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c');
    if (target === att) await this.setBox(isPlayer ? this.pBox : this.eBox, att, true);
    await this.say(h > 0 ? `${target.name} healed ${h} HP!` : `${target.name}'s HP is already full!`, 400);
    await this.onHealed(target, h);
    if (h > 0) att.healCount++;
    // Big Hug: wat te veel is wordt een schild
    const extra = move.overheal ? Math.min(Math.ceil(target.maxHp * (move.heal ?? 0) * this.healFactor()) - h, Math.ceil(target.maxHp * HUG_SHIELD_MAX) - target.shieldHp) : 0;
    if (extra > 0) { target.shieldHp += extra; audio.sfx('shield', { volume: 0.6 }); await this.say(`${target.name} got a {n}${target.shieldHp} HP{/} shield!`, 450); }
    // Brave Cheer: ATK en DEF omhoog
    for (const [k, v] of Object.entries(move.allyStages ?? {})) {
      if (target === att || (this.duo && this.heroSlots.some(sl => sl.f === target && !sl.gone))) await this.changeStage(target, k as StageKey, v ?? 0);
      else target.raise(k as StageKey, v ?? 0);
    }
    if (move.allyStages && target !== att && !this.duo) await this.say(`${target.name} feels brave: ATK and DEF went up!`, 400);
    // Chao Cheer: ook een beetje Boost (zit hij al vol, dan niets)
    if (move.allyBoost && target.boost < MAX_BOOST) {
      target.gainBoost(move.allyBoost);
      if (target === this.player) this.setBox(this.pBox, this.player, false);
      await this.say(`${target.name} gained ${move.allyBoost} Boost!`, 350);
    }
  }

  /** Speelt een animatie en roept `onFrame` aan zodra een bepaald frame in beeld komt (bijv. de klap van de hamer). */
  private playUntilFrame(spr: Phaser.GameObjects.Sprite, key: string, frameSuffix: string) {
    return new Promise<void>(r => {
      let done = false;
      const finish = () => { if (done) return; done = true; spr.off(Phaser.Animations.Events.ANIMATION_UPDATE, check); r(); };
      const check = (_a: unknown, f: Phaser.Animations.AnimationFrame) => { if (f.textureFrame.toString().endsWith(frameSuffix)) finish(); };
      spr.on(Phaser.Animations.Events.ANIMATION_UPDATE, check);
      spr.play(key);
      this.time.delayedCall(1500, finish); // vangnet
    });
  }

  /**
   * Aanvallen van een character (jij, of een rival aan de overkant). `dir` is de looprichting:
   * +1 = van links naar rechts (jouw kant), -1 = van rechts naar links (rival).
   */
  /** Silver: het puin om hem heen, per sprite (zie debris.ts). */
  private orbits = new Map<Phaser.GameObjects.Sprite, DebrisOrbit>();
  /** Debris Storm: het puin dat om een vijand draait. */
  private storms = new Map<Phaser.GameObjects.Sprite, DebrisOrbit>();
  private makeOrbit(spr: Phaser.GameObjects.Sprite, own = true) {
    const o = new DebrisOrbit(this, spr, debrisTint(zoneForWave(this.wave, this.zoneOrder).id), x => this.center(x));
    if (own) this.orbits.set(spr, o);
    return o;
  }
  private updateDebris(dt: number) {
    const seen = new Set<Phaser.GameObjects.Sprite>();
    const slots = this.onField();
    for (const [spr, f] of slots) {
      const storm = this.storms.get(spr);
      if (storm) { if (f && f.storm > 0 && !f.fainted && spr.visible) storm.update(dt); else if (!f || f.fainted || (f.storm <= 0 && !storm.count)) { storm.take().forEach(r => r.shatter()); this.storms.delete(spr); } else storm.update(dt); }
      if (!f || !usesDebris(f) || f.fainted || !spr.texture.key.startsWith('silver')) continue;
      seen.add(spr);
      const o = this.orbits.get(spr) ?? this.makeOrbit(spr);
      o.sync(f.debris);
      // Storm Front: deze beurt waait het nog om hem heen
      if (!o.hold) o.speed = f.debrisSafe ? 4.2 : f.form ? 2.6 : 1.7;
      if (f.debrisSafe && !o.hold && Math.floor(this.statusClock / 70) !== Math.floor((this.statusClock - dt) / 70)) gust(this, spr.x, spr.y + 4, spr.depth);
      o.update(dt);
    }
    for (const [spr, o] of this.orbits) if (!seen.has(spr)) { o.destroy(); this.orbits.delete(spr); }
    for (const [spr, o] of this.storms) if (!slots.some(sl => sl[0] === spr)) { o.destroy(); this.storms.delete(spr); }
  }

  private async charAttack(s: Phaser.GameObjects.Sprite, p: Fighter, target: Phaser.GameObjects.Sprite,
    home: { x: number; y: number }, dir: number, move: MoveDef, strike: () => void, missed: boolean) {
    // mik op het midden van het doelwit (vliegers hangen hoger dan grond-badniks)
    const fc = this.center(target);
    const tx = fc.x - dir * target.displayWidth * 0.3 + dir * (missed ? 14 : 0);
    const ty = fc.y + this.bodyHeight(s) * 0.45;

    let finisher: (() => Promise<void>) | undefined;
    const base = p.def.scale;
    const run = this.anims.exists(p.anim('run')) ? p.anim('run') : p.anim('spin');
    // aanloop: eerst even door de knieën (niet bij de ultimate en de Spin Dash, die hebben hun eigen opbouw)
    // de grote moves van het team hebben hun eigen animatie (heroMoves.ts); die zetten de sprite zelf weer thuis
    // Attack (spinAttack) heeft per character een eigen klap
    const signature: [string, (c: HeroCtx) => Promise<void>] | undefined =
      (move.id === 'spinAttack' && ATTACKS[p.def.id] ? [p.def.id, ATTACKS[p.def.id]] : HERO_MOVES[move.id]?.[0] === p.def.id ? HERO_MOVES[move.id] : undefined) ?? HERO_MOVES[move.animOf ?? move.id];
    if (signature && p.def.id === signature[0]) {
      const debris = this.orbits.get(s);
      if (debris) debris.hold = true;
      await signature[1]({ ...this.ultCtx(s, p, target, home, dir, strike), debris, storm: rocks => this.stormAround(target, rocks), echo: this.echoHit, missed, combo: this.combo, quick: this.freeUse, boost: p.ultSpent, turns: p.formTurns, boosted: move.dodgeDouble && p.dodged, floor: this.spotOf(target).y, zone: zoneForWave(this.wave, this.zoneOrder).id, mate: move.benchBoost ? this.mateIcon(p) : move.nurse ? this.nurseSpot(p) : undefined, charge: move.healPower ? Math.min(1, (p.healCount * move.healPower) / HEAL_POWER_MAX) : undefined, card: move.luckyCard && this.party.includes(p) ? (this.card = drawCard(p, this.effectRng)) : undefined, dust: (x, y, n) => this.dust(x, y, n), bodyHeight: spr => this.bodyHeight(spr),
        ceiling: s === this.hero && target !== this.foe && this.aeroAt === 'high' ? this.foeHome.y + 16 : undefined,
        lockOn: t => this.lockOn(t), rotorWash: (x, y) => this.rotorWash(x, y) });
      // (midden in een Homing Chain blijft hij als bal in de lucht)
      if (FLOWING.has(move.id) && !missed && this.combo && this.combo !== 'last') return;
      // Bij een klap staat het beeld even stil, maar de klok van de move loopt door: op 2x en 3x was een sprongetje soms pas klaar als hij
      // al thuis was, en dan hing hij in de lucht (Shadow's Attack)
      stopMoving(this, s);
      s.setPosition(home.x, home.y).setAngle(0).play(p.anim('idle'));
      return;
    }
    const ranged = move.anim === 'spear' || move.anim === 'chaos';
    if (move.anim !== 'ultimate' && move.anim !== 'dash' && !ranged) await this.anticipate(s, base);
    if (move.anim !== 'hammer' && move.anim !== 'ultimate' && !ranged) audio.sfx(move.anim === 'dash' ? 'spindash' : 'jump', { volume: move.anim === 'dash' ? 0.6 : 0.8 });
    if (move.anim === 'spin') {
      s.play(p.anim('spin'));
      await this.tween({ targets: s, y: home.y - 20, duration: 140, ease: 'Quad.easeOut' });
      await this.tween({ targets: s, x: tx, y: ty, duration: 260, ease: 'Quad.easeIn' });
    } else if (move.anim === 'homing') {
      // Homing Attack: omhoog, vizier klikt vast op het doelwit, dan in een rechte lijn erop af
      s.play(p.anim('spin'));
      await this.tween({ targets: s, y: home.y - 70, x: home.x + dir * 20, duration: 220, ease: 'Quad.easeOut' });
      await this.lockOn(target);
      const trail = this.time.addEvent({ delay: 16, repeat: 10, callback: () => this.ghost(s) });
      await this.tween({ targets: s, x: tx, y: ty - 10, duration: 130, ease: 'Linear' });
      trail.remove();
      if (!missed && this.anims.exists(p.anim('spinkick'))) finisher = async () => {
        // na de klap nog een gouden draaitrap
        await this.playOnce(s, p.anim('spinkick'));
      };
    } else if (move.anim === 'dash') {
      // Spin Dash: opladen op de plek, dan lanceren
      s.play(p.anim('spin'));
      s.anims.timeScale *= 2;
      const dust = this.time.addEvent({ delay: 60, repeat: 9, callback: () => this.burst(s.x - dir * 14, s.y - 4, 0xd8dde8, 3) });
      await this.tween({ targets: s, x: home.x - dir * 6, duration: 50, yoyo: true, repeat: 5 });
      dust.remove();
      s.anims.timeScale /= 2;
      shockwave(this, s.x, s.y - 14, 0xffffff, 40, 250);
      this.cameras.main.shake(100, 0.004);
      if (this.anims.exists(p.anim('dashfire'))) s.play(p.anim('dashfire'));
      const trail = this.time.addEvent({ delay: 20, repeat: 10, callback: () => this.ghost(s, 0xffd23a) });
      await this.tween({ targets: s, x: tx, y: ty, duration: 200, ease: 'Expo.easeIn' });
      trail.remove();
      s.play(p.anim('spin'));
    } else if (move.anim === 'punch' && (move.animOf ?? move.id) === 'drillPunch' && this.anims.exists(p.anim('heavypunch'))) {
      // Knuckle Punch: even opladen (rood gloeien), dan met een vuurstoot uit de vuist op het doelwit af
      s.play(p.anim('idle'));
      for (let i = 0; i < 4; i++) this.time.delayedCall(i * 70, () => (i % 2 ? s.clearTint() : s.setTint(0xff8a5a)));
      this.burst(s.x, s.y - 20, 0xff8a1a, 8);
      await this.wait(300);
      s.clearTint();
      const trail = this.time.addEvent({ delay: 25, repeat: 10, callback: () => this.ghost(s, 0xff5a1a) });
      const hitAt = this.playUntilFrame(s, p.anim('heavypunch'), '9_9');
      await this.tween({ targets: s, x: tx - dir * 10, y: ty, duration: 260, ease: 'Quad.easeIn' });
      await hitAt;
      trail.remove();
      fxOnce(this, tx + dir * 10, ty - 20, 'fx_burst', 1.6, 17);
      shockwave(this, tx + dir * 10, ty - 20, 0xff8a1a, 60, 300);
    } else if (move.anim === 'punch') {
      // Glove Punch: naar het doelwit rennen, dan de stoot
      s.play(run);
      const dustRun = this.time.addEvent({ delay: 90, repeat: 3, callback: () => this.dust(s.x - dir * 8, s.y, 1) });
      await this.tween({ targets: s, x: tx - dir * 30, y: ty, duration: 300, ease: 'Sine.easeIn' });
      dustRun.remove();
      s.play(p.anim('punch'));
      await this.tween({ targets: s, x: tx - dir * 6, duration: 160, ease: 'Back.easeOut' });
      await this.wait(120);
    } else if (move.anim === 'fly' && this.anims.exists(p.anim('drill'))) {
      // Copter Dive (Tails): als raket omhoog met zijn staarten als propeller, dan als boor op het doelwit
      s.play(p.anim('rise'));
      audio.sfx('spindash', { volume: 0.5 });
      const wash = this.time.addEvent({ delay: 70, loop: true, callback: () => this.rotorWash(s.x, s.y) });
      await this.tween({ targets: s, x: home.x + dir * 24, y: home.y - 80, duration: 300, ease: 'Quad.easeOut' });
      await this.tween({ targets: s, x: tx - dir * 4, y: Math.max(ty - 60, s.displayHeight + 6), duration: 300, ease: 'Sine.easeInOut' });
      wash.remove();
      // omdraaien: de bal blijft op dezelfde hoogte, de staarten gaan naar boven
      s.play(p.anim('drill'));
      s.y -= 48;
      shockwave(this, s.x, s.y - 18, 0xffffff, 28, 200);
      audio.sfx('jump', { volume: 0.7 });
      await this.wait(110);
      const trail = this.time.addEvent({ delay: 18, repeat: 10, callback: () => { this.ghost(s, 0xffb040); this.windLine(s); } });
      await this.tween({ targets: s, x: tx, y: ty + 4, duration: 140, ease: 'Quad.easeIn' });
      trail.remove();
      if (!missed) shockwave(this, tx, ty - 10, 0xffb040, 50, 260);
    } else if (move.anim === 'fly') {
      // Copter Dive / Flutter Dive: omhoog vliegen, boven het doelwit hangen, dan duiken
      s.play(p.anim('fly'));
      await this.tween({ targets: s, y: home.y - 70, duration: 300, ease: 'Sine.easeOut' });
      await this.tween({ targets: s, x: tx - dir * 10, y: Math.max(ty - 55, s.displayHeight + 4), duration: 320, ease: 'Sine.easeInOut' });
      s.play(this.anims.exists(p.anim('spindisc')) ? p.anim('spindisc') : p.anim('spin'));
      const trail = this.time.addEvent({ delay: 25, repeat: 6, callback: () => this.ghost(s, p.def.id === 'cream' ? 0xffb070 : 0x6aa8ff) });
      await this.tween({ targets: s, x: tx, y: ty, duration: 140, ease: 'Quad.easeIn' });
      trail.remove();
    } else if (move.anim === 'glide') {
      // Glide Attack: hoog opspringen, dan met de vuisten vooruit schuin naar het doelwit zweven
      s.play(p.anim('spin'));
      await this.tween({ targets: s, x: home.x - dir * 10, y: home.y - 80, duration: 260, ease: 'Quad.easeOut' });
      s.play(p.anim('glide'));
      const trail = this.time.addEvent({ delay: 40, repeat: 8, callback: () => { this.ghost(s, 0xff7a7a); this.windLine(s); } });
      await this.tween({ targets: s, x: tx - dir * 4, y: ty + 4, duration: 420, ease: 'Sine.easeIn' });
      trail.remove();
    } else if (move.anim === 'hammer') {
      // Piko Hammer: naar het doelwit rennen, dan de hamer omhoog en neer; raak op het moment dat hij de grond raakt
      s.play(run);
      const dustRun = this.time.addEvent({ delay: 90, repeat: 3, callback: () => this.dust(s.x - dir * 8, s.y, 1) });
      await this.tween({ targets: s, x: tx - dir * 46, y: ty, duration: 320, ease: 'Sine.easeIn' });
      dustRun.remove();
      await this.playUntilFrame(s, p.anim('hammer'), '10_6');
      this.cameras.main.shake(160, 0.008);
      shockwave(this, tx, ty, 0xff8fc8, 70, 320);
      this.dust(tx, ty, 8);
      strike();
      await this.wait(260);
    } else if (move.anim === 'spear' || move.anim === 'chaos') {
      // Emerl als Shadow: Chaos Spear (van een afstand) en Chaos Control (de tijd stilzetten); die zetten hem zelf weer thuis
      const ctx = { ...this.ultCtx(s, p, target, home, dir, strike), missed };
      await (move.anim === 'spear' ? emerlSpear(ctx) : emerlControl(ctx));
      s.play(p.anim('idle'));
      return;
    } else if (move.anim === 'ultimate') {
      // (wie geen eigen animatie heeft: alleen de klap)
      strike();
      s.play(p.anim('idle'));
      return;
    } else if (move.anim === 'twirl') {
      // Hammer Twirl: als draaiende schijf met hartjes op het doelwit af, dan de hamer rond
      s.play(this.anims.exists(p.anim('spindisc')) ? p.anim('spindisc') : p.anim('twirl'));
      const trail = this.time.addEvent({ delay: 40, repeat: 12, callback: () => { this.ghost(s, 0xff8fc8); if (Math.random() < 0.5) hearts(this, s.x, s.y - 16, 1); } });
      await this.tween({ targets: s, x: home.x + dir * 10, y: home.y - 30, duration: 200, ease: 'Sine.easeOut' });
      await this.tween({ targets: s, x: tx - dir * 18, y: ty, duration: 340, ease: 'Quad.easeIn' });
      s.play(p.anim('twirl'));
      await this.wait(160);
      trail.remove();
    }

    strike();
    if (finisher) await finisher();
    if (missed) {
      await this.tween({ targets: s, x: tx + dir * 70, alpha: 0.5, duration: 160 });
      s.setAlpha(1).setPosition(home.x - dir * 40, home.y - 40);
      s.play(p.anim('spin'));
      await this.tween({ targets: s, x: home.x, y: home.y, duration: 260, ease: 'Quad.easeIn' });
    } else {
      // terug met een salto in een boog (zoals in Sonic Battle / Sonic RPG)
      s.play(p.anim('spin'));
      await this.tween({ targets: s, x: (home.x + tx) / 2, y: home.y - 60, duration: 260, ease: 'Quad.easeOut' });
      await this.tween({ targets: s, x: home.x, y: home.y, duration: 240, ease: 'Quad.easeIn' });
    }
    s.play(p.anim('idle'));
    this.land(s, base);
  }

  /** De plek op de grond die bij iemand hoort (ook als hij zweeft of net aanvalt). */
  private spotOf(spr: Phaser.GameObjects.Sprite) {
    const sl = this.duo || this.fisted ? [...this.heroSlots, ...this.foeSlots].find(x => x.spr === spr) : undefined;
    const [home, f] = sl ? [sl.home, sl.f] : spr === this.foe ? [this.aeroAt === 'low' ? this.foeHome : this.aeroLow, this.enemy] : [this.heroHome, this.player];
    return { x: home.x, y: home.y + (f.def.hover ?? 0) };
  }

  /** Alles wat een ultimate-animatie van dit gevecht nodig heeft. */
  private ultCtx(s: Phaser.GameObjects.Sprite, p: Fighter, target: Phaser.GameObjects.Sprite,
    home: { x: number; y: number }, dir: number, strike: () => void): UltCtx {
    return {
      scene: this, s, p, target, home, dir, strike,
      restoreTarget: () => { if (target === this.foe && !this.dodging.has(target)) this.startHover(); },
      center: spr => this.center(spr),
      ghost: (spr, tint) => this.ghost(spr, tint),
      burst: (x, y, color, n) => this.burst(x, y, color, n),
      teamIcons: this.party.flatMap(f => this.headSpot(f) ?? []),
    };
  }

  private formGlow = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Sprite>();
  /** Thunder Field: de bliksempalen per sprite */
  private fields = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Container>();
  private marks = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Graphics>();
  /** Homing Mark: een groen vizier dat op het doelwit blijft staan en langzaam pulseert. */
  private markFx(spr: Phaser.GameObjects.Sprite, on: boolean) {
    // (sprites die er niet meer zijn: hun gloed en vizier ook weg)
    for (const m of [this.formGlow, this.marks, this.fields]) m.forEach((o, s) => { if (!s.active) { o.destroy(); m.delete(s); } });
    const old = this.marks.get(spr);
    if (!on) { if (old) { old.destroy(); this.marks.delete(spr); } return; }
    const g = old ?? markField(this.add.graphics());
    if (!old) this.marks.set(spr, g);
    const c = this.center(spr), r = 19 + Math.sin(this.statusClock / 170) * 2.5;
    g.clear().setDepth(spr.depth + 1);
    for (const [w, col] of [[4, 0x0a3a14], [2, 0x7cf07c]]) {
      g.lineStyle(w, col);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.beginPath().moveTo(c.x + sx * r, c.y + sy * (r - 8)).lineTo(c.x + sx * r, c.y + sy * r).lineTo(c.x + sx * (r - 8), c.y + sy * r).strokePath();
    }
    g.fillStyle(0x7cf07c).fillRect(c.x - 1, c.y - 1, 3, 3);
  }

  /** Homing Attack-vizier: vier hoekjes die op het doelwit dichtklappen. */
  private async lockOn(target: Phaser.GameObjects.Sprite) {
    const c = this.center(target);
    const g = markField(this.add.graphics().setDepth(30));
    const draw = (r: number, color: number) => {
      g.clear().lineStyle(2, color);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        g.beginPath();
        g.moveTo(c.x + sx * r, c.y + sy * (r - 7));
        g.lineTo(c.x + sx * r, c.y + sy * r);
        g.lineTo(c.x + sx * (r - 7), c.y + sy * r);
        g.strokePath();
      }
    };
    const st = { r: 40 };
    audio.sfx('cursormove');
    await this.tween({ targets: st, r: 18, duration: 160, ease: 'Quad.easeIn', onUpdate: () => draw(st.r, 0xff4a4a) });
    draw(18, 0x7cf07c);
    audio.sfx('confirm', { volume: 0.5 });
    await this.wait(90);
    g.destroy();
  }

  /** Luchtstroom onder Tails' propeller: platte ringetjes die uitdijen en vervagen. */
  private rotorWash(x: number, y: number) {
    const r = this.add.ellipse(x, y + 2, 14, 4).setStrokeStyle(1, 0xffffff, 0.8).setDepth(4);
    this.tweens.add({ targets: r, scaleX: 2.4, scaleY: 1.6, y: y + 12, alpha: 0, duration: 260, onComplete: () => r.destroy() });
  }

  /** Dun wit windstreepje achter iemand die snel beweegt. */
  private windLine(s: Phaser.GameObjects.Sprite) {
    const l = this.add.rectangle(s.x - 10, s.y - Phaser.Math.Between(6, 30), Phaser.Math.Between(14, 26), 1, 0xffffff, 0.8).setDepth(4);
    this.tweens.add({ targets: l, x: l.x - 30, alpha: 0, duration: 220, onComplete: () => l.destroy() });
  }

  /** Stofwolkjes op de grond (hamerklap). */
  private dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.add.circle(x, y, Phaser.Math.Between(3, 6), 0xe8e0d0, 0.8).setDepth(15);
      const side = i % 2 ? 1 : -1;
      this.tweens.add({ targets: d, x: x + side * Phaser.Math.Between(16, 40), y: y - Phaser.Math.Between(0, 12), scale: 0.3, alpha: 0,
        duration: Phaser.Math.Between(300, 500), ease: 'Quad.easeOut', onComplete: () => d.destroy() });
    }
  }

  /** Doelwit schuift even weg door de klap en veert terug. */
  private knockback(spr: Phaser.GameObjects.Sprite, dir: number, crit: boolean) {
    // (terug naar zijn plek, niet naar waar hij nu toevallig is: midden in een schokje of een vorige klap schoof hij anders steeds op)
    const home = this.homeOf(spr);
    nudge(this, spr, dir * (crit ? 16 : 9), { duration: 70, ease: 'Quad.easeOut', hold: 40 }, home && Math.abs(spr.x - home.x) < 40 ? home.x : undefined);
  }

  /** Aanloop: even door de knieën (squash) voor een sprong of sprint. */
  private async anticipate(s: Phaser.GameObjects.Sprite, base: number) {
    await this.tween({ targets: s, scaleX: base * 1.12, scaleY: base * 0.84, duration: 70, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: s, scaleX: base * 0.94, scaleY: base * 1.08, duration: 80, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => s.setScale(base) });
  }

  /** Landen: stofje en een kleine squash. */
  private land(s: Phaser.GameObjects.Sprite, base: number) {
    this.dust(s.x, s.y, 4);
    this.tweens.add({ targets: s, scaleX: base * 1.1, scaleY: base * 0.88, duration: 60, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => s.setScale(base) });
  }

  /** Korte bevriezing bij een treffer, zodat klappen zwaarder voelen. */
  private hitStop(ms: number) {
    this.tweens.pauseAll();
    this.hero.anims.pause();
    this.foe.anims.pause();
    window.setTimeout(() => {
      this.tweens.resumeAll();
      if (this.hero.anims.isPaused) this.hero.anims.resume();
      if (this.foe.anims.isPaused) this.foe.anims.resume();
    }, ms);
  }

  /** Inslag-effect dat bij het character past (Sonic Battle-effecten). */
  private impactFx(att: Fighter, x: number, y: number, crit: boolean, dir: number) {
    const once = (anim: string, scale: number, flip = false, depth = 16) => {
      const sp = this.add.sprite(x, y, 'fx').setScale(scale).setDepth(depth).setFlipX(flip).play({ key: anim, repeat: 0 });
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      return sp;
    };
    const id = att.def.id;
    if (id === 'sonic') once('fx_wind', crit ? 1.3 : 0.9, dir < 0);
    else if (id === 'knuckles') once('fx_burst', crit ? 1.6 : 1.1);
    else if (id === 'tails') {
      const sp = this.add.sprite(x, y, 'fx').setScale(0.6).setDepth(16).setBlendMode(Phaser.BlendModes.ADD).play('fx_energy');
      this.tweens.add({ targets: sp, scale: crit ? 1.8 : 1.3, alpha: 0, duration: 260, onComplete: () => sp.destroy() });
    } else if (id === 'amy') {
      for (let i = 0; i < (crit ? 8 : 4); i++) {
        const h = this.add.image(x, y, 'heart').setTint(i % 2 ? 0xff6fb5 : 0xffffff).setDepth(17);
        const a = Math.random() * Math.PI * 2;
        this.tweens.add({ targets: h, x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 22 - 10, alpha: 0, duration: 520, onComplete: () => h.destroy() });
      }
    } else if (id === 'shadow') {
      const sp = this.add.sprite(x, y, 'shadowfx').setScale(crit ? 1.3 : 0.9).setDepth(16).play({ key: 'sh_spear_hit', repeat: 0 });
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    } else if (id === 'cream') {
      const ring = this.add.circle(x, y, 6).setStrokeStyle(2, 0x8ad8ff).setDepth(16);
      this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
    }
    if (crit) once('fx_slash', 1.4, dir < 0, 17);
  }

  private ghost(s: Phaser.GameObjects.Sprite, tint = 0x6aa8ff) {
    // (Eggman's machines hebben per frame hun eigen anker)
    const own = s.texture.key === 'eggbosses';
    const g = this.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(own ? s.originX : 0.5, own ? s.originY : 1).setScale(s.scaleX)
      .setFlipX(s.flipX).setRotation(s.rotation).setTint(tint).setAlpha(0.5).setDepth(4);
    this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  }

  // ---------------------------------------------------------------- Eggman's bosses met een eigen regel (data/bossRules.ts)
  /** Begin van het gevecht: de regel op een grote balk, en dan begint hij met opladen. */
  private async ruleIntro() {
    const e = this.enemy;
    if (!e.rule) return;
    const def = BOSS_RULES[e.rule.id];
    // (Egg Saucer: staat er iemand op je bank om te pakken? Anders zegt zijn tag heel even dat hij slaat)
    if (e.rule.id === 'bigHand') handRound(e.rule, this.freeMates().length);
    // (bij de vuisten staat Eggman zelf op de balk)
    await this.foeBanner(`${def.name.toUpperCase()}!`, def.banner, 'laugh', '#ffe14a', undefined, e.rule.id === 'twoFists' && this.robo ? makeLastEggman(this.robo) : e, 2400);
    await this.ruleStance();
    // (de Egg Cube rolt meteen naar zijn eerste kant)
    if (e.rule.id === 'rollDice') { await this.say(`Dr. Eggman: "Roll the dice, ${this.eggmanCalls()}!"`, 450); await this.diceRoll(); }
    if (e.rule.id === 'frostWheels') {
      if (this.coldBack) await this.say(`The ${e.name} brings the {b}cold{/} back!`, 450);
      this.chaserLaugh();
      await this.say('Dr. Eggman: "Feeling a little cold? Hohoho!"', 450);
      await this.braceUp();
    }
    if (e.rule.id === 'bombingRun') await this.say(`Dr. Eggman: "Catch me if you can, ${this.eggmanCalls()}!"`, 450);
    if (e.rule.id === 'returnFire') await this.say(`Dr. Eggman: "Go on, ${this.eggmanCalls()}, hit me as hard as you can!"`, 450);
    if (e.rule.id === 'bigHand') await this.say(`Dr. Eggman: "Need a hand, ${this.eggmanCalls()}? Hohoho!"`, 450);
    if (e.rule.id === 'itLearns') await this.say('Dr. Eggman: "My robot studies every move you make!"', 450);
    if (e.rule.id === 'twoFists') await this.say('Dr. Eggman: "You can\'t watch both of my fists! Hohoho!"', 450);
    if (e.rule.id === 'lastStand') { audio.voice('eggmanlaugh'); await this.say('Dr. Eggman: "If I go down, you\'re coming with me!"', 500); }
  }
  /** Zo noemt Eggman wie er tegenover hem staat. */
  private eggmanCalls() { return ({ tails: 'little fox', knuckles: 'echidna', cream: 'little rabbit' } as Record<string, string>)[this.player.def.id] ?? 'hedgehog'; }
  /**
   * De hamer naar de stand die bij deze beurt hoort: elke oplaadbeurt een stap hoger. Is hij verdoofd of net zijn beurt kwijt,
   * dan ploft hij eerst op zijn voet en moet hij opnieuw opladen.
   */
  private async ruleStance(lost = false) {
    const e = this.enemy, r = e?.rule, m = this.machine;
    if (r?.id !== 'hammerDown' || !m || e.fainted) return;
    const move = async (to: number) => {
      const from = r.pose;
      if (to === from) return;
      // (valt hij, dan is het "!" meteen weg; gaat hij omhoog, dan komt het pas als hij er is)
      if (to < from) r.pose = to;
      await hammerMove(this.machineCtx(() => {}, false), m, from, to);
      r.pose = to;
      this.foe.play(e.anim('idle'));
    };
    if ((lost || e.stun > 0) && r.pose > 0) {
      await move(0);
      await this.say('The hammer dropped! It has to charge again!', 500);
    }
    await move(rulePose(e, onLastShield(e)));
  }
  // ---- Egg Ball No.2 (Momentum)
  private ballSpin?: BallSpin;
  /** onder de bal: hoeveel harder (of zachter) zijn volgende rol op je fighter doet */
  private rollTag?: Phaser.GameObjects.Container;
  /** Na elke beurt rolt hij sneller. */
  private async ruleFaster(f: Fighter) {
    if (f.stages.spd < f.stageMax('spd')) await this.changeStage(f, 'spd', BOSS_RULES[f.rule!.id].gainSpd!);
    if (f.rule!.turn === 4 && !this.player.fainted) await this.say('Dr. Eggman: "Rolling, rolling... you can\'t stop me now!"', 700);
  }
  /** Elk frame: hoe hard zijn band draait, of hij wiebelt, en het tagje onder hem. */
  private ballFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'momentum' && !e.fainted && this.machine?.key === 'ball';
    if (!on) { this.ballSpin?.destroy(); this.ballSpin = undefined; this.rollTag?.destroy(); this.rollTag = undefined; return; }
    const idle = this.foe.anims.currentAnim?.key === e.anim('idle');
    (this.ballSpin ??= new BallSpin(this)).update(this.foe, { spd: e.stage('spd'), slow: !!r.slow, still: idle, show: this.foe.visible, dt });
    const x = ruleDeals(e, this.player), word = x === 1 ? '' : `ROLL ${x > 1 ? '+' : '-'}${Math.round(Math.abs(x - 1) * 100)}%`;
    if (word !== (this.rollTag?.name ?? '')) {
      this.rollTag?.destroy();
      this.rollTag = undefined;
      if (word) {
        // (op de voorrand van zijn platform: eronder zit het passive-tabje van Sonic, Amy en Silver)
        const y = this.foeHome.y + 2, tag = this.rollTag = wordTag(this, word, x > 1 ? '#ff9a3a' : '#8ad8ff').setPosition(this.foeHome.x, y).setDepth(21).setScale(0.6).setName(word);
        this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    // (pas als hij op zijn plek staat, en niet tijdens een team-move film)
    this.rollTag?.setVisible(!this.quietSay && this.foe.visible && Math.abs(this.foe.x - this.foeHome.x) < 40);
  }
  // ---- Egg Totem (Feedback)
  private discGlow?: DiscGlow;
  /** zei Eggman zijn zin over de schijven al dit gevecht? */
  private discSaid = false;
  /** Kan deze vijand nu niks doen? (verdoofd, geschrokken, de tijd staat stil voor hem, of een valse noot) */
  private outCold(f: Fighter) { return f.stun > 0 || this.flinched.has(f) || this.timeStopped.has(f) || (this.noteOn(f, 'wrong') && canStun(f)); }
  /** Elk punt Boost dat een move kostte zet een schijf aan. Branden er genoeg, dan slaat hij meteen terug, zonder op zijn beurt te wachten. */
  private async feedback(e: Fighter, hero: Fighter, boost: number, last: boolean) {
    const r = e.rule, m = this.machine;
    if (!r || !m || e.fainted || hero.fainted) return;
    // (verdoofd: er gaat niks aan, en wat er brandde valt uit)
    if (this.outCold(e)) { if (r.lit) { const n = r.lit; discsOff(r); await this.discsDark(e, n); } return; }
    const was = r.lit, strike = lightDiscs(r, last, boost), n = r.lit;
    // (tot de vonken er zijn ziet de Totem er nog uit zoals hij was)
    r.lit = was;
    await discLight(this.machineCtx(() => {}, false), m, was + 1, n, lit => {
      r.lit = lit;
      this.foe.play({ key: e.anim('idle'), startFrame: (this.foe.anims.currentFrame?.index ?? 1) % 4 });
      // (bij de klap staat er zo FEEDBACK! op die plek)
      if (!strike && lit === n) this.popWord(e, `DISCS ${n}/${discsFor(last)}`, '#ffb03a');
    });
    if (!this.discSaid) { this.discSaid = true; await this.say('Dr. Eggman: "Every trick you pull just powers up my Totem!"', 700); }
    if (!strike) return;
    // net als een counter: wat de move van de held deed (raak, crit, schade) blijft staan voor wat daarna nog komt
    const saved = [this.dmgBonus, this.critBonus, this.chargedHit, this.lastLanded, this.lastCrit, this.lastDealt] as const;
    this.dmgBonus = 1; this.critBonus = 0; this.chargedHit = false;
    await this.doAttack(e, hero, MOVES.feedback, undefined, 'counter');
    [this.dmgBonus, this.critBonus, this.chargedHit, this.lastLanded, this.lastCrit, this.lastDealt] = saved;
    discsOff(r);
    this.log.close();
    // (Tag Guard ving de klap: hij wisselt meteen, en niet pas na Eggman's eigen beurt)
    if (this.tagged && !this.duo) await this.tagOut();
  }
  /** De schijven zijn uit: hij verloor zijn beurt. `lit` = zoveel brandden er. */
  private async discsDark(e: Fighter, lit: number) {
    if (e.fainted || !this.machine) return;
    discsOut(this.machineCtx(() => {}, false), this.machine, lit);
    this.foe.play(e.anim('idle'));
    this.popWord(e, 'DISCS OFF', '#c8d0ea');
    await this.wait(350);
  }
  /** Elk frame: de gloed van de schijven die branden. */
  private totemFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'feedback' && !e.fainted && this.machine?.key === 'totem';
    if (!on) { this.discGlow?.destroy(); this.discGlow = undefined; return; }
    (this.discGlow ??= new DiscGlow(this)).update(this.foe, { lit: r.lit, warn: strikeNext(r, onLastShield(e)) && !this.outCold(e), show: this.foe.visible && this.foe.alpha > 0.9, dt });
  }
  /** Fight-menu: wat de regel van deze boss met je move doet, met zijn kleur (undefined = niks). Hooguit 12 tekens: ernaast zit het terug-knopje. */
  private ruleHint(m: MoveDef): [string, string] | undefined {
    const e = this.duo ? undefined : this.enemy, r = e?.rule, p = this.player;
    if (!r || e.fainted) return undefined;
    // Aero Egg buiten bereik: komt deze move bij hem? (ook bij een move die je daarom nu niet kunt kiezen)
    if (isHigh(e) && isAttack(m) && !m.windup) return passesUnder(p, e, m) && !this.goggled() ? ['OUT OF REACH', RICH.bad] : p.canUse(m) ? ['KNOCKS DOWN', RICH.good] : undefined;
    if (!p.canUse(m)) return undefined;
    // Egg Totem: hoeveel schijven hij aanzet (niks als hij geen Boost kost, of als de Totem verdoofd is)
    if (r.id === 'feedback') {
      const boost = p.paysFor(m), last = onLastShield(e);
      if (boost <= 0 || this.outCold(e)) return undefined;
      return strikeNext(r, last, boost) ? ['STRIKES BACK', '#ff6a3a'] : [`DISCS +${discsLit(r, last, boost)}`, '#ffb03a'];
    }
    if (r.id === 'returnFire') return this.bombHint(e, m);
    if (r.id === 'bigHand') return this.gripHint(e, m);
    // Egg Cube: wat de kant die boven ligt met deze klap doet (super forms voelen zijn stekels niet)
    if (r.id !== 'rollDice' || !isAttack(m)) return undefined;
    if (r.phase === 'shield') return ['HALF DAMAGE', RICH.bad];
    if (r.phase === 'open') return [`+${Math.round((DICE.openTaken - 1) * 100)}% DAMAGE`, RICH.good];
    if (r.phase === 'spikes' && !p.form) return [m.multiHit ? `${Math.round(DICE.spikes * 100)}% HP A HIT` : `COSTS ${Math.round(DICE.spikes * 100)}% HP`, RICH.bad];
    return undefined;
  }
  // ---- Egg Cube (Roll the Dice)
  /** zijn bom, voor je voeten */
  private toyBomb?: ToyBomb;
  /** onder de kubus: de kant die boven ligt, en wat die met jouw klappen doet */
  private diceTag?: Phaser.GameObjects.Container;
  /** voor welke ronde hij al gerold heeft */
  private diceKey = '';
  private diceRolling = false;
  private diceRng = () => this.wr();
  /** Aan het begin van elke ronde, vóór je kiest, rolt hij naar een andere kant. Verloor hij een beurt, dan blijft hij liggen. */
  private async diceRoll() {
    const e = this.enemy, r = e?.rule, m = this.machine, key = `${this.wave}:${this.roundNo}`;
    if (r?.id !== 'rollDice' || !m || e.fainted || this.diceKey === key) return;
    this.diceKey = key;
    const was = cubeLook(r), rolled = rollDice(r, onLastShield(e), e.stun + (this.timeStopped.has(e) ? 1 : 0), this.diceRng), c = this.machineCtx(() => {}, false);
    this.diceRolling = rolled;
    if (rolled) await cubeRoll(c, m, was, cubeLook(r), sidesFor(!!r.wild), () => { this.diceRolling = false; });
    else { this.popWord(e, 'NO ROLL', '#c8d0ea'); await cubeStay(c); }
    this.diceRolling = false;
    this.foe.play(e.anim('idle'));
    if (r.bomb === 0 && !this.outCold(e)) await this.say('The bomb is about to blow!', 400);
    else await this.wait(150);
  }
  /** Het speelgoed van de kant die boven ligt, of zijn bom gaat af. */
  private async cubeAttack(c: MachineCtx, m: MachineDef, move: MoveDef) {
    const r = this.enemy.rule!, side = cubeLook(r);
    if (move.rule === 'blast') {
      await toyBlast(c, m, side, this.toyBomb);
      this.toyBomb?.destroy();
      this.toyBomb = undefined;
    } else if (move.id === 'cubeBomb') {
      this.toyBomb?.destroy();
      this.toyBomb = new ToyBomb(this, bombSpot(this.heroHome), this.hero.depth + 0.1);
      // (hij telt af zodra hij ligt)
      await toyToss(c, m, this.toyBomb, () => { r.bomb = DICE.fuse; });
      if (!this.player.fainted) await this.say(`The bomb goes off in ${DICE.fuse} turns!`, 300);
    } else await (move.id === 'cubePlane' ? toyPlane : move.id === 'cubeSpikes' ? toyPunch : toyRocket)(c, m, side);
    this.foe.play(this.enemy.anim('idle'));
  }
  /** Eggman is de beurt kwijt waarin zijn bom af zou gaan. */
  private async bombDud(e: Fighter) {
    this.popWord(e, 'BOMB OFF', '#c8d0ea');
    if (this.toyBomb) await toyDud(this.machineCtx(() => {}, false), this.toyBomb);
    this.toyBomb?.destroy();
    this.toyBomb = undefined;
  }
  /** Elk frame: het tagje onder hem, en de bom die ligt te tikken. */
  private diceFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'rollDice' && !e.fainted && this.machine?.key === 'cube';
    if (!on) { this.toyBomb?.destroy(); this.toyBomb = undefined; this.diceTag?.destroy(); this.diceTag = undefined; return; }
    if (this.toyBomb && !this.toyBomb.held && r.bomb === undefined) { this.toyBomb.destroy(); this.toyBomb = undefined; }
    this.toyBomb?.update({ left: r.bomb, cold: this.outCold(e), show: !this.quietSay, dt });
    // (niet zolang hij nog tolt, en een bom die al gegooid is staat niet meer op zijn veer)
    const [word, col] = (this.diceRolling || cubeLook(r) === 'tossed' ? undefined : SIDE_TAG[r.phase]) ?? ['', ''];
    if (word !== (this.diceTag?.name ?? '')) {
      this.diceTag?.destroy();
      this.diceTag = undefined;
      if (word) {
        // (op de voorrand van zijn platform, net boven het passive-tabje)
        const y = this.foeHome.y - 1, tag = this.diceTag = wordTag(this, word, col).setPosition(this.foeHome.x, y).setDepth(21).setScale(0.6).setName(word);
        this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    this.diceTag?.setVisible(!this.quietSay && this.foe.visible);
  }
  // ---- Egg Chaser (Frost Wheels)
  private wheelSnow?: WheelSnow;
  /** onder hem: wat zijn volgende klap met de Frostbite-teller van je fighter doet */
  private coldTag?: Phaser.GameObjects.Container;
  private coldWord: [string, string] = ['', ''];
  /** voor wie dat woord geldt */
  private coldFor?: Fighter;
  /** lag de zone stil toen hij aankwam? */
  private coldBack = false;
  /** zei Eggman al iets over een bevroren fighter, en over een fighter in het ijs? Is de warmte van een kapot schild al uitgelegd, en de Blizzard? */
  private iceSaid = false;
  private iceTold = false;
  private warmTold = false;
  private snowTold = false;
  /** het weer na zijn laatste schild */
  private blizzard?: Blizzard;
  /** wie er in het veld in een blok ijs staat, en wie er nu net in terechtkomt (dan groeit het) */
  private iceBlocks = new Map<Phaser.GameObjects.Sprite, IceBlock>();
  private iceFresh?: Fighter;
  /** Het woordje bij de Frostbite-teller: eraf is ijsblauw, erbij is groen. */
  private coldPop(f: Fighter, by: number, wait = 0) {
    const word = `FROSTBITE ${by > 0 ? '+' : '-'}${Math.abs(by)}`, col = by > 0 ? RICH.good : '#9ad8ff';
    this.log.word(f, word, col);
    this.popAbove(this.sprOf(f), wordTag(this, word, col), wait);
  }
  /** Een rake klap maakt je fighter meteen kouder, bovenop de 1 die hij elke beurt al verliest. Wie het niet koud krijgt merkt er niks van. */
  private chill(att: Fighter, tgt: Fighter, wait = 0) {
    const n = Math.min(tgt.cold, chillOf(att.rule));
    if (n <= 0 || tgt.fainted || !this.getsCold(tgt)) return;
    tgt.cold -= n;
    this.coldPop(tgt, -n, wait);
    const c = this.center(this.sprOf(tgt));
    for (let i = 0; i < 5; i++) {
      const f = this.add.image(c.x + Phaser.Math.Between(-16, 16), c.y + Phaser.Math.Between(-10, 14), 'snowflake').setDepth(16).setScale(0.6 + Math.random() * 0.7).setAngle(Phaser.Math.Between(0, 60));
      this.tweens.add({ targets: f, y: f.y - Phaser.Math.Between(16, 34), angle: f.angle + 120, alpha: { value: 0, ease: 'Quad.easeIn' }, duration: Phaser.Math.Between(480, 760), ease: 'Sine.easeOut', onComplete: () => f.destroy() });
    }
  }
  /** Er komt Frostbite bij, tot het maximum. Geeft terug hoeveel het er echt waren. */
  private warmUp(f: Fighter, by: number) {
    const was = f.cold;
    f.cold = Math.max(was, Math.min(this.frostMax(), was + by));
    return f.cold - was;
  }
  /** Warme vonkjes die langs een fighter omhoog dwarrelen. */
  private warmGlow(spr: Phaser.GameObjects.Sprite) {
    audio.sfx('heal1', { volume: 0.45 });
    for (let i = 0; i < 12; i++) {
      const p = this.add.rectangle(spr.x + Phaser.Math.Between(-20, 20), spr.y - Phaser.Math.Between(0, 26), 3, 3, [0xffb03a, 0xffe14a, 0xff7a3a][i % 3]).setDepth(16).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.tweens.chain({ targets: p, tweens: [{ alpha: 1, duration: 90, delay: i * 28 }, { y: p.y - Phaser.Math.Between(26, 52), x: p.x + Phaser.Math.Between(-6, 6), alpha: 0, duration: 520, ease: 'Sine.easeOut' }], onComplete: () => p.destroy() });
    }
  }
  /** Begin van het gevecht: je hele team krijgt er Frostbite bij, tot het maximum dat alleen hier geldt. */
  private async braceUp() {
    const got = new Map(this.party.map(f => [f, this.warmUp(f, CHILL.start)]));
    if (this.shades()) return;
    const mine = got.get(this.player) ?? 0;
    this.warmGlow(this.hero);
    if (mine > 0 && this.getsCold(this.player)) this.coldPop(this.player, mine);
    await this.say(`Your team braces for the cold: Frostbite {g}+${CHILL.start}{/}, up to {n}${this.frostMax()}{/}!`, 500);
  }
  /** Begin van een beurt, vlak voor je kiest: de warmte van een kapot schild, en de Blizzard wordt een stap erger. */
  private async chaserRound() {
    const e = this.enemy, r = e?.rule, p = this.player;
    if (r?.id !== 'frostWheels' || e.fainted) return;
    const was = r.blizzard ?? 0, { warm, acc } = frostRound(r);
    for (const f of this.party) {
      f.field.acc = -acc;
      // (op de bank smelt een blok ijs vanzelf)
      if (f.fainted) f.iced = 0; else if (f !== p && f.iced > 0) f.iced--;
    }
    const got = warm && !p.fainted && this.getsCold(p) ? this.warmUp(p, warm) : 0;
    if (got > 0) {
      this.warmGlow(this.hero);
      this.coldPop(p, got);
      if (this.warmTold) await this.wait(450);
      else { this.warmTold = true; await this.say(`The broken shield warms ${p.name} up: Frostbite {g}+${got}{/}!`, 450); }
    }
    if (acc <= was) return;
    // (eerst het woord van de warmte weg, anders schuift dat omhoog door het volgende heen)
    for (let i = 0; got > 0 && i < 24 && this.popRows.get(this.hero)?.length; i++) await this.wait(60);
    await this.snowHarder(acc);
  }
  /** De Blizzard is een stap erger: je hele team ziet nog minder. */
  private async snowHarder(acc: number) {
    this.log.zone('BLIZZARD', `ACC -${acc} for your team`, '#3a8ae8');
    this.refreshFieldTag();
    this.blizzard?.gust();
    audio.sfx('whoosh', { volume: 0.7, rate: 0.6 });
    this.statArrows(this.hero, false);
    this.popAbove(this.hero, statTag(this, 'ACC', -CHILL.acc));
    if (this.snowTold) await this.wait(450);
    else { this.snowTold = true; await this.say(`The blizzard makes it hard to aim: {b}ACC -${CHILL.acc}{/} for your team every turn!`, 550); }
  }
  /** Zijn laatste schild is kapot: Eggman maakt de machine weer half heel, en het begint te sneeuwen. */
  private async blizzardStart(e: Fighter) {
    if (e.fainted) return;
    this.refreshFieldTag();
    const h = Math.ceil(e.maxHp * CHILL.heal) - e.hp;
    if (h <= 0) return;
    const c = this.center(this.foe);
    audio.sfx('heal1');
    e.hp += h;
    this.burst(c.x, c.y, 0x7cf07c, 16);
    this.sparkles(this.foe);
    this.popNumber(this.foe.x, this.foe.y - this.bodyHeight(this.foe) - 4, `+${h}`, '#7cf07c');
    void this.setBox(this.eBox, e, true);
    await this.say(`Dr. Eggman repaired the ${e.name}: back to {g}${Math.round(CHILL.heal * 100)}% HP{/}!`, 550);
  }
  /** Een rake klap zet je fighter vast in een blok ijs (niet met Steady, en een super-vorm ook niet). */
  private async trap(att: Fighter, tgt: Fighter) {
    if (!canIce(tgt)) { this.popWord(tgt, 'IMMUNE', '#ffffff'); await this.wait(350); return; }
    tgt.iced = this.statusTurns(tgt, CHILL.iceTurns);
    iceHit(att.rule!);
    this.iceFresh = tgt;
    const c = this.center(this.sprOf(tgt));
    audio.sfx('freeze', { volume: 0.9 });
    this.burst(c.x, c.y, 0xcff0ff, 18);
    this.refreshStatus();
    this.refreshPartyHeads();
    this.chaserLaugh();
    await this.say(`${tgt.name} is trapped in ice for {n}${tgt.iced}{/} turn${tgt.iced === 1 ? '' : 's'}!`, 600);
    if (this.iceTold) return;
    this.iceTold = true;
    audio.voice('eggmanlaugh');
    await this.say(`Dr. Eggman: "Chill out, ${this.eggmanCalls()}! Hohoho!"`, 550);
  }
  /** Een beurt in het blok ijs: het barst verder, en na de laatste breekt hij los. */
  private async iceTurn(f: Fighter) {
    const spr = this.sprOf(f);
    this.log.lost(f);
    this.iceBlocks.get(spr)?.shake();
    if (f.iced > 1) { this.popWord(f, 'TRAPPED', STATUS_COL.ICE); await this.wait(650); f.iced--; return; }
    await this.wait(450);
    // (het blok breekt vanzelf zodra zijn teller op 0 staat, zie updateStatusFx)
    f.iced = 0;
    spr.play(f.anim('idle'));
    this.popWord(f, 'BROKE FREE!', RICH.good);
    await this.wait(600);
  }
  /** De Egg Chaser is kapot: het ijs breekt, en de Blizzard gaat liggen. */
  private thaw() {
    const stuck = this.trapped();
    for (const f of this.party) { f.iced = 0; f.field.acc = 0; }
    this.blizzard?.fade();
    this.blizzard = undefined;
    this.refreshFieldTag();
    if (stuck) this.hero.play(this.player.anim('idle'));
  }
  /** Eggman lacht in zijn cabine, en daarna pruttelt de machine gewoon weer door. */
  private chaserLaugh() {
    const f = this.foe, key = this.enemy.anim('laugh');
    f.play(key);
    f.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, () => { if (this.enemy.rule?.id === 'frostWheels' && !this.enemy.fainted) f.play(this.enemy.anim('idle')); });
  }
  /** Elk frame: de sneeuw van zijn wielen, en het tagje onder hem. */
  private chaserFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'frostWheels' && !e.fainted && this.machine?.key === 'chaser';
    if (!on) { this.wheelSnow?.destroy(); this.wheelSnow = undefined; this.coldTag?.destroy(); this.coldTag = undefined; this.coldWord = ['', '']; this.blizzard?.fade(); this.blizzard = undefined; return; }
    const last = onLastShield(e), stuck = this.outCold(e), p = this.player;
    if (r.blizzard !== undefined) (this.blizzard ??= new Blizzard(this)).set(r.blizzard, !this.quietSay);
    else { this.blizzard?.fade(); this.blizzard = undefined; }   // (testmenu: hetzelfde gevecht opnieuw)
    (this.wheelSnow ??= new WheelSnow(this)).update(this.foe, { ice: last, stuck, idle: this.foe.anims.currentAnim?.key === e.anim('idle'), show: this.foe.visible && this.foe.alpha > 0.9, dt });
    // (alleen bijwerken als jij aan de beurt bent, midden in een beurt springt je teller nog heen en weer. Wel meteen bij een wissel, een KO of zijn laatste schild)
    const other = p.fainted || this.coldFor !== p;
    this.coldFor = p;
    if (this.menu !== 'busy' || other) this.coldWord = stuck || p.fainted || !this.getsCold(p) ? ['', ''] : p.cold <= 1 ? ['KO THIS TURN!', '#ff6a5a'] : p.cold <= 1 + CHILL.hit ? ['NEXT HIT = KO!', '#ff9a3a'] : [`HIT: FROSTBITE -${CHILL.hit}`, '#9ad8ff'];
    const [word, col] = this.coldWord;
    if (word !== (this.coldTag?.name ?? '')) {
      this.coldTag?.destroy();
      this.coldTag = undefined;
      if (word) {
        // (op de voorrand van zijn platform, net boven het passive-tabje)
        const y = this.foeHome.y - 1, tag = this.coldTag = wordTag(this, word, col).setPosition(this.foeHome.x, y).setDepth(21).setScale(0.6).setName(word);
        this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    // (pas als hij op zijn plek staat, en niet tijdens een team-move film)
    this.coldTag?.setVisible(!this.quietSay && this.foe.visible && Math.abs(this.foe.x - this.foeHome.x) < 40);
  }
  // ---- Aero Egg (Bombing Run)
  /** zijn staart: drie ballen en een schedel, los achter hem aan */
  private aeroTail?: AeroTail;
  /** waar hij nu te zien is: op zijn plek, buiten bereik, of neergestort op zijn platform (de regel zelf kan al een stap verder zijn, zie aeroStance) */
  private aeroAt: 'low' | 'high' | 'crash' = 'low';
  /** zijn gewone plek, boven zijn platform */
  private aeroLow = { x: ENEMY_POS.x, y: ENEMY_POS.y };
  /** bij hem: hoe lang het nog duurt tot hij opstijgt, of dat zijn bommen komen */
  private aeroTag?: Phaser.GameObjects.Container;
  /** zijn bommen vallen: wie er op de bank zit staat dan even mee in het veld (heroSlots). Dit is de plek van wie er echt vecht. */
  private bombing?: Slot;
  /** (zijn animaties rekenen vanaf zijn gewone plek, ook als hij nu ergens anders hangt) */
  private aeroCtx(): MachineCtx { return { ...this.machineCtx(() => {}, false), home: this.aeroLow }; }
  /** Hangt hij buiten bereik, dan weet je hele team dat: een move die er niet bij kan is dan in het Fight-menu niet te kiezen (Fighter.tooLow). */
  private syncSky() { const up = isHigh(this.enemy) && !this.enemy.fainted && !this.goggled(); for (const f of this.party) f.skyFoe = up; }
  /** (Riders Goggles: je eerste aanval in een gevecht mist nooit, dus die komt overal bij) */
  private goggled() { return this.hasRelic('ridersGoggles') && this.rv.goggles; }
  /**
   * Zet hem waar hij volgens zijn regel hoort: omhoog, neergestort op zijn platform, of weer op zijn plek. Na elke rake klap en na elke beurt.
   * (niet midden in een reeks klappen of in een team-move film: dan komt het daarna)
   */
  private async aeroStance() {
    const e = this.enemy, r = e?.rule, m = this.machine, tail = this.aeroTail;
    if (r?.id !== 'bombingRun' || !m || !tail) return;
    this.syncSky();
    const at = r.phase === 'high' || r.phase === 'crash' ? r.phase : 'low', was = this.aeroAt;
    if (at === was || e.fainted || this.quietSay || this.combo) return;
    const c = this.aeroCtx(), to = at === 'high' ? AERO_SKY : at === 'crash' ? aeroWreck(this.aeroLow, m) : this.aeroLow;
    let line: Promise<void> | undefined;
    this.stopHover(this.foe);
    // (alles wat vanaf nu bij hem verschijnt hoort bij zijn nieuwe plek)
    this.aeroAt = at;
    this.foeHome = { ...to };
    this.setActionSpeed(this.foe);
    if (at === 'high') { audio.voice('eggmanlaugh'); line = this.say(`The ${e.name} climbs out of reach!`, 400); await aeroClimb(c, m, to); }
    else if (at === 'crash') { this.time.delayedCall(620, () => this.callout(this.foe, 'KNOCKED DOWN!', CALLOUT.crit)); await aeroCrash(c, m, tail, to); }
    else if (was === 'crash') await aeroRestart(c, m, tail, to);
    else { line = this.say(`The ${e.name} comes back down without dropping its bombs!`, 400); await aeroLand(c, m, to); }
    this.setActionSpeed(null);
    this.foe.play(e.anim('idle'));
    this.startHover();
    await line;
  }
  /**
   * Bombing Run: hij vliegt over je hele team en laat boven ieder een bom vallen. Wie er op de bank zit springt er even bij. Elke bom is een gewone aanval
   * (type, DEF, Guard, ontwijken en schilden tellen). Ze vallen vlak na elkaar, dus wat er na een klap nog komt wacht tot hij weer thuis is.
   */
  private async bombTeam(att: Fighter, move: MoveDef) {
    const r = att.rule!, m = this.machine!;
    // (net neergehaald: deze beurt krijgt hij hem alleen weer aan de praat, zie aeroStance)
    if (r.phase !== 'high') {
      this.log.lost(att);
      audio.voice('eggmanow');
      await this.say(`Dr. Eggman: "My ${att.name}! You'll pay for that!"`, 450);
      return;
    }
    const { me, front, behind, come } = this.teamIn();
    audio.voice('eggmanlaugh');
    const line = this.say('Dr. Eggman: "Bombs away!"', 300);
    await come;
    await line;
    bombsAway(r);
    this.syncSky();
    this.stopHover(this.foe);
    this.aeroAt = 'low';
    this.foeHome = { ...this.aeroLow };
    this.veilFoeBox(true);
    // (van rechts naar links: zo vliegt hij over ze heen; op een lege plek valt er ook een)
    const row = [front, me, behind], run = bombRun(this.aeroCtx(), m, row.map((sl, i) => ({ x: me.home.x + 50 - i * 50, floor: sl?.home.y ?? me.home.y - 7 })));
    void run.home.then(() => this.veilFoeBox(false));
    await this.hitTeam(att, move, me, row, (i, how) => { if (how?.missed && !how.dodged) run.wide(i, i < 1 ? 26 : -26); return run.down[i]; }, run.home);
  }
  /** Een aanval op je hele team: wie er op de bank zit springt er even bij, achter en voor wie er vecht. `come` = ze staan er. */
  private teamIn() {
    const me: Slot = this.bombing = { f: this.player, spr: this.hero, box: this.pBox, home: { ...this.heroHome } };
    const guests = this.party.filter(f => f !== me.f && !f.fainted).map((f, i) => this.standIn(f, me.home.x + (i ? 50 : -50), me.home.y - 7)), [behind, front] = guests as Array<Slot | undefined>;
    this.heroSlots = [front, me, behind].filter(sl => !!sl);
    const come = Promise.all(guests.map(async (sl, i) => { await this.wait(i * 110); await this.hopIn(sl.spr, sl.f, sl.home); sl.box.root.setVisible(true); }));
    return { me, front, behind, come };
  }
  /**
   * Ze worden één voor één geraakt, in de volgorde van `row` (undefined = een lege plek): `land(i)` is klaar als het bij plek i zover is (`how` = mist het hem?).
   * Wat er na een klap nog komt wacht tot de hele aanval klaar is (`done`). Daarna gaat je bank weer weg.
   */
  private async hitTeam(att: Fighter, move: MoveDef, me: Slot, row: Array<Slot | undefined>, land: (i: number, how?: { missed: boolean; dodged: boolean }) => Promise<void>, done: Promise<unknown>) {
    const guests = this.heroSlots.filter(sl => sl !== me), falls: Promise<void>[] = [];
    const next = async (i: number): Promise<void> => {
      const sl = row[i];
      if (i >= row.length) { await done; return; }
      if (!sl) { await land(i); await next(i + 1); return; }
      this.focus(sl);
      await this.doAttack(att, sl.f, move, undefined, 'multi', async (strike, how) => {
        await land(i, how);
        this.calloutRank = 0;
        strike();
        // (wie geraakt is hoeft niet te wachten tot de aanval klaar is)
        this.time.delayedCall(650, () => { if (!sl.f.fainted && sl.spr.anims?.currentAnim?.key === sl.f.anim('hurt')) sl.spr.play(sl.f.anim('idle')); });
        // (en wie neergaat valt meteen)
        if (sl.f.fainted) { sl.box.root.setVisible(sl === me); falls.push(this.wait(260).then(() => this.goDown(sl.f, sl.spr))); }
        const back = this.log.aside();
        await next(i + 1);
        back();
        this.focus(sl);
      });
    };
    await next(0);
    this.focus(me);
    // wie er op de bank zat en neerging verdwijnt, de rest springt weer weg
    await Promise.all(falls);
    const down = guests.filter(sl => sl.f.fainted);
    for (const sl of down) { sl.f.runDowns++; this.defeatedBy = this.who(att); }
    if (down.length) { await this.say(`${down.map(sl => sl.f.name).join(' and ')} ${down.length > 1 ? 'are' : 'is'} down!`, 500); await this.tip('ko'); }
    await Promise.all(guests.map(sl => { sl.box.root.setVisible(false); return sl.f.fainted ? this.tween({ targets: sl.spr, alpha: 0, duration: 300 }) : this.hopOut(sl.spr, sl.f); }));
    for (const sl of guests) { sl.spr.destroy(); sl.box.root.destroy(); }
    this.heroSlots = [];
    this.bombing = undefined;
    this.refreshPartyHeads();
  }
  // ---- Egg Bomber Tank (Return Fire)
  /** zijn kanon, los aan de tank, met de bom erin die deze beurt komt */
  private tankGun?: TankGun;
  /** onder hem: welke bom dat is */
  private tankTag?: Phaser.GameObjects.Container;
  /** voor welke ronde hij al geladen heeft */
  private tankKey = '';
  /** bedankte Eggman al voor de munitie, en ging er al een bom in zijn eigen kanon af? (één keer per gevecht) */
  private ammoSaid = false;
  private blownSaid = false;
  /** Zit er nu een grote of reusachtige bom in zijn kanon? (niet meer zodra hij ermee gaat mikken, of als die in zijn kanon afgaat) */
  private bigShell(f: Fighter) { const g = this.tankGun; return f.rule?.id === 'returnFire' && !!g?.shell && g.shell !== 'small' && g.aim === undefined && !g.glow; }
  /** Aan het begin van elke ronde, vóór je kiest, laadt hij een nieuwe bom: hoe harder je hem de vorige beurt raakte, hoe groter. */
  private async tankRound() {
    const e = this.enemy, r = e?.rule, m = this.machine, gun = this.tankGun, key = `${this.wave}:${this.roundNo}`;
    if (r?.id !== 'returnFire' || !m || !gun || e.fainted || this.tankKey === key) return;
    this.tankKey = key;
    reload(r, e.maxHp / e.segments, onLastShield(e));
    const size = loadedBomb(r)!, slow = size !== 'small' || gun.burst;
    this.foe.play(e.anim('idle'));
    const load = tankLoad(this.machineCtx(() => {}, false), m, gun, size, now => { if (now === size && size !== 'small') this.callout(this.foe, `${size.toUpperCase()} BOMB!`, size === 'huge' ? '#ff6a5a' : '#ffb03a'); });
    // (op een kleine hoef je niet te wachten: die schuift erin terwijl jij kiest)
    if (!slow) return;
    if (size !== 'small') { audio.voice('eggmanlaugh'); this.foe.play(e.anim('laugh')); }
    await load;
    if (size !== 'small' && !this.ammoSaid) { this.ammoSaid = true; await this.say(`Dr. Eggman: "Thanks for the ammo, ${this.eggmanCalls()}!"`, 700); }
    else await this.wait(200);
    this.foe.play(e.anim('idle'));
  }
  /** Hij kan deze beurt niks doen (verdoofd, geschrokken, de tijd staat stil), dus zijn bom gaat in zijn eigen kanon af. Dat kan een schild kosten, of hem KO slaan. */
  private async cannonBlows(e: Fighter) {
    const r = e.rule!, m = this.machine, gun = this.tankGun, size = loadedBomb(r);
    if (!size || !m || !gun) return;
    const cap = shieldCap(e, backfire(r, e.maxHp / e.segments)), before = e.hp;
    this.log.close();
    this.log.move(e, e, MOVES[ruleMove(r)].name, false, 'BACKFIRE!');
    await tankBackfire(this.machineCtx(() => {}, false), m, gun, () => {
      r.blown = true;
      e.hp = Math.max(0, e.hp - cap.damage);
      this.foe.play(e.anim('idle'));
      this.log.hit(e, before - e.hp, { broken: cap.broken });
      this.callout(this.foe, 'BACKFIRE!', CALLOUT.crit);
      this.popNumber(this.foe.x, this.foe.y - this.bodyHeight(this.foe) - 4, `-${before - e.hp}`, '#ffffff');
      if (cap.broken) {
        this.shieldBreakFx(this.eBox, e, cap.broken);
        audio.sfx('monitorbreak', { volume: 0.7 });
        this.time.delayedCall(700, () => this.callout(this.foe, 'SHIELD BREAK!', CALLOUT.shield));
      }
      void this.setBox(this.eBox, e, true);
    });
    this.log.close();
    if (e.fainted) return;
    audio.voice('eggmanow');
    if (!this.blownSaid) { this.blownSaid = true; await this.say(`Dr. Eggman: "That one was for you, not for me!"`, 500); }
    else await this.wait(cap.broken ? 700 : 350);
    if (cap.broken) await this.shieldBroke(e, cap.broken);
  }
  /** Huge Bomb: de bom gaat recht de lucht in, en valt op je hele team. */
  private async hugeBomb(att: Fighter, move: MoveDef) {
    const { me, front, behind, come } = this.teamIn();
    audio.voice('eggmanlaugh');
    const line = this.say('Dr. Eggman: "This one is big enough for all of you!"', 300);
    this.veilFoeBox(true);
    const shot = tankMortar(this.machineCtx(() => {}, false), this.machine!, this.tankGun!, me.home.x, me.home.y);
    void shot.done.then(() => this.veilFoeBox(false));
    await this.hitTeam(att, move, me, [me, front, behind], (i, how) => {
      const sl = [me, front, behind][i];
      // (mist hij iemand gewoon, dan springt die over de klap heen)
      const land = i ? this.wait(90) : shot.down;
      if (how?.missed && !how.dodged && sl) void land.then(() => this.tween({ targets: sl.spr, y: sl.home.y - 46, duration: 190, yoyo: true, ease: 'Quad.easeOut' }));
      return land;
    }, Promise.all([shot.done, come, line]));
    this.foe.play(att.anim('idle'));
  }
  /**
   * Voor het Fight-menu: zo staat hij erbij na deze move, met de zachtste en met de hardste klap (een crit telt pas mee als die waarschijnlijk is).
   * Een reeks klappen telt op (en met `storm` ook het puin van Silver, aan het eind van de beurt), en elk schild houdt een klap tegen, net als in het echt.
   */
  private afterMove(e: Fighter, m: MoveDef, storm = false): [Fighter, Fighter] {
    const p = this.player, bonus = this.buffs.critTurns > 0 ? HAMMER_CRIT : 0, crit = m.alwaysCrit ? 1 : critChance(p) + bonus;
    let mult = this.relicMult(p, e, m) * (this.buffs.blessTurns > 0 ? 1 + BLESS_BONUS : 1) * (this.teamBless > 0 ? 1 + this.teamBlessBonus : 1) * (e.markedBy ? 1 + MARK_BONUS : 1);
    if (this.hasRelic('hammerGloves') && m.multiHit) mult *= 1.1;
    const dice = (...n: number[]) => () => n.shift() ?? 0.5;
    const after = (roll: number, hits: number, crits: boolean) => {
      const f = { segments: e.segments, maxHp: e.maxHp, hp: e.hp, shieldsBroken: e.shieldsBroken } as Fighter;
      const lose = (n: number) => { f.hp = Math.max(0, f.hp - shieldCap(f, n).damage); };
      for (let i = 0; i < hits; i++) lose(calcHit(p, e, { ...m, sure: true }, dice(crits ? 0 : 0.99999, roll), bonus, mult).damage);
      if (storm && e.storm > 0 && e.stormBy) lose(calcHit(e.stormBy, e, { ...MOVES.stormHit, power: e.stormPower }, () => 0.5, 0, this.relicDmgBonus(e.stormBy)).damage);
      return f;
    };
    const [few, many] = m.multiHit ? (m.chain ? [1, 4] : m.hits ? [m.hits, m.hits] : [2, 5]) : [1, 1];
    return [after(0, few, crit >= 1), after(0.99999, many, crit >= 0.5)];
  }
  /** Fight-menu: hoe groot wordt de bom die hij na deze move laadt? */
  private bombHint(e: Fighter, m: MoveDef): [string, string] | undefined {
    if (!isAttack(m) || m.windup) return undefined;
    const r = e.rule!, [low, high] = this.afterMove(e, m, true).map(f => (f.hp > 0 ? bombSize((r.load ?? 0) + e.hp - f.hp, e.maxHp / e.segments, onLastShield(f)) : undefined));
    // (gaat hij hier zeker KO van, dan laadt hij niks meer)
    if (!low) return undefined;
    const col = (s: string) => (s === 'huge' ? RICH.bad : s === 'big' ? '#ffb03a' : '#9ad8ff'), top = high ?? low;
    // (LOADS: het tagje onder hem noemt de bom van nu, dit is die van de volgende beurt)
    return low === top ? [`LOADS ${low.toUpperCase()}`, col(low)] : low === 'small' && top === 'huge' ? ['LOADS ANY', col(top)] : [`${low.toUpperCase()} OR ${top.toUpperCase()}`, col(top)];
  }
  /** Elk frame: zijn kanon (in een team-move film achter zijn stand-in aan), rook als er iets kapot is, en het tagje onder hem. */
  private tankFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'returnFire' && this.machine?.key === 'bomber';
    if (!on) { this.tankGun?.destroy(); this.tankGun = undefined; this.tankTag?.destroy(); this.tankTag = undefined; return; }
    const foe = this.foe, body = foe.visible ? foe : foe.getData('standIn') as Phaser.GameObjects.Sprite | undefined;
    // (alleen bij de frames waar zijn kanon niet al aan vastzit)
    const show = !!body?.active && body.visible && /body|hole/.test(body.frame.name), gun = this.tankGun ??= new TankGun(this);
    gun.update(show ? body : foe, { show, dt });
    // (rook uit zijn opengebarsten kanon, en bij zijn laatste schild uit het gat in zijn koepel)
    const every = gun.burst ? 130 : onLastShield(e) ? 340 : 0;
    if (every && !e.fainted && show && Math.floor(this.statusClock / every) !== Math.floor((this.statusClock - dt) / every)) tankSmoke(this, gun, body, !gun.burst);
    const size = gun.shell, busy = this.menu === 'busy';
    const [word, col] = e.fainted || !size ? ['', ''] : busy ? [this.tankTag?.name ?? '', ''] : this.outCold(e) ? ['BACKFIRES!', RICH.good] : size === 'small' ? ['SMALL BOMB', '#9ad8ff'] : size === 'big' ? ['BIG BOMB!', '#ff9a3a'] : ['HUGE BOMB!', '#ff6a5a'];
    if (word !== (this.tankTag?.name ?? '')) {
      this.tankTag?.destroy();
      this.tankTag = undefined;
      if (word) {
        // (op de voorrand van zijn platform, net boven het passive-tabje)
        const y = this.foeHome.y - 1, tag = this.tankTag = wordTag(this, word, col).setPosition(this.foeHome.x, y).setDepth(21).setScale(0.6).setName(word);
        this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    // (pas als hij op zijn plek staat, en niet tijdens een team-move film)
    this.tankTag?.setVisible(!this.quietSay && !this.bombing && foe.visible && Math.abs(foe.x - this.foeHome.x) < 40);
  }
  // ---- Egg Saucer (The Big Hand)
  /** zijn arm met de reuzenhand, en zijn kanon: los aan de schotel */
  private saucerArm?: SaucerArm;
  /** wie er in de vuist zit, met zijn sprite daar */
  private gripped: Gripped[] = [];
  /** onder de vuist: hoeveel schilden er al stuk zijn, en hoe lang je nog hebt. Op zijn platform: wat de hand deze beurt doet */
  private gripTags: Array<Phaser.GameObjects.Container | undefined> = [];
  /** wat Eggman dit gevecht al zei (elke zin één keer) */
  private gripSaid = new Set<string>();
  /** hij gaat nu ontploffen: de tagjes en het "!" hebben hun werk gedaan */
  private blasting = false;
  /** wie van je bank hij pakt */
  private preyRng = () => this.wr();
  private names(fs: Fighter[]) { return fs.map(f => f.name).join(' and '); }
  /** Een nieuw gevecht (of een andere vijand): de arm, wie erin hing en de tagjes weg. */
  private clearGrip() {
    this.saucerArm?.destroy();
    this.saucerArm = undefined;
    for (const g of this.gripped.splice(0)) g.spr.destroy();
    for (const t of this.gripTags.splice(0)) t?.destroy();
    this.gripSaid.clear();
    this.blasting = false;
  }
  /**
   * Zijn hand: hij grijpt iemand van je bank (bij zijn laatste schild je hele bank, en dan gaat zijn zelfvernietiging aan), of de tijd is om en hij knijpt
   * dicht: wie erin zit is dan KO.
   */
  private async bigHand(att: Fighter, move: MoveDef) {
    const r = att.rule!, m = this.machine, arm = this.saucerArm;
    if (!m || !arm) return;
    const c = this.machineCtx(() => {}, false), all = move.rule === 'sweep';
    this.setActionSpeed(this.foe);
    if (move.rule === 'crush') await this.crush(att, move, c, m, arm);
    else {
      const bench = this.freeMates(), prey = all ? bench : bench.length ? [bench[Math.floor(this.preyRng() * bench.length)]] : [];
      const take = prey.map(f => ({ f, spr: this.add.sprite(-40, this.heroHome.y, f.def.atlas).setOrigin(0.5, 1).setScale(f.def.scale).setFlipX(true).setVisible(false).play(f.anim('hurt')) }));
      this.log.move(att, prey[0] ?? this.player, move.name, false);
      audio.voice(all ? 'eggmanpay' : Math.random() < 0.5 ? 'eggmantake' : 'eggmanhows');
      const line = this.say(!all ? `${this.who(att)} used ${move.name}!` : prey.length > 1 ? 'Dr. Eggman: "Fine! Then I\'ll take ALL of you!"' : 'Dr. Eggman: "That\'s it! No more games!"', 200);
      if (prey.length) this.veilFoeBox(true);
      await armGrab(c, m, arm, take.map(t => t.spr), () => {
        handGrab(r, prey, all);
        this.gripped.push(...take);
        for (const f of prey) this.log.word(f, 'GRABBED', '#ff8a4a');
        this.refreshPartyHeads();
      }, all);
      this.veilFoeBox(false);
      if (prey.length) this.gripWord(take[0].spr, 'GRABBED!');
      this.foe.play(att.anim('idle'));
      await line;
      if (all) {
        this.callout(this.foe, 'SELF-DESTRUCT!', CALLOUT.foeCrit);
        await saucerAlarm(c, m, arm);
        await this.say(`The {b}self-destruct{/} is on! You have {n}one turn{/} to beat it!`, 700);
      } else if (prey.length) {
        audio.voice('eggmanlaugh');
        if (this.once('grab')) await this.say(`Dr. Eggman: "I'll just borrow your friend for a while!"`, 500);
        await this.say(`Break {n}${HAND.shields}{/} shields in {n}${HAND.turns}{/} turns, or {b}${prey[0].name}{/} is {b}KO'd{/}!`, 500);
      }
    }
    this.setActionSpeed(null);
    this.foe.play(att.anim('idle'));
  }
  /** Een groot woord onder de vuist: erboven steekt het hoofd uit van wie erin zit. */
  private gripWord(spr: Phaser.GameObjects.Sprite, word: string, col = CALLOUT.foeCrit as string) { this.callout(spr, word, col, 0, false, { x: this.foeHome.x - 104, y: this.foeHome.y - 4 }); }
  /** Zei Eggman dit nog niet, dan zegt hij het nu. */
  private once(what: string) { const fresh = !this.gripSaid.has(what); this.gripSaid.add(what); return fresh; }
  private async crush(att: Fighter, move: MoveDef, c: MachineCtx, m: MachineDef, arm: SaucerArm) {
    const who = this.gripped.splice(0), falls: Promise<void>[] = [], name = this.names(who.map(g => g.f));
    this.log.move(att, this.player, move.name, false);
    audio.voice('eggmanlaugh');
    if (who.length) this.gripWord(who[0].spr, "TIME'S UP!");
    const line = this.say(`Dr. Eggman: "Time's up! Say goodbye to ${name}!"`, 200);
    await armSqueeze(c, m, arm, () => {
      for (const { f } of who) { f.hp = 0; f.runDowns++; this.log.gone(f); }
      handCrush(att.rule!, this.party);
      this.defeatedBy = this.who(att);
      this.refreshPartyHeads();
    }, spr => { const g = who.find(x => x.spr === spr); if (g) falls.push(this.goDown(g.f, spr)); });
    this.foe.play(att.anim('idle'));
    await line;
    await Promise.all(falls);
    await this.say(`${name} is down!`, 500);
    await this.tip('ko');
    await Promise.all(who.map(g => this.tween({ targets: g.spr, alpha: 0, duration: 300 })));
    for (const g of who) g.spr.destroy();
  }
  /** Na elke klap en elke beurt: ging de hand volgens zijn regel open, dan valt eruit wie erin zat (niet midden in een reeks klappen of een team-move film: dan komt het daarna). */
  private async handStance() {
    const r = this.enemy?.rule;
    if (r?.id !== 'bigHand' || !this.gripped.length || holding(r) || this.quietSay || this.combo) return;
    await this.letGo();
  }
  /** De hand laat los wie erin zit: ze vallen op hun voeten naast je fighter, en springen terug naar de bank. */
  private async letGo(line?: string) {
    const arm = this.saucerArm, c = this.machineCtx(() => {}, false);
    if (!arm || !this.gripped.length) return;
    // (net terug uit een team-move film hangt de hand nog bij de machine: eerst zwaait hij terug)
    const home = arm.spot('hold'), now = arm.now();
    if (Math.hypot(home.x - now.x, home.y - now.y) > 24) await this.wait(520);
    const who = this.gripped.splice(0);
    audio.voice('eggmanow');
    this.gripWord(who[0].spr, 'FREE!', '#7cf07c');
    for (const { f } of who) this.log.word(f, 'FREE', RICH.good);
    const said = this.say(line ?? `The hand lets go of {g}${this.names(who.map(g => g.f))}{/}!`, 350);
    await armFree(c, arm, spr => { const g = who.find(x => x.spr === spr); if (g) { spr.play(g.f.anim('idle')); this.sparkles(spr); } });
    this.refreshPartyHeads();
    await said;
    if (!this.enemy.fainted && !this.player.fainted && this.once('free')) await this.say('Dr. Eggman: "Hey! I wasn\'t done with that one!"', 450);
    await this.backToBench(who);
  }
  private async backToBench(who: Gripped[]) {
    await Promise.all(who.map(g => this.hopOut(g.spr, g.f)));
    for (const g of who) g.spr.destroy();
  }
  /** Hij blies zichzelf op, dus het gevecht is voorbij. Staat je fighter nog, dan is wie in de vuist zat weer vrij; zo niet, dan gaan ze met hem mee. */
  private async afterBlast(att: Fighter, tgt: Fighter) {
    const who = this.gripped.splice(0);
    att.rule!.blown = true;
    att.hp = 0;
    void this.setBox(this.eBox, att, true);
    handOpens(att.rule!, this.party);
    if (tgt.fainted) {
      for (const g of who) { g.f.hp = 0; g.f.runDowns++; this.log.gone(g.f); }
      this.refreshPartyHeads();
      await Promise.all(who.map(g => this.goDown(g.f, g.spr)));
      return;
    }
    this.refreshPartyHeads();
    for (const g of who) { g.spr.play(g.f.anim('idle')); this.log.word(g.f, 'FREE', RICH.good); }
    await this.say(`${tgt.name} {g}survived{/} the blast!`, 500);
    await this.backToBench(who);
  }
  /** Zijn zelfvernietiging nam je laatste fighter mee: dan is het gevecht verloren, ook al is hij zelf ook op. */
  private blownUp() { return this.enemy.rule?.id === 'bigHand' && !!this.enemy.rule.blown && this.party.every(f => f.fainted); }
  /** Hij vangt altijd wind, ook als je team er zelf geen last van heeft (Shadow, Sunglasses): dan waait zijn hand open. */
  private windCatcher() { return this.enemy?.rule?.id === 'bigHand' && !this.enemy.fainted; }
  /** De windstoot blaast de hand open. Kan je fighter ook wegwaaien, dan valt een van wie erin zat op zijn plek; de rest gaat terug naar de bank. */
  private async gustFrees(arm: SaucerArm, fighter: Fighter) {
    const who = this.gripped.splice(0), c = this.machineCtx(() => {}, false), blows = !fighter.fainted && this.zoneOn(fighter) && !chaosControlled(fighter);
    const next = blows ? Phaser.Utils.Array.GetRandom(who) as Gripped : undefined, rest = who.filter(g => g !== next), names = this.names(who.map(g => g.f));
    handOpens(this.enemy.rule!, this.party);
    for (const { f } of who) this.log.word(f, 'FREE', RICH.good);
    const line = this.say(`The wind blows the hand open! {g}${names}{/} ${who.length > 1 ? 'are' : 'is'} free!`, 300), open = armGust(c, arm);
    void open.then(() => this.gripWord(who[0].spr, 'FREE!', '#7cf07c'));
    const land = async (g: Gripped, i: number) => { await open; await armLand(c, g.spr, i); g.spr.play(g.f.anim('idle')); };
    const falls = Promise.all(rest.map((g, i) => land(g, i)));
    this.refreshPartyHeads();
    if (next) {
      const down = land(next, -1);
      await this.switchTo(next.f, true, true, async () => { await down; next.spr.destroy(); });
    } else if (!fighter.fainted) { this.popWord(fighter, 'STANDS FIRM', '#e8eef8'); }
    await falls;
    await line;
    await this.backToBench(rest);
    this.refreshPartyHeads();
  }
  /** Fight-menu: hoeveel schilden breekt deze move, en laat de hand dan los? In zijn laatste beurt: is hij er dan geweest? */
  private gripHint(e: Fighter, m: MoveDef): [string, string] | undefined {
    const r = e.rule!, left = crushIn(r, onLastShield(e));
    if ((left === undefined && !r.armed) || !isAttack(m) || m.windup) return undefined;
    const [low, high] = this.afterMove(e, m);
    if (r.armed) return low.hp <= 0 ? ['BEATS IT', RICH.good] : high.hp <= 0 ? ['MAY BEAT IT', RICH.num] : undefined;
    if (low.hp <= 0) return undefined;
    const got = r.got ?? 0, need = HAND.shields, [few, many] = [low, high].map(f => got + (f.hp <= 0 ? need : f.shieldsBroken - e.shieldsBroken));
    if (few >= need) return ['IT LETS GO', RICH.good];
    if (many >= need) return [few > got ? `${few}/${need} OR FREE` : 'MAYBE FREE', RICH.num];
    if (many > got) return [`${few === many ? 'SHIELDS' : 'MAYBE'} ${many}/${need}`, '#9ad8ff'];
    return ['NO SHIELD', left === 1 ? RICH.bad : '#a8b4d8'];
  }
  /** Elk frame: zijn arm en zijn kanon (in een team-move film achter zijn stand-in aan), rook uit het gat van zijn kanon, en de tagjes. */
  private saucerFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'bigHand' && this.machine?.key === 'saucer';
    if (!on) { if (this.saucerArm) this.clearGrip(); return; }
    const foe = this.foe, body = foe.visible ? foe : foe.getData('standIn') as Phaser.GameObjects.Sprite | undefined, last = onLastShield(e), full = this.gripped.length > 0, out = this.outCold(e);
    const show = !!body?.active && body.visible && /body/.test(body.frame.name), arm = this.saucerArm ??= new SaucerArm(this);
    arm.mood = full ? 'hold' : e.fainted || out || r.armed || r.phase === 'limp' ? 'limp' : r.prey === 0 ? 'punch' : 'reach';
    arm.update(show ? body : foe, { show, film: this.quietSay, dt });
    if (arm.gunOff && !e.fainted && show && Math.floor(this.statusClock / 300) !== Math.floor((this.statusClock - dt) / 300)) saucerSmoke(this, body);
    // onder de vuist: de schilden en de tijd die je nog hebt. Op zijn platform: wat hij deze beurt doet (een nieuwe pas als jij weer mag kiezen)
    const left = full && !e.fainted ? crushIn(r, last) : undefined, plan: [string, string] = e.fainted || out || this.blasting ? ['', ''] : r.armed ? ['EXPLODES THIS TURN!', '#ff6a5a'] : last ? [r.prey ? 'GRABS ALL THIS TURN!' : 'LAST TRICK THIS TURN!', '#ff6a5a'] : r.phase === 'reach' && !full ? [r.prey ? 'GRABS THIS TURN' : 'PUNCHES THIS TURN', '#ff9a3a'] : ['', ''];
    const x = this.foeHome.x - 108, y = this.foeHome.y - 8;
    this.gripTag(0, left === undefined ? '' : `SHIELDS ${r.got ?? 0}/${HAND.shields}`, '#4a9ae8', x, y);
    // (verdoofd telt hij niet af, dus dan gaat er deze beurt niemand KO)
    this.gripTag(1, left === undefined ? '' : left > 1 ? `${left} TURNS` : out ? '1 TURN' : 'KO THIS TURN!', left === 1 && !out ? '#ff6a5a' : '#ffb03a', x, y + 15);
    this.gripTag(2, this.menu === 'busy' && plan[0] !== (this.gripTags[2]?.name ?? '') ? '' : plan[0], plan[1], this.foeHome.x, ENEMY_POS.y + BOSS_PLATFORM.dy + 1);
    // (ze blijven staan als een aanval hem even van zijn plek slaat: anders knipperen ze)
    for (const t of this.gripTags) t?.setVisible(!this.quietSay && foe.visible);
  }
  /** Een van die tagjes: verschijnt met een veertje, en blijft staan zolang het woord hetzelfde is. */
  private gripTag(i: number, word: string, col: string, x: number, y: number) {
    const old = this.gripTags[i];
    if (word === (old?.name ?? '')) return;
    old?.destroy();
    this.gripTags[i] = undefined;
    if (!word) return;
    const tag = this.gripTags[i] = wordTag(this, word, col).setPosition(x, y).setDepth(21).setScale(0.6).setName(word);
    this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
    // (de twee onder de vuist zweven samen)
    if (i === 2) this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  /** De lucht onder de Aero Egg, als (onzichtbaar) doelwit voor een move die niet bij hem kan. */
  private underFoe(move: MoveDef) {
    const f = this.foe;
    // (Bounce Attack stuitert hoog op, dus die mikt lager)
    return this.add.sprite(f.x, f.y + (move.id === 'bounceAttack' ? 104 : 52), f.texture.key, f.frame.name).setScale(f.scaleX, f.scaleY).setDepth(f.depth).setVisible(false);
  }
  /** Een teamgenoot van de bank die even mee het veld in springt: zijn sprite (nog buiten beeld), met alleen een HP-balkje boven zijn hoofd. */
  private standIn(f: Fighter, x: number, y: number): Slot {
    const spr = this.add.sprite(-40, y, f.def.atlas).setOrigin(0.5, 1).setScale(f.def.scale).setFlipX(true).setDepth(this.hero.depth - 0.1).play(f.anim('idle'));
    const w = 32, root = this.add.container(x - w / 2, y - 74).setDepth(18).setVisible(false), none = () => this.add.text(0, 0, '').setVisible(false);
    const bar = this.add.rectangle(0, 0, w, 3, 0x4ade5a).setOrigin(0), trail = this.add.rectangle(0, 0, w, 3, HP_TRAIL_HURT).setOrigin(0);
    const box: InfoBox = { root, name: none(), level: none(), typeIcon: this.add.image(0, 0, 'px').setVisible(false), bar, trail, barW: w, baseX: root.x, shownHp: f.hp };
    root.add([this.add.graphics().fillStyle(HUD.outline).fillRect(-1, -1, w + 2, 5), trail, bar, box.name, box.level, box.typeIcon]);
    void this.setBox(box, f, false);
    return { f, spr, box, home: { x, y } };
  }
  /** Elk frame: zijn staart (in een team-move film achter zijn stand-in aan), rook zolang hij neergestort ligt, en het tagje bij hem. */
  private aeroFrame(dt: number) {
    const e = this.enemy, r = e?.rule, on = r?.id === 'bombingRun' && this.machine?.key === 'aero';
    if (!on) { this.aeroTail?.destroy(); this.aeroTail = undefined; this.aeroTag?.destroy(); this.aeroTag = undefined; return; }
    const foe = this.foe, body = foe.visible ? foe : foe.getData('standIn') as Phaser.GameObjects.Sprite | undefined;
    // (alleen achter de frames waar zijn staart niet al aan vastzit)
    const show = !!body?.active && body.visible && /body|bay/.test(body.frame.name);
    (this.aeroTail ??= new AeroTail(this)).update(show ? body : foe, { show, dt });
    if (this.aeroAt === 'crash' && !e.fainted && show && Math.floor(this.statusClock / 150) !== Math.floor((this.statusClock - dt) / 150)) aeroSmoke(this, body);
    // het tagje: op de voorrand van zijn platform, of onder hem als hij boven hangt (en dan alleen zolang jij kiest: tijdens een beurt komen daar de woorden)
    const high = this.aeroAt === 'high', busy = this.menu === 'busy', n = climbIn(r, onLastShield(e));
    const [word, col] = e.fainted || (busy && high) ? ['', ''] : busy ? [this.aeroTag?.name ?? '', ''] : high ? ['BOMBS THIS TURN!', '#ff6a5a'] : this.aeroAt === 'crash' ? ['KNOCKED DOWN', RICH.good] : this.outCold(e) || n === undefined ? ['', '']
      : n ? [n > 1 ? `CLIMBS IN ${n} TURNS` : 'CLIMBS NEXT TURN', '#9ad8ff'] : ['CLIMBS THIS TURN', '#ff9a3a'];
    if (word !== (this.aeroTag?.name ?? '')) {
      this.aeroTag?.destroy();
      this.aeroTag = undefined;
      if (word) {
        const x = high ? this.foeHome.x - 22 : this.aeroLow.x, y = high ? this.foeHome.y + 4 : this.aeroLow.y - 1, tag = this.aeroTag = wordTag(this, word, col).setPosition(x, y).setDepth(21).setScale(0.6).setName(word);
        this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
        this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    // (pas als hij op zijn plek hangt, en niet tijdens een team-move film)
    this.aeroTag?.setVisible(!this.quietSay && !this.bombing && foe.visible && Math.abs(foe.x - this.foeHome.x) < 40);
  }
  /** Na de klap ligt de hamer op zijn voet en rookt de machine, tot Eggman hem gerepareerd heeft. */
  private ruleSmoke(dt: number) {
    const r = this.enemy?.rule;
    if (r?.id !== 'hammerDown' || r.phase !== 'heal' || this.enemy.fainted || !this.foe?.visible || Math.floor(this.statusClock / 170) === Math.floor((this.statusClock - dt) / 170)) return;
    const puff = this.add.circle(this.foe.x + Phaser.Math.Between(-32, 32), this.foe.y - Phaser.Math.Between(24, 56), Phaser.Math.Between(3, 6), Math.random() < 0.6 ? 0x3a3a46 : 0x7a7a88, 0.85)
      .setDepth(this.foe.depth + 0.1);
    this.tweens.add({ targets: puff, y: puff.y - Phaser.Math.Between(24, 40), x: puff.x + Phaser.Math.Between(-8, 8), scale: 1.8, alpha: 0, duration: 750, ease: 'Sine.easeOut', onComplete: () => puff.destroy() });
  }
  // ---- Egg Hammer Tank II (Knock Off the Hammer): de hamer is een eigen vijand voor de tank
  private hammerChain?: HammerChain;
  /** hoeveel beurten het nog duurt, bij de hamer die op de grond ligt */
  private hammerTag?: Phaser.GameObjects.Container;
  private hammerTank() {
    const tank = this.foeSlots.find(sl => sl.f.rule?.id === 'knockOff'), ham = this.foeSlots.find(sl => sl.f.def.part);
    return tank && ham ? { tank, ham } : undefined;
  }
  /** Elk frame: de ketting loopt mee met de tank en de hamer (in een team-move film met hun stand-ins). */
  private hammerFrame() {
    const ht = this.hammerTank();
    if (!ht) return;
    const seen = (s: Phaser.GameObjects.Sprite) => { const x = s.visible ? s : s.getData('standIn') as Phaser.GameObjects.Sprite | undefined; return x?.active && x.visible ? x : undefined; };
    const tank = seen(ht.tank.spr), mallet = seen(ht.ham.spr);
    const chain = this.hammerChain ??= new HammerChain(this, ht.tank.spr, ht.ham.spr);
    if (tank && mallet) { chain.tank = tank; chain.mallet = mallet; }
    chain.update(!!tank && !!mallet && !ht.tank.gone);
    this.hammerTag?.setVisible(!this.quietSay);
  }
  /** De ketting aan de echte sprites (niet aan een stand-in uit een film die net afgelopen is), voor een beweging van de hamer. */
  private hammerRig(ht: { tank: Slot; ham: Slot }) {
    const chain = this.hammerChain ??= new HammerChain(this, ht.tank.spr, ht.ham.spr);
    chain.tank = ht.tank.spr; chain.mallet = ht.ham.spr;
    return chain;
  }
  /** Eggman's beurt zolang de hamer er is: ATK +1 voor de hamer. */
  private async hammerPower() {
    const ht = this.hammerTank();
    if (!ht || ht.ham.gone || !this.machine) return;
    if (ht.ham.f.stages.atk >= ht.ham.f.stageMax('atk')) { await this.say('The hammer is at full power!', 400); return; }
    await this.say('Dr. Eggman powers up the hammer!', 150);
    await hammerCrank(this.machineCtx(() => {}, false), this.machine, this.hammerRig(ht));
    this.foe.play(this.enemy.anim('idle'));
    await this.changeStage(ht.ham.f, 'atk', KNOCK.atkUp);
    this.setBox(ht.ham.box, ht.ham.f, false);
  }
  /** De hamer ging er deze ronde af: Eggman is zijn beurt kwijt aan schrikken. */
  private async tankPanic() {
    audio.voice('eggmanow');
    void this.tween({ targets: this.foe, y: this.foe.y - 8, duration: 90, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
    await this.say('Dr. Eggman: "My hammer! Just wait until I fix it!"', 900);
  }
  /**
   * Na elke klap: is de hamer eraf, dan valt hij op de grond en staat de tank open. Is de tank zelf op, dan is het gewonnen (de
   * ontploffing komt in tankDefeat). true = dit is dat gevecht.
   */
  private async hammerTankDown(): Promise<boolean> {
    const ht = this.hammerTank();
    if (!ht) return false;
    const { tank, ham } = ht;
    if (tank.f.fainted) {
      if (!tank.gone && !this.player.fainted) this.player.runKos++;
      tank.gone = ham.gone = true;
      return true;
    }
    if (!ham.f.fainted || ham.gone) return true;
    ham.gone = true;
    this.stopHover(ham.spr);
    this.tweens.killTweensOf(ham.spr);
    hammerOff(tank.f.rule!, onLastShield(tank.f));
    await malletDown(this.machineCtx(() => {}, false), this.hammerRig(ht), ham.home.y + (ham.f.def.hover ?? 0));
    tank.spr.play(tank.f.anim('idle'));
    this.tweens.add({ targets: ham.box.root, alpha: 0.4, duration: 200 });
    this.updateCounterAuras();
    this.hammerCount();
    await this.say('The hammer is off! The tank takes full damage!', 500);
    return true;
  }
  /** Het tagje onder de hamer op de grond (boven hem komen de woorden van de tank): over hoeveel beurten hij terug is. */
  private hammerCount() {
    const ht = this.hammerTank(), r = ht?.tank.f.rule;
    this.hammerTag?.destroy();
    this.hammerTag = undefined;
    if (!ht || r?.phase !== 'down') return;
    const y = ht.ham.home.y + (ht.ham.f.def.hover ?? 0) + 15;
    const tag = this.hammerTag = wordTag(this, `BACK IN ${Math.max(1, r.turn)}`, '#ff9a3a').setPosition(ht.ham.home.x, y).setDepth(21);
    this.tweens.add({ targets: tag, scale: { from: 0.6, to: 1 }, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: tag, y: y - 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  /** Eggman is klaar: een nieuwe hamer, met volle HP en ATK +3, en de tank zit er weer achter. */
  private async hammerRebuild() {
    const ht = this.hammerTank();
    if (!ht || !this.machine) return;
    const { tank, ham } = ht;
    this.hammerTag?.destroy();
    this.hammerTag = undefined;
    ham.f = makeHammer(tank.f, tank.f.segments - MAIN_BOSS_SHIELDS);
    await malletBack(this.machineCtx(() => {}, false), this.machine, this.hammerRig(ht), ham.home);
    hammerBack(tank.f.rule!);
    ham.gone = false;
    this.startSlotHover(ham);
    tank.spr.play(tank.f.anim('idle'));
    this.tweens.add({ targets: ham.box.root, alpha: 1, duration: 200 });
    this.targetIdx = this.foeSlots.indexOf(ham);
    this.statArrows(ham.spr, true);
    this.popAbove(ham.spr, statTag(this, 'ATK', KNOCK.atk));
    void this.setBox(ham.box, ham.f, true);
    await this.say('Dr. Eggman rebuilt the hammer!', 500);
    await this.mimicStart([ham.f]);
  }
  /** De tank is op: de hamer valt mee neer, ontploffingen, en Eggman vlucht. */
  private async tankDefeat() {
    const ht = this.hammerTank();
    if (!ht || !this.machine) return;
    const { tank, ham } = ht;
    this.focus(undefined, tank);
    this.hammerTag?.destroy();
    this.hammerTag = undefined;
    this.stopHover(tank.spr); this.stopHover(ham.spr);
    this.tweens.killTweensOf(ham.spr);
    for (const sl of [tank, ham]) this.tween({ targets: sl.box.root, alpha: 0, duration: 300 });
    if (tank.f.rule!.phase === 'up') void malletDown(this.machineCtx(() => {}, false), this.hammerRig(ht), ham.home.y + (ham.f.def.hover ?? 0));
    await machineDefeat(this.machineCtx(() => {}, false), this.machine);
    this.tween({ targets: ham.spr, alpha: 0, duration: 300 });
    tank.spr.setVisible(false);
    await this.say(`The ${this.machine.name} is wrecked! Dr. Eggman fled! "I'll get you next time!"`, 500);
  }

  /** Een oplaadbeurt: hij valt niet aan. De hamer gaat omhoog zodra zijn beurt om is (ruleStance): dan zie je wat er nu komt. */
  private async ruleCharge(e: Fighter) {
    this.chargeFx(this.foe);
    if (e.rule!.turn < chargesFor(onLastShield(e))) { await this.say(`${this.who(e)} is charging up!`, 400); return; }
    audio.voice('eggmanlaugh');
    await this.say(`Dr. Eggman: "Hold still, ${this.eggmanCalls()}!"`, 500);
  }
  /** Na de klap: Eggman timmert de machine weer in elkaar, een schild aan HP (een kapot schild blijft kapot). */
  private async ruleRepair(e: Fighter) {
    const h = Math.min(e.maxHp - e.hp, Math.ceil(e.maxHp * HAMMER.heal));
    const mend = () => {
      audio.sfx('heal1');
      e.hp += h;
      const c = this.center(this.foe);
      this.burst(c.x, c.y, 0x7cf07c, 14);
      // (naast de koepel, want daarboven staat Eggman te timmeren)
      if (h > 0) this.popNumber(this.foe.x - 34, this.foe.y - this.bodyHeight(this.foe) + 4, `+${h}`, '#7cf07c');
      void this.setBox(this.eBox, e, true);
    };
    if (this.machine) await hammerRepair(this.machineCtx(() => {}, false), this.machine, mend); else mend();
    this.foe.play(e.anim('idle'));
    await this.say(`Dr. Eggman repaired the ${e.name}!`, 400);
  }

  /** Egg Hammer Tank II: deze held raakt de hamer in dezelfde zwaai ook (zie swingOn). */
  private alsoHit?: Slot;
  /** De hamer gaat door naar je andere held: die heeft zijn eigen kans om te ontwijken (Duncan, 21 dec 2026: hij raakt ze allebei). */
  private async swingOn(move: MoveDef, over: boolean) {
    const to = this.alsoHit, ham = this.foeSlots.find(sl => sl.f === this.enemy), from = this.heroSlots.find(sl => sl.f === this.player);
    this.alsoHit = undefined;
    if (!to || !ham || !from) return;
    // (wie hij net raakte hoeft niet te wachten tot de hamer weer thuis is)
    this.time.delayedCall(650, () => { if (!from.f.fainted && from.spr.anims.currentAnim?.key === from.f.anim('hurt')) from.spr.play(from.f.anim('idle')); });
    const row = this.log.aside();
    this.focus(to, ham);
    await this.doAttack(ham.f, to.f, move, undefined, 'multi', (strike, how) => hammerSweep({ ...this.machineCtx(strike, how.missed), dodged: how.dodged }, over));
    this.focus(from, ham);
    row();
  }

  /** Eggman: raketten uit de Egg Mobile, bommen van boven, of lachen (ATK +1). */
  private async eggmanAttack(move: MoveDef, strike: () => void, missed: boolean) {
    const b = this.foe;
    const heroC = this.center(this.hero);
    if (this.machine) {
      const c = this.machineCtx(strike, missed), arm = this.saucerArm;
      audio.voice(move.rule === 'doom' ? 'eggmanlaugh' : Math.random() < 0.5 ? 'eggmantake' : 'eggmanhows');
      if (move.rule === 'slam') {
        // (meteen op stand 0: het "!" is weg zodra hij uithaalt, en na de klap ligt de hamer op zijn voet)
        if (this.enemy.rule) this.enemy.rule.pose = 0;
        await hammerSlam(c, this.machine);
        this.foe.play(this.enemy.anim('idle'));
        return;
      }
      if (move.rule === 'swing') { await hammerSwing(c, this.alsoHit && (() => this.swingOn(move, missed))); return; }
      if (move.rule === 'roll') { await ballRoll(c, this.machine, { ahead: spdAhead(this.enemy, this.player), slow: !!this.enemy.rule?.slow }); return; }
      if (move.rule === 'throw') { await discThrow(c, this.machine, this.enemy.rule?.lit ?? 0); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'strike') {
        // (de schijven die branden vliegen eruit, dus op hem brandt er meteen geen meer)
        const lit = this.enemy.rule?.lit ?? 3;
        if (this.enemy.rule) discsOff(this.enemy.rule);
        await totemStrike(c, this.machine, lit);
        this.foe.play(this.enemy.anim('idle'));
        return;
      }
      if (move.rule === 'toy' || move.rule === 'blast') { await this.cubeAttack(c, this.machine, move); return; }
      if (move.rule === 'fire' && this.tankGun) { await tankShot(c, this.machine, this.tankGun, move.id === 'tankBig' ? 'big' : 'small'); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'tail' && this.aeroTail) { await tailSwing(c, this.machine, this.aeroTail); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'bump') { await tankBump(c, this.machine); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'chill') { await (move.id === 'chaserBall' ? maceShot : wheelRush)(c, this.machine, onLastShield(this.enemy)); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'beam' && arm) { await saucerBeam(c, this.machine, arm); return; }
      if (move.rule === 'punch' && arm) { await armPunch(c, this.machine, arm); this.foe.play(this.enemy.anim('idle')); return; }
      if (move.rule === 'doom' && arm) {
        // (als alles wit is wordt hij een wrak, en wie in de vuist zat vliegt eruit)
        let out: Promise<unknown> | undefined;
        this.blasting = true;
        await saucerBlast(c, this.machine, arm, () => {
          this.enemy.rule!.blown = true;
          this.stopHover(this.foe);
          this.foe.play(this.enemy.anim('idle'));
          const loose = arm.drop();
          arm.scatter(ENEMY_POS.y + BOSS_PLATFORM.dy + 2);
          out = Promise.all(loose.map((s, i) => armLand(c, s, i)));
        });
        await out;
        return;
      }
      strike();
      return;
    }
    if (move.anim === 'laugh') {
      this.playOnce(b, 'eggman_attack');
      audio.voice('eggmanlaugh');
      void bigText(this, b.x, b.y - b.displayHeight - 10, 'HOHOHO!', '#ff6a5a');
      await this.tween({ targets: b, y: b.y - 6, duration: 120, yoyo: true, repeat: 2 });
      strike();
      return;
    }
    if (move.anim === 'missile') {
      audio.voice(Math.random() < 0.5 ? 'eggmantake' : 'eggmanhows');
      // even naar voren draaien (koplamp), dan drie raketten in een boog
      await this.playOnce(b, 'eggman_turn');
      const sx = b.x - 20, sy = b.y - b.displayHeight * 0.45;
      const flights: Promise<void>[] = [];
      for (let i = 0; i < 3; i++) {
        flights.push(new Promise<void>(done => this.time.delayedCall(i * 140, () => {
          const m = this.add.sprite(sx, sy, 'eggman', 'eggman_missile_0').setScale(2).setDepth(15);
          audio.sfx('rocketup', { volume: 0.7 });
          const tx = missed ? heroC.x - 70 : heroC.x + Phaser.Math.Between(-8, 8);
          const ty = missed ? heroC.y - 50 : heroC.y + Phaser.Math.Between(-10, 10);
          const arc = { t: 0 };
          const lift = 40 + i * 14;
          this.tweens.add({
            targets: arc, t: 1, duration: 420, ease: 'Sine.easeIn',
            onUpdate: () => {
              const x = sx + (tx - sx) * arc.t, y = sy + (ty - sy) * arc.t - Math.sin(arc.t * Math.PI) * lift;
              m.setRotation(Math.atan2(y - m.y, x - m.x)).setPosition(x, y);
            },
            onComplete: () => {
              m.destroy();
              audio.sfx('rockethit', { volume: 0.7 });
              const puff = this.add.sprite(tx, ty, 'eggman').setScale(2).setDepth(16).play('eggman_puff');
              puff.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => puff.destroy());
              if (i === 0) strike(); else if (!missed) this.burst(tx, ty, 0xffa040, 6);
              done();
            },
          });
        })));
      }
      // (een sprongetje en terug naar zijn plek; met yoyo ging hij terug naar waar hij toevallig was, soms in de lucht)
      if (missed) void this.tween({ targets: this.hero, y: this.heroHome.y - 34, duration: 180, ease: 'Quad.easeOut' }).then(() => this.tween({ targets: this.hero, y: this.heroHome.y, duration: 180, ease: 'Quad.easeIn' }));
      await Promise.all(flights);
      await this.wait(200);
      return;
    }
    // bommen: over de held vliegen en drie bommen laten vallen
    audio.voice(Math.random() < 0.5 ? 'eggmanhows' : 'eggmantake');
    b.play('eggman_idle');
    await this.tween({ targets: b, x: heroC.x + 20, y: 96, duration: 520, ease: 'Sine.easeInOut' });
    for (let i = 0; i < 3; i++) {
      const bomb = this.add.sprite(b.x + (i - 1) * 16, b.y - 4, 'eggman').setScale(2).setDepth(15).play('eggman_bomb');
      const tx = missed ? heroC.x + 60 + i * 10 : heroC.x + (i - 1) * 12;
      audio.sfx('cursormove', { volume: 0.5 });
      this.tweens.add({ targets: bomb, x: tx, y: this.heroHome.y - 6, duration: 360, ease: 'Quad.easeIn', onComplete: () => {
        bomb.destroy();
        const boom = this.add.sprite(tx, this.heroHome.y + 4, 'badniks').setOrigin(0.5, 1).setScale(1.4).setDepth(16).play('explosion');
        boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
        audio.sfx('explosion', { volume: 0.5 });
        this.cameras.main.shake(120, 0.006);
        if (i === 1) strike();
      } });
      await this.wait(150);
    }
    if (missed) this.tween({ targets: this.hero, x: this.heroHome.x - 30, duration: 160, yoyo: true });
    await this.wait(420);
    await this.tween({ targets: b, x: this.foeHome.x, y: this.foeHome.y, duration: 480, ease: 'Sine.easeInOut' });
  }

  /** Het HP-vak van de vijand even doorzichtig, als er een badnik achterlangs vliegt (in een duo regelt foeCards dat). */
  private foeBoxVeiled = false;
  private veilFoeBox(on: boolean) {
    if (on === this.foeBoxVeiled || this.duo || !this.eBox?.root.active) return;
    this.foeBoxVeiled = on;
    this.tweens.add({ targets: this.eBox.root, alpha: on ? 0.22 : 1, duration: on ? 90 : 160 });
  }

  /** Aanvallen van badniks. De stijl staat in de move (shoot / tackle / lash / slam). */
  private async foeAttack(move: MoveDef, strike: () => void, missed: boolean) {
    const b = this.foe;
    const e = this.enemy;
    this.stopHover(b);
    const heroC = this.center(this.hero);
    // zone bosses hebben per move een eigen animatie (foeAnim), badniks hun ene 'attack'
    const attackAnim = move.foeAnim ? `${e.def.animPrefix}_${move.foeAnim}` : e.anim('attack');
    if (!OWN_WINDUP.has(move.rule ?? '')) await this.anticipate(b, e.def.scale); // ook badniks nemen even aanloop
    if (move.rule === 'fist' || move.rule === 'mines') {
      const c = this.machineCtx(strike, missed), kind = fistOf(e);
      if (kind) await fistPunch(c, { kind, dir: this.foeHome.x < this.heroHome.x ? 1 : -1 }); else await dropMines(c);
      b.play(e.anim('idle'), true);
      this.startHover();
      return;
    }
    // badniks: ieder zijn eigen aanval (badnikMoves.ts)
    if (e.def.atlas === 'badniks' && !move.foeAnim && await badnikAttack({
      ...this.ultCtx(b, e, this.hero, this.foeHome, -1, strike), missed, floor: this.heroHome.y, dust: (x, y, n) => this.dust(x, y, n), bodyHeight: spr => this.bodyHeight(spr),
      lockOn: t => this.lockOn(t), rotorWash: (x, y) => this.rotorWash(x, y), id: e.def.id, base: e.def.scale, idle: e.anim('idle'), attack: e.anim('attack'), veil: on => this.veilFoeBox(on),
    }, move.id)) {
      b.play(e.anim('idle'), true);
      this.startHover();
      return;
    }

    if (move.anim === 'robomissile') {
      await this.roboMissiles(move, strike, missed);
    } else if (move.anim === 'missile' || move.anim === 'bomb' || move.anim === 'laugh') {
      await this.eggmanAttack(move, strike, missed);
    } else if (move.anim === 'shoot') {
      const anim = this.playOnce(b, attackAnim);
      await this.wait(this.anims.exists(attackAnim) ? 250 : 0);
      await this.tween({ targets: b, x: b.x + 6, duration: 90, yoyo: true });
      const sx = b.x - b.displayWidth * 0.4, sy = b.y - b.displayHeight * 0.5;
      const shots = 3;
      for (let i = 0; i < shots; i++) {
        const sp = this.add.image(sx, sy, 'spark').setTint(move.tint ?? 0xfff6b0).setDepth(14);
        this.tweens.add({
          targets: sp, x: missed ? heroC.x - 60 : heroC.x, y: heroC.y + (missed ? -40 : 0), duration: 280, delay: i * 90,
          onComplete: () => {
            sp.destroy();
            if (i === 0) strike();
            else if (!missed) this.burst(heroC.x, heroC.y, move.tint ?? 0xfff6b0, 5);
          },
        });
      }
      if (missed) this.tween({ targets: this.hero, y: this.heroHome.y - 34, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
      await this.wait(shots * 90 + 300);
      await anim;
    } else if (move.anim === 'tackle') {
      // terugtrekken, dan dwars door de held heen razen
      this.playOnce(b, attackAnim);
      await this.tween({ targets: b, x: b.x + 14, duration: 160, ease: 'Quad.easeOut' });
      await this.tween({ targets: b, x: heroC.x + 20, y: this.heroHome.y - 10, duration: 240, ease: 'Quad.easeIn' });
      strike();
      if (missed) await this.tween({ targets: this.hero, y: this.heroHome.y - 36, duration: 150, yoyo: true });
      await this.tween({ targets: b, x: this.foeHome.x, y: this.foeHome.y, duration: 380, ease: 'Quad.easeOut' });
    } else if (move.anim === 'lash' && move.foeAnim) {
      // zone bosses (Solid Knuckle, Stretch Chaos): naar de held toe lopen en hem echt raken
      const walk = `${e.def.animPrefix}_walk`;
      if (this.anims.exists(walk)) b.play(walk);
      await this.tween({ targets: b, x: heroC.x + b.displayWidth * 0.3 + 18, y: this.heroHome.y, duration: 520, ease: 'Sine.easeInOut' });
      await this.playOnce(b, attackAnim);
      strike();
      if (missed) await this.tween({ targets: this.hero, x: this.heroHome.x - 24, duration: 120, yoyo: true });
      await this.wait(150);
      if (this.anims.exists(walk)) b.play(walk);
      await this.tween({ targets: b, x: this.foeHome.x, y: this.foeHome.y, duration: 420, ease: 'Sine.easeInOut' });
      b.play(e.anim('idle'));
    } else if (move.anim === 'lash') {
      // dichterbij springen, tong uit, raak op het einde
      await this.tween({ targets: b, x: b.x - 90, y: b.y + 40, duration: 260, ease: 'Quad.easeOut' });
      await this.playOnce(b, attackAnim);
      strike();
      if (missed) await this.tween({ targets: this.hero, x: this.heroHome.x - 24, duration: 120, yoyo: true });
      await this.wait(150);
      b.play(e.anim('idle'));
      await this.tween({ targets: b, x: this.foeHome.x, y: this.foeHome.y, duration: 300, ease: 'Quad.easeOut' });
    } else if (move.anim === 'charge') {
      // status-move uit een ritme (Harden, Rev Up): even oplichten op de plek
      this.playOnce(b, attackAnim);
      this.chargeFx(b);
      await this.wait(520);
      strike();
      await this.wait(150);
    } else if (move.anim === 'warp') {
      // Warp Blast (Gemerl): lost op in het licht, verschijnt naast de held en ontploft, dan terug naar huis
      const out = `${e.def.animPrefix}_warpout`, back = `${e.def.animPrefix}_warpin`;
      audio.sfx('dash', { volume: 0.5 });
      await this.playOnce(b, out);
      b.setVisible(false);
      await this.wait(220);
      b.setPosition(heroC.x + 44, this.heroHome.y).setVisible(true);
      await this.playOnce(b, back);
      const boom = this.add.sprite(heroC.x + 10, heroC.y + 24, 'badniks').setOrigin(0.5, 1).setScale(2.4).setDepth(16).play('explosion');
      boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
      shockwave(this, heroC.x + 10, heroC.y, 0xffffff, 80, 340);
      this.burst(heroC.x + 10, heroC.y, 0x6ad8ff, 16);
      audio.sfx('bigexplosion', { volume: 0.7 });
      this.cameras.main.shake(240, 0.01);
      strike();
      if (missed) this.tween({ targets: this.hero, y: this.heroHome.y - 34, duration: 160, yoyo: true });
      await this.wait(350);
      await this.playOnce(b, out);
      b.setVisible(false).setPosition(this.foeHome.x, this.foeHome.y);
      await this.wait(150);
      b.setVisible(true);
      await this.playOnce(b, back);
    } else {
      // slam: opspringen en op de held landen
      this.playOnce(b, attackAnim);
      await this.tween({ targets: b, y: b.y - 34, duration: 220, ease: 'Quad.easeOut' });
      await this.tween({ targets: b, x: this.heroHome.x + 40, y: this.heroHome.y, duration: 280, ease: 'Quad.easeIn' });
      strike();
      this.cameras.main.shake(160, 0.006);
      if (missed) this.tween({ targets: this.hero, y: this.heroHome.y - 30, duration: 150, yoyo: true });
      await this.tween({ targets: b, x: this.foeHome.x, y: this.foeHome.y, duration: 400, ease: 'Quad.easeOut' });
    }
    b.play(e.anim('idle'), true);
    this.startHover();
  }

  /** Ring Thief (Slot): na zijn laatste beurt vliegt hij weg met je rings. De wave is voorbij, zonder EXP. */
  private foeFled = false;
  private async fleeWave() {
    this.stopHover(this.foe);
    const c = this.center(this.foe);
    this.foe.play(this.enemy.anim('attack'));
    audio.sfx('dash', { volume: 0.6 });
    this.tween({ targets: this.foe, y: this.foe.y - 140, x: this.foe.x + 60, alpha: 0, duration: 600, ease: 'Quad.easeIn' });
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    await this.wait(650);
    this.foe.setVisible(false);
    await this.say(`${this.enemy.name} flew off with ${this.enemy.stolen} of your rings!`, 500);
    await this.finishWin(c);
  }

  private async winWave() {
    for (const f of this.party) f.costPlus = 0;
    this.tut?.event('win');
    // (allebei de vuisten kapot: nu is Eggman zelf aan de beurt)
    if (this.fisted) return this.eggmanOpen();
    this.stopHover(this.foe);
    if (!this.foeFled && !this.player.fainted) this.player.runKos++;
    if (this.enemy.rule?.id === 'frostWheels') this.thaw();
    if (this.charFoe) return this.winRival();
    if (this.enemy.def.id === 'eggman') return this.winEggman();
    if (this.enemy.def.id === 'eggrobo') return this.hyperRise();
    if (this.enemy.def.id === 'hyperEggman') return this.winHyper();
    // zone bosses met een KO-animatie (Gemerl valt op de grond) gaan eerst neer, dan pas de explosie
    if (this.anims.exists(this.enemy.anim('ko'))) {
      this.foe.setPosition(this.foeHome.x, this.foeHome.y);
      await this.playOnce(this.foe, this.enemy.anim('ko'));
      await this.wait(250);
    }
    const c = this.center(this.foe);
    const boom = this.add.sprite(c.x, c.y + 10, 'badniks').setOrigin(0.5, 1).setScale(this.enemy.def.scale * 1.1).setDepth(16);
    boom.play('explosion');
    // badnik kapot: de "poof" uit de Advance-games (boss: grote explosie)
    audio.sfx(isBossWave(this.wave) ? 'bigexplosion' : 'monitorbreak');
    boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
    this.burst(c.x, c.y, 0xf2c230, 18);
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    this.time.delayedCall(120, () => this.foe.setVisible(false));
    await this.wait(450);
    await this.say(`Enemy ${this.enemy.name} was destroyed!`, 300);
    await this.finishWin(c);
  }

  /** Super Egg Robo Z: raketten uit zijn rugzak, in een boog naar je toe (Missile Barrage: een hele zwerm). */
  private async roboMissiles(move: MoveDef, strike: () => void, missed: boolean) {
    const b = this.foe;
    const heroC = this.center(this.hero);
    const count = move.id === 'roboBarrage' ? 5 : 2;
    await this.tween({ targets: b, y: b.y + 4, duration: 120, yoyo: true });
    const sx = b.x + 16, sy = b.y - b.displayHeight * 0.85;
    const flights: Promise<void>[] = [];
    for (let i = 0; i < count; i++) {
      flights.push(new Promise<void>(done => this.time.delayedCall(i * 120, () => {
        const m = this.add.sprite(sx, sy, 'eggrobo', 'eggrobo_missile_0').setDepth(15).play('eggrobo_missile');
        audio.sfx('rocketup', { volume: 0.7 });
        const tx = missed ? heroC.x - 70 : heroC.x + Phaser.Math.Between(-10, 10);
        const ty = missed ? heroC.y - 50 : heroC.y + Phaser.Math.Between(-12, 12);
        const arc = { t: 0 };
        const lift = 70 + (i % 3) * 18;
        this.tweens.add({
          targets: arc, t: 1, duration: 520, ease: 'Sine.easeIn',
          onUpdate: () => {
            const x = sx + (tx - sx) * arc.t, y = sy + (ty - sy) * arc.t - Math.sin(arc.t * Math.PI) * lift;
            m.setRotation(Math.atan2(y - m.y, x - m.x)).setPosition(x, y);
          },
          onComplete: () => {
            m.destroy();
            const boom = this.add.sprite(tx, ty + 16, 'badniks').setOrigin(0.5, 1).setScale(1.2).setDepth(16).play('explosion');
            boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
            audio.sfx('rockethit', { volume: 0.7 });
            if (i === 0) strike(); else if (!missed) { this.burst(tx, ty, 0xffa040, 6); this.cameras.main.shake(90, 0.004); }
            done();
          },
        });
      })));
    }
    if (missed) this.tween({ targets: this.hero, y: this.heroHome.y - 34, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    await Promise.all(flights);
    await this.wait(200);
  }

  /** Er brak een schild van Super Egg Robo Z: na elke 2 een nieuwe fase (in een team-move film zie je dat pas als die klaar is). */
  private async roboLearns(e: Fighter) {
    if (e.def.id !== 'eggrobo' || e.fainted) return;
    const was = e.stages.atk, next = enterFinalPhase(e, finalPhaseFor(e)), up = e.stages.atk - was;
    learnShields(e);
    if (!next) return;
    // (onder stroom door Thunder Field kan er niks omhoog)
    if (up > 0) this.log.stat(e, 'ATK', up, 'It Learns! ');
    if (this.quietSay) this.afterFilm.push(() => this.roboPhase(e, next.from)); else await this.roboPhase(e, next.from);
    await this.mimicRaise(e, 'atk', up);
  }
  /** Super Egg Robo Z gaat een fase verder: flitsen, het type dat wint van de held van wie hij leerde, ATK omhoog (en in fase 3 het kapotte hoofd). */
  private async roboPhase(e: Fighter, from?: Studied) {
    const c = this.center(this.foe);
    audio.sfx('bigexplosion', { volume: 0.6 });
    this.cameras.main.flash(300, 255, 255, 255);
    this.cameras.main.shake(400, 0.01);
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 110, () => {
        const boom = this.add.sprite(c.x + Phaser.Math.Between(-24, 24), c.y + Phaser.Math.Between(-30, 30), 'badniks').setOrigin(0.5, 1).setScale(1.3).setDepth(16).play('explosion');
        boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
      });
    }
    this.foe.play(e.anim('idle'));
    this.setBox(this.eBox, e, false);
    await this.wait(260);
    await this.foeBanner(`${e.type.toUpperCase()} TYPE!`, from ? `It learned from {b}${from.name}{/}, {s}ATK{/} rose!` : 'It changed its type, {s}ATK{/} rose!', 'idle', '#ffe14a', undefined, e, 2000);
    if (from) await this.say(`Dr. Eggman: "I've seen every move your ${from.name} made!"`, 500);
    else await this.say(`Dr. Eggman: "Time for a new plan!"`, 450);
    if (e.phase >= LEARN.phases) await this.say('Super Egg Robo Z is falling apart, and it goes all out!', 450);
  }

  /** Super Egg Robo Z valt uit elkaar: een hele reeks explosies. */
  private async roboWreck() {
    this.menu = 'busy';
    const c = this.center(this.foe);
    this.foe.play(this.enemy.anim('broken'));
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    audio.stopMusic(800);
    for (let i = 0; i < 12; i++) {
      this.time.delayedCall(i * 140, () => {
        const boom = this.add.sprite(c.x + Phaser.Math.Between(-36, 36), c.y + Phaser.Math.Between(-50, 50), 'badniks').setOrigin(0.5, 1).setScale(1.7).setDepth(16).play('explosion');
        boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
        audio.sfx(i % 3 ? 'explosion' : 'explosion2', { volume: 0.5 });
      });
    }
    this.cameras.main.shake(1700, 0.012);
    this.tweens.add({ targets: this.foe, x: this.foe.x + 6, duration: 50, yoyo: true, repeat: 16 });
    await this.wait(1700);
    audio.sfx('bigexplosion');
    this.cameras.main.flash(500, 255, 255, 255);
    this.foe.setVisible(false);
  }
  /** De eindbaas is echt verslagen: je held juicht, en dan de ending. */
  private async theEnd(text: string) {
    if (!this.player.fainted) this.hero.play(this.anims.exists(this.player.anim('bosswin')) ? this.player.anim('bosswin') : this.player.anim('victory'));
    this.victoryVoice();
    await this.wait(600);
    await this.say(text, 500);
    await this.say('Dr. Eggman\'s plans are ruined for good!', 700);
    // de game uitgespeeld: Silver is vrij (hij is voorlopig geen rival)
    for (const id of FINAL_UNLOCKS) if (unlock(id)) await this.unlockBanner(id, FIGHTERS[id].name);
    // de overwinnings-animatie helemaal laten uitspelen voordat de ending begint
    await this.waitForVictoryPose(true);
    clearRun();
    this.menu = 'busy';
    this.toSummary(true);
  }

  /** Eggman verslagen: explosies op de Egg Mobile, en dan tolt hij het scherm uit. */
  /** Alles wat een machine-aanval nodig heeft (zie eggBosses.ts). */
  /** de held ontwijkt de aanval die nu loopt (dan schiet hij zelf weg op het moment van de klap) */
  private foeDodged = false;
  private foeBlocked = false;
  private machineCtx(strike: () => void, missed: boolean): MachineCtx {
    return {
      dodged: this.foeDodged, blocked: this.foeBlocked,
      scene: this, foe: this.foe, home: this.foeHome, hero: this.hero, heroHome: this.heroHome, heroC: this.center(this.hero),
      missed, strike, tween: cfg => this.tween(cfg), wait: ms => this.wait(ms), burst: (x, y, col, n) => this.burst(x, y, col, n),
    };
  }

  private async winEggman() {
    const c = this.center(this.foe);
    if (this.machine) {
      this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
      const aero = this.enemy.rule?.id === 'bombingRun' ? this.aeroTail : undefined;
      // (KO daarboven: eerst stort hij neer op zijn platform)
      if (aero && this.aeroAt === 'high') { this.stopHover(this.foe); this.aeroAt = 'crash'; await aeroCrash(this.aeroCtx(), this.machine, aero, aeroWreck(this.aeroLow, this.machine)); }
      const ctx = aero ? this.aeroCtx() : this.machineCtx(() => {}, false), m = this.machine, r = this.enemy.rule, last = onLastShield(this.enemy), gun = r?.id === 'returnFire' ? this.tankGun : undefined, arm = r?.id === 'bigHand' ? this.saucerArm : undefined;
      if (gun) tankPop(ctx, gun);
      // (Egg Saucer: eerst laat hij los wie hij nog vast had)
      if (arm && r) { arm.alarm = 0; if (this.gripped.length) { handOpens(r, this.party); await this.letGo(); } }
      // (en blies hij zichzelf op, dan is er al niks meer om te ontploffen)
      if (arm && r?.blown) await eggmanFlees(ctx, m, { x: this.foeHome.x, y: this.foeHome.y - 52 });
      else await machineDefeat(ctx, m, r?.pose, r?.id === 'rollDice' ? cubeLook(r) : r?.id === 'frostWheels' && last ? 'ice' : aero || arm ? 'body' : gun ? (last ? 'hole' : 'body') : '',
        aero ? () => aeroFall(ctx, m, aero) : arm ? () => arm.scatter(ENEMY_POS.y + BOSS_PLATFORM.dy + 2) : gun && (() => gun.scatter(this.foeHome.y)));
      this.foe.setVisible(false).setAlpha(1);
      await this.say(`The ${this.machine.name} is wrecked! Dr. Eggman fled! "I'll get you next time!"`, 500);
      await this.finishWin(c);
      return;
    }
    this.foe.play('eggman_spin');
    audio.voice('eggmandefeat');
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 120, () => {
        const boom = this.add.sprite(c.x + Phaser.Math.Between(-30, 30), c.y + Phaser.Math.Between(-20, 30), 'badniks').setOrigin(0.5, 1).setScale(1.6).setDepth(16).play('explosion');
        boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
        audio.sfx('explosion', { volume: 0.5 });
      });
    }
    this.cameras.main.shake(500, 0.01);
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    await this.wait(650);
    audio.sfx('bigexplosion');
    await this.tween({ targets: this.foe, x: W + 80, y: -60, angle: 540, duration: 700, ease: 'Quad.easeIn' });
    this.foe.setVisible(false).setAngle(0);
    await this.say('Dr. Eggman fled! "I\'ll get you next time!"', 500);
    await this.finishWin(c);
  }

  /** Rival verslagen: geen explosie maar de KO-pose, en daarna wordt het character vrijgespeeld. */
  private async winRival() {
    const c = this.center(this.foe);
    this.foe.play(this.enemy.anim('ko'));
    this.koVoice(this.enemy.def.id);
    this.burst(c.x, c.y, 0xffffff, 12);
    audio.sfx('bosshit', { volume: 0.7 });
    this.tween({ targets: this.eBox.root, alpha: 0, duration: 300 });
    await this.wait(600);
    await this.rivalTalk('defeat');
    await this.say(this.rival ? `Rival ${this.enemy.name} was defeated!` : `${this.enemy.name} was defeated!`, 300);
    await this.tween({ targets: this.foe, alpha: 0, x: this.foe.x + 40, duration: 400 });
    this.foe.setVisible(false).setAlpha(1);
    await this.finishWin(c);
  }

  private async finishWin(c: { x: number; y: number }) {
    this.cam.reset(600);
    // Shield (relic) geldt alleen dit gevecht
    if (this.rv.shield) { this.rv.shield = false; this.updateShield(); }
    if (this.winTickDue) { this.winTickDue = false; await this.winRoundTick(); }
    this.log.end();
    // gewonnen: het bord draait naar het peace-handje in de kleur van je character (de volgende wave weer terug)
    if (!this.player.fainted) void this.goalSign(`${this.player.def.id}_win`);
    // Sonic Speed: na elke KO SPD +1
    if (this.player.def.passive?.id === 'speedster' && !this.player.fainted) {
      audio.sfx('speedup', { volume: 0.5 });
      await this.changeStage(this.player, 'spd', 1, 'Sonic Speed! ');
    }
    // Eggman Alarm gehaald: de rewards hierna zijn minstens uncommon
    this.minTier = this.alarmWave && !this.rival ? 'uncommon' : 'common';
    const fled = this.foeFled;
    // de rank van deze wave (ranks.ts): telt mee voor de uitbetaling van de zone; weggevlogen = hooguit een B
    const ranked = waveRank({ turns: this.rv.turns, par: this.parNow(), hurt: this.waveHurt, ko: this.koThisWave(), duo: this.waveDuo });
    const rank: Rank = fled && (ranked === 'SS' || ranked === 'S' || ranked === 'A') ? 'B' : ranked;
    if (!this.tutorialMode) {
      this.zoneRanks.push(rank);
      this.meter?.set(rank);
      void rankFlash(this, rank, Math.round(c.x), Math.round(Math.min(150, Math.max(70, c.y - 20))), { x: 16, y: 80 }, battleTimeScale());
      // de eerste keer: Tails vertelt wat ranks opleveren
      if (tipDue('rank')) { await this.wait(900); await this.tip('rank'); }
    }
    // Ring Thief verslagen: je gestolen rings terug, met bonus
    const back = !fled && this.enemy.stolen ? Math.round(this.enemy.stolen * THIEF_BONUS) : 0;
    // Time Attack: de par is een beurt langer; binnen de par gewonnen telt voor de SPD
    const quick = !fled && this.hasRelic('timeAttack') && (rank === 'SS' || rank === 'S' || rank === 'A');
    // rings komen uit je zone-rank (in de Sonic Factory); na een wave alleen zakjes: Piggy Bank, Treasure Dig, de ring-bal
    const bags = fled ? 0 : (this.enemy.def.trait === 'piggyBank' ? 1 : 0) + (this.treasure ? 1 : 0) + (this.gacha === 'rings' ? GACHA_RINGS : 0);
    const gained = (fled ? 0 : Math.round(bags * ringBag(this.wave) * (this.waveMagnet ? 1 + MAGNET_BONUS : 1)) + back) + this.duoExtra.rings;
    // Animal Capsule: badniks tellen (een duo telt er twee)
    if (this.hasRelic('animalCapsule') && !fled && !this.charFoe && !isBossWave(this.wave) && !this.rv.ruby) {
      const was = this.relicState.capsule ?? 0, now = was + (this.duoExtra.exp > 0 ? 2 : 1);
      this.relicState.capsule = now;
      if (Math.floor(now / 10) > Math.floor(was / 10)) { this.relicFlash('animalCapsule'); this.relicToast('animalCapsule', `+${3 * Math.floor(now / 10)}% DMG`, RICH.good); }
    }
    // na een boss: een eigen, grotere overwinning als die er is (Sonic: breakdance en duim omhoog)
    const bossWin = this.player.anim('bosswin');
    if (!this.player.fainted) this.hero.play(isBossWave(this.wave) && this.anims.exists(bossWin) ? bossWin : this.player.anim('victory'));
    this.victoryVoice();
    // (daarna weer de muziek van deze zone, tot je de Sonic Factory in gaat: de volgende zone kies je daar pas)
    if (isBossWave(this.wave)) audio.playJingle('victory', zoneForWave(this.wave, this.zoneOrder).backdrop as MusicKey);
    if (gained > 0) this.spillRings(c.x, c.y, gained);

    const exp = Math.round(((fled ? 0 : this.enemy.def.expYield + this.enemy.level * 3) + this.duoExtra.exp) * this.expMult());
    this.duoExtra = { rings: 0, exp: 0 };
    const before = { level: this.player.level, exp: this.player.exp };
    // (neergegaan bij het winnen: hij krijgt zijn EXP, maar de HP van een level-up zet hem niet weer op de been)
    const down = this.player.fainted;
    const ups = this.player.gainExp(exp, this.levelCap());
    if (down) this.player.hp = 0;
    this.pBox.expAnimating = true;
    if (back) await this.say(`Got your {r}${this.enemy.stolen} rings{/} back, plus a bonus!`, 400);
    if (quick) {
      this.relicState.timeAttack = (this.relicState.timeAttack ?? 0) + 1;
      const n = this.relicState.timeAttack;
      // (na de derde SPD valt er niks meer te tellen)
      if (n <= 30) {
        this.relicFlash('timeAttack');
        this.relicToast('timeAttack', n % 10 ? `${n % 10}/10 TO SPD +${Math.ceil(n / 10)}` : `TEAM SPD +${n / 10}`, n % 10 ? RICH.num : RICH.stat);
      }
    }
    // (rings komen uit je zone-rank: alleen noemen als je er nu een zakje vond)
    this.say(fled ? `It got away, so no EXP this time.` : gained > 0 ? `${this.player.name} got {e}${exp} EXP{/} and {r}${gained} rings{/}!` : `${this.player.name} got {e}${exp} EXP{/}!`, 0);
    await this.animateExp(before.level, before.exp);
    if (ups) await this.heroCard(this.player, 'LEVEL UP!', [this.player.name.toUpperCase(), `Lv ${before.level} > ${this.player.level}`]);
    await this.teamExp(exp);
    const ult = this.player.ultId;
    if (ult && before.level < ULTIMATE_LEVEL && this.player.level >= ULTIMATE_LEVEL) {
      await this.ultimateCard(this.player, MOVES[ult]);
    }
    else await this.realWait(300);

    if (isBossWave(this.wave)) {
      this.lastMove = 0;
      // een Super-vorm gaat mee over de waves, maar niet naar een nieuwe zone
      for (const f of this.party) await this.endForm(f);
      // zone-boss verslagen: alle stats terug naar 0, en statussen (stun, gif, ijs) weg
      if (this.party.some(f => Object.values(f.stages).some(v => v !== 0) || f.critUp || f.ailing)) {
        this.party.forEach(f => { f.stages = emptyStages(); f.critUp = 0; f.cleanse(); f.glovesDef = 0; f.healBuff = 0; });
        this.refreshStatus(false);
        // (de pijltjes bij de HP-box verdwijnen; geen regel tekst meer)
        this.setBox(this.pBox, this.player, false);
      }
    }
    if (isBossWave(this.wave)) {
      // nieuwe zone: zone-effect terug, Iron Fists weer beschikbaar
      this.zoneCalm = 0;
      this.party.forEach(f => { f.sashUsed = false; });
      // Life Belt en de extra beurten van de Speed Set beginnen opnieuw
      this.party.forEach(f => { f.healCount = 0; f.shieldHp = 0; f.chaoGuard = false; });
      this.buffs.guardTurns = 0;
      this.relicState.heatGift = 0;
      this.relicState.lifeBelt = 0;
      this.party.forEach(f => { f.boostMoved = 0; });
      this.relicState.speedExtra = 0;
      await this.bossRecovery();
    }
    if (isBossWave(this.wave) && this.emeralds < EMERALDS.length) await this.awardEmerald(c.x, c.y);
    // rival of boss-Shadow verslagen: vrijgespeeld, en hij wil meteen meedoen
    // (Rouge is nog niet speelbaar: zij doet niet mee en wordt niet vrijgespeeld)
    const playable = HEROES.includes(this.enemy.def.id);
    const recruit = this.charFoe && playable && !this.party.some(f => f.def.id === this.enemy.def.id);
    if (this.charFoe && playable && unlock(this.enemy.def.id)) await this.unlockBanner(this.enemy.def.id, this.enemy.name);
    if (recruit) await this.offerRivalJoin(this.enemy.def.id, this.enemy.level);
    // Emerl (wave 5) verslagen: hij laat de Exp. Share vallen (de enige, meteen 50%); Gemerl onthoudt de move die hij het
    // meest gebruikte. (Verlies je van Emerl, dan is je run voorbij: Duncan, 21 dec 2026.)
    if (this.enemy.def.id === EMERL && this.wave <= 10) {
      this.expShare = Math.max(this.expShare, EXP_SHARE);
      this.relicState.emerlShare = true;
      await this.say('Emerl dropped something...', 500);
      await this.expShareCard(this.expShare);
      const learned = Object.entries(this.emerlUses).sort((a, b) => b[1] - a[1])[0]?.[0] ?? this.enemy.moves.find(m => m !== 'spinAttack');
      if (learned) this.relicState.emerlMove = learned;
    }
    // zelf KO gegaan bij het winnen (Tornado Hammer)? Dan eerst iemand anders erin, of game over
    if (this.player.fainted) {
      const alive = this.party.filter(f => !f.fainted);
      if (!alive.length) { await this.loseRun(); return; }
      const next = alive.length > 1 ? this.party[await this.pickTeammate('Who goes next?', false)] : alive[0];
      await this.switchTo(next);
    }
    // relics: na een rival, een Phantom Ruby-boss of een main boss
    await this.offerRelics();
    // zone-boss verslagen: een ticket voor de training in de Sonic Factory (wave 50 een Golden Ticket); vóór het opslaan
    const ticket = !this.tutorialMode && isBossWave(this.wave) && !isMainBossWave(this.wave) ? bossTicket(this.wave) : undefined;
    if (ticket === 'gold') this.buffs.goldTickets++;
    else if (ticket) this.buffs.trainTickets++;
    // wave gewonnen: opslaan alsof de volgende wave al begonnen is (Save & Quit tijdens de rewards houdt de winst)
    this.autoSave(this.wave + 1);
    await this.waitForVictoryPose();
    this.openRewards();
    if (ticket) this.time.delayedCall(350, () => this.rewardNote(ticket === 'gold' ? 'GOLDEN TICKET! A free Move 1, Move 2 or ultimate at the training.' : 'TRAINING TICKET! A free Attack at the training.'));
  }

  /**
   * De overwinnings-animatie helemaal laten uitspelen voordat de rewards komen
   * (behalve op Battle Speed 3x: dan gaat het meteen door). Max een paar seconden, voor de zekerheid.
   * `always`: ook op 3x wachten (na de eindbaas, voor de ending).
   */
  private async waitForVictoryPose(always = false) {
    if ((settings.battleSpeed >= 2 && !always) || this.player.fainted) return;
    const anim = this.hero.anims;
    const key = anim.currentAnim?.key;
    if (!key || !anim.isPlaying || (key !== this.player.anim('victory') && key !== this.player.anim('bosswin'))) return;
    if (anim.currentAnim!.repeat < 0) { await this.realWait(900); return; }   // (een pose die blijft herhalen is nooit 'klaar')
    await new Promise<void>(resolve => {
      const done = () => { timer.remove(); resolve(); };
      const timer = this.time.delayedCall(4500, () => { this.hero.off(Phaser.Animations.Events.ANIMATION_COMPLETE, done); resolve(); });
      this.hero.once(Phaser.Animations.Events.ANIMATION_COMPLETE, done);
    });
    await this.realWait(250); // laatste pose even laten staan
  }

  /**
   * Na een boss: het hele team weer vol, ook wie KO was (Duncan, 19 dec 2026: na elke zone, nu je toch naar de Sonic Factory
   * gaat; eerst ging het na een zone-boss maar tot 50%). Main boss (20, 40, 60, 80): ook minstens MAIN_BOSS_BOOST Boost.
   * Met de Egg Mobile Core maar tot 75%; wie daar al boven zit houdt wat hij heeft.
   */
  private async bossRecovery() {
    const main = isMainBossWave(this.wave), wasDown = this.player.fainted, core = this.hasRelic('eggMobileCore');
    const to = (f: Fighter) => Math.max(f.hp, Math.ceil(f.maxHp * (core ? EGGMAN.coreHeal : 1)));
    const hurt = this.party.some(f => f.hp < to(f)), low = main && this.party.some(f => f.boost < MAIN_BOSS_BOOST);
    this.party.forEach(f => { f.hp = to(f); if (main) f.boost = Math.max(f.boost, MAIN_BOSS_BOOST); });
    if (!hurt && !low) return;
    if (wasDown) this.hero.play(this.player.anim('idle'));
    this.refreshPartyHeads();
    audio.sfx('heal1');
    this.sparkles(this.hero);
    await this.setBox(this.pBox, this.player, true);
    if (core) this.relicFlash('eggMobileCore');
    const team = this.party.length > 1, who = team ? 'The team' : this.player.name, boost = `{s}${MAIN_BOSS_BOOST}+ Boost{/}${team ? ' each' : ''}`;
    const healed = `${who} is {g}${core ? `healed to ${Math.round(EGGMAN.coreHeal * 100)}% HP` : 'fully healed'}{/}`;
    await this.say(core && !hurt ? `${who} has ${boost}!` : main ? `${healed}, with ${boost}!` : `${healed}!`, 600);
  }

  /**
   * Stat stage veranderen, met pijltjes en een geluidje als hij echt verandert (net als in Pokémon).
   * `copy`: wie een verhoging van een vijand met de Mimic Chip ook krijgt (zie mimicRaise).
   */
  private async changeStage(f: Fighter, k: StageKey, by: number, prefix = '', copy = this.fieldHeroes()) {
    // (wie het deed zie je aan de relic-/set-flits, en in de battle log; het tagje zegt wat er gebeurde)
    const before = f.stages[k];
    const text = f.raise(k, by);
    const after = f.stages[k];
    if (after !== before) this.log.stat(f, k.toUpperCase(), after - before, prefix);
    if (this.quietSay) this.afterFilm.push(() => this.showStage(f, k, by, before, after, text));
    else await this.showStage(f, k, by, before, after, text);
    if (after > before) await this.mimicRaise(f, k, after - before, copy);
  }
  /**
   * Mimic Chip: gaat er in een rival- of boss-gevecht bij een vijand een stat omhoog, dan krijgt wie er voor jou staat (`who`) er evenveel bij.
   * Elke verhoging gaat hooguit één keer rond: wat Mirror Ice al kopieerde slaat de chip over (zie mirrorStage), en wat jij van de chip krijgt
   * is van jou en niet van een vijand. Zo kunnen de chip en het ijs elkaar nooit blijven kopiëren.
   */
  private async mimicRaise(e: Fighter, k: StageKey, n: number, who = this.fieldHeroes()) {
    if (n <= 0 || this.party.includes(e) || !this.hasRelic('mimicChip') || !this.bigFight()) return;
    // (zit je al op je maximum, of sta je onder stroom, dan valt er niks te laten zien)
    const get = who.filter(f => !f.fainted && f.shocked <= 0 && f.stages[k] < f.stageMax(k));
    if (!get.length) return;
    const flash = async () => { this.relicFlash('mimicChip'); this.relicToast('mimicChip', `COPIED ${k.toUpperCase()} +${n}`, RICH.stat, false); };
    if (this.quietSay) this.afterFilm.push(flash); else await flash();
    for (const f of get) { await this.changeStage(f, k, n, 'Mimic Chip! '); this.setBox(this.boxOf(f), f, false); }
  }
  /** Mimic Chip: een vijand komt met verhoogde stats het veld in (Warmed Up van rival-Amy, de hamer van de Hammer Tank): die krijg je ook. */
  private async mimicStart(foes: Fighter[]) {
    for (const e of foes) for (const [k, n] of raisesOf(e)) await this.mimicRaise(e, k, n);
  }
  private async showStage(f: Fighter, k: StageKey, by: number, before: number, after: number, text: string) {
    if (f.fainted) return;
    const spr = this.sprOf(f);
    if (after > before && f.form) (f.form === 'espSilver' ? espBoost : superBoost)(this, spr);
    else if (after !== before) this.statArrows(spr, after > before);
    // ATK ▲▲ in de stat-kleur (omlaag donkerder); verandert er niks, dan ATK MAX / MIN / LOCKED
    const stat = k.toUpperCase();
    this.popAbove(spr, after !== before ? statTag(this, stat, after - before) : statTag(this, stat, by, text.includes("can't") ? 'LOCKED' : by > 0 ? 'MAX' : 'MIN'));
    await this.wait(300);
  }

  /** Psychokinesis op een Fly-vijand: crit-kans erbij in plaats van een stat (het totaal staat bij BUFFS). */
  private async raiseCrit(f: Fighter) {
    f.critUp += PSYCHO_CRIT;
    const show = async () => {
      if (f.fainted) return;
      this.statArrows(this.sprOf(f), true);
      this.popWord(f, `CRIT +${Math.round(PSYCHO_CRIT * 100)}%`, '#ffd23a');
      this.setBox(this.boxOf(f), f, false);
      await this.wait(300);
    };
    if (this.quietSay) this.afterFilm.push(show); else await show();
  }

  /**
   * Pijltjes over een character: goud en omhoog als een stat stijgt, blauw en omlaag als hij daalt.
   * Golfjes van vijf pijltjes die opkomen en vervagen.
   */
  private statArrows(spr: Phaser.GameObjects.Sprite, up: boolean) {
    audio.sfx(up ? 'statup' : 'statdown', { volume: 0.6 });
    const body = this.bodyHeight(spr);
    const color = up ? 0xffbe3c : 0x5a8cff;
    const offsets = [-16, 0, 16, -8, 8];
    for (let wave = 0; wave < 2; wave++) {
      offsets.forEach((ox, i) => {
        const g = this.add.graphics().setDepth(19);
        // pijl van 12x11 met de donkerpaarse rand van de HUD
        const pts = up
          ? [0, 0, 6, 6, 3, 6, 3, 11, -3, 11, -3, 6, -6, 6]
          : [0, 11, 6, 5, 3, 5, 3, 0, -3, 0, -3, 5, -6, 5];
        const poly: Phaser.Math.Vector2[] = [];
        for (let j = 0; j < pts.length; j += 2) poly.push(new Phaser.Math.Vector2(pts[j], pts[j + 1]));
        g.fillStyle(color).fillPoints(poly, true);
        g.lineStyle(1, HUD.outline).strokePoints(poly, true);
        // omhoog: van de voeten tot boven het hoofd; omlaag: vanaf net boven het hoofd tot het middel
        const y0 = up ? spr.y - 14 : spr.y - body - 6;
        const y1 = up ? spr.y - body - 14 : spr.y - body * 0.35;
        g.setPosition(spr.x + ox, y0 + (up ? 1 : -1) * (i % 3) * 5).setAlpha(0);
        this.tweens.add({ targets: g, y: y1, duration: 520, delay: wave * 260 + i * 60, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: g, alpha: { from: 1, to: 0 }, duration: 520, delay: wave * 260 + i * 60, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
      });
    }
  }

  /** Rings springen uit de kapotte badnik en vliegen naar de teller rechtsboven. */
  private spillRings(x: number, y: number, amount: number) {
    const n = Math.min(10, Math.max(4, Math.round(amount / 5)));
    const per = amount / n;
    let added = 0;
    for (let i = 0; i < n; i++) {
      const r = this.add.sprite(x, y, 'ui', 'ring_0').setDepth(24).play({ key: 'ring_spin', startFrame: i % 4 });
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.2;
      const ox = x + Math.cos(a) * (24 + Math.random() * 14), oy = y + Math.sin(a) * (24 + Math.random() * 14);
      this.tweens.chain({
        targets: r,
        tweens: [
          { x: ox, y: oy, duration: 260, ease: 'Quad.easeOut', delay: i * 40 },
          { x: this.ringIcon.x, y: this.ringIcon.y, duration: 420, ease: 'Cubic.easeIn', delay: 120 },
        ],
        onComplete: () => {
          const sp = this.add.sprite(r.x, r.y, 'ui', 'sparkle_0').setDepth(25).play('sparkle');
          sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
          r.destroy();
          added++;
          this.rings += added === n ? amount - Math.round(per) * (n - 1) : Math.round(per);
          if (added === n) audio.sfx('countdone', { volume: 0.8 });
          else audio.sfx('ringcollect', { volume: 0.5, throttle: 70 });
          this.ringText.setText(`${this.rings}`);
        },
      });
    }
  }

  /** Emerald verschijnt waar de boss ontplofte en vliegt naar zijn slot in de HUD. */
  private async awardEmerald(x: number, y: number) {
    const color = EMERALDS[this.emeralds];
    const slot = this.emeraldIcon;
    this.emeralds++;
    const e = this.add.sprite(x, y, 'emeralds').setDepth(26).setScale(0);
    e.play(`emerald_${color}`);
    await this.tween({ targets: e, scale: 3, y: y - 20, duration: 400, ease: 'Back.easeOut' });
    audio.sfx('emeraldget');
    this.burst(e.x, e.y, 0xffffff, 16);
    await this.say(`${this.player.name} got the ${color[0].toUpperCase() + color.slice(1)} Chaos Emerald!`, 300);
    await this.tween({ targets: e, x: slot.x, y: slot.y, scale: 1, duration: 500, ease: 'Cubic.easeInOut' });
    e.destroy();
    this.updateEmeraldCounter();
    this.burst(slot.x, slot.y, 0xffffff, 8);
    audio.sfx('ringchime');
    await this.say(`The Chaos Emerald shares its power: {e}bench EXP +${Math.round(EMERALD_EXP_BONUS * 100)}%{/}!`, 450);
    if (this.emeralds === EMERALDS.length) await this.say('All 7 Chaos Emeralds collected!', 600);
  }

  /** Zone-titel die erin schuift aan het begin van een zone. */
  // ---------------------------------------------------------------- party
  /** Kleine hoofdjes van je team boven het portret; de actieve is fel, KO is donker. */
  /** de hoofdjes van je team even weg (bij de vraag "Will you switch characters?") */
  private headsAway = false;
  /** Hoofdjes weg of terug, met een korte fade (alleen in een solo-gevecht staan ze er; in een duo nooit). */
  private async fadeHeads(away: boolean) {
    if (away) {
      const shown = this.partyHeads.filter(h => h.visible);
      if (shown.length) await this.tween({ targets: shown, alpha: 0, duration: 150 });
      this.headsAway = true;
      this.refreshPartyHeads();
      return;
    }
    this.headsAway = false;
    this.refreshPartyHeads();
    for (const h of this.partyHeads) if (h.visible) { const a = h.alpha; h.setAlpha(0); this.tweens.add({ targets: h, alpha: a, duration: 150 }); }
  }
  private refreshPartyHeads() {
    if (this.bombing) return;   // (dan is elke held even `player`; daarna komen ze in één keer goed)
    const at = this.headsAt();
    this.partyHeads.forEach((img, i) => {
      const f = this.party[i];
      img.setVisible(!!f && this.party.length > 1 && !this.duo && !this.headsAway);
      if (!f) return;
      img.setFrame(`head_${f.def.id}`).setPosition(at.x + i * 18, at.y);
      if (f.fainted) img.setTint(0x30344a).setAlpha(0.8);
      // (in de vuist van de Egg Saucer)
      else if (f.held) img.setTint(0xff6a4a).setAlpha(0.9);
      else img.clearTint().setAlpha(f === this.player ? 1 : 0.6);
      if (this.rewardLayer) img.setAlpha(0);
      if (this.stage) img.setData('a', img.alpha).setAlpha(img.alpha * this.headsDim);
    });
  }

  /** Regel voor een teamgenoot in een keuze-lijstje: hoofdje, level, Boost en HP. */
  private partyRow(f: Fighter, disabled: boolean): ChoiceRow {
    return { label: `${f.name} Lv.${f.level}`, right: f.fainted ? 'KO' : `${f.hp}/${f.maxHp}`, head: `head_${f.def.id}`, disabled, boost: f.boost, fighter: f };
  }

  /** Zes blokjes Boost (vol = goud), zoals in je info-box. */
  private boostPips(x: number, y: number, boost: number, dim = false, step = 6) {
    const g = this.add.graphics().setAlpha(dim ? 0.45 : 1);
    for (let i = 0; i < MAX_BOOST; i++) {
      g.fillStyle(HUD.outline).fillRect(x + i * step, y, step - 1, 6);
      g.fillStyle(i < boost ? (boost >= MAX_BOOST ? HUD.pipFull : HUD.pip) : HUD.pipEmpty).fillRect(x + i * step + 1, y + 1, step - 3, 4);
    }
    return g;
  }

  /** Keuze-lijstje rechts boven het tekstvak. Geeft de gekozen index terug, of -1 bij X (als dat mag). */
  private choose(title: string, rows: ChoiceRow[], cancel: boolean): Promise<number> {
    this.endChoice();
    this.cmdLayer.setVisible(false);
    this.fightLayer.setVisible(false);
    this.pointer.setVisible(false);
    this.msg.setVisible(true).setText(title);
    this.menu = 'choice';
    this.choiceRows = rows;
    this.choiceCancel = cancel;
    this.partyUi = undefined;
    // elke nieuwe vraag zijn eigen pauze (ook direct na een vorige vraag, en ook voor de muis)
    const noLock = !!(window as unknown as { __noInputLock?: boolean }).__noInputLock;
    this.choiceReadyAt = performance.now() + (noLock ? 0 : HOLD_MS);
    this.screenSig = '';
    // een keuze uit je team: het party-scherm met kaarten (Sonic Heroes-stijl)
    if (rows.some(r => r.fighter)) return this.partyCards(title, rows, cancel);
    if (rows.length === 2) return this.choiceButtons(rows);
    const rowH = controls.look === 'touch' ? 22 : rows.some(r => r.head) ? 20 : 15;
    const boost = rows.some(r => r.boost !== undefined);
    // breed genoeg voor de langste regel (8 px per letter + cursor en rand)
    const longest = Math.max(...rows.map(r => r.label.length)) * 8 + 32;
    const w = boost ? 262 : rows.some(r => r.head) ? 210 : Math.max(90, longest), h = rows.length * rowH + 12;
    const x = W - w - 8, y = PANEL_Y - h - 4;
    const c = this.add.container(0, 0).setDepth(46);
    const g = this.add.graphics();
    sonicPanel(g, x, y, w, h, 'blue', 0.97);
    c.add(g);
    this.choiceTexts = rows.map((r, i) => {
      const ry = y + 6 + i * rowH + (rowH - 8) / 2;
      let tx = x + 18;
      if (r.head) { c.add(this.add.image(tx, ry + 4, 'ui', r.head).setOrigin(0, 0.5).setAlpha(r.disabled ? 0.4 : 1)); tx += 20; }
      const t = this.add.text(tx, ry, r.label, { fontFamily: FONT, fontSize: '8px', color: r.disabled ? HUD.muted : '#ffffff' });
      const hit = this.add.zone(x, y + 6 + i * rowH, w, rowH).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'choice' && !r.disabled && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); } });
      hit.on('pointerdown', () => { if (this.menu === 'choice') this.pickChoice(i); });
      c.add([t, hit]);
      if (r.right) c.add(this.add.text(x + w - 10, ry, r.right, { fontFamily: FONT, fontSize: '8px', color: r.disabled ? HUD.muted : '#cfd6ee' }).setOrigin(1, 0));
      // Boost-meter van die teamgenoot (6 blokjes) tussen naam en HP
      if (r.boost !== undefined) c.add(this.boostPips(x + w - 108, ry + 1, r.boost, r.disabled));
      return t;
    });
    this.choiceLayer = c;
    this.cursor = Math.max(0, rows.findIndex(r => !r.disabled));
    this.refreshChoice();
    return new Promise(res => { this.choiceResolve = res; });
  }

  /** Een vraag met twee antwoorden (Yes / No): twee knoppen rechtsonder, op de plek van Fight en Party. */
  private choiceButtons(rows: ChoiceRow[]): Promise<number> {
    const c = this.choiceLayer = this.add.container(0, 0).setDepth(46), g = this.add.graphics(), w = 168, h = 16;
    // (wat daar eventueel nog staat, zoals het team in het reward-scherm, ligt eronder)
    const bg = this.add.graphics();
    bg.fillGradientStyle(HUD.blueTop, HUD.blueTop, HUD.blueBottom, HUD.blueBottom, 1).fillRect(296, PANEL_Y + 7, W - 296, H - PANEL_Y - 7);
    c.add([bg, g]);
    const at = (i: number) => ({ x: 300 - i * 4, y: PANEL_Y + 9 + i * 19 });
    this.choiceTexts = rows.map((r, i) => {
      const { x, y } = at(i);
      const t = this.add.text(x + 3 + w / 2, y + 4, r.label, { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(0.5, 0);
      const hit = this.add.zone(x - 4, i ? PANEL_Y + 27 : PANEL_Y + 3, W - x + 4, i ? H - PANEL_Y - 27 : 24).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'choice' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); } });
      hit.on('pointerdown', () => { if (this.menu === 'choice') this.pickChoice(i); });
      c.add([t, hit]);
      return t;
    });
    const refresh = () => {
      g.clear();
      const ready = !!(window as unknown as { __noInputLock?: boolean }).__noInputLock || this.holdReady();
      this.choiceTexts.forEach((t, i) => {
        const dark = !!rows[i].hold && !ready, sel = i === this.cursor && !dark, { x, y } = at(i);
        glass(g, x, y, w, h, sel, 6);
        outline(t.setColor(dark ? '#4a5888' : sel ? KIT.textNavy : '#ffffff'), '#0a0a30', sel ? 0 : 3);
      });
    };
    this.cursor = 0;
    this.partyUi = { refresh };
    refresh();
    return new Promise(res => { this.choiceResolve = res; });
  }

  /** PICK (en BACK) rechts in de onderbalk van een kaarten-scherm. */
  private pickKeys(back: boolean) { return keyBar(this, W - 14, 245, [{ k: 'z', label: 'PICK' }, ...(back ? [BACK] : [])], { align: 'right', up: 8, down: 12 }); }
  /** Op een kaart tikken of klikken. */
  private tapChoice(p: Phaser.Input.Pointer, i: number) {
    if (this.menu !== 'choice') return;
    if (onlyPicks(p, this.cursor === i) && !this.choiceRows[i]?.disabled) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); return; }
    this.pickChoice(i);
  }

  private refreshChoice() {
    if (this.partyUi) { this.partyUi.refresh(); return; }
    const t = this.choiceTexts[this.cursor];
    if (!t) return;
    this.pointer.setDepth(47);
    this.movePointer(t.x - (this.choiceRows[this.cursor].head ? 31 : 11), t.y, 'choice');
    this.pointer.setVisible(true);
  }

  private moveChoice(d: number) {
    const n = this.choiceRows.length;
    let i = this.cursor;
    for (let step = 0; step < n; step++) {
      i = Phaser.Math.Wrap(i + d, 0, n);
      if (!this.choiceRows[i].disabled) break;
    }
    if (i !== this.cursor) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); }
  }

  private pickChoice(i: number) {
    if (this.choiceRows[i]?.disabled) { audio.sfx('errorclick'); return; }
    // donker (nog niet klaar), of blijven spammen: niks doen
    const noLock = (window as unknown as { __noInputLock?: boolean }).__noInputLock;
    if (this.choiceRows[i]?.hold && !noLock && !this.holdReady(performance.now() - this.lastConfirmPress < 50)) return;
    // gewone vragen: niet in de eerste 650 ms (de muis gaat niet langs de toetsen-pauze)
    if (!noLock && !this.choiceRows.some(r => r.hold) && performance.now() < this.choiceReadyAt) return;
    audio.sfx('confirm');
    this.endChoice(i);
  }

  private endChoice(result?: number) {
    this.partyUi = undefined;
    this.choiceLayer?.destroy();
    this.choiceLayer = undefined;
    this.pointer.setDepth(35);
    const res = this.choiceResolve;
    this.choiceResolve = undefined;
    if (this.menu === 'choice') this.menu = 'busy';
    if (res && result !== undefined) res(result);
  }

  /**
   * Party-scherm (Sonic Heroes-stijl): per teamgenoot een grote schuine kaart in zijn eigen kleur met hem erin,
   * zijn naam, level, HP en Boost. Wie je niet kunt kiezen staat grijs met de reden (KO, IN BATTLE, FULL HP).
   * Extra keuzes (Never mind, Keep in bag) staan als knop onderin. Werkt met dezelfde cursor en toetsen als het lijstje.
   */
  private partyCards(title: string, rows: ChoiceRow[], cancel: boolean): Promise<number> {
    const c = this.add.container(0, 0).setDepth(46);
    for (const o of [...this.pops, this.lastCallout?.c]) if (o?.active) o.setVisible(false);
    c.add(this.add.rectangle(0, 0, W, H, 0x05061a, 0.8).setOrigin(0).setInteractive());
    const banner = titleBanner(this, 'PARTY', KIT.blue, KIT.blueDark);
    c.add([banner.g, banner.t]);
    const colors = HERO_COLORS;
    const fighters = rows.map((r, i) => ({ r, i })).filter(x => x.r.fighter);
    const extras = rows.map((r, i) => ({ r, i })).filter(x => !x.r.fighter);
    const cw = 130, gap = 22, x0 = Math.round((W - (fighters.length * (cw + gap) - gap)) / 2) - 8, y0 = 56;
    const cards = fighters.map(({ r, i }, k) => {
      const f = r.fighter!;
      const [c1, c2] = colors[f.def.id] ?? [KIT.blue, KIT.blueDark];
      const card = this.add.container(x0 + k * (cw + gap), y0);
      const g = this.add.graphics();
      const spr = this.add.sprite(74, 112, f.def.atlas).setOrigin(0.5, 1).setScale(f.def.scale).setFlipX(true).play(f.anim(f.fainted ? 'hurt' : 'idle'));
      const nb = this.add.graphics();
      const nbCol = this.barPlate(nb, 6, 118, 120, 18, 6, (HERO_COLORS[f.def.id] ?? [KIT.blue])[0]);
      const name = centerIn(text(this, 0, 0, f.name.toUpperCase(), nbCol.col, 8, nbCol.stroke, 3), 6, 118, 120, 18, 6);
      const bar = this.add.graphics();
      boldBar(bar, 18, 144, 98, f.hp / f.maxHp, f.hp / f.maxHp > 0.5 ? 0x4ade5a : f.hp / f.maxHp > 0.2 ? KIT.gold : KIT.red);
      // HP met de max erbij; bij een lang getal (LV 60, 219/219) zonder spatie na LV, anders raken ze elkaar
      const hpText = f.fainted ? 'KO' : `${f.hp}/${f.maxHp}`;
      const lv = text(this, 16, 154, `LV${hpText.length + String(f.level).length > 8 ? '' : ' '}${f.level}`, KIT.textGold, 8, '#000000', 3);
      const hp = text(this, 117, 154, hpText, KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      for (let b = 0; b < MAX_BOOST; b++) {
        bar.fillStyle(KIT.ink).fillRect(44 + b * 13, 4, 11, 7);
        bar.fillStyle(b < f.boost ? (f.boost >= MAX_BOOST ? KIT.gold : KIT.cyan) : 0x20304a).fillRect(45 + b * 13, 5, 9, 5);
      }
      card.add([g, spr, nb, name, bar, lv, hp]);
      // statussen en verlaagde stats blijven aan hem hangen (ook op de bank): als tagjes bovenin de kaart
      const tags = f.fainted ? undefined : this.ailmentTags(f, 16, 20, 108);
      if (tags) card.add(tags);
      // waarom je hem niet kunt kiezen
      if (r.disabled) {
        const why = f.fainted ? 'KO' : /chip/i.test(title) && f.spinChip ? 'ALREADY USED' : f.hp >= f.maxHp && /heal|for who/i.test(title) ? 'FULL HP' : f.held ? 'GRABBED' : f === this.player || (this.duo && this.heroSlots.some(sl => sl.f === f && !sl.gone)) ? 'IN BATTLE' : '';
        spr.setTint(0x6a7090);
        if (why) {
          const wg = this.add.graphics();
          // (geen zwarte balk: een grijze Heroes-plaat, rood bij KO, oranje in de vuist van de Egg Saucer. Onder de tagjes: bij vijf of meer zijn dat drie rijen)
          const wy = Math.max(55, 22 + 15 * (tags?.getData('rows') ?? 0)), [top, low] = f.fainted ? [KIT.red, KIT.redDark] : why === 'GRABBED' ? [KIT.orange, KIT.orangeDark] : [0x6a7090, 0x2a2e40];
          bold(wg, 17, wy, 112, 18, top, low, 6);
          card.add([wg, centerIn(text(this, 0, 0, why, KIT.text, 8, '#000000', 3), 17, wy, 112, 18, 6)]);
        }
      }
      const hit = this.add.zone(0, 0, cw + 18, 170).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'choice' && !r.disabled && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); } });
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapChoice(p, i));
      card.add(hit);
      c.add(card);
      // binnenkomen: van onderen, kort na elkaar
      card.y = y0 + 40; card.setAlpha(0);
      this.tweens.add({ targets: card, y: y0, alpha: 1, duration: 200, delay: k * 50, ease: 'Back.easeOut' });
      return { i, card, g, c1, c2, disabled: !!r.disabled };
    });
    // onderbalk: de vraag links, de toetsen rechts; extra keuzes als knoppen erboven
    const bar = bottomBar(this, `> ${title.replace(/\n/g, ' ').toUpperCase()}`, '', 232);
    c.add([bar.g, bar.l, bar.r]);
    // extra keuzes (Never mind, Keep in bag) rechts in de onderbalk, de knoppen maken dan plaats
    if (!extras.length) c.add(this.pickKeys(cancel));
    const extraUi = extras.map(({ r, i }, k) => {
      const ex = this.add.container(W - 140 - k * 132, 243);
      const g = this.add.graphics();
      const t = text(this, 66, 6, r.label.toUpperCase(), r.disabled ? '#8088a0' : KIT.textInk).setOrigin(0.5, 0);
      const hit = this.add.zone(0, 0, 136, 20).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.menu === 'choice' && !r.disabled && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshChoice(); } });
      hit.on('pointerdown', () => { if (this.menu === 'choice') this.pickChoice(i); });
      ex.add([g, t, hit]);
      c.add(ex);
      return { i, ex, g, disabled: !!r.disabled };
    });
    this.choiceLayer = c;
    this.choiceTexts = [];
    this.cursor = Math.max(0, rows.findIndex(r => !r.disabled));
    // de gekozen kaart staat hoger met een gouden rand; de rest een zwarte rand
    const refresh = () => {
      cards.forEach(k => {
        const sel = k.i === this.cursor;
        k.g.clear();
        slant(k.g, -3, -3, cw + 6, 176, 18, sel ? KIT.gold : KIT.ink);
        slant(k.g, 0, 0, cw, 170, 18, k.c1, k.c2);
        k.g.fillStyle(0xffffff, 0.08);
        for (let x = 0; x < cw + 18; x += 10) k.g.fillTriangle(x + 18, 0, x + 23, 0, x + 5, 170);
        k.g.fillStyle(0xffffff, 0.3).fillRect(19, 1, cw - 4, 1);
        k.card.setAlpha(k.disabled ? 0.6 : 1);
        (k.card.getData('lift') as Phaser.Tweens.Tween | undefined)?.stop();
        k.card.setData('lift', this.tweens.add({ targets: k.card, y: y0 - (sel ? 8 : 0), duration: 110, ease: 'Cubic.easeOut' }));
      });
      extraUi.forEach(e => { e.g.clear(); slab(e.g, 0, 0, 120, 18, e.i === this.cursor); e.ex.setAlpha(e.disabled ? 0.6 : 1); });
    };
    this.partyUi = { refresh };
    refresh();
    audio.sfx('whoosh', { volume: 0.35 });
    return new Promise(res => { this.choiceResolve = res; });
  }

  /**
   * Tagjes voor wat er aan een character hangt: het sneeuwvlokje van Twinkle Snow, STN / FRZ / PSN met de beurten, en (in het veld) elke
   * verlaagde stat.
   * Linksboven = (x, y), in rijen van max `w` breed.
   */
  private ailmentTags(f: Fighter, x: number, y: number, w: number) {
    const c = this.add.container(0, 0);
    const tags: Phaser.GameObjects.Container[] = [];
    // hoe lang hij nog heeft voor hij bevriest, ook op de bank (tussen het level en de HP viel het vlokje over een HP van 3 cijfers heen)
    if (this.zoneIs('frostbite') && this.zoneOn(f)) {
      const frost = new FrostBadge(this);
      frost.set(f.cold);
      tags.push(frost.root.setData('w', 26).setData('frost', true));
    }
    if (f.iced > 0) tags.push(statusTag(this, 'ICE', f.iced));
    if (f.stun > 0) tags.push(statusTag(this, 'STN', f.stun));
    if (f.frozen > 0) tags.push(statusTag(this, 'FRZ', f.frozen));
    if (f.poison > 0) tags.push(statusTag(this, 'PSN', f.poison));
    // stat stages alleen voor wie in het veld staat (de bank heeft ze niet: wisselen zet ze op 0)
    const onField = f === this.player || (this.duo && this.heroSlots.some(sl => sl.f === f && !sl.gone));
    // (de Blizzard haalt ACC van je hele team af, ook van de bank: daar staat hoeveel het samen is)
    const snow = f.field.acc < 0 ? f.stage('acc') : 0;
    if (onField) for (const k of ['atk', 'def', 'spd', 'acc'] as StageKey[]) if (f.stages[k] < 0 && !(k === 'acc' && snow)) tags.push(statTag(this, k.toUpperCase(), f.stages[k]));
    if (snow < 0) tags.push(statTag(this, 'ACC', snow, `${snow}`));
    // eerst in rijen verdelen, dan elke rij gecentreerd in de breedte `w`
    const rows: Phaser.GameObjects.Container[][] = [[]];
    let used = 0;
    for (const t of tags) {
      const tw = t.getData('w') as number;
      if (used + tw > w && rows[rows.length - 1].length) { rows.push([]); used = 0; }
      rows[rows.length - 1].push(t);
      used += tw + 2;
    }
    rows.forEach((row, r) => {
      const total = row.reduce((n, t) => n + (t.getData('w') as number), 0) + 2 * (row.length - 1);
      let cx = x + (w - total) / 2;
      const cy = y + r * 15;
      for (const t of row) {
        const tw = t.getData('w') as number;
        // (statusTag: het vlak begint bij x-6 en y-2; statTag staat gecentreerd rond 0)
        const status = t.getData('num') !== undefined;
        c.setData('rows', r + 1);
        if (t.getData('frost')) t.setPosition(cx + 12, cy + 6);
        else t.setPosition(status ? cx + 6 : cx + tw / 2, status ? cy + 2 : cy + 6.5);
        c.add(t);
        cx += tw + 2;
      }
    });
    return c;
  }

  /** Lijstje van je team. `allowActive` = ook wie er nu staat kiezen (bijv. bij inruilen). */
  /** Revive: kies een KO-teamgenoot (de anderen staan grijs). `extra` = bijv. "Keep in bag". */
  private pickReviveTarget(title: string, cancel: boolean, extra?: ChoiceRow): Promise<number> {
    const rows = this.party.map(f => this.partyRow(f, !f.fainted));
    if (extra) rows.push(extra);
    return this.choose(title, rows, cancel);
  }

  /** Chao Cheer: kies wie er geneest wordt (Cream zelf of iemand op de bank). */
  private async pickHealTarget(move: MoveDef) {
    const rows = this.party.map(f => this.partyRow(f, f.fainted));
    const i = await this.choose(`Heal who?`, rows, true);
    if (i < 0) { this.openFight(); return; }
    this.runTurn(move, this.party[i]);
  }

  private pickTeammate(title: string, cancel: boolean, allowActive = false, extra?: ChoiceRow): Promise<number> {
    const rows = this.party.map(f => this.partyRow(f, !allowActive && (f.fainted || f.held || f === this.player)));
    if (extra) rows.push(extra);
    return this.choose(title, rows, cancel);
  }

  /**
   * Uit het veld: alle stat stages terug naar 0, verhoogd én verlaagd (zoals in Pokémon). Statussen (stun, gif, ijs)
   * gaan wel mee naar de bank. Lucky Swing (Amy) houdt haar ATK, Shadow met Inhibitor Rings al zijn verhogingen.
   */
  private dropStages(f: Fighter) {
    f.stages = stagesAfterSwitch(f, f.def.id === 'shadow' && this.hasRelic('inhibitorRings'));
    if (f.fainted) f.critUp = 0;
    f.glovesDef = 0;
  }

  /** Iemand anders in het veld zetten. Stat stages van wie eruit gaat worden gereset (zoals in Pokémon). `enter` = hij komt niet aanrennen, maar op een eigen manier op zijn plek. */
  private async switchTo(next: Fighter, resetStages = true, gust = false, enter?: () => Promise<void>) {
    this.waveFighters.add(next);
    const prev = this.player;
    if (prev === next) return;
    // (Hyper Eggrobo: van dichtbij, dan loopt hij echt het beeld uit)
    if (this.stage) { if (!this.fisted) { this.heroHome = { ...UNDER }; this.hopX = UNDER.x; } this.stage.go(this.fisted ? 'front' : 'close', 350); }
    const out = this.stage && !this.fisted ? 60 : -60;
    this.log.swap(prev, next, gust ? 'blown away' : prev.fainted ? 'KO' : '');
    // Lucky Swing (Amy): ze houdt haar ATK-verhogingen als ze wisselt (niet als ze KO is)
    if (resetStages) this.dropStages(prev);
    // (stun, gif en ijs gaan mee naar de bank)
    prev.windup = '';
    prev.guarding = false;
    prev.dodged = false;
    // (wisselen of KO: Super Sonic is voorbij)
    if (prev.form) { prev.leaveForm(); if (!prev.fainted) this.hero.play(prev.anim('idle')); }
    // Music Plant: wie wisselt is zijn verzamelde noten kwijt (Encore alleen zonder wisselen)
    prev.notes = []; prev.encore = false; prev.note = undefined; this.encoreNow.delete(prev);
    // Ice Paradise: wie erin komt mag alles weer
    next.lastMove = '';
    if (gust) {
      // Sky Canyon: de windstoot blaast hem tollend het beeld uit
      // (in paniek: de hurt-pose, en eerst even tegen de wind in hangen)
      this.hero.play(prev.anim('hurt'));
      await this.tween({ targets: this.hero, x: this.hero.x + 6, angle: 12, duration: 160, ease: 'Sine.easeOut' });
      await this.tween({ targets: this.hero, x: -80, y: this.hero.y - 70, angle: -540, alpha: 0, duration: 620, ease: 'Quad.easeIn' });
      this.hero.setAngle(0);
    } else if (!prev.fainted) {
      await this.say(`Come back, ${prev.name}!`, 150);
      await this.tween({ targets: this.hero, x: out, alpha: 0, duration: 220, ease: 'Quad.easeIn' });
    } else {
      await this.tween({ targets: this.hero, alpha: 0, duration: 250 });
    }
    this.player = next;
    this.lastMove = 0;
    this.hero.setTexture(next.def.atlas).setScale(next.def.scale).setFlipX(true).clearTint()
      .setPosition(out, this.heroHome.y).setAlpha(1).play(next.anim('idle'));
    void this.goalSign(next.def.id);
    this.setBox(this.pBox, next, false);
    this.callIn(next.def.id);
    if (enter) { await enter(); this.hero.setX(this.heroHome.x); }
    else await this.tween({ targets: this.hero, x: this.heroHome.x, duration: 260, ease: 'Quad.easeOut' });
    await this.say(`Go, ${next.name}!`, 300);
    await this.openGift(next);
    await this.takeHeat(next);
  }
  /** Shared Heat: de ATK die Knuckles achterliet gaat naar wie er nu in komt. */
  private async takeHeat(f: Fighter) {
    const n = this.relicState.heatGift ?? 0;
    if (!n || f.fainted || f.def.id === 'knuckles') return;
    this.relicState.heatGift = 0;
    await heatCatch(this, this.sprOf(f), this.bodyHeight(this.sprOf(f)));
    this.popWord(f, 'SHARED HEAT!', '#ff8a3a');
    await this.changeStage(f, 'atk', n);
  }

  /** Cheer Hammer: zoveel ATK zit er in het cadeautje dat naast je staat (0 = geen cadeautje) */
  private gift = 0;
  private giftBox?: Phaser.GameObjects.Sprite;
  private async openGift(f: Fighter) {
    if (!this.gift || f.fainted) return;
    const by = this.gift, spr = this.sprOf(f), box = this.giftBox;
    this.gift = 0;
    this.giftBox = undefined;   // (vanaf nu is het doosje van de animatie, anders ruimt syncGift hem op)
    await giftOpen(this, spr, this.bodyHeight(spr), box);
    await this.changeStage(f, 'atk', by);
  }
  /** Het cadeautje naast je character: verschijnt en verdwijnt met `gift`. */
  private syncGift() {
    if (this.gift && !this.giftBox) this.giftBox = giftStand(this, this.heroHome);
    else if (!this.gift && this.giftBox) { this.giftBox.destroy(); this.giftBox = undefined; }
  }
  /** Lucky Card: de kaart die in de animatie omdraait (getrokken voor hij begint) */
  private card?: Card;
  private effectRng = () => this.effectRoll(true);

  /** Wie er het slechtst aan toe is, en waar die staat (daar vliegt de bloem heen). */
  private nurseSpot(p: Fighter) {
    const f = this.party.includes(p) ? this.party.filter(x => !x.fainted && x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] : undefined;
    if (!f) return undefined;
    if (f === this.player || (this.duo && this.heroSlots.some(sl => sl.f === f && !sl.gone))) return this.center(this.sprOf(f));
    return this.headSpot(f) ?? { x: -16, y: this.sprOf(p).y - 60 };
  }
  /** Flower Toss: de teamgenoot met de minste HP geneest een beetje. */
  private async nurse(att: Fighter, part: number) {
    const f = this.party.filter(x => !x.fainted && x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!f) return;
    const h = Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * part * this.healFactor()));
    f.hp += h;
    att.healCount++;
    const field = f === this.player || (this.duo && this.heroSlots.some(sl => sl.f === f && !sl.gone)), icon = this.headSpot(f);
    if (field) { const spr = this.sprOf(f); hearts(this, spr.x, spr.y - this.bodyHeight(spr) * 0.6, 4, 0x7cf07c); this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c'); void this.setBox(this.boxOf(f), f, true); }
    else if (icon) { this.popNumber(icon.x, icon.y - 12, `+${h}`, '#7cf07c'); hearts(this, icon.x, icon.y - 8, 3, 0x7cf07c); }
    audio.sfx('heal1', { volume: 0.4 });
    this.refreshPartyHeads();
    await this.wait(250);
    await this.onHealed(f, h);
  }
  /** Een heal voor het hele team tegelijk, ook op de bank (Team Twirl). */
  private async healTeam(part: number) {
    const healed = this.party.filter(f => !f.fainted && f.hp < f.maxHp);
    const field = this.duo ? this.aliveHeroSlots().map(sl => sl.f) : [this.player];
    for (const f of healed) {
      const h = Math.min(f.maxHp - f.hp, Math.ceil(f.maxHp * part * this.healFactor()));
      f.hp += h;
      const icon = this.headSpot(f);
      if (field.includes(f)) {
        const spr = this.sprOf(f);
        hearts(this, spr.x, spr.y - this.bodyHeight(spr) * 0.6, 5, 0x7cf07c);
        this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c');
        void this.setBox(this.boxOf(f), f, true);
      } else if (icon) this.popNumber(icon.x, icon.y - 12, `+${h}`, '#7cf07c');
    }
    if (!healed.length) return;
    this.player.healCount++;
    audio.sfx('heal1', { volume: 0.6 });
    this.refreshPartyHeads();
    await this.wait(400);
    await this.onHealedTeam(healed);
  }

  /** Wat wie erin komt meekrijgt: de verhoogde stats van de gebruiker (Baton Dash) of die van de vijand (Magic Hand). */
  private handsOver(att: Fighter, move: MoveDef) {
    const out = move.baton ? raisesOf(att) : move.stealRaises ? this.stolen : [];
    this.stolen = [];
    return out;
  }
  /** Magic Hand zonder wissel (niemand op de bank): Tails houdt de gestolen stats zelf. */
  private async keepStolen(att: Fighter, move: MoveDef) {
    const got = this.handsOver(att, move);
    if (move.stealRaises && !att.fainted) for (const [k, v] of got) await this.changeStage(att, k, v);
  }
  /** de verhoogde stats die Magic Hand net te pakken kreeg */
  private stolen: Array<[StageKey, number]> = [];
  /** Spare Battery: welke teamgenoot de batterij krijgt (gekozen voor de animatie begint, want die gooit hem naar zijn hoofdje) */
  private batteryFor?: Fighter;
  private pickBattery(att: Fighter) {
    const open = this.party.filter(f => f !== att && !f.fainted && !f.held && f.boost < MAX_BOOST);
    const bench = this.duo ? open.filter(f => !this.heroSlots.some(sl => sl.f === f && !sl.gone)) : open;
    return Phaser.Utils.Array.GetRandom(bench.length ? bench : open) as Fighter | undefined;
  }

  /** Kiest wie de batterij krijgt, en geeft de plek van zijn hoofdje (daar vliegt hij heen). */
  private mateIcon(att: Fighter) {
    this.batteryFor = this.pickBattery(att);
    if (!this.batteryFor) return undefined;
    // (in een duo zijn de hoofdjes weg: dan gooit hij hem links uit beeld, naar de bank)
    return this.headSpot(this.batteryFor) ?? { x: -16, y: this.sprOf(att).y - 60 };
  }

  /** Baton Dash / Magic Hand: wie erin komt krijgt de verhoogde stats van Sonic of van de vijand. */
  private async batonPass(to: Fighter, raises: Array<[StageKey, number]>, magic = false) {
    const spr = this.sprOf(to);
    if (magic) await magicGift(this, spr, this.bodyHeight(spr)); else await batonCatch(this, spr, 1, this.bodyHeight(spr) * 0.5);
    this.popWord(to, magic ? 'A GIFT!' : 'BATON PASS!', '#ffd23a');
    await this.wait(250);
    for (const [k, v] of raises) await this.changeStage(to, k, v);
  }

  /** Transform-ultimate (Super Sonic): hij blijft een paar beurten in die vorm, en krijgt er elke beurt een stat bij. */
  private async doTransform(att: Fighter, move: MoveDef) {
    const isPlayer = att === this.player;
    const spr = isPlayer ? this.hero : this.foe, home = isPlayer ? this.heroHome : this.foeHome;
    const form = FORMS[move.form!];
    await cutIn(this, move.form === 'superShadow' ? 'shadowbase' : att.def.id, move.name);
    this.setActionSpeed(spr);
    const debris = this.orbits.get(spr);
    if (debris) debris.hold = true;
    await (move.form === 'espSilver' ? espTransform : move.form === 'superShadow' ? superShadowTransform : superSonicTransform)({ scene: this, s: spr, home, dir: isPlayer ? 1 : -1, debris, onSuper: () => { att.enterForm(move.form!); this.formFresh.add(att); } });
    this.setActionSpeed(null);
    if (debris) debris.hold = false;
    spr.play(att.anim('idle'));
    for (const [k, v] of Object.entries(form.raises)) await this.changeStage(att, k as StageKey, v);
    this.setBox(this.boxOf(att), att, false);
  }
  /** wie deze ronde pas veranderde (die ronde telt niet mee) */
  private formFresh = new Set<Fighter>();
  /** Einde van een ronde: de vorm loopt een beurt af, en zolang hij duurt komt er een stat bij. */
  private async tickForm(f: Fighter) {
    if (!f.form) return;
    if (this.formFresh.delete(f)) return;
    const form = FORMS[f.form];
    f.formTurns--;
    if (f.formTurns > 0 && !f.fainted && form.debris) { f.debris = MAX_DEBRIS; this.setBox(this.boxOf(f), f, false); }
    if (f.formTurns > 0 && !f.fainted) { for (const [k, v] of Object.entries(form.raises)) await this.changeStage(f, k as StageKey, v); return; }
    await this.endForm(f);
  }
  /** De Super-vorm is voorbij (beurten op, of een nieuwe zone): terug naar zijn gewone zelf. */
  private async endForm(f: Fighter) {
    if (!f.form) return;
    const spr = this.sprOf(f), shadow = f.form === 'superShadow', esp = f.form === 'espSilver', shown = !f.fainted && spr.active && (f === this.player || this.duo || f === this.enemy);
    f.leaveForm();
    this.formFresh.delete(f);
    if (shown) await (esp ? espEnd : shadow ? superShadowEnd : superSonicEnd)(this, spr, f.anim('idle'));
  }

  /** De omroeper roept wie erin komt, en die antwoordt zelf (Shadow heeft geen omroeper, alleen zijn "hmph"). */
  private callIn(id: string) {
    if (id === 'shadow') audio.voice('shadowhmph');
    else if (CAST.includes(id) && id !== 'rouge') audio.voices([`call_${id}`, `in_${id}`] as VoiceKey[], 0.9);
  }
  /** De kreet van wie er KO gaat, ook van een rival (Rouge blijft cool). */
  private koVoice(id: string) {
    if (id === 'rouge') audio.voice('rougewell');
    else if (id !== 'shadow' && CAST.includes(id)) audio.voice(`ko_${id}` as VoiceKey);
  }
  /** Het begin van een run: de omroeper telt af, met de cijfers groot in beeld. */
  private async raceCount() {
    if ((window as unknown as { __noInputLock?: boolean }).__noInputLock) return;
    for (const [word, key] of [['3', 'count3'], ['2', 'count2'], ['1', 'count1'], ['GO!', 'countgo']] as Array<[string, VoiceKey]>) {
      const go = key === 'countgo';
      audio.voice(key);
      if (go) audio.sfx('spinrelease', { volume: 0.6 });
      const t = markHud(text(this, W / 2, 104, word, go ? KIT.textGold : '#ffffff', 48, '#0a0a30', 12).setOrigin(0.5).setDepth(45).setScale(2.4).setAlpha(0));
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 130, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, scale: go ? 1.7 : 0.8, delay: go ? 480 : 360, duration: go ? 260 : 110, onComplete: () => t.destroy() });
      await this.wait(go ? 420 : 490);
    }
  }

  /** wie al neerging (in een duo komt de KO soms twee keer langs) */
  private downed = new WeakSet<Fighter>();
  /** Iemand van jouw team gaat neer: zijn kreet en zijn KO-animatie; in zijn Super-vorm breekt eerst alle kracht uit hem. */
  private async goDown(f: Fighter, spr: Phaser.GameObjects.Sprite) {
    const key = f.anim('ko');
    // (al gevallen: dan telt het ook niet nog een keer mee voor je rank)
    if (this.downed.has(f) && spr.anims.currentAnim?.key === key) return;
    if (this.party.includes(f)) this.rankKO();
    this.downed.add(f);
    this.koVoice(f.def.id);
    if (f.form) {
      const shadow = f.form === 'superShadow', esp = f.form === 'espSilver';
      f.leaveForm();
      this.formFresh.delete(f);
      if (esp) await espKO(this, spr); else await superKO(this, spr, shadow);
      // (hij ligt al: meteen het laatste frame)
      spr.play(f.anim('ko'));
      spr.anims.setProgress(1);
      await this.wait(250);
    } else spr.play(key);
  }

  /** Glove Punch: Tails wisselt meteen na zijn klap; wie erin komt vangt de rest van de beurt op. */
  private async pivotOut() {
    const alive = this.freeMates();
    await this.say(`${this.player.name} swaps out!`, 300);
    const next = alive.length > 1 ? this.party[await this.pickTeammate('Who comes in?', false)] : alive[0];
    await this.switchTo(next);
  }

  /** Mystic Melody: één keer per gevecht geen gratis beurt voor de vijand als je wisselt (5 gevechten, dan is hij op). */
  private freeSwitch() { return this.hasRelic('mysticMelody') && this.rv.melody && (this.relicState.melody ?? 0) < 5; }
  private async melodyToast() {
    this.rv.melody = false;
    this.relicState.melody = (this.relicState.melody ?? 0) + 1;
    const left = 5 - this.relicState.melody;
    this.relicFlash('mysticMelody');
    this.relicToast('mysticMelody', left > 0 ? `FREE SWITCH  ${left} LEFT` : 'FREE SWITCH  USED UP', left > 0 ? RICH.good : RICH.bad);
    await this.wait(500);
  }
  /** Party in het menu: wisselen midden in een gevecht kost je beurt (de vijand valt gratis aan). */
  private async switchInBattle() {
    if (this.party.length < 2) { this.errorTag('No teammates yet'); return; }
    if (this.gachaLock > 0) { this.errorTag(`Locked in: ${this.gachaLock} more turn${this.gachaLock > 1 ? 's' : ''}`); return; }
    if (!this.freeMates().length) { this.errorTag(this.noMate()); return; }
    const i = await this.pickTeammate('Switch to who?', true);
    if (i < 0) { this.openCommand(1); return; }
    await this.switchTo(this.party[i]);
    this.tut?.event('switched');
    if (this.freeSwitch()) { await this.melodyToast(); this.openCommand(1); return; }
    this.roundNo++;
    this.log.round();
    await this.foesAct();
    await this.endRound(1);
  }

  /** Je character is KO: volgende kiezen, of game over als niemand meer kan. */
  /** Welk bord er nu staat: een character-id, <id>_win (gewonnen) of egg (KO) */
  private signId = '';
  private signGen = 0;
  /**
   * Goal post naast je HP-box naar `to` draaien (character-id, 'egg' bij een KO, '<id>_win' na een overwinning):
   * half gedraaid, de zijkant, de achterkant, en dan de nieuwe kant, zoals de borden in Sonic.
   */
  private async goalSign(to: string, animate = true) {
    const s = this.pBox?.portrait;
    if (!s || to === this.signId) return;
    const from = this.signId;
    this.signId = to;
    const gen = ++this.signGen;
    if (!animate || !from || !this.pBox.root.visible) { s.setTexture(`goal_${to}`); return; }
    for (const k of [`goal_${from}_mid`, 'goal_thin', 'goal_back_mid', 'goal_back', 'goal_back_mid', 'goal_thin', `goal_${to}_mid`]) {
      if (gen !== this.signGen || !s.active) return;
      s.setTexture(k);
      await this.wait(45);
    }
    if (gen !== this.signGen || !s.active) return;
    s.setTexture(`goal_${to}`);
    this.tweens.add({ targets: s, scaleY: { from: 0.88, to: 1 }, duration: 240, ease: 'Back.easeOut' });
  }

  private async handleFaint(): Promise<boolean> {
    this.player.runDowns++;
    if (this.enemy) this.defeatedBy = this.stage ? 'Hyper Eggrobo' : this.who(this.enemy);
    await this.goDown(this.player, this.hero);
    // het bord draait naar Eggman
    void this.goalSign('egg');
    this.refreshPartyHeads();
    // (Egg Saucer: staat er niemand anders meer, dan laat de hand vallen wie erin zit)
    const free = this.freeMates(), hung = free.length ? [] : this.party.filter(f => f.held && !f.fainted), alive = free.length ? free : hung;
    if (!alive.length) { await this.loseRun(); return false; }
    await this.say(`${this.player.name} is down!`, 400);
    if (hung.length) { handOpens(this.enemy.rule!, this.party); await this.letGo(`Nobody else can fight, so the hand drops {g}${this.names(hung)}{/}!`); }
    await this.tip('ko');
    let next = alive[0];
    if (alive.length > 1) next = this.party[await this.pickTeammate('Who goes next?', false)];
    await this.switchTo(next);
    return true;
  }

  /**
   * EXP voor de rest van het team: wie deze wave meevocht de volle EXP, de bank een deel (Exp. Share). KO-teamleden
   * krijgen niks. Alleen een level-up meldt zich, met een kaartje rechts (levelCard), zoals in PokeRogue.
   */
  private async teamExp(exp: number) {
    const fought = this.party.filter(f => f !== this.player && !f.fainted && this.waveFighters.has(f));
    const bench = this.party.filter(f => f !== this.player && !f.fainted && !this.waveFighters.has(f));
    // Exp. Share plus 5% per Chaos Emerald
    const rate = benchExpRate(this.expShare, this.emeraldPower(), this.buffs.shareUp);
    const share = Math.max(1, Math.floor(exp * rate));
    const gains: Array<[Fighter, number]> = [...fought.map(f => [f, exp] as [Fighter, number]), ...(rate > 0 ? bench.map(f => [f, share] as [Fighter, number]) : [])];
    for (const [f, amount] of gains) {
      const before = f.level;
      if (f.gainExp(amount, this.levelCap())) await this.levelCard(f, before);
    }
    if (gains.length) this.refreshPartyHeads();
    if (this.party.some(f => f.level >= this.levelCap())) await this.tip('cap');
  }

  /**
   * Level-up: een kaartje rechts met het oude en nieuwe level. Gaat hij daarmee over ULTIMATE_LEVEL, dan volgt het
   * ultimate-kaartje. `sound` uit voor je actieve fighter: zijn EXP-balk speelt het level-up-geluid al.
   */
  private async levelCard(f: Fighter, from: number, sound = true) {
    await this.heroCard(f, 'LEVEL UP!', [f.name.toUpperCase(), `Lv ${from} > ${f.level}`], { sound: sound ? 'levelup' : undefined });
    const ult = f.ultId;
    if (ult && from < ULTIMATE_LEVEL && f.level >= ULTIMATE_LEVEL) await this.ultimateCard(f, MOVES[ult]);
  }

  /** Ultimate vrijgespeeld (op ULTIMATE_LEVEL): gouden rand, flits en langer in beeld. */
  private ultimateCard(f: Fighter, move: MoveDef) {
    this.cameras.main.flash(300, 255, 230, 120);
    return this.heroCard(f, 'NEW ULTIMATE!', [f.name.toUpperCase(), move.name], { gold: true, wide: true, sound: 'confirm2', hold: 1700 });
  }

  /** Iedereen die sinds `before` een level omhoog ging (Chaos Drive, Emerald Shard): een kaartje per character, na elkaar. */
  private async levelCards(before: Map<Fighter, number>) {
    for (const f of this.party) {
      const from = before.get(f);
      if (from !== undefined && f.level > from) await this.levelCard(f, from);
    }
  }

  /**
   * Heroes-kaartje in de kleur van het character: schuift rechts in beeld (waar de vijand stond), met zijn hoofdje
   * in een medaillon, een zwarte balk met de kop en twee regels tekst, en schuift weer weg. Er staat er altijd maar
   * één in beeld: wie dit aanroept wacht tot hij weg is, dus meerdere kaartjes komen vanzelf na elkaar.
   * gold = gouden rand en gouden tweede regel, wide = breder (lange move-naam of kop).
   */
  /** Exp. Share erbij: kaartje in plaats van een lange regel. */
  private async expShareCard(share: number) {
    const pct = Math.round(benchExpRate(share, this.emeraldPower(), this.buffs.shareUp) * 100);
    await this.heroCard(undefined, 'EXP. SHARE!', ['YOUR BENCH NOW', `GETS ${pct}% EXP`], {
      wide: true, gold: true, sound: 'confirm2', hold: 1300, colors: [KIT.green, KIT.greenDark], lineColor: '#ffffff', lineColor2: RICH.stat,
      icon: (x, y) => { const i = this.add.image(x, y, 'ui', 'head_tails'); return i.setScale(1.5); },
    });
  }
  /** Relics in een vakje met een gekleurd randje, rechts op de grote balk (1 = groot, meer = een rijtje naast de titel). */
  private bannerRelics(ids: string[], mid: number) {
    const big = ids.length === 1, size = big ? 30 : 16;
    return ids.flatMap((id, i) => {
      const x = big ? 432 : 452 - (ids.length - 1 - i) * 20, y = big ? mid : mid - 8;
      const g = this.add.graphics();
      g.fillStyle(0x0a0a30, 0.9).fillRect(x - size / 2 - 2, y - size / 2 - 2, size + 4, size + 4);
      g.lineStyle(1, big ? KIT.gold : relicColors(RELICS[id])[0], 1).strokeRect(x - size / 2 - 1.5, y - size / 2 - 1.5, size + 3, size + 3);
      return [g, this.relicIcon(RELICS[id], x, y, size)];
    });
  }
  /** Grote balk met een Chao: een (Mystery) Chao Egg dat uitkomt, of de jackpot van de gachapop. */
  private async chaoBanner(title: string, sub: string, anim: string, colors: [number, number], relic?: string) {
    audio.sfx(relic ? 'relicget' : 'confirm2', { volume: 0.8 });
    if (title === 'IT HATCHED!') audio.voice('chaohappy');
    await bigBanner(this, {
      title, sub, colors, subColor: RICH.num, hold: 1600,
      art: (x, mid, floor) => this.add.container(0, 0, [
        this.add.sprite(x, floor - 4, 'sbmoves').setOrigin(0.5, 1).setScale(2).play({ key: anim, repeat: -1 }), ...(relic ? this.bannerRelics([relic], mid) : []),
      ]),
    });
  }
  private async heroCard(f: Fighter | undefined, title: string, lines: [string, string],
    o: { gold?: boolean; wide?: boolean; sound?: Parameters<typeof audio.sfx>[0]; hold?: number; colors?: [number, number]; lineColor?: string; lineColor2?: string; icon?: (x: number, y: number) => Phaser.GameObjects.Image } = {}) {
    const [top, bottom] = o.colors ?? (f && HERO_COLORS[f.def.id]) ?? [KIT.blue, KIT.blueDark];
    const x = o.wide ? 296 : 318, w = o.wide ? 192 : 170, y = 90, slide = W - x + 16;
    const barW = o.wide ? 112 : 90;
    const c = markHud(this.add.container(slide, 0).setDepth(40));
    const g = this.add.graphics();
    bold(g, x, y, w, 50, top, bottom, 12, o.gold ? KIT.gold : KIT.ink);
    medallion(g, x + 30, y + 25, 17, false);
    const titleCol = this.barPlate(g, x + 56, y + 5, barW, 15, 5, top, bottom);
    const head = o.icon ? o.icon(x + 30, y + 25) : this.add.image(x + 30, y + 25, 'ui', `head_${f!.def.id}`).setScale(2);
    c.add([g, head,
      centerIn(text(this, 0, 0, title, titleCol.col, 8, titleCol.stroke, 3), x + 56, y + 5, barW, 15, 5),
      // één regel: midden in de ruimte onder de titel
      text(this, x + 58, lines[1] ? y + 25 : y + 29, lines[0], o.lineColor ?? KIT.text, 8, '#000000', 3),
      text(this, x + 58, y + 34, lines[1], o.lineColor2 ?? (o.gold ? KIT.textGold : KIT.text), 8, '#000000', 3)]);
    if (o.sound) audio.sfx(o.sound, { volume: 0.8 });
    await this.tween({ targets: c, x: 0, duration: 260, ease: 'Back.easeOut' });
    await this.skippableWait(o.hold ?? 1000);
    await this.tween({ targets: c, x: slide, duration: 200, ease: 'Cubic.easeIn' });
    c.destroy();
  }

  /** Na een gewonnen rival-gevecht: wil hij bij je team? Bij een vol team kies je wie er weggaat. */
  private async offerRivalJoin(id: string, level: number) {
    const name = FIGHTERS[id].name;
    const yes = await this.choose(`Will you let ${name}\njoin your team?`, [{ label: 'Welcome!', hold: true }, { label: 'Not right now' }], false);
    if (yes !== 0) { await this.say(`${name} went on their way.`, 400); return; }
    const newbie = new Fighter(id, level);
    newbie.field = { ...this.player.field };
    if (this.party.length < MAX_PARTY) {
      this.party.push(newbie);
      this.partyHeads.push(markHud(this.add.image(0, 154, 'ui', `head_${id}`).setOrigin(0, 0).setDepth(20)));
    } else {
      const i = await this.pickTeammate(`Your team is full.\nWho leaves the team?`, false, true, { label: 'Never mind' });
      if (i >= this.party.length) { await this.say(`${name} went on their way.`, 400); return; }
      const gone = this.party[i];
      this.party[i] = newbie;
      if (gone === this.player) {
        this.player = newbie;
        this.hero.setTexture(newbie.def.atlas).setScale(newbie.def.scale).play(newbie.anim('idle'));
        void this.goalSign(id);
        this.setBox(this.pBox, newbie, false);
      }
      await this.say(`Bye, ${gone.name}! Thanks for everything.`, 400);
    }
    this.refreshPartyHeads();
    this.callIn(id);
    await this.heroCard(newbie, 'NEW TEAMMATE!', [name.toUpperCase(), `Lv ${newbie.level}`], { wide: true, sound: 'confirm2' });
  }

  /**
   * Label onder de vijand-box: BOSS / RIVAL / "ARMORED ELITE", of de eigenschap van een gewone badnik ("HARD SHELL").
   * Hover of tik = uitleg.
   */
  enemyBadge(): { text: string; color: string; tipTitle: string; tip: string } {
    // (color is ook de sleutel voor de vlakkleur in BADGE_FILL)
    const e = this.enemy;
    const rank = this.enemyRank();
    const colors: Record<string, string> = { BOSS: '#ff7a2a', ELITE: '#c08aff', RIVAL: '#ff4a5a' };
    if (!e) return { text: '', color: '#ffffff', tipTitle: '', tip: '' };
    const trait = e.trait;
    const lines: string[] = [];
    if (trait) lines.push(`${trait.name}: ${trait.desc}`);
    const rt = this.rival && e.rivalTrait ? RIVAL_TRAITS[e.def.id] : undefined;
    if (rt) lines.push(`${rt.name}: ${rt.desc}`);
    for (const c of e.counters) lines.push(`${COUNTERS[c].name}: ${COUNTERS[c].desc}`);
    if (this.rival) lines.push(`Rivals have ${RIVAL_SHIELDS} shields.`);
    const special = e.def.moves.map(m => MOVES[m]).filter(m => m.desc && !this.charFoe && e.def.id !== 'eggman');
    for (const m of special) lines.push(`${m.name}: ${m.desc}`);
    const tip = lines.join('\n');
    if (rank) return { text: rank, color: colors[rank], tipTitle: e.name.toUpperCase(), tip };
    // gewone badnik: één TRAITS-tag (aanwijzen = alles op een rij); wat hij kan staat als icoontjes ernaast
    if (trait || special.some(m => m.tag) || e.counters.length) return { text: 'TRAITS', color: '#8ad8ff', tipTitle: e.name.toUpperCase(), tip };
    return { text: '', color: '#ffffff', tipTitle: tip ? e.name.toUpperCase() : '', tip };
  }

  /** Wat voor vijand dit is, voor het label op de HP-box. */
  private enemyRank(): '' | 'BOSS' | 'ELITE' | 'RIVAL' {
    if (this.rival) return 'RIVAL';
    if (isBossWave(this.wave) || this.rv.ruby) return 'BOSS';
    return '';
  }

  private openHelp() {
    if (this.menu === 'busy') return;
    this.scene.pause();
    this.scene.launch('Help', { from: this.scene.key });
  }

  /** Type-overzicht (knopje onder de ?, of T): wie wint van wie. */
  private typeChart?: Phaser.GameObjects.Container;
  private toggleTypeChart(force?: boolean) {
    const show = force ?? !this.typeChart;
    this.typeChart?.destroy();
    this.typeChart = undefined;
    if (!show) { audio.sfx('back'); return; }
    audio.sfx('confirm');
    const c = buildTypeChart(this, W, H, this.party.some(f => f.type === 'chaos'));
    markHud(c.setDepth(60));
    (c.list[0] as Phaser.GameObjects.Rectangle).on('pointerdown', () => this.toggleTypeChart(false));
    this.typeChart = c;
  }

  /** B: het ZONE-paneel open/dicht (zie zonePanel.ts). */
  private toggleZone(force?: boolean) {
    const show = force ?? !this.zonePanel.open;
    if (!show) { if (this.zonePanel.open) audio.sfx('back'); this.zonePanel.close(); return; }
    this.hideHudTip();
    this.enemyPanel.close();
    this.statsLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    audio.sfx('confirm');
    this.zonePanel.show();
  }
  /** Wat het ZONE-paneel laat zien: het effect van deze zone en hoe het er nu voor staat. */
  private zoneInfo(): ZoneInfo {
    const z = zoneForWave(this.wave, this.zoneOrder), kind = isFinalWave(this.wave) ? undefined : z.effect?.kind;
    const live: ZoneRow[] = [], heroes = this.fieldHeroes();
    if (kind === 'groove') live.push({ name: 'YOUR NOTES', col: KIT.textGold, desc: heroes.map(f => `${f.name} ${f.encore ? '{g}4/4: Encore next!{/}' : `{n}${f.notes.length}/4{/}`}`).join(', ') });
    if (kind === 'frostbite') live.push({ name: 'YOUR TEAM', col: KIT.textGold, desc: this.party.filter(f => !f.fainted).map(f => `${f.name} {n}${f.cold}/${this.frostMax()}{/}`).join(', ') });
    const snow = this.snowStep();
    if (this.enemy?.rule?.id === 'frostWheels' && !this.enemy.fainted && !this.shades(kind)) live.push({ name: 'EGG CHASER', col: RICH.bad, desc: snow !== undefined ? `A hit takes {b}${CHILL.hit}{/} off the count.` : `A hit takes {b}${CHILL.hit}{/} off. A broken shield gives {g}${CHILL.warm}{/} back next turn.` });
    if (snow !== undefined) live.push({ name: 'BLIZZARD', col: RICH.bad, desc: `${snow >= CHILL.accMax ? `{b}ACC -${snow}{/} for your team, that's the lowest.` : snow ? `{b}ACC -${snow}{/} for your team, {b}-${CHILL.acc}{/} every turn.` : `{b}ACC -${CHILL.acc}{/} for your team every turn.`} Ultimates {g}never miss{/}.` });
    if ((kind === 'frostbite' || kind === 'heat') && this.hasRelic('winterScarf')) live.push({ name: 'WINTER SCARF', col: RICH.good, desc: kind === 'heat' ? 'Heat only burns {g}half{/} as much.' : `{g}+${SCARF_TURNS}{/} turns before you freeze.` });
    if (kind === 'wind') live.push({ name: 'WIND CLOCK', col: KIT.textGold, desc: `Now at {n}${this.relicState.wind ?? 0}/${WIND_SURE}{/}.` });
    if (kind === 'wind' && this.windCatcher()) live.push({ name: 'EGG SAUCER', col: RICH.good, desc: 'A gust also {g}opens the hand{/}, and whoever is in it is {g}free{/}.' });
    if (this.gachaLock > 0) live.push({ name: 'LOCKED IN', col: RICH.bad, desc: `You can't switch for {n}${this.gachaLock}{/} more turn${this.gachaLock > 1 ? 's' : ''}.` });
    if (this.zoneCalm > 0) live.push({ name: 'CALM ZONE', col: RICH.good, desc: `The effect {g}stops{/} for {n}${this.zoneCalm}{/} more turn${this.zoneCalm > 1 ? 's' : ''}.` });
    if (this.shades(kind)) live.push({ name: 'SUNGLASSES', col: RICH.good, desc: 'The zone effect {g}does nothing{/} to your team.' });
    const shadow = { frostbite: "Doesn't get cold in the field.", wind: "Can't be blown away.", groove: "Wrong Note can't stun him." } as Partial<Record<string, string>>;
    if (kind && shadow[kind] && this.party.some(f => chaosControlled(f))) live.push({ name: 'SHADOW', col: RICH.good, desc: shadow[kind]! });
    if (this.isWild()) live.push({ name: 'WILD AREA', col: RICH.bad, desc: `Enemies {b}+${Math.round((WILD.foeHp - 1) * 100)}%{/} HP and ATK, more duos. Better rewards and a {g}relic{/} from the boss.` });
    return { zone: isFinalWave(this.wave) ? 'Final Battle' : z.name, frostMax: this.frostMax(), chaser: this.enemy?.rule?.id === 'frostWheels', effect: kind ? z.effect : undefined, live, have: kind === 'groove' ? (heroes.length === 1 ? (heroes[0].encore ? NOTES : heroes[0].notes) : []) : kind === 'gacha' && this.gacha ? [this.gacha] : [] };
  }

  /** V: het ENEMY-paneel open/dicht (zie enemyPanel.ts). */
  private toggleEnemy(force?: boolean) {
    const show = force ?? !this.enemyPanel.open;
    if (!show) { this.enemyPanel.close(); return; }
    this.statsLayer.setVisible(false);
    this.infoLayer.setVisible(false);
    audio.sfx('confirm');
    this.enemyPanel.toggle(true);
  }

  /** Chao Army legt een slecht zone-effect CALM_TURNS beurten stil, met een lichtgolf over het scherm. */
  private async calmZone() {
    const bad = this.calmable();
    if (!bad) { if (this.enemy?.rule?.id === 'frostWheels') await this.say(`The ${this.enemy.name} keeps it {b}freezing{/}!`, 450); return; }
    shockwave(this, W / 2, H / 2, 0xffffff, 320, 700);
    audio.sfx('ringchime', { volume: 0.6 });
    this.applyZoneEffect(undefined);
    this.zoneCalm = CALM_TURNS;
    this.calmFresh = true;
    this.log.tag(`NO ${bad.name}`, '#2aa84a');
    await this.say(`The ${bad.name.toLowerCase()} ${bad.kind === 'wind' ? 'are' : 'is'} {g}gone{/} for {n}${CALM_TURNS}{/} turns!`, 500);
  }
  /** Wie er weer opstaat: iedereen die ligt, of met `reviveMax` degene die jij kiest. */
  private async whoRevives(move: MoveDef) {
    const down = this.party.filter(f => f.fainted);
    if (!move.reviveMax || down.length <= move.reviveMax) return down;
    const part = move.revive ?? 0, i = await this.pickFrom({
      title: move.name.toUpperCase(), titleColors: [KIT.red, KIT.redDark], verb: 'REVIVE', cancel: false,
      item: { name: move.name, desc: `One fallen teammate comes back with ${Math.round(part * 100)}% HP.`, color: KIT.blue, icon: (x, y, size) => { const o = this.add.image(x, y, 'ui', 'head_cream'); return o.setScale(Math.min(2, size / Math.max(o.width, o.height))); } },
      question: 'Who comes back?',
      tiles: this.party.map(f => mateTile(this, f, f.fainted ? `HP 0 > ${Math.max(1, Math.ceil(f.maxHp * part))}` : '', f.fainted ? undefined : 'NOT KO')),
    });
    return [down.includes(this.party[i]) ? this.party[i] : down[0]];
  }
  /** Guardian Chao: elke beurt telt er een af (de beurt van de ultimate zelf niet). */
  private guardFresh = false;
  private async guardianTick() {
    if (this.guardFresh) { this.guardFresh = false; return; }
    if (this.buffs.guardTurns <= 0 || --this.buffs.guardTurns > 0) return;
    this.party.forEach(f => { f.chaoGuard = false; });
    this.updateShield();
    await this.say('The Guardian Chao flew {b}home{/}.', 400);
  }

  /** Het slechte zone-effect dat Chao Army hier stillegt (ook als het al stil ligt: dan begint de teller opnieuw). */
  private calmable() {
    const e = zoneForWave(this.wave, this.zoneOrder).effect;
    return e && CALM_KINDS.includes(e.kind) && !isFinalWave(this.wave) && this.enemy?.rule?.id !== 'frostWheels' ? e : undefined;
  }

  /** Zone-effect op je character zetten (of weghalen) + label boven je info-box. */
  private applyZoneEffect(effect?: ZoneEffect) {
    // Sunglasses: het zone-effect doet je team niks (het label blijft, met OFF)
    const kind = effect?.kind;
    const shades = this.shades(kind);
    for (const f of this.party) {
      f.field = emptyStages();
      if (!shades) for (const [k, v] of Object.entries(effect?.stages ?? {})) f.field[k as StageKey] = v;
      // een andere zone: de tellers van de vorige beginnen opnieuw
      // (na de Egg Chaser kan hij nog boven het gewone maximum staan)
      f.cold = kind === 'frostbite' ? Math.min(f.cold, this.frostMax()) : this.frostMax();
      if (kind !== 'groove') { f.notes = []; f.encore = false; f.lastNote = undefined; }
      f.note = undefined; f.noteOff = false;
      f.slippery = kind === 'mirror' && this.zoneOn(f, kind);
    }
    if (kind !== 'wind') this.relicState.wind = 0;
    this.fieldEffect = effect;
    this.refreshFieldTag();
  }

  /** Werkt het zone-effect op deze fighter? (Sunglasses: niet op je team. Shadow doet mee, alleen de klokken stoppen voor hem: zie chaosControlled) */
  private zoneOn(f: Fighter, kind = this.fieldEffect?.kind) {
    if (!kind) return false;
    return !(this.party.includes(f) && this.shades(kind));
  }
  /** Krijgt deze held het koud in het veld? (niet met de Sunglasses, en Shadow nooit: Chaos Control) */
  private getsCold(f: Fighter) { return this.zoneIs('frostbite') && this.zoneOn(f) && !chaosControlled(f); }
  /** Sunglasses: de slechte zone-effecten doen je team niks (Gachapop en Groove blijven, daar heb je ook wat aan). */
  private shades(kind = this.fieldEffect?.kind) { return !!kind && this.hasRelic('sunglasses') && CALM_KINDS.includes(kind); }
  private zoneIs(kind: ZoneEffect['kind']) { return this.fieldEffect?.kind === kind; }
  /** De Blizzard van de Egg Chaser: zoveel ACC is je team nu kwijt (undefined = het stormt niet). */
  private snowStep() { const e = this.enemy; return e?.rule?.id === 'frostWheels' && !e.fainted ? e.rule.blizzard : undefined; }

  /** Tekst van het zone-chipje: naam + wat er nu speelt (de gacha-bal, de windklok). */
  private refreshFieldTag() {
    const e = this.fieldEffect, snow = this.snowStep();
    let t = '';
    // (meer past er niet: links ervan staat de knop BATTLE LOG)
    if (snow !== undefined) t = snow ? `BLIZZARD -${snow}` : 'BLIZZARD';
    else if (e) {
      if (this.shades() && !this.windCatcher()) t = `${e.name} OFF`;
      // (Duncan, 19 dec 2026: altijd gewoon GACHAPOP, ook als er een bal viel; "GACHA: 3x BAGS" liep over de tekst
      // bovenin. Wat de bal deze wave deed, staat in de hover)
      else if (e.kind === 'gacha') t = e.name;
      else if (e.kind === 'wind') t = `WINDS ${this.relicState.wind ?? 0}/4`;
      else t = e.short ? `${e.name} ${e.short}` : e.name;
    }
    this.fieldText.setText(t);
    this.layoutFieldTag();
  }

  /** Uitleg bij het zone-chipje (hover), met kleuren zoals de rest van de game. */
  private zoneTip(): Array<{ label?: string; color?: string; text: string; dim?: boolean }> {
    const e = this.fieldEffect!;
    // Gachapop: is er deze wave een bal gevallen, dan alleen wat die deed (en of je nog vastzit); de rest staat in het ZONE-paneel
    const ball = e.kind === 'gacha' && this.gacha ? BALL_INFO[this.gacha] : undefined;
    // tegen de Egg Chaser: hoe zijn kou telt, en de Blizzard als die er is
    const snow = this.snowStep(), chaser = e.kind === 'frostbite' && this.enemy?.rule?.id === 'frostWheels' && !this.enemy.fainted;
    const parts: Array<{ label?: string; color?: string; text: string; dim?: boolean }> = ball ? [] : chaser ? [{ text: `The count drops by {b}1{/} every turn and by {b}${CHILL.hit}{/} for every hit. At {n}0{/} your fighter {b}freezes (KO){/}. The bench gets {g}+${FROST_WARM}{/} per turn.` }] : [{ text: ZONE_TIP[e.kind] }];
    if (snow !== undefined) parts.unshift({ text: `${snow < CHILL.accMax ? `Your team's ACC drops by {b}${CHILL.acc}{/} every turn.` : `Your team has {b}ACC -${snow}{/}. It can't drop any lower.`} Ultimates {g}never miss{/}.` });
    if (snow !== undefined && parts[1]) Object.assign(parts[1], { label: 'FROSTBITE', color: e.color });
    if (ball) parts.push({ label: 'THIS WAVE', color: ball.good ? RICH.good : RICH.bad, text: `${ball.name}: ${ball.good ? `{g}${ball.line}{/}` : `{b}${ball.line}{/}`}${this.gachaPrize === 'relic' ? ': a {g}relic{/}' : this.gachaPrize === 'rings' ? ': {n}rings{/}' : ''}.` });
    if (e.kind === 'wind') parts.push({ label: 'WIND CLOCK', color: RICH.stat, text: `{n}${this.relicState.wind ?? 0}/4{/}. A gust has a {n}50%{/} chance at {n}3{/} and comes for sure at {n}4{/}.` });
    if (this.gachaLock > 0) parts.push({ label: 'LOCKED IN', color: RICH.bad, text: `You can't switch for {n}${this.gachaLock}{/} more turn${this.gachaLock > 1 ? 's' : ''}.` });
    if (e.kind === 'wind' && this.windCatcher()) parts.push({ label: 'THE BIG HAND', color: RICH.good, text: 'A gust also {g}opens the hand{/}, and whoever is in it is {g}free{/}.' });
    if (this.shades()) parts.push({ label: 'SUNGLASSES', color: RICH.good, text: 'The zone effect {g}does nothing{/} to your team.' });
    return parts;
  }

  /**
   * Zone-label (JOY DEF-1) op je HP-box, net als het passive-label: zonder passive-label zit hij op de rand van de box,
   * met een passive-label schuift hij een rij omhoog.
   */
  private layoutFieldTag() {
    this.placeFieldTag();
    if (this.wildTag?.active) this.refreshWildTag();
  }
  private placeFieldTag() {
    this.fieldBg.clear();
    const effect = this.fieldEffect;
    const root = this.pBox?.root;
    if (!effect || !root || !this.fieldText.text) return;
    // chipje onder de wave-titel, links van de ringteller; in een duo staat de tas daar en zouden de HP-boxen van de
    // vijanden eronder vallen: dan een rij lager, rechts onder de ringteller en de tas
    if (this.duo) this.fieldText.setOrigin(0, 0).setPosition(W - 24 - 5 - this.fieldText.width, 16 + RingCounter.H + 8);
    else this.fieldText.setOrigin(0, 0).setPosition(W - 24 - RingCounter.W - 6 - 5 - this.fieldText.width, 19);
    const c = Phaser.Display.Color.HexStringToColor(effect.color);
    bold(this.fieldBg, this.fieldText.x - 11, this.fieldText.y - 1, this.fieldText.width + 16, 13, c.color, c.clone().darken(45).color, 6);
    if (!this.fieldText.input) {
      this.fieldText.setInteractive({ useHandCursor: true });
      const tip = () => { if (this.fieldEffect) this.richTip(this.fieldText.x + this.fieldText.width + 8, 36, this.snowStep() !== undefined ? 'BLIZZARD' : this.fieldEffect.name.toUpperCase(), this.zoneTip(), true); };
      this.tipOn(this.fieldText, tip);
    }
  }

  // ---------------------------------------------------------------- zone-effecten (zoneFx.ts)
  /** wie er voor jouw kant in het veld staat (levend) */
  private fieldHeroes(): Fighter[] {
    return (this.duo ? this.heroSlots.filter(sl => !sl.gone).map(sl => sl.f) : this.player ? [this.player] : []).filter(f => !f.fainted);
  }
  private noteOn(f: Fighter | undefined, n: Note) { return !!f && f.note === n && !f.noteOff && !f.fainted; }

  /** Uitleg bij een notenkastje: alleen de noot van deze beurt en wat die doet (de regels staan in het ZONE-paneel, B). */
  private noteTip(f: Fighter) {
    const mine = this.party.includes(f), note = f.note;
    const now: Record<Note, string> = {
      staccato: `${mine ? 'Your' : 'Its'} attack splits into {n}2{/} hits of {n}60%{/}.`,
      syncope: 'Turn order is flipped: the {g}slower one goes first{/}.',
      breather: `${mine ? 'You' : 'It'} {g}heal${mine ? '' : 's'}{/} {n}1/8{/} of max HP after this turn.`,
      wrong: chaosControlled(f) || !canStun(f) ? `${mine ? 'You are' : 'It is'} {g}immune{/}: no stun.` : `${mine ? 'You are' : 'It is'} {b}stunned{/} this turn.`,
    };
    const word = (n: Note) => NOTE_INFO[n].name.replace('!', '');
    const parts: Array<{ label?: string; color?: string; text: string; dim?: boolean }> = [];
    if (this.encoreNow.has(f)) parts.push({ label: 'ENCORE!', color: RICH.num, text: `{g}Extra turn{/}: ${mine ? 'the enemy' : 'your team'} has to skip this one.` });
    else if (note && f.noteOff) parts.push({ label: 'HARMONY', color: '#ffffff', text: `Both sides got ${word(note)}: they {b}cancel{/}, nothing happens.` });
    else if (note) parts.push({ label: word(note), color: NOTE_INFO[note].hex, text: now[note] });
    else parts.push({ text: 'The next note comes at the start of the turn.' });
    return parts;
  }

  /** Elke frame: het notenkastje (Music Plant) en de sneeuwvlok (Twinkle Snow) in de info-box, links van het level. */
  private updateZoneMarks() {
    const groove = this.zoneIs('groove'), frost = this.zoneIs('frostbite');
    const seen = new Set<Fighter>();
    if ((groove || frost) && this.menu !== 'reward') {
      for (const [box, f] of this.boxPairs()) {
        if (!f || f.fainted || !box.root.visible) continue;
        const hero = this.party.includes(f);
        const wantNotes = groove && this.zoneOn(f);
        const wantFrost = frost && hero && this.zoneOn(f);
        if (!wantNotes && !wantFrost) continue;
        seen.add(f);
        let m = this.zoneMarks.get(f);
        if (!m) { m = {}; this.zoneMarks.set(f, m); }
        if (wantNotes) {
          if (!m.notes) {
            const nb = new NoteBox(this);
            m.notes = nb;
            const hit = this.add.zone(0, 0, nb.w, nb.h).setInteractive({ useHandCursor: true });
            nb.root.add(hit);
            this.tipOn(hit, () => {
              const r = nb.root.getBounds();
              // naast het kastje (aan de kant met ruimte), zodat je de noten zelf blijft zien
              const left = r.x > W / 2;
              this.richTip(left ? r.x - 4 : r.right + 4, Math.max(4, r.y - 4), `${f.name.toUpperCase()}'S NOTE`, this.noteTip(f), left);
            });
          }
          this.placeZoneMark(box, m.notes.root, m.notes.w, hero);
          m.notes.set(f.notes, f.note, f.noteOff, f.encore || this.encoreNow.has(f));
        } else if (m.notes) { m.notes.destroy(); m.notes = undefined; }
        if (wantFrost) {
          // in een duo alleen het cijfer (de duo-boxen zijn smaller); in single ook als de sneeuwvlok er niet in past
          // (Knuckles met een type-pijltje), dan hoeft hij niet kleiner
          const mini = this.duo || this.zoneMarkRoom(box) < 25 * 0.8;
          if (m.frost && m.frost.mini !== mini) { m.frost.destroy(); m.frost = undefined; }
          if (!m.frost) m.frost = new FrostBadge(this, mini);
          this.placeZoneMark(box, m.frost.root, m.frost.w, hero, this.duo);
          m.frost.set(f.cold);
        } else if (m.frost) { m.frost.destroy(); m.frost = undefined; }
      }
    }
    for (const [f, m] of this.zoneMarks) {
      if (seen.has(f)) continue;
      m.notes?.destroy(); m.frost?.destroy();
      this.zoneMarks.delete(f);
    }
  }

  /**
   * Zone-HUD in een info-box: in het gat tussen naam/type en het level. Past het daar niet (lange naam), dan bij een
   * vijand rechts naast de box en bij jou boven de box.
   */
  /** Ruimte in de naam-rij van een box tussen de naam (met type-icoon en pijltje) en het level. */
  private zoneMarkRoom(box: InfoBox) {
    const lv = box.level;
    const right = (box.statusTag && lv.alpha < 0.5 ? box.statusTag.x - 8 : lv.x - lv.width) - 4;
    const left = Math.max(box.name.x + box.name.width, box.typeIcon.visible ? box.typeIcon.x + box.typeIcon.displayWidth * (1 - box.typeIcon.originX) : 0) + 4;
    return right - left;
  }
  private placeZoneMark(box: InfoBox, obj: Phaser.GameObjects.Container, w: number, hero: boolean, boostRow = false) {
    if (obj.parentContainer !== box.root) { obj.parentContainer?.remove(obj); box.root.add(obj); }
    // duo-kaart: onder het portret (bij iedereen dezelfde plek)
    if (box.card) {
      const y = box.card.hero ? box.card.h - 5 : box.card.h + 7;
      obj.setVisible(true).setPosition(CARD_FACE_X + CARD_FACE_W / 2, y).setScale(Math.min(1, (CARD_FACE_W + 2) / w));
      return;
    }
    // duo-box van een held: op de BOOST-rij, tussen de blokjes en de HP-getallen (daar is altijd ruimte)
    if (hero && boostRow && box.boostPips?.length && box.hpText) {
      const l = box.boostPips[box.boostPips.length - 1].x + 7 + 3, r = box.hpText.x - box.hpText.width - 3;
      obj.setVisible(true).setPosition(Math.round((l + r) / 2), 33).setScale(Math.min(1, (r - l) / w));
      return;
    }
    const boxW = box.bar.x + box.barW + 8;
    const lv = box.level;
    const right = (box.statusTag && lv.alpha < 0.5 ? box.statusTag.x - 8 : lv.x - lv.width) - 4;
    const left = Math.max(box.name.x + box.name.width, box.typeIcon.visible ? box.typeIcon.x + box.typeIcon.displayWidth * (1 - box.typeIcon.originX) : 0) + 4;
    const free = right - left;
    obj.setVisible(true);
    // vijanden: altijd rechts naast hun box (single en duo), dan staat het overal op dezelfde plek
    if (!hero) { obj.setPosition(boxW + 2 + w / 2, 11).setScale(1); return; }
    // (bij jou iets hoger: onder de naam-rij zit de HP-balk dicht)
    if (free >= w * 0.8) obj.setPosition(Math.round((left + right) / 2), hero ? 9 : 11).setScale(Math.min(1, free / w));
    else if (!hero) obj.setPosition(boxW + 2 + w / 2, 11).setScale(1);
    else obj.setPosition(boxW - 16 - w / 2, -9).setScale(1);
  }

  /** Twinkle Snow: einde van de ronde. In het veld 1 kouder (0 = bevroren, KO), op de bank +2 warmer. */
  /** Beurten tot je bevriest: tegen de Egg Chaser kan de teller hoger, en met de Winter Scarf altijd 2 meer. */
  private frostMax() { return (this.enemy?.rule?.id === 'frostWheels' && !this.enemy.fainted ? CHILL.max : FROST_TURNS) + (this.hasRelic('winterScarf') ? SCARF_TURNS : 0); }
  private async frostTick(won = false) {
    if (!this.zoneIs('frostbite')) return;
    const field = this.fieldHeroes();
    // Huddle: in een duo houden je twee helden elkaar warm, de teller gaat dan maar om de beurt omlaag
    const huddle = this.duo && field.length > 1 && this.roundNo % 2 === 1;
    for (const f of this.party) {
      if (f.fainted) continue;
      if (!field.includes(f)) { f.cold = Math.min(this.frostMax(), f.cold + FROST_WARM); continue; }
      // Chaos Control (Shadow): zijn teller loopt niet af (zijn partner koelt gewoon af)
      if (huddle || !this.getsCold(f)) continue;
      // (gewonnen: je laatste held blijft op 1 staan en bevriest pas in de volgende wave)
      f.cold = Math.max(won && this.lastStanding() ? 1 : 0, f.cold - 1);
      if (f.cold > 0) {
        if (f.cold <= 2) { if (f.cold === 1) audio.sfx('timer'); this.popWord(f, f.cold === 1 ? 'FREEZING!' : 'BRRR...', '#9ad8ff'); await this.wait(300); }
        continue;
      }
      // bevroren: KO (ook je laatste teamlid)
      const spr = this.sprOf(f);
      f.hp = 0;
      f.cold = this.frostMax();
      spr.setTint(0x9ad8ff);
      this.burst(spr.x, spr.y - 20, 0xcff0ff, 16);
      audio.sfx('freeze', { volume: 0.8 });
      this.popWord(f, 'FROSTBITE!', '#9ad8ff');
      this.hpTick(f);
      await this.setBox(this.boxOf(f), f, true);
      await this.say(`${f.name} froze solid!`, 500);
      if (this.enemy.rule?.id === 'frostWheels' && !this.enemy.fainted && !this.iceSaid) { this.iceSaid = true; this.chaserLaugh(); audio.voice('eggmanlaugh'); await this.say(`Dr. Eggman: "Hohoho! One frozen ${this.eggmanCalls()}!"`, 600); }
      spr.clearTint();
      f.leaveForm();
      if (this.duo) spr.play(f.anim('ko'));
    }
  }

  /** Sky Canyon: einde van de ronde. De windklok loopt (ook over waves); op 3 50% kans, op 4 altijd een windstoot. */
  private async windTick(won = false) {
    // (de Egg Saucer vangt altijd wind)
    const hand = !won && this.windCatcher();
    if (!this.zoneIs('wind') || (this.shades() && !hand)) return;
    // Chaos Control (Shadow): de wind kan hem niet wegblazen. Staat hij alleen in het veld, dan staat de windklok stil.
    const slots = this.duo ? this.heroSlots.filter(sl => !sl.gone && !sl.f.fainted && !chaosControlled(sl.f)) : [];
    if (!hand && (this.duo ? !slots.length : chaosControlled(this.player))) return;
    const clock = (this.relicState.wind ?? 0) + 1;
    const gust = windGust(clock, () => this.luckRoll(false));
    // gewonnen: de klok loopt door, maar een windstoot wacht tot de volgende wave begint (zie windStart). Dan staat hij op 4.
    if (won) {
      this.relicState.wind = gust ? WIND_SURE : clock;
      this.refreshFieldTag();
      if (clock >= 3) { this.windGusts(6); this.popWord(this.player, 'THE WIND PICKS UP', '#e8eef8'); await this.wait(350); }
      return;
    }
    if (!gust) {
      this.relicState.wind = clock;
      this.refreshFieldTag();
      if (clock >= 3) { this.windGusts(6); this.popWord(this.player, 'THE WIND PICKS UP', '#e8eef8'); await this.wait(350); }
      return;
    }
    await this.windBlow(slots);
  }

  /** Sky Canyon: begin van de wave. Stond de windklok op 4 toen je won, dan komt de windstoot nu. */
  private async windStart() {
    if (!this.zoneIs('wind') || this.shades() || (this.relicState.wind ?? 0) < WIND_SURE) return;
    const slots = this.duo ? this.heroSlots.filter(sl => !sl.gone && !sl.f.fainted && !chaosControlled(sl.f)) : [];
    if (this.duo ? !slots.length : chaosControlled(this.player)) return;
    await this.windBlow(slots);
  }

  /** De windstoot zelf: een van je helden in het veld (`slots` in een duo) waait weg en iemand van de bank komt erin. */
  private async windBlow(slots: Slot[]) {
    this.relicState.wind = 0;
    this.refreshFieldTag();
    const who = this.duo ? (slots.length ? Phaser.Utils.Array.GetRandom(slots).f : undefined) : this.player;
    this.windGusts(16);
    this.cameras.main.shake(260, 0.004);
    audio.sfx('dash', { volume: 0.7 });
    const arm = this.windCatcher() && this.gripped.length ? this.saucerArm : undefined;
    if (!who || (who.fainted && !arm)) return;
    this.log.zone('WINDS', 'A strong gust!', '#7a9ad0');
    await this.say('A strong gust sweeps across Sky Canyon!', 350);
    if (arm) { await this.gustFrees(arm, who); return; }
    if (!this.zoneOn(who) || (!this.duo && chaosControlled(who))) { this.popWord(who, 'STANDS FIRM', '#e8eef8'); await this.wait(450); return; }
    const bench = this.party.filter(f => !f.fainted && !this.fieldHeroes().includes(f));
    if (!bench.length) { this.popWord(who, 'HOLDS ON', '#e8eef8'); await this.wait(450); return; }
    const next = Phaser.Utils.Array.GetRandom(bench);
    await this.say(`${who.name} got blown away!`, 300);
    if (this.duo) {
      const sl = this.heroSlots.find(x => x.f === who)!;
      await this.duoSwap(sl, next, true);
    } else await this.switchTo(next, true, true);
  }

  /** Windstrepen over het hele veld. */
  private windGusts(n: number) {
    for (let i = 0; i < n; i++) {
      const y = Phaser.Math.Between(40, PANEL_Y - 20);
      const len = Phaser.Math.Between(30, 80);
      const line = this.add.rectangle(-len, y, len, 3, i % 2 ? 0x8ab8e8 : 0xffffff, 0.85).setOrigin(0, 0.5).setDepth(30);
      markField(line);
      this.tweens.add({ targets: line, x: W + len, duration: Phaser.Math.Between(350, 650), delay: i * 40, onComplete: () => line.destroy() });
    }
  }

  /** Ice Paradise: gaat een stat-verandering van een move van `att` ook naar `tgt`? */
  private mirrors(att: Fighter, tgt: Fighter) {
    return this.zoneIs('mirror') && !tgt.fainted && this.party.includes(att) !== this.party.includes(tgt) && this.zoneOn(att) && this.zoneOn(tgt);
  }
  /** Zet hem ook bij de andere kant. Dit is al een kopie: het ijs spiegelt hem nooit terug, en de Mimic Chip kopieert hem voor niemand (`copy` leeg). */
  private async mirrorStage(tgt: Fighter, k: StageKey, v: number) {
    if (v) await this.changeStage(tgt, k, v, 'Mirror Ice! ', []);
  }

  /** Toy Kingdom: aan het begin van de wave valt er een gachapop-bal uit de machine. */
  private async gachaRoll() {
    this.gacha = undefined;
    this.gachaLock = 0;
    this.gachaPrize = undefined;
    if (!this.zoneIs('gacha') || this.tutorialMode) { this.refreshFieldTag(); return; }
    this.refreshFieldTag();
    const ball = this.forceBall ?? rollBall(this.sr, waveInZone(this.wave) === 1);
    this.forceBall = undefined;
    this.gacha = ball;
    this.log.zone('GACHAPOP', `${BALL_INFO[ball].name}: ${BALL_INFO[ball].line}`, BALL_INFO[ball].good ? '#2aa84a' : '#d83a3a');
    audio.sfx('confirm', { volume: 0.7 });
    await gachaPop(this, ball, (x, y) => {
      if (ball === 'rings') return this.add.sprite(x, y, 'ui', 'ring_0').setScale(2).play('ring_spin');
      if (ball === 'chao') return this.add.sprite(x, y, 'fx').setScale(2).play('cheese_fly');
      const head = this.add.image(x, y, 'ui', ball === 'sonic' ? 'head_sonic' : 'head_eggman').setScale(2.5);
      return ball === 'egg3' ? head.setTint(0xff7a7a) : head;
    }, battleTimeScale(), o => markHud(o));
    this.refreshFieldTag();
    const heroes = this.fieldHeroes().filter(f => this.zoneOn(f));
    if (ball === 'rings') {
      this.popWord(this.player, `${GACHA_RINGS} RING BAGS`, RICH.num);
      await this.wait(400);
    } else if (ball === 'sonic') {
      for (const f of heroes) for (const k of ['atk', 'spd', 'def'] as StageKey[]) await this.changeStage(f, k, 1, 'Gachapop! ');
    } else if (ball === 'egg1') {
      for (const f of heroes) {
        if (!Object.values(f.stages).some(v => v !== 0)) continue;
        f.stages = emptyStages(); f.glovesDef = 0;
        this.statArrows(this.sprOf(f), false);
        this.popWord(f, 'STATS RESET', '#ffffff');
        this.setBox(this.boxOf(f), f, false);
      }
      await this.wait(450);
    } else if (ball === 'egg2') {
      // het hele team (ook de bank) 10% schade, nooit KO
      for (const f of this.party) {
        if (f.fainted || !this.zoneOn(f)) continue;
        const dmg = Math.min(f.hp - 1, Math.ceil(f.maxHp * GACHA_HURT));
        if (dmg <= 0) continue;
        f.hp -= dmg;
        this.hpTick(f);
        if (heroes.includes(f)) {
          const spr = this.sprOf(f);
          this.hitFlash(spr);
          this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${dmg}`, '#ff9a5a');
          this.setBox(this.boxOf(f), f, true);
        }
      }
      audio.sfx('hurtrings', { volume: 0.6 });
      await this.wait(500);
    } else if (ball === 'chao') {
      // 50% een random common relic (die je nog niet hebt), anders een flinke stapel rings
      const commons = RELIC_LIST.filter(r => r.tier === 'common' && !this.relics.includes(r.id));
      if (commons.length && this.sr() < 0.5) { this.gachaPrize = 'relic'; this.refreshFieldTag();
        const r = pickWith(commons, this.sr);
        await this.gainRelic(r.id, () => this.chaoBanner('JACKPOT!', `NEW RELIC: ${r.name.toUpperCase()}`, 'sbfx_cheesedance', [0xe8b020, 0x7a5000], r.id));
      }
      else {
        this.gachaPrize = 'rings';
        const n = rewardRings(this.wave, JACKPOT_RING_MONITORS);
        this.spillRings(this.hero.x, this.hero.y - 30, n);
        await this.wait(900);
      }
    } else if (ball === 'egg3') {
      // alle stat-veranderingen in het veld omgedraaid (ook bij de vijand), en 3 beurten niet wisselen
      const all = [...this.fieldHeroes(), ...this.foesUp()].filter(f => this.zoneOn(f));
      for (const f of all) {
        if (!Object.values(f.stages).some(v => v !== 0)) continue;
        for (const k of Object.keys(f.stages) as StageKey[]) f.stages[k] = -f.stages[k];
        this.popWord(f, 'REVERSED', '#ff9a5a');
        this.setBox(this.boxOf(f), f, false);
      }
      this.gachaLock = GACHA_LOCK;
      this.refreshFieldTag();
      await this.say(`Eggman's jackpot! You can't switch for ${GACHA_LOCK} turns!`, 600);
    }
  }

  /** Music Plant: aan het begin van een ronde krijgt iedereen in het veld een noot (de vijand ook). */
  private grooveRoll() {
    if (!this.zoneIs('groove')) return;
    const key = `${this.wave}:${this.roundNo}`;
    if (this.grooveKey === key) return;
    this.grooveKey = key;
    const heroes = this.fieldHeroes(), foes = this.foesUp();
    const all = [...heroes, ...foes];
    for (const f of all) {
      f.noteOff = false;
      f.note = undefined;
      if (!this.zoneOn(f)) continue;
      // Encore: deze ronde geen noot, de andere kant slaat een beurt over
      if (f.encore) {
        f.encore = false;
        // Encore verbruikt meteen al zijn noten (het kastje is vanaf nu leeg). Eerst gebeurde dat pas aan het eind
        // van de ronde, en viel je held in de Encore-beurt neer, dan werd die stap overgeslagen: de 4 noten bleven
        // staan en de vijand kreeg om de beurt opnieuw een Encore.
        f.notes = [];
        this.encoreNow.add(f);
        for (const o of (heroes.includes(f) ? foes : heroes)) this.timeStopped.set(o, 'encore');
        this.callout(this.sprOf(f), 'ENCORE!', CALLOUT.crit, 3, true);
        audio.sfx('statup', { volume: 0.7 });
        continue;
      }
      f.note = rollNote(f.lastNote, Math.random);
      f.lastNote = f.note;
    }
    // Harmony: dezelfde noot als de andere kant = allebei weg (telt niet mee voor Encore)
    for (const h of heroes) for (const e of foes) {
      if (h.note && h.note === e.note) { h.noteOff = true; e.noteOff = true; }
    }
    for (const f of all) {
      if (!f.note) continue;
      if (f.noteOff) { this.popWord(f, 'HARMONY!', '#ffffff'); continue; }
      this.popWord(f, NOTE_INFO[f.note].name, NOTE_INFO[f.note].hex);
      // elke noot zijn eigen toon; de valse noot klinkt ook vals
      if (heroes.includes(f)) audio.sfx((['note1', 'note2', 'note3', 'note4'] as const)[NOTES.indexOf(f.note)], { rate: f.note === 'wrong' ? 0.62 : 1 });
      if (!f.notes.includes(f.note)) f.notes.push(f.note);
      if (f.notes.length >= 4) f.encore = true;
      // Wrong Note: verdoofd deze beurt (Steady: kan niet)
      if (f.note === 'wrong' && chaosControlled(f)) this.popWord(f, 'CHAOS CONTROL', '#ff6ad8');
      else if (f.note === 'wrong' && !canStun(f)) this.popWord(f, 'IMMUNE', '#ffffff');
      // (Egg Totem: uit de maat, dus zijn schijven doven meteen; zo zie je dat deze ronde niks telt)
      else if (f.note === 'wrong' && f.rule?.id === 'feedback' && f.rule.lit) { const n = f.rule.lit; discsOff(f.rule); void this.discsDark(f, n); }
    }
  }

  /** Einde van een ronde in Music Plant: Breather geneest, en de noten van deze ronde zijn op. */
  private async grooveEnd() {
    if (!this.zoneIs('groove')) return;
    for (const f of [...this.fieldHeroes(), ...this.foesUp()]) {
      if (this.noteOn(f, 'breather') && f.hp < f.maxHp) {
        const amount = Math.ceil(f.maxHp * BREATHER_HEAL);
        if (this.party.includes(f)) await this.healFighter(f, amount, 'breather');
        else {
          const h = Math.min(f.maxHp - f.hp, amount);
          f.hp += h;
          const spr = this.sprOf(f);
          hearts(this, spr.x, spr.y - this.bodyHeight(spr) * 0.6, 5, 0x7cf07c);
          this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c');
          await this.setBox(this.boxOf(f), f, true);
        }
      }
    }
    for (const f of [...this.party, ...this.foesUp()]) { f.note = undefined; f.noteOff = false; }
    for (const f of this.encoreNow) f.notes = [];
    this.encoreNow.clear();
  }

  /** Einde van een ronde (1v1 en duo): de zone-tellers. */
  private async zoneRoundEnd() {
    await this.grooveEnd();
    await this.frostTick();
    if (this.gachaLock > 0) { this.gachaLock--; this.refreshFieldTag(); }
    await this.windTick();
    await this.guardianTick();
    await this.calmTick();
  }

  /** Chao Army: de slechte zone-effecten zijn CALM_TURNS beurten weg; daarna komt het effect van deze zone terug. */
  private async calmTick() {
    // (de beurt van de ultimate zelf telt niet mee)
    if (this.calmFresh) { this.calmFresh = false; return; }
    if (this.zoneCalm <= 0) return;
    this.zoneCalm--;
    const effect = zoneForWave(this.wave, this.zoneOrder).effect;
    if (this.zoneCalm > 0 || !effect) return;
    this.applyZoneEffect(effect);
    await this.say(`The ${effect.name.toLowerCase()} {b}came back{/}!`, 500);
  }

  /** Na elke ronde (ook als de wave gewonnen is): de Super-kracht loopt een beurt af. */
  private async tickSuper() {
    for (const f of [this.player, this.enemy]) {
      if (!f || f.superTurns <= 0) continue;
      f.superTurns--;
      // (het Super-icoontje verdwijnt vanzelf)
    }
    if (this.player) await this.tickForm(this.player);
  }

  /** 1v1: de vijand ging neer in een gewone beurt, dus finishWin laat de tellers nog een keer tikken. */
  private winTickDue = false;
  /**
   * De beurt waarin je wint telt ook: gif, ijs en de Frostbite-teller lopen gewoon door. (Eerst werd het einde van de
   * beurt dan overgeslagen: wie elke wave in één klap won, bleef voor altijd vergiftigd en bevroor nooit.)
   * Je laatste held blijft wel staan: een gewonnen wave kost je nooit de run.
   */
  private async winRoundTick() {
    for (const f of this.fieldHeroes()) {
      const sl = this.heroSlots.find(x => x.f === f);
      if (sl) this.focus(sl, this.foeSlots[0]);
      await this.statusTick(this.lastStanding());
      if (!isBossWave(this.wave)) await this.heatTick(this.lastStanding());
    }
    await this.zoneWinTick();
    // (1v1) neergegaan bij het winnen: finishWin vraagt straks wie er verder gaat
    if (!this.duo && this.player.fainted) {
      this.player.runDowns++;
      await this.goDown(this.player, this.hero);
      this.refreshPartyHeads();
      await this.say(`${this.player.name} is down!`, 400);
    }
  }
  /**
   * De zone-tellers op de beurt waarin je wint: Frostbite, de windklok, Guardian Chao en de rust van Chao Army. Niet na de zone-boss:
   * dan is de zone voorbij.
   */
  private async zoneWinTick() {
    if (isBossWave(this.wave)) return;
    await this.frostTick(true);
    await this.windTick(true);
    await this.guardianTick();
    await this.calmTick();
  }
  /** Staat er nog maar één held (in een duo: in het veld)? */
  private lastStanding() { return (this.duo ? this.fieldHeroes() : this.party.filter(f => !f.fainted)).length <= 1; }

  /** Einde van een beurt: zone-schade (Hot Crater). */
  private async endOfTurn() {
    if (this.teamBless > 0) this.teamBless--;
    // Thunder Shoot van rival-Tails verdooft alleen voor deze beurt (ook wie net inwisselde)
    if (this.ultStun) { if (this.ultStun.stun > 0) { this.ultStun.stun--; this.refreshStatus(); } this.ultStun = undefined; }
    if (this.fisted) {
      const was = this.frontFist();
      for (const sl of this.fistsUp()) {
        // (Thunder Field en Debris Storm zie je van dichtbij)
        if (sl.f.shocked > 0 || sl.f.storm > 0) { this.stage!.go(sl.home.x > this.heroHome.x ? 'front' : 'back'); await this.wait(250); }
        this.focus(undefined, sl);
        await this.foeEndOfTurn();
      }
      if (was && !was.gone) this.focus(undefined, was);
      await this.fistCheck();
    } else await this.foeEndOfTurn();
    // (Debris Storm sloeg hem neer: de tellers van deze beurt lopen af bij de winst)
    if (await this.foesDown()) { this.winTickDue = true; return; }
    await this.heroEndOfTurn();
    if (!this.enemy.fainted) await this.zoneRoundEnd();
    if (!this.player.fainted) { await this.overcharge(); await this.bandit(); }
  }

  /** Einde van de beurt voor je character in het veld: gif en de hitte van Hot Crater. */
  private async heroEndOfTurn() {
    const p = this.player;
    // Null Field van je eigen team (Mimic Chip): de verhoogde stats van de vijand gaan 1 omlaag
    const e = this.enemy;
    if (p.has('nullField') && !p.fainted && e && !e.fainted) {
      const up = (Object.keys(e.stages) as StageKey[]).filter(k => e.stages[k] > 0);
      if (up.length) {
        for (const k of up) e.stages[k]--;
        this.setBox(this.boxOf(e), e, false);
        this.statArrows(this.sprOf(e), false);
        this.popWord(e, 'NULL FIELD', '#9a4ae0');
        await this.wait(500);
      }
    }
    await this.statusTick();
    await this.heatTick();
  }

  /** Hot Crater: de hitte brandt wie er vecht. `safe`: hij laat minstens 1 HP over (gewonnen met je laatste held). */
  private async heatTick(safe = false) {
    const burn = (this.fieldEffect?.burn ?? 0) * (this.hasRelic('winterScarf') ? SCARF_HEAT : 1);
    if (!burn || this.player.fainted || this.shades()) return;
    const floor = safe ? 1 : 0;
    const dmg = Math.min(this.player.hp - floor, Math.max(1, Math.floor(this.player.maxHp * burn)));
    if (dmg <= 0) return;
    this.player.hp -= dmg;
    this.hitFlash(this.hero);
    this.burst(this.hero.x, this.hero.y - 20, 0xff8a3a, 6);
    this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${dmg}`, '#ff8a3a');
    this.popWord(this.player, 'HEAT', '#ff8a3a');
    this.hpTick(this.player);
    await this.setBox(this.pBox, this.player, true);
    await this.wait(450);
  }

  /** Gif, ijs en de +10% van de Fly Set op wie er vecht: één beurt verder. `safe`: gif laat minstens 1 HP over. */
  private async statusTick(safe = false) {
    const p = this.player;
    // gif (Buzz Cannon)
    if (p.poison > 0 && !p.fainted) {
      const dmg = Math.min(safe ? p.hp - 1 : p.hp, poisonDamage(p));
      p.hp -= dmg;
      // (gif telt niet voor de rank: alleen echte schade van de vijand; Duncan, 19 dec 2026)
      p.poison--;
      this.hitFlash(this.hero);
      this.burst(this.hero.x, this.hero.y - 20, 0xb06aff, 6);
      if (dmg > 0) this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${dmg}`, '#c07aff');
      await this.setBox(this.pBox, p, true);
      this.popWord(p, 'POISON', STATUS_COL.PSN);
      this.hpTick(p);
      await this.wait(450);
      if (p.fainted) return;
    }
    // ijs: telt af zolang hij in het veld staat
    if (p.frozen > 0 && !p.fainted) {
      p.frozen--;
      if (p.frozen === 0) { this.popWord(p, 'THAWED', STATUS_COL.FRZ); await this.wait(350); }
    }
    // Fly Set (3): de +10% na een heal loopt af
    if (p.healBuff > 0) p.healBuff--;
  }

  /** Thunder Field: elke beurt een schok en een random stat omlaag, tot de palen uitdoven. */
  private async shockTick(e: Fighter) {
    if (e.shocked <= 0) return;
    const spr = this.sprOf(e), k = sabotageStat(e);
    await fieldZap(this, spr, this.center(spr), this.spotOf(spr).x);
    e.shocked--;
    if (k) await this.changeStage(e, k, -1, 'Thunder Field! ');
  }

  /** Debris Storm: Silvers puin om de vijand klapt naar binnen (ook als Silver op de bank zit). */
  private async stormTick(e: Fighter) {
    const by = e.stormBy;
    if (e.storm <= 0 || !by || e.fainted) return;
    const spr = this.sprOf(e), c = this.center(spr), box = this.boxOf(e), orbit = this.storms.get(spr);
    e.storm--;
    const hit = calcHit(by, e, { ...MOVES.stormHit, power: e.stormPower }, Math.random, 0, this.relicDmgBonus(by)), cap = shieldCap(e, hit.damage), before = e.hp;
    const strike = () => {
      e.hp = Math.max(0, e.hp - cap.damage);
      by.runDmg += before - e.hp;
      loadCannon(e.rule, before - e.hp);
      learnFrom(e, by, before - e.hp);
      this.hitFlash(spr);
      this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${before - e.hp}`, hit.crit ? '#f2c230' : '#9afff0');
      audio.sfx(isBossWave(this.wave) ? 'bosshit' : 'enemyhit', { volume: 0.6 });
      if (cap.broken) { this.shieldBreakFx(box, e, cap.broken); audio.sfx('monitorbreak', { volume: 0.7 }); }
      void this.setBox(box, e, true);
    };
    if (orbit) await stormStrike(this, orbit, c, strike, e.storm <= 0 || before <= cap.damage); else strike();
    this.popWord(e, 'DEBRIS STORM', '#40f0d8');
    await this.wait(350);
    if (e.fainted) { e.storm = 0; return; }
    // (Aero Egg: ook deze klap haalt hem uit de lucht)
    if (isHigh(e)) knockDown(e.rule!);
    await this.aeroStance();
    // boss-schilden: dezelfde gevolgen als bij een gewone klap
    if (cap.broken) {
      await this.roboLearns(e);
      await this.shieldBroke(e, cap.broken);
    }
  }

  /** Einde van de beurt voor de vijand: Thunder Field, Piggy Bank (DEF +1), Null Field en zijn eigenschap. */
  private async foeEndOfTurn() {
    const e = this.enemy;
    if (!e || e.fainted) return;
    await this.shockTick(e);
    await this.stormTick(e);
    if (e.fainted) return;
    if (e.def.trait === 'piggyBank' && e.stages.def < PIGGY_MAX_DEF) await this.changeStage(e, 'def', 1, 'Piggy Bank! ');
    // Null Field (counter-trait): elke verhoogde stat van je fighter gaat 1 omlaag
    if (e.has('nullField') && !this.player.fainted) {
      const up = (Object.keys(this.player.stages) as StageKey[]).filter(k => this.player.stages[k] > 0);
      if (up.length) {
        for (const k of up) this.player.stages[k]--;
        this.setBox(this.pBox, this.player, false);
        this.statArrows(this.hero, false);
        this.popWord(this.player, 'NULL FIELD', '#9a4ae0');
        await this.wait(500);
      }
    }
    // Kiki, Mirror, Slot
    const ev = traitEndOfTurn(e, this.rings);
    if (ev.fuse === 0) await this.say(`${this.who(e)}'s bomb is about to blow!`, 400);
    if (ev.shine !== undefined) {
      this.foe.play(e.anim('idle'));
      if (ev.shine) { audio.sfx('shield', { volume: 0.5 }); await this.say(`${this.who(e)} is shining! Hits on it will bounce back.`, 400); }
    }
    if (ev.stole > 0) {
      this.rings -= ev.stole;
      this.ringText.setText(`${this.rings}`);
      audio.sfx('hurtrings', { volume: 0.5 });
      this.popNumber(this.hero.x, this.hero.y - this.bodyHeight(this.hero) - 4, `-${ev.stole}`, '#f2c230');
      await this.say(`${this.who(e)} stole ${ev.stole} rings!`, 350);
    }
    if (ev.fled) this.foeFled = true;
  }

  /** Kies een rival: liefst iemand die nog op slot zit en die je deze run nog niet tegenkwam. */
  private pickRival(): string | undefined {
    // testmenu: een vaste rival
    if (this.testRivalId) { const id = this.testRivalId; this.testRivalId = undefined; if (FIGHTERS[id]) return id; }
    const others = RIVAL_HEROES.filter(h => !this.party.some(f => f.def.id === h) && FIGHTERS[h]);
    if (!others.length) return undefined;
    return pickWith(rivalOptions(others, this.rivalsMet, h => HEROES.includes(h) && !isUnlocked(h)), this.wr);
  }

  /** Boost Jammer en Anti-Heal werken zolang een vijand met die trait nog staat. */
  private foesUp(): Fighter[] {
    return this.duo || this.fisted ? this.aliveFoeSlots().map(sl => sl.f) : this.enemy && !this.enemy.fainted ? [this.enemy] : [];
  }
  private updateCounterAuras() {
    const jam = this.foesUp().some(f => f.has('boostJammer')) ? 1 : 0;
    // Badnik Battery: alle moves 1 Boost goedkoper (niet de ultimate)
    const battery = this.hasRelic('badnikBattery') ? 1 : 0;
    for (const f of this.party) f.costPlus = jam - battery;
  }
  /** Anti-Heal: genezing op je team is gehalveerd zolang zo'n vijand staat. */
  private healFactor() { return (this.foesUp().some(f => f.has('antiHeal')) ? 0.5 : 1) * (this.hasRelic('eggEngine') ? EGGMAN.engineHeal : 1) * (this.hasRelic('jetAnklet') ? 1.2 : 1); }

  /** Vijand kiest een move; in Ice Paradise nooit dezelfde als vorige beurt (als hij iets anders heeft). */
  private pickEnemyMove(): MoveDef {
    const e = this.enemy;
    // Eggman's boss met een eigen regel: die bepaalt wat hij doet
    // (Egg Saucer: staat er nu nog iemand op je bank om te pakken?)
    if (e.rule?.id === 'bigHand') e.rule.prey = this.freeMates().length;
    if (e.rule && !ownMoves(e.rule)) return MOVES[ruleMove(e.rule, onLastShield(e))];
    if (e.def.part) return MOVES[e.def.moves[0]];
    const m = this.pickEnemyMoveRaw();
    if (!this.zoneIs('mirror') || !this.zoneOn(e) || m.id !== e.lastMove) return m;
    const other = e.moves.filter(id => id !== m.id && MOVES[id] && !MOVES[id].heal).map(id => MOVES[id]);
    return other.length ? Phaser.Utils.Array.GetRandom(other) : m;
  }

  /** Vijand kiest een move. Een genees-move alleen als hij echt geraakt is. */
  private pickEnemyMoveRaw(): MoveDef {
    const e = this.enemy;
    // Overcharge (rival-Tails): de beurt na de waarschuwing komt zijn ultimate
    if (this.foeUltReady && !this.foeUltUsed && e.def.ultimate) {
      this.foeUltUsed = true;
      return MOVES[e.def.ultimate];
    }
    // boss-Shadow: één keer per gevecht Super Barrage, zodra hij onder de helft zit
    if (this.charFoe && isBossWave(this.wave) && e.def.ultimate && !this.foeUltUsed && e.hp < e.maxHp * 0.5) {
      this.foeUltUsed = true;
      return MOVES[e.def.ultimate];
    }
    // geen Chaos Spear als je al pierced bent; Eggman lacht alleen tot zijn ATK +2 is
    // badnik-ritme: Copter Octo laadt op, Shell Tank slaat na het opladen met Tank Slam
    return traitMove(e, () => {
      // Gemerl: elke 3e beurt de move die Emerl op wave 5 het meest gebruikte
      const learned = e.def.id === 'gemerl' ? this.relicState.emerlMove : undefined;
      if (learned && MOVES[learned] && e.foeTurns % 3 === 0) return { ...MOVES[learned], anim: 'tackle', foeAnim: 'attack' };
      // zone bosses breken hun ritme om je af te maken (net als rivals)
      if (isBossWave(this.wave) && !this.charFoe && e.def.pattern) { const ko = koMove(e, this.player); if (ko) return ko; }
      // badniks en zone bosses: hun vaste ritme (zie `pattern` in fighters.ts)
      const pm = patternMove(e);
      if (pm) return pm;
      // rivals en boss-Shadow: slim kiezen (voor de KO gaan, eerst stat-moves, helen als hij laag staat)
      if (this.charFoe) return rivalMove(e, this.player);
      const all = e.def.moves.map(m => MOVES[m]);
      const sensible = all.filter(m => !(m.id === 'eggLaugh' && e.stage('atk') >= 2));
      const moves = sensible.length ? sensible : all;
      const hurt = this.enemy.hp < this.enemy.maxHp * 0.5;
      const usable = moves.filter(m => !m.heal || hurt);
      return Phaser.Utils.Array.GetRandom(usable.length ? usable : moves);
    });
  }

  /** Copter Octo laadt op: gloed, vonkjes die naar hem toe trekken, en het "!" erboven. */
  /** Guard (Knuckles): de volgende klap deze beurt wordt geblokt en hard teruggegeven. */
  private async doGuard(att: Fighter, move: MoveDef) {
    att.guardMove = move.id;
    if (move.guardKind === 'team') this.teamGuard = TEAM_GUARD_HITS; else att.guarding = true;
    if (this.party.includes(att) && this.hasRelic('fightingGloves')) att.clawReady = true;
    const spr = att === this.player ? this.hero : this.foe;
    // vuisten omhoog (Sonic Battle: Guarding) en zo blijven staan tot de klap komt of de beurt voorbij is
    const pose = `${att.def.id}_guard`;
    if (move.guardKind === 'catch') { await noUseStance({ scene: this, s: spr, dir: spr === this.hero ? 1 : -1, dust: (x, y, k) => this.dust(x, y, k) }); await this.say(`${this.who(att)} waits for the next hit...`, 300); return; }
    if (att.def.id === 'knuckles') await guardStance({ scene: this, s: spr, dir: spr === this.hero ? 1 : -1, kind: move.guardKind, dust: (x, y, k) => this.dust(x, y, k) });
    else {
      if (this.anims.exists(pose)) {
        spr.play(pose);
        this.dust(spr.x, spr.y, 3);
      }
      this.guardFx(spr);
      await this.wait(350);
    }
    await this.say(move.guardKind === 'team' ? `${this.who(att)} guards the whole team: the next ${TEAM_GUARD_HITS} hits are blocked!` : `${this.who(att)} raised his fists and is on guard!`, 400);
  }
  /** Team Guard: zoveel klappen op het team worden nog geblokt. */
  private teamGuard = 0;
  /** Tag Guard: hij blokte net, en nu mag een teamgenoot erin. */
  private tagged = false;
  /** Treasure Dig maakte de KO: dubbele rings. */
  private treasure = false;
  /** Is er iemand die erin kan komen? */
  private benchReady(f: Fighter) { return this.gachaLock <= 0 && (this.duo ? this.benchFighters().length > 0 : this.party.some(x => x !== f && !x.fainted && !x.held)); }
  /** Tag Guard: wie er net in kwam slaat meteen een keer gratis, met een willekeurige move. */
  private async tagHit(f: Fighter) {
    const moves = f.learned.map(id => MOVES[id]).filter(m => isAttack(m) && !m.windup && !m.pivot && (m.cost ?? 0) < MAX_BOOST);
    const m = Phaser.Utils.Array.GetRandom(moves.length ? moves : [MOVES.spinAttack]) as MoveDef;
    this.popWord(f, 'TAG! FREE HIT', '#ffd23a');
    await this.wait(300);
    this.dmgBonus = 1; this.critBonus = 0; this.chargedHit = false;
    if (m.multiHit) await this.multiAttack(f, this.enemy, m); else await this.doAttack(f, this.enemy, m);
  }
  private guardFx(spr: Phaser.GameObjects.Sprite) {
    audio.sfx('shield', { volume: 0.6 });
    const c = this.center(spr);
    const ring = this.add.graphics().setDepth(spr.depth + 1).setBlendMode(Phaser.BlendModes.ADD);
    ring.lineStyle(3, 0xff6a5a, 1).strokeCircle(0, 0, 30);
    ring.lineStyle(1, 0xffd23a, 1).strokeCircle(0, 0, 34);
    ring.setPosition(c.x, c.y).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: ring, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: ring, alpha: 0, delay: 650, duration: 250, onComplete: () => ring.destroy() });
    spr.setTint(0xffb0a0);
    this.time.delayedCall(220, () => spr.clearTint());
  }
  /** Een geblokte klap: rood schild-flitsje en BLOCK in plaats van een getal. */
  private blockFx(spr: Phaser.GameObjects.Sprite, caught = false) {
    audio.sfx('shield', { volume: 0.7 });
    const c = this.center(spr);
    this.burst(c.x, c.y, caught ? 0x40f0d8 : 0xff6a5a, 12);
    shockwave(this, c.x, c.y, caught ? 0x9afff0 : 0xff9a8a, caught ? 46 : 30, 220);
    if (!caught) this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, 'BLOCK', '#ff9a8a');
    this.cameras.main.shake(80, 0.003);
    // in de guard-pose: een stukje naar achteren geschoven door de klap, voeten blijven staan
    if (spr.anims.currentAnim?.key.endsWith('_guard')) {
      const back = spr === this.hero ? -1 : 1;
      const x0 = spr.x;
      this.tweens.add({ targets: spr, x: x0 + back * 8, duration: 70, ease: 'Quad.easeOut', yoyo: true, hold: 120 });
      this.dust(x0 + back * 6, spr.y, 3);
    }
  }
  /** Maximum Heat (Knuckles): een beurt opladen; de beurt erna duikt hij vanzelf. */
  private async doWindup(att: Fighter, move: MoveDef) {
    if (att === this.player) await cutIn(this, att.def.id, move.name);
    att.windup = move.windup!;
    const spr = att === this.player ? this.hero : this.foe;
    if (att.def.id === 'knuckles') await heatCharge(this, spr, (x, y, k) => this.dust(x, y, k));
    else {
      this.chargeFx(spr);
      spr.setTint(0xffa060);
      this.time.delayedCall(500, () => spr.clearTint());
      await this.wait(450);
    }
    await this.say(`${this.who(att)} is powering up! Every hit he takes now makes the dive stronger.`, 500);
  }
  /** Dobbelsteen voor Chao Care vanaf de bank (1-5%; de tests zetten hem vast). */
  private careRoll = () => this.sr();
  /** Dobbelsteen voor Guardian's KO-overleven (de tests zetten hem vast). */
  private surviveRoll = () => Math.random();

  /** Chaos Boost (Shadow): kracht uit de Chaos Emerald, 3-6 Boost erbij. */
  /** Waar zijn puin goed voor is, voor het icoontje ("Psycho Smash gets +90 power"). */
  private debrisUse(p: Fighter) {
    const m = p.moves.map(id => MOVES[id]).find(x => x.perDebris && x.throwDebris && (x.cost ?? 0) < MAX_BOOST);
    return m ? `: ${m.name} gets +${debrisFor(p, m) * m.perDebris!} power` : '';
  }
  /** Debris Storm (Silver): zijn puin blijft om de vijand heen draaien (zie stormTick). */
  private stormAround(foe: Phaser.GameObjects.Sprite, rocks: Rock[]) {
    this.storms.get(foe)?.destroy();
    const o = this.makeOrbit(foe, false);
    o.radius = Math.max(44, foe.displayWidth * 0.62);
    o.speed = 4;
    o.adopt(rocks);
    this.storms.set(foe, o);
  }

  private async doChaosBoost(att: Fighter, move: MoveDef) {
    const spr = att === this.player ? this.hero : this.foe;
    const [lo, hi] = move.boostRange!;
    const n = Phaser.Math.Between(lo, hi);
    this.setActionSpeed(spr);
    const dir = att === this.player ? 1 : -1;
    if (att.def.id === 'shadow') {
      // (de hoofdjes van de rest van het team; in een duo zijn die weg: dan vliegt het naar links uit beeld)
      const mates = move.teamBoost && this.party.includes(att) ? this.party.filter(f => f !== att && !f.fainted).map(f => {
        const slot = this.duo ? this.heroSlots.find(sl => sl.f === f) : undefined;
        return slot ? { x: slot.spr.x, y: slot.spr.y - 36 } : this.headSpot(f) ?? { x: -16, y: spr.y - 60 };
      }) : undefined;
      await (CHARGES[move.id] ?? chaosBoost)({ scene: this, s: spr, dir, amount: n, mates, dust: (x, y, k) => this.dust(x, y, k) });
    } else await emerlBoost({ scene: this, s: spr, p: att, dir, center: o => this.center(o), burst: (x, y, c, k) => this.burst(x, y, c, k) });
    this.setActionSpeed(null);
    spr.play(att.anim('idle'));
    const before = att.boost;
    att.gainBoost(n);
    if (move.recoil) {
      // Blood Chaos: kost HP, maar nooit zijn laatste
      const cost = Math.min(att.hp - 1, Math.ceil(att.maxHp * move.recoil));
      att.hp -= cost;
      this.hitFlash(spr);
      if (cost > 0) { this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${cost}`, '#ff9a5a'); if (this.party.includes(att)) this.hpTick(att); }
    }
    if (att === this.player) this.setBox(this.pBox, att, true);
    const got = att.boost - before;
    await this.say(`${this.who(att)} gained ${Math.min(got, n)} Boost!`, 450);
    // Blood Chaos: ATK erbij
    for (const [k, v] of Object.entries(move.selfStages ?? {})) await this.changeStage(att, k as StageKey, v ?? 0);
    // Shared Chaos: de rest van het team krijgt ook Boost (de bank ook)
    if (move.teamBoost && this.party.includes(att)) {
      const mates = this.party.filter(f => f !== att && !f.fainted && f.boost < MAX_BOOST);
      for (const f of mates) { f.gainBoost(move.teamBoost); if (this.duo) this.setBox(this.boxOf(f), f, true); }
      if (mates.length) { audio.sfx('statup', { volume: 0.5 }); await this.say(`${mates.map(f => f.name).join(' and ')} got ${move.teamBoost} Boost!`, 450); }
      this.refreshPartyHeads();
    }
    // Chaos Focus: de volgende aanval is zeker een crit
    if (move.focus) { att.focused = true; this.popWord(att, 'FOCUSED!', '#ff6ad8'); await this.wait(300); }
  }

  private async doCharge(att: Fighter) {
    const spr = att === this.player ? this.hero : this.foe;
    this.chargeFx(spr);
    att.charged = true;
    await this.wait(450);
    await this.say(`${this.who(att)} is charging up! Its next attack deals ${chargeMult(att)}x damage!`, 500);
  }

  private chargeFx(spr: Phaser.GameObjects.Sprite) {
    audio.sfx('spindash', { volume: 0.6 });
    const c = this.center(spr);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = this.add.image(c.x + Math.cos(a) * 46, c.y + Math.sin(a) * 46, 'px').setScale(3).setTint(i % 2 ? 0xffd23a : 0xff8a3a)
        .setDepth(spr.depth + 1).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: p, x: c.x, y: c.y, alpha: 0.2, duration: 380, delay: i * 18, ease: 'Quad.easeIn', onComplete: () => p.destroy() });
    }
    this.tweens.add({ targets: spr, x: spr.x + 3, duration: 40, yoyo: true, repeat: 5 });
    this.time.delayedCall(380, () => shockwave(this, c.x, c.y, 0xff9a3a, 38, 260));
  }

  /**
   * Passive-tabje boven de HP-box, bijgewerkt zodra er iets verandert:
   * Sonic Speed "SPEED +38%", Lucky Swing (vanaf ATK +2) "CRIT 100%" / "CRIT 2x" / "CRIT 2x +30%".
   */
  private speedTagText = '';
  private updateSpeedTag() {
    const tag = this.pBox?.speedTag;
    if (!tag) return;
    const p = this.player, e = this.enemy;
    // (ook als de vijand net KO is of nog moet komen: het label blijft staan, tegen de laatste/volgende vijand)
    const live = !!p && !!e;
    let label = '', crit = false, rocks = false;
    const l = live ? luckyInfo(p!) : null;
    // (Long Hammer: de extra aanval is 50% in plaats van 30%)
    const extra = l && l.extra > 0 && this.party.includes(p!) && this.hasRelic('longHammer') ? Math.max(l.extra, 0.5) : l?.extra ?? 0;
    if (l && l.crit >= 1) {   // pas vanaf ATK +2 (altijd crit)
      label = l.mult > 1.5 ? `CRIT ${l.mult}x${extra ? ` +${Math.round(extra * 100)}%` : ''}` : `CRIT ${Math.round(l.crit * 100)}%`;
      crit = true;
    } else if (live && p!.def.passive?.id === 'speedster') {
      const bonus = Math.round((speedBonus(p!, e!) - 1) * 100);
      if (bonus > 0) label = `SPEED +${bonus}%`;
    // (zijn crit-kans uit Fly-vijanden staat er bewust niet bij, dat maakte het tabje lelijk; Duncan, 22 dec 2026)
    } else if (live && usesDebris(p!) && p!.debris > 0) { label = `DEBRIS ${p!.debris}/${MAX_DEBRIS}`; rocks = true; }
    if (label === this.speedTagText) { this.layoutFieldTag(); return; }
    this.speedTagText = label;
    this.layoutFieldTag();
    tag.setText(label);
    const g = this.pBox.speedTagBg!;
    g.clear();
    if (!label) return;
    // Heroes-stijl: gekleurd bold-vlak (blauw = Sonic Speed, roze = Lucky Swing), zoals de level-up-kaartjes
    bold(g, tag.x - 11, tag.y - 1, tag.width + 16, 13, crit ? KIT.pink : rocks ? TEAL_DEEP : KIT.blue, crit ? KIT.pinkDark : rocks ? 0x0a3e50 : KIT.blueDark, 6);
  }

  /** "!" boven een opgeladen vijand, zodat je ziet dat er een dubbele klap aankomt. */
  /** duo: het "!" boven elke vijand die oplaadt (of wiens bom bijna ontploft) */
  private intentFxDuo = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Container>();
  private intentIcon() {
    const g = this.add.graphics();
    g.fillStyle(HUD.outline).fillCircle(0, 0, 9);
    g.fillStyle(0xff7a2a).fillCircle(0, 0, 7.5);
    g.fillStyle(0xffd23a).fillCircle(-2, -2, 3);
    const t = this.add.text(0, 0, '!', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#5a1800', strokeThickness: 3 }).setOrigin(0.5).setScale(1.5);
    return this.add.container(0, 0, [g, t]).setDepth(21).setName('intent');
  }
  private updateIntent() {
    // (Egg Saucer: als hij deze beurt dichtknijpt, bij zijn laatste schild iedereen pakt, of ontploft)
    const hand = (f: Fighter) => f.rule?.id === 'bigHand' && !this.blasting && (onLastShield(f) || crushIn(f.rule, false) === 1) && !this.outCold(f);
    const warn = (f?: Fighter) => !!f && (f.charged || hand(f) || (f.def.trait === 'bomber' && f.fuse === 0) || f.rule?.pose === 3 || ((strikeNext(f.rule, onLastShield(f)) || f.rule?.bomb === 0) && !this.outCold(f)) || (f.rule?.id === 'momentum' && onLastShield(f) && !this.foe.anims.currentAnim?.key.endsWith('_roll')) || ((isHigh(f) || this.bigShell(f)) && !this.outCold(f))) && !f.fainted;
    if (this.duo || this.intentFxDuo.size) {
      this.intentFx?.destroy(); this.intentFx = undefined;
      const want = new Set(this.duo ? this.foeSlots.filter(sl => !sl.gone && sl.spr.visible && warn(sl.f)).map(sl => sl.spr) : []);
      for (const [spr, c] of this.intentFxDuo) if (!want.has(spr)) { c.destroy(); this.intentFxDuo.delete(spr); }
      for (const spr of want) {
        let c = this.intentFxDuo.get(spr);
        if (!c) { c = this.intentIcon(); this.intentFxDuo.set(spr, c); }
        // schuin linksboven het lijf (boven de koppen en rechts zitten in een duo de ringen en de tas)
        const c0 = this.center(spr);
        c.setPosition(c0.x - 24, c0.y - 22 + Math.sin(this.statusClock / 160) * 3).setScale(1 + 0.08 * Math.sin(this.statusClock / 90));
        if (Math.floor(this.statusClock / 220) !== Math.floor((this.statusClock - 16) / 220)) this.ghost(spr, 0xff9a3a);
      }
      if (this.duo) return;
    }
    const e = this.enemy;
    const show = warn(e) && this.foe?.visible;
    if (!show) { this.intentFx?.destroy(); this.intentFx = undefined; return; }
    if (!this.intentFx) {
      const g = this.add.graphics();
      g.fillStyle(HUD.outline).fillCircle(0, 0, 9);
      g.fillStyle(0xff7a2a).fillCircle(0, 0, 7.5);
      g.fillStyle(0xffd23a).fillCircle(-2, -2, 3);
      const t = this.add.text(0, 0, '!', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#5a1800', strokeThickness: 3 }).setOrigin(0.5).setScale(1.5);
      this.intentFx = this.add.container(0, 0, [g, t]).setDepth(21).setName('intent');
    }
    const top = this.foe.y - this.bodyHeight(this.foe) - 12;
    // (de Egg Ball: links naast hem, want boven hem komt elke beurt zijn SPD-pijltje; een hoge boss ook, want boven hem hangen de knoppen)
    // (de Aero Egg neemt het mee omhoog, rechts naast zijn kop)
    // (de Egg Saucer: tussen zijn ring en zijn hand in)
    const tall = this.tallFoe(), side = e.rule?.id === 'momentum' || tall, high = isHigh(e), arm = !!this.saucerArm;
    this.intentFx.setPosition(high ? this.foe.x + 20 : side ? this.foeHome.x - (arm ? 56 : 48) : this.foe.x, (high ? this.foe.y - 62 : side ? this.foeHome.y - (arm ? 46 : tall ? 84 : 68) : top) + Math.sin(this.statusClock / 160) * 3).setScale(1 + 0.08 * Math.sin(this.statusClock / 90));
    // af en toe een oranje schim: hij staat te trillen van de energie
    if (Math.floor(this.statusClock / 220) !== Math.floor((this.statusClock - 16) / 220)) this.ghost(this.foe, 0xff9a3a);
  }

  /** Nieuw character vrijgespeeld: een gouden kaartje, glinsters en "Alright!" van het character. */
  private async unlockBanner(id: string, name: string) {
    const lines: Record<string, string> = { sonic: 'sonicalright', tails: 'tailsalright', knuckles: 'knucklesalright', cream: 'creamalright', amy: 'amywohoo', shadow: 'shadowhuh' };
    if (lines[id]) this.time.delayedCall(250, () => audio.voice(lines[id] as Parameters<typeof audio.voice>[0]));
    this.time.delayedCall(260, () => { this.burst(W - 90, 115, 0xf2c230, 16); audio.sfx('ringchime'); });
    await this.heroCard(this.enemy.def.id === id ? this.enemy : new Fighter(id, 1), 'UNLOCKED!', [name.toUpperCase(), 'Now playable!'],
      { gold: true, wide: true, sound: 'confirm2', hold: 1700 });
  }

  /** De Sonic Factory (FactoryScene; vroeger de wereldkaart): het gevecht pauzeert, je loopt rond en springt een monitor in. */
  private showMap(fromZone: string, toZone: string, step: number, options?: RouteOption[], first = false, startRelic?: StartRelic) {
    // de training in de pipe: die past je rings en tickets aan (en de moves van je team); na de Factory lezen we ze terug
    const wallet = { rings: this.rings, tickets: { train: this.buffs.trainTickets, move: this.buffs.moveTickets, gold: this.buffs.goldTickets } };
    const sync = () => {
      const spent = wallet.rings !== this.rings || wallet.tickets.train !== this.buffs.trainTickets || wallet.tickets.move !== this.buffs.moveTickets || wallet.tickets.gold !== this.buffs.goldTickets;
      this.rings = wallet.rings;
      this.buffs.trainTickets = wallet.tickets.train;
      this.buffs.moveTickets = wallet.tickets.move;
      this.buffs.goldTickets = wallet.tickets.gold;
      this.ringText.setText(`${this.rings}`);
      return spent;
    };
    return new Promise<RouteOption | undefined>(resolve => {
      // Save & Quit in het pauzemenu van de Factory: eerst wat de training veranderde, dan opslaan (Continue = weer de Factory)
      const quit = () => { sync(); this.autoSave(); };
      this.events.on('hubquit', quit);
      this.events.once('mapdone', (pick?: RouteOption) => {
        this.events.off('hubquit', quit);
        if (sync()) this.autoSave();
        resolve(pick);
      });
      this.scene.pause();
      this.scene.launch('Factory', {
        from: this.scene.key, order: this.zoneOrder, fromZone, toZone, step,
        hero: this.player.def.id, emeralds: this.emeralds, options, first, rings: this.rings, startRelic,
        train: this.tutorialMode ? undefined : { party: this.party, wallet },
      });
    });
  }

  /** Is deze wave in een zone die je als Wild koos? */
  private isWild() {
    if (this.tutorialMode || isFinalWave(this.wave)) return false;
    return this.wildZones.includes(zoneForWave(this.wave, this.zoneOrder).id);
  }

  /** WILD!-tabje onder het zone-chipje (onder de wave-titel). */
  private refreshWildTag() {
    if (!this.wildTag) {
      this.wildBg = markHud(this.add.graphics().setDepth(20));
      this.wildTag = markHud(text(this, 0, 5, 'WILD!', '#ffffff', 8, '#000000', 3).setOrigin(1, 0).setDepth(20));
      this.wildTag.setInteractive({ useHandCursor: true });
      this.tipOn(this.wildTag, () => this.richTip(this.wildTag!.x - this.wildTag!.width, this.wildTag!.y + 14, 'WILD AREA', [
        { text: `Enemies {b}+${Math.round((WILD.foeHp - 1) * 100)}% HP{/} and {b}ATK{/}, {b}${WILD.duo}x duo battles{/}, rival {b}+${WILD.rivalShields} shield{/}.` },
        { label: 'REWARDS', color: RICH.good, text: `Rings {n}x${WILD.rings}{/}, {g}better reward cards{/}, and the zone boss drops a {g}relic{/}.` },
      ]));
    }
    const on = this.isWild() && this.waveText.visible;
    // onder het zone-chipje, met de rechterkant gelijk (Duncan koos mock-up A, 19 dec 2026: naast het chipje liep hij over BATTLE LOG);
    // geen zone-effect: op de plek van het chipje. In een duo staat het chipje lager (onder de ringteller, ver van de knoppen):
    // daar blijft WILD! ernaast, anders hangt hij tussen de vijanden
    const chip = !!this.fieldEffect && !!this.fieldText.text, w = this.wildTag.width + 12;
    const right = this.duo ? (chip ? this.fieldText.x - 15 : W - 24) : W - 24 - RingCounter.W - 6;
    const y = this.duo ? 17 + RingCounter.H + 8 : chip ? 35 : 20;
    this.wildTag.setVisible(on).setPosition(right - 5, y);
    // rood Heroes-tabje achter het woord
    this.wildBg?.clear();
    if (on) bold(this.wildBg!, right - w, y - 2, w, 13, KIT.red, KIT.redDark, 5);
  }

  /** "Alright!" / "Yeah!" van je character bij de victory-pose. */
  private victoryVoice(who: Fighter = this.player) {
    const boss = isBossWave(this.wave);
    const lines: Record<string, string[]> = {
      sonic: ['sonicalright', 'sonicyeah'], tails: boss ? ['tailsbosswin'] : ['tailsalright', 'tailsyeah'],
      knuckles: ['knucklesalright', 'knucklescool'], cream: boss ? ['creambosswin'] : ['creamalright', 'creamyeah'],
      amy: boss ? ['amybosswin'] : ['amywohoo', 'amyyeah'],
      // na een boss: "Didn't even break a sweat."
      shadow: boss ? ['shadowsweat'] : ['shadowhmph', 'shadowhuh'],
    };
    const opts = lines[who.def.id];
    if (opts) audio.voice(Phaser.Utils.Array.GetRandom(opts) as Parameters<typeof audio.voice>[0]);
  }

  private async loseRun() {
    clearRun();
    audio.stopMusic(1200);
    await this.say(this.party.length > 1 ? 'The whole team is down!' : `${this.player.name} is down!`, 400);
    await this.say(`Game over at wave ${this.wave}.`, 600);
    this.menu = 'gameover';
    this.toSummary(false);
  }

  /** Naar de run summary (game over of gewonnen). */
  private toSummary(victory: boolean) {
    const data = buildSummary({ victory, wave: this.wave, rings: this.rings, emeralds: this.emeralds, bag: this.bag,
      timeMs: Date.now() - this.runStart, defeatedBy: this.defeatedBy, party: this.party, test: TEST_MODE, relics: this.relics });
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(victory ? 'Ending' : 'Summary', data));
  }

  // ---------------------------------------------------------------- rewards + shop
  /**
   * Reward-scherm in PokéRogue-stijl: bovenaan 3 gratis item monitors, daaronder de shop
   * met items voor je tas en een Reroll-knop. Uitleg staat in het tekstvak onderin.
   */
  // ================================================================ relics
  /** Speed Set (5): je team ontwijkt 20% vaker (niet tegen Lock-On). */
  /** Speed Set (3 relics): +15% ontwijken, ook bovenop de 70% van Super Sonic en Super Shadow (Duncan: dat mag met relics omhoog). */
  private setDodge(tgt: Fighter, att: Fighter) { return this.party.includes(tgt) && tgt.iced <= 0 && this.set('speed') >= 3 && !att.has('lockOn') ? 0.15 : 0; }
  private hasRelic(id: string) { return this.relics.includes(id); }
  /**
   * Naambalk op een kaart: geen zwarte balken meer (Sonic Heroes is kleurrijk), maar een witte Heroes-plaat met de
   * tekst in de kleur van de kaart. Geeft de tekstkleur en de rand van de tekst terug.
   */
  private barPlate(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, lean: number, top: number, _bottom?: number) {
    bold(g, x, y, w, h, KIT.paper, KIT.paperDark, lean);
    const c = Phaser.Display.Color.ValueToColor(top);
    // (te lichte kaartkleuren, zoals goud of crème, worden donkerder zodat ze op wit leesbaar blijven)
    // (grijs, zoals common, ook donkerder: anders is het op wit nauwelijks te lezen)
    return { col: c.clone().darken(c.s < 0.3 ? 35 : c.v > 0.8 ? 40 : 10).rgba, stroke: '#ffffff' };
  }
  /** Emerl op wave 5 mag je run niet beëindigen */
  /** Chaos Emeralds, met de Replica als extra */
  private emeraldPower() { return this.emeralds + (this.hasRelic('emeraldReplica') ? 1 : 0); }
  /** Antidote: gif en bevriezing duren bij je team 1 beurt korter. */
  private statusTurns(tgt: Fighter, n: number) {
    if (!this.party.includes(tgt) || !this.hasRelic('antidote')) return n;
    this.relicFlash('antidote'); this.relicToast('antidote', '-1 TURN', RICH.good);
    return Math.max(1, n - 1);
  }
  /** Schade-bonus van relics voor deze aanval van je team: alleen wat het wordt, er gaat nog niks op. */
  private relicMult(att: Fighter, tgt: Fighter, move: MoveDef) {
    let m = this.relicDmgBonus(att);
    // Egg Anchor: +10% per SPD-stage dat je langzamer bent dan de vijand
    if (this.hasRelic('eggAnchor')) m += 0.1 * Math.max(0, tgt.stage('spd') - att.stage('spd'));
    if (!isAttack(move)) return m;
    if (this.gloveSpringFor === att) m += 0.3;
    // Riders Goggles: de eerste aanval van de wave (de rake klap zelf zit in act)
    if (this.hasRelic('ridersGoggles') && this.rv.goggles) m += GOGGLES_DMG;
    // (een echte "2x", geen +%: die telt als laatste keer 2)
    if (this.hasRelic('flameShield') && this.wave <= 10 && this.rv.flame) m *= 2;
    return m;
  }
  /** Schade-bonus van relics voor een aanval van je team. Wat maar één keer werkt is hierna op. */
  private relicDamage(att: Fighter, tgt: Fighter, move: MoveDef) {
    const m = this.relicMult(att, tgt, move);
    if (!isAttack(move)) return m;
    if (this.gloveSpringFor === att) { this.gloveSpringFor = undefined; this.relicFlash('gloveSpring'); }
    if (this.hasRelic('ridersGoggles') && this.rv.goggles) { this.rv.goggles = false; this.relicFlash('ridersGoggles'); this.relicToast('ridersGoggles', `SURE HIT, +${Math.round(GOGGLES_DMG * 100)}% DMG`, RICH.good); }
    if (this.hasRelic('flameShield') && this.wave <= 10 && this.rv.flame) { this.rv.flame = false; this.relicFlash('flameShield'); }
    return m;
  }
  /**
   * Hoeveel extra schade je relics nu geven voor elke aanval van `att` (voor de DMG op de statkaart). Alleen wat altijd
   * geldt: geen dingen die van de move of het doelwit afhangen (Egg Anchor, Glove Spring).
   * Alle procenten worden bij elkaar opgeteld (+35% en +50% = +85%), niet met elkaar vermenigvuldigd: anders maakt elke
   * relic alle andere sterker en kom je aan het eind boven de +350%.
   */
  private relicDmgBonus(att: Fighter) {
    let m = 1;
    // Phantom Ruby: +5% per verhoogd stapje
    if (this.hasRelic('phantomRuby')) m += RUBY_DMG * rubySteps(att.stages);
    if (this.hasRelic('emeraldReplica')) m += EGGMAN.replicaPer * this.emeraldPower();
    if (this.hasRelic('flameRing')) m += 0.2;
    // Life Belt: +1% per HP-verandering in je team (max 50%, per zone)
    if (this.hasRelic('lifeBelt')) m += this.lifeBeltPct() / 100;
    // Fly Set (5): +2% per verlaagde stat die je kreeg, de hele run
    m += (this.relicState.flyDmg ?? 0) / 100;
    // Fly Set (3): na een heal 2 beurten +10%
    if (att.healBuff > 0 && this.set('fly') >= 3) m += 0.1;
    if (this.hasRelic('inhibitorRings') && att.def.id === 'shadow') m += inhibitorDmg(att.boostMoved);
    if (this.hasRelic('cyanSigil') && usesDebris(att)) m += SIGIL_PER * att.debris;
    if (this.hasRelic('ringEnergy')) m += this.ringEnergyDmg();
    if (this.hasRelic('masterShard')) m += this.emeraldPower() === 0 ? SHARD_NONE : SHARD_PER * this.emeraldPower();
    if (this.hasRelic('flameShield') && this.wave > 10) m += 0.25;
    if (this.hasRelic('animalCapsule')) m += 0.03 * Math.floor((this.relicState.capsule ?? 0) / 10);
    if (this.hasRelic('darkGaiaShard')) m += 0.3;
    return m;
  }
  /** Lucky Swing, met Long Hammer 50% in plaats van 30% */
  private luckyChance(att: Fighter, move: MoveDef) {
    const c = luckyExtraChance(att, move);
    return this.teamChance(att, c > 0 && this.party.includes(att) && this.hasRelic('longHammer') ? Math.max(c, 0.5) : c);
  }
  /** Stats die relics aan je team geven (opnieuw bij elke wave en elke nieuwe relic). */
  private applyRelicStats() {
    for (const f of this.party) {
      f.basicPlus = 0;
      f.critPlus = 0;
      // rewards: Critical Lens (hele run) en de Cores (een paar waves)
      f.critFlat = CRIT_LENS * this.buffs.critLens;
      f.core = { atk: this.coreMult('atk'), def: this.coreMult('def'), spd: this.coreMult('spd') };
      f.ultMinus = this.hasRelic('crystalRing') ? 1 : 0;
      f.basicGainPlus = this.hasRelic('badnikBattery') ? 1 : 0;
      // Air Necklace: kansen x1,5; Air Shoes: +5% crit per SPD-verhoging
      f.chanceMult = this.hasRelic('airNecklace') ? 1.5 : 1;
      f.spdCrit = this.hasRelic('airShoes') ? 0.05 : 0;
      // Dark Gaia Shard en Mimic Chip: allebei 15% minder max HP
      f.hpMult = (this.hasRelic('darkGaiaShard') ? 0.85 : 1) * (this.hasRelic('mimicChip') ? EGGMAN.mimicHp : 1);
      f.hp = Math.min(f.hp, f.maxHp);
    }
  }
  private coreMult(k: CoreStat) { return this.buffs.cores[k] > 0 ? 1 + CORE_BOOST : 1; }
  /** Rival's Challenge: na zone 1 op elke gewone wave 10% kans op een rival */
  private challengeChance() { return this.hasRelic('rivalsChallenge') && !isBossWave(this.wave) && this.wave > 10 ? 0.1 : 0; }
  /** Tails' Toolbox: tas +1 (+2 na wave 20) en 2 items per gevecht */
  private bagSize() { return BAG_SIZE + (this.hasRelic('tailsToolbox') ? (this.wave > 20 ? 2 : 1) : 0); }
  private itemsPerFight() { return ITEMS_PER_FIGHT + (this.hasRelic('tailsToolbox') ? 1 : 0); }
  /** Training Weights: tot wave 30 +50% EXP */
  /** EXP Scope: +1% EXP per 10 rings (max +50%) */
  private expMult() {
    return (this.hasRelic('trainingWeights') && this.wave <= 30 ? 1.5 : 1) * (this.hasRelic('expScope') ? 1 + Math.min(0.5, Math.floor(this.rings / 10) / 100) : 1);
  }
  /** Begin van een wave: Mystic Melody en Egg Engine. */
  private async relicWaveStart() {
    this.applyRelicStats();
    const team = this.party.filter(f => !f.fainted);
    // Phantom Ruby: 25% kans dat alle veranderingen van 1 stat weg zijn (bij het hele team)
    const rk = this.hasRelic('phantomRuby') ? rubyHit(this.sr) : undefined;
    if (rk && this.party.some(f => f.stages[rk] !== 0)) {
      this.relicFlash('phantomRuby');
      await bigBanner(this, {
        title: 'PHANTOM RUBY!', sub: `ALL ${rk.toUpperCase()} CHANGES WERE RESET!`, colors: RELIC_COLOR.eggman, subColor: RICH.bad,
        art: (x, mid) => this.relicIcon(RELICS.phantomRuby, x, mid, 30),
        onShow: () => {
          audio.sfx('statdown', { volume: 0.7 });
          for (const f of this.party) f.stages[rk] = 0;
          if (!this.duo) this.setBox(this.pBox, this.player, false);
        },
      });
    }
    // Training Weights: tot wave 30 SPD -1 (verhoogde SPD blijft), daarna SPD +1
    if (this.hasRelic('trainingWeights')) for (const f of team) {
      if (this.wave <= 30) { if (f.stages.spd <= 0) f.stages.spd = Math.min(f.stages.spd, -1); }
      else f.stages.spd = Math.max(f.stages.spd, 1);
    }
    // Time Attack: per 10 snelle overwinningen SPD +1 (max +3)
    const ta = Math.min(3, Math.floor((this.relicState.timeAttack ?? 0) / 10));
    if (this.hasRelic('timeAttack') && ta > 0) for (const f of team) f.stages.spd = Math.max(f.stages.spd, ta);
    if (!this.duo) this.setBox(this.pBox, this.player, false);
    // Bubble Shield: na wave 10 50% kans op een Shield
    if (this.hasRelic('bubbleShield') && this.wave > 10 && !this.buffs.shieldHit && this.sr() < 0.5) {
      this.buffs.shieldHit = true; this.updateShield(); this.relicFlash('bubbleShield');
      this.relicToast('bubbleShield', 'SHIELD UP', RICH.stat);
      await this.wait(400);
    }
    // Mimic Chip (Eggman): in rival- en boss-gevechten neemt je team hun counter-traits over (en hun stat-verhogingen: zie mimicRaise)
    for (const f of this.party) f.counters = [];
    if (this.hasRelic('mimicChip') && this.bigFight()) {
      const traits = [...new Set(this.foesUp().flatMap(f => f.counters))];
      if (traits.length) {
        for (const f of this.party) f.counters = [...traits];
        this.relicFlash('mimicChip');
        const names = `{n}${traits.map(t => COUNTERS[t].name).join('{/} + {n}')}{/}`;
        if (this.rival) await this.foeCard('MIMIC CHIP!', `Your team copied: ${names}`, { colors: [0x9a4ae0, 0x3a1470], icon: (x, y) => this.relicIcon(RELICS.mimicChip, x, y, 28) });
        else await mimicCutIn(this, traits.map(t => COUNTERS[t].name.toUpperCase()), (x, y) => this.relicIcon(RELICS.mimicChip, x, y, 28));
      }
    }
  }
  /**
   * Relics voor wie er in het veld staat. Pas nadat je gekozen hebt wie er vecht: in een 2 tegen 2 kreeg alleen je leider ze, en wie meteen
   * wisselde was de ATK +3 van Ancient Light weer kwijt.
   */
  private async relicFieldStart() {
    const field = this.fieldHeroes().filter(f => !f.fainted), boxes = () => { for (const f of field) this.setBox(this.boxOf(f), f, false); };
    // Egg Engine: elke 2 waves 50% kans op een volle Boost-meter voor je hele team, ook op de bank
    if (this.hasRelic('eggEngine') && this.wave % 2 === 0 && this.sr() < EGGMAN.engineChance) {
      for (const f of this.party) if (!f.fainted) f.gainBoost(MAX_BOOST);
      boxes();
      this.relicFlash('eggEngine');
      audio.sfx('speedup', { volume: 0.6 });
      this.relicToast('eggEngine', this.party.length > 1 ? 'FULL BOOST FOR ALL' : 'FULL BOOST', RICH.stat);
      await this.wait(400);
    }
    // Dash Panel: rival- en boss-gevechten beginnen met +1 Boost
    if (this.hasRelic('dashPanel') && this.bigFight()) {
      const fs = field.filter(f => f.boost < MAX_BOOST);
      if (fs.length) {
        for (const f of fs) f.gainBoost(1);
        boxes();
        this.relicFlash('dashPanel'); this.relicToast('dashPanel', '+1 BOOST', RICH.stat);
        audio.sfx('speedup', { volume: 0.5 });
        await this.wait(400);
      }
    }
    // Mimic Chip: begint een vijand al met verhoogde stats, dan heb jij die ook
    await this.mimicStart(this.foesUp());
    // Ancient Light: in rival- en boss-gevechten kies je een houding (ATK +3 of DEF +3)
    if (this.hasRelic('ancientLight') && this.bigFight()) await this.ancientLight();
  }
  /** Rival- of boss-gevecht (ook een Eggman Alarm-boss). */
  private bigFight() { return !this.tutorialMode && (isBossWave(this.wave) || this.rv.ruby || !!this.rival); }
  /** Ancient Light: kies Attack (ATK +3) of Defend (DEF +3) voor wie er nu vecht. */
  private async ancientLight() {
    const team = (this.duo ? this.heroSlots.filter(sl => !sl.gone).map(sl => sl.f) : [this.player]).filter(f => !f.fainted);
    if (!team.length) return;
    this.relicFlash('ancientLight');
    this.menu = 'busy';
    const noLock = !!(window as unknown as { __noInputLock?: boolean }).__noInputLock;
    const fight = this.rival ? 'RIVAL FIGHT' : isBossWave(this.wave) || this.rv.ruby ? 'BOSS FIGHT' : '';
    const ui = stanceCards(this, fight, noLock ? 0 : HOLD_MS);
    this.relicPick = { key: ui.key };
    const pick = await ui.done;
    this.relicPick = undefined;
    const k: StageKey = pick === 1 ? 'def' : 'atk';
    for (const f of team) await this.changeStage(f, k, 3, 'Ancient Light! ');
    if (!this.duo) this.setBox(this.pBox, this.player, false);
  }
  /** Dobbelsteen voor de extra beurt van de Speed Set (de tests zetten hem vast). */
  /** Welke stat omhoog gaat als een schild breekt (de tests zetten hem vast). */
  private rageRoll = () => Math.random();
  private extraTurnRoll = () => this.luckRoll(true);
  /** Air Necklace: kansen van je team x1,5 (max 100%). Niet voor ontwijken. */
  private teamChance(att: Fighter, p: number) { return this.party.includes(att) && this.hasRelic('airNecklace') ? Math.min(1, p * 1.5) : p; }
  /** Life Belt: hoeveel % schade erbij (max 50) */
  /** Ring Energy: +1% per 25 rings, hoogstens +50%. */
  private ringEnergyDmg() { return Math.min(0.5, Math.floor(this.rings / 25) * 0.01); }
  private lifeBeltPct() { return typeof this.relicState.lifeBelt === 'number' ? Math.min(50, this.relicState.lifeBelt) : 0; }
  /** Een HP-verandering in je team (voor Life Belt). */
  private hpTick(f: Fighter) {
    if (!this.hasRelic('lifeBelt') || !this.party.includes(f) || this.lifeBeltPct() >= 50) return;
    this.relicState.lifeBelt = this.lifeBeltPct() + 1;
  }
  /**
   * Genezen in een gevecht door een relic of set (Power Gloves, Warrior Feather, Power Set): het getal boven de sprite,
   * en daarna de relics die op een heal reageren (onHealed).
   */
  private async healFighter(f: Fighter, amount: number, relic: string, quiet = false) {
    const h = Math.min(f.maxHp - f.hp, Math.ceil(amount * this.healFactor()));
    if (h <= 0 || f.fainted) return;
    f.hp += h;
    const spr = this.sprOf(f);
    if (!quiet) hearts(this, spr.x, spr.y - this.bodyHeight(spr) * 0.6, 5, 0x7cf07c);
    this.popNumber(spr.x - (quiet ? 14 : 0), spr.y - this.bodyHeight(spr) - 4, `+${h}`, '#7cf07c');
    if (!quiet && RELICS[relic]) this.relicToast(relic, `+${h} HP`, RICH.good);
    await this.setBox(this.boxOf(f), f, !quiet);
    await this.onHealed(f, h);
  }
  /** Een heal op meerdere teamgenoten tegelijk (Chao Care, Chao Blessing): de Healing Ring slaat maar één keer. */
  private async onHealedTeam(fs: Fighter[]) {
    fs.forEach((f, i) => { if (i > 0) this.healTicks(f); });
    if (fs.length) await this.onHealed(fs[0], 1);
  }
  /** Life Belt en Fly Set (3) voor een heal */
  private healTicks(f: Fighter) {
    this.hpTick(f);
    if (this.set('fly') >= 3 && !f.fainted) { f.healBuff = 2; this.setFlash('fly', f); }
  }
  /** Iemand van je team werd in een gevecht genezen: Life Belt, Fly Set (3) en Healing Ring. */
  private async onHealed(f: Fighter, h: number) {
    if (h <= 0 || !this.party.includes(f)) return;
    this.healTicks(f);
    // Healing Ring: elke heal raakt de vijand voor 2% van je rings (nooit KO)
    const foe = this.foesUp()[0];
    if (this.hasRelic('healingRing') && foe && foe.hp > 1 && this.rings >= 50) {
      const dmg = Math.min(foe.hp - 1, Math.max(1, Math.floor(this.rings * 0.02)));
      foe.hp -= dmg;
      loadCannon(foe.rule, dmg);
      const spr = this.sprOf(foe);
      this.hitFlash(spr);
      this.burst(this.center(spr).x, this.center(spr).y, 0xf2c230, 10);
      audio.sfx('ringchime', { volume: 0.5 });
      this.popNumber(spr.x, spr.y - this.bodyHeight(spr) - 4, `-${dmg}`, '#f2c230');
      this.relicFlash('healingRing');
      this.relicToast('healingRing', `RING HIT -${dmg}`, RICH.num);
      await this.setBox(this.boxOf(foe), foe, true);
      await this.wait(300);
    }
  }
  /**
   * Begin van elke beurt: Thunder Shield (je verlaagde stats springen naar de vijand), Fly Set (5) (een random stat
   * omlaag, +2% schade voor de hele run) en Speed Set (5) (sneller dan de vijand: 10% kans op een extra beurt).
   */
  private async turnStartRelics() {
    const heroes = (this.duo ? this.heroSlots.filter(sl => !sl.gone).map(sl => sl.f) : [this.player]).filter(f => !f.fainted);
    const foe = this.foesUp()[0];
    if (!foe) return;
    for (const f of heroes) {
      // Cyan Sigil (Silver): elke beurt een brokstuk erbij
      if (this.hasRelic('cyanSigil') && usesDebris(f) && f.debris < MAX_DEBRIS) { f.debris++; this.relicFlash('cyanSigil'); this.setBox(this.boxOf(f), f, false); }
      // Thunder Shield: de verlagingen die je al had gaan naar de vijand
      const down = (Object.keys(f.stages) as StageKey[]).filter(k => f.stages[k] < 0);
      if (this.hasRelic('thunderShield') && down.length) {
        this.relicFlash('thunderShield');
        this.relicToast('thunderShield', 'DEBUFFS JUMP OVER', RICH.stat);
        for (const k of down) {
          const n = f.stages[k];
          f.stages[k] = 0;
          this.popAbove(this.sprOf(f), statTag(this, k.toUpperCase(), -n));
          await this.changeStage(foe, k, n, 'Thunder Shield! ');
        }
        this.setBox(this.boxOf(f), f, false);
      }
      // Fly Set (5): een random stat omlaag, en elke verlaging +2% schade voor de rest van de run
      if (this.set('fly') >= 5) {
        const open = (['atk', 'def', 'spd', 'acc'] as StageKey[]).filter(k => f.stages[k] > -6);
        if (open.length) {
          const k = Phaser.Utils.Array.GetRandom(open);
          this.setFlash('fly');
          await this.changeStage(f, k, -1, 'Fly Set! ');
          this.relicState.flyDmg = (this.relicState.flyDmg ?? 0) + 2;
          this.setBox(this.boxOf(f), f, false);
        }
      }
    }
    // Speed Set (5): sneller dan de vijand = 10% kans op een extra beurt (3 keer per zone)
    const fast = heroes.some(f => f.spd > foe.spd);
    if (this.set('speed') >= 5 && fast && (this.relicState.speedExtra ?? 0) < 3 && this.extraTurnRoll() < 0.1) {
      this.relicState.speedExtra = (this.relicState.speedExtra ?? 0) + 1;
      for (const f of this.foesUp()) this.timeStopped.set(f, 'speed');
      this.setFlash('speed');
      await this.heroCard(heroes[0], 'SPEED SET', ['EXTRA TURN', `${this.relicState.speedExtra}/3 this zone`], { hold: 900, lineColor: RICH.good, lineColor2: RICH.num });
    }
  }
  /** Na een gewonnen wave: Shovel Claw graaft soms een Health Ring op, de Chao Egg komt uit na 5 waves. */
  /** Level cap van deze zone (geen cap in de tutorial). */
  private levelCap() { return this.tutorialMode ? Infinity : levelCap(this.wave); }

  private async relicWaveEnd() {
    const er = this.rng(STREAM.waveEnd);
    // (alleen met plek in je tas, zoals de Fishing Rod: Duncan, 20 dec 2026, hij groef er eerst onbeperkt bij. De worp gaat altijd door,
    // zodat de rest van de random-reeks gelijk blijft)
    if (this.hasRelic('shovelClaw') && er() < 0.15 && bagCount(this.bag) < this.bagSize()) {
      this.bag.healthRing = (this.bag.healthRing ?? 0) + 1;
      this.relicFlash('shovelClaw');
      this.relicToast('shovelClaw', '+1 HEALTH RING', RICH.good);
      await this.wait(500);
    }
    // Star Post: na een rival geneest het hele team 15%
    if (this.hasRelic('starPost') && this.rival) {
      const hurt = this.party.filter(f => !f.fainted && f.hp < f.maxHp);
      if (hurt.length) {
        for (const f of hurt) f.hp = Math.min(f.maxHp, f.hp + Math.ceil(f.maxHp * STAR_POST_HEAL * this.healFactor()));
        audio.sfx('heal1');
        this.sparkles(this.hero);
        this.relicFlash('starPost'); this.relicToast('starPost', `TEAM +${Math.round(STAR_POST_HEAL * 100)}% HP`, RICH.good);
        this.refreshPartyHeads();
        await this.setBox(this.pBox, this.player, true);
        await this.onHealedTeam(hurt);
        await this.wait(400);
      }
    }
    // Big's Fishing Rod: na een boss een gratis shop-item, als er plek is
    if (this.hasRelic('fishingRod') && isBossWave(this.wave) && !isFinalWave(this.wave) && bagCount(this.bag) < this.bagSize()) {
      const it = pickWith(shopStock(this.wave), er);
      this.bag[it.id] = (this.bag[it.id] ?? 0) + 1;
      audio.sfx('confirm2');
      this.relicFlash('fishingRod'); this.relicToast('fishingRod', `+1 ${it.name.toUpperCase()}`, RICH.good);
      await this.wait(600);
    }
    // Mystery Chao Egg (start): na wave 25 kies je 1 uit 3 rare relics
    if (this.hasRelic('mysteryChaoEgg') && this.wave >= 25) {
      this.relics = this.relics.filter(id => id !== 'mysteryChaoEgg');
      
      await this.chaoBanner('IT HATCHED!', 'CHOOSE 1 OF 3 RARE RELICS', 'sbfx_chao_red_hop', [KIT.green, KIT.greenDark]);
      const opts = rollRelics(3, this.relics, this.party.map(f => f.def.id), er, r => r.tier === 'rare');
      const pick = opts.length ? await this.chooseRelic(opts, 'MYSTERY CHAO EGG', { skip: false }) : undefined;
      if (pick) await this.gainRelic(pick.id);
    }
    if (this.hasRelic('chaoEgg')) {
      this.relicState.chaoEgg = (this.relicState.chaoEgg ?? 0) + 1;
      if (this.relicState.chaoEgg >= 10) {
        const rare = RELIC_LIST.filter(r => r.tier === 'rare' && !this.relics.includes(r.id) && (!r.hero || this.party.some(f => f.def.id === r.hero)));
        this.relics = this.relics.filter(id => id !== 'chaoEgg');
        this.relicState.chaoEgg = undefined;
        
        if (rare.length) {
          const r = pickWith(rare, er);
          await this.gainRelic(r.id, () => this.chaoBanner('IT HATCHED!', `NEW RARE RELIC: ${r.name.toUpperCase()}`, 'sbfx_chao_red_hop', [KIT.green, KIT.greenDark], r.id));
        }
      }
    }
  }
  /** Death Egg Blueprint: vaak 1-2 Eggman Monitors tussen de rewards. */
  private relicRewards(list: RewardDef[]) {
    const egg = REWARDS.find(r => r.id === 'eggman');
    if (!this.hasRelic('deathEggBlueprint') || !egg) return list;
    // 30% twee, 50% één, 20% geen (= 80% kans op minstens één)
    const roll = this.rewardRng();
    const n = roll < 0.3 ? 2 : roll < 0.8 ? 1 : 0;
    const out = [...list];
    const free = out.map((r, i) => (r === egg ? -1 : i)).filter(i => i >= 0);
    shuffleWith(free, this.rewardRng);
    for (const i of free.slice(0, Math.max(0, n - out.filter(r => r === egg).length))) out[i] = egg;
    return out;
  }
  /** Set-niveau van je team (0, 3 of 5). */
  private set(t: 'speed' | 'fly' | 'power') { return setLevel(this.relics, t); }
  /** Een set-bonus doet iets: de RELICS-knop licht op. */
  private setFlash(t: SetType, f = this.player) { this.hudTabs?.pulse('relics'); this.log.tag(`${t.toUpperCase()} SET`, { speed: '#1a6ad8', fly: '#c89010', power: '#c83a30' }[t], f); }

  /** Icoon van een relic (tijdelijk een bestaand sprite), geschaald naar `size` px. */
  private relicIcon(r: RelicDef, x: number, y: number, size: number) {
    const [key, frame] = r.icon;
    const img = key === 'shard' ? this.add.image(x, y, 'emeralds', 'emerald_green_0') : frame ? this.add.image(x, y, key, frame) : this.add.image(x, y, key);
    return img.setScale(size / Math.max(img.width, img.height));
  }

  /** Emerald-teller linksboven: in de kleur van de laatste emerald, grijs zolang je er geen hebt. */
  private updateEmeraldCounter() {
    if (!this.emeraldIcon) return;
    const n = this.emeralds;
    if (n > 0) this.emeraldIcon.clearTint().setAlpha(1).play(`emerald_${EMERALDS[Math.min(n, EMERALDS.length) - 1]}`);
    else this.emeraldIcon.stop().setFrame('emerald_white_0').setTint(0x30344a).setAlpha(0.75);
    this.emeraldCount.setText(`${n}/${EMERALDS.length}`);
  }

  private toast?: Phaser.GameObjects.Container;
  /**
   * Een relic doet iets: de RELICS-knop klapt even open tot een balkje (icoon, naam in de type-kleur, effect in kleur).
   * Het tekstvak blijft leeg; het staat ook in de battle log (`log` uit: dan staat het daar al, bij de stat zelf).
   */
  private relicToast(id: string, effect: string, col: string = RICH.good, log = true) {
    const r = RELICS[id];
    if (r && log) this.log.relic(id, effect, col);
    if (!r || this.quietSay) return;
    this.toast?.destroy();
    const x0 = 53, y0 = 2;
    const name = text(this, 0, 0, r.name.toUpperCase(), relicText(r), 8, '#000000', 3);
    const eff = text(this, 0, 0, effect, col, 8, '#000000', 3);
    const w = 26 + Math.max(name.width, eff.width) + 8, h = 22;
    const g = this.add.graphics();
    bold(g, x0, y0, w, h, KIT.blue, KIT.blueDark, 6);
    const icon = this.relicIcon(r, x0 + 16, y0 + h / 2, 14);
    name.setPosition(x0 + 28, y0 + 2); eff.setPosition(x0 + 26, y0 + 12);
    const c = markHud(this.add.container(0, 0, [g, icon, name, eff]).setDepth(46).setAlpha(0));
    c.x = -8;
    this.toast = c;
    this.tweens.add({ targets: c, x: 0, alpha: 1, duration: 160, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1700, duration: 260, onComplete: () => { c.destroy(); if (this.toast === c) this.toast = undefined; } });
  }

  /** Een relic laat zien dat hij iets doet: de RELICS-knop licht even op. */
  private relicFlash(id: string) {
    if (!RELICS[id] || !this.hudTabs) return;
    this.hudTabs.pulse('relics');
    const at = this.hudTabs.at('relics');
    this.burst(at.x, at.y, 0xffffff, 6);
  }

  /** Mag er nu een venster open (RELICS, BUFFS, BATTLE LOG)? Alleen als jij aan zet bent, en er niet al iets openstaat. */
  private canOpenWindow() { return !this.relicPick && !this.testMenu && !this.tutorialMode && !this.typeChart && ['command', 'fight', 'reward', 'target'].includes(this.menu); }
  /** Je relics (J, of klik op RELICS): een raster met de uitleg van de gekozen relic, en hoe ver je sets zijn. */
  private openRelicList(first = 0) {
    if (!this.canOpenWindow()) return;
    this.closePanels();
    const items = this.relics.map((id): GridItem => {
      const r = RELICS[id], hs = this.relicSub(r);
      return { name: r.name, desc: this.relicDesc(r), catch: r.catch, colors: relicColors(r), icon: (x, y, size) => this.relicIcon(r, x, y, size),
        side: hs ? [hs[0].toUpperCase(), hs[1]] : [r.type === 'neutral' || r.type === 'eggman' ? TIER_LABEL[r.tier] : `${r.type.toUpperCase()}  ${TIER_LABEL[r.tier]}`, relicText(r)] };
    });
    this.openWindow({ title: 'RELICS', items, first, toggle: 'j', empty: 'No relics yet. Beat a rival to get one!',
      foot: { h: SET_H + 2, items: SET_TYPES.map(t => this.setItem(t)),
        draw: (x, y, w) => [new SetBar(this, Math.round(x + (w - setBarWidth(18)) / 2), y, this.relics, 18)],
        spots: (x, y, w) => SET_TYPES.map((_, i) => ({ x: Math.round(x + (w - setBarWidth(18)) / 2) + i * (SET_W + 18), y, w: SET_W, h: SET_H })) } });
  }
  /** Een set in het relic-venster: de twee bonussen, en hoe ver je bent. */
  private setItem(t: SetType): GridItem {
    const b = setBonuses(this.relics, t);
    return { name: setLabel(t), colors: RELIC_COLOR[t], icon: (x, y, size) => { const i = this.add.image(x, y, `type_${t}`); return i.setScale(size / Math.max(i.width, i.height)); },
      side: [b[1].on ? 'MAX' : `${b[1].have} RELIC${b[1].have === 1 ? '' : 'S'}`, b[1].on ? KIT.textGold : '#d0d6ee'],
      desc: b.map(x => `${x.on ? '{g}' : '{n}'}${x.need} RELICS${x.on ? ' ON' : ` (${x.have}/${x.need})`}:{/} ${x.text}`).join('\n') };
  }
  /** Wijs je een set aan in het relic-keuzescherm: de bonussen in een vakje erboven. */
  private setTips(bar: SetBar) {
    bar.hits.forEach((z, i) => this.tipOn(z, () => this.showSetTip(SET_TYPES[i], bar.x + i * (SET_W + 6), bar.y)));
  }
  private showSetTip(t: SetType, x: number, bottom: number) {
    const col = relicText({ type: t } as RelicDef);
    this.richTip(x, 0, setLabel(t), setBonuses(this.relics, t).map(b => ({ label: b.on ? `${b.need} RELICS  ON` : `${b.need} RELICS  (${b.have}/${b.need})`, color: b.on ? RICH.good : col, text: b.text })));
    const tip = this.hudTip;
    tip?.setDepth(62).setY(bottom - 20 - Math.ceil(tip.getBounds().height));
  }
  /** Alles wat nu meetelt (K, of klik op BUFFS): buffs van je team, en (rood) wat tegen je werkt. */
  private openBuffList() {
    if (!this.canOpenWindow()) return;
    this.closePanels();
    const items = this.activeBuffs().map((b): GridItem => {
      const bad = BAD_BUFFS.has(b.key);
      return { name: b.name, desc: this.colorize(b.desc), colors: bad ? [KIT.red, KIT.redDark] : b.pct ? [KIT.orange, KIT.orangeDark] : [KIT.blue, KIT.blueDark],
        icon: (x, y, size) => { const im = this.hudIcon(b.icon).setPosition(x, y); if (b.tint) im.setTint(b.tint); return im.setScale(size / Math.max(im.width, im.height)); },
        count: b.count && b.count > 1 ? `${b.count}` : undefined, side: b.pct ? [`+${b.pct}% DMG`, KIT.textGold] : bad ? ['ENEMY', '#ff8a7a'] : undefined };
    });
    this.openWindow({ title: 'BUFFS', items, toggle: 'k', empty: 'No buffs right now.' });
  }
  private openWindow(o: Omit<Parameters<typeof gridWindow>[1], 'onClose'>) {
    const w = gridWindow(this, { ...o, onClose: () => { this.relicPick = undefined; } });
    this.relicPick = { info: true, ...w };
  }
  /** De battle log (L, of klik op de knop). */
  private openLog() {
    if (!this.canOpenWindow()) return;
    this.closePanels();
    const w = this.log.open(this, () => { this.relicPick = undefined; });
    this.relicPick = { info: true, key: w.key };
  }
  private closePanels() {
    this.hideHudTip();
    if (this.enemyPanel.open) this.enemyPanel.close();
    if (this.zonePanel.open) this.toggleZone(false);
    if (this.infoLayer.visible) this.toggleMoveInfo(false);
    this.toggleStats(false);
  }

  /** Lange relic-namen over twee regels (het kaartje is niet breed genoeg). */
  private relicCardLines(r: RelicDef, max = 14): [string, string] {
    const name = r.name.toUpperCase();
    if (name.length <= max) return [name, TIER_LABEL[r.tier]];
    const words = name.split(' ');
    let a = '';
    while (words.length && (a + ' ' + words[0]).trim().length <= max) a = (a + ' ' + words.shift()).trim();
    return [a, words.join(' ')];
  }

  /** Relic erbij: kaartje, en een set-kaartje als je net 3 of 5 van één type hebt. */
  private async gainRelic(id: string, banner?: () => Promise<void>) {
    const before = this.addRelic(id);
    if (before) await this.relicCards(id, before, banner);
    // Fake Emerald: alleen nu een berg rings
    if (before && id === 'fakeEmerald') {
      const n = rewardRings(this.wave, FAKE_EMERALD_MONITORS);
      this.relicState.fakeRings = n;
      this.spillRings(this.hero.x, this.hero.y - 30, n);
      await this.wait(1300);
    }
  }
  /** Relic aan de run toevoegen (zonder kaartjes); geeft de set-niveaus van daarvoor terug. */
  private addRelic(id: string) {
    const r = RELICS[id];
    if (!r || this.relics.includes(id)) return undefined;
    const before = Object.fromEntries(SET_TYPES.map(t => [t, setLevel(this.relics, t)])) as Record<string, number>;
    this.relics.push(id);
    this.applyRelicStats();
    if (id === 'sunglasses') this.applyZoneEffect(this.fieldEffect);
    if (id === 'chaoEgg') this.relicState.chaoEgg = 0;
    if (id === 'winterScarf') this.party.forEach(f => { f.cold += SCARF_TURNS; });
    if (id === 'inhibitorRings') this.party.forEach(f => { f.boostMoved = 0; });
    return before;
  }
  /** Een relic die in het eerste gevecht nog in beeld komt (`quiet`: NEW RELIC! stond al in de Sonic Factory). */
  private pendingRelic?: { id: string; before: Record<string, number>; quiet?: boolean };
  /** `banner` = een grote balk in plaats van het NEW RELIC-kaartje. */
  private async relicCards(id: string, before: Record<string, number>, banner?: () => Promise<void>) {
    const r = RELICS[id];
    this.relicFlash(id);
    if (banner) await banner();
    else await this.heroCard(undefined, 'NEW RELIC!', this.relicCardLines(r), {
      colors: relicColors(r), gold: r.tier === 'rare' || r.tier === 'eggman', wide: true, sound: 'relicget', icon: (x, y) => this.relicIcon(r, x, y, 24),
    });
    for (const t of SET_TYPES) {
      const lv = setLevel(this.relics, t);
      if (lv <= before[t]) continue;
      // (de hele uitleg staat bij het set-icoon links)
      audio.sfx('confirm2', { volume: 0.7 });
      await bigBanner(this, {
        title: `${SET_NAMES[t].toUpperCase()} SET ${lv === 5 ? 'MAX!' : 'ON!'}`, sub: SET_SHORT[t][lv === 5 ? 1 : 0], colors: RELIC_COLOR[t], subColor: lv === 5 ? RICH.num : '#ffffff', hold: 1800,
        art: (x, mid) => {
          const i = this.add.image(x, mid, `type_${t}`);
          return this.add.container(0, 0, [i.setScale(34 / Math.max(i.width, i.height)), ...this.bannerRelics(this.relics.filter(q => RELICS[q].type === t).slice(0, 5), mid)]);
        },
      });
    }
  }

  /** Na de winst: relic-keuze na een rival (1 uit 3) of een main boss (1 uit 3 Eggman-relics). */
  private async offerRelics() {
    if (this.tutorialMode) return;
    await this.relicWaveEnd();
    // Emerl: op wave 5 de Exp. Share (zie finishWin), op wave 85 de Gizoid Core: kies welk type hij telt
    if (this.enemy.def.id === EMERL) {
      if (this.wave <= 10) return;
      const core = await this.chooseRelic(['gizoidSpeed', 'gizoidFly', 'gizoidPower'].map(id => RELICS[id]).filter(r => !this.relics.includes(r.id)), 'GIZOID CORE', { skip: false });
      if (core) await this.gainRelic(core.id);
      return;
    }
    const mainBoss = isMainBossWave(this.wave) && !isFinalWave(this.wave);
    const rr = this.rng(STREAM.relics);
    const opts = mainBoss ? rollEggman(3, this.relics, rr)
      : this.rival && this.hasRelic('rivalsChallenge') ? rollRelics(3, this.relics, this.party.map(f => f.def.id), rr, r => r.tier !== 'common')
      : this.rival && this.enemy.def.id !== EMERL ? rollRelics(3, this.relics, this.party.map(f => f.def.id), rr) : [];
    if (opts.length) {
      // Eggman-relics kun je niet overslaan: je moet een nadeel nemen
      const pick = await this.chooseRelic(opts, mainBoss ? 'EGGMAN RELIC' : 'CHOOSE A RELIC', { skip: !mainBoss });
      if (pick) await this.gainRelic(pick.id);
    }
    // Wild zone: de boss aan het eind laat een relic vallen (1 van 3)
    if (this.isWild() && isBossWave(this.wave)) {
      const bonus = rollRelics(3, this.relics, this.party.map(f => f.def.id), rr);
      if (bonus.length) {
        const pick = await this.chooseRelic(bonus, 'WILD BONUS', { skip: true });
        if (pick) await this.gainRelic(pick.id);
      }
    }
  }

  /** Relic Capsule (reward): kies 1 uit 2 relics. Is er niks meer te krijgen, dan een stapel rings. */
  private async relicCapsule() {
    const opts = rollRelics(2, this.relics, this.party.map(f => f.def.id), this.rewardRng);
    const pick = opts.length ? await this.chooseRelic(opts, 'RELIC CAPSULE', { skip: false }) : undefined;
    if (pick) { await this.gainRelic(pick.id); return; }
    const n = rewardRings(this.wave, 2);
    this.rings += n;
    this.ringText.setText(`${this.rings}`);
    await this.say(`The capsule was full of rings: +${n}!`, 500);
  }

  /** Move Upgrade: kies 1 van de n nieuwe moves voor je team; hij vervangt de oude, de hele run. */
  private async offerUpgrades(n = 3, rng: () => number = Math.random) {
    const opts = rollUpgrades(n, this.party, rng);
    if (!opts.length) return;
    const noLock = !!(window as unknown as { __noInputLock?: boolean }).__noInputLock;
    const ui = moveUpgradeScreen(this, opts, noLock ? 0 : HOLD_MS);
    this.relicPick = { key: ui.key };
    const u = await ui.done;
    this.relicPick = undefined;
    if (!u) return;
    applyUpgrade(u);
    await this.learnedBanner(u);
  }
  private learnedBanner(u: MoveUpgrade) {
    const d = u.f.def;
    return bigBanner(this, {
      title: `${MOVES[u.to].name.toUpperCase()}!`, sub: `${d.name.toUpperCase()} LEARNED A NEW MOVE`, colors: HERO_COLORS[d.id] ?? [KIT.blue, KIT.blueDark], subColor: '#ffffff',
      art: (x, _mid, floor) => this.add.sprite(x + 4, floor, d.atlas).setOrigin(0.5, 1).setScale(d.scale).setFlipX(!d.facesRight).play(u.f.anim('victory')),
    });
  }

  /**
   * Begin van een run: 1 uit 4 (Speed, Fly, Power en een Eggman-relic) of RANDOM, bij Tails in de Sonic Factory (niet over
   * te slaan). NEW RELIC! staat daar al in beeld; in het eerste gevecht licht alleen RELICS nog even op.
   */
  private startGift(): StartRelic {
    return {
      options: startChoices(this.party.map(f => f.def.id)),
      desc: r => this.relicDesc(r),
      pick: r => { const before = this.addRelic(r.id); if (before) this.pendingRelic = { id: r.id, before, quiet: true }; },
    };
  }

  /**
   * Relic-keuze: kaarten in de kleur van hun type, met een SKIP-knop (rival, main boss) of, aan het begin van een run,
   * op een eigen scherm met het cast-plaatje en een (nog uitgeschakelde) RANDOM-knop.
   */
  private chooseRelic(options: RelicDef[], title: string, o: { skip?: boolean; start?: boolean } = {}): Promise<RelicDef | undefined> {
    return new Promise(resolve => {
      // (muisklikken tellen pas na dezelfde pauze als de toetsen)
      const openedAt = performance.now() + ((window as unknown as { __noInputLock?: boolean }).__noInputLock ? 0 : HOLD_MS);
      const prevMenu = this.menu;
      this.menu = 'relic';
      this.pointer?.setVisible(false);
      const layer = markHud(this.add.container(0, 0).setDepth(46));
      // venster met het nadeel van een Eggman-relic (C ingedrukt houden)
      let catchBox: Phaser.GameObjects.Container | undefined;
      let catchOf: RelicDef | undefined;
      let sets: SetBar | undefined;
      const hideCatch = () => { catchBox?.destroy(); catchBox = undefined; catchOf = undefined; sets?.setVisible(true); };
      const showCatch = (r?: RelicDef) => {
        hideCatch();
        if (!r?.catch) return;
        catchOf = r;
        sets?.setVisible(false);
        const cb = markHud(this.add.container(0, 0).setDepth(47));
        // onder de kaarten, over het tekstvak heen
        const t = this.add.text(W / 2 - 124, 236, r.catch, { fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 2, wordWrap: { width: 250 }, stroke: '#000000', strokeThickness: 3 });
        const h = 22 + t.height;
        const g = this.add.graphics();
        bold(g, W / 2 - 140, 222, 280, h, KIT.red, KIT.redDark, 8);
        cb.add([g, text(this, W / 2 - 124, 225, 'SIDE EFFECT', KIT.textGold, 8, '#000000', 3), t]);
        cb.y = Math.min(0, H - 3 - (222 + h));
        catchBox = cb;
      };
      if (o.start && this.textures.exists('relic_start_bg')) layer.add(this.add.image(W / 2, H / 2, 'relic_start_bg').setDisplaySize(W, H));
      layer.add(this.add.rectangle(0, 0, W, H, 0x05060c, o.start ? 0.35 : 0.7).setOrigin(0));
      // titel: grote Heroes-banner linksboven ("RELIC", "EGGMAN RELIC", ...) met een klein "pick one" erachter
      const tb = titleBanner(this, title.replace('CHOOSE A ', ''), title.startsWith('EGGMAN') ? 0x9a2a8a : KIT.blue, title.startsWith('EGGMAN') ? 0x3a0a34 : KIT.blueDark, -16, 6, 16, 'pick one');
      layer.add([tb.g, tb.t, tb.n!]);
      // de banner groeit mee met lange titels (MYSTERY CHAO EGG)
      if (tb.t.x + tb.t.width + 70 > 184) { tb.g.clear(); bold(tb.g, -16, 6, tb.t.x + tb.t.width + 90, 32, title.startsWith('EGGMAN') ? 0x9a2a8a : KIT.blue, title.startsWith('EGGMAN') ? 0x3a0a34 : KIT.blueDark, 16); }
      // linksonder je drie sets: hoeveel relics je van elk hebt, en wat de gekozen relic eraan toevoegt
      sets = new SetBar(this, 14, 229, this.relics);
      layer.add(sets);
      this.setTips(sets);
      const n = options.length;
      // (breed genoeg voor de langste teksten: 3 kaarten vullen net het scherm)
      const cw = n >= 4 ? 100 : 142, gap = n >= 4 ? 112 : 154, cy = 124;
      // (de kaart loopt schuin: een teken minder, dan raakt niks de rand)
      const cols = Math.floor((cw - 12) / 8) - (n < 4 ? 1 : 0);
      const sels: Phaser.GameObjects.Graphics[] = [];
      options.forEach((r, i) => {
        const c = this.add.container(W / 2 + (i - (n - 1) / 2) * gap, cy);
        const [top, bottom] = relicColors(r);
        const sel = this.add.graphics().setVisible(false);
        slant(sel, -cw / 2 - 5, -79, cw + 10, 172, 8, KIT.gold);
        const g = this.add.graphics();
        bold(g, -cw / 2, -74, cw, 162, top, bottom, 8);
        medallion(g, 6, -48, 17);
        // het naamplaatje: een lange naam ("CHAOS EMERALD REPLICA") krijgt een plaatje van twee regels
        const nb = this.add.graphics();
        const [l1, l2] = this.relicCardLines(r, cols), rows = l2 === TIER_LABEL[r.tier] ? [l1] : [l1, l2];
        const nameCol = this.barPlate(nb, -cw / 2 - 2, -28, cw + 10, 4 + rows.length * 11, 4, top, bottom);
        const name = rows.map((l, k) => centerIn(text(this, 0, 0, l, nameCol.col, 8, nameCol.stroke, 3), -cw / 2 - 2, -28 + k * 11, cw + 10, 15, 4));
        // uitleg: gecentreerd, met getallen en stats in kleur
        const desc = this.add.container(0, 0);
        let descY = rows.length > 1 ? 2 : -10;
        for (const line of wrapChars(this.relicDesc(r), cols)) {
          const row = this.add.container(0, 0);
          richLine(this, 0, 0, line, '#ffffff', row, undefined, undefined, '#000000');
          row.setPosition(Math.round(3 - row.getBounds().width / 2), descY);
          desc.add(row);
          descY += 11;
        }
        c.add([sel, g, nb, ...name, desc]);
        // nadeel (Eggman-relics): niet uitgeschreven op de kaart, maar C ingedrukt houden (of eroverheen gaan)
        if (r.catch) {
          const se = liveText(this.add.text(0, descY + 3, '', { fontFamily: FONT, fontSize: '8px', color: '#ff7a7a', align: 'center', lineSpacing: 2, stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5, 0), () => by('SIDE EFFECT:\nHOLD C', `SIDE EFFECT:\nHOLD ${controls.name('c').toUpperCase()}`, 'SIDE EFFECT:\nTAP HERE'));
          se.setInteractive({ useHandCursor: true });
          se.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) showCatch(r); });
          se.on('pointerout', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) hideCatch(); });
          se.on('pointerdown', (p: Phaser.Input.Pointer) => { cursor = i; refresh(); if (p.wasTouch && catchOf === r) hideCatch(); else showCatch(r); });
          c.add(se);
        }
        const icon = this.relicIcon(r, 6, -48, 24);
        this.tweens.add({ targets: icon, y: icon.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 180 });
        // tier/type als tabje bovenop
        const label = `${r.type === 'eggman' || r.type === 'neutral' ? '' : SET_NAMES[r.type as 'speed'].toUpperCase() + ' '}${TIER_LABEL[r.tier]}`;
        // tabje: de zeldzaamheid in zijn eigen kleur, met het type-icoontje ervoor (Speed / Fly / Power),
        // gecentreerd op de bovenrand van de schuine kaart (die ligt bovenaan 8 px naar rechts)
        void label;
        const tab = this.add.graphics();
        const tl = text(this, 0, -81, TIER_LABEL[r.tier], KIT.text, 8, '#000000', 3).setOrigin(0, 0);
        const typed = r.type === 'speed' || r.type === 'fly' || r.type === 'power';
        const iw = typed ? 13 : 0;
        const tw = tl.width + iw + 16;
        const [tt1, tt2] = RELIC_TIER_TAB[r.tier];
        bold(tab, 8 - tw / 2 - 2, -85, tw, 15, tt1, tt2, 5);
        centerIn(tl, 8 - tw / 2 - 2, -85, tw, 15, 5, iw);
        const tIcon = typed ? this.add.image(tl.x - 6, -78, `type_${r.type}_core`) : undefined;
        c.add([icon, tab, tl, ...(tIcon ? [tIcon] : [])]);
        c.setSize(cw, 162).setInteractive({ useHandCursor: true });
        c.on('pointerover', () => { cursor = i; refresh(); });
        c.on('pointerdown', (p: Phaser.Input.Pointer) => {
          const was = cursor === i;
          if (onlyPicks(p, was)) { cursor = i; audio.sfx('cursormove'); refresh(); return; }
          if (performance.now() < openedAt) return;
          cursor = i; finish();
        });
        sels.push(sel);
        layer.add(c);
      });
      // knoppen onderaan: SKIP (rival / main boss) of RANDOM (startscherm, nog uit)
      const btnLabel = o.skip ? 'SKIP' : o.start ? 'RANDOM' : '';
      let btnSel: Phaser.GameObjects.Graphics | undefined;
      if (btnLabel) {
        // (rechtsonder: links staan je sets)
        const bx = o.start ? W / 2 : W - 66, by = 237;
        btnSel = this.add.graphics().setVisible(false);
        slant(btnSel, bx - 42, by - 3, 86, 19, 6, KIT.gold);
        const bg = this.add.graphics();
        bold(bg, bx - 38, by, 78, 13, o.start ? 0x50566e : KIT.red, o.start ? 0x2a2e40 : KIT.redDark, 6);
        const bt = text(this, bx + 4, by + 1, btnLabel, o.start ? '#9aa0b8' : KIT.text, 8, '#000000', 3).setOrigin(0.5, 0);
        const hit = this.add.zone(bx - 54, by - 8, 112, 36).setOrigin(0).setInteractive({ useHandCursor: !o.start });
        hit.on('pointerover', () => { if (o.skip) { cursor = n; refresh(); } });
        hit.on('pointerdown', () => { if (o.skip) { cursor = n; finish(); } });
        layer.add([btnSel, bg, bt, hit]);
        if (o.start) layer.add(text(this, bx + 3, by + 16, '(coming later)', '#9aa0b8', 8, '#000000', 3).setOrigin(0.5, 0));
      }
      let cursor = 0;
      const maxCursor = o.skip ? n : n - 1;
      const refresh = () => {
        sels.forEach((g, i) => g.setVisible(i === cursor));
        btnSel?.setVisible(cursor === n);
        const t = options[cursor]?.type;
        sets?.show(t === 'speed' || t === 'fly' || t === 'power' ? t : undefined);
        if (catchBox) showCatch(options[cursor]);
      };
      const finish = () => {
        const pick = cursor < n ? options[cursor] : undefined;
        hideCatch();
        this.hideHudTip();
        audio.sfx(pick ? 'confirm2' : 'back', { volume: 0.7 });
        this.relicPick = undefined;
        this.tweens.add({ targets: layer, alpha: 0, duration: 180, onComplete: () => layer.destroy() });
        this.menu = prevMenu;
        resolve(pick);
      };
      this.relicPick = {
        key: (k: string) => {
          if (['arrowleft', 'a', 'arrowup', 'w'].includes(k)) { cursor = (cursor + maxCursor) % (maxCursor + 1); audio.sfx('cursormove'); refresh(); }
          else if (['arrowright', 'd', 'arrowdown', 's'].includes(k)) { cursor = (cursor + 1) % (maxCursor + 1); audio.sfx('cursormove'); refresh(); }
          else if (['z', 'enter', ' '].includes(k)) finish();
          else if (['x', 'escape', 'backspace'].includes(k) && o.skip) { cursor = n; finish(); }
          // C: het nadeel (Eggman), of wat de set van deze relic doet
          else if (k === 'c' && !catchBox && options[cursor]?.catch) showCatch(options[cursor]);
          else if (k === 'c') { const t = SET_TYPES.indexOf(options[cursor]?.type as SetType); if (t >= 0 && sets) this.showSetTip(SET_TYPES[t], sets.x + t * (SET_W + 6), sets.y); }
        },
        keyUp: () => { hideCatch(); this.hideHudTip(); },
      };
      layer.setAlpha(0);
      this.tweens.add({ targets: layer, alpha: 1, duration: 200 });
      refresh();
      // (de eerste keer: Tails legt de types en de set-bonus uit; Z sluit eerst de tip, dan pas kies je)
      void this.tip('relicSets');
    });
  }

  private openRewards() {
    this.menu = 'reward';
    this.cursor = 1;
    this.rewardRow = 0;
    this.rerolls = 0;
    this.rewardRng = this.rng(STREAM.rewards);
    const layer = this.add.container(0, 0).setDepth(40);
    // het hele scherm: de onderbalk en het tekstvak gaan weg, en het veld loopt onderin over in donkerblauw
    const back = this.add.graphics();
    back.fillStyle(0x05060c, 0.62).fillRect(0, 0, W, 150);
    back.fillGradientStyle(0x05060c, 0x05060c, 0x0a1244, 0x0a1244, 0.62, 0.62, 1, 1).fillRect(0, 150, W, PANEL_Y - 150);
    back.fillGradientStyle(0x0a1244, 0x0a1244, 0x05082a, 0x05082a, 1).fillRect(0, PANEL_Y, W, H - PANEL_Y);
    layer.add(back);
    this.setPanel(false);
    // bovenaan blijven je emeralds, relics, rings en tas staan; links de shop als lijst, rechts de rewards als brede balken
    const g = this.add.graphics();
    bold(g, SHOP.x, SHOP.y, SHOP.w, SHOP.h, KIT.blue, KIT.blueDark, 10);
    const tab = (x: number, y: number, label: string, top: number, bottom: number) => {
      const t = text(this, 0, 0, label, KIT.text, 8, '#000000', 3);
      bold(g, x, y, t.width + 18, 15, top, bottom, 5);
      centerIn(t, x, y, t.width + 18, 15, 5);
      layer.add(t);
    };
    layer.add(g);
    tab(SHOP.x + 16, SHOP.y - 10, 'SHOP', KIT.red, KIT.redDark);
    this.rewardLayer = layer;
    for (const o of [this.hudTabs, this.emeraldIcon, this.emeraldCount]) o.setDepth(41);
    // je info-box, het zone-label en de hoofdjes zijn hier niet nodig
    // (de team-meter een eigen tween: zie closeRewards)
    this.tweens.add({ targets: [this.pBox.root, this.fieldText, this.fieldBg, ...this.partyHeads], alpha: 0, duration: 200 });
    if (this.soloGauge.length) this.tweens.add({ targets: this.soloGauge, alpha: 0, duration: 200 });
    this.buildShopRow();
    // tutorial: vaste, simpele rewards
    const R = (rid: string) => REWARDS.find(r => r.id === rid)!;
    this.buildRewardRow(this.tutorialMode ? [R('core_atk'), R('rings'), R('core_spd')] : undefined);
    this.cursor = Math.min(this.cursor, this.rewardCards.length - 1);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 200 });
    this.refreshCursor();
    this.tut?.event('reward');
    void this.tip('shop');
  }

  /** De onderbalk met het tekstvak aan of uit (uit tijdens het reward-scherm). */
  private setPanel(on: boolean) {
    this.panelBar.setVisible(on);
    this.msg.setVisible(on);
    if (!on) { this.cmdLayer.setVisible(false); this.fightLayer.setVisible(false); this.pointer.setVisible(false); }
  }
  /** Klein berichtje in het reward-scherm ("Amy recovered 20 HP!"): er is daar geen tekstvak. */
  private note?: Phaser.GameObjects.Container;
  private rewardNote(t: string) {
    this.note?.destroy();
    const src = this.colorize(t), cols = 40, body = this.add.container(0, 0);
    const n = richText(this, 0, 0, src, cols, 11, '#ffffff', body, undefined, '#000000'), w = Math.ceil(body.getBounds().width) + 26, h = n * 11 + 11;
    const g = this.add.graphics();
    bold(g, -w / 2, 0, w, h, KIT.green, KIT.greenDark, 6);
    body.setPosition(-w / 2 + 13, 5);
    const c = this.note = markHud(this.add.container(W / 2, 112, [g, body]).setDepth(62).setAlpha(0));
    this.tweens.add({ targets: c, alpha: 1, y: 108, duration: 140, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1500 + t.length * 12, duration: 240, onComplete: () => { c.destroy(); if (this.note === c) this.note = undefined; } });
  }

  /** Wat een reward van het gevecht nodig heeft. */
  private rewardCtx(): RewardCtx {
    return {
      player: this.player, party: this.party, wave: this.wave, buffs: this.buffs,
      nextIsBoss: isBossWave(this.wave + 1),
      gainRings: n => { this.rings += n; this.ringText.setText(`${this.rings}`); },
      rings: this.rings, interactive: true, relics: this.tradeable().length, zoneReset: this.zoneReset(),
    };
  }

  /** Weather Machine: wat hij nu met het zone-effect kan doen (niks vlak voor een nieuwe zone, of als er niks te resetten is). */
  private zoneReset(): RewardCtx['zoneReset'] {
    const kind = zoneForWave(this.wave, this.zoneOrder).effect?.kind;
    if (!kind || isBossWave(this.wave)) return undefined;
    if (kind === 'frostbite') {
      const cold = this.party.filter(f => !f.fainted && (f.cold < this.frostMax() || f.frozen > 0));
      return cold.length ? { kind, run: () => { cold.forEach(f => { f.cold = this.frostMax(); f.frozen = 0; }); return 'The whole team is warm again!'; } } : undefined;
    }
    if (kind === 'wind') return (this.relicState.wind ?? 0) > 0 ? { kind, run: () => { this.relicState.wind = 0; return 'The wind died down.'; } } : undefined;
    if (kind === 'heat' || kind === 'mirror') return this.zoneCalm > 0 ? undefined : { kind, run: () => { this.zoneCalm = WEATHER_TURNS; return `The zone calmed down for ${WEATHER_TURNS} turns.`; } };
    return undefined;
  }

  /** Rouge's Trade: je relics waar een andere van dezelfde rarity voor terug kan komen. */
  private tradeable() { return this.relics.filter(id => this.tradePool(id).length > 0); }
  private tradePool(id: string) {
    return RELIC_LIST.filter(r => r.tier === RELICS[id].tier && r.type !== 'eggman' && !this.relics.includes(r.id) && (!r.hero || this.party.some(f => f.def.id === r.hero)));
  }

  /** Icoon van een reward: een frame uit de ui-atlas, een losse monitor (mon_*) of een gemaakt plaatje. */
  private rewardIcon(r: RewardDef, y: number): Phaser.GameObjects.Image {
    const key = r.icon.replace('{hero}', this.player.def.id);
    if (key === 'shard') return this.add.image(0, y + 2, 'emeralds', 'emerald_green_0').setScale(1.6);
    if (key === 'emerald_fusion') return this.add.image(0, y, 'emeralds', 'emerald_purple_0').setScale(1.4);
    if (this.textures.exists(key)) return this.add.image(0, y, key);
    return this.add.image(0, y, 'ui', key);
  }

  /** `forced` = vaste rewards (voor tests en screenshots), anders 3 willekeurige. */
  private buildRewardRow(forced?: RewardDef[]) {
    this.rewardCards.forEach(c => c.destroy());
    // (moves zijn geen rewards meer: die koop je in de training; een zone-boss geeft een ticket, zie openRewards)
    this.rewardChoices = forced ?? this.relicRewards(rollRewards(this.rewardCtx(), this.hasRelic('deathEggBlueprint') ? 4 : 3, this.rewardRng, this.minTier, this.isWild() ? (isBossWave(this.wave) ? WILD_BOSS_TIER_ODDS : WILD_TIER_ODDS) : isBossWave(this.wave) || this.rv.ruby ? BOSS_TIER_ODDS : TIER_ODDS));
    this.rewardTab?.destroy();
    this.rewardTab = undefined;
    const n = this.rewardChoices.length, U = REWARDS_UI, pitch = Math.min(62, U.h / n);
    this.buildRollRow();
    this.rewardCards = this.rewardChoices.map((r, i) => {
      // 4 balken (Death Egg Blueprint): laag en rustig, alleen de naam en één korte regel (de kleur is de tier, de hele uitleg staat onderin)
      const four = n > 3;
      const w = U.w, h = four ? 37 : 48;
      const cx = U.x + w / 2 - Math.round((i - (n - 1) / 2) * 3), cy = Math.round(U.y + pitch * (i + 0.5)) + 1;
      const c = this.add.container(cx, cy).setData({ bw: w, bh: h, x0: cx });
      const col = TIER_COLOR[r.tier], left = -w / 2, top = -h / 2;
      const sel = this.add.graphics().setVisible(false).setName('sel');
      slant(sel, left - 5, top - 4, w + 10, h + 8, 8, KIT.gold);
      const g = this.add.graphics();
      bold(g, left, top, w, h, col, Phaser.Display.Color.ValueToColor(col).darken(45).color, 8);
      medallion(g, left + 28, 1, four ? 12 : 16);
      // naam op een witte balk, de uitleg eronder
      const name = text(this, left + 60, top + (four ? 6 : 8), r.name.toUpperCase(), '#1a2050', 8, '#ffffff', 3);
      const nw = Math.max(128, name.width + 16);
      bold(g, left + 50, top + (four ? 3 : 5), nw, 14, KIT.paper, KIT.paperDark, 4);
      centerIn(name, left + 50, top + (four ? 3 : 5), nw, 14, 4);
      const desc = this.add.container(0, 0);
      richText(this, left + 51, top + (four ? 23 : 24), (four && r.short || r.desc)(this.rewardCtx()), REWARD_COLS, 10, '#ffffff', desc, undefined, '#000000');
      const mon = this.rewardIcon(r, 1).setName('mon');
      mon.setX(left + 28).setScale(Math.min((four ? 17 : 24) / mon.height, (four ? 18 : 24) / mon.width, 1.6));
      // tier als tabje rechtsboven op de balk
      const tier = text(this, w / 2 - 3, top - 5, TIER_NAME[r.tier], KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      const tab = this.add.graphics();
      bold(tab, w / 2 - tier.width - 13, top - 9, tier.width + 18, 15, Phaser.Display.Color.ValueToColor(col).darken(15).color, Phaser.Display.Color.ValueToColor(col).darken(50).color, 5);
      centerIn(tier, w / 2 - tier.width - 13, top - 9, tier.width + 18, 15, 5);
      c.add([sel, g, name, desc, mon, ...(four ? [] : [tab, tier])]);
      if (four) { tab.destroy(); tier.destroy(); }
      c.setSize(w + 6, h + 6).setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { if (this.menu === 'reward') { this.rewardRow = 0; this.cursor = i; this.refreshCursor(); } });
      c.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapReward(p, 0, i));
      this.rewardLayer!.add(c);
      this.flipIn(c, i, r.tier, col);
      return c;
    });
  }

  /** Op een beloning (rij 0), iets in de shop (rij 1) of een knop eronder (rij 2) tikken of klikken. */
  private tapReward(p: Phaser.Input.Pointer, row: 0 | 1 | 2, i: number) {
    if (this.menu !== 'reward') return;
    const was = this.rewardRow === row && this.cursor === i;
    if (onlyPicks(p, was)) { this.rewardRow = row; this.cursor = i; audio.sfx('cursormove'); this.refreshCursor(); return; }
    this.rewardRow = row; this.cursor = i;
    this.confirm();
  }
  private rewardTab?: Phaser.GameObjects.Container;
  /** De twee knoppen onder de rewards: REROLL (met de prijs) en SKIP. */
  private buildRollRow() {
    this.rollButtons.forEach(b => b.destroy());
    const { y, h } = ROLL_UI, gap = 12, w0 = 132, w1 = REWARDS_UI.w - 10 - gap - w0;
    const button = (i: number, x: number, w: number, top: number, bottom: number) => {
      const b = this.add.container(x + w / 2, y + h / 2), g = this.add.graphics(), sel = this.add.graphics().setName('sel').setVisible(false);
      slant(sel, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 7, KIT.gold);
      bold(g, -w / 2, -h / 2, w, h, top, bottom, 6);
      b.add([sel, g]).setSize(w + 8, h + 10).setInteractive({ useHandCursor: true });
      b.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch && this.menu === 'reward') { this.rewardRow = 2; this.cursor = i; this.refreshCursor(); } });
      b.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapReward(p, 2, i));
      this.rewardLayer!.add(b);
      return b;
    };
    const coin = () => this.add.sprite(0, 0, 'ui', 'ring_0').setScale(0.6).setName('coin');
    // REROLL: het vraagteken-monitortje, het woord en wat het kost
    const roll = button(0, REWARDS_UI.x + 2, w0, 0x6a4ad0, 0x2a1464);
    roll.add([this.add.image(-w0 / 2 + 17, 0, 'ui', 'monitor_random').setScale(0.75), text(this, -w0 / 2 + 30, -6, 'REROLL', KIT.text, 8, '#000000', 3).setName('name'),
      text(this, w0 / 2 - 1, -6, '', KIT.textGold, 8, '#000000', 3).setOrigin(1, 0).setName('price'), coin()]);
    const skip = button(1, REWARDS_UI.x + 2 + w0 + gap, w1, KIT.red, KIT.redDark);
    skip.add(text(this, 3, -6, 'SKIP', KIT.text, 8, '#000000', 3).setOrigin(0.5, 0));
    this.rollButtons = [roll, skip];
    this.updatePrices();
  }

  /** Reward-kaart ligt eerst met de achterkant boven (blauw paneel met een draaiende ring) en draait dan om. */
  private flipIn(c: Phaser.GameObjects.Container, i: number, tier: Tier, col: number) {
    const back = this.add.container(c.x, c.y);
    const bw = c.getData('bw') as number, bh = c.getData('bh') as number;
    back.add(bold(this.add.graphics(), -bw / 2, -bh / 2, bw, bh, KIT.blue, KIT.blueDark, 8));
    back.add(this.add.sprite(0, 0, 'ui', 'ring_0').setScale(1.5).play('ring_spin'));
    this.rewardLayer!.add(back);
    c.setScale(1, 0);
    this.tweens.add({ targets: back, scaleY: 0, duration: 110, delay: 160 + i * 130, ease: 'Quad.easeIn', onComplete: () => {
      back.destroy();
      if (!c.active) return;
      this.tweens.add({ targets: c, scaleY: 1, duration: 170, ease: 'Back.easeOut', onComplete: () => this.cardShine(c, tier, col) });
      // zeldzaam: een paar glinsters bij het omdraaien (in de kaart zelf, dus boven het donkere scherm)
      if (tier !== 'common') for (let k = 0; k < (tier === 'ultraRare' ? 5 : 3); k++) {
        const sp = this.add.sprite(Phaser.Math.Between(-bw / 2 + 12, bw / 2 - 12), Phaser.Math.Between(-bh / 2, bh / 2), 'ui', 'sparkle_0').play({ key: 'sparkle', delay: k * 60 });
        c.add(sp);
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      }
    } });
  }

  /**
   * Zeldzame kaart: een glans die er af en toe schuin overheen glijdt (hoe zeldzamer, hoe vaker en feller); de twee
   * hoogste tiers glinsteren ook. De glans is pixel-art: per rij een paar losse pixels, zodat de schuine rand strak
   * getrapt is (een gedraaide rechthoek wordt rafelig), met een witte kern, randen in een lichte tint van de tier,
   * en een dun streepje erachter. Hij is afgesneden op de binnenkant van de kaart.
   */
  private cardShine(c: Phaser.GameObjects.Container, tier: Tier, col: number) {
    if (tier === 'common' || !c.active) return;
    const [alpha, every, core] = ({ uncommon: [0.45, 2600, 3], rare: [0.55, 2000, 4], superRare: [0.65, 1500, 5], ultraRare: [0.8, 1100, 6] } as const)[tier];
    const tint = Phaser.Display.Color.ValueToColor(col);
    const light = Phaser.Display.Color.GetColor(tint.red + (255 - tint.red) * 0.6, tint.green + (255 - tint.green) * 0.6, tint.blue + (255 - tint.blue) * 0.6);
    const g = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    c.addAt(g, 2);
    // masker op de binnenkant van de kaart; een masker volgt zijn container niet, dus elke frame mee naar de kaart
    const bw = c.getData('bw') as number, bh = c.getData('bh') as number;
    const maskG = slant(this.make.graphics({}, false), -bw / 2 + 1, -bh / 2 + 1, bw - 2, bh - 2, 8, 0xffffff);
    g.setMask(maskG.createGeometryMask());
    c.once(Phaser.GameObjects.Events.DESTROY, () => maskG.destroy());
    const top = -bh / 2 + 1, bottom = bh / 2 - 1, slope = 0.4;
    const draw = (p: number) => {
      g.clear();
      maskG.setPosition(c.x, c.y);
      const a = alpha * Math.min(1, Math.sin(p * Math.PI) * 1.8);
      if (a <= 0.01) return;
      const x0 = -bw / 2 - 20 + (bw + 50) * p;
      for (let y = top; y <= bottom; y++) {
        const x = Math.round(x0 + (y - top) * slope - 16);
        g.fillStyle(light, a * 0.4).fillRect(x - 2, y, 2, 1);
        g.fillStyle(0xffffff, a).fillRect(x, y, core, 1);
        g.fillStyle(light, a * 0.4).fillRect(x + core, y, 2, 1);
        g.fillStyle(0xffffff, a * 0.5).fillRect(x - 6, y, 1, 1);
      }
    };
    const st = { p: 0 };
    const tw = this.tweens.add({ targets: st, p: 1, duration: 620, repeat: -1, repeatDelay: every, ease: 'Sine.easeInOut', onUpdate: () => {
      if (!c.active) { tw.stop(); return; }
      draw(st.p);
    }, onRepeat: () => g.clear() });
    if (tier !== 'superRare' && tier !== 'ultraRare') return;
    const timer = this.time.addEvent({ delay: tier === 'ultraRare' ? 220 : 340, loop: true, callback: () => {
      if (!c.active) { timer.remove(); return; }
      const sp = this.add.sprite(Phaser.Math.Between(-bw / 2 + 8, bw / 2 - 8), Phaser.Math.Between(-bh / 2, bh / 2), 'ui', 'sparkle_0').play('sparkle');
      c.add(sp);
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    } });
  }

  /** Icoon voor een shop-item, getekend met sprites uit de ui-atlas. */
  private shopIcon(id: string, big = true): Phaser.GameObjects.GameObject[] {
    // heals: hoe voller het hartje, hoe meer het geneest
    const heart: Record<string, number> = { healthRing: 25, superRing: 50, hyperRing: 75, chiliDog: 100 };
    if (heart[id]) {
      const h = this.add.image(0, 0, `heart_${heart[id]}`);
      if (!big) return [h];
      h.setScale(1.5);
      this.tweens.add({ targets: h, scale: 1.65, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: heart[id] * 4 });
      return [h];
    }
    if (id === 'cureRing') {
      // Cure Ring: een mintgroene ring (geneest geen HP, maar statussen en verlaagde stats)
      const r = this.add.image(0, 0, 'ui', 'ring_0').setTint(0x7cf0c0);
      if (!big) return [r];
      r.setScale(1.6);
      this.tweens.add({ targets: r, scale: 1.75, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return [r];
    }
    if (id === 'revive') {
      // hoofdje van wie er KO is (of van je actieve character)
      const who = this.party.find(f => f.fainted) ?? this.player;
      const head = this.add.image(0, 0, 'ui', `head_${who.def.id}`).setScale(big ? 1.5 : 1);
      return [head];
    }
    // reroll
    return [this.add.sprite(0, 0, 'ui', 'monitor_random').setScale(1)];
  }

  /** Shop als lijst: icoon, naam, prijs en wat het doet (alles wat je al vrijspeelde blijft te koop). */
  private buildShopRow() {
    this.shopButtons.forEach(b => b.destroy());
    const cut = (this.hasRelic('eggMobileCore') ? 0.5 : 1) * (this.hasRelic('discountCard') ? DISCOUNT : 1);
    this.shopItems = shopStock(this.wave).map(i => i.price ? { ...i, price: Math.ceil(i.price * cut) } : i);
    const w = SHOP.w - 18, pitch = Math.min(38, (SHOP.h - 14) / this.shopItems.length), h = Math.min(30, Math.floor(pitch) - 4);
    this.shopButtons = this.shopItems.map((it, i) => {
      const y = Math.round(SHOP.y + 11 + pitch * (i + 0.5)), x = SHOP.x + SHOP.w / 2 + 5 - Math.round((y - SHOP.y - SHOP.h / 2) * 10 / SHOP.h);
      const b = this.add.container(x, y).setData('x0', x);
      const bg = this.add.graphics(), sel = this.add.graphics().setName('sel').setVisible(false);
      slant(bg, -w / 2, -h / 2, w, h, 3, 0x10207a, 0x0a1250, 0.85);
      slant(sel, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 4, KIT.ink);
      slant(sel, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 4, KIT.gold, KIT.goldDark);
      slant(sel, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 3, 0x1a3ac0, 0x0c1a70);
      const icon = this.shopIcon(it.id, false)[0] as Phaser.GameObjects.Image;
      icon.setPosition(-w / 2 + 14, 0).setScale(Math.min(1.5, 20 / icon.height, 20 / icon.width));
      const name = text(this, -w / 2 + 28, -12, it.name, KIT.text, 8, '#000000', 3).setName('name');
      const price = text(this, w / 2 - 2, -12, '', KIT.textGold, 8, '#000000', 3).setOrigin(1, 0).setName('price');
      const coin = this.add.sprite(0, -7, 'ui', 'ring_0').setScale(0.5).setName('coin'), what = this.add.container(0, 0);
      richText(this, -w / 2 + 27, 0, this.colorize(it.short), 18, 11, '#b8c4ff', what, undefined, '#000000');
      b.add([bg, sel, icon, name, price, coin, what]);
      b.setSize(w, Math.floor(pitch)).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => { if (this.menu === 'reward') { this.rewardRow = 1; this.cursor = i; this.refreshCursor(); } });
      b.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapReward(p, 1, i));
      this.rewardLayer!.add(b);
      return b;
    });
    // nog weinig te koop: Tails staat achter de toonbank
    const free = SHOP.h - 14 - pitch * this.shopItems.length, bottom = SHOP.y + SHOP.h;
    if (free >= 66 && !this.tutorialMode) {
      const g = this.add.graphics(), t = text(this, SHOP.x + 21, bottom - 45, 'Need\nanything?', KIT.textNavy).setLineSpacing(4);
      slab(g, SHOP.x + 13, bottom - 52, 86, 32, false, 4);
      g.fillStyle(KIT.ink).fillTriangle(SHOP.x + 97, bottom - 42, SHOP.x + 108, bottom - 34, SHOP.x + 97, bottom - 28).fillStyle(KIT.paperDark).fillTriangle(SHOP.x + 96, bottom - 39, SHOP.x + 104, bottom - 34, SHOP.x + 96, bottom - 31);
      this.rewardLayer!.add([g, t, this.add.image(SHOP.x + SHOP.w - 3, bottom, 'talk_tails_happy').setOrigin(1, 1).setFlipX(true)]);
    }
    this.updatePrices();
  }

  /** (Magic Gloves: de eerste reroll per reward-scherm is gratis) */
  private rerollCost() { return this.hasRelic('magicGloves') && this.rerolls === 0 ? 0 : rerollCost(this.wave, this.rerolls); }

  /** prijzen bijwerken: rood als je het niet kunt betalen, de naam dan grijs; ring-icoontje links van het getal */
  private updatePrices() {
    const show = (b: Phaser.GameObjects.Container | undefined, cost: number) => {
      if (!b) return;
      const price = b.getByName('price') as Phaser.GameObjects.Text, can = this.rings >= cost;
      price.setText(cost ? `${cost}` : 'FREE').setColor(can ? KIT.textGold : '#ff6a5a');
      (b.getByName('coin') as Phaser.GameObjects.Sprite).setVisible(cost > 0).x = price.x - price.width - 6;
      (b.getByName('name') as Phaser.GameObjects.Text).setColor(can ? KIT.text : '#98a0c8');
    };
    this.shopButtons.forEach((b, i) => show(b, this.shopItems[i].price ?? 0));
    show(this.rollButtons[0], this.rerollCost());
  }

  /** Dat kan niet: een rood labeltje erboven, en de knop schudt nee. */
  private refuse(btn: Phaser.GameObjects.Container | undefined, why: string) {
    this.errorTag(why);
    if (btn) this.tweens.add({ targets: btn, x: btn.x + 3, duration: 40, yoyo: true, repeat: 2 });
  }
  private pay(cost: number, btn: Phaser.GameObjects.Container) {
    this.rings -= cost;
    audio.sfx('ringchime', { volume: 0.8 });
    this.ringText.setText(`${this.rings}`);
    const sp = this.add.sprite(btn.x, btn.y, 'ui', 'sparkle_0').setDepth(42).setScale(2).play('sparkle');
    sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  }
  /** Andere rewards: kost rings, en elke keer dubbel zo veel. */
  private async reroll() {
    if (!this.tutOk('reroll')) return;
    const cost = this.rerollCost();
    if (this.rings < cost) { this.refuse(this.rollButtons[0], 'Not enough rings'); return; }
    this.pay(cost, this.rollButtons[0]);
    this.rerolls++;
    this.buildRewardRow();
    this.refreshCursor();
  }
  /** Geen reward. */
  private async skipReward() {
    if (!this.tutOk('skip')) return;
    this.menu = 'busy';
    audio.sfx('back');
    tickWaveBuffs(this.buffs);
    this.applyRelicStats();
    this.minTier = 'common';
    await this.closeRewards();
    this.wave++;
    void this.startWave();
  }
  /** Item kopen. Je blijft in het reward-scherm, dus je kunt meer kopen. */
  private async buyItem(i: number) {
    if (!this.tutOk(`shop:${i}`)) return;
    const it = this.shopItems[i], cost = it?.price, btn = this.shopButtons[i];
    if (cost === undefined) return;
    // niks om nu op te gebruiken en de tas is vol: dan niet kopen
    if (bagCount(this.bag) >= this.bagSize()) {
      const nowUseless = it.revive ? !this.party.some(f => f.fainted) : it.cure ? !this.party.some(f => !f.fainted && f.ailing) : !this.party.some(f => !f.fainted && f.hp < f.maxHp);
      if (nowUseless) { this.refuse(btn, 'Bag full, nobody needs it'); return; }
    }
    if (this.rings < cost) { this.refuse(btn, 'Not enough rings'); return; }
    // eerst kiezen voor wie (of in de tas), dan pas betalen
    const done = await this.giveItem(it);
    this.menu = 'reward';
    if (done === undefined) { this.refreshCursor(); return; }
    this.pay(cost, btn);
    this.updatePrices();
    this.refreshCursor();
    this.refreshPartyHeads();
    this.rewardNote(done);
  }

  /** Hoe lang een keuzescherm de eerste druk op Z negeert (e2e-tests: niet). */
  private pickWait() { return (window as unknown as { __noInputLock?: boolean }).__noInputLock ? 0 : HOLD_MS; }

  /** Laat een keuzescherm zien en wacht op het antwoord (index, tiles.length = extra knop, -1 = terug). */
  private async pickFrom(o: Omit<PickOptions, 'wait'>) {
    this.menu = 'busy';
    const ui = pickScreen(this, { ...o, wait: this.pickWait() });
    this.relicPick = { key: ui.key, info: true };
    const i = await ui.done;
    this.relicPick = undefined;
    return i;
  }

  /** Shop: wie krijgt dit item, of gaat het in de tas? Geeft de tekst terug, of undefined als je terug ging. */
  private async giveItem(it: ItemDef): Promise<string | undefined> {
    const can = (f: Fighter) => it.revive ? f.fainted : !f.fainted && (it.cure ? f.ailing : f.hp < f.maxHp);
    const bagIt = (why = '') => { this.bag[it.id] = (this.bag[it.id] ?? 0) + 1; return `${why}The ${it.name} went to your bag.`; };
    if (!this.party.some(can)) return bagIt(it.revive ? 'Nobody is down. ' : it.cure ? 'Nobody needs it now. ' : 'Everyone is at full HP. ');
    const full = bagCount(this.bag) >= this.bagSize();
    const preview = (f: Fighter) => !can(f) ? '' : it.revive ? `HP 0 > ${Math.max(1, Math.ceil(f.maxHp * it.revive))}` : it.cure ? 'ALL CURED' : it.heals ? healPreview(f, ...it.heals) : '';
    const i = await this.pickFrom({
      title: 'SHOP', titleColors: [KIT.red, KIT.redDark], verb: it.revive ? 'REVIVE' : it.cure ? 'CURE' : 'HEAL', cancel: true,
      item: { name: it.name, desc: it.desc, color: KIT.blue, icon: (x, y, size) => { const o = this.shopIcon(it.id, false)[0] as Phaser.GameObjects.Image; return o.setPosition(x, y).setScale(Math.min(1.6, size / Math.max(o.width, o.height))); } },
      question: it.revive ? 'Who comes back?' : `Who gets the ${it.name}?`,
      tiles: this.party.map(f => mateTile(this, f, preview(f), can(f) ? undefined : f.fainted ? 'KO' : it.revive ? 'NOT KO' : it.cure ? 'HEALTHY' : 'FULL HP')),
      extra: { label: full ? 'Bag is full' : 'Put in bag', disabled: full },
    });
    if (i < 0) return undefined;
    if (i >= this.party.length) return bagIt();
    audio.sfx('heal1');
    return it.use(this.party[i]);
  }

  private async pickReward(i: number) {
    if (!this.tutOk(`reward:${i}`)) return;
    this.menu = 'busy';
    const r = this.rewardChoices[i];
    const back = () => { this.menu = 'reward'; this.refreshCursor(); };
    let target: Fighter | undefined, move: string | undefined, give: string | undefined, bet = 0;
    const item: PickItem = { name: r.name, desc: r.desc(this.rewardCtx()), color: TIER_COLOR[r.tier], tag: TIER_NAME[r.tier],
      icon: (x, y, size) => { const o = this.rewardIcon(r, y); return o.setPosition(x, y).setScale(Math.min(1.6, size / Math.max(o.width, o.height))); } };
    if (r.upgrade) {
      // een nieuwe move: eerst de oude en de nieuwe naast elkaar
      const ui = moveUpgradeScreen(this, [r.upgrade], this.pickWait(), 'BACK');
      this.relicPick = { key: ui.key, info: true };
      const u = await ui.done;
      this.relicPick = undefined;
      if (!u) { back(); return; }
    }
    while (r.target === 'pick') {
      const ok = (f: Fighter) => r.canTarget?.(f) ?? true;
      const k = await this.pickFrom({ title: 'REWARD', item, question: `Who gets the ${r.name}?`, cancel: true,
        tiles: this.party.map(f => mateTile(this, f, ok(f) ? r.preview?.(f) ?? '' : '', ok(f) ? undefined : this.whyNot(r, f))) });
      if (k < 0) { back(); return; }
      target = this.party[k];
      if (!r.moves) break;
      // en voor welke move?
      const t = target, list = r.moves(t);
      const m = await this.pickFrom({ title: 'REWARD', item, question: `Which move of ${t.name}?`, cancel: true, verb: 'PICK', cols: 2, tiles: list.map(id => moveTile(this, t, id, r.movePreview?.(t, id) ?? '')) });
      if (m >= 0) { move = list[m]; break; }
    }
    if (r.id === 'trade') {
      const list = this.tradeable();
      const k = await this.pickFrom({ title: 'TRADE', titleColors: HERO_COLORS.rouge, item, question: 'Which relic goes to Rouge?', cancel: true, verb: 'TRADE', cols: 12, gap: 8,
        tiles: list.map(id => ({ w: 24, h: 22, item: { name: RELICS[id].name, desc: this.relicDesc(RELICS[id]), color: relicColors(RELICS[id])[0], tag: TIER_LABEL[RELICS[id].tier], icon: (x, y, size) => this.relicIcon(RELICS[id], x, y, size) },
          draw: c => { const g = this.add.graphics(), [top, bottom] = relicColors(RELICS[id]); bold(g, 0, 0, 24, 22, top, bottom, 3); c.add([g, this.relicIcon(RELICS[id], 14, 11, 16)]); } })) });
      if (k < 0) { back(); return; }
      give = list[k];
    }
    if (r.id === 'bet') {
      const bets = [['25%', 0.25], ['50%', 0.5], ['ALL IN', 1]] as const, worth = (p: number) => Math.max(1, Math.floor(this.rings * p));
      const k = await this.pickFrom({ title: 'REWARD', item, question: 'How much do you bet?', cancel: true, verb: 'BET',
        tiles: bets.map(([label, p], q) => ({ w: 126, h: 56, draw: c => {
          const g = this.add.graphics();
          bold(g, 0, 0, 126, 56, [KIT.green, KIT.orange, KIT.red][q], [KIT.greenDark, KIT.orangeDark, KIT.redDark][q], 8);
          // (ring en bedrag samen in het midden)
          const left = Math.round(65 - (15 + `${worth(p)}`.length * 8) / 2);
          c.add([g, text(this, 67, 10, label, KIT.text, 16, '#000000', 5).setOrigin(0.5, 0), this.add.image(left + 6, 41, 'ui', 'ring_0').setScale(0.7), text(this, left + 14, 35, `${worth(p)}`, KIT.textGold, 8, '#000000', 3)]);
        } })) });
      if (k < 0) { back(); return; }
      bet = worth(bets[k][1]);
    }
    this.menu = 'busy';
    const levels = new Map(this.party.map(f => [f, f.level] as [Fighter, number]));
    // (de wave is klaar: de Cores en het Radio Signal tellen af, pas daarna komt de nieuwe reward erbij)
    tickWaveBuffs(this.buffs);
    const said = r.apply(this.rewardCtx(), target, move);
    this.applyRelicStats();
    this.tut?.event('reward-picked');
    this.minTier = 'common';
    this.refreshPartyHeads();
    // monitor kapot: rookwolk + glinsters, net als in de game
    // ("Keep my moves" heeft geen kaart: dan bij de knop)
    const card = this.rewardCards[i] ?? this.rollButtons[1];
    const mon = card.getByName('mon') as Phaser.GameObjects.Image | null;
    const wx = card.x + (mon?.x ?? 0), wy = card.y + (mon?.y ?? 0);
    mon?.setVisible(false);
    const smoke = this.add.sprite(wx, wy, 'ui', 'smoke_0').setDepth(41).play('smoke');
    audio.sfx('monitorbreak', { volume: 0.8 });
    const sp = this.add.sprite(wx, wy - 4, 'ui', 'sparkle_0').setDepth(42).setScale(2).play('sparkle');
    this.cameras.main.shake(80, 0.003);
    await this.wait(380);
    smoke.destroy(); sp.destroy();
    await this.closeRewards();
    // Level Capsule: het kaartje zegt alles al; Emerald Shard: eerst de tekst, dan de kaartjes
    if (r.upgrade) await this.learnedBanner(r.upgrade);
    else if (r.id === 'capsule') await this.relicCapsule();
    else if (give) await this.rougeTrade(give);
    else if (bet) await this.coinFlip(bet);
    else if (r.id !== 'level') await this.say(said, 600);
    // EXP Share Up: het groene kaartje met hoeveel EXP je bank nu krijgt
    if (r.id === 'shareUp') await this.expShareCard(this.expShare);
    await this.levelCards(levels);
    if (this.tutorialMode) { await this.finishTutorial(); return; }
    this.wave++;
    this.startWave();
  }

  /** Het reward-scherm weg: de onderbalk, je HP-box en de rest komen terug. */
  private async closeRewards() {
    this.note?.destroy(); this.note = undefined;
    await this.tween({ targets: this.rewardLayer, alpha: 0, duration: 200 });
    this.rewardLayer?.destroy();
    this.rewardLayer = undefined;
    this.rewardTab = undefined;
    this.rewardCards = [];
    this.shopButtons = [];
    this.rollButtons = [];
    this.msg.setText('');
    this.setPanel(true);
    for (const o of [this.hudTabs, this.emeraldIcon, this.emeraldCount]) o.setDepth(20);
    // je HP-box en het zone-label komen terug, en daar wachten we op. De team-meter een eigen tween: een nieuwe wave
    // bouwt die meteen opnieuw op (killTweensOf), en toen hij in dezelfde tween zat, stopte je HP-box halverwege
    // mee en bleef hij onzichtbaar (na een overgeslagen reward, of met snelle tekst)
    if (this.soloGauge.length) this.tweens.add({ targets: this.soloGauge, alpha: 1, duration: 200 });
    const back = this.tween({ targets: [this.pBox.root, this.fieldText, this.fieldBg], alpha: 1, duration: 200 });
    this.refreshPartyHeads();
    this.setBox(this.pBox, this.player, true);
    await back;
  }

  /** Waarom deze teamgenoot de reward niet kan krijgen (op zijn tegel). */
  private whyNot(r: RewardDef, f: Fighter) {
    if (['boostRing', 'heal20', 'heal50'].includes(r.id)) return f.fainted ? 'KO' : r.id === 'boostRing' ? 'FULL BOOST' : 'FULL HP';
    return r.id === 'memory' || r.id === 'fusion' ? 'NO NEW MOVE' : 'MAXED OUT';
  }

  /** Rouge's Trade: de relic gaat weg, en er komt een willekeurige van dezelfde rarity voor terug. */
  private async rougeTrade(id: string) {
    const got = pickWith(this.tradePool(id), this.rewardRng);
    this.relics = this.relics.filter(r => r !== id);
    this.applyRelicStats();
    
    audio.voice('rougehmm');
    audio.sfx('relicget', { volume: 0.8 });
    await this.gainRelic(got.id, () => bigBanner(this, {
      title: 'NICE DOING BUSINESS!', sub: `${RELICS[id].name.toUpperCase()} > ${got.name.toUpperCase()}`, colors: HERO_COLORS.rouge, subColor: KIT.textGold,
      art: (x, _mid, floor) => { const d = FIGHTERS.rouge; return this.add.sprite(x + 4, floor, d.atlas).setOrigin(0.5, 1).setScale(d.scale).setFlipX(!d.facesRight).play(new Fighter('rouge', 1).anim('idle')); },
    }));
  }

  /** Double or Nothing: een grote ring draait, en dan weet je het. */
  private async coinFlip(bet: number) {
    const win = this.rewardRng() < 0.5;
    const c = this.add.container(0, 0).setDepth(60);
    const ring = this.add.sprite(W / 2, 170, 'ui', 'ring_0').setScale(1).play('ring_spin');
    const t = text(this, W / 2, 168, `${bet} RINGS ON THE LINE...`, KIT.textGold, 8, '#000000', 3).setOrigin(0.5, 0);
    c.add([this.add.rectangle(0, 0, W, H, 0x05061a, 0.7).setOrigin(0), ring, t]);
    audio.sfx('ringchime', { volume: 0.8 });
    await this.tween({ targets: ring, y: 90, scale: 5, duration: 650, ease: 'Quad.easeOut' });
    await this.tween({ targets: ring, y: 120, scale: 4, duration: 450, ease: 'Bounce.easeOut' });
    await this.wait(250);
    this.rings += win ? bet : -bet;
    this.ringText.setText(`${this.rings}`);
    audio.sfx(win ? 'confirm2' : 'hurtrings', { volume: 0.9 });
    this.burst(ring.x, ring.y, win ? KIT.gold : KIT.red, 18);
    c.destroy();
    await bigBanner(this, { title: win ? 'DOUBLE!' : 'NOTHING!', sub: win ? `YOU WON ${bet} RINGS` : `YOU LOST ${bet} RINGS`, colors: win ? [KIT.green, KIT.greenDark] : [KIT.red, KIT.redDark], subColor: KIT.textGold,
      art: (x, mid) => this.add.sprite(x, mid, 'ui', 'ring_0').setScale(3).play('ring_spin') });
  }

  // ---------------------------------------------------------------- tutorial
  /** Tip van Tails de eerste keer dat iets gebeurt (niet in de tutorial zelf, en uit te zetten in Settings). */
  /** Rival-gesprekje (voor het gevecht of als hij verslagen is), met jouw character dat in het veld staat. */
  private async rivalTalk(when: 'intro' | 'defeat') {
    if (!this.rival || settings.talk !== 0 || this.tutorialMode) return;
    const lines = pickTalk(this.enemy.def.id, this.player.def.id, when);
    if (!lines) return;
    this.talkBox = playTalk(this, lines, this.player.def.id, this.enemy.def.id);
    await this.talkBox.done;
    this.talkBox = undefined;
  }

  /** Wave 90: Eggman praat vanuit Super Egg Robo Z met wie er in het veld staat. */
  private async finalTalk() {
    if (settings.talk !== 0 || this.tutorialMode) return;
    const lines = pickFinalTalk(this.player.def.id);
    if (!lines) return;
    this.talkBox = playTalk(this, lines, this.player.def.id, 'eggman');
    await this.talkBox.done;
    this.talkBox = undefined;
    audio.voice('eggmanlaugh');
  }

  private async tip(id: TipId, text?: string) {
    if (this.tutorialMode || !tipDue(id)) return;
    markTip(id);
    const say = TIPS[id];
    const t = tailsTip(this, text ?? (typeof say === 'string' ? say : say()), SERIOUS_TIPS.includes(id));
    this.tipBox = t;
    await t.done;
    this.tipBox = undefined;
  }

  /** Slot van de tutorial: Tails zegt gedag, dan een echte run starten of terug naar het titelscherm. */
  private async finishTutorial() {
    audio.sfx('confirm2');
    this.tut?.say("That's it, you're ready for a real run! Good luck out there, Sonic!");
    markTip('shop'); // de shop heb je nu al gezien
    const pick = await this.choose('Practice complete!', [{ label: 'Start a run' }, { label: 'Back to title' }], false);
    this.tut?.destroy();
    this.tut = undefined;
    this.menu = 'busy';
    this.cameras.main.fadeOut(300, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.input.keyboard!.removeAllListeners();
      if (pick === 0) this.scene.start('CharSelect');
      else this.scene.start('Title', { toMenu: true });
    });
  }

  /** Wat Tails uitlicht, als rechthoek in beeld. Volgt de UI: Fight-menu open of dicht, keuzelijstje ... */
  tutRect(focus: string): Phaser.Geom.Rectangle | undefined {
    const R = (x: number, y: number, w: number, h: number) => new Phaser.Geom.Rectangle(x, y, w, h);
    const textRect = (t?: Phaser.GameObjects.Text) => (t ? R(t.x - 14, t.y - 3, t.width + 18, 14) : undefined);
    const [kind, arg] = focus.split(':');
    if (this.menu === 'choice' && this.choiceLayer && (kind === 'cmd' || kind === 'move' || kind === 'item')) {
      const b = this.choiceLayer.getBounds();
      return R(b.x, b.y, b.width, b.height);
    }
    switch (kind) {
      case 'pBox': return R(this.pBox.root.x, this.pBox.root.y, 178, 45);
      case 'eBox': return R(this.eBox.root.x, this.eBox.root.y, 178, 32);
      case 'bag': return this.rewardLayer ? R(W - 24 - RingCounter.W * 2 - 4, 17, RingCounter.W, 24) : R(W - 24 - RingCounter.W, 17 + RingCounter.H + 4, RingCounter.W, 24);
      case 'heads': return R(W - 186 - 54, 154, 54, 16);
      case 'cards': return R(REWARDS_UI.x - 6, REWARDS_UI.y - 8, REWARDS_UI.w + 16, REWARDS_UI.h + 8);
      case 'shop': return R(SHOP.x - 4, SHOP.y - 12, SHOP.w + 18, SHOP.h + 16);
      case 'team': { const b = this.bagTray?.list.find(o => o instanceof KeyBar) as KeyBar | undefined, x = b ? this.bagTray!.x + b.x - b.span : W / 2; return R(x - 4, 16, 72, 24); }
      case 'roll': return R(REWARDS_UI.x - 4, ROLL_UI.y - 6, REWARDS_UI.w + 10, ROLL_UI.h + 12);
      case 'cmd': return textRect(this.cmdItems[Number(arg)]);
      case 'move': {
        if (this.menu !== 'fight') return textRect(this.cmdItems[0]);
        if (arg === 'any') return R(4, PANEL_Y + 8, 330, H - PANEL_Y - 10);
        return textRect(this.fightItems[this.player.moves.indexOf(arg)]);
      }
      case 'item': {
        if (this.menu !== 'bag') return textRect(this.cmdItems[2]);
        const c = this.bagItems[this.bagIds.indexOf(arg)];
        return c ? R(c.x - 2, c.y - 2, BAG_UI.tw + 14, BAG_UI.th + 4) : undefined;
      }
    }
    return undefined;
  }

  /** Klaarzetten voor een stap: 'hurt' = Sonic heeft schade (voor de heart), 'finish' = de vijand mag vallen. */
  tutPrep(what: string) {
    if (what === 'hurt' && this.player.hp > this.player.maxHp * 0.6) {
      this.player.hp = Math.ceil(this.player.maxHp * 0.5);
      this.setBox(this.pBox, this.player, true);
    }
    if (what === 'finish') {
      this.tutGuard = false;
      this.enemy.hp = Math.min(this.enemy.hp, 1);
      this.setBox(this.eBox, this.enemy, true);
    }
  }
}
