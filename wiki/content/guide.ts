// ---------------------------------------------------------------------------
// De gids voor beginners, in de woorden van Tails. Elk stukje heeft tekst, soms een plaatje (`blocks`, zie pages/guide.ts) en soms een tip.
// Verandert er iets aan de regels, dan zegt tests/wiki.test.ts dat je hem even moet nalezen (daarna `npm run wiki:checked`).
// ---------------------------------------------------------------------------
import { BOOST_ON_HIT, MAX_BOOST, MAX_PARTY, MOVES as M, START_BOOST, TYPE_STRONG, TYPE_WEAK, ULTIMATE_LEVEL } from '../../src/data/fighters';
import { DUO_A_EXTRA, FIRST_RIVAL_PAR, PAR, RING_BANK } from '../../src/data/ranks';
import { WILD } from '../../src/data/routes';
import { FINAL_WAVE, WAVES_PER_ZONE, ZONES } from '../../src/data/zones';
import { pct } from '../html';

export type GuideBlock = 'run' | 'boost' | 'types' | 'ranks' | 'sets' | 'shields' | 'ten';
export interface GuidePart {
  /** voor de link in "On this page" (#turn) */
  id: string;
  title: string;
  text: string[];
  block?: GuideBlock;
  /** een tip van Tails */
  tails?: string;
}

export const GUIDE: GuidePart[] = [
  {
    id: 'run', title: 'What a run looks like', block: 'run',
    text: [
      `You fight your way through **${FINAL_WAVE} waves**: ${ZONES.length} zones of ${WAVES_PER_ZONE} waves each, with a team of up to ${MAX_PARTY} heroes. Every zone works the same way: badniks, a **rival** on the 5th wave, and a **boss** on the ${WAVES_PER_ZONE}th.`,
      'After every boss your whole team is back at full HP, also the heroes who were KO. Between the other waves your HP stays as it is, so look after your team.',
    ],
    tails: 'Lost a run? That is normal! You keep the heroes you unlocked, and you know a bit more next time.',
  },
  {
    id: 'turn', title: 'How a turn works', block: 'boost',
    text: [
      `Your **Boost** meter has ${MAX_BOOST} blocks, and you start with ${START_BOOST}. A normal **Attack** is free and gives you ${M.spinAttack.boostGain} Boost. Getting hit gives you ${BOOST_ON_HIT} too. Stronger moves cost Boost.`,
      `From level ${ULTIMATE_LEVEL} every hero has an **ultimate**. It costs the whole meter, and it never misses.`,
    ],
    tails: 'Not sure what to do? Attack first, then spend your Boost on a strong move.',
  },
  {
    id: 'types', title: 'Types', block: 'types',
    text: [`Every hero and enemy has a type. Hit the right one for **${TYPE_STRONG}x damage**, and the wrong one for only ${TYPE_WEAK}x.`],
    tails: 'You can switch before every wave, for free. Look at the enemy, and pick the hero who is strong against it!',
  },
  {
    id: 'switching', title: 'Switching',
    text: ['In a fight, switching costs your turn, and your stat raises are gone. But a teammate on the bench is safe from almost everything, and a fresh hero can save the run.'],
  },
  {
    id: 'team', title: 'Team moves',
    text: [
      'Your attacks fill the **team gauge**. When it is full, pick **TEAM**, and two heroes do a **team move** together. Every pair has its own.',
      'In a normal fight you choose who joins in, and it costs your turn. In a **duo battle**, 2 vs 2, a team move is a free bonus.',
    ],
    tails: 'A team move goes straight through the shields of a boss. So bring a full gauge to Eggman!',
  },
  {
    id: 'rings', title: 'Ranks and rings', block: 'ranks',
    text: [
      'You get no rings after a wave. You get a **rank**. After every zone, all your ranks together pay out rings: the later the zone, the more they pay.',
      `For an S or an A you have to win in a few **turns**: ${PAR.normal} in a normal wave, ${PAR.rival} against a rival (${FIRST_RIVAL_PAR} against the first one), and more against a boss. The page of every boss tells you how many. In a **duo battle** a hit only costs you the SS: ${PAR.duo} turns is still an S, and ${PAR.duo + DUO_A_EXTRA} turns an A.`,
      `The **Ring Bank** adds ${pct(RING_BANK.rate)} of the rings you still have, up to ${RING_BANK.max}. So saving pays off.`,
    ],
  },
  {
    id: 'relics', title: 'Relics', block: 'sets',
    text: ['Relics help you for the whole run. Many of them have a type: SPEED, FLY or POWER. With **3 of one type** you get its set bonus, and with **5** a second one.'],
    tails: 'Pick one type and stick with it. A full set is stronger than a bit of everything.',
  },
  {
    id: 'bosses', title: 'Bosses', block: 'shields',
    text: [
      'The HP bar of a boss is cut into **shields**. A hit stops at the next shield, only a huge one breaks two at once. And every broken shield makes the boss stronger. So a few good hits work better than one giant one.',
      'Every Eggman machine has its own rule. Watch the **"!"**: it means that something big is coming.',
    ],
  },
  { id: 'tips', title: 'Ten quick tips', block: 'ten', text: [] },
];

export const TEN_TIPS = [
  'Bring heroes of different types, so you always have a good match.',
  'Before every wave you can switch for free. Use it.',
  'Win fast for a better rank, but not with a hero who is almost KO.',
  'Keep a healing item in your bag for the boss.',
  'Press V in a fight, or tap ENEMY, to read what the enemy does.',
  'After zone 1 the training opens. New versions of your moves make a big difference.',
  `A Wild zone is harder, but it pays ${WILD.rings}x rings and a relic.`,
  'Healing items work on the bench too.',
  'Fill the team gauge before a boss. A team move goes straight through shields.',
  'Save your ultimate for the boss.',
];
