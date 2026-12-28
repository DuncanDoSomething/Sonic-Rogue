// ---------------------------------------------------------------------------
// De reis van de Super-vormen: van de zone omhoog door de wolken (Hub Skies, Sonic Advance 3), naar de ruimte (het laatste gevecht van
// Sonic Advance 2, True Area 53), en weer terug naar beneden. De vechters blijven in beeld hangen; de wereld schuift achter ze langs.
// Dieptes: alles hier ligt op 11 tot 13, boven de zone en onder de vechters (19 en 20). Boven de 30 is de interface.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { BT } from './battleFx';
import { nudged, sleep, tween, type HeroCtx } from './heroMoves';
import { TEAL } from './debris';
import { fadeHud, K, V } from './silverMoves';

const W = 480, H = 270, DEEP = 11, ADD = Phaser.BlendModes.ADD;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
export type Pt = { x: number; y: number };
type Img = Phaser.GameObjects.Image;

/** Welke lucht bij welke zone hoort. */
const SKY: Record<string, string> = { route99: 'route99', leafforest: 'route99', sunset: 'sunset', hotcrater: 'sunset', toy: 'toy', musicplant: 'cyber', twinkle: 'twinkle', iceparadise: 'twinkle', skycanyon: 'route99' };
/** De aarde in de ruimte (omgekeerd, dus onderaan): zijn midden en straal op het scherm. */
export const EARTH = { x: W / 2 + 2, y: 332, r: 196 };

export class Voyage {
  private sky?: Img;
  private space?: Img;
  private ev?: Phaser.Time.TimerEvent;
  constructor(private scene: Phaser.Scene, private zone = '') {}

  private swap(old: Img | undefined, ms: number) { if (old) this.scene.time.delayedCall(ms, () => old.destroy()); }
  /** Wat er langs raast: wolken en strepen, of in de ruimte alleen strepen. `way` 1 = wij gaan omhoog, -1 = naar beneden. */
  rush(kind: 'sky' | 'stars', way: 1 | -1, gap = 26) {
    this.ev?.remove();
    const { scene } = this, from = way > 0 ? -90 : H + 90, to = way > 0 ? H + 110 : -110;
    this.ev = scene.time.addEvent({ delay: gap, loop: true, callback: () => {
      const near = rnd(0, 3) === 0, l = scene.add.sprite(rnd(0, W), from, 'silverfx', 'svx_fall_0').setScale(2).setDepth(near ? 21 : DEEP + 0.6).setAlpha(near ? 0.8 : 0.55).setBlendMode(ADD);
      scene.tweens.add({ targets: l, y: to, duration: rnd(130, 210), onComplete: () => l.destroy() });
      if (kind === 'stars' || rnd(0, 1)) return;
      const p = scene.add.sprite(rnd(-30, W + 30), from, 'silverfx', `svx_cloud${rnd(0, 3)}_0`).setScale(near ? 3 : 2).setDepth(near ? 21.5 : DEEP + 0.5).setFlipX(rnd(0, 1) === 1).setAlpha(near ? 0.9 : 0.75);
      scene.tweens.add({ targets: p, y: to, duration: near ? 220 : 380, onComplete: () => p.destroy() });
    } });
  }
  still() { this.ev?.remove(); this.ev = undefined; }

  private makeSky(y: number) {
    this.sky?.destroy();
    this.sky = this.scene.add.image(W / 2, y, `hubsky_${SKY[this.zone] ?? 'route99'}`).setOrigin(0.5, 0).setScale(2).setDepth(DEEP).setAlpha(0);
    return this.sky;
  }
  /** Omhoog: de zone valt weg, de wolken schieten voorbij, tot aan de sterren. */
  async up(ms: number) {
    const sky = this.makeSky(H - 512);
    audio.sfx('rocketup', { volume: 0.8, rate: 0.9 });
    this.rush('sky', 1);
    this.scene.tweens.add({ targets: sky, alpha: 1, duration: 130 });
    await tween(this.scene, { targets: sky, y: 0, duration: ms, ease: 'Sine.easeInOut' });
    this.still();
  }
  /** De ruimte in. 'orbit' = vlak boven de dampkring, 'earth' = de hele aarde onder je, 'above' = de aarde hangt boven je hoofd. */
  async toSpace(kind: 'orbit' | 'earth' | 'above', ms: number, lines = true) {
    const { scene } = this, old = this.space, sky = this.sky, orbit = kind === 'orbit', y = orbit ? -50 : kind === 'earth' ? 40 : -50;
    const im = scene.add.image(W / 2, kind === 'earth' ? -50 : y, orbit ? 'space_final' : 'area53').setOrigin(0.5, 0).setScale(2).setDepth(DEEP + 0.2).setAlpha(0).setFlipY(kind === 'earth');
    this.space = im;
    if (ms <= 1) { im.setAlpha(1).setY(0); old?.destroy(); } else {
      if (lines) this.rush('stars', 1, 34);
      scene.tweens.add({ targets: im, alpha: 1, duration: Math.min(ms * 0.5, 240) });
      this.swap(old, 260);
      await tween(scene, { targets: im, y: 0, duration: ms, ease: 'Sine.easeOut' });
      this.still();
    }
    this.sky = undefined;
    sky?.destroy();
    // (en heel langzaam verder)
    scene.tweens.add({ targets: im, y: orbit ? -14 : kind === 'earth' ? -24 : -20, duration: 6000 });
  }
  /** En weer naar beneden, tot vlak boven de zone. */
  async down(ms: number) {
    const { scene } = this, old = this.space, had = !!this.sky, sky = this.makeSky(0);
    this.space = undefined;
    // (hangen ze al boven de wolken, dan is de lucht er gewoon nog: anders zie je heel even de zone erdoorheen)
    sky.setDepth(DEEP + 0.3).setAlpha(had ? 1 : 0);
    audio.sfx('whoosh', { volume: 0.9, rate: 0.45 });
    this.rush('sky', -1, 20);
    scene.tweens.add({ targets: sky, alpha: 1, duration: 120 });
    this.swap(old, 130);
    await tween(scene, { targets: sky, y: H - 512, duration: ms, ease: 'Quad.easeIn' });
    this.land();
  }
  /** De zone is er weer. */
  land(ms = 110) {
    this.still();
    for (const o of [this.sky, this.space]) if (o) this.scene.tweens.add({ targets: o, alpha: 0, duration: ms, onComplete: () => o.destroy() });
    this.sky = this.space = undefined;
  }
}

/** Een staart van vlammen achter iets dat door de lucht raast (`way` 1 = omhoog). Geeft een functie om te stoppen. */
export function burn(scene: Phaser.Scene, at: () => Pt, way: 1 | -1, size = 1, spread = 14, depth = 18.5, tint?: number) {
  const ev = scene.time.addEvent({ delay: 15, loop: true, callback: () => {
    const p = at(), f = BT.loop(scene, p.x + rnd(-spread, spread), p.y + way * rnd(4, 16), 'bt_fire', { scale: rndF(1, 2) * size, depth: depth + rndF(-0.4, 0.4), rot: way > 0 ? Math.PI : 0, flip: rnd(0, 1) === 1, tint });
    scene.tweens.add({ targets: f, y: f.y + way * rnd(50, 110), scale: 0.4, alpha: 0.1, duration: rnd(190, 320), onComplete: () => f.destroy() });
  } });
  return () => ev.remove();
}
/** Vonkjes die van alle kanten naar een punt toe stromen. */
export function inhale(scene: Phaser.Scene, at: () => Pt, colors: number[], r: [number, number] = [90, 220], gap = 14, depth = 18.5) {
  const ev = scene.time.addEvent({ delay: gap, loop: true, callback: () => {
    const m = at(), a = rndF(0, 6.283), d = rnd(...r), p = scene.add.sprite(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.75, 'battlefx', `btg_twinkle_${rnd(0, 2)}`).setTint(colors[rnd(0, colors.length - 1)]).setDepth(depth).setBlendMode(ADD).setScale(rndF(0.8, 1.8)).setRotation(a);
    scene.tweens.add({ targets: p, x: m.x, y: m.y, scale: 0.3, duration: rnd(200, 340), ease: 'Cubic.easeIn', onComplete: () => p.destroy() });
  } });
  return () => ev.remove();
}
/** Alles zwart met witte schimmen: het ene tel waarin alles stil staat, vlak voor (of op) de grote klap. */
export async function impactFrame(c: HeroCtx, ms: number, flip = false) {
  const { scene, s, target } = c, bg = scene.add.rectangle(0, 0, W, H, flip ? 0xffffff : 0, 1).setOrigin(0).setDepth(Math.min(s.depth, target.depth) - 0.6), col = flip ? 0 : 0xffffff;
  s.setTintFill(col);
  target.setTintFill(col);
  await sleep(scene, ms);
  s.clearTint();
  target.clearTint();
  bg.destroy();
}
/**
 * Het doelwit doet mee op reis: het krijgt zijn plek in beeld (`to` = waar zijn midden heen moet), en `home` zet alles weer terug.
 * De interface gaat even uit en komt bij `home` weer aan.
 */
export function aboard(c: HeroCtx) {
  const { scene, s, target } = c, x = nudged(target)?.x ?? target.x, y = target.y, half = y - c.center(target).y, sD = s.depth, tD = target.depth, sx = target.scaleX, sy = target.scaleY;
  scene.tweens.killTweensOf(target);
  target.setData('nudge', undefined).setX(x);
  // (een held staat er niet rustig bij als hij de lucht in geslagen wordt)
  const calm = target.anims.currentAnim?.key ?? '', hurt = calm.endsWith('idle') ? calm.replace(/idle$/, 'hurt') : '', ouch = hurt !== '' && scene.anims.exists(hurt);
  if (ouch) target.play(hurt);
  fadeHud(scene, 0, 220);
  s.setDepth(20);
  target.setDepth(19);
  return {
    x, y, half,
    /** het midden van het doelwit naar een punt */
    to: (px: number, py: number, ms: number, more: object = {}) => tween(scene, { targets: target, x: px, y: py + half, duration: ms, ease: 'Quad.easeOut', ...more }),
    hud: (ms = 160, on = 1) => fadeHud(scene, on, ms),
    /** weer op zijn plek storten */
    crash: async (ms = 120) => { target.setScale(sx, sy).setVisible(true); await tween(scene, { targets: target, x, y, angle: 0, duration: ms, ease: 'Quad.easeIn' }); },
    home: () => { scene.tweens.killTweensOf(target); fadeHud(scene, 1, 160); target.setPosition(x, y).setAngle(0).setScale(sx, sy).setVisible(true).setAlpha(1).clearTint().setDepth(tD); s.setDepth(sD); if (target.anims.isPaused) target.anims.resume(); if (ouch && target.anims.currentAnim?.key === hurt) target.play(calm); c.restoreTarget(); },
  };
}
/** Een inslag op de grond: stof, brokken, een golf en explosies (de kleuren horen bij wie hem maakt). */
export function crater(c: HeroCtx, x: number, size: number, colors: number[]) {
  const { scene, floor } = c;
  if (colors[0] === TEAL) V.play(scene, x, floor + 14, 'svx_bounce', { ground: true, scale: 2.2 * size, depth: 17.2, rate: 0.6 });
  K.play(scene, x, floor + 8, 'kfx_dirt', { ground: true, scale: 2.2 * size, depth: 17.3 });
  colors.forEach((k, i) => scene.time.delayedCall(i * 70, () => { const r = BT.play(scene, x, floor - 10, 'btg_wave', { scale: 1.5 * size, depth: 17, tint: k, rate: 0.9 }); scene.tweens.add({ targets: r, scale: (3.4 + i) * size, duration: 480, ease: 'Cubic.easeOut' }); }));
}
