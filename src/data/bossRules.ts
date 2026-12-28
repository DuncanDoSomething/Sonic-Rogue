import type { BaseType } from './fighters';
import { PAR } from './ranks';
// ---------------------------------------------------------------------------
// De vaste regels van Eggman's bosses (ontwerp: docs/design/enemy-kits.md).
// Elke machine heeft één regel: die staat op een grote balk aan het begin van het gevecht, en bij het laatste
// schild verandert er één ding. Een machine met een regel heeft een vast type en geen counter-trait.
// Alles hier is zonder beeld, zodat BattleScene en de sim precies hetzelfde doen. Een machine zonder regel
// (nog niet aan de beurt) vecht zoals altijd: een random type en zijn counter-trait.
//
// Een nieuwe regel: zijn getallen, een blok in BOSS_RULES, zijn zone in RULE_OF_ZONE, en zijn moves in MOVES (met
// `rule: <stap>`). De stappen zelf voeren BattleScene.doAttack en sim/engine.ts uit.
// ---------------------------------------------------------------------------

/**
 * Hammer Down (Egg Hammer 3, Route 99). Hij laadt 2 beurten op en neemt dan de helft van de schade; daarna slaat hij je
 * fighter KO (dat kun je ontwijken of blokken) en neemt hij die beurt 150%; en dan herstelt hij zich met een schild aan HP.
 * Verliest hij een beurt (verdoofd, geschrokken, tijd stilgezet), dan begint het opladen opnieuw.
 */
export const HAMMER = {
  charges: 2,
  /** bij het laatste schild een oplaadbeurt minder */
  lastCharges: 1,
  chargeTaken: 0.5,
  slamTaken: 1.5,
  /** deel van zijn max-HP dat hij in de beurt na de klap terugkrijgt (een kapot schild blijft kapot) */
  heal: 0.25,
} as const;

/**
 * Knock Off the Hammer (Egg Hammer Tank II, Leaf Forest): een 2 tegen 2, de hamer is een eigen vijand. Alleen de hamer valt aan (elke klap raakt je allebei), en
 * Eggman maakt hem elke beurt sterker. Zolang hij er is neemt de tank bijna geen schade. Sla je hem eraf, dan staat de tank open tot
 * Eggman hem weer gemaakt heeft; ondertussen valt Eggman zelf heel zwak aan.
 */
export const KNOCK = {
  /** ATK van de hamer als hij er (weer) is, en hoeveel Eggman er elke beurt bij doet */
  atk: 3,
  atkUp: 1,
  /** schilden van de hamer: één streep in het midden, zodat één grote klap hem er niet af slaat */
  shields: 2,
  /** HP van de tank: iets meer dan van een gewone main boss, want je staat er met twee helden tegenover */
  tankHp: 1.3,
  /** HP van de hamer, als deel van die van de tank */
  hammerHp: 0.4,
  /** kom je hier met nog maar één held aan, dan hebben allebei zoveel van hun HP (anders is dit gevecht niet te winnen) */
  alone: 0.45,
  /** zoveel van de schade neemt de tank zolang de hamer er is */
  tankTaken: 0.2,
  /** zoveel beurten doet Eggman erover om hem te maken, en bij het laatste schild van de tank */
  down: 2,
  lastDown: 1,
};

/**
 * Momentum (Egg Ball No.2, Sunset Hill): hij rolt na elke beurt sneller, en hoe meer SPD hij voor ligt op je fighter, hoe harder hij
 * raakt. Zijn rol komt na jouw move: gaat er in jouw beurt een stat van hem omlaag, dan wiebelt hij en doet die rol nog maar de helft.
 * Bij zijn laatste schild rolt hij vóór je gewone moves uit (je priority-moves en Guard gaan nog wel eerst).
 */
export const ROLL = {
  /** SPD erbij na elke beurt */
  up: 1,
  /** extra schade per SPD-verhoging die hij voor ligt op je fighter */
  per: 0.1,
  /** zoveel van zijn schade doet de rol als er die beurt een stat van hem omlaag ging */
  slowed: 0.5,
  /** zijn HP: meer dan een gewone main boss, anders is het voorbij voordat hij op gang is */
  hp: 1.5,
};

/**
 * Feedback (Egg Totem, Music Plant): elk punt Boost dat je aan een move uitgeeft zet een van zijn drie schijven aan. Brandt de derde, dan slaat
 * Eggman meteen terug, zonder op zijn beurt te wachten (net als een counter), voor een vast deel van de max-HP van wie hem aanzette. Daarna zijn
 * ze uit, en wat een dure move te veel kostte telt niet door. (Eerst was het één schijf per move, maar dan kwam de klap bijna nooit.)
 * Een kapot schild zet ze niet uit; verliest hij zijn beurt (verdoofd, geschrokken, een Wrong Note), dan wel, en zolang gaat er ook niets aan.
 * Het Fight-menu zegt bij elke move wat hij doet, en dat klopt altijd: breekt die move zijn laatste schild, dan telt nog de grens van ervoor.
 */
export const FEEDBACK = {
  /** zoveel brandende schijven zijn genoeg voor de klap, en bij zijn laatste schild */
  discs: 3,
  lastDiscs: 2,
  /** deel van de max-HP dat de klap kost (hij kan je dus KO slaan; ontwijken en Guard helpen gewoon) */
  hit: 0.25,
  hp: 1.2,
};

/**
 * Roll the Dice (Egg Cube, Toy Kingdom): een dobbelsteen. Aan het begin van elke ronde, vóór je kiest, rolt hij naar een andere kant, en die kant
 * zegt wat jouw klappen doen: Shield (de helft), Spikes (elke klap kost wie hem geeft een deel van zijn max-HP, maar hij houdt altijd 1 HP; een
 * counter kost niks) of Eggman (de koepel staat open: meer schade). De kanten komen uit een zak: eerst elke kant een keer, en nooit twee keer dezelfde achter elkaar,
 * dus pech bestaat niet. Bij zijn laatste schild komt er een vierde bij: Bomb, een bom die na 2 beurten afgaat in plaats van zijn aanval.
 * Zelf valt hij elke beurt even hard aan, met het speelgoed van die kant. Verliest hij een beurt, dan rolt hij de volgende keer niet: zo kun je
 * hem op een goede kant laten liggen.
 */
export const DICE = {
  shieldTaken: 0.5,
  openTaken: 1.5,
  /** deel van zijn max-HP dat een klap op de stekels kost, voor wie hem geeft (bij een multi-hit telt elke klap) */
  spikes: 0.25,
  /** over zoveel beurten gaat de bom af, en voor dit deel van je max-HP (Guard blokt hem, net als die van Kiki) */
  fuse: 2,
  blast: 0.35,
  hp: 1.2,
};
export type DiceSide = 'shield' | 'spikes' | 'open' | 'bomb';

/**
 * Frost Wheels (Egg Chaser, Twinkle Snow): Frostbite is het hele gevecht. In deze zone wordt je fighter elke beurt 1 kouder, en op 0 bevriest hij aan
 * het eind van de beurt (KO). In dit gevecht (Duncan, 24 dec 2026):
 * - begint iedereen met 3 erbij, en is 7 het maximum (met de Winter Scarf 2 meer);
 * - haalt elke rake klap van de Chaser er nog 1 af, met 15% kans op een blok ijs: je fighter kan dan 2 beurten niks (wisselen wel, en op de bank smelt
 *   het ook). Daarna lukt hem dat 4 beurten niet meer;
 * - krijgt je fighter voor elk schild dat je breekt er 1 terug, maar pas aan het begin van de volgende beurt: wie op 1 stond is dan al bevroren;
 * - begint bij zijn laatste schild de Blizzard: Eggman maakt hem weer tot de helft, en elke beurt gaat de ACC van je hele team 1 omlaag. Ultimates en de
 *   aanvallen van een super form missen nooit.
 * Een misser en een Guard doen niks, en wie het in het veld niet koud krijgt (Shadow, een team met de Sunglasses) merkt niks van de teller. Het ijs en de
 * Blizzard zijn van de Chaser zelf, dus daar heeft iedereen last van. In dit gevecht zet niets Frostbite stil, ook Chao Army niet. Hij valt elke beurt
 * even hard aan, om de beurt met zijn wielen en met zijn stekelbal.
 */
export const CHILL = {
  /** zoveel haalt een rake klap van de teller af */
  hit: 1,
  /** iedereen krijgt er aan het begin zoveel bij, tot dit maximum */
  start: 3,
  max: 7,
  /** zoveel terug voor een kapot schild */
  warm: 1,
  /** het blok ijs: de kans per rake klap, hoeveel beurten je vastzit, en hoeveel beurten hij het daarna niet kan */
  ice: 0.15,
  iceTurns: 2,
  iceRest: 4,
  /** de Blizzard: hij geneest tot dit deel van zijn max-HP, zoveel ACC kost elke beurt, en lager dan dit gaat het niet */
  heal: 0.5,
  acc: 1,
  accMax: 6,
  /** meer HP dan een gewone main boss: samen met het herstel van de Blizzard duurt het gevecht dan lang genoeg om je team warm te moeten houden
   *  (Duncan vond hem met 1.2 te makkelijk en met 1.4 goed, 25 dec 2026. Toen hadden alle bosses 1,8x HP (`bossHp` in zones.ts) en nu 2,4x, dus met 1.15 heeft hij
   *  nog steeds een beetje meer HP dan toen) */
  hp: 1.15,
};

/**
 * Bombing Run (Aero Egg, Ice Paradise): elke derde beurt stijgt hij op tot buiten bereik (meer doet hij die beurt niet), en in zijn volgende beurt gooit hij
 * bommen op je hele team, ook op de bank. Zolang hij daar hangt komen alleen FLY-moves bij hem, en alles wat nooit mist (ultimates, team moves, een super
 * form: zie `reachesSky` in fighters.ts). Eén rake klap en hij stort neer: geen bommen, en die beurt is hij kwijt. Opstijgen en bommen komen na jouw move, dus
 * je hebt altijd precies één beurt om hem neer te halen, en wisselen in de beurt waarin hij opstijgt kost geen schade.
 * Verliest hij op de grond een beurt (verdoofd, geschrokken), dan stijgt hij een beurt later op, en na een val begint hij opnieuw te tellen. Bij zijn laatste
 * schild stijgt hij om de beurt op, en dan meteen na zijn aanval: die rustige beurt is er dan niet meer (anders kon een FLY-held hem eeuwig vasthouden).
 */
export const BOMBING = {
  /** elke zoveelste beurt stijgt hij op, en bij zijn laatste schild */
  every: 3,
  lastEvery: 2,
  /** de eerste keer stijgt hij in deze beurt al op */
  start: 2,
  hp: 1.3,
};

/**
 * Return Fire (Egg Bomber Tank, Hot Crater): hij vuurt elke beurt na jouw move één bom af, en hoe harder je hem in een beurt raakt, hoe groter de bom van zijn
 * volgende beurt. Alles wat hij die beurt aan HP kwijt is telt samen (een reeks klappen, een counter, een team move, het puin van Silver):
 * - klein (minder dan een half schild, dus ook als je hem niet raakt): een gewone aanval;
 * - groot (een half schild of meer): drie keer de schade;
 * - reusachtig (meer dan een heel schild): drie keer de schade voor je hele team, ook op de bank.
 * De bom is voor wie er staat als hij valt, dus je kunt nog wisselen of blokken. Verliest hij zijn beurt (verdoofd, geschrokken, de tijd staat stil), dan gaat
 * de bom in zijn eigen kanon af. Bij zijn laatste schild is elke bom een maat groter.
 * (drie keer en niet twee: uit de sim, met twee was alles geven altijd het beste. Hoeveel schade staat in MOVES: tankSmall, tankBig en tankHuge)
 */
export const RETURN = {
  /** zoveel keer de schade van een kleine bom doen de andere twee (voor de teksten; de sim en de tests rekenen met de moves) */
  times: 3,
  /** vanaf zoveel schild aan schade is de volgende bom groot, en boven zoveel reusachtig */
  big: 0.5,
  huge: 1,
  /** gaat hij in zijn eigen kanon af, dan kost dat hem zoveel schild (per maat) */
  backfire: { small: 0.25, big: 0.5, huge: 1 } as Record<BombSize, number>,
  hp: 1.15,
};
export type BombSize = 'small' | 'big' | 'huge';

/**
 * The Big Hand (Egg Saucer, Sky Canyon): zijn reuzenhand grijpt een held van je bank. Breek je in de 2 beurten daarna 2 schilden, dan laat hij los; anders
 * knijpt hij dicht en is die held KO. Een windstoot (het effect van deze zone) maakt de hand ook open. In zijn volgende beurt grijpt hij weer.
 * - Hij komt altijd na je move. Grijpen of dichtknijpen is dan zijn hele beurt; anders schiet zijn kanon op je fighter.
 * - Wie in de vuist zit kan er niet in komen en doet niet mee aan een team move. Is er niemand meer om te pakken, dan slaat de hand op je fighter.
 * - Verliest hij een beurt (verdoofd, geschrokken, de tijd staat stil), dan telt hij die beurt niet af.
 * - Gaat je fighter KO en zit de enige die nog kan vechten in de vuist, dan laat de hand die vallen (anders verlies je met een gezonde held).
 * - Bij zijn laatste schild grijpt hij je hele bank en zet hij zijn zelfvernietiging aan: jij hebt nog één beurt om hem te verslaan, en dan kost de knal je
 *   fighter de helft van zijn max-HP. Staat die daarna nog, dan heb je gewonnen.
 */
export const HAND = {
  /** in zoveel beurten moeten er zoveel schilden stuk */
  turns: 2,
  shields: 2,
  /** deel van de max-HP dat de knal je fighter kost (Guard blokt hem) */
  blast: 0.5,
  /** 7 schilden in plaats van 5: drie keer iemand redden, en dan het laatste. Ze zijn dus dunner, en een goede klap breekt er een (uit de sim) */
  segments: 7,
  hp: 1.2,
};

/**
 * It Learns (Super Egg Robo Z, wave 90, deel 1 van de eindbaas): drie fases van elk 2 schilden. Hij begint als POWER, en bij elke nieuwe fase wordt hij het type
 * dat wint van de held die in de fase ervoor de meeste schade deed. Silver (CHAOS) telt niet mee, dan kijkt hij naar de volgende. Deed er verder niemand iets,
 * dan houdt hij zijn eigen volgorde aan (FINAL_PHASE_TYPES in fighters.ts). Bij zijn laatste schild verandert er niks: daarna komt meteen de Hyper Eggrobo.
 */
export const LEARN = {
  /** zoveel fases, en zoveel schilden per fase */
  phases: 3,
  shields: 2,
};
/** Een held die Super Egg Robo Z in deze fase bestudeert: `into` = het type dat van hem wint (undefined = CHAOS, daar leert hij niks van). */
export interface Studied { id: string; name: string; into?: BaseType; dmg: number }

/**
 * Two Fists (Hyper Eggrobo, deel 2 van de eindbaas): komt meteen na Super Egg Robo Z, en je team geneest niet tussendoor. Je fighter staat tussen twee vuisten
 * in, elk met eigen schilden: de Smash Fist slaat hard, de Jammer Fist zachter, maar elke rake klap haalt een stat omlaag. Ze vallen allebei elke beurt aan.
 * - Je kijkt naar links of naar rechts (dat kost niks), en de vuist achter je raakt je 50% harder.
 * - Is er een stuk, dan slaat de andere harder, en elke rake klap zet ook een van je verhoogde stats terug op 0.
 * - Zijn ze allebei stuk, dan gaat het midden open: Eggman zelf (Last Stand), met een gewone HP-balk zonder schilden. Hij valt gewoon aan, en na 3 beurten
 *   ontploft de robot en is je run voorbij. Die teller loopt altijd door, ook als hij verdoofd is of als er bij jou iemand KO gaat.
 */
export const FISTS = {
  /** schilden van elke vuist */
  shields: 4,
  /** zoveel keer de schade doet de vuist achter je, en de laatste die over is */
  behind: 1.5,
  alone: 1.3,
  /** HP van een vuist en van Eggman, als deel van die van Super Egg Robo Z */
  hp: 0.4,
  eggHp: 0.9,
  /** zoveel beurten heb je om Eggman te verslaan */
  turns: 3,
};
export type FistKind = 'smash' | 'jam';

export type BossRuleId = 'hammerDown' | 'knockOff' | 'momentum' | 'feedback' | 'rollDice' | 'frostWheels' | 'bombingRun' | 'returnFire' | 'bigHand' | 'itLearns' | 'twoFists' | 'lastStand';
/** ('shut' = de dobbelsteen is nog dicht: alleen vóór zijn eerste worp. Bombing Run: 'low' = hij valt gewoon aan, 'climb' = hij stijgt deze beurt op,
 *  'high' = hij hangt boven en gooit deze beurt zijn bommen, 'crash' = hij is neergehaald. Return Fire: de bom die nu in zijn kanon zit, 'spent' = al afgevuurd.
 *  The Big Hand: 'reach' = de hand is vrij en grijpt deze beurt, 'hold' = er zit iemand in, 'limp' = hij ging deze beurt open, 'doom' = de zelfvernietiging loopt.
 *  Two Fists: 'front' = je kijkt naar deze vuist, 'behind' = hij is achter je, 'alone' = de andere is al stuk) */
export type RulePhase = 'charge' | 'slam' | 'heal' | 'up' | 'down' | 'roll' | 'listen' | 'shut' | 'chase' | 'low' | 'climb' | 'high' | 'crash' | 'spent' | 'reach' | 'hold' | 'limp' | 'doom' | 'study' | 'front' | 'behind' | 'alone' | 'count' | DiceSide | BombSize;
/** Een stap van een regel, op een move (MoveDef.rule). */
export type RuleStep = 'charge' | 'slam' | 'heal' | 'swing' | 'crank' | 'shock' | 'bump' | 'roll' | 'throw' | 'strike' | 'toy' | 'blast' | 'chill' | 'tail' | 'climb' | 'bombs' | 'fire' | 'huge' | 'grab' | 'beam' | 'crush' | 'punch' | 'sweep' | 'doom' | 'fist' | 'mines';

/** Waar een boss nu is in zijn regel. */
export interface BossRule {
  id: BossRuleId;
  phase: RulePhase;
  /** Hammer Down: de hoeveelste oplaadbeurt dit is (1, 2). Knock Off: hoeveel beurten het nog duurt tot de hamer terug is. Frost Wheels: zijn hoeveelste aanval dit is.
   *  Bombing Run: de hoeveelste beurt dit is sinds zijn vorige run (bij `every` stijgt hij op). It Learns: in welke fase hij zit (1, 2, 3) */
  turn: number;
  /** Knock Off: de hamer ging er net af, dus Eggman's volgende beurt is hij alleen maar aan het schrikken */
  fresh?: boolean;
  /** Momentum: er ging deze beurt een stat van hem omlaag, dus zijn rol doet de helft */
  slow?: boolean;
  /** Feedback: zoveel schijven branden er nu */
  lit: number;
  /** Roll the Dice (de kant die nu boven ligt is `phase`): de kanten die nog in de zak zitten, en of Bomb al meedoet */
  bag?: DiceSide[];
  wild?: boolean;
  /** Roll the Dice: zoveel beurten verloor hij sinds zijn laatste worp, en zo vaak bleef hij daar al voor liggen */
  missed?: number;
  stayed?: number;
  /** Roll the Dice: over zoveel beurten gaat zijn bom af (0 = in zijn volgende beurt; undefined = er ligt er geen) */
  bomb?: number;
  /** Frost Wheels: nog zoveel beurten geen nieuw blok ijs, en zoveel Frostbite krijgt je fighter aan het begin van de volgende beurt terug */
  rest?: number;
  warm?: number;
  /** Frost Wheels: zoveel ACC is je team kwijt aan de Blizzard (undefined = die is nog niet begonnen) */
  blizzard?: number;
  /** Return Fire: zoveel HP is hij deze beurt al kwijt aan jouw klappen (daar wordt zijn volgende bom van) */
  load?: number;
  /** Return Fire: zijn bom ging in zijn eigen kanon af (Eggman is zwart van het roet, tot de volgende bom erin gaat). The Big Hand: hij blies zichzelf op */
  blown?: boolean;
  /** The Big Hand: zoveel helden zitten er in de vuist, over zoveel beurten knijpt hij dicht (1 = deze beurt), en zoveel schilden braken er al.
   *  It Learns: `left` = nog zoveel schilden tot zijn volgende fase. Last Stand: `left` = nog zoveel beurten tot de robot ontploft (1 = na deze beurt) */
  holds?: number;
  left?: number;
  got?: number;
  /** The Big Hand: zoveel helden op de bank kan hij pakken (dat zet de battle voor elke beurt), en of zijn zelfvernietiging aan staat */
  prey?: number;
  armed?: boolean;
  /** It Learns: wat elke held in deze fase aan schade deed */
  seen?: Studied[];
  /** Two Fists: welke van de twee dit is */
  fist?: FistKind;
  /** alleen voor het beeld: hoe hoog de hamer van Hammer Down nu hangt (0 = op de voet, 3 = klaar om te slaan) */
  pose: number;
}

export interface BossRuleDef {
  id: BossRuleId;
  name: string;
  /** het vaste type van deze machine */
  type: BaseType;
  /** de regel in één zin, op de balk aan het begin van het gevecht (hooguit 37 tekens) */
  banner: string;
  /** wat er verandert bij het laatste schild, op de ENRAGE!-balk (hooguit 37 tekens; de eindbaas heeft dat niet); `lastTitle` = een eigen woord in plaats van ENRAGE! */
  last?: string;
  lastTitle?: string;
  /** binnen zoveel beurten = rank A of S (ranks.ts); uit de sim, net als de andere pars: ongeveer 3 van de 4 gewonnen gevechten */
  par: number;
  /** welke stats een gebroken schild kan verhogen (alleen wat voor deze regel iets uitmaakt) */
  rage: ReadonlyArray<'atk' | 'def' | 'spd'>;
  /** de hele regel, voor INFO en de tooltip van het icoontje (`onLast` = hij zit op zijn laatste schild) */
  desc: (onLast: boolean) => string;
  /** zijn eerste stap */
  first: RulePhase;
  /** de move van deze beurt (zie MOVES). `last` = hij zit op zijn laatste schild. (Super Egg Robo Z heeft zijn eigen ritme, zie finalBossMove in fighters.ts) */
  move?: (r: BossRule, last: boolean) => string;
  /** zoveel keer de schade neemt hij nu */
  taken: (r: BossRule, stunned: boolean) => number;
  /** zoveel keer de schade doet zijn klap. `ahead` = zoveel SPD-verhogingen ligt hij voor op wie hij raakt */
  deals?: (r: BossRule, ahead: number) => number;
  /** SPD erbij na elke beurt die hij niet verliest */
  gainSpd?: number;
  /** zoveel keer de HP van een gewone main boss */
  hp?: number;
  /** zoveel schilden heeft hij (anders net zoveel als elke main boss: MAIN_BOSS_SHIELDS) */
  shields?: number;
  /** na zijn beurt: door naar de volgende stap. `lost` = hij verloor zijn beurt */
  next: (r: BossRule, o: { lost?: boolean; last?: boolean }) => void;
  /** wat hij deze beurt doet, voor RIGHT NOW in het INFO-paneel (`ahead`: zie deals; `cold` = de Frostbite-teller van je fighter, undefined = hij krijgt het niet koud) */
  now: (r: BossRule, last: boolean, ahead: number, cold?: number) => { name: string; desc: string };
  /** `now` geldt ook als hij verdoofd is (de kant van een dobbelsteen die niks kan blijft gewoon boven liggen) */
  always?: boolean;
  /** wat daar staat als hij wel verdoofd is, en dat er iets toe doet */
  stunned?: (r: BossRule, last: boolean) => { name: string; desc: string } | undefined;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const turns = (n: number) => `${n} turn${n === 1 ? '' : 's'}`;
/** een type in zijn eigen kleur (zie richText.ts) */
const typed = (t: BaseType) => ({ speed: '{a}Speed{/}', fly: '{o}Fly{/}', power: '{x}Power{/}' })[t];

export const BOSS_RULES: Record<BossRuleId, BossRuleDef> = {
  hammerDown: {
    id: 'hammerDown', name: 'Hammer Down', type: 'power', par: 10, rage: ['def', 'spd'],
    banner: 'Charges 2 turns, then slams for a KO',
    last: 'Last shield! Charges only 1 turn now',
    desc: last => `Charges for ${turns(chargesFor(last))}, taking ${pct(HAMMER.chargeTaken)} damage. Then it slams your fighter for a KO, taking ${pct(HAMMER.slamTaken)} damage that turn. After the slam it heals ${pct(HAMMER.heal)} of its max HP. A stun resets the charge.`,
    first: 'charge',
    move: r => (r.phase === 'charge' ? 'hammerCharge' : r.phase === 'slam' ? 'hammerDown' : 'hammerRepair'),
    // (verdoofd laadt hij niet op: dan gewoon de hele klap)
    taken: (r, stunned) => (stunned ? 1 : r.phase === 'charge' ? HAMMER.chargeTaken : r.phase === 'slam' ? HAMMER.slamTaken : 1),
    next: (r, o) => {
      if (o.lost || r.phase === 'heal') { r.phase = 'charge'; r.turn = 1; }
      else if (r.phase === 'slam') r.phase = 'heal';
      else if (r.turn >= chargesFor(!!o.last)) r.phase = 'slam';
      else r.turn++;
    },
    now: (r, last) => {
      const n = slamIn(r, last);
      if (n === undefined) return { name: 'Repairing', desc: `Heals ${pct(HAMMER.heal)} of its max HP this turn.` };
      if (n === 0) return { name: 'Slam this turn', desc: `Moves last and KOs you. Takes ${pct(HAMMER.slamTaken)} damage.` };
      return { name: `Charging ${r.turn}/${Math.max(r.turn, chargesFor(last))}`, desc: `Takes ${pct(HAMMER.chargeTaken)} damage. Slams ${n === 1 ? 'next turn' : `in ${n} turns`}.` };
    },
  },
  knockOff: {
    id: 'knockOff', name: 'Knock Off the Hammer', type: 'speed', par: 11, rage: ['def', 'spd'],
    banner: `Hammer up: the tank takes ${pct(1 - KNOCK.tankTaken)} less`,
    last: `Last shield! Next rebuild: ${turns(KNOCK.lastDown)}`,
    desc: last => `The hammer hits both heroes. It starts at ATK +${KNOCK.atk} and gains +${KNOCK.atkUp} every turn. While it is up, the tank takes ${pct(1 - KNOCK.tankTaken)} less damage. Knock it off, and Eggman needs ${turns(downFor(last))} to rebuild it.`,
    first: 'up',
    move: r => (r.phase === 'up' ? 'hammerCrank' : r.fresh ? 'tankShock' : 'tankBump'),
    taken: r => (r.phase === 'up' ? KNOCK.tankTaken : 1),
    // (verdoofd: Eggman bouwt die beurt niet verder)
    next: (r, o) => {
      if (r.phase !== 'down') return;
      if (r.fresh) r.fresh = false;
      else if (!o.lost) r.turn = Math.max(0, r.turn - 1);
    },
    now: r => (r.phase === 'up'
      ? { name: 'Behind the hammer', desc: `Takes ${pct(1 - KNOCK.tankTaken)} less damage while the hammer is up.` }
      : { name: 'Wide open', desc: `Takes full damage. The hammer is back in ${turns(Math.max(1, r.turn))}.` }),
  },
  momentum: {
    id: 'momentum', name: 'Momentum', type: 'speed', par: 9, rage: ['spd'], hp: ROLL.hp,
    banner: 'SPD +1 every turn. A debuff slows it',
    last: 'Last shield! It rolls before you now',
    desc: last => `Gains SPD +${ROLL.up} every turn. Its roll deals +${pct(ROLL.per)} damage for every SPD raise over your fighter, or ${pct(1 - ROLL.slowed)} less if you lower one of its stats that turn. It rolls ${last ? 'before you, but after priority moves' : 'after your move'}.`,
    first: 'roll',
    move: (_, last) => (last ? 'eggRush' : 'eggRoll'),
    taken: () => 1,
    deals: (r, ahead) => (r.slow ? ROLL.slowed : 1 + ROLL.per * Math.max(0, ahead)),
    gainSpd: ROLL.up,
    next: r => { r.slow = false; r.turn++; },
    now: (r, last, ahead) => {
      const when = last ? 'Moves before you.' : 'Moves after you.';
      if (r.slow) return { name: `Roll -${pct(1 - ROLL.slowed)}`, desc: `Slowed down this turn. ${when}` };
      return ahead > 0 ? { name: `Roll +${pct(ROLL.per * ahead)}`, desc: `SPD +${ahead} over your fighter. ${when}` } : { name: 'Roll', desc: when };
    },
  },
  feedback: {
    id: 'feedback', name: 'Feedback', type: 'fly', par: 12, rage: ['atk', 'def'], hp: FEEDBACK.hp,
    banner: `Spend ${FEEDBACK.discs} Boost and it strikes back`,
    last: `Last shield! ${FEEDBACK.lastDiscs} Boost is enough now`,
    desc: last => `Every Boost you spend lights one of its discs. At ${discsFor(last)} lit discs it strikes back right away for ${pct(FEEDBACK.hit)} of your fighter's max HP, and the discs go dark. A stun or a Wrong Note turns them dark too.`,
    first: 'listen',
    move: () => 'discThrow',
    taken: () => 1,
    next: (r, o) => { if (o.lost) r.lit = 0; },
    now: (r, last) => ({
      name: `Discs ${r.lit}/${discsFor(last)}`,
      desc: strikeNext(r, last) ? `Your next Boost move sets off a strike for ${pct(FEEDBACK.hit)} of your max HP.` : `Strikes back when you spend ${discsFor(last) - r.lit}${r.lit ? ' more' : ''} Boost.`,
    }),
  },
  rollDice: {
    id: 'rollDice', name: 'Roll the Dice', type: 'power', par: 14, rage: ['atk', 'def'], hp: DICE.hp, always: true,
    banner: 'Rolls to a new side every turn',
    last: 'Last shield! The next side is a bomb',
    desc: last => `Rolls to a new side every turn. Shield: takes ${pct(DICE.shieldTaken)} damage. Eggman: takes ${pct(DICE.openTaken)} damage. Spikes: each hit costs you ${pct(DICE.spikes)} of your max HP, but never KOs.${last ? ` Bomb: explodes in ${turns(DICE.fuse)} for ${pct(DICE.blast)} of your max HP.` : ''} If it loses a turn, it stays on its side.`,
    first: 'shut',
    // (de raket komt uit de doos zelf: als die dicht is, en als de bom al van zijn veer af is)
    move: r => (r.bomb === 0 ? 'cubeBlast' : r.phase === 'bomb' && r.bomb === undefined ? 'cubeBomb' : r.phase === 'open' ? 'cubePlane' : r.phase === 'spikes' ? 'cubeSpikes' : 'cubeRocket'),
    taken: r => (r.phase === 'shield' ? DICE.shieldTaken : r.phase === 'open' ? DICE.openTaken : 1),
    next: (r, o) => {
      if (o.lost) r.missed = (r.missed ?? 0) + 1;
      // (zijn bom ging net af; of hij was zijn beurt kwijt, en dan drukt er niemand op de knop: de bom is hoe dan ook weg)
      if (r.bomb === 0) r.bomb = undefined;
      else if (r.phase === 'bomb' && !o.lost) r.bomb ??= DICE.fuse;
    },
    now: r => ({
      shut: { name: 'Closed', desc: 'Rolls to its first side.' },
      shield: { name: 'Shield side', desc: `Takes ${pct(DICE.shieldTaken)} damage.` },
      spikes: { name: 'Spikes side', desc: `Each hit costs you ${pct(DICE.spikes)} of your max HP, but never KOs. Counters are safe.` },
      open: { name: 'Eggman side', desc: `The cockpit is open. Takes ${pct(DICE.openTaken)} damage.` },
      bomb: { name: 'Bomb side', desc: `Throws a bomb that explodes in ${turns(DICE.fuse)} for ${pct(DICE.blast)} of your max HP.` },
    } as Partial<Record<RulePhase, { name: string; desc: string }>>)[r.phase]!,
  },
  frostWheels: {
    id: 'frostWheels', name: 'Frost Wheels', type: 'speed', par: 12, rage: ['atk', 'spd'], hp: CHILL.hp,
    banner: 'Its hits chill you and can freeze you',
    lastTitle: 'BLIZZARD!', last: 'Last shield! ACC drops every turn now',
    desc: last => (last
      ? `Blizzard: your team's ACC drops by ${CHILL.acc} every turn. Every hit takes ${CHILL.hit} off your Frostbite count, with a ${pct(CHILL.ice)} chance to trap your fighter in ice for ${turns(CHILL.iceTurns)}.`
      : `Every hit takes ${CHILL.hit} off your Frostbite count, with a ${pct(CHILL.ice)} chance to trap your fighter in ice for ${turns(CHILL.iceTurns)}. Every shield you break gives ${CHILL.warm} back at the start of the next turn.`),
    first: 'chase',
    move: r => (r.turn % 2 ? 'chaserRush' : 'chaserBall'),
    taken: () => 1,
    next: (r, o) => { if (!o.lost) r.turn++; },
    now: (r, _, __, cold) => {
      const name = r.rest ? `No ice block for ${turns(r.rest)}` : `Ice block: ${pct(CHILL.ice)} per hit`;
      if (cold === undefined) return { name, desc: "Your fighter doesn't get cold." };
      const n = freezeIn(cold, CHILL.hit);
      return { name, desc: n > 1 ? `Frostbite KOs your fighter in ${turns(n)} if every hit lands.` : cold > 1 ? 'Frostbite KOs your fighter this turn if its hit lands.' : 'Frostbite KOs your fighter at the end of this turn.' };
    },
  },
  bombingRun: {
    id: 'bombingRun', name: 'Bombing Run', type: 'fly', par: 16, rage: ['atk', 'def'], hp: BOMBING.hp,
    banner: 'Bombs your whole team. FLY stops it',
    last: 'Last shield! Climbs every other turn',
    desc: last => `${last ? 'Every other turn it attacks and climbs' : 'Every third turn it climbs'} {b}out of reach{/}. The turn after, it {b}bombs your whole team{/}, the bench too. Only {o}Fly{/} moves, ultimates and team moves reach it up there. One hit {g}knocks it down{/}: no bombs.`,
    first: 'low',
    move: (r, last) => (r.phase === 'climb' ? (last ? 'aeroRise' : 'aeroClimb') : r.phase === 'high' || r.phase === 'crash' ? 'aeroBombs' : 'aeroTail'),
    taken: () => 1,
    next: (r, o) => {
      // (op de grond een beurt kwijt: hij wacht, dus hij stijgt ook niet op)
      if (o.lost && (r.phase === 'low' || r.phase === 'climb')) return;
      if (r.phase === 'climb') { r.phase = 'high'; return; }
      // (na een val begint hij opnieuw te tellen; was hij zijn beurt daarboven kwijt, dan komt hij zonder bommen naar beneden)
      if (r.phase !== 'low') r.turn = r.phase === 'crash' ? 0 : 1;
      r.turn++;
      r.phase = r.turn >= everyFor(!!o.last) ? 'climb' : 'low';
    },
    now: (r, last) => {
      if (r.phase === 'high') return { name: 'Out of reach', desc: '{b}Bombs your whole team{/} this turn, unless you {g}knock it down{/}.' };
      if (r.phase === 'crash') return { name: 'Knocked down', desc: 'Loses this turn. Any move can hit it now.' };
      const n = climbIn(r, last) ?? 1;
      return n > 0 ? { name: `Climbs ${n === 1 ? 'next turn' : `in ${turns(n)}`}`, desc: 'Any move can hit it now.' } : { name: 'Climbs this turn', desc: last ? 'Attacks after you and then climbs.' : "Moves after you and doesn't attack. Any move can still hit it." };
    },
  },
  returnFire: {
    id: 'returnFire', name: 'Return Fire', type: 'power', par: 12, rage: ['atk', 'def'], hp: RETURN.hp,
    banner: 'Harder hits load a bigger bomb',
    last: 'Last shield! Bombs are a size bigger',
    // (bij het laatste schild andere grenzen in plaats van een zin erbij: samen met `now` past er 11 regels in het INFO-paneel)
    desc: last => `The harder you hit it in a turn, the bigger its next bomb. ${last ? `Always {b}big{/} now, ${pct(RETURN.times)} damage. Half a shield: {b}huge{/}` : `Half a shield: {b}big{/}, ${pct(RETURN.times)} damage. Over a shield: {b}huge{/}`}, hits your whole team, the bench too. If it loses a turn, the bomb {g}explodes in its cannon{/}.`,
    first: 'small',
    move: r => (r.phase === 'huge' ? 'tankHuge' : r.phase === 'big' ? 'tankBig' : 'tankSmall'),
    taken: () => 1,
    // (afgevuurd, of in zijn eigen kanon ontploft: leeg, tot `reload` aan het begin van de volgende beurt)
    next: r => { r.phase = 'spent'; },
    now: r => ({
      small: { name: 'Small bomb', desc: 'Normal damage. Fires after your move.' },
      big: { name: 'Big bomb', desc: `{b}${pct(RETURN.times)} damage{/}. Fires after your move.` },
      huge: { name: 'Huge bomb', desc: `{b}${pct(RETURN.times)} damage to your whole team{/} after your move.` },
    } as Partial<Record<RulePhase, { name: string; desc: string }>>)[r.phase] ?? { name: 'Empty cannon', desc: 'Loads a new bomb next turn.' },
  },
  bigHand: {
    id: 'bigHand', name: 'The Big Hand', type: 'fly', par: 12, rage: ['atk', 'def'], hp: HAND.hp, shields: HAND.segments,
    banner: `Grabs a teammate. ${HAND.shields} shields free them`,
    last: 'Last shield! Grabs all, then explodes',
    desc: last => (last
      ? `It holds your whole bench and {b}explodes{/} the turn after, for {b}${pct(HAND.blast)}{/} of your fighter's max HP. Beat it first, or {g}survive the blast{/}, and you {g}win{/}.`
      : `Grabs a teammate on your bench. Break {n}${HAND.shields}{/} shields in the next ${turns(HAND.turns)} and it {g}lets go{/}. If not, they are {b}KO'd{/}. A gust of wind opens the hand too. Then it grabs again.`),
    first: 'reach',
    move: (r, last) => (r.armed ? 'saucerBlast' : last ? 'saucerSweep' : r.phase === 'hold' ? ((r.left ?? 0) > 1 ? 'saucerBeam' : 'saucerCrush') : r.phase === 'limp' ? 'saucerBeam' : r.prey ? 'saucerGrab' : 'saucerPunch'),
    taken: () => 1,
    next: (r, o) => {
      // (verdoofd telt hij niet af; en ging de hand deze beurt open, dan grijpt hij pas de volgende weer, zie handRound)
      if (o.lost) return;
      if (r.armed) r.phase = 'doom';
      else if (r.phase === 'reach') { if (r.holds) { r.phase = 'hold'; r.left = HAND.turns; } }
      else if (r.phase === 'hold') { r.left = (r.left ?? 1) - 1; if (r.left <= 0) r.phase = 'reach'; }
    },
    now: (r, last) => {
      if (r.armed) return { name: 'Explodes this turn', desc: `After your move, for {b}${pct(HAND.blast)}{/} of your max HP. Survive and you {g}win{/}.` };
      if (last) return { name: r.prey ? 'Grabs your whole bench' : 'Self-destruct', desc: `${r.prey ? 'Moves after you. It' : 'It moves after you, and'} {b}explodes{/} next turn.` };
      if (r.phase === 'hold') return { name: `Shields ${r.got ?? 0}/${HAND.shields}`, desc: (r.left ?? 0) > 1 ? `${turns(r.left!)} left to free your teammate.` : 'Your teammate is {b}KO\'d{/} this turn, unless it lets go.' };
      if (r.phase === 'limp') return { name: 'Open hand', desc: 'Grabs again next turn.' };
      return r.prey ? { name: 'Grabs this turn', desc: 'Takes a random teammate on your bench after your move.' } : { name: 'Punches this turn', desc: 'Nobody is left to grab.' };
    },
    // (verdoofd telt hij niet af)
    stunned: (r, last) => (r.phase === 'hold' && r.holds && !last ? { name: `Shields ${r.got ?? 0}/${HAND.shields}`, desc: `Loses this turn. Still ${turns(r.left ?? 0)} left to free your teammate.` } : undefined),
  },
  // ---- de eindbaas: drie regels na elkaar (de par geldt voor alle drie samen)
  itLearns: {
    id: 'itLearns', name: 'It Learns', type: 'power', par: PAR.final, rage: ['atk', 'def', 'spd'], always: true,
    banner: 'Each phase it counters your best hero',
    desc: () => `Every ${LEARN.shields} shields a new phase starts. It then turns into the type that beats the hero who dealt the most damage in the last phase. {p}Chaos{/} heroes don't count.`,
    first: 'study',
    taken: () => 1,
    next: () => {},
    now: r => {
      if (r.turn >= LEARN.phases) return { name: 'Last phase', desc: 'It keeps this type now.' };
      const s = studying(r), n = r.left ?? LEARN.shields, when = n === 1 ? 'the next shield' : `${n} more shields`;
      return s ? { name: `Studies ${s.name}`, desc: `Turns ${typed(s.into!)} after ${when}, the type that beats ${s.name}.` } : { name: 'Studies your team', desc: `Turns into a new type after ${when}.` };
    },
  },
  twoFists: {
    id: 'twoFists', name: 'Two Fists', type: 'power', par: PAR.final, rage: [], always: true,
    banner: `The fist behind you hits ${pct(FISTS.behind - 1)} harder`,
    desc: () => `The fist {b}behind you{/} deals ${pct(FISTS.behind - 1)} more damage. Turning around is {g}free{/}. When one fist breaks, the other deals ${pct(FISTS.alone - 1)} more damage, and every hit {b}resets{/} one of your raised stats.`,
    first: 'front',
    move: r => (r.fist === 'jam' ? 'fistJam' : 'fistSmash'),
    taken: () => 1,
    deals: r => (r.phase === 'behind' ? FISTS.behind : r.phase === 'alone' ? FISTS.alone : 1),
    next: () => {},
    now: r => {
      // (kort: het INFO-paneel laat beide vuisten onder elkaar zien, met de hele regel ernaast)
      const jam = r.fist === 'jam', own = jam ? 'Every hit lowers a stat.' : 'Hits hard.';
      return r.phase === 'alone' ? { name: `Last fist +${pct(FISTS.alone - 1)}`, desc: `Every hit ${jam ? 'lowers a stat and {b}resets{/} a raised one.' : '{b}resets{/} one of your raised stats.'}` }
        : { name: r.phase === 'behind' ? `Behind you +${pct(FISTS.behind - 1)}` : 'In front of you', desc: own };
    },
  },
  lastStand: {
    id: 'lastStand', name: 'Last Stand', type: 'speed', par: PAR.final, rage: [], always: true,
    banner: `Beat Eggman in ${turns(FISTS.turns)}, or you lose`,
    desc: () => `Beat Dr. Eggman in ${turns(FISTS.turns)}, or the robot {b}explodes{/} and you lose the run. He has no shields: one big hit can take all of his HP.`,
    first: 'count',
    move: () => 'hyperMines',
    taken: () => 1,
    next: () => {},
    now: r => ({ name: `${turns(r.left ?? FISTS.turns)} left`, desc: (r.left ?? FISTS.turns) > 1 ? 'Switching also costs a turn.' : 'The robot {b}explodes{/} at the end of this turn!' }),
  },
};

/** De regel van Eggman's machine in deze zone (undefined = die heeft er nog geen). */
const RULE_OF_ZONE: Record<string, BossRuleId> = { route99: 'hammerDown', leafforest: 'knockOff', sunset: 'momentum', musicplant: 'feedback', toy: 'rollDice', twinkle: 'frostWheels', iceparadise: 'bombingRun', hotcrater: 'returnFire', skycanyon: 'bigHand' };
export const ruleFor = (zoneId: string): BossRuleDef | undefined => BOSS_RULES[RULE_OF_ZONE[zoneId]];
export const startRule = (id: BossRuleId): BossRule => ({ id, phase: BOSS_RULES[id].first, turn: id === 'bombingRun' ? 1 + BOMBING.every - BOMBING.start : 1, lit: 0, pose: 0 });

type Ruled = { rule?: BossRule; stun: number };
type Racer = Ruled & { stage: (k: 'spd') => number };
/** De move van deze beurt (zie MOVES). `last` = hij zit op zijn laatste schild. (Super Egg Robo Z kiest zelf: zie `ownMoves`) */
export const ruleMove = (r: BossRule, last = false) => BOSS_RULES[r.id].move!(r, last);
/** Bepaalt zijn regel niet welke move hij doet? */
export const ownMoves = (r: BossRule) => !BOSS_RULES[r.id].move;
/** Zoveel keer de schade neemt hij nu (1 = geen regel, of gewoon). */
export const ruleTaken = (f: Ruled) => (f.rule ? BOSS_RULES[f.rule.id].taken(f.rule, f.stun > 0) : 1);
/** Zoveel SPD-verhogingen ligt hij voor op deze fighter. */
export const spdAhead = (f: Racer, t: Racer) => f.stage('spd') - t.stage('spd');
/** Zoveel keer de schade doet zijn klap op deze fighter (1 = geen regel, of gewoon). */
export const ruleDeals = (f: Racer, t: Racer) => (f.rule ? BOSS_RULES[f.rule.id].deals?.(f.rule, spdAhead(f, t)) ?? 1 : 1);
/** Er ging een stat van hem omlaag (of zijn verhogingen zijn weg). */
export function ruleDebuff(f: { rule?: BossRule }) { if (f.rule?.id === 'momentum') f.rule.slow = true; }
/** Einde van de ronde: een verlaging telt alleen voor de rol van die beurt (bij zijn laatste schild rolde hij al vóór jouw move). */
export function ruleRoundEnd(f?: { rule?: BossRule }) { if (f?.rule) f.rule.slow = false; }
/** Na zijn beurt: door naar de volgende stap. */
export const ruleNext = (r: BossRule, o: { lost?: boolean; last?: boolean } = {}) => BOSS_RULES[r.id].next(r, o);
/** Wat hij deze beurt doet, voor het INFO-paneel (niets zolang hij verdoofd is: dat staat er al; behalve als het dan nog steeds geldt). */
export function ruleNow(f: Ruled, last: boolean, ahead = 0, cold?: number) {
  if (!f.rule) return undefined;
  const def = BOSS_RULES[f.rule.id];
  return f.stun <= 0 || def.always ? def.now(f.rule, last, ahead, cold) : def.stunned?.(f.rule, last);
}

// ------------------------------------------------------------------ Hammer Down
/** Hoeveel beurten hij oplaadt voor de klap. `last` = hij zit op zijn laatste schild. */
export function chargesFor(last: boolean) { return last ? HAMMER.lastCharges : HAMMER.charges; }
const slamIn = (r: BossRule, last: boolean) => (r.phase === 'slam' ? 0 : r.phase === 'charge' ? Math.max(1, chargesFor(last) - r.turn + 1) : undefined);
/** Zoveel beurten duurt het nog tot de klap (0 = deze beurt). undefined = hij laadt nu niet op. */
export const turnsToSlam = (f: Ruled, last: boolean) => (f.rule?.id === 'hammerDown' && f.stun <= 0 ? slamIn(f.rule, last) : undefined);
/** Hoe hoog de hamer hoort te hangen: elke oplaadbeurt een stap hoger; verdoofd of na de klap ligt hij op de voet. */
export function rulePose(f: Ruled, last: boolean): number {
  const n = turnsToSlam(f, last);
  return n === undefined ? 0 : 3 - Math.min(2, n);
}

// ------------------------------------------------------------------ Knock Off the Hammer
/** Hoeveel beurten Eggman over een nieuwe hamer doet. */
export function downFor(last: boolean) { return last ? KNOCK.lastDown : KNOCK.down; }
/** De hamer is eraf geslagen: de tank staat open. */
export function hammerOff(r: BossRule, last: boolean) { r.phase = 'down'; r.turn = downFor(last); r.fresh = true; }
/** Is Eggman klaar met een nieuwe hamer? (na zijn beurt; daarna `hammerBack`) */
export const hammerDue = (r?: BossRule) => r?.id === 'knockOff' && r.phase === 'down' && !r.fresh && r.turn <= 0;
export function hammerBack(r: BossRule) { r.phase = 'up'; r.turn = 1; r.fresh = false; }

// ------------------------------------------------------------------ Feedback
/** Zoveel brandende schijven zijn genoeg voor de klap. `last` = hij zit op zijn laatste schild. */
export function discsFor(last: boolean) { return last ? FEEDBACK.lastDiscs : FEEDBACK.discs; }
/** Zet een move van `boost` punten zijn klap in gang? (doet zelfs 1 punt dat al, dan staat er een "!" bij hem) */
export function strikeNext(r: BossRule | undefined, last: boolean, boost = 1) { return r?.id === 'feedback' && r.lit + boost >= discsFor(last); }
/** Zoveel schijven zet een move van `boost` punten aan: nooit verder dan de schijf die de klap in gang zet, en altijd minstens een. */
export function discsLit(r: BossRule, last: boolean, boost: number) { return Math.max(1, Math.min(boost, discsFor(last) - r.lit)); }
/**
 * Een move die `boost` punten kostte zet zijn schijven aan. true = nu branden er genoeg, dus hij slaat meteen terug (zet ze daarna uit met
 * `discsOff`). `last` = zat hij vóór die move al op zijn laatste schild? Zo klopt altijd wat er in het Fight-menu stond.
 */
export function lightDiscs(r: BossRule, last: boolean, boost: number) {
  const strike = strikeNext(r, last, boost);
  r.lit = Math.min(FEEDBACK.discs, r.lit + discsLit(r, last, boost));
  return strike;
}
export function discsOff(r: BossRule) { r.lit = 0; }

// ------------------------------------------------------------------ Roll the Dice
/** De kanten van zijn dobbelsteen. `last` = hij zit op zijn laatste schild. */
export const sidesFor = (last: boolean): DiceSide[] => (last ? ['shield', 'spikes', 'open', 'bomb'] : ['shield', 'spikes', 'open']);
/**
 * Begin van een ronde, vóór je kiest: de lont van zijn bom brandt een beurt op, en hij rolt naar een andere kant. false = hij blijft liggen:
 * precies één keer voor elke beurt die hij verliest. `out` = zoveel van zijn volgende beurten is hij nu al kwijt (verdoofd, de tijd staat stil).
 */
export function rollDice(r: BossRule, last: boolean, out: number, rng: () => number): boolean {
  if (r.bomb) r.bomb--;
  if (r.phase !== 'shut' && (r.missed ?? 0) + out > (r.stayed ?? 0)) { r.stayed = (r.stayed ?? 0) + 1; return false; }
  r.missed = r.stayed = 0;
  // het laatste schild is stuk: een nieuwe zak, en Bomb komt meteen boven (anders is het gevecht meestal al voorbij voor hij aan de beurt is)
  const first = last && !r.wild;
  if (first) { r.wild = true; r.bag = sidesFor(true); }
  // nooit de kant die er al ligt, en geen tweede bom zolang de eerste nog niet af is
  const fits = () => (r.bag ?? []).filter(s => s !== r.phase && !(s === 'bomb' && r.bomb !== undefined));
  if (!fits().length) r.bag = sidesFor(!!r.wild);
  const open = fits(), side = first ? 'bomb' : open[Math.min(open.length - 1, Math.floor(rng() * open.length))];
  r.bag = r.bag!.filter(s => s !== side);
  r.phase = side;
  return true;
}
/** Hoe hij erbij staat, voor zijn plaatjes: de kant die boven ligt, of de bom-kant met een lege veer ('tossed') zodra de bom gegooid is. */
export const cubeLook = (r: BossRule) => (r.phase === 'bomb' && r.bomb !== undefined ? 'tossed' : r.phase);
/** Kost een klap op hem nu HP? (alleen op zijn stekels) */
export const onSpikes = (f: { rule?: BossRule }) => f.rule?.id === 'rollDice' && f.rule.phase === 'spikes';

// ------------------------------------------------------------------ Frost Wheels
/** Zoveel haalt een rake klap van deze vijand van je Frostbite-teller af (0 = hij heeft deze regel niet). */
export const chillOf = (r?: BossRule) => (r?.id === 'frostWheels' ? CHILL.hit : 0);
/** Over hoeveel beurten bevriest een fighter met deze teller, als elke klap raak is? (1 = aan het eind van deze beurt) `chill` = zoveel haalt een klap eraf. */
export function freezeIn(cold: number, chill: number) { return Math.max(1, Math.ceil(cold / (1 + chill))); }
/** De kans dat een rake klap van deze vijand je fighter nu in een blok ijs zet. */
export const iceChance = (r?: BossRule) => (r?.id === 'frostWheels' && !r.rest ? CHILL.ice : 0);
/** Het lukte: de volgende beurten kan hij het niet nog een keer (de beurt zelf telt niet mee, `frostRound` haalt er aan het begin van elke beurt 1 af). */
export function iceHit(r: BossRule) { r.rest = CHILL.iceRest + 1; }
/** Er braken `broken` schilden van hem. `last` = nu net zijn laatste: dan begint de Blizzard. */
export function snowShields(r: BossRule, broken: number, last: boolean) {
  r.warm = (r.warm ?? 0) + broken * CHILL.warm;
  if (last) r.blizzard ??= 0;
}
/** Begin van een beurt, vóór je kiest. `warm` = zoveel Frostbite krijgt je fighter terug, `acc` = zoveel ACC is je hele team nu kwijt aan de Blizzard. */
export function frostRound(r: BossRule): { warm: number; acc: number } {
  const warm = r.warm ?? 0;
  r.warm = 0;
  if (r.rest) r.rest--;
  // (verder dan 6 stappen gaat een stat niet omlaag)
  if (r.blizzard !== undefined) r.blizzard = Math.min(CHILL.accMax, r.blizzard + CHILL.acc);
  return { warm, acc: r.blizzard ?? 0 };
}

// ------------------------------------------------------------------ Bombing Run
/** Elke zoveelste beurt stijgt hij op. `last` = hij zit op zijn laatste schild. */
export function everyFor(last: boolean) { return last ? BOMBING.lastEvery : BOMBING.every; }
/** Hangt hij boven, buiten bereik? (dan komen alleen moves bij hem die `reachesSky` haalt) */
export const isHigh = (f?: { rule?: BossRule }) => f?.rule?.id === 'bombingRun' && f.rule.phase === 'high';
/** Over hoeveel beurten stijgt hij op? (0 = deze beurt; undefined = hij hangt al boven, of het is zijn regel niet) */
export function climbIn(r: BossRule | undefined, last: boolean) {
  if (r?.id !== 'bombingRun' || r.phase === 'high' || r.phase === 'crash') return undefined;
  return r.phase === 'climb' ? 0 : Math.max(1, everyFor(last) - r.turn);
}
/** Een klap haalt hem naar beneden: geen bommen, en hij begint opnieuw te tellen. */
export function knockDown(r: BossRule) { r.phase = 'crash'; }
/** Hij laat zijn bommen vallen en is meteen weer beneden (een counter op zijn bommen raakt hem dus gewoon). Deze beurt telt als de eerste van de volgende keer. */
export function bombsAway(r: BossRule) { r.phase = 'low'; r.turn = 1; }

// ------------------------------------------------------------------ Return Fire
const SIZES: BombSize[] = ['small', 'big', 'huge'];
/** Hoe groot wordt zijn volgende bom als hij in een beurt `hurt` HP kwijt is? `shield` = de HP van één schild, `last` = hij zit op zijn laatste schild. */
export function bombSize(hurt: number, shield: number, last: boolean): BombSize {
  // (een schild is niet altijd een heel aantal HP: een klap die er precies één breekt is nooit meer dan één schild)
  const n = hurt > Math.ceil(shield * RETURN.huge) ? 2 : hurt >= shield * RETURN.big ? 1 : 0;
  return SIZES[Math.min(2, n + (last ? 1 : 0))];
}
/** De bom die nu in zijn kanon zit (undefined = het is zijn regel niet, of hij heeft al gevuurd). */
export const loadedBomb = (r?: BossRule): BombSize | undefined => (r?.id === 'returnFire' && r.phase !== 'spent' ? r.phase as BombSize : undefined);
/** Hij raakte `hurt` HP kwijt aan jouw team: dat gaat in zijn volgende bom. */
export function loadCannon(r: BossRule | undefined, hurt: number) { if (r?.id === 'returnFire' && hurt > 0) r.load = (r.load ?? 0) + hurt; }
/** Begin van een beurt, vóór je kiest: er zit een nieuwe bom in het kanon, zo groot als je hem vorige beurt raakte. */
export function reload(r: BossRule, shield: number, last: boolean) { r.phase = bombSize(r.load ?? 0, shield, last); r.load = 0; r.blown = false; }
/** De bom gaat in zijn eigen kanon af: zoveel HP kost hem dat. */
export function backfire(r: BossRule, shield: number) { return Math.max(1, Math.round(shield * RETURN.backfire[loadedBomb(r) ?? 'small'])); }

// ------------------------------------------------------------------ The Big Hand
/** Een held die gepakt kan worden (Fighter.held). */
type Gripped = { held: boolean };
/** Zit er iemand in zijn vuist? */
export const holding = (r?: BossRule) => r?.id === 'bigHand' && !!r.holds;
/** Over zoveel beurten knijpt hij dicht (1 = deze beurt; undefined = hij heeft niemand vast, of hij is al aan zijn zelfvernietiging toe). `last` = hij zit op zijn laatste schild. */
export const crushIn = (r: BossRule | undefined, last: boolean) => (holding(r) && r!.phase === 'hold' && !last && !r!.armed ? r!.left : undefined);
/** De hand pakt deze helden. `arm` = zijn laatste schild: hij pakt iedereen, en de zelfvernietiging gaat aan. */
export function handGrab(r: BossRule, who: Gripped[], arm = false) {
  for (const f of who) f.held = true;
  r.holds = (r.holds ?? 0) + who.length;
  if (arm) r.armed = true; else r.got = 0;
}
/** Er braken `broken` schilden van hem. true = genoeg: de hand laat los (roep dan `handOpens` aan). Loopt de zelfvernietiging al, dan helpt dat niet meer. */
export function handShields(r: BossRule | undefined, broken: number) {
  if (!broken || !holding(r) || r!.armed) return false;
  r!.got = Math.min(HAND.shields, (r!.got ?? 0) + broken);
  return r!.got >= HAND.shields;
}
/** Begin van een beurt, vóór je kiest: een open hand kan weer grijpen. `prey` = zoveel helden op de bank kan hij nu pakken. */
export function handRound(r: BossRule, prey: number) {
  if (r.phase === 'limp') r.phase = 'reach';
  r.prey = prey;
}
/** De hand gaat open en iedereen is vrij (de zelfvernietiging loopt gewoon door). Is hij deze beurt nog niet geweest, dan schiet hij alleen. */
export function handOpens(r: BossRule, team: Gripped[]) {
  for (const f of team) f.held = false;
  r.holds = r.got = 0;
  if (!r.armed) r.phase = 'limp';
}
/** Hij kneep dicht: de vuist is leeg (wie erin zat gaat KO, dat doet de battle). */
export function handCrush(r: BossRule, team: Gripped[]) {
  for (const f of team) f.held = false;
  r.holds = r.got = 0;
}

// ------------------------------------------------------------------ It Learns
/** Een held deed `dmg` schade: dat onthoudt hij tot de volgende fase. */
export function studyHit(r: BossRule, who: Omit<Studied, 'dmg'>, dmg: number) {
  const list = r.seen ??= [], s = list.find(x => x.id === who.id);
  if (s) s.dmg += dmg; else list.push({ ...who, dmg });
}
/** Van wie leert hij nu? Wie in deze fase de meeste schade deed (CHAOS telt niet; undefined = nog niemand). */
export const studying = (r: BossRule): Studied | undefined => (r.seen ?? []).filter(s => s.into && s.dmg > 0).reduce<Studied | undefined>((top, s) => (!top || s.dmg > top.dmg ? s : top), undefined);
/** Een nieuwe fase: hij begint opnieuw met kijken. Geeft terug van wie hij net leerde. */
export function learned(r: BossRule, phase: number) {
  const s = studying(r);
  r.turn = phase;
  r.seen = [];
  return s;
}

// ------------------------------------------------------------------ Two Fists en Last Stand
type Fisted = { rule?: BossRule };
/** Je fighter kijkt naar deze vuist, dus de andere is achter hem. Staat er nog maar een, dan is er geen achterkant meer. */
export function faceFist(front: Fisted, other?: Fisted) {
  front.rule!.phase = other ? 'front' : 'alone';
  if (other) other.rule!.phase = 'behind';
}
/** Is dit een vuist van de Hyper Eggrobo, en welke? */
export const fistOf = (f?: Fisted) => (f?.rule?.id === 'twoFists' ? f.rule.fist : undefined);
/** Zet een rake klap van deze vuist een verhoogde stat van je terug? (alleen de laatste die over is) */
export const resetsRaise = (r?: BossRule) => r?.id === 'twoFists' && r.phase === 'alone';
/** Het einde van een ronde met Eggman in zijn open cockpit. true = de tijd is om, de robot ontploft. */
export function standRound(r: BossRule) {
  r.left = Math.max(0, (r.left ?? FISTS.turns) - 1);
  return r.left === 0;
}
