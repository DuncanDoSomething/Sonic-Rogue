// ---------------------------------------------------------------------------
// Tails in de Sonic Factory aan het begin van een run: de start-relic (Duncan, 19 dec 2026; docs/design/hub.md).
// - Hij zweeft en zwaait naast de draaiende goal ring uit Sonic Rush, op je pad van de spawn naar de rest van de kamer.
// - Kom je bij hem (of klik je hem of de ring aan; met aanraken begint het vanzelf), dan blijft Sonic staan, landt Tails
//   en juicht hij, en kies je je relic in een venster bovenin. De hub blijft eronder zichtbaar. Geen BACK: je moet kiezen.
// - Na de keuze wordt de ring gepakt: een witte flits en fonkels (de relic komt er niet uit; Duncan: "als je de ring
//   gwn oppakt en hij wegflitst is dat perfect"). NEW RELIC! komt even in beeld, dan vertelt Tails waar alles is (wat de
//   chao later vertelt; alleen de eerste keer, daarna "good luck") en vliegt hij weg. De chao komt pas bij het volgende
//   bezoek (Duncan, 19 dec 2026).
// - Zolang hij wacht wipt er een pijltje boven hem (het SA3-pijltje van de monitors, omgekeerd): hier moet je heen, of klik.
// Staan: zijn ACHTERSTE voet op de vloer, net als Sonic (in zijn sprites staat die 1 px hoger dan de voorste). Sprites:
// tools/build_tails_hub.py (staan, juichen, vliegen), tails_wave (zwaaien, uit Duncans GIF), de ring in 'rankfx'.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import room from '../assets/factory/room.json';
import { audio } from '../audio';
import { by, onlyPicks } from '../controls';
import { randomStarter, type RelicDef } from '../data/relics';
import { keyBar, liveText, type KeyBar } from './keyBar';
import { richText, wrapChars } from './richText';
import { KIT, bold, centerIn, relicColors, slab, slant, text } from './uiKit';

const W = 480;
const FLOOR = room.floor;
/**
 * Waar Tails staat. Zijn achterste voet staat op de vloer (SINK 1 + de 2 lege rijen onderin de cel = vloer + 3, net als
 * Sonic). Zwevend hangt hij 4 px verder, zodat zijn ogen niet verspringen als hij landt.
 */
export const TAILS_X = 592;
const HOVER_X = TAILS_X + 4, HOVER = 14, STAND_Y = FLOOR + 3;
/** de ring is 42 px in een cel van 48 (linksboven): zijn midden en onderkant als origin, en hij zweeft 4 px boven de vloer */
const RING_X = 550, RING_Y = FLOOR - 4, RING_MID = RING_Y - 21;
/** het pijltje: net boven zijn hoofd als hij zweeft (de zwaai-cel is 39 hoog) */
const ARROW_Y = FLOOR - HOVER - 39 - 12;
/** hier blijft Sonic staan als hij naar Tails loopt (een band over de hele hoogte: overheen springen kan niet) */
export const TAILS_REACH = TAILS_X + 36;
/** wat Tails vertelt voor hij wegvliegt (de eerste keer, in plaats van de chao) */
// (de training is bij het eerste bezoek nog dicht: die gaat na zone 1 open, dan vertelt de chao het)
const tailsPages = () => [
  'Take the {s}spring{/} up to the {n}zone monitors{/}, Sonic! The {n}TRAINING{/} opens after your first zone.',
  `In a hurry? ${by('Click', 'Press', 'Tap')} {n}ZONES{/} up top. Good luck!`,
];
/**
 * De uitleg krijg je één keer (Duncan: een roguelite speel je vaak opnieuw); daarna zegt Tails alleen nog dit. Onthouden
 * in localStorage, los van de Tails-tips (die staan bij veel spelers uit, en dit hoort bij de hub).
 */
const SHORT = ['Good luck out there, {s}Sonic{/}!'];
const INTRO_KEY = 'sonic-rogue-tails-intro';
const introSeen = () => { try { return localStorage.getItem(INTRO_KEY) === '1'; } catch { return false; } };
const markIntro = () => { try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* geen opslag: dan de volgende keer weer */ } };
/** fonkels rond de ring als je hem pakt */
const SPARKS = [[-17, -14], [15, -11], [-12, 12], [14, 15], [0, -23], [-21, 2], [21, 0], [2, 21]];
/** de kaarten pas na deze tijd (de stap waarmee je aankwam telt niet als keuze) */
const HOLD = 350;

export interface StartRelic {
  /** de keuze: een Speed-, Fly- en Power-starter en een Eggman-relic (startChoices) */
  options: RelicDef[];
  /** de uitleg van een relic, zoals in het gevecht */
  desc: (r: RelicDef) => string;
  /** gekozen (RANDOM is dan al een echte relic) */
  pick: (r: RelicDef) => void;
}
export interface GiftHooks {
  /** sprites in de kamer, achter Sonic */
  behind: (objs: Phaser.GameObjects.GameObject[]) => void;
  /** sprites in de kamer, voor Sonic */
  front: (objs: Phaser.GameObjects.GameObject[]) => void;
  /** Tails of de ring aangeklikt: de Factory laat Sonic stoppen en roept begin() */
  tapped: () => void;
  /** gekozen: je mag weer lopen */
  picked: () => void;
  /** staat Sonic nog in de buurt (anders praat Tails niet meer, hij vliegt meteen weg) */
  near: () => boolean;
  /** Tails praat in het tekstvak van de Factory; `onEnd` als het dicht is */
  talk: (pages: string[], onEnd: () => void) => void;
  /** Tails is weg (en NEW RELIC! ook): nu de chao */
  done: () => void;
}

function anims(s: Phaser.Scene) {
  if (!s.anims.exists('gring48')) s.anims.create({ key: 'gring48', frames: [...Array(10).keys()].map(k => ({ key: 'rankfx', frame: `gring48_${k}` })), frameRate: 14, repeat: -1 });
  if (!s.anims.exists('gspark')) s.anims.create({ key: 'gspark', frames: [...Array(8).keys()].map(k => ({ key: 'rankfx', frame: `gspark_${k}` })), frameRate: 16, repeat: 0 });
}

function relicIcon(s: Phaser.Scene, r: RelicDef, x: number, y: number, size: number) {
  const [key, frame] = r.icon;
  const im = key === 'shard' ? s.add.image(x, y, 'emeralds', 'emerald_green_0') : frame ? s.add.image(x, y, key, frame) : s.add.image(x, y, key);
  return im.setScale(size / Math.max(im.width, im.height));
}

const t8 = (s: Phaser.Scene, v: string, c = '#ffffff') => text(s, 0, 0, v, c, 8, '#000000', 3);

/** Rijke tekst (de woorden in hun kleur), elke regel in het midden tussen x en x + w. Geeft het aantal regels. */
function centerRich(s: Phaser.Scene, x: number, y: number, w: number, t: string, cols: number, lineH: number, parent: Phaser.GameObjects.Container) {
  const tmp = s.add.container(0, 0);
  const n = richText(s, 0, y, t, cols, lineH, '#ffffff', tmp, undefined, '#000000');
  const rows = new Map<number, Phaser.GameObjects.Text[]>();
  for (const o of tmp.list as Phaser.GameObjects.Text[]) rows.set(o.y, [...(rows.get(o.y) ?? []), o]);
  for (const row of rows.values()) {
    const x0 = Math.min(...row.map(o => o.x)), x1 = Math.max(...row.map(o => o.x + o.width));
    const dx = Math.round(x + (w - (x1 - x0)) / 2 - x0);
    row.forEach(o => o.setX(o.x + dx));
  }
  parent.add([...tmp.list]);
  tmp.destroy();
  return n;
}
const bare = (t: string) => t.replace(/\{[a-z/]\}/g, '');

export class TailsGift {
  /** hij wacht nog op Sonic */
  waiting = true;
  private ring: Phaser.GameObjects.Sprite;
  private tails: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse;
  /** het pijltje boven hem zolang hij wacht */
  private arrow: Phaser.GameObjects.Image;
  private panel?: GiftPanel;
  private gone = false;

  constructor(private s: Phaser.Scene, private o: StartRelic, private h: GiftHooks) {
    anims(s);
    this.ring = s.add.sprite(RING_X, RING_Y, 'rankfx', 'gring48_0').setOrigin(21 / 48, 42 / 48).play('gring48');
    this.tails = s.add.sprite(HOVER_X, FLOOR - HOVER, 'tailswave').setOrigin(0.5, 1).play('tails_wave');
    // (een schaduwtje op de vloer: zo zie je dat hij zweeft en niet zomaar boven de vloer staat)
    this.shadow = s.add.ellipse(HOVER_X - 2, FLOOR - 1, 22, 5, 0x000000, 0.3);
    h.behind([this.shadow, this.ring, this.tails]);
    s.tweens.add({ targets: this.tails, y: FLOOR - HOVER - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    s.tweens.add({ targets: this.shadow, scaleX: 0.85, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const o of [this.tails, this.ring]) o.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.waiting) h.tapped(); });
    // het SA3-pijltje van de monitors, omgekeerd en goud, wipt boven zijn hoofd (op hele pixels, zoals bij de monitors)
    this.arrow = s.add.image(HOVER_X, ARROW_Y, 'factory', 'fac_uparrow_0').setFlipY(true).setTint(KIT.gold);
    h.front([this.arrow]);
    s.tweens.addCounter({ from: 0, to: 4, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: t => this.arrow.setY(ARROW_Y + Math.round(t.getValue() ?? 0)) });
  }

  /** Sonic is er (`sonicX`: links of rechts van hem): Tails landt en juicht, dan komt het venster. */
  begin(sonicX: number) {
    if (!this.waiting) return;
    this.waiting = false;
    const s = this.s, t = this.tails, right = sonicX >= TAILS_X;
    t.disableInteractive();
    this.ring.disableInteractive();
    s.tweens.add({ targets: this.arrow, alpha: 0, duration: 150, onComplete: () => this.arrow.destroy() });
    s.tweens.killTweensOf([t, this.shadow]);
    this.shadow.setScale(1);
    // (de onderste rij van de zwaai-cel ligt 2 px boven zijn onderkant: op vloer + 2 raken zijn voeten de vloer)
    s.tweens.add({
      targets: t, y: FLOOR + 2, duration: 260, ease: 'Quad.easeIn',
      onComplete: () => {
        // juichen, en daarna zijn idle zolang je kiest (geen stilstaand plaatje); de sheet kijkt naar links
        t.setTexture('tailshub').setPosition(TAILS_X, STAND_Y).setOrigin(0.5, 1).setFlipX(right).play('tailshub_cheer');
        t.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => { if (t.active && t.anims.currentAnim?.key === 'tailshub_cheer') t.play('tailshub_idle'); });
        audio.voice('tailsalright');
      },
    });
    s.tweens.add({ targets: this.shadow, alpha: 0, duration: 260 });
    s.time.delayedCall(420, () => { this.panel = new GiftPanel(s, this.o, r => this.take(r)); });
  }

  /** een toets terwijl het venster open is */
  key(k: string) { this.panel?.key(k); }

  /** gekozen: de ring wordt gepakt, NEW RELIC!, Tails vliegt weg */
  private take(r: RelicDef) {
    const s = this.s;
    this.panel = undefined;
    this.o.pick(r);
    this.h.picked();
    s.time.delayedCall(200, () => {
      audio.sfx('ringcollect', { volume: 0.8 });
      this.ring.setTintFill(0xffffff);
      s.tweens.add({ targets: this.ring, scale: 1.25, alpha: 0, duration: 220, ease: 'Quad.easeOut', onComplete: () => this.ring.destroy() });
      const sparks = SPARKS.map(([dx, dy], i) => {
        const sp = s.add.sprite(RING_X + dx, RING_MID + dy, 'rankfx', 'gspark_0').setVisible(false);
        s.time.delayedCall(i * 50, () => sp.setVisible(true).play('gspark'));
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
        return sp;
      });
      this.h.front(sparks);
    });
    s.time.delayedCall(320, () => newRelicCard(s, r));
    // als NEW RELIC! weg is: Tails vertelt waar alles is (de eerste keer; daarna alleen "good luck"), dan vliegt hij weg.
    // Staat Sonic al ver weg, dan vliegt hij meteen (en de uitleg komt de volgende run).
    s.time.delayedCall(2450, () => {
      if (!this.h.near()) { this.flyAway(); return; }
      const first = !introSeen();
      if (first) markIntro();
      this.h.talk(first ? tailsPages() : SHORT, () => this.flyAway());
    });
  }

  /** wegvliegen (rechts omhoog, uit beeld); daarna is de Factory weer gewoon de Factory */
  private flyAway() {
    if (this.gone) return;
    this.gone = true;
    const s = this.s, t = this.tails;
    t.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
    t.setFlipX(true).play('tailshub_fly');
    s.tweens.add({ targets: t, x: TAILS_X + 170, y: FLOOR - 150, duration: 1300, ease: 'Quad.easeIn', onComplete: () => { t.destroy(); this.shadow.destroy(); this.h.done(); } });
  }
}

/** NEW RELIC! even onder de balk van de hub, in de kleur van zijn set, met de naam (ook als het RANDOM was). */
function newRelicCard(s: Phaser.Scene, r: RelicDef) {
  audio.sfx('relicget', { volume: 0.8 });
  const name = r.name.toUpperCase(), w = Math.max(200, name.length * 8 + 40), x = Math.round((W - w - 8) / 2), y = 50;
  const c = s.add.container(0, -30).setDepth(30).setAlpha(0), g = s.add.graphics(), [b1, b2] = relicColors(r);
  bold(g, x, y, w, 36, b1, b2, 8);
  c.add([g, centerIn(t8(s, 'NEW RELIC!', KIT.textGold), x, y + 2, w, 14, 8), centerIn(t8(s, name), x, y + 18, w, 14, 8)]);
  s.tweens.add({ targets: c, y: 0, alpha: 1, duration: 260, ease: 'Back.easeOut' });
  s.tweens.add({ targets: c, y: -30, alpha: 0, delay: 1900, duration: 220, ease: 'Quad.easeIn', onComplete: () => c.destroy() });
}

/**
 * Het keuzevenster bovenin (schermpixels): een gouden TAILS' GADGETS-tabje met zijn gezicht erin, zijn regel, de kaarten
 * in de kleur van hun set (de gekozen kaart met een gouden rand en een stukje hoger) en RANDOM, en de uitleg in één vak
 * eronder. Onderin rechts TAKE IT (en R RANDOM). Links/rechts kiest, Z neemt hem; muis: aanwijzen en klikken; aanraken:
 * de eerste tik leest hem, de tweede neemt hem.
 */
class GiftPanel {
  private c: Phaser.GameObjects.Container;
  private keys: KeyBar;
  private hint: Phaser.GameObjects.Text;
  private cards: Array<{ box: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Graphics; on?: Phaser.GameObjects.Graphics; off?: Phaser.GameObjects.Graphics; tag?: Phaser.GameObjects.Text; q?: Phaser.GameObjects.Text }> = [];
  private dg: Phaser.GameObjects.Graphics;
  private dBody: Phaser.GameObjects.Container;
  private sel = 0;
  private readyAt: number;
  private closed = false;
  private readonly PX = 18;
  private readonly PW = 444;
  private readonly DY: number;
  private readonly DH = 40;

  constructor(private s: Phaser.Scene, private o: StartRelic, private done: (r: RelicDef) => void) {
    this.readyAt = performance.now() + ((window as unknown as { __noInputLock?: boolean }).__noInputLock ? 0 : HOLD);
    const { PX: px, PW: pw } = this, py = 12, list = o.options;
    // (de kaarten zo laag dat het tabje van de gekozen kaart, 4 px hoger, niet tegen Tails' regel aan komt)
    const n = list.length, cw = 80, rw = 56, gap = 8, ch = 66, cy = py + 37;
    this.DY = cy + ch + 7;
    const ph = this.DY + this.DH + 7 - py;
    const c = (this.c = s.add.container(0, -190).setDepth(30));
    const g = s.add.graphics();
    bold(g, px, py, pw, ph, KIT.blue, KIT.blueDark, 8);
    // (het venster vangt de klikken: niet door naar de kamer eronder)
    c.add([g, s.add.zone(px, py, pw + 8, ph).setOrigin(0).setInteractive()]);
    // titel als gouden tabje met Tails' gezicht erin; zijn regel eronder in het midden
    const title = t8(s, "TAILS' GADGETS"), tw = title.width + 46, tg = s.add.graphics();
    bold(tg, px + 14, py - 11, tw, 19, 0xe8b020, 0x7a5000, 6);
    centerIn(title, px + 14, py - 11, tw, 19, 6, 16);
    c.add([tg, title]);
    if (s.textures.exists('portrait_tails')) { const p = s.add.image(px + 32, py - 2, 'portrait_tails'); p.setScale(17 / Math.max(p.width, p.height)); c.add(p); }
    centerRich(s, px, py + 13, pw, 'Take {n}one{/} with you, Sonic! I built them myself.', 60, 10, c);
    // de kaarten
    const x0 = px + Math.round((pw - (n * cw + rw + n * gap)) / 2);
    list.forEach((r, i) => {
      const x = x0 + i * (cw + gap), [top, bottom] = relicColors(r), box = s.add.container(0, 0);
      const frame = s.add.graphics().setVisible(false);
      slant(frame, x - 4, cy - 3, cw + 8, ch + 6, 7, KIT.gold);
      const cg = s.add.graphics();
      bold(cg, x, cy, cw, ch, top, bottom, 6);
      const off = slab(s.add.graphics(), x + 13, cy - 6, 56, 12, false, 5), on = slab(s.add.graphics(), x + 13, cy - 6, 56, 12, true, 5).setVisible(false);
      const tag = centerIn(text(s, 0, 0, r.type.toUpperCase(), '#3a3a5a', 8), x + 13, cy - 6, 56, 12, 5);
      const dot = s.add.graphics();
      dot.fillStyle(0x000000, 0.35).fillCircle(x + cw / 2 + 3, cy + 19, 13);
      box.add([frame, cg, off, on, tag, dot, relicIcon(s, r, x + cw / 2 + 3, cy + 19, 20)]);
      // de naam op één, twee of drie regels, samen in het midden van het stuk onder het icoon
      const nm = wrapChars(r.name.toUpperCase(), 9);
      const top0 = cy + 34 + Math.round((30 - (nm.length * 11 - 4)) / 2);
      nm.forEach((l, k) => box.add(centerIn(t8(s, l), x, top0 + k * 11 - 1, cw, 9, 6)));
      c.add(box);
      this.hitCard(box, x, cy, cw, ch, i);
      this.cards.push({ box, frame, on, off, tag });
    });
    {
      // RANDOM: een smalle kaart met een groot vraagteken (een willekeurige starter, ook een die hier niet staat)
      const x = x0 + n * (cw + gap), box = s.add.container(0, 0), frame = s.add.graphics().setVisible(false);
      slant(frame, x - 4, cy - 3, rw + 8, ch + 6, 7, KIT.gold);
      const cg = s.add.graphics();
      bold(cg, x, cy, rw, ch, 0x6a5ab8, 0x241a4a, 6);
      const q = text(s, x + rw / 2 + 3, cy + ch / 2 - 6, '?', '#ffffff', 16, '#000000', 5).setOrigin(0.5).setScale(1.4);
      box.add([frame, cg, q, centerIn(t8(s, 'RANDOM'), x, cy + ch - 17, rw, 10, 6)]);
      c.add(box);
      this.hitCard(box, x, cy, rw, ch, n);
      this.cards.push({ box, frame, q });
    }
    // de uitleg van de gekozen kaart, in de kleur van zijn set
    this.dg = s.add.graphics();
    this.dBody = s.add.container(0, 0);
    c.add([this.dg, this.dBody]);
    // onderin rechts: TAKE IT en R (RANDOM), met links ervan hoe je kiest
    this.keys = keyBar(s, W - 12, 244, [
      { k: 'z', label: 'TAKE IT', col: 'gold', act: () => this.take(this.sel) },
      { k: 'r', label: 'RANDOM', col: 'dark', act: () => this.take(n), not: ['pad', 'touch'] },
    ], { align: 'right', up: 6, down: 8 }).setDepth(30);
    this.hint = liveText(text(s, 0, 248, '', '#ffffff', 8, '#000000', 3).setOrigin(1, 0).setDepth(30), () => by('< >  PICK', '< >  PICK', 'TAP A RELIC TO READ IT'));
    const place = () => this.hint.setX(W - 12 - this.keys.span - 10);
    place();
    this.select(0, false);
    this.keys.setAlpha(0);
    this.hint.setAlpha(0);
    s.tweens.add({ targets: c, y: 0, duration: 320, ease: 'Back.easeOut' });
    s.tweens.add({ targets: [this.keys, this.hint], alpha: 1, duration: 200, delay: 200, onStart: place });
    audio.sfx('confirm', { volume: 0.6 });
  }

  /** muis en aanraken op een kaart */
  private hitCard(box: Phaser.GameObjects.Container, x: number, y: number, w: number, h: number, i: number) {
    const z = this.s.add.zone(x - 2, y - 6, w + 8, h + 8).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.select(i); });
    z.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (onlyPicks(p, this.sel === i)) { this.select(i); return; }
      this.take(i);
    });
    box.add(z);
  }

  key(k: string) {
    const all = this.cards.length;
    if (['arrowleft', 'a', 'arrowup', 'w'].includes(k)) this.select((this.sel + all - 1) % all);
    else if (['arrowright', 'd', 'arrowdown', 's'].includes(k)) this.select((this.sel + 1) % all);
    else if (['z', 'enter', ' '].includes(k)) this.take(this.sel);
    else if (k === 'r') this.take(this.o.options.length);
  }

  private select(i: number, sound = true) {
    if (this.closed) return;
    if (sound && i !== this.sel) audio.sfx('cursormove');
    this.sel = i;
    this.cards.forEach((cd, k) => {
      const on = k === i;
      cd.box.y = on ? -4 : 0;
      cd.frame.setVisible(on);
      cd.on?.setVisible(on);
      cd.off?.setVisible(!on);
      cd.tag?.setColor(on ? KIT.textNavy : '#3a3a5a');
      if (cd.q) {
        this.s.tweens.killTweensOf(cd.q);
        cd.q.setAngle(0);
        if (on) this.s.tweens.add({ targets: cd.q, angle: { from: -8, to: 8 }, duration: 420, yoyo: true, repeat: -1 });
      }
    });
    const r = this.o.options[i], [b1, b2] = r ? relicColors(r) : [0x6a5ab8, 0x241a4a];
    const { PX: px, PW: pw, DY: dy, DH: dh } = this;
    this.dg.clear();
    bold(this.dg, px + 14, dy, pw - 28, dh, Phaser.Display.Color.ValueToColor(b1).darken(18).color, b2, 6);
    this.dBody.removeAll(true);
    // (de Catch er meteen achter: zo blijft het bij hoogstens 3 regels)
    const desc = r ? this.o.desc(r) + (r.catch ? ` {b}Catch:{/} ${r.catch}` : '') : 'A {g}surprise relic{/}! Tails picks any starter relic for you, maybe one that is not on this screen.';
    const rows = wrapChars(bare(desc), 50).length;
    centerRich(this.s, px + 14 + 3, dy + Math.round((dh - (rows * 11 - 4)) / 2), pw - 28, desc, 50, 11, this.dBody);
  }

  /** nemen (de laatste kaart is RANDOM), dan schuift het venster weg */
  private take(i: number) {
    if (this.closed || performance.now() < this.readyAt) return;
    this.closed = true;
    audio.sfx('confirm2', { volume: 0.7 });
    const r = this.o.options[i] ?? randomStarter();
    this.cards.forEach(cd => { if (cd.q) this.s.tweens.killTweensOf(cd.q); });
    this.s.tweens.add({ targets: this.c, y: -190, duration: 220, ease: 'Quad.easeIn', onComplete: () => this.c.destroy() });
    this.s.tweens.add({ targets: [this.keys, this.hint], alpha: 0, duration: 150, onComplete: () => { this.keys.destroy(); this.hint.destroy(); } });
    this.done(r);
  }
}
