// ---------------------------------------------------------------------------
// Alle moves van Cream en Cheese: haar gewone moves (Attack, Chao Attack, Chao Cheer, Chao Blessing) en de Move Upgrades
// (docs/design/move-upgrades.md). Alleen beeld en geluid; schade, heling en stats doet de BattleScene.
// Sprites: 'creamkit' (tools/build_cream_moves.py): Cream, Cheese als komeet en als tornado, en de Chao in vier kleuren.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { sparks, type Sprite } from './chaosMoves';
import { fxOnce, hearts, shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, kit, stars, trail } from './moveFx';

const W = 480, H = 270, ADD = Phaser.BlendModes.ADD;
const SKY = 0x7adfff, PEACH = 0xffc08a, LEAF = 0x7cf07c, GOLD = 0xffe14a, ROSE = 0xff8fc8;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
const K = kit('creamkit');
type Pt = { x: number; y: number };
type Colour = 'pink' | 'red' | 'blue' | 'orange';
const COLOURS: Colour[] = ['pink', 'blue', 'orange', 'red'];
const TINT: Record<Colour, number> = { pink: 0xff9ad0, red: 0xff6a4a, blue: 0x6a9aff, orange: 0xffb84a };

// ---------------------------------------------------------------- bouwstenen
/** Cheese (of een andere Chao) verschijnt in een witte flits. */
function appear(scene: Phaser.Scene, x: number, y: number, anim = 'chz_fly', o: { scale?: number; depth?: number; flip?: boolean; ground?: boolean } = {}) {
  const p = scene.add.circle(x, y - (o.ground ? 16 : 0), 16, 0xffffff, 0.95).setDepth((o.depth ?? 19) + 1);
  scene.tweens.add({ targets: p, scale: 1.7, alpha: 0, duration: 220, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  audio.sfx('cheese', { volume: 0.5 });
  const c = K.loop(scene, x, y, anim, { scale: 0.4, depth: o.depth ?? 19, flip: o.flip, ground: o.ground });
  scene.tweens.add({ targets: c, scale: o.scale ?? 2, duration: 170, ease: 'Back.easeOut' });
  return c;
}
function vanish(scene: Phaser.Scene, o: Sprite) {
  const p = scene.add.circle(o.x, o.y - (o.originY > 0.6 ? 14 : 0), 12, 0xffffff, 0.8).setDepth(o.depth);
  scene.tweens.add({ targets: p, scale: 1.5, alpha: 0, duration: 200, onComplete: () => p.destroy() });
  scene.tweens.add({ targets: o, scale: 0, duration: 130, onComplete: () => o.destroy() });
}
/** Vliegen langs een boog, met een spoor van sterretjes. */
function arc(scene: Phaser.Scene, o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, to: Pt, high: number, ms: number, color = SKY, ease = 'Sine.easeInOut') {
  const a = { x: o.x, y: o.y }, mid = { x: (a.x + to.x) / 2, y: Math.min(a.y, to.y) - high }, st = { t: 0 };
  let last = 0;
  return tween(scene, { targets: st, t: 1, duration: ms, ease, onUpdate: () => {
    const t = st.t, u = 1 - t;
    o.setPosition(u * u * a.x + 2 * u * t * mid.x + t * t * to.x, u * u * a.y + 2 * u * t * mid.y + t * t * to.y);
    if (scene.time.now - last > 22) {
      last = scene.time.now;
      const p = scene.add.image(o.x + rnd(-5, 5), o.y + rnd(-5, 5), 'star').setTint(color).setDepth(17).setScale(rndF(0.6, 1.1)).setBlendMode(ADD);
      scene.tweens.add({ targets: p, alpha: 0, scale: 0.1, duration: 320, onComplete: () => p.destroy() });
    }
  } });
}
/** Een bloemetje: vijf blaadjes en een hartje. */
function flower(scene: Phaser.Scene, x: number, y: number, color: number, size = 1) {
  const c = scene.add.container(x, y).setDepth(19).setScale(size);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.add(scene.add.circle(Math.cos(a) * 5, Math.sin(a) * 5, 4, color).setStrokeStyle(1, 0x5a2a3a, 0.6)); }
  c.add(scene.add.circle(0, 0, 3, GOLD));
  return c;
}
const PETALS = [0xff8fc8, 0xffffff, 0xffc04a, 0xff6a6a, 0xc8a0ff];
/** Blaadjes die uit elkaar spatten en wegdwarrelen. */
function petals(scene: Phaser.Scene, x: number, y: number, n: number, r = 60) {
  for (let i = 0; i < n; i++) {
    const a = rndF(0, Math.PI * 2), d = rndF(0.3, 1) * r, p = scene.add.ellipse(x, y, rnd(5, 8), rnd(3, 5), PETALS[i % PETALS.length]).setDepth(19).setRotation(a);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7, rotation: a + rndF(2, 6), duration: rnd(240, 400), ease: 'Cubic.easeOut' });
    scene.tweens.add({ targets: p, y: `+=${rnd(20, 50)}`, x: `+=${rnd(-20, 20)}`, alpha: 0, delay: 360, duration: rnd(500, 800), onComplete: () => p.destroy() });
  }
}
/** Een muzieknoot. */
function note(scene: Phaser.Scene, x: number, y: number, color: number) {
  const c = scene.add.container(x, y).setDepth(19), dbl = Math.random() < 0.5;
  c.add([scene.add.ellipse(-3, 5, 7, 5, color).setRotation(-0.3), scene.add.rectangle(0, -2, 2, 14, color)]);
  if (dbl) c.add([scene.add.ellipse(6, 4, 7, 5, color).setRotation(-0.3), scene.add.rectangle(9, -3, 2, 14, color), scene.add.rectangle(4.5, -9, 11, 3, color)]);
  else c.add(scene.add.triangle(3, -6, 0, 0, 6, 4, 0, 7, color));
  return c;
}
/** Een straal licht van boven, met plusjes en hartjes. `small` = op een hoofdje in de HUD. */
function healLight(scene: Phaser.Scene, to: Pt, small: boolean, color = 0x2ac84a, core = 0xe8ffe8) {
  audio.sfx('heal1');
  const y = to.y + (small ? 10 : 36), h = small ? 44 : y + 10, w = small ? 18 : 44;
  for (const [k, col, al] of [[1, color, 0.5], [0.35, core, 0.85]] as const) {
    const r = scene.add.rectangle(to.x, y, w * k, h, col, al).setOrigin(0.5, 1).setDepth(24).setBlendMode(ADD).setScale(0.1, 1);
    scene.tweens.add({ targets: r, scaleX: 1, duration: 140, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: r, scaleX: 0, alpha: 0, delay: 380, duration: 320, onComplete: () => r.destroy() });
  }
  for (let i = 0; i < (small ? 5 : 12); i++) scene.time.delayedCall(i * 34, () => {
    const p = scene.add.container(to.x + rnd(-w / 2, w / 2), y - rnd(0, 16), [scene.add.rectangle(0, 0, small ? 6 : 9, small ? 2 : 3, 0xc8ffc8), scene.add.rectangle(0, 0, small ? 2 : 3, small ? 6 : 9, 0xc8ffc8)]).setDepth(27);
    scene.tweens.add({ targets: p, y: p.y - rnd(24, small ? 34 : 70), alpha: 0, duration: 620, onComplete: () => p.destroy() });
  });
  hearts(scene, to.x, to.y, small ? 3 : 7, LEAF);
  shockwave(scene, to.x, to.y, LEAF, small ? 24 : 56, 340);
}
/** Cheese wijst: hij vliegt ergens heen, raakt, en komt terug. */
async function strikeWith(c: HeroCtx, hitAt: Pt, color: number, size = 1) {
  const { scene, target, dir } = c;
  c.strike();
  if (c.missed) { audio.sfx('whoosh', { volume: 0.5 }); return; }
  audio.sfx('punch', { volume: 0.7, rate: 1.2 });
  impact(scene, hitAt.x, hitAt.y, dir, color, 1.1 * size);
  stars(scene, hitAt.x, hitAt.y - 6, 5, GOLD, 34 * size);
  shockwave(scene, hitAt.x, hitAt.y, color, 38 * size, 240);
  jolt(scene, target, dir, 4);
  scene.cameras.main.shake(80 + size * 40, 0.004 * size);
}

// ---------------------------------------------------------------- Attack
let lastEnd = -1;
/** "Ga maar, Cheese!" Een duik in een boog, een kurketrekker, of een stuiterbal. */
export async function creamAttack(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const tc = c.center(target), hit = { x: tc.x + (c.missed ? dir * 30 : 0), y: tc.y - (c.missed ? 40 : 0) };
  lastEnd = (lastEnd + rnd(1, 2)) % 3;
  const pose = ['crm_arch', 'crm_winder', 'crm_salom'][lastEnd];
  const z = appear(scene, s.x + dir * 6, s.y - 92, 'chz_fly', { flip: dir > 0 });
  await playUntil(scene, s, pose, `${pose.slice(4)}_3`, 380);
  audio.sfx('creamfly', { volume: 0.4, rate: 1.3 });
  if (lastEnd === 0) await arc(scene, z, hit, 34, 250, SKY, 'Quad.easeIn');
  else if (lastEnd === 1) {
    // kurketrekker
    z.play('chz_whirl');
    const a = { x: z.x, y: z.y }, st = { t: 0 };
    await tween(scene, { targets: st, t: 1, duration: 310, ease: 'Quad.easeIn', onUpdate: () => { const r = Math.sin(st.t * Math.PI) * 26; z.setPosition(Phaser.Math.Linear(a.x, hit.x, st.t) + Math.cos(st.t * 18) * r * 0.4, Phaser.Math.Linear(a.y, hit.y, st.t) + Math.sin(st.t * 18) * r); } });
  } else {
    // hoog, en dan stuiterend op zijn hoofd
    z.play('chz_spin');
    await arc(scene, z, { x: hit.x, y: hit.y - 14 }, 90, 340, SKY, 'Sine.easeIn');
  }
  await strikeWith(c, hit, SKY);
  z.play('chz_spin');
  await arc(scene, z, { x: s.x + dir * 8, y: s.y - 84 }, 46, 330);
  z.play('chz_up');
  s.play('crm_wink');
  await sleep(scene, 170);
  vanish(scene, z);
  await sleep(scene, 120);
}

// ---------------------------------------------------------------- Flower Toss
/** Een huppel, en een hele bos bloemen. Eén bloem vliegt naar wie hem het hardst nodig heeft. */
export async function flowerToss(c: HeroCtx) {
  const { scene, s, dir, target, home } = c;
  const tc = c.center(target);
  s.play('crm_hop');
  audio.sfx('jump', { volume: 0.4, rate: 1.2 });
  scene.tweens.add({ targets: s, x: home.x + dir * 22, duration: 250, ease: 'Sine.easeOut' });
  scene.tweens.add({ targets: s, y: home.y - 20, duration: 125, yoyo: true, ease: 'Quad.easeOut' });
  await sleep(scene, 250);
  await playUntil(scene, s, 'crm_salom', 'salom_3', 320);
  audio.sfx('whoosh', { volume: 0.5, rate: 1.4 });
  const from = { x: s.x + dir * 26, y: s.y - 34 };
  const fl = Array.from({ length: 6 }, (_, i) => flower(scene, from.x, from.y, PETALS[i % PETALS.length], 1.3));
  fl.forEach((f, i) => scene.tweens.add({ targets: f, angle: 360 * (i % 2 ? 1 : -1), duration: 420 }));
  const gift = c.mate ? flower(scene, from.x, from.y, 0xff8fc8, 1.5) : undefined;
  await Promise.all(fl.map(async (f, i) => {
    await sleep(scene, i * 22);
    await arc(scene, f, { x: tc.x + rnd(-14, 14) + (c.missed ? dir * 60 : 0), y: tc.y + rnd(-14, 12) }, 26 + i * 9, 300, PETALS[i % PETALS.length], 'Quad.easeIn');
    if (i === 2) await strikeWith(c, tc, ROSE, 1);
    if (!c.missed) petals(scene, f.x, f.y, 5, 40);
    f.destroy();
  }));
  if (gift && c.mate && !c.missed) {
    gift.setDepth(28);
    await arc(scene, gift, c.mate, 60, 420, LEAF);
    petals(scene, c.mate.x, c.mate.y, 6, 26);
    hearts(scene, c.mate.x, c.mate.y, 3, LEAF);
    gift.destroy();
  } else gift?.destroy();
  s.play('crm_wink');
  await tween(scene, { targets: s, x: home.x, duration: 160, ease: 'Sine.easeInOut' });
}

// ---------------------------------------------------------------- Ear Whip
/** Cream doet het zelf: een pirouette waarbij haar oren als zwepen rondgaan. */
export async function earWhip(c: HeroCtx) {
  const { scene, s, dir, target, home } = c;
  const pos = closeIn(c, Math.max(30, target.displayWidth * 0.5 + 12)), { tc } = pos;
  s.play('crm_run');
  audio.sfx('jump', { volume: 0.4 });
  const stop = trail(c, 34, PEACH);
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 250, ease: 'Sine.easeIn' });
  stop();
  s.play('crm_ballet');
  for (let i = 0; i < 4; i++) {
    const g = scene.add.graphics({ x: s.x, y: s.y - 46 }).setDepth(s.depth + 1).setScale(0.6, 0.4), right = i % 2 ? -1 : 1;
    g.lineStyle(6, 0xffe8c8, 0.95).beginPath().arc(0, 0, 44, right > 0 ? -2.6 : 0.4, right > 0 ? 0.6 : 3.4).strokePath();
    g.lineStyle(2, 0xff8a3a, 1).beginPath().arc(0, 0, 49, right > 0 ? -2.4 : 0.6, right > 0 ? 0.4 : 3.2).strokePath();
    scene.tweens.add({ targets: g, scaleX: 1.25, scaleY: 0.75, rotation: right * 1.1, alpha: 0, duration: 210, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
    audio.sfx('whoosh', { volume: 0.45, rate: 1.4 + i * 0.12 });
    if (!c.missed) { audio.sfx('punch', { volume: 0.35, rate: 1.5 }); impact(scene, tc.x - dir * 8, tc.y + rnd(-10, 8), right * dir, PEACH, 0.8); jolt(scene, target, right * dir, 3); }
    await sleep(scene, 92);
  }
  // de laatste: omhoog, en met beide oren tegelijk neer
  s.play('crm_fall');
  scene.tweens.add({ targets: s, y: pos.y - 26, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
  await sleep(scene, 210);
  await strikeWith(c, tc, PEACH, 1.5);
  s.play('crm_ballet');
  await sleep(scene, 170);
  // ze fladdert terug
  s.play('crm_flap').setFlipX(dir > 0);
  audio.sfx('creamfly', { volume: 0.5 });
  await tween(scene, { targets: s, x: (s.x + home.x) / 2, y: Math.max(c.bodyHeight(s) + 4, Math.min(s.y, home.y) - 34), duration: 230, ease: 'Sine.easeOut' });
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 230, ease: 'Sine.easeIn' });
  await playDone(scene, s, 'crm_land', 220);
}

// ---------------------------------------------------------------- Chao Attack en Cheese Missile
/** Cheese als komeet. `power` (0 tot 1) maakt hem groter: Cheese Missile na veel genezen. */
async function comet(c: HeroCtx, power: number, charge: boolean) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), size = 2 + power * 2.6, up = { x: s.x + dir * 18, y: s.y - 92 };
  const light = charge ? darken(c, 0.35 + power * 0.3, 0x04142e, 220) : undefined;
  s.play('crm_summon').chain('crm_conduct');
  const z = appear(scene, up.x, up.y, 'chz_fly', { flip: dir > 0 });
  await sleep(scene, 200);
  if (charge) {
    // alles wat ze genas zit nu in Cheese: hoe meer, hoe groter
    z.play('chz_spin');
    audio.sfx('beamcharge', { volume: 0.5, rate: 1.1 + power * 0.3 });
    const n = 8 + Math.round(power * 22);
    for (let i = 0; i < n; i++) scene.time.delayedCall(i * (420 / n), () => {
      const a = rndF(0, Math.PI * 2), d = rnd(44, 84), h = scene.add.image(up.x + Math.cos(a) * d, up.y + Math.sin(a) * d, 'heart').setTint(i % 3 ? LEAF : 0xffffff).setScale(1.3).setDepth(20);
      scene.tweens.add({ targets: h, x: up.x, y: up.y, scale: 0.4, duration: 210, ease: 'Quad.easeIn', onComplete: () => { h.destroy(); shockwave(scene, up.x, up.y, SKY, 18 + power * 20, 160); } });
    });
    scene.tweens.add({ targets: z, scale: size * 0.8, duration: 560, ease: 'Sine.easeIn' });
    cam.shake(480, 0.002 + power * 0.004);
    await sleep(scene, 580);
  }
  // en weg
  s.play('crm_salom');
  const ball = scene.add.circle(up.x, up.y, 14 * size * 0.5, 0xffffff, 0.95).setDepth(20);
  scene.tweens.add({ targets: ball, scale: 1.6, alpha: 0, duration: 180, onComplete: () => ball.destroy() });
  audio.sfx('laser', { volume: 0.25, rate: 1.4 });
  audio.sfx('dash', { volume: 0.8 });
  const to = { x: tc.x + (c.missed ? dir * 120 : 0), y: tc.y - (c.missed ? 50 : 0) }, rot = Math.atan2(to.y - up.y, (to.x - up.x) * dir) * dir;
  z.setRotation(rot).setScale(size).play('chz_comet');
  const puff = scene.time.addEvent({ delay: 14, loop: true, callback: () => {
    const p = scene.add.circle(z.x - dir * rnd(4, 16), z.y + rnd(-7, 7) * size * 0.5, rnd(3, 6) * size * 0.5, [SKY, 0xffffff, 0x3a9ad8][rnd(0, 2)], 0.8).setDepth(18).setBlendMode(ADD);
    scene.tweens.add({ targets: p, scale: 0.1, alpha: 0, duration: 260, onComplete: () => p.destroy() });
  } });
  await tween(scene, { targets: z, x: to.x, y: to.y, duration: charge ? 190 : 220, ease: 'Quad.easeIn' });
  c.strike();
  if (!c.missed) {
    audio.sfx('bosshit', { volume: 0.5 + power * 0.3, rate: 1.2 - power * 0.3 });
    cam.shake(140 + power * 300, 0.006 + power * 0.012);
    if (power > 0.3) cam.flash(110, 200, 240, 255);
    impact(scene, tc.x, tc.y, dir, SKY, 1.4 + power);
    K.play(scene, tc.x, tc.y, 'omo_burst', { scale: 2 + power * 2.6, depth: 19, tint: 0xa8f0ff });
    shockwave(scene, tc.x, tc.y, SKY, 60 + power * 90, 360);
    sparks(scene, tc.x, tc.y, 10 + Math.round(power * 16), 70 + power * 50, [SKY, 0xffffff, LEAF]);
    stars(scene, tc.x, tc.y - 6, 7, GOLD, 48);
    jolt(scene, target, dir, 6);
  }
  // er dwars doorheen, en in een wijde bocht terug
  await tween(scene, { targets: z, x: to.x + dir * 70, y: to.y - 20, alpha: 0.6, duration: 110 });
  puff.remove();
  z.setRotation(0).setScale(2).setAlpha(1).play('chz_whirl').setFlipX(dir < 0);
  light?.(300);
  await arc(scene, z, { x: s.x + dir * 8, y: s.y - 84 }, 60, 400);
  z.setFlipX(dir > 0).play('chz_up');
  s.play('crm_wink');
  await sleep(scene, 200);
  vanish(scene, z);
  await sleep(scene, 130);
}
export const chaoAttack = (c: HeroCtx) => comet(c, 0.12, false);
export const cheeseMissile = (c: HeroCtx) => comet(c, Phaser.Math.Clamp(c.charge ?? 0, 0.1, 1), true);

// ---------------------------------------------------------------- Chao Swarm
/** Drie klappen, drie Chao: de roze uit de lucht, de blauwe als kogel, de oranje van achteren. */
export async function chaoSwarm(c: HeroCtx) {
  const { scene, s, dir, target } = c, k = c.combo ?? 'last', i = k === 'first' ? 0 : k === 'mid' ? 1 : 2, col = COLOURS[i];
  const tc = c.center(target), hit = { x: tc.x + (c.missed ? dir * 40 : 0), y: tc.y - (c.missed ? 36 : 0) };
  if (k === 'first' || !c.combo) {
    s.play('crm_summon').chain('crm_conduct');
    audio.sfx('ringchime', { volume: 0.5, rate: 1.3 });
    await sleep(scene, 260);
  }
  const start = [{ x: s.x + dir * 20, y: -20 }, { x: s.x + dir * 24, y: s.y - 30 }, { x: tc.x + dir * 120, y: -10 }][i];
  const z = K.loop(scene, start.x, start.y, `chao_${col}run`, { scale: 2, depth: 20, flip: dir > 0 });
  scene.tweens.add({ targets: z, angle: dir * (i === 2 ? -720 : 720), duration: 300 });
  audio.sfx('cheese', { volume: 0.5, rate: 1 + i * 0.12 });
  await arc(scene, z, hit, [10, 6, 30][i], 240, TINT[col], 'Quad.easeIn');
  await strikeWith(c, hit, TINT[col], 1.1);
  if (!c.missed) sparks(scene, hit.x, hit.y, 8, 48, [TINT[col], 0xffffff]);
  // hij stuitert eraf en zwaait nog even
  z.setAngle(0);
  void (async () => {
    await arc(scene, z, { x: hit.x - dir * (70 + i * 18), y: c.floor + 4 }, 60, 320, TINT[col]);
    z.setOrigin(0.5, 1).play(`chao_${col}`);
    await sleep(scene, 340);
    vanish(scene, z);
  })();
  if (c.missed) { await sleep(scene, 340); return; }
  if (k !== 'last') { await sleep(scene, 110); return; }
  s.play('crm_wink');
  await sleep(scene, 480);
}

// ---------------------------------------------------------------- Lullaby
/** De maan komt op. Cheese zingt, noten drijven naar het doelwit, en dat wordt heel, heel slaperig. */
export async function lullaby(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const tc = c.center(target), light = darken(c, 0.66, 0x0c0a34, 380), D = Math.min(s.depth, target.depth) - 2;
  const moon = scene.add.container(W / 2, 96, [scene.add.circle(0, 0, 34, 0xfff6c8, 0.18), scene.add.circle(0, 0, 25, 0xfff6c8, 1), scene.add.circle(9, -5, 21, 0x0c0a34, 1)]).setDepth(D).setAlpha(0);
  scene.tweens.add({ targets: moon, alpha: 1, y: 62, duration: 480, ease: 'Sine.easeOut' });
  const sky = Array.from({ length: 16 }, () => { const st = scene.add.rectangle(rnd(10, W - 10), rnd(10, 130), 2, 2, 0xffffff, 0.9).setDepth(D).setAlpha(0); scene.tweens.add({ targets: st, alpha: 1, duration: rnd(260, 520), yoyo: true, repeat: 3 }); return st; });
  s.play('crm_heal');
  const z = appear(scene, s.x + dir * 12, s.y - 88, 'chz_up', { flip: dir > 0 });
  scene.tweens.add({ targets: z, y: z.y - 6, duration: 300, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
  await sleep(scene, 240);
  // het liedje
  const cols = [0xffe9a0, 0xb8a0ff, 0x9adfff, 0xffb0d8], scale = [1, 1.25, 1.5, 1.25, 1.12, 0.94, 1];
  for (let i = 0; i < 7; i++) {
    audio.sfx('ringchime', { volume: 0.4, rate: scale[i] * 0.8 });
    const n = note(scene, z.x + dir * 14, z.y, cols[i % 4]), a = { x: n.x, y: n.y }, to = { x: tc.x + (c.missed ? dir * 130 : rnd(-10, 10)), y: tc.y - 14 - (c.missed ? 40 : 0) }, st = { t: 0 };
    scene.tweens.add({ targets: st, t: 1, duration: 720, ease: 'Sine.easeInOut', onUpdate: () => n.setPosition(Phaser.Math.Linear(a.x, to.x, st.t), Phaser.Math.Linear(a.y, to.y, st.t) + Math.sin(st.t * 9 + i) * 15).setAngle(Math.sin(st.t * 12) * 18), onComplete: () => { if (!c.missed) shockwave(scene, to.x, to.y, cols[i % 4], 22, 260); n.destroy(); } });
    await sleep(scene, 105);
  }
  await sleep(scene, 330);
  if (c.missed) c.strike();
  else {
    // het doelwit wiegt heen en weer, en zakt weg
    const rot = target.rotation;
    scene.tweens.add({ targets: target, rotation: rot + 0.16, duration: 210, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => scene.tweens.add({ targets: target, rotation: rot - 0.16, duration: 210, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => target.setRotation(rot) }) });
    for (let i = 0; i < 4; i++) scene.time.delayedCall(i * 170, () => {
      const t = scene.add.text(tc.x + 10, tc.y - 22, 'Z', { fontFamily: 'monospace', fontSize: `${12 + i * 4}px`, fontStyle: 'bold', color: '#d8c8ff', stroke: '#2a1a5a', strokeThickness: 4 }).setOrigin(0.5).setDepth(21);
      scene.tweens.add({ targets: t, x: t.x + 12 + i * 6, y: t.y - 34 - i * 5, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => t.destroy() });
    });
    await sleep(scene, 480);
    // en een heel zacht tikje
    z.play('chz_fly');
    await arc(scene, z, { x: tc.x, y: tc.y - 26 }, 40, 300, 0xb8a0ff, 'Sine.easeIn');
    await strikeWith(c, { x: tc.x, y: tc.y - 14 }, 0xb8a0ff, 0.9);
    await arc(scene, z, { x: s.x + dir * 8, y: s.y - 84 }, 40, 300, 0xb8a0ff);
  }
  scene.tweens.add({ targets: [moon, ...sky], alpha: 0, duration: 320, onComplete: () => { moon.destroy(); sky.forEach(o => o.destroy()); } });
  light(340);
  s.play('crm_giggle');
  await sleep(scene, 220);
  vanish(scene, z);
  await sleep(scene, 140);
}

// ---------------------------------------------------------------- genezen: Chao Cheer, Pep Rally, Brave Cheer, Big Hug
/** Wat een genees-move nodig heeft: `to` = waar het heen gaat (Cream zelf, of het hoofdje van een teamgenoot in de HUD: `small`). */
export interface CheerCtx { scene: Phaser.Scene; s: Sprite; dir: number; to: Pt; small: boolean }
function dimAll(scene: Phaser.Scene, s: Sprite, alpha: number, color: number, ms = 240) {
  const d = scene.add.rectangle(-W, -H, W * 3, H * 3, color, 1).setOrigin(0).setAlpha(0).setDepth(s.depth - 4);
  scene.tweens.add({ targets: d, alpha, duration: ms });
  return (out = 280) => { scene.tweens.add({ targets: d, alpha: 0, duration: out, onComplete: () => d.destroy() }); };
}
/** Bolletjes Boost die een voor een bij iemand aankomen. */
async function boostTo(scene: Phaser.Scene, from: Pt, to: Pt, n: number) {
  for (let i = 0; i < n; i++) {
    const b = scene.add.circle(from.x, from.y, 5, 0x6ad8ff, 1).setStrokeStyle(2, 0xffffff).setDepth(28);
    audio.sfx('cursormove', { volume: 0.5, rate: 0.9 + i * 0.16 });
    void arc(scene, b, to, 46 + i * 12, 300).then(() => { b.destroy(); shockwave(scene, to.x, to.y, SKY, 20, 180); });
    await sleep(scene, 90);
  }
  await sleep(scene, 230);
}

/** Chao Cheer: Cream juicht, en Cheese draait met een lint van sterren om wie er geneest. */
export async function chaoCheer(c: CheerCtx) {
  const { scene, s, dir, to, small } = c;
  s.play('crm_summon').chain('crm_happy');
  const z = appear(scene, s.x + dir * 12, s.y - 92, 'chz_up', { flip: dir > 0 });
  await sleep(scene, 250);
  z.play('chz_whirl').setDepth(28);
  audio.sfx('creamfly', { volume: 0.5 });
  const R = small ? 18 : 40;
  await arc(scene, z, { x: to.x + R, y: to.y }, 40, 300, LEAF);
  const st = { a: 0, y: 14 };
  let last = 0;
  await tween(scene, { targets: st, a: Math.PI * 4, y: -22, duration: 620, ease: 'Linear', onUpdate: () => {
    const x = to.x + Math.cos(st.a) * R, y = to.y + (small ? 0 : st.y) + Math.sin(st.a) * R * 0.36;
    z.setPosition(x, y).setDepth(Math.sin(st.a) > 0 ? 28 : small ? 26 : 4);
    if (scene.time.now - last > 18) { last = scene.time.now; const p = scene.add.image(x, y, 'star').setTint(Math.random() < 0.3 ? 0xffffff : LEAF).setDepth(z.depth).setScale(small ? 0.8 : 1.3).setBlendMode(ADD); scene.tweens.add({ targets: p, alpha: 0, scale: 0.2, duration: 560, onComplete: () => p.destroy() }); }
  } });
  healLight(scene, to, small);
  await sleep(scene, 260);
  await arc(scene, z, { x: s.x + dir * 8, y: s.y - 84 }, 40, 280, LEAF);
  s.play('crm_wink');
  vanish(scene, z);
  await sleep(scene, 160);
}

/** Pep Rally: drie Chao springen op de maat mee, er valt confetti, en de Boost vliegt naar je toe. */
export async function pepRally(c: CheerCtx) {
  const { scene, s, dir, to, small } = c;
  const light = dimAll(scene, s, 0.3, 0x2a0a3a);
  s.play('crm_summon');
  const team = (['pink', 'orange', 'blue'] as const).map((col, i) => appear(scene, s.x + [-34, 34, -58][i] * dir, s.y + [4, 4, 0][i], `chao_${col}`, { flip: dir > 0, ground: true, depth: s.depth + 1 }));
  await sleep(scene, 230);
  s.play('crm_happy');
  const beats = 5, y0 = s.y;
  for (let i = 0; i < beats; i++) {
    audio.sfx('punch', { volume: 0.3, rate: i % 2 ? 1.9 : 1.5 });
    if (i % 2 === 0) audio.sfx('ringchime', { volume: 0.4, rate: 1 + i * 0.12 });
    scene.tweens.add({ targets: s, y: y0 - 16, duration: 85, yoyo: true, ease: 'Quad.easeOut' });
    team.forEach((z, k) => { const b = [4, 4, 0][k]; scene.tweens.add({ targets: z, y: y0 + b - 22, delay: 30 + k * 18, duration: 85, yoyo: true, ease: 'Quad.easeOut' }); });
    for (let k = 0; k < 9; k++) {
      const p = scene.add.rectangle(s.x + rnd(-70, 70), s.y - rnd(70, 130), rnd(3, 5), rnd(2, 4), [0xff5a7a, 0x5ad8ff, 0xffe14a, 0x7cf07c, 0xc88aff][rnd(0, 4)]).setDepth(21).setAngle(rnd(0, 360));
      scene.tweens.add({ targets: p, y: p.y + rnd(60, 120), x: p.x + rnd(-24, 24), angle: p.angle + rnd(-400, 400), alpha: 0, duration: rnd(600, 1000), onComplete: () => p.destroy() });
    }
    await sleep(scene, 185);
  }
  audio.voice('creamyeah');
  healLight(scene, to, small);
  await boostTo(scene, { x: s.x, y: s.y - 70 }, to, 4);
  light();
  team.forEach(z => vanish(scene, z));
  s.setY(y0).play('crm_wink');
  await sleep(scene, 180);
}

/** Brave Cheer: ze houdt de Chaos Emerald omhoog, en het licht maakt je sterker én taaier. */
export async function braveCheer(c: CheerCtx) {
  const { scene, s, dir, to, small } = c;
  const light = dimAll(scene, s, 0.45, 0x06142a);
  s.play('crm_emerald');
  audio.sfx('ringchime', { volume: 0.7 });
  const em = { x: s.x + dir * 24, y: s.y - 48 };
  await sleep(scene, 420);
  // stralen uit de emerald
  const rays = scene.add.container(em.x, em.y).setDepth(s.depth - 1);
  for (let i = 0; i < 10; i++) rays.add(scene.add.triangle(0, 0, 0, 0, 150, -9, 150, 9, i % 2 ? 0x7cf07c : 0xd8ffd8, 0.4).setOrigin(0, 0.5).setRotation((i / 10) * Math.PI * 2).setBlendMode(ADD));
  rays.setScale(0.1);
  scene.tweens.add({ targets: rays, scale: 1, duration: 260, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: rays, angle: 70, duration: 1200 });
  audio.sfx('emeraldget', { volume: 0.5, rate: 1.1 });
  await sleep(scene, 330);
  // een rode vlam (ATK) en een blauw schild (DEF) vliegen naar je toe
  const atk = scene.add.container(em.x, em.y, [scene.add.triangle(0, 0, 0, 14, 8, 0, 16, 14, 0xff5a3a), scene.add.rectangle(0, 8, 6, 9, 0xff5a3a)]).setDepth(28).setScale(small ? 0.9 : 1.5);
  const def = scene.add.container(em.x, em.y, [scene.add.polygon(0, 0, [0, 0, 8, -3, 16, 0, 15, 10, 8, 17, 1, 10], 0x5a9aff).setStrokeStyle(2, 0xffffff)]).setDepth(28).setScale(small ? 0.8 : 1.3);
  await Promise.all([arc(scene, atk, { x: to.x - (small ? 6 : 14), y: to.y }, 50, 380, 0xff8a5a), arc(scene, def, { x: to.x + (small ? 6 : 14), y: to.y }, 74, 440, 0x8ab8ff)]);
  for (const [o, col] of [[atk, 0xff6a4a], [def, 0x6aa8ff]] as const) { shockwave(scene, o.x, o.y, col, small ? 22 : 46, 280); sparks(scene, o.x, o.y, 8, small ? 24 : 46, [col, 0xffffff], 28); scene.tweens.add({ targets: o, y: o.y - 18, alpha: 0, duration: 360, onComplete: () => o.destroy() }); }
  audio.sfx('statup', { volume: 0.5 });
  healLight(scene, to, small, 0xc8a82a, 0xfff8d8);
  scene.tweens.add({ targets: rays, alpha: 0, scale: 1.4, duration: 300, onComplete: () => rays.destroy() });
  light();
  await sleep(scene, 340);
  s.play('crm_wink');
  await sleep(scene, 160);
}

/** Big Hug: parasol open, het regent hartjes, en dan zit je in een grote zachte bubbel. */
export async function bigHug(c: CheerCtx) {
  const { scene, s, to, small } = c;
  const light = dimAll(scene, s, 0.35, 0x3a0a2a);
  s.play('crm_umbopen').chain('crm_umbrella');
  audio.sfx('whoosh', { volume: 0.5, rate: 1.5 });
  await sleep(scene, 300);
  const rain = scene.time.addEvent({ delay: 16, loop: true, callback: () => {
    const h = scene.add.image(rnd(0, W), -10, 'heart').setTint([ROSE, 0xffc8e0, LEAF][rnd(0, 2)]).setScale(rndF(1, 2)).setDepth(21);
    scene.tweens.add({ targets: h, y: rnd(150, 230), x: h.x + rnd(-14, 14), alpha: 0.2, duration: rnd(420, 640), ease: 'Sine.easeIn', onComplete: () => h.destroy() });
  } });
  audio.sfx('heal1', { volume: 0.5 });
  await sleep(scene, 480);
  // de knuffel: een hart dat dichtklapt tot een bubbel
  const R = small ? 16 : 46, b = scene.add.container(to.x, to.y).setDepth(27);
  const bub = scene.add.circle(0, 0, R, ROSE, 0.28).setStrokeStyle(3, 0xffffff, 0.95), glint = scene.add.ellipse(-R * 0.4, -R * 0.45, R * 0.5, R * 0.24, 0xffffff, 0.75).setRotation(-0.6);
  const two = [-1, 1].map(q => scene.add.image(q * R * 2.4, 0, 'heart').setTint(ROSE).setScale(small ? 2 : 5));
  b.add(two);
  await tween(scene, { targets: two, x: 0, duration: 230, ease: 'Back.easeIn' });
  two.forEach(h => h.destroy());
  b.add([bub, glint]);
  b.setScale(1.5, 0.6);
  audio.sfx('shield', { volume: 0.6, rate: 1.4 });
  hearts(scene, to.x, to.y, small ? 4 : 9, ROSE);
  shockwave(scene, to.x, to.y, ROSE, R * 1.7, 320);
  await tween(scene, { targets: b, scaleX: 0.88, scaleY: 1.15, duration: 110, ease: 'Quad.easeOut' });
  await tween(scene, { targets: b, scaleX: 1, scaleY: 1, duration: 260, ease: 'Elastic.easeOut' });
  rain.remove();
  healLight(scene, to, small);
  await sleep(scene, 330);
  scene.tweens.add({ targets: b, alpha: 0, scale: 1.15, duration: 300, onComplete: () => b.destroy() });
  light();
  s.play('crm_giggle');
  await sleep(scene, 200);
}

// ---------------------------------------------------------------- Chao Blessing en Guardian Chao
export interface BlessCtx { scene: Phaser.Scene; s: Sprite; dir: number; icons: Pt[]; others: Sprite[] }
/** De Chao komen uit de hele tuin aanrennen en dansen hand in hand om Cream heen; daarna regent het licht op het hele team. */
export async function blessing(c: BlessCtx, guardian = false) {
  const { scene, s, dir, icons, others } = c, cam = scene.cameras.main;
  const light = dimAll(scene, s, 0.6, guardian ? 0x1a1636 : 0x2a1440, 420), mid = { x: s.x, y: s.y };
  s.play('crm_summon').chain('crm_happy');
  audio.voice('creamalright');
  const z = appear(scene, s.x, s.y - 104, 'chz_up', { flip: dir > 0 });
  // ze rennen van alle kanten naar binnen
  const n = 10, ring = Array.from({ length: n }, (_, i) => K.loop(scene, i % 2 ? -30 : mid.x + 190, mid.y + rnd(0, 20), `chao_${COLOURS[i % 4]}run`, { ground: true, depth: s.depth + 1, flip: i % 2 === 1 }));
  const st = { a: 0, r: 1, in: 0 };
  const place = () => ring.forEach((o, i) => {
    const a = st.a + (i / n) * Math.PI * 2, x = mid.x + Math.cos(a) * 66 * st.r, y = mid.y + 6 + Math.sin(a) * 17 * st.r - Math.abs(Math.sin(st.a * 5 + i)) * 12 * st.in, d = Math.sin(a) > 0 ? 2 : -2;
    o.setPosition(Phaser.Math.Linear(i % 2 ? -30 : mid.x + 190, x, st.in), y).setDepth(s.depth + d).setFlipX(Math.sin(a) < 0 === (dir > 0));
  });
  audio.sfx('cheese', { volume: 0.6 });
  await tween(scene, { targets: st, in: 1, duration: 480, ease: 'Quad.easeOut', onUpdate: place });
  ring.forEach((o, i) => o.play(`chao_${COLOURS[i % 4]}`));
  // rondedans, steeds sneller, met sterren
  const spark = scene.time.addEvent({ delay: 20, loop: true, callback: () => { const a = rndF(0, Math.PI * 2), p = scene.add.image(mid.x + Math.cos(a) * 70, mid.y + Math.sin(a) * 18, 'star').setTint([GOLD, LEAF, 0xffffff, ROSE][rnd(0, 3)]).setDepth(20).setBlendMode(ADD); scene.tweens.add({ targets: p, y: p.y - rnd(60, 120), alpha: 0, duration: rnd(480, 800), onComplete: () => p.destroy() }); } });
  for (let i = 0; i < 4; i++) scene.time.delayedCall(i * 230, () => audio.sfx('ringchime', { volume: 0.5, rate: 0.8 + i * 0.2 }));
  scene.tweens.add({ targets: z, y: z.y - 16, duration: 900, ease: 'Sine.easeInOut' });
  await tween(scene, { targets: st, a: Math.PI * 2.6, duration: 1000, ease: 'Sine.easeIn', onUpdate: place });
  spark.remove();
  const spots: Pt[] = [{ x: mid.x, y: mid.y - 36 }, ...others.map(o => ({ x: o.x, y: o.y - 36 }))];
  if (guardian) {
    // een grote Hero Chao van licht, met een aureool en vleugels, kijkt over iedereen uit
    const g = scene.add.container(mid.x + dir * 34, 106).setDepth(s.depth - 2).setAlpha(0).setScale(0.6);
    const wing = (q: number) => [0, 1, 2].map(i => scene.add.ellipse(q * (56 + i * 16), -12 + i * 18, 74 - i * 14, 24 - i * 3, 0xffffff, 0.75).setRotation(q * (-0.5 + i * 0.36)));
    g.add([scene.add.circle(0, 0, 88, 0xfff0b0, 0.22).setBlendMode(ADD), ...wing(-1), ...wing(1), scene.add.sprite(0, 0, 'creamkit', 'chz_stand_0').setScale(7).setFlipX(dir > 0).setTint(0xfff8e0), scene.add.ellipse(0, -78, 62, 16).setStrokeStyle(6, GOLD)]);
    audio.sfx('shield', { volume: 0.7, rate: 0.8 });
    scene.tweens.add({ targets: g, alpha: 0.95, scale: 1, duration: 420, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: g, y: 100, duration: 600, yoyo: true, ease: 'Sine.easeInOut' });
    await sleep(scene, 640);
    // en iedereen krijgt zijn eigen aureool
    for (const [i, to] of [...spots.map(p => ({ x: p.x, y: p.y - 46 })), ...icons.map(p => ({ x: p.x, y: p.y - 10 }))].entries()) {
      const h = scene.add.ellipse(g.x, 24, 26, 8).setStrokeStyle(3, GOLD).setDepth(29);
      void arc(scene, h, to, 10, 360, GOLD).then(() => { shockwave(scene, to.x, to.y, GOLD, 26, 260); audio.sfx('ringchime', { volume: 0.5, rate: 1.2 + i * 0.12 }); scene.tweens.add({ targets: h, alpha: 0, scale: 1.4, delay: 420, duration: 260, onComplete: () => h.destroy() }); });
      await sleep(scene, 110);
    }
    await sleep(scene, 330);
    scene.tweens.add({ targets: g, alpha: 0, scale: 1.3, duration: 420, onComplete: () => g.destroy() });
  }
  // het licht: op Cream, op wie naast haar staat en op de bank
  cam.flash(220, 220, 255, 210);
  audio.sfx('explosion2', { volume: 0.4, rate: 1.3 });
  shockwave(scene, mid.x, mid.y - 30, LEAF, 190, 620);
  spots.forEach(p => healLight(scene, p, false));
  icons.forEach((p, i) => scene.time.delayedCall(80 + i * 80, () => healLight(scene, p, true)));
  const rain = scene.time.addEvent({ delay: 18, repeat: 34, callback: () => { const h = scene.add.image(rnd(0, W), -8, 'heart').setTint([LEAF, 0xffffff, ROSE][rnd(0, 2)]).setScale(rndF(0.9, 1.9)).setDepth(21); scene.tweens.add({ targets: h, y: rnd(140, 235), alpha: 0, duration: rnd(600, 1000), onComplete: () => h.destroy() }); } });
  ring.forEach((o, i) => scene.tweens.add({ targets: o, y: o.y - 26, delay: (i % 3) * 60, duration: 130, yoyo: true, repeat: 1, ease: 'Quad.easeOut' }));
  await sleep(scene, 620);
  rain.remove();
  ring.forEach((o, i) => scene.time.delayedCall(i * 26, () => vanish(scene, o)));
  vanish(scene, z);
  light(360);
  s.play('crm_wink');
  await sleep(scene, 360);
}

// ---------------------------------------------------------------- Chao Army
/** Een regenboog als renbaan: alle Chao uit de tuin rennen over het doelwit heen, Omochao laat zich vallen, en Cheese maakt er een tornado van. */
export async function chaoArmy(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const tc = c.center(target), D = target.depth, light = darken(c, 0.55, 0x1a1040, 300);
  s.play('crm_summon').chain('crm_conduct');
  audio.voice('creamyeah');
  await sleep(scene, 260);
  // 1. de regenboog, van voorbij haar eigen platform tot voorbij het doelwit
  const g = scene.add.graphics().setDepth(Math.min(s.depth, D) - 2), pathAt = (t: number): Pt => {
    const a = { x: dir > 0 ? -30 : W + 30, y: s.y + 6 }, b = { x: dir > 0 ? W + 40 : -40, y: c.floor + 2 }, m = { x: (s.x + tc.x) / 2, y: Math.min(s.y, c.floor) - 16 }, u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, y: u * u * a.y + 2 * u * t * m.y + t * t * b.y };
  };
  const cols = [0xff5a5a, 0xffa04a, 0xffe14a, 0x7cf07c, 0x5ac8ff, 0x7a8aff, 0xd08aff], bow = { t: 0, a: 0.85 };
  const draw = () => { g.clear(); cols.forEach((col, i) => { g.lineStyle(4, col, bow.a).beginPath(); for (let k = 0; k <= 30; k++) { const p = pathAt((k / 30) * bow.t); if (k) g.lineTo(p.x, p.y + i * 4); else g.moveTo(p.x, p.y + i * 4); } g.strokePath(); }); };
  audio.sfx('ringchime', { volume: 0.7, rate: 0.9 });
  await tween(scene, { targets: bow, t: 1, duration: 420, ease: 'Sine.easeInOut', onUpdate: draw });
  // 2. de grond trilt... en daar zijn ze
  cam.shake(1500, 0.004);
  const N = 30, base = target.x;
  let hits = 0;
  const runs = Array.from({ length: N }, (_, i) => (async () => {
    await sleep(scene, i * 44 + rnd(0, 20));
    const col = COLOURS[i % 4], lane = rnd(0, 24), o = K.loop(scene, -50, 0, `chao_${col}run`, { ground: true, flip: dir > 0, depth: D + (lane > 10 ? 2 : -1), scale: rndF(1.7, 2.3), rate: 1.5 }), st = { t: 0 };
    let hit = false;
    await tween(scene, { targets: st, t: 1, duration: rnd(760, 900), ease: 'Linear', onUpdate: () => {
      const p = pathAt(st.t), near = Math.max(0, 1 - Math.abs(p.x - tc.x) / 46);
      o.setPosition(p.x, p.y + lane - Math.abs(Math.sin(st.t * 34 + i)) * 7 - near * (c.missed ? 0 : 22));
      if (hit || (p.x - tc.x) * dir < -10) return;
      hit = true;
      hits++;
      c.dust(p.x, p.y + lane, 1);
      if (c.missed || hits % 2) return;
      audio.sfx('punch', { volume: 0.3, rate: 1.3 + (hits % 5) * 0.1, throttle: 45 });
      impact(scene, tc.x + rnd(-14, 14), tc.y + rnd(-12, 14), dir, TINT[col], 0.8);
      target.x = base;
      jolt(scene, target, hits % 4 ? 1 : -1, 3);
    } });
    o.destroy();
  })());
  // 3. Omochao vliegt erboven en laat zich vallen
  const omo = [0, 1, 2].map(async i => {
    await sleep(scene, 380 + i * 250);
    const o = K.loop(scene, dir > 0 ? -20 : W + 20, 40 + i * 12, 'omo_fly', { flip: dir > 0, depth: D + 3 }), x = tc.x + (i - 1) * 34 + (c.missed ? dir * 50 : 0);
    audio.sfx('creamfly', { volume: 0.35, rate: 0.8 });
    await tween(scene, { targets: o, x, duration: 420, ease: 'Sine.easeOut' });
    o.setOrigin(0.5, 1).play('omo_drop');
    await tween(scene, { targets: o, y: c.floor + 6, duration: 190, ease: 'Quad.easeIn' });
    o.destroy();
    K.play(scene, x, c.floor + 10, 'omo_boom', { ground: true, scale: 2.6, depth: D + 3 });
    audio.sfx('explosion', { volume: 0.5, rate: 1.2 });
    cam.shake(130, 0.009);
    shockwave(scene, x, c.floor - 14, 0xa8b8ff, 46, 260);
  });
  await Promise.all([...runs.slice(0, 22), ...omo]);
  // 4. de afmaker: Cheese' tornado
  const x = tc.x + (c.missed ? dir * 76 : 0), tor = K.play(scene, x, c.floor + 10, 'chz_tornadoin', { ground: true, scale: 2.4, depth: D + 2 });
  audio.sfx('whoosh', { volume: 0.9, rate: 0.7 });
  audio.sfx('spindash', { volume: 0.5 });
  await sleep(scene, 340);
  tor.destroy();
  const big = K.loop(scene, x, c.floor + 12, 'chz_tornado', { ground: true, scale: 2.6, depth: D + 2, rate: 1.4 }), ty = target.y, rot = target.rotation;
  scene.tweens.add({ targets: big, scale: 3.4, duration: 520, ease: 'Sine.easeOut' });
  if (!c.missed) {
    scene.tweens.killTweensOf(target);
    target.x = base;
    const sp = { t: 0 };
    await tween(scene, { targets: sp, t: 1, duration: 620, ease: 'Sine.easeIn', onUpdate: () => target.setPosition(base + Math.sin(sp.t * 26) * 18 * sp.t, ty - sp.t * Math.min(54, Math.max(14, ty - target.displayHeight - 6))).setRotation(rot + sp.t * dir * Math.PI * 4) });
    await tween(scene, { targets: target, x: base, y: ty, duration: 150, ease: 'Cubic.easeIn' });
    target.setRotation(rot);
  } else await sleep(scene, 560);
  c.strike();
  cam.flash(160, 210, 240, 255);
  cam.shake(480, 0.018);
  audio.sfx('bigexplosion', { volume: 0.8 });
  if (!c.missed) {
    shockwave(scene, tc.x, tc.y, SKY, 150, 480);
    stars(scene, tc.x, tc.y, 12, GOLD, 90);
    sparks(scene, tc.x, tc.y, 24, 120, [SKY, 0xffffff, ROSE, GOLD, LEAF]);
    fxOnce(scene, tc.x, tc.y, 'fx_burst', 2, 19);
  }
  const out = K.play(scene, x, c.floor + 12, 'chz_tornadoout', { ground: true, scale: 3.4, depth: D + 2 });
  big.destroy();
  scene.tweens.add({ targets: out, alpha: 0, duration: 300 });
  scene.tweens.add({ targets: bow, a: 0, duration: 420, onUpdate: draw, onComplete: () => g.destroy() });
  light(340);
  s.play('crm_happy');
  await sleep(scene, 560);
  c.restoreTarget();
  await Promise.all(runs);
  s.play('crm_wink');
  await sleep(scene, 160);
}
