// ---------------------------------------------------------------------------
// De battle log: wat er in dit gevecht gebeurde, per beurt. Het gevecht meldt zich op een paar vaste plekken (een move,
// een klap, een stat, een woordje boven een sprite, een relic, een wissel); HP die verandert zonder dat iemand het meldt
// (gif, hitte, een heal) ziet de log zelf, want hij onthoudt van iedereen hoeveel HP hij had.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import type { Fighter } from '../data/fighters';
import { RELICS } from '../data/relics';
import { audio } from '../audio';
import { markHud } from './battleCamera';
import { RICH } from './richText';
import { backArrow } from './keyBar';
import { HERO_TEXT, KIT, bold, relicColors, relicText, slant, text, centerIn } from './uiKit';

const W = 480, H = 270;

/** Een stukje achter de naam van de move: "(-34%)", "CRIT!", "SPD +1". `tag` = op een schuin vlakje. `who` = over iemand anders dan wie er bezig is. */
interface Chip { t: string; col: string; tag?: boolean; who?: Fighter; hp?: number; word?: boolean }
type Kind = 'move' | 'loose' | 'item' | 'swap' | 'zone' | 'relic' | 'team';
interface Row {
  turn: number; kind: Kind;
  who?: Fighter; who2?: Fighter; mine: boolean;
  title: string; titleCol?: string;
  target?: Fighter;
  hits: number; crits: number; dmg: number; heal: number; landed: boolean;
  chips: Chip[];
  relic?: string; col?: number;
}
/** Woorden die uitleggen waarom iemand HP verliest of krijgt: die komen voor het getal te staan ("POISON (-6%)"). */
const HP_WORDS = new Set(['HEAT', 'POISON', 'SPIKES', 'REFLECT', 'FROSTBITE!', 'DEBRIS STORM', 'JACKPOT!', 'BREATHER!']);
/** Deze vertellen niks nieuws (het staat al bij de klap zelf). */
const QUIET = new Set(['AGAIN!', 'LUCKY!', 'COUNTER!', 'HARD COUNTER!', 'CAUGHT!']);

export class BattleLog {
  readonly rows: Row[] = [];
  turn = 0;
  private ran = false;
  private off = false;
  private cur?: Row;
  private hp = new Map<Fighter, number>();

  constructor(private party: () => Fighter[], private foes: () => Fighter[]) {}

  /** Nieuw gevecht: lege log. */
  reset() { this.rows.length = 0; this.turn = 0; this.ran = false; this.off = false; this.cur = undefined; this.look(); }
  /** Gewonnen: wat er nu nog komt (EXP, levels) hoort er niet meer bij. */
  end() { this.close(); this.off = true; }
  /** HP van nu onthouden zonder er iets over te melden. */
  look() { this.hp.clear(); for (const f of [...this.party(), ...this.foes()]) this.hp.set(f, f.hp); }
  /** Je mag kiezen: is er een ronde gespeeld, dan begint hier de volgende beurt. */
  command() { this.close(); if (!this.turn || this.ran) { this.turn++; this.ran = false; } }
  /** De ronde begint (wat je nu koos gaat gebeuren). */
  round() { this.ran = true; }

  private add(r: Partial<Row> & { kind: Kind; mine: boolean }): Row {
    const row: Row = { turn: this.turn, title: '', hits: 0, crits: 0, dmg: 0, heal: 0, landed: false, chips: [], ...r };
    if (!this.off) this.rows.push(row);
    return row;
  }
  private mine(f?: Fighter) { return !!f && this.party().includes(f); }

  /** Iemand gebruikt een move. `more` = de volgende klap van dezelfde move (een reeks). */
  move(att: Fighter, tgt: Fighter, name: string, more: boolean, word = '') {
    this.flush();
    if (more && this.cur && this.cur.who === att && (this.cur.target === tgt || !this.cur.target)) return;
    this.cur = this.add({ kind: 'move', who: att, mine: this.mine(att), title: name, target: tgt });
    if (word) this.cur.chips.push({ t: word, col: KIT.textGold, tag: true });
  }
  team(a: Fighter, b: Fighter, name: string) { this.flush(); this.cur = this.add({ kind: 'team', who: a, who2: b, mine: true, title: name, titleCol: KIT.textGold }); }
  /** Dezelfde aanval raakt ook iemand anders (de hamer van de Egg Hammer Tank II): die krijgt een eigen regel. Wat je terugkrijgt zet de eerste regel weer aan. */
  aside() { const was = this.cur; return () => { this.flush(); this.cur = was; }; }
  item(by: Fighter, name: string, to: Fighter) { this.flush(); this.cur = this.add({ kind: 'item', who: by, mine: true, title: name, target: to === by ? undefined : to }); }
  swap(from: Fighter, to: Fighter, why = '') {
    this.flush();
    this.add({ kind: 'swap', who: from, who2: to, mine: this.mine(from), title: why || 'Switch' });
    this.hp.set(to, to.hp);
  }
  /** Iets van de zone: de gacha-bal, een windstoot. */
  zone(name: string, what: string, col: string) {
    this.flush();
    this.cur = undefined;
    this.add({ kind: 'zone', mine: false, title: what, titleCol: '#ffffff', chips: [], col: Phaser.Display.Color.HexStringToColor(col).color, relic: name });
  }
  relic(id: string, effect: string, col: string) {
    // (kost of geeft de relic HP, dan hoort dat op zijn regel; de move die bezig is gaat daarna gewoon verder)
    const was = this.cur, row = this.cur = this.add({ kind: 'relic', mine: true, relic: id, title: RELICS[id]?.name ?? id });
    this.flush();
    this.cur = was;
    row.chips.unshift({ t: row.chips.length ? effect.replace(/ -?\d+$/, '') : effect, col });
  }
  /** De move is klaar: wat er nu nog gebeurt hoort er niet meer bij. */
  close() { this.flush(); this.cur = undefined; }

  /** Een klap kwam aan (de schade is er al af). */
  hit(tgt: Fighter, dealt: number, o: { crit?: boolean; super?: boolean; broken?: number } = {}) {
    const r = this.cur ?? this.loose(tgt);
    this.hp.set(tgt, tgt.hp);
    const part = dealt / tgt.maxHp * 100;
    // (een team-move raakt er soms twee: dan het hoofdje van elk erbij)
    if (r.kind === 'team') { r.chips.push({ t: `(-${pct(part)})`, col: KIT.textGold, who: tgt, hp: -dealt, word: true }); if (o.crit) r.chips.push({ t: 'CRIT!', col: '#e8b020', tag: true }); }
    else { r.hits++; r.landed = true; r.dmg += part; if (o.crit) r.crits++; }
    if (o.super && !r.chips.some(c => c.t === 'SUPER!')) r.chips.push({ t: 'SUPER!', col: '#ff6a3a', tag: true });
    if (o.broken) this.tag(`${o.broken > 1 ? `${o.broken} SHIELDS` : 'SHIELD'} BROKE`, '#3a8ac8', undefined, r);
    if (tgt.hp <= 0) this.ko(r, tgt);
  }
  /** Iemand gaat in één keer KO, zonder een klap (de Egg Saucer knijpt zijn hand dicht): zijn hoofdje met KO! erbij. */
  gone(f: Fighter) { this.hp.set(f, f.hp); this.ko(this.cur ?? this.loose(f), f); }
  private ko(r: Row, f: Fighter) { if (!r.chips.some(c => c.t === 'KO!' && (c.who ?? r.target ?? r.who) === f)) r.chips.push({ t: 'KO!', col: this.mine(f) ? '#e8443a' : '#f2a020', tag: true, who: f === (r.target ?? r.who) ? undefined : f }); }
  /** Een vlakje bij de move die nu loopt (MISS, DODGE, BLOCK). */
  tag(t: string, col: string, f?: Fighter, row = this.cur) { const r = row ?? this.loose(f); if (!r.chips.some(c => c.t === t)) r.chips.push({ t, col, tag: true, who: this.other(row, f) }); }
  /** Een woordje dat boven iemand plopte. */
  word(f: Fighter, t: string, col: string) {
    if (QUIET.has(t)) return;
    // (een noot: je hoort hem aan het begin van de beurt, en nog eens als hij meetelt)
    if (!this.cur && this.rows.some(q => q.turn === this.turn && q.kind === 'loose' && q.who === f && q.chips.some(c => c.t === t))) return;
    const r = this.cur ?? this.loose(f), who = this.other(r, f);
    if (HP_WORDS.has(t)) {
      // (het getal kan er al staan, of komt er nog aan)
      this.sync(f);
      const last = r.chips[r.chips.length - 1];
      const at = last && last.hp !== undefined && !last.word && last.who === who ? r.chips.length - 1 : r.chips.length;
      if (at < r.chips.length) { last.word = true; last.who = undefined; }
      r.chips.splice(at, 0, { t, col, who, word: true, hp: at < r.chips.length ? 0 : undefined });
      return;
    }
    if (r.chips.some(c => c.t === t && c.who === who)) return;
    r.chips.push({ t, col, who });
  }
  stat(f: Fighter, k: string, by: number, why = '') {
    const r = this.cur ?? this.loose(f), who = this.other(r, f);
    const label = why.replace(/[!\s]+$/, '').trim().toUpperCase(), head = `${label ? `${label}: ` : ''}${k} `;
    // (meerdere keren achter elkaar omhoog wordt één getal)
    const old = r.chips.find(c => c.who === who && c.t.startsWith(head) && /^[+-]\d+$/.test(c.t.slice(head.length)));
    const n = by + (old ? Number(old.t.slice(head.length)) : 0), t = `${head}${n > 0 ? '+' : ''}${n}`, col = n > 0 ? RICH.stat : RICH.bad;
    if (old) { old.t = t; old.col = col; } else r.chips.push({ t, col, who });
  }
  /** Verdoofd, geschrokken, een valse noot: zijn beurt gaat voorbij. */
  lost(f: Fighter) { this.loose(f).chips.push({ t: 'LOSES A TURN', col: '#b8c4ff' }); }
  /** Een losse regel over iemand (gif, een noot); meerdere dingen achter elkaar komen op dezelfde regel. */
  private loose(f?: Fighter): Row {
    const last = this.rows[this.rows.length - 1];
    if (last && last.kind === 'loose' && last.who === f && last.turn === this.turn) return last;
    return this.add({ kind: 'loose', who: f, mine: this.mine(f) });
  }
  /** Gaat het over iemand anders dan wie de move doet (of, bij een item, krijgt)? Dan komt zijn hoofdje erbij. */
  private other(r: Row | undefined, f?: Fighter) { return !f || !r || f === r.who || (r.kind === 'item' && f === r.target) ? undefined : f; }

  /** Is de HP van iemand veranderd sinds de vorige keer? Dan komt dat op de regel die nu loopt. */
  sync(f: Fighter) {
    const before = this.hp.get(f);
    this.hp.set(f, f.hp);
    if (before === undefined || before === f.hp) return;
    const d = f.hp - before, r = this.cur ?? this.loose(f), who = this.other(r, f), p = d / f.maxHp * 100;
    const last = r.chips[r.chips.length - 1];
    const t = `(${d > 0 ? '+' : '-'}${pct(p)})`, col = d > 0 ? RICH.good : this.mine(f) ? '#ff7a6a' : KIT.textGold;
    if (last && last.word && last.hp === undefined && last.who === who) { last.hp = d; r.chips.push({ t, col, hp: d, word: true }); } else r.chips.push({ t, col, who, hp: d });
    if (f.hp <= 0) this.ko(r, f);
  }
  private flush() { for (const f of [...this.party(), ...this.foes()]) this.sync(f); }

  // ---------------------------------------------------------------- het venster
  open(s: Phaser.Scene, onClose: () => void): { key: (k: string) => void; destroy: () => void } {
    this.flush();
    const L = markHud(s.add.container(0, 0).setDepth(60));
    const dim = s.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive();
    const x = 14, y = 30, w = 440, h = 222, g = s.add.graphics();
    bold(g, x, y, w, h, KIT.blue, KIT.blueDark, 8);
    const tg = s.add.graphics(), title = text(s, x + 28, y - 7, 'BATTLE LOG', KIT.text, 8, '#000000', 3);
    bold(tg, x + 14, y - 11, title.width + 30, 17, 0xe8b020, 0x7a5000, 6);
    centerIn(title, x + 14, y - 11, title.width + 30, 17, 6);
    const body = s.add.zone(x, y, w + 8, h).setOrigin(0).setInteractive();
    const list = s.add.container(0, 0), bar = s.add.graphics();
    L.add([dim, g, tg, title, body, list, bar, backArrow(s, x + w - 72, y - 9, () => done(), [10, 10, 14, 8], false, 62)]);
    const X = x + 14, RIGHT = x + w - 14, TOP = y + 12, BOTTOM = y + h - 5;

    // eerst uitrekenen waar alles komt (het font is even breed per letter), dan alleen tekenen wat je ziet
    type Line = { h: number; draw: (c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, y: number) => void };
    const lines: Line[] = [];
    let turn = -1;
    for (const r of this.rows) {
      if (r.turn !== turn) { turn = r.turn; const n = turn; lines.push({ h: 17, draw: (c, gg, yy) => turnLine(s, c, gg, X, yy, RIGHT, n ? `TURN ${n}` : 'START') }); }
      lines.push(this.line(s, r, X, RIGHT));
    }
    const room = BOTTOM - TOP;
    // het laatste staat onderin beeld; omhoog scrollen = verder terug
    let max = lines.length, sum = 0;
    while (max > 0 && sum + lines[max - 1].h <= room) sum += lines[--max].h;
    let top = max;
    const total = Math.max(1, lines.length);
    const draw = () => {
      list.removeAll(true);
      const gg = s.add.graphics();
      list.add(gg);
      if (!lines.length) list.add(text(s, W / 2, y + h / 2 - 4, 'Nothing happened yet.', '#b8c4ff', 8, '#000000', 3).setOrigin(0.5, 0));
      let yy = TOP, i = top;
      for (; i < lines.length && yy + lines[i].h <= BOTTOM + 1; i++) { lines[i].draw(list, gg, yy); yy += lines[i].h; }
      bar.clear();
      if (max > 0) {
        const bx = x + w - 8, by = TOP, bh = room - 6, th = Math.max(16, Math.round(bh * (i - top) / total)), ty = by + Math.round((bh - th) * top / max);
        bar.fillStyle(0x000000, 0.45).fillRect(bx, by, 5, bh).fillStyle(KIT.gold).fillRect(bx + 1, ty, 3, th);
      }
    };
    const scroll = (d: number) => { const t = Phaser.Math.Clamp(top + d, 0, max); if (t !== top) { top = t; draw(); } };
    draw();
    const wheel = (_p: unknown, _o: unknown, _dx: number, dy: number) => scroll(Math.sign(dy) * 2);
    s.input.on('wheel', wheel);
    // slepen (aanraken): een regel per 15 px
    let from: number | undefined, at = 0;
    body.on('pointerdown', (p: Phaser.Input.Pointer) => { from = p.y; at = top; });
    const drag = (p: Phaser.Input.Pointer) => { if (from !== undefined && p.isDown) scroll(Phaser.Math.Clamp(at + Math.round((from - p.y) / 15), 0, max) - top); else from = undefined; };
    s.input.on('pointermove', drag);
    let gone = false;
    const destroy = () => { if (gone) return; gone = true; L.each((q: Phaser.GameObjects.GameObject) => q.disableInteractive()); s.input.off('wheel', wheel); s.input.off('pointermove', drag); s.tweens.add({ targets: L, alpha: 0, duration: 120, onComplete: () => L.destroy() }); };
    const done = () => { if (gone) return; audio.sfx('back', { volume: 0.6 }); destroy(); onClose(); };
    dim.on('pointerdown', done);
    L.setAlpha(0);
    s.tweens.add({ targets: L, alpha: 1, duration: 150 });
    audio.sfx('confirm', { volume: 0.6 });
    return {
      destroy,
      key: k => {
        if (['arrowup', 'w'].includes(k)) scroll(-1);
        else if (['arrowdown', 's'].includes(k)) scroll(1);
        else if (['arrowleft', 'a'].includes(k)) scroll(-8);
        else if (['arrowright', 'd'].includes(k)) scroll(8);
        else if (['x', 'escape', 'backspace', 'z', 'enter', ' ', 'l'].includes(k)) done();
      },
    };
  }

  /** Eén regel: een balk met links het hoofdje in de kleur van zijn kant, dan de naam, de move en wat die deed. */
  private line(s: Phaser.Scene, r: Row, x: number, right: number) {
    const bits: Chip[] = [];
    const name = (f: Fighter) => bits.push({ t: f.name.toUpperCase(), col: this.mine(f) ? heroText(f) : '#ff9a8a' });
    if (r.kind === 'zone') bits.push({ t: r.relic ?? '', col: hex(r.col ?? 0xffffff) }, { t: r.title, col: KIT.text });
    else if (r.kind === 'relic') bits.push({ t: r.title.toUpperCase(), col: relicText(RELICS[r.relic!]) });
    else if (r.kind === 'swap') { name(r.who!); bits.push({ t: '>', col: '#b8c4ff' }); name(r.who2!); if (r.title !== 'Switch') bits.push({ t: r.title, col: '#b8c4ff' }); }
    else if (r.kind === 'loose') { if (r.who) name(r.who); }
    else {
      name(r.who!);
      if (r.kind === 'team') { bits.push({ t: '+', col: '#b8c4ff' }); name(r.who2!); }
      bits.push({ t: r.title, col: r.titleCol ?? KIT.text });
      if (r.kind === 'item' && r.target) bits.push({ t: '>', col: '#b8c4ff' }, { t: r.target.name.toUpperCase(), col: heroText(r.target) });
    }
    if (r.hits > 1) bits.push({ t: `x${r.hits}`, col: '#b8c4ff' });
    if (r.landed) bits.push({ t: `(-${pct(r.dmg)})`, col: r.mine ? KIT.textGold : '#ff7a6a' });
    if (r.crits) bits.push({ t: r.crits > 1 ? `${r.crits}x CRIT!` : 'CRIT!', col: '#e8b020', tag: true });
    bits.push(...r.chips);
    // op regels leggen: 8 px per letter
    const X0 = x + 26, X1 = x + 34, LH = 13;
    let cx = X0, row = 0;
    const put = bits.map(b => {
      const bw = b.t.length * 8 + (b.tag ? 12 : 0) + (b.who ? 18 : 0);
      if (cx > X0 && cx + bw > right - 4) { row++; cx = X1; }
      const at = { b, x: cx, row };
      cx += bw + (b.tag ? 3 : 8);
      return at;
    });
    const h = 18 + row * LH;
    const col = r.kind === 'zone' ? r.col ?? 0x8a94b4 : r.kind === 'relic' ? relicColors(RELICS[r.relic!])[0] : r.kind === 'item' ? 0x2aa84a : r.kind === 'swap' ? 0x2a9ac8 : r.mine ? 0x2a6af0 : 0xd83a3a;
    return { h, draw: (c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, y: number) => {
      const bh = h - 2, dark = Phaser.Display.Color.ValueToColor(col).darken(45).color;
      slant(g, x, y, right - x, bh, 3, 0x0a1038, 0x060a26, 0.85);
      slant(g, x, y, 20, bh, 3, col, dark);
      const fy = y + 8;
      if (r.kind === 'relic') c.add(relicImage(s, r.relic!, x + 11, fy, 12));
      else if (r.kind === 'zone') c.add(text(s, x + 8, fy - 5, '!', KIT.text, 8, '#000000', 3));
      else if (r.who) c.add(logFace(s, r.who, x + 11, fy, 16));
      for (const p of put) {
        let bx = p.x;
        const by = y + 4 + p.row * LH;
        if (p.b.who) { c.add(logFace(s, p.b.who, bx + 7, by + 4, 16)); bx += 18; }
        if (p.b.tag) {
          const top = Phaser.Display.Color.HexStringToColor(p.b.col);
          slant(g, bx - 1, by - 2, p.b.t.length * 8 + 8, 13, 4, KIT.ink);
          slant(g, bx, by - 1, p.b.t.length * 8 + 6, 11, 4, top.color, top.clone().darken(40).color);
          c.add(text(s, bx + 4, by - 1, p.b.t, KIT.text, 8, '#000000', 3));
        } else c.add(text(s, bx - 2, by - 1, p.b.t, p.b.col, 8, '#000000', 3));
      }
    } };
  }
}

/** Procenten kort: hele getallen, en iets heel kleins is minstens 1%. */
const pct = (n: number) => `${Math.max(1, Math.round(Math.abs(n)))}%`;
const hex = (c: number) => Phaser.Display.Color.ValueToColor(c).lighten(15).rgba;
const heroText = (f: Fighter) => HERO_TEXT[f.def.id] ?? '#7aa8ff';

/** De kop van een beurt: een gouden woordje met een lijn erachter. */
function turnLine(s: Phaser.Scene, c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, right: number, label: string) {
  const w = label.length * 8 + 14;
  slant(g, x - 1, y + 1, w + 2, 14, 5, KIT.ink);
  slant(g, x, y + 2, w, 12, 5, KIT.gold, KIT.goldDark);
  g.fillStyle(KIT.gold, 0.55).fillRect(x + w + 8, y + 8, right - x - w - 8, 1);
  c.add(text(s, x + 9, y + 5, label, KIT.textInk));
}

/** Een klein hoofdje van wie dan ook: het icoontje uit de ui-atlas, of de sprite van een badnik verkleind. */
export function logFace(s: Phaser.Scene, f: Fighter, x: number, y: number, size: number) {
  const ui = `head_${f.def.id}`, frame = `${f.def.animPrefix}_idle_0`;
  const im = s.textures.get('ui').has(ui) ? s.add.image(x, y, 'ui', ui)
    : s.textures.get(f.def.atlas)?.has(frame) ? s.add.image(x, y, f.def.atlas, frame).setFlipX(!!f.def.facesRight) : s.add.image(x, y, 'ui', 'head_eggman');
  return im.setScale(Math.min(1, size / Math.max(im.width, im.height)));
}
function relicImage(s: Phaser.Scene, id: string, x: number, y: number, size: number) {
  const [key, frame] = RELICS[id].icon;
  const im = key === 'shard' ? s.add.image(x, y, 'emeralds', 'emerald_green_0') : frame ? s.add.image(x, y, key, frame) : s.add.image(x, y, key);
  return im.setScale(size / Math.max(im.width, im.height));
}
