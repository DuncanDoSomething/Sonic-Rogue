// ---------------------------------------------------------------------------
// Knoppen met een toets erop ("Z PICK", "X BACK"). Je kunt ze aanklikken of aantikken, en de toets past zich aan:
// een letter bij het toetsenbord, de knop van je controller, en bij aanraken alleen het woord.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { controls, type Look } from '../controls';
import { KIT, bold, centerIn, slant, text } from './uiKit';

export interface KeyBtn {
  /** de toets (kleine letter, of ArrowLeft enz.) */
  k: string;
  label: string;
  /** wat een klik doet; anders wordt de toets ingedrukt */
  act?: (p: Phaser.Input.Pointer) => void;
  col?: keyof typeof COLORS;
  /** hier niet laten zien (bijv. "Z pick" bij aanraken, als je gewoon op het ding zelf tikt) */
  not?: Look[];
  /** een gouden rand, ook zonder muis of keuze: hier ligt iets voor je klaar (TRAIN met een ticket) */
  mark?: boolean;
}
export interface KeyBarOptions {
  align?: 'left' | 'center' | 'right';
  gap?: number;
  /** hoeveel het raakvlak boven en onder de knop uitsteekt */
  up?: number;
  down?: number;
  /** ruimte links en rechts van het woord samen */
  pad?: number;
}

const COLORS = {
  blue: [0x2a5af0, 0x0c2490], red: [0xe8443a, 0x8a1420], gold: [KIT.gold, KIT.goldDark], dark: [0x2c3c9c, 0x0c1250],
} as const;
const PAD_H = 15, LEAN = 4;

/** Xbox-kleuren; op een Switch-controller zijn ze wit */
const FACE: Record<string, string> = { z: '#6ae86a', x: '#ff6a5a', c: '#6ab4ff', i: '#ffd23a' };

/**
 * Tekent één toets of controllerknop met de linkerbovenhoek op (x, y): 11 px hoog, met een randje van 1 px eromheen.
 * De letters van het font zijn 7 x 7 px, dus zo staan ze er precies middenin. Geeft de breedte terug.
 */
function drawCap(s: Phaser.Scene, g: Phaser.GameObjects.Graphics, into: Phaser.GameObjects.GameObject[], x: number, y: number, k: string): number {
  const letter = (t: string, col: string, at: number, w: number) => { into.push(text(s, x + at, y + 2, t, col)); return w; };
  const arrow = k === 'ArrowLeft' ? '<' : k === 'ArrowRight' ? '>' : '';
  if (controls.look !== 'pad') {
    g.fillStyle(KIT.ink).fillRoundedRect(x - 1, y - 1, 13, 13, 3);
    g.fillStyle(KIT.paperDark).fillRoundedRect(x, y, 11, 11, 2);
    g.fillStyle(KIT.paper).fillRoundedRect(x, y, 11, 10, 2);
    return letter(arrow || k.toUpperCase(), '#1a2050', 2, 11);
  }
  const cx = x + 6.5, cy = y + 5.5;
  const round = () => { g.fillStyle(0xffffff, 0.9).fillCircle(cx, cy, 7.5); g.fillStyle(0x12141f).fillCircle(cx, cy, 6.5); };
  if (k === 'm') {
    // start: drie streepjes (Switch: een plus)
    round();
    g.fillStyle(0xffffff);
    if (controls.pad === 'nintendo') g.fillRect(x + 3, y + 5, 7, 1).fillRect(x + 6, y + 2, 1, 7);
    else for (const i of [3, 5, 7]) g.fillRect(x + 3, y + i, 7, 1);
    return 13;
  }
  if (FACE[k] && controls.pad === 'ps') {
    round();
    if (k === 'z') g.lineStyle(1.5, 0x8ab8ff).lineBetween(cx - 3, cy - 3, cx + 3, cy + 3).lineBetween(cx + 3, cy - 3, cx - 3, cy + 3);
    else if (k === 'x') g.lineStyle(1.5, 0xff7a6a).strokeCircle(cx, cy, 3);
    else if (k === 'c') g.lineStyle(1.5, 0xff9ad8).strokeRect(cx - 2.5, cy - 2.5, 5, 5);
    else g.lineStyle(1.5, 0x5ae8b8).strokeTriangle(cx, cy - 3.5, cx + 3.5, cy + 2.5, cx - 3.5, cy + 2.5);
    return 13;
  }
  const name = arrow || controls.name(k);
  if (FACE[k]) { round(); return letter(name, controls.pad === 'nintendo' ? '#ffffff' : FACE[k], 3, 13); }
  const w = name.length * 8 + 3;
  g.fillStyle(0xffffff, 0.9).fillRoundedRect(x - 1, y - 1, w + 2, 13, 4);
  g.fillStyle(0x12141f).fillRoundedRect(x, y, w, 11, 3);
  return letter(name, '#ffffff', 2, w);
}
/** Hoe breed dat wordt. */
const capWidth = (k: string) => controls.look !== 'pad' ? 11 : FACE[k] || k === 'm' ? 13 : k.startsWith('Arrow') ? 11 : controls.name(k).length * 8 + 3;

/**
 * Een losse toets op een gouden plaatje van 20 x 16, voor een knop die al een eigen plaatje heeft (de Z bij CONTINUE). Bij een controller
 * staat zijn eigen knop er, en bij aanraken niks.
 */
export function goldKey(s: Phaser.Scene, x: number, y: number, k: string) {
  const c = s.add.container(0, 0);
  const draw = () => {
    c.removeAll(true);
    if (controls.look === 'touch') return;
    const g = s.add.graphics(), bits: Phaser.GameObjects.GameObject[] = [];
    if (controls.look === 'pad') drawCap(s, g, bits, x + Math.round((20 - capWidth(k)) / 2), y + 3, k);
    else {
      bold(g, x, y, 20, 16, KIT.gold, KIT.goldDark, 4);
      bits.push(centerIn(text(s, 0, 0, k.toUpperCase(), KIT.text, 8, '#000000', 3), x, y, 20, 16, 4));
    }
    c.add([g, ...bits]);
  };
  draw();
  c.once(Phaser.GameObjects.Events.DESTROY, controls.onChange(draw));
  return c;
}

/** Een rij knoppen. `x` is de linkerkant, het midden of de rechterkant (zie align), `y` de bovenkant. */
export class KeyBar extends Phaser.GameObjects.Container {
  private g: Phaser.GameObjects.Graphics;
  private bits: Phaser.GameObjects.GameObject[] = [];
  private zones: Phaser.GameObjects.Zone[] = [];
  /** de knoppen die er nu staan, met hun plek */
  private spots: Array<{ b: KeyBtn; x: number; w: number }> = [];
  private over = -1;
  /** de knop die met de pijltjes gekozen is (goud omrand, net als met de muis eroverheen); -1 = geen */
  private sel = -1;
  private sig = '';
  /** de gloed om een gemarkeerde knop (mark), en zijn ademhaling */
  private glow?: Phaser.GameObjects.Graphics;
  private breath?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, x: number, y: number, private btns: KeyBtn[], private o: KeyBarOptions = {}) {
    super(scene, x, y);
    scene.add.existing(this);
    this.g = scene.add.graphics();
    this.add(this.g);
    const off = controls.onChange(() => this.layout(true));
    this.once(Phaser.GameObjects.Events.DESTROY, () => { off(); this.breath?.remove(); });
    this.layout();
  }

  /** Andere knoppen (of een ander woord erop); doet niks als er niks verandert. */
  set(btns: KeyBtn[]) { this.btns = btns; this.layout(); return this; }
  /** Staat stil als de camera beweegt (de raakvlakken moeten dat ook weten). */
  fix() { this.setScrollFactor(0); this.zones.forEach(z => z.setScrollFactor(0)); return this; }
  /** Een knop kiezen met de pijltjes (goud omrand); -1 = geen. */
  focus(i: number) { this.sel = i; this.paint(); return this; }
  /** De gekozen knop indrukken (wat een klik doet). */
  pressFocused() {
    const b = this.spots[this.sel]?.b;
    if (!b) return;
    if (b.act) b.act(this.scene.input.activePointer); else controls.press(b.k);
  }
  /** De ruimte die de knoppen innemen. */
  get span() { return this.spots.reduce((n, s) => Math.max(n, s.x + s.w), 0) - Math.min(0, ...this.spots.map(s => s.x)); }

  private layout(force = false) {
    const seen = this.btns.filter(b => !b.not?.includes(controls.look));
    const sig = seen.map(b => `${b.k}|${b.label}|${b.col}|${b.mark ? 1 : 0}`).join();
    // (de functies kunnen wel nieuw zijn)
    if (!force && sig === this.sig) { this.spots.forEach((s, i) => { s.b = seen[i]; }); return; }
    this.sig = sig;
    this.bits.forEach(b => b.destroy());
    this.bits = [];
    this.over = -1;
    const gap = this.o.gap ?? 6;
    let x = 0;
    this.spots = seen.map(b => {
      // (bij aanraken wat breder)
      const w = this.inner(b) + (this.o.pad ?? 10) + 2 * LEAN + (controls.look === 'touch' ? 12 : 0);
      const s = { b, x, w };
      x += w + gap;
      return s;
    });
    const total = x - gap, shift = this.o.align === 'right' ? -total : this.o.align === 'center' ? -Math.round(total / 2) : 0;
    this.spots.forEach(s => { s.x += shift; });
    this.paint();
    const up = this.o.up ?? 6, down = this.o.down ?? 6;
    this.spots.forEach((s, i) => {
      const z = this.zones[i] ?? this.zone(i);
      z.setPosition(s.x - gap / 2, -up).setSize(s.w + gap + 2, PAD_H + up + down);
      if (z.input) z.input.enabled = true;
    });
    this.zones.slice(this.spots.length).forEach(z => { if (z.input) z.input.enabled = false; });
  }

  /** breedte van wat er op een knop staat: de toets en het woord (een letter is 7 px breed, met 1 px ertussen) */
  private inner(b: KeyBtn) { return (controls.look === 'touch' || !b.k ? 0 : capWidth(b.k) + 5) + b.label.length * 8 - 1; }

  /** (de raakvlakken blijven staan als de rij verandert: een nieuwe doet pas een frame later mee) */
  private zone(i: number) {
    const z = this.scene.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerover', () => { this.over = i; this.paint(); });
    z.on('pointerout', () => { if (this.over === i) { this.over = -1; this.paint(); } });
    z.on('pointerdown', (p: Phaser.Input.Pointer) => { const b = this.spots[i]?.b; if (!b) return; if (b.act) b.act(p); else controls.press(b.k); });
    z.setScrollFactor(this.scrollFactorX, this.scrollFactorY);
    this.zones[i] = z;
    this.add(z);
    return z;
  }

  private paint() {
    if (!this.scene) return;
    const g = this.g.clear();
    this.bits.forEach(b => b.destroy());
    this.bits = [];
    this.spots.forEach(({ b, x, w }, i) => {
      const [top, bottom] = COLORS[b.col ?? 'blue'], on = this.over >= 0 ? i === this.over : i === this.sel, dark = b.col === 'gold';
      // het schuine vlak loopt onderaan van x tot x + w - LEAN, en bovenaan LEAN verder naar rechts
      // (gekozen of de muis erop: een gouden rand; een gouden knop krijgt een witte, anders zie je hem niet)
      slant(g, x - 2, -2, w - LEAN + 4, PAD_H + 4, LEAN, on ? (b.col === 'gold' ? KIT.paper : KIT.gold) : b.mark ? KIT.gold : KIT.ink);
      slant(g, x, 0, w - LEAN, PAD_H, LEAN, top, bottom);
      g.fillStyle(0xffffff, 0.35).fillRect(x + LEAN + 1, 1, w - LEAN - 3, 1);
      // inhoud precies in het midden: letters van 7 hoog en een toets van 11 hoog in een knop van 15
      let tx = x + Math.round((w - this.inner(b)) / 2);
      if (controls.look !== 'touch' && b.k) tx += drawCap(this.scene, g, this.bits, tx, 2, b.k) + 5;
      // (een rand duwt de letters zelf 2 px naar rechts en omlaag)
      this.bits.push(dark ? text(this.scene, tx, 4, b.label, KIT.textInk) : text(this.scene, tx - 2, 2, b.label, KIT.text, 8, '#000000', 3));
    });
    this.add(this.bits);
    this.breathe();
    // (de raakvlakken bovenop)
    this.zones.forEach(z => this.bringToTop(z));
  }

  /**
   * Een gemarkeerde knop ademt (Duncan, 19 dec 2026: TRAIN met een ticket): om zijn gouden rand een zachte gouden gloed die
   * langzaam aan en uit gaat. Geen knipperen: hij gaat nooit helemaal uit en wisselt in ruim een seconde.
   */
  private breathe() {
    const marked = this.spots.filter(s => s.b.mark);
    if (!marked.length) {
      this.breath?.remove();
      this.glow?.destroy();
      this.glow = this.breath = undefined;
      return;
    }
    if (!this.glow) {
      this.glow = this.scene.add.graphics();
      this.addAt(this.glow, 0);
      this.breath = this.scene.tweens.add({ targets: this.glow, alpha: { from: 0.25, to: 1 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.glow.clear();
    // (achter de knop: alleen de 3 px buiten zijn rand zie je, buiten zacht en binnen fel)
    for (const { x, w } of marked) {
      slant(this.glow, x - 5, -5, w - LEAN + 10, PAD_H + 10, LEAN, KIT.gold, KIT.gold, 0.35);
      slant(this.glow, x - 4, -4, w - LEAN + 8, PAD_H + 8, LEAN, 0xfff07a, 0xffc020, 0.8);
    }
  }
}

export const keyBar = (s: Phaser.Scene, x: number, y: number, btns: KeyBtn[], o?: KeyBarOptions) => new KeyBar(s, x, y, btns, o);

/** Veelgebruikt: de rode knop om terug te gaan. */
export const BACK: KeyBtn = { k: 'x', label: 'BACK', col: 'red' };

/** Pijltje terug (11 x 8). */
const ARROW = ['...##......', '..###......', '.########..', '##########.', '.########## '.trim(), '..###...###', '...##...##.', '.....#####.'];

/**
 * Klein knopje met een pijltje terug, voor in de hoek van een kader. (x, y) is de linkerbovenhoek; `hit` steekt er links, boven,
 * rechts en onder omheen. `flat`: een recht glazen vakje, voor in een glazen kader (anders schuin, zoals de Heroes-vensters).
 * `wide`: breder en hoger, voor op de rand van een venster.
 */
export function backArrow(s: Phaser.Scene, x: number, y: number, act: () => void, hit: [number, number, number, number] = [6, 6, 6, 6], flat = false, wide = 0) {
  const w = wide || (flat ? 22 : 25), h = wide ? 16 : flat ? 13 : 12, lean = wide ? 5 : 3, ax = Math.round((w - 3 + lean - 11) / 2) + (wide ? 0 : 1), ay = Math.floor((h - 8) / 2), c = s.add.container(x, y), g = s.add.graphics();
  const draw = (on: boolean) => {
    g.clear();
    if (flat) {
      // zelfde rand, verloop en streepjes als het kader eromheen (sonicPanel)
      g.fillStyle(on ? KIT.gold : KIT.navy).fillRect(1, 0, w - 2, h).fillRect(0, 1, w, h - 2);
      g.fillGradientStyle(KIT.glassTop, KIT.glassTop, KIT.glassBottom, KIT.glassBottom, 1).fillRect(1, 1, w - 2, h - 2);
      g.fillStyle(0xffffff, 0.3).fillRect(2, 1, w - 4, 1).fillStyle(KIT.cyan, 0.75).fillRect(1, h - 2, w - 2, 1);
      ARROW.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') g.fillStyle(on ? 0xffffff : 0xc8d0ff).fillRect(5 + i, 2 + j, 1, 1); }));
      return;
    }
    if (wide) slant(g, -2, -2, w + 1, h + 4, lean, on ? KIT.gold : KIT.ink);
    else slant(g, -1, -1, w - 3 + 2, h + 2, lean, on ? KIT.gold : KIT.navy);
    slant(g, 0, 0, w - 3, h, lean, wide ? 0x3aa8f0 : KIT.glassTop, wide ? 0x0a4a9a : KIT.glassBottom);
    g.fillStyle(0xffffff, 0.35).fillRect(lean + 1, 1, w - 6, 1);
    ARROW.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') g.fillStyle(0xffffff).fillRect(ax + i, ay + j, 1, 1); }));
  };
  draw(false);
  const z = s.add.zone(-hit[0], -hit[1], w + hit[0] + hit[2], h + hit[1] + hit[3]).setOrigin(0).setInteractive({ useHandCursor: true });
  z.on('pointerover', () => draw(true)).on('pointerout', () => draw(false)).on('pointerdown', act);
  return c.add([g, z]).setName('backArrow');
}

/** Klein knipperend toetsje in de hoek van een tekstvak ("Z" = verder); bij aanraken een pijltje. (x, y) is de rechteronderhoek. */
export function nextMark(s: Phaser.Scene, x: number, y: number) {
  const c = s.add.container(x - 12, y - 12), g = s.add.graphics();
  const bits: Phaser.GameObjects.GameObject[] = [];
  const draw = () => {
    g.clear();
    bits.splice(0).forEach(b => b.destroy());
    if (controls.look === 'touch') g.fillStyle(KIT.ink).fillTriangle(0, 2, 13, 2, 6.5, 11).fillStyle(KIT.gold).fillTriangle(2.5, 3.5, 10.5, 3.5, 6.5, 9);
    else drawCap(s, g, bits, 0, 0, 'z');
    c.add(bits);
  };
  c.add(g);
  draw();
  c.once(Phaser.GameObjects.Events.DESTROY, controls.onChange(draw));
  return c;
}

/** Een los tekstje dat meeverandert met waar je mee speelt. */
export function liveText<T extends Phaser.GameObjects.Text>(t: T, get: () => string) {
  t.setText(get());
  t.once(Phaser.GameObjects.Events.DESTROY, controls.onChange(() => t.setText(get())));
  return t;
}
