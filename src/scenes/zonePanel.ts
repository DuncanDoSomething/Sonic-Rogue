// ---------------------------------------------------------------------------
// B: het ZONE-paneel. Alles over het effect van deze zone op één plek: de regels als tabelletje (icoon, naam, wat
// het doet) en hoe het er nu voor staat. De tooltips in het gevecht blijven daardoor kort.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { KIT, bold, text, centerIn } from './uiKit';
import { richText, RICH } from './richText';
import { markHud } from './battleCamera';
import type { ZoneEffect } from '../data/zones';
import { BALL_INFO, BREATHER_HEAL, FROST_TURNS, FROST_WARM, GACHA_COMMON, NOTES, NOTE_INFO, STACCATO_POWER, WIND_CHANCE, WIND_MAYBE, WIND_SURE, type Ball } from '../data/zoneFx';

const W = 480;
/** onderkant van het veld (daaronder begint het tekstvak) */
const BOTTOM = 218;

export interface ZoneRow {
  name: string;
  col: string;
  desc: string;
  /** texture van een icoontje, of een kleur voor een balletje */
  icon?: string | number;
  /** geldt nu / heb je al: in goud rechts */
  now?: boolean;
  /** klein rechts (de kans op een bal) */
  side?: string;
}
export interface ZoneInfo {
  zone: string;
  effect?: ZoneEffect;
  /** hoe het er nu voor staat (tellers, WILD, relics) */
  live: ZoneRow[];
  /** noten die je al hebt, of de bal van deze wave */
  have: string[];
  /** Frostbite: zoveel beurten (Winter Scarf: meer) */
  frostMax?: number;
  /** tegen de Egg Chaser: dan begin je niet op een vast getal */
  chaser?: boolean;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const frac = (n: number) => `1/${Math.round(1 / n)}`;

/** De regels van een zone-effect: een korte inleiding en een rij per onderdeel. */
export function zoneRules(kind: ZoneEffect['kind'], have: string[] = [], frostMax = FROST_TURNS, chaser = false): { intro: string; rows: ZoneRow[] } {
  if (kind === 'groove') return {
    intro: 'Everyone gets a random note each turn, the enemy too.',
    rows: [
      ...NOTES.map(n => ({
        name: NOTE_INFO[n].name.replace('!', ''), col: NOTE_INFO[n].hex, icon: `note_${n}`, now: have.includes(n),
        desc: { staccato: `Your attack splits into {n}2{/} hits of {n}${pct(STACCATO_POWER)}{/}.`, syncope: 'The {g}slower one goes first{/}.', breather: `{g}Heals{/} {n}${frac(BREATHER_HEAL)}{/} of max HP.`, wrong: '{b}Stunned{/}. Never twice in a row.' }[n],
      })),
      { name: 'HARMONY', col: '#ffffff', desc: 'Same note as the enemy: both {b}cancel{/}.' },
      { name: 'ENCORE', col: RICH.num, desc: 'Get all {n}4{/} without switching for an {g}extra turn{/}. The enemy can too!' },
    ],
  };
  if (kind === 'gacha') {
    const balls: Ball[] = ['rings', 'sonic', 'egg1', 'egg2', 'chao', 'egg3'];
    return {
      intro: 'Every wave a gacha ball drops, with something good or bad for that fight.',
      rows: balls.map(b => ({
        name: BALL_INFO[b].name, col: BALL_INFO[b].good ? RICH.good : RICH.bad, icon: BALL_INFO[b].color, now: have.includes(b),
        desc: `${BALL_INFO[b].line}.`, side: pct(BALL_INFO[b].rare ? (1 - GACHA_COMMON) / 2 : GACHA_COMMON / 4),
      })),
    };
  }
  if (kind === 'frostbite') return {
    intro: "Your fighter gets colder every turn. Enemies aren't affected.",
    rows: [
      { name: 'IN THE FIELD', col: RICH.bad, desc: `${chaser ? 'The count drops by {b}1{/} every turn.' : `Starts at {n}${frostMax}{/}, {b}-1{/} per turn.`} At {n}0{/} it {b}freezes: KO{/}.` },
      { name: 'ON THE BENCH', col: RICH.good, desc: `{g}+${FROST_WARM}{/} per turn, up to {n}${frostMax}{/}.` },
      // (de Egg Chaser is nooit een duo, en daar is de ruimte nodig voor zijn eigen rijen)
      ...(chaser ? [] : [{ name: 'DUO BATTLE', col: RICH.stat, desc: 'Two keep each other warm: {b}-1{/} every {n}2{/} turns.' }]),
      { name: 'LAST ONE UP', col: RICH.bad, desc: 'If your last fighter freezes, the run is {b}over{/}.' },
    ],
  };
  if (kind === 'mirror') return {
    intro: 'The ice changes the rules for both sides.',
    rows: [
      { name: 'SLIPPERY', col: RICH.bad, desc: 'You can\'t use the {b}same move twice in a row{/}.' },
      { name: 'NO BOOST?', col: RICH.good, desc: 'With {n}0{/} Boost you may repeat your basic Attack.' },
      { name: 'MIRROR', col: RICH.stat, desc: 'When a move changes its user\'s own stats, the other side gets the {s}same change{/}.' },
    ],
  };
  if (kind === 'wind') return {
    intro: 'A strong gust blows your fighter out and a random teammate in.',
    rows: [
      { name: `TURN ${WIND_MAYBE}`, col: RICH.num, desc: `{n}${pct(WIND_CHANCE)}{/} chance of a gust.` },
      { name: `TURN ${WIND_SURE}`, col: RICH.bad, desc: 'A gust {b}for sure{/}. Then the clock starts again.' },
      { name: 'STATS', col: RICH.bad, desc: 'It counts as a switch: your stat changes are {b}lost{/}.' },
      { name: 'NO BENCH', col: RICH.good, desc: 'If no teammate is left, your fighter stays in.' },
    ],
  };
  return {
    intro: 'The heat burns your fighter every turn.',
    rows: [{ name: 'BURN', col: RICH.bad, desc: 'Your fighter loses {b}1/16 of max HP{/} at the end of every turn. The bench and the enemy aren\'t affected.' }],
  };
}

export class ZonePanel {
  private layer?: Phaser.GameObjects.Container;
  constructor(private s: Phaser.Scene, private info: () => ZoneInfo, private onClose: () => void) {}

  get open() { return !!this.layer; }
  close() { this.layer?.destroy(); this.layer = undefined; }

  show() {
    this.close();
    const s = this.s, I = this.info();
    const c = this.layer = markHud(s.add.container(0, 0).setDepth(58));
    const dim = s.add.rectangle(0, 0, W, BOTTOM + 6, 0x000000, 0.45).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.onClose());
    c.add(dim);
    const g = s.add.graphics();
    c.add(g);
    const w = 420, x = (W - w) / 2 - 4, rules = I.effect ? zoneRules(I.effect.kind, I.have, I.frostMax, I.chaser) : undefined;
    const body = s.add.container(0, 0);
    c.add(body);
    const intro = rules?.intro ?? 'A calm zone: there is no zone effect here.';
    let y = 16;
    y += richText(s, x + 20, y, intro, Math.floor((w - 40) / 8), 11, '#ffffff', body, undefined, '#000000') * 11 + 5;
    const rows = rules?.rows ?? [];
    // één kolombreedte voor alles, zodat regels en tellers netjes onder elkaar staan
    const nameW = Math.max(0, ...[...rows, ...I.live].map(r => r.name.length)) * 8 + 12;
    const put = (r: ZoneRow) => {
      if (typeof r.icon === 'string') body.add(s.add.image(x + 24, y + 4, r.icon).setTint(Phaser.Display.Color.HexStringToColor(r.col).color));
      else if (r.icon !== undefined) g2.fillStyle(0x000000).fillCircle(x + 24, y + 4, 5).fillStyle(r.icon).fillCircle(x + 24, y + 4, 4).fillStyle(0xffffff, 0.8).fillRect(x + 22, y + 2, 2, 2);
      body.add(text(s, x + 36, y, r.name, r.col, 8, '#000000', 3));
      const side = r.now ? (I.effect?.kind === 'groove' ? 'GOT IT' : 'NOW!') : r.side;
      if (side) body.add(text(s, x + w - 10, y, side, r.now ? KIT.textGold : '#e0e4ff', 8, '#000000', 3).setOrigin(1, 0));
      const cols = Math.floor((w - 36 - nameW - (side ? (side.length + 1) * 8 + 10 : 20)) / 8);
      y += richText(s, x + 36 + nameW, y, r.desc, cols, 11, '#ffffff', body, undefined, '#000000') * 11 + 4;
    };
    const g2 = s.add.graphics();
    body.add(g2);
    rows.forEach(put);
    if (I.live.length) {
      g2.fillStyle(0xffffff, 0.35).fillRect(x + 20, y, w - 34, 1);
      y += 6;
      I.live.forEach(put);
    }
    const h = y + 1;
    // (past het niet boven het tekstvak, bijvoorbeeld een duo in een Wild zone, dan loopt het daar overheen)
    const top = Math.max(16, Math.round((BOTTOM - h) / 2) + 4);
    body.setY(top);
    const col = I.effect ? Phaser.Display.Color.HexStringToColor(I.effect.color) : Phaser.Display.Color.ValueToColor(KIT.blue);
    // (lichte effectkleuren flink donkerder: er staat witte tekst op)
    const a = I.effect ? col.clone().darken(45).color : KIT.blue, b = I.effect ? col.clone().darken(72).color : KIT.blueDark;
    bold(g, x, top, w, h, a, b, 8);
    // titel als gouden Heroes-tabje, de naam van het effect rechts in zijn eigen kleur
    const title = text(s, x + 30, top - 9, I.zone.toUpperCase(), KIT.text, 8, '#000000', 3);
    const tg = s.add.graphics();
    bold(tg, x + 16, top - 13, title.width + 24, 17, 0xe8b020, 0x7a5000, 6);
    centerIn(title, x + 16, top - 13, title.width + 24, 17, 6);
    c.add([tg, title]);
    if (I.effect) {
      const name = text(s, 0, 0, I.effect.name, KIT.text, 8, '#000000', 3), nw = name.width + 24, nx = x + w - 4 - nw;
      const eg = s.add.graphics();
      centerIn(name, nx, top - 13, nw, 17, 6);
      bold(eg, nx, top - 13, nw, 17, col.clone().darken(15).color, col.clone().darken(50).color, 6);
      c.add([eg, name]);
    }
  }
}
