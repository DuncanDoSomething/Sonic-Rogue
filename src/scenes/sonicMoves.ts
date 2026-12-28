// ---------------------------------------------------------------------------
// Sonics nieuwe moves (Move Upgrades). Alleen beeld en geluid; de schade gaat via `strike()`.
// Sprites: 'sonicfx' (Sonic Battle, Advance 2 en 3, zie tools/build_sonic_moves.py) en de frames die al in 'sbmoves' zaten.
// De frames en effecten kijken naar LINKS, net als de rest; wie naar rechts aanvalt staat met flipX.
// Super Sonic en Super Tempo staan in superSonic.ts.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, powerUp, sbfx, sleep, speedLines, tween, type HeroCtx } from './heroMoves';

const ADD = Phaser.BlendModes.ADD;
const BLUE = 0x5aa8ff, SKY = 0x9ad8ff, GOLD = 0xffe14a;
const rnd = Phaser.Math.Between;
type Sprite = Phaser.GameObjects.Sprite;

interface SfxOpts { scale?: number; depth?: number; flip?: boolean; ground?: boolean; rate?: number }
/** Effect uit 'sonicfx' dat één keer speelt. `ground` = x/y is de plek op de grond, anders het midden. */
export function sfx(scene: Phaser.Scene, x: number, y: number, anim: string, o: SfxOpts = {}) {
  const sp = scene.add.sprite(x, y, 'sonicfx').setOrigin(0.5, o.ground ? 1 : 0.5).setScale(o.scale ?? 1).setDepth(o.depth ?? 18).setFlipX(!!o.flip);
  sp.play({ key: anim, repeat: 0, timeScale: o.rate ?? 1 });
  sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  scene.time.delayedCall(3000, () => { if (sp.active) sp.destroy(); });
  return sp;
}

type Pt = { x: number; y: number };
/** Lichtstreep van a naar b (daar ging hij te snel om te zien); `up` = hoe hoog boven zijn voeten. */
export function streak(scene: Phaser.Scene, a: Pt, b: Pt, up: number, color = BLUE, width = 16) {
  const len = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y), rot = Math.atan2(b.y - a.y, b.x - a.x);
  for (const [w, col, al] of [[width, color, 0.4], [width * 0.35, 0xffffff, 0.8]] as const) {
    const l = scene.add.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2 - up, len, w, col, al).setRotation(rot).setDepth(4).setBlendMode(ADD);
    scene.tweens.add({ targets: l, alpha: 0, scaleY: 0.1, duration: 210, ease: 'Quad.easeIn', onComplete: () => l.destroy() });
  }
}

/** Een stilstaand spiegelbeeld van Sonic. */
function mirage(scene: Phaser.Scene, s: Sprite, x: number, y: number, frame: string, tex = 'sonicfx') {
  return scene.add.sprite(x, y, tex, frame).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setTint(0x7ab8ff).setAlpha(0.75).setDepth(s.depth - 1);
}

/** Terug naar huis met een salto, en netjes landen. */
export async function flipHome(c: HeroCtx, high = 60) {
  const { scene, s, home } = c;
  s.play('sonic_updraft');
  await tween(scene, { targets: s, x: (home.x + s.x) / 2, y: Math.max(Math.min(s.y, home.y) - high, c.bodyHeight(s)), duration: 210, ease: 'Quad.easeOut' });
  s.play('sonic_fall');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 190, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 4);
  await playDone(scene, s, 'sonic_land', 300);
}

/** De klap zelf, met geluid en een schok; mist hij, dan alleen wind. */
export function hitFx(c: HeroCtx, x: number, y: number, size = 1.2, color = SKY) {
  if (c.missed) { audio.sfx('whoosh', { volume: 0.5 }); return; }
  audio.sfx('punch', { volume: 0.8 });
  impact(c.scene, x, y, c.dir, color, size);
}

/** Windring van Advance 2 (Windmill) die blijft draaien tot je hem weghaalt. */
function windRing(scene: Phaser.Scene, x: number, y: number, i: number, depth: number) {
  const r = scene.add.sprite(x, y, 'sonicfx').setScale(0.2, 0.8).setAlpha(0).setDepth(depth).setFlipX(i % 2 > 0);
  r.play({ key: 'sfx_windring', startFrame: (i * 3) % 8, timeScale: 1.3 });
  return r;
}

// ---------------------------------------------------------------- Quick Step (Attack)
/** Drie zijstappen die je alleen als strepen ziet, één snelle stoot, en hij staat alweer thuis. */
export async function quickStep(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const up = c.bodyHeight(s) * 0.45;
  const pos = closeIn(c, Math.max(30, c.target.displayWidth * 0.5 + 20));
  s.play('sonic_ready');
  await sleep(scene, 70);
  s.play('sonic_dashto');
  const path = [[0.34, -26], [0.7, 20], [1, 0]];
  for (let i = 0; i < path.length; i++) {
    const from = { x: s.x, y: s.y }, [t, dy] = path[i];
    const to = { x: home.x + (pos.x - home.x) * t, y: home.y + (pos.y - home.y) * t + dy };
    c.ghost(s, BLUE);
    streak(scene, from, to, up);
    audio.sfx('dash', { volume: 0.45, rate: 1.25 + i * 0.12 });
    await tween(scene, { targets: s, x: to.x, y: to.y, duration: 48, ease: 'Linear' });
    c.ghost(s, SKY);
    if (i < path.length - 1) await sleep(scene, 60);
  }
  await playUntil(scene, s, 'sonic_punch', '13_3', 260);
  c.strike();
  hitFx(c, pos.tc.x - dir * 6, pos.tc.y, 1);
  await sleep(scene, 130);
  // één stap terug
  streak(scene, { x: s.x, y: s.y }, home, up);
  c.ghost(s, BLUE);
  audio.sfx('dash', { volume: 0.4, rate: 1.4 });
  s.play('sonic_dashto');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 70, ease: 'Linear' });
  c.ghost(s, SKY);
  await playDone(scene, s, 'sonic_ready', 220);
}

// ---------------------------------------------------------------- Bounce Attack (Attack)
/** Als bal omhoog, hard op de grond stuiteren en van boven op het doelwit. Ontweek hij net, dan met een blauwe gloed (2x). */
export async function bounceAttack(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const boosted = !!c.boosted;
  if (boosted) { powerUp(scene, s, BLUE); audio.sfx('ringchime', { volume: 0.6 }); await sleep(scene, 160); }
  const trail = scene.time.addEvent({
    delay: boosted ? 18 : 30, loop: true, callback: () => {
      const g = scene.add.sprite(s.x, s.y - 26, 'sonicfx', `sfx_ballghost_${rnd(0, 3)}`).setScale(boosted ? 2.2 : 1.8).setAlpha(boosted ? 0.85 : 0.5).setDepth(s.depth - 1);
      scene.tweens.add({ targets: g, alpha: 0, scale: 1, duration: boosted ? 320 : 200, onComplete: () => g.destroy() });
    },
  });
  trail.paused = true;
  // 1. omhoog
  s.play('sonic_jumpup');
  audio.sfx('jump', { volume: 0.8 });
  await tween(scene, { targets: s, x: home.x + dir * 42, y: home.y - 74, duration: 230, ease: 'Quad.easeOut' });
  // 2. stuiter: plat op de grond tussen de twee in
  s.play('sonic_balldown');
  trail.paused = false;
  const gx = home.x + (tc.x - home.x) * 0.5, gy = (home.y + Math.max(target.y, home.y - 60)) / 2;
  await tween(scene, { targets: s, x: gx, y: gy, duration: 120, ease: 'Quad.easeIn' });
  audio.sfx('jump', { volume: 0.7, rate: 0.7 });
  sfx(scene, gx, gy + 6, 'sfx_bounce', { scale: boosted ? 1.7 : 1.2, ground: true, rate: 1.4, depth: s.depth - 1 });
  shockwave(scene, gx, gy, BLUE, boosted ? 60 : 40, 260);
  cam.shake(80, boosted ? 0.006 : 0.003);
  const sc = { x: s.scaleX, y: s.scaleY };
  await tween(scene, { targets: s, scaleX: sc.x * 1.35, scaleY: sc.y * 0.6, duration: 50, yoyo: true });
  s.setScale(sc.x, sc.y);
  // 3. hoog boven het doelwit, even hangen
  const top = Math.max(c.bodyHeight(s) + 4, tc.y - 92, c.ceiling ?? 0);
  await tween(scene, { targets: s, x: tc.x - dir * 4, y: top, duration: 250, ease: 'Quad.easeOut' });
  await sleep(scene, boosted ? 90 : 40);
  // 4. recht naar beneden
  const hit = { x: tc.x + (c.missed ? dir * 34 : 0), y: tc.y + (c.missed ? 34 : 4) };
  streak(scene, { x: s.x, y: s.y }, hit, 24, BLUE, boosted ? 26 : 14);
  await tween(scene, { targets: s, ...hit, duration: boosted ? 80 : 110, ease: 'Quad.easeIn' });
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 0.9, rate: boosted ? 0.8 : 1 });
    sfx(scene, tc.x, tc.y + 26, boosted ? 'sfx_quake' : 'sfx_bounce', { scale: boosted ? 2 : 1.5, ground: true, rate: 1.2, depth: 19 });
    if (boosted) {
      cam.flash(110, 170, 215, 255);
      cam.shake(200, 0.011);
      shockwave(scene, tc.x, tc.y, SKY, 90, 360);
      audio.sfx('explosion', { volume: 0.5 });
    }
  }
  // 5. van hem afstuiteren en thuis landen
  await tween(scene, { targets: s, x: (home.x + tc.x) / 2, y: Math.max(Math.min(tc.y, home.y) - 64, c.bodyHeight(s), c.ceiling ?? 0), duration: 250, ease: 'Quad.easeOut' });
  trail.remove();
  s.play('sonic_fall');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 210, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 4);
  await playDone(scene, s, 'sonic_land', 300);
}

// ---------------------------------------------------------------- Homing Chain
/** Waar hij naartoe ketst na klap n (om en om aan beide kanten boven het doelwit). */
const RICOCHET: Array<[number, number]> = [[56, 8], [-62, -40], [-6, -62], [-50, -30]];
let chainAt = 0;

/** Elke klap: vizier, als blauwe draaikolk erdoorheen, en meteen vanaf de andere kant weer. */
export async function homingChain(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const tc = c.center(c.target);
  if (c.combo === 'first' || !c.combo) {
    chainAt = 0;
    s.play(c.p.anim('spin'));
    audio.sfx('jump', { volume: 0.8 });
    await tween(scene, { targets: s, y: home.y - 74, x: home.x + dir * 18, duration: 200, ease: 'Quad.easeOut' });
    await c.lockOn(c.target);
  } else {
    // het vizier klikt nog een keer vast, sneller
    audio.sfx('confirm', { volume: 0.5, rate: 1 + chainAt * 0.12 });
    const ring = scene.add.circle(tc.x, tc.y, 30).setStrokeStyle(2, 0x7cf07c, 1).setFillStyle(0, 0).setDepth(30);
    scene.tweens.add({ targets: ring, scale: 0.5, alpha: 0, duration: 170, onComplete: () => ring.destroy() });
    await sleep(scene, 90);
  }
  // erin
  s.play('sonic_ballet');
  s.anims.timeScale = 1.4;
  const from = { x: s.x, y: s.y };
  audio.sfx('dash', { volume: 0.7, rate: 1 + chainAt * 0.15 });
  const trail = scene.time.addEvent({ delay: 12, loop: true, callback: () => c.ghost(s, BLUE) });
  const side = Math.sign(tc.x - s.x) || dir;
  await tween(scene, { targets: s, x: tc.x - side * (c.missed ? -30 : 8), y: tc.y + 16, duration: 90, ease: 'Linear' });
  streak(scene, from, { x: s.x, y: s.y }, 16, BLUE, 12);
  c.strike();
  if (!c.missed) {
    sbfx(scene, tc.x, tc.y, 'sbfx_airslash', 1.6 + chainAt * 0.15, 19, side > 0);
    sfx(scene, tc.x, tc.y, 'sfx_swirl', { scale: 1.6 + chainAt * 0.3, flip: side > 0, rate: 1.3 });
    shockwave(scene, tc.x, tc.y, SKY, 40 + chainAt * 10, 220);
    jolt(scene, c.target, side, 4);
  }
  // en er weer uit: klaar voor de volgende (of voor de terugweg)
  const [rx, ry] = RICOCHET[chainAt % RICOCHET.length];
  chainAt++;
  await tween(scene, { targets: s, x: tc.x + dir * rx, y: Math.max(tc.y + ry + 16, c.bodyHeight(s) + 4), duration: 120, ease: 'Quad.easeOut' });
  trail.remove();
  s.anims.timeScale = 1;
  if (c.combo && c.combo !== 'last' && !c.missed) return;
  await flipHome(c, 30);
}

// ---------------------------------------------------------------- Homing Mark
/** Een raketschop die een vizier op het doelwit achterlaat (het vizier zelf blijft staan, zie markFx in de BattleScene). */
export async function homingMark(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const tc = c.center(c.target);
  s.play('sonic_jumpup');
  audio.sfx('jump', { volume: 0.8 });
  await tween(scene, { targets: s, y: home.y - 78, x: home.x + dir * 24, duration: 220, ease: 'Quad.easeOut' });
  await c.lockOn(c.target);
  // Sonic Rocket: met de voet vooruit er schuin op
  s.play('sonic_rocket');
  s.anims.timeScale = 1.6;
  audio.sfx('dash', { volume: 0.8 });
  const from = { x: s.x, y: s.y };
  const trail = scene.time.addEvent({ delay: 14, loop: true, callback: () => c.ghost(s, 0xff9a6a) });
  await tween(scene, { targets: s, x: tc.x - dir * (c.missed ? -26 : 26), y: tc.y + 22, duration: 130, ease: 'Linear' });
  trail.remove();
  streak(scene, from, { x: s.x, y: s.y }, 18, 0xff8a5a, 10);
  c.strike();
  hitFx(c, tc.x - dir * 4, tc.y, 1.4, 0xffb08a);
  if (!c.missed) sfx(scene, tc.x, tc.y, 'sfx_airburst', { scale: 1.1, flip: dir > 0, rate: 1.4, depth: 17 });
  s.anims.timeScale = 1;
  await flipHome(c);
}

// ---------------------------------------------------------------- Blue Tornado
/** Rondjes om het doelwit, zo snel dat er een blauwe tornado ontstaat die het optilt en weer laat vallen. */
export async function blueTornado(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const facing = s.flipX, depth0 = s.depth;
  const gx = tc.x + (c.missed ? dir * 40 : 0), gy = Math.max(target.y, tc.y + 24);
  const rx = Math.max(42, target.displayWidth * 0.5 + 18), ry = 12;
  // 1. eropaf
  s.play(c.p.anim('run'));
  s.anims.timeScale = 2;
  audio.sfx('dash', { volume: 0.8 });
  c.dust(s.x - dir * 10, s.y, 3);
  const stop = speedLines(scene, dir, 200, SKY);
  await tween(scene, { targets: s, x: gx - dir * rx, y: gy, duration: 170, ease: 'Quad.easeIn' });
  stop();
  // 2. rondjes: voor- en achterlangs, steeds sneller; de windringen stapelen zich op tot een tornado
  const rings = Array.from({ length: 6 }, (_, i) => {
    const r = windRing(scene, gx, gy - 4 - i * 14, i, i % 2 ? target.depth + 2 : target.depth - 1);
    scene.tweens.add({ targets: r, alpha: 0.95, scaleX: 1 + i * 0.22, scaleY: 1.1 + i * 0.07, duration: 320, delay: 100 + i * 70, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: r, x: { from: gx - 4, to: gx + 4 }, duration: 110 + i * 14, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 30 });
    return r;
  });
  audio.sfx('spindash', { volume: 0.6 });
  const base = { x: target.x, y: target.y, flip: target.flipX, sx: target.scaleX };
  const st = { a: dir > 0 ? Math.PI : 0 };
  let last = 0;
  const lift = c.missed ? undefined : scene.tweens.add({ targets: target, y: base.y - 26, duration: 800, ease: 'Sine.easeIn' });
  const twirl = c.missed ? undefined : scene.time.addEvent({ delay: 90, loop: true, startAt: 0, callback: () => target.setFlipX(!target.flipX) });
  await tween(scene, {
    targets: st, a: st.a + Math.PI * 2 * 4 * dir, duration: 900, ease: 'Quad.easeIn',
    onUpdate: () => {
      const x = gx + Math.cos(st.a) * rx, front = Math.sin(st.a) > 0;
      s.setFlipX(x > s.x).setPosition(x, gy + 4 + Math.sin(st.a) * ry).setDepth(front ? target.depth + 3 : target.depth - 2);
      if (scene.time.now - last > 22) { last = scene.time.now; c.ghost(s, BLUE); }
    },
  });
  lift?.stop();
  twirl?.remove();
  // 3. de tornado barst open, het doelwit klapt neer
  s.setDepth(depth0).setFlipX(facing).setPosition(gx - dir * (rx + 8), gy);
  s.anims.timeScale = 1;
  s.play('sonic_windmill');
  rings.forEach((r, i) => {
    scene.tweens.killTweensOf(r);
    scene.tweens.add({ targets: r, scaleX: r.scaleX * 2.1, y: r.y - 10 - i * 3, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
  });
  if (!c.missed) {
    target.setFlipX(base.flip);
    audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
    await tween(scene, { targets: target, y: base.y, x: base.x, duration: 110, ease: 'Quad.easeIn' });
    sfx(scene, gx, gy + 8, 'sfx_bounce', { scale: 1.8, ground: true, rate: 1.2, depth: target.depth - 1 });
    cam.shake(140, 0.007);
  }
  c.strike();
  hitFx(c, tc.x, tc.y, 1.5);
  await sleep(scene, 240);
  c.restoreTarget();
  await flipHome(c);
}

// ---------------------------------------------------------------- Mirage Dash
/** Hij splitst zich in spiegelbeelden die allemaal tegelijk aanvallen; de laatste is de echte. Thuis staat hij even dubbel. */
export async function mirageDash(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const up = c.bodyHeight(s) * 0.45;
  // 1. vier spiegelbeelden schuiven uit hem
  s.play('sonic_ready');
  audio.sfx('ringchime', { volume: 0.4, rate: 1.3 });
  const copies = [[-26, -30], [-34, 16], [30, -42], [36, 22]].map(([dx, dy]) => {
    const m = mirage(scene, s, home.x, home.y, 'sonic_ready_2').setAlpha(0).setDepth(dy > 0 ? s.depth + 1 : s.depth - 1);
    scene.tweens.add({ targets: m, x: home.x + dir * dx, y: home.y + dy, alpha: 0.75, duration: 170, ease: 'Back.easeOut' });
    return m;
  });
  await sleep(scene, 320);
  // 2. een voor een dwars door het doelwit, uit alle hoeken
  const lanes = [-34, 22, -10, 30];
  const run = copies.map(async (m, i) => {
    await sleep(scene, i * 75);
    m.setFrame('sonic_dashto_2');
    const a = { x: m.x, y: m.y }, mid = { x: tc.x, y: tc.y + up };
    audio.sfx('dash', { volume: 0.4, rate: 1.15 + i * 0.1 });
    await tween(scene, { targets: m, ...mid, duration: 95, ease: 'Linear' });
    streak(scene, a, mid, up, i % 2 ? SKY : BLUE, 12);
    if (!c.missed) {
      impact(scene, tc.x + rnd(-6, 6), tc.y + rnd(-10, 10), dir, 0xffffff, 0.8);
      jolt(scene, target, i % 2 ? -dir : dir, 3);
      audio.sfx('punch', { volume: 0.35, rate: 1.2 + i * 0.08 });
    }
    await tween(scene, { targets: m, x: tc.x + dir * 130, y: mid.y + lanes[i] * 0.8, alpha: 0, duration: 110, ease: 'Linear' });
    m.destroy();
  });
  await sleep(scene, 230);
  // 3. de echte: een Windmill-trap
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18));
  s.play('sonic_dashto');
  const from = { x: s.x, y: s.y };
  audio.sfx('dash', { volume: 0.8 });
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 90, ease: 'Expo.easeIn' });
  streak(scene, from, pos, up);
  await playUntil(scene, s, 'sonic_windmill', 'windmill_4', 320);
  c.strike();
  hitFx(c, tc.x - dir * 4, tc.y, 1.6);
  if (!c.missed) { sfx(scene, tc.x, tc.y, 'sfx_swirl', { scale: 2, flip: dir > 0 }); cam.shake(120, 0.006); }
  await Promise.all(run);
  await sleep(scene, 140);
  // 4. weg is hij: alleen een schim blijft staan, en thuis staat hij dubbel
  const left = mirage(scene, s, s.x, s.y, String(s.frame.name), s.texture.key);
  scene.tweens.add({ targets: left, alpha: 0, duration: 380, onComplete: () => left.destroy() });
  s.setPosition(home.x, home.y);
  audio.sfx('dash', { volume: 0.5, rate: 1.3 });
  s.play('sonic_ready');
  const twin = mirage(scene, s, home.x, home.y, 'sonic_ready_2');
  scene.tweens.add({ targets: twin, x: home.x - dir * 24, duration: 220, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: twin, alpha: 0, delay: 420, duration: 400, onComplete: () => twin.destroy() });
  await sleep(scene, 260);
}

// ---------------------------------------------------------------- Sonic Wind
/** Breakdance op de plek die een windstoot opwekt; die rolt over de grond en blaast alles van het doelwit af. */
export async function sonicWind(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  // 1. opdraaien: windringen om hem heen
  s.play('sonic_windspin');
  audio.sfx('spindash', { volume: 0.6 });
  const rings = [0, 1, 2].map(i => {
    const r = windRing(scene, s.x, s.y - 6 - i * 12, i, i % 2 ? s.depth + 1 : s.depth - 1);
    scene.tweens.add({ targets: r, alpha: 1, scaleX: 1 + i * 0.18, scaleY: 1 + i * 0.1, duration: 260, delay: i * 60 });
    return r;
  });
  for (let i = 0; i < 3; i++) { s.anims.timeScale = 1 + i * 0.5; await sleep(scene, 150); }
  // 2. los: de windstoot rolt over de grond
  s.anims.timeScale = 1;
  s.play('sonic_updraft');
  audio.sfx('whoosh', { volume: 1 });
  rings.forEach(r => scene.tweens.add({ targets: r, x: r.x + dir * 60, alpha: 0, duration: 220, onComplete: () => r.destroy() }));
  const stop = speedLines(scene, dir, 420, SKY);
  const a = { x: home.x + dir * 30, y: home.y }, b = { x: tc.x + (c.missed ? dir * 60 : 0), y: Math.max(target.y, tc.y + 26) };
  const n = 5;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    sfx(scene, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 4, 'sfx_gust', { scale: 1 + t * 0.9, ground: true, flip: dir > 0, rate: 1.7, depth: target.depth + (i === n ? 2 : 0) });
    await sleep(scene, 62);
  }
  stop();
  // 3. raak: het doelwit hangt in de wind, en zijn verhogingen waaien weg
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 0.6, rate: 0.8 });
    cam.shake(260, 0.008);
    shockwave(scene, tc.x, tc.y, SKY, 80, 340);
    for (let i = 0; i < 2; i++) scene.time.delayedCall(i * 90, () => sfx(scene, tc.x, tc.y, 'sfx_swirl', { scale: 2.6 + i * 0.6, flip: dir > 0, rate: 0.9 }));
    for (let i = 0; i < 14; i++) {
      const l = scene.add.rectangle(tc.x - dir * rnd(0, 40), tc.y + rnd(-34, 30), rnd(16, 40), rnd(1, 2), i % 2 ? 0xffffff : SKY, 0.9).setDepth(20).setBlendMode(ADD);
      scene.tweens.add({ targets: l, x: l.x + dir * rnd(70, 140), y: l.y - rnd(0, 24), alpha: 0, duration: rnd(240, 420), delay: i * 14, onComplete: () => l.destroy() });
    }
  }
  await sleep(scene, 320);
}

// ---------------------------------------------------------------- Baton Dash
/** Erheen, een trap over de kop, en dan gooit hij een ring als estafettestokje naar de bank. */
export async function batonDash(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const pos = closeIn(c, Math.max(32, target.displayWidth * 0.5 + 18));
  const up = c.bodyHeight(s) * 0.45;
  // 1. sprint
  s.play('sonic_sbleap');
  s.anims.timeScale = 1.5;
  audio.sfx('dash', { volume: 0.8 });
  c.dust(s.x - dir * 10, s.y, 4);
  const trail = scene.time.addEvent({ delay: 18, loop: true, callback: () => c.ghost(s, 0xffc04a) });
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 190, ease: 'Quad.easeIn' });
  trail.remove();
  s.anims.timeScale = 1;
  // 2. trap over de kop (Sonic Eagle)
  await playUntil(scene, s, 'sonic_eagle', 'eagle_4', 400);
  c.strike();
  hitFx(c, pos.tc.x - dir * 4, pos.tc.y, 1.5, 0xffb84a);
  await sleep(scene, 130);
  // 3. terug met een salto
  s.play('sonic_updraft');
  await tween(scene, { targets: s, x: (home.x + s.x) / 2 - dir * 20, y: home.y - 66, duration: 220, ease: 'Quad.easeOut' });
  s.play('sonic_fall');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 180, ease: 'Quad.easeIn' });
  if (c.missed) return;
  // 4. het stokje: een gouden ring die naar achteren het beeld uit vliegt
  const facing = s.flipX;
  s.setFlipX(!facing);
  await playUntil(scene, s, 'sonic_throw', 'throw_5', 600);
  audio.sfx('ringchime', { volume: 0.8 });
  const a = { x: s.x - dir * 18, y: s.y - up - 12 }, out = dir > 0 ? -30 : 510;
  const ring = scene.add.sprite(a.x, a.y, 'ui', 'ring_0').setDepth(s.depth + 1).play('ring_spin');
  const glow = scene.time.addEvent({
    delay: 24, loop: true, callback: () => {
      const p = scene.add.circle(ring.x, ring.y, rnd(2, 4), GOLD, 0.8).setDepth(ring.depth - 1).setBlendMode(ADD);
      scene.tweens.add({ targets: p, alpha: 0, scale: 0.2, duration: 260, onComplete: () => p.destroy() });
    },
  });
  const st = { t: 0 };
  await tween(scene, {
    targets: st, t: 1, duration: 280, ease: 'Linear',
    onUpdate: () => ring.setPosition(a.x + (out - a.x) * st.t, a.y - Math.sin(st.t * Math.PI * 0.7) * 40).setScale(1 + st.t * 0.6),
  });
  glow.remove();
  ring.destroy();
  s.setFlipX(facing);
}

/** Het stokje komt aan bij wie er nu staat: de ring valt in zijn handen (daarna komen de verhogingen). */
export async function batonCatch(scene: Phaser.Scene, s: Sprite, dir: number, up: number) {
  const ring = scene.add.sprite(s.x - dir * 90, s.y - up - 70, 'ui', 'ring_0').setScale(1.6).setDepth(s.depth + 1).play('ring_spin');
  const st = { t: 0 };
  await tween(scene, { targets: st, t: 1, duration: 260, ease: 'Quad.easeIn', onUpdate: () => ring.setPosition(s.x - dir * 90 * (1 - st.t), s.y - up - 70 * (1 - st.t * st.t)) });
  ring.destroy();
  audio.sfx('ringchime', { volume: 1 });
  powerUp(scene, s, GOLD);
  shockwave(scene, s.x, s.y - up, GOLD, 50, 320);
}
