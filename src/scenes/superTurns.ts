// ---------------------------------------------------------------------------
// Super Dash, de aanval van Super Sonic: elke beurt anders. Beurt 1: een combo, Chaos Field en Flare Burst. Beurt 2: de tornado, drie
// bommen en Bomb Kick. Beurt 3: de nabeelden en de grote laser (superSonic.ts).
// Alleen beeld en geluid; de klap gaat via `strike()`. Sprites: 'superkit' (tools/build_super_moves.py), van Joe T.E.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { closeIn, impact, jolt, playDone, playUntil, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, kit, stars } from './moveFx';
import { groundWave, scatterEmeralds, superDash } from './superSonic';
import { flame, shockwave } from './ultimates';

const W = 480, ADD = Phaser.BlendModes.ADD;
const GOLD = 0xffe14a, SUN = 0xffb42a, SKY = 0x8ac8ff;
const K = kit('superkit'), BOOM = kit('knuxkit');
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
/** zijn midden, boven de onderkant van het frame (schaal 2); als bal hangt hij iets lager */
const MID = 42, BALL = 38;

/** Nabeeld van het frame waar hij nu op staat. */
function echo(c: HeroCtx, ms = 220, tint = 0xffe27a, alpha = 0.6) {
  const { scene, s } = c, g = scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setRotation(s.rotation).setTint(tint).setAlpha(alpha).setDepth(s.depth - 1);
  scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.destroy() });
}
/** Chaos Control: hij lost op in streepjes en staat meteen ergens anders. */
async function flicker(c: HeroCtx, x: number, y: number, right: boolean, depth = c.s.depth) {
  const { scene, s } = c;
  audio.sfx('dash', { volume: 0.5, rate: 1.5 });
  await playDone(scene, s, 'sup_gone', 160);
  s.setVisible(false).setPosition(x, y).setFlipX(right).setDepth(depth);
  await sleep(scene, 40);
  s.setVisible(true);
  shockwave(scene, x, y - MID, GOLD, 34, 220);
  await playDone(scene, s, 'sup_back', 160);
}
/** Een tik op het doelwit (of lucht, als hij mist). */
function hit(c: HeroCtx, side: number, n: number, size = 1) {
  if (c.missed) { audio.sfx('whoosh', { volume: 0.35, throttle: 50 }); return; }
  const tc = c.center(c.target);
  impact(c.scene, tc.x + rnd(-9, 9), tc.y + rnd(-13, 11), side, n % 2 ? 0xffffff : GOLD, size);
  jolt(c.scene, c.target, side, 4);
  c.scene.cameras.main.shake(55, 0.005);
  audio.sfx('punch', { volume: 0.5, rate: 0.9 + n * 0.06, throttle: 35 });
}
const boom = (c: HeroCtx, x: number, y: number, scale: number) => BOOM.play(c.scene, x, y, 'kfx_boom', { scale, depth: 19 });

/** KO in zijn Super-vorm: alles staat even stil, de kracht en de emeralds breken uit hem, en hij valt als zijn gewone zelf neer. */
export async function superKO(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite, shadow: boolean) {
  const ground = s.y, D = s.depth, cam = scene.cameras.main, col = shadow ? 0xff8a5a : GOLD;
  const dim = scene.add.rectangle(0, 0, W, 270, 0x05041c, 1).setOrigin(0).setAlpha(0).setDepth(D - 3);
  scene.tweens.add({ targets: dim, alpha: 0.66, duration: 160 });
  // 1. de genadeklap: hij bevriest, zijn aura waait uit
  s.play(shadow ? 'shadowss_hurt' : 'sup_ko').anims.pause();
  cam.flash(130, 255, 246, 210);
  cam.shake(200, 0.012);
  audio.sfx('explosion2', { volume: 0.6, rate: 0.7 });
  const out = scene.add.sprite(s.x, ground + 6, 'sonicfx').setOrigin(0.5, 1).setScale(s.scaleX * 1.12, s.scaleY).setDepth(D - 1).play('sfx_superauraout');
  if (shadow) out.setTint(0xff8a5a);
  out.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => out.destroy());
  scene.time.delayedCall(1500, () => { if (out.active) out.destroy(); });
  await sleep(scene, 260);
  // 2. omhoog, en alles breekt uit hem
  s.anims.resume();
  audio.sfx('monitorbreak', { volume: 0.6 });
  const blink = scene.time.addEvent({ delay: 55, loop: true, callback: () => { if (shadow) { if (s.isTinted) s.clearTint(); else s.setTintFill(0xffffff); } } });
  scene.time.delayedCall(120, () => { if (!shadow) s.play('sup_kowhite'); scatterEmeralds(scene, s); shockwave(scene, s.x, s.y - MID, col, 100, 460); });
  for (let i = 0; i < 22; i++) {
    const p = scene.add.triangle(s.x + rnd(-12, 12), ground - rnd(20, 80), 0, 0, rnd(4, 8), 2, 2, rnd(5, 10), [GOLD, SUN, 0xffffff][i % 3]).setDepth(D + 1);
    scene.tweens.add({ targets: p, x: p.x + rnd(-80, 80), angle: rnd(-500, 500), delay: 120, duration: 820 });
    scene.tweens.add({ targets: p, y: ground + rnd(-4, 8), alpha: 0.3, delay: 120, duration: 820, ease: 'Back.easeIn', onComplete: () => p.destroy() });
  }
  await tween(scene, { targets: s, y: ground - 46, duration: 420, ease: 'Cubic.easeOut' });
  blink.remove();
  s.clearTint();
  // 3. het goud is weg, en hij valt
  s.play(shadow ? 'shd_fall' : 'sup_koout');
  await tween(scene, { targets: s, y: ground, duration: 330, ease: 'Quad.easeIn' });
  cam.shake(140, 0.008);
  audio.sfx('punch', { volume: 0.7, rate: 0.6 });
  groundWave(scene, s.x, ground, 1.8);
  await tween(scene, { targets: s, y: ground - 8, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: dim, alpha: 0, duration: 420, onComplete: () => dim.destroy() });
}

/** De aanval van deze beurt. */
export async function superAttack(c: HeroCtx) {
  const turns = c.turns ?? 3;
  return turns >= 3 ? flareBurst(c) : turns === 2 ? tornadoKick(c) : superDash(c);
}

// ---------------------------------------------------------------- beurt 1
/** Jab, jab, trap, een zaag van licht, Chaos Field om ze allebei heen, en dan als komeet dwars erdoorheen. */
async function flareBurst(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main;
  const tc = c.center(target), D = target.depth, depth0 = s.depth, pos = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 18));
  const light = darken(c, 0.5, 0x1c1204, 220);
  // 1. jab, jab, trap
  await flicker(c, pos.x, tc.y + MID, dir > 0, D + 2);
  for (let i = 0; i < 2; i++) { await playUntil(scene, s, 'sup_jab', 'jab_1', 90); hit(c, dir, i); await sleep(scene, 70); }
  await playUntil(scene, s, 'sup_kick', 'kick_1', 110);
  hit(c, dir, 3, 1.3);
  await sleep(scene, 110);
  // 2. als bal om het doelwit heen, steeds sneller
  s.play('sup_curl').chain('sup_ball');
  audio.sfx('spindash', { volume: 0.6 });
  const R = Math.max(40, target.displayWidth * 0.5 + 18), st = { a: dir > 0 ? Math.PI : 0 }, a0 = st.a, trail = scene.time.addEvent({ delay: 14, loop: true, callback: () => echo(c, 170) });
  let n = 0;
  await tween(scene, { targets: st, a: a0 + dir * Math.PI * 5, duration: 720, ease: 'Sine.easeIn', onUpdate: () => {
    s.setPosition(tc.x + Math.cos(st.a) * R, tc.y + BALL + Math.sin(st.a) * R * 0.55).setDepth(D + (Math.sin(st.a) > 0 ? 2 : -1));
    const k = Math.floor(Math.abs(st.a - a0) / (Math.PI / 2));
    if (k > n) { n = k; hit(c, s.x < tc.x ? 1 : -1, n); }
  } });
  trail.remove();
  // 3. Chaos Field: hij stopt midden in het doelwit en alles wordt licht
  s.setVisible(false);
  const ball = K.loop(scene, tc.x, tc.y, 'sup_field', { scale: 0.4, depth: D + 3 }), dark = scene.add.rectangle(0, 0, W, 270, 0xffffff, 0).setOrigin(0).setDepth(Math.min(D, depth0) - 2);
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.9 });
  audio.sfx('explosion2', { volume: 0.5 });
  cam.shake(520, 0.007);
  scene.tweens.add({ targets: ball, scale: 2.5, duration: 190, ease: 'Back.easeOut' });
  for (let i = 0; i < 6; i++) {
    dark.setFillStyle(i % 2 ? 0xffe9a0 : 0x3a1600, 0.55);
    shockwave(scene, tc.x, tc.y, i % 2 ? 0xffffff : GOLD, 92 + i * 14, 300);
    hit(c, i % 2 ? 1 : -1, i);
    await sleep(scene, 82);
  }
  dark.destroy();
  await tween(scene, { targets: ball, scale: 0.1, duration: 90, ease: 'Quad.easeIn' });
  ball.destroy();
  // 4. en weg: helemaal terug, even spannen...
  s.setPosition(tc.x, tc.y + MID).setVisible(true);
  await flicker(c, home.x, home.y, dir > 0, depth0);
  await playDone(scene, s, 'sup_gather', 220);
  audio.sfx('spinrelease', { volume: 0.9 });
  audio.sfx('laser', { volume: 0.25, rate: 1.3 });
  // 5. ...FLARE BURST: in een rechte lijn van zijn plek dwars door het doelwit, tot buiten beeld
  const a = { x: home.x, y: home.y - MID }, aim = { x: tc.x, y: tc.y - (c.missed ? 56 : 0) }, rot = Math.atan2(aim.y - a.y, aim.x - a.x), len = 620, far = Math.hypot(aim.x - a.x, aim.y - a.y);
  const turn = dir > 0 ? rot : rot - Math.PI * Math.sign(rot || 1), fly = { d: 0 };
  // (het frame draait om zijn voeten, dus zijn midden rekenen we terug)
  const at = () => s.setPosition(a.x + Math.cos(rot) * fly.d - Math.sin(turn) * MID, a.y + Math.sin(rot) * fly.d + Math.cos(turn) * MID);
  s.setDepth(D + 3).setRotation(turn).play('sup_flare');
  at();
  shockwave(scene, a.x, a.y, 0xffffff, 70, 280);
  const line = scene.add.rectangle(a.x, a.y, 4, 44, 0xfff2a0, 0.55).setOrigin(0, 0.5).setRotation(rot).setDepth(D - 1).setBlendMode(ADD);
  const burn = scene.time.addEvent({ delay: 9, loop: true, callback: () => { echo(c, 260, SUN, 0.5); for (let i = 0; i < 2; i++) { const back = fly.d - rnd(10, 50); flame(scene, a.x + Math.cos(rot) * back + rnd(-12, 12), a.y + Math.sin(rot) * back + rnd(-18, 18), 1.5); } } });
  let done = false;
  await tween(scene, { targets: fly, d: len, duration: 290, ease: 'Quad.easeIn', onUpdate: () => {
    at();
    line.setSize(Math.max(4, fly.d), 44);
    if (done || fly.d < far) return;
    done = true;
    c.strike();
    if (c.missed) { audio.sfx('whoosh', { volume: 0.8 }); return; }
    cam.flash(150, 255, 244, 190);
    cam.shake(420, 0.018);
    audio.sfx('bosshit', { volume: 0.9 });
    audio.sfx('explosion', { volume: 0.8 });
    shockwave(scene, tc.x, tc.y, GOLD, 140, 460);
    stars(scene, tc.x, tc.y, 9, GOLD, 74);
    for (let i = 0; i < 5; i++) scene.time.delayedCall(i * 55, () => boom(c, tc.x + Math.cos(rot) * i * 22 + rnd(-8, 8), tc.y + Math.sin(rot) * i * 22 + rnd(-18, 18), 2.4 - i * 0.2));
  } });
  burn.remove();
  scene.tweens.add({ targets: line, alpha: 0, scaleY: 0.1, duration: 260, onComplete: () => line.destroy() });
  await sleep(scene, 300);
  light(280);
  // 6. thuis uit het niets
  s.setVisible(false).setRotation(0).setPosition(home.x, home.y).setFlipX(dir > 0).setDepth(depth0);
  await sleep(scene, 40);
  s.setVisible(true);
  audio.sfx('dash', { volume: 0.4, rate: 1.4 });
  shockwave(scene, home.x, home.y - MID, GOLD, 40, 240);
  await playDone(scene, s, 'sup_back', 160);
}

// ---------------------------------------------------------------- beurt 2
/** Een tornado rolt naar het doelwit en zuigt het op, met Sonic als bal erin. Dan drie bommen van bovenaf, en Bomb Kick. */
async function tornadoKick(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main;
  const tc = c.center(target), D = target.depth, depth0 = s.depth, base = { x: target.x, y: target.y, rot: target.rotation }, half = target.y - tc.y;
  const light = darken(c, 0.5, 0x04102c, 260), tx = tc.x + (c.missed ? dir * 74 : 0);
  // 1. hij springt, rolt zich op, en onder hem begint het te waaien
  s.play('sup_jump');
  audio.sfx('jump', { volume: 0.6 });
  await tween(scene, { targets: s, y: home.y - 46, duration: 190, ease: 'Quad.easeOut' });
  s.play('sup_curl').chain('sup_ball');
  audio.sfx('spindash', { volume: 0.7 });
  audio.sfx('whoosh', { volume: 0.9, rate: 0.6 });
  const tor = K.loop(scene, home.x, home.y + 8, 'sup_tornado', { ground: true, scale: 0.4, depth: Math.max(D, depth0) + 1, flip: dir > 0 });
  const st = { x: home.x, y: home.y + 8, size: 0.4, a: 0, lift: 0 };
  let inside = false, n = 0;
  /** de tornado, Sonic die eromheen raast, en (als hij erin zit) het doelwit dat ronddraait */
  const place = () => {
    const h = 54 * st.size, rx = 25 * st.size, t = Math.sin(st.a);
    tor.setPosition(st.x + Math.sin(st.a * 0.7) * 3, st.y).setScale(st.size);
    const low = inside ? 0.46 + Math.sin(st.a * 0.43) * 0.3 : 0.96;
    s.setPosition(st.x + Math.cos(st.a) * rx, st.y - h * low + t * 8 + BALL - 8).setDepth(tor.depth + (t > 0 ? 1 : -2));
    if (inside && !c.missed) target.setPosition(st.x + Math.cos(st.a * 0.8 + 2) * 12, base.y - st.lift + Math.sin(st.a) * 5).setRotation(base.rot + st.a * 0.55 * dir);
  };
  const trail = scene.time.addEvent({ delay: 15, loop: true, callback: () => echo(c, 190) });
  const leaf = scene.time.addEvent({ delay: 26, loop: true, callback: () => {
    const q = rndF(0, 1), p = scene.add.rectangle(st.x + rnd(-30, 30) * st.size, st.y - rnd(0, 10), rnd(2, 5), rnd(2, 4), [0xffffff, SKY, 0xa8b8d8][rnd(0, 2)], 0.9).setDepth(tor.depth + (q > 0.5 ? 1 : -1));
    scene.tweens.add({ targets: p, x: st.x + Math.cos(q * 20) * 40 * st.size, y: st.y - rnd(30, 60) * st.size, angle: 360, alpha: 0, duration: rnd(260, 460), onComplete: () => p.destroy() });
  } });
  await tween(scene, { targets: st, size: 1.7, a: Math.PI * 2, duration: 300, ease: 'Back.easeOut', onUpdate: place });
  // 2. hij rolt naar het doelwit en groeit
  cam.shake(1700, 0.004);
  await tween(scene, { targets: st, x: tx, y: c.floor + 10, size: 2.6, a: Math.PI * 6, duration: 520, ease: 'Sine.easeIn', onUpdate: () => { place(); if (Math.random() < 0.3) c.dust(st.x, st.y - 4, 1); } });
  // 3. opgezogen
  inside = true;
  if (!c.missed) scene.tweens.killTweensOf(target);
  const a1 = st.a;
  await tween(scene, { targets: st, a: a1 + Math.PI * 9, size: 2.9, lift: Math.min(34, Math.max(8, tc.y - half - 12)), duration: 1050, ease: 'Sine.easeIn', onUpdate: () => {
    place();
    const k = Math.floor((st.a - a1) / Math.PI);
    if (k <= n) return;
    n = k;
    audio.sfx('whoosh', { volume: 0.5, rate: 0.8 + n * 0.06, throttle: 60 });
    if (c.missed) return;
    const m = c.center(target);
    impact(scene, m.x + rnd(-8, 8), m.y + rnd(-8, 8), n % 2 ? 1 : -1, n % 2 ? 0xffffff : GOLD, 1.1);
    audio.sfx('punch', { volume: 0.45, rate: 0.95 + n * 0.06, throttle: 35 });
  } });
  // 4. hij schiet er bovenuit, de wind gaat liggen en het doelwit ploft neer
  const top = { x: tc.x - dir * 74, y: Phaser.Math.Clamp(tc.y - 4, 104, 150) };
  K.play(scene, tor.x, tor.y, 'sup_tornadoout', { ground: true, scale: st.size, depth: tor.depth, flip: dir > 0 });
  tor.destroy();
  leaf.remove();
  s.setDepth(D + 3);
  if (!c.missed) void tween(scene, { targets: target, x: base.x, y: base.y, rotation: base.rot + Math.round((target.rotation - base.rot) / (Math.PI * 2)) * Math.PI * 2, duration: 240, ease: 'Bounce.easeOut' }).then(() => target.setRotation(base.rot));
  await tween(scene, { targets: s, x: top.x, y: top.y, duration: 240, ease: 'Cubic.easeOut' });
  trail.remove();
  s.setFlipX(dir > 0);
  await playDone(scene, s, 'sup_uncurl', 210);
  // 5. drie bommen
  s.play('sup_throw');
  await Promise.all([0, 1, 2].map(async i => {
    await sleep(scene, 60 + i * 95);
    const b = K.loop(scene, s.x + dir * 14, s.y - 46, 'sup_bomb', { scale: 2, depth: D + 2 }), a = { x: b.x, y: b.y }, to = { x: tx + (i - 1) * 20, y: tc.y + (i % 2 ? -6 : 8) }, q = { t: 0 };
    audio.sfx('jump', { volume: 0.3, rate: 1.5 + i * 0.15 });
    await tween(scene, { targets: q, t: 1, duration: 290, ease: 'Linear', onUpdate: () => b.setPosition(Phaser.Math.Linear(a.x, to.x, q.t), Phaser.Math.Linear(a.y, to.y, q.t) - Math.sin(q.t * Math.PI) * 34).setRotation(q.t * 9 * dir) });
    b.destroy();
    boom(c, to.x, to.y, 2);
    shockwave(scene, to.x, to.y, SUN, 46, 240);
    cam.shake(90, 0.009);
    audio.sfx('explosion', { volume: 0.5, rate: 1.1 + i * 0.1 });
    if (!c.missed) jolt(scene, target, i % 2 ? -1 : 1, 5);
  }));
  // 6. hij mikt (een twinkeling op zijn schoen)...
  s.play('sup_aim');
  const tw = scene.add.image(s.x + dir * 12, s.y - 12, 'star').setScale(0.3).setDepth(s.depth + 1).setBlendMode(ADD);
  scene.tweens.add({ targets: tw, scale: 3, angle: 180, alpha: 0, duration: 260, onComplete: () => tw.destroy() });
  audio.sfx('ringchime', { volume: 0.5, rate: 1.6 });
  await tween(scene, { targets: s, y: s.y - 12, x: s.x - dir * 8, duration: 200, ease: 'Quad.easeOut' });
  // ...BOMB KICK
  s.play('sup_dive');
  audio.sfx('spinrelease', { volume: 0.9, rate: 1.1 });
  const burn = scene.time.addEvent({ delay: 9, loop: true, callback: () => { echo(c, 240, SUN, 0.6); flame(scene, s.x + dir * 20 + rnd(-6, 6), s.y - 14 + rnd(-6, 6), 1.5); } });
  await tween(scene, { targets: s, x: tx - dir * 24, y: tc.y + 30, duration: 130, ease: 'Quad.easeIn' });
  burn.remove();
  c.strike();
  if (c.missed) { audio.sfx('explosion', { volume: 0.4 }); c.dust(s.x, c.floor, 6); } else {
    cam.flash(140, 255, 236, 180);
    cam.shake(440, 0.019);
    audio.sfx('bosshit', { volume: 0.9 });
    audio.sfx('bigexplosion', { volume: 0.6 });
    groundWave(scene, tc.x, c.floor, 4);
    shockwave(scene, tc.x, tc.y, GOLD, 130, 440);
    stars(scene, tc.x, tc.y, 8, GOLD, 70);
    for (let i = 0; i < 6; i++) scene.time.delayedCall(i * 45, () => boom(c, tc.x + rnd(-34, 34), tc.y + rnd(-26, 22), rndF(1.8, 2.8)));
  }
  // 7. met een salto weer naar huis
  s.play('sup_curl').chain('sup_ball');
  const b0 = { x: s.x, y: s.y }, q = { t: 0 }, back = scene.time.addEvent({ delay: 18, loop: true, callback: () => echo(c, 200) });
  await tween(scene, { targets: q, t: 1, duration: 430, ease: 'Sine.easeInOut', onUpdate: () => s.setPosition(Phaser.Math.Linear(b0.x, home.x, q.t), Phaser.Math.Linear(b0.y, home.y, q.t) - Math.sin(q.t * Math.PI) * 54) });
  back.remove();
  s.setDepth(depth0).setFlipX(dir > 0);
  light(260);
  if (!c.missed) target.setPosition(base.x, base.y).setRotation(base.rot);
  c.restoreTarget();
  await playDone(scene, s, 'sup_uncurl', 210);
}
