// ---------------------------------------------------------------------------
// De training in de Sonic Factory (indeling B, gekozen door Duncan op 18 dec 2026; docs/design/shop.md): moves kopen.
// Bovenin je team als tabs, links de vier vakjes (Attack, Move 1, Move 2, Ultimate), rechts wat je in dat vakje kunt
// leren: per regel een kleurstreepje voor de rol, de prijs (of FREE / EQUIPPED / een ticket / LV 25), en onderaan de uitleg.
// Silver: elke move heeft een eigen type; dan staat elke regel in de kleur van dat type (zoals in zijn Fight-menu) en
// begint de uitleg met het type en waar het sterk tegen is (Duncan, 19 dec 2026).
// De regels en prijzen staan in data/training.ts.
// Toetsen: pijltjes of WASD, V en B = vorige en volgende teamgenoot, Z = kiezen en trainen (kost het rings of een ticket,
// dan eerst "zeker weten?"), X = terug. Muis: aanwijzen kiest, klikken traint. Aanraken: de eerste tik kiest, de tweede traint.
// Heb je een ticket en genoeg rings, dan vraagt een klein venster waarmee je betaalt: het ticket of de rings (Duncan, 21 dec 2026).
// Je tickets (groen = Attack, paars = Move 1 en 2, goud = ultimate) staan altijd bovenin naast je rings, ook als je er 0 hebt.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { controls, onlyPicks } from '../controls';
import { MOVES, TYPE_BEATS, ULTIMATE_LEVEL, moveTypeIcon, type BaseType, type Fighter } from '../data/fighters';
import { ALTS, ROLE_LABEL } from '../data/moveAlts';
import { TIER_COLOR } from '../data/rewards';
import { TICKET_FOR, TICKET_ICON, TICKET_NAME, TRAIN_SLOTS, payOptions, train, trainPrice, trainSlots, trainState, type Pay, type Ticket, type TrainState, type Wallet } from '../data/training';
import { RingCounter } from './hud';
import { BACK, keyBar, liveText, type KeyBar } from './keyBar';
import { RICH, richText } from './richText';
import { HERO_COLORS, KIT, TYPE_BAR, TYPE_WORD, bold, centerIn, glyphTop, middleIn, slant, text, titleBanner } from './uiKit';

const W = 480, H = 270;
/**
 * Maten (alle tekst staat midden in zijn vak, Duncan 19 dec 2026): de vakjes links zijn breed genoeg voor de langste
 * move-naam (Light Speed Combo, 17 tekens); de pagina rechts is wat er overblijft; de uitleg is 28 tekens breed.
 */
const WIN = { x: 14, y: 88, w: 440, h: 158, lean: 10 };
const SLOT = { w: 152, h: 32, pad: 9, step: 37, on: 4 };
const PAGE = { x: 192, y: WIN.y + 10, w: 254, h: WIN.h - 20 };
const COLS = Math.floor((PAGE.w - 28) / 8);
/** (voor de checks in tools/mock: waar alles staat) */
export const TRAIN_LAYOUT = { WIN, SLOT, PAGE, COLS };
/** de kleur van een vakje: die van het ticket dat het betaalt (Attack groen, Move 1 en 2 paars, de ultimate goud) */
const SLOT_TIER = ['uncommon', 'superRare', 'superRare', 'ultraRare'] as const;
/** de naam van een ticket in zijn eigen kleur */
const TICKET_TEXT: Record<Ticket, string> = { train: RICH.good, move: '#d0a0ff', gold: KIT.textGold };
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const darker = (c: number, n: number) => Phaser.Display.Color.ValueToColor(c).darken(n).color;

/** Silver: de eerste regel van de uitleg, het type van de move en waar het sterk tegen is (anderen: niks). */
function typeLine(f: Fighter, m: (typeof MOVES)[string]) {
  const own = moveTypeIcon(f, m);
  if (!own) return '';
  return own === 'chaos' ? `${TYPE_WORD.chaos}: even vs all types.\n` : `${TYPE_WORD[own]}: strong vs ${TYPE_WORD[TYPE_BEATS[own as BaseType]]}.\n`;
}

/** Wat de training van het spel nodig heeft: je team en je rings en tickets (die veranderen). */
export interface TrainData { party: Fighter[]; wallet: Wallet }

export class Training {
  readonly c: Phaser.GameObjects.Container;
  private hero = 0;
  private slot = 0;
  private pick = 0;
  private focus: 'slots' | 'page' = 'slots';
  /** "zeker weten?" voor de regel die je aanwijst (kost rings of een ticket) */
  private confirm = false;
  /** in het betaalvenster: 0 = het ticket, 1 = de rings */
  private payPick = 0;
  private body?: Phaser.GameObjects.Container;
  private rc: RingCounter;
  private tickets: Phaser.GameObjects.Container;
  private keys: KeyBar;
  private onKey: (e: KeyboardEvent) => void;

  constructor(private s: Phaser.Scene, private d: TrainData, private onClose: () => void) {
    this.c = s.add.container(0, 0).setDepth(45);
    this.c.add(s.add.rectangle(0, 0, W, H, 0x05061a, 0.78).setOrigin(0).setInteractive());
    const tb = titleBanner(s, 'TRAINING', KIT.green, KIT.greenDark, -16, 8, 16);
    this.c.add([tb.g, tb.t]);
    this.rc = new RingCounter(s, W - 10 - RingCounter.W, 12);
    this.rc.setText(`${d.wallet.rings}`);
    this.c.add([this.rc.root, this.rc.ring]);
    this.tickets = s.add.container(0, 0);
    this.c.add(this.tickets);
    this.keys = keyBar(s, W - 12, H - 17, [], { align: 'right' });
    this.c.add(this.keys);
    this.pick = this.firstPick();
    this.draw();
    this.onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'w'].includes(k)) this.key('up');
      else if (['arrowdown', 's'].includes(k)) this.key('down');
      else if (['arrowleft', 'a'].includes(k)) this.key('left');
      else if (['arrowright', 'd'].includes(k)) this.key('right');
      else if (['v', 'q'].includes(k) && !e.repeat) this.key('prev');
      else if (['b', 'e'].includes(k) && !e.repeat) this.key('next');
      else if (['z', 'enter', ' '].includes(k) && !e.repeat) this.key('z');
      else if (['x', 'escape', 'backspace'].includes(k) && !e.repeat) this.key('x');
    };
    s.input.keyboard!.on('keydown', this.onKey);
    this.c.setAlpha(0);
    s.tweens.add({ targets: this.c, alpha: 1, duration: 160 });
  }

  private get f() { return this.d.party[this.hero]; }
  private get slots() { return trainSlots(this.f); }
  private stateOf(i: number) { const sl = this.slots[this.slot]; return trainState(this.f, sl, sl.options[i], this.d.wallet); }
  /** waarmee je de regel die je aanwijst kunt betalen (twee = je kiest zelf) */
  private pays() { const sl = this.slots[this.slot]; return payOptions(this.f, sl, sl.options[this.pick], this.d.wallet); }
  /** waar de cursor op de pagina begint: de eerste regel die niet al in het vakje zit */
  private firstPick() { const sl = this.slots[this.slot]; return Math.max(0, sl.options.findIndex(id => id !== sl.now)); }

  // ---------------------------------------------------------------- tekenen
  private draw() {
    const s = this.s, d = this.d;
    this.body?.destroy();
    const b = this.body = s.add.container(0, 0);
    this.c.addAt(b, 1);
    // je team: een tab per character (aanklikken = die)
    d.party.forEach((f, i) => {
      const on = i === this.hero, x = 22 + i * 148, y = 46, w = 134, h = 34;
      const [top, bottom] = HERO_COLORS[f.def.id] ?? [KIT.blue, KIT.blueDark];
      const g = s.add.graphics();
      bold(g, x, y, w, h, on ? top : darker(top, 30), on ? bottom : darker(bottom, 20), 8, on ? KIT.paper : KIT.ink);
      b.add(g);
      b.add(face(s, f.def.id, x + 6, y + 3, 40, h - 6, 7, on));
      // (twee regels van 7 px met 5 ertussen, samen midden in de tab)
      const t0 = y + Math.floor((h - 19) / 2);
      b.add(glyphTop(text(s, x + 53, 0, f.name.toUpperCase(), on ? KIT.text : '#b8c0e0', 8, '#000000', 3), t0));
      b.add(glyphTop(text(s, x + 53, 0, `LV ${f.level}`, f.level >= ULTIMATE_LEVEL ? KIT.textGold : '#c8cee8', 8, '#000000', 3), t0 + 12));
      const hit = s.add.zone(x, y, w + 8, h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { if (this.hero !== i) { this.hero = i; this.afterHero(); } });
      b.add(hit);
    });
    // (V en B wisselen van teamgenoot: een hintje naast de tabs, met de knop van waar je mee speelt; bij aanraken niks)
    if (d.party.length > 1) {
      const hint = (x: number, k: string, mid: number) => b.add(middleIn(liveText(text(s, x, 0, '', '#8a94c8', 8, '#000000', 3).setOrigin(mid, 0), () => controls.look === 'touch' ? '' : controls.name(k)), 46, 34));
      hint(controls.name('v').length > 1 ? 11 : 14, 'v', 0.5);
      hint(22 + d.party.length * 148 - 6, 'b', 0);
    }
    // het venster, in de kleur van wie je traint (Duncan: Sonic blauw, Shadow zwart, Tails oranje)
    const { x: wx, y: wy, w: ww, h: wh, lean: LN } = WIN;
    const tone = heroTone(this.f.def.id);
    const g = s.add.graphics();
    slant(g, wx - 3, wy - 3, ww + 6, wh + 6, LN, KIT.ink);
    bold(g, wx, wy, ww, wh, tone.win[0], tone.win[1], LN);
    b.add(g);
    // links de vier vakjes, langs de schuine rand
    const slots = this.slots;
    slots.forEach((sl, i) => {
      const on = i === this.slot, y = wy + 8 + i * SLOT.step, edge = wx + LN * (wy + wh - y - 34) / wh;
      const x = Math.round(edge + 8 + (on ? SLOT.on : 0)), { w, h } = SLOT, tier = TIER_COLOR[SLOT_TIER[i]];
      const tg = s.add.graphics();
      bold(tg, x, y, w, h, on ? tone.tabOn[0] : tone.tabOff[0], on ? tone.tabOn[1] : tone.tabOff[1], 6, on && this.focus === 'slots' ? KIT.paper : KIT.ink);
      slant(tg, x + 1, y + h - 4, w - 2, 3, 1, tier);
      b.add(tg);
      // (twee regels samen midden in het stuk boven het gekleurde streepje)
      const t0 = y + Math.floor((h - 4 - 18) / 2), locked = i === 3 && this.f.level < ULTIMATE_LEVEL;
      b.add(glyphTop(text(s, x + SLOT.pad, 0, TRAIN_SLOTS[i], hex(tier), 8, '#000000', 3), t0));
      b.add(glyphTop(text(s, x + SLOT.pad, 0, MOVES[sl.now].name, locked ? '#8a90b0' : KIT.text, 8, '#000000', 3), t0 + 11));
      const hit = s.add.zone(x, y, w + 6, h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { this.slot = i; this.focus = 'page'; this.confirm = false; this.pick = this.firstPick(); audio.sfx('cursormove'); this.draw(); });
      b.add(hit);
    });
    // rechts de pagina: wat je in dit vakje kunt leren
    const { x: px, y: py, w: pw, h: ph } = PAGE;
    const pg = s.add.graphics();
    bold(pg, px, py, pw, ph, tone.page[0], tone.page[1], 6);
    b.add(pg);
    // (veel keuzes: de regels iets lager, dan past de uitleg er nog onder: 4 regels bij 4 keuzes, 3 bij 5; zie tools/mock/_trainfit.mjs)
    const sl = slots[this.slot], rowH = sl.options.length >= 5 ? 17 : sl.options.length === 4 ? 18 : 20;
    sl.options.forEach((id, j) => {
      const on = j === this.pick, y = py + 5 + j * rowH, st = this.stateOf(j), m = MOVES[id];
      const rg = s.add.graphics(), own = moveTypeIcon(this.f, m);
      if (own) {
        // Silver: de regel in de kleur van het type van deze move; de gekozen fel met de gewone rand, de rest gedimd
        const [top, bottom] = TYPE_BAR[own] ?? TYPE_BAR.chaos, lit = (c: number) => Phaser.Display.Color.ValueToColor(c).lighten(14).color;
        // (een gouden FLY-regel krijgt een witte rand, zoals een gouden knop: anders zie je de gouden niet)
        if (on) bold(rg, px + 6, y, pw - 12, rowH - 3, lit(top), lit(bottom), 4, this.focus === 'page' && own !== 'fly' ? KIT.gold : KIT.paper);
        else {
          slant(rg, px + 5, y - 1, pw - 10, rowH - 1, 4, KIT.ink, KIT.ink, 0.55);
          slant(rg, px + 6, y, pw - 12, rowH - 3, 4, top, bottom, st === 'now' ? 0.75 : 0.45);
        }
        // (het rol-streepje met een donker randje: anders valt het rood weg op een rode balk)
        slant(rg, px + 11, y + 2, 6, rowH - 7, 2, KIT.ink);
      } else if (on) bold(rg, px + 6, y, pw - 12, rowH - 3, tone.rowOn[0], tone.rowOn[1], 4, this.focus === 'page' ? KIT.gold : KIT.paper);
      else if (st === 'now') bold(rg, px + 6, y, pw - 12, rowH - 3, tone.rowNow[0], tone.rowNow[1], 4);
      // de rol als kleurstreepje: rood = meer schade, groen = meer nut, paars = een andere stijl; zijn eigen move grijs
      slant(rg, px + 12, y + 3, 4, rowH - 9, 2, Phaser.Display.Color.HexStringToColor(this.roleOf(id, sl.orig)[1]).color);
      b.add(rg);
      b.add(middleIn(text(s, px + 24, 0, m.name, st === 'locked' || st === 'poor' ? '#9aa0c0' : KIT.text, 8, '#000000', 3), y, rowH - 3));
      this.priceTag(b, px + pw - 14, y, rowH - 3, st, sl.i);
      const hit = s.add.zone(px + 6, y, pw - 12, rowH - 2).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (p.wasTouch || this.confirm || (this.pick === j && this.focus === 'page')) return; this.pick = j; this.focus = 'page'; audio.sfx('cursormove'); this.draw(); });
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        const was = this.pick === j && this.focus === 'page';
        this.pick = j; this.focus = 'page';
        if (onlyPicks(p, was)) { this.confirm = false; audio.sfx('cursormove'); this.draw(); } else this.key('z');
      });
      b.add(hit);
    });
    // onderaan: de uitleg van wat je aanwijst, of "zeker weten?"
    const id = sl.options[this.pick], m = MOVES[id], [role, rc] = this.roleOf(id, sl.orig), st = this.stateOf(this.pick);
    const dy = py + 5 + sl.options.length * rowH + 4, dg = s.add.graphics();
    dg.fillStyle(0x000000, 0.25).fillRect(px + 8, dy - 2, pw - 16, 1);
    b.add(dg);
    const note = this.note && this.note.slot === this.slot && this.note.pick === this.pick ? this.note : undefined;
    // (ticket EN genoeg rings: het betaalvenster; anders "zeker weten?" in het uitlegvak)
    const both = this.confirm && this.pays().length > 1;
    if (this.confirm && !both) {
      const pay = st === 'ticket' ? `Uses a ${TICKET_NAME[TICKET_FOR[sl.i]]}.` : `Costs ${trainPrice(sl.i)} rings.`;
      b.add(glyphTop(text(s, px + 14, 0, `TRAIN ${m.name.toUpperCase()}?`, KIT.textGold, 8, '#000000', 3), dy + 4));
      richText(s, px + 14, dy + 15, `${pay} You can switch back for free.`, COLS, 10, '#dfe4ff', b);
    } else if (note) {
      // kan niet (Duncan, 20 dec 2026: eerst schudde alleen de pagina): waarom, en hoeveel je nog mist
      b.add(glyphTop(text(s, px + 14, 0, note.title, '#ff8a7a', 8, '#000000', 3), dy + 4));
      richText(s, px + 14, dy + 15, note.body, COLS, 10, '#dfe4ff', b);
    } else {
      b.add(glyphTop(text(s, px + 14, 0, role, rc, 8, '#000000', 3), dy + 4));
      b.add(glyphTop(text(s, px + pw - 14, 0, `${m.power > 0 ? `PWR ${m.power}` : 'STATUS'} BOOST ${m.cost ?? 0}`, '#9ab8ff', 8, '#000000', 3).setOrigin(1, 0), dy + 4));
      // (5 keuzes: de regels van de uitleg iets dichter op elkaar, dan passen er 3)
      richText(s, px + 14, dy + 15, typeLine(this.f, m) + (m.info ?? m.desc), COLS, sl.options.length >= 5 ? 9 : 10, '#dfe4ff', b);
    }
    if (both) this.payWindow(b, sl.i, m.name);
    this.drawTickets();
    this.keys.set(both ? [{ k: 'z', label: 'PAY', col: 'gold' }, { k: 'x', label: 'NO', col: 'red' }]
      : this.confirm ? [{ k: 'z', label: 'YES', col: 'gold' }, { k: 'x', label: 'NO', col: 'red' }]
      : [{ k: 'z', label: this.focus === 'page' ? 'TRAIN' : 'PICK', col: 'gold' }, BACK]);
  }

  /**
   * Ticket EN genoeg rings (Duncan, 21 dec 2026: eerst een regel tekst met Z/C, dat was niet duidelijk genoeg): een klein venster
   * midden in beeld met twee knoppen, je ticket of de rings. Pijltjes kiezen, Z betaalt, X (of ernaast tikken) is terug.
   */
  private payWindow(b: Phaser.GameObjects.Container, slot: number, name: string) {
    const s = this.s, tk = TICKET_FOR[slot], tone = heroTone(this.f.def.id);
    const dim = s.add.rectangle(0, 0, W, H, 0x05061a, 0.62).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.key('x'));
    const w = 264, h = 112, x = Math.round((W - w) / 2), y = 92;
    const g = s.add.graphics();
    bold(g, x, y, w, h, tone.page[0], tone.page[1], 8, KIT.paper);
    // (het venster zelf vangt een tik op, zodat alleen ernaast tikken terug is)
    b.add([dim, g, s.add.zone(x, y, w, h).setOrigin(0).setInteractive()]);
    b.add(centerIn(text(s, 0, 0, `TRAIN ${name.toUpperCase()}?`, KIT.textGold, 8, '#000000', 3), x, y + 8, w, 9, 8));
    b.add(centerIn(text(s, 0, 0, 'TICKET OR RINGS?', '#dfe4ff', 8, '#000000', 3), x, y + 21, w, 9, 8));
    const rows: Array<{ pay: Pay; icon: Phaser.GameObjects.Image; parts: Array<[string, string]> }> = [
      { pay: 'ticket', icon: s.add.image(0, 0, TICKET_ICON[tk]), parts: [['USE YOUR ', KIT.text], [TICKET_NAME[tk].toUpperCase(), TICKET_TEXT[tk]]] },
      { pay: 'rings', icon: s.add.image(0, 0, 'ui', 'ring_0'), parts: [['PAY ', KIT.text], [`${trainPrice(slot)}`, KIT.textGold], [' RINGS', KIT.text]] },
    ];
    const rw = w - 28, rh = 22, rx = x + 14;
    rows.forEach((r, i) => {
      const ry = y + 37 + i * 27, rg = s.add.graphics();
      if (i === this.payPick) bold(rg, rx, ry, rw, rh, tone.rowOn[0], tone.rowOn[1], 4, KIT.gold);
      else slant(rg, rx, ry, rw, rh, 4, KIT.ink, KIT.ink, 0.45);
      b.add(rg);
      // het icoon en de tekst samen midden in de knop (8 px per letter)
      const iw = r.icon.displayWidth, tw = r.parts.reduce((n, [t]) => n + t.length, 0) * 8 - 1;
      let cx = Math.round(rx + 2 + (rw - (iw + 6 + tw)) / 2);
      b.add(r.icon.setPosition(Math.round(cx + iw / 2), ry + rh / 2));
      cx += iw + 6;
      for (const [t, col] of r.parts) { b.add(middleIn(text(s, cx, 0, t, col, 8, '#000000', 3), ry, rh)); cx += t.length * 8; }
      const hit = s.add.zone(rx, ry, rw, rh).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (p.wasTouch || this.payPick === i) return; this.payPick = i; audio.sfx('cursormove'); this.draw(); });
      hit.on('pointerdown', () => { this.payPick = i; this.doTrain(r.pay); });
      b.add(hit);
    });
    b.add(centerIn(text(s, 0, 0, 'Switching back is free.', '#9aa0c0', 8, '#000000', 3), x, y + 96, w, 9, 8));
  }

  /** Tickets naast de rings: alle drie, met 0 (en een gedimd kaartje) als je er geen hebt (Duncan, 21 dec 2026). */
  private drawTickets() {
    this.tickets.removeAll(true);
    let x = W - 10 - RingCounter.W - 6;
    for (const t of ['gold', 'move', 'train'] as const) {
      const n = this.d.wallet.tickets[t], none = n <= 0;
      const num = middleIn(text(this.s, x, 0, `${n}`, none ? '#8a90b0' : KIT.text, 8, '#000000', 3).setOrigin(1, 0), 12, RingCounter.H);
      const ic = this.s.add.image(x - num.width - 15, 12 + RingCounter.H / 2, TICKET_ICON[t]).setAlpha(none ? 0.55 : 1);
      this.tickets.add([ic, num]);
      x -= num.width + 36;
    }
  }

  private roleOf(id: string, orig: string): [string, string] {
    if (id === orig) return ['ORIGINAL', '#c8cee8'];
    return ALTS[id] ? ROLE_LABEL[ALTS[id].role] : ['', '#c8cee8'];
  }

  /** Prijs: een ring met het bedrag (grijs als het te duur is), of een woord; midden in de regel (y, h). */
  private priceTag(b: Phaser.GameObjects.Container, right: number, y: number, h: number, st: TrainState, slot: number) {
    const cy = y + h / 2;
    if (st === 'buy' || st === 'poor') {
      const t = middleIn(text(this.s, right, 0, `${trainPrice(slot)}`, st === 'buy' ? KIT.textGold : '#8a7a5a', 8, '#000000', 3).setOrigin(1, 0), y, h);
      b.add([this.s.add.image(right - t.width - 8, cy, 'ui', 'ring_0').setScale(0.75).setAlpha(st === 'buy' ? 1 : 0.5), t]);
      return;
    }
    if (st === 'ticket') {
      // je hebt een ticket: de ringprijs OF het ticket (de prijs grijs als je te weinig rings hebt; Duncan, 21 dec 2026)
      const rich = this.d.wallet.rings >= trainPrice(slot);
      const ic = this.s.add.image(right - 12, cy, TICKET_ICON[TICKET_FOR[slot]]);
      const or = middleIn(text(this.s, right - 29, 0, 'OR', '#c8cee8', 8, '#000000', 3).setOrigin(1, 0), y, h);
      const t = middleIn(text(this.s, or.x - or.width - 6, 0, `${trainPrice(slot)}`, rich ? KIT.textGold : '#8a7a5a', 8, '#000000', 3).setOrigin(1, 0), y, h);
      b.add([ic, or, this.s.add.image(t.x - t.width - 8, cy, 'ui', 'ring_0').setScale(0.75).setAlpha(rich ? 1 : 0.5), t]);
      return;
    }
    const [word, col] = ({ now: ['EQUIPPED', '#7cd0ff'], free: ['FREE', RICH.good], locked: [`LV ${ULTIMATE_LEVEL}`, '#ff8a7a'] } as Record<string, [string, string]>)[st];
    b.add(middleIn(text(this.s, right, 0, word, col, 8, '#000000', 3).setOrigin(1, 0), y, h));
  }

  // ---------------------------------------------------------------- bediening
  private afterHero() {
    this.slot = Math.min(this.slot, this.slots.length - 1);
    this.focus = 'slots';
    this.confirm = false;
    this.pick = this.firstPick();
    audio.sfx('cursormove');
    this.draw();
  }

  key(k: 'up' | 'down' | 'left' | 'right' | 'prev' | 'next' | 'z' | 'x') {
    const n = this.slots[this.slot].options.length, team = this.d.party.length;
    if (this.confirm) {
      // (het betaalvenster: de pijltjes wisselen tussen het ticket en de rings, Z betaalt)
      const both = this.pays().length > 1;
      if (both && ['up', 'down', 'left', 'right'].includes(k)) { this.payPick = 1 - this.payPick; audio.sfx('cursormove'); this.draw(); }
      else if (k === 'z') this.doTrain(both ? (this.payPick === 0 ? 'ticket' : 'rings') : undefined);
      else if (k === 'x') { this.confirm = false; audio.sfx('back'); this.draw(); }
      return;
    }
    if (k === 'prev' || k === 'next') {
      if (team < 2) return;
      this.hero = (this.hero + (k === 'next' ? 1 : team - 1)) % team;
      this.afterHero();
      return;
    }
    if (k === 'x') {
      if (this.focus === 'page') { this.focus = 'slots'; audio.sfx('back'); this.draw(); }
      else this.close();
      return;
    }
    if (k === 'z') {
      if (this.focus === 'slots') { this.focus = 'page'; this.pick = this.firstPick(); audio.sfx('confirm', { volume: 0.6 }); this.draw(); return; }
      const st = this.stateOf(this.pick);
      if (st === 'buy' || st === 'ticket') { this.confirm = true; this.payPick = 0; audio.sfx('confirm', { volume: 0.6 }); this.draw(); }
      else if (st === 'free') this.doTrain();
      else {
        audio.sfx('errorclick', { volume: 0.6 });
        const sl = this.slots[this.slot], m = MOVES[sl.options[this.pick]], have = this.d.wallet.rings;
        if (st === 'poor') this.note = { slot: this.slot, pick: this.pick, title: 'NOT ENOUGH RINGS',
          body: `${m.name} costs {n}${trainPrice(sl.i)}{/} rings. You have {n}${have}{/}: {n}${trainPrice(sl.i) - have}{/} more to go.` };
        else if (st === 'locked') this.note = { slot: this.slot, pick: this.pick, title: `NEEDS LV ${ULTIMATE_LEVEL}`,
          body: `Ultimates can be trained from level {n}${ULTIMATE_LEVEL}{/}. ${this.f.name} is level {n}${this.f.level}{/}.` };
        this.draw();
        this.shake();
      }
      return;
    }
    if (k === 'left' && this.focus === 'page') this.focus = 'slots';
    else if (k === 'right' && this.focus === 'slots') { this.focus = 'page'; this.pick = this.firstPick(); }
    else if (k === 'up' || k === 'down') {
      const step = k === 'down' ? 1 : -1;
      if (this.focus === 'slots') { this.slot = (this.slot + step + this.slots.length) % this.slots.length; this.pick = this.firstPick(); }
      else this.pick = (this.pick + step + n) % n;
    } else return;
    audio.sfx('cursormove');
    this.draw();
  }

  /** Trainen: betalen, de move erin, de ringteller telt af en LEARNED! (gratis terug: SWAPPED). */
  private doTrain(pay?: Pay) {
    const sl = this.slots[this.slot], id = sl.options[this.pick], from = this.d.wallet.rings;
    const paid = train(this.f, sl, id, this.d.wallet, pay);
    this.confirm = false;
    if (!paid) { audio.sfx('errorclick', { volume: 0.6 }); this.draw(); return; }
    audio.sfx(paid.rings || paid.ticket ? 'levelup' : 'confirm', { volume: 0.8 });
    if (paid.rings) {
      const tick = { v: from };
      this.s.tweens.add({ targets: tick, v: this.d.wallet.rings, duration: 500, onUpdate: () => this.rc.setText(`${Math.round(tick.v)}`) });
    }
    this.draw();
    this.pop(paid.rings || paid.ticket ? 'LEARNED!' : 'SWAPPED!', KIT.textGold);
  }

  /** Waarom je deze move nu niet kunt trainen, in het uitlegvak (alleen zolang de cursor op die regel staat). */
  private note?: { slot: number; pick: number; title: string; body: string };

  /**
   * Een woord op een eigen plaatje, dat even midden op de pagina opkomt en wegzweeft (LEARNED!, SWAPPED!). Zonder plaatje stond het dwars
   * door de namen van de moves. Een lang woord wordt kleiner, zodat het ook op zijn grootst (x1.15) binnen de pagina blijft.
   */
  private pop(word: string, color: string) {
    if (this.popped) { this.s.tweens.killTweensOf(this.popped); this.popped.destroy(); }
    const t = text(this.s, 0, 0, word, color, 16, '#000000', 5), w = t.width + 24, g = this.s.add.graphics();
    bold(g, -w / 2, -15, w, 30, KIT.blue, KIT.blueDark, 8, KIT.gold);
    const p = this.popped = this.s.add.container(PAGE.x + PAGE.w / 2, 140, [g, centerIn(t, -w / 2, -15, w, 30, 8)]);
    const k = Math.min(1, (PAGE.w - 16) / (w * 1.15));
    p.setScale(0.6 * k);
    this.c.add(p);
    this.s.tweens.chain({ targets: p, tweens: [{ scale: 1.15 * k, duration: 140, ease: 'Back.easeOut' }, { scale: k, duration: 120 }, { y: 120, alpha: 0, delay: 600, duration: 400 }], onComplete: () => p.destroy() });
  }
  private popped?: Phaser.GameObjects.Container;

  /** Kan niet (te duur, level te laag, zit er al in): de pagina schudt even. */
  private shake() {
    const b = this.body;
    if (!b) return;
    this.s.tweens.add({ targets: b, x: { from: -3, to: 0 }, duration: 160, ease: 'Bounce.easeOut' });
  }

  close() {
    this.s.input.keyboard!.off('keydown', this.onKey);
    audio.sfx('back');
    this.s.tweens.add({ targets: this.c, alpha: 0, duration: 140, onComplete: () => this.c.destroy() });
    this.onClose();
  }
}

/**
 * De kleuren van het venster voor dit character: de tint van zijn kleur (HERO_COLORS), met per onderdeel dezelfde
 * helderheid als het blauwe venster had (voor Sonic komt er dus hetzelfde uit). Een donker character (Shadow) blijft donker.
 */
function heroTone(id: string) {
  const [top, bottom] = HERO_COLORS[id] ?? [KIT.blue, KIT.blueDark];
  const c = Phaser.Display.Color.ValueToColor(top);
  const hsv = Phaser.Display.Color.RGBToHSV(c.red, c.green, c.blue);
  const k = hsv.v / 0.85;
  const at = (v: number) => (Phaser.Display.Color.HSVToRGB(hsv.h, hsv.s, Math.max(0.06, Math.min(1, v * k))) as Phaser.Types.Display.ColorObject).color;
  return { win: [top, bottom], tabOn: [at(0.85), at(0.35)], tabOff: [at(0.42), at(0.19)], page: [at(0.42), at(0.19)], rowOn: [at(0.94), at(0.42)], rowNow: [at(0.54), at(0.31)] };
}

/** Waar het gezicht zit in elk portret (pixels in assets/menu/portrait_<id>.png): dat komt midden in het venstertje. */
const FACE_AT: Record<string, [number, number]> = {
  sonic: [24, 20], tails: [25, 20], knuckles: [19, 19], amy: [18, 21], cream: [18, 19], shadow: [20, 18], silver: [22, 31],
};
/** Een wit portret (Silver) valt weg op de lichte achtergrond: dat krijgt een donker venster in zijn eigen kleur. */
const DARK_WINDOW = new Set(['silver']);

/**
 * Het portret in een tab: een schuin venstertje (net zo schuin als de tab) met een lichte achtergrond, zodat ook een
 * donker portret (Shadow) goed te zien is, en het gezicht in het midden (Duncan, 19 dec 2026: niet alle portretten
 * waren goed te zien). Niet gekozen: iets donkerder, nooit doorzichtig.
 */
function face(s: Phaser.Scene, id: string, x: number, y: number, w: number, h: number, lean: number, on: boolean): Phaser.GameObjects.GameObject[] {
  const g = s.add.graphics();
  slant(g, x - 1, y - 1, w + 2, h + 2, lean, KIT.ink);
  const [top, bottom] = HERO_COLORS[id] ?? [KIT.blue, KIT.blueDark];
  if (DARK_WINDOW.has(id)) slant(g, x, y, w, h, lean, darker(top, on ? 25 : 45), darker(bottom, on ? 0 : 30));
  else slant(g, x, y, w, h, lean, on ? 0xf2f6ff : 0xb4bed8, on ? 0xa8bce8 : 0x7a88aa);
  const key = `portrait_${id}`;
  if (!s.textures.exists(key)) return [g, s.add.image(x + w / 2, y + h / 2, 'ui', `head_${id}`)];
  const im = s.add.image(0, 0, key).setOrigin(0);
  const [fx, fy] = FACE_AT[id] ?? [im.width / 2, im.height / 2];
  // (het gezicht in het midden, maar het portret blijft het hele venster vullen; een smaller portret staat in het midden)
  const place = (lo: number, size: number, img: number, want: number) => img <= size ? lo + (size - img) / 2 : Phaser.Math.Clamp(want, lo + size - img, lo);
  im.setPosition(Math.round(place(x, w, im.width, x + w / 2 - fx)), Math.round(place(y, h, im.height, y + h / 2 - fy)));
  const m = s.make.graphics({}, false);
  slant(m, x, y, w, h, lean, 0xffffff);
  im.setMask(m.createGeometryMask());
  im.once(Phaser.GameObjects.Events.DESTROY, () => m.destroy());
  if (!on) im.setTint(0xc4c8d6);
  return [g, im];
}
