// ---------------------------------------------------------------------------
// De knoppen rechts van de emerald-teller: RELICS, BUFFS en BATTLE LOG. Heroes bold, elk in zijn eigen kleur, met het midden op
// dezelfde hoogte als de emerald. Gebeurt er iets, dan licht de knop even op.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { KIT, bold, slant, text } from './uiKit';

export interface HudTab { id: string; label: string; colors: [number, number]; act: (p: Phaser.Input.Pointer) => void }
interface Tab { x: number; w: number; g: Phaser.GameObjects.Graphics; glow: Phaser.GameObjects.Graphics; colors: [number, number] }
const H = 14, LEAN = 5, GAP = 5;

export class HudTabs extends Phaser.GameObjects.Container {
  private tabs = new Map<string, Tab>();

  constructor(s: Phaser.Scene, x: number, y: number, defs: HudTab[]) {
    super(s, x, y);
    s.add.existing(this);
    let cx = 0;
    for (const d of defs) {
      const w = d.label.length * 8 + 10, g = s.add.graphics(), glow = s.add.graphics().setAlpha(0);
      slant(glow, cx, 0, w, H, LEAN, 0xfff6b0);
      // (letters van 7 px hoog in een knop van 14; een rand duwt ze zelf 2 px naar rechts en omlaag)
      const t = text(s, cx + Math.round((w + LEAN - (d.label.length * 8 - 1)) / 2) - 2, 2, d.label, KIT.text, 8, '#000000', 3);
      const z = s.add.zone(cx - 1, -8, w + GAP + 1, H + 14).setOrigin(0).setInteractive({ useHandCursor: true });
      const tab: Tab = { x: cx, w, g, glow, colors: d.colors };
      z.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.paint(tab, true); });
      z.on('pointerout', () => this.paint(tab, false));
      z.on('pointerdown', d.act);
      this.tabs.set(d.id, tab);
      this.add([g, glow, t, z]);
      this.paint(tab, false);
      cx += w + GAP;
    }
  }
  private paint({ x, w, g, colors }: Tab, over: boolean) {
    g.clear();
    bold(g, x, 0, w, H, colors[0], colors[1], LEAN, over ? KIT.gold : KIT.ink);
  }
  /** Even oplichten. */
  pulse(id: string) {
    const t = this.tabs.get(id);
    if (!t) return;
    this.scene.tweens.killTweensOf(t.glow);
    t.glow.setAlpha(0.85);
    this.scene.tweens.add({ targets: t.glow, alpha: 0, duration: 650, ease: 'Quad.easeIn' });
  }
  /** Midden van een knop, in beeld. */
  at(id: string) { const t = this.tabs.get(id)!; return { x: this.x + t.x + t.w / 2, y: this.y + H / 2 }; }
}
