// ---------------------------------------------------------------------------
// De eigen teksten bij elke boss van Eggman: hoe zijn regel werkt, wat je ervan ziet, en hoe je hem verslaat.
// Zijn type, schilden, par en wave komen uit de game (data.ts), en de getallen in de teksten uit bossRules.ts.
// Verandert er iets aan een boss, dan zegt tests/wiki.test.ts welke pagina je even moet nalezen (daarna `npm run wiki:checked`).
// ---------------------------------------------------------------------------
import { BOMBING, CHILL, DICE, FEEDBACK, FISTS, HAMMER, HAND, KNOCK, LEARN, RETURN, ROLL, type BossRuleId } from '../../src/data/bossRules';
import type { BaseType } from '../../src/data/fighters';
import type { Secret } from '../html';
import { pct, turns } from '../html';
import { MOVES as M } from '../../src/data/fighters';

export interface BossGuide {
  /** het adres: /wiki/bosses/<slug>/ */
  slug: string;
  secret?: Secret;
  /** de zone waar hij woont (zijn machine, zie sprites 'bosses'); 'final' = wave 90 */
  zone: string;
  name: string;
  rule: BossRuleId;
  /** een tweede doelwit met een eigen type (de hamer van de Tank II, de vuisten van de Hyper Eggrobo) */
  type2?: BaseType;
  /** schilden van dat tweede doelwit ("5 + 2") */
  shields2?: number;
  /** in één zin */
  short: string;
  /** hoe zijn regel werkt, in vakjes: [kop, uitleg] */
  how: Array<[string, string]>;
  /** wat je ervan ziet in het gevecht */
  look: string;
  tips: string[];
  /** wat er bij zijn laatste schild verandert */
  last: string;
  /** wat Eggman erbij zegt */
  quote: string;
  /** de eindbaas heeft een tweede deel */
  part2?: { name: string; rule: BossRuleId; how: Array<[string, string]> };
}

export const BOSS_GUIDES: BossGuide[] = [
  {
    slug: 'egg-hammer-3', zone: 'route99', name: 'Egg Hammer 3', rule: 'hammerDown',
    short: `Charges for ${turns(HAMMER.charges)}, then slams your fighter for a KO.`,
    how: [
      ['Turns 1 and 2', `It charges up and doesn't attack. It takes only ${pct(HAMMER.chargeTaken)} damage.`],
      ['Turn 3', `The slam, always after your move. It is a KO, unless you dodge it, block it or stop it. This turn it takes ${pct(HAMMER.slamTaken)} damage.`],
      ['Turn 4', `It heals ${pct(HAMMER.heal)} of its max HP. A broken shield stays broken.`],
      ['Reset', 'A stun, a flinch or stopped time puts it back at turn 1.'],
    ],
    look: 'The hammer hangs on one more chain ball every charge turn. An orange "!" shows before the slam.',
    tips: [
      'Stun it while it charges, and the count starts over.', `Knuckles' ${M.guard.name} blocks the slam.`, 'You can dodge the slam too: the Speed set and the Light Shield help.',
      `Save your Boost for turn 3, when it takes ${pct(HAMMER.slamTaken)} damage.`, 'No answer? Switch in the teammate you can miss, before the slam.',
    ],
    last: `It charges only ${turns(HAMMER.lastCharges)}, so the slam comes sooner.`, quote: 'Hold still, hedgehog!',
  },
  {
    slug: 'egg-hammer-tank-ii', zone: 'leafforest', name: 'Egg Hammer Tank II', rule: 'knockOff', type2: 'power', shields2: KNOCK.shields,
    short: 'A 2 vs 2 boss. The hammer gets stronger every turn.',
    how: [
      ['Two targets', 'Two of your heroes fight the hammer (POWER) and the tank (SPEED). When the tank falls, you win.'],
      ['Hammer up', `It hits both your heroes in one swing. It starts at ATK +${KNOCK.atk} and gets +${KNOCK.atkUp} every turn. The tank takes ${pct(1 - KNOCK.tankTaken)} less damage.`],
      ['Hammer off', `Eggman panics for a turn, and then he only bumps you for ${turns(KNOCK.down)}. The tank is open!`],
      ['Rebuilt', `After that the hammer is back, with full HP and ATK +${KNOCK.atk}.`],
    ],
    look: 'Arrows climb on the hammer every turn. When it lies on the ground, BACK IN 2 counts down.',
    tips: [
      'Hit the hammer with both heroes, then go for the tank while it is open.', `Moves that hit both enemies are great here: ${M.lightSpeed.name} and ${M.thunderShoot.name}.`,
      "Lower the hammer's ATK, with Tails or Cream.", `Knuckles' ${M.guard.name} stops the swing for both heroes.`,
    ],
    last: `Eggman rebuilds the hammer after ${turns(KNOCK.lastDown)}.`, quote: 'My hammer! Just wait until I fix it!',
  },
  {
    slug: 'egg-ball-no-2', zone: 'sunset', name: 'Egg Ball No.2', rule: 'momentum',
    short: 'Gets faster every turn, and faster means harder.',
    how: [
      ['Every turn', `It rolls after your move, and gains SPD +${ROLL.up}.`],
      ['Faster is harder', `+${pct(ROLL.per)} damage for every SPD raise it is ahead of your fighter.`],
      ['Slow it down', `Lower one of its stats before it rolls, and that roll deals only ${pct(ROLL.slowed)} damage.`],
    ],
    look: 'Its stripes go from white to yellow to red. The sign under it says what the next roll does.',
    tips: [
      `Lower a stat every turn: Tails, Cream's ${M.cheeseAttack.name} or the Rhythm Badge.`, 'Raise your own SPD, so it is less far ahead.', 'Or hit hard early, before it gets going.',
      `Keep a move that strikes first for the last shield, like ${M.copterDive.name}.`,
    ],
    last: 'It rolls before your normal moves. Only moves that strike first are still faster.', quote: "Rolling, rolling... you can't stop me now!",
  },
  {
    slug: 'egg-totem', zone: 'musicplant', name: 'Egg Totem', rule: 'feedback',
    short: `Spend ${FEEDBACK.discs} Boost and it strikes back right away.`,
    how: [
      ['Three discs', 'Every Boost you spend lights a disc. A move for 2 Boost lights two, an ultimate lights them all.'],
      ['Strike back', `With ${FEEDBACK.discs} discs lit it strikes back right away, for ${pct(FEEDBACK.hit)} of max HP. Its normal turn still comes.`],
      ['Go dark', 'A stun or a Wrong Note turns all the discs off.'],
    ],
    look: 'The discs light up one by one. The "!" means that your next Boost sets it off.',
    tips: [
      'Normal Attacks light nothing, and they fill your Boost.', 'Save up for one ultimate: one strike back for one huge hit.', 'Light the last disc with a hero who has HP to spare.',
      `Knuckles' ${M.guard.name} blocks the strike.`,
    ],
    last: `${FEEDBACK.lastDiscs === 2 ? 'Two' : FEEDBACK.lastDiscs} discs are enough now.`, quote: 'Every trick you pull just powers up my Totem!',
  },
  {
    slug: 'egg-cube', zone: 'toy', name: 'Egg Cube', rule: 'rollDice',
    short: 'Rolls to a new side every turn. Wait for the right one.',
    how: [
      ['A new side every turn', 'It rolls before you choose. Every 3 turns you see all 3 sides, and never the same one twice in a row.'],
      ['Shield', `Your hits deal ${DICE.shieldTaken === 0.5 ? 'half' : pct(DICE.shieldTaken)} damage.`],
      ['Spikes', `Every hit on it costs the attacker ${pct(DICE.spikes)} of max HP. Spikes never KO.`],
      ['Eggman', `The cockpit is open: your hits deal ${pct(DICE.openTaken - 1)} more damage.`],
    ],
    look: 'The side is on the front of the cube, with a sign under it. The Fight menu says what it does to each move.',
    tips: [
      'Save your Boost for the Eggman side.', 'Use the Shield turns to heal, raise stats or switch.', "On Spikes, don't attack, or hit only once. Every hit of a multi-hit move counts.",
      'A stun keeps the cube on its side for the next turn.',
    ],
    last: `A fourth side: the Bomb. It goes off ${turns(DICE.fuse)} later for ${pct(DICE.blast)} of max HP. ${M.guard.name} blocks it.`, quote: 'Roll the dice, hedgehog!',
  },
  {
    slug: 'egg-chaser', zone: 'twinkle', name: 'Egg Chaser', rule: 'frostWheels',
    short: 'Every hit makes you colder, and can freeze you.',
    how: [
      ['Extra warm', `Your whole team starts this fight with +${CHILL.start} on the Frostbite count, up to ${CHILL.max}.`],
      ['Cold hits', `Every hit takes ${CHILL.hit} extra off the count, with a ${pct(CHILL.ice)} chance to trap your fighter in ice for ${turns(CHILL.iceTurns)}.`],
      ['Warm up', `Break a shield, and your fighter gets ${CHILL.warm} back.`],
    ],
    look: `The sign under it says what the next hit means: FROSTBITE -${CHILL.hit}, or NEXT HIT = KO!`,
    tips: [
      'Switch more often, so the cold is spread over your team.', 'Break shields to warm up again.', `A dodge, a miss or ${M.guard.name} is not a hit, so no cold.`,
      'The Sunglasses keep your whole team warm, and a Cure Ring breaks the ice.',
    ],
    last: `Blizzard: it repairs itself to ${pct(CHILL.heal)} HP, and your team gets ACC -${CHILL.acc} every turn. Ultimates still never miss.`, quote: 'Feeling a little cold? Hohoho!',
  },
  {
    slug: 'aero-egg', zone: 'iceparadise', name: 'Aero Egg', rule: 'bombingRun',
    short: 'Climbs out of reach, then bombs your whole team.',
    how: [
      ['Turn 1', 'It swings the ball on its tail.'],
      [`Turn ${BOMBING.start}`, "It climbs out of reach, after your move. It doesn't attack."],
      [`Turn ${BOMBING.start + 1}`, 'It bombs your whole team, the bench too.'],
      ['Knock it down', 'Up there only FLY moves reach it, and moves that never miss (ultimates, super forms and team moves). One hit, and it loses its turn.'],
    ],
    look: 'It flies to the top of the screen, and the "!" appears. The Fight menu says KNOCKS DOWN or OUT OF REACH.',
    tips: [
      'Keep Tails or Cream ready, or save an ultimate or a team move.', 'A stun also brings it down.', 'No answer? The turn it climbs is a safe turn to switch.',
      "Mirror Ice: you can't use a move twice in a row. So keep your FLY move for the right turn.",
    ],
    last: 'It attacks and climbs in the same turn, so the bombs fall every other turn.', quote: 'Bombs away!',
  },
  {
    slug: 'egg-bomber-tank', zone: 'hotcrater', name: 'Egg Bomber Tank', rule: 'returnFire',
    short: 'The more damage you deal, the bigger the bomb.',
    how: [
      ['Loading', 'Every hit on the tank loads its cannon. The bomb comes back at you next turn.'],
      ['Small bomb', 'You took less than half a shield: a normal attack.'],
      ['Big bomb', `Half a shield or more: ${RETURN.times}x the damage.`],
      ['Huge bomb', `More than a whole shield: ${RETURN.times}x the damage on your whole team, the bench too.`],
    ],
    look: 'The bomb slides into the cannon before you choose. The Fight menu says LOADS SMALL, BIG or HUGE.',
    tips: [
      'Normal Attacks keep the bomb small.', `Catch a big bomb with Knuckles' ${M.guard.name}, or switch in a teammate with a lot of HP.`, 'Stun it, and the bomb goes off in its own cannon.',
      'Or go all in, and finish it in one go.',
    ],
    last: "Every bomb is one size bigger, also when you don't hit it.", quote: 'Thanks for the ammo, hedgehog!',
  },
  {
    slug: 'egg-saucer', zone: 'skycanyon', name: 'Egg Saucer', rule: 'bigHand',
    short: 'Its giant hand grabs a teammate from your bench.',
    how: [
      ['The hand', 'On the first turn it grabs a random teammate from your bench.'],
      [turns(HAND.turns), `Break ${HAND.shields} shields in the next ${turns(HAND.turns)}, and the hand lets go. If you don't, that teammate is KO.`],
      ['Again', 'Then it grabs the next one. With nobody left to grab, it punches.'],
      ['The wind helps', 'A gust of wind opens the hand, and puts your teammate straight into the field.'],
    ],
    look: `Your teammate hangs in its fist, with SHIELDS 0/${HAND.shields} and the turns you have left.`,
    tips: ['Hit hard and fast: Boost moves and ultimates.', 'Team moves go straight through shields.', 'A stun stops the countdown for a turn.', 'You can heal the teammate in the hand.'],
    last: `It grabs your whole bench, and the self-destruct starts. You get 1 turn to beat it, or it blows up for ${pct(HAND.blast)} of max HP. Survive that, and you win.`,
    quote: "I'll just borrow your friend for a while!",
  },
  {
    slug: 'final-boss', secret: 'final', zone: 'final', name: 'Super Egg Robo Z', rule: 'itLearns', shields2: FISTS.shields * 2,
    short: 'It studies your best hero. And it is not alone.',
    how: [
      [`${LEARN.phases} phases`, `It has ${LEARN.phases * LEARN.shields} shields, and a new phase starts after every ${LEARN.shields}.`],
      ['It learns', 'At every new phase it gets ATK +1, and it turns into the type that beats the hero who did the most damage.'],
    ],
    look: 'Press V or tap ENEMY to see who it is studying right now, so you can still change it.',
    tips: [
      'Spread your damage over the whole team.', 'Bring a hero of every type.', 'In part 2, look at the fist that hurts the most, so it is not behind you.',
      `Save your Boost, an ultimate and a team move for the last ${turns(FISTS.turns)}.`,
    ],
    last: 'After the last shield the Hyper Eggrobo rises right away. There is no healing in between.', quote: "I've seen every move you made!",
    part2: {
      name: 'Hyper Eggrobo', rule: 'twoFists',
      how: [
        ['Two fists', `Your hero stands in the middle, with a fist on each side. Each fist has ${FISTS.shields} shields.`],
        ['Smash Fist', 'POWER. It hits hard.'],
        ['Jammer Fist', 'FLY. It hits softer, but every hit lowers a random stat.'],
        ['Behind you', `The fist behind you hits ${pct(FISTS.behind - 1)} harder. Turning around is free.`],
        ['One fist down', `The last one hits ${pct(FISTS.alone - 1)} harder, and every hit resets one of your raised stats.`],
        ['Last Stand', `Both fists down? The cockpit breaks open, and you fight Eggman himself (SPEED). Beat him in ${turns(FISTS.turns)}, or the robot explodes and the run is over.`],
      ],
    },
  },
];

/** De bosses die in een volgende update hun eigen regel (en een eigen pagina) krijgen. */
export const COMING_BOSSES: Array<[string, string]> = [['chaos0', 'Chaos 0'], ['gamma', 'Chaos Gamma'], ['gemerl', 'Gemerl']];
