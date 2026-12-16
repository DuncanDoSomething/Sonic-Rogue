// ---------------------------------------------------------------------------
// De Persona-achtige cut-in van de ultimates, en effecten die veel moves delen (schokgolf, vlam, hartjes, bliksem).
// De animaties zelf staan per character in hun eigen bestand.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import type { Fighter } from '../data/fighters';
import { markField } from './battleCamera';

const W = 480;
const H = 270;
const FONT = '"Press Start 2P", monospace';
const ADD = Phaser.BlendModes.ADD;

type Sprite = Phaser.GameObjects.Sprite;

/** Wat een ultimate van de BattleScene nodig heeft. */
export interface UltCtx {
  scene: Phaser.Scene;
  /** sprite van wie de ultimate doet */
  s: Sprite;
  p: Fighter;
  target: Sprite;
  home: { x: number; y: number };
  /** 1 = valt naar rechts aan */
  dir: number;
  /** doet de schade (één keer) */
  strike: () => void;
  /** zet het doelwit terug op zijn plek (zweven weer aan) */
  restoreTarget: () => void;
  center: (s: Sprite) => { x: number; y: number };
  ghost: (s: Sprite, tint?: number) => void;
  burst: (x: number, y: number, color?: number, n?: number) => void;
  /** hoofdjes van het team in de HUD */
  teamIcons?: Phaser.GameObjects.Image[];
}

// ---------------------------------------------------------------- kleine helpers
const tween = (scene: Phaser.Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig) =>
  new Promise<void>(r => scene.tweens.add({ ...cfg, onComplete: () => r() }));
const sleep = (scene: Phaser.Scene, ms: number) => new Promise<void>(r => scene.time.delayedCall(ms, () => r()));
const rnd = Phaser.Math.Between;
const rndF = Phaser.Math.FloatBetween;

/** Effect-sprite dat één keer afspeelt en zichzelf opruimt. */
export function fxOnce(scene: Phaser.Scene, x: number, y: number, anim: string, scale = 1, depth = 16, flip = false) {
  // repeat 0: ook een loop-animatie (energiebal) speelt hier maar één keer
  const sp = scene.add.sprite(x, y, 'fx').setScale(scale).setDepth(depth).setFlipX(flip).play({ key: anim, repeat: 0 });
  sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  scene.time.delayedCall(3000, () => { if (sp.active) sp.destroy(); }); // vangnet
  return sp;
}

/** Zigzag-bliksem van a naar b. */
export function drawBolt(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, jitter = 10, width = 4, color = 0xfff27a) {
  const n = Math.max(4, Math.round(Phaser.Math.Distance.Between(x1, y1, x2, y2) / 14));
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const j = i === 0 || i === n ? 0 : rndF(-jitter, jitter);
    pts.push(new Phaser.Math.Vector2(x1 + (x2 - x1) * t + j, y1 + (y2 - y1) * t + rndF(-jitter, jitter) * 0.4));
  }
  g.lineStyle(width + 4, color, 0.35).strokePoints(pts);
  g.lineStyle(width, color, 1).strokePoints(pts);
  g.lineStyle(Math.max(1, width - 3), 0xffffff, 1).strokePoints(pts);
}

/** Hartjes die alle kanten op springen. */
export function hearts(scene: Phaser.Scene, x: number, y: number, n: number, color = 0xff6fb5) {
  for (let i = 0; i < n; i++) {
    const h = scene.add.image(x, y, 'heart').setTint(i % 3 ? color : 0xffffff).setDepth(17).setScale(rndF(1, 1.8));
    const a = rndF(0, Math.PI * 2), d = rndF(20, 60);
    scene.tweens.add({ targets: h, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, angle: rnd(-40, 40),
      duration: rnd(500, 900), ease: 'Quad.easeOut', onComplete: () => h.destroy() });
  }
}

/** Vlammetje dat opstijgt en uitdooft. */
export function flame(scene: Phaser.Scene, x: number, y: number, big = 1) {
  const c = scene.add.circle(x, y, rndF(2, 4.5) * big, Phaser.Utils.Array.GetRandom([0xffe14a, 0xff9a1a, 0xff5a1a, 0xe8243a]), 0.9)
    .setDepth(15).setBlendMode(ADD);
  scene.tweens.add({ targets: c, y: y - rnd(18, 40), x: x + rnd(-6, 6), scale: 0.2, alpha: 0, duration: rnd(320, 520), onComplete: () => c.destroy() });
}

/** Schokgolf: uitdijende ring. */
export function shockwave(scene: Phaser.Scene, x: number, y: number, color = 0xffffff, size = 90, ms = 450) {
  const ring = scene.add.circle(x, y, 8).setStrokeStyle(4, color, 1).setDepth(17).setFillStyle(0, 0);
  scene.tweens.add({ targets: ring, scale: size / 8, alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
}

/** Grote tekst die even opploft (bijv. "CRITICAL!"). */
export async function bigText(scene: Phaser.Scene, x: number, y: number, text: string, color: string) {
  const t = scene.add.text(x, y, text, { fontFamily: FONT, fontSize: '16px', color, stroke: '#000000', strokeThickness: 5 })
    .setOrigin(0.5).setDepth(40).setScale(0).setAngle(-8);
  markField(t);
  await tween(scene, { targets: t, scale: 1.2, duration: 160, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - 16, alpha: 0, duration: 700, delay: 350, onComplete: () => t.destroy() });
}

// ---------------------------------------------------------------- cut-in (Persona 5-stijl)
const CUTIN: Record<string, { color: number; focus: [number, number]; voice: string }> = {
  sonic:    { color: 0x1e5bff, focus: [0.5, 0.47], voice: 'sonicult' },
  tails:    { color: 0xff9a1a, focus: [0.64, 0.36], voice: 'tailsult' },
  knuckles: { color: 0xe8243a, focus: [0.55, 0.3], voice: 'knucklesult' },
  amy:      { color: 0xff5fa8, focus: [0.6, 0.42], voice: 'amyult' },
  cream:    { color: 0xf29a3a, focus: [0.56, 0.42], voice: 'creamult' },
  // Shadow: Super Shadow-artwork, "I'll show you my ultimate power!"
  shadow:   { color: 0xd81c2c, focus: [0.5, 0.45], voice: 'shadowult' },
  // (voor Super Shadow als vorm: hier nog gewone Shadow, de transformatie komt erna)
  shadowbase: { color: 0xd81c2c, focus: [0.53, 0.4], voice: 'shadowult' },
};

/**
 * Het scherm scheurt open in een schuine band met gerafelde randen; daarin schuift de artwork van het
 * character voorbij, met de naam van de ultimate eronder. Daarna een witte flits en terug naar het gevecht.
 */
export async function cutIn(scene: Phaser.Scene, id: string, title: string) {
  // de cut-in speelt altijd op normale snelheid, ook op Battle Speed 2x/3x
  const speed = { tweens: scene.tweens.timeScale, time: scene.time.timeScale };
  scene.tweens.timeScale = 1;
  scene.time.timeScale = 1;
  try { await playCutIn(scene, id, title); } finally {
    scene.tweens.timeScale = speed.tweens;
    scene.time.timeScale = speed.time;
  }
}

async function playCutIn(scene: Phaser.Scene, id: string, title: string) {
  const cfg = CUTIN[id] ?? CUTIN.sonic;
  const D = 60;
  const cx = W / 2, cy = H / 2 - 10;
  const ang = Phaser.Math.DegToRad(-10);
  const HALF = 48;            // halve hoogte van de band
  const SPAN = 330;           // halve lengte
  const N = 30;
  const jitTop = Array.from({ length: N + 1 }, () => rndF(-1, 1));
  const jitBot = Array.from({ length: N + 1 }, () => rndF(-1, 1));
  const made: Phaser.GameObjects.GameObject[] = [];
  const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { made.push(o); return o; };

  const dim = keep(scene.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(D));

  // snelheidslijnen achter de band
  const lines = keep(scene.add.container(cx, cy).setDepth(D + 1).setRotation(ang));
  for (let i = 0; i < 16; i++) {
    const r = scene.add.rectangle(rnd(-SPAN, SPAN), rnd(-130, 130), rnd(40, 140), rnd(1, 3), 0xffffff, rndF(0.25, 0.7));
    lines.add(r);
    scene.tweens.add({ targets: r, x: r.x - 700, duration: rnd(260, 420), repeat: -1, onRepeat: () => { r.x = SPAN + rnd(0, 120); } });
  }
  lines.setAlpha(0);

  // band-lagen: wit (rand), zwart, kleur-accent
  const gWhite = keep(scene.add.graphics({ x: cx, y: cy }).setDepth(D + 2).setRotation(ang));
  const gBlack = keep(scene.add.graphics({ x: cx, y: cy }).setDepth(D + 3).setRotation(ang));
  const mask = scene.make.graphics({ x: cx, y: cy }, false).setRotation(ang);

  const shape = (g: Phaser.GameObjects.Graphics, h: number, rough: number, color: number, alpha = 1) => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= N; i++) pts.push({ x: -SPAN + (2 * SPAN * i) / N, y: -h + jitTop[i] * rough });
    for (let i = N; i >= 0; i--) pts.push({ x: -SPAN + (2 * SPAN * i) / N, y: h + jitBot[i] * rough });
    g.fillStyle(color, alpha).fillPoints(pts, true);
  };
  const draw = (t: number) => {
    const h = HALF * t;
    gWhite.clear(); gBlack.clear(); mask.clear();
    if (h <= 0.5) return;
    shape(gWhite, h + 7, 6, 0xffffff);
    shape(gBlack, h, 3, 0x0b0b12);
    // kleur-accent rechts in de band (zoals het rood in Persona 5)
    gBlack.fillStyle(cfg.color, 1).fillPoints([
      { x: 70, y: -h }, { x: SPAN, y: -h }, { x: SPAN, y: h }, { x: 130, y: h },
    ], true);
    gBlack.fillStyle(0xffffff, 0.9).fillPoints([
      { x: 58, y: -h }, { x: 66, y: -h }, { x: 126, y: h }, { x: 118, y: h },
    ], true);
    shape(mask, h - 2, 3, 0xffffff);
  };

  // artwork, gemaskeerd door de band
  const art = keep(scene.add.image(cx + 60, cy + 4, `cutin_${id}`).setDepth(D + 4)
    .setOrigin(cfg.focus[0], cfg.focus[1]).setScale(2.4));
  art.setMask(mask.createGeometryMask());

  // naam van de ultimate onder de band, met een schaduw in de kleur van het character
  const name = keep(scene.add.text(W + 10, cy + HALF + 22, title.toUpperCase(), {
    fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 6,
  }).setOrigin(1, 0.5).setDepth(D + 6).setRotation(ang));
  const nameShadow = keep(scene.add.text(name.x + 3, name.y + 3, title.toUpperCase(), {
    fontFamily: FONT, fontSize: '16px', color: Phaser.Display.Color.IntegerToColor(cfg.color).rgba,
  }).setOrigin(1, 0.5).setDepth(D + 5).setRotation(ang));

  // --- open scheuren
  audio.sfx('spindash', { volume: 0.9 });
  scene.tweens.add({ targets: dim, fillAlpha: 0.6, duration: 160 });
  scene.tweens.add({ targets: lines, alpha: 1, duration: 200 });
  const prog = { t: 0 };
  await tween(scene, { targets: prog, t: 1, duration: 200, ease: 'Back.easeOut', onUpdate: () => draw(prog.t) });
  audio.voice(cfg.voice as Parameters<typeof audio.voice>[0]);
  scene.cameras.main.shake(140, 0.006);
  scene.tweens.add({ targets: [name, nameShadow], x: (o: Phaser.GameObjects.Text) => (o === name ? W - 24 : W - 21), duration: 260, ease: 'Cubic.easeOut' });
  // artwork schuift langzaam door de band
  scene.tweens.add({ targets: art, x: cx - 10, duration: 1100, ease: 'Sine.easeOut' });
  await sleep(scene, 1050);

  // --- dicht, witte flits
  audio.sfx('confirm2', { volume: 0.8 });
  await tween(scene, { targets: prog, t: 0, duration: 140, ease: 'Cubic.easeIn', onUpdate: () => draw(prog.t) });
  scene.cameras.main.flash(220, 255, 255, 255);
  made.forEach(o => o.destroy());
  mask.destroy();
}
