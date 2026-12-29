import Phaser from 'phaser';
import { markTutorialOffered } from '../data/save';
import { audio } from '../audio';
import { EMERALD_EXP_BONUS, EXP_SHARE, EXTRA_HEROES, FIGHTERS, HEROES, MAX_BOOST, MAX_PARTY, MAX_STAGE, type PassiveDef, START_BOOST, TYPE_STRONG, TYPE_WEAK, ULTIMATE_LEVEL } from '../data/fighters';
import { TEAM_GAUGE_MAX } from '../data/duo';
import { PAR } from '../data/ranks';
import { EFFECTS, MAIN_BOSS_BOOST, ZONES, ZONE_HELP } from '../data/zones';
import { WILD } from '../data/routes';
import { BAG_SIZE, ITEMS, ITEMS_PER_FIGHT } from '../data/items';
import { TIER_COLOR, TIER_NAME, TIERS } from '../data/rewards';
import { KIT, TYPE_WORD, bold, bottomBar, slab, slant, text, titleBanner, centerIn } from './uiKit';
import { richText } from './richText';
import { BACK, keyBar, liveText } from './keyBar';
import { PADS, PAD_NAMES, by, controls } from '../controls';

const W = 480;
const H = 270;
const FONT = '"Press Start 2P", monospace';
/** tekens per regel in het rechtervak */
const COLS = 34;

/** Icoontje voor een regel: een plaatje (uit de ui-atlas of los) of een gekleurd blokje. */
interface Icon { row: number; key?: string; frame?: string; color?: number; scale?: number }
/** Een pagina: titel, regels tekst (regels met icoon beginnen met 4 spaties) en icoontjes. */
export interface Page { title: string; lines: string[]; icons?: Icon[] }
export interface Category { name: string; pages: Page[] }

/** Knipt een zin op in regels van max `n` tekens (op woorden; de kleurcodes, zoals {a}Speed{/}, tellen niet mee). */
function wrap(text: string, n = COLS): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if ((line + ' ' + w).trim().replace(/\{[a-z/]\}/g, '').length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/** Badniks: per soort het plaatje, de naam en wat hem anders maakt (2 regels). */
function badnikPage(title: string, rows: Array<[string, string]>, extra: string[] = []): Page {
  const lines: string[] = [];
  const icons: Icon[] = [];
  for (const [id, what] of rows) {
    icons.push({ row: lines.length, key: 'badniks', frame: `${FIGHTERS[id].animPrefix}_idle_0` });
    lines.push(`    ${FIGHTERS[id].name.toUpperCase()}`, `    ${what}`);
  }
  return { title, lines: [...lines, ...extra], icons };
}

/** Passives met het hoofdje van het character voor de naam. */
function passivePage(title: string, ids: string[], extra: string[] = []): Page {
  const lines: string[] = [];
  const icons: Icon[] = [];
  for (const id of ids) {
    const pa = FIGHTERS[id].passive as PassiveDef | undefined;
    if (!pa) continue;
    icons.push({ row: lines.length, key: 'ui', frame: `head_${id}` });
    lines.push(`    ${pa.name.toUpperCase()}`, ...wrap(pa.desc));
  }
  return { title, lines: [...lines, ...extra], icons };
}

/**
 * Alle uitleg, per onderwerp. Getallen komen uit de data-bestanden, zodat het na een
 * balance-change altijd klopt. Regels zijn max 34 tekens.
 */
export function categories(): Category[] {
  const pct = (m: number) => `x${m}`;
  const effectZones = (name: string) => ZONES.filter(z => z.effect?.name === name).map(z => z.name).join(', ');
  const heartFor: Record<string, string> = { healthRing: 'heart_25', superRing: 'heart_50', hyperRing: 'heart_75', chiliDog: 'heart_100' };
  const healItems = Object.values(ITEMS).filter(it => heartFor[it.id]);
  const T = TYPE_WORD;
  return [
    {
      name: 'BASICS',
      pages: [{
        title: 'THE GOAL',
        lines: [
          `Beat wave after wave with a team`,
          `of up to ${MAX_PARTY}. One run, no second`,
          'chances: when your whole team is',
          'down, the run is over.',
          '',
          '    Every 10 waves a zone ends with',
          '    a boss. Beat it for a Chaos',
          '    Emerald. Collect all seven!',
          '',
          'After every wave you pick a free',
          'reward and can shop with rings.',
          'The run saves after every wave.',
        ],
        icons: [{ row: 5, key: 'emeralds', frame: 'emerald_green_0' }],
      }],
    },
    {
      name: 'BATTLE',
      pages: [
        {
          title: 'TURNS',
          lines: [
            'Pick FIGHT and a move. The faster',
            'fighter attacks first, unless a',
            'move always goes first.',
            '',
            'Moves can miss. Crits hit for',
            '1.5x damage and ignore a type',
            'disadvantage.',
            'STUNNED fighters skip turns.',
            'A FLINCH skips the next move.',
            '',
            ...by('C: your stats   V: the enemy|B: the zone effect', `${controls.name('c')}: your stats   ${controls.name('v')}: the enemy|${controls.name('b')}: the zone effect`, 'Tap STATS, ENEMY or ZONE to|read more about the fight.').split('|'),
          ],
        },
        {
          title: 'TYPES',
          lines: [
            `    ${T.speed}   Sonic, Shadow`,
            `    ${T.fly}     Tails, Cream`,
            `    ${T.power}   Knuckles, Amy`,
            `    ${T.chaos}   Silver`,
            '',
            `${T.fly} beats ${T.power}`,
            `${T.power} beats ${T.speed}`,
            `${T.speed} beats ${T.fly}`,
            `${T.chaos} is always neutral.`,
            '',
            `Advantage: ${pct(TYPE_STRONG)} damage.`,
            `Disadvantage: ${pct(TYPE_WEAK)} damage.`,
          ],
          icons: [{ row: 0, key: 'type_speed' }, { row: 1, key: 'type_fly' }, { row: 2, key: 'type_power' }, { row: 3, key: 'type_chaos' }],
        },
        {
          title: 'STAT STAGES',
          lines: [
            'Some moves and passives change',
            'stats, like Homing Attack (SPD+1).',
            '',
            `Each stage is +25%, up to +${MAX_STAGE}`,
            '(x2.5). Going down: -1 = x0.8,',
            '-6 = x0.4, so +1 and -1 cancel.',
            '',
            'Switching out resets them, and',
            'they wear off after a zone boss.',
          ],
        },
      ],
    },
    {
      name: 'BOOST & MOVES',
      pages: [
        {
          title: 'BOOST',
          lines: [
            `The Boost meter holds ${MAX_BOOST}. You`,
            `start a run with ${START_BOOST}, and it stays`,
            'between waves.',
            '',
            'Attack is free and gives +1',
            '(Shadow: +2). Getting hit: +1.',
            'Stronger moves cost 1 to 4 Boost',
            'and never miss, unless your ACC',
            'was lowered.',
          ],
        },
        {
          title: 'ULTIMATES & INFO',
          lines: [
            `At Lv.${ULTIMATE_LEVEL} every character learns`,
            'an ultimate. It uses the whole',
            'Boost meter and always hits.',
            '',
            ...by('In the FIGHT menu, press C for|the full move info.|Press I to read a character\'s', `In the FIGHT menu, hold ${controls.name('c')}|for the full move info. Press|${controls.name('i')} to read a character\'s`, 'In the FIGHT menu, tap the box on|the right for the full move info.|Tap INFO to read a character\'s').split('|'),
            'passive, moves and ultimate.',
            '',
            'Green arrow next to a move: type',
            'advantage. Orange: disadvantage.',
          ],
        },
      ],
    },
    {
      name: 'TEAM',
      pages: [
        {
          title: 'SWITCHING',
          lines: [
            `Pick a team of up to ${MAX_PARTY}. The first`,
            'one starts the fight.',
            '',
            'Before each wave you may switch',
            'for free (Battle Style "Switch"',
            'in Settings).',
            'PARTY in battle also switches,',
            'but the enemy gets a free turn.',
            '',
            'The party list shows the HP and',
            'Boost of every teammate.',
          ],
        },
        {
          title: 'TEAM MOVES',
          lines: [
            'Every pair of characters has its',
            'own team move, with its own film',
            by('(Z or Space skips it).', `(${controls.name('z')} skips it).`, '(tap SKIP to skip it).'),
            '',
            'Each attack you do fills the team',
            `gauge. At ${TEAM_GAUGE_MAX}, pick TEAM and choose`,
            'who joins in. It takes your turn.',
            '',
            'In a duo battle every hit counts,',
            'also on you, and the team move is',
            'a free bonus.',
          ],
        },
        {
          title: 'KO & RECOVERY',
          lines: [
            'When someone goes down, send in',
            'the next. They stay down until',
            'you beat the zone boss.',
            '',
            'After every boss: the whole team',
            'is fully healed, KOs too.',
            'After waves 20, 40, 60 and 80',
            `also ${MAIN_BOSS_BOOST}+ Boost each.`,
            '',
            '    Shop after wave 30: Revives.',
          ],
          icons: [{ row: 9, key: 'ui', frame: 'head_sonic' }],
        },
        {
          title: 'EXP',
          lines: [
            'Everyone who fought in a wave',
            'gets the full EXP. So switch!',
            '',
            'Exp. Share: beat Emerl on wave 5',
            `and the bench gets ${EXP_SHARE * 100}% EXP.`,
            '',
            `    Every Chaos Emerald adds +${Math.round(EMERALD_EXP_BONUS * 100)}%`,
            '    for the bench (all 7: +35%).',
          ],
          icons: [{ row: 6, key: 'emeralds', frame: 'emerald_green_0' }],
        },
        {
          title: 'RIVALS',
          lines: [
            'You start with Sonic, Tails and',
            'Amy. On waves ending in 5 a rival',
            'shows up, Emerl on wave 5. Rivals',
            'have 2 shields and their own',
            by('trick (hover the RIVAL label).', `trick (press ${controls.name('v')} to read it).`, 'trick (tap the RIVAL label).'),
            '',
            'Beat a rival to unlock them. They',
            'can also join your team right',
            'away. Shadow is no rival: he is a',
            'rare boss. Silver: beat the game.',
          ],
        },
      ],
    },
    {
      name: 'PASSIVES',
      pages: [
        // hooguit twee per pagina, en de langste twee apart: anders staan de regels te krap op elkaar
        passivePage('SONIC & TAILS', HEROES.slice(0, 2)),
        passivePage('KNUCKLES & CREAM', HEROES.slice(2, 4)),
        passivePage('AMY', HEROES.slice(4, 5), ['', by('Press I to see everything a', `Press ${controls.name('i')} to see everything a`, 'Tap INFO to see everything a'), 'character can do.']),
        passivePage('SHADOW', HEROES.slice(5)),
        passivePage('SILVER', EXTRA_HEROES),
      ],
    },
    {
      name: 'REWARDS & SHOP',
      pages: [
        {
          title: 'RANKS & RINGS',
          lines: [
            // (gewoon "turns", net als in het SCORE-venster: spelers wisten niet wat "par" betekent, 29 dec 2026)
            'Every won wave gets a rank:',
            `    S: within ${PAR.normal} turns, no hits`,
            `    A: within ${PAR.normal} turns`,
            '    B: in more turns',
            '    C: someone was KO',
            '    SS: a duo without any hit',
            '',
            'Rivals and bosses: more turns.',
            'The meter on the left shows it',
            by('(click it or press P for more).', '(click it for more).', '(tap it for more).'),
            'Your ranks pay rings when you',
            'reach the Sonic Factory, plus',
            '10% interest (max 100).',
          ],
          icons: (['S', 'A', 'B', 'C', 'SS'] as const).map((r, i) => ({ row: 1 + i, key: 'rankfx', frame: `rank_${r}`, scale: 0.4 })),
        },
        {
          title: 'REWARDS',
          lines: [
            'After every wave: pick 1 of 3',
            'free rewards. The colour shows',
            'how rare it is:',
            '',
            ...TIERS.map(t => `    ${TIER_NAME[t]}`),
            '',
            'After a boss the odds go up.',
            'REROLL costs rings, SKIP is free.',
          ],
          icons: TIERS.map((t, i) => ({ row: 4 + i, color: TIER_COLOR[t] })),
        },
        {
          title: 'POWER UPS',
          lines: [
            '    Cores: whole team stronger for',
            '    5 waves',
            '    Chaos Drives: one stat up for',
            '    the whole run',
            '    Move Polish: more power for',
            '    one move',
            '',
            'New moves: buy them at the',
            'training in the Sonic Factory',
            '(TRAIN), with rings or a ticket.',
          ],
          icons: [
            { row: 0, key: 'core_atk', scale: 0.7 }, { row: 2, key: 'drive_atk', scale: 0.6 }, { row: 4, key: 'movechip', scale: 0.6 },
          ],
        },
        {
          title: 'SHOP & BAG',
          lines: [
            'Healing mostly comes from the',
            'shop. The fuller the heart, the',
            'more it heals:',
            ...healItems.map(it => `    ${it.desc}`),
            '',
            `Your bag holds ${BAG_SIZE} items. Using one`,
            `in battle is free, ${ITEMS_PER_FIGHT} per fight.`,
            'Prices stay the same all run.',
          ],
          icons: healItems.map((it, i) => ({ row: 3 + i, key: heartFor[it.id] })),
        },
      ],
    },
    {
      name: 'ZONES & BOSSES',
      pages: [
        {
          title: 'ZONE EFFECTS',
          lines: [
            'Six zones have their own effect:',
            '',
            ...Object.values(EFFECTS).map(e => `${effectZones(e.name)}: ${ZONE_HELP[e.kind]}`),
            '',
            by('Press B in a fight to see what', `Press ${controls.name('b')} in a fight to see what`, 'Tap ZONE in a fight to see what'),
            'the zone does.',
          ],
        },
        {
          title: 'ZONE ORDER & BOSSES',
          lines: [
            'Every run starts in Route 99 and',
            'Leaf Forest. After that you pick',
            'the next zone in the Sonic',
            'Factory, a CALM or a WILD one.',
            `Wild is harder, but pays ${WILD.rings}x`,
            'rings and its boss has a relic.',
            'The hardest zones come last.',
            '',
            '    Every 10th wave is a boss. Beat',
            '    it for a Chaos Emerald and a',
            '    patch-up for your team.',
          ],
          icons: [{ row: 8, key: 'emeralds', frame: 'emerald_blue_0' }],
        },
        badnikPage('BADNIKS 1/2', [
          ['beetle', 'Shell: 1st hit deals half.'],
          ['sharkjet', 'Steals 1 Boost per hit.'],
          ['octo', 'Charges up (!): next hit 2x.'],
          ['frog', 'Lowers your ATK.'],
          ['bee', 'Poison: 1/16 HP for 3 turns.'],
          ['mine', 'Spikes: 1/8 damage back.'],
        ]),
        badnikPage('BADNIKS 2/2', [
          ['pig', 'DEF up every turn. Ring bag.'],
          ['soldier', 'Can lower your ACC.'],
          ['penguin', 'Always first, gets faster.'],
          ['snowman', 'Freeze: SPD -3, -25% damage.'],
          ['turtle', 'Shell: 1st hit deals half.'],
        ], [by('Hover the label under an enemy\'s', `Press ${controls.name('v')} to see what the enemy`, 'Tap the label under an enemy\'s'), by('HP bar to see what it does.', 'does.', 'HP bar to see what it does.')]),
        {
          title: 'STATUSES',
          lines: [
            'Stat drops, poison, stun and ice',
            'stick to that character, also on',
            'the bench and in the next wave.',
            'A Cure Ring or beating the zone',
            'boss clears them.',
          ],
        },
        {
          title: 'MAIN BOSSES',
          lines: [
            '    Every 20th wave: Dr. Eggman.',
            '    Sometimes Shadow takes',
            '    his place. Beat him to unlock',
            '    him.',
            '',
            'Some of Eggman\'s machines have',
            'their own rule, like a hammer you',
            'have to stop in time.',
            ...by('Press V in the fight to read it.', `Press ${controls.name('v')} in the fight to read it.`, 'Tap the enemy to read it.').split('|'),
          ],
          icons: [{ row: 0, key: 'ui', frame: 'head_eggman' }, { row: 1, key: 'ui', frame: 'head_shadow' }],
        },
        {
          title: 'SHIELDS',
          lines: [
            'A boss HP bar is split into',
            'shields. One hit breaks only one',
            'shield: the damage stops at the',
            'line. Only a huge hit (2x a',
            'shield of damage left over)',
            'breaks two at once. A team move',
            'goes straight through them.',
            '',
            'Each broken shield makes the boss',
            'stronger: one stat goes up.',
          ],
        },
      ],
    },
    {
      name: 'CONTROLS',
      pages: controlPages(),
    },
  ];
}

/** Toetsenbord, muis/aanraken en (zolang die nog in de testfase is alleen met ?test) controller. Waar je nu mee speelt staat vooraan. */
function controlPages(): Page[] {
  const pad = controls.pad, n = (k: string) => PAD_NAMES[pad][k];
  const row = (key: string, what: string) => key.padEnd(16) + what;
  const keys: Page = { title: 'KEYBOARD', lines: [
    'Arrows / WASD   move', 'Z / Enter       confirm', 'X / Esc         back', 'C               stats, move info', 'I               character kits', 'V               enemy panel',
    'B               zone effect', 'T               type matchups', 'J / K / L       relics/buffs/log', 'P               rank meter (score)', 'H               How to Play', 'M               pause menu',
  ] };
  const padPage: Page = { title: 'CONTROLLER', lines: [
    row('D-pad / stick', 'move'), row(n('z'), 'confirm'), row(n('x'), 'back'), row(`${n('c')} (hold)`, 'stats, move info'), row(n('i'), 'character kits'), row(n('v'), 'enemy panel'),
    row(n('b'), 'zone effect'), row(n('t'), 'type matchups'), row(n('h'), 'How to Play'), row(n('m'), 'pause menu'),
  ] };
  const touch: Page = { title: 'MOUSE & TOUCH', lines: [
    'Touch: tap a card to read it,', 'tap it again to take it.', '', 'Mouse: hover to read, click to', 'take. Right click goes back.', '',
    'Tap or click the enemy, your own', 'HP bar, the bag or any icon for', 'more info. At the top left: your', 'relics, buffs and the battle log.', '', 'In a duo battle, tap the enemy', 'you want to hit.',
  ] };
  return { keys: [keys, touch, padPage], pad: [padPage, keys, touch], touch: [touch, keys, padPage] }[controls.look].filter(p => PADS || p !== padPage);
}

/**
 * How to Play: links de onderwerpen, rechts de pagina's. Omhoog/omlaag = onderwerp,
 * links/rechts = bladeren, X sluit. Vanaf het titelscherm staat bovenaan ook de Tutorial.
 */
export class HelpScene extends Phaser.Scene {
  private from = '';
  private cat = 0;
  private page = 0;
  private tutorial = false;
  private layer!: Phaser.GameObjects.Container;
  private listTexts: Phaser.GameObjects.Text[] = [];
  private cursor!: Phaser.GameObjects.Sprite;
  private cats: Category[] = [];

  constructor() { super('Help'); }

  init(data: { from: string; tutorial?: boolean }) {
    this.from = data.from;
    this.tutorial = !!data.tutorial;
    this.cat = 0;
    this.page = 0;
    this.listTexts = [];
  }

  /** Onderwerpen in de lijst; met de tutorial erbij staat die bovenaan. */
  private get entries(): string[] { return [...(this.tutorial ? ['TUTORIAL'] : []), ...this.cats.map(c => c.name)]; }
  private get isTutorial() { return this.tutorial && this.cat === 0; }
  private get category(): Category | undefined { return this.cats[this.cat - (this.tutorial ? 1 : 0)]; }

  /** elk onderwerp zijn eigen kleur (boven, onder), zoals de tabjes in Sonic Heroes */
  private static readonly COLORS: Array<[number, number]> = [
    [KIT.red, KIT.redDark], [0x3a9aff, 0x0a3a8a], [KIT.gold, 0xb07000], [KIT.green, KIT.greenDark],
    [KIT.pink, KIT.pinkDark], [KIT.orange, KIT.orangeDark], [0x9a5aff, 0x3a1a8a], [0x2ac8b8, 0x0a5a50], [0x8a94b4, 0x2a3048],
  ];
  private tabs: Array<{ c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; col: [number, number] }> = [];

  /** kleur van het onderwerp (de tutorial is altijd groen) */
  private colorOf(i: number): [number, number] {
    if (this.tutorial && i === 0) return [KIT.green, KIT.greenDark];
    return HelpScene.COLORS[i % HelpScene.COLORS.length];
  }

  /**
   * Sonic Heroes-stijl: grote kop linksboven, links de onderwerpen als gekleurde schuine tabjes (gekozen = wit
   * randje en een stukje naar rechts, met de ring ervoor), rechts de pagina op een donker vlak met een kopbalk in
   * de kleur van het onderwerp. De pagina blijft donker zodat de gekleurde woorden (getallen, stats) leesbaar zijn.
   */
  create() {
    this.cats = categories();
    this.tabs = [];
    // (de teksten noemen toetsen of knoppen: mee wisselen als je met iets anders gaat spelen)
    this.events.once('shutdown', controls.onChange(() => { this.cats = categories(); this.draw(); }));
    this.add.rectangle(0, 0, W, H, 0x05061a, 0.82).setOrigin(0).setInteractive();
    titleBanner(this, 'HOW TO PLAY', KIT.blue, KIT.blueDark, -16, 8, 16);

    const n = this.entries.length;
    const step = Math.min(22, Math.floor(190 / n));
    this.entries.forEach((name, i) => {
      const c = this.add.container(10 - Math.round(i * 1.5), 50 + i * step);
      const g = this.add.graphics();
      const t = text(this, 22, Math.floor((step - 4) / 2) - 5, name, KIT.text, 8, '#000000', 3);
      const hit = this.add.zone(0, 0, 150, step - 2).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { if (this.cat === i && this.isTutorial) this.startTutorial(); else this.select(i); });
      c.add([g, t, hit]);
      this.tabs.push({ c, g, col: this.colorOf(i) });
      this.listTexts.push(t);
    });
    this.cursor = this.add.sprite(0, 0, 'ui', 'ring_0').play('ring_spin');
    this.layer = this.add.container(0, 0);

    const bar = bottomBar(this, '', '', 248);
    liveText(bar.l, () => by('UP/DOWN TOPIC   LEFT/RIGHT PAGE', 'UP/DOWN TOPIC   LEFT/RIGHT PAGE', 'TAP A TOPIC'));
    keyBar(this, W - 12, 253, [{ ...BACK, act: () => this.close() }], { align: 'right', up: 8 });

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'w'].includes(k)) this.select(Phaser.Math.Wrap(this.cat - 1, 0, this.entries.length));
      else if (['arrowdown', 's'].includes(k)) this.select(Phaser.Math.Wrap(this.cat + 1, 0, this.entries.length));
      else if (['arrowleft', 'a'].includes(k)) this.turn(-1);
      else if (['arrowright', 'd'].includes(k)) this.turn(1);
      else if (['z', 'enter', ' '].includes(k)) { if (this.isTutorial) this.startTutorial(); else this.turn(1); }
      else if (['x', 'escape', 'backspace', 'h'].includes(k)) this.close();
    });
    this.draw();
    // openen: tabjes schuiven er kort na elkaar in
    this.tabs.forEach((tb, i) => {
      const x = tb.c.x;
      tb.c.x = x - 170;
      this.tweens.add({ targets: tb.c, x, duration: 180, delay: i * 25, ease: 'Cubic.easeOut' });
    });
  }

  private select(i: number) {
    if (i === this.cat) return;
    this.cat = i;
    this.page = 0;
    audio.sfx('cursormove');
    this.draw();
  }

  private turn(d: number) {
    const n = this.category?.pages.length ?? 1;
    if (n < 2) return;
    this.page = Phaser.Math.Wrap(this.page + d, 0, n);
    audio.sfx('cursormove');
    this.draw();
  }

  private draw() {
    const n = this.entries.length;
    const step = Math.min(22, Math.floor(190 / n));
    this.tabs.forEach((tb, i) => {
      const sel = i === this.cat;
      tb.g.clear();
      // (een lang onderwerp: de gekozen tab wordt iets breder, dan past de naam naast de ring)
      const tw = Math.max(136, (sel ? 34 : 24) + this.listTexts[i].width);
      slant(tb.g, -2, -2, tw + 4, step + 0, 6, sel ? KIT.paper : KIT.ink);
      slant(tb.g, 0, 0, tw, step - 4, 6, tb.col[0], tb.col[1]);
      tb.g.fillStyle(0xffffff, 0.3).fillRect(7, 1, tw - 6, 1);
      // (bij de gekozen tab staat links de ring)
      centerIn(this.listTexts[i], sel ? 10 : 0, 0, tw, step - 4, 6, sel ? 18 : 0);
      tb.g.setX(sel ? 10 : 0);
    });
    const tc = this.tabs[this.cat].c;
    this.cursor.setPosition(tc.x + 23, tc.y + (step - 4) / 2);
    this.layer.removeAll(true);
    const [c1, c2] = this.colorOf(this.cat);
    // de pagina: donker vlak met een kopbalk in de kleur van het onderwerp
    const PX = 164, PY = 48, PW = 300, PH = 194;
    const pg = this.add.graphics();
    bold(pg, PX, PY, PW, PH, 0x16206a, 0x080c30, 10);
    slant(pg, PX + 1, PY, PW - 2, 20, 4, c1, c2);
    pg.fillStyle(KIT.ink).fillRect(PX + 6, PY + 20, PW + 2, 2);
    this.layer.add(pg);
    const x0 = PX + 16, y0 = PY + 6;
    const txt = (x: number, y: number, s: string, color = '#ffffff') => {
      const t = this.add.text(x, y, s, { fontFamily: FONT, fontSize: '8px', color });
      this.layer.add(t);
      return t;
    };
    if (this.isTutorial) {
      // Tails stelt zich voor
      this.layer.add(text(this, x0, y0, 'PRACTICE WITH TAILS', KIT.text, 8, '#000000', 3));
      this.layer.add(this.add.image(x0, y0 + 30, 'guide_tails').setOrigin(0, 0));
      wrap('Hey! I\'m Tails. Let\'s practice a fight together: attacking, Boost, items, switching and rewards. It takes about two minutes and nothing is saved.', 26)
        .forEach((l, i) => txt(x0 + 74, y0 + 30 + i * 13, l));
      const btn = this.add.container(x0 + 150, y0 + 166);
      const bg = this.add.graphics();
      slab(bg, -60, -10, 116, 20, true);
      const label = liveText(text(this, 4.5, -3, '', KIT.textInk).setOrigin(0.5, 0), () => by('Z: START', `${controls.name('z')}: START`, 'START'));
      btn.add([bg, label]).setSize(120, 22).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => this.startTutorial());
      this.tweens.add({ targets: btn, scale: 1.05, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.layer.add(btn);
      return;
    }
    const cat = this.category!;
    const p = cat.pages[this.page];
    // op de pagina klikken = de volgende
    if (cat.pages.length > 1) this.layer.add(this.add.zone(PX, PY + 22, PW, PH - 22).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.turn(1)));
    this.layer.add(text(this, x0, y0, p.title, KIT.text, 8, '#000000', 3));
    if (cat.pages.length > 1) {
      // bladeren: < 1/3 >, ook klikbaar
      const right = PX + PW - 4;
      const wide = (x: number, w: number) => ({ hitArea: new Phaser.Geom.Rectangle(x, -10, w, 30), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      const next = text(this, right, y0, '>', KIT.text, 8, '#000000', 3).setOrigin(1, 0).setInteractive(wide(-18, 36));
      const count = text(this, right - 14, y0, `${this.page + 1}/${cat.pages.length}`, KIT.text, 8, '#000000', 3).setOrigin(1, 0);
      const prev = text(this, count.x - count.width - 8, y0, '<', KIT.text, 8, '#000000', 3).setOrigin(1, 0).setInteractive(wide(-14, 36));
      next.on('pointerdown', () => this.turn(1));
      prev.on('pointerdown', () => this.turn(-1));
      this.layer.add([next, count, prev]);
    }
    const top = PY + 30;
    const lineStep = Math.min(14, Math.floor((PY + PH - 8 - top) / Math.max(1, p.lines.length)));
    // getallen, stats en effecten in kleur, zodat het geen muur van tekst is
    p.lines.forEach((line, i) => richText(this, x0, top + i * lineStep, line, 99, 0, '#ffffff', this.layer));
    for (const ic of p.icons ?? []) {
      const y = top + 4 + ic.row * lineStep;
      if (ic.color !== undefined) {
        const r = this.add.rectangle(x0 + 6, y, 10, 8, ic.color).setStrokeStyle(1, KIT.ink);
        this.layer.add(r);
        continue;
      }
      const img = ic.frame ? this.add.image(x0 + 6, y, ic.key!, ic.frame) : this.add.image(x0 + 6, y, ic.key!);
      img.setScale(ic.scale ?? Math.min(1, 16 / img.width, 16 / img.height));
      this.layer.add(img);
    }
  }

  /** Tutorial starten: alles achter ons dicht en een oefengevecht met Tails als gids. */
  private startTutorial() {
    audio.sfx('confirm2');
    // (wie hem zo al doet, krijgt hem bij GAME START niet meer aangeboden)
    markTutorialOffered();
    this.input.keyboard!.removeAllListeners();
    const from = this.scene.get(this.from);
    from.input.keyboard?.removeAllListeners();
    from.input.removeAllListeners();
    this.scene.stop(this.from);
    // (vanuit het pauzemenu van de Sonic Factory: die staat nog open boven het gevecht; eerst bewaren wat je daar deed)
    if (this.scene.isPaused('Factory') || this.scene.isActive('Factory')) { this.scene.get('Factory').events.emit('savequit'); this.scene.stop('Factory'); }
    this.scene.start('Battle', { party: ['sonic', 'tails'], tutorial: true });
  }

  private close() {
    audio.sfx('back');
    this.input.keyboard!.removeAllListeners();
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
