// ---------------------------------------------------------------------------
// Effecten die alle characters delen: klappen, schokgolven, bliksem, vonken en vlammetjes. Ze komen uit Sonic Battle (QuadFactor) en
// Sonic Advance 2 (Spitfya): atlas 'battlefx' (tools/build_battle_fx.py). Wat met btg_ begint is grijs, en krijgt hier zijn kleur.
// De moves zelf roepen impact (heroMoves), shockwave en drawBolt (ultimates), bolt (badnikMoves) en sparks (chaosMoves) aan.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { kit } from './moveFx';

const ADD = Phaser.BlendModes.ADD, WHITE = 0xffffff;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
type Sprite = Phaser.GameObjects.Sprite;
export const BT = kit('battlefx');
/** kleuren waarvoor de klap gewoon zijn eigen wit, geel en oranje houdt */
const warm = (c: number) => { const { red, green, blue } = Phaser.Display.Color.IntegerToColor(c); return c === WHITE || (red > 200 && green > 130 && blue < 190 && red >= green); };

/** Een klap: Light Hit, Heavy Hit of Wall Hit, hoe harder hoe groter. Een andere kleur dan wit of geel krijgt een gekleurde ster met een witte kern. */
export function hitStar(scene: Phaser.Scene, x: number, y: number, dir: number, color = WHITE, size = 1, depth = 20) {
  const kind = size >= 1.55 ? 'wall' : size >= 1.1 ? 'heavy' : 'light', scale = kind === 'wall' ? size * 1.05 : kind === 'heavy' ? size * 1.5 : 1.3 + size * 0.5;
  if (warm(color)) { BT.play(scene, x, y, `bt_${kind}`, { scale, depth, flip: dir < 0, rate: 1.1 }); return; }
  BT.play(scene, x, y, `btg_${kind}`, { scale, depth, flip: dir < 0, rate: 1.1, tint: color });
  BT.play(scene, x, y, 'btg_light', { scale: scale * (kind === 'wall' ? 1.1 : 0.6), depth: depth + 0.1, flip: dir < 0, rate: 1.4 });
}
/** Een schokgolf: de Guard-ring uit Sonic Battle, tot ongeveer `size` pixels ver. */
export function ringWave(scene: Phaser.Scene, x: number, y: number, color = WHITE, size = 90, ms = 450, depth = 17) {
  const k = Math.min(5.5, size / 29), big = k > 3.4, p = BT.play(scene, x, y, big ? 'btg_wave' : 'btg_ring', { scale: k * 0.5, depth, rate: 435 / ms, tint: color });
  scene.tweens.add({ targets: p, scale: k, duration: ms, ease: 'Cubic.easeOut' });
  return p;
}
/** Vonkjes die wegspringen (Sonic Advance 2). */
export function twinkles(scene: Phaser.Scene, x: number, y: number, n: number, r: number, colors: number[], depth = 19) {
  for (let i = 0; i < n; i++) {
    const a = rndF(0, Math.PI * 2), d = rndF(0.4, 1) * r, p = scene.add.sprite(x, y, 'battlefx', `btg_twinkle_${rnd(0, 2)}`).setTint(colors[i % colors.length]).setDepth(depth).setBlendMode(ADD).setScale(rndF(0.6, 1.2));
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scale: 0.4, alpha: 0, duration: rnd(240, 480), ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
  }
}

/** De stukjes bliksem die bij een Graphics horen: ze volgen zijn doorzichtigheid, en verdwijnen met clear() en destroy(). */
interface Pool { list: Sprite[]; n: number }
function poolOf(g: Phaser.GameObjects.Graphics): Pool {
  const had = g.getData('bolts') as Pool | undefined;
  if (had) return had;
  const p: Pool = { list: [], n: 0 }, scene = g.scene, clear = g.clear.bind(g), follow = () => p.list.forEach((s, i) => s.setAlpha(g.alpha * (i % 2 ? 1 : 0.85)).setVisible(g.visible && i < p.n));
  g.setData('bolts', p);
  g.clear = () => { p.n = 0; p.list.forEach(s => s.setVisible(false)); return clear(); };
  scene.events.on('postupdate', follow);
  g.once(Phaser.GameObjects.Events.DESTROY, () => { scene.events.off('postupdate', follow); p.list.forEach(s => s.destroy()); p.list.length = 0; });
  return p;
}
/** Bliksem van a naar b: stukjes van de One-shot K.O. achter elkaar, elke keer anders. Hoort bij `g`, net als een getekende lijn. */
export function boltOn(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, jitter: number, width: number, color: number) {
  const p = poolOf(g), d = Math.hypot(x2 - x1, y2 - y1), k = 0.65 + width * 0.18, parts = Math.max(1, Math.round(d / (40 * Math.min(1.5, k)))), rot = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2, nx = -Math.sin(rot + Math.PI / 2), ny = Math.cos(rot + Math.PI / 2);
  let from = 0;
  for (let i = 0; i < parts; i++) {
    const to = i === parts - 1 ? 0 : rndF(-jitter, jitter) * 0.8, t = (i + 0.5) / parts, m = (from + to) / 2, f = width <= 2 ? rnd(0, 1) : rnd(0, 2) ? 0 : 2, fx = rnd(0, 1) === 1, fy = rnd(0, 1) === 1, tilt = Math.atan2(to - from, d / parts);
    // eerst de gekleurde rand, en dan de witte schicht erop
    for (const core of [false, true]) {
      let s = p.list[p.n];
      if (!s) {
        s = g.scene.add.sprite(0, 0, 'battlefx');
        (s as unknown as { __cam?: string }).__cam = (g as unknown as { __cam?: string }).__cam;
        if (g.parentContainer) g.parentContainer.add(s);
        p.list.push(s);
      }
      s.setFrame(`${core ? 'btg_seg' : 'btg_edge'}_${f}`).setPosition(g.x + x1 + (x2 - x1) * t + nx * m, g.y + y1 + (y2 - y1) * t + ny * m).setRotation(rot - tilt).setFlip(fx, fy).setTint(core ? WHITE : color).setDepth(g.depth + (core ? 0.02 : 0)).setBlendMode(g.blendMode)
        .setScale(k * (core ? 0.85 : 1.25), (d / parts / (f === 2 ? 25 : 39)) * 1.2).setAlpha(g.alpha * (core ? 1 : 0.85)).setVisible(g.visible);
      p.n++;
    }
    from = to;
  }
}
/** Een vlammetje dat opstijgt en uitdooft (Sonic Advance 2). */
export function smallFlame(scene: Phaser.Scene, x: number, y: number, big = 1) {
  const p = BT.play(scene, x, y + 4, 'bt_fire', { scale: rndF(0.7, 1.15) * big, depth: 15, ground: true, flip: rnd(0, 1) === 1, rate: rndF(0.8, 1.2) });
  scene.tweens.add({ targets: p, y: y - rnd(14, 34), x: x + rnd(-6, 6), duration: rnd(320, 480) });
}
