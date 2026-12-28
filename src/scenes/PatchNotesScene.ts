// ---------------------------------------------------------------------------
// PATCH NOTES (op het startscherm): wat er nieuw is sinds de vorige versie op de site. De teksten staan in data/patchNotes.ts.
// Een showcase in drie tabs (Duncan koos mock-up C, 28 dec 2026): NEW met elke nieuwe boss groot in zijn eigen zone en onderaan
// de zones met hun wave, CHANGED met kaartjes in drie kolommen, en FIXED met twee lijstjes. De eindbaas is een raadsel.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { PATCH, type PatchBoss, type PatchCard, type PatchNumber } from '../data/patchNotes';
import { RELICS } from '../data/relics';
import { ZONES } from '../data/zones';
import { BACKDROPS } from './Backdrop';
import { BOSS_PLATFORM, MACHINES } from './eggBosses';
import { BACK, keyBar } from './keyBar';
import { RICH, richText, textWidth } from './richText';
import { KIT, bold, bottomBar, centerIn, glyphTop, middleIn, slant, text, titleBanner } from './uiKit';
import { backdropOf, liveZone, zoneArt, zoneArtHalf } from './zoneCards';

const W = 480, H = 270;
const TABS = ['NEW', 'CHANGED', 'FIXED'];
const TAB = { x: 228, y: 16, step: 82, w: 70, h: 16 };
/** NEW: de foto van de boss, en ernaast het vak met uitleg (het helt net zo) */
const BIG = { x: 16, y: 54, w: 240, h: 132, lean: 12 }, SIDE = { x: 276, w: 186 };
/** NEW: de rij zones onderaan */
const STRIP = { x: 11, y: 201, step: 46, w: 38, h: 24, lean: 5 };
/** CHANGED: de kolommen (x, breedte), precies zo breed als hun langste regel */
const COLS: Array<[number, number]> = [[9, 139], [155, 151], [313, 155]];

/** Welk stuk van het gevecht (480 x 222) er in de foto past (linksboven). Bij de eindbaas de ruimte, met de horizon van de aarde onderin (zoveel pixels vanaf de bovenkant). */
const VIEW = { boss: { x: 224, y: 26 }, final: { x: 114, y: -43 } }, HORIZON = 123;
/** Waar het platform staat, net als in het gevecht. Dat van de Egg Hammer Tank II staat hoger en verder naar rechts: links hangt zijn hamer, en zijn lange naam staat eronder. */
const SPOT = { boss: { x: 352, y: 144 }, tank: { x: 366, y: 131 } };
/** Zijn hamer en de ketting, vanaf zijn wielen (in het gevecht is zijn platform breder, want daar kan de hamer erop vallen). */
const MALLET = [-86, -36], CHAIN = [[-15, -45], [-26, -41], [-38, -41], [-50, -45], [-61, -53]];
/** Hoe een machine op de foto staat: de Egg Hammer 3 met zijn hamer al omhoog, de Egg Totem zonder schijven, Eggman boven op de Egg Cube. */
const POSE: Record<string, string> = { route99: 'idle1', musicplant: 'idle0', toy: 'idleopen' };
/** Een zone in het klein (linksboven van het stuk): het plaatje van de tv's in de Sonic Factory, of een stuk van zijn achtergrond (2 = op halve grootte). */
const TILE: Record<string, [number, number, number?]> = {
  leafforest: [126, 64, 1], musicplant: [58, 40, 1], iceparadise: [38, 24, 2], hotcrater: [25, 20, 2], skycanyon: [75, 2, 2], final: [58, 6, 1],
};

export class PatchNotesScene extends Phaser.Scene {
  private from = 'Title';
  private tab = 0;
  /** de gekozen boss of het gekozen kaartje, en de kolom bij CHANGED */
  private pick = 0;
  private col = 0;
  /** staat de keuze bovenin, op de tabs? */
  private onTabs = false;
  private tabG!: Phaser.GameObjects.Graphics;
  private tabT: Phaser.GameObjects.Text[] = [];
  private layer!: Phaser.GameObjects.Container;
  /** de vorm van de foto en van de rij zones (al het andere valt weg) */
  private masks: Phaser.GameObjects.Graphics[] = [];
  /** zet het bewegende level in de foto stil */
  private stopLevel?: () => void;

  constructor() { super('PatchNotes'); }

  init(data: { from?: string }) { this.from = data?.from ?? 'Title'; }

  create() {
    this.tab = this.pick = this.col = 0;
    this.onTabs = false;
    this.tabT = [];
    this.masks = [];
    this.stopLevel = undefined;
    this.add.rectangle(0, 0, W, H, 0x05061a).setOrigin(0).setInteractive();
    titleBanner(this, 'PATCH NOTES', KIT.blue, KIT.blueDark, -16, 8, 16);
    this.tabG = this.add.graphics();
    TABS.forEach((name, i) => {
      this.tabT.push(text(this, 0, 0, name));
      this.add.zone(TAB.x - 2 + i * TAB.step, 6, TAB.step, 36).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.go(i));
    });
    this.layer = this.add.container(0, 0);
    const bar = bottomBar(this, PATCH.name, '', 248);
    text(this, bar.l.x + bar.l.width + 14, bar.l.y, PATCH.date, KIT.textInk);
    keyBar(this, W - 12, 253, [{ ...BACK, act: () => this.close() }], { align: 'right', up: 8 });
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e.key.toLowerCase()));
    this.draw();
  }

  /** Net als in OPTIONS: omhoog vanaf de bovenste rij kom je op de tabs, daar wisselen links en rechts. Z bladert, zoals in How to Play. */
  private onKey(k: string) {
    const dx = ['arrowleft', 'a'].includes(k) ? -1 : ['arrowright', 'd'].includes(k) ? 1 : 0;
    const dy = ['arrowup', 'w'].includes(k) ? -1 : ['arrowdown', 's'].includes(k) ? 1 : 0;
    const ok = ['z', 'enter', ' '].includes(k);
    if (['x', 'escape', 'backspace'].includes(k)) { this.close(); return; }
    if (this.onTabs) {
      if (dx) this.go(Phaser.Math.Wrap(this.tab + dx, 0, TABS.length), true);
      else if ((dy > 0 || ok) && this.tab < 2) { this.onTabs = false; audio.sfx('cursormove'); this.draw(); }
      return;
    }
    if (this.tab === 0) {
      if (dx || ok) this.choose(Phaser.Math.Wrap(this.pick + (dx || 1), 0, PATCH.bosses.length));
      else if (dy < 0) this.toTabs();
      return;
    }
    const cards = () => PATCH.changed[this.col].cards.length;
    if (dx) { this.col = Phaser.Math.Wrap(this.col + dx, 0, PATCH.changed.length); this.choose(Math.min(this.pick, cards() - 1)); }
    else if (dy < 0 && !this.pick) this.toTabs();
    else if (dy) this.choose(Phaser.Math.Wrap(this.pick + dy, 0, cards()));
  }
  private toTabs() { this.onTabs = true; audio.sfx('cursormove'); this.draw(); }
  private go(i: number, keys = false) {
    if (i === this.tab) return;
    this.tab = i;
    this.pick = this.col = 0;
    // (bij FIXED valt er niks te kiezen, dus daar blijf je op de tabs)
    this.onTabs = keys || i === 2;
    audio.sfx('cursormove');
    this.draw();
  }
  private choose(i: number) { this.pick = i; this.onTabs = false; audio.sfx('cursormove'); this.draw(); }

  private close() {
    audio.sfx('back');
    this.wipe();
    this.input.keyboard!.removeAllListeners();
    this.scene.resume(this.from);
    this.scene.stop();
  }

  // ---------------------------------------------------------------- tekenen
  private put<T extends Phaser.GameObjects.GameObject>(o: T): T { this.layer.add(o); return o; }
  private hit(x: number, y: number, w: number, h: number, act: () => void) {
    return this.put(this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', act));
  }
  /** Een vorm waar plaatjes binnen blijven. */
  private shape(draw: (g: Phaser.GameObjects.Graphics) => void) {
    const g = this.make.graphics({}, false);
    draw(g);
    this.masks.push(g);
    return g.createGeometryMask();
  }
  /** Alles van de vorige pagina weg (eerst het bewegende level stil, dan pas de sprites). */
  private wipe() {
    this.stopLevel?.();
    this.stopLevel = undefined;
    this.tweens.killTweensOf(this.layer.list);
    this.layer.removeAll(true);
    this.masks.splice(0).forEach(g => g.destroy());
  }
  private draw() {
    this.wipe();
    const g = this.tabG.clear();
    this.tabT.forEach((t, i) => {
      const x = TAB.x + 1 + i * TAB.step, { y, w, h } = TAB, on = i === this.tab;
      if (on && this.onTabs) { slant(g, x - 5, y - 5, w + 10, h + 10, 8, KIT.ink); slant(g, x - 4, y - 4, w + 8, h + 8, 8, KIT.paper); }
      slant(g, x - 2, y - 2, w + 4, h + 4, 7, KIT.ink);
      slant(g, x, y, w, h, 6, on ? 0xffe060 : KIT.glassTop, on ? KIT.goldDark : KIT.glassBottom);
      centerIn(t.setColor(on ? KIT.textInk : KIT.text), x, y, w, h, 6);
    });
    if (this.tab === 0) this.drawNew(); else if (this.tab === 1) this.drawChanged(); else this.drawFixed();
  }

  /** NEW: de boss groot in zijn eigen zone, wat hij doet, en onderaan alle nieuwe bosses. */
  private drawNew() {
    const boss = PATCH.bosses[this.pick], { x, y, w, h, lean } = BIG, g = this.put(this.add.graphics());
    // de uitleg
    bold(g, SIDE.x, y, SIDE.w, h, 0x16206a, 0x080c30, lean);
    slant(g, SIDE.x + lean - 2, y, SIDE.w, 20, 2, KIT.red, KIT.redDark);
    g.fillStyle(0xffffff, 0.3).fillRect(SIDE.x + lean, y + 1, SIDE.w - 1, 1);
    g.fillStyle(KIT.ink).fillRect(SIDE.x + lean - 2, y + 20, SIDE.w, 2);
    const zone = ZONES.find(z => z.id === boss.zone)?.name;
    this.put(centerIn(text(this, 0, 0, `WAVE ${boss.wave}${zone ? `, ${zone.toUpperCase()}` : ''}`, KIT.text, 8, '#000000', 3), SIDE.x + lean - 2, y, SIDE.w, 20, 2));
    richText(this, SIDE.x + 14, y + 32, boss.text, 21, 13, '#ffffff', this.layer);
    // de foto, met een gouden rand
    slant(g, x - 4, y - 4, w + 8, h + 8, lean, KIT.ink);
    slant(g, x - 3, y - 3, w + 6, h + 6, lean, KIT.gold, KIT.goldDark);
    slant(g, x - 1, y - 1, w + 2, h + 2, lean, KIT.ink);
    this.photo(boss);
    this.hit(x, y, w + lean, h - 12, () => this.choose(Phaser.Math.Wrap(this.pick + 1, 0, PATCH.bosses.length)));
    // de naam op een gouden plaatje over de onderrand
    const n = this.put(this.add.graphics()), nw = Math.max(64, boss.name.length * 8 + 26), ny = y + h - 11;
    slant(n, 6, ny - 2, nw + 4, 21, 7, KIT.ink);
    slant(n, 8, ny, nw, 17, 6, KIT.gold, KIT.goldDark);
    this.put(centerIn(text(this, 0, 0, boss.name, KIT.textInk), 8, ny, nw, 17, 6));
    this.drawStrip();
  }

  /** Het echte level (dat beweegt) met de machine op zijn platform, zoals in het gevecht. */
  private photo(boss: PatchBoss) {
    const { x, y, w, h, lean } = BIG, view = boss.zone === 'final' ? VIEW.final : VIEW.boss, ox = x - view.x, oy = y - view.y;
    const mask = this.shape(m => slant(m, x, y, w, h, lean, 0xffffff));
    const level = this.put(this.add.container(0, 0));
    this.stopLevel = liveZone(this, boss.zone, level, [[x + lean, y], [x + lean + w, y], [x + w, y + h], [x, y + h]], ox, oy);
    if (boss.zone === 'final') { this.riddle(x + (w + lean) / 2); return; }
    const m = MACHINES[boss.zone], tank = boss.zone === 'leafforest', st = BACKDROPS[backdropOf(boss.zone)].platform;
    const spot = tank ? SPOT.tank : SPOT.boss, p = { x: spot.x - (m.dx ?? 0), y: spot.y, w: m.wide ?? BOSS_PLATFORM.w, h: BOSS_PLATFORM.h };
    const floor = this.put(this.add.graphics()).setMask(mask);
    floor.fillStyle(st.shadow, 0.45).fillEllipse(ox + p.x, oy + p.y + 3, p.w + 10, p.h + 6);
    floor.fillStyle(st.side).fillEllipse(ox + p.x, oy + p.y, p.w, p.h);
    floor.fillStyle(st.top).fillEllipse(ox + p.x, oy + p.y - 3, p.w - 8, p.h - 7);
    const add = (at: { x: number; y: number }, frame: string, scale = 1) => {
      const spr = this.put(this.add.sprite(ox + at.x + 40, oy + at.y, 'eggbosses', frame)).setScale(scale).setMask(mask);
      // (hij komt aangereden)
      this.tweens.add({ targets: spr, x: ox + at.x, duration: 240, ease: 'Cubic.easeOut' });
      return spr;
    };
    // (de tank staat iets verder naar achteren, dan blijven zijn wielen op het gras)
    const at = { x: p.x, y: p.y + (tank ? 0 : m.dy) - (m.hover ?? 0) };
    if (tank) {
      for (const [dx, dy] of CHAIN) add({ x: at.x + dx, y: at.y + dy }, 'eb_fx_chain');
      add({ x: at.x + MALLET[0], y: at.y + MALLET[1] }, 'eb_mallet_idle_0');
    }
    const spr = add(at, 'eb_fx_chain', m.scale).play(`eb_${m.key}_${POSE[boss.zone] ?? 'idle'}`);
    if (m.hover) this.tweens.add({ targets: spr, y: spr.y - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /**
   * De eindbaas: alleen zijn omtrek, zijn kroon en het glas van zijn raam, met een rode gloed die rustig ademt (tools/build_patch_art.py).
   * Hij komt op van achter de horizon.
   */
  private riddle(cx: number) {
    const { x, y, w, h, lean } = BIG, top = y - 41, low = lean * HORIZON / h;
    const mask = this.shape(m => slant(m, x + lean - low, y, w, HORIZON, low, 0xffffff));
    const parts = ['patch_secret_glow', 'patch_secret', 'patch_secret_lit'].map(k => this.put(this.add.image(cx, top + 40, k)).setOrigin(0.5, 0).setScale(2).setMask(mask));
    this.tweens.add({ targets: parts, y: top, duration: 420, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: [parts[0], parts[2]], alpha: 0.6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** De zones onderaan, met de wave eronder. Bosses die op dezelfde wave kunnen komen staan samen boven een streepje. */
  private drawStrip() {
    const { x, y, step, w, h, lean } = STRIP, g = this.put(this.add.graphics()), all = PATCH.bosses, X = (i: number) => x + i * step;
    const mask = this.shape(m => all.forEach((_, i) => slant(m, X(i), y, w, h, lean, 0xffffff)));
    all.forEach((b, i) => {
      const on = i === this.pick && !this.onTabs, tx = X(i);
      if (on) { slant(g, tx - 4, y - 4, w + 8, h + 8, lean + 1, KIT.ink); slant(g, tx - 3, y - 3, w + 6, h + 6, lean + 1, KIT.gold); }
      slant(g, tx - 1, y - 1, w + 2, h + 2, lean, KIT.ink);
      const [sx, sy, half] = TILE[b.zone] ?? [21, 0], key = half === 2 ? zoneArtHalf(this, b.zone) : half ? zoneArt(this, b.zone) : `factory_icon_${b.zone}`;
      const im = this.put(this.add.image(tx - sx, y - sy, key)).setOrigin(0).setCrop(sx, sy, w + lean, h).setMask(mask);
      if (!on) im.setTint(0xa8a8c0);
      if (b.zone === 'final') this.put(centerIn(text(this, 0, 0, '?', on ? KIT.textGold : KIT.text, 16, '#000000', 3), tx, y, w, h, lean));
      this.hit(tx - 2, y - 4, step, 48, () => this.choose(i));
    });
    for (let i = 0; i < all.length;) {
      let j = i;
      while (all[j + 1]?.wave === all[i].wave) j++;
      const x0 = X(i), x1 = X(j) + w, on = this.pick >= i && this.pick <= j, mid = (x0 + x1) / 2, ly = y + h + 11;
      if (j > i) {
        g.fillStyle(on ? KIT.gold : 0x5a68b0).fillRect(x0 + 2, ly, mid - 14 - x0, 1).fillRect(mid + 12, ly, x1 - mid - 14, 1);
        g.fillRect(x0 + 2, ly - 3, 1, 3).fillRect(x1 - 3, ly - 3, 1, 3);
      }
      this.put(centerIn(text(this, 0, 0, String(all[i].wave), on ? KIT.textGold : '#a8b4e8'), x0, y + h + 6, x1 - x0, 11));
      i = j + 1;
    }
  }

  /** CHANGED: kaartjes in drie kolommen, met de uitleg van het gekozen kaartje eronder. */
  private drawChanged() {
    const g = this.put(this.add.graphics());
    PATCH.changed.forEach((ct, c) => {
      const [x, w] = COLS[c];
      bold(g, x + 1, 47, w - 2, 15, ct.color[0], ct.color[1], 6);
      this.put(centerIn(text(this, 0, 0, ct.name, KIT.text, 8, '#000000', 3), x + 1, 47, w - 2, 15, 6));
      ct.cards.forEach((card, i) => {
        const y = 69 + i * 28, on = !this.onTabs && c === this.col && i === this.pick, col = on ? KIT.textGold : KIT.text, tx = x + 28;
        if (on) { slant(g, x - 4, y - 4, w + 8, 32, 5, KIT.ink); slant(g, x - 3, y - 3, w + 6, 30, 5, KIT.gold); }
        slant(g, x - 1, y - 1, w + 2, 26, 4, KIT.ink);
        slant(g, x, y, w, 24, 4, on ? 0x2a4ad0 : 0x18227a, on ? 0x10206a : 0x0a0e38);
        this.icon(g, card, x + 4, y + 3, 17);
        if (card.numbers) {
          // (van een "was > nu" past er één op het kaartje, van de losse verschillen twee)
          this.put(text(this, tx, y + 3, card.name, col));
          let cx = tx;
          for (const n of card.numbers.slice(0, card.numbers[0].was ? 1 : 2)) cx += this.number(cx, y + 14, n, true) + 8;
        } else card.name.split(' ').forEach((t, r, a) => this.put(text(this, tx, y + (a.length > 1 ? 3 + r * 11 : 8), t, col)));
        this.hit(x - 2, y - 2, w + 8, 28, () => this.point(c, i)).on('pointerover', () => this.point(c, i));
      });
    });
    const card = PATCH.changed[this.col].cards[this.pick];
    bold(g, 12, 212, 450, 29, 0x16206a, 0x080c30, 6);
    this.put(glyphTop(text(this, 25, 0, card.name, KIT.textGold, 8, '#000000', 3), 217));
    if (card.numbers) {
      let cx = 456 - card.numbers.reduce((sum, n) => sum + this.numberWidth(n) + 14, -14);
      for (const n of card.numbers) cx += this.number(cx, 217, n) + 14;
    }
    richText(this, 26, 229, card.text, 54, 11, '#ffffff', this.layer);
  }
  /** Met de muis: het kaartje waar je op staat (blijft staan als je eraf gaat). */
  private point(c: number, i: number) {
    if (c === this.col && i === this.pick && !this.onTabs) return;
    this.col = c;
    this.choose(i);
  }

  /** Het hoofd of de relic van een kaartje, in een schuin vakje. */
  private icon(g: Phaser.GameObjects.Graphics, card: PatchCard, x: number, y: number, size: number) {
    slant(g, x - 2, y - 2, size + 4, size + 4, 4, KIT.ink);
    slant(g, x, y, size, size, 4, 0x3a4ab0, 0x141c60);
    g.fillStyle(0xffffff, 0.3).fillRect(x + 5, y + 1, size - 4, 1);
    const [key, frame] = card.relic ? RELICS[card.relic].icon : ['ui', `head_${card.head}`], cx = x + size / 2 + 2, cy = y + size / 2;
    const im = this.put(key === 'shard' ? this.add.image(cx, cy, 'emeralds', 'emerald_green_0') : this.add.image(cx, cy, key, frame));
    im.setScale(Math.min(1, (size - 6) / Math.max(im.width, im.height)));
  }

  /** "MAX HP -50% > -15%": het label in cyaan, wat het was grijs, wat het nu is groen (beter) of oranje. Geeft de breedte terug. */
  private number(x: number, y: number, n: PatchNumber, short = false): number {
    const label = (short && n.short) || n.label;
    let cx = x;
    const put = (t: string, color: string) => { this.put(text(this, cx, y, t, color)); cx += textWidth(t); };
    if (label) { put(label, RICH.stat); cx += 6; }
    if (n.was) {
      put(n.was, '#8a94b4');
      cx += 3;
      this.put(this.add.graphics()).fillStyle(0xffffff).fillTriangle(cx, y, cx, y + 7, cx + 5, y + 3.5);
      cx += 9;
    }
    put(n.now, n.good ? RICH.good : RICH.bad);
    return cx - x;
  }
  private numberWidth(n: PatchNumber) { return (n.label ? textWidth(n.label) + 6 : 0) + (n.was ? textWidth(n.was) + 12 : 0) + textWidth(n.now); }

  /** FIXED: wat er gemaakt is, en de kleine extra's. */
  private drawFixed() {
    const g = this.put(this.add.graphics());
    let y = 47;
    for (const { name, color, lines } of PATCH.fixed) {
      const h = 25 + lines.length * 13;
      bold(g, 6, y, 456, h, 0x16206a, 0x080c30, 5);
      slant(g, 11, y, 456, 16, 1, color[0], color[1]);
      g.fillStyle(0xffffff, 0.3).fillRect(12, y + 1, 454, 1);
      g.fillStyle(KIT.ink).fillRect(11, y + 16, 456, 2);
      this.put(middleIn(text(this, 22, 0, name, KIT.text, 8, '#000000', 3), y, 16));
      lines.forEach((line, i) => {
        // een vinkje ervoor
        const ly = y + 23 + i * 13;
        g.fillStyle(KIT.ink).fillRect(16, ly - 2, 11, 11);
        g.fillStyle(color[0]).fillRect(17, ly - 1, 9, 9);
        g.lineStyle(2, 0xffffff).beginPath().moveTo(19, ly + 3.5).lineTo(21, ly + 6).lineTo(25, ly + 1).strokePath();
        richText(this, 36, ly, line, 52, 12, '#ffffff', this.layer);
      });
      y += h + 6;
    }
  }
}
