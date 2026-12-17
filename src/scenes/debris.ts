// ---------------------------------------------------------------------------
// Silver's puin: brokstukken die om hem heen zweven. Het aantal komt uit de regels (Fighter.debris); dit is alleen beeld.
// Tijdens zijn eigen moves pakt de animatie de brokstukken zelf vast (`take`) en staat het bijhouden even stil (`hold`).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { kit } from './moveFx';

type Sprite = Phaser.GameObjects.Sprite;
export const TEAL = 0x40f0d8, TEAL_DEEP = 0x18a8a0;
const MAX = 6;
const K = kit('knuxkit'), V = kit('silverfx');

/** Het puin past bij de zone: steen, ijs, speelgoed, lava ... (een kleur over dezelfde rotsen). */
const ZONE_TINT: Record<string, number> = {
  route99: 0xc8d0e0, sunset: 0xffffff, leafforest: 0xc8f0a0, hotcrater: 0xff9a7a, twinkle: 0xc0e8ff, iceparadise: 0x9adcff, musicplant: 0xffa8e0, toy: 0xffe080, skycanyon: 0xffe0b8,
};
export const debrisTint = (zone?: string) => ZONE_TINT[zone ?? ''] ?? 0xffffff;

/** Een brokstuk met een groenblauwe gloed eromheen (Silver houdt het vast). */
export class Rock {
  readonly spr: Sprite;
  private glow: Sprite;
  /** beweegt hij zelf (in een animatie), of in de baan om Silver? */
  busy = false;
  constructor(readonly scene: Phaser.Scene, x: number, y: number, readonly tint: number, anim = 'dbr_rock', scale = 2, depth = 6) {
    this.spr = scene.add.sprite(x, y, 'silver').play({ key: anim, startFrame: Phaser.Math.Between(0, 5) }).setScale(scale).setDepth(depth).setTint(tint);
    this.glow = scene.add.sprite(x, y, 'silver', this.spr.frame.name).setTintFill(TEAL).setAlpha(0.5);
    scene.events.on('postupdate', this.follow, this);
    this.follow();
  }
  private follow() {
    const { spr, glow } = this;
    if (!spr.active) { this.destroy(); return; }
    glow.setFrame(spr.frame.name).setPosition(spr.x, spr.y).setRotation(spr.rotation).setDepth(spr.depth - 0.05).setVisible(spr.visible)
      .setScale(spr.scaleX * (1 + 5 / spr.width)).setAlpha(spr.alpha * (0.42 + Math.sin(this.scene.time.now / 130) * 0.14));
  }
  destroy() { this.scene.events.off('postupdate', this.follow, this); this.glow.destroy(); if (this.spr.active) this.spr.destroy(); }
  /** Breekt in stukken. */
  shatter(scale = 0.6) {
    const { x, y } = this.spr;
    K.play(this.scene, x, y, 'kfx_rubble', { scale, depth: 17, tint: this.tint });
    for (let i = 0; i < 4; i++) {
      const p = this.scene.add.sprite(x, y, 'silver').play('dbr_chip').setScale(1.4).setTint(this.tint).setDepth(17), a = Phaser.Math.FloatBetween(-2.8, -0.3);
      this.scene.tweens.add({ targets: p, x: x + Math.cos(a) * 46, duration: 420 });
      this.scene.tweens.add({ targets: p, y: y + 40, angle: 300, duration: 420, ease: 'Back.easeIn', onComplete: () => p.destroy() });
    }
    audio.sfx('rockethit', { volume: 0.35, rate: 1.5 });
    this.destroy();
  }
}

export class DebrisOrbit {
  private rocks: Rock[] = [];
  private t = 0;
  /** hoe ver de baan gedraaid is (telt op, zodat een andere snelheid de stenen niet laat verspringen) */
  private turn = 0;
  /** een animatie is ermee bezig: even niet bijhouden */
  hold = false;
  /** waar nieuwe brokstukken uit de grond komen */
  from?: { x: number; y: number };
  /** hoe wijd en hoe snel de baan is (Debris Storm draait om een vijand, wijder en sneller) */
  radius = 42;
  speed = 1.7;
  /** hoe hoog de baan is (0.33 = plat, 1 = rond) en hoe schuin hij staat */
  tall = 0.33;
  tilt = 0;

  constructor(private scene: Phaser.Scene, private s: Sprite, readonly tint: number, private center: (s: Sprite) => { x: number; y: number }) {}

  get count() { return this.rocks.length; }

  /** Evenveel brokstukken als de regels zeggen. */
  sync(n: number) {
    if (this.hold) return;
    while (this.rocks.length > n) this.rocks.pop()!.shatter();
    if (this.rocks.length < n) void this.lift(n - this.rocks.length, this.from?.x ?? this.s.x, this.from?.y ?? this.s.y);
    this.from = undefined;
  }
  /** Er komen er `n` uit de grond, en ze voegen zich bij de rest. */
  async lift(n: number, x: number, y: number) {
    const done: Array<Promise<void>> = [];
    for (let i = 0; i < n && this.rocks.length < MAX; i++) {
      const r = new Rock(this.scene, x + (i - (n - 1) / 2) * 22, y + 4, this.tint, 'dbr_rock', 0.6, 6);
      r.busy = true;
      this.rocks.push(r);
      done.push(new Promise(ok => this.scene.tweens.add({ targets: r.spr, y: y - Phaser.Math.Between(34, 56), scale: 2, duration: 240, delay: i * 55, ease: 'Back.easeOut', onComplete: () => { r.busy = false; ok(); } })));
    }
    if (done.length) audio.sfx('statup', { volume: 0.25, rate: 1.4 });
    await Promise.all(done);
  }
  /** De animatie neemt alle brokstukken over. */
  /** Brokstukken van iemand anders (Debris Storm: van Silver naar de vijand). */
  adopt(rocks: Rock[]) { rocks.forEach(r => { r.busy = false; }); this.rocks.push(...rocks); }
  take() { const all = this.rocks; this.rocks = []; all.forEach(r => { r.busy = true; }); return all; }
  /** Geraakt: er breekt er een, aan de kant waar de klap vandaan komt. */
  block(dir: number, keep = false) {
    if (keep) { // Storm Front: hij houdt ze allemaal vast
      const c = this.center(this.s);
      V.play(this.scene, c.x + dir * 26, c.y, 'svx_ring', { scale: 1.4, depth: 18, rate: 1.3 });
      return;
    }
    const r = [...this.rocks].sort((a, b) => dir * (b.spr.x - a.spr.x))[0];
    if (!r) return;
    this.rocks = this.rocks.filter(x => x !== r);
    const c = this.center(this.s);
    r.spr.setPosition(c.x + dir * 26, c.y);
    V.play(this.scene, r.spr.x, r.spr.y, 'svx_ring', { scale: 1, depth: 18, rate: 1.5 });
    r.shatter(0.7);
  }
  update(dt: number) {
    this.t += dt / 1000;
    this.turn += (dt / 1000) * this.speed;
    const m = this.center(this.s), n = Math.max(1, this.rocks.length);
    this.rocks.forEach((r, i) => {
      if (r.busy || !r.spr.active) return;
      const a = this.turn + (i / n) * Math.PI * 2, ex = Math.cos(a) * this.radius, ey = Math.sin(a) * this.radius * this.tall, co = Math.cos(this.tilt), si = Math.sin(this.tilt);
      const x = m.x + ex * co - ey * si, y = m.y + 2 + ex * si + ey * co + Math.sin(this.t * 3 + i) * 2, k = Math.min(1, dt * Math.max(1, this.speed / 3) / 90);
      r.spr.setPosition(r.spr.x + (x - r.spr.x) * k, r.spr.y + (y - r.spr.y) * k).setScale(2 + Math.sin(a) * 0.25).setDepth(this.s.depth + (Math.sin(a) > 0 ? 0.5 : -0.5)).setVisible(this.s.visible).setAlpha(this.s.alpha);
    });
  }
  destroy() { this.rocks.forEach(r => r.destroy()); this.rocks = []; }
}
