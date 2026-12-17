// ---------------------------------------------------------------------------
// De aanvallen van de badniks: kort (meestal 1 tot 1,5 seconde), maar elke badnik doet zijn eigen ding. Alleen beeld en
// geluid; de schade gaat via `strike()` uit de BattleScene. Zone bosses en Eggman hebben hun eigen aanvallen.
// Sprites: 'badnikfx' (tools/build_badnik_fx.py): de kogels, vlammen en sprongposes uit Sonic Advance 1, 2 en 3.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { boltOn } from './battleFx';
import { audio } from '../audio';
import { impact, playDone, sleep, tween, type HeroCtx } from './heroMoves';
import { kit, trail } from './moveFx';
import { flame, shockwave } from './ultimates';

const W = 480, ADD = Phaser.BlendModes.ADD;
const rnd = Phaser.Math.Between, rndF = Phaser.Math.FloatBetween;
const K = kit('badnikfx');
type Pt = { x: number; y: number };
type Act = (c: BadnikCtx) => Promise<void>;

export interface BadnikCtx extends HeroCtx {
  /** welke badnik */
  id: string;
  /** zijn normale schaal */
  base: number;
  idle: string;
  attack: string;
  /** maakt het HP-vak van de vijand even doorzichtig (als er iets achterlangs vliegt) */
  veil: (on: boolean) => void;
  /** er valt iets naar beneden achter dat vak langs */
  falling?: boolean;
  /** de held springt nog (als hij ontwijkt) */
  landing?: Promise<void>;
}

const FIRE = 0xff9a3a, POISON = 0xb06aff, SNOW = 0xd8f0ff, ZAP = 0x9ad8ff, GOLD = 0xffe070, STEEL = 0xd8e8f8, PINK = 0xff60ff;

// ---------------------------------------------------------------- bouwstenen
/** Waar hij op mikt. Mist hij, dan gaat het onder de springende held door. */
const aim = (c: BadnikCtx): Pt => { const t = c.center(c.target); return c.missed ? { x: t.x + c.dir * 90, y: t.y + 18 } : t; };
/** Punt op de badnik: `fx` vooruit (halve breedtes), `fy` omhoog (deel van zijn hoogte). */
const on = (c: BadnikCtx, fx: number, fy: number): Pt => ({ x: c.s.x + c.dir * c.s.displayWidth * 0.5 * fx, y: c.s.y - c.s.displayHeight * fy });

/** De held springt eroverheen (als hij mist). */
function dodge(c: BadnikCtx, delay = 0, high = 38) {
  if (c.missed) c.landing = tween(c.scene, { targets: c.target, y: c.target.y - high, delay, duration: 170, yoyo: true, hold: 60, ease: 'Quad.easeOut' });
}
/** De klap zelf, met een gekleurde knal. */
function hit(c: BadnikCtx, color = 0xffffff, size = 1, at: Pt = c.center(c.target)) {
  c.strike();
  if (!c.missed) impact(c.scene, at.x, at.y, c.dir, color, size);
}
function puff(scene: Phaser.Scene, x: number, y: number, scale = 1, depth = 14) { K.play(scene, x, y, 'bfx_puff', { scale, depth, alpha: 0.9 }); }
function boom(c: BadnikCtx, x: number, y: number, scale = 2, shake = 0.005) {
  puff(c.scene, x + 6, y - 4, scale * 0.8, 17);
  K.play(c.scene, x, y, 'bfx_boom', { scale, depth: 19 });
  audio.sfx('explosion', { volume: 0.5 });
  c.scene.cameras.main.shake(110, shake);
}
/** Langs een vloeiende lijn vliegen; `tilt` laat zijn neus meedraaien. */
function along(c: BadnikCtx, pts: Pt[], ms: number, o: { ease?: string; tilt?: number; each?: () => void } = {}) {
  const curve = new Phaser.Curves.Spline(pts.map(p => new Phaser.Math.Vector2(p.x, p.y))), at = { t: 0 }, { s } = c;
  return tween(c.scene, { targets: at, t: 1, duration: ms, ease: o.ease ?? 'Sine.easeInOut', onUpdate: () => {
    const p = curve.getPoint(at.t);
    if (o.tilt) s.setAngle(Phaser.Math.Clamp(c.dir * (p.y - s.y) * o.tilt, -32, 32));
    s.setPosition(p.x, p.y);
    o.each?.();
  } });
}
const here = (c: BadnikCtx): Pt => ({ x: c.s.x, y: c.s.y });
/** Terug naar zijn plek: in een boog, of met een paar hupjes over de grond. */
async function home(c: BadnikCtx, how: 'fly' | 'hop' = 'fly', ms = 340) {
  const { s } = c;
  if (how === 'fly') await along(c, [here(c), { x: (s.x + c.home.x) / 2 + 20, y: Math.min(s.y, c.home.y) - 22 }, c.home], ms, { ease: 'Sine.easeInOut' });
  else await hops(c, c.home, 2, 24, ms / 2);
  s.setAngle(0);
}
/** Van het scherm af, en aan de andere kant weer aankomen. */
async function wrapHome(c: BadnikCtx, ms = 380) {
  const { s } = c;
  s.setAngle(0).setPosition(c.dir < 0 ? W + 60 : -60, c.home.y - 6);
  if (s.anims.currentAnim?.key !== c.idle) s.play(c.idle);
  await tween(c.scene, { targets: s, x: c.home.x, y: c.home.y, duration: ms, ease: 'Quad.easeOut' });
}
async function hops(c: BadnikCtx, to: Pt, n: number, high: number, ms: number) {
  const { s } = c, from = here(c);
  for (let i = 1; i <= n; i++) {
    const a = here(c), b = { x: from.x + (to.x - from.x) * (i / n), y: from.y + (to.y - from.y) * (i / n) };
    await along(c, [a, { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - high }, b], ms, { ease: 'Linear' });
    c.dust(s.x, s.y, 2);
  }
}
/** Stof of rook achter hem aan (geeft een functie om te stoppen). */
function exhaust(c: BadnikCtx, every = 60, kind: 'puff' | 'dust' | 'flame' | 'snow' = 'puff', fy = 0.12) {
  const ev = c.scene.time.addEvent({ delay: every, loop: true, callback: () => {
    const p = on(c, -0.8, fy);
    if (kind === 'puff') puff(c.scene, p.x, p.y, 0.8, 3);
    else if (kind === 'dust') c.dust(p.x, p.y, 2);
    else if (kind === 'flame') flame(c.scene, p.x, p.y + 6, 1);
    else snow(c, p.x + c.dir * 14, c.s.y, 2);
  } });
  return () => ev.remove();
}
function snow(c: BadnikCtx, x: number, y: number, n: number, spread = 26) {
  for (let i = 0; i < n; i++) {
    const p = c.scene.add.circle(x + rnd(-6, 6), y - rnd(0, 6), rnd(1, 3), i % 3 ? 0xffffff : SNOW).setDepth(15);
    c.scene.tweens.add({ targets: p, x: p.x + rnd(-spread, spread), y: p.y - rnd(10, 30), duration: 170, yoyo: false, ease: 'Quad.easeOut',
      onComplete: () => c.scene.tweens.add({ targets: p, y: p.y + rnd(18, 34), alpha: 0, duration: 260, ease: 'Quad.easeIn', onComplete: () => p.destroy() }) });
  }
}
/** Trillen op de plek (opladen, motor). */
const shake = (c: BadnikCtx, ms: number, px = 2) => tween(c.scene, { targets: c.s, x: c.s.x + px, duration: 35, yoyo: true, repeat: Math.max(1, Math.round(ms / 70)) });

interface ShotOpts { ms?: number; arc?: number; scale?: number; spin?: number; to?: Pt; delay?: number; turn?: number; glow?: number; ease?: string; rate?: number }
/** Een kogel uit de atlas, recht of in een boog. `turn`: hij wijst in zijn vliegrichting (met deze draaiing erbij). */
async function shot(c: BadnikCtx, anim: string, from: Pt, o: ShotOpts = {}) {
  const { scene } = c, to = o.to ?? aim(c), at = { t: 0 };
  if (o.delay) await sleep(scene, o.delay);
  const sp = K.loop(scene, from.x, from.y, anim, { scale: o.scale ?? 2, depth: 16, rate: o.rate });
  let last = 0;
  await tween(scene, { targets: at, t: 1, duration: o.ms ?? 300, ease: o.ease ?? 'Linear', onUpdate: () => {
    const x = from.x + (to.x - from.x) * at.t, y = from.y + (to.y - from.y) * at.t - Math.sin(at.t * Math.PI) * (o.arc ?? 0);
    if (o.turn !== undefined && (x !== sp.x || y !== sp.y)) sp.setRotation(Math.atan2(y - sp.y, x - sp.x) + o.turn);
    if (o.spin) sp.angle += o.spin;
    sp.setPosition(x, y);
    if (o.glow !== undefined && scene.time.now - last > 22) {
      last = scene.time.now;
      const g = scene.add.circle(x, y, 5, o.glow, 0.85).setDepth(15);
      scene.tweens.add({ targets: g, scale: 0.2, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    }
  } });
  sp.destroy();
}
/** Mondingsvuur: korte flits en een wolkje, en hij schokt terug. */
function muzzle(c: BadnikCtx, p: Pt, color: number, kick = 5) {
  const f = c.scene.add.circle(p.x, p.y, 9, color, 0.95).setDepth(17).setBlendMode(ADD);
  c.scene.tweens.add({ targets: f, scale: 1.9, alpha: 0, duration: 130, onComplete: () => f.destroy() });
  if (kick) c.scene.tweens.add({ targets: c.s, x: c.s.x - c.dir * kick, duration: 55, yoyo: true });
}
/** Lichtjes die naar een punt toe zuigen (opladen). */
function gather(c: BadnikCtx, p: Pt, color: number, ms: number, r = 30) {
  for (let i = 0; i < 10; i++) {
    const a = rndF(0, Math.PI * 2), q = c.scene.add.image(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 'px').setTint(i % 3 ? color : 0xffffff).setScale(2).setDepth(17).setAlpha(0);
    c.scene.tweens.add({ targets: q, x: p.x, y: p.y, alpha: 1, duration: ms * 0.55, delay: (i / 10) * ms * 0.45, ease: 'Quad.easeIn', onComplete: () => q.destroy() });
  }
}
/** Ringen geluid die naar de held toe groeien. */
function soundRing(c: BadnikCtx, from: Pt, to: Pt, color: number, ms = 420) {
  const r = c.scene.add.ellipse(from.x, from.y, 12, 18).setStrokeStyle(3, color, 1).setDepth(16).setRotation(Math.atan2(to.y - from.y, to.x - from.x));
  c.scene.tweens.add({ targets: r, x: to.x, y: to.y, scaleX: 2.4, scaleY: 3, duration: ms, ease: 'Sine.easeOut', onComplete: () => r.destroy() });
  c.scene.tweens.add({ targets: r, alpha: 0, delay: ms * 0.7, duration: ms * 0.3 });
}
/** Een glans over zijn hele lijf (kopie eroverheen, dus zijn eigen kleuren blijven heel). */
function gleam(c: BadnikCtx, color: number, ms = 260, alpha = 0.85) {
  const { s } = c, g = c.scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setAngle(s.angle)
    .setTintFill(color).setAlpha(alpha).setDepth(s.depth + 1).setBlendMode(ADD);
  c.scene.tweens.add({ targets: g, alpha: 0, duration: ms, onUpdate: () => g.setPosition(s.x, s.y), onComplete: () => g.destroy() });
}
/** Bliksem (Sonic Battle, zie battleFx.ts). */
export function bolt(g: Phaser.GameObjects.Graphics, a: Pt, b: Pt, jitter: number, width: number, color: number) { boltOn(g, a.x, a.y, b.x, b.y, jitter, width + 1, color); }
/** Klauw- of steekstreep over de held. */
function slash(c: BadnikCtx, p: Pt, color: number, tilt = 0.9, len = 46) {
  const g = c.scene.add.graphics({ x: p.x, y: p.y }).setDepth(19).setRotation(tilt);
  g.fillStyle(color, 1).fillTriangle(-len / 2, 0, 0, -5, len / 2, 0).fillTriangle(-len / 2, 0, 0, 3, len / 2, 0);
  g.fillStyle(0xffffff, 1).fillTriangle(-len / 2 + 5, 0, 0, -3, len / 2 - 5, 0);
  g.setScale(0.2, 1);
  c.scene.tweens.add({ targets: g, scaleX: 1.15, duration: 70, ease: 'Quad.easeOut', onComplete: () => c.scene.tweens.add({ targets: g, scaleY: 0, alpha: 0, duration: 130, onComplete: () => g.destroy() }) });
}
/** Een schaduw op de grond onder de held: daar komt iets neer. */
function warnShadow(c: BadnikCtx, x: number, ms: number, w = 46) {
  const e = c.scene.add.ellipse(x, c.floor, w, 10, 0x000000, 0.45).setDepth(3).setScale(0.2);
  c.scene.tweens.add({ targets: e, scale: 1, duration: ms, ease: 'Quad.easeIn', onComplete: () => e.destroy() });
}

// ---------------------------------------------------------------- beuken
/** Vliegers: in een duikbocht dwars door de held heen en weer omhoog. */
async function swoop(c: BadnikCtx, o: { color?: number; ms?: number; jet?: boolean } = {}) {
  const { scene, s } = c, t = c.center(c.target), half = s.displayHeight * 0.45;
  if (scene.anims.exists(c.attack)) s.play({ key: c.attack, repeat: -1 });
  await tween(scene, { targets: s, x: c.home.x - c.dir * 16, y: c.home.y - 14, duration: 170, ease: 'Quad.easeOut' });
  audio.sfx('whoosh', { volume: 0.6 });
  const stop = o.jet ? exhaust(c, 34, 'flame', 0.5) : trail(c, 34, o.color ?? 0xffffff);
  dodge(c, (o.ms ?? 320) - 170);
  await along(c, [here(c), { x: (s.x + t.x) / 2, y: t.y - 4 }, { x: t.x - c.dir * 6, y: t.y + half }], o.ms ?? 320, { ease: 'Quad.easeIn', tilt: 1.4 });
  hit(c, o.color);
  await along(c, [here(c), { x: t.x + c.dir * 46, y: t.y - 34 }, { x: t.x + c.dir * 8, y: t.y - 86 }], 260, { ease: 'Quad.easeOut' });
  stop();
  s.setAngle(0).play(c.idle);
  await home(c, 'fly', 380);
}
/** Lopers en karretjes: motor aan, een sprint over de grond en van de klap terugstuiteren. */
async function charge(c: BadnikCtx, o: { rev?: number; ms?: number; smoke?: 'puff' | 'dust' | 'flame' | 'snow'; color?: number; through?: boolean } = {}) {
  const { scene, s } = c, t = c.center(c.target);
  if (scene.anims.exists(c.attack)) s.play({ key: c.attack, repeat: -1 });
  s.anims.timeScale = 2;
  const stop = exhaust(c, 55, o.smoke ?? 'puff');
  audio.sfx('spindash', { volume: 0.35, rate: 1.3 });
  await tween(scene, { targets: s, x: s.x - c.dir * 14, duration: 150, ease: 'Quad.easeOut' });
  await shake(c, o.rev ?? 180);
  audio.sfx('dash', { volume: 0.5 });
  dodge(c, (o.ms ?? 240) - 160);
  await tween(scene, { targets: s, x: t.x - c.dir * (s.displayWidth * 0.35 + 6), y: c.floor, duration: o.ms ?? 240, ease: 'Quad.easeIn' });
  hit(c, o.color ?? GOLD, 1.1);
  s.anims.timeScale = 1;
  if (o.through || c.missed) {
    await tween(scene, { targets: s, x: c.dir < 0 ? -60 : W + 60, duration: 190 });
    stop();
    return wrapHome(c);
  }
  stop();
  s.play(c.idle);
  await hops(c, { x: s.x - c.dir * 34, y: s.y - 10 }, 1, 20, 190);
  await home(c, 'hop', 360);
}

/** Wat elke badnik met zijn Body Check doet. */
const BODY: Record<string, Act> = {
  beetle: c => swoop(c, { color: 0x6a9aff }),
  sharkjet: c => swoop(c, { color: ZAP, ms: 260 }),
  octo: c => swoop(c, { color: 0xff6a5a }),
  bee: c => swoop(c, { color: GOLD, jet: true }),
  jelly: c => swoop(c, { color: FIRE }),
  kuraa: c => swoop(c, { color: 0x6affc8 }),
  // Bell Bot: zwaait uit en laat zich als klepel tegen de held vallen
  bell: async c => {
    const { scene, s } = c, t = c.center(c.target);
    await along(c, [here(c), { x: (s.x + t.x) / 2, y: s.y - 44 }, { x: t.x - c.dir * 14, y: t.y - 46 }], 360);
    s.play(c.attack);
    await tween(scene, { targets: s, angle: -c.dir * 38, duration: 180, ease: 'Quad.easeOut' });
    dodge(c, 0, 14);
    await tween(scene, { targets: s, angle: c.dir * 34, y: t.y + 8, duration: 130, ease: 'Quad.easeIn' });
    audio.sfx('note1', { volume: 0.7, rate: 0.8 });
    hit(c, GOLD, 1.2);
    shockwave(scene, t.x, t.y, GOLD, 44, 280);
    await tween(scene, { targets: s, angle: 0, duration: 200, ease: 'Back.easeOut' });
    await home(c);
  },
  // Dome Diver: boven de held, poten in, en plof
  redwalker: c => drop(c, { color: 0xff7a6a }),
  // Ribbit Bot: een echte kikkersprong boven op de held (sprongposes uit Sonic Advance 3)
  frog: async c => {
    const { scene, s } = c, t = c.center(c.target), pose = (i: number) => s.anims.stop() && s.setTexture('badnikfx', `bfx_frogjump_${i}`);
    pose(4);
    await sleep(scene, 170);
    audio.sfx('spring', { volume: 0.5 });
    c.dust(s.x, s.y, 4);
    pose(0);
    warnShadow(c, t.x, 420);
    const top = { x: (s.x + t.x) / 2 + 14, y: 84 };
    await along(c, [here(c), { x: s.x - 24, y: s.y - 34 }, top], 250, { ease: 'Quad.easeOut' });
    pose(1);
    dodge(c, 60);
    await tween(scene, { targets: s, x: t.x, y: c.floor - 14, duration: 220, ease: 'Quad.easeIn', onUpdate: (_t: unknown, _o: unknown, _k: unknown, v: number) => { if (v > 110) pose(2); } });
    hit(c, 0x7cf07c, 1.2);
    scene.cameras.main.shake(90, 0.004);
    pose(0);
    await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 60 }, c.home], 380, { ease: 'Sine.easeInOut' });
    pose(4);
    c.dust(s.x, s.y, 4);
    await sleep(scene, 110);
  },
  // Snow Bot: glijdt als een curlingsteen
  snowman: c => charge(c, { smoke: 'snow', color: SNOW }),
  // Piggy Bank: snuift eerst stoom
  pig: async c => {
    for (let i = 0; i < 2; i++) { const p = on(c, 1, 0.45); puff(c.scene, p.x + c.dir * 6, p.y, 0.6, 16); audio.sfx('whoosh', { volume: 0.3, rate: 1.5 }); await shake(c, 120); }
    await charge(c, { rev: 60, color: 0xffa8c8 });
  },
  // Toy Trooper: drie passen mars, dan de stormloop
  soldier: async c => {
    await hops(c, { x: c.s.x + c.dir * 36, y: c.s.y + 10 }, 3, 7, 110);
    await charge(c, { rev: 40, smoke: 'dust', color: 0xff6a5a });
  },
  // Slider Seal: plat op zijn buik met de raket aan
  seal: c => charge(c, { smoke: 'flame', ms: 200, color: ZAP }),
  // Robo Rat: zo snel dat je hem amper ziet, dwars door je benen
  mouse: c => charge(c, { rev: 60, ms: 150, smoke: 'dust', through: true, color: 0xd8b0ff }),
  // Leon: wordt onzichtbaar en staat ineens naast je
  leon: async c => {
    const { scene, s } = c, t = c.center(c.target);
    audio.sfx('cheese', { volume: 0.35, rate: 0.7 });
    await tween(scene, { targets: s, alpha: 0.5, duration: 60, yoyo: true, repeat: 1 });
    await tween(scene, { targets: s, alpha: 0.06, duration: 160 });
    await tween(scene, { targets: s, x: t.x - c.dir * (s.displayWidth * 0.5 + 14), y: c.floor, duration: 260, ease: 'Sine.easeInOut' });
    s.setAlpha(1);
    gleam(c, POISON, 200);
    dodge(c);
    await along(c, [here(c), { x: s.x + c.dir * 14, y: s.y - 20 }, { x: s.x + c.dir * 24, y: s.y - 4 }], 130, { ease: 'Quad.easeIn' });
    hit(c, POISON, 1.1);
    await home(c, 'hop', 400);
  },
  // Mogu: graaft zich in, en komt onder je voeten weer boven (de gaten uit Sonic Advance 1)
  mogu: async c => {
    const { scene, s } = c, t = c.center(c.target), from = here(c);
    const hole = (x: number, y: number, ms: number) => { const h = K.loop(scene, x, y + 3, 'bfx_hole', { scale: c.base, depth: 3, ground: true }); scene.time.delayedCall(ms, () => h.destroy()); };
    s.play(c.attack);
    hole(from.x, from.y, 1500);
    audio.sfx('rockethit', { volume: 0.25, rate: 1.4 });
    const dirt = exhaust(c, 40, 'dust', 0);
    await tween(scene, { targets: s, scaleY: 0.05, duration: 150, ease: 'Quad.easeIn' });
    s.setVisible(false);
    // de bult kruipt naar de held
    await tween(scene, { targets: s, x: t.x, y: c.floor, duration: 330, ease: 'Sine.easeInOut' });
    dirt();
    hole(t.x, c.floor, 620);
    scene.cameras.main.shake(140, 0.003);
    await sleep(scene, 130);
    s.setVisible(true).setScale(c.base).play(c.idle);
    audio.sfx('spring', { volume: 0.5, rate: 0.8 });
    c.dust(t.x, c.floor, 8);
    dodge(c, 0, 60);
    scene.time.delayedCall(60, () => hit(c, 0xd8b070, 1.2));
    await tween(scene, { targets: s, y: c.floor - 64, duration: 190, ease: 'Quad.easeOut' });
    await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 70 }, c.home], 360, { ease: 'Sine.easeInOut' });
    c.dust(s.x, s.y, 4);
  },
  // Hermit Mole: kruipt in zijn schelp en stuitert als een bal op je af
  mole: async c => {
    const { scene, s } = c, t = c.center(c.target);
    audio.sfx('spindash', { volume: 0.4 });
    await tween(scene, { targets: s, scaleY: c.base * 0.7, duration: 90, yoyo: true });
    const spin = scene.tweens.add({ targets: s, angle: c.dir * 360, duration: 260, repeat: -1 });
    dodge(c, 330);
    await hops(c, { x: t.x - c.dir * 8, y: c.floor - 12 }, 2, 46, 230);
    hit(c, POISON, 1.2);
    await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 64 }, c.home], 380, { ease: 'Sine.easeInOut' });
    spin.remove();
    s.setAngle(0);
    c.dust(s.x, s.y, 4);
  },
  // Pierrot: stuitert op zijn bal, en op jou
  pierrot: async c => {
    const { scene, s } = c, t = c.center(c.target);
    s.anims.timeScale = 2.5;
    audio.sfx('spring', { volume: 0.35, rate: 1.2 });
    await hops(c, { x: s.x + c.dir * 90, y: s.y + 36 }, 2, 34, 190);
    warnShadow(c, t.x, 330);
    dodge(c, 180);
    await along(c, [here(c), { x: (s.x + t.x) / 2, y: 74 }, { x: t.x, y: t.y + 4 }], 340, { ease: 'Sine.easeIn' });
    audio.sfx('spring', { volume: 0.6 });
    hit(c, 0x2af0c0, 1.3);
    await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 40 }, c.home], 430, { ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: s, scaleY: c.base * 0.8, duration: 70, yoyo: true });
    s.anims.timeScale = 1;
    await sleep(scene, 120);
  },
};

/** Boven de held gaan hangen en dan recht naar beneden. */
async function drop(c: BadnikCtx, o: { color?: number; high?: number; spin?: boolean; quake?: boolean } = {}) {
  const { scene, s } = c, t = c.center(c.target), high = o.high ?? 72;
  await along(c, [here(c), { x: (s.x + t.x) / 2, y: s.y - 34 }, { x: t.x, y: t.y - high + s.displayHeight * 0.5 }], 400);
  if (scene.anims.exists(c.attack)) s.play({ key: c.attack, repeat: -1 });
  warnShadow(c, t.x, 300);
  await shake(c, 160);
  audio.sfx('whoosh', { volume: 0.6, rate: 0.8 });
  dodge(c, 0, 10);
  const stop = trail(c, 26, o.color ?? 0xffffff);
  await tween(scene, { targets: s, y: c.missed ? c.floor : t.y + 2, duration: 130, ease: 'Quad.easeIn' });
  stop();
  hit(c, o.color, 1.2);
  if (o.quake) { shockwave(scene, t.x, c.floor, o.color ?? 0xffffff, 70, 320); c.dust(t.x, c.floor, 8); audio.sfx('rockethit', { volume: 0.6 }); scene.cameras.main.shake(160, 0.007); }
  await sleep(scene, 90);
  await along(c, [here(c), { x: s.x - c.dir * 20, y: s.y - 46 }, { x: (s.x + c.home.x) / 2, y: c.home.y - 20 }, c.home], 460);
  s.play(c.idle);
}

// ---------------------------------------------------------------- Drill Ram
const DRILL: Record<string, Act> = {
  // Copter Octo: boor eruit, boven de held, en drie tikken boren
  octo: async c => {
    const { scene, s } = c, t = c.center(c.target);
    await along(c, [here(c), { x: (s.x + t.x) / 2, y: s.y - 30 }, { x: t.x, y: t.y - 44 }], 400);
    s.play(c.attack);
    audio.sfx('spindash', { volume: 0.5, rate: 1.2 });
    await shake(c, 200);
    dodge(c, 0, 8);
    await tween(scene, { targets: s, y: t.y - 4, duration: 110, ease: 'Quad.easeIn' });
    hit(c, 0xff6a5a, 1.1);
    for (let i = 0; i < 4; i++) {
      if (!c.missed) for (let k = 0; k < 4; k++) {
        const a = rndF(-Math.PI, 0), p = scene.add.rectangle(t.x, t.y - 6, rnd(5, 10), 2, k % 2 ? GOLD : 0xffffff).setRotation(a).setDepth(19).setBlendMode(ADD);
        scene.tweens.add({ targets: p, x: t.x + Math.cos(a) * rnd(20, 42), y: t.y + Math.sin(a) * rnd(14, 34), alpha: 0, duration: 200, onComplete: () => p.destroy() });
      }
      await tween(scene, { targets: s, y: s.y + 3, duration: 32, yoyo: true });
    }
    s.play(c.idle);
    await home(c, 'fly', 420);
  },
  // Rhinotank: vol gas, erdoorheen, en een bocht terug
  rhinotank: c => charge(c, { rev: 320, ms: 210, through: true, color: 0x6affe8 }),
  // Hammerhead: de hamer omhoog, en hij slaat je de grond in
  hammerhead: c => drop(c, { color: ZAP, quake: true, high: 78 }),
};

/** Drill Ram van de haaien: naverbrander aan en dwars door het beeld. Steelt Boost: blauwe bolletjes vliegen mee. */
async function sharkRam(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), ghostly = c.id === 'seaweed';
  if (scene.anims.exists(c.attack)) s.play(c.attack);
  audio.sfx('beamcharge', { volume: 0.25, rate: 1.5 });
  const half = s.displayHeight * 0.45;
  await tween(scene, { targets: s, x: c.home.x - c.dir * 30, y: t.y + half - 26, duration: 300, ease: 'Sine.easeInOut' });
  if (ghostly) await tween(scene, { targets: s, alpha: 0.35, duration: 70, yoyo: true, repeat: 2 });
  else await shake(c, 160);
  audio.sfx('rocketup', { volume: 0.45 });
  const stop = trail(c, 20, ghostly ? 0x2af0a0 : ZAP), stop2 = ghostly ? () => undefined : exhaust(c, 30, 'flame', 0.5);
  dodge(c, 60);
  await tween(scene, { targets: s, x: t.x - c.dir * 12, y: t.y + half, duration: 190, ease: 'Quad.easeIn' });
  hit(c, ghostly ? 0x2af0a0 : ZAP, 1.3);
  if (!c.missed) for (let i = 0; i < 4; i++) {
    const p = scene.add.circle(t.x, t.y, 4, 0x5ad8ff).setDepth(18).setBlendMode(ADD), q = { x: t.x + rnd(-24, 24), y: t.y - rnd(16, 44) };
    scene.tweens.add({ targets: p, x: q.x, y: q.y, duration: 200, ease: 'Quad.easeOut', onComplete: () => scene.tweens.add({ targets: p, x: c.home.x, y: c.home.y - 20, scale: 0.4, duration: 420, delay: i * 40, ease: 'Quad.easeIn', onComplete: () => p.destroy() }) });
  }
  await tween(scene, { targets: s, x: c.dir < 0 ? -70 : W + 70, duration: 170 });
  stop(); stop2();
  s.setAlpha(1);
  await wrapHome(c);
}

/** Belly Slide: op zijn buik door de sneeuw, dwars door de held. */
async function bellySlide(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), seal = c.id === 'seal';
  audio.sfx('jump', { volume: 0.4 });
  const up = { x: s.x + c.dir * 26, y: s.y + 14 };
  if (seal) s.play({ key: c.attack, repeat: -1 });
  else { s.anims.stop(); scene.tweens.add({ targets: s, angle: c.dir * 82, duration: 200, ease: 'Quad.easeIn' }); }
  await along(c, [here(c), { x: s.x + c.dir * 14, y: s.y - 34 }, up], 220, { ease: 'Linear' });
  snow(c, s.x, s.y, 8);
  audio.sfx('dash', { volume: 0.5 });
  const stop = exhaust(c, 22, 'snow'), fire = seal ? exhaust(c, 34, 'flame', 0.5) : () => undefined;
  dodge(c, 40);
  await tween(scene, { targets: s, x: t.x - c.dir * 16, y: c.floor - 2, duration: 200, ease: 'Quad.easeIn' });
  hit(c, SNOW, 1.1);
  snow(c, t.x, c.floor, 12, 44);
  await tween(scene, { targets: s, x: c.dir < 0 ? -60 : W + 60, duration: 220 });
  stop(); fire();
  await wrapHome(c);
}

/** Spike Thrust (Kitty Copter): drie snelle steken met de speer. */
async function spikeThrust(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), y = t.y + s.displayHeight * 0.45, x = t.x - c.dir * (s.displayWidth * 0.5 + 22);
  await along(c, [here(c), { x: (s.x + x) / 2, y: y - 24 }, { x, y }], 320);
  for (let i = 0; i < 3; i++) {
    s.play(c.attack);
    if (i === 2) dodge(c);
    await tween(scene, { targets: s, x: x + c.dir * (i === 2 ? 34 : 16), duration: i === 2 ? 90 : 60, ease: 'Quad.easeIn' });
    if (i < 2) { audio.sfx('whoosh', { volume: 0.35, rate: 1.5 }); if (!c.missed) slash(c, { x: t.x - c.dir * 12, y: t.y + (i ? 8 : -8) }, POISON, 0, 34); }
    else { hit(c, POISON, 1.2); if (!c.missed) slash(c, t, POISON, 0, 70); }
    await tween(scene, { targets: s, x, duration: 80, ease: 'Quad.easeOut' });
  }
  s.play(c.idle);
  await home(c);
}

/** Roll Out: Toy Racer geeft plankgas op twee wielen, Roller Shell wordt een wiel. */
async function rollOut(c: BadnikCtx) {
  if (c.id !== 'shellwheel') {
    c.scene.tweens.add({ targets: c.s, angle: -c.dir * 16, duration: 180, delay: 120, yoyo: true, hold: 160 });
    return charge(c, { rev: 260, ms: 190, through: true, color: 0xffb040 });
  }
  const { scene, s } = c, t = c.center(c.target);
  s.play({ key: c.attack, repeat: -1 });
  audio.sfx('spindash', { volume: 0.5 });
  await shake(c, 240);
  const stop = exhaust(c, 40, 'dust', 0);
  audio.sfx('spinrelease', { volume: 0.5 });
  dodge(c, 90);
  await tween(scene, { targets: s, x: t.x - c.dir * 14, y: c.floor, duration: 230, ease: 'Quad.easeIn' });
  hit(c, 0x7cf07c, 1.2);
  stop();
  await along(c, [here(c), { x: t.x - c.dir * 60, y: c.floor - 78 }, { x: t.x - c.dir * 130, y: c.home.y + 40 }], 320, { ease: 'Linear' });
  c.dust(s.x, s.y, 4);
  await tween(scene, { targets: s, x: c.home.x, y: c.home.y, duration: 240, ease: 'Quad.easeOut' });
}

/** Dive Bomb: omhoog uit beeld, een schaduw op de grond, en dan komt hij. */
async function diveBomb(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), jet = c.id === 'purplejet';
  if (jet) { s.play({ key: 'bfx_jetroll', repeat: 1 }); audio.sfx('rocketup', { volume: 0.5 }); }
  if (c.id === 'greybat') {
    // Stealth Bat: valt als een storing uit beeld
    s.play({ key: c.attack, repeat: 1 });
    audio.sfx('beamcharge', { volume: 0.3, rate: 1.8 });
    await tween(scene, { targets: s, alpha: 0, duration: 60, yoyo: true, repeat: 2 });
    s.setAlpha(0);
  } else await along(c, [here(c), { x: s.x - c.dir * 10, y: s.y - 30 }, { x: s.x + c.dir * 40, y: -20 }], 300, { ease: 'Quad.easeIn', tilt: jet ? 1.5 : 0 });
  warnShadow(c, t.x, 360);
  await sleep(scene, 170);
  const from = { x: t.x - c.dir * 120, y: -24 }, end = { x: t.x + c.dir * 120, y: t.y + 10 };
  s.setPosition(from.x, from.y).setAlpha(1).setAngle(c.dir * 38);
  if (jet) s.play({ key: 'bfx_jetroll', repeat: -1 }); else s.play({ key: scene.anims.exists(c.attack) ? c.attack : c.idle, repeat: -1 });
  audio.sfx('dash', { volume: 0.6 });
  const stop = trail(c, 20, jet ? 0x9a6aff : 0xffffff);
  dodge(c, 40);
  await tween(scene, { targets: s, x: t.x - c.dir * 8, y: t.y + s.displayHeight * 0.4, duration: 210, ease: 'Quad.easeIn' });
  hit(c, jet ? PINK : 0xffffff, 1.3);
  scene.tweens.add({ targets: s, angle: -c.dir * 10, duration: 160 });
  await tween(scene, { targets: s, x: end.x - 60 * (c.dir < 0 ? 1 : -1), y: end.y - 40, duration: 190, ease: 'Quad.easeOut' });
  stop();
  await wrapHome(c);
}

/** Bunny Hop: drie hupjes, en de laatste op je hoofd. */
async function bunnyHop(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target);
  for (let i = 0; i < 2; i++) {
    audio.sfx('spring', { volume: 0.3, rate: 1.1 + i * 0.2 });
    s.play(c.attack);
    await hops(c, { x: s.x + c.dir * 52, y: s.y + 20 }, 1, 34, 150);
  }
  audio.sfx('spring', { volume: 0.55 });
  s.play(c.attack);
  warnShadow(c, t.x, 280);
  dodge(c, 130);
  await along(c, [here(c), { x: (s.x + t.x) / 2, y: t.y - 84 }, { x: t.x, y: t.y - 8 }], 290, { ease: 'Sine.easeIn' });
  hit(c, 0x6ab0ff, 1.2);
  scene.tweens.add({ targets: s, angle: -c.dir * 360, duration: 400 });
  await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 46 }, c.home], 400);
  s.setAngle(0);
  c.dust(s.x, s.y, 4);
}

/** Ring Snatch (Slot): grist een munt van je mee; in zijn klauwen glimt hij weer. */
async function ringSnatch(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target);
  s.play({ key: c.attack, repeat: -1 });
  await tween(scene, { targets: s, x: c.home.x - c.dir * 14, y: c.home.y - 18, duration: 200, ease: 'Quad.easeOut' });
  audio.sfx('whoosh', { volume: 0.6 });
  dodge(c, 180);
  await along(c, [here(c), { x: (s.x + t.x) / 2, y: t.y - 30 }, { x: t.x, y: t.y + 8 }], 340, { ease: 'Quad.easeIn', tilt: 1.2 });
  hit(c, GOLD);
  if (!c.missed) {
    s.play(c.idle);   // (in zijn gewone pose houdt hij de munt vast)
    audio.sfx('ringcollect', { volume: 0.6 });
    for (let i = 0; i < 4; i++) {
      const r = K.loop(scene, t.x, t.y, 'bfx_coin', { scale: 1.1, depth: 18 });
      scene.tweens.add({ targets: r, x: t.x + rnd(-40, 40), duration: 420 });
      scene.tweens.add({ targets: r, y: t.y - rnd(26, 50), duration: 170, ease: 'Quad.easeOut', yoyo: true, onComplete: () => r.destroy() });
    }
  }
  await along(c, [here(c), { x: t.x + c.dir * 44, y: t.y - 40 }, { x: t.x, y: t.y - 92 }], 280, { ease: 'Quad.easeOut' });
  s.setAngle(0).play(c.idle);
  await home(c, 'fly', 420);
}

// ---------------------------------------------------------------- van dichtbij
/** Tongue Lash (Ribbit Bot, Leon): erheen hoppen, en de tong raakt je echt. */
async function tongueLash(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target);
  audio.sfx('jump', { volume: 0.4 });
  // (de punt van de tong zit helemaal vooraan in het plaatje)
  await hops(c, { x: t.x - c.dir * (s.displayWidth * 0.5 - 4), y: c.floor + 1 }, 2, 26, 170);
  await sleep(scene, 60);
  dodge(c, 60);
  const done = playDone(scene, s, c.attack, 700), n = scene.anims.get(c.attack).frames.length;
  await sleep(scene, (n - (c.id === 'leon' ? 3 : 1)) * 83);
  audio.sfx('whoosh', { volume: 0.5, rate: 1.6 });
  hit(c, 0xff8a5a, 1.1, { x: t.x - c.dir * 8, y: t.y + 8 });
  if (!c.missed) c.burst(t.x, t.y + 6, 0xffb0a0, 6);
  await done;
  s.play(c.idle);
  await home(c, 'hop', 380);
}

/** Spike Burst: ieder zijn eigen stekels. */
const SPIKES: Record<string, Act> = {
  // Spike Mine: zwelt op naast je, en alle stekels vliegen eraf (zoals in Sonic Advance 3)
  mine: async c => {
    const { scene, s } = c, t = c.center(c.target), y = t.y + s.displayHeight * 0.4, x = t.x - c.dir * 34;
    await along(c, [here(c), { x: (s.x + x) / 2, y: y - 40 }, { x, y }], 420);
    const open = playDone(scene, s, c.attack, 700);
    await tween(scene, { targets: s, scale: c.base * 1.18, duration: 90, yoyo: true, repeat: 1 });
    await open;
    const m = { x: s.x, y: s.y - s.displayHeight * 0.45 };
    dodge(c, 0, 46);
    s.anims.stop();
    s.setTexture('badnikfx', 'bfx_minebare_0');
    audio.sfx('spikes', { volume: 0.7 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, p = K.loop(scene, m.x + Math.cos(a) * 14, m.y + Math.sin(a) * 14, 'bfx_spike', { scale: 2.2, depth: 18, rot: a + Math.PI * 0.75 });
      scene.tweens.add({ targets: p, x: m.x + Math.cos(a) * 92, y: m.y + Math.sin(a) * 92, duration: 300, onComplete: () => p.destroy() });
    }
    shockwave(scene, m.x, m.y, ZAP, 54, 260);
    await sleep(scene, 50);
    hit(c, ZAP, 1.3);
    await sleep(scene, 170);
    await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: c.home.y - 24 }, c.home], 400);
    s.play({ key: c.attack, frameRate: 18 });
    await sleep(scene, 160);
  },
  // Senbon: de kogelvis blaast zich op
  senbon: async c => {
    const { scene, s } = c, t = c.center(c.target), y = t.y + s.displayHeight * 0.45, x = t.x - c.dir * 46;
    await along(c, [here(c), { x: (s.x + x) / 2, y: y - 30 }, { x, y }], 380);
    for (const k of [1.12, 1.26]) { audio.sfx('note2', { volume: 0.25, rate: k }); await tween(scene, { targets: s, scale: c.base * k, duration: 90, ease: 'Back.easeOut' }); }
    s.play({ key: c.attack, repeat: -1 });
    dodge(c, 0, 46);
    audio.sfx('spikes', { volume: 0.7 });
    scene.tweens.add({ targets: s, scale: c.base * 1.6, duration: 80, ease: 'Back.easeOut' });
    await tween(scene, { targets: s, x: t.x - c.dir * 22, duration: 110, ease: 'Quad.easeIn' });
    hit(c, 0xff8a7a, 1.3);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, p = scene.add.triangle(s.x + Math.cos(a) * 20, s.y - 22 + Math.sin(a) * 20, 0, 0, 13, 2.5, 0, 5, 0xf4f8ff).setStrokeStyle(1, 0x5a6a88).setRotation(a).setDepth(18);
      scene.tweens.add({ targets: p, x: p.x + Math.cos(a) * 52, y: p.y + Math.sin(a) * 52, alpha: 0, duration: 300, onComplete: () => p.destroy() });
    }
    await sleep(scene, 160);
    s.play(c.idle);
    scene.tweens.add({ targets: s, scale: c.base, duration: 420 });
    await home(c, 'fly', 440);
  },
  // Star Bot: klapt open en gooit zijn vijf punten, die als boemerangs terugkomen
  star: async c => {
    const { scene, s } = c, t = aim(c);
    scene.tweens.add({ targets: s, y: s.y - 10, duration: 260, ease: 'Quad.easeOut' });
    await playDone(scene, s, c.attack, 500);
    const m = { x: s.x, y: s.y - s.displayHeight * 0.5 };
    audio.sfx('spikes', { volume: 0.6 });
    dodge(c, 260);
    const petals = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; return { a, sp: K.loop(scene, m.x, m.y, 'bfx_petal', { scale: 1.7, depth: 18 }) }; });
    await Promise.all(petals.map(({ a, sp }) => tween(scene, { targets: sp, x: m.x + Math.cos(a) * 44, y: m.y + Math.sin(a) * 36, angle: 360, duration: 220, ease: 'Quad.easeOut' })));
    await Promise.all(petals.map(({ sp }, i) => tween(scene, { targets: sp, x: t.x + rnd(-8, 8), y: t.y + rnd(-12, 12), angle: 1080, delay: i * 45, duration: 210, ease: 'Quad.easeIn', onComplete: undefined })
      .then(() => { if (i === 0) hit(c, PINK, 1.2); else if (!c.missed) c.burst(sp.x, sp.y, PINK, 4); })));
    await Promise.all(petals.map(({ sp }) => tween(scene, { targets: sp, x: m.x, y: m.y, angle: 1800, duration: 260, ease: 'Sine.easeIn' })));
    petals.forEach(p => p.sp.destroy());
    gleam(c, PINK, 180);
    s.play(c.idle);
    await tween(scene, { targets: s, y: c.home.y, duration: 140 });
  },
  // Spike Orb: een sloopkogel
  spikeorb: async c => {
    const { scene, s } = c, t = c.center(c.target);
    const top = { x: t.x - c.dir * 108, y: 46 };
    await tween(scene, { targets: s, x: top.x, y: top.y + 20, duration: 320, ease: 'Sine.easeInOut' });
    s.anims.timeScale = 3;
    await tween(scene, { targets: s, x: top.x - c.dir * 26, y: top.y, duration: 200, ease: 'Quad.easeOut' });
    audio.sfx('whoosh', { volume: 0.7, rate: 0.7 });
    const chain = scene.add.graphics().setDepth(3), hook = { x: t.x - c.dir * 30, y: -30 };
    const draw = () => { chain.clear(); for (let i = 1; i < 12; i++) { const k = i / 12; chain.fillStyle(i % 2 ? 0x8a94a8 : 0x4a5468, 1).fillCircle(hook.x + (s.x - hook.x) * k, hook.y + (s.y - s.displayHeight * 0.5 - hook.y) * k, 2.5); } };
    dodge(c, 130, 46);
    await along(c, [here(c), { x: t.x - c.dir * 66, y: t.y - 10 }, { x: t.x - c.dir * 12, y: t.y + s.displayHeight * 0.5 }], 280, { ease: 'Quad.easeIn', each: draw });
    hit(c, STEEL, 1.4);
    audio.sfx('rockethit', { volume: 0.5 });
    scene.cameras.main.shake(140, 0.007);
    await along(c, [here(c), { x: t.x - c.dir * 60, y: t.y - 4 }, { x: t.x - c.dir * 120, y: 70 }], 340, { ease: 'Sine.easeOut', each: draw });
    chain.destroy();
    s.anims.timeScale = 1;
    await tween(scene, { targets: s, x: c.home.x, y: c.home.y, duration: 280, ease: 'Sine.easeInOut' });
  },
};

/** Claw Pinch. */
const CLAWS: Record<string, Act> = {
  // Gamigami: schuifelt zijwaarts naar je toe en knipt twee keer
  gamigami: async c => {
    const { scene, s } = c, t = c.center(c.target), x = t.x - c.dir * (s.displayWidth * 0.5 + 8);
    s.anims.timeScale = 2.5;
    await along(c, [here(c), { x: s.x + c.dir * 50, y: s.y + 46 }, { x: s.x + c.dir * 76, y: s.y + 34 }, { x, y: c.floor }], 480, { ease: 'Linear' });
    s.anims.timeScale = 1;
    for (let i = 0; i < 2; i++) {
      s.play(c.attack);
      await sleep(scene, 90);
      if (i) dodge(c);
      await tween(scene, { targets: s, x: x + c.dir * 16, duration: 60, ease: 'Quad.easeIn' });
      audio.sfx('punch', { volume: 0.45, rate: 1.4 });
      if (!c.missed) { slash(c, t, 0xff9a4a, i ? 0.7 : -0.7, 50); slash(c, t, 0xff9a4a, i ? -0.7 : 0.7, 50); }
      if (i) hit(c, 0xff9a4a, 1.2);
      await tween(scene, { targets: s, x, duration: 70 });
    }
    s.play(c.idle);
    await home(c, 'hop', 420);
  },
  // Crane Claw: een grijpmachine. Kabel naar beneden, beet, optillen en laten vallen
  crane: async c => {
    const { scene, s } = c, t = c.center(c.target), y0 = c.target.y;
    const cable = scene.add.graphics().setDepth(Math.max(1, s.depth - 1)), ev = scene.time.addEvent({ delay: 16, loop: true, callback: () => cable.clear().lineStyle(2, 0x2a2a34).lineBetween(s.x, -10, s.x, s.y - s.displayHeight * 0.95) });
    audio.sfx('timer', { volume: 0.3 });
    await tween(scene, { targets: s, y: 34, duration: 260, ease: 'Quad.easeIn' });
    await tween(scene, { targets: s, x: t.x, duration: 340, ease: 'Sine.easeInOut' });
    warnShadow(c, t.x, 300);
    await sleep(scene, 90);
    dodge(c, 60, 20);
    if (c.missed) scene.tweens.add({ targets: c.target, x: c.target.x + c.dir * 40, duration: 180, yoyo: true, hold: 160 });
    await tween(scene, { targets: s, y: t.y + 10, duration: 200, ease: 'Quad.easeIn' });
    s.play(c.attack);
    hit(c, 0xffb04a, 1.1);
    await sleep(scene, 170);
    const up = 34;
    if (!c.missed) scene.tweens.add({ targets: c.target, y: y0 - up, duration: 230, ease: 'Sine.easeOut' });
    await tween(scene, { targets: s, y: s.y - up, duration: 230, ease: 'Sine.easeOut' });
    s.play(c.idle);
    if (!c.missed) scene.tweens.add({ targets: c.target, y: y0, duration: 150, ease: 'Quad.easeIn', onComplete: () => { c.dust(c.target.x, y0, 6); audio.sfx('punch', { volume: 0.4, rate: 0.8 }); } });
    await tween(scene, { targets: s, y: 34, duration: 240, ease: 'Quad.easeIn' });
    await tween(scene, { targets: s, x: c.home.x, duration: 260, ease: 'Sine.easeInOut' });
    await tween(scene, { targets: s, y: c.home.y, duration: 200, ease: 'Quad.easeOut' });
    ev.remove();
    cable.destroy();
  },
  // Mantis: gooit zijn sikkel als een boemerang (uit Sonic Advance 3)
  mantis: async c => {
    const { scene, s } = c, t = aim(c);
    const swing = playDone(scene, s, c.attack, 600);
    await sleep(scene, 210);
    audio.sfx('whoosh', { volume: 0.6, rate: 1.3 });
    const from = on(c, 0.6, 0.7), m = { x: t.x, y: t.y };
    const sp = K.loop(scene, from.x, from.y, 'bfx_scythe', { scale: 2.4, depth: 18 }), at = { t: 0 };
    const fly = (pts: Pt[], ms: number, ease: string) => { const cv = new Phaser.Curves.Spline(pts.map(p => new Phaser.Math.Vector2(p.x, p.y))); at.t = 0; return tween(scene, { targets: at, t: 1, duration: ms, ease, onUpdate: () => { const p = cv.getPoint(at.t); sp.setPosition(p.x, p.y); sp.angle -= 26; } }); };
    dodge(c, 190);
    await fly([from, { x: (from.x + m.x) / 2, y: from.y - 34 }, m], 330, 'Sine.easeIn');
    hit(c, 0xffb04a, 1.1);
    if (!c.missed) slash(c, t, 0xffb04a, -0.6, 54);
    await fly([m, { x: m.x + c.dir * 46, y: m.y + 24 }, { x: (from.x + m.x) / 2, y: m.y + 34 }, from], 480, 'Sine.easeInOut');
    sp.destroy();
    await swing;
    gleam(c, GOLD, 160, 0.5);
    audio.sfx('cursormove', { volume: 0.4 });
    s.play(c.idle);
    await sleep(scene, 80);
  },
};

/** Tail Sting (Mosqui): twee prikken, en de tweede blijft steken. */
async function tailSting(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), up = { x: t.x - c.dir * 44, y: t.y - 34 };
  audio.sfx('creamfly', { volume: 0.5, rate: 1.6 });
  await along(c, [here(c), { x: (s.x + up.x) / 2, y: up.y - 26 }, up], 340);
  for (let i = 0; i < 2; i++) {
    scene.tweens.add({ targets: s, angle: c.dir * 30, duration: 80 });
    if (i) dodge(c);
    await tween(scene, { targets: s, x: t.x - c.dir * 16, y: t.y + 6, duration: 90, ease: 'Quad.easeIn' });
    if (i) hit(c, POISON, 1.1); else { audio.sfx('cursormove', { volume: 0.4 }); if (!c.missed) c.burst(t.x, t.y, POISON, 4); }
    if (i && !c.missed) { bubbles(c, t, POISON); await tween(scene, { targets: s, x: s.x + 2, duration: 30, yoyo: true, repeat: 3 }); }
    await tween(scene, { targets: s, x: up.x, y: up.y, angle: 0, duration: 120, ease: 'Quad.easeOut' });
  }
  await home(c);
}
/** Gifbelletjes die opstijgen. */
function bubbles(c: BadnikCtx, p: Pt, color: number, n = 8) {
  for (let i = 0; i < n; i++) {
    const b = c.scene.add.circle(p.x + rnd(-14, 14), p.y + rnd(-6, 12), rnd(2, 5), color, 0.85).setStrokeStyle(1, 0xffffff, 0.8).setDepth(18);
    c.scene.tweens.add({ targets: b, y: b.y - rnd(22, 46), x: b.x + rnd(-8, 8), scale: 0.3, alpha: 0, delay: i * 25, duration: rnd(320, 520), onComplete: () => b.destroy() });
  }
}

// ---------------------------------------------------------------- schieten
/** Sting Shot (Buzz Cannon): angel vooruit en drie gifkogels. */
async function stingShot(c: BadnikCtx) {
  const { scene, s } = c;
  await tween(scene, { targets: s, y: c.home.y - 16, x: c.home.x + c.dir * 14, duration: 220, ease: 'Quad.easeOut' });
  const anim = playDone(scene, s, c.attack, 600), t = aim(c);
  await sleep(scene, 150);
  dodge(c, 120);
  await Promise.all([0, 1, 2].map(async i => {
    await sleep(scene, i * 110);
    const p = on(c, 0.6, 0.3);
    muzzle(c, p, POISON, 4);
    audio.sfx('laser', { volume: 0.3, rate: 1.7 });
    await shot(c, 'bfx_buzzshot', p, { ms: 230, scale: 2.4, glow: POISON, to: { x: t.x, y: t.y + (i - 1) * 8 } });
    if (i === 0) hit(c, POISON); else if (!c.missed) c.burst(t.x, t.y + (i - 1) * 8, POISON, 5);
  }));
  if (!c.missed) bubbles(c, t, POISON);
  await anim;
  s.play(c.idle);
  await tween(scene, { targets: s, x: c.home.x, y: c.home.y, duration: 180 });
}

/** Snowball (Snow Bot): hij maakt er eerst een, en die spat uit elkaar. */
async function snowball(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c);
  const anim = playDone(scene, s, c.attack, 1300);
  await sleep(scene, 790);
  audio.sfx('whoosh', { volume: 0.6 });
  dodge(c, 180);
  await shot(c, 'bfx_snowball', on(c, 0, 1), { ms: 340, arc: 46, scale: 2.4, glow: SNOW });
  hit(c, SNOW, 1.1);
  K.play(scene, t.x, t.y, 'bfx_splash', { scale: 2.6, depth: 19 });
  snow(c, t.x, t.y, 12, 40);
  audio.sfx('freeze', { volume: 0.35, rate: 1.3 });
  await anim;
  s.play(c.idle);
}

/** Trumpet Blast (Toy Trooper): een schelle stoot, met noten. */
async function trumpetBlast(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c);
  const anim = playDone(scene, s, c.attack, 900);
  await tween(scene, { targets: s, angle: -c.dir * 10, duration: 220, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: s, angle: c.dir * 8, duration: 80, yoyo: true, hold: 260 });
  const p = on(c, 0.95, 0.9);
  dodge(c, 200);
  (['note1', 'note3', 'note4'] as const).forEach((n, i) => scene.time.delayedCall(i * 110, () => {
    audio.sfx(n, { volume: 0.6, rate: 0.9 });
    muzzle(c, p, GOLD, 2);
    soundRing(c, p, t, i % 2 ? 0xffffff : GOLD, 380);
    note(c, p, { x: t.x + rnd(-20, 20), y: t.y - rnd(0, 34) }, i);
  }));
  await sleep(scene, 330);
  hit(c, GOLD);
  if (!c.missed) scene.cameras.main.shake(220, 0.003);
  await sleep(scene, 280);
  await anim;
  s.setAngle(0).play(c.idle);
}
/** Een muzieknoot die mee wappert. */
function note(c: BadnikCtx, from: Pt, to: Pt, i = 0) {
  const g = c.scene.add.graphics({ x: from.x, y: from.y }).setDepth(18);
  for (const [o, col] of [[1, 0x1a1030], [0, i % 2 ? 0xffffff : GOLD]] as const) g.fillStyle(col, 1).fillRect(3 - o, -12 - o, 2 + o * 2, 12 + o * 2).fillEllipse(1, 1, 8 + o * 2, 6 + o * 2).fillRect(3 - o, -12 - o, 7 + o * 2, 3 + o * 2);
  c.scene.tweens.add({ targets: g, x: to.x, y: to.y, angle: rnd(-40, 40), duration: 460, ease: 'Sine.easeOut' });
  c.scene.tweens.add({ targets: g, alpha: 0, delay: 360, duration: 200, onComplete: () => g.destroy() });
}

/** Bomb Toss (Kiki): de bom stuitert één keer voor je voeten. `big` = de bom waarvan de lont op was. */
async function bombToss(c: BadnikCtx, big = false) {
  const { scene, s } = c, t = c.center(c.target), k = big ? 2 : 1;
  const anim = playDone(scene, s, c.attack, 600);
  await sleep(scene, 170);
  audio.sfx('whoosh', { volume: 0.5 });
  const from = on(c, 0.4, 0.8), bomb = scene.add.sprite(from.x, from.y, 'badniks', 'bomb_idle_0').setScale(c.base * (big ? 1.9 : 1.2)).setDepth(16), at = { t: 0 };
  const fuse = scene.time.addEvent({ delay: 30, loop: true, callback: () => flame(scene, bomb.x + 3, bomb.y - 7 * k, 0.7) });
  const toss = (a: Pt, b: Pt, high: number, ms: number) => { at.t = 0; return tween(scene, { targets: at, t: 1, duration: ms, onUpdate: () => { bomb.setPosition(a.x + (b.x - a.x) * at.t, a.y + (b.y - a.y) * at.t - Math.sin(at.t * Math.PI) * high); bomb.angle -= 14; } }); };
  const bounce = { x: t.x - c.dir * 34, y: c.floor - 6 * k }, end = c.missed ? { x: t.x + c.dir * 52, y: c.floor - 6 } : { x: t.x - c.dir * 6, y: t.y + 8 };
  await toss(from, bounce, 46, 380);
  audio.sfx('cursormove', { volume: 0.5 });
  dodge(c, 60);
  await toss(bounce, end, 24, 190);
  fuse.remove();
  bomb.destroy();
  hit(c, FIRE, 1.2);
  boom(c, end.x, end.y, 2.4 * k, 0.006 * k);
  if (big) { shockwave(scene, end.x, end.y, FIRE, 90, 380); audio.sfx('bigexplosion', { volume: 0.7 }); for (let i = 0; i < 4; i++) scene.time.delayedCall(60 + i * 60, () => K.play(scene, end.x + rnd(-34, 34), end.y + rnd(-34, 14), 'bfx_boom', { scale: 2, depth: 19 })); }
  await sleep(scene, big ? 380 : 180);
  await anim;
  s.play(c.idle);
}

/** Prism Beam (Mirror): klapt open, vangt het licht en stuurt een regenboogstraal. */
async function prismBeam(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c);
  s.play({ key: c.attack, repeat: -1 });
  const p = on(c, 0.5, 0.5);
  audio.sfx('beamcharge', { volume: 0.4 });
  gather(c, p, 0xffffff, 340, 36);
  const orb = K.loop(scene, p.x, p.y, 'bfx_orb', { scale: 0.5, depth: 17 });
  await tween(scene, { targets: orb, scale: 2.6, duration: 360, ease: 'Quad.easeIn' });
  const g = scene.add.graphics().setDepth(16), beam = { w: 0.2 }, colors = [0xff5a6a, 0xffb040, 0xfff27a, 0x6af08a, 0x5ab8ff, 0xb06aff];
  const far = { x: t.x + (t.x - p.x) * 0.9, y: t.y + (t.y - p.y) * 0.9 }, end = c.missed ? far : t;
  audio.sfx('laser', { volume: 0.5 });
  dodge(c, 0, 48);
  const draw = () => {
    g.clear();
    const a = Math.atan2(end.y - p.y, end.x - p.x) + Math.PI / 2;
    colors.forEach((col, i) => { const o = (i - 2.5) * 3.4 * beam.w; g.lineStyle(4 * beam.w, col, 0.95).lineBetween(p.x, p.y, end.x + Math.cos(a) * o * 2, end.y + Math.sin(a) * o * 2); });
    g.lineStyle(5 * beam.w, 0xffffff, 1).lineBetween(p.x, p.y, end.x, end.y);
  };
  await tween(scene, { targets: beam, w: 1, duration: 80, onUpdate: draw });
  hit(c, 0xffffff, 1.2);
  if (!c.missed) colors.forEach((col, i) => scene.time.delayedCall(i * 30, () => c.burst(t.x, t.y, col, 4)));
  await tween(scene, { targets: beam, w: 1.25, duration: 50, yoyo: true, repeat: 1, onUpdate: draw });
  await tween(scene, { targets: beam, w: 0, duration: 150, onUpdate: draw });
  g.destroy();
  orb.destroy();
  s.play(c.idle);
}

/** Laser Shot: Raven Jet scheert langs en vuurt, Clam Cannon laadt één dikke straal. */
async function laserShot(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c);
  if (c.id === 'purplejet') {
    s.play(c.attack);
    const run = along(c, [here(c), { x: s.x - c.dir * 16, y: s.y - 22 }, { x: s.x + c.dir * 64, y: s.y - 4 }, { x: s.x + c.dir * 88, y: s.y - 46 }], 620, { ease: 'Linear', tilt: 1.6 });
    await sleep(scene, 250);
    dodge(c, 60);
    await Promise.all([0, 1, 2].map(async i => {
      await sleep(scene, i * 80);
      const p = on(c, 0.8, 0.35);
      muzzle(c, p, PINK, 0);
      audio.sfx('laser', { volume: 0.35, rate: 1.4 });
      await shot(c, 'bfx_laser', p, { ms: 190, scale: 2, turn: Math.PI / 2, to: { x: t.x + (i - 1) * 10, y: t.y + (i - 1) * 6 } });
      if (i === 0) hit(c, PINK); else if (!c.missed) c.burst(t.x, t.y, PINK, 5);
    }));
    await run;
    s.setAngle(0).play(c.idle);
    return home(c, 'fly', 380);
  }
  s.play(c.attack);
  await sleep(scene, 260);
  const p = on(c, 0.8, 0.7);
  audio.sfx('beamcharge', { volume: 0.35, rate: 1.3 });
  gather(c, p, PINK, 300);
  await shake(c, 280, 1);
  muzzle(c, p, PINK, 10);
  audio.sfx('laser', { volume: 0.55 });
  dodge(c, 20);
  await shot(c, 'bfx_laser', p, { ms: 190, scale: 3.4, turn: Math.PI / 2, glow: PINK });
  hit(c, PINK, 1.3);
  puff(scene, p.x, p.y - 4, 0.8, 16);
  await sleep(scene, 220);
  s.play(c.idle);
}

/** Fire Shot: Tentou laat vuurballen vallen, Fire Wisp splitst zich, Hanabii schiet vuurwerk af. */
const FIRES: Record<string, Act> = {
  tentou: async c => {
    const { scene, s } = c, t = aim(c);
    await along(c, [here(c), { x: s.x + c.dir * 40, y: s.y - 40 }, { x: s.x + c.dir * 84, y: s.y - 34 }], 300);
    s.play({ key: c.attack, repeat: -1 });
    dodge(c, 130);
    await Promise.all([0, 1].map(async i => {
      await sleep(scene, i * 170);
      audio.sfx('rocketup', { volume: 0.3, rate: 1.5 });
      await shot(c, 'bfx_flame', on(c, 0.2, 0.2), { ms: 290, scale: 1.5, turn: -Math.PI / 2, ease: 'Quad.easeIn', to: { x: t.x + i * 10 - 4, y: t.y + i * 6 } });
      if (i === 0) hit(c, FIRE, 1.1);
      if (!c.missed || i) { K.play(scene, t.x + i * 14 - 7, t.y + i * 6, 'bfx_flameout', { scale: 2, depth: 19 }); audio.sfx('explosion2', { volume: 0.3 }); }
    }));
    s.play(c.idle);
    await home(c);
  },
  fireball: async c => {
    const { scene, s } = c, t = aim(c), m = on(c, 0, 0.45);
    const burn = scene.time.addEvent({ delay: 24, loop: true, callback: () => flame(scene, s.x + rnd(-14, 14), s.y - rnd(0, 20), 1.1) });
    audio.sfx('beamcharge', { volume: 0.3, rate: 0.9 });
    await tween(scene, { targets: s, scale: c.base * 1.4, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: s, scale: c.base * 0.8, duration: 90 });
    audio.sfx('rocketup', { volume: 0.4 });
    dodge(c, 170);
    await Promise.all([-1, 0, 1].map(async i => {
      await shot(c, 'bfx_lava', m, { ms: 320 + Math.abs(i) * 60, arc: i === 0 ? 10 : i * 52, scale: 1.8, glow: FIRE, ease: 'Sine.easeIn' });
      if (i === 0) hit(c, FIRE, 1.1);
      if (!c.missed) K.play(scene, t.x + i * 10, t.y + i * 6, 'bfx_flameout', { scale: 1.8, depth: 19 });
    }));
    audio.sfx('explosion2', { volume: 0.4 });
    burn.remove();
    await tween(scene, { targets: s, scale: c.base, duration: 180, ease: 'Back.easeOut' });
  },
  hanabii: c => firework(c),
};
/** Vuurwerk van Hanabii (de vijf plaatjes uit Sonic Advance 1). `big` = als zijn lont op is: drie pijlen. */
async function firework(c: BadnikCtx, big = false) {
  const { scene, s } = c, t = c.center(c.target);
  s.play(c.attack);
  await sleep(scene, 180);
  const n = big ? 3 : 1;
  dodge(c, 420);
  await Promise.all(Array.from({ length: n }, async (_, i) => {
    await sleep(scene, i * 150);
    const p = on(c, 0.7, 0.75), to = { x: t.x + (i ? (i === 1 ? -34 : 30) : 0) + (c.missed ? c.dir * 60 : 0), y: t.y - (i ? 30 : 4) };
    muzzle(c, p, FIRE, 6);
    audio.sfx('rocketup', { volume: 0.45, rate: 1.2 });
    await shot(c, 'bfx_spark', p, { ms: 430, arc: 62, scale: 2, glow: i % 2 ? 0x2af0c0 : GOLD, to });
    if (i === 0) hit(c, GOLD, 1.2);
    audio.sfx(big ? 'bigexplosion' : 'explosion2', { volume: 0.5 });
    K.play(scene, to.x, to.y, 'bfx_firework', { scale: big ? 2.2 : 1.7, depth: 19, rate: 0.9 });
    c.burst(to.x, to.y, i % 2 ? GOLD : 0x2af0c0, 12);
    if (big) scene.cameras.main.shake(140, 0.007);
  }));
  await sleep(scene, 260);
  s.play(c.idle);
}

/** Cannon Shot: Dome Turret schiet een granaat, Pine Tank lanceert zijn hele boom. */
const CANNONS: Record<string, Act> = {
  domecannon: async c => {
    const { scene, s } = c;
    s.play(c.attack);
    audio.sfx('timer', { volume: 0.4 });
    await sleep(scene, 300);
    const p = on(c, 0.9, 0.5), t = aim(c);
    muzzle(c, p, FIRE, 9);
    shockwave(scene, p.x, p.y, 0xffffff, 18, 200);
    puff(scene, p.x + c.dir * 8, p.y, 0.9, 16);
    audio.sfx('explosion', { volume: 0.4, rate: 1.3 });
    dodge(c, 50);
    await shot(c, 'bfx_shell', p, { ms: 220, scale: 2.6, glow: FIRE });
    hit(c, FIRE, 1.2);
    boom(c, t.x, t.y, 2);
    await sleep(scene, 260);
    s.play(c.idle);
  },
  // de boom is een raket (Sonic Advance 3: Twinkle Snow)
  treetank: async c => {
    const { scene, s } = c, t = c.center(c.target);
    s.play(c.attack);
    audio.sfx('beamcharge', { volume: 0.3 });
    await shake(c, 260);
    const k = c.base, tree = K.loop(scene, s.x - c.dir * 3 * k, s.y - 21 * k, 'bfx_tree', { scale: k, depth: s.depth + 1 });
    s.play({ key: 'bfx_treeless', repeat: -1 });
    audio.sfx('rocketup', { volume: 0.6 });
    c.dust(s.x, s.y, 6);
    const smoke = scene.time.addEvent({ delay: 40, loop: true, callback: () => puff(scene, tree.x + rnd(-4, 4), tree.y + (tree.flipY ? -18 : 18), 0.6, 3) });
    await tween(scene, { targets: tree, y: -40, duration: 380, ease: 'Quad.easeIn' });
    const x = c.missed ? t.x + c.dir * 50 : t.x;
    tree.setPosition(x, -40).setFlipY(true).setDepth(16);
    c.falling = true;
    warnShadow(c, x, 300);
    dodge(c, 150);
    await tween(scene, { targets: tree, y: t.y - 6, duration: 290, ease: 'Quad.easeIn' });
    smoke.remove();
    tree.destroy();
    c.falling = false;
    hit(c, 0x3ad87a, 1.3);
    boom(c, x, t.y + 6, 2.8, 0.008);
    c.burst(x, t.y, 0x3ad87a, 14);
    await sleep(scene, 240);
    // en hup, er groeit een nieuwe
    s.play(c.idle).setScale(c.base, c.base * 0.6);
    audio.sfx('spring', { volume: 0.3 });
    await tween(scene, { targets: s, scaleY: c.base, duration: 220, ease: 'Back.easeOut' });
  },
};

/** Shell Cannon (Shell Tank): zijn eigen schild vliegt als raket omhoog en valt op je hoofd. */
async function shellCannon(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target), k = c.base;
  s.play(c.attack);
  await shake(c, 240);
  s.anims.stop();
  s.setTexture('badnikfx', 'bfx_turtleopen_0');
  const dome = K.loop(scene, s.x, s.y - 24 * k, 'bfx_dome', { scale: k, depth: s.depth + 1 });
  audio.sfx('rocketup', { volume: 0.6 });
  c.dust(s.x, s.y, 5);
  const smoke = scene.time.addEvent({ delay: 40, loop: true, callback: () => puff(scene, dome.x + rnd(-4, 4), dome.y + 22, 0.6, 3) }), x = c.missed ? t.x + c.dir * 50 : t.x;
  await tween(scene, { targets: dome, y: -40, duration: 340, ease: 'Quad.easeIn' });
  smoke.remove();
  dome.play('bfx_domeoff').setPosition(x, -30).setDepth(16);
  c.falling = true;
  warnShadow(c, x, 260);
  dodge(c, 120);
  await tween(scene, { targets: dome, y: t.y - 10, duration: 240, ease: 'Quad.easeIn' });
  hit(c, 0x6aa8ff, 1.3);
  audio.sfx('rockethit', { volume: 0.6 });
  scene.cameras.main.shake(140, 0.007);
  c.falling = false;
  if (!c.missed) shockwave(scene, t.x, t.y, 0x6aa8ff, 46, 260);
  // terug op zijn rug
  const at = { t: 0 }, a = { x: dome.x, y: dome.y }, b = { x: s.x, y: s.y - 20 * k };
  await tween(scene, { targets: at, t: 1, duration: 420, ease: 'Sine.easeInOut', onUpdate: () => { dome.setPosition(a.x + (b.x - a.x) * at.t, a.y + (b.y - a.y) * at.t - Math.sin(at.t * Math.PI) * 70); dome.angle += 24; } });
  dome.destroy();
  audio.sfx('shield', { volume: 0.35 });
  s.play(c.idle);
  scene.tweens.add({ targets: s, scaleY: k * 0.85, duration: 60, yoyo: true });
  await sleep(scene, 130);
}

/** Tank Slam (Shell Tank): met zijn raketten omhoog, en dan het volle gewicht. */
async function tankSlam(c: BadnikCtx) {
  const { scene, s } = c, t = c.center(c.target);
  if (scene.anims.exists(c.attack)) s.play(c.attack);
  audio.sfx('rocketup', { volume: 0.6 });
  const stop = exhaust(c, 26, 'flame', -0.05);
  await along(c, [here(c), { x: s.x + c.dir * 40, y: 70 }, { x: t.x, y: 44 }], 460, { ease: 'Sine.easeOut' });
  stop();
  warnShadow(c, t.x, 240, 70);
  await shake(c, 130);
  dodge(c, 20, 12);
  if (c.missed) scene.tweens.add({ targets: c.target, x: c.target.x + c.dir * 46, duration: 150, yoyo: true, hold: 220 });
  await tween(scene, { targets: s, y: c.floor, duration: 150, ease: 'Quad.easeIn' });
  hit(c, 0x6aa8ff, 1.6);
  audio.sfx('bigexplosion', { volume: 0.5 });
  scene.cameras.main.shake(240, 0.011);
  shockwave(scene, t.x, c.floor, 0xffffff, 100, 380);
  c.dust(t.x, c.floor, 12);
  await tween(scene, { targets: s, scaleY: c.base * 0.75, scaleX: c.base * 1.15, duration: 70, yoyo: true });
  await along(c, [here(c), { x: (s.x + c.home.x) / 2, y: 70 }, c.home], 440);
  c.dust(s.x, s.y, 5);
}

/** Zap: Lava Jelly bliksemt van een afstand, Kuraa zet eerst zijn hele veld onder stroom. */
async function zapShot(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c), kuraa = c.id === 'kuraa';
  s.play({ key: c.attack, repeat: -1 });
  audio.sfx('beamcharge', { volume: 0.35, rate: 1.4 });
  const near = { x: t.x - c.dir * (kuraa ? 86 : 150), y: kuraa ? t.y + 6 : c.home.y + 4 };
  await along(c, [here(c), { x: (s.x + near.x) / 2, y: Math.min(s.y, near.y) - 18 }, near], 320);
  const m = on(c, 0.1, kuraa ? 0.5 : 0.25);
  gather(c, m, ZAP, 200, 26);
  await sleep(scene, 190);
  const g = scene.add.graphics().setDepth(17);
  dodge(c, 0, 48);
  audio.sfx('laser', { volume: 0.4, rate: 0.7 });
  for (let i = 0; i < 5; i++) {
    g.clear();
    bolt(g, m, { x: t.x + rnd(-6, 6), y: t.y + rnd(-10, 10) }, 8, 3, i % 2 ? 0xfff27a : ZAP);
    if (kuraa) for (let k = 0; k < 2; k++) { const a = rndF(0, Math.PI * 2); bolt(g, m, { x: m.x + Math.cos(a) * 40, y: m.y + Math.sin(a) * 40 }, 5, 2, ZAP); }
    if (i === 1) hit(c, ZAP, 1.1);
    if (i > 1 && !c.missed) c.burst(t.x, t.y, i % 2 ? 0xfff27a : ZAP, 3);
    await sleep(scene, 55);
  }
  g.destroy();
  s.play(c.idle);
  await home(c);
}

/** Bell Toll (Bell Bot): hij zwaait, en elke slag is een gouden golf. */
async function bellToll(c: BadnikCtx) {
  const { scene, s } = c, t = aim(c);
  s.play(c.attack);
  await sleep(scene, 200);
  dodge(c, 200);
  for (let i = 0; i < 2; i++) {
    const p = on(c, 0, 0.4);
    audio.sfx('note1', { volume: 0.7, rate: i ? 0.75 : 0.6 });
    shockwave(scene, p.x, p.y, GOLD, 34, 260);
    scene.cameras.main.shake(90, 0.002);
    for (let k = 0; k < 2; k++) scene.time.delayedCall(k * 70, () => soundRing(c, p, t, k ? 0xffffff : GOLD, 360));
    if (i === 1) scene.time.delayedCall(30, () => hit(c, GOLD, 1.1));
    await sleep(scene, 290);
  }
  await sleep(scene, 160);
  s.play(c.idle);
}

// ---------------------------------------------------------------- opladen (status)
/** Harden: een stalen glans en een klank; zijn pantser zit dicht. */
async function harden(c: BadnikCtx) {
  const { scene, s } = c, m = c.center(s);
  if (scene.anims.exists(c.attack)) s.play(c.attack);
  await tween(scene, { targets: s, scaleX: c.base * 1.08, scaleY: c.base * 0.8, duration: 130, ease: 'Quad.easeOut' });
  audio.sfx('shield', { volume: 0.5, rate: 0.9 });
  await tween(scene, { targets: s, scaleX: c.base, scaleY: c.base, duration: 110, ease: 'Back.easeOut' });
  c.strike();
  for (let i = 0; i < 2; i++) { gleam(c, i ? STEEL : 0xffffff, 300); await sleep(scene, 130); }
  // zeshoekige platen klappen om hem heen dicht
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, r = s.displayHeight * 0.55 + 6, p = scene.add.polygon(m.x + Math.cos(a) * r * 1.7, m.y + Math.sin(a) * r * 1.7, [5, 0, 15, 0, 20, 9, 15, 18, 5, 18, 0, 9], STEEL, 0.55).setStrokeStyle(2, 0xffffff, 0.95).setDepth(s.depth + 2).setAlpha(0);
    scene.tweens.add({ targets: p, x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, alpha: 1, duration: 170, ease: 'Back.easeOut', onComplete: () => scene.tweens.add({ targets: p, alpha: 0, scale: 0.7, delay: 120, duration: 200, onComplete: () => p.destroy() }) });
  }
  await sleep(scene, 480);
  s.play(c.idle);
}

/** Rev Up: de motor loopt warm. Steeds sneller trillen, rook eruit en strepen omhoog. */
async function revUp(c: BadnikCtx) {
  const { scene, s } = c;
  if (scene.anims.exists(c.attack)) s.play({ key: c.attack, repeat: -1 });
  const smoke = exhaust(c, 90, c.id === 'fireball' ? 'flame' : 'puff');
  for (let i = 0; i < 3; i++) {
    audio.sfx('spindash', { volume: 0.35 + i * 0.1, rate: 1 + i * 0.25 });
    s.anims.timeScale = 1 + i;
    gleam(c, i === 2 ? 0xffd23a : FIRE, 170, 0.4 + i * 0.2);
    await shake(c, 150, 2 + i);
  }
  c.strike();
  smoke();
  const m = c.center(s);
  shockwave(scene, m.x, m.y, FIRE, 42, 260);
  for (let i = 0; i < 10; i++) {
    const l = scene.add.rectangle(s.x + rnd(-24, 24), s.y - rnd(0, 16), 2, rnd(8, 18), i % 2 ? FIRE : 0xffd23a, 0.95).setDepth(s.depth + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: l, y: l.y - rnd(34, 62), alpha: 0, duration: rnd(260, 420), delay: i * 14, onComplete: () => l.destroy() });
  }
  await tween(scene, { targets: s, y: s.y - 9, duration: 100, yoyo: true, ease: 'Quad.easeOut' });
  s.anims.timeScale = 1;
  s.play(c.idle);
  await sleep(scene, 160);
}

// ---------------------------------------------------------------- wie doet wat
const pick = (by: Record<string, Act>, other: Act): Act => c => (by[c.id] ?? other)(c);
/** move -> aanval; een move van meer badniks kijkt zelf wie het is. */
export const BADNIK_MOVES: Record<string, Act> = {
  bodyCheck: pick(BODY, c => charge(c)),
  drillRam: pick(DRILL, c => charge(c, { rev: 260, through: true })),
  sharkRam, bellySlide, spikeThrust, rollOut, diveBomb, bunnyHop, ringSnatch, tongueLash, tailSting,
  spikeBurst: pick(SPIKES, SPIKES.senbon),
  clawPinch: pick(CLAWS, CLAWS.gamigami),
  stingShot, snowball, trumpetBlast, prismBeam, laserShot, shellCannon, tankSlam, zapShot, bellToll, harden, revUp,
  bombToss: c => bombToss(c),
  bombBlast: c => (c.id === 'hanabii' ? firework(c, true) : bombToss(c, true)),
  fireShot: pick(FIRES, FIRES.tentou),
  cannonShot: pick(CANNONS, CANNONS.domecannon),
};

/** Speelt de aanval en zet de badnik daarna altijd weer netjes neer. Geeft false terug als deze move er geen eigen heeft. */
export async function badnikAttack(c: BadnikCtx, move: string): Promise<boolean> {
  const act = BADNIK_MOVES[move];
  if (!act) return false;
  const { s } = c, alpha = s.alpha;
  const behind = () => !!c.falling || (s.visible && s.alpha > 0.1 && s.x - s.displayWidth * 0.4 < 186 && s.y - s.displayHeight * 0.9 < 84 && s.y > 22);
  const watch = c.scene.time.addEvent({ delay: 30, loop: true, callback: () => c.veil(behind()) });
  await act(c);
  await c.landing;
  watch.remove();
  c.veil(false);
  s.anims.timeScale = 1;
  s.setVisible(true).setAlpha(alpha).setAngle(0).setScale(c.base).setPosition(c.home.x, c.home.y);
  return true;
}
