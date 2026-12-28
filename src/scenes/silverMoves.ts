// ---------------------------------------------------------------------------
// De moves van Silver: psychokinese en combo's door elkaar. Attack (een steen wegslaan), Grab All (combo, en dan breekt de grond
// open), Psycho Smash (al zijn puin een voor een wegtrappen) en Meteor Smash (zijn ultimate).
// Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// Sprites: 'silver' (tools/build_silver.py, van Moe Mac Cornick's sheet). Het zwevende puin zelf staat in debris.ts.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { Rock, TEAL } from './debris';
import { closeIn, sleep, stopMoving, tween, type HeroCtx } from './heroMoves';
import { darken, kit, trail } from './moveFx';
import { bigText } from './ultimates';

const W = 480, H = 270, ADD = Phaser.BlendModes.ADD;
const SUN = 0xfff8a0, WHITE = 0xffffff;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
export const K = kit('knuxkit');
/** effecten uit Sonic Battle en Sonic Advance in de kleur van zijn puin (tools/build_silver.py) */
export const V = kit('silverfx');
const BOOM = kit('shadowfx');
export type Pt = { x: number; y: number };

// ---------------------------------------------------------------- bouwstenen
/** Zijn pose: als ESP Silver dezelfde, maar dan uit de gloeiende set. */
export const pose = (s: Phaser.GameObjects.Sprite, key: string) => s.texture.key === 'silveresp' ? key.replace('slv_', 'esp_') : key;
/** De interface even weg (en weer terug) bij zijn grootste momenten. */
export function fadeHud(scene: Phaser.Scene, alpha: number, ms: number) {
  const hud = scene.cameras.getCamera('hud');
  if (hud) scene.tweens.add({ targets: hud, alpha, duration: ms });
}
/** Een schokgolf: de Guard-ring uit Sonic Battle, tot `size` pixels ver. */
export function ring(scene: Phaser.Scene, x: number, y: number, color: number, size: number, ms = 420) {
  const k = Math.min(6, size / 29), p = V.play(scene, x, y, 'svx_ring', { scale: k * 0.72, depth: 17, rate: 435 / ms });
  if (color !== TEAL && color !== WHITE) p.setTint(color);
  scene.tweens.add({ targets: p, scale: k, duration: ms, ease: 'Cubic.easeOut' });
}
/** Een klap: de inslagen uit Sonic Battle (licht, zwaar, en tegen de muur). */
export function hitStar(scene: Phaser.Scene, x: number, y: number, dir: number, size = 1) {
  const big = size >= 1.55, heavy = size >= 1.1;
  V.play(scene, x, y, big ? 'svx_wall' : heavy ? 'svx_heavy' : 'svx_light', { scale: big ? size * 1.05 : heavy ? size * 1.5 : 1.3 + size * 0.5, depth: 20, flip: dir < 0, rate: 1.1 });
}
/** Bliksem van A naar B: stukjes bliksem uit Sonic Battle achter elkaar, elke keer anders. `to` tekent hem opnieuw. */
export function lightning(scene: Phaser.Scene, depth: number) {
  const pool: Phaser.GameObjects.Sprite[] = [];
  return {
    to(pairs: Array<[Pt, Pt]>, wide = 2) {
      let n = 0;
      for (const [a, b] of pairs) {
        const d = Math.hypot(b.x - a.x, b.y - a.y), parts = Math.max(1, Math.round(d / 48)), rot = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, off = (i: number) => i === 0 || i === parts ? 0 : rnd(-7, 7);
        let from = 0;
        for (let i = 0; i < parts; i++) {
          const p = pool[n] ?? (pool[n] = scene.add.sprite(0, 0, 'silverfx').setDepth(depth).setBlendMode(ADD)), side = off(i + 1), m = (from + side) / 2, t = (i + 0.5) / parts;
          p.setVisible(true).setFrame(`svx_seg_${rnd(0, 1)}`).setFlipX(rnd(0, 1) === 1).setFlipY(rnd(0, 1) === 1).setRotation(rot).setPosition(a.x + (b.x - a.x) * t - Math.sin(rot + Math.PI / 2) * m, a.y + (b.y - a.y) * t + Math.cos(rot + Math.PI / 2) * m).setScale(wide, (d / parts / 29) * 1.08);
          from = side;
          n++;
        }
      }
      for (let i = n; i < pool.length; i++) pool[i].setVisible(false);
    },
    destroy() { pool.forEach(p => p.destroy()); pool.length = 0; },
  };
}
/** Psycho-vonken die opstijgen. */
export function flakes(scene: Phaser.Scene, x: number, y: number, n: number, r = 26, depth = 19) {
  for (let i = 0; i < n; i++) {
    const p = V.loop(scene, x + rnd(-r, r), y + rnd(-r, r) * 0.7, 'svx_spark', { scale: rndF(0.5, 1.3), depth, add: true });
    scene.tweens.add({ targets: p, y: p.y - rnd(18, 52), scale: 0.2, alpha: 0, duration: rnd(220, 480), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
}
/** Een effect van een plaatje: het ploft op (van `from` naar `to` keer zo groot) en dooft. */
export function pop(scene: Phaser.Scene, x: number, y: number, frame: string, from: number, to: number, ms: number, depth = 19, stretch = 1) {
  const p = scene.add.sprite(x, y, 'silverfx', frame).setDepth(depth).setBlendMode(ADD).setScale(from);
  scene.tweens.add({ targets: p, scaleX: to / stretch, scaleY: to * stretch, duration: ms * 0.55, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: p, alpha: 0, delay: ms * 0.35, duration: ms * 0.65, onComplete: () => p.destroy() });
  return p;
}
/** De flits van een teleport. */
export function blink(scene: Phaser.Scene, x: number, y: number) {
  pop(scene, x, y, 'svx_burst_0', 1.2, 1.5, 170, 18.5, 2.4);
  flakes(scene, x, y, 3, 18);
}
/** Nabeeld: zijn pose blijft even in de lucht hangen. */
export function echo(c: HeroCtx, ms = 320, alpha = 0.75) {
  const { scene, s } = c, g = scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setAngle(s.angle).setTintFill(TEAL).setAlpha(alpha).setDepth(s.depth - 0.3);
  scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.destroy() });
}
/** Psychische teleport. */
export async function warp(c: HeroCtx, x: number, y: number, right: boolean, ms = 30) {
  const { scene, s } = c;
  blink(scene, s.x, s.y - 36);
  s.setVisible(false);
  audio.sfx('dash', { volume: 0.35, rate: 1.8, throttle: 40 });
  await sleep(scene, ms);
  stopMoving(scene, s);
  s.setPosition(x, y).setFlipX(right).setAngle(0).setVisible(true);
  blink(scene, x, y - 36);
}
/** Een klap van een combo (nog geen schade): knal, vlokken, en het doelwit licht op. */
export function smack(c: HeroCtx, at: Pt, side: number, n = 0, size = 1) {
  const { scene, target } = c;
  if (c.missed) { audio.sfx('whoosh', { volume: 0.4, rate: 1.2 + n * 0.05 }); return; }
  hitStar(scene, at.x, at.y, side, size);
  flakes(scene, at.x, at.y, 4 + Math.round(size * 3), 14);
  audio.sfx('punch', { volume: 0.45, rate: 1.05 + n * 0.06 });
  scene.cameras.main.shake(50 + size * 30, 0.002 + size * 0.002);
  target.setTintFill(WHITE);
  scene.time.delayedCall(45, () => { if (target.active) target.clearTint(); });
}
/** Hij houdt het doelwit vast met zijn krachten: een gloed eromheen en opstijgende vlokken. Geeft een functie om los te laten. */
export function grip(c: HeroCtx) {
  const { scene, target: t } = c;
  if (c.missed) return () => undefined;
  const g = scene.add.sprite(t.x, t.y, t.texture.key, t.frame.name).setTintFill(TEAL).setAlpha(0.6);
  const follow = () => { g.setTexture(t.texture.key, t.frame.name).setOrigin(t.originX, t.originY).setPosition(t.x, t.y + t.displayHeight * 0.05).setFlipX(t.flipX).setAngle(t.angle).setScale(t.scaleX * 1.14, t.scaleY * 1.1).setDepth(t.depth - 0.1).setVisible(t.visible); };
  follow();
  scene.events.on('postupdate', follow);
  const ev = scene.time.addEvent({ delay: 70, loop: true, callback: () => { const m = c.center(t); flakes(scene, m.x, m.y, 2, t.displayWidth * 0.45, t.depth + 0.2); } });
  return () => { scene.events.off('postupdate', follow); ev.remove(); g.destroy(); };
}
/** Een rots die ergens heen schiet, met een streep achter zich aan, en daar breekt. */
export async function hurl(c: HeroCtx, r: Rock, to: Pt, ms: number, size = 0.7) {
  const { scene } = c, p = r.spr, from = { x: p.x, y: p.y };
  r.busy = true;
  const l = scene.add.line(0, 0, 0, 0, 0, 0, TEAL, 0.8).setOrigin(0).setLineWidth(3).setDepth(p.depth - 0.2).setBlendMode(ADD);
  await tween(scene, { targets: p, x: to.x, y: to.y, duration: ms, ease: 'Quad.easeIn', onUpdate: () => l.setTo(p.x + (from.x - p.x) * 0.45, p.y + (from.y - p.y) * 0.45, p.x, p.y) });
  scene.tweens.add({ targets: l, alpha: 0, duration: 120, onComplete: () => l.destroy() });
  if (c.missed) { await tween(scene, { targets: p, x: to.x + c.dir * 160, y: to.y + 20, duration: 160 }); r.destroy(); } else r.shatter(size);
}
/** Rotsblokken die uit de grond omhoog schieten. */
export function erupt(c: HeroCtx, x: number, floor: number, n: number, high: number, tint: number) {
  const { scene } = c;
  K.play(scene, x, floor + 6, 'kfx_dirt', { ground: true, scale: 1.5, depth: 17, tint });
  for (let i = 0; i < n; i++) {
    const r = new Rock(scene, x + rnd(-30, 30), floor + 14, tint, 'dbr_big', rndF(0.9, 1.5), 17);
    r.busy = true;
    scene.tweens.add({ targets: r.spr, x: r.spr.x + rnd(-26, 26), duration: 620, delay: i * 30 });
    scene.tweens.add({ targets: r.spr, y: floor - high - rnd(-14, 24), angle: rnd(-120, 120), duration: 260, delay: i * 30, ease: 'Quad.easeOut', onComplete: () =>
      scene.tweens.add({ targets: r.spr, y: floor + 30, alpha: 0.2, duration: 330, ease: 'Quad.easeIn', onComplete: () => r.destroy() }) });
  }
}
/** Met een salto terug, en landen. */
export async function flipHome(c: HeroCtx, high = 60, ms = 330) {
  const { scene, s, home, dir } = c, from = { x: s.x, y: s.y }, at = { t: 0 };
  s.setFlipX(dir > 0).setAngle(0).play(pose(s, 'slv_flip'));
  await tween(scene, { targets: at, t: 1, duration: ms, ease: 'Sine.easeInOut', onUpdate: () => s.setPosition(from.x + (home.x - from.x) * at.t, from.y + (home.y - from.y) * at.t - Math.sin(at.t * Math.PI) * high) });
  s.setPosition(home.x, home.y).play(pose(s, 'slv_land'));
  c.dust(s.x, s.y, 5);
}
export const tintOf = (c: HeroCtx) => c.debris?.tint ?? WHITE;
/** Duiktrap: met een salto omhoog, en dan schuin naar beneden met zijn voet vooruit en een groen spoor. */
export async function diveKick(c: HeroCtx, to: Pt, ms = 120) {
  const { scene, s, dir } = c, top = { x: to.x - dir * 78, y: Math.max(c.bodyHeight(s) + 8, to.y - 62) }, from = { x: s.x, y: s.y }, at = { t: 0 };
  s.setAngle(0).play(pose(s, 'slv_flip'));
  audio.sfx('jump', { volume: 0.5 });
  await tween(scene, { targets: at, t: 1, duration: 230, ease: 'Quad.easeOut', onUpdate: () => s.setPosition(from.x + (top.x - from.x) * at.t, from.y + (top.y - from.y) * at.t - Math.sin(at.t * Math.PI) * 18) });
  s.play(pose(s, 'slv_rocket')).setFlipX(dir > 0);
  flakes(scene, s.x, s.y - 30, 6, 16);
  audio.sfx('rocketup', { volume: 0.5, rate: 1.4 });
  await sleep(scene, 60);
  const stop = trail(c, 14, TEAL);
  await tween(scene, { targets: s, x: to.x, y: to.y, duration: ms, ease: 'Quad.easeIn' });
  stop();
}
/** De grote inslag: de explosie van Super Shadow (Sonic Battle), met een golf van zijn eigen energie erachter. `r` = ongeveer hoe ver hij reikt. */
export function bigBlast(scene: Phaser.Scene, x: number, ground: number, r: number) {
  const k = r / 46;
  V.play(scene, x, ground + 16, 'svx_bounce', { ground: true, scale: k * 1.25, depth: 17.2, rate: 0.55 });
  V.play(scene, x, ground + 10, 'svx_quake', { ground: true, scale: k * 1.05, depth: 17.3, rate: 0.6 });
  BOOM.play(scene, x, ground + 12, 'ssh_boom', { ground: true, scale: Math.min(4, k), depth: 17.4, rate: 0.75 });
  for (const side of [-1, 1]) V.play(scene, x + side * r * 0.42, ground + 12, 'svx_airburst', { ground: true, scale: k * 0.8, depth: 17.1, flip: side < 0, rate: 0.7 });
}

// ---------------------------------------------------------------- Attack
let lastEnd = -1;
/** Hij trekt een steen uit de grond en slaat hem weg: met zijn krachten, een flip-kick of een bijltrap. */
export async function silverAttack(c: HeroCtx) {
  const { scene, s, dir, home } = c, tc = c.center(c.target);
  lastEnd = (lastEnd + rnd(1, 2)) % 3;
  s.play('slv_gather');
  c.dust(s.x + dir * 34, s.y, 4);
  audio.sfx('rockethit', { volume: 0.25, rate: 1.4 });
  const r = new Rock(scene, s.x + dir * 36, s.y + 8, tintOf(c), 'dbr_rock', 0.8, s.depth + 0.4);
  r.busy = true;
  await tween(scene, { targets: r.spr, y: s.y - (lastEnd === 1 ? 30 : 48), scale: 2.6, duration: 190, ease: 'Back.easeOut' });
  if (lastEnd === 0) { s.play('slv_push'); await sleep(scene, 80); }
  else if (lastEnd === 1) { s.play('slv_flipkick'); s.x += dir * 10; await sleep(scene, 130); }
  else { scene.tweens.add({ targets: s, x: home.x + dir * 14, y: home.y - 34, duration: 110, ease: 'Quad.easeOut' }); s.play('slv_axe'); await sleep(scene, 135); }
  audio.sfx('whoosh', { volume: 0.6, rate: 1.2 });
  ring(scene, r.spr.x, r.spr.y, TEAL, 26, 200);
  await hurl(c, r, c.missed ? { x: tc.x, y: tc.y - 34 } : tc, 130);
  c.strike();
  if (!c.missed) { hitStar(scene, tc.x, tc.y, dir, 1.1); flakes(scene, tc.x, tc.y, 8); }
  await sleep(scene, 140);
  if (s.y < home.y - 4) { s.play('slv_fall'); await tween(scene, { targets: s, x: home.x, y: home.y, duration: 130, ease: 'Quad.easeIn' }); s.play('slv_land'); c.dust(s.x, s.y, 3); await sleep(scene, 110); }
  s.setPosition(home.x, home.y);
}

// ---------------------------------------------------------------- Grab All
/** Duiktrap, rechte, trap, sweep, en een opwaartse trap. In de lucht een wieltrap erachteraan. Dan houdt hij de vijand vast en breekt de grond open. */
export async function grabAll(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main, t0 = { x: target.x, y: target.y }, near = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18)), { tc } = near;
  s.play('slv_prep');
  c.dust(s.x, s.y, 3);
  await sleep(scene, 110);
  await diveKick(c, near);
  smack(c, { x: tc.x - dir * 10, y: tc.y }, dir, 0, 1.2);
  await sleep(scene, 70);
  // 1. combo
  for (const [i, [anim, at, dy]] of ([['slv_punch', 75, -4], ['slv_kick', 85, -10], ['slv_sweep', 110, 16]] as const).entries()) {
    s.play(anim);
    await sleep(scene, at);
    smack(c, { x: tc.x - dir * 8, y: tc.y + dy }, dir, i, 0.9);
    await sleep(scene, 60);
  }
  if (!c.missed) scene.tweens.killTweensOf(target);
  s.play('slv_upkick');
  await sleep(scene, 80);
  smack(c, { x: tc.x, y: tc.y }, dir, 4, 1.3);
  const high = Math.min(46, Math.max(16, t0.y - target.displayHeight - 22));
  if (!c.missed) scene.tweens.add({ targets: target, x: t0.x - dir * 16, y: t0.y - high, angle: dir * 20, duration: 260, ease: 'Quad.easeOut' });
  await tween(scene, { targets: s, x: tc.x - dir * 44, y: near.y - high + 8, duration: 190, ease: 'Quad.easeOut' });
  // 2. wieltrap in de lucht
  s.play('slv_wheel');
  for (let i = 0; i < 3; i++) { echo(c, 180, 0.5); smack(c, { x: tc.x - dir * 22, y: tc.y - high + rnd(-8, 8) }, dir, 5 + i, 0.8); await sleep(scene, 74); }
  // 3. terug, en nu met zijn krachten: vasthouden
  const release = grip(c);
  await flipHome(c, 46, 300);
  s.play('slv_gather').chain('slv_gatherloop');
  audio.sfx('beamcharge', { volume: 0.4, rate: 1.2 });
  flakes(scene, s.x + dir * 26, s.y - 34, 8, 12);
  cam.shake(260, 0.003);
  if (!c.missed) scene.tweens.add({ targets: target, angle: 0, x: t0.x - dir * 14, duration: 40, yoyo: true, repeat: 3 });
  await sleep(scene, 230);
  // 4. de grond breekt open, en hij wordt erin gesmeten
  s.play('slv_push');
  audio.sfx('explosion2', { volume: 0.6 });
  erupt(c, t0.x, c.floor, 7, high + 30, tintOf(c));
  cam.shake(200, 0.006);
  await sleep(scene, 170);
  if (!c.missed) await tween(scene, { targets: target, x: t0.x, y: t0.y, duration: 110, ease: 'Quad.easeIn' });
  c.strike();
  if (!c.missed) {
    hitStar(scene, tc.x, tc.y, dir, 1.6);
    ring(scene, tc.x, c.floor, TEAL, 64, 320);
    K.play(scene, tc.x, c.floor - 14, 'kfx_rubble', { scale: 1.3, depth: 18, tint: tintOf(c) });
    audio.sfx('rockethit', { volume: 0.6 });
    cam.shake(180, 0.009);
  }
  release();
  if (!c.missed) await c.debris?.lift(3, t0.x, c.floor);
  target.setAngle(0);
  c.restoreTarget();
  await sleep(scene, 90);
}

// ---------------------------------------------------------------- Psycho Smash
/** Een bol pure psycho-energie, voor als hij geen puin heeft. */
export class Orb extends Rock {
  constructor(scene: Phaser.Scene, x: number, y: number, depth: number) { super(scene, x, y, TEAL, 'dbr_rock', 1.6, depth); this.spr.setTintFill(0xc0fff4); }
}
/** Zijn puin waaiert uit, en hij flitst van steen naar steen om ze een voor een in de vijand te trappen. Steeds sneller, met een bijltrap toe. */
export async function psychoSmash(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, tc = c.center(target), up = c.bodyHeight(s) * 0.45, depth = s.depth;
  const rocks = c.debris?.take() ?? [], full = rocks.length;
  s.play('slv_jump');
  audio.sfx('jump', { volume: 0.5 });
  await tween(scene, { targets: s, x: home.x + dir * 16, y: home.y - 46, duration: 180, ease: 'Quad.easeOut' });
  s.play('slv_float').setDepth(Math.max(depth, target.depth) + 2);
  const light = darken(c, 0.5, 0x03141c, 180), m = c.center(s);
  const shots: Rock[] = full ? rocks : [new Orb(scene, m.x, m.y, 17), new Orb(scene, m.x, m.y, 17)];
  // 1. een waaier om hem heen
  await Promise.all(shots.map((r, i) => {
    const a = -Math.PI / 2 + (i - (shots.length - 1) / 2) * 0.62;
    r.spr.setDepth(17);
    return tween(scene, { targets: r.spr, x: m.x + Math.cos(a) * 58, y: m.y + Math.sin(a) * 50, scale: 2.5, duration: 230, delay: i * 18, ease: 'Back.easeOut' });
  }));
  audio.sfx('beamcharge', { volume: 0.45, rate: 1.4 });
  flakes(scene, m.x, m.y, 12, 30);
  ring(scene, m.x, m.y, TEAL, 60, 300);
  await sleep(scene, 130);
  // 2. van steen naar steen, en trap
  const poses: Array<[string, number]> = [['slv_kick', 60], ['slv_axe', 88], ['slv_flipkick', 82], ['slv_punch', 46], ['slv_upkick', 62], ['slv_wheel', 44]];
  const lanes = [4, -52, 22, -30, 12, -66], flights: Array<Promise<void>> = [];
  for (const [i, r] of shots.entries()) {
    const [anim, at] = poses[i % poses.length], x = tc.x - dir * (112 - i * 5), y = Math.max(c.bodyHeight(s) + 6, tc.y + up + lanes[i % lanes.length]);
    scene.tweens.add({ targets: r.spr, x: x + dir * 24, y: y - up, duration: 60 });
    await warp(c, x, y, dir > 0, 22);
    s.play({ key: anim, timeScale: 1.5 });
    await sleep(scene, at);
    echo(c, 360);
    ring(scene, r.spr.x, r.spr.y, WHITE, 22, 160);
    audio.sfx('punch', { volume: 0.5, rate: 1 + i * 0.08 });
    flights.push(hurl(c, r, { x: tc.x + rnd(-8, 8), y: tc.y + rnd(-10, 10) }, 92, 0.6 + i * 0.05).then(() => smack(c, { x: tc.x + rnd(-10, 10), y: tc.y + rnd(-10, 10) }, dir, i, 0.9 + i * 0.1)));
    await sleep(scene, Math.max(18, 74 - i * 12));
  }
  await Promise.all(flights);
  // 3. de afmaker van bovenaf
  const top = Math.max(c.bodyHeight(s) + 8, tc.y - 34);
  await warp(c, tc.x - dir * 14, top, dir > 0, 40);
  s.play({ key: 'slv_axe', timeScale: 1.1 });
  const stop = trail(c, 16, TEAL);
  await sleep(scene, 116);
  await tween(scene, { targets: s, y: tc.y + up - 12, duration: 60, ease: 'Quad.easeIn' });
  stop();
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.6 });
  else {
    hitStar(scene, tc.x, tc.y, dir, 1.6 + full * 0.12);
    ring(scene, tc.x, tc.y, TEAL, 50 + full * 12, 340);
    flakes(scene, tc.x, tc.y, 14 + full * 2, 34);
    if (full >= 3) K.play(scene, tc.x, tc.y, 'kfx_boom', { scale: 1.2 + full * 0.16, depth: 18 });
    K.play(scene, tc.x, c.floor, 'kfx_dirt', { ground: true, scale: 1 + full * 0.1, depth: 17, tint: tintOf(c) });
    audio.sfx(full >= 4 ? 'bigexplosion' : 'explosion', { volume: 0.55 });
    cam.shake(160 + full * 30, 0.006 + full * 0.0012);
  }
  await sleep(scene, 150);
  light(220);
  s.setDepth(depth);
  await flipHome(c, 56, 320);
  await sleep(scene, 60);
}

// ---------------------------------------------------------------- Meteor Smash
/** De tweede vijand in een duo: kort, een regen van puin. */
export async function meteorRain(c: HeroCtx) {
  const { scene } = c, tc = c.center(c.target);
  for (let i = 0; i < 7; i++) { const r = new Rock(scene, tc.x - c.dir * 90 + rnd(-30, 30), -20, tintOf(c), 'dbr_big', rndF(1, 1.7), 18); void hurl(c, r, { x: tc.x + rnd(-18, 18), y: tc.y + rnd(-10, 14) }, 190, 1); await sleep(scene, 55); }
  await sleep(scene, 120);
  c.strike();
  K.play(scene, tc.x, tc.y, 'kfx_boom', { scale: 2, depth: 19 });
  audio.sfx('bigexplosion', { volume: 0.6 });
  scene.cameras.main.shake(240, 0.01);
  await sleep(scene, 260);
}

/** Een storm van klappen uit alle hoeken, en dan een meteoor van alles wat los en vast zit. */
export async function meteorSmash(c: HeroCtx) {
  if (c.echo) return meteorRain(c);
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, t0 = { x: target.x, y: target.y }, tint = tintOf(c), up = c.bodyHeight(s) * 0.45, sDepth = s.depth, tDepth = target.depth, hit = !c.missed;
  // (de donkere lucht ligt voor de andere vechters in een duo: alleen Silver, zijn doelwit en het puin staan ervoor)
  const low = 13, CX = W / 2 + dir * 12, MID = 136;
  const own = c.debris?.take() ?? [];
  // (de interface vaagt even weg: dit is zijn grote moment; bij de inslag is hij terug)
  fadeHud(scene, 0, 260);

  // ---------------- 1. greep: de lucht wordt donker, de vijand zweeft naar het midden
  const sky = scene.add.rectangle(-W, -H, W * 3, H * 3, 0x020a18, 1).setOrigin(0).setAlpha(0).setDepth(low - 3);
  const dust = scene.time.addEvent({ delay: 45, loop: true, callback: () => { const p = scene.add.sprite(rnd(0, W), H - 20, 'silver').play('dbr_chip').setScale(rndF(0.7, 1.8)).setTint(tint).setAlpha(0.7).setDepth(low - 2.8); scene.tweens.add({ targets: p, y: rnd(20, 150), angle: rnd(-400, 400), alpha: 0, duration: rnd(700, 1400), ease: 'Sine.easeOut', onComplete: () => p.destroy() }); } });
  scene.tweens.add({ targets: sky, alpha: 0.74, duration: 300 });
  s.play('slv_push').setDepth(20);
  await sleep(scene, 80);
  audio.sfx('explosion2', { volume: 0.5, rate: 0.7 });
  ring(scene, s.x + dir * 24, s.y - 40, TEAL, 120, 420);
  own.forEach((r, i) => { const a = (i / Math.max(1, own.length)) * Math.PI * 2; r.spr.setDepth(17); scene.tweens.add({ targets: r.spr, x: CX + Math.cos(a) * 210, y: 70 + Math.sin(a) * 60, duration: 500, ease: 'Sine.easeInOut' }); });
  target.setDepth(19);
  if (hit) scene.tweens.killTweensOf(target);
  const release = grip(c);
  if (hit) await tween(scene, { targets: target, x: CX, y: MID + target.displayHeight * 0.45, duration: 320, ease: 'Back.easeIn' });
  else await sleep(scene, 320);

  // ---------------- 2. klap na klap, vanuit elke hoek, steeds sneller
  const at = (): Pt => hit ? { x: target.x, y: target.y - target.displayHeight * 0.45 } : { x: CX, y: MID };
  const R = Math.max(40, target.displayWidth * 0.5 + 26);
  // pose, kant, hoogte, tijd tot de klap, en waar de vijand heen vliegt
  const moves: Array<[string, number, number, number, number, number]> = [
    ['slv_punch', -1, 0, 56, 54, -8], ['slv_kick', 1, 6, 70, -70, -20], ['slv_upkick', -1, 18, 66, 14, -34], ['slv_wheel', 1, -8, 44, -52, 20], ['slv_sweep', -1, 22, 78, 74, 12],
    ['slv_divekick', 1, 2, 84, -44, -26], ['slv_handstand', -1, 18, 74, 8, -22], ['slv_flipkick', 1, 4, 84, -30, 18], ['slv_kick', -1, -4, 48, 46, 4], ['slv_punch', 1, 2, 36, -34, 8], ['slv_wheel', -1, 0, 32, 20, -6], ['slv_upkick', 1, 14, 50, 0, -10],
  ];
  for (const [i, [anim, side, dy, ms, kx, ky]] of moves.entries()) {
    const m = at(), x = m.x + side * dir * R, y = Math.max(c.bodyHeight(s) + 4, m.y + up + dy), fast = 1.35 + i * 0.07;
    await warp(c, x, y, side * dir < 0, Math.max(8, 26 - i * 2));
    s.play({ key: anim, timeScale: fast });
    await sleep(scene, ms / fast * 1.15);
    echo(c, 620, 0.6);
    smack(c, { x: m.x + side * dir * 8, y: m.y + rnd(-6, 6) }, -side * dir, i, 1 + i * 0.07);
    if (hit) scene.tweens.add({ targets: target, x: Phaser.Math.Clamp(m.x - Math.sign(side) * dir * Math.abs(kx), 150, W - 120), y: Phaser.Math.Clamp(target.y + ky, target.displayHeight + 12, 196), angle: rnd(-40, 40), duration: 95, ease: 'Quad.easeOut' });
    await sleep(scene, Math.max(26, 88 - i * 7));
  }
  // ---------------- 3. van bovenaf de grond in
  const m = at(), ground = 208;
  await warp(c, m.x - dir * 6, Math.max(c.bodyHeight(s) + 6, m.y - 26), dir > 0, 30);
  s.play('slv_rocket').setAngle(dir * 38);
  await sleep(scene, 90);
  smack(c, m, dir, 8, 2);
  const fall = trail(c, 12, TEAL);
  scene.tweens.add({ targets: s, x: CX + dir * 4, y: 186, duration: 120, ease: 'Quad.easeIn', onComplete: () => fall() });
  audio.sfx('bosshit', { volume: 0.7 });
  if (hit) await tween(scene, { targets: target, x: CX + dir * 18, y: ground, angle: 0, duration: 110, ease: 'Quad.easeIn' });
  const gx = CX + dir * 18;
  K.play(scene, gx, ground - 18, 'kfx_boom', { scale: 1.8, depth: 18 });
  K.play(scene, gx, ground + 6, 'kfx_dirt', { ground: true, scale: 2, depth: 18, tint });
  ring(scene, gx, ground, WHITE, 110, 420);
  audio.sfx('explosion', { volume: 0.6 });
  cam.shake(260, 0.012);

  // ---------------- 4. alles wat los en vast zit: de meteoor
  const sx = CX - dir * 118, sy = 148, MX = gx, MY = 26;
  s.setAngle(0).play('slv_flip').setFlipX(dir > 0);
  const stop = trail(c, 18, TEAL);
  await tween(scene, { targets: s, x: sx, y: sy, duration: 240, ease: 'Quad.easeOut' });
  stop();
  s.setAngle(0).play('slv_focus');
  scene.tweens.add({ targets: s, y: sy - 5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  audio.sfx('beamcharge', { volume: 0.7, rate: 0.6 });
  const ball = scene.add.sprite(MX, MY, 'silver', 'dbr_meteor_0').setScale(0.12).setDepth(17).setTint(tint), halo = scene.add.sprite(MX, MY, 'silver', 'dbr_meteor_0').setTintFill(TEAL).setAlpha(0.5).setDepth(16.9).setScale(0.14);
  const spin = scene.tweens.add({ targets: [ball, halo], angle: 360, duration: 5200, repeat: -1 }), bolts = lightning(scene, 18.5), size = { v: 0.12 };
  const live = scene.time.addEvent({ delay: 60, loop: true, callback: () => {
    const r = 54 * size.v, rays: Array<[Pt, Pt]> = [[{ x: s.x + dir * 4, y: s.y - 62 }, { x: ball.x - dir * r * 0.8, y: ball.y + r * 0.4 }]];
    if (hit) rays.push([{ x: ball.x + rnd(-20, 20), y: ball.y + r * 0.8 }, { x: target.x + rnd(-10, 10), y: target.y - target.displayHeight * 0.5 }]);
    bolts.to(rays);
    cam.shake(60, 0.002 + size.v * 0.0022);
    flakes(scene, rnd(40, W - 40), ground, 2, 20, 18);
  } });
  const grow = (n: number) => { size.v = Math.min(2.25, size.v + n); scene.tweens.add({ targets: ball, scale: size.v, duration: 90, ease: 'Back.easeOut' }); scene.tweens.add({ targets: halo, scale: size.v * 1.07, duration: 90 }); };
  const bits: Array<Promise<void>> = own.map((r, i) => tween(scene, { targets: r.spr, x: MX, y: MY, duration: 260, delay: i * 40, ease: 'Quad.easeIn' }).then(() => { r.destroy(); grow(0.09); }));
  const N = 44;
  for (let i = 0; i < N; i++) {
    const side = i % 3, x = side === 0 ? -24 : side === 1 ? W + 24 : rnd(30, W - 30), y = side === 2 ? H + 20 : rnd(40, 230);
    const r = new Rock(scene, x, y, tint, i % 4 ? 'dbr_big' : 'dbr_rock', i % 4 ? rndF(0.8, 1.7) : 2.4, 18);
    r.busy = true;
    r.spr.setAlpha(0);
    bits.push(tween(scene, { targets: r.spr, x: MX + rnd(-14, 14), y: MY + rnd(-10, 14), alpha: { from: 1, to: 1 }, angle: rnd(-360, 360), duration: rnd(300, 420), delay: 60 + i * 32, ease: 'Cubic.easeIn' }).then(() => {
      r.destroy();
      grow(1.9 / N);
      if (i % 6 === 0) audio.sfx('rockethit', { volume: 0.4, rate: 0.7 + i * 0.012 });
    }));
  }
  await Promise.all(bits);
  // ---------------- 5. stilte ...
  audio.sfx('emeraldget', { volume: 0.5, rate: 1.4 });
  cam.flash(90, 64, 240, 216);
  pop(scene, s.x + dir * 6, s.y - 52, 'svx_burst_0', 0.4, 2, 220);
  void bigText(scene, sx + dir * 8, 196, 'TAKE THIS!', '#40f0d8');
  await sleep(scene, 420);
  // ---------------- 6. en daar komt hij
  scene.tweens.killTweensOf(s);
  s.play('slv_airthrow');
  spin.remove();
  live.remove();
  bolts.destroy();
  audio.sfx('whoosh', { volume: 0.9, rate: 0.5 });
  const dark = scene.add.ellipse(gx, ground + 2, 60, 12, 0x000000, 0.6).setDepth(16);
  scene.tweens.add({ targets: dark, scaleX: 4, scaleY: 2, duration: 340, onComplete: () => dark.destroy() });
  const rain = scene.time.addEvent({ delay: 14, loop: true, callback: () => { const l = scene.add.sprite(gx + rnd(-130, 130), -120, 'silverfx', 'svx_fall_0').setScale(1.5).setDepth(16).setBlendMode(ADD); scene.tweens.add({ targets: l, y: 300, duration: 150, onComplete: () => l.destroy() }); } });
  await tween(scene, { targets: [ball, halo], y: ground - 78, duration: 340, ease: 'Cubic.easeIn' });
  rain.remove();
  // ---------------- 7. inslag
  fadeHud(scene, 1, 200);
  c.strike();
  ball.destroy();
  halo.destroy();
  cam.flash(260, 255, 255, 255);
  cam.shake(900, 0.02);
  audio.sfx('bigexplosion', { volume: 0.9 });
  audio.sfx('bosshit', { volume: 0.8 });
  bigBlast(scene, gx, ground + 8, 170);
  for (const [k, r] of [[TEAL, 300], [WHITE, 220], [SUN, 140]] as const) ring(scene, gx, ground - 20, k, r, 700);
  for (let i = 0; i < 30; i++) {
    const a = rndF(-Math.PI, 0), d = rndF(120, 300), p = scene.add.sprite(gx + rnd(-40, 40), ground - rnd(10, 90), 'silver').play({ key: i % 3 ? 'dbr_big' : 'dbr_rock', startFrame: rnd(0, 5) }).setScale(i % 3 ? rndF(0.8, 2) : 2.4).setTint(tint).setDepth(21);
    scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * d, angle: rnd(-500, 500), duration: 900 });
    scene.tweens.add({ targets: p, y: p.y + Math.sin(a) * d * 0.8, duration: 380, ease: 'Quad.easeOut', onComplete: () => scene.tweens.add({ targets: p, y: H + 40, duration: 480, ease: 'Quad.easeIn', onComplete: () => p.destroy() }) });
  }
  for (let i = 0; i < 12; i++) scene.time.delayedCall(i * 55, () => { const x = gx + rnd(-110, 110), y = ground - rnd(0, 90); K.play(scene, x, y, 'kfx_boom', { scale: rndF(1.2, 2.4), depth: 20 }); if (i % 2) K.play(scene, x, y, 'kfx_rubble', { scale: rndF(1, 1.8), depth: 21, tint }); if (i % 3 === 0) audio.sfx('explosion', { volume: 0.5, rate: rndF(0.7, 1.1) }); });
  await sleep(scene, 760);
  // ---------------- 8. het stof trekt op
  release();
  dust.remove();
  scene.tweens.add({ targets: sky, alpha: 0, duration: 420, onComplete: () => sky.destroy() });
  if (hit) void tween(scene, { targets: target, x: t0.x, y: t0.y, angle: 0, duration: 320, ease: 'Sine.easeInOut' });
  await warp(c, home.x, home.y, dir > 0, 60);
  s.play('slv_pose');
  if (hit) await c.debris?.lift(3, s.x, s.y); else await sleep(scene, 300);
  await sleep(scene, 160);
  s.setDepth(sDepth);
  target.setDepth(tDepth).setAngle(0);
  c.restoreTarget();
}
