// ---------------------------------------------------------------------------
// De Move Upgrades van Silver (docs/design/silver.md): Teleport Dash, Psychic Knife, Psychoshock, Scrap Magnet, Storm Front, Hold Smash,
// It's No Use!, Debris Storm en Grand Meteor. ESP Silver staat in silverEsp.ts, zijn gewone moves in silverMoves.ts.
// Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { DebrisOrbit, Rock, TEAL } from './debris';
import { closeIn, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, kit, trail } from './moveFx';
import { bigBlast, diveKick, echo, erupt, fadeHud, flakes, flipHome, grip, hitStar, hurl, K, lightning, meteorRain, Orb, pop, pose, ring, smack, tintOf, V, warp, type Pt } from './silverMoves';
import { bigText } from './ultimates';

const W = 480, H = 270, ADD = Phaser.BlendModes.ADD;
const SUN = 0xfff8a0, WHITE = 0xffffff, PALE = 0x9afff0;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
type Sprite = Phaser.GameObjects.Sprite;
const FIRE = kit('badnikfx');

// ---------------------------------------------------------------- bouwstenen
/** Een snee van licht (Sonic Battle). `angle` = de kant waar hij heen bolt. */
export function slash(scene: Phaser.Scene, x: number, y: number, angle: number, r = 40, depth = 20) {
  const rot = Phaser.Math.DegToRad(angle), k = r / 15;
  V.play(scene, x, y, 'svx_crescent', { scale: k, depth, flip: true, rot, rate: 0.8 });
  V.play(scene, x + Math.cos(rot) * 8, y + Math.sin(rot) * 8, 'svx_slash', { scale: k * 0.9, depth: depth + 0.1, flip: true, rot, rate: 0.9 });
}
/** Het doelwit zit in een bol vol bliksem (Sonic Advance 2). Geeft een functie om te stoppen. */
export function shockBall(scene: Phaser.Scene, at: () => Pt, r: number, depth: number) {
  const k = r / 22, b = V.loop(scene, at().x, at().y, 'svx_sphere', { scale: k * 0.3, depth, rate: 1.3 }), net = V.loop(scene, at().x, at().y, 'svx_net', { scale: k * 0.3, depth: depth + 0.1, add: true });
  scene.tweens.add({ targets: b, scale: k, duration: 130, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: net, scale: k * 0.95, duration: 170, ease: 'Back.easeOut' });
  const ev = scene.time.addEvent({ delay: 45, loop: true, callback: () => { const m = at(); b.setPosition(m.x, m.y); net.setPosition(m.x, m.y).setFlipX(rnd(0, 1) === 1); flakes(scene, m.x, m.y, 1, r * 0.8, depth + 0.2); } });
  return () => { ev.remove(); net.destroy(); V.play(scene, b.x, b.y, 'svx_ballout', { scale: r / 10, depth, add: true }); b.destroy(); };
}
/** Een windring om een punt heen (Sonic Battle). */
export function gust(scene: Phaser.Scene, x: number, ground: number, depth: number) {
  const up = rnd(6, 74), p = V.play(scene, x, ground - up, 'svx_windring', { scale: 1 + up / 60, depth: depth + (rnd(0, 1) ? 0.6 : -0.6), alpha: 0.9, flip: rnd(0, 1) === 1, rate: rndF(0.9, 1.4) });
  scene.tweens.add({ targets: p, y: p.y - 10, alpha: 0.2, duration: 300 });
}
/** De energie van een vijand vliegt naar Silver (Psychokinesis): een bolletje in de kleur van zijn type. */
export async function absorbFx(scene: Phaser.Scene, from: Pt, to: Pt, type: string) {
  const tint = { speed: 0x8ab8ff, power: 0xff9a8a, fly: 0xffe88a }[type] ?? WHITE, w = { t: 0 }, p = scene.add.sprite(from.x, from.y, 'silverfx').play('svx_orb').setTint(tint).setDepth(19).setBlendMode(ADD).setScale(0.6);
  audio.sfx('statup', { volume: 0.25, rate: 1.5 });
  scene.tweens.add({ targets: p, scale: 1.3, duration: 120, ease: 'Back.easeOut' });
  await tween(scene, { targets: w, t: 1, duration: 240, ease: 'Quad.easeIn', onUpdate: () => p.setPosition(from.x + (to.x - from.x) * w.t, from.y + (to.y - from.y) * w.t - Math.sin(w.t * Math.PI) * 34) });
  p.destroy();
  pop(scene, to.x, to.y, 'svx_burst_0', 0.6, 1.8, 180).setTint(tint);
}

// ---------------------------------------------------------------- Teleport Dash
/** Weg, en er al: drie klappen van drie kanten voor de vijand iets doorheeft. */
export async function teleportDash(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, near = closeIn(c, Math.max(32, target.displayWidth * 0.45 + 18)), { tc } = near, gap = Math.abs(tc.x - near.x);
  s.play(pose(s, 'slv_prep'));
  await sleep(scene, 50);
  echo(c, 260);
  const steps: Array<[string, number, number, number]> = [['slv_punch', -1, 0, 44], ['slv_kick', 1, 4, 52], ['slv_axe', -1, -24, 92]];
  for (const [i, [anim, side, dy, at]] of steps.entries()) {
    await warp(c, tc.x + side * dir * (i === 2 ? gap * 0.5 : gap), Math.max(c.bodyHeight(s) + 6, near.y + dy), side * dir < 0, 18);
    s.play({ key: anim, timeScale: 1.5 });
    await sleep(scene, at);
    echo(c, 240, 0.5);
    if (i < 2) { smack(c, { x: tc.x + side * dir * 8, y: tc.y + rnd(-5, 5) }, -side * dir, i, 0.8); await sleep(scene, 34); }
  }
  c.strike();
  if (!c.missed) { hitStar(scene, tc.x, tc.y, dir, 1.2); flakes(scene, tc.x, tc.y, 10); ring(scene, tc.x, tc.y, TEAL, 40, 240); } else audio.sfx('whoosh', { volume: 0.5 });
  await sleep(scene, 110);
  await warp(c, home.x, home.y, dir > 0, 30);
  s.play('slv_land');
  await sleep(scene, 80);
}

// ---------------------------------------------------------------- Psychic Knife
/** Twee sneden: eerst recht eroverheen, dan van achteren. Wordt per klap aangeroepen (c.combo). */
export async function psychicKnife(c: HeroCtx) {
  const { scene, s, dir, target } = c, near = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 18)), { tc } = near;
  if (c.combo !== 'last') {
    s.play('slv_prep');
    pop(scene, s.x + dir * 22, s.y - 36, 'svx_burst_0', 0.4, 1.6, 160);
    await sleep(scene, 60);
    s.play('slv_dashair');
    audio.sfx('dash', { volume: 0.5, rate: 1.5 });
    const stop = trail(c, 16, TEAL);
    await tween(scene, { targets: s, x: near.x, y: near.y, duration: 120, ease: 'Quad.easeIn' });
    stop();
    s.play({ key: 'slv_palm', timeScale: 1.4 });
    await sleep(scene, 45);
    slash(scene, tc.x - dir * 12, tc.y, dir > 0 ? -52 : 232, 44);
  } else {
    await warp(c, tc.x + dir * Math.abs(tc.x - near.x), near.y, dir < 0, 20);
    s.play({ key: 'slv_airpalm', timeScale: 1.3 });
    await sleep(scene, 55);
    slash(scene, tc.x + dir * 12, tc.y, dir > 0 ? 152 : 28, 52);
  }
  audio.sfx('whoosh', { volume: 0.7, rate: c.combo === 'last' ? 1.5 : 1.25 });
  echo(c, 260, 0.6);
  await sleep(scene, 30);
  c.strike();
  if (!c.missed) { hitStar(scene, tc.x, tc.y, dir, 1); flakes(scene, tc.x, tc.y, 8); }
  await sleep(scene, c.combo === 'last' ? 120 : 60);
  if (c.combo !== 'first' || c.missed) await flipHome(c, 48, 290);
}

// ---------------------------------------------------------------- Psychoshock
/** Een combo die eindigt met zijn vlakke hand: de vijand staat onder psychische stroom. */
export async function psychoshock(c: HeroCtx) {
  const { scene, s, dir, target } = c, near = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18)), { tc } = near, cam = scene.cameras.main;
  s.play('slv_prep');
  await sleep(scene, 80);
  await diveKick(c, near, 110);
  smack(c, { x: tc.x - dir * 10, y: tc.y }, dir, 0, 1.1);
  await sleep(scene, 60);
  for (const [i, [anim, at, dy]] of ([['slv_kick', 80, -8], ['slv_sweep', 105, 14], ['slv_punch', 70, -4]] as const).entries()) {
    s.play(anim);
    await sleep(scene, at);
    smack(c, { x: tc.x - dir * 8, y: tc.y + dy }, dir, i + 1, 0.9);
    await sleep(scene, 50);
  }
  // de schok
  s.play('slv_palm');
  await sleep(scene, 90);
  audio.sfx('beamcharge', { volume: 0.6, rate: 1.7 });
  const light = darken(c, 0.45, 0x03141c, 120), stop = c.missed ? () => undefined : shockBall(scene, () => c.center(target), Math.max(34, target.displayWidth * 0.62), target.depth + 1), bolts = lightning(scene, s.depth + 1);
  const zap = scene.time.addEvent({ delay: 50, loop: true, callback: () => {
    bolts.to([[{ x: s.x + dir * 20, y: s.y - 32 }, c.missed ? { x: tc.x + rnd(10, 40) * dir, y: tc.y + rnd(-30, 30) } : c.center(target)]]);
    if (!c.missed) { if (target.isTinted) target.clearTint(); else target.setTintFill(PALE); }
    cam.shake(50, 0.004);
  } });
  await sleep(scene, 420);
  zap.remove();
  bolts.destroy();
  target.clearTint();
  stop();
  c.strike();
  if (!c.missed) { hitStar(scene, tc.x, tc.y, dir, 1.6); ring(scene, tc.x, tc.y, TEAL, 80, 340); flakes(scene, tc.x, tc.y, 16, 34); V.play(scene, tc.x, tc.y, 'svx_ko', { scale: 2.2, depth: 20, add: true }); audio.sfx('explosion', { volume: 0.5 }); cam.shake(200, 0.008); }
  light(200);
  await sleep(scene, 130);
  await flipHome(c, 54, 320);
}

// ---------------------------------------------------------------- Scrap Magnet
/** Hij trekt de vijand naar zich toe, met schroot en al, en trapt hem weer terug. */
export async function scrapMagnet(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, t0 = { x: target.x, y: target.y }, hit = !c.missed, tint = tintOf(c);
  s.play('slv_gather').chain('slv_gatherloop');
  audio.sfx('beamcharge', { volume: 0.5, rate: 0.9 });
  const hand = () => ({ x: s.x + dir * 26, y: s.y - 36 }), scraps: Sprite[] = [], release = grip(c);
  // 1. golven naar zijn hand, en stukken pantser die eraf springen
  for (let i = 0; i < 7; i++) {
    const m = c.center(target), h = hand(), wave = scene.add.sprite(m.x, m.y, 'silverfx', `svx_ring_${5 + (i % 2)}`).setScale(1.4).setDepth(18).setBlendMode(ADD);
    scene.tweens.add({ targets: wave, x: h.x, y: h.y, scale: 0.2, angle: 160, duration: 260, ease: 'Quad.easeIn', onComplete: () => wave.destroy() });
    if (hit) {
      const p = scene.add.sprite(m.x + rnd(-14, 14), m.y + rnd(-14, 14), 'silver').play('dbr_chip').setScale(rndF(1.6, 2.4)).setTint(i % 2 ? 0xc8d0e0 : tint).setDepth(18.5);
      scraps.push(p);
      scene.tweens.add({ targets: p, x: h.x + rnd(-10, 10), y: h.y - 14 + rnd(-12, 12), duration: 260 + i * 14, ease: 'Cubic.easeIn' });
      audio.sfx('rockethit', { volume: 0.3, rate: 1.4 + i * 0.08, throttle: 20 });
    }
    cam.shake(50, 0.003);
    await sleep(scene, 46);
  }
  // 2. en dan hijzelf
  const at = { x: home.x + dir * 66, y: home.y - 6 };
  audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
  if (hit) { scene.tweens.killTweensOf(target); const ghost = scene.time.addEvent({ delay: 20, loop: true, callback: () => c.ghost(target, TEAL) }); await tween(scene, { targets: target, x: at.x, y: at.y, angle: -dir * 24, duration: 210, ease: 'Quad.easeIn' }); ghost.remove(); } else await sleep(scene, 210);
  scraps.forEach(p => p.destroy());
  // 3. omhoog getrapt, erachteraan, en terug waar hij vandaan kwam
  s.play('slv_upkick');
  await sleep(scene, 76);
  const m1 = c.center(target);
  smack(c, hit ? m1 : { x: at.x, y: at.y - 30 }, dir, 1, 1.3);
  if (hit) scene.tweens.add({ targets: target, x: at.x + dir * 20, y: Math.max(target.displayHeight + 10, at.y - 84), angle: dir * 60, duration: 190, ease: 'Quad.easeOut' });
  await sleep(scene, 110);
  await warp(c, at.x - dir * 4, Math.max(c.bodyHeight(s) + 8, at.y - 74), dir > 0, 24);
  s.play('slv_flipkick');
  await sleep(scene, 92);
  const m2 = c.center(target);
  echo(c, 360);
  smack(c, hit ? m2 : { x: s.x + dir * 30, y: s.y - 30 }, dir, 3, 1.5);
  release();
  if (hit) { const ghost = scene.time.addEvent({ delay: 14, loop: true, callback: () => c.ghost(target, TEAL) }); await tween(scene, { targets: target, x: t0.x, y: t0.y, angle: 0, duration: 130, ease: 'Quad.easeIn' }); ghost.remove(); }
  c.strike();
  const tc = c.center(target);
  if (hit) {
    hitStar(scene, tc.x, tc.y, dir, 1.6);
    ring(scene, tc.x, c.floor, TEAL, 60, 320);
    K.play(scene, tc.x, c.floor + 4, 'kfx_dirt', { ground: true, scale: 1.4, depth: 17, tint });
    K.play(scene, tc.x, c.floor - 14, 'kfx_rubble', { scale: 1.1, depth: 18, tint: 0xc8d0e0 });
    audio.sfx('monitorbreak', { volume: 0.5 });
    cam.shake(200, 0.009);
    void c.debris?.lift(2, t0.x, c.floor);
  }
  await sleep(scene, 120);
  await flipHome(c, 26, 240);
  target.setAngle(0);
  c.restoreTarget();
}

// ---------------------------------------------------------------- Storm Front
/** Alles om hem heen komt los: een wervelwind van puin, en die rolt over de vijand heen. */
export async function stormFront(c: HeroCtx) {
  const { scene, s, debris, dir, target, home } = c, cam = scene.cameras.main, ground = home.y, tint = tintOf(c), hit = !c.missed, tc = c.center(target);
  s.play('slv_gather');
  c.dust(s.x, ground, 5);
  audio.sfx('beamcharge', { volume: 0.5, rate: 0.8 });
  await sleep(scene, 130);
  s.play('slv_curl');
  const grit = (x: number, y: number, r: number) => { const a = rndF(0, 6.28), p = scene.add.rectangle(x + Math.cos(a) * r, y - rnd(0, 80), rnd(2, 5), 2, [TEAL, SUN, WHITE, 0xb89868][rnd(0, 3)]).setDepth(s.depth + 1); scene.tweens.add({ targets: p, x: x - Math.cos(a) * r, y: p.y - rnd(20, 46), alpha: 0, duration: 330, ease: 'Sine.easeInOut', onComplete: () => p.destroy() }); };
  const own = V.loop(scene, s.x, ground + 8, 'svx_tornado', { ground: true, scale: 0.6, depth: s.depth + 0.7, alpha: 0.75 }), wind = scene.time.addEvent({ delay: 40, loop: true, callback: () => grit(s.x, ground, rnd(34, 78)) });
  scene.tweens.add({ targets: own, scale: 2.3, duration: 340, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: s, y: ground - 26, duration: 300, ease: 'Quad.easeOut' });
  audio.sfx('whoosh', { volume: 0.6, rate: 0.6 });
  await sleep(scene, 190);
  erupt(c, s.x - 58, ground, 4, 46, tint);
  erupt(c, s.x + 58, ground, 4, 46, tint);
  audio.sfx('explosion2', { volume: 0.6 });
  cam.shake(340, 0.007);
  // de kracht eruit: alles zweeft
  await sleep(scene, 110);
  s.play('slv_pose');
  ring(scene, s.x, s.y - 36, TEAL, 130, 480);
  flakes(scene, s.x, s.y - 34, 18, 50);
  if (debris) { debris.speed = 7; await debris.lift(6, s.x, ground); } else await sleep(scene, 340);
  // en de storm rolt door, over de vijand heen
  s.play('slv_push');
  audio.sfx('whoosh', { volume: 0.9, rate: 0.5 });
  const eye = V.loop(scene, s.x + dir * 30, ground + 8, 'svx_tornado', { ground: true, scale: 1.6, depth: 17, rate: 1.3 }), roll = scene.time.addEvent({ delay: 22, loop: true, callback: () => { grit(eye.x, eye.y, rnd(20, 60)); if (rnd(0, 1)) { const r = scene.add.sprite(eye.x + rnd(-40, 40), eye.y - rnd(0, 90), 'silver').play('dbr_chip').setScale(rndF(1.4, 2.6)).setTint(tint).setDepth(17.5); scene.tweens.add({ targets: r, x: r.x + rnd(-50, 50), y: r.y - rnd(20, 60), angle: 400, alpha: 0, duration: 340, onComplete: () => r.destroy() }); } } });
  scene.tweens.add({ targets: own, alpha: 0, duration: 320, onComplete: () => own.destroy() });
  await tween(scene, { targets: eye, x: tc.x, y: c.floor + 14, scale: 3, duration: 280, ease: 'Quad.easeIn' });
  const release = grip(c);
  if (hit) { scene.tweens.killTweensOf(target); void tween(scene, { targets: target, y: target.y - 22, angle: 360 * dir, duration: 250, ease: 'Sine.easeInOut' }).then(() => target.setAngle(0)); }
  for (let i = 0; i < 4; i++) { smack(c, { x: tc.x + rnd(-16, 16), y: tc.y + rnd(-14, 14) }, i % 2 ? dir : -dir, i, 0.9); await sleep(scene, 62); }
  c.strike();
  if (hit) { hitStar(scene, tc.x, tc.y, dir, 1.6); ring(scene, tc.x, tc.y, TEAL, 80, 340); K.play(scene, tc.x, c.floor, 'kfx_rubble', { scale: 1.3, depth: 18, tint }); audio.sfx('explosion', { volume: 0.5 }); cam.shake(220, 0.009); }
  roll.remove();
  V.play(scene, eye.x, eye.y, 'svx_tornadoout', { ground: true, scale: 3, depth: 17 });
  eye.destroy();
  release();
  await sleep(scene, 120);
  wind.remove();
  s.play('slv_fall');
  await tween(scene, { targets: s, y: ground, duration: 150, ease: 'Quad.easeIn' });
  s.play('slv_land');
  c.dust(s.x, ground, 5);
  target.setAngle(0);
  c.restoreTarget();
  await sleep(scene, 130);
}

// ---------------------------------------------------------------- Hold Smash
/** Hij perst drie brokstukken samen tot een kogel, en trapt zichzelf er als spin-bal achteraan. */
export async function holdSmash(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, tc = c.center(target), up = c.bodyHeight(s) * 0.45, depth = s.depth;
  const all = c.debris?.take() ?? [], mine = all.slice(0, 3), n = mine.length, tint = tintOf(c);
  c.debris?.adopt(all.slice(3));
  s.play('slv_jump').setDepth(Math.max(depth, target.depth) + 2);
  audio.sfx('jump', { volume: 0.5 });
  const spot = { x: home.x + dir * 26, y: home.y - 52 };
  await tween(scene, { targets: s, ...spot, duration: 170, ease: 'Quad.easeOut' });
  s.play('slv_airthrow');
  const light = darken(c, 0.45, 0x03141c, 160), hold = { x: spot.x + dir * 34, y: spot.y - 40 }, shots: Rock[] = n ? mine : [new Orb(scene, hold.x, hold.y, 18)];
  // 1. samenpersen: steeds dichter om elkaar heen
  shots.forEach(r => { r.busy = true; r.spr.setDepth(18); });
  const sq = { r: 46, a: 0 };
  audio.sfx('beamcharge', { volume: 0.6, rate: 1.5 });
  await tween(scene, { targets: sq, r: 3, a: 9.4, duration: 420, ease: 'Cubic.easeIn', onUpdate: () => shots.forEach((r, i) => { const a = sq.a + (i / shots.length) * 6.28; r.spr.setPosition(hold.x + Math.cos(a) * sq.r, hold.y + Math.sin(a) * sq.r * 0.8); if (Math.random() < 0.4) flakes(scene, r.spr.x, r.spr.y, 1, 6); }) });
  shots.forEach(r => r.destroy());
  const ball = n ? new Rock(scene, hold.x, hold.y, tint, 'dbr_big', 0.4, 18) : new Orb(scene, hold.x, hold.y, 18);
  ball.busy = true;
  pop(scene, hold.x, hold.y, 'svx_burst_0', 0.6, 2.6, 220);
  ring(scene, hold.x, hold.y, WHITE, 46, 220);
  cam.shake(120, 0.005);
  await tween(scene, { targets: ball.spr, scale: n ? 1.3 + n * 0.45 : 2.4, duration: 130, ease: 'Back.easeOut' });
  // 2. trap, en er zelf als bal achteraan
  await warp(c, hold.x - dir * 30, hold.y + up, dir > 0, 20);
  s.play({ key: 'slv_flipkick', timeScale: 1.3 });
  await sleep(scene, 84);
  echo(c, 380);
  audio.sfx('punch', { volume: 0.7, rate: 0.9 });
  ring(scene, hold.x, hold.y, TEAL, 40, 200);
  const aim = { x: tc.x - dir * 8, y: c.missed ? tc.y - 40 : tc.y }, fly = tween(scene, { targets: ball.spr, ...aim, duration: 140, ease: 'Quad.easeIn' });
  await sleep(scene, 60);
  s.play('slv_spindash');
  audio.sfx('spinrelease', { volume: 0.6 });
  const stop = trail(c, 12, TEAL);
  await Promise.all([fly, tween(scene, { targets: s, x: aim.x - dir * 34, y: aim.y + up, duration: 130, ease: 'Quad.easeIn' })]);
  // 3. boren: de kogel zit klem tussen hem en de vijand
  for (let i = 0; i < 5; i++) {
    smack(c, { x: tc.x - dir * 4 + rnd(-6, 6), y: tc.y + rnd(-10, 10) }, dir, i, 0.8 + i * 0.12);
    if (!c.missed) { target.x += dir * 4; s.x += dir * 4; ball.spr.x += dir * 4; }
    for (let k = 0; k < 3; k++) { const p = V.loop(scene, ball.spr.x, ball.spr.y, 'svx_spark', { scale: rndF(0.6, 1.3), depth: 19, add: true }); scene.tweens.add({ targets: p, x: p.x - dir * rnd(30, 70), y: p.y + rnd(-40, 30), alpha: 0, duration: 220, onComplete: () => p.destroy() }); }
    await sleep(scene, 58);
  }
  stop();
  ball.shatter(0.8 + n * 0.25);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.6 });
  else {
    hitStar(scene, tc.x, tc.y, dir, 1.8);
    ring(scene, tc.x, tc.y, TEAL, 60 + n * 14, 340);
    if (n) K.play(scene, tc.x, tc.y, 'kfx_boom', { scale: 1.2 + n * 0.25, depth: 18 });
    K.play(scene, tc.x, c.floor, 'kfx_dirt', { ground: true, scale: 1.2, depth: 17, tint });
    audio.sfx(n >= 2 ? 'bigexplosion' : 'explosion', { volume: 0.55 });
    cam.shake(240, 0.011);
  }
  await sleep(scene, 120);
  light(220);
  s.setDepth(depth);
  await flipHome(c, 60, 320);
  c.restoreTarget();
}

// ---------------------------------------------------------------- It's No Use!
/** Hij wacht, met zijn hand vooruit. Wat er ook komt. */
export async function noUseStance(c: { scene: Phaser.Scene; s: Sprite; dir: number; dust: (x: number, y: number, n: number) => void }) {
  const { scene, s, dir } = c;
  s.play('slv_turn');
  await sleep(scene, 90);
  s.play('silver_guard');
  c.dust(s.x, s.y, 4);
  audio.sfx('shield', { volume: 0.6, rate: 1.2 });
  const h = { x: s.x + dir * 30, y: s.y - 34 };
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 80, () => { const r = pop(scene, h.x, h.y, 'svx_rune_0', 0.4, 1.5 + i * 0.55, 620 - i * 60, s.depth + 1); scene.tweens.add({ targets: r, angle: i % 2 ? -120 : 120, duration: 620 }); });
  flakes(scene, h.x, h.y, 10, 22);
  await sleep(scene, 380);
}
/** Gevangen: hij slingert de vijand rond aan zijn gedachten, en smijt hem terug. */
export async function noUseThrow(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, t0 = { x: target.x, y: target.y }, tc0 = c.center(target), all = c.debris?.take() ?? [], two = all.slice(0, 2), tint = tintOf(c), hit = !c.missed;
  c.debris?.adopt(all.slice(2));
  s.play('slv_push');
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.4 });
  audio.voice('silvernouse');
  void bigText(scene, Phaser.Math.Clamp(home.x + dir * 40, 110, W - 110), 92, "IT'S NO USE!", '#40f0d8');
  const release = grip(c), light = darken(c, 0.45, 0x03141c, 140);
  ring(scene, tc0.x, tc0.y, TEAL, 46, 240);
  await sleep(scene, 160);
  // 1. anderhalve ronde door de lucht, met zijn hoofd als middelpunt
  const mid = { x: (home.x + t0.x) / 2, y: 112 }, from = Math.atan2((t0.y - mid.y) / 0.62, t0.x - mid.x), R = Math.hypot(t0.x - mid.x, (t0.y - mid.y) / 0.62), w = { t: 0 };
  if (hit) scene.tweens.killTweensOf(target);
  s.play('slv_focus');
  audio.sfx('whoosh', { volume: 0.8, rate: 0.7 });
  let last = 0;
  if (hit) await tween(scene, { targets: w, t: 1, duration: 620, ease: 'Sine.easeIn', onUpdate: () => {
    const a = from - dir * w.t * Math.PI * 2, r = R * (1 - Math.sin(w.t * Math.PI) * 0.35);
    target.setPosition(mid.x + Math.cos(a) * r, Math.max(target.displayHeight + 8, mid.y + Math.sin(a) * r * 0.62)).setAngle(dir * w.t * 540);
    if (scene.time.now - last > 34) { last = scene.time.now; c.ghost(target, TEAL); }
  } }); else await sleep(scene, 400);
  // 2. de grond in, en het puin erachteraan
  s.play('slv_axe');
  if (hit) { target.setPosition(t0.x, Math.max(target.displayHeight + 8, t0.y - 70)); await tween(scene, { targets: target, y: t0.y, angle: 0, duration: 90, ease: 'Quad.easeIn' }); smack(c, c.center(target), dir, 2, 1.8); }
  const tc = c.center(target);
  await Promise.all(two.map(async (r, i) => { r.spr.setDepth(18); await sleep(scene, i * 70); await hurl(c, r, { x: tc.x + (i ? 8 : -8), y: tc.y }, 120, 0.8); }));
  c.strike();
  if (hit) {
    hitStar(scene, tc.x, tc.y, dir, 1.7);
    ring(scene, tc.x, c.floor, TEAL, 84, 360);
    K.play(scene, tc.x, c.floor + 4, 'kfx_dirt', { ground: true, scale: 1.6, depth: 17, tint });
    if (two.length) K.play(scene, tc.x, tc.y, 'kfx_boom', { scale: 1.2 + two.length * 0.3, depth: 18 });
    audio.sfx('explosion', { volume: 0.6 });
    cam.shake(240, 0.011);
  }
  release();
  light(220);
  await sleep(scene, 220);
  s.setPosition(home.x, home.y);
  c.restoreTarget();
}

// ---------------------------------------------------------------- Debris Storm
/** Zijn puin slaat een voor een in, en blijft daarna om de vijand heen draaien (zie stormTick in de battle). */
export async function debrisStorm(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main, tint = tintOf(c), rocks = c.debris?.take() ?? [], hit = !c.missed;
  while (rocks.length < 2) { const r = new Rock(scene, s.x + rnd(-40, 40), s.y + 4, tint, 'dbr_rock', 0.6, 17); r.busy = true; rocks.push(r); scene.tweens.add({ targets: r.spr, y: s.y - rnd(30, 60), scale: 2, duration: 200 }); }
  s.play('slv_jump');
  scene.tweens.add({ targets: s, y: c.home.y - 30, duration: 240, ease: 'Quad.easeOut' });
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.2 });
  flakes(scene, s.x + dir * 24, s.y - 34, 10, 14);
  // 1. steeds sneller om hem heen
  const w0 = { a: 0, r: 42 };
  await tween(scene, { targets: w0, a: 8, r: 58, duration: 340, ease: 'Quad.easeIn', onUpdate: () => rocks.forEach((r, i) => { const a = w0.a + (i / rocks.length) * 6.28; r.spr.setDepth(17).setPosition(s.x + Math.cos(a) * w0.r, s.y - 34 + Math.sin(a) * w0.r * 0.45); }) });
  s.play('slv_airthrow');
  ring(scene, s.x + dir * 26, s.y - 38, TEAL, 70, 260);
  audio.sfx('whoosh', { volume: 0.8, rate: 0.9 });
  // 2. een voor een dwars door de vijand heen, en met een boog weer terug
  const m = c.center(target), aim = hit ? m : { x: m.x, y: m.y - 44 };
  await Promise.all(rocks.map(async (r, i) => {
    await sleep(scene, i * 60);
    const a0 = { x: r.spr.x, y: r.spr.y }, w = { t: 0 }, bow = (i % 2 ? -1 : 1) * rnd(16, 44);
    await tween(scene, { targets: w, t: 1, duration: 170, ease: 'Quad.easeIn', onUpdate: () => r.spr.setPosition(a0.x + (aim.x - a0.x) * w.t, a0.y + (aim.y - a0.y) * w.t - Math.sin(w.t * Math.PI) * bow) });
    smack(c, { x: aim.x + rnd(-10, 10), y: aim.y + rnd(-10, 10) }, dir, i, 0.8 + i * 0.08);
    const end = (i / rocks.length) * 6.28;
    await tween(scene, { targets: r.spr, x: m.x + dir * 70, y: m.y - 30 + i * 12, duration: 110, ease: 'Quad.easeOut' });
    await tween(scene, { targets: r.spr, x: m.x + Math.cos(end) * 50, y: m.y + Math.sin(end) * 18, duration: 170, ease: 'Sine.easeInOut' });
  }));
  // 3. alles tegelijk naar binnen, en dan blijft het draaien
  if (hit) await Promise.all(rocks.map(r => tween(scene, { targets: r.spr, x: m.x, y: m.y, duration: 90, ease: 'Cubic.easeIn' })));
  c.strike();
  if (hit) {
    hitStar(scene, m.x, m.y, dir, 1.6);
    ring(scene, m.x, m.y, TEAL, 80, 340);
    K.play(scene, m.x, m.y, 'kfx_rubble', { scale: 1.1, depth: 18, tint });
    audio.sfx('explosion', { volume: 0.5 });
    cam.shake(220, 0.01);
    c.storm?.(rocks);
  } else if (c.debris) c.debris.adopt(rocks); else rocks.forEach(r => r.shatter());
  s.play('slv_fall');
  await tween(scene, { targets: s, x: c.home.x, y: c.home.y, duration: 170, ease: 'Quad.easeIn' });
  s.play('slv_land');
  await sleep(scene, 160);
}
/** Het puin om de vijand klapt naar binnen. `last`: daarna is de storm voorbij en breekt alles. */
export async function stormStrike(scene: Phaser.Scene, orbit: DebrisOrbit, at: Pt, strike: () => void, last: boolean) {
  const wide = orbit.radius;
  audio.sfx('beamcharge', { volume: 0.4, rate: 1.6 });
  orbit.speed = 12;
  await tween(scene, { targets: orbit, radius: wide * 1.35, duration: 260, ease: 'Sine.easeOut' });
  await tween(scene, { targets: orbit, radius: 4, duration: 130, ease: 'Cubic.easeIn' });
  strike();
  hitStar(scene, at.x, at.y, 1, 1.4);
  flakes(scene, at.x, at.y, 14, 30);
  ring(scene, at.x, at.y, TEAL, 64, 300);
  K.play(scene, at.x, at.y, 'kfx_rubble', { scale: 1, depth: 18, tint: orbit.tint });
  audio.sfx('explosion', { volume: 0.45 });
  scene.cameras.main.shake(160, 0.008);
  if (last) orbit.take().forEach(r => r.shatter(0.7));
  else { void tween(scene, { targets: orbit, radius: wide, duration: 300, ease: 'Back.easeOut' }); orbit.speed = 4; }
  await sleep(scene, 200);
}

// ---------------------------------------------------------------- Grand Meteor
/** Te klein, die vorige. Hij vliegt de ruimte in, pakt er een echte, en trapt hem naar beneden. */
export async function grandMeteor(c: HeroCtx) {
  if (c.echo) return meteorRain(c);
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main, t0 = { x: target.x, y: target.y }, tint = tintOf(c), sDepth = s.depth, tDepth = target.depth, own = c.debris?.take() ?? [], n = own.length, up = c.bodyHeight(s) * 0.45;
  fadeHud(scene, 0, 240);
  // ---------------- 1. omhoog, en weg
  s.play('slv_prep').setDepth(20);
  target.setDepth(19);
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.1 });
  const gather = scene.time.addEvent({ delay: 34, loop: true, callback: () => flakes(scene, s.x, s.y - 20, 2, 34) });
  own.forEach((r, i) => { r.spr.setDepth(20 + (i % 2 ? 0.2 : -0.2)); scene.tweens.add({ targets: r.spr, x: s.x + (i % 2 ? 1 : -1) * 18, y: s.y - 8 - i * 4, duration: 260 }); });
  await sleep(scene, 300);
  gather.remove();
  s.play('slv_rocket').setAngle(-dir * 52);
  K.play(scene, s.x, s.y + 4, 'kfx_dirt', { ground: true, scale: 2, depth: 18, tint });
  ring(scene, s.x, s.y, WHITE, 120, 420);
  audio.sfx('rocketup', { volume: 0.9 });
  audio.sfx('explosion2', { volume: 0.5 });
  cam.shake(300, 0.012);
  const stop = trail(c, 10, TEAL);
  own.forEach((r, i) => scene.tweens.add({ targets: r.spr, y: -60, duration: 300, delay: 40 + i * 26, ease: 'Cubic.easeIn' }));
  await tween(scene, { targets: s, x: s.x + dir * 30, y: -70, duration: 270, ease: 'Cubic.easeIn' });
  stop();
  // ---------------- 2. de ruimte van X-Zone (Sonic Advance): sterren, de maan en de aarde, en een rots zo groot als een zone
  // (onder de inslagen en schokgolven, boven de vechters; heel hoge dieptes horen bij de interface)
  const DEEP = 11, space = scene.add.container(0, 0, [scene.add.image(W / 2 - 44, -26, 'xzone_top').setOrigin(0.5, 0).setScale(2), scene.add.image(W / 2 - 44, 94, 'xzone_bottom').setOrigin(0.5, 0).setScale(2)]).setDepth(DEEP).setAlpha(0), land = { x: W / 2 - 60, y: 222 };
  target.setDepth(tDepth);
  scene.tweens.add({ targets: space, alpha: 1, duration: 150 });
  scene.tweens.add({ targets: space, x: 10, duration: 5200 });
  await sleep(scene, 170);
  const MX = W / 2 + dir * 64, MY = 92, big = scene.add.sprite(MX + dir * 190, MY - 60, 'silver', 'dbr_meteor_0').setDepth(DEEP + 1).setScale(1.5).setTint(tint), halo = scene.add.sprite(big.x, big.y, 'silver', 'dbr_meteor_0').setDepth(DEEP + 0.9).setTintFill(TEAL).setAlpha(0).setScale(1.6);
  const roll = scene.tweens.add({ targets: [big, halo], angle: 360 * dir, duration: 9000, repeat: -1 });
  const follow = () => halo.setPosition(big.x, big.y).setScale(big.scaleX * 1.06);
  scene.events.on('postupdate', follow);
  scene.tweens.add({ targets: big, x: MX, y: MY, duration: 700, ease: 'Sine.easeOut' });
  // hij komt erbij, en vangt hem
  s.setAngle(0).setDepth(DEEP + 2).setPosition(-40, 250).play('slv_dashair').setFlipX(true);
  if (dir < 0) s.setX(W + 40).setFlipX(false);
  audio.sfx('dash', { volume: 0.6, rate: 0.7 });
  const sp = { x: W / 2 - dir * 96, y: 196 }, tr = trail(c, 18, TEAL);
  await tween(scene, { targets: s, ...sp, duration: 420, ease: 'Quad.easeOut' });
  tr();
  s.play('slv_focus');
  audio.sfx('beamcharge', { volume: 0.8, rate: 0.6 });
  scene.tweens.add({ targets: halo, alpha: 0.75, duration: 300 });
  const g = lightning(scene, DEEP + 3), live = scene.time.addEvent({ delay: 55, loop: true, callback: () => {
    const r = 50 * big.scaleX;
    g.to([0, 1].map(() => { const a = Math.atan2(s.y - 56 - big.y, s.x - big.x) + rndF(-0.5, 0.5); return [{ x: s.x + dir * 4, y: s.y - 60 }, { x: big.x + Math.cos(a) * r, y: big.y + Math.sin(a) * r }] as [Pt, Pt]; }));
    cam.shake(60, 0.002 + big.scaleX * 0.001);
  } });
  // zijn eigen puin gaat erin: elk stuk maakt hem groter
  const grow = (to: number) => tween(scene, { targets: big, scale: to, duration: 150, ease: 'Back.easeOut' });
  own.forEach((r, i) => { r.spr.setDepth(DEEP + 2).setPosition(s.x + Math.cos(i) * 40, s.y - 30 + Math.sin(i) * 30); });
  for (const [i, r] of own.entries()) {
    void tween(scene, { targets: r.spr, x: big.x, y: big.y, duration: 130, ease: 'Quad.easeIn' }).then(() => { r.destroy(); void grow(1.5 + (i + 1) * 0.11); ring(scene, big.x, big.y, TEAL, 90, 220); });
    audio.sfx('rockethit', { volume: 0.5, rate: 0.8 + i * 0.07 });
    await sleep(scene, 85);
  }
  for (let i = 0; i < 16; i++) { const r = new Rock(scene, rnd(0, 1) ? -20 : W + 20, rnd(0, H), tint, 'dbr_big', rndF(0.7, 1.5), DEEP + 1.5); r.busy = true; void tween(scene, { targets: r.spr, x: big.x + rnd(-40, 40), y: big.y + rnd(-40, 40), duration: rnd(280, 460), delay: i * 18, ease: 'Cubic.easeIn' }).then(() => r.destroy()); }
  await sleep(scene, 520);
  void grow(1.9 + n * 0.12);
  // ---------------- 3. Van steen naar steen omhoog, en een trap van bovenaf
  void bigText(scene, W / 2 - dir * 92, 206, 'TAKE THIS!', '#40f0d8');
  audio.sfx('emeraldget', { volume: 0.5, rate: 1.3 });
  await sleep(scene, 340);
  live.remove();
  g.destroy();
  for (const [i, [x, y]] of ([[-84, 150], [70, 60], [-60, 44]] as const).entries()) { await warp(c, big.x + x * dir, Math.max(60, y), x * dir < 0, 26); s.play(['slv_kick', 'slv_flipkick', 'slv_wheel'][i]); await sleep(scene, 64); echo(c, 520); hitStar(scene, big.x + x * dir * 0.5, y, dir, 1.6); ring(scene, big.x + x * dir * 0.6, y - 10, WHITE, 60, 220); audio.sfx('punch', { volume: 0.6, rate: 0.8 + i * 0.1 }); cam.shake(90, 0.008); scene.tweens.add({ targets: big, x: big.x - x * dir * 0.12, duration: 60, yoyo: true }); await sleep(scene, 60); }
  await warp(c, big.x - dir * 20, 64, dir > 0, 40);
  s.play({ key: 'slv_axe', timeScale: 0.8 });
  await sleep(scene, 170);
  cam.flash(160, 220, 255, 246);
  cam.shake(320, 0.02);
  audio.sfx('bosshit', { volume: 0.9 });
  audio.sfx('bigexplosion', { volume: 0.6, rate: 1.2 });
  ring(scene, big.x, big.y - 40, WHITE, 200, 420);
  for (let i = 0; i < 18; i++) { const a = rndF(0, 6.28), p = scene.add.sprite(big.x, big.y, 'silver').play('dbr_chip').setScale(rndF(1.4, 2.6)).setTint(tint).setDepth(DEEP + 2); scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * rnd(90, 220), y: p.y + Math.sin(a) * rnd(60, 160), alpha: 0, duration: 520, onComplete: () => p.destroy() }); }
  // weg valt hij: kleiner en kleiner, met een staart van vuur, tot een lichtflits op het land
  const fire = (x: number, y: number, k: number, rise: number, depth: number) => { const f = FIRE.loop(scene, x, y, 'bfx_flame', { scale: k, depth, flip: rnd(0, 1) === 1, rot: Math.PI }); scene.tweens.add({ targets: f, y: y - rise, scale: k * 0.35, alpha: 0.2, duration: 260, onComplete: () => f.destroy() }); };
  const burn = scene.time.addEvent({ delay: 22, loop: true, callback: () => { const r = 44 * big.scaleX; fire(big.x + rnd(-10, 10) * big.scaleX, big.y - r * 0.8, Math.max(0.5, big.scaleX * rndF(1.2, 2)), r * 1.4, DEEP + 0.8); } });
  await tween(scene, { targets: big, ...land, scale: 0.06, duration: 620, ease: 'Quad.easeIn' });
  burn.remove();
  roll.remove();
  scene.events.off('postupdate', follow);
  pop(scene, big.x, big.y, 'svx_burst_0', 0.2, 2, 300, DEEP + 2);
  [big, halo].forEach(o => o.destroy());
  await sleep(scene, 150);
  // ---------------- 4. door de lucht (het einde van Sonic Advance): van zwart naar blauw, de wolken schieten voorbij
  s.setPosition(home.x, -80);
  const air = scene.add.image(W / 2, 0, 'sa1_ending').setOrigin(0.5, 0).setScale(2).setDepth(DEEP + 0.2).setAlpha(0), fx = W / 2 + dir * 30, mid = { y: -70 };
  scene.tweens.add({ targets: air, alpha: 1, duration: 110, onComplete: () => space.destroy() });
  const rock = scene.add.sprite(fx, mid.y, 'silver', 'dbr_meteor_0').setScale(1.9 + n * 0.08).setDepth(DEEP + 3).setTint(tint), heat = scene.add.sprite(fx, mid.y, 'silver', 'dbr_meteor_0').setTintFill(0xff8a3a).setAlpha(0.85).setDepth(DEEP + 2.9).setScale(rock.scaleX * 1.07);
  const rush = scene.time.addEvent({ delay: 26, loop: true, callback: () => {
    const near = rnd(0, 2) === 0, k = near ? 3 : 2, p = scene.add.sprite(rnd(-30, W + 30), H + 60, 'silverfx', `svx_cloud${rnd(0, 3)}_0`).setScale(k).setDepth(near ? DEEP + 4 : DEEP + 1).setFlipX(rnd(0, 1) === 1), l = scene.add.sprite(rnd(0, W), H + 150, 'silverfx', 'svx_fall_0').setScale(2).setDepth(DEEP + 1.5);
    if (air.y > -500 && !near) p.setAlpha(0.6);
    scene.tweens.add({ targets: p, y: -80, duration: near ? 210 : 340, onComplete: () => p.destroy() });
    scene.tweens.add({ targets: l, y: -160, duration: 170, onComplete: () => l.destroy() });
    const r = 50 * rock.scaleX;
    for (let i = 0; i < 3; i++) { const a = rndF(-2.7, -0.4); fire(rock.x + Math.cos(a) * r * 0.9, rock.y + Math.sin(a) * r * 0.9, rndF(2.2, 3.6), 90, DEEP + 2.8 + (i ? 0.3 : 0)); }
    cam.shake(40, 0.006);
  } });
  audio.sfx('rocketup', { volume: 0.8, rate: 0.45 });
  scene.tweens.add({ targets: [rock, heat], angle: dir * 150, duration: 1100 });
  scene.tweens.add({ targets: [rock, heat], y: 118, duration: 420, ease: 'Back.easeOut' });
  await tween(scene, { targets: air, y: -(1024 - H), duration: 920, ease: 'Quad.easeIn' });
  await tween(scene, { targets: [rock, heat], y: H + 160, duration: 190, ease: 'Quad.easeIn' });
  rush.remove();
  [rock, heat].forEach(o => o.destroy());
  // ---------------- 5. beneden: de lucht kleurt, de schaduw groeit
  const red = scene.add.rectangle(0, 0, W, H, 0x2a0806, 1).setOrigin(0).setDepth(10).setAlpha(0.8);
  target.setDepth(19);
  scene.tweens.add({ targets: air, alpha: 0, duration: 110, onComplete: () => air.destroy() });
  const gx = Phaser.Math.Clamp(t0.x, 130, W - 130), ground = c.floor, shade = scene.add.ellipse(gx, ground + 4, 30, 8, 0, 0.6).setDepth(15), S2 = 2.5 + n * 0.14;
  scene.tweens.add({ targets: shade, scaleX: 9, scaleY: 4, duration: 800, ease: 'Quad.easeIn' });
  const rain = scene.time.addEvent({ delay: 26, loop: true, callback: () => { const x = rnd(20, W + 80), p = scene.add.sprite(x, -20, 'silver').play('dbr_rock').setScale(rndF(1, 2)).setTint(0xffb070).setDepth(16), t = FIRE.loop(scene, x + 4, -38, 'bfx_flame', { scale: 1.6, depth: 15.9, rot: Math.PI + 0.25 }); scene.tweens.add({ targets: [p, t], x: x - 70, y: 280, duration: 320, onComplete: () => { p.destroy(); t.destroy(); } }); cam.shake(40, 0.004); } });
  audio.sfx('rocketup', { volume: 0.7, rate: 0.5 });
  if (!c.missed) scene.tweens.add({ targets: target, x: t0.x + 2, duration: 35, yoyo: true, repeat: 8 });
  await sleep(scene, 420);
  const fall = scene.add.sprite(gx + dir * 120, -190, 'silver', 'dbr_meteor_0').setDepth(17).setScale(S2).setTint(tint), hot = scene.add.sprite(fall.x, fall.y, 'silver', 'dbr_meteor_0').setTintFill(0xff8a3a).setAlpha(0.8).setDepth(16.9).setScale(S2 * 1.07);
  const tail = scene.time.addEvent({ delay: 12, loop: true, callback: () => { for (let i = 0; i < 2; i++) fire(fall.x + rnd(-90, 100), fall.y - rnd(60, 130), rndF(3, 4.5), 60, 16.8); } });
  audio.sfx('whoosh', { volume: 1, rate: 0.4 });
  await tween(scene, { targets: [fall, hot], x: gx, y: ground - 92, angle: dir * 50, duration: 420, ease: 'Cubic.easeIn' });
  // ---------------- 6. inslag
  tail.remove();
  rain.remove();
  fadeHud(scene, 1, 260);
  c.strike();
  [fall, hot, shade].forEach(o => o.destroy());
  cam.flash(420, 255, 255, 255);
  cam.shake(1200, 0.026);
  audio.sfx('bigexplosion', { volume: 1 });
  audio.sfx('bosshit', { volume: 0.9 });
  bigBlast(scene, gx, ground + 10, 210);
  for (const [i, [k, r]] of ([[WHITE, 380], [TEAL, 300], [0xffa040, 220], [SUN, 150]] as const).entries()) scene.time.delayedCall(i * 60, () => ring(scene, gx, ground - 10, k, r, 800));
  for (let i = 0; i < 40; i++) {
    const a = rndF(-Math.PI, 0), d = rndF(130, 340), p = scene.add.sprite(gx + rnd(-70, 70), ground - rnd(10, 130), 'silver').play({ key: i % 3 ? 'dbr_big' : 'dbr_rock', startFrame: rnd(0, 5) }).setScale(i % 3 ? rndF(0.9, 2.4) : 2.6).setTint(tint).setDepth(21);
    scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * d, angle: rnd(-500, 500), duration: 1000 });
    scene.tweens.add({ targets: p, y: p.y + Math.sin(a) * d * 0.7, duration: 400, ease: 'Quad.easeOut', onComplete: () => scene.tweens.add({ targets: p, y: H + 50, duration: 540, ease: 'Quad.easeIn', onComplete: () => p.destroy() }) });
  }
  for (let i = 0; i < 16; i++) scene.time.delayedCall(i * 60, () => { const x = gx + rnd(-150, 150), y = ground - rnd(0, 120); K.play(scene, x, y, 'kfx_boom', { scale: rndF(1.4, 3), depth: 20 }); if (i % 2) K.play(scene, x, y, 'kfx_rubble', { scale: rndF(1, 2), depth: 21, tint }); if (i % 3 === 0) audio.sfx('explosion', { volume: 0.5, rate: rndF(0.6, 1) }); });
  await sleep(scene, 900);
  // ---------------- 7. hij daalt neer als er alleen nog stof is
  scene.tweens.add({ targets: red, alpha: 0, duration: 420, onComplete: () => red.destroy() });
  s.setPosition(home.x, -40).setFlipX(dir > 0).setAngle(0).play('slv_float');
  await tween(scene, { targets: s, y: home.y, duration: 420, ease: 'Sine.easeOut' });
  s.play('slv_pose');
  c.dust(s.x, s.y, 5);
  flakes(scene, s.x, s.y - up, 8, 20);
  await sleep(scene, 300);
  s.setDepth(sDepth);
  target.setDepth(tDepth);
  c.restoreTarget();
}
