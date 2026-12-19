// ---------------------------------------------------------------------------
// Alles over een zone, in onderwerpen (de tabs in het venster bij het kiezen van een zone): het effect, elk onderdeel daarvan
// met wat meer uitleg, en wat Calm of Wild doet. Tekst met kleur-markup: {g}goed{/} {b}slecht{/} {n}getal{/} {s}stat{/}.
// ---------------------------------------------------------------------------
import { WILD } from './routes';
import { ZONES, type ZoneEffect } from './zones';
import { BALL_INFO, BREATHER_HEAL, FROST_TURNS, FROST_WARM, GACHA_COMMON, GACHA_HURT, GACHA_LOCK, GACHA_RINGS, NOTE_INFO, STACCATO_POWER, WIND_CHANCE, WIND_MAYBE, WIND_SURE, type Ball, type Note } from './zoneFx';

export interface ZoneTopic {
  /** op de tab (max 13 tekens) */
  name: string;
  /** kop op de pagina, als die langer mag zijn dan de tab */
  title?: string;
  col: string;
  /** een noot, of een gacha-bal */
  note?: Note;
  ball?: number;
  /** alinea's */
  text: string[];
  /** klein rechts in de kop ("5%") */
  side?: string;
  /** de badniks die er wonen (geen tekst) */
  foes?: string[];
}

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`.replace('.0%', '%');
const frac = (n: number) => `1/${Math.round(1 / n)}`;
const GOOD = '#7cf07c', BAD = '#ff9a5a', STAT = '#6ad8ff', NUM = '#ffd23a';

const note = (n: Note, text: string[]): ZoneTopic => ({ name: NOTE_INFO[n].name.replace('!', ''), col: NOTE_INFO[n].hex, note: n, text });
const ball = (b: Ball, name: string, text: string[]): ZoneTopic => ({ name, title: BALL_INFO[b].name, col: BALL_INFO[b].good ? GOOD : BAD, ball: BALL_INFO[b].color, text, side: pct(BALL_INFO[b].rare ? (1 - GACHA_COMMON) / 2 : GACHA_COMMON / 4) });

/** De onderdelen van elk zone-effect; het eerste is altijd het effect zelf in het kort. */
const TOPICS: Record<ZoneEffect['kind'], ZoneTopic[]> = {
  heat: [
    { name: 'HEAT', col: BAD, text: ['It is boiling hot here. {b}Win fast!{/}', 'At the end of every turn your fighter loses {b}1/16 of max HP{/}.'] },
    { name: 'WHO BURNS', col: STAT, text: ['Only who is {b}in the field{/}. Your bench stays cool, and enemies don\'t feel it.', 'In a duo battle both of your fighters burn.'] },
    { name: 'WINNING', col: GOOD, text: ['The turn you win counts too, but your {g}last fighter{/} never burns out then: they keep {n}1 HP{/}.'] },
  ],
  gacha: [
    { name: 'GACHAPOP', col: '#ff7ad0', text: ['At the start of every wave the gacha machine drops a {n}ball{/}, with something {g}good{/} or {b}bad{/} for that fight.', 'Look through the balls on the left to see what can come out.'] },
    ball('rings', 'RINGS', [`You get {n}${GACHA_RINGS} bags of rings{/} when you win this fight.`]),
    ball('sonic', 'SONIC', ['Your fighter starts with {s}ATK, SPD and DEF{/} {g}+1{/}.']),
    ball('egg1', 'EGGMAN 1', ['All {b}stat changes{/} of your fighter are gone. The good ones, but the bad ones too.']),
    ball('egg2', 'EGGMAN 2', [`Your whole team takes {b}${Math.round(GACHA_HURT * 100)}% damage{/}, the bench too. It never KOs anyone.`, 'Never on the {g}first wave{/} of the zone.']),
    ball('chao', 'JACKPOT', ['A Chao brings you a prize: a common {g}relic{/} you don\'t have yet, or a big pile of {n}rings{/}.']),
    ball('egg3', 'EGG JACKPOT', [`All stat changes {b}flip{/}, for both sides. And you can't switch for {n}${GACHA_LOCK}{/} turns.`, 'Never on the {g}first wave{/} of the zone.']),
  ],
  groove: [
    { name: 'GROOVE', col: '#c08aff', text: ['At the start of every turn everyone in the field gets a random {n}note{/}. The enemy too!', 'Each note does something else. The little box next to a name shows which notes someone has.'] },
    note('staccato', [`Your attack splits into {n}2{/} hits of {n}${Math.round(STACCATO_POWER * 100)}%{/}: {g}${Math.round(STACCATO_POWER * 200)}% damage{/} in total.`, 'Both hits can {g}crit{/}.']),
    note('syncope', ['Turn order flips: the {g}slower one goes first{/}.', 'Moves with priority still go before everything else.']),
    note('breather', [`{g}Heals ${frac(BREATHER_HEAL)} of max HP{/} at the end of the turn.`]),
    note('wrong', ['{b}Stunned{/}: you lose this turn.', 'You never get it {g}twice in a row{/}.']),
    { name: 'HARMONY', col: '#ffffff', text: ['Do you and the enemy get the {n}same note{/}? Then both {b}cancel{/}.', 'Nothing happens, and it does not count for an Encore.'] },
    { name: 'ENCORE', col: NUM, text: ['Collect all {n}4{/} notes without switching and you get an {g}extra turn{/}.', 'The enemy can do it too! Switching out loses your notes.'] },
  ],
  frostbite: [
    { name: 'FROSTBITE', col: '#9ad8ff', text: ['Your fighter gets {b}colder every turn{/}. Keep switching!', 'Enemies live here: they don\'t feel the cold.'] },
    { name: 'IN THE FIELD', col: BAD, text: [`Everyone starts at {n}${FROST_TURNS}{/}. It goes down by {b}1{/} every turn.`, 'At {n}0{/} your fighter {b}freezes: KO{/}.'] },
    { name: 'ON THE BENCH', col: GOOD, text: [`Warms up by {g}+${FROST_WARM}{/} every turn, up to {n}${FROST_TURNS}{/}.`] },
    { name: 'DUO BATTLE', col: STAT, text: ['Two fighters keep each other warm: they lose {b}1{/} only every {n}2{/} turns.'] },
    { name: 'LAST ONE UP', col: BAD, text: ['Is your last fighter frozen? Then the run is {b}over{/}.', 'The cold keeps counting between waves, so don\'t wait too long.'] },
  ],
  mirror: [
    { name: 'MIRROR ICE', col: '#bff0ff', text: ['The ice changes the rules, for {n}both{/} sides.', 'You {b}slip{/} on your last move, and the ice {s}mirrors{/} stat changes to the other side.'] },
    { name: 'SLIPPERY', col: BAD, text: ['You can\'t use the {b}same move twice in a row{/}.', 'With {n}0{/} Boost you may repeat your basic Attack.'] },
    { name: 'MIRROR', col: STAT, text: ['When a move changes its user\'s own stats, the other side gets the {s}same change{/}.', 'A raise for you is a raise for them. But a drop is too!'] },
  ],
  wind: [
    { name: 'WINDS', col: '#e8eef8', text: ['A strong gust blows your fighter {b}out{/} and a {n}random{/} teammate in.', 'The clock below the wave title counts the turns since the last one.'] },
    { name: `TURN ${WIND_MAYBE}`, col: NUM, text: [`{n}${Math.round(WIND_CHANCE * 100)}%{/} chance of a gust.`] },
    { name: `TURN ${WIND_SURE}`, col: BAD, text: ['A gust comes {b}for sure{/}. Then the clock starts again.', 'The clock keeps running between waves.'] },
    { name: 'YOUR STATS', col: BAD, text: ['It counts as a switch: your {b}stat changes are lost{/}.'] },
    { name: 'NO BENCH', col: GOOD, text: ['Nobody left to switch in? Then you {g}hold on{/} and stay.'] },
  ],
};

/** De tabs van een zone: het effect met al zijn onderdelen, Wild of Calm, en de badniks. */
export function zoneTopics(zone: string, wild?: boolean): ZoneTopic[] {
  const z = ZONES.find(q => q.id === zone);
  return [
    ...(z?.effect ? TOPICS[z.effect.kind] : [{ name: 'NO EFFECT', col: '#c8cee8', text: ['No zone effect here: just you and the badniks.'] }]),
    // (Calm of Wild alleen bij een routekeuze)
    ...(wild === undefined ? [] : [wild ? { name: 'WILD', title: 'WILD AREA', col: '#ff7a6a', text: [
      `Enemies get {b}+${Math.round((WILD.foeHp - 1) * 100)}% HP and ATK{/}, there are {b}${WILD.duo}x duo battles{/}, and the rival has {b}+${WILD.rivalShields} shield{/}.`,
      `Your zone rank pays {n}${WILD.rings}x rings{/}, you get {g}better rewards{/}, and the zone boss drops a {g}relic{/}.`,
    ] } : { name: 'CALM', title: 'CALM AREA', col: STAT, text: ['Normal enemies and normal rewards: {g}the safer way{/}.', 'Wild pays more, but it is harder.'] }]),
    { name: 'BADNIKS', col: '#ff8ac0', text: [], foes: z?.enemies ?? [] },
  ];
}
