// ---------------------------------------------------------------------------
// Sonic-stijl HUD voor het gevecht, in de "glass"-stijl van Sonic Advance: donkerblauwe rand, glanzend blauw
// (of crème) verloop met een lichtrandje bovenaan en een dun accentlijntje onderaan, en goud geblokte banden.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { formatRings } from '../data/items';
import { bold } from './uiKit';

export const HUD = {
  outline: 0x0a0a30,
  cyan: 0x50f8f8,
  /** de EXP-balk */
  exp: 0xff7a14,
  blueTop: 0x3a5af0,
  blueBottom: 0x10186a,
  cream: 0xf8f898,
  creamShade: 0xd8d868,
  peachA: 0xf8f0a0,
  peachB: 0xf8c890,
  gold: 0xf8d820,
  goldDark: 0xf8b000,
  pipEmpty: 0x0c1048,
  pip: 0x4ad8ff,
  pipFull: 0xffd23a,
  /** tekst op crème */
  ink: '#281060',
  inkMuted: '#9a9258',
  /** tekst op blauw */
  label: '#f8d820',
  muted: '#8a94e0',
};

export type PanelStyle = 'blue' | 'cream' | 'peach';

/**
 * Glazen paneel (Sonic Advance): donkere rand met afgeschuinde hoekjes, verloop, lichtrandje bovenaan en een dun
 * accentlijntje onderaan. Blauw = info (witte tekst), crème = tekstvak (donkere tekst), peach = gestreept vakje.
 * `accent` = kleur van het lijntje (standaard cyaan; reward-kaarten gebruikten hun tier-kleur).
 */
export function sonicPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, style: PanelStyle = 'blue', alpha = 1, accent: number = HUD.cyan) {
  // rand met afgeschuinde hoekjes (1 px), zodat het geen hard blok is
  g.fillStyle(HUD.outline, alpha).fillRect(x + 1, y, w - 2, h).fillRect(x, y + 1, w, h - 2);
  const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
  if (style === 'blue') {
    g.fillGradientStyle(HUD.blueTop, HUD.blueTop, HUD.blueBottom, HUD.blueBottom, alpha).fillRect(ix, iy, iw, ih);
    g.fillStyle(0xffffff, 0.3 * alpha).fillRect(ix + 1, iy, iw - 2, 1);
    g.fillStyle(accent, 0.75 * alpha).fillRect(ix, iy + ih - 1, iw, 1);
  } else if (style === 'cream') {
    g.fillGradientStyle(0xfffbd8, 0xfffbd8, 0xf0e48a, 0xf0e48a, alpha).fillRect(ix, iy, iw, ih);
    g.fillStyle(0xffffff, 0.8 * alpha).fillRect(ix + 1, iy, iw - 2, 1);
  } else {
    for (let sy = 0; sy < ih; sy++) g.fillStyle(sy % 2 ? HUD.peachB : HUD.peachA, alpha).fillRect(ix, iy + sy, iw, 1);
  }
  return g;
}

/** Goud geblokte band (de finish-vlag van Sonic), `size` = grootte van een blokje. */
export function checkerBand(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, rows = 2, size = 3) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c * size < w; c++) {
      g.fillStyle((r + c) % 2 ? HUD.goldDark : HUD.gold).fillRect(x + c * size, y + r * size, Math.min(size, w - c * size), size);
    }
  }
  return g;
}

/**
 * Ring-teller rechtsboven: draaiende ring en het getal in goud in een donker venster.
 * `setText` zodat hij net zo werkt als de oude tekst-teller.
 */
export class RingCounter {
  readonly root: Phaser.GameObjects.Container;
  readonly ring: Phaser.GameObjects.Sprite;
  private digits: Phaser.GameObjects.Text;
  private value = -1;
  /** breed genoeg voor 4 tekens (9999, 999K) naast de ring */
  static readonly W = 74;
  static readonly H = 22;
  static readonly DIGITS_Y = 5;
  /** midden van het medaillon met de draaiende ring (iets van de schuine rand af) */
  static readonly RING_X = 17;
  static readonly RING_Y = 10;

  constructor(private scene: Phaser.Scene, x: number, y: number) {
    this.root = scene.add.container(x, y).setDepth(20);
    const g = scene.add.graphics();
    // Heroes bold: goud vlak met een zwarte rand, en een donker medaillon achter de ring (anders verdwijnt goud op goud)
    bold(g, 0, 0, RingCounter.W - 4, RingCounter.H - 2, 0xffd23a, 0xc06a00, 7);
    g.fillStyle(0x000000).fillCircle(RingCounter.RING_X, RingCounter.RING_Y, 10);
    g.fillStyle(HUD.blueBottom).fillCircle(RingCounter.RING_X, RingCounter.RING_Y, 9);
    g.fillStyle(HUD.blueTop).slice(RingCounter.RING_X, RingCounter.RING_Y, 9, Math.PI, 0, false).fillPath();
    this.root.add(g);
    this.digits = scene.add.text(50.5, RingCounter.DIGITS_Y, '0',
      { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5, 0);
    this.root.add(this.digits);
    // draaiende ring in het medaillon (de rings uit een wave vliegen hierheen)
    this.ring = scene.add.sprite(x + RingCounter.RING_X, y + RingCounter.RING_Y, 'ui', 'ring_0').setDepth(20).play('ring_spin');
  }

  /** De teller op een andere hoogte; de draaiende ring (die los staat, zodat rings ernaartoe vliegen) gaat mee. */
  setY(y: number) {
    this.root.setY(y);
    this.ring.setY(y + RingCounter.RING_Y);
    return this;
  }

  setText(text: string) {
    const n = Number(text) || 0;
    if (n !== this.value && this.value >= 0) {
      // klein hupje bij elke verandering (altijd terug naar dezelfde plek)
      this.scene.tweens.killTweensOf(this.digits);
      this.digits.y = RingCounter.DIGITS_Y;
      this.scene.tweens.add({ targets: this.digits, y: RingCounter.DIGITS_Y - 2, duration: 60, yoyo: true });
    }
    this.value = n;
    this.digits.setText(formatRings(n));
    return this;
  }
}

/** Klein uitlegvakje (hover over een buff of item). `alignRight`: x is de rechterkant (vakje links van iets). */
/** `sub`: een extra regel onder de titel in een eigen kleur (bv. "Amy exclusive" in roze). */
export function tooltip(scene: Phaser.Scene, x: number, y: number, title: string, body: string, maxW = 200, alignRight = false, sub?: [string, string]) {
  const FONT = '"Press Start 2P", monospace';
  const c = scene.add.container(x, y).setDepth(48);
  const t1 = scene.add.text(8, 7, title, { fontFamily: FONT, fontSize: '8px', color: HUD.label });
  const ts = sub ? scene.add.text(8, 19, sub[0], { fontFamily: FONT, fontSize: '8px', color: sub[1] }) : undefined;
  const t2 = scene.add.text(8, sub ? 32 : 20, body, { fontFamily: FONT, fontSize: '8px', color: '#ffffff', lineSpacing: 3, wordWrap: { width: maxW - 16 } });
  const w = Math.min(maxW, Math.max(t1.width, t2.width, ts?.width ?? 0) + 16), h = (sub ? 38 : 26) + t2.height;
  const g = sonicPanel(scene.add.graphics(), 0, 0, w, h, 'blue', 0.97);
  c.add([g, t1, ...(ts ? [ts] : []), t2]);
  if (alignRight) c.x = x - w;
  // binnen beeld houden
  const cam = scene.cameras.main;
  if (c.x + w > cam.width - 2) c.x = cam.width - 2 - w;
  if (c.x < 2) c.x = 2;
  if (y + h > cam.height - 2) c.y = cam.height - 2 - h;
  return c;
}
