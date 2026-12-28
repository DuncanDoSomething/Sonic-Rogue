import Phaser from 'phaser';
import { NOTES, NOTE_INFO, FROST_TURNS, BALL_INFO, type Ball, type Note } from '../data/zoneFx';
import { FONT, KIT, bold } from './uiKit';

// ---------------------------------------------------------------------------
// HUD van de zone-effecten (zie zoneFx.ts):
// - Music Plant: een kastje met 4 noten boven elke fighter (grijs = nog niet gehad, ingekleurd = wel)
// - Twinkle Snow: een sneeuwvlok met het aantal beurten tot je character bevriest
// - Toy Kingdom: de gacha-machine laat een bal vallen die openspringt
// De noten en de sneeuwvlok zijn pixel-art die hier in code getekend wordt (geen plaatjes nodig).
// ---------------------------------------------------------------------------

/** 7x9 pixel-icoontjes: # = kleur, o = donkere rand. */
const ICONS: Record<string, string[]> = {
  // achtste noot met een puntje (staccato)
  note_staccato: [
    '...oo..',
    '...o#o.',
    '...o.#o',
    '...o..o',
    '.ooo...',
    'o###o..',
    'o###o..',
    '.ooo.##',
    '.....##',
  ],
  // twee noten aan een balk, de tweede verschoven (syncope)
  note_syncope: [
    '..ooooo',
    '..o###o',
    '..o...o',
    '..o...o',
    'ooo...o',
    '##o.ooo',
    '##o.##o',
    'oo..##o',
    '....oo.',
  ],
  // rust-teken (breather)
  note_breather: [
    '..o....',
    '..#o...',
    '...#o..',
    '..##...',
    '.##....',
    '..#o...',
    '...#o..',
    '..##...',
    '..#....',
  ],
  // mol (wrong note)
  note_wrong: [
    '.o.....',
    '.#.....',
    '.#.....',
    '.#ooo..',
    '.##..#.',
    '.#...#.',
    '.#..#..',
    '.###...',
    '.#.....',
  ],
  snowflake: [
    '....#....',
    '.#..#..#.',
    '..#.#.#..',
    '...###...',
    '####o####',
    '...###...',
    '..#.#.#..',
    '.#..#..#.',
    '....#....',
  ],
};

/** Maakt de icoontjes één keer als textures (wit, zodat ze te tinten zijn). */
export function makeZoneIcons(scene: Phaser.Scene) {
  for (const [key, rows] of Object.entries(ICONS)) {
    if (scene.textures.exists(key)) continue;
    const w = rows[0].length, h = rows.length;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '#') g.fillStyle(0xffffff).fillRect(x, y, 1, 1);
      else if (c === 'o') g.fillStyle(0xd8dcf0).fillRect(x, y, 1, 1);
    }));
    g.generateTexture(key, w, h);
    g.destroy();
  }
}

const NOTE_W = 9;

/** Music Plant: kastje met de 4 noten boven een fighter. */
export class NoteBox {
  readonly root: Phaser.GameObjects.Container;
  private icons = new Map<Note, Phaser.GameObjects.Image>();
  private frame: Phaser.GameObjects.Graphics;
  private sig = '';
  readonly w = NOTES.length * NOTE_W + 6;
  readonly h = 13;

  constructor(private scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0);
    this.frame = scene.add.graphics();
    this.root.add(this.frame);
    NOTES.forEach((n, i) => {
      const img = scene.add.image(-this.w / 2 + 3 + i * NOTE_W + NOTE_W / 2, 0, `note_${n}`).setOrigin(0.5);
      this.icons.set(n, img);
      this.root.add(img);
    });
    this.draw(false);
  }

  /** Heroes bold: paars vlak (goud bij een Encore) met een zwarte rand. */
  private draw(encore: boolean, current?: Note) {
    const g = this.frame.clear();
    bold(g, -this.w / 2 + 2, -this.h / 2, this.w, this.h, encore ? 0xffd23a : 0x7a4ad8, encore ? 0xb06a00 : 0x22105a, 4);
    // de noot van deze beurt heeft een lichter vakje, zodat je hem ook na het oplichten nog ziet
    if (current) g.fillStyle(0xffffff, 0.95).fillRect(-this.w / 2 + 3 + NOTES.indexOf(current) * NOTE_W, this.h / 2 - 2, NOTE_W - 1, 2);
  }

  /** collected = noten die hij al had; current = de noot van deze beurt (oplichten), off = weggevallen (Harmony). */
  set(collected: Note[], current?: Note, off = false, encore = false) {
    const sig = `${collected.join(',')}|${current ?? ''}|${off}|${encore}`;
    if (sig === this.sig) return;
    const fresh = current && !off && !this.sig.split('|')[0].split(',').includes(current) && collected.includes(current);
    this.sig = sig;
    this.draw(encore, off ? undefined : current);
    for (const n of NOTES) {
      const img = this.icons.get(n)!;
      const have = collected.includes(n);
      img.setTint(have ? NOTE_INFO[n].color : 0x8a90b8).setAlpha(have ? 1 : 0.55);
      this.scene.tweens.killTweensOf(img);
      img.setScale(1);
      if (n === current && !off) this.scene.tweens.add({ targets: img, scale: { from: fresh ? 2 : 1.5, to: 1 }, duration: 320, ease: 'Back.easeOut' });
      if (n === current && off) img.setTint(0xffffff).setAlpha(0.6);
    }
  }

  destroy() { this.root.destroy(); }
}

/** Twinkle Snow: sneeuwvlokje met het aantal beurten tot je character bevriest. */
export class FrostBadge {
  readonly root: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private flake: Phaser.GameObjects.Image;
  private num: Phaser.GameObjects.Text;
  private shown = -1;

  /** breedte in de info-box (voor placeZoneMark) */
  readonly w: number;

  /** `mini` (duo): alleen het tabje met het cijfer, geen sneeuwvlok. */
  constructor(private scene: Phaser.Scene, readonly mini = false) {
    this.root = scene.add.container(0, 0);
    this.bg = scene.add.graphics();
    this.flake = scene.add.image(-5, 0, 'snowflake').setOrigin(0.5).setVisible(!mini);
    this.num = scene.add.text(mini ? 1.5 : 8.5, 0.5, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5);
    this.root.add([this.bg, this.flake, this.num]);
    this.w = mini ? 15 : 25;
    // (ook als hij met een kaart of box mee verdwijnt: de draaiende sneeuwvlok stopt)
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => scene.tweens.killTweensOf(this.flake));
  }

  /** Klein ijs-medaillon met de sneeuwvlok en een schuin tabje (Heroes-stijl) met het aantal beurten; mini: alleen het tabje. */
  set(n: number) {
    if (n === this.shown) return;
    const drop = this.shown > n && this.shown >= 0;
    this.shown = n;
    const danger = n <= 1, warn = n === 2;
    const [top, bottom] = danger ? [0xff6a5a, 0x8a1020] : warn ? [0xffd23a, 0xb06a00] : [0x8ad8ff, 0x2a5ab8];
    const g = this.bg.clear();
    if (this.mini) bold(g, -7, -5, 14, 10, top, bottom, 3);
    else {
      bold(g, -1, -5, 15, 10, top, bottom, 3);
      g.fillStyle(0x000000).fillCircle(-5, 0, 7);
      g.fillStyle(bottom).fillCircle(-5, 0, 6);
      g.fillStyle(top).slice(-5, 0, 6, Math.PI, 0, false).fillPath();
      g.fillStyle(0xffffff, 0.35).fillRect(-8, -4, 2, 1);
    }
    this.flake.setTint(0xffffff);
    this.num.setText(String(n));
    if (drop) this.scene.tweens.add({ targets: this.root, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    this.scene.tweens.killTweensOf(this.flake);
    this.flake.setAngle(0);
    if (danger) this.scene.tweens.add({ targets: this.flake, angle: 360, duration: 1400, repeat: -1 });
  }

  destroy() { this.root.destroy(); }
}

export const frostFull = (n: number) => n >= FROST_TURNS;

/**
 * Toy Kingdom: een gachapop-bal valt uit de lucht, stuitert, springt open en laat zien wat erin zat.
 * `icon` tekent het icoontje (ring, Sonic-hoofdje, Eggman...) op de plek die je meekrijgt.
 */
export async function gachaPop(scene: Phaser.Scene, ball: Ball, icon: (x: number, y: number) => Phaser.GameObjects.GameObject,
  timeScale = 1, onTop: (o: Phaser.GameObjects.GameObject) => void = () => undefined) {
  const info = BALL_INFO[ball];
  const W = scene.scale.width, H = scene.scale.height, cx = W / 2, cy = 100;
  const wait = (ms: number) => new Promise<void>(r => scene.time.delayedCall(ms / timeScale, () => r()));
  const tween = (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => new Promise<void>(r => scene.tweens.add({ ...cfg, duration: (cfg.duration as number) / timeScale, onComplete: () => r(), onStop: () => r() }));
  // het scherm iets donkerder, zodat alle aandacht naar de bal gaat
  const dim = scene.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(59);
  onTop(dim);
  scene.tweens.add({ targets: dim, fillAlpha: 0.55, duration: 250 / timeScale });
  const top = scene.add.graphics().setDepth(60);
  const bottom = scene.add.graphics().setDepth(60);
  const R = 26;
  bottom.fillStyle(0x000000).slice(0, 0, R + 2, 0, Math.PI, false).fillPath();
  // Eggman-ballen: rood met zwart (geen wit, anders lijkt het een Poké Ball)
  const egg = !info.good;
  bottom.fillStyle(egg ? 0x2a2a34 : 0xffffff).slice(0, 0, R, 0, Math.PI, false).fillPath();
  bottom.fillStyle(egg ? 0x16161c : 0xd8dcf0).slice(0, 0, R, Math.PI * 0.15, Math.PI * 0.85, false).fillPath();
  top.fillStyle(0x000000).slice(0, 0, R + 2, Math.PI, 0, false).fillPath();
  top.fillStyle(info.color).slice(0, 0, R, Math.PI, 0, false).fillPath();
  top.fillStyle(0xffffff, 0.55).fillRect(-15, -19, 8, 4).fillRect(-18, -13, 4, 4);
  top.fillStyle(0x000000).fillRect(-R - 2, -2, 2 * R + 4, 3);
  top.fillStyle(0x000000).fillCircle(0, 0, 7);
  top.fillStyle(egg ? 0xffd23a : 0xffffff).fillCircle(0, 0, 4);
  for (const g of [top, bottom]) { g.setPosition(cx, -20); onTop(g); }
  // vallen en twee keer stuiteren
  await tween({ targets: [top, bottom], y: cy, duration: 380, ease: 'Bounce.easeOut' });
  await tween({ targets: [top, bottom], angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 2 });
  top.setAngle(0); bottom.setAngle(0);
  // openspringen
  const flash = scene.add.circle(cx, cy, 8, 0xffffff, 1).setDepth(61);
  onTop(flash);
  scene.tweens.add({ targets: flash, radius: 48, alpha: 0, duration: 300 / timeScale, onComplete: () => flash.destroy() });
  scene.tweens.add({ targets: top, y: cy - 26, angle: -40, alpha: 0, duration: 420 / timeScale, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: bottom, y: cy + 22, angle: 30, alpha: 0, duration: 420 / timeScale, ease: 'Quad.easeIn' });
  // kaart met het icoontje en de uitleg
  const card = scene.add.container(cx, cy + 4).setDepth(62).setScale(0);
  onTop(card);
  const g = scene.add.graphics();
  const cw = 360, ch = 72;
  bold(g, -cw / 2, -ch / 2, cw, ch, info.good ? KIT.blue : KIT.red, info.good ? KIT.blueDark : KIT.redDark, 10);
  card.add(g);
  const ic = icon(-cw / 2 + 34, 2);
  card.add(ic);
  const st = (y: number, t: string, color: string, size = 8) =>
    scene.add.text(-cw / 2 + 64, y, t, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#000000', strokeThickness: size > 8 ? 5 : 3 });
  const tag = st(-28, 'GACHAPOP!', '#ff9ad8');
  const title = st(-15, info.name, info.rare ? '#ffd23a' : '#ffffff', 16);
  const line = st(10, info.line, info.good ? '#7cf07c' : '#ffb08a');
  card.add([tag, title, line]);
  await tween({ targets: card, scale: 1, duration: 260, ease: 'Back.easeOut' });
  if (info.rare) scene.tweens.add({ targets: title, scale: { from: 1.2, to: 1 }, duration: 300 / timeScale, yoyo: true, repeat: 2 });
  await wait(1500);
  scene.tweens.add({ targets: dim, fillAlpha: 0, duration: 220 / timeScale });
  await tween({ targets: card, scale: 0, alpha: 0, duration: 200, ease: 'Back.easeIn' });
  card.destroy(); top.destroy(); bottom.destroy(); dim.destroy();
}
