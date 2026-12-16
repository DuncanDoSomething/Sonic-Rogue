// ---------------------------------------------------------------------------
// Sonics vier gewone moves: Attack, Homing Attack, Light Speed Combo en Super Combo (zelfde stijl als zijn Move Upgrades).
// Alleen beeld en geluid; de schade gaat via `strike()`. Sprites: 'sonicfx' en 'sbmoves'.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { EMERALDS } from '../data/zones';
import { fxOnce, shockwave } from './ultimates';
import { afterimage, closeIn, impact, jolt, playDone, playUntil, powerUp, sbfx, sleep, speedLines, tween, type HeroCtx } from './heroMoves';
import { flipHome, hitFx, sfx, streak } from './sonicMoves';
import { beam, flyThrough, laserSpot, pillar, risingDust, superAura, superLaser } from './superSonic';

const W = 480, H = 270;
const ADD = Phaser.BlendModes.ADD;
const BLUE = 0x5aa8ff, SKY = 0x9ad8ff, GOLD = 0xffe14a;
const rnd = Phaser.Math.Between;

// ---------------------------------------------------------------- Attack
/** de vier klappen van de gewone aanval: [animatie, frame van de klap, effect erbij]; nooit twee keer dezelfde achter elkaar */
const JABS: Array<[string, string, 'none' | 'swirl' | 'burst']> = [
  ['sonic_kick', '14_3', 'none'], ['sonic_windmill', 'windmill_4', 'swirl'], ['sonic_eagle', 'eagle_4', 'burst'], ['sonic_topkick', '15_4', 'none'],
];
let lastJab = -1;

/** In een blauwe flits erheen, een stoot en meteen een trap (elke keer een andere), en met een salto terug. */
export async function sonicAttack(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const pos = closeIn(c, Math.max(32, target.displayWidth * 0.5 + 20)), up = c.bodyHeight(s) * 0.45;
  lastJab = (lastJab + rnd(1, JABS.length - 1)) % JABS.length;
  const [anim, at, extra] = JABS[lastJab];
  // 1. erheen
  s.play('sonic_dashto');
  audio.sfx('dash', { volume: 0.6 });
  c.dust(s.x - dir * 8, s.y, 3);
  const trail = scene.time.addEvent({ delay: 18, loop: true, callback: () => c.ghost(s, BLUE) });
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 150, ease: 'Quad.easeIn' });
  trail.remove();
  streak(scene, home, pos, up, BLUE, 10);
  // 2. stoot
  await playUntil(scene, s, 'sonic_punch', '13_3', 240);
  if (!c.missed) { audio.sfx('punch', { volume: 0.45, rate: 1.25 }); impact(scene, pos.tc.x - dir * 6, pos.tc.y, dir, 0xffffff, 0.8); jolt(scene, target, dir, 3); }
  await sleep(scene, 40);
  // 3. en de trap die telt
  await playUntil(scene, s, anim, at, 420);
  c.strike();
  hitFx(c, pos.tc.x - dir * 6, pos.tc.y - 2, 1.2);
  if (!c.missed && extra === 'swirl') sfx(scene, pos.tc.x, pos.tc.y, 'sfx_swirl', { scale: 1.6, flip: dir > 0, rate: 1.2 });
  if (!c.missed && extra === 'burst') sfx(scene, pos.tc.x, pos.tc.y, 'sfx_airburst', { scale: 1, flip: dir > 0, rate: 1.4, depth: 17 });
  await sleep(scene, 120);
  await flipHome(c, 26);
}

// ---------------------------------------------------------------- Homing Attack
/** Opspringen, het vizier klikt vast, als blauwe draaikolk erdoorheen, en van het doelwit afketsen in een salto. */
export async function homingAttack(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const tc = c.center(c.target);
  // 1. omhoog, oprollen, en even blijven hangen terwijl hij mikt
  s.play('sonic_jumpup');
  audio.sfx('jump', { volume: 0.8 });
  c.dust(s.x, s.y, 3);
  await tween(scene, { targets: s, y: home.y - 76, x: home.x + dir * 20, duration: 210, ease: 'Quad.easeOut' });
  s.play('sonic_ball');
  const hover = scene.tweens.add({ targets: s, y: s.y + 5, duration: 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  await c.lockOn(c.target);
  hover.stop();
  // 2. erop af: draaikolk met een lichtbaan erachter
  s.play('sonic_ballet');
  s.anims.timeScale = 1.5;
  audio.sfx('dash', { volume: 0.9 });
  const from = { x: s.x, y: s.y };
  const trail = scene.time.addEvent({ delay: 11, loop: true, callback: () => c.ghost(s, BLUE) });
  await tween(scene, { targets: s, x: tc.x - dir * (c.missed ? -30 : 10), y: tc.y + 16, duration: 105, ease: 'Linear' });
  trail.remove();
  streak(scene, from, { x: s.x, y: s.y }, 16, BLUE, 16);
  c.strike();
  if (!c.missed) {
    sbfx(scene, tc.x, tc.y, 'sbfx_airslash', 1.9, 19, dir > 0);
    sfx(scene, tc.x, tc.y, 'sfx_swirl', { scale: 1.9, flip: dir > 0, rate: 1.2 });
    sfx(scene, tc.x, tc.y, 'sfx_airburst', { scale: 1.2, flip: dir > 0, rate: 1.3, depth: 17 });
    shockwave(scene, tc.x, tc.y, SKY, 54, 260);
  }
  // 3. afketsen: omhoog rollen, uitvouwen, en landen met de SPD-gloed
  s.anims.timeScale = 1;
  await tween(scene, { targets: s, x: s.x - dir * 46, y: Math.max(s.y - 52, c.bodyHeight(s) + 4), duration: 190, ease: 'Quad.easeOut' });
  s.play('sonic_balletout');
  await tween(scene, { targets: s, x: (s.x + home.x) / 2 - dir * 10, y: s.y - 8, duration: 130, ease: 'Sine.easeOut' });
  s.play('sonic_fall');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 210, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 4);
  if (!c.missed) powerUp(scene, s, BLUE);
  await playDone(scene, s, 'sonic_land', 300);
}

// ---------------------------------------------------------------- Light Speed Combo
/** Een spoor van rings naar het doelwit: Sonic volgt het als een lichtstraal (Light Speed Dash) en slaat van alle kanten tegelijk. */
export async function lightSpeedCombo(c: HeroCtx) {
  const { scene, s, target, home, dir } = c;
  const cam = scene.cameras.main;
  const gap = Math.max(34, target.displayWidth * 0.5 + 22);
  const pos = closeIn(c, gap), tc = pos.tc, up = c.bodyHeight(s) * 0.45;
  const facing = s.flipX;
  const hit = (size: number, rate: number) => {
    if (c.missed) { audio.sfx('whoosh', { volume: 0.5, rate }); return; }
    audio.sfx('punch', { volume: 0.7, rate });
    impact(scene, tc.x - dir * 6 + rnd(-4, 4), tc.y + rnd(-8, 6), dir, SKY, size);
    jolt(scene, target, dir);
    cam.shake(50, 0.003);
  };
  // 1. de rings verschijnen een voor een op een boog, Sonic staat klaar en begint te gloeien
  s.play('sonic_ready');
  const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(home.x + dir * 12, home.y - up),
    new Phaser.Math.Vector2((home.x + pos.x) / 2 - dir * 10, Math.min(home.y, pos.y) - 78), new Phaser.Math.Vector2(pos.x, pos.y - up));
  const n = 9;
  const rings = Array.from({ length: n }, (_, i) => {
    const p = curve.getPoint((i + 0.5) / n);
    const r = scene.add.sprite(p.x, p.y, 'ui', 'ring_0').setScale(0).setDepth(16).play('ring_spin');
    scene.tweens.add({ targets: r, scale: 1, duration: 130, delay: i * 26, ease: 'Back.easeOut' });
    return r;
  });
  const glow = scene.add.circle(s.x, s.y - up, 24, BLUE, 0.5).setDepth(s.depth - 1).setBlendMode(ADD).setScale(0.2);
  scene.tweens.add({ targets: glow, scale: 1.5, duration: 330, ease: 'Quad.easeIn' });
  audio.sfx('spindash', { volume: 0.5, rate: 1.2 });
  await sleep(scene, 360);
  glow.destroy();
  // 2. als een lichtstraal over de boog, elke ring pakt hij mee
  shockwave(scene, s.x, s.y - up, BLUE, 46, 240);
  audio.sfx('dash', { volume: 0.9 });
  s.play('sonic_dashto').setTint(0xc8e4ff);
  const stop = speedLines(scene, dir, 260, SKY);
  const st = { t: 0 };
  let got = 0, prev = { x: s.x, y: s.y };
  await tween(scene, {
    targets: st, t: 1, duration: 230, ease: 'Quad.easeIn',
    onUpdate: () => {
      const p = curve.getPoint(st.t);
      s.setPosition(p.x, p.y + up);
      streak(scene, prev, { x: s.x, y: s.y }, up, SKY, 14);
      c.ghost(s, BLUE);
      prev = { x: s.x, y: s.y };
      while (got < n && st.t >= (got + 0.5) / n) {
        const r = rings[got++];
        audio.sfx('ringchime', { volume: 0.3, rate: 1 + got * 0.07 });
        const sp = scene.add.sprite(r.x, r.y, 'ui', 'sparkle_0').setDepth(17).play('sparkle');
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
        r.destroy();
      }
    },
  });
  rings.forEach(r => r.active && r.destroy());
  stop();
  s.clearTint().setPosition(pos.x, pos.y);
  // 3. stoot, trap
  await playUntil(scene, s, 'sonic_punch', '13_3', 400);
  hit(1, 1);
  await sleep(scene, 35);
  await playUntil(scene, s, 'sonic_kick', '14_3', 400);
  hit(1.1, 1.08);
  await sleep(scene, 45);
  // 4. weg in een flits, en van alle kanten tegelijk
  s.setAlpha(0);
  audio.sfx('dash', { volume: 0.5, rate: 1.3 });
  const spots: Array<[number, number, string]> = [
    [-1, 0, 'sb_sonic_13_3'], [1, -18, 'sb_sonic_14_3'], [-1, -26, 'sb_sonic_14_2'], [1, 4, 'sb_sonic_13_3'],
    [-1, -10, 'sb_sonic_13_2'], [1, -30, 'sb_sonic_14_3'], [-1, 6, 'sb_sonic_14_3'], [1, -8, 'sb_sonic_13_3'],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [side, dy, frame] = spots[i];
    const gx = tc.x + side * dir * (gap - 4 + rnd(0, 6));
    afterimage(c, gx, pos.y + dy, frame, side < 0 ? facing : !facing);
    streak(scene, { x: gx, y: pos.y + dy }, { x: tc.x - side * dir * 30, y: pos.y - dy * 0.4 }, up, i % 2 ? SKY : BLUE, 6);
    if (!c.missed) {
      audio.sfx('punch', { volume: 0.5, rate: 1.1 + i * 0.05 });
      impact(scene, tc.x + side * dir * 6, tc.y + dy * 0.5 + rnd(-4, 4), side < 0 ? dir : -dir, 0xffffff, 0.8);
      jolt(scene, target, side < 0 ? dir : -dir, 2);
    } else audio.sfx('whoosh', { volume: 0.35, rate: 1.2 + i * 0.05 });
    await sleep(scene, 48);
  }
  cam.shake(90, 0.004);
  // 5. de afsluiter: Sonic Updraft, en een blauwe ontploffing
  s.setPosition(pos.x, pos.y).setAlpha(1);
  c.ghost(s, BLUE);
  await playUntil(scene, s, 'sonic_updraft', 'updraft_3', 500);
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 1, rate: 0.85 });
    impact(scene, tc.x - dir * 6, tc.y - 6, dir, GOLD, 1.8);
    sfx(scene, tc.x, tc.y + 28, 'sfx_quake', { scale: 1.7, ground: true, rate: 1.2, depth: 19 });
    shockwave(scene, tc.x, tc.y, SKY, 80, 320);
    cam.flash(90, 200, 230, 255);
    cam.shake(160, 0.008);
  }
  await sleep(scene, 240);
  await flipHome(c, 34);
}

// ---------------------------------------------------------------- Super Combo (ultimate)
/** Even Super Sonic: een korte ontlading, vijf gouden banen dwars door het doelwit, en dan met beide handen een grote laser. */
export async function superCombo(c: HeroCtx) {
  const { scene, s, target, home, dir } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), shown = { x: tc.x + (c.missed ? dir * 46 : 0), y: tc.y };
  const facing = s.flipX, D = s.depth;
  const dim = scene.add.rectangle(0, 0, W, H, 0x120e00, 1).setOrigin(0).setAlpha(0).setDepth(Math.min(D, target.depth) - 3);
  scene.tweens.add({ targets: dim, alpha: 0.72, duration: 260 });
  // 1. omhoog, de emeralds vliegen in hem
  s.play('sonic_jumpup');
  await tween(scene, { targets: s, y: home.y - 34, duration: 220, ease: 'Quad.easeOut' });
  s.play('sonicss_transform').anims.pause();
  const ems = EMERALDS.map(col => scene.add.sprite(s.x, s.y, 'emeralds', `emerald_${col}_0`).setDepth(D + 1).play(`emerald_${col}`));
  const orbit = { a: 0, r: 84 };
  audio.sfx('ringchime');
  await tween(scene, {
    targets: orbit, a: Math.PI * 2.6, r: 0, duration: 620, ease: 'Sine.easeIn',
    onUpdate: () => ems.forEach((e, i) => {
      const a = orbit.a + (i / ems.length) * Math.PI * 2;
      e.setPosition(s.x + Math.cos(a) * orbit.r, s.y - 42 + Math.sin(a) * orbit.r * 0.5).setDepth(Math.sin(a) > 0 ? D + 1 : D - 1);
    }),
  });
  ems.forEach(e => e.destroy());
  // 2. goud: de zuil van licht achter hem
  cam.flash(220, 255, 255, 255);
  cam.shake(360, 0.009);
  audio.sfx('explosion2', { volume: 0.6 });
  s.play('sonicss_idle');
  const aura = superAura(scene, s, undefined, 0);
  const burn = scene.time.addEvent({ delay: 16, loop: true, callback: () => superAura(scene, s, aura, scene.time.now) });
  const dust = risingDust(scene, s.x, home.y, 40);
  pillar(scene, s.x, home.y + 4, 64, 620, D - 2);
  shockwave(scene, s.x, s.y - 42, GOLD, 120, 480);
  await sleep(scene, 480);
  dust.remove();
  // 3. omhoog het beeld uit, en vijf keer erdoorheen, steeds sneller
  s.play('sonicss_up');
  audio.sfx('dash', { volume: 0.9 });
  await tween(scene, { targets: s, y: -90, duration: 130, ease: 'Quad.easeIn' });
  const beams: Phaser.GameObjects.Container[] = [];
  const angles = [0.42, Math.PI - 0.16, -0.62, Math.PI + 0.34, 1.35];
  for (let i = 0; i < angles.length; i++) {
    const rot = dir > 0 ? angles[i] : Math.PI - angles[i];
    audio.sfx('dash', { volume: 0.6, rate: 1 + i * 0.1 });
    await flyThrough(c, shown.x, shown.y, rot, 165 - i * 12, () => {
      const b = beam(scene, shown.x, shown.y, rot, GOLD, 6);
      beams.push(b);
      scene.tweens.add({ targets: b, alpha: 0, scaleY: 0.1, duration: 620, onComplete: () => b.destroy() });
      if (c.missed) return;
      fxOnce(scene, tc.x, tc.y, 'fx_burst', 1.3, 18);
      impact(scene, tc.x, tc.y, dir, GOLD, 1.3);
      jolt(scene, target, i % 2 ? -dir : dir, 5);
      cam.shake(70, 0.006);
      audio.sfx('enemyhit', { volume: 0.6, rate: 0.95 + i * 0.07 });
    });
  }
  // 4. op afstand, beide handen naar voren: een grote laser dwars over het scherm (zijn handen op de hoogte van het doelwit)
  const at = laserSpot(c);
  s.setPosition(at.x, at.y).setFlipX(facing).setAlpha(1);
  shockwave(scene, s.x, s.y - 44, GOLD, 50, 260);
  await superLaser(c);
  await tween(scene, { targets: s, x: s.x - dir * 18, duration: 300, ease: 'Quad.easeOut' });
  // 5. het goud dooft, en als gewone Sonic met een salto terug
  burn.remove();
  aura.destroy();
  cam.flash(140, 255, 255, 255);
  scene.tweens.add({ targets: dim, alpha: 0, duration: 280, onComplete: () => dim.destroy() });
  for (let i = 0; i < 10; i++) {
    const p = scene.add.circle(s.x, s.y - 34, rnd(2, 4), GOLD, 0.9).setDepth(D + 1).setBlendMode(ADD), a = (i / 10) * Math.PI * 2;
    scene.tweens.add({ targets: p, x: s.x + Math.cos(a) * 46, y: s.y - 34 + Math.sin(a) * 34, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
  await flipHome(c, 40);
}
