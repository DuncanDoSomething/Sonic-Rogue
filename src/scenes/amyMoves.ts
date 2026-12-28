// ---------------------------------------------------------------------------
// Alle moves van Amy: haar vier gewone moves (Attack, Piko Hammer, Hammer Twirl, Tornado Hammer) en de Move Upgrades
// (docs/design/move-upgrades.md). Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// Sprites: 'amyfx' (tools/build_amy_moves.py). Grote hamers, harten, rozenblaadjes, en een doelwit dat plat slaat.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import type { Card } from '../data/fighters';
import { bigText, fxOnce, shockwave } from './ultimates';
import { closeIn, impact, jolt, playDone, playUntil, powerUp, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, stars, trail } from './moveFx';
import { sfx } from './sonicMoves';

const W = 480, H = 270;
const ADD = Phaser.BlendModes.ADD;
const ROSE = 0xff8fc8, DEEP = 0xff4a9a, GOLD = 0xffd23a, HAMMER = 0xffa030, LEAF = 0x7cf07c;
const rnd = Phaser.Math.Between;
const rndF = Phaser.Math.FloatBetween;
type Sprite = Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };

// ---------------------------------------------------------------- bouwstenen
/** Hartjes die uit een punt springen en wiegend omhoog zweven. */
function lovePop(scene: Phaser.Scene, x: number, y: number, n: number, r = 34, kind: 'afx_heart' | 'afx_healheart' = 'afx_heart') {
  for (let i = 0; i < n; i++) {
    const a = rndF(-Math.PI, 0), d = rndF(0.5, 1) * r;
    const h = scene.add.sprite(x, y, 'amyfx', `${kind}_${rnd(0, 2)}`).setScale(0.4).setDepth(19);
    scene.tweens.add({ targets: h, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, scale: rndF(1.2, 2), duration: 240, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: h, y: `-=${rnd(22, 46)}`, x: `+=${rnd(-10, 10)}`, alpha: 0, delay: 240 + i * 14, duration: rnd(380, 620), ease: 'Sine.easeIn', onComplete: () => h.destroy() });
  }
}
/** Rozenblaadjes die wegwaaien en neerdwarrelen. */
function petals(scene: Phaser.Scene, x: number, y: number, n: number, r = 70) {
  for (let i = 0; i < n; i++) {
    const a = rndF(0, Math.PI * 2), d = rndF(0.3, 1) * r;
    const p = scene.add.ellipse(x, y, rnd(5, 8), rnd(3, 5), [0xff6fa8, 0xffa8cc, 0xff3a7a, 0xffd0e2][rnd(0, 3)]).setDepth(19).setRotation(rndF(0, 3));
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7, rotation: p.rotation + rndF(2, 6), duration: rnd(260, 420), ease: 'Cubic.easeOut' });
    scene.tweens.add({ targets: p, y: `+=${rnd(24, 60)}`, x: `+=${rnd(-26, 26)}`, rotation: `+=${rnd(2, 5)}`, alpha: 0, delay: 400, duration: rnd(600, 1000), ease: 'Sine.easeIn', onComplete: () => p.destroy() });
  }
}
/** CRITICAL! boven het doelwit. Hangt dat zo hoog dat er een HP-vak voor zit (Aero Egg), dan eronder. */
const critWord = (scene: Phaser.Scene, tc: { x: number; y: number }, dir: number) =>
  void (tc.y < 76 ? bigText(scene, tc.x, tc.y + 38, 'CRITICAL!', '#ff8fc8') : bigText(scene, tc.x - dir * 44, Math.max(40, tc.y - 50), 'CRITICAL!', '#ff8fc8'));
/** PLAT: het doelwit klapt in elkaar en veert weer op, zoals in een tekenfilm. */
function squash(c: HeroCtx, flat = 0.35, hold = 170) {
  if (c.missed) return;
  const { scene, target } = c, sx = target.scaleX, sy = target.scaleY;
  target.setScale(sx * (2 - flat) * 0.9, sy * flat);
  scene.time.delayedCall(hold, () => {
    if (!target.active) return;
    scene.tweens.add({ targets: target, scaleX: sx * 0.8, scaleY: sy * 1.25, duration: 90, ease: 'Quad.easeOut', onComplete: () => scene.tweens.add({ targets: target, scaleX: sx, scaleY: sy, duration: 220, ease: 'Back.easeOut' }) });
  });
}
/** Hamerklap op de grond: roze golf, sterren, stof. */
function bonk(c: HeroCtx, x: number, y: number, size = 1) {
  const { scene } = c, cam = scene.cameras.main;
  if (c.missed) { audio.sfx('whoosh', { volume: 0.6 }); c.dust(x, c.floor, 4); cam.shake(90, 0.004); return; }
  audio.sfx('punch', { volume: 0.9, rate: 1 - size * 0.12 });
  impact(scene, x, y, c.dir, 0xffffff, 1.1 * size);
  sfx(scene, x, c.floor + 8, 'afx_bounce', { scale: 1.6 * size, ground: true, rate: 1.1, depth: c.target.depth + 1 });
  shockwave(scene, x, y, ROSE, 56 * size, 300);
  stars(scene, x, y - 8, 5 + Math.round(size * 2), 0xfff27a, 34 * size);
  cam.shake(130 + size * 70, 0.005 + size * 0.004);
}
/** Terug naar huis met een sprongetje. */
async function skipHome(c: HeroCtx, lift = 46) {
  const { scene, s, home } = c;
  s.play('amy_leap');
  await tween(scene, { targets: s, x: (s.x + home.x) / 2, y: Math.max(c.bodyHeight(s) + 8, Math.min(s.y, home.y) - lift), duration: 210, ease: 'Quad.easeOut' });
  s.play('amy_dropin');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 210, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 3);
  await playDone(scene, s, 'amy_landing', 260);
}
/** Sprinten naar het doelwit (met een sprong als het hoog hangt). */
async function sprintTo(c: HeroCtx, to: Pt, ms = 190) {
  const { scene, s, dir } = c;
  s.play('amy_sprint');
  audio.sfx('jump', { volume: 0.5 });
  c.dust(s.x - dir * 8, s.y, 3);
  const stop = trail(c, 24, ROSE);
  await tween(scene, { targets: s, x: to.x, y: to.y, duration: ms, ease: 'Quad.easeIn' });
  stop();
}
/** De roze tornado van Sonic Battle: blijft draaien tot je hem weghaalt. */
function tornado(scene: Phaser.Scene, x: number, y: number, scale: number, depth: number) {
  return scene.add.sprite(x, y, 'amyfx').setOrigin(0.5, 1).setScale(scale).setDepth(depth).play('afx_tornado');
}
function tornadoOut(scene: Phaser.Scene, t: Sprite, ms = 260) {
  t.play('afx_tornadoout');
  scene.tweens.add({ targets: t, alpha: 0, scaleX: t.scaleX * 1.5, duration: ms, onComplete: () => t.destroy() });
}
/** Hartjes die van alle kanten naar haar toe komen: ze knapt op (de heling zelf doet de BattleScene). */
function heartsIn(scene: Phaser.Scene, s: Sprite, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = rnd(60, 90);
    const h = scene.add.sprite(s.x + Math.cos(a) * r, s.y - 34 + Math.sin(a) * r * 0.7, 'amyfx', `afx_healheart_${rnd(0, 2)}`).setScale(1.6).setAlpha(0).setDepth(s.depth + 1);
    scene.tweens.add({ targets: h, alpha: 1, duration: 90, delay: i * 18 });
    scene.tweens.add({ targets: h, x: s.x, y: s.y - 34, scale: 0.6, delay: 60 + i * 18, duration: 330, ease: 'Quad.easeIn', onComplete: () => h.destroy() });
  }
}

// ---------------------------------------------------------------- Attack
/** de drie afmakers van de gewone aanval; nooit twee keer dezelfde achter elkaar */
const ENDS: Array<[string, string, 'glove' | 'hammer']> = [['amy_upper', 'upper_2', 'glove'], ['amy_crush', 'crush_4', 'hammer'], ['amy_upswing', 'upswing_5', 'hammer']];
let lastEnd = -1;

/** Een-twee met haar bokshandschoenen, en dan een uppercut of toch maar de hamer. */
export async function amyAttack(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(32, target.displayWidth * 0.5 + 18));
  await sprintTo(c, pos);
  for (const [anim, at] of [['amy_jab', 'jab_2'], ['amy_straight', 'straight_2']] as const) {
    await playUntil(scene, s, anim, at, 220);
    if (!c.missed) { audio.sfx('punch', { volume: 0.4, rate: 1.3 }); impact(scene, pos.tc.x - dir * 8, pos.tc.y + rnd(-5, 5), dir, 0xffffff, 0.7); jolt(scene, target, dir, 3); }
    await sleep(scene, 55);
  }
  lastEnd = (lastEnd + rnd(1, ENDS.length - 1)) % ENDS.length;
  const [anim, at, kind] = ENDS[lastEnd];
  await playUntil(scene, s, anim, at, 420);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.5 });
  else {
    audio.sfx('punch', { volume: 0.8 });
    impact(scene, pos.tc.x - dir * 6, pos.tc.y, dir, kind === 'hammer' ? HAMMER : 0xffffff, 1.2);
    lovePop(scene, pos.tc.x, pos.tc.y - 8, 4, 26);
  }
  await sleep(scene, 170);
  await skipHome(c, 34);
}

// ---------------------------------------------------------------- Heart Throb
/** Een knipoog en een kushand: een groot hart zweeft naar het doelwit en spat daar uit elkaar. */
export async function heartThrob(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const tc = c.center(target);
  await playDone(scene, s, 'amy_twinkle', 420);
  await playUntil(scene, s, 'amy_blowkiss', 'blowkiss_3', 460);
  audio.sfx('ringchime', { volume: 0.5, rate: 1.4 });
  const from = { x: s.x + dir * 22, y: s.y - 42 }, to = { x: tc.x + (c.missed ? dir * 120 : -dir * 4), y: tc.y - (c.missed ? 50 : 0) };
  const h = scene.add.sprite(from.x, from.y, 'amyfx', 'afx_heart_0').setScale(0.5).setDepth(19);
  const glow = scene.add.circle(from.x, from.y, 16, DEEP, 0.35).setDepth(18).setBlendMode(ADD).setScale(0.4);
  const st = { t: 0 };
  let last = 0;
  await tween(scene, {
    targets: st, t: 1, duration: 620, ease: 'Sine.easeInOut',
    onUpdate: () => {
      // (zwevend in een golfje, en steeds groter; hij klopt)
      const k = 0.8 + st.t * 2.4, beat = 1 + Math.sin(st.t * 26) * 0.1;
      h.setPosition(from.x + (to.x - from.x) * st.t, from.y + (to.y - from.y) * st.t + Math.sin(st.t * Math.PI * 2.5) * 13).setScale(k * beat);
      glow.setPosition(h.x, h.y).setScale(k * 0.8 * beat);
      if (scene.time.now - last < 55) return;
      last = scene.time.now;
      const p = scene.add.sprite(h.x - dir * 10, h.y + rnd(-8, 8), 'amyfx', 'afx_heart_2').setScale(1.4).setDepth(18);
      scene.tweens.add({ targets: p, y: p.y - 18, alpha: 0, duration: 420, onComplete: () => p.destroy() });
    },
  });
  h.destroy(); glow.destroy();
  c.strike();
  if (!c.missed) {
    audio.sfx('cheese', { volume: 0.7 });
    audio.sfx('punch', { volume: 0.4, rate: 1.3 });
    shockwave(scene, tc.x, tc.y, DEEP, 64, 320);
    lovePop(scene, tc.x, tc.y, 12, 48);
    // (het doelwit bloost en wiebelt)
    target.setTint(0xff9ac8);
    scene.tweens.add({ targets: target, angle: { from: -8, to: 8 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => target.setAngle(0) });
    scene.time.delayedCall(520, () => target.clearTint());
  }
  await playDone(scene, s, 'amy_wink', 760);
}

// ---------------------------------------------------------------- Lucky Card
function cardTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('amy_card_back')) return;
  const make = (key: string, paint: (g: Phaser.GameObjects.Graphics) => void) => {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x3a0a24).fillRoundedRect(0, 0, 24, 34, 3).fillStyle(0xffd23a).fillRoundedRect(1, 1, 22, 32, 2);
    paint(g);
    g.generateTexture(key, 24, 34);
    g.destroy();
  };
  make('amy_card_back', g => {
    g.fillStyle(0xe8307a).fillRect(3, 3, 18, 28).fillStyle(0xff7ab0);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(4 + x * 4, 4 + y * 4, 3, 3);
    // (een wit hart in het midden)
    ['.###.###.', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'].forEach((row, y) => [...row].forEach((p, x) => { if (p === '#') g.fillStyle(0xffffff).fillRect(8 + x, 13 + y, 1, 1); }));
  });
  make('amy_card_front', g => { g.fillStyle(0xfff6e8).fillRect(3, 3, 18, 28).fillStyle(0xffc0d8).fillRect(4, 4, 2, 2).fillRect(18, 28, 2, 2); });
}
const CARD_ART: Record<Card, [string, string, number, number]> = { atk: ['amyfx', 'afx_hammer_1', 2, 0xff5a3a], heal: ['amyfx', 'afx_heart_0', 2.2, LEAF], boost: ['ui', 'ring_0', 1.5, 0x6ad8ff] };

/** Een tik met de hamer, en thuis trekt ze een kaart uit haar geluksdeck: hamer, hart of ring. */
export async function luckyCard(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const pos = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 22));
  await sprintTo(c, pos);
  await playUntil(scene, s, 'amy_crush', 'crush_4', 420);
  c.strike();
  if (!c.missed) { audio.sfx('punch', { volume: 0.8 }); impact(scene, pos.tc.x - dir * 6, pos.tc.y, dir, HAMMER, 1.1); stars(scene, pos.tc.x, pos.tc.y, 4); } else audio.sfx('whoosh', { volume: 0.5 });
  await sleep(scene, 150);
  await skipHome(c, 34);
  if (!c.card) return;
  // 1. vijf kaarten in een waaier boven haar hoofd
  cardTextures(scene);
  s.play('amy_twinkle');
  const at = { x: home.x + dir * 4, y: home.y - 112 };
  const cards = Array.from({ length: 5 }, (_, i) => {
    const k = scene.add.image(home.x, home.y - 50, 'amy_card_back').setScale(0.2).setDepth(26 + i);
    scene.tweens.add({ targets: k, x: at.x + (i - 2) * 26, y: at.y + Math.abs(i - 2) * 5, angle: (i - 2) * 9, scale: 1.35, duration: 170, delay: i * 24, ease: 'Back.easeOut' });
    scene.time.delayedCall(i * 24, () => audio.sfx('cursormove', { volume: 0.5, rate: 1 + i * 0.08 }));
    return k;
  });
  await sleep(scene, 290);
  // 2. alles op een stapel, even schudden, en er een uit trekken
  audio.sfx('whoosh', { volume: 0.5, rate: 1.3 });
  await tween(scene, { targets: cards, x: at.x, y: at.y, angle: 0, duration: 100, ease: 'Quad.easeIn' });
  for (let i = 0; i < 2; i++) {
    const k = cards[i];
    audio.sfx('cursormove', { volume: 0.5, rate: 1.3 });
    await tween(scene, { targets: k, x: at.x + (i % 2 ? 30 : -30), duration: 45 });
    scene.tweens.add({ targets: k, x: at.x, duration: 45 });
  }
  await sleep(scene, 50);
  const pick = cards[2].setDepth(40);
  cards.filter(k => k !== pick).forEach((k, i) => scene.tweens.add({ targets: k, y: k.y - 24, x: k.x + (i - 1.5) * 30, angle: (i - 1.5) * 40, alpha: 0, duration: 260, onComplete: () => k.destroy() }));
  await tween(scene, { targets: pick, scale: 2, duration: 120, ease: 'Back.easeOut' });
  // 3. omdraaien
  await tween(scene, { targets: pick, scaleX: 0, duration: 90, ease: 'Quad.easeIn' });
  const [tex, frame, size, color] = CARD_ART[c.card];
  pick.setTexture('amy_card_front');
  const icon = scene.add.image(pick.x, pick.y, tex, frame).setScale(0, size).setDepth(41);
  audio.sfx('emeraldget', { volume: 0.5, rate: 1.4 });
  scene.tweens.add({ targets: icon, scaleX: size, duration: 120, ease: 'Back.easeOut' });
  await tween(scene, { targets: pick, scaleX: 2, duration: 120, ease: 'Back.easeOut' });
  shockwave(scene, pick.x, pick.y, color, 60, 340);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = scene.add.rectangle(pick.x, pick.y, 16, 3, color, 0.9).setRotation(a).setDepth(39).setBlendMode(ADD);
    scene.tweens.add({ targets: r, x: pick.x + Math.cos(a) * 60, y: pick.y + Math.sin(a) * 60, alpha: 0, duration: 360, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
  }
  void playDone(scene, s, 'amy_hooray', 620);
  await sleep(scene, 380);
  // 4. de kaart wordt licht en valt op haar
  await tween(scene, { targets: [pick, icon], x: s.x, y: s.y - 36, scale: 0.2, alpha: 0.4, duration: 170, ease: 'Quad.easeIn' });
  pick.destroy(); icon.destroy();
  powerUp(scene, s, color);
}

// ---------------------------------------------------------------- Piko Hammer
/** Aanlopen, een salto over het doelwit, en BONK: de hamer slaat het plat. */
export async function pikoHammer(c: HeroCtx) {
  const { scene, s, home } = c;
  const pos = closeIn(c, 40), body = c.bodyHeight(s);
  s.play('amy_sprint');
  c.dust(s.x, s.y, 3);
  const stop = trail(c, 26, ROSE);
  await tween(scene, { targets: s, x: home.x + (pos.x - home.x) * 0.45, duration: 190, ease: 'Sine.easeIn' });
  // sprong met de hamer rond
  audio.sfx('jump', { volume: 0.8 });
  s.play('amy_airturn');
  s.anims.timeScale = 1.3;
  const top = Math.max(body + 12, pos.y - 44);
  await tween(scene, { targets: s, x: pos.x, y: top, duration: 260, ease: 'Quad.easeOut' });
  s.anims.timeScale = 1;
  stop();
  audio.sfx('whoosh', { volume: 0.8, rate: 0.9 });
  const down = playUntil(scene, s, 'amy_dunk', 'dunk_5', 500);
  await sleep(scene, 120);
  await tween(scene, { targets: s, y: pos.y, duration: 110, ease: 'Quad.easeIn' });
  await down;
  c.strike();
  squash(c, 0.3, 190);
  bonk(c, pos.tc.x, pos.tc.y, 1.15);
  if (!c.missed) lovePop(scene, pos.tc.x, pos.tc.y - 16, 7, 40);
  await sleep(scene, 320);
  await skipHome(c);
  if (!c.missed) powerUp(scene, s, DEEP);
}

// ---------------------------------------------------------------- Heavy Hammer
/** De reuzenhamer: ze kan hem nauwelijks houden, strompelt ermee naar het doelwit, zwaait een keer rond en laat hem vallen. */
export async function heavyHammer(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const cam = scene.cameras.main;
  const pos = closeIn(c, 66);
  // 1. optillen: hij trekt haar heen en weer
  s.play('amy_biglift');
  audio.sfx('spindash', { volume: 0.5, rate: 0.6 });
  for (let i = 0; i < 3; i++) {
    await tween(scene, { targets: s, x: home.x + (i % 2 ? -1 : 1) * 7, angle: (i % 2 ? -5 : 5), duration: 110, ease: 'Sine.easeInOut' });
    c.dust(s.x, s.y, 2);
    const d = scene.add.circle(s.x - dir * 14, s.y - 62, 2, 0x9ae0ff).setDepth(s.depth + 1);
    scene.tweens.add({ targets: d, x: d.x - dir * rnd(10, 22), y: d.y - 12, alpha: 0, duration: 300, onComplete: () => d.destroy() });
  }
  s.setAngle(0);
  // 2. drie zware stappen
  const from = { x: s.x, y: s.y };
  for (let i = 1; i <= 3; i++) {
    const to = { x: from.x + (pos.x - from.x) * (i / 3), y: from.y + (pos.y - from.y) * (i / 3) }, a = { x: s.x, y: s.y }, st = { t: 0 };
    await tween(scene, { targets: st, t: 1, duration: 135, ease: 'Linear', onUpdate: () => s.setPosition(a.x + (to.x - a.x) * st.t, a.y + (to.y - a.y) * st.t - Math.sin(st.t * Math.PI) * 16) });
    audio.sfx('punch', { volume: 0.35, rate: 0.6 });
    cam.shake(70, 0.005);
    c.dust(s.x, s.y, 3);
  }
  // 3. een keer rond, en neer
  audio.sfx('whoosh', { volume: 0.9, rate: 0.7 });
  await playDone(scene, s, 'amy_bigspin', 420);
  scene.tweens.add({ targets: s, y: pos.y - 16, duration: 70, yoyo: true });
  await playUntil(scene, s, 'amy_bigslam', 'bigslam_2', 400);
  c.strike();
  squash(c, 0.16, 380);
  bonk(c, pos.tc.x, pos.tc.y + 4, 1.8);
  if (!c.missed) {
    audio.sfx('bosshit', { volume: 0.8 });
    audio.sfx('explosion', { volume: 0.5, rate: 0.8 });
    sfx(scene, pos.tc.x, c.floor + 10, 'afx_quake', { scale: 2.1, ground: true, depth: 18 });
    cam.flash(80, 255, 230, 240);
    cam.shake(340, 0.016);
    // barsten in de grond
    const g = scene.add.graphics().setDepth(c.target.depth - 1).lineStyle(2, 0x3a1030, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rndF(-0.2, 0.2);
      let x = pos.tc.x, y = c.floor + 4;
      g.beginPath().moveTo(x, y);
      for (let k = 0; k < 3; k++) { x += Math.cos(a + rndF(-0.5, 0.5)) * 14; y += Math.sin(a + rndF(-0.5, 0.5)) * 4; g.lineTo(x, y); }
      g.strokePath();
    }
    scene.tweens.add({ targets: g, alpha: 0, delay: 600, duration: 400, onComplete: () => g.destroy() });
  }
  await sleep(scene, 520);
  // 4. de hamer krimpt met een plofje
  c.burst(pos.x + dir * 50, pos.y - 24, 0xffffff, 10);
  audio.sfx('monitorbreak', { volume: 0.3, rate: 1.5 });
  await skipHome(c);
  if (!c.missed) { powerUp(scene, s, DEEP); scene.time.delayedCall(140, () => powerUp(scene, s, GOLD)); }
}

// ---------------------------------------------------------------- Cheer Hammer
/** Ze jongleert met haar hamer tussen de harten, vangt hem, en geeft een klap waar de harten vanaf vliegen. */
export async function cheerHammer(c: HeroCtx) {
  const { scene, s, home } = c;
  const pos = closeIn(c, 44);
  audio.sfx('whoosh', { volume: 0.5, rate: 1.3 });
  scene.time.delayedCall(140, () => audio.sfx('ringchime', { volume: 0.5, rate: 1.2 }));
  const lv = scene.time.addEvent({ delay: 110, repeat: 4, callback: () => lovePop(scene, s.x + rnd(-14, 14), s.y - 60, 2, 24) });
  await playDone(scene, s, 'amy_juggle', 800);
  lv.remove();
  audio.sfx('confirm2', { volume: 0.5 });
  // aanloop met de hamer
  const run = playUntil(scene, s, 'amy_heartslam', 'heartslam_7', 600);
  audio.sfx('jump', { volume: 0.6 });
  const stop = trail(c, 28, ROSE), st = { t: 0 };
  await tween(scene, { targets: st, t: 1, duration: 275, ease: 'Sine.easeIn', onUpdate: () => s.setPosition(home.x + (pos.x - home.x) * st.t, home.y + (pos.y - home.y) * st.t - Math.sin(st.t * Math.PI) * 34) });
  stop();
  await run;
  c.strike();
  squash(c, 0.45, 130);
  bonk(c, pos.tc.x, pos.tc.y, 1);
  if (!c.missed) lovePop(scene, pos.tc.x, pos.tc.y - 10, 14, 56);
  await sleep(scene, 480);
  await skipHome(c);
  if (c.missed) return;
  powerUp(scene, s, DEEP);
  await playUntil(scene, s, 'amy_hooray', 'hooray_3', 420);
}

/** Cheer Hammer: het cadeautje dat naast je character staat te dansen tot een teamgenoot het openmaakt. */
export function giftStand(scene: Phaser.Scene, home: Pt) {
  const g = scene.add.sprite(home.x - 46, home.y + 6, 'amyfx').setOrigin(0.5, 1).setScale(2).setDepth(9).play('afx_giftin').chain('afx_gift');
  audio.sfx('ringchime', { volume: 0.5, rate: 1.3 });
  sparkles(scene, g.x, g.y - 18);
  return g;
}
function sparkles(scene: Phaser.Scene, x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    const sp = scene.add.sprite(x + rnd(-16, 16), y + rnd(-14, 14), 'ui', 'sparkle_0').setDepth(20).setVisible(false);
    scene.time.delayedCall(i * 60, () => { if (!sp.active) return; sp.setVisible(true).play('sparkle'); sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy()); });
  }
}
/** Het cadeautje springt op, gaat open, en er komt een hamer met hartjes uit. */
export async function giftOpen(scene: Phaser.Scene, s: Sprite, body: number, box?: Sprite) {
  const b = box ?? scene.add.sprite(s.x - 46, s.y + 6, 'amyfx').setOrigin(0.5, 1).setScale(2).play('afx_gift');
  b.setDepth(s.depth + 2);
  const a = { x: b.x, y: b.y }, to = { x: s.x, y: Math.max(40, s.y - body - 2) }, st = { t: 0 };
  audio.sfx('jump', { volume: 0.5, rate: 1.3 });
  await tween(scene, { targets: st, t: 1, duration: 300, ease: 'Sine.easeOut', onUpdate: () => b.setPosition(a.x + (to.x - a.x) * st.t, a.y + (to.y - a.y) * st.t - Math.sin(st.t * Math.PI) * 24).setAngle(st.t * 360) });
  b.setAngle(0);
  for (let i = 0; i < 4; i++) { b.setScale(2.2 + (i % 2) * 0.5, 2.2 - (i % 2) * 0.4); await sleep(scene, 55); }
  b.destroy();
  audio.sfx('monitorbreak', { volume: 0.4, rate: 1.4 });
  audio.sfx('ringchime', { volume: 0.8 });
  for (let i = 0; i < 16; i++) {
    const p = scene.add.rectangle(to.x, to.y - 10, rnd(3, 5), rnd(3, 6), [0xff5a9a, GOLD, 0x6ad8ff, LEAF, 0xffffff][i % 5]).setDepth(s.depth + 3);
    const an = rndF(-Math.PI, 0);
    scene.tweens.add({ targets: p, x: p.x + Math.cos(an) * rnd(20, 60), y: p.y + Math.sin(an) * rnd(16, 44), angle: rnd(90, 360), duration: 260, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: p, y: `+=${rnd(50, 90)}`, alpha: 0, delay: 260, duration: 480, ease: 'Quad.easeIn', onComplete: () => p.destroy() });
  }
  const h = scene.add.sprite(to.x, to.y - 8, 'amyfx', 'afx_hammer_0').setScale(2.6).setDepth(s.depth + 3);
  await tween(scene, { targets: h, y: to.y - 16, duration: 180, ease: 'Back.easeOut' });
  await sleep(scene, 120);
  await tween(scene, { targets: h, y: s.y - body * 0.5, scale: 0.8, alpha: 0.5, duration: 150, ease: 'Quad.easeIn' });
  h.destroy();
  powerUp(scene, s, DEEP);
  lovePop(scene, s.x, s.y - body * 0.6, 7, 40);
}

// ---------------------------------------------------------------- Rose Barrage
/** Drie klappen in een vloeiende beweging: laag, omhoog, en van boven, met rozenblaadjes bij elke klap. */
export async function roseBarrage(c: HeroCtx) {
  const { scene, s, dir } = c;
  // (zonder reeks, bijv. de extra klap van Lucky Swing: alleen de laatste, met een eigen aanloop)
  const pos = closeIn(c, 42), k = c.combo ?? 'last';
  const hit = (size: number, n: number, dy = 0) => {
    c.strike();
    if (c.missed) { audio.sfx('whoosh', { volume: 0.6 }); return; }
    audio.sfx('punch', { volume: 0.75, rate: 1.15 - size * 0.12 });
    impact(scene, pos.tc.x - dir * 4, pos.tc.y + dy, dir, HAMMER, size);
    petals(scene, pos.tc.x, pos.tc.y + dy, n, 60 + size * 16);
  };
  if (k === 'first') {
    await sprintTo(c, pos, 180);
    audio.sfx('whoosh', { volume: 0.7 });
    await playUntil(scene, s, 'amy_crush', 'crush_4', 420);
    hit(1.1, 9, 8);
    await sleep(scene, 110);
  } else if (k === 'mid') {
    s.setPosition(pos.x, pos.y);
    audio.sfx('whoosh', { volume: 0.7, rate: 1.15 });
    await playUntil(scene, s, 'amy_upswing', 'upswing_5', 420);
    hit(1.2, 10, -4);
    scene.tweens.add({ targets: s, y: pos.y - 18, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
    await sleep(scene, 140);
  } else {
    if (!c.combo) await sprintTo(c, pos, 180);
    audio.sfx('jump', { volume: 0.6 });
    const up = playUntil(scene, s, 'amy_airslam', 'airslam_5', 520);
    await tween(scene, { targets: s, x: pos.x, y: Math.max(c.bodyHeight(s) + 10, pos.y - 34), duration: 130, ease: 'Quad.easeOut' });
    audio.sfx('whoosh', { volume: 0.8, rate: 0.9 });
    await tween(scene, { targets: s, y: pos.y, duration: 110, ease: 'Quad.easeIn' });
    await up;
    hit(1.7, 24);
    squash(c, 0.45, 120);
    if (!c.missed) { bonk(c, pos.tc.x, pos.tc.y, 1.1); shockwave(scene, pos.tc.x, pos.tc.y, DEEP, 90, 380); }
    await sleep(scene, 260);
    await skipHome(c);
    return;
  }
  // (mist ze, dan stopt de reeks: zelf naar huis)
  if (c.missed) { await skipHome(c, 34); return; }
  s.play('amy_airturn');
}

// ---------------------------------------------------------------- Hammer Twirl
/** Tollen met de hamer in een roze tornado: heen, erdoorheen en weer terug, en met hartjes knapt ze op. */
export async function hammerTwirl(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), pos = closeIn(c, 34), gap = Math.max(46, target.displayWidth * 0.5 + 34), facing = s.flipX;
  await playDone(scene, s, 'amy_spinup', 260);
  s.play('amy_spinloop');
  audio.sfx('spindash', { volume: 0.6, rate: 1.1 });
  const t = tornado(scene, s.x, s.y + 6, 0.7, s.depth - 1).setAlpha(0.85);
  const follow = scene.time.addEvent({ delay: 16, loop: true, callback: () => t.setPosition(s.x, s.y + 6) });
  scene.tweens.add({ targets: t, scale: 1.8, duration: 300, ease: 'Back.easeOut' });
  const love = scene.time.addEvent({ delay: 70, loop: true, callback: () => lovePop(scene, s.x + rnd(-16, 16), s.y - rnd(20, 60), 1, 20) });
  const face = target.flipX, gx = tc.x + (c.missed ? dir * 10 : 0), y = c.missed ? pos.y + 30 : pos.y;
  // drie keer dwars door het doelwit
  const stops = [gx + dir * gap, gx - dir * gap, gx + dir * gap * 0.4];
  for (let i = 0; i < 3; i++) {
    audio.sfx('whoosh', { volume: 0.6, rate: 0.9 + i * 0.15 });
    let hit = false;
    const from = s.x;
    await tween(scene, {
      targets: s, x: stops[i], y, duration: i ? 190 : 330, ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (hit || (s.x - gx) * (from - gx) > 0) return;
        hit = true;
        if (i === 0) c.strike();
        if (c.missed) return;
        impact(scene, tc.x, tc.y + rnd(-8, 8), i % 2 ? -dir : dir, i % 2 ? 0xffffff : HAMMER, 1.2);
        target.setFlipX(!target.flipX);
        jolt(scene, target, i % 2 ? -dir : dir, 8);
        cam.shake(80, 0.006);
        audio.sfx(i ? 'enemyhit' : 'punch', { volume: 0.6 });
      },
    });
  }
  target.setFlipX(face);
  love.remove(); follow.remove();
  tornadoOut(scene, t);
  // uitdraaien op haar eigen plek
  s.setFlipX(facing);
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 330, ease: 'Cubic.easeOut' });
  audio.sfx('whoosh', { volume: 0.4 });
  if (c.missed) { await playDone(scene, s, 'amy_spinout', 560); return; }
  s.play('amy_pirouette');
  audio.sfx('heal1', { volume: 0.6 });
  heartsIn(scene, s, 14);
  await sleep(scene, 460);
  powerUp(scene, s, ROSE);
  await playDone(scene, s, 'amy_hooray', 460);
}

// ---------------------------------------------------------------- Hammer Storm
/** Een storm van hamerslagen: ze stuitert als een tol van alle kanten door het doelwit, steeds sneller. */
export async function hammerStorm(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), up = 34, facing = s.flipX, m = c.missed ? { x: dir * 40, y: 30 } : { x: 0, y: 0 };
  const light = darken(c, 0.55, 0x1a0418);
  await playDone(scene, s, 'amy_spinup', 240);
  s.play('amy_spinloop');
  audio.sfx('spindash', { volume: 0.9 });
  scene.tweens.add({ targets: s.anims, timeScale: 2.2, duration: 420 });
  const dust = scene.time.addEvent({ delay: 40, loop: true, callback: () => c.dust(s.x, s.y, 1) });
  await sleep(scene, 260);
  dust.remove();
  // wind over het hele scherm
  const wind = scene.time.addEvent({
    delay: 20, loop: true, callback: () => {
      const y = rnd(20, 210), len = rnd(50, 140), r = scene.add.rectangle(dir > 0 ? -len : W + len, y, len, rnd(1, 3), rnd(0, 2) ? 0xffc8e4 : 0xffffff, rndF(0.3, 0.7)).setDepth(5).setBlendMode(ADD);
      scene.tweens.add({ targets: r, x: dir > 0 ? W + len : -len, y: y + rnd(-14, 14), duration: rnd(150, 260), onComplete: () => r.destroy() });
    },
  });
  const stop = trail(c, 13, HAMMER);
  const R = { x: 92, y: 52 }, angles = [200, 20, 130, 320, 250, 60, 180].map(a => Phaser.Math.DegToRad(dir > 0 ? a : 180 - a));
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i], from = { x: s.x, y: s.y };
    const to = { x: Phaser.Math.Clamp(tc.x + m.x - Math.cos(a) * R.x, 30, W - 30), y: Phaser.Math.Clamp(tc.y + m.y - Math.sin(a) * R.y + up, c.bodyHeight(s) * 0.9, 222) };
    audio.sfx('whoosh', { volume: 0.5, rate: 1 + i * 0.08 });
    const st = { t: 0 }, mid = { x: tc.x + m.x, y: tc.y + m.y + up };
    let hit = false;
    await tween(scene, {
      targets: st, t: 1, duration: 150 - i * 10, ease: 'Linear',
      onUpdate: () => {
        // (door het midden van het doelwit heen)
        const p = st.t < 0.5 ? { x: from.x + (mid.x - from.x) * st.t * 2, y: from.y + (mid.y - from.y) * st.t * 2 } : { x: mid.x + (to.x - mid.x) * (st.t * 2 - 1), y: mid.y + (to.y - mid.y) * (st.t * 2 - 1) };
        s.setPosition(p.x, p.y);
        if (hit || st.t < 0.5 || c.missed) return;
        hit = true;
        const k = to.x > mid.x ? 1 : -1;
        impact(scene, tc.x + rnd(-8, 8), tc.y + rnd(-10, 10), k, i % 2 ? 0xffffff : HAMMER, 1.3);
        jolt(scene, target, k, 7);
        audio.sfx('enemyhit', { volume: 0.45, rate: 0.9 + i * 0.07 });
        cam.shake(60, 0.006 + i * 0.001);
      },
    });
  }
  stop(); wind.remove();
  s.anims.timeScale = 1;
  // de laatste: van onderen omhoog, en met alles naar beneden
  const pos = closeIn(c, 40);
  s.setFlipX(facing);
  await tween(scene, { targets: s, x: pos.x, y: Math.max(c.bodyHeight(s) + 10, pos.y - 48), duration: 120, ease: 'Quad.easeOut' });
  const fin = playUntil(scene, s, 'amy_airslam', 'airslam_5', 520);
  await sleep(scene, 140);
  await tween(scene, { targets: s, y: pos.y, duration: 90, ease: 'Quad.easeIn' });
  await fin;
  c.strike();
  squash(c, 0.28, 200);
  bonk(c, pos.tc.x, pos.tc.y, 1.6);
  if (!c.missed) {
    audio.sfx('bosshit', { volume: 0.7 });
    sfx(scene, pos.tc.x, c.floor + 10, 'afx_quake', { scale: 1.8, ground: true, depth: 18 });
    cam.flash(90, 255, 220, 240);
    cam.shake(300, 0.014);
  }
  light(380);
  await sleep(scene, 340);
  await skipHome(c);
  if (!c.missed) await playDone(scene, s, 'amy_shoulder', 640);
}

// ---------------------------------------------------------------- Team Twirl
/** Een pirouette om het doelwit heen; de harten die eraf vliegen gaan naar het hele team, en ze zweeft terug aan haar ballonnen. */
export async function teamTwirl(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), facing = s.flipX, depth0 = s.depth;
  const gx = tc.x + (c.missed ? dir * 44 : 0), gy = tc.y + c.bodyHeight(s) * 0.45, rx = Math.max(50, target.displayWidth * 0.5 + 34), ry = 12;
  s.play('amy_pirouette');
  audio.sfx('ringchime', { volume: 0.5 });
  const love = scene.time.addEvent({ delay: 60, loop: true, callback: () => lovePop(scene, s.x + rnd(-12, 12), s.y - rnd(16, 56), 1, 18) });
  s.anims.timeScale = 1.4;
  await tween(scene, { targets: s, x: gx - dir * rx, y: gy, duration: 330, ease: 'Sine.easeInOut' });
  // twee rondjes om hem heen
  const st = { a: dir > 0 ? Math.PI : 0 };
  let n = 0;
  await tween(scene, {
    targets: st, a: st.a + Math.PI * 4 * dir, duration: 640, ease: 'Sine.easeInOut',
    onUpdate: () => {
      const front = Math.sin(st.a) > 0;
      s.setPosition(gx + Math.cos(st.a) * rx, gy + Math.sin(st.a) * ry).setDepth(front ? target.depth + 3 : target.depth - 2);
      const k = Math.floor(Math.abs(st.a) / (Math.PI / 2));
      if (k === n) return;
      n = k;
      audio.sfx('whoosh', { volume: 0.35, rate: 1.2 });
      if (!c.missed) { impact(scene, tc.x + rnd(-8, 8), tc.y + rnd(-10, 10), rnd(0, 1) ? 1 : -1, ROSE, 0.8); jolt(scene, target, rnd(0, 1) ? 1 : -1, 4); }
    },
  });
  s.anims.timeScale = 1;
  s.setDepth(depth0).setFlipX(facing);
  love.remove();
  const pos = closeIn(c, 44);
  s.setPosition(pos.x, pos.y);
  await playUntil(scene, s, 'amy_heartslam', 'heartslam_7', 600);
  c.strike();
  squash(c, 0.5, 120);
  bonk(c, pos.tc.x, pos.tc.y, 1.1);
  if (!c.missed) {
    // een hart voor iedereen: naar de hoofdjes van het team (of, als die er niet zijn, omhoog)
    audio.sfx('heal1', { volume: 0.6 });
    const goals: Pt[] = [{ x: home.x, y: home.y - 34 }, ...(dir > 0 ? c.teamIcons ?? [] : [])];
    goals.forEach((to, i) => {
      const h = scene.add.sprite(tc.x, tc.y, 'amyfx', 'afx_healheart_0').setScale(1.2).setDepth(27), a = { x: tc.x, y: tc.y }, k = { t: 0 };
      scene.tweens.add({
        targets: k, t: 1, duration: 520, delay: 120 + i * 70, ease: 'Sine.easeInOut',
        onUpdate: () => h.setPosition(a.x + (to.x - a.x) * k.t, a.y + (to.y - a.y) * k.t - Math.sin(k.t * Math.PI) * 60).setScale(1.2 + Math.sin(k.t * Math.PI) * 1.4),
        onComplete: () => { h.destroy(); lovePop(scene, to.x, to.y, 4, 18, 'afx_healheart'); shockwave(scene, to.x, to.y, LEAF, 22, 260); },
      });
    });
    lovePop(scene, tc.x, tc.y - 8, 10, 50);
    cam.shake(120, 0.006);
  }
  await sleep(scene, 360);
  // terug aan haar ballonnen
  s.play('amy_balloon');
  audio.sfx('cheese', { volume: 0.4, rate: 1.2 });
  const b = { x: s.x, y: s.y }, f = { t: 0 };
  await tween(scene, {
    targets: f, t: 1, duration: 900, ease: 'Sine.easeInOut',
    onUpdate: () => s.setPosition(b.x + (home.x - b.x) * f.t + Math.sin(f.t * 9) * 4, Math.max(134, b.y + (home.y - b.y) * f.t - Math.sin(f.t * Math.PI) * 18)),
  });
  s.setPosition(home.x, home.y);
  c.burst(home.x, home.y - 112, 0xffffff, 8);
  await playDone(scene, s, 'amy_landing', 260);
}

// ---------------------------------------------------------------- Dizzy Twirl
/** Ze haakt het doelwit aan haar hamer en slingert het in het rond, steeds sneller, tot iedereen sterretjes ziet. */
export async function dizzyTwirl(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const pos = closeIn(c, 50), tc = pos.tc, facing = s.flipX;
  await sprintTo(c, pos, 200);
  await playDone(scene, s, 'amy_spinup', 200);
  s.play('amy_spinloop');
  audio.sfx('spindash', { volume: 0.7 });
  if (c.missed) {
    c.strike();
    await sleep(scene, 420);
    await playDone(scene, s, 'amy_spinout', 420);
    await skipHome(c, 34);
    return;
  }
  scene.tweens.killTweensOf(target);
  const base = { x: target.x, y: target.y, flip: target.flipX, depth: target.depth }, off = { x: target.x - s.x, y: target.y - s.y };
  // rondjes: het doelwit hangt aan de hamer
  const st = { a: 0 }, R = Math.abs(off.x);
  let last = 0;
  scene.tweens.add({ targets: s.anims, timeScale: 2.4, duration: 800 });
  await tween(scene, {
    targets: st, a: Math.PI * 2 * 4, duration: 1150, ease: 'Quad.easeIn',
    onUpdate: () => {
      const cs = Math.cos(st.a) * dir, sn = Math.sin(st.a);
      target.setPosition(s.x + cs * (R + 10), s.y + off.y + sn * 13 - Math.min(1, st.a / 8) * 10).setDepth(sn > 0 ? s.depth + 1 : s.depth - 1).setFlipX(cs > 0 ? base.flip : !base.flip);
      if (scene.time.now - last < 30) return;
      last = scene.time.now;
      c.ghost(target, 0xffc8e4);
    },
  });
  s.anims.timeScale = 1;
  // loslaten: hij vliegt terug naar zijn plek en stuitert
  target.setDepth(base.depth).setFlipX(base.flip);
  s.setFlipX(facing).play('amy_crush');
  audio.sfx('whoosh', { volume: 0.9, rate: 0.8 });
  const w = scene.tweens.add({ targets: target, angle: 720 * dir, duration: 260 });
  await tween(scene, { targets: target, x: base.x + dir * 22, y: base.y - 22, duration: 130, ease: 'Quad.easeOut' });
  await tween(scene, { targets: target, x: base.x, y: base.y, duration: 120, ease: 'Quad.easeIn' });
  w.stop();
  target.setAngle(0);
  c.strike();
  squash(c, 0.5, 120);
  bonk(c, tc.x, tc.y, 1.3);
  // een draaikolk en sterretjes rond zijn hoofd
  const swirl = scene.add.graphics().setDepth(target.depth + 2), sw = { r: 0 };
  scene.tweens.add({
    targets: sw, r: 1, duration: 760, onUpdate: () => {
      swirl.clear().lineStyle(3, 0xffe27a, 1 - sw.r).beginPath();
      for (let i = 0; i < 40; i++) { const a = i * 0.36 + sw.r * 14, d = i * 0.9 * (0.6 + sw.r); const x = tc.x + Math.cos(a) * d, y = tc.y - 4 + Math.sin(a) * d * 0.7; if (i) swirl.lineTo(x, y); else swirl.moveTo(x, y); }
      swirl.strokePath();
    }, onComplete: () => swirl.destroy(),
  });
  cam.shake(160, 0.008);
  // (en zelf is ze ook een beetje duizelig)
  s.play('amy_dropin');
  await tween(scene, { targets: s, angle: { from: -9, to: 9 }, duration: 110, yoyo: true, repeat: 1 });
  s.setAngle(0);
  target.setPosition(base.x, base.y);
  c.restoreTarget();
  await skipHome(c, 34);
}

// ---------------------------------------------------------------- Rising Twirl
/** Ze tolt onder het doelwit en schroeft zich omhoog, bij elke slag sneller, tot de laatste het de lucht in slaat. */
export async function risingTwirl(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const pos = closeIn(c, 30), tc = pos.tc, facing = s.flipX, low = Math.min(c.floor + 22, 224);
  await sprintTo(c, { x: pos.x, y: low }, 200);
  s.play('amy_airspin');
  audio.sfx('spindash', { volume: 0.6 });
  const t = scene.add.sprite(s.x, s.y - 20, 'amyfx').setDepth(s.depth - 1).setScale(0.8).setAlpha(0.9).play('afx_airtornado');
  const follow = scene.time.addEvent({ delay: 16, loop: true, callback: () => t.setPosition(s.x, s.y - 18) });
  if (!c.missed) scene.tweens.killTweensOf(target);
  const base = { x: target.x, y: target.y, flip: target.flipX };
  const steps = 4, rise = Math.min(38, Math.max(16, base.y - target.displayHeight - 18));
  for (let i = 0; i < steps; i++) {
    const k = (i + 1) / steps;
    s.anims.timeScale = 1 + i * 0.5;
    audio.sfx('whoosh', { volume: 0.6, rate: 0.9 + i * 0.18 });
    scene.tweens.add({ targets: t, scale: 0.8 + k * 1.1, duration: 130 });
    await tween(scene, { targets: s, y: low + (pos.y - 6 - low) * k, x: pos.x + (i % 2 ? 8 : -2) * dir, duration: 150 - i * 12, ease: 'Sine.easeOut' });
    if (c.missed) continue;
    impact(scene, tc.x - dir * 4, tc.y + 14 - k * 18, dir, i % 2 ? 0xffffff : HAMMER, 1 + i * 0.12);
    target.setFlipX(!target.flipX).setPosition(base.x + rnd(-3, 3), base.y - rise * k);
    audio.sfx('enemyhit', { volume: 0.45, rate: 0.9 + i * 0.14 });
    cam.shake(60, 0.004 + i * 0.001);
    lovePop(scene, tc.x, tc.y, 2, 30);
  }
  s.anims.timeScale = 1;
  follow.remove();
  s.setFlipX(facing);
  scene.tweens.add({ targets: s, y: Math.max(c.bodyHeight(s) + 14, pos.y - 22), duration: 160, ease: 'Quad.easeOut' });
  await playUntil(scene, s, 'amy_riser', 'riser_2', 260);
  scene.tweens.add({ targets: t, alpha: 0, scale: 3, duration: 260, onComplete: () => t.destroy() });
  if (!c.missed) target.setFlipX(base.flip).setPosition(base.x, base.y - rise);
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 0.9 });
    impact(scene, tc.x, tc.y - rise, dir, HAMMER, 1.8);
    shockwave(scene, tc.x, tc.y - rise * 0.5, ROSE, 80, 320);
    stars(scene, tc.x, tc.y - rise, 7);
    cam.shake(180, 0.01);
    scene.tweens.add({ targets: target, angle: 360 * dir, duration: 360, onComplete: () => target.setAngle(0) });
    await tween(scene, { targets: target, y: Math.max(target.displayHeight * 0.4, base.y - rise - 34), duration: 170, ease: 'Quad.easeOut' });
    await tween(scene, { targets: target, y: base.y, duration: 170, ease: 'Quad.easeIn' });
    sfx(scene, tc.x, c.floor + 8, 'afx_bounce', { scale: 1.5, ground: true, depth: target.depth + 1 });
    squash(c, 0.6, 70);
  } else await sleep(scene, 260);
  await skipHome(c, 20);
  if (c.missed) return;
  c.restoreTarget();
  audio.sfx('heal1', { volume: 0.5 });
  heartsIn(scene, s, 10);
  await sleep(scene, 380);
  powerUp(scene, s, DEEP);
}

// ---------------------------------------------------------------- Tornado Hammer (ultimate)
/** Ze wordt een enorme roze tornado vol hamers en harten, zuigt het doelwit op, en slaat het van bovenaf de grond in. */
export async function tornadoHammer(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), facing = s.flipX, gx = tc.x + (c.missed ? dir * 60 : 0), foot = c.floor + 8;
  const light = darken(c, 0.62, 0x240618);
  // 1. steeds sneller tollen, tot er een tornado staat
  await playDone(scene, s, 'amy_spinup', 260);
  s.play('amy_spinloop');
  audio.sfx('spindash', { volume: 0.9 });
  scene.tweens.add({ targets: s.anims, timeScale: 2.6, duration: 700 });
  const back = tornado(scene, s.x, s.y + 8, 0.4, s.depth - 1), front = tornado(scene, s.x, s.y + 8, 0.4, s.depth + 2).setAlpha(0.75).setFlipX(true);
  front.anims.timeScale = 1.3;
  scene.tweens.add({ targets: [back, front], scale: 3.4, duration: 720, ease: 'Back.easeIn' });
  for (let i = 0; i < 8; i++) { c.dust(s.x + rnd(-20, 20), s.y, 2); cam.shake(90, 0.002 + i * 0.001); await sleep(scene, 92); }
  shockwave(scene, s.x, s.y - 40, DEEP, 120, 420);
  audio.sfx('explosion2', { volume: 0.5 });
  // hamers en harten die meedraaien
  const loose = Array.from({ length: 12 }, (_, i) => ({ o: scene.add.sprite(s.x, s.y, 'amyfx', i % 2 ? `afx_heart_${i % 3}` : 'afx_hammer_0').setScale(i % 2 ? 2 : 1.8), a: (i / 12) * Math.PI * 2, h: 14 + (i % 6) * 26, w: 0.6 + (i % 6) * 0.17 }));
  const spin = scene.time.addEvent({
    delay: 16, loop: true, callback: () => {
      back.setPosition(s.x, s.y + 8); front.setPosition(s.x + Math.sin(scene.time.now / 60) * 5, s.y + 8);
      loose.forEach((l, i) => {
        l.a += 0.2;
        const r = 30 + l.h * 0.42 * l.w;
        l.o.setPosition(s.x + Math.cos(l.a) * r, s.y - l.h + Math.sin(l.a) * 9).setDepth(Math.sin(l.a) > 0 ? s.depth + 3 : s.depth - 2);
        if (!(i % 2)) l.o.setAngle(l.o.angle + 22);
      });
    },
  });
  // 2. naar het doelwit, en opzuigen
  await tween(scene, { targets: s, x: gx, y: foot - 8, duration: 460, ease: 'Sine.easeInOut' });
  s.setAlpha(0);
  if (!c.missed) scene.tweens.killTweensOf(target);
  const base = { x: target.x, y: target.y, flip: target.flipX, depth: target.depth };
  const st = { t: 0 };
  let tick = 0;
  await tween(scene, {
    targets: st, t: 1, duration: 1050, ease: 'Sine.easeIn',
    onUpdate: () => {
      if (c.missed) return;
      const a = st.t * Math.PI * 2 * 5, h = st.t * 46, r = 20 + st.t * 34;
      target.setPosition(gx + Math.cos(a) * r, base.y - h + Math.sin(a) * 8).setDepth(Math.sin(a) > 0 ? s.depth + 2 : s.depth - 1).setAngle(Math.sin(a) * 26).setFlipX(Math.sin(a) > 0 ? base.flip : !base.flip);
      if (scene.time.now - tick < 110) return;
      tick = scene.time.now;
      impact(scene, target.x, target.y - target.displayHeight * 0.4, rnd(0, 1) ? 1 : -1, rnd(0, 1) ? HAMMER : 0xffffff, 1);
      audio.sfx('enemyhit', { volume: 0.4, rate: 0.9 + st.t * 0.6 });
      cam.shake(70, 0.005);
    },
  });
  // 3. bovenuit, en met de hamer naar beneden
  audio.sfx('jump', { volume: 0.9 });
  spin.remove();
  const body = c.bodyHeight(s);
  s.setAlpha(1).setFlipX(facing).setPosition(gx - dir * 16, -10).play('amy_dunk').anims.pause();
  s.anims.timeScale = 1;
  [back, front].forEach(t => { scene.tweens.add({ targets: t, scaleX: 0.5, duration: 260, ease: 'Quad.easeIn', onComplete: () => { t.play('afx_tornadoout'); scene.tweens.add({ targets: t, alpha: 0, scaleX: 4, duration: 240, onComplete: () => t.destroy() }); } }); });
  loose.forEach(l => scene.tweens.add({ targets: l.o, x: gx + rnd(-200, 200), y: rnd(-40, 200), alpha: 0, angle: rnd(200, 700), duration: 520, ease: 'Quad.easeOut', onComplete: () => l.o.destroy() }));
  if (!c.missed) target.setDepth(base.depth).setAngle(0).setFlipX(base.flip).setPosition(base.x, base.y - 46);
  await sleep(scene, 200);
  s.anims.resume();
  audio.sfx('whoosh', { volume: 1, rate: 0.7 });
  const land = Math.max(body + 4, base.y - 20);
  const swing = playUntil(scene, s, 'amy_dunk', 'dunk_5', 420);
  await tween(scene, { targets: s, y: land - 30, duration: 190, ease: 'Quad.easeIn' });
  await Promise.all([swing, c.missed ? Promise.resolve() : tween(scene, { targets: target, y: base.y, duration: 80, ease: 'Quad.easeIn' }), tween(scene, { targets: s, y: land + 12, duration: 80, ease: 'Quad.easeIn' })]);
  c.strike();
  squash(c, 0.14, 420);
  bonk(c, tc.x, tc.y, 2);
  if (!c.missed) {
    cam.flash(230, 255, 190, 226);
    cam.shake(520, 0.022);
    audio.sfx('bosshit', { volume: 1 });
    audio.sfx('explosion', { volume: 0.7 });
    sfx(scene, tc.x, foot + 4, 'afx_quake', { scale: 2.8, ground: true, depth: 18 });
    for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 90, () => shockwave(scene, tc.x, tc.y, i % 2 ? 0xffffff : DEEP, 130 + i * 40, 480));
    lovePop(scene, tc.x, tc.y - 10, 22, 90);
    fxOnce(scene, tc.x, tc.y, 'fx_burst', 2, 18);
    critWord(scene, tc, dir);
  }
  light(420);
  await sleep(scene, 560);
  if (!c.missed) { target.setPosition(base.x, base.y); c.restoreTarget(); }
  await skipHome(c);
  // ze heeft alles gegeven
  s.setPosition(home.x, home.y).play('amy_tired');
  await sleep(scene, 420);
}

// ---------------------------------------------------------------- Rose Typhoon (ultimate)
/** Drie tornado's van rozenblaadjes rollen een voor een op het doelwit af en worden samen een tyfoon; een vingerknip en hij barst open. */
export async function roseTyphoon(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), gx = tc.x + (c.missed ? dir * 70 : 0), foot = c.floor + 8;
  const light = darken(c, 0.5, 0x2a0a20);
  await playDone(scene, s, 'amy_spinup', 260);
  // 1. drie zwiepen, drie tornado's
  const ts: Sprite[] = [], rolls: Promise<void>[] = [];
  const drift = scene.time.addEvent({ delay: 45, loop: true, callback: () => ts.forEach(t => { if (t.active && Math.random() < 0.7) petals(scene, t.x + rnd(-14, 14), t.y - rnd(10, 60) * (t.scaleY / 1.6), 1, 40); }) });
  for (let i = 0; i < 3; i++) {
    s.play('amy_spinloop');
    audio.sfx('whoosh', { volume: 0.8, rate: 0.9 + i * 0.15 });
    await sleep(scene, 150);
    const t = tornado(scene, s.x + dir * 34, s.y + 6, 0.5, target.depth + 1 + i * 0.1).setAlpha(0.92).setFlipX(i % 2 > 0);
    ts.push(t);
    const a = { x: t.x, y: t.y }, st = { t: 0 };
    rolls.push(tween(scene, {
      targets: st, t: 1, duration: 620, ease: 'Sine.easeIn',
      onUpdate: () => t.setPosition(a.x + (gx - a.x) * st.t, a.y + (foot - a.y) * st.t + Math.sin(st.t * Math.PI * 2 + i) * 14).setScale(0.5 + st.t * (1 + i * 0.45)),
    }).then(() => {
      if (c.missed) return;
      impact(scene, tc.x, tc.y, dir, ROSE, 1.3);
      jolt(scene, target, i % 2 ? 1 : -1, 6);
      audio.sfx('enemyhit', { volume: 0.6, rate: 0.9 + i * 0.1 });
      cam.shake(120, 0.007);
    }));
    await sleep(scene, 130);
  }
  void playDone(scene, s, 'amy_spinout', 560).then(() => { if (s.active) s.play('amy_twinkle'); });
  await Promise.all(rolls);
  // 2. samen een tyfoon: het doelwit tolt erin rond
  scene.tweens.add({ targets: ts, scaleX: 3.3, scaleY: 3.2, duration: 360, ease: 'Back.easeOut' });
  audio.sfx('spindash', { volume: 0.8, rate: 0.9 });
  if (!c.missed) scene.tweens.killTweensOf(target);
  const base = { x: target.x, y: target.y, flip: target.flipX }, st = { t: 0 };
  let tick = 0;
  await tween(scene, {
    targets: st, t: 1, duration: 950, ease: 'Linear',
    onUpdate: () => {
      ts.forEach((t, i) => t.setX(gx + Math.sin(scene.time.now / 70 + i * 2) * 7));
      if (c.missed) return;
      const a = st.t * Math.PI * 8;
      target.setPosition(base.x + Math.cos(a) * 16, base.y - Math.sin(Math.min(1, st.t * 2) * Math.PI / 2) * 22 + Math.sin(a) * 4).setFlipX(Math.sin(a) > 0 ? base.flip : !base.flip).setAngle(Math.sin(a) * 12);
      if (scene.time.now - tick < 115) return;
      tick = scene.time.now;
      impact(scene, tc.x + rnd(-14, 14), tc.y + rnd(-24, 10), rnd(0, 1) ? 1 : -1, rnd(0, 1) ? ROSE : 0xffffff, 0.9);
      audio.sfx('enemyhit', { volume: 0.35, rate: 1 + st.t * 0.5 });
      cam.shake(60, 0.005);
    },
  });
  // 3. een kushand, en alles barst open in een hart van blaadjes
  s.play('amy_wink');
  await sleep(scene, 230);
  audio.sfx('confirm2', { volume: 0.7 });
  drift.remove();
  ts.forEach(t => tornadoOut(scene, t, 320));
  if (!c.missed) {
    target.setFlipX(base.flip).setAngle(0);
    await tween(scene, { targets: target, x: base.x, y: base.y, duration: 90, ease: 'Quad.easeIn' });
  }
  c.strike();
  if (!c.missed) {
    squash(c, 0.4, 160);
    cam.flash(200, 255, 214, 236);
    cam.shake(380, 0.015);
    audio.sfx('bosshit', { volume: 0.9 });
    audio.sfx('explosion2', { volume: 0.6 });
    shockwave(scene, tc.x, tc.y, DEEP, 150, 520);
    sfx(scene, tc.x, foot + 2, 'afx_quake', { scale: 2, ground: true, depth: 18 });
    // het hart van blaadjes
    for (let i = 0; i < 84; i++) {
      // (een dubbele rand: zo lees je het meteen als een hart)
      const t = (i / 42) * Math.PI * 2, size = i < 42 ? 1.12 : 0.98, hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const p = scene.add.ellipse(tc.x, tc.y, 9, 6, i < 42 ? [0xff3a7a, 0xff6fa8][i % 2] : [0xffffff, 0xffa8cc][i % 2]).setDepth(20).setRotation(t);
      scene.tweens.add({ targets: p, x: tc.x + hx * 4.6 * size, y: tc.y - 6 + hy * 4 * size, duration: 330, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: p, y: `+=${rnd(40, 90)}`, x: `+=${rnd(-30, 30)}`, rotation: '+=4', alpha: 0, delay: 620 + rnd(0, 160), duration: 700, ease: 'Sine.easeIn', onComplete: () => p.destroy() });
    }
  }
  light(520);
  await sleep(scene, 760);
  if (!c.missed) { target.setPosition(base.x, base.y); c.restoreTarget(); }
  if (!c.missed) await playDone(scene, s, 'amy_hooray', 560);
}

// ---------------------------------------------------------------- All In (ultimate)
/** Alles of niets: ze gooit haar hamer omhoog, hij wordt zo groot als het scherm, en dan komt hij met Amy erop naar beneden. */
export async function allIn(c: HeroCtx) {
  const { scene, s, home, dir, target } = c;
  const cam = scene.cameras.main;
  const tc = c.center(target), facing = s.flipX, gx = tc.x + (c.missed ? dir * 86 : 0), foot = c.floor + 10;
  const light = darken(c, 0.88, 0x0c0208, 320);
  // 1. in de schijnwerper: ze poetst haar hamer nog een keer op
  const spot = scene.add.graphics().setDepth(s.depth - 2).setBlendMode(ADD);
  spot.fillStyle(0xffe8c0, 0.2).fillTriangle(home.x, -40, home.x - 54, home.y + 8, home.x + 54, home.y + 8).fillStyle(0xffe8c0, 0.28).fillEllipse(home.x, home.y + 6, 108, 22);
  audio.sfx('ringchime', { volume: 0.5, rate: 0.8 });
  await playDone(scene, s, 'amy_shoulder', 760);
  // 2. omhoog ermee, en hij groeit
  audio.sfx('spinrelease', { volume: 0.8 });
  await playUntil(scene, s, 'amy_juggle', 'juggle_1', 260);
  const h = scene.add.sprite(s.x + dir * 12, s.y - 100, 'amyfx').setScale(2).setDepth(19).play('afx_hammer');
  s.play('amy_leap');
  scene.tweens.add({ targets: h, y: -60, scale: 5, duration: 420, ease: 'Quad.easeOut' });
  await sleep(scene, 200);
  audio.sfx('jump', { volume: 0.9 });
  shockwave(scene, s.x, s.y - 10, GOLD, 60, 300);
  await tween(scene, { targets: s, y: -80, x: s.x + dir * 40, duration: 260, ease: 'Quad.easeOut' });
  spot.destroy();
  h.destroy();
  // 3. stilte... een schaduw groeit over het doelwit, dat begint te bibberen
  const shade = scene.add.ellipse(gx, foot, 30, 8, 0x000000, 0.75).setDepth(target.depth - 1);
  scene.tweens.add({ targets: shade, scaleX: 6.5, scaleY: 4, duration: 620, ease: 'Quad.easeIn' });
  audio.sfx('beamcharge', { volume: 0.6, rate: 0.9 });
  const fear = c.missed ? undefined : scene.tweens.add({ targets: target, x: target.x + 2, duration: 36, yoyo: true, repeat: -1 });
  const tx = target.x;
  await sleep(scene, 640);
  fear?.stop();
  target.setX(tx);
  // 4. DAAR IS HIJ: de kop van de hamer komt recht op het doelwit, de steel wijst naar haar kant
  const K = 5, hammer = scene.add.sprite(gx, -60, 'amyfx', 'afx_bighammer_0').setScale(K).setFlipX(dir > 0).setOrigin(dir > 0 ? 1 - 11 / 69 : 11 / 69, 1).setDepth(19);
  s.setFlipX(facing).setPosition(gx - dir * 190, -90).setDepth(20).play('amy_airslam').anims.pause();
  audio.sfx('whoosh', { volume: 1, rate: 0.5 });
  await tween(scene, { targets: [hammer], y: foot, duration: 170, ease: 'Quad.easeIn', onUpdate: () => s.setPosition(gx - dir * 150, hammer.y - 72) });
  shade.destroy();
  c.strike();
  const inv = scene.add.rectangle(-W, -H, W * 3, H * 3, 0xffffff, 1).setOrigin(0).setDepth(30);
  scene.tweens.add({ targets: inv, alpha: 0, duration: 380, delay: 60, onComplete: () => inv.destroy() });
  cam.shake(760, c.missed ? 0.012 : 0.03);
  audio.sfx('bosshit', { volume: 1 });
  audio.sfx('bigexplosion', { volume: 0.9 });
  if (!c.missed) squash(c, 0.08, 900);
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 100, () => {
    sfx(scene, gx + (i - 1) * 64, foot + 6, 'afx_quake', { scale: i === 1 ? 3.4 : 2.6, ground: true, depth: 18 });
    shockwave(scene, gx, foot - 20, [0xffffff, DEEP, GOLD][i], 170 + i * 50, 560);
  });
  if (!c.missed) {
    stars(scene, gx, tc.y, 11, 0xfff27a, 110);
    lovePop(scene, gx, tc.y - 20, 18, 120);
    critWord(scene, tc, dir);
  }
  c.dust(gx, foot, 14);
  scene.tweens.add({ targets: hammer, scaleY: K * 0.9, duration: 70, yoyo: true });
  await sleep(scene, 620);
  // 5. de hamer krimpt weg, en ze ploft thuis neer
  light(460);
  scene.tweens.add({ targets: hammer, scale: 0.4, alpha: 0, duration: 260, ease: 'Back.easeIn', onComplete: () => hammer.destroy() });
  s.anims.resume();
  s.play('amy_dropin');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 340, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 6);
  audio.sfx('punch', { volume: 0.4, rate: 0.7 });
  c.restoreTarget();
  s.play('amy_tired');
  await sleep(scene, 460);
}
