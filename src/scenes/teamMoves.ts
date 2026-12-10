import Phaser from 'phaser';
import { audio } from '../audio';
import { HERO_COLORS, KIT, bold, slab, text } from './uiKit';
import { fxOnce, shockwave } from './ultimates';
import { markField } from './battleCamera';

// ---------------------------------------------------------------------------
// Team-moves in duo battles: de cut-in (twee schuine kleurpanelen met de SA3-duo-art en een gouden naambord) en
// de combo's per duo. Tornado Toss (Sonic + Tails) is de eerste met een eigen combo; de rest doet nog de gewone
// aanval na de cut-in. Duo-art: tools/build_duo_art.py (key duo_<a>_<b>, a en b op alfabet).
// ---------------------------------------------------------------------------

const W = 480, H = 270;
const D = 60;

/** Wie er links staat in het duo-plaatje (dat linker kleurpaneel is van hem). */
const DUO_LEFT: Record<string, string> = {
  sonic_tails: 'sonic', knuckles_sonic: 'sonic', amy_sonic: 'sonic', cream_sonic: 'sonic',
  amy_cream: 'cream', knuckles_tails: 'tails', amy_tails: 'tails', cream_tails: 'tails',
  amy_knuckles: 'knuckles', cream_knuckles: 'knuckles',
};
export const duoKey = (a: string, b: string) => [a, b].sort().join('_');

const tween = (scene: Phaser.Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig) =>
  new Promise<void>(r => scene.tweens.add({ ...cfg, onComplete: () => r() }));
const sleep = (scene: Phaser.Scene, ms: number) => new Promise<void>(r => scene.time.delayedCall(ms, () => r()));

/**
 * Cut-in van een team-move: het veld wordt donker, de twee kleurpanelen schuiven van links en rechts in, de
 * duo-art springt ertussen omhoog en het naambord schuift eronder. Z / Enter / spatie slaat het wachten over.
 * Speelt altijd op normale snelheid (net als de ultimate cut-in).
 */
export async function teamCutIn(scene: Phaser.Scene, a: string, b: string, title: string) {
  const speed = { tweens: scene.tweens.timeScale, time: scene.time.timeScale };
  scene.tweens.timeScale = 1;
  scene.time.timeScale = 1;
  try { await playTeamCutIn(scene, a, b, title); } finally {
    scene.tweens.timeScale = speed.tweens;
    scene.time.timeScale = speed.time;
  }
}

async function playTeamCutIn(scene: Phaser.Scene, a: string, b: string, title: string) {
  const key = duoKey(a, b);
  const left = DUO_LEFT[key] ?? a;
  const right = left === a ? b : a;
  const made: Phaser.GameObjects.GameObject[] = [];
  const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { made.push(o); return o; };

  const dim = keep(scene.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(D));
  // twee panelen (elk in een container, zodat ze kunnen inschuiven)
  const panel = (id: string, x: number, w: number, from: number) => {
    const c = keep(scene.add.container(from, 0).setDepth(D + 1));
    const g = scene.add.graphics();
    const [top, bottom] = HERO_COLORS[id] ?? [KIT.blue, KIT.blueDark];
    bold(g, x, 46, w, 136, top, bottom, 40);
    // snelheidslijnen
    for (let i = 0; i < 6; i++) g.fillStyle(0xffffff, 0.18).fillRect(x + 40 + Phaser.Math.Between(0, w - 100), Phaser.Math.Between(56, 170), Phaser.Math.Between(30, 80), 1);
    c.add(g);
    return c;
  };
  const pr = panel(right, 230, 280, W);
  const pl = panel(left, -30, 290, -W);
  const seam = keep(scene.add.graphics().setDepth(D + 2).setAlpha(0));
  seam.fillStyle(0xffffff).fillPoints([{ x: 298, y: 46 }, { x: 304, y: 46 }, { x: 264, y: 182 }, { x: 258, y: 182 }], true);
  const art = keep(scene.add.image(250, 196, scene.textures.exists(`duo_${key}`) ? `duo_${key}` : `cutin_${left}`)
    .setOrigin(0.5, 1).setScale(1.2).setAlpha(0).setDepth(D + 3));
  const plate = keep(scene.add.container(0, 60).setDepth(D + 4));
  const sw = Math.max(240, title.length * 16 + 36);
  const sg = scene.add.graphics();
  slab(sg, W / 2 - sw / 2 - 7, 198, sw, 26, true, 14);
  plate.add([sg, text(scene, W / 2, 205, title, KIT.textNavy, 16).setOrigin(0.5, 0)]);

  // --- in
  audio.sfx('spindash', { volume: 0.9 });
  scene.tweens.add({ targets: dim, fillAlpha: 0.55, duration: 150 });
  scene.tweens.add({ targets: pl, x: 0, duration: 220, ease: 'Cubic.easeOut' });
  await tween(scene, { targets: pr, x: 0, duration: 220, ease: 'Cubic.easeOut' });
  seam.setAlpha(1);
  scene.cameras.main.shake(120, 0.005);
  audio.sfx('confirm2', { volume: 0.8 });
  scene.tweens.add({ targets: art, y: 186, scale: 1.55, alpha: 1, duration: 260, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: plate, y: 0, duration: 220, delay: 80, ease: 'Back.easeOut' });
  // panelen schuiven langzaam door terwijl hij in beeld staat
  scene.tweens.add({ targets: pl, x: 8, duration: 1100, ease: 'Sine.easeOut' });
  scene.tweens.add({ targets: pr, x: -8, duration: 1100, ease: 'Sine.easeOut' });
  await holdOrSkip(scene, 1000);

  // --- uit: panelen terug, witte flits
  scene.tweens.add({ targets: [art, plate, seam], alpha: 0, duration: 120 });
  scene.tweens.add({ targets: pl, x: -W, duration: 160, ease: 'Cubic.easeIn' });
  await tween(scene, { targets: pr, x: W, duration: 160, ease: 'Cubic.easeIn' });
  scene.cameras.main.flash(200, 255, 255, 255);
  made.forEach(o => o.destroy());
}

/** Wacht `ms`, of korter als de speler Z / Enter / spatie drukt. */
function holdOrSkip(scene: Phaser.Scene, ms: number) {
  return new Promise<void>(resolve => {
    let done = false;
    const finish = () => { if (done) return; done = true; scene.input.keyboard?.off('keydown', onKey); timer.remove(); resolve(); };
    const onKey = (e: KeyboardEvent) => { if (['z', 'Z', 'Enter', ' '].includes(e.key)) finish(); };
    scene.input.keyboard?.on('keydown', onKey);
    const timer = scene.time.delayedCall(ms, finish);
  });
}

// ---------------------------------------------------------------------------------------------- combo's

interface Body { spr: Phaser.GameObjects.Sprite; home: { x: number; y: number }; idle: string }

/**
 * Een combo hoort bij één team-move: hit(i) speelt de aanloop naar doelwit i en roept strike() op het moment van de
 * klap (die doet de schade, zoals bij een gewone aanval); finish() speelt het einde en zet iedereen terug.
 */
export interface TeamCombo {
  hit(i: number, target: Phaser.GameObjects.Sprite, strike: () => void): Promise<void>;
  finish(targets: Phaser.GameObjects.Sprite[]): Promise<void>;
}

/** Midden van een sprite (origin 0.5, 1). */
const mid = (s: Phaser.GameObjects.Sprite) => ({ x: s.x, y: s.y - s.displayHeight * 0.5 });

/** Na-beeld: een blauwe kopie van het huidige frame die snel vervaagt. */
function afterimage(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite) {
  const g = scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY)
    .setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setDepth(s.depth - 0.1).setTint(0x3040c0).setAlpha(0.55);
  scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
}

/** Beweging met een spoor van na-beelden. */
async function dash(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite, cfg: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>) {
  const trail = scene.time.addEvent({ delay: 30, loop: true, callback: () => afterimage(scene, s) });
  await tween(scene, { ...cfg, targets: s });
  trail.remove();
}

/** Camera van het gevecht (zie battleCamera.ts): kan een punt of sprite volgen en inzoomen. */
export interface ComboCam { look(p: { x: number; y: number }, zoom: number, ms?: number): void; reset(ms?: number): void }

/** Z / Enter / spatie tijdens een combo: alles 4x zo snel (de klappen en schade blijven gewoon). */
function fastForward(scene: Phaser.Scene) {
  const base = { tweens: scene.tweens.timeScale, time: scene.time.timeScale };
  const onKey = (e: KeyboardEvent) => {
    if (!['z', 'Z', 'Enter', ' '].includes(e.key)) return;
    scene.tweens.timeScale = base.tweens * 4;
    scene.time.timeScale = base.time * 4;
  };
  scene.input.keyboard?.on('keydown', onKey);
  return () => {
    scene.input.keyboard?.off('keydown', onKey);
    scene.tweens.timeScale = base.tweens;
    scene.time.timeScale = base.time;
  };
}

/** Anime-impactframe: het veld even zwart, de twee helden als witte silhouetten, met snelheidslijnen. */
async function impactFrame(scene: Phaser.Scene, bodies: Phaser.GameObjects.Sprite[], cx: number, cy: number) {
  const black = scene.add.rectangle(0, 0, W, H, 0x000000, 1).setOrigin(0).setDepth(24);
  const lines = scene.add.graphics().setDepth(25);
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2, r0 = Phaser.Math.Between(40, 70), r1 = r0 + Phaser.Math.Between(80, 220);
    lines.lineStyle(Phaser.Math.Between(1, 3), 0xffffff, 0.9).lineBetween(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  const depths = bodies.map(b => b.depth);
  bodies.forEach(b => b.setDepth(26).setTintFill(0xffffff));
  audio.sfx('crit', { volume: 0.8 });
  await sleep(scene, 170);
  bodies.forEach((b, i) => b.setDepth(depths[i]).clearTint());
  black.destroy(); lines.destroy();
  scene.cameras.main.flash(120, 255, 255, 255);
}

/** Teller "3 HITS!" bovenin, die bij elke klap even opploft. */
function hitCounter(scene: Phaser.Scene) {
  // op de veld-camera: de HUD is tijdens de combo weggefaded
  const t = markField(text(scene, W / 2, 34, '', KIT.textGold, 16, '#000000', 6).setOrigin(0.5).setDepth(28).setScrollFactor(0).setAlpha(0));
  let n = 0;
  return {
    add() {
      n++;
      t.setText(`${n} HIT${n > 1 ? 'S' : ''}!`).setAlpha(1).setScale(1.5);
      scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    },
    done() { scene.tweens.add({ targets: t, alpha: 0, duration: 120, onComplete: () => t.destroy() }); },
  };
}

/** Grote titel die in beeld slaat en weer wegvaagt. */
function titleSlam(scene: Phaser.Scene, title: string) {
  const sh = markField(text(scene, W / 2 + 3, 63, title, '#e8443a', 16).setOrigin(0.5).setDepth(28).setScrollFactor(0).setScale(3).setAlpha(0));
  const t = markField(text(scene, W / 2, 60, title, KIT.textGold, 16, '#000000', 6).setOrigin(0.5).setDepth(29).setScrollFactor(0).setScale(3).setAlpha(0));
  scene.tweens.add({ targets: [t, sh], scale: 1.2, alpha: 1, duration: 180, ease: 'Cubic.easeIn' });
  scene.tweens.add({ targets: [t, sh], alpha: 0, duration: 400, delay: 1100, onComplete: () => { t.destroy(); sh.destroy(); } });
}

/**
 * Spin Dash Criss-Cross (prototype voor een later duo, nu Sonic + Tails): allebei laden een spin dash op, schieten als bal kruiselings
 * door de vijanden heen, komen terug en kruisen opnieuw, en duiken dan samen als één grote bal op beide neer.
 * Gebruikt vooral bal-frames: die zien er in elke richting goed uit.
 */
export function spinCross(scene: Phaser.Scene, sonic: Body, tails: Body, cam: ComboCam, foes: Phaser.GameObjects.Sprite[]): TeamCombo {
  const depth = { s: sonic.spr.depth, t: tails.spr.depth };
  const s = sonic.spr, t = tails.spr;
  let stopFF = () => {};
  const counter = hitCounter(scene);
  const hitFoe = (idx: number) => {
    const f = foes[idx];
    if (!f) return;
    const c = mid(f);
    counter.add();
    fxOnce(scene, c.x, c.y, 'fx_burst', 0.9, 17);
    audio.sfx('enemyhit', { volume: 0.55 });
    f.setTintFill(0xffffff);
    scene.time.delayedCall(60, () => f.clearTint());
    scene.cameras.main.shake(70, 0.004);
  };
  // beide tegelijk naar een punt, met na-beelden; frames kijken naar links, dus flip = naar rechts
  const both = (sg: { x: number; y: number }, tg: { x: number; y: number }, ms: number, ease = 'Linear') => {
    s.setFlipX(sg.x > s.x); t.setFlipX(tg.x > t.x);
    return Promise.all([dash(scene, s, { x: sg.x, y: sg.y, duration: ms, ease }), dash(scene, t, { x: tg.x, y: tg.y, duration: ms, ease })]);
  };
  return {
    async hit(i, _target, strike) {
      if (i > 0) { strike(); return; }
      stopFF = fastForward(scene);
      s.setDepth(10); t.setDepth(9);
      const centers = foes.map(mid);
      const a = centers[0], b = centers[1] ?? { x: centers[0].x + 70, y: centers[0].y + 10 };
      const low = (c: { x: number; y: number }, spr: Phaser.GameObjects.Sprite) => ({ x: c.x, y: c.y + spr.displayHeight * 0.4 });

      // 1. opladen: allebei een spin dash, steeds harder
      cam.look({ x: (sonic.home.x + tails.home.x) / 2, y: sonic.home.y - 24 }, 1.35, 400);
      s.play('teamsonic_swirl').setFlipX(true);
      t.play('teamtails_rev').setFlipX(true);
      audio.voice('sonicalright', 0.9);
      for (let n = 0; n < 3; n++) {
        audio.sfx('spindash', { volume: 0.5 + n * 0.2 });
        scene.cameras.main.shake(90, 0.002 + n * 0.0015);
        await sleep(scene, 330);
      }
      audio.voice('tailsalright', 0.9);
      cam.reset(300);

      // 2. los! kruiselings: Sonic naar de verste vijand, Tails naar de dichtste (hun banen kruisen)
      s.play('teamsonic_fireball'); t.play('teamtails_ball');
      audio.sfx('dash', { volume: 0.8 });
      await both(low(b, s), low(a, t), 300, 'Quad.easeIn');
      hitFoe(1); hitFoe(0);
      // door tot buiten beeld rechts
      await both({ x: W + 40, y: b.y - 30 }, { x: W + 40, y: a.y + 40 }, 200);

      // 3. terug en weer kruisen: nu Sonic op de dichtste, Tails op de verste
      await both(low(a, s), low(b, t), 240);
      hitFoe(0); hitFoe(1);
      await both({ x: a.x - 120, y: 40 }, { x: b.x - 160, y: 70 }, 220, 'Quad.easeOut');
      // nog een keer, schuin naar beneden
      await both(low(b, s), low(a, t), 200, 'Quad.easeIn');
      hitFoe(1); hitFoe(0);

      // 4. finale: samen omhoog, één grote bal, en neer op beide
      const center = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) };
      s.play('teamsonic_flare'); t.play('teamtails_ball');
      await both({ x: center.x, y: 40 }, { x: center.x - 10, y: 46 }, 260, 'Quad.easeOut');
      audio.voice('sonicult', 0.9);
      const glint = scene.add.sprite(center.x, 20, 'ui', 'sparkle_0').setScale(2.5).setDepth(12).play('sparkle');
      glint.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => glint.destroy());
      await sleep(scene, 260);
      s.play('teamsonic_swirl').setScale(s.scaleX * 1.3);
      audio.sfx('spindash', { volume: 0.9 });
      await both({ x: center.x, y: center.y + 30 }, { x: center.x - 12, y: center.y + 24 }, 200, 'Quad.easeIn');
      s.setScale(s.scaleX / 1.3);
      for (const c of centers) {
        shockwave(scene, c.x, c.y, 0xffffff, 80, 420);
        shockwave(scene, c.x, c.y, 0xffd23a, 110, 560);
        scene.add.sprite(c.x, c.y + 14, 'sbmoves').setScale(1.8).setDepth(17).play({ key: 'sbfx_kboom', repeat: 0 })
          .once(Phaser.Animations.Events.ANIMATION_COMPLETE, (_a: unknown, _f: unknown, sp: Phaser.GameObjects.Sprite) => sp.destroy());
      }
      scene.cameras.main.shake(320, 0.012);
      scene.cameras.main.flash(220, 255, 255, 255);
      audio.sfx('bigexplosion', { volume: 0.6 });
      titleSlam(scene, 'TORNADO TOSS!');
      counter.done();
      strike();
    },

    async finish() {
      // terug: allebei met salto's in een boog naar huis, dan een eindpose
      cam.reset(500);
      const sFrom = { x: s.x, y: s.y }, tFrom = { x: t.x, y: t.y };
      s.play('teamsonic_trick').setFlipX(false);
      t.play('teamtails_flip').setFlipX(false);
      const p = { v: 0 };
      let balled = false;
      await tween(scene, {
        targets: p, v: 1, duration: 800, ease: 'Sine.easeInOut',
        onUpdate: () => {
          s.x = Phaser.Math.Linear(sFrom.x, sonic.home.x, p.v);
          s.y = Phaser.Math.Linear(sFrom.y, sonic.home.y, p.v) - Math.sin(p.v * Math.PI) * 80;
          t.x = Phaser.Math.Linear(tFrom.x, tails.home.x, p.v);
          t.y = Phaser.Math.Linear(tFrom.y, tails.home.y, p.v) - Math.sin(p.v * Math.PI) * 60;
          if (!balled && p.v > 0.6) { balled = true; s.play('sonic_spin'); }
        },
      });
      audio.sfx('jump', { volume: 0.5 });
      s.setFlipX(true); t.setFlipX(true);
      s.play('sonic_victory'); t.play('teamtails_cheer');
      cam.look({ x: (sonic.home.x + tails.home.x) / 2, y: sonic.home.y - 34 }, 1.3, 350);
      audio.voice('sonicyeah', 0.9);
      await sleep(scene, 1200);
      cam.reset(400);
      s.play(sonic.idle); t.play(tails.idle);
      s.setDepth(depth.s); t.setDepth(depth.t);
      stopFF();
    },
  };
}

// ------------------------------------------------------------------ gedeelde stukken voor de combo's

type Pt = { x: number; y: number };

/** Klein raak-effect op één vijand (voor de tikken in een combo, de echte schade komt in de finale). */
function tap(scene: Phaser.Scene, f: Phaser.GameObjects.Sprite | undefined, counter: ReturnType<typeof hitCounter>) {
  if (!f) return;
  const c = mid(f);
  counter.add();
  fxOnce(scene, c.x, c.y, 'fx_burst', 0.9, 17);
  audio.sfx('enemyhit', { volume: 0.55 });
  f.setTintFill(0xffffff);
  scene.time.delayedCall(60, () => f.clearTint());
  scene.cameras.main.shake(70, 0.004);
}

/** De grote inslag op alle vijanden tegelijk (schokgolven, explosies, flits, titel). */
function bigImpact(scene: Phaser.Scene, centers: Pt[], title: string) {
  for (const c of centers) {
    shockwave(scene, c.x, c.y, 0xffffff, 80, 420);
    shockwave(scene, c.x, c.y, 0xffd23a, 110, 560);
    scene.add.sprite(c.x, c.y + 14, 'sbmoves').setScale(1.8).setDepth(17).play({ key: 'sbfx_kboom', repeat: 0 })
      .once(Phaser.Animations.Events.ANIMATION_COMPLETE, (_a: unknown, _f: unknown, sp: Phaser.GameObjects.Sprite) => sp.destroy());
  }
  scene.cameras.main.shake(320, 0.012);
  scene.cameras.main.flash(220, 255, 255, 255);
  audio.sfx('bigexplosion', { volume: 0.6 });
  titleSlam(scene, title);
}

/** Einde: allebei in een boog terug naar huis (Sonic met salto's, Tails met salto's), dan samen een eindpose. */
async function homeAndPose(scene: Phaser.Scene, sonic: Body, tails: Body, cam: ComboCam) {
  const s = sonic.spr, t = tails.spr;
  cam.reset(500);
  const sFrom = { x: s.x, y: s.y }, tFrom = { x: t.x, y: t.y };
  s.play('teamsonic_trick').setFlipX(sonic.home.x > s.x);
  // staat Tails al op zijn plek (Tail Rally), dan blijft hij staan en kijkt hij Sonic na
  const tailsAway = Math.hypot(t.x - tails.home.x, t.y - tails.home.y) > 12;
  if (tailsAway) t.play('teamtails_flip').setFlipX(tails.home.x > t.x);
  const p = { v: 0 };
  let balled = false;
  await tween(scene, {
    targets: p, v: 1, duration: 800, ease: 'Sine.easeInOut',
    onUpdate: () => {
      s.x = Phaser.Math.Linear(sFrom.x, sonic.home.x, p.v);
      s.y = Phaser.Math.Linear(sFrom.y, sonic.home.y, p.v) - Math.sin(p.v * Math.PI) * 80;
      if (tailsAway) {
        t.x = Phaser.Math.Linear(tFrom.x, tails.home.x, p.v);
        t.y = Phaser.Math.Linear(tFrom.y, tails.home.y, p.v) - Math.sin(p.v * Math.PI) * 50;
      }
      if (!balled && p.v > 0.6) { balled = true; s.play('sonic_spin'); }
    },
  });
  audio.sfx('jump', { volume: 0.5 });
  s.setFlipX(true); t.setFlipX(true);
  t.setPosition(tails.home.x, tails.home.y);
  s.play('sonic_victory');
  cam.look({ x: (sonic.home.x + tails.home.x) / 2, y: sonic.home.y - 34 }, 1.3, 350);
  audio.voice('sonicyeah', 0.9);
  // Tails juicht: een paar sprongetjes met de armen omhoog, tot ze allebei terug naar hun idle gaan
  const hops = async () => {
    for (let n = 0; n < 3; n++) {
      t.play('teamtails_cheer');
      await tween(scene, { targets: t, y: tails.home.y - 20, duration: 170, ease: 'Quad.easeOut' });
      await tween(scene, { targets: t, y: tails.home.y, duration: 150, ease: 'Quad.easeIn' });
      await sleep(scene, 60);
    }
  };
  await Promise.all([hops(), sleep(scene, 1300)]);
  cam.reset(400);
  s.play(sonic.idle); t.play(tails.idle);
}

/** Opzet die elke prototype-combo deelt: snel doorspoelen, diepte, teller, en netjes afsluiten. */
function comboShell(scene: Phaser.Scene, sonic: Body, tails: Body, cam: ComboCam, foes: Phaser.GameObjects.Sprite[],
  play: (centers: Pt[], counter: ReturnType<typeof hitCounter>) => Promise<void>): TeamCombo {
  const depth = { s: sonic.spr.depth, t: tails.spr.depth };
  let stopFF = () => {};
  const counter = hitCounter(scene);
  return {
    async hit(i, _target, strike) {
      if (i > 0) { strike(); return; }
      stopFF = fastForward(scene);
      sonic.spr.setDepth(10); tails.spr.setDepth(9);
      await play(foes.map(mid), counter);
      counter.done();
      strike();
    },
    async finish() {
      await homeAndPose(scene, sonic, tails, cam);
      sonic.spr.setDepth(depth.s); tails.spr.setDepth(depth.t);
      stopFF();
    },
  };
}

/**
 * Tornado Toss (Sonic + Tails), "Tail Rally": Tails mept Sonic (als bal) met zijn staart naar de vijanden; Sonic
 * kaatst terug, Tails mept weer, steeds harder, en de laatste mep (impactframe) gaat als vuurbal dwars door beide
 * vijanden. Dan komt Sonic als wervel terug voor de grote inslag, en de echte schade.
 */
export function tailRally(scene: Phaser.Scene, sonic: Body, tails: Body, cam: ComboCam, foes: Phaser.GameObjects.Sprite[]): TeamCombo {
  const s = sonic.spr, t = tails.spr;
  return comboShell(scene, sonic, tails, cam, foes, async (centers, counter) => {
    const a = centers[0], b = centers[1] ?? centers[0];
    // de bal ligt voor Tails op staarthoogte (rechts van hem), zodat de zwiep hem echt raakt
    const batPos = { x: t.x + 22 * t.scaleX, y: t.y - 4 * t.scaleY };
    // 1. Sonic springt als bal voor Tails, Tails maakt zich klaar
    cam.look({ x: (sonic.home.x + tails.home.x) / 2 + 20, y: t.y - 30 }, 1.3, 400);
    audio.voice('sonicalright', 0.9);
    // Tails houdt de aanloop-pose vast (eerste frame van de staartzwiep) terwijl Sonic voor hem springt
    t.play('teamtails_swing').setFlipX(false);
    t.anims.pause(t.anims.currentAnim!.frames[0]);
    s.play('sonic_spin').setFlipX(true);
    audio.sfx('jump', { volume: 0.7 });
    const from = { x: s.x, y: s.y };
    const p = { v: 0 };
    await tween(scene, { targets: p, v: 1, duration: 520, ease: 'Sine.easeInOut', onUpdate: () => {
      s.x = Phaser.Math.Linear(from.x, batPos.x, p.v); s.y = Phaser.Math.Linear(from.y, batPos.y, p.v) - Math.sin(p.v * Math.PI) * 50;
    } });
    // 2. drie meppen: vijand A, vijand B, en de laatste dwars door allebei. De zwiep heeft een afloop: na de mep
    //    dooft de boog uit en komt Tails tot stilstand in een gevechtshouding (geen idle, niet halverwege bevroren).
    //    De volgende zwiep begint al net voordat de bal terug is, zodat de staart hem raakt op het moment dat hij
    //    aankomt. De swing-frames kijken al naar rechts.
    const CONTACT = 150; // ms van de start van de zwiep tot het raak-frame
    const swing = () => { t.play('teamtails_swing').setFlipX(false); };
    const rally = async (target: Pt, last: boolean, swung = false) => {
      if (!swung) { swing(); await sleep(scene, CONTACT); }
      audio.sfx('spindash', { volume: last ? 1 : 0.7 });
      if (last) await impactFrame(scene, [s, t], s.x, s.y - 12);
      s.play(last ? 'teamsonic_fireball' : 'sonic_spin').setFlipX(true);
      cam.reset(300);
      if (last) {
        // door A en B heen en het beeld uit
        await dash(scene, s, { x: a.x, y: a.y + 14, duration: 160, ease: 'Quad.easeIn' });
        tap(scene, foes[0], counter);
        await dash(scene, s, { x: b.x, y: b.y + 14, duration: 110 });
        tap(scene, foes[1], counter);
        await dash(scene, s, { x: W + 50, y: b.y - 10, duration: 140 });
        return;
      }
      await dash(scene, s, { x: target.x, y: target.y + 14, duration: 230, ease: 'Quad.easeIn' });
      tap(scene, foes[target === a ? 0 : 1], counter);
      // terugkaatsen naar Tails in een boog; Tails begint zijn zwiep al voordat de bal er is
      const back = { x: s.x, y: s.y };
      const q = { v: 0 };
      const RETURN = 420;
      s.setFlipX(false);
      scene.time.delayedCall(RETURN - CONTACT, swing);
      await tween(scene, { targets: q, v: 1, duration: RETURN, ease: 'Sine.easeInOut', onUpdate: () => {
        s.x = Phaser.Math.Linear(back.x, batPos.x, q.v); s.y = Phaser.Math.Linear(back.y, batPos.y, q.v) - Math.sin(q.v * Math.PI) * 60;
      } });
    };
    await rally(a, false);
    audio.voice('tailsalright', 0.9);
    await rally(b, false, true);
    audio.voice('tailsult', 0.8);
    await rally(a, true, true);
    // 3. finale: Sonic komt van rechts terug als wervel en slaat op beide neer
    audio.voice('sonicult', 0.9);
    const center = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) };
    s.setPosition(W + 40, 20).play('teamsonic_swirl').setFlipX(false).setScale(s.scaleX * 1.3);
    await dash(scene, s, { x: center.x, y: center.y + 30, duration: 300, ease: 'Quad.easeIn' });
    s.setScale(s.scaleX / 1.3);
    bigImpact(scene, centers, 'TORNADO TOSS!');
  });
}
