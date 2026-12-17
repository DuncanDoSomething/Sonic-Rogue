// ---------------------------------------------------------------------------
// ESP Silver (Move Upgrade): een vorm waar hij een paar beurten in blijft. Zijn hele lijf gloeit in de kleur van zijn puin, en hij heeft maar
// een aanval: Mind Crush, elke beurt harder en groter (de reis naar de ruimte: voyage.ts). De regels staan bij FORMS in fighters.ts.
// Sprites: 'silveresp' (tools/build_silver.py): dezelfde poses als 'silver', omgekleurd.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { Rock, TEAL, type DebrisOrbit } from './debris';
import { sleep, tween, type HeroCtx } from './heroMoves';
import { darken } from './moveFx';
import { bigBlast, echo, flakes, grip, hitStar, K, lightning, pop, ring, smack, tintOf, V, warp } from './silverMoves';
import { shockBall } from './silverAlts';
import { bigText } from './ultimates';
import { aboard, burn, crater, Voyage, type Pt } from './voyage';

const W = 480, H = 270, ADD = Phaser.BlendModes.ADD;
const WHITE = 0xffffff;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
type Sprite = Phaser.GameObjects.Sprite;

// ---------------------------------------------------------------- de vorm
/** De gloed om hem heen: een grotere, ademende kopie achter hem. `g` is die van de vorige keer. */
export function espAura(scene: Phaser.Scene, s: Sprite, g: Sprite | undefined, clock: number) {
  const a = g ?? scene.add.sprite(0, 0, 'silveresp').setTintFill(TEAL).setBlendMode(ADD), k = 1.16 + Math.sin(clock / 150) * 0.05;
  return a.setTexture(s.texture.key, s.frame.name).setOrigin(0.5, 1).setVisible(s.visible && s.texture.key === 'silveresp').setFlipX(s.flipX).setAngle(s.angle).setScale(s.scaleX * k, s.scaleY * k)
    .setPosition(s.x, s.y + s.displayHeight * (k - 1) * 0.42).setDepth(s.depth - 0.4).setAlpha((0.34 + Math.sin(clock / 90) * 0.08) * s.alpha);
}
/** Een stat omhoog in zijn vorm: golven die uit hem rollen. */
export function espBoost(scene: Phaser.Scene, s: Sprite) {
  audio.sfx('statup', { volume: 0.6 });
  flakes(scene, s.x, s.y - 36, 12, 30);
  ring(scene, s.x, s.y - 34, TEAL, 70, 340);
  for (const side of [-1, 1]) {
    const g = scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setTintFill(TEAL).setAlpha(0.6).setDepth(s.depth - 0.5);
    scene.tweens.add({ targets: g, x: s.x + side * 34, alpha: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
  }
}

/** Hij rolt zich op in de lucht, alles wat los zit komt naar hem toe, en dan gaat zijn geest helemaal open. */
export async function espTransform(c: { scene: Phaser.Scene; s: Sprite; home: { x: number; y: number }; dir: number; debris?: DebrisOrbit; onSuper: () => void }) {
  const { scene, s, home, dir, debris } = c, cam = scene.cameras.main, D = s.depth, high = home.y - 40;
  const dim = scene.add.rectangle(0, 0, W, H, 0x020a18, 1).setOrigin(0).setAlpha(0).setDepth(D - 3);
  scene.tweens.add({ targets: dim, alpha: 0.8, duration: 400 });
  s.play('slv_gather');
  audio.sfx('beamcharge', { volume: 0.7, rate: 0.7 });
  await sleep(scene, 200);
  s.play('slv_curl');
  if (debris) { debris.speed = 5; void debris.lift(6, home.x, home.y); }
  scene.tweens.add({ targets: s, y: high, duration: 520, ease: 'Sine.easeOut' });
  // 1. strepen licht van alle kanten naar hem toe, steeds meer, en ringen die krimpen
  const st = { t: 0 };
  let flip = 0, lit = false, n = 0;
  const pull = scene.time.addEvent({ delay: 16, loop: true, callback: () => {
    const a = rndF(0, 6.28), r = rnd(120, 260), mx = s.x, my = s.y - 30, l = V.loop(scene, mx + Math.cos(a) * r, my + Math.sin(a) * r * 0.7, 'svx_spark', { scale: rndF(0.6, 1.3), depth: D + 1, add: true });
    n++;
    scene.tweens.add({ targets: l, x: mx, y: my, scale: 0.3, duration: rnd(200, 340), ease: 'Cubic.easeIn', onComplete: () => l.destroy() });
    if (n % 8 === 0) { const ring = scene.add.sprite(mx, my, 'silverfx', 'svx_rune_0').setScale(4.6).setAlpha(0.15).setDepth(D - 1).setBlendMode(ADD); scene.tweens.add({ targets: ring, scale: 0.4, alpha: 0.9, angle: 160, duration: 340, ease: 'Quad.easeIn', onComplete: () => ring.destroy() }); }
  } });
  await tween(scene, { targets: st, t: 1, duration: 1250, ease: 'Linear', onUpdate: () => {
    // zijn puin draait in een wijde, kantelende baan om hem heen, steeds sneller
    if (debris) { debris.speed = 3 + st.t * 13; debris.radius = 52 + st.t * 36; debris.tall = 0.34 + st.t * 0.2; debris.tilt = Math.sin(st.t * 9) * 0.5; }
    if (st.t > 0.25 && scene.time.now > flip) {
      lit = !lit;
      flip = scene.time.now + Phaser.Math.Linear(150, 34, (st.t - 0.25) / 0.75);
      s.play(lit ? 'esp_curl' : 'slv_curl');
      if (lit) { audio.sfx('ringchime', { volume: 0.22, rate: 0.8 + st.t, throttle: 30 }); cam.shake(50, 0.002 + st.t * 0.005); }
    }
  } });
  pull.remove();
  // 2. stil ... en open
  s.play('esp_curl');
  await sleep(scene, 130);
  c.onSuper();
  s.play('esp_front');
  cam.flash(260, 220, 255, 248);
  cam.shake(420, 0.016);
  audio.sfx('bigexplosion', { volume: 0.55, rate: 1.3 });
  audio.sfx('freeze', { volume: 0.5, rate: 0.8 });
  const m = { x: s.x, y: s.y - 34 };
  for (const [i, r] of [90, 170, 280].entries()) scene.time.delayedCall(i * 90, () => ring(scene, m.x, m.y, i % 2 ? WHITE : TEAL, r, 620));
  V.play(scene, s.x, home.y + 14, 'svx_quake', { ground: true, scale: 3.4, depth: D - 1, rate: 0.75 });
  V.play(scene, s.x, home.y + 18, 'svx_bounce', { ground: true, scale: 2.6, depth: D - 0.9, rate: 0.8 });
  flakes(scene, m.x, m.y, 40, 70);
  if (debris) { debris.radius = 150; debris.speed = 10; debris.tilt = 0; scene.tweens.add({ targets: debris, radius: 46, tall: 0.33, speed: 2.4, duration: 1100, ease: 'Sine.easeOut' }); }
  for (let i = 0; i < 5; i++) { const g = scene.add.sprite(s.x, s.y, 'silveresp', s.frame.name).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(dir > 0).setTintFill(TEAL).setAlpha(0.55).setDepth(D - 0.5); scene.tweens.add({ targets: g, scaleX: s.scaleX * (1.5 + i * 0.5), scaleY: s.scaleY * (1.4 + i * 0.4), alpha: 0, duration: 420 + i * 70, ease: 'Cubic.easeOut', onComplete: () => g.destroy() }); }
  await sleep(scene, 620);
  scene.tweens.add({ targets: dim, alpha: 0, duration: 320, onComplete: () => dim.destroy() });
  s.play('silveresp_pose');
  await tween(scene, { targets: s, y: home.y, duration: 300, ease: 'Sine.easeInOut' });
  await sleep(scene, 160);
}
/** De gloed dooft, en hij landt weer als gewone Silver. */
export async function espEnd(scene: Phaser.Scene, s: Sprite, idle: string) {
  audio.sfx('ringchime', { volume: 0.5, rate: 0.6 });
  for (let i = 0; i < 5; i++) { s.play(i % 2 ? 'esp_float' : 'slv_float'); await sleep(scene, 70); }
  const m = { x: s.x, y: s.y - 36 };
  ring(scene, m.x, m.y, TEAL, 70, 380);
  flakes(scene, m.x, m.y, 22, 34);
  s.play('slv_fall');
  await sleep(scene, 160);
  s.play('slv_land');
  await sleep(scene, 240);
  s.play(idle);
  await sleep(scene, 200);
}
/** Hij gaat neer in zijn vorm: het licht breekt uit hem, en dan valt hij. */
export async function espKO(scene: Phaser.Scene, s: Sprite) {
  const ground = s.y, cam = scene.cameras.main;
  s.play('silveresp_hurt').anims.pause();
  cam.flash(130, 200, 255, 246);
  cam.shake(220, 0.012);
  audio.sfx('explosion2', { volume: 0.6, rate: 0.7 });
  await sleep(scene, 240);
  for (let i = 0; i < 24; i++) { const a = rndF(0, 6.28), p = V.loop(scene, s.x, s.y - 34, 'svx_spark', { scale: rndF(0.8, 1.8), depth: s.depth + 1, add: true }); scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * rnd(40, 110), y: p.y + Math.sin(a) * rnd(30, 80), angle: rnd(-300, 300), alpha: 0, duration: 620, ease: 'Cubic.easeOut', onComplete: () => p.destroy() }); }
  ring(scene, s.x, s.y - 34, TEAL, 130, 480);
  audio.sfx('monitorbreak', { volume: 0.6 });
  await tween(scene, { targets: s, y: ground - 36, duration: 320, ease: 'Cubic.easeOut' });
  s.play('silver_hurt');
  await tween(scene, { targets: s, y: ground, duration: 280, ease: 'Quad.easeIn' });
  cam.shake(140, 0.008);
}

// ---------------------------------------------------------------- Mind Crush
/** De enige aanval van ESP Silver, elke beurt groter: 1. de tijd staat stil, 2. de zwaartekracht uit en weer aan, 3. hij bouwt een maan om de vijand heen. */
export async function mindCrush(c: HeroCtx) {
  const turn = Phaser.Math.Clamp(3 - (c.turns ?? 3), 0, 2);
  const far = !c.missed && !c.echo;
  return turn === 0 || !far ? frozenCrush(c, turn) : turn === 1 ? gravityCrush(c) : moonCrush(c);
}

/** Klap na klap blijft in de lucht hangen, want de tijd staat stil. Dan komen ze allemaal tegelijk aan, en knijpt hij de vijand fijn. */
async function frozenCrush(c: HeroCtx, turn: number) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main, hit = !c.missed, t0 = { x: target.x, y: target.y }, up = c.bodyHeight(s) * 0.45, sD = s.depth, tD = target.depth, tint = tintOf(c);
  s.setDepth(20);
  target.setDepth(19);
  const light = darken({ ...c, s: { depth: 14 }, target: { depth: 14 } } as unknown as HeroCtx, 0.74, 0x03101c, 180), rocks = c.debris?.take() ?? [];
  rocks.forEach(r => r.spr.setDepth(18));
  s.play('esp_push');
  audio.sfx('beamcharge', { volume: 0.6, rate: 1.3 });
  if (hit) { scene.tweens.killTweensOf(target); await tween(scene, { targets: target, y: Math.max(target.displayHeight + 14, t0.y - 26), duration: 240, ease: 'Sine.easeOut' }); } else await sleep(scene, 160);
  const m0 = c.center(target), p0 = hit ? m0 : { x: t0.x + dir * 10, y: m0.y }, R = Math.max(44, target.displayWidth * 0.5 + 28);
  // 1. het veld gaat dicht: twee runen draaien tegen elkaar in, en dan staat alles stil
  const runes = [1, -1].map((way, i) => scene.add.sprite(p0.x, p0.y, 'silverfx', 'svx_rune_0').setDepth(18.4 + i * 0.1).setBlendMode(ADD).setScale(0.3).setAngle(way * -220));
  runes.forEach((r, i) => scene.tweens.add({ targets: r, scale: (R + 16 - i * 14) / 15, duration: 200, ease: 'Back.easeOut' }));
  rocks.forEach((r, i) => { const a = (i / Math.max(1, rocks.length)) * 6.28; scene.tweens.add({ targets: r.spr, x: p0.x + Math.cos(a) * (R + 40), y: p0.y + Math.sin(a) * (R + 14) * 0.8, duration: 300, ease: 'Back.easeOut' }); });
  await tween(scene, { targets: runes, angle: 0, duration: 400, ease: 'Cubic.easeOut' });
  audio.sfx('freeze', { volume: 0.6 });
  if (hit) { target.anims.pause(); target.setTint(0x8ae8ff); }
  pop(scene, p0.x, p0.y, 'svx_burst_0', 0.5, 3, 240, 19.6);
  await sleep(scene, 80);
  // 2. negen klappen, van alle kanten; er gebeurt nog niks
  const ghosts: Sprite[] = [], list: Array<[string, number]> = [['esp_punch', 3.14], ['esp_kick', 0], ['esp_axe', 4.1], ['esp_flipkick', 5.3], ['esp_upkick', 2.4], ['esp_wheel', 0.8], ['esp_divekick', 4.7], ['esp_handstand', 1.6], ['esp_sweep', 3.6]];
  for (const [i, [anim, a]] of list.slice(0, c.echo ? 4 : 9).entries()) {
    const x = p0.x + dir * Math.cos(a) * (R + 18), y = Math.max(c.bodyHeight(s) + 2, p0.y + up + Math.sin(a) * (R + 2));
    await warp(c, x, y, x < p0.x, 8);
    s.play({ key: anim, timeScale: 2 });
    await sleep(scene, 46 - i * 2);
    ghosts.push(scene.add.sprite(s.x, s.y, 'silveresp', s.frame.name).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setDepth(19.5).setAlpha(0.85));
    await sleep(scene, 24);
  }
  await warp(c, c.home.x, c.home.y, dir > 0, 30);
  s.play('silveresp_pose');
  await sleep(scene, 280);
  // 3. en de tijd loopt weer: alles komt tegelijk aan
  audio.sfx('ringchime', { volume: 0.8, rate: 1.6 });
  cam.flash(120, 210, 255, 248);
  ghosts.forEach((e, i) => scene.tweens.add({ targets: e, x: p0.x, y: p0.y + up, alpha: 0, duration: 120, delay: i * 18, ease: 'Quad.easeIn', onStart: () => smack(c, { x: p0.x + rnd(-16, 16), y: p0.y + rnd(-16, 14) }, i % 2 ? 1 : -1, i, 1.2), onComplete: () => e.destroy() }));
  await sleep(scene, 300);
  target.clearTint();
  // 4. zijn hand gaat dicht
  s.play('esp_airthrow');
  while (rocks.length < 9) { const a = rndF(0, 6.28), r = new Rock(scene, p0.x + Math.cos(a) * 260, p0.y + Math.sin(a) * 170, tint, 'dbr_big', rndF(0.8, 1.5), 18); r.busy = true; rocks.push(r); }
  const release = grip(c), ball = hit ? shockBall(scene, () => p0, 46, 19.5) : () => undefined, sq = { r: R + 46, a: 0 };
  audio.sfx('beamcharge', { volume: 0.8 });
  runes.forEach((r, i) => scene.tweens.add({ targets: r, scale: 0.8, angle: i ? -300 : 300, duration: 460, ease: 'Cubic.easeIn' }));
  await tween(scene, { targets: sq, r: 26, a: 7, duration: 460, ease: 'Cubic.easeIn', onUpdate: () => { cam.shake(40, 0.002 + sq.a * 0.0011); rocks.forEach((r, i) => { const a = sq.a + (i / rocks.length) * 6.28, k = 0.25; r.spr.setPosition(r.spr.x + (p0.x + Math.cos(a) * sq.r - r.spr.x) * k, r.spr.y + (p0.y + Math.sin(a) * sq.r * 0.8 - r.spr.y) * k); }); } });
  s.play('esp_push');
  ball();
  release();
  runes.forEach(r => r.destroy());
  if (hit) target.anims.resume();
  c.strike();
  rocks.forEach(r => r.shatter(0.8));
  if (hit) {
    hitStar(scene, p0.x, p0.y, dir, 2.2 + turn * 0.4);
    ring(scene, p0.x, p0.y, TEAL, 130, 420);
    ring(scene, p0.x, p0.y, WHITE, 80, 320);
    flakes(scene, p0.x, p0.y, 30, 48);
    K.play(scene, p0.x, p0.y, 'kfx_boom', { scale: 2.2, depth: 19 });
    audio.sfx('explosion', { volume: 0.7 });
    cam.shake(320, 0.013);
  }
  await sleep(scene, 240);
  light(260);
  if (hit) await tween(scene, { targets: target, x: t0.x, y: t0.y, angle: 0, duration: 180, ease: 'Quad.easeIn' });
  s.setDepth(sD);
  target.setDepth(tD).setAngle(0);
  c.restoreTarget();
}

/** Hij zet de zwaartekracht uit: de vijand, de stenen, alles valt omhoog, tot boven de wolken. En dan weer aan, tien keer zo zwaar. */
async function gravityCrush(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, up = c.bodyHeight(s) * 0.45, tint = tintOf(c), floor = c.floor, trip = new Voyage(scene, c.zone), own = c.debris?.take() ?? [], a0 = aboard(c), release = grip(c);
  // 1. eerst trilt de grond, dan komen er rotsen los
  s.play('esp_charge');
  audio.sfx('beamcharge', { volume: 0.7, rate: 0.8 });
  cam.shake(620, 0.005);
  const rocks = [...own];
  for (let i = 0; i < 12; i++) { const r = new Rock(scene, 30 + i * 38 + rnd(-10, 10), floor + rnd(4, 26), tint, i % 3 ? 'dbr_rock' : 'dbr_big', i % 3 ? rndF(1.4, 2.4) : rndF(0.8, 1.4), i % 4 ? 18 : 21); r.busy = true; rocks.push(r); if (i % 3 === 0) K.play(scene, r.spr.x, floor + 8, 'kfx_dirt', { ground: true, scale: 1.1, depth: 17, tint }); }
  rocks.forEach(r => scene.tweens.add({ targets: r.spr, y: r.spr.y - rnd(20, 70), angle: rnd(-160, 160), duration: 620, ease: 'Sine.easeOut' }));
  void tween(scene, { targets: s, y: home.y - 18, duration: 500, ease: 'Sine.easeOut' });
  void a0.to(a0.x, c.center(target).y - 24, 560, { angle: dir * 40 });
  await sleep(scene, 600);
  // 2. en alles valt omhoog
  s.play('esp_front');
  flakes(scene, s.x, s.y - 34, 24, 44);
  ring(scene, s.x, s.y - 34, TEAL, 150, 420);
  const mid = { x: W / 2 + dir * 34, y: 120 }, rise = trip.up(1900);
  rocks.forEach((r, i) => { const a = (i / rocks.length) * 6.28; scene.tweens.add({ targets: r.spr, x: mid.x + Math.cos(a) * rnd(110, 210), y: mid.y + Math.sin(a) * rnd(70, 120), angle: `+=${rnd(-300, 300)}`, duration: 700, ease: 'Sine.easeInOut', onComplete: () => scene.tweens.add({ targets: r.spr, y: `+=${rnd(-12, 12)}`, duration: rnd(500, 800), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) }); });
  await a0.to(mid.x, mid.y, 460, { angle: dir * 180 });
  // 3. terwijl ze stijgen slaat hij van rots naar rots, steeds sneller
  const list = ['esp_kick', 'esp_punch', 'esp_flipkick', 'esp_upkick', 'esp_wheel', 'esp_axe', 'esp_handstand', 'esp_sweep', 'esp_divekick', 'esp_kick'], R = Math.max(40, target.displayWidth * 0.5 + 24);
  for (const [i, anim] of list.entries()) {
    const side = i % 2 ? 1 : -1, p = c.center(target), y = p.y + [0, -24, 22, 8, -14, 26, -28, 10, -18, 0][i];
    await warp(c, p.x + side * dir * R, Math.max(c.bodyHeight(s) + 4, y + up), side * dir < 0, 12);
    s.play({ key: anim, timeScale: 1.7 + i * 0.06 });
    await sleep(scene, 44);
    echo(c, 420, 0.6);
    smack(c, p, -side * dir, i, 1.1 + i * 0.07);
    scene.tweens.add({ targets: target, x: mid.x - side * dir * rnd(8, 20), y: mid.y + a0.half + rnd(-12, 12), angle: target.angle - side * dir * rnd(60, 130), duration: 100, ease: 'Quad.easeOut' });
    await sleep(scene, 66 - i * 3);
  }
  await rise;
  // 4. boven de wolken is het even helemaal stil
  await warp(c, mid.x - dir * 128, 176, dir > 0, 40);
  s.play('silveresp_pose');
  scene.tweens.add({ targets: target, x: mid.x, y: 96 + a0.half, angle: 0, duration: 340, ease: 'Sine.easeOut' });
  await sleep(scene, 460);
  // ...en dan gaat de zwaartekracht weer aan
  s.play({ key: 'esp_axe', timeScale: 0.8 });
  audio.sfx('spinrelease', { volume: 0.8, rate: 0.6 });
  await sleep(scene, 180);
  cam.flash(110, 200, 255, 246);
  cam.shake(900, 0.009);
  ring(scene, mid.x, 96, WHITE, 170, 360);
  const fall = trip.down(760), heat = burn(scene, () => ({ x: target.x, y: c.center(target).y }), -1, 1.6, target.displayWidth * 0.4, 18.2, 0x9affee);
  scene.tweens.killTweensOf(rocks.map(r => r.spr));
  rocks.forEach((r, i) => scene.tweens.add({ targets: r.spr, x: mid.x + rnd(-90, 90), y: 36 + (i % 4) * 22, duration: 500, ease: 'Quad.easeIn' }));
  scene.tweens.add({ targets: target, x: a0.x, y: 150 + a0.half, angle: dir * 900, duration: 760, ease: 'Sine.easeIn' });
  s.setVisible(false);
  await fall;
  heat();
  a0.hud();
  // 5. de inslag, en alle rotsen er achteraan
  rocks.forEach((r, i) => scene.time.delayedCall(60 + i * 26, () => { if (!r.spr.active) return; scene.tweens.add({ targets: r.spr, x: a0.x + rnd(-44, 44), y: floor - rnd(0, 46), duration: 100, ease: 'Quad.easeIn', onComplete: () => { r.shatter(0.9); cam.shake(60, 0.008); } }); }));
  await a0.crash(90);
  release();
  c.strike();
  bigBlast(scene, a0.x, floor + 8, 120);
  crater(c, a0.x, 1, [TEAL, WHITE]);
  cam.flash(200, 220, 255, 246);
  cam.shake(720, 0.02);
  audio.sfx('bigexplosion', { volume: 0.8 });
  audio.sfx('bosshit', { volume: 0.7 });
  for (let i = 0; i < 9; i++) scene.time.delayedCall(40 + i * 48, () => K.play(scene, a0.x + rnd(-70, 70), floor - rnd(0, 70), 'kfx_boom', { scale: rndF(1.1, 2.2), depth: 20 }));
  await sleep(scene, 640);
  s.setVisible(true);
  await warp(c, home.x, home.y, dir > 0, 20);
  s.play('silveresp_pose');
  a0.home();
  await sleep(scene, 260);
}

/** Tot in de ruimte. Van alle kanten komen er asteroiden aan, en die pakt hij samen tot een maan, met de vijand erin. En dan knijpt hij. */
async function moonCrush(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, tint = tintOf(c), trip = new Voyage(scene, c.zone), own = c.debris?.take() ?? [], a0 = aboard(c), release = grip(c), up = c.bodyHeight(s) * 0.45;
  own.forEach(r => r.spr.setDepth(18));
  // 1. hij grijpt de vijand, en ze schieten samen omhoog
  s.play('esp_airthrow');
  audio.sfx('beamcharge', { volume: 0.7, rate: 1.1 });
  flakes(scene, s.x + dir * 14, s.y - 26, 16, 24);
  ring(scene, s.x, s.y - 30, TEAL, 120, 380);
  await a0.to(a0.x, c.center(target).y - 22, 260);
  const M = { x: W / 2 + dir * 62, y: 112 }, S = { x: W / 2 - dir * 142, y: 168 }, rise = trip.up(950), tail = burn(scene, () => c.center(target), 1, 1.3, target.displayWidth * 0.4, 18.2, 0x9affee);
  void a0.to(M.x, M.y, 620, { angle: dir * 360 });
  own.forEach((r, i) => scene.tweens.add({ targets: r.spr, x: M.x + Math.cos(i) * 84, y: M.y + Math.sin(i) * 60, duration: 620 }));
  s.play('esp_rocket');
  await tween(scene, { targets: s, x: S.x, y: S.y, duration: 620, ease: 'Quad.easeOut' });
  await rise;
  tail();
  await trip.toSpace('earth', 620);
  // 2. stilte. Dan gaan zijn armen omhoog, en komt alles wat er zweeft op hem af
  s.play('esp_front');
  audio.sfx('beamcharge', { volume: 0.9, rate: 0.55 });
  const halo = [0, 1].map(i => scene.add.sprite(s.x, s.y - up, 'silverfx', 'svx_rune_0').setDepth(19.6 - i * 0.1).setBlendMode(ADD).setScale(0.4).setAlpha(0.8));
  halo.forEach((h, i) => { scene.tweens.add({ targets: h, scale: 3.4 + i * 1.6, duration: 320, ease: 'Back.easeOut' }); scene.tweens.add({ targets: h, angle: i ? -720 : 720, duration: 3600 }); });
  const g = lightning(scene, 20.5), moon = { r: 0, a: 0 }, live = scene.time.addEvent({ delay: 50, loop: true, callback: () => { g.to([0, 1, 2].map(i => { const a = Math.atan2(S.y - 40 - M.y, S.x - M.x) + rndF(-0.7, 0.7), r = Math.max(18, moon.r * 0.9); return [{ x: S.x + dir * 8, y: S.y - 42 - i * 4 }, { x: M.x + Math.cos(a) * r, y: M.y + Math.sin(a) * r }] as [Pt, Pt]; })); cam.shake(50, 0.0018 + moon.r * 0.00005); } });
  void bigText(scene, S.x + dir * 34, 34, 'MIND...', '#40f0d8');
  // elke steen zoekt zijn plek in de bol; de achterkant en de voorkant draaien mee, dus je ziet hem rond worden
  const N = 46, shell: Array<{ r: Rock; u: number; v: number; k: number; size: number }> = [], core = scene.add.sprite(M.x, M.y, 'silver', 'dbr_meteor_0').setDepth(18.7).setScale(0.1).setTint(tint).setAlpha(0), glow = scene.add.sprite(M.x, M.y, 'silver', 'dbr_meteor_0').setDepth(18.6).setTintFill(TEAL).setAlpha(0);
  for (let i = 0; i < N; i++) {
    const a = rndF(0, 6.28), r = own[i] ?? new Rock(scene, M.x + Math.cos(a) * rnd(330, 420), M.y + Math.sin(a) * rnd(220, 300), tint, i % 4 === 0 ? 'dbr_rock' : 'dbr_big', 1, 18), q = { r, u: i * 2.399, v: 1 - (2 * (i + 0.5)) / N, k: 0, size: i % 4 === 0 ? rndF(2, 2.8) : rndF(0.9, 1.5) };
    r.busy = true;
    shell.push(q);
    scene.tweens.add({ targets: q, k: 1, duration: rnd(420, 620), delay: 60 + i * 22, ease: 'Cubic.easeIn', onStart: () => { if (i % 3 === 0) audio.sfx('rockethit', { volume: 0.35, rate: 0.7 + i * 0.015, throttle: 40 }); }, onComplete: () => { flakes(scene, r.spr.x, r.spr.y, 1, 6, 20); cam.shake(30, 0.004); } });
  }
  const from = shell.map(q => ({ x: q.r.spr.x, y: q.r.spr.y }));
  const place = (_t: number, dt: number) => {
    moon.a += (dt / 1000) * 1.5;
    shell.forEach((q, i) => {
      if (!q.r.spr.active) return;
      const w = Math.sqrt(1 - q.v * q.v), z = Math.sin(q.u + moon.a) * w, x = M.x + Math.cos(q.u + moon.a) * w * moon.r, y = M.y + (q.v * 0.96 + z * 0.18) * moon.r;
      q.r.spr.setPosition(from[i].x + (x - from[i].x) * q.k, from[i].y + (y - from[i].y) * q.k).setDepth(q.k < 0.95 ? 18.2 : z > 0 ? 19.4 + z * 0.3 : 18.3 + z * 0.2).setScale(q.size * (0.85 + z * 0.25) * Math.min(1, moon.r / 50 + 0.35));
    });
    core.setScale((moon.r / 52) * 0.94).setRotation(moon.a * 0.4);
    glow.setScale((moon.r / 52) * 1.16).setRotation(moon.a * 0.4);
  };
  scene.events.on('update', place);
  scene.tweens.add({ targets: moon, r: 74, duration: 1500, ease: 'Sine.easeOut' });
  scene.tweens.add({ targets: core, alpha: 1, delay: 700, duration: 500 });
  scene.tweens.add({ targets: glow, alpha: 0.5, delay: 800, duration: 600 });
  await sleep(scene, 1250);
  target.setVisible(false);
  release();
  await sleep(scene, 560);
  // 3. een maan. Zijn hand gaat dicht: een keer, twee keer...
  for (const [i, r] of [58, 42].entries()) {
    s.play({ key: 'esp_gather', timeScale: 1.6 });
    audio.sfx('explosion2', { volume: 0.7, rate: 0.6 + i * 0.15 });
    cam.shake(220, 0.012 + i * 0.004);
    ring(scene, M.x, M.y, i ? WHITE : TEAL, 190, 380);
    for (let k = 0; k < 8; k++) { const a = rndF(0, 6.28), p = scene.add.sprite(M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 'silver').play('dbr_chip').setScale(rndF(1.4, 2.4)).setTint(tint).setDepth(20); scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * rnd(60, 150), y: p.y + Math.sin(a) * rnd(40, 110), alpha: 0, duration: 620, onComplete: () => p.destroy() }); }
    await tween(scene, { targets: moon, r, duration: 130, ease: 'Back.easeIn' });
    await sleep(scene, 210);
  }
  void bigText(scene, S.x + dir * 44, 40, 'MIND CRUSH!', '#ffffff');
  s.play('esp_focus');
  await sleep(scene, 300);
  // ...drie keer
  s.play('esp_push');
  audio.sfx('spinrelease', { volume: 0.9, rate: 0.5 });
  await tween(scene, { targets: moon, r: 9, duration: 170, ease: 'Cubic.easeIn' });
  live.remove();
  g.destroy();
  scene.events.off('update', place);
  a0.hud(90);
  const black = scene.add.rectangle(0, 0, W, H, 0, 1).setOrigin(0).setDepth(18);
  pop(scene, M.x, M.y, 'svx_burst_0', 1, 0.2, 200, 20.5);
  await sleep(scene, 190);
  black.destroy();
  c.strike();
  cam.flash(420, 230, 255, 250);
  cam.shake(1100, 0.024);
  audio.sfx('bigexplosion', { volume: 1 });
  audio.sfx('bosshit', { volume: 0.9 });
  [core, glow].forEach(o => o.destroy());
  halo.forEach(h => scene.tweens.add({ targets: h, scale: 9, alpha: 0, duration: 520, onComplete: () => h.destroy() }));
  V.play(scene, M.x, M.y, 'svx_ballout', { scale: 12, depth: 19.5, add: true, rate: 0.6 });
  for (const [i, [k, r]] of ([[WHITE, 330], [TEAL, 260], [WHITE, 190], [TEAL, 120]] as const).entries()) scene.time.delayedCall(i * 70, () => ring(scene, M.x, M.y, k, r, 760));
  shell.forEach(({ r }) => { const p = r.spr, a = rndF(0, 6.28), d = rndF(160, 420); scene.tweens.add({ targets: p, x: M.x + Math.cos(a) * d, y: M.y + Math.sin(a) * d * 0.8, scale: p.scaleX * 2.4, angle: rnd(-400, 400), duration: rnd(620, 900), ease: 'Cubic.easeOut', onComplete: () => r.destroy() }); p.setDepth(20); });
  for (let i = 0; i < 14; i++) scene.time.delayedCall(i * 44, () => K.play(scene, M.x + rnd(-110, 110), M.y + rnd(-70, 80), 'kfx_boom', { scale: rndF(1.4, 3), depth: 20 }));
  target.setVisible(true).setAngle(dir * 40);
  await sleep(scene, 760);
  // 4. en alles valt weer naar beneden
  const fall = trip.down(520), smoke = burn(scene, () => c.center(target), -1, 1.2, target.displayWidth * 0.4, 18.2, 0x9affee);
  s.play('esp_float');
  scene.tweens.add({ targets: s, x: home.x, y: home.y - 60, duration: 520, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: target, x: a0.x, y: a0.y - 60, angle: dir * 360, duration: 520, ease: 'Sine.easeIn' });
  await fall;
  smoke();
  await a0.crash(90);
  crater(c, a0.x, 0.7, [TEAL]);
  K.play(scene, a0.x, c.floor + 8, 'kfx_dirt', { ground: true, scale: 2.2, depth: 18, tint });
  audio.sfx('explosion', { volume: 0.7, rate: 0.8 });
  cam.shake(260, 0.012);
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 220, ease: 'Sine.easeOut' });
  s.play('silveresp_pose');
  a0.home();
  await sleep(scene, 240);
}
