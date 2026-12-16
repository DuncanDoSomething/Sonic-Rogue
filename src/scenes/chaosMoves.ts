// ---------------------------------------------------------------------------
// Alle moves van Shadow: zijn gewone moves (Attack, Chaos Boost, Chaos Control, Super Barrage) en de Move Upgrades
// (docs/design/move-upgrades.md). Super Shadow als vorm staat in superShadow.ts.
// Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene. Sprites: 'shadowkit' (tools/build_shadow_moves.py),
// en de chaos-speren uit 'shadowfx'. Emerl (die Shadow kopieert) gebruikt nog de oude animaties in shadowMoves.ts.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { drawBolt, shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, trail } from './moveFx';

export const W = 480, H = 270;
export const ADD = Phaser.BlendModes.ADD;
export const PINK = 0xff6ad8, ICE = 0x9ad8ff, RED = 0xff3a4a, FIRE = 0xff8a2a, GOLD = 0xffe14a;
export const rnd = Phaser.Math.Between;
export const rndF = Phaser.Math.FloatBetween;
export type Sprite = Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };
/** De chaos-speren liggen schuin op de sheet (linksboven naar rechtsonder). */
const SPEAR_AXIS = Phaser.Math.DegToRad(38);

// ---------------------------------------------------------------- bouwstenen
export interface KitFx { scale?: number; ground?: boolean; depth?: number; flip?: boolean; rate?: number; tint?: number; add?: boolean; rot?: number; alpha?: number }
/** Effect uit 'shadowkit' dat één keer speelt. */
export function kfx(scene: Phaser.Scene, x: number, y: number, anim: string, o: KitFx = {}) {
  const sp = kloop(scene, x, y, anim, o, 0);
  sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  scene.time.delayedCall(3000, () => { if (sp.active) sp.destroy(); });
  return sp;
}
/** ... of dat blijft lopen tot je hem weghaalt. */
export function kloop(scene: Phaser.Scene, x: number, y: number, anim: string, o: KitFx = {}, repeat = -1) {
  const sp = scene.add.sprite(x, y, 'shadowkit').setOrigin(0.5, o.ground ? 1 : 0.5).setScale(o.scale ?? 2).setDepth(o.depth ?? 18).setFlipX(!!o.flip).setRotation(o.rot ?? 0).setAlpha(o.alpha ?? 1);
  if (o.tint !== undefined) sp.setTint(o.tint);
  if (o.add) sp.setBlendMode(ADD);
  sp.play({ key: anim, repeat, timeScale: o.rate ?? 1 });
  return sp;
}
/** Vierkante vonkjes die wegspringen. */
export function sparks(scene: Phaser.Scene, x: number, y: number, n: number, r = 46, colors = [PINK, 0xffffff, ICE], depth = 19) {
  for (let i = 0; i < n; i++) {
    const a = rndF(0, Math.PI * 2), d = rndF(0.4, 1) * r, size = rnd(1, 2) * 2;
    const p = scene.add.rectangle(x, y, size, size, colors[i % colors.length]).setDepth(depth).setBlendMode(ADD);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: rnd(220, 460), ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
  }
}
/** Het streepje licht van een teleport. */
export function flick(scene: Phaser.Scene, x: number, y: number, color = PINK) {
  const l = scene.add.rectangle(x, y, 5, 92, 0xffffff, 0.95).setDepth(19).setBlendMode(ADD), m = scene.add.rectangle(x, y, 16, 70, color, 0.6).setDepth(18).setBlendMode(ADD);
  scene.tweens.add({ targets: [l, m], scaleX: 0, scaleY: 1.4, duration: 150, ease: 'Quad.easeOut', onComplete: () => { l.destroy(); m.destroy(); } });
  sparks(scene, x, y, 5, 30, [color, 0xffffff], 18);
}
/** Een stilstaande Shadow (dezelfde frames, andere kleur). */
export function clone(c: Pick<HeroCtx, 'scene' | 's'>, x: number, y: number, frame: string, right: boolean, tint = PINK, alpha = 0.85, depth = c.s.depth - 1) {
  return c.scene.add.sprite(x, y, 'shadowkit', frame).setOrigin(0.5, 1).setScale(c.s.scaleX, c.s.scaleY).setFlipX(right).setTint(tint).setAlpha(alpha).setDepth(depth);
}
/** Wegflitsen en ergens anders verschijnen. `fast` = midden in een reeks, zonder in- en uitfaden. */
export async function blink(c: Pick<HeroCtx, 'scene' | 's'>, x: number, y: number, right: boolean, o: { fast?: boolean; color?: number; ground?: boolean } = {}) {
  const { scene, s } = c;
  if (!o.fast) { s.play(o.ground ? 'shd_vanish' : 'shd_airvanish'); await sleep(scene, o.ground ? 140 : 105); }
  flick(scene, s.x, s.y - 36, o.color);
  s.setVisible(false);
  audio.sfx('dash', { volume: 0.4, rate: 1.6, throttle: 40 });
  await sleep(scene, o.fast ? 16 : 50);
  s.setPosition(x, y).setFlipX(right).setVisible(true);
  flick(scene, x, y - 36, o.color);
  if (!o.fast) { s.play(o.ground ? 'shd_appear' : 'shd_airappear'); await sleep(scene, 115); }
}
/** Terug naar zijn plek. */
export async function goHome(c: HeroCtx, color = PINK) {
  await blink(c, c.home.x, c.home.y, c.dir > 0, { ground: true, color });
  await playDone(c.scene, c.s, 'shd_brake', 210);
}
/** Op zijn raketschoenen naar het doelwit. */
async function skateTo(c: HeroCtx, to: Pt, ms = 210) {
  const { scene, s, dir } = c;
  s.play('shd_kickoff').chain('shd_skate');
  audio.sfx('dash', { volume: 0.6 });
  c.dust(s.x - dir * 10, s.y, 3);
  const stop = trail(c, 22, FIRE), fire = scene.time.addEvent({ delay: 18, loop: true, callback: () => {
    const p = scene.add.rectangle(s.x - dir * 20, s.y - rnd(2, 10), rnd(2, 4), rnd(2, 4), [0xffe14a, 0xff8a1a, 0xff4a1a][rnd(0, 2)]).setDepth(s.depth - 1).setBlendMode(ADD);
    scene.tweens.add({ targets: p, x: p.x - dir * rnd(14, 34), y: p.y - rnd(0, 12), alpha: 0, duration: rnd(180, 320), onComplete: () => p.destroy() });
  } });
  await tween(scene, { targets: s, x: to.x, y: to.y, duration: ms, ease: 'Quad.easeIn' });
  stop();
  fire.remove();
}
/** Chaos-inslag: de roze-blauwe werveling van Chaos Magic, een ring en vonken. */
export function chaosHit(c: HeroCtx, x: number, y: number, size = 1, o: KitFx = {}) {
  const { scene } = c;
  kfx(scene, x, y, 'sdx_magic', { scale: 2 * size, flip: c.dir < 0, rate: 1.2, depth: 19, ...o });
  shockwave(scene, x, y, o.tint ?? PINK, 52 * size, 300);
  sparks(scene, x, y, Math.round(8 * size), 60 * size);
  scene.cameras.main.shake(90 + size * 70, 0.004 + size * 0.004);
}
/** Een chaos-speer die ergens naar wijst (tint goud: de speren van Super Shadow). */
export function aimSpear(scene: Phaser.Scene, x: number, y: number, tx: number, ty: number, gold = false, scale = 1.3) {
  return scene.add.sprite(x, y, 'shadowfx').play(gold ? 'ssh_spear' : 'sh_spear').setDepth(18).setScale(scale).setRotation(Math.atan2(ty - y, tx - x) - SPEAR_AXIS).setTint(gold ? 0xffd884 : 0xffffff);
}
/** Waar een speer heen vliegt: in het doelwit, of er rakelings langs. */
const aimAt = (c: HeroCtx, tc: Pt, i: number, spread = 12) => c.missed ? { x: tc.x + c.dir * 150, y: tc.y - 70 + i * 22 } : { x: tc.x + rnd(-spread, spread), y: tc.y + rnd(-spread, spread) };
/** Het doelwit knippert even op. */
export function blinkTarget(c: HeroCtx, color = 0xffffff, ms = 60) {
  if (c.missed) return;
  c.target.setTintFill(color);
  c.scene.time.delayedCall(ms, () => { if (c.target.active) c.target.clearTint(); });
}

// ---------------------------------------------------------------- Attack
/** de drie afmakers van de gewone aanval; nooit twee keer dezelfde achter elkaar */
const ENDS = ['backkick', 'rocket', 'slider'] as const;
let lastEnd = -1;

/** Shadow Chop, Shadow Kick, en dan een achterwaartse trap, een salto-trap of de Shadow Slider. Daarna is hij alweer weg. */
export async function shadowAttack(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 20)), { tc } = pos;
  await skateTo(c, pos, 190);
  for (const [anim, at] of [['shd_chop', 'chop_2'], ['shd_kick', 'kick_2']] as const) {
    await playUntil(scene, s, anim, at, 220);
    if (!c.missed) { audio.sfx('punch', { volume: 0.45, rate: 1.25 }); impact(scene, tc.x - dir * 8, tc.y + rnd(-8, 6), dir, anim === 'shd_chop' ? 0xffd27a : RED, 0.8); jolt(scene, target, dir, 3); }
    await sleep(scene, 70);
  }
  lastEnd = (lastEnd + rnd(1, ENDS.length - 1)) % ENDS.length;
  const end = ENDS[lastEnd];
  const hit = (size = 1.2, color = RED) => {
    c.strike();
    if (c.missed) { audio.sfx('whoosh', { volume: 0.5 }); return; }
    audio.sfx('punch', { volume: 0.85 });
    impact(scene, tc.x, tc.y, dir, color, size);
    sparks(scene, tc.x, tc.y, 8, 46, [color, 0xffffff, 0xffc05a]);
  };
  if (end === 'slider') {
    // door het doelwit heen, met roze vlammen achter zich aan
    s.play('shd_slider');
    const wake = scene.time.addEvent({ delay: 26, loop: true, callback: () => { c.ghost(s, PINK); kfx(scene, s.x - dir * 26, s.y + 4, 'sdx_slide', { ground: true, flip: dir < 0, scale: 1.6, depth: s.depth - 1, rate: 1.6 }); } });
    audio.sfx('dash', { volume: 0.6, rate: 1.2 });
    let done = false;
    await tween(scene, { targets: s, x: tc.x + dir * 70, duration: 170, ease: 'Quad.easeOut', onUpdate: () => { if (!done && (s.x - tc.x) * dir > -12) { done = true; hit(1.3, PINK); } } });
    if (!done) hit(1.3, PINK);
    wake.remove();
    s.play('shd_slideout');
    await sleep(scene, 130);
  } else {
    if (end === 'rocket') scene.tweens.add({ targets: s, y: s.y - 22, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    await playUntil(scene, s, `shd_${end}`, end === 'rocket' ? 'rocket_2' : 'backkick_2', 300);
    hit();
    await sleep(scene, 200);
  }
  await goHome(c);
}

// ---------------------------------------------------------------- Chaos Upper
/** Laag aankomen, uithalen, en een uppercut met een schijf chaos-energie. Het doelwit vliegt omhoog; Shadow draait zich alvast om. */
export async function chaosUpper(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const pos = closeIn(c, Math.max(32, target.displayWidth * 0.5 + 14)), { tc } = pos;
  await skateTo(c, pos, 200);
  const light = darken(c, 0.45, 0x1a0418, 160);
  // uithalen: energie trekt naar zijn vuist
  const fist = { x: s.x - dir * 18, y: s.y - 26 };
  const orb = kloop(scene, fist.x, fist.y, 'sdx_orb', { scale: 1, depth: s.depth + 1 });
  scene.tweens.add({ targets: orb, scale: 3, duration: 190, ease: 'Quad.easeIn' });
  audio.sfx('spindash', { volume: 0.45, rate: 1.3 });
  await playUntil(scene, s, 'shd_upper', 'upper_3', 320);
  orb.destroy();
  c.strike();
  kfx(scene, s.x + dir * 26, s.y - 44, 'sdx_upper', { scale: 2.6, flip: dir > 0, depth: 19 });
  if (c.missed) { audio.sfx('whoosh', { volume: 0.7 }); light(); await sleep(scene, 340); return goHome(c); }
  audio.sfx('bosshit', { volume: 0.6, rate: 1.2 });
  cam.flash(70, 255, 190, 240);
  shockwave(scene, tc.x, tc.y, PINK, 70, 320);
  cam.shake(170, 0.011);
  sparks(scene, tc.x, tc.y, 14, 70);
  blinkTarget(c);
  // omhoog, tuimelen, en weer neer
  const base = { x: target.x, y: target.y, rot: target.rotation }, up = Math.min(64, Math.max(16, target.y - target.displayHeight - 4));
  const col = scene.time.addEvent({ delay: 30, repeat: 7, callback: () => { const g = scene.add.sprite(target.x, target.y, target.texture.key, target.frame.name).setOrigin(target.originX, target.originY).setScale(target.scaleX, target.scaleY).setFlipX(target.flipX).setRotation(target.rotation).setTint(PINK).setAlpha(0.5).setDepth(target.depth - 1); scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() }); } });
  const fly = (async () => {
    await tween(scene, { targets: target, y: base.y - up, rotation: base.rot + dir * 0.7, duration: 260, ease: 'Cubic.easeOut' });
    await tween(scene, { targets: target, y: base.y, rotation: base.rot, duration: 250, ease: 'Quad.easeIn' });
    c.dust(target.x, c.floor, 6);
    audio.sfx('punch', { volume: 0.5, rate: 0.7 });
    cam.shake(110, 0.007);
    target.setPosition(base.x, base.y).setRotation(base.rot);
  })();
  await sleep(scene, 170);
  // hij hoeft niet te kijken
  s.setFlipX(dir < 0).play('shd_point');
  light(340);
  await fly;
  col.remove();
  c.restoreTarget();
  await sleep(scene, 130);
  await goHome(c);
}

// ---------------------------------------------------------------- Chaos Drain
/** Een greep op afstand: een rune achter het doelwit trekt de energie eruit, en die stroomt naar Shadow. */
export async function chaosDrain(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const pos = closeIn(c, Math.max(46, target.displayWidth * 0.5 + 34)), { tc } = pos;
  await blink(c, pos.x, pos.y, dir > 0);
  const light = darken(c, 0.5, 0x1c0208, 180);
  await playUntil(scene, s, 'shd_cast', 'cast_4', 360);
  s.anims.pause();
  audio.sfx('explosion2', { volume: 0.4, rate: 1.3 });
  const hand = { x: s.x + dir * 34, y: s.y - 42 };
  const rune = kloop(scene, tc.x + (c.missed ? dir * 60 : 0), tc.y, 'sdx_rune', { scale: 0.4, depth: target.depth - 1, tint: 0xff5a6a });
  scene.tweens.add({ targets: rune, scale: 3.4, duration: 240, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: rune, angle: 260, duration: 1000 });
  const ball = kloop(scene, hand.x, hand.y, 'sdx_orb', { scale: 1.6, depth: s.depth + 2, tint: 0xff8a8a });
  if (c.missed) { c.strike(); await sleep(scene, 380); }
  else {
    const base = target.x;
    let t = 0;
    for (let i = 0; i < 22; i++) {
      // rode bolletjes in een boog naar zijn hand
      const from = { x: tc.x + rnd(-18, 18), y: tc.y + rnd(-20, 18) }, bend = rnd(-46, 46), st = { t: 0 };
      const p = kloop(scene, from.x, from.y, 'sdx_orb', { scale: rndF(1.4, 2.4), depth: 20, tint: i % 3 ? 0xff5a6a : 0xffd0d6, rate: 1.4 });
      const tail = scene.time.addEvent({ delay: 22, loop: true, callback: () => { const q = scene.add.rectangle(p.x, p.y, 5, 5, RED, 0.8).setDepth(19).setBlendMode(ADD); scene.tweens.add({ targets: q, alpha: 0, scale: 0.3, duration: 200, onComplete: () => q.destroy() }); } });
      scene.tweens.add({ targets: st, t: 1, duration: 260, ease: 'Quad.easeIn', onUpdate: () => p.setPosition(Phaser.Math.Linear(from.x, hand.x, st.t), Phaser.Math.Linear(from.y, hand.y, st.t) + Math.sin(st.t * Math.PI) * bend), onComplete: () => { tail.remove(); p.destroy(); ball.setScale(Math.min(4.4, ball.scale + 0.13)); } });
      if (i === 8) { c.strike(); audio.sfx('punch', { volume: 0.5, rate: 0.8 }); cam.shake(120, 0.006); }
      if (i % 3 === 0) { target.setTint(i % 2 ? 0xff6a7a : 0x8a4a5a); target.x = base + (i % 2 ? 2 : -2); audio.sfx('cursormove', { volume: 0.3, rate: 0.6 + t * 0.06 }); t++; }
      await sleep(scene, 30);
    }
    target.clearTint();
    target.x = base;
    await sleep(scene, 130);
  }
  // en hij neemt het op
  scene.tweens.add({ targets: rune, scale: 0, alpha: 0, duration: 180, onComplete: () => rune.destroy() });
  await tween(scene, { targets: ball, x: s.x, y: s.y - 36, scale: 0.5, duration: 130, ease: 'Quad.easeIn' });
  ball.destroy();
  s.anims.resume();
  if (!c.missed) {
    s.play('shd_release').setTintFill(0xff9aa4);
    scene.time.delayedCall(70, () => s.clearTint());
    shockwave(scene, s.x, s.y - 38, RED, 56, 320);
    sparks(scene, s.x, s.y - 38, 12, 54, [RED, 0xffffff]);
    audio.sfx('statup', { volume: 0.4 });
  }
  light();
  await sleep(scene, 240);
  await goHome(c, RED);
}

// ---------------------------------------------------------------- Chaos Spear
/** Zeven speren in een waaier achter hem; hij wijst, ze blijven een voor een in het doelwit steken, en met een vingerknip ontploffen ze. */
export async function chaosSpears(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), N = 7;
  const light = darken(c, 0.5, 0x100420, 200);
  s.play('shd_windup').chain('shd_armsup');
  audio.sfx('spindash', { volume: 0.4, rate: 1.4 });
  const mid = { x: s.x - dir * 6, y: s.y - 44 };
  const list = Array.from({ length: N }, (_, i) => {
    const a = -Math.PI / 2 - dir * (0.9 - (i / (N - 1)) * 1.8), x = Phaser.Math.Clamp(mid.x + Math.cos(a) * 92, 16, W - 16), y = Math.max(16, mid.y + Math.sin(a) * 66);
    const sp = aimSpear(scene, x, y, tc.x, tc.y, false, 0).setAlpha(0.2);
    scene.tweens.add({ targets: sp, scale: 0.95, alpha: 1, delay: 60 + i * 45, duration: 130, ease: 'Back.easeOut', onStart: () => { audio.sfx('cursormove', { volume: 0.5, rate: 1 + i * 0.1 }); sparks(scene, x, y, 3, 18); } });
    scene.tweens.add({ targets: sp, y: y - 3, delay: 320 + i * 45, duration: 130, yoyo: true, repeat: 4, ease: 'Sine.easeInOut' });
    return sp;
  });
  await sleep(scene, 560);
  // daar!
  s.play('shd_cast');
  await sleep(scene, 200);
  const stuck: Sprite[] = [];
  await Promise.all(list.map(async (sp, i) => {
    await sleep(scene, i * 52);
    scene.tweens.killTweensOf(sp);
    const to = aimAt(c, tc, i, 13), rot = Math.atan2(to.y - sp.y, to.x - sp.x);
    sp.setRotation(rot - SPEAR_AXIS);
    audio.sfx('laser', { volume: 0.12, rate: 2.2, throttle: 30 });
    const ghost = scene.add.rectangle((sp.x + to.x) / 2, (sp.y + to.y) / 2, Phaser.Math.Distance.Between(sp.x, sp.y, to.x, to.y), 4, PINK, 0.55).setRotation(rot).setDepth(16).setBlendMode(ADD);
    scene.tweens.add({ targets: ghost, alpha: 0, scaleY: 0.1, delay: 60, duration: 190, onComplete: () => ghost.destroy() });
    await tween(scene, { targets: sp, x: to.x, y: to.y, duration: 95, ease: 'Quad.easeIn' });
    if (c.missed) { sp.destroy(); return; }
    // hij blijft erin steken
    sp.anims.pause();
    sp.setPosition(to.x - Math.cos(rot) * 12, to.y - Math.sin(rot) * 12);
    stuck.push(sp);
    impact(scene, to.x, to.y, dir, PINK, 0.8);
    jolt(scene, target, dir, 2);
    audio.sfx('punch', { volume: 0.35, rate: 1.5, throttle: 30 });
  }));
  if (c.missed) { c.strike(); audio.sfx('whoosh', { volume: 0.5 }); light(); return void await sleep(scene, 320); }
  await sleep(scene, 130);
  s.play('shd_point');
  audio.sfx('confirm', { volume: 0.5, rate: 1.6 });
  flick(scene, s.x + dir * 22, s.y - 52);
  stuck.forEach(sp => sp.setTintFill(0xffffff));
  await sleep(scene, 120);
  stuck.forEach((sp, i) => scene.time.delayedCall(i * 22, () => { sparks(scene, sp.x, sp.y, 5, 40); sp.destroy(); }));
  c.strike();
  cam.flash(90, 255, 200, 245);
  audio.sfx('explosion', { volume: 0.7 });
  chaosHit(c, tc.x, tc.y, 1.5);
  // zijn pantser breekt: scherven vallen omlaag
  for (let i = 0; i < 9; i++) {
    const p = scene.add.triangle(tc.x + rnd(-16, 16), tc.y + rnd(-14, 10), 0, 0, rnd(5, 9), 2, 3, rnd(6, 10), i % 2 ? 0xbfe4ff : 0xffb0ea).setDepth(20);
    scene.tweens.add({ targets: p, x: p.x + rnd(-40, 40), angle: rnd(-300, 300), duration: 560 });
    scene.tweens.add({ targets: p, y: c.floor + rnd(-4, 8), duration: 560, ease: 'Back.easeIn', onComplete: () => p.destroy() });
  }
  light(340);
  await sleep(scene, 480);
}

// ---------------------------------------------------------------- Chaos Control
/** De wijzerplaat achter het gevecht. De wijzers tikken, staan stil, en lopen daarna weer door. */
function clockFace(scene: Phaser.Scene, depth: number) {
  const k = scene.add.container(W / 2, 112).setDepth(depth).setAlpha(0), g = scene.add.graphics();
  for (const [r, w, a] of [[98, 3, 0.8], [90, 1, 0.6], [62, 1, 0.5], [12, 2, 0.8]] as const) g.lineStyle(w, ICE, a).strokeCircle(0, 0, r);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; g.lineStyle(big ? 3 : 1, ICE, big ? 0.9 : 0.45).lineBetween(Math.cos(a) * (big ? 78 : 84), Math.sin(a) * (big ? 78 : 84), Math.cos(a) * 89, Math.sin(a) * 89); }
  const hour = scene.add.rectangle(0, 0, 5, 44, 0xffffff, 0.9).setOrigin(0.5, 0.95), min = scene.add.rectangle(0, 0, 3, 76, 0xffffff, 0.9).setOrigin(0.5, 0.95).setAngle(120);
  k.add([g, hour, min]);
  return { k, hour, min };
}

/** CHAOS CONTROL: de tijd staat stil. Shadow flitst rond en laat bij elke klap zichzelf achter; als de tijd weer loopt komt alles tegelijk aan. */
export async function chaosControl(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, D = Math.min(s.depth, target.depth);
  // 1. de emerald omhoog; de klok tikt
  s.play('shd_windup').chain('shd_armsup');
  const em = scene.add.sprite(s.x + dir * 2, s.y - 40, 'emeralds', 'emerald_green_0').setDepth(s.depth + 1).setScale(1.3).play('emerald_green');
  audio.sfx('ringchime', { volume: 0.7 });
  scene.tweens.add({ targets: em, y: s.y - 92, duration: 280, ease: 'Back.easeOut' });
  const night = scene.add.rectangle(0, 0, W, H, 0x060a30, 1).setOrigin(0).setAlpha(0).setDepth(D - 3), clock = clockFace(scene, D - 2);
  scene.tweens.add({ targets: night, alpha: 0.5, duration: 320 });
  scene.tweens.add({ targets: clock.k, alpha: 0.7, duration: 320 });
  for (let i = 0; i < 3; i++) {
    audio.sfx('cursormove', { volume: 0.6, rate: 0.7 });
    scene.tweens.add({ targets: clock.min, angle: 120 + (i + 1) * 30, duration: 80, ease: 'Back.easeOut' });
    await sleep(scene, 150);
  }
  // 2. STOP: de kleuren trekken weg en het doelwit bevriest
  audio.voice('shadowhah');
  audio.sfx('explosion2', { volume: 0.6, rate: 0.8 });
  cam.flash(130, 200, 255, 220);
  for (const [r, col] of [[260, 0x7cf07c], [200, 0xffffff], [140, ICE]] as const) shockwave(scene, em.x, em.y, col, r, 520);
  night.setAlpha(0.82);
  clock.k.setAlpha(1);
  scene.tweens.killTweensOf(target);
  target.anims.pause();
  target.setTint(0x7a88c8);
  scene.tweens.add({ targets: em, alpha: 0, scale: 0.2, duration: 160, onComplete: () => em.destroy() });
  await sleep(scene, 240);
  // 3. klap na klap, en elke keer blijft er een Shadow in de lucht hangen
  const R = Math.max(64, target.displayWidth * 0.5 + 46);
  const spots: Array<[number, number, string]> = [[-1, -4, 'shd_chop_3'], [1, -4, 'shd_kick_2'], [-0.62, -46, 'shd_rocket_4'], [0.62, 46, 'shd_backkick_3'], [0.62, -46, 'shd_eagle_0'], [-0.62, 46, 'shd_upper_3']];
  const clones: Array<{ o: Sprite; x: number; y: number }> = [];
  await blink(c, tc.x - dir * R, tc.y + up, dir > 0, { color: ICE });
  for (const [i, [sx, sy, frame]] of spots.entries()) {
    const x = tc.x + dir * sx * R, y = Math.max(c.bodyHeight(s) + 4, tc.y + up + sy), right = sx * dir < 0;
    if (i) { flick(scene, s.x, s.y - 36, ICE); s.setPosition(x, y).setFlipX(right); flick(scene, x, y - 36, PINK); audio.sfx('dash', { volume: 0.35, rate: 1.5 + i * 0.08 }); }
    s.anims.stop();
    s.setTexture('shadowkit', frame);
    audio.sfx('cursormove', { volume: 0.5, rate: 0.8 + i * 0.12 });
    // (de frames zijn bijna zwart: met een laag roze of blauw licht eroverheen blijven ze leesbaar)
    const deep = target.depth + (sy > 0 ? 1 : -1);
    clones.push({ o: clone(c, x, y, frame, right, 0xffffff, 1, deep), x, y }, { o: clone(c, x, y, frame, right, 0xffffff, 0.42, deep).setTintFill(i % 2 ? PINK : ICE), x, y });
    const m = scene.add.image(tc.x - dir * sx * 8, tc.y + sy * 0.25, 'star').setDepth(20).setScale(1.2).setTint(0xffffff);
    clones.push({ o: m as unknown as Sprite, x: m.x, y: m.y });
    await sleep(scene, 105);
  }
  // 4. terug op zijn plek, en een vingerknip
  await blink(c, home.x, home.y, dir > 0, { color: ICE, ground: true });
  s.play('shd_point');
  await sleep(scene, 260);
  audio.sfx('confirm', { volume: 0.7, rate: 1.7 });
  flick(scene, s.x + dir * 22, s.y - 54, 0xffffff);
  await sleep(scene, 90);
  // 5. de tijd loopt weer
  scene.tweens.add({ targets: clock.min, angle: '+=1080', duration: 560, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: clock.hour, angle: '+=120', duration: 560, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: [night, clock.k], alpha: 0, delay: 220, duration: 380, onComplete: () => { night.destroy(); clock.k.destroy(); } });
  target.clearTint();
  target.anims.resume();
  for (const [i, { o }] of clones.entries()) {
    scene.tweens.add({ targets: o, x: c.missed ? o.x + dir * 70 : tc.x, y: c.missed ? o.y : o.y + (tc.y + up - o.y) * 0.5, alpha: 0, duration: 130, delay: i * 9, ease: 'Quad.easeIn', onComplete: () => o.destroy() });
  }
  await sleep(scene, 90);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.7 });
  else {
    cam.flash(150, 255, 255, 255);
    cam.shake(380, 0.016);
    audio.sfx('bosshit');
    for (let i = 0; i < 6; i++) scene.time.delayedCall(i * 42, () => { const x = tc.x + rnd(-22, 22), y = tc.y + rnd(-22, 18); impact(scene, x, y, i % 2 ? dir : -dir, i % 2 ? PINK : ICE, 1.3); sparks(scene, x, y, 5, 50); jolt(scene, target, i % 2 ? dir : -dir, 4); });
    chaosHit(c, tc.x, tc.y, 1.5);
  }
  await sleep(scene, 360);
  c.restoreTarget();
  await sleep(scene, 120);
}

// ---------------------------------------------------------------- Chaos Snap
/** Een vingerknip en hij is weg. Strepen licht van alle kanten door het doelwit, en dan staat hij er met zijn rug naartoe: knip. */
export async function chaosSnap(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45;
  const light = darken(c, 0.72, 0x0a0010, 200);
  s.play('shd_point');
  await sleep(scene, 230);
  audio.sfx('confirm', { volume: 0.5, rate: 1.6 });
  flick(scene, s.x + dir * 22, s.y - 54, 0xffffff);
  await sleep(scene, 60);
  flick(scene, s.x, s.y - 36);
  s.setVisible(false);
  await sleep(scene, 150);
  // de strepen: elke keer ziet je hem maar heel even
  const frames = ['shd_kick_2', 'shd_chop_3', 'shd_rocket_3', 'shd_backkick_3', 'shd_upper_3', 'shd_eagle_0', 'shd_rocket_5'];
  for (const [i, frame] of frames.entries()) {
    const a = (i * 2.4 + 0.5) % (Math.PI * 2), dx = Math.cos(a), dy = Math.sin(a) * 0.7, L = 150;
    const ox = c.missed ? dir * 60 : 0, oy = c.missed ? -30 : 0;
    const line = scene.add.rectangle(tc.x + ox, tc.y + oy, L * 2.6, 7, i % 2 ? PINK : ICE, 0.85).setRotation(Math.atan2(dy, dx)).setDepth(19).setBlendMode(ADD), core = scene.add.rectangle(tc.x + ox, tc.y + oy, L * 2.6, 2, 0xffffff, 1).setRotation(Math.atan2(dy, dx)).setDepth(20).setBlendMode(ADD);
    scene.tweens.add({ targets: [line, core], scaleY: 0, duration: 260, ease: 'Quad.easeIn', onComplete: () => { line.destroy(); core.destroy(); } });
    const g = clone(c, tc.x + ox - dx * 44, tc.y + oy + up - dy * 44, frame, dx > 0, 0xffffff, 1, target.depth + 1);
    scene.tweens.add({ targets: g, x: tc.x + ox + dx * 66, y: tc.y + oy + up + dy * 66, alpha: 0, duration: 190, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
    audio.sfx('dash', { volume: 0.4, rate: 1.2 + i * 0.1, throttle: 30 });
    if (!c.missed) { audio.sfx('punch', { volume: 0.35, rate: 1.2 + i * 0.07, throttle: 30 }); impact(scene, tc.x, tc.y, dx > 0 ? 1 : -1, i % 2 ? PINK : ICE, 1); jolt(scene, target, dx > 0 ? 1 : -1, 4); cam.shake(50, 0.005); }
    await sleep(scene, 72);
  }
  await sleep(scene, 120);
  // achter het doelwit, met zijn rug ernaartoe
  const bx = Phaser.Math.Clamp(tc.x + dir * Math.max(48, target.displayWidth * 0.5 + 34), 26, W - 26);
  s.setPosition(bx, tc.y + up).setFlipX(dir > 0).setVisible(true).play('shd_point');
  flick(scene, bx, s.y - 36);
  // een kooi van runen klapt dicht
  const runes = c.missed ? [] : [4.6, 3.6, 2.6].map((k, i) => {
    const r = kloop(scene, tc.x, tc.y, 'sdx_rune', { scale: k, alpha: 0, depth: target.depth + 1 + i, rate: 0.6 });
    scene.tweens.add({ targets: r, alpha: 0.95, scale: 1.1 + i * 0.5, angle: (i % 2 ? -1 : 1) * 150, duration: 330, ease: 'Quad.easeIn' });
    return r;
  });
  await sleep(scene, 350);
  audio.sfx('confirm', { volume: 0.7, rate: 1.7 });
  flick(scene, s.x + dir * 22, s.y - 54, 0xffffff);
  runes.forEach(r => r.destroy());
  c.strike();
  if (!c.missed) {
    cam.flash(120, 255, 190, 245);
    audio.sfx('bosshit', { volume: 0.8, rate: 1.1 });
    kfx(scene, tc.x, tc.y, 'sdx_runeout', { scale: 3.2, depth: 19 });
    chaosHit(c, tc.x, tc.y, 1.7);
    blinkTarget(c, 0xffc0f0, 90);
  }
  light(360);
  await sleep(scene, 400);
  await goHome(c);
}

// ---------------------------------------------------------------- Chaos Rift
/** Een scheur in de lucht: ovaal, met een zwarte kern en de werveling van Chaos Magic eromheen. */
function rift(scene: Phaser.Scene, x: number, y: number, depth: number, size = 1) {
  const k = scene.add.container(x, y).setDepth(depth).setScale(0, 1);
  const glow = scene.add.ellipse(0, 0, 58 * size, 112 * size, PINK, 0.35).setBlendMode(ADD), rim = scene.add.ellipse(0, 0, 44 * size, 98 * size, 0xffffff, 0.95), hole = scene.add.ellipse(0, 0, 36 * size, 88 * size, 0x14041f, 1);
  const swirl = scene.add.sprite(0, 0, 'shadowkit', 'sdx_magic_4').setScale(1.5 * size, 2 * size).setAlpha(0.55).setBlendMode(ADD);
  k.add([glow, rim, hole, swirl]);
  const spin = scene.tweens.add({ targets: swirl, angle: 360, duration: 700, repeat: -1 });
  scene.tweens.add({ targets: k, scaleX: 1, duration: 170, ease: 'Back.easeOut' });
  return { k, close: (ms = 190) => { scene.tweens.add({ targets: k, scaleX: 0, duration: ms, ease: 'Quad.easeIn', onComplete: () => { spin.stop(); k.destroy(); flick(scene, x, y); } }); } };
}

/** Hij snijdt de ruimte open; het doelwit valt erin, en er hoog boven zijn eigen plek weer uit. Daarna stapt Shadow zelf weg. */
export async function chaosRift(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const pos = closeIn(c, Math.max(48, target.displayWidth * 0.5 + 36)), { tc } = pos;
  await skateTo(c, pos, 200);
  const light = darken(c, 0.6, 0x12021c, 180);
  // de snee
  await playUntil(scene, s, 'shd_upper', 'upper_3', 300);
  audio.sfx('laser', { volume: 0.3, rate: 1.6 });
  const cutX = tc.x + dir * 4, cut = scene.add.rectangle(cutX, tc.y, 4, 150, 0xffffff, 1).setRotation(dir * 0.12).setDepth(20).setBlendMode(ADD).setScale(1, 0);
  await tween(scene, { targets: cut, scaleY: 1, duration: 80, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: cut, scaleX: 0, duration: 160, onComplete: () => cut.destroy() });
  if (c.missed) {
    const r = rift(scene, tc.x + dir * 62, tc.y - 10, target.depth - 1, 0.8);
    c.strike();
    await sleep(scene, 380);
    r.close();
    light();
    await sleep(scene, 200);
    return goHome(c);
  }
  const r1 = rift(scene, tc.x, tc.y, target.depth - 1);
  audio.sfx('explosion2', { volume: 0.5, rate: 0.7 });
  // alles wordt ernaartoe gezogen
  const pull = scene.time.addEvent({ delay: 18, loop: true, callback: () => {
    const a = rndF(0, Math.PI * 2), d = rnd(70, 120), p = scene.add.rectangle(tc.x + Math.cos(a) * d, tc.y + Math.sin(a) * d * 0.8, rnd(6, 14), 2, rnd(0, 1) ? PINK : ICE, 0.9).setRotation(a).setDepth(target.depth + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: p, x: tc.x, y: tc.y, scaleX: 0.2, duration: 230, ease: 'Quad.easeIn', onComplete: () => p.destroy() });
  } });
  await sleep(scene, 180);
  // (grote bosses passen er niet in: die krijgen de klap uit de scheur zelf)
  const heavy = target.displayWidth > 110 || !target.visible, base = { x: target.x, y: target.y, sx: target.scaleX, sy: target.scaleY, rot: target.rotation };
  if (!heavy) {
    scene.tweens.killTweensOf(target);
    audio.sfx('whoosh', { volume: 0.7, rate: 0.7 });
    await tween(scene, { targets: target, scaleX: 0, scaleY: 0, y: tc.y, rotation: base.rot + dir * 5, duration: 260, ease: 'Quad.easeIn' });
    target.setVisible(false);
    pull.remove();
    r1.close();
    await sleep(scene, 210);
    const top = Math.max(34, tc.y - 86), r2 = rift(scene, tc.x, top, target.depth - 1, 0.7);
    r2.k.setRotation(Math.PI / 2);
    audio.sfx('explosion2', { volume: 0.4 });
    await sleep(scene, 170);
    target.setVisible(true).setPosition(base.x, top + 20).setScale(base.sx * 0.5, base.sy * 0.5).setRotation(base.rot + Math.PI);
    scene.tweens.add({ targets: target, scaleX: base.sx, scaleY: base.sy, duration: 90 });
    await tween(scene, { targets: target, y: base.y, rotation: base.rot, duration: 150, ease: 'Cubic.easeIn' });
    target.setPosition(base.x, base.y).setScale(base.sx, base.sy).setRotation(base.rot);
    r2.close(240);
    c.dust(base.x, c.floor, 8);
  } else {
    for (let i = 0; i < 6; i++) { impact(scene, tc.x + rnd(-24, 24), tc.y + rnd(-24, 24), i % 2 ? 1 : -1, PINK, 1.1); audio.sfx('punch', { volume: 0.4, rate: 1 + i * 0.08 }); jolt(scene, target, i % 2 ? 1 : -1, 4); await sleep(scene, 70); }
    pull.remove();
    r1.close();
  }
  c.strike();
  cam.flash(90, 255, 190, 245);
  audio.sfx('bosshit', { volume: 0.8 });
  chaosHit(c, tc.x, tc.y, 1.5);
  c.restoreTarget();
  light(320);
  await sleep(scene, 330);
  await goHome(c);
}

// ---------------------------------------------------------------- Chaos Boost, Shared Chaos, Chaos Focus, Blood Chaos
/** Wat een oplaad-move nodig heeft (geen doelwit). */
export interface ChargeCtx {
  scene: Phaser.Scene; s: Sprite; dir: number;
  /** hoeveel Boost hij krijgt: zoveel bolletjes */
  amount: number;
  dust: (x: number, y: number, n: number) => void;
  /** Shared Chaos: de hoofdjes van de rest van het team */
  mates?: Pt[];
}
function dimAll(scene: Phaser.Scene, s: Sprite, alpha: number, color: number, ms = 240) {
  const d = scene.add.rectangle(0, 0, W, H, color, 1).setOrigin(0).setAlpha(0).setDepth(s.depth - 4);
  scene.tweens.add({ targets: d, alpha, duration: ms });
  return (out = 280) => { scene.tweens.add({ targets: d, alpha: 0, duration: out, onComplete: () => d.destroy() }); };
}
/** Bolletjes chaos-energie die om hem heen draaien. Geeft ze terug, plus een functie om het draaien te stoppen. */
function orbit(scene: Phaser.Scene, s: Sprite, n: number, tint?: number) {
  const st = { a: 0, r: 8 }, list = Array.from({ length: n }, () => kloop(scene, s.x, s.y - 40, 'sdx_orb', { scale: 2, depth: s.depth + 1, tint }));
  const free = new Set<Sprite>();
  const ev = scene.time.addEvent({ delay: 16, loop: true, callback: () => {
    st.a += 0.075;
    list.forEach((o, i) => { if (!o.active || free.has(o)) return; const a = st.a + (i / n) * Math.PI * 2; o.setPosition(s.x + Math.cos(a) * st.r, s.y - 42 + Math.sin(a) * st.r * 0.42).setDepth(s.depth + (Math.sin(a) > 0 ? 1 : -1)); });
  } });
  scene.tweens.add({ targets: st, r: 56, duration: 320, ease: 'Back.easeOut' });
  return { list, st, free, stop: () => ev.remove() };
}
/** De bol van Chaos Burst om hem heen: zijn silhouet zit al in de frames, dus Shadow zelf is even weg. */
async function burstBall(scene: Phaser.Scene, s: Sprite, ms: number, tint?: number) {
  s.setVisible(false);
  const b = kloop(scene, s.x, s.y + 8, 'sdx_burst', { ground: true, flip: s.flipX, depth: s.depth, rate: 1.15, tint });
  await sleep(scene, ms);
  b.destroy();
  s.setVisible(true);
}

/** Chaos Boost: hij roept een emerald op, en elke Boost die hij krijgt is een bol energie die in hem slaat. */
export async function chaosBoost(c: ChargeCtx) {
  const { scene, s } = c, cam = scene.cameras.main;
  const light = dimAll(scene, s, 0.5, 0x140418);
  s.play('shd_windup').chain('shd_armsup');
  const em = scene.add.sprite(s.x, s.y - 50, 'emeralds', 'emerald_red_0').setDepth(s.depth + 2).setScale(1.3).play('emerald_red');
  audio.sfx('ringchime', { volume: 0.6 });
  scene.tweens.add({ targets: em, y: s.y - 96, duration: 260, ease: 'Back.easeOut' });
  await sleep(scene, 250);
  const o = orbit(scene, s, c.amount);
  audio.sfx('spindash', { volume: 0.4, rate: 1.2 });
  await sleep(scene, 430);
  s.play('shd_gather');
  scene.tweens.add({ targets: em, y: s.y - 40, scale: 0, duration: 200, ease: 'Quad.easeIn', onComplete: () => em.destroy() });
  for (const [i, b] of o.list.entries()) {
    o.free.add(b);
    scene.tweens.add({ targets: b, x: s.x, y: s.y - 38, scale: 1, duration: 95, ease: 'Quad.easeIn', onComplete: () => { b.destroy(); audio.sfx('cursormove', { volume: 0.6, rate: 0.8 + i * 0.14 }); shockwave(scene, s.x, s.y - 38, i % 2 ? PINK : ICE, 26 + i * 5, 200); } });
    await sleep(scene, 80);
  }
  o.stop();
  await sleep(scene, 60);
  audio.sfx('explosion2', { volume: 0.5 });
  cam.shake(260, 0.005);
  await burstBall(scene, s, 470);
  audio.voice('shadowhah');
  s.play('shd_release');
  cam.flash(80, 255, 190, 240);
  shockwave(scene, s.x, s.y - 38, PINK, 90, 380);
  sparks(scene, s.x, s.y - 38, 16, 76);
  c.dust(s.x, s.y, 6);
  light();
  await sleep(scene, 330);
}

/** Shared Chaos: een grote rune onder zijn voeten, en bollen energie die naar de rest van het team vliegen. */
export async function sharedChaos(c: ChargeCtx) {
  const { scene, s } = c, cam = scene.cameras.main;
  const light = dimAll(scene, s, 0.5, 0x060a28);
  const seal = kloop(scene, s.x, s.y - 2, 'sdx_rune', { scale: 0.5, depth: s.depth - 2, rate: 0.5 });
  seal.setScale(0.5, 0.16);
  scene.tweens.add({ targets: seal, scaleX: 5.4, scaleY: 1.5, duration: 340, ease: 'Back.easeOut' });
  audio.sfx('ringchime', { volume: 0.6, rate: 0.8 });
  s.play('shd_windup').chain('shd_armsup');
  const mates = c.mates ?? [], o = orbit(scene, s, c.amount + mates.length * 2);
  await sleep(scene, 560);
  audio.voice('shadowhmph');
  s.play('shd_aircast');
  // eerst het team: twee bollen per teamgenoot, in een boog
  await Promise.all(mates.flatMap((m, k) => [0, 1].map(async j => {
    const b = o.list[k * 2 + j], st = { t: 0 };
    await sleep(scene, 70 + (k * 2 + j) * 70);
    o.free.add(b);
    b.setDepth(27);
    const a = { x: b.x, y: b.y }, high = Math.min(a.y, m.y) - 50 - j * 14;
    audio.sfx('dash', { volume: 0.35, rate: 1.4 });
    await tween(scene, { targets: st, t: 1, duration: 330, ease: 'Sine.easeIn', onUpdate: () => { const t = st.t, u = 1 - t; b.setPosition(u * u * a.x + 2 * u * t * ((a.x + m.x) / 2) + t * t * m.x, u * u * a.y + 2 * u * t * high + t * t * m.y); } });
    b.destroy();
    audio.sfx('ringchime', { volume: 0.4, rate: 1.2 + j * 0.2 });
    shockwave(scene, m.x, m.y, j ? ICE : PINK, 22, 220);
    sparks(scene, m.x, m.y, 6, 26, [PINK, 0xffffff, ICE], 28);
  })));
  // en de rest is voor hemzelf
  s.play('shd_gather');
  const own = o.list.filter(b => b.active);
  for (const [i, b] of own.entries()) { o.free.add(b); scene.tweens.add({ targets: b, x: s.x, y: s.y - 38, scale: 0.6, duration: 100, ease: 'Quad.easeIn', onComplete: () => { b.destroy(); audio.sfx('cursormove', { volume: 0.5, rate: 0.9 + i * 0.14 }); } }); await sleep(scene, 60); }
  await sleep(scene, 90);
  o.stop();
  s.play('shd_release');
  cam.shake(140, 0.005);
  audio.sfx('explosion2', { volume: 0.4, rate: 1.2 });
  shockwave(scene, s.x, s.y - 38, ICE, 90, 380);
  sparks(scene, s.x, s.y - 38, 12, 70);
  scene.tweens.add({ targets: seal, alpha: 0, scaleX: 7, scaleY: 2, duration: 300, onComplete: () => seal.destroy() });
  light();
  await sleep(scene, 300);
}

/** Chaos Focus: alles wordt stil. Runen krimpen tot één punt in zijn oog, en dan die glinstering. */
export async function chaosFocus(c: ChargeCtx) {
  const { scene, s, dir } = c;
  const light = dimAll(scene, s, 0.8, 0x05020c, 320), eye = { x: s.x + dir * 12, y: s.y - 50 };
  s.play('shd_crouch');
  const o = orbit(scene, s, c.amount, 0xffc0f0);
  audio.sfx('spindash', { volume: 0.25, rate: 0.7 });
  await sleep(scene, 380);
  // de wereld wordt klein: ring na ring naar zijn oog
  for (let i = 0; i < 3; i++) {
    const r = kloop(scene, eye.x, eye.y, 'sdx_rune', { scale: 5 - i * 0.6, alpha: 0, depth: s.depth + 2, rate: 0.4 });
    scene.tweens.add({ targets: r, alpha: 0.9, duration: 140 });
    scene.tweens.add({ targets: r, scale: 0.1, angle: (i % 2 ? -1 : 1) * 200, duration: 460, ease: 'Cubic.easeIn', onComplete: () => r.destroy() });
    audio.sfx('cursormove', { volume: 0.5, rate: 0.6 + i * 0.2 });
    await sleep(scene, 130);
  }
  scene.tweens.add({ targets: o.st, r: 0, duration: 300, ease: 'Cubic.easeIn' });
  await sleep(scene, 320);
  o.stop();
  o.list.forEach(b => b.destroy());
  await sleep(scene, 170);
  // ting
  audio.sfx('ringchime', { volume: 0.8, rate: 1.7 });
  const glint = [scene.add.rectangle(eye.x, eye.y, 120, 3, 0xffffff), scene.add.rectangle(eye.x, eye.y, 3, 54, 0xffffff), scene.add.circle(eye.x, eye.y, 8, PINK, 0.8), scene.add.rectangle(W / 2, eye.y, W, 2, PINK, 0.8)];
  glint.forEach(g => { g.setDepth(s.depth + 3).setBlendMode(ADD).setScale(0.1); });
  scene.tweens.add({ targets: glint, scale: 1, duration: 90, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: glint, scaleX: 0, scaleY: 0, delay: 150, duration: 220, ease: 'Quad.easeIn', onComplete: () => glint.forEach(g => g.destroy()) });
  s.play('shd_point');
  audio.voice('shadowhmph');
  await sleep(scene, 230);
  light(260);
  shockwave(scene, s.x, s.y - 38, PINK, 60, 300);
  await sleep(scene, 230);
}

/** Blood Chaos: hij doet zijn ringen af. Ze vallen op de grond, en alles wat ze tegenhielden komt vrij. */
export async function bloodChaos(c: ChargeCtx) {
  const { scene, s, dir } = c, cam = scene.cameras.main;
  const light = dimAll(scene, s, 0.66, 0x1a0004, 300);
  s.play('shd_front');
  await sleep(scene, 200);
  // klik, klik: de Inhibitor Rings
  const rings = [-1, 1].map(k => {
    const r = scene.add.ellipse(s.x + k * 14, s.y - 32, 11, 7).setStrokeStyle(3, 0xffd23a).setDepth(s.depth + 2), land = { x: s.x + k * 30, y: s.y - 1 };
    scene.tweens.add({ targets: r, x: land.x, duration: 480, ease: 'Linear' });
    scene.tweens.add({ targets: r, y: land.y, duration: 480, delay: k > 0 ? 70 : 0, ease: 'Bounce.easeOut' });
    scene.tweens.add({ targets: r, angle: k * 180, duration: 400 });
    return { r, k };
  });
  audio.sfx('ringcollect', { volume: 0.5, rate: 0.7 });
  scene.time.delayedCall(190, () => audio.sfx('ringchime', { volume: 0.5, rate: 0.6 }));
  scene.time.delayedCall(330, () => audio.sfx('ringchime', { volume: 0.35, rate: 0.75 }));
  await sleep(scene, 520);
  // het begint te kloppen
  s.play('shd_gather');
  for (let i = 0; i < 2; i++) {
    audio.sfx('punch', { volume: 0.6, rate: 0.45 });
    s.setTint(0xff6a6a);
    const pulse = scene.add.rectangle(0, 0, W, H, 0xff0a1a, 0.22).setOrigin(0).setDepth(s.depth - 3).setBlendMode(ADD);
    scene.tweens.add({ targets: pulse, alpha: 0, duration: 240, onComplete: () => pulse.destroy() });
    shockwave(scene, s.x, s.y - 38, RED, 34 + i * 14, 240);
    cam.shake(70, 0.004);
    scene.time.delayedCall(90, () => s.clearTint());
    await sleep(scene, 230 - i * 50);
  }
  // en dan breekt het los
  audio.sfx('bigexplosion', { volume: 0.6 });
  audio.voice('shadowlaugh');
  cam.flash(130, 255, 40, 50);
  cam.shake(620, 0.011);
  const g = scene.add.graphics().setDepth(s.depth + 3).setBlendMode(ADD);
  const zap = scene.time.addEvent({ delay: 55, repeat: 10, callback: () => { g.clear(); for (let i = 0; i < 4; i++) { const a = rndF(0, Math.PI * 2), d = rnd(60, 110); drawBolt(g, s.x, s.y - 38, s.x + Math.cos(a) * d, s.y - 38 + Math.sin(a) * d * 0.8, 9, 3, RED); } } });
  const embers = scene.time.addEvent({ delay: 14, loop: true, callback: () => {
    const p = scene.add.rectangle(s.x + rnd(-40, 40), s.y + rnd(-4, 6), rnd(2, 5), rnd(4, 14), [RED, 0xff7a5a, 0x8a0a1a][rnd(0, 2)], 0.95).setDepth(s.depth + (rnd(0, 1) ? 1 : -1)).setBlendMode(ADD);
    scene.tweens.add({ targets: p, y: p.y - rnd(60, 140), alpha: 0, duration: rnd(260, 520), onComplete: () => p.destroy() });
  } });
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 130, () => shockwave(scene, s.x, s.y - 38, i % 2 ? 0xffffff : RED, 130, 420));
  await burstBall(scene, s, 620, 0xff6a70);
  zap.remove();
  g.destroy();
  s.play('shd_release');
  await sleep(scene, 170);
  embers.remove();
  // de ringen springen weer om zijn polsen
  for (const { r, k } of rings) scene.tweens.add({ targets: r, x: s.x + k * 13, y: s.y - 30, angle: 0, duration: 210, ease: 'Back.easeIn', onComplete: () => { r.destroy(); sparks(scene, s.x + k * 13, s.y - 30, 4, 18, [GOLD, 0xffffff]); } });
  await sleep(scene, 220);
  audio.sfx('confirm2', { volume: 0.4, rate: 1.3 });
  s.setFlipX(dir > 0).play('shd_point');
  light(300);
  await sleep(scene, 220);
}
