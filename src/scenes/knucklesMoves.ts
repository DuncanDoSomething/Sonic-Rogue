// ---------------------------------------------------------------------------
// Alle moves van Knuckles: zijn gewone moves (Attack, Guard, Knuckle Punch, Maximum Heat) met zijn counters, en de Move Upgrades
// (docs/design/move-upgrades.md). Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// Sprites: 'knuxkit' (tools/build_knuckles_moves.py). Vuisten, rotsen, ontploffingen en vuur.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { sparks, type Sprite } from './chaosMoves';
import { flame, shockwave } from './ultimates';
import { dome } from './superShadow';
import { closeIn, impact, jolt, playDone, playUntil, sleep, tween, type HeroCtx } from './heroMoves';
import { darken, kit, trail } from './moveFx';

const W = 480, H = 270, ADD = Phaser.BlendModes.ADD;
const RED = 0xff5a3a, FIRE = 0xff9a3a, GOLD = 0xffe14a, STEEL = 0xc8d8e8;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
const K = kit('knuxkit');
type Pt = { x: number; y: number };

// ---------------------------------------------------------------- bouwstenen
/** Ontploffing op de vuist, met een ring, vlammen en een schok. */
function boom(c: HeroCtx, x: number, y: number, size = 1) {
  const { scene } = c;
  K.play(scene, x, y, 'kfx_boom', { scale: 1.7 * size, depth: 19 });
  shockwave(scene, x, y, FIRE, 46 * size, 280);
  for (let i = 0; i < 4 * size; i++) flame(scene, x + rnd(-12, 12) * size, y + rnd(-10, 10) * size, 1.1);
  scene.cameras.main.shake(80 + size * 70, 0.004 + size * 0.004);
}
/** Een barst in de grond met gloed erin: een gekartelde hoofdlijn met een paar zijtakken naar beneden. */
function crack(scene: Phaser.Scene, x: number, y: number, w: number, color = FIRE) {
  const g = scene.add.graphics().setDepth(5), lines: Pt[][] = [];
  for (const side of [-1, 1]) {
    const main: Pt[] = [{ x, y }];
    for (let i = 1; i <= 6; i++) main.push({ x: x + side * (w / 6) * i, y: y + rnd(-3, 4) });
    lines.push(main);
    for (const i of [1, 3, 4]) lines.push([main[i], { x: main[i].x + side * rnd(4, 9), y: main[i].y + rnd(5, 8) }, { x: main[i].x + side * rnd(8, 18), y: main[i].y + rnd(9, 14) }]);
  }
  for (const [wd, col] of [[5, 0x1a0a06], [2, color]] as const) for (const l of lines) { g.lineStyle(wd, col, 1).beginPath().moveTo(l[0].x, l[0].y); l.slice(1).forEach(p => g.lineTo(p.x, p.y)); g.strokePath(); }
  scene.tweens.add({ targets: g, alpha: 0, delay: 360, duration: 420, onComplete: () => g.destroy() });
}
/** Rennen naar het doelwit, met stof en rode schimmen. */
async function dashTo(c: HeroCtx, to: Pt, ms = 200, tint = RED) {
  const { scene, s, dir } = c;
  s.play('knx_dash');
  audio.sfx('dash', { volume: 0.5, rate: 0.9 });
  c.dust(s.x - dir * 10, s.y, 4);
  const stop = trail(c, 26, tint);
  await tween(scene, { targets: s, x: to.x, y: to.y, duration: ms, ease: 'Quad.easeIn' });
  stop();
}
/** Met een sprong terug naar zijn plek. */
async function hopHome(c: HeroCtx, high = 54) {
  const { scene, s, home } = c;
  s.setRotation(0).play('knx_jump');
  await tween(scene, { targets: s, x: (home.x + s.x) / 2, y: Math.max(c.bodyHeight(s) + 4, Math.min(s.y, home.y) - high), duration: 220, ease: 'Quad.easeOut' });
  s.play('knx_fall');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 190, ease: 'Quad.easeIn' });
  c.dust(s.x, s.y, 5);
  await playDone(scene, s, 'knx_land', 240);
}
/** Losse stukken pantser die van het doelwit vallen. */
function shards(scene: Phaser.Scene, x: number, y: number, floor: number, n = 5) {
  for (let i = 0; i < n; i++) {
    const p = scene.add.triangle(x + rnd(-14, 14), y + rnd(-12, 10), 0, 0, rnd(5, 9), 2, 3, rnd(5, 9), i % 2 ? 0x9ab0c8 : 0xe8f0f8).setDepth(20);
    scene.tweens.add({ targets: p, x: p.x + rnd(-44, 44), angle: rnd(-400, 400), duration: 520 });
    scene.tweens.add({ targets: p, y: floor + rnd(-3, 7), duration: 520, ease: 'Back.easeIn', onComplete: () => p.destroy() });
  }
}
/** Brokjes en vonken die opstijgen rond iemand die oplaadt. */
function rising(scene: Phaser.Scene, at: () => Pt, spread: number, rocky = 0.4) {
  const ev = scene.time.addEvent({ delay: 22, loop: true, callback: () => {
    const a = at(), rock = Math.random() < rocky;
    const p = scene.add.rectangle(a.x + rnd(-spread, spread), a.y + rnd(-4, 6), rock ? rnd(3, 6) : rnd(2, 3), rock ? rnd(3, 5) : rnd(5, 12), rock ? [0xa88a58, 0x7a6038, 0xd8c08a][rnd(0, 2)] : [GOLD, FIRE, RED][rnd(0, 2)]).setDepth(rock ? 14 : 18);
    if (!rock) p.setBlendMode(ADD);
    scene.tweens.add({ targets: p, y: p.y - rnd(36, 100), angle: rnd(-200, 200), alpha: 0, duration: rnd(340, 640), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  } });
  return () => ev.remove();
}
const fistOf = (c: HeroCtx): Pt => ({ x: c.s.x + c.dir * 30, y: c.s.y - 36 });

// ---------------------------------------------------------------- Attack
/** de drie afmakers van de gewone aanval; nooit twee keer dezelfde achter elkaar */
const ENDS: Array<[string, string, number]> = [['knx_upper', 'upper_3', 1.1], ['knx_double', 'double_5', 1.1], ['knx_airhook', 'airhook_2', 1]];
let lastEnd = -1;
/** Rechte, hoek, en dan een uppercut, twee vuisten tegelijk of een hoek uit de lucht. */
export async function knucklesAttack(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 20)), { tc } = pos;
  await dashTo(c, pos, 190);
  for (const [anim, at] of [['knx_straight', 'straight_2'], ['knx_chop', 'chop_2']] as const) {
    await playUntil(scene, s, anim, at, 200);
    if (!c.missed) { audio.sfx('punch', { volume: 0.5, rate: 1.05 }); impact(scene, tc.x - dir * 8, tc.y + rnd(-6, 6), dir, 0xffffff, 0.9); jolt(scene, target, dir, 4); }
    await sleep(scene, 70);
  }
  lastEnd = (lastEnd + rnd(1, ENDS.length - 1)) % ENDS.length;
  const [anim, at, size] = ENDS[lastEnd];
  if (anim === 'knx_airhook') scene.tweens.add({ targets: s, y: s.y - 18, duration: 100, yoyo: true, ease: 'Quad.easeOut' });
  await playUntil(scene, s, anim, at, 340);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.6, rate: 0.8 });
  else { audio.sfx('punch', { volume: 0.95, rate: 0.85 }); impact(scene, tc.x, tc.y, dir, FIRE, 1.5); shockwave(scene, tc.x, tc.y, 0xffffff, 40 * size, 220); jolt(scene, target, dir, 7); scene.cameras.main.shake(110, 0.007); }
  await sleep(scene, 210);
  await hopHome(c, 36);
}

// ---------------------------------------------------------------- One-Two
/** Twee stoten: links kort, rechts raak. Elke klap maakt hem bozer. */
export async function oneTwo(c: HeroCtx) {
  const { scene, s, dir, target } = c, k = c.combo ?? 'last';
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 20)), { tc } = pos;
  if (k === 'first' || !c.combo) await dashTo(c, pos, 170);
  if (k === 'first') {
    await playUntil(scene, s, 'knx_straight', 'straight_2', 180);
    c.strike();
    if (c.missed) { audio.sfx('whoosh', { volume: 0.5 }); await sleep(scene, 200); return hopHome(c, 36); }
    audio.sfx('punch', { volume: 0.7, rate: 1.1 });
    impact(scene, tc.x - dir * 8, tc.y - 4, dir, 0xffffff, 1.1);
    flame(scene, fistOf(c).x, fistOf(c).y, 0.8);
    await sleep(scene, 120);
    return;
  }
  // de tweede: met vuur om de vuist
  const p = playUntil(scene, s, 'knx_deepa', 'deepa_4', 320);
  for (let i = 0; i < 5; i++) scene.time.delayedCall(i * 26, () => flame(scene, s.x - dir * 12 + rnd(-4, 4), s.y - 34 + rnd(-5, 5), 1));
  await p;
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.6 });
  else { audio.sfx('punch', { volume: 1, rate: 0.8 }); boom(c, tc.x - dir * 4, tc.y, 1); jolt(scene, target, dir, 8); }
  await sleep(scene, 230);
  await hopHome(c, 36);
}

// ---------------------------------------------------------------- Iron Jab
/** Vuisten van staal: hij schuift erheen met zijn dekking hoog, en geeft dan een korte tik die klinkt als een aambeeld. */
export async function ironJab(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18)), { tc } = pos;
  // het staal glijdt over hem heen
  s.play('knx_guard').setTint(STEEL);
  audio.sfx('shield', { volume: 0.5, rate: 1.3 });
  const shine = scene.add.rectangle(s.x - 26, s.y - 36, 9, 84, 0xffffff, 0.75).setRotation(0.35).setDepth(s.depth + 1).setBlendMode(ADD);
  await tween(scene, { targets: shine, x: s.x + 26, duration: 200 });
  shine.destroy();
  const slide = scene.time.addEvent({ delay: 40, loop: true, callback: () => { c.ghost(s, STEEL); c.dust(s.x - dir * 12, s.y, 1); } });
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 250, ease: 'Sine.easeIn' });
  slide.remove();
  await playUntil(scene, s, 'knx_straight', 'straight_2', 170);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.5 });
  else {
    audio.sfx('shield', { volume: 0.9, rate: 0.7 });
    audio.sfx('punch', { volume: 0.7 });
    impact(scene, tc.x - dir * 8, tc.y, dir, STEEL, 1.4);
    sparks(scene, tc.x - dir * 10, tc.y, 14, 60, [0xffffff, 0xffe9a0, STEEL]);
    shockwave(scene, tc.x - dir * 8, tc.y, STEEL, 46, 260);
    jolt(scene, target, dir, 5);
    scene.cameras.main.shake(90, 0.006);
  }
  await sleep(scene, 180);
  s.clearTint();
  await hopHome(c, 32);
}

// ---------------------------------------------------------------- Guard
export interface GuardCtx { scene: Phaser.Scene; s: Sprite; dir: number; kind?: 'tag' | 'spike' | 'team'; dust: (x: number, y: number, n: number) => void }
/** Vuisten omhoog. Elke soort Guard ziet er anders uit: gewoon, met stekels, met een muur van rotsen, of klaar om te wisselen. */
export async function guardStance(c: GuardCtx) {
  const { scene, s, dir, kind } = c, mid = { x: s.x + dir * 4, y: s.y - 36 };
  // vuisten tegen elkaar
  s.play('knx_turn');
  audio.sfx('punch', { volume: 0.6, rate: 0.7 });
  sparks(scene, mid.x, mid.y, 8, 36, [GOLD, 0xffffff, RED], s.depth + 2);
  shockwave(scene, mid.x, mid.y, RED, 34, 220);
  c.dust(s.x, s.y, 4);
  await sleep(scene, 170);
  if (kind === 'team') {
    // hij rukt een muur van rotsen uit de grond
    s.play('knx_lift');
    audio.sfx('spindash', { volume: 0.4, rate: 0.7 });
    await sleep(scene, 240);
    scene.cameras.main.shake(260, 0.007);
    const rocks = [0, 1, 2].map(i => {
      const x = s.x + dir * (38 + i * 4), r = K.loop(scene, x, s.y + 10, 'kfx_rock', { ground: true, scale: 1.1 + (i % 2) * 0.2, depth: s.depth + 1 + i, rate: 0.01 });
      r.setY(s.y + 60).setAlpha(0);
      scene.tweens.add({ targets: r, y: s.y + 8 - i * 26, alpha: 1, delay: i * 80, duration: 170, ease: 'Back.easeOut', onStart: () => { audio.sfx('punch', { volume: 0.5, rate: 0.6 }); K.play(scene, x, s.y + 8, 'kfx_dirt', { ground: true, scale: 1.1, depth: s.depth + 4 }); } });
      return r;
    });
    await sleep(scene, 420);
    // en dan ligt het als een groene koepel over het hele team
    audio.sfx('shield', { volume: 0.7 });
    for (const r of rocks) { r.setTintFill(0x9affa0); scene.tweens.add({ targets: r, alpha: 0, scale: 2.4, duration: 260, ease: 'Quad.easeOut', onComplete: () => r.destroy() }); }
    const d = scene.add.circle(s.x - dir * 14, s.y - 34, 26, 0x7cf07c, 0.3).setStrokeStyle(2, 0xc8ffc8, 0.95).setDepth(s.depth + 2).setBlendMode(ADD).setScale(0.6, 0.5);
    scene.tweens.add({ targets: d, scaleX: 4.4, scaleY: 3.2, alpha: 0, duration: 560, ease: 'Cubic.easeOut', onComplete: () => d.destroy() });
    s.play('knx_guard');
    await sleep(scene, 160);
    return;
  }
  s.play('knx_guard');
  if (kind === 'spike') {
    // stekels schieten uit zijn rug en vuisten
    audio.sfx('spikes', { volume: 0.8 });
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = scene.add.triangle(mid.x + Math.cos(a) * 16, mid.y + Math.sin(a) * 22, 0, 10, 8, 10, 4, -14, i % 2 ? 0xf4f8ff : 0xb8c4d4).setRotation(a + Math.PI / 2).setDepth(s.depth - 1).setScale(0.2).setStrokeStyle(1, 0x30384a);
      scene.tweens.add({ targets: sp, x: mid.x + Math.cos(a) * 36, y: mid.y + Math.sin(a) * 40, scale: 1.5, duration: 130, delay: i * 9, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: sp, alpha: 0, delay: 720, duration: 260, onComplete: () => sp.destroy() });
    }
    s.setTint(0xffd0c8);
    scene.time.delayedCall(700, () => s.clearTint());
  } else {
    // een rode boog voor zijn vuisten; bij Tag Guard een gouden, met een hand naar achteren
    const col = kind === 'tag' ? GOLD : RED;
    for (let i = 0; i < 3; i++) {
      const arc = scene.add.graphics().setDepth(s.depth + 2).setBlendMode(ADD);
      arc.lineStyle(5 - i, i ? 0xffffff : col, 0.9 - i * 0.2).beginPath().arc(0, 0, 34 + i * 6, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1).strokePath();
      arc.setPosition(s.x, mid.y).setScale(0.3);
      scene.tweens.add({ targets: arc, scale: 1, duration: 140, delay: i * 40, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: arc, alpha: 0, delay: 420 + i * 60, duration: 320, onComplete: () => arc.destroy() });
    }
    audio.sfx('shield', { volume: 0.6 });
    if (kind === 'tag') {
      for (let i = 0; i < 3; i++) {
        const a = scene.add.text(s.x - dir * (30 + i * 15), s.y - 40, dir > 0 ? '<' : '>', { fontFamily: 'monospace', fontSize: '18px', color: '#ffe14a', stroke: '#5a3000', strokeThickness: 4 }).setOrigin(0.5).setDepth(s.depth + 2).setAlpha(0);
        scene.tweens.add({ targets: a, alpha: 1, x: a.x - dir * 8, delay: i * 90, duration: 160, yoyo: true, hold: 120, repeat: 1, onComplete: () => a.destroy() });
      }
      audio.sfx('ringchime', { volume: 0.4, rate: 1.4 });
    }
  }
  await sleep(scene, 220);
}

// ---------------------------------------------------------------- counters
/** Zijn gewone tik terug: kort en snel. */
export async function counterPunch(c: HeroCtx) {
  const { scene, s, dir, target, home } = c;
  const pos = closeIn(c, Math.max(32, target.displayWidth * 0.5 + 16)), { tc } = pos;
  const stop = trail(c, 20, RED);
  s.play('knx_rush');
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 110, ease: 'Quad.easeIn' });
  stop();
  await playUntil(scene, s, 'knx_chop', 'chop_2', 120);
  c.strike();
  if (!c.missed) { audio.sfx('punch', { volume: 0.7 }); impact(scene, tc.x - dir * 6, tc.y, dir, FIRE, 1.1); }
  await sleep(scene, 130);
  s.play('knx_jump');
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 170, ease: 'Quad.easeOut' });
}
/** Na een Guard: een uppercut vanuit de knieën. Met Spike Guard twee vuisten vol stekels. */
async function hardCounter(c: HeroCtx, spikes: boolean) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const pos = closeIn(c, Math.max(34, target.displayWidth * 0.5 + 18)), { tc } = pos;
  const light = darken(c, 0.45, 0x200804, 120), stop = trail(c, 18, spikes ? STEEL : RED);
  s.play('knx_rush');
  audio.sfx('dash', { volume: 0.7 });
  await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 130, ease: 'Expo.easeIn' });
  stop();
  const [anim, at] = spikes ? ['knx_double', 'double_5'] : ['knx_enrage', 'enrage_4'];
  await playUntil(scene, s, anim, at, 360);
  c.strike();
  if (c.missed) audio.sfx('whoosh', { volume: 0.7 });
  else {
    cam.flash(80, 255, 220, 180);
    cam.shake(220, spikes ? 0.018 : 0.012);
    audio.sfx('bosshit', { volume: 0.8, rate: 0.9 });
    boom(c, tc.x, tc.y, spikes ? 1.7 : 1.3);
    if (spikes) {
      audio.sfx('spikes', { volume: 0.8 });
      for (let i = 0; i < 9; i++) {
        const a = (dir > 0 ? 0 : Math.PI) + (i - 4) * 0.22, sp = scene.add.triangle(pos.x + dir * 20, tc.y, 0, 10, 9, 10, 4.5, -22, i % 2 ? 0xf4f8ff : 0xb8c4d4).setRotation(a + Math.PI / 2).setDepth(20).setScale(0.6).setStrokeStyle(1, 0x30384a);
        scene.tweens.add({ targets: sp, x: sp.x + Math.cos(a) * 70, y: sp.y + Math.sin(a) * 60, scale: 1.8, duration: 130, ease: 'Quad.easeOut' });
        scene.tweens.add({ targets: sp, alpha: 0, delay: 220, duration: 200, onComplete: () => sp.destroy() });
      }
    } else sparks(scene, tc.x, tc.y, 12, 70, [GOLD, 0xffffff, RED]);
    jolt(scene, target, dir, 9);
  }
  light(260);
  await sleep(scene, 260);
  await hopHome(c, 34);
}
export const guardCounter = (c: HeroCtx) => hardCounter(c, false);
export const spikeCounter = (c: HeroCtx) => hardCounter(c, true);

// ---------------------------------------------------------------- Knuckle Punch
let fist = 0;
/** Twee tot vijf brandende stoten: eerst opladen en erop af, elke klap een andere, en de laatste trekt een spoor van vuur omhoog. */
export async function knucklePunch(c: HeroCtx) {
  const { scene, s, dir, target } = c, k = c.combo ?? 'last';
  const pos = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 20)), { tc } = pos;
  if (k === 'first' || !c.combo) {
    fist = 0;
    // vuisten in brand
    s.play('knx_windup').setTint(0xffc0a0);
    audio.sfx('spindash', { volume: 0.45 });
    const fire = scene.time.addEvent({ delay: 20, repeat: 12, callback: () => { for (const q of [-1, 1]) flame(scene, s.x + q * 18 + rnd(-4, 4), s.y - 34 + rnd(-5, 5), 1.1); } });
    await sleep(scene, 250);
    s.clearTint();
    fire.remove();
    s.play('knx_rush');
    audio.sfx('dash', { volume: 0.7, rate: 0.9 });
    const stop = trail(c, 18, 0xff6a1a), burn = scene.time.addEvent({ delay: 16, loop: true, callback: () => flame(scene, s.x - dir * 6, s.y - 32 + rnd(-8, 8), 1.2) });
    await tween(scene, { targets: s, x: pos.x, y: pos.y, duration: 150, ease: 'Expo.easeIn' });
    stop();
    burn.remove();
  }
  const last = k === 'last';
  if (last) {
    // de afmaker: een hoek met een heel spoor van vuur
    s.play('knx_whirl');
    audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
    await sleep(scene, 150);
    await playUntil(scene, s, 'knx_firefist', 'firefist_2', 260);
  } else {
    const [anim, at] = ([['knx_deepa', 'deepa_4'], ['knx_chop', 'chop_2'], ['knx_upper', 'upper_3'], ['knx_double', 'double_5']] as const)[fist++ % 4];
    audio.sfx('whoosh', { volume: 0.4, rate: 1.3 });
    await playUntil(scene, s, anim, at, 230);
  }
  c.strike();
  if (c.missed) { audio.sfx('whoosh', { volume: 0.7 }); await sleep(scene, 200); return hopHome(c); }
  const f = { x: tc.x - dir * 6 + rnd(-6, 6), y: tc.y + (last ? 0 : rnd(-14, 10)) };
  audio.sfx('punch', { volume: 0.9, rate: 0.95 + fist * 0.06 });
  boom(c, f.x, f.y, last ? 1.7 : 1);
  jolt(scene, target, dir, last ? 9 : 5);
  if (!last) { await sleep(scene, 95); return; }
  scene.cameras.main.flash(100, 255, 210, 130);
  audio.sfx('explosion', { volume: 0.7 });
  for (let i = 0; i < 12; i++) flame(scene, tc.x + rnd(-22, 22), tc.y + rnd(-26, 18), 1.5);
  await sleep(scene, 300);
  await hopHome(c);
}

// ---------------------------------------------------------------- Megaton Hook
/** Eén klap. Zijn arm draait steeds sneller, de grond scheurt, en dan staat alles even stil: wit en zwart. */
export async function megatonHook(c: HeroCtx) {
  const { scene, s, dir, target } = c, cam = scene.cameras.main;
  const pos = closeIn(c, Math.max(38, target.displayWidth * 0.5 + 22)), { tc } = pos;
  const light = darken(c, 0.66, 0x180402, 260);
  await playDone(scene, s, 'knx_windup', 300);
  s.play('knx_whirl');
  const stopRise = rising(scene, () => ({ x: s.x, y: s.y }), 44);
  cam.shake(560, 0.005);
  crack(scene, s.x, s.y + 2, 64);
  for (let i = 0; i < 4; i++) {
    audio.sfx('whoosh', { volume: 0.55 + i * 0.1, rate: 0.8 + i * 0.2 });
    shockwave(scene, s.x, s.y - 34, i % 2 ? GOLD : 0xffffff, 40 + i * 16, 260);
    await sleep(scene, 170 - i * 30);
  }
  stopRise();
  // erop af, in één stap
  const from = { x: s.x, y: s.y };
  s.setPosition(pos.x, pos.y).play('knx_hook');
  const line = scene.add.rectangle((from.x + pos.x) / 2, (from.y + pos.y) / 2 - 34, Phaser.Math.Distance.Between(from.x, from.y, pos.x, pos.y), 22, RED, 0.6).setRotation(Math.atan2(pos.y - from.y, pos.x - from.x)).setDepth(s.depth - 1).setBlendMode(ADD);
  scene.tweens.add({ targets: line, alpha: 0, scaleY: 0.1, duration: 260, onComplete: () => line.destroy() });
  audio.sfx('dash', { volume: 0.9, rate: 0.8 });
  await sleep(scene, 45);
  if (c.missed) { c.strike(); audio.sfx('whoosh', { volume: 0.9, rate: 0.6 }); light(); await sleep(scene, 380); return hopHome(c); }
  // alles staat stil: zwarte schaduwen op wit
  const sheet = scene.add.rectangle(-W, -H, W * 3, H * 3, 0xffffff, 1).setOrigin(0).setDepth(Math.min(s.depth, target.depth) - 1);
  s.anims.pause();
  s.setTintFill(0x100608);
  target.setTintFill(0x100608);
  audio.sfx('bosshit', { volume: 0.9, rate: 0.7 });
  const rays = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.1; return scene.add.triangle(tc.x + Math.cos(a) * 90, tc.y + Math.sin(a) * 90, 0, 0, 120, 4, 0, 9, 0xd81c2c, 0.9).setRotation(a).setDepth(sheet.depth); });
  await sleep(scene, 150);
  sheet.destroy();
  rays.forEach(r => r.destroy());
  s.clearTint();
  s.anims.resume();
  target.clearTint();
  c.strike();
  cam.flash(130, 255, 230, 190);
  cam.shake(460, 0.022);
  audio.sfx('bigexplosion', { volume: 0.8 });
  boom(c, tc.x, tc.y, 2.5);
  for (const [dx, dy, w] of [[-30, -18, 70], [32, 12, 130], [4, -34, 190]] as const) scene.time.delayedCall(w, () => K.play(scene, tc.x + dx, tc.y + dy, 'kfx_boom', { scale: 1.9, depth: 19 }));
  K.play(scene, tc.x, tc.y - 10, 'kfx_rubble', { scale: 1.6, depth: 18 });
  crack(scene, tc.x, c.floor + 2, 90);
  // het doelwit schiet achteruit en komt terug
  const base = { x: target.x, rot: target.rotation };
  scene.tweens.add({ targets: target, x: base.x + dir * 34, rotation: base.rot + dir * 0.5, duration: 130, ease: 'Quad.easeOut', yoyo: true, hold: 90, onComplete: () => { target.setRotation(base.rot); target.x = base.x; c.restoreTarget(); } });
  light(380);
  await sleep(scene, 460);
  await hopHome(c);
}

// ---------------------------------------------------------------- Deep Impact
let deep = 0;
/** Twee tot vijf stoten die elk ontploffen op zijn vuist; er vallen steeds meer stukken pantser af. */
export async function deepImpact(c: HeroCtx) {
  const { scene, s, dir, target } = c, k = c.combo ?? 'last';
  const pos = closeIn(c, Math.max(36, target.displayWidth * 0.5 + 20)), { tc } = pos;
  if (k === 'first' || !c.combo) { deep = 0; await dashTo(c, pos, 160, STEEL); }
  const [anim, at] = ([['knx_deepa', 'deepa_4'], ['knx_deepb', 'deepb_5'], ['knx_deepc', 'deepc_4']] as const)[deep++ % 3];
  audio.sfx('whoosh', { volume: 0.5, rate: 0.9 });
  await playUntil(scene, s, anim, at, 320);
  c.strike();
  if (c.missed) { audio.sfx('whoosh', { volume: 0.7 }); await sleep(scene, 200); return hopHome(c); }
  const last = k === 'last';
  audio.sfx('punch', { volume: 0.9, rate: 0.75 });
  audio.sfx('monitorbreak', { volume: 0.35, rate: 0.8 + deep * 0.1 });
  boom(c, tc.x - dir * 6, tc.y + rnd(-10, 8), last ? 1.8 : 1.15);
  shards(scene, tc.x, tc.y, c.floor, last ? 10 : 5);
  // een barst op het doelwit zelf
  const g = scene.add.graphics().setDepth(20), n = 5;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + deep, r = rnd(14, 24); g.lineStyle(3, 0xffffff, 0.95).beginPath().moveTo(tc.x, tc.y).lineTo(tc.x + Math.cos(a) * r * 0.5 + rnd(-3, 3), tc.y + Math.sin(a) * r * 0.5).lineTo(tc.x + Math.cos(a) * r, tc.y + Math.sin(a) * r).strokePath(); }
  scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  jolt(scene, target, dir, last ? 8 : 5);
  if (!last) { await sleep(scene, 110); return; }
  scene.cameras.main.shake(260, 0.014);
  crack(scene, tc.x, c.floor + 2, 66);
  await sleep(scene, 320);
  await hopHome(c);
}

// ---------------------------------------------------------------- Treasure Dig
/** Hij graaft zich in, even is er niks, en dan barst de grond onder het doelwit open. Er vliegen rings mee omhoog. */
export async function treasureDig(c: HeroCtx) {
  const { scene, s, dir, target, home } = c, cam = scene.cameras.main;
  const tc = c.center(target), depth0 = s.depth;
  // omhoog, oprollen, en de grond in
  s.play('knx_jump');
  audio.sfx('jump', { volume: 0.6 });
  await tween(scene, { targets: s, y: home.y - 48, duration: 190, ease: 'Quad.easeOut' });
  s.play('knx_drill');
  audio.sfx('spindash', { volume: 0.6 });
  await tween(scene, { targets: s, y: home.y, duration: 140, ease: 'Quad.easeIn' });
  cam.shake(200, 0.006);
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 70, () => K.play(scene, s.x, home.y + 8, 'kfx_dirt', { ground: true, scale: 1.3, depth: s.depth + 1, rate: 1.2 }));
  await playDone(scene, s, 'knx_sink', 260);
  s.setVisible(false);
  await sleep(scene, 150);
  // gerommel onder het doelwit
  const x = tc.x - (c.missed ? dir * 58 : 0), ground = c.floor;
  for (let i = 0; i < 3; i++) {
    cam.shake(90, 0.003 + i * 0.002);
    audio.sfx('punch', { volume: 0.3 + i * 0.12, rate: 0.5 });
    K.play(scene, x + rnd(-14, 14), ground + 8, 'kfx_dirt', { ground: true, scale: 0.7 + i * 0.25, depth: target.depth + 1, rate: 1.5 });
    if (!c.missed) jolt(scene, target, i % 2 ? 1 : -1, 3);
    await sleep(scene, 120);
  }
  crack(scene, x, ground + 2, 70, GOLD);
  // en daar is hij
  const top = Math.max(c.bodyHeight(s) + 4, tc.y + c.bodyHeight(s) * 0.45);
  s.setPosition(x - dir * 4, ground + 6).setVisible(true).setDepth(target.depth + 1).play('knx_erupt');
  audio.sfx('explosion', { volume: 0.7, rate: 0.9 });
  K.play(scene, x, ground - 18, 'kfx_rubble', { scale: 1.8, depth: target.depth + 2 });
  K.play(scene, x, ground + 8, 'kfx_dirt', { ground: true, scale: 2, depth: target.depth + 2 });
  await tween(scene, { targets: s, y: top, duration: 110, ease: 'Quad.easeOut' });
  c.strike();
  if (!c.missed) {
    audio.sfx('punch', { volume: 0.95, rate: 0.85 });
    impact(scene, tc.x, tc.y, dir, GOLD, 1.8);
    boom(c, tc.x, tc.y, 1.3);
    jolt(scene, target, dir, 7);
    // rings uit de grond
    for (let i = 0; i < 9; i++) {
      const r = scene.add.image(x + rnd(-14, 14), ground - 6, 'ui', 'ring_0').setDepth(20).setScale(1.2), a = -Math.PI / 2 + (i - 4) * 0.22;
      scene.tweens.add({ targets: r, x: r.x + Math.cos(a) * 120, duration: 760, ease: 'Linear' });
      scene.tweens.add({ targets: r, y: r.y - rnd(80, 130), duration: 340, ease: 'Quad.easeOut', yoyo: true, onComplete: () => r.destroy() });
      scene.tweens.add({ targets: r, scaleX: 0.15, duration: 110, yoyo: true, repeat: 3 });
      scene.tweens.add({ targets: r, alpha: 0, delay: 560, duration: 160 });
    }
    audio.sfx('ringcollect', { volume: 0.6 });
  } else audio.sfx('whoosh', { volume: 0.6 });
  await sleep(scene, 340);
  s.setDepth(depth0);
  await hopHome(c, 40);
}

// ---------------------------------------------------------------- Maximum Heat, Shared Heat, Instant Heat
/** Opladen: hij brult, de grond scheurt en er slaan vlammen uit hem. De beurt erna duikt hij. */
export async function heatCharge(scene: Phaser.Scene, s: Sprite, dust: (x: number, y: number, n: number) => void) {
  const cam = scene.cameras.main, d = scene.add.rectangle(-W, -H, W * 3, H * 3, 0x200602, 1).setOrigin(0).setAlpha(0).setDepth(s.depth - 4);
  scene.tweens.add({ targets: d, alpha: 0.6, duration: 260 });
  // 1. door de knieën, vuisten vooruit: de hitte komt uit de grond en zijn haar waait omhoog
  s.play('knx_chargein').chain('knx_charge');
  audio.voice('knucklesult');
  audio.sfx('spindash', { volume: 0.5, rate: 0.7 });
  // (de vlammen komen naast en achter hem omhoog, nooit over zijn gezicht)
  const D = s.depth, back = () => { const q = Math.random() < 0.5 ? -1 : 1, f = scene.add.circle(s.x + q * rnd(16, 34), s.y + rnd(-6, 6), rndF(3, 7), [GOLD, FIRE, RED][rnd(0, 2)], 0.9).setDepth(D - 1).setBlendMode(ADD); scene.tweens.add({ targets: f, x: f.x - q * rnd(0, 12), y: f.y - rnd(60, 110), scale: 0.15, alpha: 0.2, duration: rnd(320, 540), ease: 'Sine.easeOut', onComplete: () => f.destroy() }); };
  const stop = rising(scene, () => ({ x: s.x, y: s.y }), 44, 0.25), burn = scene.time.addEvent({ delay: 12, loop: true, callback: back });
  // (een zachte gloed: lagen over elkaar, zodat je geen rand ziet)
  const aura = scene.add.container(s.x, s.y - 28, [1, 0.84, 0.69, 0.55, 0.42, 0.3].map(q => scene.add.ellipse(0, 0, 104 * q, 100 * q, q < 0.5 ? GOLD : FIRE, 0.07).setBlendMode(ADD))).setDepth(D - 2).setScale(0.3);
  scene.tweens.add({ targets: aura, scale: 1.15, duration: 560, ease: 'Sine.easeOut' });
  scene.tweens.add({ targets: aura, alpha: 0.6, duration: 70, yoyo: true, repeat: 4 });
  crack(scene, s.x, s.y + 2, 70);
  cam.shake(560, 0.005);
  for (let i = 0; i < 3; i++) {
    audio.sfx('explosion2', { volume: 0.3 + i * 0.1, rate: 0.7 + i * 0.15 });
    // (een golf over de grond)
    const g = scene.add.ellipse(s.x, s.y, 40, 12).setStrokeStyle(3, i % 2 ? GOLD : FIRE, 1).setDepth(D - 1);
    scene.tweens.add({ targets: g, scaleX: 3 + i, scaleY: 2.4 + i * 0.6, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
    await sleep(scene, 180);
  }
  // 2. omhoog met een brandende vuist
  s.play('knx_firefist');
  audio.sfx('spinrelease', { volume: 0.7, rate: 0.9 });
  await sleep(scene, 170);
  shockwave(scene, s.x, s.y - 40, FIRE, 120, 420);
  cam.shake(200, 0.011);
  audio.sfx('explosion2', { volume: 0.6 });
  stop();
  burn.remove();
  scene.tweens.add({ targets: aura, alpha: 0, scale: 1.9, duration: 260, onComplete: () => aura.destroy() });
  dust(s.x, s.y, 8);
  await sleep(scene, 430);
  scene.tweens.add({ targets: d, alpha: 0, duration: 260, onComplete: () => d.destroy() });
  s.play('knx_guard');
}
/** De inslag: een koepel van vuur, rotsen en ontploffingen; groter met meer ATK. */
function meteorHit(c: HeroCtx, x: number, size: number) {
  const { scene, target } = c, cam = scene.cameras.main, y = c.center(target).y;
  c.strike();
  cam.flash(170, 255, 180, 100);
  cam.shake(640, 0.02 + size * 0.004);
  audio.sfx('bigexplosion');
  dome(scene, x, c.floor + 6, 84 + size * 26, 620, target.depth - 1);
  shockwave(scene, x, y, FIRE, 180 + size * 30, 560);
  K.play(scene, x, y - 14, 'kfx_rubble', { scale: 2 + size * 0.3, depth: 19 });
  K.play(scene, x, c.floor + 8, 'kfx_dirt', { ground: true, scale: 2.4, depth: 19 });
  crack(scene, x, c.floor + 3, 110);
  if (c.missed) return;
  for (let i = 0; i < 4 + size * 2; i++) scene.time.delayedCall(i * 55, () => { const bx = x + rnd(-44, 44), by = y + rnd(-34, 24); K.play(scene, bx, by, 'kfx_boom', { scale: rndF(1.3, 2.3), depth: 19 }); for (let k = 0; k < 3; k++) flame(scene, bx, by, 1.6); });
}
/** Een brandende zweefvlucht langs een lijn (de vlam zit in de frames). */
async function burnAlong(c: HeroCtx, from: Pt, to: Pt, ms: number, ease = 'Linear', onMid?: () => void) {
  const { scene, s } = c, dx = to.x - from.x, dy = to.y - from.y, right = dx > 0;
  s.play('knx_fireglide').setFlipX(right).setPosition(from.x, from.y).setRotation(right ? Math.atan2(dy, dx) : Math.atan2(-dy, -dx)).setVisible(true);
  const burn = scene.time.addEvent({ delay: 10, loop: true, callback: () => { flame(scene, s.x + rnd(-14, 14), s.y - 30 + rnd(-14, 14), 1.7); c.ghost(s, 0xff7a2a); } }), st = { t: 0 };
  let hit = false;
  await tween(scene, { targets: st, t: 1, duration: ms, ease, onUpdate: () => { s.setPosition(from.x + dx * st.t, from.y + dy * st.t); if (onMid && !hit && st.t > 0.5) { hit = true; onMid(); } } });
  burn.remove();
}

/** De duik van Maximum Heat: hij schiet als een vuurpijl omhoog en komt als een meteoor terug. */
export async function heatDive(c: HeroCtx) {
  const { scene, s, dir, target, home } = c;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, size = Phaser.Math.Clamp(c.p.stage('atk'), 0, 6) / 2, D = s.depth;
  const light = darken(c, 0.7, 0x240602, 240);
  s.play('knx_crush');
  audio.sfx('spinrelease', { volume: 0.8, rate: 0.8 });
  c.dust(s.x, s.y, 8);
  const up1 = scene.time.addEvent({ delay: 12, loop: true, callback: () => flame(scene, s.x + rnd(-10, 10), s.y + rnd(-6, 8), 1.8) });
  await tween(scene, { targets: s, y: -60, duration: 280, ease: 'Quad.easeIn' });
  up1.remove();
  s.setVisible(false);
  // een stip licht, hoog in de lucht, die groter wordt
  await sleep(scene, 200);
  const from = { x: tc.x - dir * 210, y: -60 }, star = scene.add.circle(from.x + dir * 40, 22, 4, 0xffffff, 1).setDepth(18).setBlendMode(ADD);
  scene.tweens.add({ targets: star, scale: 3, alpha: 0, duration: 260, onComplete: () => star.destroy() });
  audio.sfx('ringchime', { volume: 0.5, rate: 0.6 });
  const shade = scene.add.ellipse(tc.x, c.floor, 14, 5, 0, 0.5).setDepth(target.depth - 1);
  scene.tweens.add({ targets: shade, scaleX: 7, scaleY: 4, duration: 460 });
  await sleep(scene, 220);
  audio.sfx('whoosh', { volume: 1, rate: 0.6 });
  s.setDepth(target.depth + 2);
  await burnAlong(c, from, { x: tc.x + (c.missed ? dir * 80 : 0), y: tc.y + up * 0.6 }, 270, 'Quad.easeIn');
  shade.destroy();
  s.setRotation(0).setFlipX(dir > 0).play('knx_slamdown');
  meteorHit(c, s.x, size);
  await sleep(scene, 620);
  light(320);
  c.restoreTarget();
  s.setDepth(D);
  void home;
  await hopHome(c);
}

/** Shared Heat: dezelfde meteoor, en daarna vliegt het vuur uit zijn vuisten naar de rest van het team. */
export async function sharedDive(c: HeroCtx) {
  const n = c.p.stage('atk');
  await heatDive(c);
  const { scene, s, dir } = c, icons = dir > 0 ? c.teamIcons ?? [] : [];
  if (n <= 0) return;
  s.play('knx_firefist');
  audio.sfx('spindash', { volume: 0.5, rate: 1.2 });
  await sleep(scene, 170);
  // (naar het midden van de rij hoofdjes)
  const to = icons.length ? { x: (icons[0].x + icons[icons.length - 1].x) / 2, y: icons[0].y - 8 } : { x: 12, y: s.y - 40 };
  const ball = { x: s.x, y: s.y - 60 }, from = { ...ball }, st = { t: 0 };
  const burn = scene.time.addEvent({ delay: 10, loop: true, callback: () => flame(scene, ball.x + rnd(-5, 5), ball.y + rnd(-5, 5), 1.5) });
  await tween(scene, { targets: st, t: 1, duration: 420, ease: 'Sine.easeInOut', onUpdate: () => { ball.x = Phaser.Math.Linear(from.x, to.x, st.t); ball.y = Phaser.Math.Linear(from.y, to.y, st.t) - Math.sin(st.t * Math.PI) * 46; } });
  burn.remove();
  shockwave(scene, to.x, to.y, FIRE, 34, 280);
  sparks(scene, to.x, to.y, 10, 34, [FIRE, GOLD, 0xffffff], 28);
  audio.sfx('statup', { volume: 0.4 });
  await sleep(scene, 160);
}
/** Wie na Shared Heat in het veld komt vangt het vuur op. */
export async function heatCatch(scene: Phaser.Scene, s: Sprite, h: number) {
  const mid = { x: s.x, y: s.y - h * 0.55 };
  audio.sfx('spindash', { volume: 0.5, rate: 1.3 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, st = { r: 70 };
    scene.tweens.add({ targets: st, r: 0, delay: i * 12, duration: 260, ease: 'Quad.easeIn', onUpdate: () => { if (Math.random() < 0.5) flame(scene, mid.x + Math.cos(a) * st.r, mid.y + Math.sin(a) * st.r * 0.7, 1.2); } });
  }
  await sleep(scene, 380);
  audio.sfx('explosion2', { volume: 0.5 });
  s.setTint(0xffa060);
  scene.time.delayedCall(220, () => { if (s.active) s.clearTint(); });
  shockwave(scene, mid.x, mid.y, FIRE, 70, 340);
  for (let i = 0; i < 14; i++) flame(scene, s.x + rnd(-20, 20), s.y - rnd(0, h), 1.5);
  await sleep(scene, 180);
}

/** Instant Heat: geen opbouw. Hij staat meteen in brand en ketst door het beeld, vaker met meer ATK, en slaat dan in. */
export async function instantHeat(c: HeroCtx) {
  const { scene, s, dir, target } = c;
  const tc = c.center(target), up = c.bodyHeight(s) * 0.45, atk = Phaser.Math.Clamp(c.p.stage('atk'), 0, 6), D = s.depth, passes = 2 + Math.ceil(atk / 2);
  const light = darken(c, 0.66, 0x240602, 160);
  s.play('knx_firefist');
  audio.sfx('spinrelease', { volume: 0.8 });
  shockwave(scene, s.x, s.y - 36, FIRE, 90, 340);
  for (let i = 0; i < 12; i++) flame(scene, s.x + rnd(-20, 20), s.y - rnd(0, 64), 1.6);
  await sleep(scene, 230);
  s.setDepth(target.depth + 2);
  const base = target.x;
  let from: Pt = { x: s.x, y: s.y };
  for (let i = 0; i < passes; i++) {
    const right = i % 2 === 0 ? dir > 0 : dir < 0, sx = right ? 1 : -1, slope = [-0.05, 0.4, -0.3, 0.15, -0.5][i % 5], oy = c.missed ? -46 : 0;
    if (i) from = { x: tc.x - sx * 320, y: tc.y + up + oy - slope * 320 };
    audio.sfx('dash', { volume: 0.7, rate: 0.8 + i * 0.1 });
    await burnAlong(c, from, { x: tc.x + sx * (i === 0 ? tc.x - from.x > 0 === right ? Math.abs(tc.x - from.x) : 320 : 320), y: tc.y + up + oy + slope * 320 }, Math.max(120, 210 - i * 18), 'Linear', () => {
      if (c.missed) return;
      boom(c, tc.x, tc.y, 1);
      target.x = base;
      jolt(scene, target, sx, 7);
      audio.sfx('punch', { volume: 0.7, rate: 0.9 + i * 0.08 });
    });
  }
  await sleep(scene, 90);
  audio.sfx('whoosh', { volume: 0.9, rate: 0.7 });
  await burnAlong(c, { x: tc.x - dir * 120, y: -60 }, { x: tc.x + (c.missed ? dir * 80 : 0), y: tc.y + up * 0.6 }, 190, 'Quad.easeIn');
  s.setRotation(0).setFlipX(dir > 0).play('knx_slamdown');
  meteorHit(c, s.x, atk / 3);
  await sleep(scene, 540);
  light(300);
  c.restoreTarget();
  s.setDepth(D);
  await hopHome(c);
}
