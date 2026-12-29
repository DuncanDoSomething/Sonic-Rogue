// ---------------------------------------------------------------------------
// De eigen teksten bij elke zone: een zin om hem te herkennen, en tips.
// Wanneer hij komt, zijn effect en zijn badniks staan hier niet, die komen uit de game (data.ts en zoneGuide.ts).
// Verandert er iets aan een zone, dan zegt tests/wiki.test.ts welke pagina je even moet nalezen (daarna `npm run wiki:checked`).
// ---------------------------------------------------------------------------
import { BOMB_FUSE, HARDEN_HITS, MOVES as M, THIEF_TURNS } from '../../src/data/fighters';
import { SCARF_TURNS } from '../../src/data/relics';
import { FIRST_RIVAL_WAVE } from '../../src/data/zones';
import { FROST_WARM, WIND_MAYBE, WIND_SURE } from '../../src/data/zoneFx';

export interface ZoneGuide { short: string; tips: string[] }

export const ZONE_GUIDES: Record<string, ZoneGuide> = {
  route99: {
    short: 'A highway along the water. The first ten waves of every run.',
    tips: [
      'There is no zone effect, so this is a good place to learn your moves.', `Wave ${FIRST_RIVAL_WAVE} is always Emerl. He copies the hero who starts the fight.`,
      'The boss on wave 10 can KO anyone in one hit. Save your Boost for its third turn.',
    ],
  },
  leafforest: {
    short: 'Green hills and blue skies. Here you meet your first main boss.',
    tips: [
      'The boss on wave 20 is a 2 vs 2 fight. Keep at least two strong heroes on their feet.', `Kiki lights a bomb that goes off after ${BOMB_FUSE} turns. Beat it before that, or block it with Knuckles' ${M.guard.name}.`,
      'Gamigami has a Hard Shell. Start with a weak hit, and save the big one.',
    ],
  },
  sunset: {
    short: 'Palm trees, a waterfall and an evening sun.',
    tips: [
      'There is no zone effect, so every hero and every move works here.', `Mogu gets DEF +1 for every ${HARDEN_HITS} hits. A few big hits work better than many small ones.`,
      'Bring a POWER hero for the Egg Ball.',
    ],
  },
  musicplant: {
    short: 'Every turn is a new note. Fight to the beat.',
    tips: ['Stay in the field to collect all 4 notes: an Encore is an extra turn.', 'A slow hero likes Syncope, because the slower one goes first.', 'Bring a SPEED hero for the Egg Totem.'],
  },
  toy: {
    short: 'A candy castle with a gacha machine. Feeling lucky?',
    tips: [
      'Look at the ball before you pick your first move.', `Slot steals rings and runs away after ${THIEF_TURNS} turns. Beat it in time, and you get them back with a bonus.`,
      'Piggy Bank drops a bag of rings when you beat it.',
    ],
  },
  twinkle: {
    short: 'Northern lights over the mountains. Beautiful, and very cold.',
    tips: [
      `Switch before the count hits 0. On the bench you warm up ${FROST_WARM === 2 ? 'twice as fast' : `${FROST_WARM} a turn`}.`,
      `The Winter Scarf gives you ${SCARF_TURNS} extra turns, and the Sunglasses stop the cold.`, 'The count goes on between waves, so look at it before you start the next one.',
    ],
  },
  iceparadise: {
    short: 'A city of ice, full of neon and searchlights.',
    tips: [
      "You can't use the same move twice in a row. Bring heroes with two good moves.", 'Stat raises from your moves also go to the enemy, so moves that only deal damage are safer.',
      'Keep a FLY move ready for the Aero Egg.',
    ],
  },
  hotcrater: {
    short: 'Hot rocks and grey smoke. Every turn burns.',
    tips: ['Every turn costs 1/16 of your max HP, so win fast.', 'Only the fighter in the field burns. Switch to spread the damage.', "Shell Tank has a Hard Shell, and it can't be stunned."],
  },
  skycanyon: {
    short: 'High above the clouds, where the wind picks your fighter.',
    tips: [
      `A gust comes every ${WIND_MAYBE} or ${WIND_SURE} turns and brings in a random teammate. Keep your whole bench healthy.`, 'A gust also blows away your stat raises.',
      'In the boss fight the wind is your friend: it opens the hand of the Egg Saucer.',
    ],
  },
};
