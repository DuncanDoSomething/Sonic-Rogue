// ---------------------------------------------------------------------------
// Alle moves van Tails: zijn vier gewone moves (Attack, Copter Dive, Glove Punch, Thunder Shoot) en de Move Upgrades
// (docs/design/move-upgrades.md). Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// Sprites: 'tailsfx' (tools/build_tails_moves.py) en 'sbmoves'. Tails vliegt, en haalt zijn uitvindingen overal vandaan.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { drawBolt, fxOnce, shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, powerUp, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, stars, trail } from './moveFx';
import { hitFx, sfx } from './sonicMoves';

const W = 480;
const ADD = Phaser.BlendModes.ADD;
const FUR = 0xffb040, GOLD = 0xffd23a, VOLT = 0xfff27a, WIND = 0xdff4ff, LIME = 0xa8f04a;
const rnd = Phaser.Math.Between;
const rndF = Phaser.Math.FloatBetween;
type Sprite = Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };

// ---------------------------------------------------------------- bouwstenen
/** Vliegen kost wind: windringetjes onder zijn staarten zolang dit loopt. */
function rotor(c: HeroCtx, delay = 55) {
  const ev = c.scene.time.addEvent({ delay, loop: true, callback: () => c.rotorWash(c.s.x, c.s.y) });
  return () => ev.remove();
}
/** Terug naar huis: achterover in een salto, en met zijn staarten als parachute landen. */
async function flyHome(c: HeroCtx, lift = 34) {
  const { scene, s, home } = c;
  s.setDepth(s.depth).play('tails_flip');
  const top = Math.max(c.bodyHeight(s) + 6, Math.min(s.y, home.y) - lift);
  await tween(scene, { targets: s, x: (s.x + home.x) / 2, y: top, duration: 210, ease: 'Quad.easeOut' });
  s.play('tails_drop');
  const stop = rotor(c, 50);
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 250, ease: 'Sine.easeIn' });
  stop();
  c.dust(s.x, s.y, 3);
  await playDone(scene, s, 'tails_land', 260);
}
/** Met zijn kop in de richting van de duik draaien (de duik-sprite hangt recht naar beneden, en draait om zijn kop). */
function aimDive(s: Sprite, dx: number, dy: number) { s.setRotation(Math.atan2(dy, dx) - Math.PI / 2); }
/** Waar de duik begint: schuin boven het doelwit aan zijn eigen kant, zodat hij in beeld blijft. */
function diveFrom(c: HeroCtx, at: Pt, dist: number) {
  // (hoe steil hangt af van hoeveel ruimte er boven het doelwit is)
  const a = Math.asin(Phaser.Math.Clamp((at.y - 58) / dist, 0.2, 0.68)), d = { x: Math.cos(a) * c.dir, y: Math.sin(a) };
  return { d, x: at.x - d.x * dist, y: at.y - d.y * dist };
}
/** Een energiebal uit het handkanon (draait en knettert tot je hem weghaalt). */
function ball(scene: Phaser.Scene, x: number, y: number, scale: number, depth = 17) {
  return scene.add.sprite(x, y, 'tailsfx').setScale(scale).setDepth(depth).play({ key: 'tfx_ball', startFrame: rnd(0, 10) });
}
/** De bal spat uit elkaar. */
function ballPop(scene: Phaser.Scene, x: number, y: number, scale: number) {
  sfx(scene, x, y, 'tfx_ballout', { scale, depth: 18 });
  shockwave(scene, x, y, VOLT, 22 * scale, 260);
}
/** Korte bliksemschicht die meteen uitdooft. */
function bolt(scene: Phaser.Scene, a: Pt, b: Pt, width = 4, ms = 160, jitter = 12, color = VOLT, depth = 18) {
  const g = scene.add.graphics().setDepth(depth).setBlendMode(ADD);
  drawBolt(g, a.x, a.y, b.x, b.y, jitter, width, color);
  scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.destroy() });
}
/** Bliksem uit de lucht op een punt. */
function skyBolt(scene: Phaser.Scene, x: number, y: number, width = 6, ms = 220) {
  bolt(scene, { x: x + rnd(-26, 26), y: -8 }, { x, y }, width, ms, 16);
}
/** Het doelwit staat onder stroom: zwart en geel knipperen met bliksem eromheen, tot je stopt. */
function electrify(c: HeroCtx, r = 30, color = VOLT) {
  const { scene, target } = c;
  const g = scene.add.graphics().setDepth(19).setBlendMode(ADD);
  let n = 0;
  const ev = scene.time.addEvent({
    delay: 45, loop: true, callback: () => {
      n++;
      const t = c.center(target);
      if (!c.missed) target.setTintFill(n % 3 === 0 ? 0x1a1030 : n % 3 === 1 ? VOLT : 0xffffff);
      g.clear();
      for (let i = 0; i < 4; i++) {
        const a = rndF(0, Math.PI * 2), b = a + rndF(0.6, 1.6);
        drawBolt(g, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r * 0.8, t.x + Math.cos(b) * r * 1.2, t.y + Math.sin(b) * r, 6, 2, color);
      }
    },
  });
  return () => { ev.remove(); g.destroy(); if (!c.missed) target.clearTint(); };
}
/** Cartoon-klap van een bokshandschoen: een rode ster en een BOING-ring. */
function boing(scene: Phaser.Scene, x: number, y: number, size = 1) {
  const pow = scene.add.star(x, y, 9, 8 * size, 24 * size, 0xff3a3a).setDepth(18).setStrokeStyle(3, 0xffffff).setScale(0.2);
  scene.tweens.add({ targets: pow, scale: 1.3, angle: 26, duration: 130, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: pow, alpha: 0, scale: 1.7, duration: 180, delay: 150, onComplete: () => pow.destroy() });
  for (let i = 0; i < 2; i++) scene.time.delayedCall(i * 70, () => shockwave(scene, x, y, i ? 0xffffff : 0xff6a5a, 64 * size, 300));
  stars(scene, x, y, 7, VOLT, 44 * size);
}
/** Een put in de grond waar iets uit komt (hand, veer): groeit open; geeft een functie om hem te sluiten. */
function hole(scene: Phaser.Scene, x: number, y: number, w: number, depth: number) {
  const o = scene.add.ellipse(x, y, w, w * 0.26, 0x2a1408).setStrokeStyle(3, 0xc86a1a).setDepth(depth).setScale(0, 1);
  scene.tweens.add({ targets: o, scaleX: 1, duration: 130, ease: 'Back.easeOut' });
  return () => scene.tweens.add({ targets: o, scaleX: 0, duration: 140, ease: 'Quad.easeIn', onComplete: () => o.destroy() });
}

// ---------------------------------------------------------------- Attack
/** de drie afmakers van de gewone aanval: [animatie, frame van de klap, effect]; nooit twee keer dezelfde achter elkaar */
const ENDS: Array<[string, string, 'punch' | 'tail' | 'spin']> = [['tails_hook2', 'hook2_3', 'punch'], ['tails_swing2', 'swing2_2', 'tail'], ['tails_cyclone', 'cyclone_3', 'spin']];
let lastEnd = -1;

/** Laag aan komen vliegen, een stoot, en meteen de afmaker (elke keer een andere): een hoekstoot, een staartslag of een pirouette. */
export async function tailsAttack(c: HeroCtx) {
  lastEnd = (lastEnd + rnd(1, ENDS.length - 1)) % ENDS.length;
  await quickHit(c, ENDS[lastEnd]);
  await flyHome(c, 24);
}
/** aanvliegen + stoot + afmaker (ook voor Spare Battery) */
async function quickHit(c: HeroCtx, [anim, at, kind]: typeof ENDS[number]) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 20));
  s.play('tails_hop');
  audio.sfx('jump', { volume: 0.5 });
  c.dust(s.x - dir * 8, s.y, 2);
  const stop = trail(c, 22, FUR), wash = rotor(c, 40);
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 210, ease: 'Quad.easeIn' });
  stop(); wash();
  await playUntil(scene, s, 'tails_jab', 'jab_2', 240);
  if (!c.missed) { audio.sfx('punch', { volume: 0.4, rate: 1.3 }); impact(scene, pos.tc.x - dir * 8, pos.tc.y, dir, 0xffffff, 0.8); jolt(scene, target, dir, 3); }
  await sleep(scene, 60);
  await playUntil(scene, s, anim, at, 420);
  if (kind !== 'punch') sfx(scene, pos.tc.x - dir * 4, pos.tc.y, kind === 'spin' ? 'tfx_crescentbig' : 'tfx_crescent', { scale: 2, flip: dir > 0, depth: 18 });
  c.strike();
  hitFx(c, pos.tc.x - dir * 6, pos.tc.y - 2, 1.2, kind === 'punch' ? GOLD : WIND);
  await sleep(scene, 150);
}

// ---------------------------------------------------------------- Twin Tails
/** Voor elke staart een klap: eerst de ene, hij blijft doortollen, en dan de andere met een grote boog. */
export async function twinTails(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 22));
  if (c.combo !== 'last') {
    s.play('tails_hop');
    audio.sfx('jump', { volume: 0.5 });
    const stop = trail(c, 20, FUR), wash = rotor(c, 40);
    await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 220, ease: 'Quad.easeIn' });
    stop(); wash();
    audio.sfx('whoosh', { volume: 0.7, rate: 1.1 });
    await playUntil(scene, s, 'tails_swing2', 'swing2_2', 300);
    sfx(scene, pos.tc.x - dir * 4, pos.tc.y - 6, 'tfx_crescent', { scale: 2.2, flip: dir > 0, depth: 18 });
    c.strike();
    hitFx(c, pos.tc.x - dir * 6, pos.tc.y - 6, 1, WIND);
    await sleep(scene, 90);
    if (c.combo === 'first' && !c.missed) { s.play('tails_typhoon'); return; }   // (blijft tollen tot de tweede klap)
    await flyHome(c, 24);
    return;
  }
  s.setPosition(pos.x, pos.y).play('tails_typhoon');
  s.anims.timeScale = 1.6;
  audio.sfx('whoosh', { volume: 0.8, rate: 1.3 });
  await tween(scene, { targets: s, x: pos.x - dir * 14, duration: 110, ease: 'Quad.easeOut' });
  s.anims.timeScale = 1;
  void tween(scene, { targets: s, x: pos.x + dir * 4, duration: 90, ease: 'Quad.easeIn' });
  await playUntil(scene, s, 'tails_cyclone', 'cyclone_3', 220);
  sfx(scene, pos.tc.x - dir * 2, pos.tc.y, 'tfx_crescentbig', { scale: 2.6, flip: dir > 0, depth: 18 });
  sfx(scene, pos.tc.x, pos.tc.y + 4, 'tfx_crescent', { scale: 2, flip: dir > 0, depth: 18, rate: 0.8 }).setAngle(dir * 24);
  c.strike();
  hitFx(c, pos.tc.x - dir * 6, pos.tc.y, 1.5, 0xffffff);
  if (!c.missed) shockwave(scene, pos.tc.x, pos.tc.y, WIND, 60, 300);
  await sleep(scene, 170);
  await flyHome(c, 30);
}

// ---------------------------------------------------------------- Spare Battery
/** Een pixel-batterijtje (een voorwerp, geen character: dit is getekend). */
function batteryTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('tails_battery')) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x101020).fillRect(0, 2, 9, 13).fillRect(2, 0, 5, 3);
  g.fillStyle(0xd8dce8).fillRect(3, 1, 3, 2);
  g.fillStyle(0xe8a01a).fillRect(1, 3, 7, 4).fillStyle(0x3a7a2a).fillRect(1, 7, 7, 7);
  g.fillStyle(0xffd86a).fillRect(1, 3, 2, 4).fillStyle(0x7ad84a).fillRect(1, 7, 2, 7);
  g.fillStyle(0xffffff).fillRect(4, 8, 2, 2).fillRect(3, 10, 3, 1).fillRect(3, 11, 2, 2);
  g.generateTexture('tails_battery', 9, 15);
  g.destroy();
}
/** Een gewone klap, en thuis gooit hij een opgeladen batterij naar een teamgenoot. */
export async function spareBattery(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  await quickHit(c, ENDS[0]);
  await flyHome(c, 24);
  if (!c.mate) return;
  batteryTexture(scene);
  audio.sfx('ringchime', { volume: 0.5, rate: 1.2 });
  await playUntil(scene, s, 'tails_flick', 'flick_4', 400);
  const from = { x: home.x + dir * 18, y: home.y - 46 }, to = c.mate;
  const b = scene.add.image(from.x, from.y, 'tails_battery').setScale(2).setDepth(26);
  const glow = scene.add.circle(from.x, from.y, 12, LIME, 0.45).setDepth(25).setBlendMode(ADD);
  audio.sfx('whoosh', { volume: 0.6, rate: 1.2 });
  const st = { t: 0 };
  let last = 0;
  await tween(scene, {
    targets: st, t: 1, duration: 420, ease: 'Sine.easeInOut',
    onUpdate: () => {
      const x = from.x + (to.x - from.x) * st.t, y = from.y + (to.y - from.y) * st.t - Math.sin(st.t * Math.PI) * 46;
      b.setPosition(x, y).setAngle(st.t * 540);
      glow.setPosition(x, y).setScale(1 + Math.sin(st.t * 30) * 0.25);
      if (scene.time.now - last > 40) { last = scene.time.now; bolt(scene, { x, y }, { x: x + rnd(-16, 16), y: y + rnd(-14, 14) }, 1, 120, 4, LIME, 25); }
    },
  });
  b.destroy(); glow.destroy();
  audio.sfx('spinrelease', { volume: 0.5, rate: 1.4 });
  const flash = scene.add.circle(to.x, to.y, 10, 0xffffff, 0.9).setDepth(26).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; bolt(scene, to, { x: to.x + Math.cos(a) * 22, y: to.y + Math.sin(a) * 18 }, 2, 260, 5, LIME, 26); }
}

// ---------------------------------------------------------------- Copter Dive
/** Opstijgen, boven het doelwit omklappen, en met de staarten als propeller recht naar beneden. Daarna stuitert hij als bal weer omhoog. */
export async function copterDive(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const tc = c.center(c.target), at = { x: tc.x + (c.missed ? dir * 44 : 0), y: tc.y + (c.missed ? 30 : 0) };
  const p = diveFrom(c, at, 128);
  // 1. in een boog omhoog
  s.play('tails_leap');
  audio.sfx('jump', { volume: 0.6 });
  c.dust(s.x, s.y, 3);
  const wash = rotor(c, 45);
  await tween(scene, { targets: s, y: home.y - 54, x: home.x + dir * 18, duration: 190, ease: 'Quad.easeOut' });
  s.play('tails_hover');
  audio.sfx('spindash', { volume: 0.4, rate: 1.2 });
  await tween(scene, { targets: s, x: p.x, y: Math.max(p.y + 46, c.bodyHeight(s) + 12), duration: 230, ease: 'Sine.easeInOut' });
  wash();
  // 2. omklappen: een salto, en dan hangt hij schuin met zijn kop naar het doelwit en de propeller erachter
  s.play('tails_flip');
  await tween(scene, { targets: s, x: p.x - dir * 6, y: p.y + 22, duration: 130, ease: 'Quad.easeOut' });
  s.play('tails_dive').setPosition(p.x, p.y);
  aimDive(s, p.d.x, p.d.y);
  s.anims.timeScale = 1.8;
  await tween(scene, { targets: s, x: p.x - p.d.x * 12, y: p.y - p.d.y * 12, duration: 90, ease: 'Quad.easeOut' });
  // 3. naar beneden, met windringen die langs hem omhoog glijden
  audio.sfx('dash', { volume: 0.7, rate: 1.1 });
  const stop = trail(c, 14, VOLT);
  const wind = scene.time.addEvent({
    delay: 22, loop: true, callback: () => {
      const r = scene.add.ellipse(s.x - p.d.x * 34, s.y - p.d.y * 34, 36, 11).setStrokeStyle(2, WIND, 0.95).setFillStyle(0, 0).setDepth(s.depth + 1).setRotation(s.rotation);
      scene.tweens.add({ targets: r, scaleX: 1.9, x: r.x - p.d.x * 24, y: r.y - p.d.y * 24, alpha: 0, duration: 240, onComplete: () => r.destroy() });
    },
  });
  await tween(scene, { targets: s, x: at.x + p.d.x * 6, y: at.y + p.d.y * 6, duration: 130, ease: 'Quad.easeIn' });
  stop(); wind.remove();
  s.anims.timeScale = 1;
  // 4. raak
  c.strike();
  hitFx(c, tc.x, tc.y - 4, 1.5, VOLT);
  if (!c.missed) {
    sfx(scene, tc.x, c.floor + 8, 'sfx_bounce', { scale: 1.7, ground: true, rate: 1.2, depth: c.target.depth + 1 });
    shockwave(scene, tc.x, tc.y, WIND, 64, 300);
    scene.cameras.main.shake(130, 0.006);
  }
  // 5. stuiteren als bal, en naar huis
  s.setRotation(0).setPosition(s.x - dir * 12, s.y + 18).play('tails_ring');
  await tween(scene, { targets: s, x: s.x - dir * 46, y: Math.max(s.y - 46, c.bodyHeight(s) * 0.8), duration: 170, ease: 'Quad.easeOut' });
  await flyHome(c, 10);
}

// ---------------------------------------------------------------- Copter Drill
/** Als een boor: hij duikt erop en blijft draaien, steeds dieper, met vonken naar alle kanten, tot hij er dwars doorheen schiet. */
export async function copterDrill(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), at = { x: tc.x + (c.missed ? dir * 50 : 0), y: tc.y + (c.missed ? 34 : 0) };
  const p = diveFrom(c, at, 132), d = p.d;
  const light = darken(c, 0.35, 0x0a1030);
  s.play('tails_leap');
  audio.sfx('jump', { volume: 0.6 });
  c.dust(s.x, s.y, 3);
  const wash = rotor(c, 40);
  await tween(scene, { targets: s, y: home.y - 60, x: home.x + dir * 14, duration: 180, ease: 'Quad.easeOut' });
  s.play('tails_hover');
  await tween(scene, { targets: s, x: p.x, y: Math.max(p.y + 46, c.bodyHeight(s) + 12), duration: 220, ease: 'Sine.easeInOut' });
  wash();
  s.play('tails_flip');
  await tween(scene, { targets: s, y: p.y + 22, duration: 110, ease: 'Quad.easeOut' });
  s.play('tails_dive').setPosition(p.x, p.y);
  aimDive(s, d.x, d.y);
  audio.sfx('spindash', { volume: 0.9 });
  // de boorkop van wind: een kegel van witte bogen onder hem, die meedraait
  const cone = scene.add.graphics().setDepth(s.depth + 1);
  const st = { len: 8 };
  const draw = () => {
    const t = scene.time.now / 34;
    cone.clear();
    // (in de richting van de duik: van zijn schouders naar een punt voor zijn kop)
    const ang = Math.atan2(d.y, d.x);
    for (let i = 0; i < 8; i++) {
      const k = i / 8, w = 30 * (1 - k) + 2, f = -20 + k * st.len, off = Math.sin(t + i * 1.5) * 4 * (1 - k);
      cone.lineStyle(3, i % 2 ? 0xffffff : 0x9ad8ff, 0.95).beginPath();
      cone.arc(s.x + d.x * f - d.y * off, s.y + d.y * f + d.x * off, w, ang - 1.25 + Math.sin(t + i) * 0.3, ang + 1.25 + Math.sin(t + i) * 0.3).strokePath();
    }
  };
  const paint = scene.time.addEvent({ delay: 16, loop: true, callback: draw });
  scene.tweens.add({ targets: s.anims, timeScale: 2.4, duration: 260 });
  await tween(scene, { targets: [st], len: 52, duration: 260, ease: 'Quad.easeOut' });
  // erop, en blijven boren
  const stop = trail(c, 16, WIND);
  await tween(scene, { targets: s, x: at.x - d.x * 34, y: at.y - d.y * 34, duration: 110, ease: 'Quad.easeIn' });
  stop();
  const ticks = c.missed ? 0 : 8;
  for (let i = 0; i < ticks; i++) {
    audio.sfx('enemyhit', { volume: 0.35, rate: 0.9 + i * 0.07 });
    jolt(scene, target, i % 2 ? -1 : 1, 4);
    cam.shake(60, 0.003 + i * 0.0006);
    s.x += d.x * 2; s.y += d.y * 2;
    for (let k = 0; k < 5; k++) {
      // (vonken waaieren terug langs de boor)
      const a = Math.atan2(-d.y, -d.x) + (k % 2 ? 1 : -1) * rndF(0.5, 1.3), r = rnd(34, 78);
      const q = scene.add.rectangle(at.x - d.x * 8, at.y - d.y * 8, rnd(6, 14), 2, [0xffffff, VOLT, 0xff9a2a][rnd(0, 2)], 1).setDepth(19).setBlendMode(ADD).setRotation(a);
      scene.tweens.add({ targets: q, x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r, alpha: 0, duration: rnd(180, 300), ease: 'Quad.easeOut', onComplete: () => q.destroy() });
    }
    await sleep(scene, 62);
  }
  // en erdoorheen
  paint.remove();
  cone.destroy();
  s.anims.timeScale = 1;
  await tween(scene, { targets: s, x: at.x + d.x * 70, y: at.y + d.y * 70, duration: 80, ease: 'Quad.easeIn' });
  c.strike();
  if (!c.missed) {
    audio.sfx('bosshit', { volume: 0.8 });
    hitFx(c, tc.x, tc.y, 1.9, VOLT);
    sfx(scene, tc.x, c.floor + 10, 'sfx_quake', { scale: 1.9, ground: true, rate: 1.1, depth: 19 });
    shockwave(scene, tc.x, tc.y, 0xffffff, 100, 380);
    cam.flash(90, 230, 245, 255);
    cam.shake(240, 0.012);
  }
  light();
  // (hij schiet eronder vandaan en komt als bal weer omhoog)
  s.setRotation(0).setPosition(at.x - dir * 10, at.y + 40).play('tails_ring');
  await tween(scene, { targets: s, x: s.x - dir * 66, y: Math.max(s.y - 60, c.bodyHeight(s) * 0.8), duration: 230, ease: 'Quad.easeOut' });
  await flyHome(c, 8);
}

// ---------------------------------------------------------------- Air Lift
/** Hij pakt het doelwit van boven beet, zwaait er een grote slinger mee door de lucht en smijt het terug op zijn plek. */
export async function airLift(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), half = target.displayHeight * 0.5, body = c.bodyHeight(s);
  // 1. laag eropaf en erboven uitkomen
  s.play('tails_dashto');
  audio.sfx('dash', { volume: 0.7 });
  c.dust(s.x - dir * 8, s.y, 3);
  const stop = trail(c, 18, FUR);
  const grab = { x: tc.x + (c.missed ? dir * 30 : 0), y: Math.max(tc.y - half * 0.35, body * 0.9) };
  const mid = { x: (home.x + grab.x) / 2, y: Math.min(home.y, grab.y) - 8 };
  await tween(scene, { targets: s, x: mid.x, y: mid.y, duration: 150, ease: 'Sine.easeIn' });
  await tween(scene, { targets: s, x: grab.x, y: grab.y, duration: 130, ease: 'Sine.easeOut' });
  stop();
  s.play('tails_carry');
  const wash = rotor(c, 40);
  if (c.missed) { c.strike(); audio.sfx('whoosh', { volume: 0.6 }); await sleep(scene, 160); wash(); await flyHome(c, 16); return; }
  // 2. beet! eerst zakken ze samen naar beneden (zwaar...), dan zwaait hij omhoog
  audio.sfx('spikes', { volume: 0.3, rate: 1.4 });
  scene.tweens.killTweensOf(target);
  const base = { x: target.x, y: target.y }, gap = { x: s.x - target.x, y: s.y - target.y };
  scene.tweens.add({ targets: s.anims, timeScale: 2.2, duration: 200 });
  audio.sfx('spindash', { volume: 0.6, rate: 1.2 });
  const st = { t: 0 };
  await tween(scene, {
    targets: st, t: 1, duration: 760, ease: 'Sine.easeInOut',
    onUpdate: () => {
      const a = st.t * Math.PI * 2;
      target.setPosition(base.x - dir * (1 - Math.cos(a)) * 44, base.y + Math.sin(a) * 40 - st.t * 16).setAngle(dir * Math.sin(a) * 22);
      s.setPosition(target.x + gap.x, target.y + gap.y);
      if (Math.random() < 0.3) c.ghost(s, WIND);
    },
  });
  s.anims.timeScale = 1;
  await sleep(scene, 70);
  // 3. loslaten
  audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
  scene.tweens.add({ targets: s, y: Math.max(s.y - 14, body * 0.8), duration: 160, ease: 'Back.easeOut' });
  await tween(scene, { targets: target, y: base.y + 4, x: base.x, angle: 0, duration: 110, ease: 'Quad.easeIn' });
  c.strike();
  hitFx(c, tc.x, tc.y + 6, 1.5, VOLT);
  sfx(scene, tc.x, c.floor + 8, 'sfx_bounce', { scale: 2, ground: true, rate: 1.1, depth: target.depth + 1 });
  cam.shake(200, 0.01);
  await sleep(scene, 260);
  wash();
  target.setPosition(base.x, base.y);
  c.restoreTarget();
  await flyHome(c, 12);
}

// ---------------------------------------------------------------- Glove Punch
/** De vuist aan zijn ketting: van hand naar `to`. */
function chainFist(scene: Phaser.Scene, dir: number, scale: number) {
  const fist = scene.add.sprite(0, 0, 'tailsfx', 'tfx_fist_0').setScale(scale).setFlipX(dir > 0).setDepth(19);
  const links = Array.from({ length: 16 }, () => scene.add.sprite(0, 0, 'tailsfx', 'tfx_link_0').setScale(1.6).setAngle(90).setDepth(18));
  return {
    fist,
    at(a: Pt, b: Pt, sag = 0) {
      const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y), n = Math.min(links.length, Math.ceil(d / 11));
      links.forEach((l, i) => { const t = (i + 0.5) / n; l.setVisible(i < n).setPosition(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * sag); });
      fist.setPosition(b.x, b.y);
    },
    destroy() { fist.destroy(); links.forEach(l => l.destroy()); },
  };
}
/** Een bokshandschoen uit het niets, rondzwaaien aan zijn ketting, en van grote afstand vol op het doelwit. */
export async function glovePunch(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const spot = { x: Phaser.Math.Clamp(tc.x - dir * 148, 60, W - 60), y: (home.y + tc.y + c.bodyHeight(s) * 0.45) / 2 };
  // 1. naar een plek halverwege, en de handschoen tevoorschijn halen
  s.play('tails_hop');
  audio.sfx('jump', { volume: 0.5 });
  const stop = trail(c, 26, FUR), wash = rotor(c, 50);
  await tween(scene, { targets: s, x: spot.x, y: spot.y, duration: 220, ease: 'Sine.easeInOut' });
  stop();
  audio.sfx('ringchime', { volume: 0.5 });
  const out = playDone(scene, s, 'tails_summon', 700);
  scene.time.delayedCall(170, () => c.burst(s.x - dir * 14, s.y - 34, 0xff4a4a, 8));
  await out;
  // 2. rondzwaaien, steeds sneller
  s.play('tails_swing');
  for (let i = 0; i < 3; i++) {
    audio.sfx('whoosh', { volume: 0.5 + i * 0.2, rate: 0.9 + i * 0.2 });
    s.anims.timeScale = 1 + i * 0.6;
    const ring = scene.add.ellipse(s.x, s.y - 34, 84, 44).setStrokeStyle(3, i % 2 ? 0xffffff : 0xff6a5a, 0.8).setFillStyle(0, 0).setDepth(s.depth - 1).setBlendMode(ADD);
    scene.tweens.add({ targets: ring, scale: 1.45, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
    await sleep(scene, 230 - i * 55);
  }
  s.anims.timeScale = 1;
  // 3. en los: de vuist schiet aan zijn ketting naar het doelwit
  void playUntil(scene, s, 'tails_jab', 'jab_3', 300).then(() => { if (s.anims.currentAnim?.key === 'tails_jab') s.anims.pause(); });
  await sleep(scene, 60);
  audio.sfx('spinrelease', { volume: 0.8 });
  const hand = { x: s.x + dir * 38, y: s.y - 38 }, hit = { x: tc.x - dir * 8 + (c.missed ? dir * 70 : 0), y: tc.y + (c.missed ? 26 : 0) };
  const ch = chainFist(scene, dir, 2.2), st = { t: 0 };
  ch.at(hand, hand);
  cam.shake(80, 0.004);
  await tween(scene, {
    targets: st, t: 1, duration: 120, ease: 'Quad.easeIn',
    onUpdate: () => { ch.fist.setScale(2.2 + st.t * 1.2); ch.at(hand, { x: hand.x + (hit.x - hand.x) * st.t, y: hand.y + (hit.y - hand.y) * st.t }, 6); },
  });
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 1, rate: 0.8 });
    boing(scene, hit.x + dir * 6, hit.y, 1.2);
    cam.shake(240, 0.012);
    cam.flash(60, 255, 220, 200);
    // (de vuist deukt in en veert na)
    scene.tweens.add({ targets: ch.fist, scaleX: 2.4, scaleY: 4.3, duration: 60, yoyo: true });
  } else audio.sfx('whoosh', { volume: 0.7 });
  await sleep(scene, 170);
  // 4. de ketting trekt hem terug
  await tween(scene, {
    targets: st, t: 0, duration: 190, ease: 'Back.easeIn',
    onUpdate: () => { ch.fist.setScale(2 + Math.max(0, st.t) * 1.4); ch.at(hand, { x: hand.x + (hit.x - hand.x) * st.t, y: hand.y + (hit.y - hand.y) * st.t }, 14); },
  });
  ch.destroy();
  c.burst(hand.x, hand.y, 0xff4a4a, 8);
  wash();
  await flyHome(c, 26);
}

// ---------------------------------------------------------------- Power Glove
/** Hij wijst naar de grond: daar komt een reuzenhandschoen op een veer uit, recht onder het doelwit. */
export async function powerGlove(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), gx = tc.x + (c.missed ? dir * 46 : 0), gy = c.floor + 4;
  const light = darken(c, 0.4, 0x200a0a);
  // 1. door de knieen, en een knop indrukken
  await playUntil(scene, s, 'tails_call', 'call_2', 400);
  s.anims.pause();
  audio.sfx('confirm2', { volume: 0.7 });
  c.dust(s.x, s.y, 3);
  // 2. de grond rommelt, de put gaat open en er bolt iets roods op
  const shut = hole(scene, gx, gy, 54, target.depth - 1);
  audio.sfx('spindash', { volume: 0.8, rate: 0.7 });
  const glove = scene.add.sprite(gx, gy + 2, 'tailsfx', 'tfx_spring_0').setOrigin(0.5, 1).setScale(1.6).setDepth(target.depth + 1);
  for (let i = 0; i < 4; i++) {
    cam.shake(120, 0.002 + i * 0.0015);
    c.dust(gx + rnd(-16, 16), gy, 2);
    scene.tweens.add({ targets: glove, scaleX: 2 + i * 0.45, scaleY: 1.3 + i * 0.5, duration: 60, yoyo: i < 3 });
    await sleep(scene, 125);
  }
  // 3. BOING
  s.anims.resume();
  audio.sfx('spinrelease', { volume: 1, rate: 0.8 });
  audio.sfx('explosion', { volume: 0.5 });
  // (zo groot als er ruimte is tot de bovenkant van het beeld)
  const big = Phaser.Math.Clamp((gy - 12) / 48, 2.4, 3.4);
  glove.setScale(big).play('tfx_spring');
  cam.shake(380, 0.015);
  if (!c.missed) {
    scene.tweens.killTweensOf(target);
    const base = { x: target.x, y: target.y };
    c.strike();
    boing(scene, gx, tc.y - 6, 1.7);
    cam.flash(90, 255, 230, 210);
    void tween(scene, { targets: target, y: -50, angle: dir * 200, duration: 230, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: glove, scaleY: big * 1.14, scaleX: big * 0.86, duration: 80, yoyo: true, repeat: 2 });
    await sleep(scene, 470);
    glove.play('tfx_springaway');
    glove.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => glove.destroy());
    shut();
    // 4. en wat omhoog gaat... (de worp is hier soms nog bezig)
    scene.tweens.killTweensOf(target);
    target.setPosition(base.x, -50).setAngle(0);
    s.play('tails_cheer');
    audio.sfx('whoosh', { volume: 0.7, rate: 0.7 });
    await tween(scene, { targets: target, y: base.y, duration: 190, ease: 'Quad.easeIn' });
    audio.sfx('punch', { volume: 0.8, rate: 0.7 });
    sfx(scene, tc.x, c.floor + 8, 'sfx_bounce', { scale: 2, ground: true, depth: target.depth + 1 });
    cam.shake(200, 0.01);
    scene.tweens.add({ targets: target, scaleY: target.scaleY * 0.7, duration: 70, yoyo: true });
    stars(scene, tc.x, tc.y - 10, 5);
    light();
    await sleep(scene, 380);
    c.restoreTarget();
  } else {
    c.strike();
    await sleep(scene, 380);
    glove.play('tfx_springaway');
    glove.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => glove.destroy());
    shut(); light();
    await sleep(scene, 240);
  }
  s.setPosition(home.x, home.y);
}

// ---------------------------------------------------------------- Dummy Ring
/** Een heel gewone ring... die het doelwit oppakt. ZAP. */
export async function dummyRing(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), spot = { x: tc.x - dir * (c.missed ? -50 : 8), y: tc.y };
  // 1. met een boogje erheen gooien
  await playUntil(scene, s, 'tails_flick', 'flick_4', 420);
  audio.sfx('ringcollect', { volume: 0.5 });
  const from = { x: home.x + dir * 20, y: home.y - 48 };
  const ring = scene.add.sprite(from.x, from.y, 'ui', 'ring_0').setScale(1.6).setDepth(19).play('ring_spin');
  const st = { t: 0 };
  let last = 0;
  await tween(scene, {
    targets: st, t: 1, duration: 460, ease: 'Sine.easeInOut',
    onUpdate: () => {
      ring.setPosition(from.x + (spot.x - from.x) * st.t, from.y + (spot.y - from.y) * st.t - Math.sin(st.t * Math.PI) * 52);
      if (scene.time.now - last > 60) {
        last = scene.time.now;
        const sp = scene.add.sprite(ring.x, ring.y, 'ui', 'sparkle_0').setDepth(18).play('sparkle');
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
      }
    },
  });
  // 2. hij blijft hangen, glimt onschuldig... en flikkert
  audio.sfx('ringchime', { volume: 0.7, rate: 1.2 });
  scene.tweens.add({ targets: ring, scale: 2.4, duration: 130, yoyo: true });
  await sleep(scene, 260);
  for (let i = 0; i < 5; i++) { if (i % 2) ring.clearTint(); else ring.setTintFill(i % 4 ? 0x9a5aff : 0xffffff); bolt(scene, ring, { x: ring.x + rnd(-24, 24), y: ring.y + rnd(-24, 24) }, 2, 110, 6); await sleep(scene, 46); }
  ring.destroy();
  if (c.missed) { c.strike(); ballPop(scene, spot.x, spot.y, 2); audio.sfx('explosion2', { volume: 0.4 }); await sleep(scene, 260); return; }
  // 3. onder stroom
  const light = darken(c, 0.5);
  const b = ball(scene, tc.x, tc.y, 0.8, target.depth + 1).setAlpha(0.85);
  scene.tweens.add({ targets: b, scale: 3.6, duration: 170, ease: 'Back.easeOut' });
  const off = electrify(c, 34);
  audio.sfx('laser', { volume: 0.55, rate: 1.7 });
  c.strike();
  for (let i = 0; i < 6; i++) { jolt(scene, target, i % 2 ? 1 : -1, 4); cam.shake(70, 0.007); await sleep(scene, 80); }
  off(); light(); b.destroy();
  ballPop(scene, tc.x, tc.y, 3.4);
  audio.sfx('explosion2', { volume: 0.5 });
  stars(scene, tc.x, tc.y - 14, 6);
  // (rookpluimpjes)
  for (let i = 0; i < 5; i++) {
    const p = scene.add.circle(tc.x + rnd(-14, 14), tc.y + rnd(-14, 6), rnd(3, 6), 0x4a4a5a, 0.7).setDepth(18);
    scene.tweens.add({ targets: p, y: p.y - rnd(26, 46), scale: 1.8, alpha: 0, duration: rnd(480, 720), onComplete: () => p.destroy() });
  }
  await playDone(scene, s, 'tails_cheer', 900);
}

// ---------------------------------------------------------------- Magic Hand
/** Een knip met de vingers, en uit een put komt een reuzenhand die het doelwit een tik geeft en zijn verhoogde stats meeneemt. */
export async function magicHand(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), hx = tc.x - dir * 42, hy = c.floor + 8;
  const light = darken(c, 0.4, 0x10081c);
  await playUntil(scene, s, 'tails_flick', 'flick_5', 480);
  audio.sfx('confirm2', { volume: 0.8 });
  powerUp(scene, s, GOLD);
  // 1. de put gaat open, de hand komt omhoog en mikt
  const shut = hole(scene, hx, hy, 62, 18);
  audio.sfx('spindash', { volume: 0.5, rate: 0.8 });
  await sleep(scene, 130);
  const hand = scene.add.sprite(hx, hy + 2, 'tailsfx').setOrigin(0.5, 1).setScale(3.2).setFlipX(dir > 0).setDepth(19).play('tfx_handup');
  cam.shake(200, 0.004);
  await new Promise<void>(r => { hand.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => r()); scene.time.delayedCall(700, () => r()); });
  for (let i = 0; i < 3; i++) { scene.tweens.add({ targets: hand, x: hx - dir * 3, duration: 30, yoyo: true }); await sleep(scene, 62); }
  // 2. TIK
  hand.play('tfx_handflick');
  audio.sfx('crit', { volume: 0.5, rate: 1.1 });
  c.strike();
  if (!c.missed) {
    hitFx(c, tc.x - dir * 4, tc.y, 1.9, 0xffffff);
    shockwave(scene, tc.x, tc.y, GOLD, 80, 320);
    cam.shake(200, 0.011);
    // 3. zijn kracht springt eruit als gouden pijltjes, en de hand plukt ze uit de lucht
    const loot = Array.from({ length: 6 }, (_, i) => {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      const p = scene.add.triangle(tc.x, tc.y, 0, 12, 7, 0, 14, 12, GOLD).setStrokeStyle(2, 0x7a3a00).setDepth(20);
      scene.tweens.add({ targets: p, x: tc.x + Math.cos(a) * 46, y: Math.max(14, tc.y + Math.sin(a) * 46), duration: 240, ease: 'Quad.easeOut' });
      return p;
    });
    await sleep(scene, 330);
    audio.sfx('ringcollect', { volume: 0.6 });
    const palm = { x: hx + dir * 10, y: hy - 64 };
    await Promise.all(loot.map(async (p, i) => { await sleep(scene, i * 28); await tween(scene, { targets: p, x: palm.x, y: palm.y, scale: 0.4, duration: 150, ease: 'Quad.easeIn' }); p.destroy(); }));
    const glow = scene.add.circle(palm.x, palm.y, 14, GOLD, 0.8).setDepth(20).setBlendMode(ADD);
    scene.tweens.add({ targets: glow, scale: 2, alpha: 0, duration: 260, onComplete: () => glow.destroy() });
  } else { audio.sfx('whoosh', { volume: 0.7 }); await sleep(scene, 260); }
  // 4. terug de put in
  hand.play('tfx_handaway');
  await sleep(scene, 170);
  hand.destroy(); shut(); light();
  audio.sfx('whoosh', { volume: 0.4, rate: 1.4 });
  await sleep(scene, 160);
}

/** Magic Hand, na de wissel: de hand komt naast de teamgenoot omhoog en geeft de gestolen kracht. */
export async function magicGift(scene: Phaser.Scene, s: Sprite, body: number) {
  const x = s.x - 44, y = s.y + 8;
  const shut = hole(scene, x, y, 54, s.depth - 1);
  await sleep(scene, 110);
  const hand = scene.add.sprite(x, y + 2, 'tailsfx').setOrigin(0.5, 1).setScale(2.6).setFlipX(true).setDepth(s.depth + 1).play('tfx_handup');
  const orb = scene.add.circle(x + 6, y - 60, 7, GOLD, 0.95).setDepth(s.depth + 2).setBlendMode(ADD).setScale(0);
  scene.tweens.add({ targets: orb, scale: 1.3, duration: 260, delay: 200, ease: 'Back.easeOut' });
  await sleep(scene, 480);
  hand.play('tfx_handflick');
  audio.sfx('ringchime', { volume: 1 });
  await tween(scene, { targets: orb, x: s.x, y: s.y - body * 0.5, duration: 130, ease: 'Quad.easeIn' });
  orb.destroy();
  powerUp(scene, s, GOLD);
  shockwave(scene, s.x, s.y - body * 0.5, GOLD, 60, 340);
  await sleep(scene, 130);
  hand.play('tfx_handaway');
  scene.time.delayedCall(190, () => { hand.destroy(); shut(); });
}

// ---------------------------------------------------------------- Thunder Shoot (ultimate)
/** Drie energieballen zetten het doelwit klem in een driehoek van bliksem, en dan schiet Tails er zelf als bliksemschicht doorheen. */
export async function thunderShoot(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), mid = { x: tc.x + (c.missed ? dir * 40 : 0), y: tc.y };
  const facing = s.flipX;
  const light = darken(c, 0.72);
  // 1. omhoog, en het handkanon eruit
  s.play('tails_leap');
  audio.sfx('jump', { volume: 0.7 });
  c.dust(s.x, s.y, 4);
  const air = { x: home.x + dir * 30, y: Math.max(home.y - 64, c.bodyHeight(s) + 40) };
  await tween(scene, { targets: s, x: air.x, y: air.y, duration: 260, ease: 'Quad.easeOut' });
  const bob = scene.tweens.add({ targets: s, y: air.y - 5, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const wash = rotor(c, 60);
  await playDone(scene, s, 'tails_airgun', 400);
  // 2. drie schoten: de ballen blijven om het doelwit heen hangen
  const spots = [-90, 30, 150].map(d => { const a = Phaser.Math.DegToRad(d); return { x: mid.x + Math.cos(a) * 58, y: Math.max(14, mid.y + Math.sin(a) * 46) }; });
  const balls: Sprite[] = [];
  for (const [i, p] of spots.entries()) {
    const muzzle = { x: s.x + dir * 34, y: s.y - 28 };
    s.play('tails_airfire');
    audio.sfx('laser', { volume: 0.5, rate: 1.5 + i * 0.15 });
    cam.shake(70, 0.005);
    const b = ball(scene, muzzle.x, muzzle.y, 1.2);
    balls.push(b);
    sfx(scene, muzzle.x, muzzle.y, 'tfx_ballout', { scale: 1.6, depth: 18 });
    bolt(scene, muzzle, p, 2, 180, 14);
    scene.tweens.add({ targets: b, x: p.x, y: p.y, scale: 1.7, duration: 150, ease: 'Quad.easeOut' });
    await sleep(scene, 175);
  }
  // 3. de driehoek sluit: bliksem van bal naar bal
  const net = scene.add.graphics().setDepth(17).setBlendMode(ADD);
  const weave = scene.time.addEvent({
    delay: 45, loop: true, callback: () => {
      net.clear();
      balls.forEach((b, i) => { const n = balls[(i + 1) % balls.length]; drawBolt(net, b.x, b.y, n.x, n.y, 7, 3); if (Math.random() < 0.6) drawBolt(net, b.x, b.y, mid.x, mid.y, 8, 1); });
    },
  });
  const off = electrify(c, 26);
  audio.sfx('beamcharge', { volume: 0.8, rate: 1.4 });
  // 4. het kanon weg, oprollen, en zelf onder stroom
  bob.remove();
  s.play('tails_ring');
  const aura = ball(scene, s.x, s.y - 30, 0.6, s.depth - 1);
  scene.tweens.add({ targets: aura, scale: 2.6, duration: 460, ease: 'Quad.easeIn' });
  scene.tweens.add({ targets: s.anims, timeScale: 2.6, duration: 460 });
  for (let i = 0; i < 8; i++) {
    s.setTintFill(i % 2 ? VOLT : 0xffffff);
    const a = rndF(0, Math.PI * 2);
    bolt(scene, { x: s.x, y: s.y - 30 }, { x: s.x + Math.cos(a) * 46, y: s.y - 30 + Math.sin(a) * 36 }, 2, 120, 7);
    await sleep(scene, 58);
  }
  wash();
  // 5. VUUR: zigzag langs de ballen, dwars door het midden
  cam.flash(110, 255, 250, 180);
  audio.sfx('explosion2', { volume: 0.7 });
  const path = [...spots, mid];
  let from: Pt = { x: s.x, y: s.y - 30 };
  for (const [i, p] of path.entries()) {
    bolt(scene, from, p, 7, 300, 10);
    aura.setPosition(p.x, p.y);
    s.setPosition(p.x, p.y + 30);
    c.ghost(s, VOLT);
    audio.sfx('enemyhit', { volume: 0.5, rate: 1 + i * 0.12 });
    if (i < balls.length) ballPop(scene, balls[i].x, balls[i].y, 2);
    cam.shake(60, 0.008);
    await sleep(scene, 62);
    from = p;
  }
  // 6. de grote inslag
  weave.remove(); net.destroy(); off();
  balls.forEach(b => b.destroy()); aura.destroy();
  s.setAlpha(0).clearTint();
  s.anims.timeScale = 1;
  c.strike();
  if (!c.missed) {
    cam.flash(200, 255, 252, 210);
    cam.shake(420, 0.016);
    audio.sfx('bosshit', { volume: 0.9 });
    audio.sfx('explosion', { volume: 0.7 });
    ballPop(scene, tc.x, tc.y, 4);
    for (let i = 0; i < 4; i++) scene.time.delayedCall(i * 80, () => { skyBolt(scene, tc.x + rnd(-14, 14), tc.y + 10, 8 - i, 240); fxOnce(scene, tc.x + rnd(-20, 20), tc.y + rnd(-16, 14), 'fx_burst', 1.5, 18); });
    target.setTintFill(VOLT);
    scene.time.delayedCall(120, () => target.clearTint());
  }
  light(420);
  await sleep(scene, 260);
  // 7. hij rolt er aan de andere kant uit en vliegt naar huis
  s.setPosition(mid.x - dir * 20, Math.max(mid.y - 10, c.bodyHeight(s))).setFlipX(facing).setAlpha(1);
  await flyHome(c, 30);
}

// ---------------------------------------------------------------- Thunder Cannon (ultimate)
/** Het handkanon op vol vermogen: een energiebal zo groot als Tails zelf, die het doelwit opslokt en dan ontploft. */
export async function thunderCannon(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const light = darken(c, 0.8, 0x04040f);
  // 1. schrap zetten en het kanon eruit
  audio.sfx('ringchime', { volume: 0.6, rate: 0.8 });
  await playDone(scene, s, 'tails_gunout', 600);
  s.play('tails_gunhold');
  const muzzle = () => ({ x: s.x + dir * 46, y: s.y - 32 });
  // 2. opladen: de bal groeit en groeit, alles trilt
  const m0 = muzzle();
  const b = ball(scene, m0.x + dir * 4, m0.y, 0.4, 18), halo = scene.add.circle(m0.x, m0.y, 12, VOLT, 0.2).setDepth(16).setBlendMode(ADD);
  audio.sfx('beamcharge', { volume: 0.9, rate: 1 });
  const st = { k: 0 };
  let last = 0;
  await tween(scene, {
    targets: st, k: 1, duration: 1050, ease: 'Quad.easeIn',
    onUpdate: () => {
      const k = st.k, m = muzzle(), r = 12 * (0.5 + k * 3.4);
      s.x = home.x + (Math.random() - 0.5) * 3 * k;
      b.setScale(0.5 + k * 3.4 + Math.sin(scene.time.now / 24) * 0.12 * (1 + k)).setPosition(m.x + dir * r * 0.75, m.y - r * 0.25);
      halo.setPosition(b.x, b.y).setScale(1 + k * 5.4 + Math.sin(scene.time.now / 40) * 0.3);
      if (scene.time.now - last < 34) return;
      last = scene.time.now;
      const a = rndF(0, Math.PI * 2), far = rnd(70, 120);
      const l = scene.add.rectangle(b.x + Math.cos(a) * far, b.y + Math.sin(a) * far, rnd(10, 26), 2, rnd(0, 1) ? VOLT : 0xffffff, 0.95).setRotation(a).setDepth(17).setBlendMode(ADD);
      scene.tweens.add({ targets: l, x: b.x, y: b.y, scaleX: 0.2, duration: 190, ease: 'Quad.easeIn', onComplete: () => l.destroy() });
      if (Math.random() < 0.3 + k * 0.5) bolt(scene, b, { x: b.x + rnd(-60, 60), y: home.y + rnd(-2, 6) }, 1 + Math.round(k * 2), 130, 9);
      cam.shake(40, 0.001 + k * 0.006);
    },
  });
  await sleep(scene, 90);
  // 3. VUUR: de terugslag duwt hem over de grond
  s.play('tails_gunfire');
  audio.sfx('laser', { volume: 1, rate: 0.75 });
  audio.sfx('explosion', { volume: 0.8, rate: 0.8 });
  cam.flash(130, 255, 252, 200);
  cam.shake(300, 0.014);
  scene.tweens.add({ targets: s, x: home.x - dir * 34, duration: 320, ease: 'Cubic.easeOut' });
  for (let i = 0; i < 4; i++) scene.time.delayedCall(i * 50, () => c.dust(s.x + dir * 10, s.y, 2));
  shockwave(scene, b.x, b.y, 0xffffff, 80, 300);
  const from = { x: b.x, y: b.y }, aim = { x: tc.x + (c.missed ? dir * 120 : 0), y: tc.y - (c.missed ? 60 : 0) };
  let ring = 0;
  await tween(scene, {
    targets: [b, halo], x: aim.x, y: aim.y, duration: 230, ease: 'Quad.easeIn',
    onUpdate: () => { if (scene.time.now - ring > 38) { ring = scene.time.now; shockwave(scene, b.x, b.y, VOLT, 40, 260); bolt(scene, from, b, 3, 130, 16); } },
  });
  // 4. de bal slokt hem op
  if (!c.missed) {
    const off = electrify(c, 46);
    scene.tweens.add({ targets: b, scale: 5.2, duration: 460, ease: 'Sine.easeOut' });
    b.setAlpha(0.82);
    for (let i = 0; i < 7; i++) {
      jolt(scene, target, i % 2 ? 1 : -1, 6);
      cam.shake(70, 0.009);
      audio.sfx('enemyhit', { volume: 0.4, rate: 0.8 + i * 0.08 });
      const a = rndF(0, Math.PI * 2);
      bolt(scene, b, { x: tc.x + Math.cos(a) * 150, y: tc.y + Math.sin(a) * 110 }, 3, 150, 14);
      await sleep(scene, 68);
    }
    off();
    // 5. alles trekt samen in een punt... en dan ontploft het
    await tween(scene, { targets: [b, halo], scale: 0.2, duration: 110, ease: 'Quad.easeIn' });
    await sleep(scene, 70);
  }
  b.destroy(); halo.destroy();
  c.strike();
  if (!c.missed) {
    cam.flash(320, 255, 255, 235);
    cam.shake(620, 0.02);
    audio.sfx('bosshit', { volume: 1 });
    audio.sfx('bigexplosion', { volume: 0.8 });
    ballPop(scene, tc.x, tc.y, 6);
    for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 90, () => shockwave(scene, tc.x, tc.y, i % 2 ? 0xffffff : VOLT, 150 + i * 40, 480));
    for (let i = 0; i < 6; i++) scene.time.delayedCall(i * 60, () => { skyBolt(scene, tc.x + (i - 2.5) * 22, c.floor, 9 - i, 260); fxOnce(scene, tc.x + rnd(-34, 34), tc.y + rnd(-24, 22), 'fx_burst', 2, 19); });
  }
  light(500);
  await sleep(scene, 420);
  // 6. kanon weg, en terug naar zijn plek
  void tween(scene, { targets: s, x: home.x, duration: 260, ease: 'Sine.easeInOut' });
  await playDone(scene, s, 'tails_gunaway', 400);
  s.setPosition(home.x, home.y);
  if (!c.missed) await playDone(scene, s, 'tails_cheer', 800);
}

// ---------------------------------------------------------------- Thunder Field (ultimate)
/** waar de robotmuisjes staan, vanaf het midden van het doelwit */
const POSTS = [-46, 46];

/** Tails gooit robotmuisjes; die rennen naar het doelwit, gaan eromheen staan en maken er een kooi van bliksem van. */
export async function thunderField(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), gy = c.floor + 8;
  const light = darken(c, 0.6);
  // 1. drie muisjes: hop, hop, hop
  const posts = [{ x: tc.x - 46, d: 1 }, { x: tc.x + 46, d: -1 }, { x: tc.x - dir * 4, d: dir }];
  const mice: Sprite[] = [];
  const runs: Promise<void>[] = [];
  for (const [i, p] of posts.entries()) {
    await playUntil(scene, s, 'tails_airflick', 'airflick_4', 320);
    audio.sfx('cheese', { volume: 0.5, rate: 1.1 + i * 0.12 });
    const from = { x: home.x + dir * 24, y: home.y - 34 };
    sfx(scene, from.x, from.y + 14, 'tfx_mousein', { scale: 1.8, ground: true, depth: 19 });
    runs.push((async () => {
      await sleep(scene, 130);
      const m = scene.add.sprite(from.x, from.y + 14, 'tailsfx').setOrigin(0.5, 1).setScale(2).setFlipX(dir > 0).setDepth(i === 2 ? target.depth - 1 : target.depth + 1).play('tfx_mouse');
      mice.push(m);
      // (in drie hupjes erheen)
      const hops = 3;
      for (let h = 0; h < hops; h++) {
        const a = { x: m.x, y: m.y }, k = (h + 1) / hops, b = { x: from.x + (p.x - from.x) * k, y: from.y + 14 + (gy - from.y - 14) * k }, st = { t: 0 };
        await tween(scene, { targets: st, t: 1, duration: 150, ease: 'Linear', onUpdate: () => m.setPosition(a.x + (b.x - a.x) * st.t, a.y + (b.y - a.y) * st.t - Math.sin(st.t * Math.PI) * 24) });
        c.dust(m.x, m.y, 1);
        audio.sfx('cursormove', { volume: 0.35, rate: 1.2 + h * 0.15 });
      }
      m.setFlipX(p.d > 0).anims.timeScale = 0.4;
    })());
    await sleep(scene, 60);
  }
  await Promise.all(runs);
  // 2. Tails wijst: STROOM AAN
  await playUntil(scene, s, 'tails_call', 'call_4', 420);
  audio.sfx('confirm2', { volume: 0.8 });
  audio.sfx('beamcharge', { volume: 0.7, rate: 1.8 });
  const orbs = mice.map(m => ball(scene, m.x, m.y - 34, 0.2, 18));
  scene.tweens.add({ targets: orbs, scale: 0.9, duration: 200, ease: 'Back.easeOut' });
  mice.forEach(m => bolt(scene, { x: m.x, y: m.y - 26 }, { x: m.x, y: m.y - 40 }, 2, 200, 3, LIME));
  await sleep(scene, 260);
  // 3. zuilen van bliksem, en een kooi ertussen
  cam.flash(130, 255, 255, 200);
  audio.sfx('laser', { volume: 0.8, rate: 1.1 });
  const cage = scene.add.graphics().setDepth(18).setBlendMode(ADD);
  const draw = scene.time.addEvent({
    delay: 42, loop: true, callback: () => {
      cage.clear();
      for (const o of orbs) drawBolt(cage, o.x, -6, o.x, o.y, 7, 3, rnd(0, 1) ? VOLT : LIME);
      if (orbs.length > 1) for (let i = 0; i < 4; i++) { const y = tc.y - 40 + i * 24 + rnd(-4, 4); drawBolt(cage, orbs[0].x, y, orbs[1].x, y + rnd(-8, 8), 6, 2, i % 2 ? VOLT : LIME); }
    },
  });
  const off = electrify(c, 34, LIME);
  for (let i = 0; i < 6; i++) { if (!c.missed) jolt(scene, target, i % 2 ? 1 : -1, 5); cam.shake(80, 0.007); audio.sfx('enemyhit', { volume: 0.35, rate: 1 + i * 0.07 }); await sleep(scene, 85); }
  off();
  // 4. de klap, en de palen blijven staan (zie thunderPoles)
  c.strike();
  if (!c.missed) {
    cam.flash(160, 250, 255, 210);
    cam.shake(320, 0.014);
    audio.sfx('bosshit', { volume: 0.8 });
    audio.sfx('explosion2', { volume: 0.6 });
    for (let i = 0; i < 3; i++) skyBolt(scene, tc.x + (i - 1) * 26, tc.y + 12, 7, 260);
    shockwave(scene, tc.x, tc.y, LIME, 120, 440);
  }
  await sleep(scene, 160);
  draw.remove();
  scene.tweens.add({ targets: cage, alpha: 0, duration: 200, onComplete: () => cage.destroy() });
  light(420);
  // (de blijvende palen nemen het over zodra de move klaar is)
  scene.time.delayedCall(c.missed ? 200 : 820, () => [...mice, ...orbs].forEach(o => scene.tweens.add({ targets: o, alpha: 0, duration: 160, onComplete: () => o.destroy() })));
  await playDone(scene, s, 'tails_cheer', 800);
}

/** Thunder Field zolang het duurt: twee robotmuisjes met een energiebal boven hun kop, en af en toe een schicht ertussen. */
export function thunderPoles(scene: Phaser.Scene, depth: number, old: Phaser.GameObjects.Container | undefined, clock: number, spot: Pt) {
  const c = old ?? scene.add.container(0, 0);
  if (!old) {
    const arc = scene.add.graphics().setBlendMode(ADD);
    c.add(arc);
    for (const [i, x] of POSTS.entries()) {
      const m = scene.add.sprite(x, 0, 'tailsfx').setOrigin(0.5, 1).setScale(2).setFlipX(i === 0).play({ key: 'tfx_mouse', timeScale: 0.4 });
      const o = scene.add.sprite(x, -34, 'tailsfx').setScale(0.9).play({ key: 'tfx_ball', startFrame: i * 4 });
      c.add([m, o]);
    }
    c.setData('arc', arc).setData('next', 0).setAlpha(0);
    scene.tweens.add({ targets: c, alpha: 1, duration: 200 });
  }
  c.setPosition(spot.x, spot.y + 8).setDepth(depth);
  if (clock > (c.getData('next') as number)) {
    const arc = c.getData('arc') as Phaser.GameObjects.Graphics, on = Math.random() < 0.55;
    arc.clear();
    if (on) { const y = -34 + rnd(-3, 3); drawBolt(arc, POSTS[0], y, POSTS[1], y + rnd(-6, 6), 6, 2, rnd(0, 1) ? VOLT : LIME); }
    c.setData('next', clock + (on ? 70 : rnd(160, 460)));
  }
  return c;
}

/** Thunder Field, einde van de beurt: de palen geven een schok. */
export async function fieldZap(scene: Phaser.Scene, s: Sprite, at: Pt, x0: number) {
  audio.sfx('laser', { volume: 0.4, rate: 1.9 });
  for (let i = 0; i < 5; i++) {
    s.setTintFill(i % 2 ? 0x1a1030 : VOLT);
    for (const x of POSTS) bolt(scene, { x: x0 + x, y: at.y + rnd(-6, 12) }, { x: at.x + rnd(-8, 8), y: at.y + rnd(-10, 10) }, 3, 120, 8, i % 2 ? LIME : VOLT);
    await sleep(scene, 62);
  }
  s.clearTint();
  scene.cameras.main.shake(120, 0.005);
}
