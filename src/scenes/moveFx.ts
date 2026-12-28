// ---------------------------------------------------------------------------
// Kleine bouwstenen die de moves van meer characters gebruiken (tailsMoves.ts, amyMoves.ts).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import type { HeroCtx } from './heroMoves';

const W = 480, H = 270;

/** Spoor van gekleurde schimmen achter wie er beweegt (geeft een functie om te stoppen). */
export function trail(c: HeroCtx, delay: number, tint: number) {
  const ev = c.scene.time.addEvent({ delay, loop: true, callback: () => c.ghost(c.s, tint) });
  return () => ev.remove();
}

/** Donker doek achter de vechters (geeft een functie terug die het weer oplicht). Ruimer dan het scherm: bij de Hyper Eggrobo duikt de camera nog naar je toe als het begint. */
export function darken(c: HeroCtx, alpha: number, color = 0x05061a, ms = 260) {
  const d = c.scene.add.rectangle(-W, -H, W * 3, H * 3, color, 1).setOrigin(0).setAlpha(0).setDepth(Math.min(c.s.depth, c.target.depth) - 3);
  c.scene.tweens.add({ targets: d, alpha, duration: ms });
  return (out = 280) => { c.scene.tweens.add({ targets: d, alpha: 0, duration: out, onComplete: () => d.destroy() }); };
}

/** Sterretjes die uit een klap springen. */
export function stars(scene: Phaser.Scene, x: number, y: number, n = 6, tint = 0xfff27a, r = 38) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * (2.4 / n);
    const st = scene.add.image(x, y, 'star').setTint(i % 2 ? tint : 0xffffff).setDepth(19).setScale(1.5);
    scene.tweens.add({ targets: st, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, angle: 200, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => st.destroy() });
  }
}

export interface KitFx { scale?: number; ground?: boolean; depth?: number; flip?: boolean; rate?: number; tint?: number; add?: boolean; rot?: number; alpha?: number }
/** Effecten uit één atlas: `play` speelt één keer, `loop` blijft staan tot je hem weghaalt. */
export function kit(tex: string) {
  const make = (scene: Phaser.Scene, x: number, y: number, anim: string, o: KitFx, repeat: number) => {
    const sp = scene.add.sprite(x, y, tex).setOrigin(0.5, o.ground ? 1 : 0.5).setScale(o.scale ?? 2).setDepth(o.depth ?? 18).setFlipX(!!o.flip).setRotation(o.rot ?? 0).setAlpha(o.alpha ?? 1);
    if (o.tint !== undefined) sp.setTint(o.tint);
    if (o.add) sp.setBlendMode(Phaser.BlendModes.ADD);
    sp.play({ key: anim, repeat, timeScale: o.rate ?? 1 });
    return sp;
  };
  return {
    play(scene: Phaser.Scene, x: number, y: number, anim: string, o: KitFx = {}) {
      const sp = make(scene, x, y, anim, o, 0);
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      scene.time.delayedCall(3000, () => { if (sp.active) sp.destroy(); });
      return sp;
    },
    loop: (scene: Phaser.Scene, x: number, y: number, anim: string, o: KitFx = {}) => make(scene, x, y, anim, o, -1),
  };
}
