// ---------------------------------------------------------------------------
// Shadows ultimates: Super Barrage, Chaos Rampage, en Super Shadow als vorm waar hij een paar beurten in blijft (met Chaos Nightmare).
// Alleen beeld en geluid; de regels staan bij FORMS in fighters.ts. Sprites: 'shadowkit' (tools/build_shadow_moves.py).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { EMERALDS } from '../data/zones';
import { ADD, FIRE, GOLD, H, RED, W, aimSpear, blinkTarget, clone, flick, kfx, kloop, rnd, rndF, sparks, type Sprite } from './chaosMoves';
import { bigText, drawBolt, shockwave } from './ultimates';
import { closeIn, impact, jolt, sleep, tween, type HeroCtx } from './heroMoves';
import { darken } from './moveFx';
import { scatterEmeralds } from './superSonic';
import { aboard, burn, crater, impactFrame, inhale, Voyage } from './voyage';

type Pt = { x: number; y: number };
const SUN = 0xffe9a0;

// ---------------------------------------------------------------- bouwstenen
/** Super Shadow flitst ergens anders heen. */
async function warp(c: Pick<HeroCtx, 'scene' | 's'>, x: number, y: number, right: boolean, fast = false) {
  const { scene, s } = c;
  if (!fast) { s.play('shadowss_out'); await sleep(scene, 95); }
  flick(scene, s.x, s.y - 36, GOLD);
  s.setVisible(false);
  audio.sfx('dash', { volume: 0.4, rate: 1.5, throttle: 40 });
  await sleep(scene, fast ? 16 : 45);
  s.setPosition(x, y).setFlipX(right).setVisible(true);
  flick(scene, x, y - 36, GOLD);
  if (!fast) { s.play('shadowss_in'); await sleep(scene, 115); }
}
/** Vonken en brokjes die opstijgen rond iemand die oplaadt. */
function embers(scene: Phaser.Scene, at: () => Pt, spread: number, colors = [GOLD, 0xffffff, FIRE], depth = 17) {
  const ev = scene.time.addEvent({ delay: 18, loop: true, callback: () => {
    const a = at(), p = scene.add.sprite(a.x + rnd(-spread, spread), a.y + rnd(-6, 6), 'battlefx', `btg_twinkle_${rnd(0, 2)}`).setTint(colors[rnd(0, colors.length - 1)]).setDepth(depth).setBlendMode(ADD).setScale(rndF(0.6, 1.3), rndF(1, 2));
    scene.tweens.add({ targets: p, y: p.y - rnd(40, 110), alpha: 0, duration: rnd(260, 520), ease: 'Quad.easeIn', onComplete: () => p.destroy() });
  } });
  return () => ev.remove();
}
/** Een koepel van licht op de grond, in blokjes van 4 px zodat hij bij de sprites past: CHAOS BLAST. */
export function dome(scene: Phaser.Scene, x: number, ground: number, r: number, ms = 620, depth = 16) {
  const g = scene.add.graphics().setDepth(depth), st = { r: 8, inner: 0, a: 1 };
  const draw = () => {
    g.clear();
    for (const [k, col, al] of [[1, 0xff3a1a, 0.95], [0.94, 0xff7a4a, 0.95], [0.86, 0xffb8a0, 0.92], [0.7, 0xffffff, 0.85]] as const) {
      const R = st.r * k, hole = st.inner * st.r;
      if (R <= hole) continue;
      g.fillStyle(col, al * st.a);
      for (let y = 0; y < R; y += 4) {
        const w = Math.round(Math.sqrt(R * R - y * y) / 4) * 4, h = y < hole ? Math.round(Math.sqrt(hole * hole - y * y) / 4) * 4 : 0;
        if (h > 0) { g.fillRect(x - w, ground - y - 4, w - h, 4); g.fillRect(x + h, ground - y - 4, w - h, 4); } else g.fillRect(x - w, ground - y - 4, w * 2, 4);
      }
    }
  };
  scene.tweens.add({ targets: st, r, duration: ms * 0.4, ease: 'Cubic.easeOut', onUpdate: draw });
  scene.tweens.add({ targets: st, inner: 1, delay: ms * 0.42, duration: ms * 0.5, ease: 'Quad.easeIn', onUpdate: draw });
  scene.tweens.add({ targets: st, a: 0.2, r: r * 1.2, delay: ms * 0.55, duration: ms * 0.45, onUpdate: draw, onComplete: () => g.destroy() });
}
/** CHAOS... BLAST! Alles trekt naar hem toe, even niks, en dan de koepel. De klap valt op het moment dat hij openklapt. */
async function chaosBlast(c: HeroCtx, size = 1) {
  const { scene, s, target } = c, cam = scene.cameras.main, mid = { x: s.x, y: s.y - 38 };
  s.play('shadowss_roar').chain('shadowss_scream');
  audio.sfx('beamcharge', { volume: 0.6 });
  const pull = scene.time.addEvent({ delay: 12, loop: true, callback: () => {
    const a = rndF(0, Math.PI * 2), d = rnd(70, 150), p = scene.add.rectangle(mid.x + Math.cos(a) * d, mid.y + Math.sin(a) * d * 0.8, rnd(6, 16), 3, [RED, FIRE, 0xffffff][rnd(0, 2)], 0.95).setRotation(a).setDepth(s.depth + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: p, x: mid.x, y: mid.y, scaleX: 0.2, duration: 240, ease: 'Quad.easeIn', onComplete: () => p.destroy() });
  } });
  const core = scene.add.circle(mid.x, mid.y, 6, 0xff5a2a, 0.9).setDepth(s.depth + 1).setBlendMode(ADD);
  scene.tweens.add({ targets: core, scale: 4.5, duration: 460, ease: 'Quad.easeIn' });
  cam.shake(480, 0.004);
  await sleep(scene, 470);
  pull.remove();
  await tween(scene, { targets: core, scale: 0, duration: 70 });
  core.destroy();
  await sleep(scene, 60);
  c.strike();
  cam.flash(170, 255, 150, 110);
  cam.shake(620, 0.02 * size);
  audio.sfx('bigexplosion');
  dome(scene, mid.x, Math.max(c.floor, s.y) + 4, 128 * size, 640, s.depth - 1);
  shockwave(scene, mid.x, mid.y, 0xff5a3a, 230 * size, 620);
  if (!c.missed) {
    blinkTarget(c, 0xffffff, 120);
    const boom = (dx: number, k: number, wait: number) => scene.time.delayedCall(wait, () => kfx(scene, target.x + dx, c.floor + 8, 'sdx_boom', { ground: true, scale: k, depth: 19 }));
    boom(0, 2.6 * size, 60); boom(-38, 1.7 * size, 170); boom(40, 1.8 * size, 240);
  }
  sparks(scene, mid.x, mid.y, 22, 150 * size, [RED, GOLD, 0xffffff]);
  await sleep(scene, 560);
}
/** De emeralds draaien steeds sneller om hem heen en slaan in hem; hij tuimelt, wordt wit, en is dan goud. */
async function become(c: Pick<HeroCtx, 'scene' | 's'>, fast = false) {
  const { scene, s } = c, cam = scene.cameras.main, ground = s.y, D = s.depth;
  if (!fast) {
    s.play('shd_windup').chain('shd_armsup');
    const ems = EMERALDS.map(col => scene.add.sprite(s.x, s.y, 'emeralds', `emerald_${col}_0`).setScale(1.2).play(`emerald_${col}`));
    const o = { a: 0, r: 100, t: 0 };
    audio.sfx('ringchime', { volume: 0.7 });
    scene.tweens.add({ targets: s, y: ground - 16, duration: 800, ease: 'Sine.easeInOut' });
    const tilt = () => Math.sin(o.a * 0.4) * 0.5;
    await tween(scene, { targets: o, a: Math.PI * 5, r: 0, duration: 900, ease: 'Sine.easeIn', onUpdate: () => ems.forEach((e, i) => {
      const a = o.a + (i / ems.length) * Math.PI * 2, ex = Math.cos(a) * o.r, ey = Math.sin(a) * o.r * 0.34, k = tilt();
      e.setPosition(s.x + ex * Math.cos(k) - ey * Math.sin(k), s.y - 40 + ex * Math.sin(k) + ey * Math.cos(k)).setDepth(Math.sin(a) > 0 ? D + 1 : D - 1);
    }) });
    ems.forEach(e => e.destroy());
    cam.flash(120, 255, 255, 255);
    audio.sfx('explosion2', { volume: 0.5 });
  }
  const g = scene.add.graphics().setDepth(D + 2).setBlendMode(ADD);
  const zap = scene.time.addEvent({ delay: 50, loop: true, callback: () => { g.clear(); for (let i = 0; i < 3; i++) { const a = rndF(0, Math.PI * 2), d = rnd(40, 78); drawBolt(g, s.x, s.y - 38, s.x + Math.cos(a) * d, s.y - 38 + Math.sin(a) * d, 8, 2, i ? GOLD : RED); } } });
  s.play(fast ? 'shadowss_change' : 'shadowss_tumble');
  await sleep(scene, fast ? 160 : 300);
  if (!fast) { s.play('shadowss_change'); await sleep(scene, 330); }
  zap.remove();
  g.destroy();
  cam.flash(140, 255, 245, 190);
  cam.shake(260, 0.01);
  audio.sfx('spinrelease', { volume: 0.8 });
  s.play('shadowss_born').chain('shadowss_idle');
  shockwave(scene, s.x, s.y - 38, GOLD, 130, 480);
  shockwave(scene, s.x, s.y - 38, RED, 90, 400);
  sparks(scene, s.x, s.y - 38, 20, 100, [GOLD, 0xffffff, RED]);
  scene.tweens.add({ targets: s, y: ground, duration: 240, ease: 'Sine.easeIn' });
  await sleep(scene, fast ? 160 : 300);
}
/** Terug op zijn plek, en weer gewoon Shadow. */
async function unbecome(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  await warp(c, home.x, home.y, dir > 0);
  s.setTintFill(0xffffff);
  shockwave(scene, s.x, s.y - 38, GOLD, 70, 320);
  sparks(scene, s.x, s.y - 38, 10, 60, [GOLD, 0xffffff]);
  audio.sfx('ringchime', { volume: 0.5, rate: 0.7 });
  await sleep(scene, 70);
  s.play('shd_release').clearTint();
  await sleep(scene, 240);
}

// ---------------------------------------------------------------- Super Barrage
/** Hoe meer Boost, hoe meer Super Shadows er om het doelwit staan. Ze gooien allemaal tegelijk, en dan komt hij zelf. */
export async function superBarrage(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, n = Phaser.Math.Clamp(c.boost || 6, 2, 6);
  const light = darken(c, 0.66, 0x170608, 400);
  await become(c, c.quick);
  // 1. omsingelen: op elke plek blijft een gouden Shadow staan, met twee speren boven zijn hoofd
  const D = target.depth, ring: Array<{ g: Sprite; sp: Sprite[] }> = [];
  const order = [0, 3, 1, 4, 2, 5].filter(i => i < n);
  for (const [k, i] of order.entries()) {
    const a = Math.PI * (dir > 0 ? 0.86 : 0.14) + (i / n) * Math.PI * 2, x = Phaser.Math.Clamp(tc.x + Math.cos(a) * 124, 30, W - 30), y = Phaser.Math.Clamp(tc.y + up + Math.sin(a) * 66, c.bodyHeight(s) + 14, 206), right = x < tc.x;
    await warp(c, x, y, right, true);
    s.anims.stop();
    s.setTexture('shadowkit', 'shadowss_throw_0');
    const g = clone(c, x, y, 'shadowss_throw_0', right, SUN, 0.95, Math.sin(a) > 0 ? D + 1 : D - 1);
    const sp = [-1, 1].map(q => { const o = aimSpear(scene, x + q * 13, y - 88, tc.x, tc.y, true, 0); scene.tweens.add({ targets: o, scale: 1, duration: 130, ease: 'Back.easeOut' }); return o; });
    ring.push({ g, sp });
    audio.sfx('cursormove', { volume: 0.55, rate: 0.8 + k * 0.13 });
    await sleep(scene, 66);
  }
  await warp(c, Phaser.Math.Clamp(tc.x - dir * 150, 34, W - 34), Math.max(c.bodyHeight(s) + 20, tc.y + up - 6), dir > 0);
  s.play('shadowss_charge');
  audio.voice('shadowhah');
  await sleep(scene, 220);
  // 2. VUUR
  const hitOne = (x: number, y: number, i: number) => {
    if (c.missed) return;
    impact(scene, x, y, i % 2 ? 1 : -1, i % 2 ? GOLD : 0xffffff, 1);
    blinkTarget(c, i % 2 ? GOLD : 0xffffff, 40);
    jolt(scene, target, i % 2 ? 1 : -1, 3);
    cam.shake(60, 0.006);
    audio.sfx('punch', { volume: 0.35, rate: 1.2 + (i % 4) * 0.12, throttle: 36 });
  };
  const fly = async (o: Sprite, wait: number, i: number) => {
    await sleep(scene, wait);
    const to = c.missed ? { x: tc.x + rnd(-110, 110), y: tc.y - 60 } : { x: tc.x + rnd(-15, 15), y: tc.y + rnd(-16, 14) };
    audio.sfx('laser', { volume: 0.1, rate: 2, throttle: 40 });
    await tween(scene, { targets: o, x: to.x, y: to.y, duration: 115, ease: 'Quad.easeIn' });
    o.destroy();
    hitOne(to.x, to.y, i);
  };
  s.play('shadowss_throw');
  ring.forEach(r => r.g.setFrame('shadowss_throw_3'));
  const shots: Promise<void>[] = [];
  let i = 0;
  for (const q of [0, 1]) for (const r of ring) shots.push(fly(r.sp[q], 40 + i * 48, i++));
  // en nog een golf uit elke hand
  const wave = n * 2 * 48 + 60;
  for (const [k, r] of ring.entries()) for (const q of [0, 1]) shots.push((async () => { await sleep(scene, wave + k * 40 + q * 90); const o = aimSpear(scene, r.g.x + (r.g.flipX ? 18 : -18), r.g.y - 42, tc.x, tc.y, true, 0.9); await fly(o, 0, k + q); })());
  await Promise.all(shots);
  ring.forEach((r, k) => scene.tweens.add({ targets: r.g, alpha: 0, x: tc.x, y: tc.y + up, duration: 190, delay: k * 18, ease: 'Quad.easeIn', onComplete: () => r.g.destroy() }));
  // 3. en dan komt hij zelf
  await warp(c, tc.x - dir * 8, Math.max(c.bodyHeight(s) + 6, tc.y + up), dir > 0);
  s.setDepth(D + 2);
  void bigText(scene, W / 2 - dir * 50, 128, 'CHAOS... BLAST!', '#ff5a3a');
  await chaosBlast(c, 1.05);
  c.restoreTarget();
  light(300);
  await unbecome(c);
}

// ---------------------------------------------------------------- Chaos Rampage
/** Geen plan meer, alleen woede: hij ketst dwars door het beeld, steeds sneller, en stort zich van boven op het doelwit. */
export async function chaosRampage(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, D = target.depth;
  const light = darken(c, 0.7, 0x240004, 320);
  await become(c, c.quick);
  // hij brult: alles wordt rood
  s.play('shadowss_roar').chain('shadowss_scream');
  s.setTint(0xff9a80);
  audio.voice('shadowult');
  const stop = embers(scene, () => ({ x: s.x, y: s.y }), 26, [RED, 0xff7a3a, 0xffffff], s.depth + 1);
  for (let i = 0; i < 2; i++) { shockwave(scene, s.x, s.y - 38, RED, 120 + i * 60, 420); cam.shake(160, 0.009); audio.sfx('explosion2', { volume: 0.5, rate: 0.7 + i * 0.2 }); await sleep(scene, 150); }
  // heen en weer, elke keer uit een andere hoek
  const dashes = c.quick ? 4 : 8, base = target.x;
  s.setDepth(D + 2);
  for (let i = 0; i < dashes; i++) {
    const right = i % 2 === 0 ? dir > 0 : dir < 0, sx = right ? 1 : -1, slope = [0.1, -0.35, 0.45, -0.15, 0.6, -0.5, 0.25, -0.05][i % 8], ms = Math.max(95, 170 - i * 11);
    const oy = c.missed ? -46 : 0, x0 = tc.x - sx * 340, y0 = tc.y + up + oy - slope * 340, x1 = tc.x + sx * 340, y1 = tc.y + up + oy + slope * 340;
    s.play(i % 3 === 2 ? 'shadowss_spin' : 'shadowss_run').setFlipX(right).setPosition(i ? x0 : s.x, i ? y0 : s.y);
    const line = scene.add.rectangle(tc.x, tc.y + oy, 760, 9, RED, 0.75).setRotation(Math.atan2(slope * sx, sx)).setDepth(D + 1).setBlendMode(ADD), core = scene.add.rectangle(tc.x, tc.y + oy, 760, 3, 0xffffff, 0.95).setRotation(line.rotation).setDepth(D + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: [line, core], scaleY: 0, delay: 40, duration: 240, ease: 'Quad.easeIn', onComplete: () => { line.destroy(); core.destroy(); } });
    audio.sfx('dash', { volume: 0.6, rate: 0.9 + i * 0.08, throttle: 30 });
    const ghost = scene.time.addEvent({ delay: 12, loop: true, callback: () => { const g = clone(c, s.x, s.y, s.frame.name, s.flipX, 0xff4a3a, 0.65, D + 1); scene.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() }); } });
    let hit = false;
    await tween(scene, { targets: s, x: x1, y: y1, duration: ms, ease: 'Linear', onUpdate: () => {
      if (hit || (s.x - tc.x) * sx < -8) return;
      hit = true;
      if (c.missed) { audio.sfx('whoosh', { volume: 0.4 }); return; }
      impact(scene, tc.x, tc.y, sx, i % 2 ? RED : GOLD, 1.4);
      sparks(scene, tc.x, tc.y, 6, 60, [RED, GOLD, 0xffffff]);
      blinkTarget(c, 0xffb0a0, 45);
      target.x = base;
      jolt(scene, target, sx, 6);
      cam.shake(90, 0.009);
      audio.sfx('punch', { volume: 0.6, rate: 0.9 + i * 0.07 });
    } });
    ghost.remove();
  }
  // van heel hoog naar beneden
  stop();
  await sleep(scene, 130);
  s.play('shadowss_spin').setFlipX(dir > 0).setPosition(tc.x + (c.missed ? dir * 70 : 0), -30);
  const shade = scene.add.ellipse(tc.x, c.floor, 10, 4, 0, 0.5).setDepth(D - 1);
  scene.tweens.add({ targets: shade, scaleX: 8, scaleY: 4, duration: 170 });
  const fall = embers(scene, () => ({ x: s.x, y: s.y - 30 }), 16, [RED, FIRE, 0xffffff], D + 1);
  audio.sfx('whoosh', { volume: 0.8, rate: 0.7 });
  await tween(scene, { targets: s, y: tc.y + up, duration: 180, ease: 'Quad.easeIn' });
  fall();
  shade.destroy();
  c.strike();
  s.play('shadowss_punch');
  cam.flash(150, 255, 110, 90);
  cam.shake(520, 0.02);
  audio.sfx('bigexplosion', { volume: 0.9 });
  dome(scene, s.x, c.floor + 4, 92, 520, D - 1);
  if (!c.missed) for (const [dx, k, w] of [[0, 2.4, 0], [-44, 1.6, 90], [44, 1.6, 150]] as const) scene.time.delayedCall(w, () => kfx(scene, tc.x + dx, c.floor + 8, 'sdx_boom', { ground: true, scale: k, depth: 19 }));
  await sleep(scene, 470);
  c.restoreTarget();
  s.clearTint();
  light(300);
  await unbecome(c);
}

// ---------------------------------------------------------------- Super Shadow (vorm)
/** De transformatie naar de vorm: emeralds, bliksem, de grote tekening over rood en zwart, en dan slaat hij als een meteoor op zijn platform in. */
export async function superShadowTransform(c: Pick<HeroCtx, 'scene' | 's' | 'home' | 'dir'> & { onSuper: () => void }) {
  const { scene, s, home, dir } = c, cam = scene.cameras.main, D = s.depth;
  const dim = scene.add.rectangle(0, 0, W, H, 0x1c0206, 1).setOrigin(0).setAlpha(0).setDepth(D - 3);
  scene.tweens.add({ targets: dim, alpha: 0.6, duration: 500 });
  await become(c);
  s.play('shadowss_charge');
  const stop = embers(scene, () => ({ x: s.x, y: s.y }), 30, [GOLD, RED, 0xffffff], D + 1);
  cam.shake(420, 0.006);
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.2 });
  await sleep(scene, 330);
  // de tekening: zwart tegen rood, met een scheur ertussen
  const sheet = scene.add.rectangle(0, 0, W, H, 0xffffff, 1).setOrigin(0).setAlpha(0).setDepth(64);
  await tween(scene, { targets: sheet, alpha: 1, duration: 110, ease: 'Quad.easeIn' });
  stop();
  s.setVisible(false);
  const bg = scene.add.graphics().setDepth(60);
  bg.fillStyle(0x0a0608, 1).fillRect(0, 0, W, H).fillStyle(0xc8142a, 1).fillPoints([{ x: 150, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 60, y: H }] as Phaser.Math.Vector2[], true);
  bg.fillStyle(0xffffff, 1).fillPoints([{ x: 142, y: 0 }, { x: 152, y: 0 }, { x: 62, y: H }, { x: 48, y: H }] as Phaser.Math.Vector2[], true);
  const lines = scene.time.addEvent({ delay: 22, loop: true, callback: () => { const l = scene.add.rectangle(W + 60, rnd(0, H), rnd(60, 180), rnd(1, 4), rnd(0, 1) ? 0xff5a6a : 0x7a0a18, 0.9).setDepth(61); scene.tweens.add({ targets: l, x: -120, duration: rnd(170, 300), onComplete: () => l.destroy() }); } });
  const art = scene.add.image(W / 2 + 70, H / 2 + 6, 'shadowkit', 'sdx_bust_0').setScale(3.2).setDepth(63), shade = scene.add.image(art.x + 8, art.y + 8, 'shadowkit', 'sdx_bust_0').setScale(3.2).setDepth(62).setTintFill(0x1a0206).setAlpha(0.7);
  audio.sfx('explosion2', { volume: 0.5, rate: 0.6 });
  audio.voice('shadowlaugh');
  scene.tweens.add({ targets: sheet, alpha: 0, duration: 200 });
  for (const o of [art, shade]) scene.tweens.add({ targets: o, x: o.x - 34, duration: 820, ease: 'Cubic.easeOut' });
  await sleep(scene, 820);
  await tween(scene, { targets: sheet, alpha: 1, duration: 80, ease: 'Quad.easeIn' });
  lines.remove();
  [bg, art, shade].forEach(o => o.destroy());
  // als een meteoor terug op zijn platform
  s.play('shadowss_spin').setFlipX(dir > 0).setPosition(home.x - dir * 90, -50).setVisible(true);
  scene.tweens.add({ targets: sheet, alpha: 0, duration: 150 });
  const tail = embers(scene, () => ({ x: s.x, y: s.y - 30 }), 14, [GOLD, RED, 0xffffff], D + 1);
  audio.sfx('whoosh', { volume: 0.9, rate: 0.7 });
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 230, ease: 'Quad.easeIn' });
  tail();
  c.onSuper();
  s.setData('flare', 0.6).play('shadowss_pose');
  cam.flash(120, 255, 210, 130);
  cam.shake(420, 0.015);
  audio.sfx('bigexplosion', { volume: 0.7 });
  dome(scene, home.x, home.y + 6, 84, 560, D - 1);
  shockwave(scene, home.x, home.y - 36, GOLD, 150, 460);
  sparks(scene, home.x, home.y - 36, 20, 110, [GOLD, RED, 0xffffff]);
  const fl = { f: 0.6 };
  await tween(scene, { targets: fl, f: 0, duration: 480, ease: 'Sine.easeOut', onUpdate: () => s.setData('flare', fl.f) });
  for (const o of [sheet, dim]) scene.tweens.add({ targets: o, alpha: 0, duration: 260, onComplete: () => o.destroy() });
  await sleep(scene, 160);
}

/** De vorm is op: het goud barst van hem af, de emeralds vliegen weg, en hij zakt even door zijn knie. */
export async function superShadowEnd(scene: Phaser.Scene, s: Sprite, idle: string) {
  const ground = s.y;
  scene.tweens.add({ targets: s, y: ground - 16, duration: 300, ease: 'Sine.easeOut' });
  audio.sfx('ringchime', { volume: 0.5, rate: 0.6 });
  for (let i = 0; i < 4; i++) { s.setTintFill(i % 2 ? RED : 0xffffff); await sleep(scene, 55); s.clearTint(); await sleep(scene, 45); }
  shockwave(scene, s.x, s.y - 34, GOLD, 60, 360);
  sparks(scene, s.x, s.y - 36, 16, 70, [GOLD, SUN, 0xffffff]);
  // gouden scherven vallen van hem af
  for (let i = 0; i < 14; i++) {
    const p = scene.add.triangle(s.x + rnd(-14, 14), s.y - rnd(14, 64), 0, 0, rnd(4, 8), 2, 2, rnd(5, 10), [GOLD, SUN, 0xc89a2a][i % 3]).setDepth(s.depth + 1);
    scene.tweens.add({ targets: p, x: p.x + rnd(-46, 46), angle: rnd(-400, 400), duration: 620 });
    scene.tweens.add({ targets: p, y: ground + rnd(-4, 6), duration: 620, ease: 'Back.easeIn', onComplete: () => p.destroy() });
  }
  audio.sfx('monitorbreak', { volume: 0.5, rate: 1.3 });
  scatterEmeralds(scene, s);
  s.play('shd_fall');
  await tween(scene, { targets: s, y: ground, duration: 240, ease: 'Quad.easeIn' });
  s.play('shd_land');
  await sleep(scene, 260);
  s.play('shd_crouch');
  await sleep(scene, 330);
  s.play(idle);
  await sleep(scene, 160);
}

/** Chaos Nightmare, de aanval van Super Shadow. Elke beurt anders, en elke beurt verder weg: door de wolken, in de ruimte, en dan Chaos Blast. */
export async function chaosNightmare(c: HeroCtx) {
  if (c.missed || c.echo) return shortNightmare(c);
  return (c.turns ?? 3) >= 3 ? skySaw(c) : c.turns === 2 ? spearStorm(c) : spaceBlast(c);
}
/** Een gouden nabeeld van Super Shadow. */
function goldEcho(c: HeroCtx, ms = 220, alpha = 0.6, tint = SUN) {
  const g = clone(c, c.s.x, c.s.y, c.s.frame.name, c.s.flipX, tint, alpha, c.s.depth - 0.5);
  g.setRotation(c.s.rotation);
  c.scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.destroy() });
}
/** Een klap van een combo: knal, flits, en het doelwit tolt weg. */
function bash(c: HeroCtx, side: number, n: number, size = 1.2) {
  const { scene, target } = c, p = c.center(target);
  impact(scene, p.x - side * 6, p.y + rnd(-8, 8), side, n % 2 ? RED : GOLD, size);
  sparks(scene, p.x, p.y, 4, 50, [RED, GOLD, 0xffffff]);
  blinkTarget(c, 0xffffff, 40);
  scene.cameras.main.shake(60, 0.006 + size * 0.001);
  audio.sfx('punch', { volume: 0.5, rate: 0.9 + n * 0.05, throttle: 30 });
}

/** Beurt 1. Een uppercut, en dan slaat hij hem van alle kanten omhoog, dwars door de wolken. Bovenaan wordt hij een zaag, en boort hem terug de grond in. */
async function skySaw(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, up = c.bodyHeight(s) * 0.45, floor = c.floor, trip = new Voyage(scene, c.zone), pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 14));
  await warp(c, pos.x, pos.y, dir > 0);
  const a0 = aboard(c), M = { x: W / 2 + dir * 26, y: 124 }, R = Math.max(40, target.displayWidth * 0.5 + 24);
  // 1. de uppercut
  s.play('shadowss_punch');
  await sleep(scene, 118);
  bash(c, dir, 0, 2);
  cam.flash(90, 255, 220, 150);
  audio.sfx('bosshit', { volume: 0.7 });
  shockwave(scene, pos.x, pos.y - 30, GOLD, 120, 360);
  const rise = trip.up(1700), tail = burn(scene, () => c.center(target), 1, 1.2, target.displayWidth * 0.35, 18.3);
  void a0.to(M.x, M.y, 380, { angle: dir * 300 });
  scene.tweens.add({ targets: s, y: s.y - 30, duration: 200, ease: 'Quad.easeOut' });
  await sleep(scene, 300);
  // 2. overal tegelijk: tien klappen, en van elke blijft zijn schim even staan
  const list: Array<[string, number, number]> = [['chop', 3.14, 50], ['rocket', 0, 70], ['punch', 2.4, 112], ['spin', 5.2, 40], ['chop', 0.6, 50], ['rocket', 3.9, 70], ['spin', 1.6, 40], ['punch', 3.14, 112], ['chop', 5.8, 50], ['rocket', 4.71, 70]];
  for (const [i, [anim, a, at]] of list.entries()) {
    const p = c.center(target), x = p.x + dir * Math.cos(a) * R, y = Math.max(c.bodyHeight(s) + 2, p.y + up + Math.sin(a) * R * 0.8), side = x < p.x ? 1 : -1, k = 1.8 + i * 0.09;
    await warp(c, x, y, side > 0, true);
    s.play({ key: `shadowss_${anim}`, timeScale: k });
    await sleep(scene, at / k);
    goldEcho(c, 460, 0.75);
    bash(c, side, i, 1.1 + i * 0.08);
    scene.tweens.add({ targets: target, x: M.x + side * rnd(8, 24), y: M.y + a0.half + rnd(-16, 12), angle: target.angle + side * rnd(70, 150), duration: 90, ease: 'Quad.easeOut' });
    await sleep(scene, 52 - i * 2);
  }
  await rise;
  tail();
  // 3. boven de wolken: hij is weg ... en hangt recht boven hem
  scene.tweens.add({ targets: target, x: M.x, y: M.y + 24 + a0.half, angle: 0, duration: 320, ease: 'Sine.easeOut' });
  await warp(c, M.x, Math.max(c.bodyHeight(s) + 2, 84), dir > 0);
  s.play('shadowss_charge');
  audio.voice('shadowhah');
  audio.sfx('beamcharge', { volume: 0.6, rate: 1.5 });
  const suck = inhale(scene, () => ({ x: s.x, y: s.y - 40 }), [GOLD, RED, 0xffffff], [60, 170], 12);
  await sleep(scene, 380);
  suck();
  // 4. de zaag
  s.play({ key: 'shadowss_spin', timeScale: 1.7 });
  audio.sfx('spindash', { volume: 0.8, rate: 1.2 });
  const trail = scene.time.addEvent({ delay: 14, loop: true, callback: () => goldEcho(c, 170, 0.55, rnd(0, 1) ? SUN : 0xff7a5a) });
  await tween(scene, { targets: s, y: M.y + 24 + up - 16, duration: 90, ease: 'Quad.easeIn' });
  bash(c, dir, 1, 1.9);
  await impactFrame(c, 90);
  const fall = trip.down(820), fire = burn(scene, () => ({ x: s.x, y: s.y - 34 }), -1, 1.9, 26, 18.6), saw = scene.time.addEvent({ delay: 62, loop: true, callback: () => bash(c, rnd(0, 1) ? 1 : -1, rnd(0, 9), 1.1) }), ride = { x: M.x, y: M.y + 24 };
  await Promise.all([fall, tween(scene, { targets: ride, x: a0.x, y: 150, duration: 820, ease: 'Sine.easeInOut', onUpdate: () => { target.setPosition(ride.x + rnd(-3, 3), ride.y + a0.half).setAngle(target.angle + 16); s.setPosition(ride.x, ride.y + up - 18); } })]);
  saw.remove();
  fire();
  a0.hud();
  scene.tweens.add({ targets: s, x: a0.x, y: a0.y - 8, duration: 90, ease: 'Quad.easeIn' });
  await a0.crash(90);
  trail.remove();
  // 5. de inslag
  c.strike();
  s.play('shadowss_pose');
  cam.flash(150, 255, 190, 130);
  cam.shake(640, 0.02);
  audio.sfx('bigexplosion', { volume: 0.9 });
  audio.sfx('bosshit', { volume: 0.8 });
  crater(c, a0.x, 1, [GOLD, RED]);
  for (const [dx, k, w] of [[0, 2.8, 0], [-48, 1.8, 90], [48, 1.8, 150], [-18, 2.1, 230]] as const) scene.time.delayedCall(w, () => kfx(scene, a0.x + dx, floor + 8, 'sdx_boom', { ground: true, scale: k, depth: 19 }));
  await warp(c, a0.x - dir * 96, home.y, dir > 0, true);
  s.play('shadowss_pose');
  await sleep(scene, 520);
  await warp(c, home.x, home.y, dir > 0);
  a0.home();
}

/** Beurt 2. Chaos Control: opeens hangen ze in de ruimte, met de aarde boven hun hoofd. Zes Shadows, en overal speren die stilhangen in de lucht. Dan knipt hij. */
async function spearStorm(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, up = c.bodyHeight(s) * 0.45, floor = c.floor, trip = new Voyage(scene, c.zone), tc = c.center(target);
  // 1. hij staat achter hem, hand op zijn schouder...
  await warp(c, tc.x + dir * Math.max(30, target.displayWidth * 0.5 + 8), tc.y + up, dir < 0);
  const a0 = aboard(c), M = { x: W / 2 + dir * 46, y: 152 }, S = { x: W / 2 - dir * 158, y: 206 };
  s.play('shadowss_charge');
  audio.sfx('ringchime', { volume: 0.7, rate: 0.5 });
  kfx(scene, tc.x, tc.y, 'sdx_rune', { scale: 2.6, depth: 18.5, tint: 0xffd08a, add: true });
  shockwave(scene, tc.x, tc.y, GOLD, 150, 420);
  await sleep(scene, 260);
  cam.flash(260, 255, 250, 220);
  audio.sfx('freeze', { volume: 0.6 });
  // ...en weg zijn ze
  void trip.toSpace('above', 1);
  target.setPosition(M.x, M.y + a0.half);
  const drift = scene.tweens.add({ targets: target, angle: dir * 24, y: M.y + a0.half + 6, duration: 2600, ease: 'Sine.easeInOut' });
  s.setPosition(S.x, S.y).setFlipX(dir > 0).play('shadowss_idle');
  await sleep(scene, 420);
  target.anims.pause();
  // 2. om hem heen verschijnen ze, een voor een, met steeds meer speren
  const D = 18.8, ring: Sprite[] = [], spears: Sprite[] = [], hang = (x: number, y: number, k = 1.1) => { const o = aimSpear(scene, x, y, M.x, M.y, true, 0).setDepth(19.4); scene.tweens.add({ targets: o, scale: k, duration: 120, ease: 'Back.easeOut' }); spears.push(o); };
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (dir > 0 ? 1 : 0) + (i / 6) * 6.283 + 0.5, x = Phaser.Math.Clamp(M.x + Math.cos(a) * 138, 26, W - 26), y = Phaser.Math.Clamp(M.y + up + Math.sin(a) * 78, c.bodyHeight(s) + 6, 262), right = x < M.x;
    flick(scene, x, y - 36, GOLD);
    ring.push(clone(c, x, y, 'shadowss_charge_0', right, SUN, 0.95, Math.sin(a) > 0 ? 19.2 : D));
    for (const q of [-1, 0, 1]) hang(x + q * 17, y - 88 + Math.abs(q) * 8);
    audio.sfx('cursormove', { volume: 0.5, rate: 0.8 + i * 0.12 });
    await sleep(scene, 74);
  }
  // ...en nog een hele kring erachter
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; hang(M.x + Math.cos(a) * 196, M.y + Math.sin(a) * 118, 0.9); if (i % 2) await sleep(scene, 18); }
  audio.sfx('emeraldget', { volume: 0.4, rate: 0.7 });
  // 3. alles hangt stil. Hij kijkt niet eens
  s.play('shadowss_pose');
  void bigText(scene, S.x + dir * 66, 40, 'CHAOS...', '#ffe14a');
  const quiver = scene.time.addEvent({ delay: 40, loop: true, callback: () => spears.forEach(o => { o.x += rnd(-1, 1); }) });
  await sleep(scene, 620);
  quiver.remove();
  // 4. ...en dan valt alles tegelijk
  s.play('shadowss_throw');
  audio.voice('shadowhah');
  ring.forEach(g => g.setFrame('shadowss_throw_3'));
  cam.shake(1000, 0.008);
  await Promise.all(spears.map(async (o, i) => {
    await sleep(scene, 40 + i * 24);
    const to = { x: M.x + rnd(-18, 18), y: M.y + rnd(-16, 16) }, side = o.x < M.x ? 1 : -1;
    audio.sfx('laser', { volume: 0.09, rate: 2, throttle: 40 });
    await tween(scene, { targets: o, x: to.x, y: to.y, duration: 105, ease: 'Quad.easeIn' });
    o.destroy();
    impact(scene, to.x, to.y, side, i % 2 ? GOLD : 0xffffff, 0.9 + (i % 3) * 0.2);
    blinkTarget(c, i % 2 ? GOLD : 0xffffff, 34);
    target.x = M.x + side * rnd(2, 6);
    if (i % 5 === 0) shockwave(scene, M.x, M.y, i % 2 ? RED : GOLD, 80, 240);
    audio.sfx('punch', { volume: 0.4, rate: 1 + (i % 6) * 0.08, throttle: 34 });
  }));
  ring.forEach((g, k) => { flick(scene, g.x, g.y - 36, GOLD); scene.tweens.add({ targets: g, alpha: 0, duration: 120, delay: k * 20, onComplete: () => g.destroy() }); });
  // 5. de laatste speer is groter dan hijzelf
  await warp(c, M.x - dir * 150, 250, dir > 0, true);
  s.play('shadowss_charge');
  const E = { x: W / 2, y: 18 }, from = { x: s.x + dir * 6, y: s.y - 92 }, big = aimSpear(scene, from.x, from.y, M.x, M.y, true, 0).setDepth(20.5), suck = inhale(scene, () => from, [GOLD, RED, 0xffffff], [60, 190], 10, 20.4);
  audio.sfx('beamcharge', { volume: 0.7, rate: 1.1 });
  await tween(scene, { targets: big, scale: 3.8, duration: 520, ease: 'Back.easeOut' });
  suck();
  void bigText(scene, S.x + dir * 76, 46, 'NIGHTMARE!', '#ff5a3a');
  await sleep(scene, 160);
  s.play('shadowss_throw');
  audio.sfx('spinrelease', { volume: 0.9 });
  await tween(scene, { targets: big, x: M.x, y: M.y, duration: 120, ease: 'Quad.easeIn' });
  audio.sfx('bosshit', { volume: 0.8 });
  bash(c, dir, 3, 2.4);
  await impactFrame(c, 120, true);
  // hij neemt hem mee, recht op de aarde af, tot er alleen nog een lichtje over is
  drift.stop();
  target.anims.resume();
  const aim = Math.atan2(E.y - M.y, E.x - M.x), SPEAR = Phaser.Math.DegToRad(38), k0 = target.scaleX, fly = { t: 0 };
  s.play('shadowss_pose');
  audio.sfx('rocketup', { volume: 0.8, rate: 0.7 });
  await tween(scene, { targets: fly, t: 1, duration: 520, ease: 'Quad.easeIn', onUpdate: () => {
    const x = M.x + (E.x - M.x) * fly.t, y = M.y + (E.y - M.y) * fly.t, k = 1 - fly.t * 0.95;
    big.setPosition(x, y).setRotation(aim - SPEAR).setScale(3.8 * k).setTint(fly.t > 0.6 ? 0xff9a4a : 0xffd884);
    target.setScale(k0 * k, Math.abs(k0) * k).setPosition(x, y + a0.half * k).setAngle(fly.t * 500 * dir);
  } });
  big.setVisible(false);
  target.setVisible(false);
  sparks(scene, E.x, E.y, 10, 40, [0xffffff, GOLD, RED], 20);
  shockwave(scene, E.x, E.y, 0xffffff, 44, 360);
  shockwave(scene, E.x, E.y, GOLD, 90, 520);
  await sleep(scene, 300);
  // 6. beneden: hij komt als een vallende ster uit de lucht
  s.setVisible(false);
  target.setScale(k0, Math.abs(k0)).setPosition(a0.x - dir * 120, 40 + a0.half).setVisible(true);
  big.setScale(3.4).setDepth(18.9).setVisible(true).setTint(0xffa04a);
  const fall = trip.down(640), heat = burn(scene, () => c.center(target), -1, 2, 24, 18.4), ride = { x: a0.x - dir * 120, y: 60 };
  await Promise.all([fall, tween(scene, { targets: ride, x: a0.x, y: 140, duration: 640, ease: 'Sine.easeIn', onUpdate: () => { target.setPosition(ride.x + rnd(-3, 3), ride.y + a0.half).setAngle(dir * 70); big.setPosition(ride.x, ride.y).setRotation(Math.atan2(90, dir * 50) - SPEAR); } })]);
  heat();
  a0.hud();
  scene.tweens.add({ targets: big, x: a0.x, y: floor - 10, duration: 80, ease: 'Quad.easeIn', onComplete: () => big.destroy() });
  await a0.crash(80);
  c.strike();
  cam.flash(170, 255, 220, 150);
  cam.shake(700, 0.021);
  audio.sfx('bigexplosion', { volume: 0.9 });
  crater(c, a0.x, 1.1, [0xffffff, GOLD, RED]);
  for (let i = 0; i < 6; i++) scene.time.delayedCall(i * 80, () => kfx(scene, a0.x + (i % 2 ? 1 : -1) * i * 16, floor + 8, 'sdx_boom', { ground: true, scale: 2.9 - i * 0.28, depth: 19 }));
  await sleep(scene, 520);
  s.setPosition(home.x, home.y).setVisible(true);
  flick(scene, home.x, home.y - 36, GOLD);
  s.play('shadowss_in').chain('shadowss_idle');
  a0.home();
  await sleep(scene, 180);
}

/** Beurt 3. Boven de dampkring, met alle emeralds om zich heen, laat hij alles los: CHAOS BLAST. Je ziet hem zelfs vanuit de ruimte. */
async function spaceBlast(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, up = c.bodyHeight(s) * 0.45, floor = c.floor, trip = new Voyage(scene, c.zone), tc = c.center(target);
  // 1. hij brult, en de grond laat los
  const a0 = aboard(c), M = { x: W / 2 + dir * 58, y: 120 }, S = { x: W / 2 - dir * 40, y: 120 + up + 6 };
  s.play('shadowss_roar').chain('shadowss_scream');
  audio.voice('shadowult');
  const ash = embers(scene, () => ({ x: s.x, y: s.y }), 60, [RED, 0xff7a3a, 0xffffff], 20.5), ash2 = embers(scene, () => ({ x: tc.x, y: floor }), 70, [RED, 0xff7a3a, 0xffffff], 19.5);
  for (let i = 0; i < 2; i++) { shockwave(scene, s.x, s.y - 38, i ? GOLD : RED, 150 + i * 60, 420); cam.shake(200, 0.009); audio.sfx('explosion2', { volume: 0.5, rate: 0.7 + i * 0.2 }); await sleep(scene, 190); }
  ash(); ash2();
  // 2. mee omhoog, sneller dan geluid
  await warp(c, a0.x - dir * Math.max(28, target.displayWidth * 0.5 + 8), tc.y + up, dir > 0, true);
  s.play('shadowss_punch');
  await sleep(scene, 110);
  bash(c, dir, 0, 1.9);
  const rise = trip.up(760), fire = burn(scene, () => ({ x: (s.x + target.x) / 2, y: target.y }), 1, 2, 40, 18.3);
  s.play('shadowss_run');
  void a0.to(M.x, M.y, 420, { angle: dir * 360 });
  await tween(scene, { targets: s, x: S.x, y: S.y, duration: 420, ease: 'Quad.easeOut' });
  await rise;
  await trip.toSpace('orbit', 480);
  fire();
  // 3. de emeralds draaien om hem heen, en al het licht stroomt naar hem toe
  s.play('shadowss_charge');
  audio.sfx('beamcharge', { volume: 0.9, rate: 0.6 });
  void bigText(scene, W / 2 - dir * 130, 40, 'CHAOS...', '#ff5a3a');
  const heart = () => ({ x: s.x, y: s.y - 38 }), ems = EMERALDS.map(col => scene.add.sprite(s.x, s.y, 'emeralds', `emerald_${col}_0`).setScale(0).play(`emerald_${col}`)), o = { a: 0, r: 130 };
  const suck = inhale(scene, heart, [RED, GOLD, 0xffffff], [110, 280], 9), runes = [1, -1].map((way, i) => kloop(scene, s.x, s.y - 38, 'sdx_rune', { scale: 0.4, depth: 18.6 - i * 0.1, tint: i ? RED : 0xffd08a, add: true }).setData('way', way)), g = scene.add.graphics().setDepth(20.6).setBlendMode(ADD);
  runes.forEach((r, i) => { scene.tweens.add({ targets: r, scale: 4 + i * 2, duration: 900, ease: 'Cubic.easeOut' }); scene.tweens.add({ targets: r, angle: i ? -500 : 500, duration: 1700 }); });
  const zap = scene.time.addEvent({ delay: 46, loop: true, callback: () => { const m = heart(); g.clear(); for (let i = 0; i < 4; i++) { const a = rndF(0, 6.283), d = rnd(50, 130); drawBolt(g, m.x, m.y, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.8, 9, 2, i % 2 ? GOLD : RED); } } });
  scene.tweens.add({ targets: ems, scale: 1.5, duration: 260, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: target, x: M.x - dir * 10, angle: `+=${dir * 30}`, duration: 1500, ease: 'Sine.easeIn' });
  await tween(scene, { targets: o, a: Math.PI * 9, duration: 1650, ease: 'Quad.easeIn', onUpdate: () => {
    o.r = 130 - (o.a / (Math.PI * 9)) * 96;
    cam.shake(40, 0.001 + (o.a / 28) * 0.008);
    ems.forEach((e, i) => { const a = o.a + (i / 7) * 6.283; e.setPosition(s.x + Math.cos(a) * o.r, s.y - 38 + Math.sin(a) * o.r * 0.42).setDepth(Math.sin(a) > 0 ? 20.4 : 18.8); });
  } });
  suck();
  zap.remove();
  g.destroy();
  // 4. een tel helemaal niks
  ems.forEach(e => scene.tweens.add({ targets: e, x: s.x, y: s.y - 38, scale: 0, duration: 110, onComplete: () => e.destroy() }));
  runes.forEach(r => scene.tweens.add({ targets: r, scale: 0, duration: 130, onComplete: () => r.destroy() }));
  await sleep(scene, 150);
  s.play('shadowss_roar');
  await impactFrame(c, 260);
  // 5. CHAOS BLAST
  a0.hud(80);
  s.play('shadowss_scream');
  void bigText(scene, W / 2 + dir * 10, 92, 'CHAOS BLAST!', '#ffffff');
  const m = heart(), burst = [0, 1, 2].map(i => kloop(scene, m.x, m.y, 'sdx_burst', { scale: 1, depth: 18.4 - i * 0.1, tint: [0xffffff, 0xffc08a, 0xff7a5a][i], alpha: 0.95 }));
  burst.forEach((b, i) => { scene.tweens.add({ targets: b, scale: 5.4 + i * 1.6, duration: 620, delay: i * 90, ease: 'Cubic.easeOut' }); scene.tweens.add({ targets: b, alpha: 0, delay: 680 + i * 60, duration: 320, onComplete: () => b.destroy() }); });
  c.strike();
  cam.flash(260, 255, 170, 130);
  cam.shake(1500, 0.024);
  audio.sfx('bigexplosion');
  audio.sfx('explosion', { volume: 0.9, rate: 0.6 });
  [RED, GOLD, 0xffffff, RED].forEach((k, i) => scene.time.delayedCall(i * 110, () => shockwave(scene, m.x, m.y, k, 330, 700)));
  for (let i = 0; i < 14; i++) scene.time.delayedCall(60 + i * 52, () => { const a = rndF(0, 6.283), d = rnd(20, 170); kfx(scene, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.6 + 50, 'sdx_boom', { ground: true, scale: rndF(1.4, 3), depth: 19.5 }); });
  scene.tweens.add({ targets: target, x: M.x + dir * 70, y: M.y - 30 + a0.half, angle: dir * 700, duration: 900, ease: 'Cubic.easeOut' });
  sparks(scene, m.x, m.y, 30, 220, [RED, GOLD, 0xffffff]);
  await sleep(scene, 900);
  // 6. zo ziet het eruit vanuit de ruimte
  a0.hud(120, 0);
  for (const q of [s, target]) q.setVisible(false);
  void trip.toSpace('earth', 420, false);
  await sleep(scene, 130);
  const P = { x: W / 2 + dir * 40, y: 150 };
  kfx(scene, P.x, P.y + 30, 'sdx_boom', { ground: true, scale: 1.7, depth: 14, rate: 0.7 });
  for (const [i, k] of [0xffffff, RED, GOLD].entries()) scene.time.delayedCall(i * 90, () => { const r = scene.add.sprite(P.x, P.y, 'battlefx').setTint(k).setDepth(13).setScale(0.3, 0.12).play({ key: 'btg_wave', timeScale: 0.6 }); scene.tweens.add({ targets: r, scaleX: 6, scaleY: 1.7, duration: 700, ease: 'Cubic.easeOut', onComplete: () => r.destroy() }); });
  audio.sfx('explosion2', { volume: 0.6, rate: 0.5 });
  cam.shake(300, 0.006);
  await sleep(scene, 640);
  // 7. en ze vallen terug
  target.setVisible(true).setPosition(M.x, 60 + a0.half);
  s.setVisible(true).setPosition(home.x, 60).setFlipX(dir > 0).play('shadowss_idle');
  const fall = trip.down(540), smoke = burn(scene, () => c.center(target), -1, 1.4, 18, 18.4);
  scene.tweens.add({ targets: target, x: a0.x, y: a0.y - 70, angle: dir * 1080, duration: 540, ease: 'Sine.easeIn' });
  scene.tweens.add({ targets: s, y: home.y - 34, duration: 540, ease: 'Sine.easeInOut' });
  await fall;
  smoke();
  a0.hud();
  await a0.crash(90);
  cam.shake(320, 0.014);
  audio.sfx('explosion', { volume: 0.7, rate: 0.8 });
  crater(c, a0.x, 0.8, [GOLD, RED]);
  kfx(scene, a0.x, floor + 8, 'sdx_boom', { ground: true, scale: 2.3, depth: 19 });
  await tween(scene, { targets: s, y: home.y, duration: 240, ease: 'Sine.easeOut' });
  a0.home();
  await sleep(scene, 160);
}

/** De korte versie (op zijn plek): bij een tweede doelwit, of als hij mist. */
async function shortNightmare(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, D = target.depth, depth0 = s.depth;
  const light = darken(c, 0.55, 0x1c0408, 220);
  const gold = (ms = 220) => { const g = clone(c, s.x, s.y, s.frame.name, s.flipX, SUN, 0.6, s.depth - 1); scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.destroy() }); };
  if ((c.turns ?? 3) >= 3) {
    // ---- de trappenstorm: hij draait om het doelwit heen
    const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18));
    await warp(c, pos.x, pos.y, dir > 0);
    s.setDepth(D + 2).play('shadowss_spin');
    const st = { a: Math.PI * (dir > 0 ? 1 : 0) }, R = Math.max(38, target.displayWidth * 0.5 + 20);
    const ev = scene.time.addEvent({ delay: 20, loop: true, callback: () => gold(180) });
    let n = 0;
    await tween(scene, { targets: st, a: st.a + dir * Math.PI * 4, duration: 760, ease: 'Sine.easeInOut', onUpdate: () => {
      s.setPosition(tc.x + Math.cos(st.a) * R, pos.y + Math.sin(st.a) * 20).setFlipX(s.x < tc.x).setDepth(D + (Math.sin(st.a) > 0 ? 2 : -1));
      const k = Math.floor(Math.abs(st.a - Math.PI) / (Math.PI / 2));
      if (k === n) return;
      n = k;
      if (c.missed) { audio.sfx('whoosh', { volume: 0.3, throttle: 60 }); return; }
      impact(scene, tc.x + rnd(-10, 10), tc.y + rnd(-16, 12), s.x < tc.x ? 1 : -1, n % 2 ? RED : GOLD, 1.1);
      blinkTarget(c, 0xffffff, 40);
      cam.shake(60, 0.006);
      audio.sfx('punch', { volume: 0.5, rate: 0.9 + n * 0.06, throttle: 40 });
    } });
    ev.remove();
    s.setDepth(D + 2).setPosition(pos.x, pos.y).setFlipX(dir > 0);
    s.play('shadowss_rocket');
    scene.tweens.add({ targets: s, y: s.y - 26, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    await sleep(scene, 105);
    c.strike();
    if (c.missed) audio.sfx('whoosh', { volume: 0.6 });
    else {
      cam.flash(90, 255, 220, 150);
      cam.shake(240, 0.013);
      audio.sfx('bosshit', { volume: 0.8 });
      shockwave(scene, tc.x, tc.y, GOLD, 96, 380);
      sparks(scene, tc.x, tc.y, 16, 90, [GOLD, RED, 0xffffff]);
      kfx(scene, tc.x, tc.y, 'sdx_magic', { scale: 2.8, flip: dir < 0, depth: 19, tint: 0xffd08a });
    }
    await sleep(scene, 320);
  } else if (c.turns === 2) {
    // ---- de speren: hij hangt boven het veld en laat ze regenen; de laatste is zo groot als het doelwit
    const hang = { x: Phaser.Math.Clamp(tc.x - dir * 96, 40, W - 40), y: Math.max(c.bodyHeight(s) + 12, tc.y - 4) };
    await warp(c, hang.x, hang.y, dir > 0);
    s.play('shadowss_charge');
    const N = 10, list = Array.from({ length: N }, (_, i) => {
      const x = tc.x + (i - (N - 1) / 2) * 24 - dir * 46, o = aimSpear(scene, x, 14 + (i % 2) * 14, tc.x, tc.y, true, 0);
      scene.tweens.add({ targets: o, scale: 1.1, delay: i * 26, duration: 110, ease: 'Back.easeOut', onStart: () => audio.sfx('cursormove', { volume: 0.4, rate: 0.9 + i * 0.07, throttle: 20 }) });
      return o;
    });
    await sleep(scene, 480);
    s.play('shadowss_throw');
    await Promise.all(list.map(async (o, i) => {
      await sleep(scene, i * 44);
      const to = c.missed ? { x: tc.x + dir * 70 + rnd(-30, 30), y: c.floor } : { x: tc.x + rnd(-16, 16), y: tc.y + rnd(-14, 14) };
      audio.sfx('laser', { volume: 0.1, rate: 2, throttle: 40 });
      await tween(scene, { targets: o, x: to.x, y: to.y, duration: 110, ease: 'Quad.easeIn' });
      o.destroy();
      if (c.missed) { c.dust(to.x, to.y, 1); return; }
      impact(scene, to.x, to.y, i % 2 ? 1 : -1, i % 2 ? GOLD : 0xffffff, 1);
      jolt(scene, target, i % 2 ? 1 : -1, 3);
      cam.shake(50, 0.005);
      audio.sfx('punch', { volume: 0.35, rate: 1.2, throttle: 36 });
    }));
    s.play('shadowss_charge');
    const top = { x: tc.x - dir * 70, y: 4 }, big = aimSpear(scene, top.x, top.y, tc.x, tc.y, true, 0);
    audio.sfx('beamcharge', { volume: 0.4, rate: 1.8 });
    await tween(scene, { targets: big, scale: 4.2, duration: 260, ease: 'Back.easeOut' });
    s.play('shadowss_throw');
    await tween(scene, { targets: big, x: tc.x + (c.missed ? dir * 90 : 0), y: c.missed ? c.floor : tc.y, duration: 120, ease: 'Quad.easeIn' });
    c.strike();
    big.destroy();
    cam.flash(120, 255, 230, 160);
    cam.shake(340, 0.016);
    audio.sfx('explosion', { volume: 0.9 });
    if (!c.missed) { kfx(scene, tc.x, c.floor + 8, 'sdx_boom', { ground: true, scale: 2.3, depth: 19 }); shockwave(scene, tc.x, tc.y, GOLD, 110, 420); sparks(scene, tc.x, tc.y, 18, 100, [GOLD, 0xffffff, RED]); }
    await sleep(scene, 380);
  } else {
    // ---- de laatste beurt: alles eruit
    await warp(c, tc.x - dir * 10, Math.max(c.bodyHeight(s) + 6, tc.y + up), dir > 0);
    s.setDepth(D + 2);
    void bigText(scene, W / 2 - dir * 50, 128, 'CHAOS... BLAST!', '#ff5a3a');
    await chaosBlast(c, 1);
  }
  c.restoreTarget();
  light(280);
  await warp(c, home.x, home.y, dir > 0);
  s.setDepth(depth0);
}
