// ---------------------------------------------------------------------------
// Sonics nieuwe ultimates (Move Upgrades): Super Tempo, en Super Sonic als vorm waar hij een paar beurten in blijft (zijn aanvallen: superTurns.ts, de laatste hier).
// Ook de grote laser, die zijn gewone ultimate gebruikt (Super Combo, sonicBasics.ts).
// Alleen beeld en geluid; de regels staan bij FORMS in fighters.ts. Sprites: 'sonicfx' (tools/build_sonic_moves.py).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { EMERALDS } from '../data/zones';
import { fxOnce, shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, sleep, tween, type HeroCtx } from './heroMoves';
import { flipHome, sfx, streak } from './sonicMoves';
import { aboard, burn, crater, Voyage } from './voyage';

const W = 480, H = 270;
const ADD = Phaser.BlendModes.ADD;
const BLUE = 0x5aa8ff, SKY = 0x9ad8ff, GOLD = 0xffe14a;
const rnd = Phaser.Math.Between;
type Sprite = Phaser.GameObjects.Sprite;

// ---------------------------------------------------------------- Super Tempo
/** De tijd vertraagt: een Sonic Flare-breakdance op de maat, klap na klap, en daarna is hij gewoon nog een keer aan de beurt. */
export async function superTempo(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 16));
  const up = c.bodyHeight(s) * 0.45;
  // 1. de wereld wordt donkerblauw en het doelwit beweegt in slow motion
  const dim = scene.add.rectangle(0, 0, W, H, 0x08104a, 1).setOrigin(0).setAlpha(0).setDepth(Math.min(s.depth, target.depth) - 3);
  scene.tweens.add({ targets: dim, alpha: 0.72, duration: 240 });
  const slow = target.anims.timeScale;
  target.anims.timeScale = 0.15;
  target.setTint(0x8a9aff);
  /** een tel: een ring om het doelwit en equalizer-balkjes over de grond */
  const beat = (n: number) => {
    const r = scene.add.circle(tc.x, tc.y, 26).setStrokeStyle(3, n % 2 ? SKY : 0xffffff, 0.9).setFillStyle(0, 0).setDepth(target.depth - 1).setBlendMode(ADD);
    scene.tweens.add({ targets: r, scale: 4.2, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    for (let i = 0; i < 24; i++) {
      const b = scene.add.rectangle(10 + i * 20, 222, 12, rnd(14, 90), (i + n) % 2 ? 0x3a7aff : 0x6ad8ff, 0.5).setOrigin(0.5, 1).setDepth(dim.depth + 1).setBlendMode(ADD);
      scene.tweens.add({ targets: b, scaleY: 0.08, alpha: 0.1, duration: 230, ease: 'Quad.easeOut', onComplete: () => b.destroy() });
    }
  };
  audio.sfx('ringchime', { volume: 0.7, rate: 0.6 });
  await sleep(scene, 280);
  // 2. erheen in een flits
  const from = { x: s.x, y: s.y };
  s.setPosition(pos.x, pos.y);
  streak(scene, from, pos, up);
  audio.sfx('dash', { volume: 0.8 });
  // 3. de dans: op elke tel een trap
  s.play('sonic_flare');
  for (let i = 0; i < 6; i++) {
    beat(i);
    if (!c.missed) {
      impact(scene, tc.x + rnd(-10, 10), tc.y + rnd(-16, 14), i % 2 ? -dir : dir, i % 2 ? SKY : 0xffffff, 1);
      jolt(scene, target, i % 2 ? -dir : dir, 3);
    }
    audio.sfx('punch', { volume: 0.5, rate: 0.9 + i * 0.09 });
    c.ghost(s, i % 2 ? SKY : BLUE);
    await sleep(scene, 118);
  }
  // 4. de laatste tel: Sonic Updraft
  beat(1);
  await playUntil(scene, s, 'sonic_updraft', 'updraft_3', 300);
  c.strike();
  if (!c.missed) {
    cam.flash(140, 190, 230, 255);
    cam.shake(260, 0.012);
    shockwave(scene, tc.x, tc.y, SKY, 120, 420);
    sfx(scene, tc.x, tc.y + 30, 'sfx_quake', { scale: 2, ground: true, depth: 19, rate: 1.1 });
    audio.sfx('bosshit', { volume: 0.8 });
  }
  await sleep(scene, 260);
  // 5. de tijd loopt weer
  target.anims.timeScale = slow;
  target.clearTint();
  scene.tweens.add({ targets: dim, alpha: 0, duration: 260, onComplete: () => dim.destroy() });
  await flipHome(c, 40);
}

// ---------------------------------------------------------------- Super Sonic
/** animaties waarin hij rechtop zweeft: dan brandt zijn aura achter hem (bij het vliegen zit die al in de frames) */
const AURA_ANIMS = new Set([...['idle', 'pose', 'clash', 'hurt', 'fist', 'point', 'thumb'].map(k => `sonicss_${k}`), ...['idle', 'pose', 'win', 'hurt'].map(k => `shadowss_${k}`)]);

/** De gouden vlam achter hem; `g` is de sprite van de vorige keer (of maak er een). */
export function superAura(scene: Phaser.Scene, s: Sprite, g: Sprite | undefined, clock: number, tint?: number) {
  const a = g ?? scene.add.sprite(0, 0, 'sonicfx').setOrigin(0.5, 1).play('sfx_superaura');
  if (tint !== undefined) a.setTint(tint);
  const on = AURA_ANIMS.has(s.anims.currentAnim?.key ?? '') && s.visible;
  // (ademt mee: iets breder en hoger, en de kern is doorzichtig zodat Sonic zelf eruit springt; `flare` laat hem opvlammen, zie flare())
  const f = (s.getData('flare') as number | undefined) ?? 0;
  a.setVisible(on && f > -0.95).setPosition(s.x, s.y + 6).setDepth(s.depth - 1).setAlpha(0.92 * s.alpha)
    .setScale(s.scaleX * (1.12 + Math.sin(clock / 170) * 0.05) * (1 + f * 0.75), s.scaleY * (0.98 + Math.sin(clock / 110) * 0.06) * (1 + f));
  return a;
}

/** Laat zijn aura opvlammen (0 = gewoon, 1 = twee keer zo hoog, -1 = uit). */
function flare(scene: Phaser.Scene, s: Sprite, to: number, ms: number, ease = 'Quad.easeOut') {
  const st = { f: (s.getData('flare') as number | undefined) ?? 0 };
  return tween(scene, { targets: st, f: to, duration: ms, ease, onUpdate: () => s.setData('flare', st.f) });
}

/** Een baan licht dwars over het beeld, door (x, y) onder hoek `rot`; blijft staan tot je hem weghaalt. */
export function beam(scene: Phaser.Scene, x: number, y: number, rot: number, color: number, width: number) {
  const c = scene.add.container(x, y).setRotation(rot).setDepth(16);
  c.add([scene.add.rectangle(0, 0, 900, width, color, 0.55).setBlendMode(ADD), scene.add.rectangle(0, 0, 900, Math.max(2, width * 0.3), 0xffffff, 0.95).setBlendMode(ADD)]);
  return c;
}

/** Een gouden golf die over de grond wegloopt. */
export function groundWave(scene: Phaser.Scene, x: number, ground: number, size = 4.5) {
  const g = scene.add.sprite(x, ground + 12, 'sonicfx').setOrigin(0.5, 1).setScale(0.8, 1).setDepth(18).play('sfx_goldwave');
  scene.tweens.add({ targets: g, scaleX: size, scaleY: 0.5, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
}

/** Een zuil van licht uit de grond, met gouden golven die over de grond weglopen. */
export function pillar(scene: Phaser.Scene, x: number, ground: number, width: number, ms: number, depth = 17) {
  for (const [w, col, al] of [[width, GOLD, 0.5], [width * 0.6, 0xfff6a0, 0.7], [width * 0.28, 0xffffff, 1]] as const) {
    const r = scene.add.rectangle(x, ground, w, ground + 20, col, al).setOrigin(0.5, 1).setDepth(depth).setBlendMode(ADD).setScale(0.1, 1);
    scene.tweens.add({ targets: r, scaleX: 1, duration: ms * 0.22, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: r, scaleX: 0, alpha: 0, delay: ms * 0.55, duration: ms * 0.45, ease: 'Quad.easeIn', onComplete: () => r.destroy() });
  }
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 110, () => groundWave(scene, x, ground));
}

/** Brokjes en vonken die opstijgen rond iemand die oplaadt. */
export function risingDust(scene: Phaser.Scene, x: number, ground: number, spread: number) {
  return scene.time.addEvent({
    delay: 26, loop: true, callback: () => {
      const rock = Math.random() < 0.3;
      const p = scene.add.rectangle(x + rnd(-spread, spread), ground + rnd(-2, 8), rock ? rnd(3, 6) : rnd(1, 3), rock ? rnd(3, 5) : rnd(4, 12), rock ? 0x8a7a5a : rnd(0, 2) ? GOLD : 0xffffff, rock ? 1 : 0.9).setDepth(rock ? 14 : 19);
      if (!rock) p.setBlendMode(ADD);
      scene.tweens.add({ targets: p, y: p.y - rnd(50, 130), angle: rock ? rnd(-180, 180) : 0, alpha: 0, duration: rnd(420, 760), ease: rock ? 'Sine.easeOut' : 'Quad.easeIn', onComplete: () => p.destroy() });
    },
  });
}

/** Een sterretje dat even twinkelt. */
function twinkle(scene: Phaser.Scene, x: number, y: number, depth: number) {
  const sp = scene.add.sprite(x, y, 'ui', 'sparkle_0').setDepth(depth).play('sparkle');
  sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
}

/** Vliegen met aura -> dezelfde houding zonder aura (dan is het nabeeld een scherpe Super Sonic en geen gele vlek). */
const STILL: Record<string, string> = {
  sonicss_up: 'sonicss_g_up_0', sonicss_down: 'sonicss_g_down_0', sonicss_spin: 'sonicss_g_side_0', sonicss_upside: 'sonicss_g_upside_0', sonicss_downside: 'sonicss_g_downside_0',
};
/** Een gouden nabeeld van Super Sonic dat blijft staan tot je er iets mee doet. */
function echo(scene: Phaser.Scene, s: Sprite, x: number, y: number, frame = s.frame.name, flip = s.flipX, alpha = 0.7, tint = 0xffe27a) {
  return scene.add.sprite(x, y, frame === s.frame.name ? s.texture.key : 'sonicfx', frame).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY).setFlipX(flip).setTint(tint).setAlpha(alpha).setDepth(s.depth - 1);
}
/** Nabeeld dat meteen uitdooft (het spoor achter iemand die vliegt). */
function echoTrail(scene: Phaser.Scene, s: Sprite, ms = 240, tint = 0xfff0a0) {
  const g = echo(scene, s, s.x, s.y, STILL[s.anims.currentAnim?.key ?? ''] ?? s.frame.name, s.flipX, 0.6, tint);
  scene.tweens.add({ targets: g, alpha: 0, duration: ms, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
}

/** Zijn stat gaat omhoog in zijn Super-vorm: de aura vlamt op en nabeelden schieten uit hem (in plaats van de gewone pijltjes). */
export function superBoost(scene: Phaser.Scene, s: Sprite) {
  audio.sfx('statup', { volume: 0.6 });
  void flare(scene, s, 0.35, 130).then(() => flare(scene, s, 0, 300, 'Sine.easeIn'));
  groundWave(scene, s.x, s.y, 2.6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const g = echo(scene, s, s.x, s.y, undefined, undefined, 0.6 - i * 0.15);
      scene.tweens.add({ targets: g, x: s.x + side * (26 + i * 20), alpha: 0, duration: 340, delay: i * 50, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
    }
  }
}

/**
 * De transformatie, zoals in het echte einde van Sonic Advance 2: hij zweeft omhoog, de zeven emeralds draaien om hem heen, hij knippert
 * steeds sneller wit, alles wordt wit, en daar is de grote tekening van Super Sonic. Daarna de power-up.
 */
export async function superSonicTransform(c: Pick<HeroCtx, 'scene' | 's' | 'home' | 'dir'> & { onSuper: () => void }) {
  const { scene, s, home } = c;
  const D = s.depth;
  const dim = scene.add.rectangle(0, 0, W, H, 0x0a1030, 1).setOrigin(0).setAlpha(0).setDepth(D - 3);
  scene.tweens.add({ targets: dim, alpha: 0.45, duration: 500 });
  // 1. rustig omhoog zweven
  s.play('sonic_jumpup');
  audio.sfx('jump', { volume: 0.6 });
  const high = home.y - 24;
  await tween(scene, { targets: s, y: high, duration: 380, ease: 'Quad.easeOut' });
  s.anims.stop();
  s.setTexture('sonicfx', 'sonicss_transform_0');
  // 2. de emeralds draaien om hem heen over een baan die langzaam kantelt, en laten sterretjes achter; Sonic knippert steeds sneller wit
  const ems = EMERALDS.map(col => scene.add.sprite(s.x, s.y, 'emeralds', `emerald_${col}_0`).setDepth(D + 1).play(`emerald_${col}`));
  audio.sfx('ringchime', { volume: 0.8 });
  const st = { t: 0 };
  let star = 0, flip = 0, white = false;
  await tween(scene, {
    targets: st, t: 1, duration: 1900, ease: 'Linear',
    onUpdate: () => {
      const t = st.t, now = scene.time.now;
      const r = t < 0.14 ? Math.sin((t / 0.14) * Math.PI / 2) : t > 0.9 ? 1 - (t - 0.9) / 0.1 : 1;
      const spin = (1.2 * t + 2.2 * t * t) * Math.PI * 2, tilt = Math.sin(t * 7) * 0.45;
      s.y = high + Math.sin(t * 12) * 3;
      const sparkle = now - star > 55;
      if (sparkle) star = now;
      ems.forEach((e, i) => {
        const a = spin + (i / ems.length) * Math.PI * 2, ex = Math.cos(a) * 62 * r, ey = Math.sin(a) * 20 * r;
        e.setPosition(s.x + ex * Math.cos(tilt) - ey * Math.sin(tilt), s.y - 40 + ex * Math.sin(tilt) + ey * Math.cos(tilt)).setDepth(Math.sin(a) > 0 ? D + 1 : D - 1);
        if (sparkle && Math.random() < 0.4) twinkle(scene, e.x + rnd(-6, 6), e.y + rnd(-4, 8), e.depth);
      });
      if (t > 0.42 && now > flip) {
        white = !white;
        flip = now + Phaser.Math.Linear(150, 40, (t - 0.42) / 0.58);
        s.setFrame(white ? 'sonicss_transform_1' : 'sonicss_transform_0');
        if (white) audio.sfx('ringchime', { volume: 0.25, rate: 0.8 + t });
      }
    },
  });
  ems.forEach(e => e.destroy());
  // 3. alles wit, en de grote tekening (het hele beeld hoog, boven de knoppen)
  const sheet = scene.add.rectangle(0, 0, W, H, 0xffffff, 1).setOrigin(0).setAlpha(0).setDepth(63);
  audio.sfx('explosion2', { volume: 0.45 });
  await tween(scene, { targets: sheet, alpha: 1, duration: 170, ease: 'Quad.easeIn' });
  s.setFrame('sonicss_transform_6');
  const back = scene.add.rectangle(0, 0, W, H, 0x0a1030, 0.55).setOrigin(0).setDepth(60);
  const edge = scene.add.rectangle(W / 2, H / 2, 216, H + 4, 0xffffff, 1).setDepth(61);
  const art = scene.add.image(W / 2, H / 2, 'cutin_supersonic').setScale(2).setDepth(62);
  audio.sfx('emeraldget', { volume: 0.7 });
  scene.tweens.add({ targets: sheet, alpha: 0, duration: 260, ease: 'Quad.easeOut' });
  // (een streep glans glijdt over de tekening)
  const shine = scene.add.graphics().setDepth(62).setBlendMode(ADD), sh = { x: -90 };
  await sleep(scene, 280);
  await tween(scene, {
    targets: sh, x: 300, duration: 560, ease: 'Sine.easeInOut',
    onUpdate: () => {
      shine.clear().fillStyle(0xffffff, 0.35);
      for (let y = 0; y < H; y += 6) {
        const x0 = W / 2 - 104, a = Phaser.Math.Clamp(x0 + sh.x - y * 0.35, x0, x0 + 208), b = Phaser.Math.Clamp(x0 + sh.x + 34 - y * 0.35, x0, x0 + 208);
        if (b > a) shine.fillRect(a, y, b - a, 6);
      }
    },
  });
  shine.destroy();
  await sleep(scene, 160);
  await tween(scene, { targets: sheet, alpha: 1, duration: 90, ease: 'Quad.easeIn' });
  [back, edge, art].forEach(o => o.destroy());

  // 4. de power-up
  s.setData('flare', 0);
  await powerUpFlash(c, sheet);
  for (const o of [sheet, dim]) scene.tweens.add({ targets: o, alpha: 0, duration: 200, onComplete: () => o.destroy() });
  s.setPosition(home.x, home.y).setAlpha(1).setData('flare', 0).play('sonicss_idle');
}
/** De power-up: te snel om te zien. Hij schiet drie keer over het scherm met gouden nabeelden erachter, en die klappen op zijn plek weer in elkaar. */
async function powerUpFlash(c: Parameters<typeof superSonicTransform>[0], sheet: Phaser.GameObjects.Rectangle) {
  const { scene, s, home } = c;
  const cam = scene.cameras.main;
  s.setAlpha(0);
  scene.tweens.add({ targets: sheet, alpha: 0, duration: 160 });
  await sleep(scene, 90);
  s.setAlpha(1);
  for (const [i, y] of [[0, 96], [1, 176], [2, 130]] as const) {
    const right = i % 2 === 0;
    s.play('sonicss_spin').setFlipX(right).setPosition(right ? -60 : W + 60, y);
    audio.sfx('dash', { volume: 0.8, rate: 1 + i * 0.15 });
    const trail = scene.time.addEvent({ delay: 11, loop: true, callback: () => echoTrail(scene, s, 380) });
    const l = scene.add.rectangle(right ? 0 : W, y - 36, W, 3, 0xfff6a0, 0.9).setOrigin(right ? 0 : 1, 0.5).setDepth(16).setBlendMode(ADD).setScale(0, 1);
    scene.tweens.add({ targets: l, scaleX: 1, duration: 170 });
    scene.tweens.add({ targets: l, alpha: 0, scaleY: 0.2, delay: 190, duration: 240, onComplete: () => l.destroy() });
    await tween(scene, { targets: s, x: right ? W + 60 : -60, duration: 185 - i * 15, ease: 'Linear' });
    trail.remove();
  }
  // de nabeelden komen van alle kanten terug en klappen op zijn plek in elkaar
  const n = 8;
  audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    const g = echo(scene, s, home.x + Math.cos(a) * 150, home.y + Math.sin(a) * 74, 'sonicss_idle_0', c.dir > 0, 0);
    scene.tweens.add({ targets: g, x: home.x, y: home.y, alpha: 0.85, duration: 260, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
  }
  await sleep(scene, 260);
  s.setFlipX(c.dir > 0).setPosition(home.x, home.y).play('sonicss_fist');
  c.onSuper();
  s.setData('flare', 0.45);
  cam.flash(90, 255, 246, 200);
  cam.shake(160, 0.007);
  audio.sfx('spinrelease', { volume: 0.8 });
  shockwave(scene, s.x, s.y - 44, GOLD, 90, 380);
  groundWave(scene, s.x, home.y);
  await flare(scene, s, 0, 420, 'Sine.easeInOut');
  s.play('sonicss_thumb');
  await sleep(scene, 420);
}

/** De zeven emeralds springen uit hem en vliegen alle kanten op, met sterretjes erachteraan. */
export function scatterEmeralds(scene: Phaser.Scene, s: Sprite) {
  audio.sfx('ringchime', { volume: 0.7, rate: 1.2 });
  EMERALDS.forEach((col, i) => {
    const a = -Math.PI / 2 + (i / EMERALDS.length) * Math.PI * 2, e = scene.add.sprite(s.x, s.y - 38, 'emeralds', `emerald_${col}_0`).setDepth(s.depth + 2).setScale(0.4).play(`emerald_${col}`);
    const trail = scene.time.addEvent({ delay: 45, loop: true, callback: () => twinkle(scene, e.x + rnd(-4, 4), e.y + rnd(-4, 4), s.depth + 1) });
    // eerst een ring om hem heen, even hangen, en dan weg
    scene.tweens.add({ targets: e, x: s.x + Math.cos(a) * 46, y: s.y - 38 + Math.sin(a) * 34, scale: 1.2, duration: 260, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: e, x: s.x + Math.cos(a) * 560, y: s.y - 38 + Math.sin(a) * 420, delay: 420 + i * 24, duration: 460, ease: 'Cubic.easeIn', onStart: () => audio.sfx('dash', { volume: 0.25, rate: 1.5 + i * 0.08, throttle: 20 }), onComplete: () => { trail.remove(); e.destroy(); } });
  });
}

/** De vorm is op: hij flikkert, de emeralds vliegen uit hem weg, en hij landt weer als gewone Sonic. */
export async function superSonicEnd(scene: Phaser.Scene, s: Sprite, idle: string) {
  const ground = s.y;
  audio.sfx('ringchime', { volume: 0.5, rate: 0.6 });
  // even omhoog, de vlam gaat op en neer
  scene.tweens.add({ targets: s, y: ground - 16, duration: 300, ease: 'Sine.easeOut' });
  const out = scene.add.sprite(s.x, s.y + 6, 'sonicfx').setOrigin(0.5, 1).setScale(s.scaleX * 1.12, s.scaleY).setDepth(s.depth - 1).play('sfx_superauraout');
  out.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => out.destroy());
  for (let i = 0; i < 4; i++) { s.setTintFill(i % 2 ? GOLD : 0xffffff); await sleep(scene, 60); s.clearTint(); await sleep(scene, 50); }
  shockwave(scene, s.x, s.y - 34, GOLD, 60, 360);
  for (let i = 0; i < 10; i++) {
    const g = scene.add.circle(s.x, s.y - 34, rnd(2, 4), GOLD, 0.9).setDepth(s.depth + 1).setBlendMode(ADD);
    const a = (i / 10) * Math.PI * 2;
    scene.tweens.add({ targets: g, x: s.x + Math.cos(a) * 46, y: s.y - 34 + Math.sin(a) * 34, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
  }
  if (out.active) out.destroy();
  scatterEmeralds(scene, s);
  s.play('sonic_fall');
  await tween(scene, { targets: s, y: ground, duration: 240, ease: 'Quad.easeIn' });
  await playDone(scene, s, 'sonic_land', 320);
  s.play(idle);
  await sleep(scene, 420);
}

/** Welke vlieg-frames bij een richting horen (schuin, recht omhoog, recht omlaag of opzij). */
function flyAnim(dx: number, dy: number) {
  const t = Math.abs(dy) / Math.max(0.001, Math.abs(dx));
  return t > 2.2 ? (dy < 0 ? 'sonicss_up' : 'sonicss_down') : t > 0.42 ? (dy < 0 ? 'sonicss_upside' : 'sonicss_downside') : 'sonicss_spin';
}
/** Hoe hoog zijn lijf boven de onderkant van het frame zit (de vlieg-frames zijn 64 px hoog, opzij 36). */
const flyMid = (anim: string) => anim === 'sonicss_spin' ? 18 : 28;

/** In een rechte lijn dwars door (cx, cy) vliegen, van buiten beeld naar buiten beeld, onder hoek `rot`. */
export async function flyThrough(c: HeroCtx, cx: number, cy: number, rot: number, ms: number, onHit: () => void, trail = () => c.ghost(c.s, GOLD)) {
  const { scene, s } = c;
  const dx = Math.cos(rot), dy = Math.sin(rot), R = 330;
  const anim = flyAnim(dx, dy), mid = flyMid(anim) * s.scaleY;
  s.play(anim).setFlipX(dx > 0).setPosition(cx - dx * R, cy - dy * R + mid);
  let hit = false;
  const ev = scene.time.addEvent({ delay: 12, loop: true, callback: trail });
  await tween(scene, {
    targets: s, x: cx + dx * R, y: cy + dy * R + mid, duration: ms, ease: 'Linear',
    onUpdate: () => { if (!hit && (s.x - cx) * dx + (s.y - mid - cy) * dy >= 0) { hit = true; onHit(); } },
  });
  ev.remove();
}

/**
 * Super Dash in de laatste beurt van Super Sonic (de andere beurten: superTurns.ts): zo snel dat zijn nabeelden blijven hangen. Hij vliegt acht keer door het doelwit, en elke keer
 * blijft er een gouden Super Sonic in de lucht staan, tot ze hem omsingelen. Dan wijst hij, en duiken ze er een voor een op; zelf maakt
 * hij het af met de grote laser, en glijdt dan met zijn nabeelden achter zich aan terug naar zijn plek.
 */
export async function superDash(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  // (het gevecht verhuist naar de ruimte, net als het echte einde van Sonic Advance 2)
  const far = !c.missed && !c.echo, trip = new Voyage(scene, c.zone), a0 = far ? aboard(c) : undefined;
  const tc = c.center(target), shown = { x: tc.x + (c.missed ? dir * 46 : 0), y: tc.y };
  const facing = s.flipX, D = s.depth;
  const dim = scene.add.rectangle(0, 0, W, H, 0x05041c, 1).setOrigin(0).setAlpha(0).setDepth(Math.min(D, target.depth) - 3);
  // 1. opladen: hij balt zijn vuist, zijn aura vlamt op, en hij trilt zo snel dat er links en rechts nabeelden uit hem komen
  s.play('sonicss_fist');
  audio.sfx('spindash', { volume: 0.7 });
  scene.tweens.add({ targets: dim, alpha: far ? 0.25 : 0.72, duration: 420 });
  void flare(scene, s, 0.4, 440, 'Quad.easeIn');
  let side = 1, wide = 14;
  const shiver = scene.time.addEvent({
    delay: 34, loop: true, callback: () => {
      side = -side; wide = Math.min(58, wide + 4);
      const g = echo(scene, s, s.x + side * 4, s.y, undefined, undefined, 0.65);
      scene.tweens.add({ targets: g, x: s.x + side * wide, alpha: 0, duration: 200, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
    },
  });
  await sleep(scene, 480);
  shiver.remove();
  // ...en weg is hij: alleen zijn nabeeld staat er nog
  const left = echo(scene, s, s.x, s.y, undefined, undefined, 0.85);
  scene.tweens.add({ targets: left, alpha: 0, duration: far ? 160 : 620, delay: far ? 60 : 120, onComplete: () => left.destroy() });
  s.setData('flare', 0);
  shockwave(scene, s.x, s.y - 40, GOLD, 70, 300);
  groundWave(scene, s.x, home.y);
  cam.shake(120, 0.006);

  if (a0) {
    // recht omhoog, met het doelwit voor zich uit, tot de aarde onder ze hangt
    const ghosts = scene.time.addEvent({ delay: 12, loop: true, callback: () => echoTrail(scene, s, 260) }), mid = flyMid('sonicss_up') * s.scaleY;
    s.play('sonicss_up').setFlipX(facing).setPosition(tc.x, c.floor + mid);
    audio.sfx('dash', { volume: 0.8 });
    await tween(scene, { targets: s, y: tc.y + 34 + mid, duration: 110, ease: 'Quad.easeIn' });
    impact(scene, tc.x, tc.y + 10, dir, GOLD, 2);
    cam.flash(80, 255, 246, 200);
    cam.shake(200, 0.012);
    audio.sfx('bosshit', { volume: 0.7 });
    const fire = burn(scene, () => ({ x: s.x, y: s.y - 20 }), 1, 1.9, 16, 18.4), rise = trip.up(950), at = { x: W / 2 + dir * 40, y: 112 };
    void a0.to(at.x, at.y, 420, { angle: dir * 360 });
    await tween(scene, { targets: s, x: at.x, y: at.y + 72 + mid, duration: 420, ease: 'Quad.easeOut' });
    await rise;
    await trip.toSpace('earth', 520);
    fire();
    ghosts.remove();
    target.setAngle(0);
    impact(scene, at.x, at.y + 8, dir, GOLD, 1.8);
    audio.sfx('punch', { volume: 0.6 });
    s.setPosition(W / 2, -90);
    const m = c.center(target);
    [tc.x, tc.y, shown.x, shown.y] = [m.x, m.y, m.x, m.y];
    await sleep(scene, 160);
  }

  // 2. acht keer erdoorheen; elke keer blijft er een nabeeld hangen, tot ze hem omsingelen (plek = midden van zijn lijf, vanaf het doelwit)
  const BODY = 22 * s.scaleY;
  const spots: Array<[number, number]> = [[-98, -30], [94, 36], [-50, 56], [46, -54], [-84, 42], [96, -26], [-42, -56], [40, 58]];
  const held: Sprite[] = [];
  for (let i = 0; i < spots.length; i++) {
    const [ox, oy] = spots[i], rot = Math.atan2(oy, ox), dx = Math.cos(rot);
    audio.sfx('dash', { volume: 0.55, rate: 1 + i * 0.08 });
    await flyThrough(c, shown.x, shown.y, rot, 132 - i * 7, () => {
      const x = Phaser.Math.Clamp(shown.x + ox, 24, W - 24), y = Phaser.Math.Clamp(shown.y + oy, 34, 200);
      const g = echo(scene, s, x, y + BODY, 'sonicss_idle_0', x < shown.x, 0, 0xffffff).setDepth(D + (oy > 0 ? 1 : -1));
      scene.tweens.add({ targets: g, alpha: 0.78, duration: 110 });
      scene.tweens.add({ targets: g, y: g.y - 5, duration: 380 + i * 20, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      held.push(g);
      if (c.missed) return;
      audio.sfx('enemyhit', { volume: 0.5, rate: 0.9 + i * 0.08 });
      impact(scene, tc.x, tc.y, dx > 0 ? 1 : -1, i % 2 ? 0xffffff : GOLD, 1.2);
      jolt(scene, target, dx > 0 ? 1 : -1, 5);
      cam.shake(60, 0.005);
    }, () => echoTrail(scene, s));
  }

  // 3. op de plek van waar hij straks schiet: hij wijst...
  const me = laserSpot(c);
  s.setPosition(me.x, me.y - 16).setFlipX(facing).setData('flare', 0).play('sonicss_point');
  shockwave(scene, me.x, me.y - 44, GOLD, 56, 300);
  audio.sfx('whoosh', { volume: 0.7, rate: 0.8 });
  await tween(scene, { targets: s, y: me.y, duration: 220, ease: 'Back.easeOut' });
  await sleep(scene, 220);
  // ...en de nabeelden duiken er een voor een op, steeds sneller achter elkaar
  await Promise.all([0, 5, 2, 3, 4, 1, 6, 7].map(async (n, i) => {
    const g = held[n];
    await sleep(scene, 20 + i * 62 - i * i * 2);
    scene.tweens.killTweensOf(g);
    g.setTintFill(0xffffff).setAlpha(1);
    await sleep(scene, 34);
    const from = { x: g.x, y: g.y - BODY }, anim = flyAnim(shown.x - from.x, shown.y - from.y), mid = flyMid(anim) * s.scaleY;
    g.clearTint().setDepth(17).setPosition(from.x, from.y + mid).setFrame(STILL[anim]).setFlipX(shown.x > from.x);
    await tween(scene, { targets: g, x: shown.x, y: shown.y + mid, duration: 95, ease: 'Quad.easeIn' });
    streak(scene, from, shown, 0, 0xffd84a, 14);
    // (en schiet erdoorheen)
    scene.tweens.add({ targets: g, x: shown.x + (shown.x - from.x) * 0.7, y: g.y + (shown.y - from.y) * 0.7, alpha: 0, duration: 150, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
    audio.sfx(c.missed ? 'whoosh' : 'punch', { volume: 0.45, rate: 1 + i * 0.05 });
    if (c.missed) return;
    const k = from.x < shown.x ? 1 : -1;
    impact(scene, tc.x + rnd(-10, 10), tc.y + rnd(-12, 12), k, i % 2 ? 0xffffff : GOLD, 1);
    jolt(scene, target, k, 4);
    cam.shake(45, 0.005);
  }));

  // 4. en zelf maakt hij het af: de laser
  a0?.hud(500);
  await superLaser(c);
  if (a0) {
    // en ze vallen samen terug naar de zone
    s.play('sonicss_idle');
    const fall = trip.down(560), smoke = burn(scene, () => c.center(target), -1, 1.3, 18, 18.4);
    scene.tweens.add({ targets: dim, alpha: 0, duration: 420 });
    scene.tweens.add({ targets: target, x: a0.x, y: a0.y - 70, angle: dir * 360, duration: 560, ease: 'Sine.easeIn' });
    await Promise.all([fall, tween(scene, { targets: s, x: home.x + dir * 20, y: home.y - 54, duration: 560, ease: 'Sine.easeInOut' })]);
    smoke();
    await a0.crash(90);
    crater(c, a0.x, 0.8, [GOLD, 0xffffff]);
    cam.shake(280, 0.012);
    audio.sfx('explosion', { volume: 0.7, rate: 0.8 });
    a0.home();
    s.setDepth(20);
  }

  // 5. in de A-houding vloeiend terug naar zijn plek, met nabeelden achter zich aan
  scene.tweens.add({ targets: dim, alpha: 0, duration: 420, onComplete: () => dim.destroy() });
  s.play('sonicss_idle');
  audio.sfx('dash', { volume: 0.5, rate: 1.3 });
  const trail = scene.time.addEvent({ delay: 24, loop: true, callback: () => echoTrail(scene, s, 280) });
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 340, ease: 'Cubic.easeInOut' });
  trail.remove();
  if (a0) a0.home();
  await sleep(scene, 160);
}

// ---------------------------------------------------------------- de laser (Super Dash en Super Combo)
/** Waar hij hangt om te schieten: op afstand, met zijn handen op de hoogte van het doelwit (mist hij, dan gaat de straal eroverheen). */
export function laserSpot(c: HeroCtx) {
  const tc = c.center(c.target);
  return {
    x: c.dir > 0 ? Phaser.Math.Clamp(tc.x - 130, 130, 216) : Phaser.Math.Clamp(tc.x + 96, 180, 340),
    y: tc.y + 28 * c.s.scaleY - (c.missed ? 48 : 0),
  };
}

/**
 * Beide handen naar voren, een bal van licht, en dan een grote gouden laser het hele scherm over, met de klap (strike) op het einde.
 * Sonic moet al op zijn plek hangen (laserSpot). Getekend in blokjes van 4 px, zodat hij bij de pixels van de sprites past.
 */
export async function superLaser(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target);
  s.play('sonicss_clash');
  const hx = s.x + dir * 20 * s.scaleX, hy = s.y - 28 * s.scaleY;
  // 1. opladen: licht stroomt naar zijn handen
  audio.sfx('beamcharge', { volume: 0.8, rate: 1.7 });
  void flare(scene, s, 0.25, 520, 'Quad.easeIn');
  const orb = [[15, GOLD, 0.55], [10, 0xfff08a, 0.9], [6, 0xffffff, 1]].map(([r, col, al]) => scene.add.circle(hx, hy, r, col, al).setDepth(19).setBlendMode(ADD).setScale(0.1));
  scene.tweens.add({ targets: orb, scale: 1.25, duration: 560, ease: 'Quad.easeIn' });
  const suck = scene.time.addEvent({
    delay: 14, loop: true, callback: () => {
      const a = Math.random() * Math.PI * 2, r = rnd(50, 110);
      const l = scene.add.rectangle(hx + Math.cos(a) * r, hy + Math.sin(a) * r, rnd(10, 26), 2, rnd(0, 1) ? GOLD : 0xffffff, 0.95).setRotation(a).setDepth(18).setBlendMode(ADD);
      scene.tweens.add({ targets: l, x: hx, y: hy, scaleX: 0.2, duration: 190, ease: 'Quad.easeIn', onComplete: () => l.destroy() });
    },
  });
  cam.shake(560, 0.003);
  await sleep(scene, 560);
  suck.remove();
  // 2. een dun lijntje vooruit, een tel niets...
  const len = dir > 0 ? W + 12 - hx : hx + 12;
  const aim = scene.add.rectangle(hx, hy, len, 2, 0xffffff, 0.9).setOrigin(dir > 0 ? 0 : 1, 0.5).setDepth(18).setBlendMode(ADD);
  await sleep(scene, 90);
  aim.destroy();
  // 3. ...en VUUR
  audio.sfx('laser', { volume: 1, rate: 0.9 });
  audio.sfx('explosion', { volume: 0.8, rate: 0.8 });
  cam.flash(140, 255, 248, 200);
  cam.shake(1050, 0.011);
  shockwave(scene, hx, hy, 0xffffff, 70, 260);
  const glow = scene.add.graphics().setDepth(17).setBlendMode(ADD), core = scene.add.graphics().setDepth(18);
  const st = { w: 0 };
  const SEG = 4;
  const draw = () => {
    const t = scene.time.now;
    glow.clear(); core.clear();
    const layer = (g: Phaser.GameObjects.Graphics, half: number, color: number, alpha: number, jit: number, seed: number) => {
      g.fillStyle(color, alpha);
      for (let x = 0; x < len; x += SEG) {
        // (begint smal bij zijn handen en wordt snel breed; de golfjes lopen met de straal mee)
        const ramp = Math.min(1, 0.42 + (x / 52) * 0.58);
        const n = Math.sin((x - t * 0.9) * 0.07 + seed) * jit + Math.sin((x - t * 1.5) * 0.17 + seed * 2) * jit * 0.7;
        const h = Math.max(1, Math.round(((half * ramp + n * Math.min(1, x / 30)) * st.w) / 2)) * 2;
        g.fillRect(dir > 0 ? hx + x : hx - x - SEG, hy - h, SEG, h * 2);
      }
    };
    layer(glow, 50, 0xff8a1a, 0.22, 5, 1);
    layer(glow, 42, 0xffb42a, 0.35, 4, 2);
    layer(core, 34, 0xffa812, 1, 4, 3);
    layer(core, 28, 0xffdc2e, 1, 3, 4);
    layer(core, 19, 0xfff69a, 1, 3, 5);
    layer(core, 11, 0xffffff, 1, 2, 6);
    // snelle strepen in de straal
    for (let i = 0; i < 7; i++) {
      const x = (t * (1.1 + i * 0.13) + i * 97) % len, y = hy + (i - 3) * 8 * st.w;
      core.fillStyle(i % 2 ? 0xffffff : 0xffe96a, 0.9).fillRect(dir > 0 ? hx + x : hx - x - 34, y, 34, 2);
    }
    const r = (21 + Math.sin(t / 22) * 3) * st.w;
    core.fillStyle(0xffdc2e, 1).fillCircle(hx, hy, r + 5).fillStyle(0xffffff, 1).fillCircle(hx, hy, r);
  };
  const paint = scene.time.addEvent({ delay: 16, loop: true, callback: draw });
  orb.forEach(o => o.destroy());
  scene.tweens.add({ targets: st, w: 1, duration: 130, ease: 'Back.easeOut' });
  void flare(scene, s, 0.4, 160);
  // ringen die met de straal meeschieten, en het doelwit als silhouet in het licht
  const rings = scene.time.addEvent({
    delay: 95, loop: true, callback: () => {
      const e = scene.add.ellipse(hx + dir * 20, hy, 14, 74).setStrokeStyle(3, 0xffffff, 0.95).setFillStyle(0, 0).setDepth(19);
      scene.tweens.add({ targets: e, x: hx + dir * len, scaleY: 1.5, duration: 300, ease: 'Quad.easeIn', onComplete: () => e.destroy() });
    },
  });
  const depth = target.depth;
  if (!c.missed) target.setDepth(19).setTintFill(0x7a3c00);
  for (let i = 0; i < 7; i++) {
    await sleep(scene, 95);
    if (c.missed) continue;
    jolt(scene, target, dir, 6);
    audio.sfx('enemyhit', { volume: 0.35, rate: 1 + i * 0.06 });
    for (let k = 0; k < 4; k++) {
      const p = scene.add.rectangle(tc.x, tc.y + rnd(-24, 24), rnd(6, 18), 3, rnd(0, 1) ? 0xffffff : GOLD, 1).setDepth(19).setBlendMode(ADD);
      scene.tweens.add({ targets: p, x: tc.x + dir * rnd(50, 130), y: p.y + rnd(-50, 50), alpha: 0, duration: rnd(180, 300), onComplete: () => p.destroy() });
    }
  }
  // 4. de klap, en de straal knijpt dicht tot een lijntje
  if (!c.missed) target.setDepth(depth).clearTint();
  c.strike();
  if (!c.missed) {
    cam.flash(260, 255, 246, 190);
    cam.shake(420, 0.018);
    audio.sfx('bosshit');
    fxOnce(scene, tc.x, tc.y, 'fx_slash', 2.2, 19, dir < 0);
    for (let i = 0; i < 5; i++) scene.time.delayedCall(i * 70, () => fxOnce(scene, tc.x + rnd(-26, 26), tc.y + rnd(-20, 18), 'fx_burst', 2, 19));
    shockwave(scene, tc.x, tc.y, GOLD, 140, 480);
    shockwave(scene, tc.x, tc.y, 0xffffff, 90, 360);
  }
  await sleep(scene, 170);
  rings.remove();
  void flare(scene, s, 0, 260);
  await tween(scene, { targets: st, w: 0.02, duration: 220, ease: 'Cubic.easeIn' });
  paint.remove();
  glow.destroy(); core.destroy();
}
