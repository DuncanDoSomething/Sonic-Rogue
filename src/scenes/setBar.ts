// ---------------------------------------------------------------------------
// Je relic-sets (Speed / Fly / Power): hoeveel je er van elk hebt, en hoeveel je er nog nodig hebt voor de bonus (3 en 5).
// Staat onderin het relic-keuzescherm (met wat de gekozen relic eraan toevoegt) en onderin het venster met je relics.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { RELIC_COLOR, SET_BONUS, SET_NAMES, SET_TYPES, setCount, type SetType } from '../data/relics';
import { KIT, slant, text } from './uiKit';

const GOOD = '#7cf07c';
export const SET_W = 72, SET_H = 30;

/** Drie blokjes naast elkaar vanaf (x, y). `plus` = de relic die je nu aanwijst is van deze set: het volgende vakje knippert. */
export class SetBar extends Phaser.GameObjects.Container {
  private bits: Phaser.GameObjects.GameObject[] = [];
  private blink?: Phaser.Tweens.Tween;
  /** raakvlak per set (om de bonussen te laten zien) */
  readonly hits: Phaser.GameObjects.Zone[];
  constructor(s: Phaser.Scene, x: number, y: number, private relics: string[], private gap = 6) {
    super(s, x, y);
    s.add.existing(this);
    this.hits = SET_TYPES.map((_, i) => s.add.zone(i * (SET_W + gap) - gap / 2, -6, SET_W + gap, SET_H + 14).setOrigin(0).setInteractive({ useHandCursor: true }));
    this.add(this.hits);
    this.show();
  }
  show(plus?: SetType) {
    const s = this.scene;
    this.blink?.stop();
    this.bits.forEach(b => b.destroy());
    const g = s.add.graphics(), out: Phaser.GameObjects.GameObject[] = [g];
    SET_TYPES.forEach((t, i) => {
      const n = Math.min(5, setCount(this.relics, t)), add = plus === t && n < 5 ? 1 : 0, now = n + add;
      const x = i * (SET_W + this.gap), on = now >= 3, top = Phaser.Display.Color.ValueToColor(RELIC_COLOR[t][0]);
      slant(g, x - 1, -1, SET_W + 2, SET_H + 2, 4, add ? KIT.gold : KIT.ink);
      slant(g, x, 0, SET_W, SET_H, 4, n || add ? top.clone().darken(on ? 0 : 30).color : 0x3a4268, n || add ? RELIC_COLOR[t][1] : 0x161a34);
      const ic = s.add.image(x + 14, 10, `type_${t}`);
      if (!n && !add) ic.setAlpha(0.55);
      // (tot 3 tel je naar de eerste bonus, daarna naar de tweede)
      const goal = now >= 5 ? 'MAX' : `${now}/${now >= 3 ? 5 : 3}`;
      out.push(ic, text(s, x + SET_W - 1, 4, goal, now >= 5 ? KIT.textGold : add || on ? GOOD : n ? KIT.text : '#9aa6d8', 8, '#000000', 3).setOrigin(1, 0));
      // vijf vakjes: na het derde en het vijfde zit een bonus
      for (let k = 0; k < 5; k++) {
        const px = x + 5 + k * 12 + (k >= 3 ? 3 : 0), fill = k < n ? KIT.gold : 0x0a0e2a;
        g.fillStyle(KIT.ink).fillRect(px, 20, 11, 7);
        g.fillStyle(fill).fillRect(px + 1, 21, 9, 5);
        if (k < n) g.fillStyle(0xffffff, 0.5).fillRect(px + 1, 21, 9, 1);
        if (add && k === n) { const b = s.add.rectangle(px + 1, 21, 9, 5, 0x7cf07c).setOrigin(0); out.push(b); this.blink = s.tweens.add({ targets: b, alpha: 0.15, duration: 320, yoyo: true, repeat: -1 }); }
      }
    });
    this.bits = out;
    this.add(out);
    this.hits.forEach(z => this.bringToTop(z));
  }
}
/** Breedte van de hele rij. */
export const setBarWidth = (gap = 6) => 3 * SET_W + 2 * gap;
export const setLabel = (t: SetType) => `${SET_NAMES[t].toUpperCase()} SET`;
/** De twee bonussen van een set, en of je ze al hebt. */
export function setBonuses(relics: string[], t: SetType): Array<{ need: 3 | 5; have: number; on: boolean; text: string }> {
  const n = Math.min(5, setCount(relics, t));
  return ([3, 5] as const).map((need, i) => ({ need, have: Math.min(n, need), on: n >= need, text: SET_BONUS[t][i] }));
}
