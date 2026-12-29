// ---------------------------------------------------------------------------
// De eigen teksten bij elke held: hoe je hem krijgt, hoe je hem speelt, sterk en zwak, en welke relics bij hem passen.
// Zijn stats, moves, passive en team moves staan hier niet, die komen rechtstreeks uit de game (pages/heroes.ts).
//
// Namen en getallen zoveel mogelijk uit de data halen, dan kloppen ze vanzelf. Verandert er iets aan een held of een relic, dan zegt
// tests/wiki.test.ts welke pagina je even moet nalezen (daarna `npm run wiki:checked`).
// **vet**, en getallen, stats en types krijgen vanzelf hun kleur (html.ts).
// ---------------------------------------------------------------------------
import { CHAO_CARE_HEAL, CHAOS_SPEAR_SPLASH, DODGE_CAP, GUARDIAN_MAX_ATK, GUARDIAN_SURVIVE_CHANCE, LUCKY_SURE_STAGE, MAX_DEBRIS, MOVES as M, SPEED_BONUS_CAP, SPEED_POWER, STAGES_POWER_STEP, SUPER_VULNERABLE, TYPE_STRONG, BLESS_BONUS, DEBRIS_TAKEN } from '../../src/data/fighters';
import { CREAM_BLESS } from '../../src/data/duo';
import type { SetType } from '../../src/data/relics';
import type { Secret } from '../html';
import { pct, turns } from '../html';

export interface HeroGuide {
  /** een geheime held: eerst een waarschuwing, en een adres dat niks verklapt */
  secret?: Secret;
  slug?: string;
  /** hoe je hem krijgt */
  get: string;
  /** in een paar woorden */
  short: string;
  intro: string;
  steps: string[];
  strong: string[];
  weak: string[];
  /** de set die bij hem past */
  set?: SetType;
  setText?: string;
  /** [relic, waarom hij bij deze held past], de beste eerst */
  relics: Array<[string, string]>;
}

/** Een move bij zijn naam, vet. */
const move = (id: string) => `**${M[id].name}**`;

export const HERO_GUIDES: Record<string, HeroGuide> = {
  sonic: {
    get: 'From the start', short: 'Fast, and faster every turn',
    intro: `Sonic is the fastest hero in the game, and his speed is also his damage. Raise his SPD with ${M.homingAttack.name}, then finish with ${M.spinDash.name}.`,
    steps: [
      `Start with ${move('homingAttack')}. It strikes first and raises his SPD by ${M.homingAttack.selfStages!.spd}.`,
      'Watch the tab above his card in battle. It shows how much extra damage his speed gives right now.',
      `Finish with ${move('spinDash')}, up to ${SPEED_POWER[0][1]} power for only ${M.spinDash.cost} Boost.`,
      'Keep him in the field. His SPD raises are gone when he switches out.',
    ],
    strong: [
      `${M.homingAttack.name} always strikes first and raises his SPD`,
      `Up to +${pct(SPEED_BONUS_CAP - 1)} damage when he is faster than the enemy`,
      `Dodges up to ${pct(DODGE_CAP)} of all attacks`,
      `${M.lightSpeed.name} makes the next ${M.lightSpeed.evade} attacks on him miss`,
    ],
    weak: ['Little HP and DEF, so one big hit can end him', 'Loses his SPD raises when he switches out', `POWER enemies deal ${TYPE_STRONG}x damage to him`],
    set: 'speed', setText: 'Go for the Speed set. With 3 relics your whole team gets a +15% chance to dodge.',
    relics: [
      ['chiliDog', 'Sonic dodges a lot, and with this every dodge hits back for 80 power.'],
      ['speedShoes', `+1 Boost on his first attack each wave, so the first ${M.homingAttack.name} is free.`],
      ['airShoes', `${M.homingAttack.name} raises his SPD every time, and every raise is +5% crit chance.`],
      ['bounceBracelet', 'More dodges, more Boost.'],
      ['timeStone', 'He has little HP. An extra turn when he is low can win the fight.'],
    ],
  },

  tails: {
    get: 'From the start', short: 'Makes every enemy weaker',
    intro: `Tails lowers a stat of the enemy with every hit. That helps your whole team, and it makes his own ${M.copterDive.name} twice as strong.`,
    steps: [
      'Open with an **Attack**. It fills your Boost, and Sabotage lowers a random stat.',
      `Follow up with ${move('copterDive')} for ${M.copterDive.cost} Boost: 2x damage to an enemy with a lowered stat.`,
      `In a hard fight, save ${M.glovePunch.cost} Boost for ${move('glovePunch')}. It can stun the enemy for ${turns(M.glovePunch.stun![1])}, and a fresh teammate comes in.`,
    ],
    strong: [
      "Every hit lowers the enemy's ATK, DEF or SPD",
      `${M.copterDive.name} strikes first, and deals 2x damage to a weakened enemy`,
      `${M.glovePunch.name} can stun a boss for ${turns(M.glovePunch.stun![1])}`,
      'The most HP of all heroes',
    ],
    weak: ['Low ATK, he needs those lowered stats to hit hard', "You can't choose which stat goes down", `${M.glovePunch.name} costs ${M.glovePunch.cost} Boost, and its stun works once per fight`],
    set: 'fly', setText: 'The full Fly set lowers your own stats for more damage. With the Thunder Shield those drops move to the enemy.',
    relics: [
      ['airNecklace', `${M.glovePunch.name} now stuns ${pct(M.glovePunch.stunChance! * 1.5)} of the time, not ${pct(M.glovePunch.stunChance!)}.`],
      ['rhythmBadge', 'Sometimes lowers a second stat, on top of Sabotage.'],
      ['gloveSpring', `The teammate who comes in after ${M.glovePunch.name} hits 30% harder.`],
      ['thunderShield', `Your own stat drops move to the enemy, and ${M.copterDive.name} loves that.`],
      ['crystalRing', `${M.thunderShoot.name} costs ${M.thunderShoot.cost! - 1} Boost, not ${M.thunderShoot.cost}.`],
    ],
  },

  knuckles: {
    get: 'Beat him as a rival', short: 'Slow, tough, and angry',
    intro: `Knuckles gets stronger from every punch, given or taken. He is slow, but his ${M.guard.name} stops almost anything, even a slam that would KO him.`,
    steps: [
      `Trade hits. Every hit he lands or takes gives **ATK +1** for this wave, up to +${GUARDIAN_MAX_ATK}.`,
      `See a big hit coming? Use ${move('guard')}. It goes first, blocks the hit and strikes back, but not twice in a row.`,
      `With a lot of ATK raises, use ${move('maximumHeat')}: +${STAGES_POWER_STEP} power for every raise. After that his ATK starts over.`,
    ],
    strong: [
      `ATK +1 for every hit he lands or takes, up to +${GUARDIAN_MAX_ATK}`,
      `${M.guard.name} blocks the next hit and strikes back`,
      'Lots of HP, and the best DEF of all heroes',
      `${pct(GUARDIAN_SURVIVE_CHANCE)} chance to survive a KO with 1 HP, once per zone`,
    ],
    weak: ['The slowest hero, so the enemy often goes first', `${M.maximumHeat.name} needs a turn to charge`, 'His ATK raises are gone after the wave'],
    set: 'power', setText: 'Go for the Power set. With 5 relics your team heals 5% of the damage it deals.',
    relics: [
      ['fightingGloves', `His ${M.guard.name} counter deals 2x damage, and his next attack ignores half of the enemy's DEF.`],
      ['powerGloves', 'He wants to get hit anyway. This gives back 25% of the first hit each wave.'],
      ['hammerGloves', `${M.drillPunch.name} hits 2 to 5 times, so it always gets the +10%.`],
      ['flameRing', '+20% damage, and he has the HP to pay for it.'],
      ['lifeBelt', 'His HP goes up and down all the time: +1% damage for every change.'],
    ],
  },

  amy: {
    get: 'From the start', short: 'Crits, crits and more crits',
    intro: `Nobody hits harder than Amy. Raise her ATK with ${M.hammerSmash.name}, and from ATK +${LUCKY_SURE_STAGE} every hit is a crit.`,
    steps: [
      `Use ${move('hammerSmash')} twice. That is ATK +${LUCKY_SURE_STAGE}, and from then on she always crits.`,
      `Low on HP? ${move('hammerTwirl')} deals damage and heals her ${pct(M.hammerTwirl.selfHeal!)} HP.`,
      `Finish with ${move('tornadoHammer')}. At ATK +${LUCKY_SURE_STAGE} it deals 2x damage, but it costs ${pct(M.tornadoHammer.recoil!)} of her max HP. With less HP than that, she is KO.`,
    ],
    strong: ['The highest ATK of all heroes', `Always crits from ATK +${LUCKY_SURE_STAGE}`, 'Keeps her ATK raises when she switches out', 'Heals herself while she attacks'],
    weak: ['Needs two turns to get going', `${M.tornadoHammer.name} costs a lot of HP, and can KO her`, 'Enemies with Crit Armor stop her crits'],
    set: 'power', setText: 'Go for the Power set. With 5 relics your team heals 5% of the damage it deals.',
    relics: [
      ['warriorFeather', `Crits heal 10% of max HP, and from ATK +${LUCKY_SURE_STAGE} every hit is a crit.`],
      ['longHammer', 'At ATK +6 she attacks again half of the time.'],
      ['hammerGloves', '+10% damage on crits, so on almost every hit.'],
      ['ancientLight', 'Pick ATK +3 at the start of a boss fight, and she crits from the first turn.'],
      ['dashPanel', `One more Boost at the start of a big fight is one more ${M.hammerSmash.name}.`],
    ],
  },

  cream: {
    get: 'Beat her as a rival', short: 'Keeps your team alive',
    intro: 'Cream heals your team a little at the start of every wave, and a lot when you need it. Cheese does the fighting.',
    steps: [
      `Keep her in the field when a wave starts: the whole team heals **${pct(CHAO_CARE_HEAL)} HP**.`,
      `Use ${move('cheeseAttack')} to lower the enemy's ATK, and ${move('chaoCheer')} to heal ${pct(M.chaoCheer.heal!)} HP.`,
      `Save ${move('chaoAttack')} for a boss. It heals everyone, brings back a teammate, and your team deals +${pct(BLESS_BONUS)} damage.`,
    ],
    strong: [
      'Heals the whole team at the start of every wave, also from the bench',
      `${M.cheeseAttack.name} lowers the enemy's ATK every time`,
      `${M.chaoAttack.name} brings back a KO'd teammate`,
      `Every team move with her gives +${pct(CREAM_BLESS.blessBonus)} damage for ${turns(CREAM_BLESS.bless)}`,
    ],
    weak: ['The lowest ATK of all heroes', 'Anti-Heal cuts her healing in half', 'Needs a strong teammate to win boss fights'],
    set: 'fly', setText: 'Go for the Fly set. With 3 relics a healed teammate deals +10% damage for 2 turns.',
    relics: [
      ['jetAnklet', '+20% on all her healing.'],
      ['chocolaRibbon', 'Her healing at the start of a wave also gives your fighter +1 Boost.'],
      ['healingRing', 'Every heal also damages the enemy. Save your rings for this one.'],
      ['lifeBelt', 'Every heal changes HP: +1% damage each time, up to +50%.'],
      ['crystalRing', `${M.chaoAttack.name} costs ${M.chaoAttack.cost! - 1} Boost, not ${M.chaoAttack.cost}.`],
    ],
  },

  shadow: {
    secret: 'shadow', slug: 'secret-1', get: 'Beat him as a main boss', short: 'Boost, and a lot of it',
    intro: `Shadow uses Boost like no one else. ${M.chaosBoost.name} fills his meter in one turn, and a KO makes his big move free.`,
    steps: [
      `Use ${move('chaosBoost')} first: ${M.chaosBoost.boostRange!.join(' to ')} Boost in one turn.`,
      `Then ${move('chaosControl')}: ${M.chaosControl.power} power, and his ATK and SPD go up by ${M.chaosControl.selfStages!.atk}.`,
      `Keep the KOs coming. After a KO, ${M.chaosControl.name} costs no Boost.`,
    ],
    strong: [
      'Fills his own Boost meter',
      `${M.chaosControl.name} is free after a KO`,
      "Frostbite, Winds and Wrong Notes don't affect him",
      `In duo battles his hits also deal ${pct(CHAOS_SPEAR_SPLASH)} damage to the other enemy`,
    ],
    weak: [`${M.chaosBoost.name} costs a turn`, `Takes ${pct(SUPER_VULNERABLE - 1)} more damage while he is super`, 'Loses his raises when he switches out, unless he has the Inhibitor Rings'],
    set: 'speed', setText: 'Go for the Speed set. With 3 relics your whole team gets a +15% chance to dodge.',
    relics: [
      ['inhibitorRings', '+2% damage for every Boost he gains or spends, and he uses a lot of Boost.'],
      ['shield', `${M.chaosControl.name} costs ${M.chaosControl.cost} Boost, so the next hit on him deals 30% less damage.`],
      ['airShoes', `${M.chaosControl.name} raises his SPD, and every raise is +5% crit chance.`],
      ['speedShoes', '+1 Boost on his first attack each wave, and it goes first.'],
      ['timeStone', 'An extra turn when he is low on HP.'],
    ],
  },

  silver: {
    secret: 'silver', slug: 'secret-2', get: 'Beat the final boss', short: 'Throws everything he can lift',
    intro: 'Silver lifts debris with every hit, and throws it all back at once. His type is CHAOS, so no enemy is strong or weak against him.',
    steps: [
      `Land hits first. Every hit lifts a piece of debris, and ${move('grabAll')} lifts ${M.grabAll.lift! + 1}.`,
      'Keep some pieces around you. A hit on Silver breaks one piece, and deals half damage.',
      `Then throw them all with ${move('psychoSmash')}: +${M.psychoSmash.perDebris} power per piece, up to ${MAX_DEBRIS} pieces.`,
    ],
    strong: [
      'No type is strong against him',
      `With debris, hits on him deal ${DEBRIS_TAKEN === 0.5 ? 'half' : pct(DEBRIS_TAKEN)} damage`,
      `${M.psychoSmash.name} gets +${M.psychoSmash.perDebris} power per piece of debris`,
      'Keeps the raises from his passive when he switches out',
    ],
    weak: ['CHAOS is not strong against any type', 'The lowest HP of all heroes', 'Much weaker without debris'],
    relics: [
      ['cyanSigil', '+5% damage per piece of debris, and a free piece every turn.'],
      ['crystalRing', `${M.meteorSmash.name} costs ${M.meteorSmash.cost! - 1} Boost, not ${M.meteorSmash.cost}.`],
      ['ridersGoggles', 'His first attack never misses, so he always has debris.'],
      ['flameRing', '+20% damage on everything he throws.'],
      ['ancientLight', 'ATK +3 or DEF +3 at the start of every big fight.'],
    ],
  },
};
