import Phaser from 'phaser';
import { audio } from '../audio';
import { wordTag } from './callouts';
import type { BombSize } from '../data/bossRules';
import { settings } from '../data/settings';

/**
 * Eggman's machines (main boss): per zone een eigen machine uit Sonic Advance 2/3, gebakken in de atlas 'eggbosses'
 * (tools/eggbosses/build.py). Elke frame heeft een anker op de voet van de machine.
 *
 * Alle offsets hieronder zijn in machine-pixels vanaf die voet (negatief y = omhoog) en worden met de schaal
 * van de machine vermenigvuldigd. De machines kijken naar links (naar je team).
 */
/** Eggman's machines staan op een lager en groter platform dan een gewone vijand (ze zijn zo groot als Egg Robo Z). */
export const BOSS_PLATFORM = { dy: 12, w: 148, h: 22 };
export interface MachineDef {
  key: string;
  name: string;
  /** korter voor het HP-vakje en de INFO-kaart als de naam te lang is (daar passen 12 tekens ruim naast het type-icoon en het level) */
  boxName?: string;
  /** schaal in het gevecht (de rips zijn 1x; Egg Robo Z staat ook op 1x) */
  scale: number;
  /** de voet staat zoveel pixels lager dan het midden van zijn platform (negatief = zweeft erboven) */
  dy: number;
  /** en zoveel naar links (de brede Egg Chaser, en de Egg Hammer 3) */
  dx?: number;
  hover?: number;
  /** zo hoog dat zijn kop bij de knoppen rechtsboven komt: woorden en het "!" komen links naast hem, schadegetallen rechts */
  tall?: boolean;
  /** een breder platform dan BOSS_PLATFORM */
  wide?: number;
  /** Sonic Advance 3: een andere Egg Mobile om mee te vluchten */
  sa3?: boolean;
}

export const MACHINES: Record<string, MachineDef> = {
  // (de intro-boss op wave 10; iets naar links, anders hangt zijn hamer achter de ringen en items rechtsboven)
  route99: { key: 'hammer3', name: 'Egg Hammer 3', scale: 0.85, dy: 3, dx: 16, sa3: true },
  leafforest: { key: 'hammer2', name: 'Egg Hammer Tank II', boxName: 'Hammer Tank', scale: 1, dy: 2 },
  hotcrater: { key: 'bomber', name: 'Egg Bomber Tank', boxName: 'Bomber Tank', scale: 1, dy: 2 },
  musicplant: { key: 'totem', name: 'Egg Totem', scale: 0.92, dy: 2, tall: true },
  iceparadise: { key: 'aero', name: 'Aero Egg', scale: 0.95, dy: -12, hover: 1 },
  skycanyon: { key: 'saucer', name: 'Egg Saucer', scale: 0.8, dy: -6, hover: 1, tall: true },
  sunset: { key: 'ball', name: 'Egg Ball No.2', boxName: 'Egg Ball', scale: 1, dy: 2, sa3: true },
  twinkle: { key: 'chaser', name: 'Egg Chaser', scale: 1, dy: 3, dx: 10, wide: 176, sa3: true },
  toy: { key: 'cube', name: 'Egg Cube', scale: 0.8, dy: 3, sa3: true, tall: true },
};
export const machineFor = (zoneId: string): MachineDef | undefined => MACHINES[zoneId];

export interface MachineCtx {
  scene: Phaser.Scene;
  foe: Phaser.GameObjects.Sprite;
  home: { x: number; y: number };
  hero: Phaser.GameObjects.Sprite;
  heroHome: { x: number; y: number };
  heroC: { x: number; y: number };
  missed: boolean;
  /** hij ontweek de klap (dan schiet hij zelf weg op het moment van `strike`); anders ging de klap ernaast */
  dodged?: boolean;
  /** tegengehouden met Guard */
  blocked?: boolean;
  strike: () => void;
  tween: (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  burst: (x: number, y: number, color: number, n: number) => void;
}

const DEPTH = 15;
/** Punt op de machine (machine-pixels vanaf de voet) in de wereld. */
function at(c: MachineCtx, m: MachineDef, x: number, y: number) {
  return { x: c.foe.x + x * m.scale, y: c.foe.y + y * m.scale };
}
function fx(c: MachineCtx, x: number, y: number, anim: string, scale = 1, depth = DEPTH + 1) {
  const s = c.scene.add.sprite(x, y, 'eggbosses').setScale(scale).setDepth(depth).play(anim);
  s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  return s;
}
function playOnce(s: Phaser.GameObjects.Sprite, key: string) {
  return new Promise<void>(done => {
    s.play(key);
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => done());
  });
}
const idle = (c: MachineCtx, m: MachineDef) => c.foe.play(`eb_${m.key}_idle`);
/** Een boog van a naar b; geeft een promise die klaar is als hij er is. */
function arc(c: MachineCtx, obj: { setPosition: (x: number, y: number) => unknown }, from: { x: number; y: number }, to: { x: number; y: number }, ms: number, lift: number,
  ease = 'Sine.easeIn', each?: (t: number) => void) {
  const p = { t: 0 };
  return c.tween({
    targets: p, t: 1, duration: ms, ease,
    onUpdate: () => {
      obj.setPosition(from.x + (to.x - from.x) * p.t, from.y + (to.y - from.y) * p.t - Math.sin(p.t * Math.PI) * lift);
      each?.(p.t);
    },
  });
}
/** Waar de klap landt: op de held, of ernaast als hij mist (dan springt de held weg). */
function target(c: MachineCtx, ground = false) {
  const y = ground ? c.heroHome.y - 4 : c.heroC.y;
  if (!c.missed) return { x: c.heroC.x, y };
  void c.tween({ targets: c.hero, y: c.heroHome.y - 34, duration: 170, yoyo: true, ease: 'Quad.easeOut' });
  return { x: c.heroC.x - 46, y };
}
function impact(c: MachineCtx, x: number, y: number, big = false, sound: 'explosion' | 'rockethit' = 'explosion') {
  fx(c, x, y, big ? 'eb_fx_boom' : 'eb_fx_pop', big ? 1.2 : 1.4);
  audio.sfx(sound, { volume: big ? 0.6 : 0.45 });
  c.scene.cameras.main.shake(big ? 220 : 140, big ? 0.008 : 0.005);
}

// ------------------------------------------------------------------ Hammer Down (Egg Hammer 3, regels in data/bossRules.ts)
/** Zoveel machine-pixels hangt de kop lager dan in zijn gewone frames, per stand 0-3 (dezelfde getallen als H3_LIFT in build.py). */
const H3_LIFT = [-40, -26, -13, 0];

/** De losse kop aan zijn ketting, voor alles wat beweegt. In rust zit hij gewoon in de frames van de machine. */
function looseHammer(c: MachineCtx, m: MachineDef, pose: number) {
  const { scene, foe } = c;
  foe.play(`eb_${m.key}_swing`);   // alleen de voet blijft staan
  const foot = at(c, m, 3, -32), step = 12 * m.scale, hang = 32 * m.scale;
  const rest = (p: number) => at(c, m, 3, -88 - H3_LIFT[p]);
  const spot = rest(pose);
  const balls = Array.from({ length: 24 }, () => scene.add.sprite(0, 0, 'eggbosses', 'eb_fx_h3link').setScale(m.scale).setDepth(DEPTH - 1));
  const head = scene.add.sprite(spot.x, spot.y, 'eggbosses', 'eb_fx_h3head').setScale(m.scale).setDepth(DEPTH);
  // de ketting loopt van de voet naar het ophangpunt onder de kop, dat meedraait met de kop
  const chain = () => {
    const r = head.rotation, x = head.x - Math.sin(r) * hang, y = head.y + Math.cos(r) * hang;
    const low = y > foot.y + step / 2 && Math.abs(x - foot.x) < step;
    const n = low ? 0 : Math.min(balls.length, Math.round(Math.hypot(x - foot.x, y - foot.y) / step) + 1);
    balls.forEach((b, i) => b.setVisible(i < n).setPosition(foot.x + (x - foot.x) * i / Math.max(1, n - 1), foot.y + (y - foot.y) * i / Math.max(1, n - 1)));
  };
  chain();
  return { head, rest, chain, done: () => { head.destroy(); balls.forEach(b => b.destroy()); } };
}
/** De kop ploft op zijn voet: een dreun, stof en een stuitertje. */
async function hammerThud(c: MachineCtx, m: MachineDef, h: ReturnType<typeof looseHammer>, hard: boolean) {
  const low = h.rest(0);
  h.head.setPosition(low.x, low.y).setAngle(0);
  h.chain();
  audio.sfx('rockethit', { volume: hard ? 0.55 : 0.35 });
  c.scene.cameras.main.shake(hard ? 200 : 120, hard ? 0.007 : 0.004);
  for (const x of [-44, 50]) { const p = at(c, m, x, -4); c.burst(p.x, p.y, 0xd8d0c0, hard ? 8 : 5); }
  await c.tween({ targets: h.head, y: low.y - (hard ? 9 : 5) * m.scale, angle: hard ? -4 : 0, duration: 90, yoyo: true, ease: 'Quad.easeOut', onUpdate: h.chain });
}

/**
 * De hamer naar een andere stand: omhoog met een ratel per kettingbal (opladen), of met een dreun op de voet (verdoofd).
 * De aanroeper zet daarna de stand en speelt weer 'idle'.
 */
export async function hammerMove(c: MachineCtx, m: MachineDef, from: number, to: number) {
  const h = looseHammer(c, m, from), goal = h.rest(to);
  if (to < from) {
    await c.tween({ targets: h.head, y: h.head.y - 6, angle: 9, duration: 130, ease: 'Quad.easeOut', onUpdate: h.chain });
    await c.tween({ targets: h.head, y: goal.y, angle: 0, duration: 210, ease: 'Quad.easeIn', onUpdate: h.chain });
    await hammerThud(c, m, h, true);
  } else {
    const clicks = Math.max(1, Math.round((h.head.y - goal.y) / (12 * m.scale)));
    for (let i = 0; i < clicks; i++) c.scene.time.delayedCall(i * 80, () => audio.sfx('cursormove', { volume: 0.6, rate: 0.6 + i * 0.12 }));
    await c.tween({ targets: h.head, y: goal.y, duration: 240 + clicks * 60, ease: 'Back.easeOut', onUpdate: h.chain });
  }
  h.done();
}

/**
 * Hammer Down: de hamer leunt ver naar achteren, blijft een tel hangen, en dreunt dan over het hele veld op de held.
 * Daarna wordt hij teruggetrokken en zakt hij op zijn voet (stand 0): leeg, dus nu moet Eggman repareren.
 */
export async function hammerSlam(c: MachineCtx, m: MachineDef) {
  const { scene } = c;
  const h = looseHammer(c, m, 3), top = { x: h.head.x, y: h.head.y };
  // uithalen
  const back = { x: top.x + 40, y: top.y + 6 };
  audio.sfx('speedup', { volume: 0.55 });
  await c.tween({ targets: h.head, x: back.x, y: back.y, angle: 30, duration: 430, ease: 'Back.easeOut', onUpdate: h.chain });
  await c.wait(170);
  // de zwaai, met schimmen achter de kop
  audio.sfx('whoosh', { volume: 0.9, rate: 0.8 });
  // (ontwijkt de held, dan schiet hij weg op het moment van de klap; mist de klap gewoon, dan dreunt hij vóór hem op de grond)
  const land = { x: c.heroC.x + (c.missed && !c.dodged ? 74 : 8), y: c.heroHome.y - 44 * m.scale };
  let ghosts = 0;
  await arc(c, h.head, back, land, 380, 54, 'Quad.easeIn', t => {
    h.head.setAngle(30 - 120 * t);
    h.chain();
    if (t > ghosts * 0.14 + 0.1) {
      ghosts++;
      const g = scene.add.sprite(h.head.x, h.head.y, 'eggbosses', 'eb_fx_h3head').setScale(m.scale).setAngle(h.head.angle).setAlpha(0.45).setTint(0xffa040).setDepth(DEPTH - 2);
      scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    }
  });
  const floor = c.heroHome.y - 6;
  audio.sfx('bigexplosion', { volume: 0.75 });
  fx(c, land.x - 8, floor - 10, 'eb_fx_boom', 1.7);
  scene.cameras.main.shake(420, 0.014);
  // stof dat langs de grond wegschiet
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1, d = scene.add.circle(land.x, floor, Phaser.Math.Between(4, 8), 0xe8e0d0, 0.85).setDepth(DEPTH - 1);
    scene.tweens.add({ targets: d, x: land.x + side * Phaser.Math.Between(40, 110), y: floor - Phaser.Math.Between(0, 16), scale: 0.3, alpha: 0, duration: Phaser.Math.Between(380, 620), ease: 'Quad.easeOut', onComplete: () => d.destroy() });
  }
  c.strike();
  // (ontweken: hij komt zo terug op zijn plek, dus dan is de hamer daar eerder weg)
  await c.wait(c.dodged ? 260 : 560);
  await arc(c, h.head, land, h.rest(0), 560, 70, 'Sine.easeInOut', t => { h.head.setAngle(-90 * (1 - t)); h.chain(); });
  await hammerThud(c, m, h, false);
  h.done();
}

/** Repair: Eggman klimt uit zijn koepel en timmert de machine weer in elkaar. `mend` = het moment dat zijn HP erbij komt. */
export async function hammerRepair(c: MachineCtx, m: MachineDef, mend: () => void) {
  const { scene, foe } = c;
  foe.play(`eb_${m.key}_empty`);
  // hij staat achter de koepel: van hem zie je alleen zijn bovenkant
  const spot = at(c, m, 2, -78), up = spot.y - 1 * m.scale;
  const egg = scene.add.sprite(spot.x, spot.y + 18 * m.scale, 'eggbosses', 'eb_fx_pilot_0').setScale(m.scale).setDepth(foe.depth - 0.1);
  audio.sfx('jump', { volume: 0.45 });
  await c.tween({ targets: egg, y: up, duration: 240, ease: 'Back.easeOut' });
  const hits = [[-30, -52], [30, -40], [-8, -30], [18, -62]];
  for (const [i, [x, y]] of hits.entries()) {
    egg.setFrame(`eb_fx_pilot_${i % 2 ? 1 : 0}`).setFlipX(i % 2 === 1);
    void c.tween({ targets: egg, y: up + 5 * m.scale, duration: 70, yoyo: true, ease: 'Quad.easeIn' });
    await c.wait(80);
    const p = at(c, m, x, y);
    audio.sfx('spikes', { volume: 0.4, rate: 1.1 + i * 0.08 });
    c.burst(p.x, p.y, 0xffe14a, 9);
    c.burst(p.x, p.y, 0xffffff, 4);
    void c.tween({ targets: foe, x: c.home.x + (i % 2 ? 2 : -2), duration: 40, yoyo: true });
    await c.wait(150);
  }
  foe.setX(c.home.x);
  mend();
  await c.wait(420);
  await c.tween({ targets: egg, y: spot.y + 18 * m.scale, duration: 160, ease: 'Quad.easeIn' });
  egg.destroy();
}

// ------------------------------------------------------------------ Knock Off the Hammer (Egg Hammer Tank II, regels in data/bossRules.ts)
type Spr = Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };
/** Waar de ketting aan de tank vastzit (bij zijn rol kettingballen) en aan de hamer (het oog rechts, draait mee met de hamer). */
const tankHook = (t: Spr): Pt => ({ x: t.x - 9 * t.scaleX, y: t.y - 47 * t.scaleY });
function malletHook(h: Spr): Pt {
  const r = h.rotation, x = 19 * h.scaleX, y = -22 * h.scaleY;
  return { x: h.x + x * Math.cos(r) - y * Math.sin(r), y: h.y + x * Math.sin(r) + y * Math.cos(r) };
}

/** De ketting tussen de tank en zijn hamer: loopt elk frame mee, waar ze ook heen gaan (in een team-move film met hun stand-ins). */
export class HammerChain {
  private balls: Spr[];
  /** hoe ver hij uitgerold is: 0 = weg, 1 = tot aan de hamer */
  reach = 1;
  constructor(private s: Phaser.Scene, public tank: Spr, public mallet: Spr) {
    this.balls = Array.from({ length: 18 }, () => s.add.sprite(0, 0, 'eggbosses', 'eb_fx_chain').setScale(0.8).setVisible(false));
  }
  /** Plek op de ketting (0 = tank, 1 = hamer); korter dan zijn lengte hangt hij een beetje door. */
  at(t: number): Pt {
    const a = tankHook(this.tank), b = malletHook(this.mallet), d = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * Math.max(0, 15 - d * 0.06) };
  }
  update(show: boolean) {
    const a = tankHook(this.tank), b = malletHook(this.mallet);
    const n = Phaser.Math.Clamp(Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 11), 3, this.balls.length);
    this.balls.forEach((o, i) => {
      const t = (i + 0.5) / n, on = show && i < n && t <= this.reach;
      o.setVisible(on);
      if (on) { const p = this.at(t); o.setPosition(p.x, p.y).setDepth(Math.max(this.mallet.depth, this.tank.depth) - 0.05); }
    });
  }
  /** De ketting breekt: de ballen vallen op de grond en zijn weg. */
  snap(floor: number) {
    for (const o of this.balls.filter(x => x.visible)) {
      const ball = this.s.add.sprite(o.x, o.y, 'eggbosses', 'eb_fx_chain').setScale(0.8).setDepth(o.depth);
      const dx = Phaser.Math.Between(-22, 22);
      this.s.tweens.add({ targets: ball, y: floor + Phaser.Math.Between(-3, 5), duration: Phaser.Math.Between(320, 460), ease: 'Bounce.easeOut' });
      this.s.tweens.add({ targets: ball, x: o.x + dx, angle: dx * 9, duration: 420, ease: 'Quad.easeOut' });
      this.s.tweens.add({ targets: ball, alpha: 0, delay: 620, duration: 260, onComplete: () => ball.destroy() });
    }
    this.reach = 0;
    this.update(false);
  }
  destroy() { this.balls.forEach(o => o.destroy()); this.balls = []; }
}

/** Waar de hamer neerkomt: op de held, of `short` pixels voor hem als de klap mist (ontwijkt de held, dan schiet hij op dat moment zelf weg). */
const malletLand = (c: MachineCtx, short: number): Pt => ({ x: c.heroC.x + (c.missed && !c.dodged ? short : 6), y: c.heroHome.y + 1 });
async function malletHome(c: MachineCtx) {
  await c.wait(c.dodged ? 180 : 330);
  await arc(c, c.foe, { x: c.foe.x, y: c.foe.y }, c.home, 430, 40, 'Sine.easeInOut', t => c.foe.setAngle(10 * Math.sin(t * Math.PI)));
}
/**
 * De hamer haalt uit, zwaait aan zijn ketting over het veld en slaat op de held; daarna terug naar zijn plek.
 * `on` = hij gaat in dezelfde zwaai door naar je andere held (hammerSweep).
 */
export async function hammerSwing(c: MachineCtx, on?: () => Promise<void>) {
  const { foe, home } = c, depth = foe.depth;
  foe.setDepth(DEPTH);
  audio.sfx('speedup', { volume: 0.4 });
  const back = { x: home.x + 24, y: home.y - 30 };
  await c.tween({ targets: foe, x: back.x, y: back.y, angle: 20, duration: 270, ease: 'Back.easeOut' });
  await c.wait(60);
  audio.sfx('whoosh', { volume: 0.7 });
  const land = malletLand(c, 62);
  await arc(c, foe, back, land, 320, 44, 'Quad.easeIn', t => foe.setAngle(20 - 26 * t));
  foe.setAngle(0);
  impact(c, land.x, c.heroHome.y - 10, true);
  c.strike();
  if (on) await on(); else await malletHome(c);
  foe.setAngle(0).setDepth(depth);
}
/** De zwaai gaat door: laag over de grond naar je andere held (miste hij de eerste, dan met een boogje over hem heen), en dan terug naar zijn plek. */
export async function hammerSweep(c: MachineCtx, over: boolean) {
  const { foe } = c, land = malletLand(c, 44);
  await c.wait(60);
  audio.sfx('whoosh', { volume: 0.6 });
  await arc(c, foe, { x: foe.x, y: foe.y }, land, over ? 240 : 170, over ? 46 : 12, 'Sine.easeIn', t => foe.setAngle(-16 * Math.sin(t * Math.PI)));
  foe.setAngle(0);
  impact(c, land.x, c.heroHome.y - 10, true);
  c.strike();
  await malletHome(c);
}

/** Eggman maakt de hamer sterker: een gloed schiet over de ketting naar de hamer. Klaar op het moment dat hij aankomt. */
export async function hammerCrank(c: MachineCtx, m: MachineDef, chain: HammerChain) {
  const { scene, foe } = c;
  foe.play(`eb_${m.key}_laugh`);
  audio.sfx('spindash', { volume: 0.45 });
  const glow = scene.add.circle(0, 0, 9, 0xff5a2a, 0.9).setDepth(DEPTH).setBlendMode(Phaser.BlendModes.ADD), p = { t: 0 };
  for (let i = 0; i < 2; i++) {
    p.t = 0;
    await c.tween({ targets: p, t: 1, duration: 190, ease: 'Quad.easeIn', onUpdate: () => { const q = chain.at(p.t); glow.setPosition(q.x, q.y).setScale(1 + Math.sin(p.t * Math.PI) * 0.6); } });
  }
  glow.destroy();
  c.burst(chain.mallet.x, chain.mallet.y - 22, 0xff7a3a, 12);
}

/** De hamer is eraf: de ketting breekt, hij ploft op de grond en blijft daar liggen. */
export async function malletDown(c: MachineCtx, chain: HammerChain, floor: number) {
  const { scene } = c, h = chain.mallet;
  audio.sfx('monitorbreak', { volume: 0.8 });
  scene.cameras.main.shake(160, 0.006);
  chain.snap(floor);
  h.setAngle(0).play('eb_mallet_down');
  await c.tween({ targets: h, y: floor + 2, duration: 420, ease: 'Bounce.easeOut' });
  audio.sfx('rockethit', { volume: 0.45 });
  c.burst(h.x - 18, floor, 0xd8d0c0, 6);
  c.burst(h.x + 18, floor, 0xd8d0c0, 6);
}

/** Eggman heeft hem weer gemaakt: de ketting rolt uit naar de hamer, vonken, en hij trekt hem omhoog naar zijn plek. */
export async function malletBack(c: MachineCtx, m: MachineDef, chain: HammerChain, home: Pt) {
  const { foe } = c, h = chain.mallet;
  foe.play(`eb_${m.key}_laugh`);
  audio.sfx('spikes', { volume: 0.4 });
  await c.tween({ targets: chain, reach: 1, duration: 300, ease: 'Quad.easeIn' });
  for (let i = 0; i < 3; i++) {
    audio.sfx('spikes', { volume: 0.4, rate: 1.1 + i * 0.1 });
    c.burst(h.x + Phaser.Math.Between(-14, 14), h.y - Phaser.Math.Between(10, 34), 0xffe14a, 9);
    await c.wait(110);
  }
  h.play('eb_mallet_idle');
  audio.sfx('whoosh', { volume: 0.5 });
  await c.tween({ targets: h, x: home.x, y: home.y, duration: 340, ease: 'Back.easeOut' });
}

/** Zonder hamer kan Eggman alleen tegen je aan rijden: een zwakke bots, en weer terug. */
export async function tankBump(c: MachineCtx, m: MachineDef) {
  const { scene, foe, home } = c, depth = foe.depth;
  foe.play(`eb_${m.key}_drive`).setDepth(DEPTH - 1);
  audio.sfx('dash', { volume: 0.5 });
  await c.tween({ targets: foe, x: home.x + 14, duration: 170, ease: 'Quad.easeOut' });
  const hit = target(c, true);
  await c.tween({ targets: foe, x: hit.x + 46, y: c.heroHome.y + 1, duration: 380, ease: 'Quad.easeIn' });
  c.burst(hit.x + 10, c.heroC.y, 0xffffff, 8);
  audio.sfx('punch', { volume: 0.5 });
  scene.cameras.main.shake(90, 0.004);
  c.strike();
  await c.tween({ targets: foe, x: hit.x + 62, duration: 140, ease: 'Quad.easeOut' });
  await c.tween({ targets: foe, x: home.x, y: home.y, duration: 560, ease: 'Sine.easeInOut' });
  foe.setDepth(depth);
}

// ------------------------------------------------------------------ Momentum (Egg Ball No.2, regels in data/bossRules.ts)
/** Zoveel zit het midden van de bal boven zijn anker (dat staat op de grond), en zijn straal. */
const BALL_MID = 40, BALL_R = 38;
/** De bal met zijn midden op (x, y) en onder deze hoek: hij draait om zijn midden, terwijl zijn anker op de grond zit. */
function ballAt(s: Spr, x: number, y: number, rad: number) {
  const r = BALL_MID * s.scaleY;
  s.setRotation(rad).setPosition(x - r * Math.sin(rad), y + r * Math.cos(rad));
}
const ballMid = (s: Spr): Pt => ({ x: s.x + BALL_MID * s.scaleY * Math.sin(s.rotation), y: s.y - BALL_MID * s.scaleY * Math.cos(s.rotation) });
/** De kleur van zijn vaart: wit als hij net op gang komt, dan geel, en vuurrood op volle snelheid. */
const heat = (n: number) => (n >= 5 ? 0xff4a2a : n >= 3 ? 0xffb02a : 0xffffff);

/**
 * De Egg Ball elk frame: zijn band draait harder met elke SPD-verhoging, met strepen eromheen, stof en (snel) vonken achter hem.
 * Ging er deze beurt een stat van hem omlaag, dan valt hij stil en wiebelt hij.
 */
export class BallSpin {
  private g: Phaser.GameObjects.Graphics;
  private t = 0;
  private dust = 0;
  constructor(private s: Phaser.Scene) { this.g = s.add.graphics(); }
  update(foe: Spr, o: { spd: number; slow: boolean; still: boolean; show: boolean; dt: number }) {
    const { spd, slow } = o, n = Math.max(0, spd), dt = Math.min(50, o.dt) / 1000;
    this.g.clear();
    // (alleen als hij staat te wachten: tijdens een aanval of een klap regelt die animatie zijn hoek en tempo)
    if (o.still) {
      foe.anims.timeScale = slow ? 0.25 : 0.55 + 0.42 * n;
      foe.setRotation(slow ? 0.18 * Math.sin(this.t * 8) : 0);
    }
    this.t += dt;
    if (!o.show || slow || n < 1) return;
    const mid = ballMid(foe), col = heat(n), turn = -this.t * (5 + 2.4 * n), r = BALL_R * foe.scaleX + 3;
    this.g.setDepth(foe.depth + 0.05);
    for (let i = 0; i < 3; i++) {
      const a = turn + (i / 3) * Math.PI * 2, len = 0.5 + 0.12 * n;
      this.g.lineStyle(n >= 4 ? 3 : 2, col, Math.min(0.9, 0.3 + 0.1 * n)).beginPath().arc(mid.x, mid.y, r + (i % 2 ? 2 : 0), a, a + len).strokePath();
    }
    // stof (en vonken) vliegen naar achteren, want hij rolt naar links
    if (!o.still) return;
    this.dust += dt * (2 + 2.2 * n);
    while (this.dust >= 1) {
      this.dust -= 1;
      const spark = n >= 4 && Math.random() < 0.5, x = foe.x + 8 + Math.random() * 8, y = foe.y - 2;
      const p = this.s.add.circle(x, y, spark ? 1.5 : 2 + Math.random() * 2, spark ? 0xffd23a : 0xe8e0d0, spark ? 1 : 0.7).setDepth(foe.depth + 0.1);
      this.s.tweens.add({ targets: p, x: x + 18 + Math.random() * (14 + 6 * n), y: y - Math.random() * (spark ? 26 : 12), alpha: 0, scale: spark ? 0.6 : 1.7, duration: spark ? 260 : 420, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
  }
  destroy() { this.g.destroy(); }
}

/** Een nabeeld van de bal (zonder kleur: een rode of gele gloed valt weg tegen de zonsondergang van Sunset Hill). */
function ballGhost(c: MachineCtx) {
  const f = c.foe, g = c.scene.add.sprite(f.x, f.y, f.texture.key, f.frame.name).setOrigin(f.originX, f.originY).setScale(f.scaleX).setRotation(f.rotation)
    .setAlpha(0.5).setDepth(f.depth - 0.1);
  c.scene.tweens.add({ targets: g, alpha: 0, duration: 240, onComplete: () => g.destroy() });
}
/** De bal rolt van a naar b (middelpunten), en draait precies zo ver als hij rolt. `lift` = een sprong ertussen. */
async function ballTo(c: MachineCtx, a: Pt, b: Pt, ms: number, o: { ease?: string; lift?: number; trail?: boolean; shaky?: boolean } = {}) {
  const p = { t: 0 }, r0 = c.foe.rotation, turn = (b.x - a.x) / (BALL_R * c.foe.scaleX);
  let last = 0;
  await c.tween({
    targets: p, t: 1, duration: ms, ease: o.ease ?? 'Linear', onUpdate: () => {
      const wob = o.shaky ? Math.sin(p.t * Math.PI * 5) * 0.22 : 0;
      ballAt(c.foe, a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t - Math.sin(p.t * Math.PI) * (o.lift ?? 0), r0 + turn * p.t + wob);
      if (o.trail && c.scene.time.now - last > 32) { last = c.scene.time.now; ballGhost(c); }
    },
  });
}

/**
 * Egg Roll: hij neemt een aanloop, springt van zijn platform en rolt over de held heen. Hoe meer SPD hij voor ligt, hoe sneller; met
 * genoeg vaart rolt hij links het beeld uit en komt hij rechts weer binnen. Na een verlaging hobbelt hij er wiebelend naartoe.
 */
export async function ballRoll(c: MachineCtx, m: MachineDef, o: { ahead: number; slow: boolean }) {
  const { scene, foe, home } = c, depth = foe.depth, n = Phaser.Math.Clamp(o.ahead, 0, 6), W = scene.scale.width, up = BALL_MID * m.scale;
  const base: Pt = { x: home.x, y: home.y - up }, floor = c.heroHome.y + 2 - up, col = heat(n), missed = c.missed && !c.dodged;
  foe.play(`eb_${m.key}_roll`).setDepth(DEPTH);
  foe.anims.timeScale = o.slow ? 0.5 : 1 + 0.3 * n;
  audio.sfx('spindash', { volume: 0.4 + 0.05 * n, rate: o.slow ? 0.7 : 1 + 0.05 * n });
  // aanloop: naar achteren, en trillen van de vaart
  await ballTo(c, base, { x: base.x + 18, y: base.y }, o.slow ? 300 : 210, { ease: 'Quad.easeOut', shaky: o.slow });
  if (!o.slow) { c.burst(foe.x + 10, home.y - 2, 0xe8e0d0, 6); await c.wait(90); }
  const hit: Pt = { x: c.heroC.x + 16, y: floor }, ms = o.slow ? 640 : 400 - 26 * n;
  // (gewoon mis: de held springt er op tijd overheen)
  if (missed) scene.time.delayedCall(Math.max(0, ms - 150), () => void c.tween({ targets: c.hero, y: c.heroHome.y - 62, duration: 170, yoyo: true, ease: 'Quad.easeOut' }));
  await ballTo(c, { x: base.x + 18, y: base.y }, hit, ms, { ease: o.slow ? 'Sine.easeInOut' : 'Quad.easeIn', lift: o.slow ? 8 : 26, trail: !o.slow, shaky: o.slow });
  if (!missed) {
    c.burst(c.heroC.x, c.heroC.y, o.slow ? 0xffffff : col, o.slow ? 6 : 10 + 2 * n);
    audio.sfx('punch', { volume: o.slow ? 0.45 : 0.7 });
    scene.cameras.main.shake(o.slow ? 80 : 150 + 20 * n, o.slow ? 0.003 : 0.006 + 0.001 * n);
  }
  c.strike();
  if (o.slow || c.blocked) {
    // te weinig vaart, of tegen een Guard aan: hij stuitert terug naar zijn platform
    const back = { x: hit.x + (c.blocked ? 46 : 30), y: floor };
    await ballTo(c, hit, back, 220, { ease: 'Quad.easeOut', lift: c.blocked ? 30 : 12 });
    await ballTo(c, back, base, 520, { ease: 'Sine.easeInOut', lift: 20 });
  } else if (n >= 2) {
    // vol door: links eruit, en rechts weer binnen
    await ballTo(c, hit, { x: -60, y: floor }, 260 - 14 * n, { trail: true });
    // (zo ver teruggedraaid dat hij rechtop op zijn platform aankomt: anders klapt Eggman in één beeld van ondersteboven naar rechtop)
    ballAt(foe, W + 60, base.y, (W + 60 - base.x) / (BALL_R * foe.scaleX));
    foe.setDepth(depth);
    await c.wait(120);
    audio.sfx('dash', { volume: 0.45 });
    await ballTo(c, { x: W + 60, y: base.y }, base, 380, { ease: 'Quad.easeOut', trail: true });
    c.burst(foe.x - 14, home.y - 2, 0xe8e0d0, 6);
  } else {
    const past = { x: hit.x - 44, y: floor };
    await ballTo(c, hit, past, 200, { ease: 'Quad.easeOut' });
    await ballTo(c, past, base, 600, { ease: 'Sine.easeInOut', lift: 24 });
  }
  foe.setRotation(0).setPosition(home.x, home.y).setDepth(depth);
  foe.anims.timeScale = 1;
  idle(c, m);
}

// ------------------------------------------------------------------ Feedback (Egg Totem, regels in data/bossRules.ts)
/** Het midden van zijn drie schijven boven zijn voet, van onder naar boven: in die volgorde gaan ze aan. */
const DISC_Y = [-34.5, -50.5, -66.5], DISC_W = 62, DISC_H = 17;
const ADD = Phaser.BlendModes.ADD;

/**
 * De Egg Totem elk frame: een gloed achter elke schijf die brandt, en vonken aan de stekels. Zet je volgende Boost-move de klap in gang
 * (`warn`), dan knipperen ze.
 */
export class DiscGlow {
  private back: Phaser.GameObjects.Graphics;
  private top: Phaser.GameObjects.Graphics;
  private t = 0;
  private spark = 0;
  constructor(private s: Phaser.Scene) { this.back = s.add.graphics().setBlendMode(ADD); this.top = s.add.graphics().setBlendMode(ADD); }
  update(foe: Spr, o: { lit: number; warn: boolean; show: boolean; dt: number }) {
    const dt = Math.min(50, o.dt) / 1000;
    this.back.clear(); this.top.clear();
    this.t += dt;
    if (!o.show || !o.lit) return;
    this.back.setDepth(foe.depth - 0.05); this.top.setDepth(foe.depth + 0.05);
    const beat = 0.5 + 0.5 * Math.sin(this.t * (o.warn ? 13 : 4)), k = foe.scaleX;
    for (let i = 0; i < o.lit; i++) {
      const y = foe.y + DISC_Y[i] * k;
      for (const [grow, a] of [[40, 0.12], [26, 0.16], [14, 0.22]]) this.back.fillStyle(0xff8a2a, a * (0.55 + 0.45 * beat)).fillEllipse(foe.x, y, (DISC_W + grow) * k, (DISC_H + grow * 0.45) * k);
      if (o.warn) this.top.fillStyle(0xfff0b0, 0.3 * beat).fillRoundedRect(foe.x - (DISC_W / 2) * k, y - (DISC_H / 2 - 1) * k, DISC_W * k, (DISC_H - 2) * k, 5);
    }
    this.spark += dt * o.lit * (o.warn ? 3.2 : 1.1);
    while (this.spark >= 1) {
      this.spark -= 1;
      const i = Math.floor(Math.random() * o.lit), side = Math.random() < 0.5 ? -1 : 1;
      const z = this.s.add.sprite(foe.x + side * (30 + Math.random() * 7) * k, foe.y + (DISC_Y[i] + Math.random() * 6 - 3) * k, 'eggbosses').setScale(0.5 + Math.random() * 0.35).setDepth(foe.depth + 0.1).play('eb_fx_zap');
      z.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => z.destroy());
    }
  }
  destroy() { this.back.destroy(); this.top.destroy(); }
}

/** Een bliksem van a naar b, die een paar keer verspringt. */
function bolt(c: MachineCtx, a: Pt, b: Pt, wide: number, ms: number) {
  const g = c.scene.add.graphics().setDepth(DEPTH + 1).setBlendMode(ADD), n = 7;
  const draw = () => {
    g.clear();
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, off = i && i < n ? 7 : 0;
      return { x: a.x + (b.x - a.x) * t + Phaser.Math.FloatBetween(-off, off), y: a.y + (b.y - a.y) * t + Phaser.Math.FloatBetween(-off, off) };
    });
    for (const [w, col, al] of [[wide + 3, 0xffa02a, 0.55], [wide, 0xfff6c8, 1]]) {
      g.lineStyle(w, col, al).beginPath().moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.strokePath();
    }
  };
  draw();
  const again = c.scene.time.addEvent({ delay: 35, loop: true, callback: draw });
  c.scene.time.delayedCall(ms, () => { again.remove(); g.destroy(); });
}
/** Een schim van een vliegende schijf. */
function discGhost(c: MachineCtx, disc: Spr, tint: number) {
  const g = c.scene.add.sprite(disc.x, disc.y, 'eggbosses', disc.frame.name).setScale(disc.scaleX).setTint(tint).setAlpha(0.5).setDepth(DEPTH - 1);
  c.scene.tweens.add({ targets: g, alpha: 0, duration: 190, onComplete: () => g.destroy() });
}
/** Een schijf vliegt van a naar b, met schimmen achter zich aan. */
async function discTo(c: MachineCtx, disc: Spr, a: Pt, b: Pt, ms: number, o: { lift?: number; ease?: string; trail?: number } = {}) {
  let last = 0;
  await arc(c, disc, a, b, ms, o.lift ?? 0, o.ease ?? 'Quad.easeIn', () => {
    if (o.trail !== undefined && c.scene.time.now - last > 30) { last = c.scene.time.now; discGhost(c, disc, o.trail); }
  });
}
/** Gewoon mis: de held springt over de schijven heen (ontwijkt hij, dan doet dodgeFx dat). */
function hopOver(c: MachineCtx, ms: number) { void c.tween({ targets: c.hero, y: c.heroHome.y - 58, duration: ms, yoyo: true, ease: 'Quad.easeOut' }); }

/** Er gaan schijven aan (`from` t/m `to`): de Boost van je move schiet naar de Totem, een vonk per punt. `on` = nu brandt schijf `lit`. */
export async function discLight(c: MachineCtx, m: MachineDef, from: number, to: number, on: (lit: number) => void) {
  const all: Promise<void>[] = [];
  for (let lit = from; lit <= to; lit++) {
    all.push(discSpark(c, m, lit, () => on(lit)));
    if (lit < to) await c.wait(150);
  }
  await Promise.all(all);
  await c.wait(240);
}
async function discSpark(c: MachineCtx, m: MachineDef, lit: number, on: () => void) {
  const { scene } = c, to = at(c, m, 0, DISC_Y[lit - 1]), orb = scene.add.container(c.heroC.x, c.heroC.y, [
    scene.add.circle(0, 0, 9, 0xff9a2a, 0.4).setBlendMode(ADD), scene.add.circle(0, 0, 5, 0xffe14a, 0.9), scene.add.circle(0, 0, 2.5, 0xffffff)]).setDepth(DEPTH + 2);
  audio.sfx('spinrelease', { volume: 0.3, rate: 1.25 });
  let last = 0;
  await arc(c, orb, { ...c.heroC }, to, 300, 34, 'Sine.easeIn', () => {
    if (scene.time.now - last < 24) return;
    last = scene.time.now;
    const d = scene.add.circle(orb.x, orb.y, 3.5, 0xffc83a, 0.8).setDepth(DEPTH + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: d, scale: 0.2, alpha: 0, duration: 260, onComplete: () => d.destroy() });
  });
  orb.destroy();
  on();
  // (elke schijf een toon hoger: dit is Music Plant)
  audio.sfx((['note1', 'note2', 'note3'] as const)[lit - 1], { volume: 0.8 });
  audio.sfx('spikes', { volume: 0.25, rate: 1.3 });
  const flash = scene.add.ellipse(to.x, to.y, (DISC_W + 12) * m.scale, (DISC_H + 6) * m.scale, 0xffffff, 0.9).setDepth(DEPTH + 1).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scaleX: 1.5, scaleY: 1.9, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  for (const side of [-1, 1]) fx(c, to.x + side * 38 * m.scale, to.y, 'eb_fx_zap', 1.1);
  c.burst(to.x, to.y, 0xffc83a, 8);
}

/** De stroom valt uit: elke schijf die brandde dooft met een wolkje. */
export function discsOut(c: MachineCtx, m: MachineDef, lit: number) {
  audio.sfx('statdown', { volume: 0.5, rate: 0.85 });
  for (let i = 0; i < lit; i++) for (const side of [-1, 1]) {
    const p = at(c, m, side * 26, DISC_Y[i]), puff = c.scene.add.circle(p.x, p.y, 4, 0x9aa0b8, 0.8).setDepth(DEPTH + 1);
    c.scene.tweens.add({ targets: puff, x: p.x + side * 14, y: p.y - 16, scale: 2, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => puff.destroy() });
  }
}

/** Disc Throw: hij leunt naar achteren en gooit zijn bovenste schijf (die nog uit staat); de veer vonkt in het gat tot hij terug is. */
export async function discThrow(c: MachineCtx, m: MachineDef, lit: number) {
  const { scene, foe, home } = c, past = c.missed && !c.dodged;
  audio.sfx('spindash', { volume: 0.45 });
  await c.tween({ targets: foe, x: home.x + 7, duration: 170, ease: 'Quad.easeOut' });
  foe.play(`eb_${m.key}_throw${Math.min(2, lit)}`);
  const from = at(c, m, 0, DISC_Y[2]), slot = { x: home.x, y: from.y };
  const disc = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(m.scale).setDepth(DEPTH).play('eb_fx_disccold');
  void c.tween({ targets: foe, x: home.x, duration: 170, ease: 'Quad.easeOut' });
  audio.sfx('whoosh', { volume: 0.5, rate: 1.2 });
  const hit = past ? { x: c.heroC.x - 44, y: c.heroHome.y - 8 } : { ...c.heroC };
  if (past) scene.time.delayedCall(110, () => hopOver(c, 190));
  await discTo(c, disc, from, hit, 330, { lift: 10, trail: 0x9aa0c8 });
  if (!c.missed) {
    c.burst(hit.x, hit.y, 0xffffff, 10);
    audio.sfx('punch', { volume: 0.65 });
    scene.cameras.main.shake(110, 0.005);
  }
  c.strike();
  await discTo(c, disc, hit, slot, 460, { lift: 26, ease: 'Sine.easeInOut' });
  audio.sfx('spikes', { volume: 0.2 });
  disc.destroy();
}

/**
 * Feedback: hij slaat meteen terug. De schijven die branden schieten er één voor één uit, van boven naar beneden, en elke schijf geeft zijn
 * lading aan de held (daarna is hij donker). De laatste is de klap. Tegen een Guard ketsen ze af; ontwijkt hij, dan vliegen ze langs hem heen.
 */
export async function totemStrike(c: MachineCtx, m: MachineDef, lit: number) {
  const { scene, foe, home } = c, n = Phaser.Math.Clamp(lit, 2, 3), past = c.missed && !c.dodged, soft = c.missed || !!c.blocked;
  // de stroom loopt op: hij trilt steeds harder
  audio.sfx('beamcharge', { volume: 0.5, rate: 1.5 });
  const p = { t: 0 };
  await c.tween({ targets: p, t: 1, duration: 400, onUpdate: () => { foe.x = home.x + Math.sin(p.t * 70) * 3 * p.t; } });
  foe.x = home.x;
  if (past) scene.time.delayedCall(90, () => hopOver(c, 330));
  const fly = async (k: number) => {
    const slot = at(c, m, 0, DISC_Y[n - k]), last = k === n;
    const disc = scene.add.sprite(slot.x, slot.y, 'eggbosses').setScale(m.scale).setDepth(DEPTH).play('eb_fx_disc');
    const hit = c.missed ? { x: c.heroC.x - 50, y: past ? c.heroHome.y - 8 : c.heroC.y + (k - 2) * 8 } : { x: c.heroC.x + (c.blocked ? 22 : 4), y: c.heroC.y + (k - (n + 1) / 2) * 10 };
    audio.sfx('spinrelease', { volume: 0.5, rate: 0.85 + 0.15 * k });
    await discTo(c, disc, slot, hit, 210, { trail: 0xffb03a });
    // (de lading zit nu in de held)
    disc.play('eb_fx_disccold');
    if (!c.missed) {
      bolt(c, slot, hit, last ? 3 : 1.5, last ? 240 : 110);
      fx(c, hit.x, hit.y, 'eb_fx_zap', last ? 2 : 1.4);
      c.burst(hit.x, hit.y, 0xffe14a, last ? 14 : 6);
      audio.sfx(c.blocked ? 'shield' : 'punch', { volume: last ? 0.7 : 0.45, rate: 0.9 + 0.1 * k });
      if (!soft) scene.cameras.main.shake(last ? 260 : 90, last ? 0.01 : 0.004);
    }
    // de laatste schijf is de klap; tegen een Guard of bij een misser ziet hij de eerste al aankomen
    if (soft ? k === 1 : last) c.strike();
    if (last && !soft) { audio.sfx('rockethit', { volume: 0.55 }); fx(c, hit.x, hit.y, 'eb_fx_boom', 1.3); }
    // en met een boog terug op zijn plek (pas als de laatste ook weg is)
    const rest = { x: hit.x + (c.missed ? -24 : 26), y: hit.y - 26 };
    await discTo(c, disc, hit, rest, 150 + (n - k) * 130, { ease: 'Quad.easeOut' });
    await discTo(c, disc, rest, slot, 400, { lift: 30, ease: 'Sine.easeInOut' });
    return disc;
  };
  const all: Promise<Spr>[] = [];
  for (let k = 1; k <= n; k++) {
    foe.play(`eb_${m.key}_strike${n}_${k}`);
    all.push(fly(k));
    if (k < n) await c.wait(130);
  }
  const discs = await Promise.all(all);
  audio.sfx('spikes', { volume: 0.3 });
  foe.play(`eb_${m.key}_idle0`);
  for (const d of discs) d.destroy();
}

// ------------------------------------------------------------------ Roll the Dice (Egg Cube, regels in data/bossRules.ts)
/** Zo ver boven zijn voet (machine-pixels): het midden van de dichte doos, de kop van zijn veer, en het midden van het speelgoed daarop. */
const BOX_MID = 31, CAP_Y = -79, TOY_Y = -102;
/** Op deze kanten is de doos dicht (de andere hebben speelgoed op een veer). */
const boxed = (side: string) => side === 'shut' || side === 'shield';
/** Gewoon mis: de held springt eroverheen (ontwijkt hij, dan doet dodgeFx dat op het moment van de klap). */
const past = (c: MachineCtx) => c.missed && !c.dodged;
const hopLater = (c: MachineCtx, ms: number) => { if (past(c)) c.scene.time.delayedCall(ms, () => hopOver(c, 170)); };

/** Losse plaatjes van de kubus achter elkaar, elk zoveel ms. */
async function cubeShow(c: MachineCtx, m: MachineDef, frames: Array<[string, number]>) {
  c.foe.anims.stop();
  for (const [name, ms] of frames) { c.foe.setFrame(`eb_${m.key}_${name}`); await c.wait(ms); }
}
/** Zijn speelgoed is terug: de veer veert even na. */
async function springBack(c: MachineCtx, m: MachineDef, side: string) {
  audio.sfx('spring', { volume: 0.25, rate: 0.9 });
  await cubeShow(c, m, [[`in${side}_0`, 60], [`pop${side}_0`, 70]]);
}

/**
 * Hij rolt: zijn speelgoed zakt erin, de kleppen gaan dicht, en hij tolt door de lucht met bij elke kwartslag een andere kant voor. Met een
 * dreun ligt hij op zijn nieuwe kant (`land`), en die gaat meteen open. `sides` = de kanten die nu meedoen.
 */
export async function cubeRoll(c: MachineCtx, m: MachineDef, was: string, to: string, sides: readonly string[], land: () => void) {
  // (de dichte doos heeft geen eigen plaatje voor een lege veer: dat is gewoon de bom-kant)
  const front = (side: string) => (side === 'tossed' ? 'bomb' : side);
  const { scene, foe, home } = c, base = home.y - BOX_MID * m.scale, first = front(was), pick = Phaser.Utils.Array.GetRandom;
  if (!boxed(was)) {
    audio.sfx('spring', { volume: 0.2, rate: 0.7 });
    await cubeShow(c, m, [[`in${was}_0`, 45], [`in${was}_1`, 45], [`lid${was}_2`, 35], [`lid${was}_3`, 35]]);
  }
  foe.anims.stop();
  const second = pick(sides.filter(s => s !== first)), seen = [first, second, pick(sides.filter(s => s !== second && s !== front(to))), front(to)];
  // (deze plaatjes hebben hun anker in het midden van de doos, dus daar draait hij omheen)
  const die = (side: string, rad: number, up: number) => foe.setFrame(`eb_fx_die_${side}`).setRotation(rad).setPosition(home.x, base - up);
  audio.sfx('jump', { volume: 0.4, rate: 0.75 });
  c.burst(home.x, home.y - 2, 0xd8d0c0, 5);
  const p = { t: 0 };
  await c.tween({ targets: p, t: 1, duration: 430, onUpdate: () => { die(seen[Math.min(3, Math.floor(p.t * 4))], -Math.PI * 2 * p.t, Math.sin(p.t * Math.PI) * 54); } });
  die(front(to), 0, 0);
  land();
  audio.sfx('rockethit', { volume: 0.3 });
  scene.cameras.main.shake(110, 0.004);
  for (const dx of [-26, 26]) c.burst(home.x + dx, home.y - 3, 0xd8d0c0, 5);
  await c.tween({ targets: p, t: 0, duration: 130, onUpdate: () => { die(front(to), Math.sin(p.t * Math.PI) * 0.09, Math.sin(p.t * Math.PI) * 6); } });
  // (het plaatje en de plek in dezelfde stap: zijn anker gaat weer naar de voet)
  const open = cubeShow(c, m, boxed(to) ? [[`idle${to}_0`, 0]] : [[`lid${to}_3`, 30], [`lid${to}_2`, 30], [`in${to}_1`, 40]]);
  foe.setRotation(0).setPosition(home.x, home.y);
  await open;
  if (!boxed(to)) { audio.sfx('spring', { volume: 0.5 }); await cubeShow(c, m, [[`pop${to}_0`, 90]]); }
  sideGlint(c, m, to);
}
/** Een nieuwe kant laat zich even zien: een glans over het schild, een fonkeling op de stekels, de ogen van Eggman, een tik van de bom. */
function sideGlint(c: MachineCtx, m: MachineDef, side: string) {
  const { scene } = c;
  if (side === 'shield') {
    audio.sfx('shield', { volume: 0.35, rate: 1.15 });
    const mid = at(c, m, 0, -BOX_MID), g = scene.add.graphics().setDepth(DEPTH).setBlendMode(ADD), p = { t: 0 };
    scene.tweens.add({ targets: p, t: 1, duration: 380, ease: 'Quad.easeOut', onUpdate: () => {
      const w = (62 + 34 * p.t) * m.scale;
      g.clear().fillStyle(0x8ad8ff, 0.35 * (1 - p.t)).fillRoundedRect(mid.x - w / 2, mid.y - w / 2, w, w, 10).lineStyle(3, 0xc8f0ff, 1 - p.t).strokeRoundedRect(mid.x - w / 2, mid.y - w / 2, w, w, 10);
    }, onComplete: () => g.destroy() });
  } else if (side === 'spikes') {
    audio.sfx('spikes', { volume: 0.45 });
    for (const [i, [x, y]] of [[-19, -106], [1, -124], [19, -115]].entries()) scene.time.delayedCall(i * 70, () => { const q = at(c, m, x, y); fx(c, q.x, q.y, 'eb_fx_zap', 0.8); });
  } else if (side === 'open') {
    for (const x of [-4, 6]) {
      const q = at(c, m, x, -36), eye = scene.add.circle(q.x, q.y, 6, 0xffe14a, 0.9).setDepth(DEPTH).setBlendMode(ADD);
      scene.tweens.add({ targets: eye, scale: 2, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => eye.destroy() });
    }
  } else if (side === 'bomb') audio.sfx('timer', { volume: 0.5 });
}
/** Hij was een beurt kwijt, dus hij rolt niet: hij schommelt even en blijft op zijn kant liggen. */
export async function cubeStay(c: MachineCtx) {
  const { foe } = c, p = { t: 1 };
  audio.sfx('skid', { volume: 0.25, rate: 0.7 });
  await c.tween({ targets: p, t: 0, duration: 420, onUpdate: () => { foe.setRotation(Math.sin(p.t * Math.PI * 5) * 0.09 * p.t); } });
  foe.setRotation(0);
}

/** Schild-kant (en een veer waar de bom al af is): de doos gaat open en er schiet een raket uit. Een pijl wijst waar hij valt, en dan BOEM. */
export async function toyRocket(c: MachineCtx, m: MachineDef, side: string) {
  const { scene, foe } = c, lid = boxed(side);
  await cubeShow(c, m, lid ? [[`lid${side}_3`, 40], [`lid${side}_2`, 40], [`lid${side}_1`, 70]] : [[`in${side}_0`, 50], [`in${side}_1`, 70]]);
  // (hij komt achter de voorkant van de doos vandaan)
  const from = at(c, m, 0, -34), up = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(m.scale * 0.9).setDepth(foe.depth - 0.02).play('eb_fx_rocketup');
  audio.sfx('rocketup', { volume: 0.8 });
  await c.tween({ targets: up, y: -40, duration: 450, ease: 'Quad.easeIn' });
  up.destroy();
  await cubeShow(c, m, lid ? [[`lid${side}_2`, 40], [`lid${side}_3`, 40]] : [[`in${side}_0`, 50]]);
  foe.play(`eb_${m.key}_idle${side}`);
  const x = c.heroC.x - (past(c) ? 46 : 0), arrow = scene.add.sprite(x, c.heroHome.y - 4, 'eggbosses', 'eb_fx_arrow').setDepth(DEPTH);
  scene.tweens.add({ targets: arrow, alpha: 0, duration: 110, yoyo: true, repeat: 3 });
  audio.sfx('errorclick', { volume: 0.4 });
  await c.wait(460);
  arrow.destroy();
  const down = scene.add.sprite(x, -40, 'eggbosses').setScale(m.scale * 1.1).setDepth(DEPTH).play('eb_fx_rocket');
  hopLater(c, 150);
  await c.tween({ targets: down, y: c.heroHome.y - 10, duration: 300, ease: 'Quad.easeIn' });
  down.destroy();
  impact(c, x, c.heroHome.y - 22, true, 'rockethit');
  c.strike();
  await c.wait(300);
}

/** Vliegt in een bocht van a via b naar d; zijn neus (links op het plaatje) wijst steeds waar hij heen gaat. */
async function swoop(c: MachineCtx, s: Spr, a: Pt, b: Pt, d: Pt, ms: number, ease = 'Linear') {
  const p = { t: 0 };
  await c.tween({ targets: p, t: 1, duration: ms, ease, onUpdate: () => {
    const t = p.t, u = 1 - t;
    s.setPosition(u * u * a.x + 2 * u * t * b.x + t * t * d.x, u * u * a.y + 2 * u * t * b.y + t * t * d.y)
      .setRotation(Math.atan2(u * (b.y - a.y) + t * (d.y - b.y), u * (b.x - a.x) + t * (d.x - b.x)) - Math.PI);
  } });
}
/** Eggman-kant: het vliegtuigje stijgt op, duikt op de held af, vliegt links het beeld uit en landt van rechts weer op zijn veer. */
export async function toyPlane(c: MachineCtx, m: MachineDef, side: string) {
  const { scene, foe } = c, rest = at(c, m, -3, TOY_Y - 1), W = scene.scale.width, high: Pt = { x: rest.x + 10, y: rest.y - 14 };
  foe.anims.stop();
  foe.setFrame(`eb_${m.key}_off${side}_0`);
  const plane = scene.add.sprite(rest.x, rest.y, 'eggbosses').setScale(m.scale).setDepth(DEPTH).play('eb_fx_toyplane');
  plane.anims.timeScale = 1.8;
  audio.sfx('creamfly', { volume: 0.6, rate: 1.2 });
  await c.tween({ targets: plane, x: high.x, y: high.y, angle: 10, duration: 200, ease: 'Sine.easeOut' });
  const hit: Pt = { x: c.heroC.x - (past(c) ? 40 : 0) + (c.blocked ? 18 : 6), y: c.heroC.y + (past(c) ? 14 : 0) };
  audio.sfx('dash', { volume: 0.4 });
  hopLater(c, 210);
  await swoop(c, plane, high, { x: hit.x + 120, y: hit.y + 10 }, hit, 360, 'Quad.easeIn');
  if (!c.missed) {
    c.burst(hit.x, hit.y, 0xffffff, 10);
    audio.sfx('punch', { volume: 0.65 });
    scene.cameras.main.shake(110, 0.005);
  }
  c.strike();
  // tegen een Guard: hij tolt terug naar zijn veer
  if (c.blocked) await arc(c, plane, hit, rest, 560, 46, 'Sine.easeInOut', t => plane.setRotation(t * Math.PI * 4));
  else {
    await swoop(c, plane, hit, { x: hit.x - 80, y: hit.y + 6 }, { x: -50, y: hit.y - 90 }, 260);
    await c.wait(60);
    await swoop(c, plane, { x: W + 50, y: rest.y - 50 }, { x: rest.x + 60, y: rest.y - 40 }, rest, 420, 'Quad.easeOut');
  }
  plane.destroy();
  await springBack(c, m, side);
}

/** Stekel-kant: de veer schiet uit als een bokshandschoen, met de stekelbal voorop, en trekt zich weer in. */
export async function toyPunch(c: MachineCtx, m: MachineDef, side: string) {
  const { scene, foe } = c, k = m.scale, cap = at(c, m, 0, CAP_Y), rest = at(c, m, 0, TOY_Y);
  foe.anims.stop();
  foe.setFrame(`eb_${m.key}_off${side}_0`);
  const coils = Array.from({ length: 36 }, () => scene.add.sprite(0, 0, 'eggbosses', 'eb_fx_coil').setScale(k).setDepth(DEPTH - 0.1));
  const ball = scene.add.sprite(rest.x, rest.y, 'eggbosses', 'eb_fx_toyball').setScale(k).setDepth(DEPTH);
  // de ringen van de veer liggen op een rij tussen de doos en de bal (`sway` = hoe ver hij doorbuigt)
  let sway = 0;
  const spring = () => {
    const a = Math.atan2(ball.y - cap.y, ball.x - cap.x), far = Math.max(0, Math.hypot(ball.x - cap.x, ball.y - cap.y) - 17 * k), n = Math.min(coils.length, Math.round(far / (7 * k)));
    coils.forEach((s, i) => {
      const f = (i + 0.5) / Math.max(1, n), off = Math.sin(f * Math.PI) * sway;
      s.setVisible(i < n).setPosition(cap.x + Math.cos(a) * far * f - Math.sin(a) * off, cap.y + Math.sin(a) * far * f + Math.cos(a) * off).setRotation(a + Math.PI / 2);
    });
  };
  spring();
  audio.sfx('spring', { volume: 0.4, rate: 0.6 });
  await c.tween({ targets: ball, x: rest.x + 14, y: rest.y - 6, duration: 150, ease: 'Quad.easeOut', onUpdate: spring });
  const hit: Pt = { x: c.heroC.x + (past(c) ? -44 : c.blocked ? 26 : 8), y: past(c) ? c.heroHome.y - 12 : c.heroC.y };
  audio.sfx('spinrelease', { volume: 0.5 });
  hopLater(c, 40);
  await c.tween({ targets: ball, x: hit.x, y: hit.y, duration: 190, ease: 'Cubic.easeIn', onUpdate: spring });
  if (!c.missed) {
    c.burst(hit.x, hit.y, 0xffffff, 12);
    audio.sfx('punch', { volume: 0.7 });
    scene.cameras.main.shake(130, 0.006);
  }
  c.strike();
  await c.wait(80);
  const p = { t: 0 };
  await c.tween({ targets: p, t: 1, duration: 340, ease: 'Sine.easeInOut', onUpdate: () => {
    ball.setPosition(hit.x + (rest.x - hit.x) * p.t, hit.y + (rest.y - hit.y) * p.t);
    sway = Math.sin(p.t * Math.PI * 4) * 9 * (1 - p.t);
    spring();
  } });
  ball.destroy();
  coils.forEach(s => s.destroy());
  await springBack(c, m, side);
}

/** Zijn bom, voor je voeten: hij knippert steeds sneller, en erboven staat over hoeveel beurten hij afgaat ("!" = deze beurt). */
export class ToyBomb {
  static readonly SCALE = 0.62;
  readonly spr: Spr;
  /** een animatie heeft hem vast (de worp, de knal): dan geen teller */
  held = true;
  private t = 0;
  private tag?: Phaser.GameObjects.Container;
  /** `spot` = waar hij blijft liggen, zie bombSpot */
  constructor(private s: Phaser.Scene, readonly spot: Pt, depth: number) {
    this.spr = s.add.sprite(spot.x, spot.y, 'eggbosses').setScale(ToyBomb.SCALE).setDepth(depth).setVisible(false).play('eb_fx_toybomb');
  }
  /** `cold` = hij gaat straks niet af (Eggman is zijn beurt kwijt) */
  update(o: { left?: number; cold: boolean; show: boolean; dt: number }) {
    const { left } = o, word = this.held || left === undefined || o.cold ? '' : left > 0 ? `${left}` : '!';
    this.t += Math.min(50, o.dt) / 1000;
    if (word !== (this.tag?.name ?? '')) {
      this.tag?.destroy();
      this.tag = undefined;
      if (word) {
        this.tag = wordTag(this.s, word, left! > 1 ? '#ffb03a' : '#ff5a3a').setPosition(this.spot.x, this.spot.y - 30).setDepth(21).setScale(0.5).setName(word);
        this.s.tweens.add({ targets: this.tag, scale: { from: 0.5, to: 1 }, duration: 200, ease: 'Back.easeOut' });
      }
    }
    // (gaat met de interface mee weg, zie BattleScene.update)
    this.tag?.setVisible(o.show).setAlpha(this.s.cameras.getCamera('hud')?.alpha ?? 1);
    if (this.held) return;
    this.spr.setVisible(o.show);
    const beat = Math.sin(this.t * Math.PI * 2 * (left === 0 ? 4 : left === 1 ? 1.8 : 0.9));
    if (beat > 0.35 && !o.cold) this.spr.setTint(0xff8a6a); else this.spr.clearTint();
    this.spr.setScale(ToyBomb.SCALE * (1 + (left === 0 && !o.cold ? 0.06 * beat : 0)));
  }
  destroy() { this.spr.destroy(); this.tag?.destroy(); this.tag = undefined; }
}
/** De plek voor de voeten van de held waar zijn bom blijft liggen (het midden van de bom): ver genoeg weg voor Tails, die naar voren leunt, en voor het puin om Silver. */
export const bombSpot = (hero: Pt): Pt => ({ x: hero.x + 55, y: hero.y + 3 - 21 * ToyBomb.SCALE });

/** Bom-kant: de veer spant zich en gooit de bom op de held; hij stuitert van je af en blijft voor je voeten liggen (`land`). */
export async function toyToss(c: MachineCtx, m: MachineDef, bomb: ToyBomb, land: () => void) {
  const { scene, foe } = c, rest = at(c, m, 0, TOY_Y), s = bomb.spr, small = ToyBomb.SCALE;
  await cubeShow(c, m, [['inbomb_0', 140]]);
  foe.setFrame(`eb_${m.key}_poptossed_0`);
  s.setPosition(rest.x, rest.y).setScale(m.scale).setVisible(true);
  audio.sfx('spring', { volume: 0.6 });
  scene.time.delayedCall(110, () => { if (foe.active) foe.play(`eb_${m.key}_idletossed`); });
  const hit: Pt = { x: c.heroC.x + (past(c) ? -44 : c.blocked ? 22 : 4), y: past(c) ? c.heroHome.y - 14 : c.heroC.y - 8 };
  hopLater(c, 250);
  await arc(c, s, rest, hit, 420, 44, 'Sine.easeIn', t => { s.setRotation(-t * Math.PI * 2).setScale(m.scale + (small - m.scale) * t); });
  if (!c.missed) {
    c.burst(hit.x, hit.y, 0xffffff, 10);
    audio.sfx('punch', { volume: 0.65, rate: 0.9 });
    scene.cameras.main.shake(110, 0.005);
  }
  c.strike();
  await arc(c, s, hit, bomb.spot, 320, 34, 'Sine.easeIn', t => { s.setRotation(t * Math.PI * 2); });
  c.burst(bomb.spot.x, bomb.spot.y + 12, 0xd8d0c0, 4);
  audio.sfx('punch', { volume: 0.3, rate: 0.7 });
  await arc(c, s, bomb.spot, bomb.spot, 150, 9);
  s.setRotation(0).setPosition(bomb.spot.x, bomb.spot.y);
  audio.sfx('timer', { volume: 0.5 });
  bomb.held = false;
  land();
  await c.wait(250);
}
/** Zijn bom gaat af: Eggman lacht, de bom zwelt op, en BOEM. */
export async function toyBlast(c: MachineCtx, m: MachineDef, side: string, bomb?: ToyBomb) {
  const { scene, foe } = c, o = bomb ? bomb.spot : bombSpot(c.heroHome);
  foe.play({ key: `eb_${m.key}_laugh${side}`, repeat: -1 });
  hopLater(c, 330);
  audio.sfx('timer', { volume: 0.6, rate: 1.4 });
  if (bomb) {
    bomb.held = true;
    const p = { t: 0 };
    await c.tween({ targets: p, t: 1, duration: 480, ease: 'Quad.easeIn', onUpdate: () => {
      bomb.spr.setScale(ToyBomb.SCALE * (1 + 0.6 * p.t));
      if (Math.floor(p.t * 9) % 2) bomb.spr.setTintFill(0xffffff); else bomb.spr.setTint(0xff6a4a);
    } });
    bomb.spr.setVisible(false).clearTint();
  } else await c.wait(480);
  audio.sfx('bigexplosion', { volume: 0.7 });
  scene.cameras.main.shake(380, 0.014);
  const flash = scene.add.circle(o.x, o.y, 34, 0xfff6c8, 0.95).setDepth(DEPTH + 2).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scale: 2.4, alpha: 0, duration: 280, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  fx(c, o.x - 6, o.y - 14, 'eb_fx_boom', 2.2);
  for (const [i, [x, y]] of [[-44, -22], [30, -34], [-14, -54], [36, 2]].entries()) scene.time.delayedCall(70 + i * 60, () => fx(c, o.x + x, o.y + y, 'eb_fx_pop', 1.4));
  c.strike();
  await c.wait(480);
}
/** Eggman was zijn beurt kwijt, dus niemand drukt op de knop: de lont dooft en de bom verdwijnt in rook. */
export async function toyDud(c: MachineCtx, bomb: ToyBomb) {
  bomb.held = true;
  bomb.spr.anims.stop();
  bomb.spr.setTint(0x8a8a9a);
  audio.sfx('statdown', { volume: 0.4 });
  for (let i = 0; i < 6; i++) c.scene.time.delayedCall(i * 60, () => {
    const puff = c.scene.add.circle(bomb.spot.x + Phaser.Math.Between(-10, 10), bomb.spot.y - 12, Phaser.Math.Between(3, 6), i % 2 ? 0x8a8a98 : 0xc8c8d4, 0.85).setDepth(DEPTH);
    c.scene.tweens.add({ targets: puff, y: puff.y - Phaser.Math.Between(18, 34), scale: 1.8, alpha: 0, duration: 520, ease: 'Sine.easeOut', onComplete: () => puff.destroy() });
  });
  await c.tween({ targets: bomb.spr, alpha: 0, duration: 420, delay: 220 });
}

// ------------------------------------------------------------------ Frost Wheels (Egg Chaser, regels in data/bossRules.ts)
/** Het midden van zijn wielen vanaf zijn voet (machine-pixels, dezelfde als WHEEL_X in build.py), en hun straal. */
const WHEEL_X = 68, WHEEL_R = 16;
/** Zo ver boven zijn voet ligt de stekelbal in de klauwen als zijn cabine is omgerold. */
const MACE_Y = -61;
const between = Phaser.Math.FloatBetween;
/** Een klodder sneeuw: vliegt weg met snelheid (vx, vy) in pixels per seconde, en valt weer neer. */
function fling(s: Phaser.Scene, x: number, y: number, vx: number, vy: number, o: { r?: number; ms?: number; depth?: number } = {}) {
  const p = s.add.circle(x, y, o.r ?? between(1, 2.6), Math.random() < 0.6 ? 0xffffff : 0xb4dcff).setDepth(o.depth ?? DEPTH), k = { t: 0 }, ms = o.ms ?? 420;
  s.tweens.add({ targets: k, t: 1, duration: ms, onUpdate: () => {
    const t = (k.t * ms) / 1000;
    p.setPosition(x + vx * t, y + vy * t + 170 * t * t).setAlpha(k.t < 0.6 ? 1 : (1 - k.t) / 0.4);
  }, onComplete: () => p.destroy() });
}
/** Een golf sneeuw die over iemand heen slaat, met de rijrichting mee (naar links). */
function snowWave(s: Phaser.Scene, x: number, floor: number, n: number) {
  for (let i = 0; i < n; i++) fling(s, x + between(0, 34), floor - between(0, 10), between(-190, -20), between(-230, -70), { r: between(1.5, 5), ms: between(380, 640), depth: DEPTH + 1 });
}
/** Een klap van ijs: scherven alle kanten op, en een witte flits. */
function iceBurst(s: Phaser.Scene, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + between(-0.2, 0.2), far = between(26, 48), len = between(5, 10);
    const p = s.add.triangle(x, y, 0, -2, len, 0, 0, 2, [0xffffff, 0x9ad8ff, 0x5ab4ff][i % 3]).setOrigin(0, 0).setRotation(a).setDepth(DEPTH + 2);
    s.tweens.add({ targets: p, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far, alpha: { value: 0, ease: 'Quad.easeIn' }, duration: between(300, 460), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
  const flash = s.add.circle(x, y, 12, 0xd8f2ff, 0.9).setDepth(DEPTH + 1).setBlendMode(ADD);
  s.tweens.add({ targets: flash, scale: 2.4, alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
}

/**
 * De Egg Chaser elk frame: zijn wielen slingeren sneeuw naar achteren, hoe harder hij rijdt hoe meer. Bij zijn laatste schild draaien ze harder en
 * hangt er ijskoude mist om heen; is hij verdoofd, dan staan ze stil.
 */
export class WheelSnow {
  private mist: Phaser.GameObjects.Graphics;
  private t = 0;
  private due = 0;
  private lastX?: number;
  private foe?: Spr;
  constructor(private s: Phaser.Scene) { this.mist = s.add.graphics().setBlendMode(ADD); }
  update(foe: Spr, o: { ice: boolean; stuck: boolean; idle: boolean; show: boolean; dt: number }) {
    const dt = Math.min(50, o.dt) / 1000, k = foe.scaleX, dx = foe.x - (this.lastX ?? foe.x);
    this.lastX = foe.x;
    this.t += dt;
    this.mist.clear();
    this.foe = foe;
    foe.anims.timeScale = o.idle ? (o.stuck ? 0 : o.ice ? 1.8 : 1) : 1;
    if (!o.show || !dt) return;
    // (steigert hij, dan staat alleen zijn achterwiel nog op de grond)
    const lean = foe.rotation, wheel = (side: number): Pt => ({ x: foe.x + side * WHEEL_X * k * Math.cos(lean), y: foe.y + side * WHEEL_X * k * Math.sin(lean) });
    const sides = lean > 0.04 ? [1] : [-1, 1];
    if (o.ice) {
      this.mist.setDepth(foe.depth + 0.05);
      for (const side of [-1, 1]) {
        const w = wheel(side), beat = 0.5 + 0.5 * Math.sin(this.t * 3 + side);
        for (const [grow, a] of [[18, 0.1], [8, 0.14]]) this.mist.fillStyle(0x7accff, a * (0.6 + 0.4 * beat)).fillCircle(w.x, w.y - WHEEL_R * k, (WHEEL_R + grow) * k);
      }
    }
    if (o.stuck) return;
    // (een sprong naar de andere kant van het beeld is geen rijden)
    const speed = Math.abs(dx) > 150 ? 0 : Math.abs(dx) / dt, revs = !o.idle && speed < 40, back = speed > 40 && dx > 0 ? -1 : 1;
    this.due += dt * (o.idle ? (o.ice ? 26 : 13) : revs ? 60 : Math.min(150, speed * 0.16)) * (o.ice ? 1.3 : 1);
    while (this.due >= 1) {
      this.due -= 1;
      const w = wheel(Phaser.Utils.Array.GetRandom(sides)), hard = o.idle ? 1 : 1.9;
      fling(this.s, w.x + back * between(4, 12) * k, w.y - between(0, 4), back * between(30, 95) * hard, -between(40, 95) * hard, { r: between(1, o.idle ? 2.4 : 3.6), depth: foe.depth + 0.1 });
    }
  }
  // (de volgende vijand gebruikt dezelfde sprite: zijn tempo weer gewoon)
  destroy() { this.mist.destroy(); if (this.foe?.anims) this.foe.anims.timeScale = 1; }
}

/** Steigeren: hij staat onder deze hoek op zijn achterwiel (rechts), dat op (x, y) op de grond staat. */
function rear(c: MachineCtx, m: MachineDef, x: number, y: number, rad: number) {
  const w = WHEEL_X * m.scale, r = WHEEL_R * m.scale;
  c.foe.setRotation(rad).setPosition(x + w - w * Math.cos(rad) - r * Math.sin(rad), y - r - w * Math.sin(rad) + r * Math.cos(rad));
}
/** Remmen: hij duikt op zijn voorwielen en schuift een berg sneeuw voor zich uit. */
async function brake(c: MachineCtx) {
  audio.sfx('skid', { volume: 0.35 });
  for (let i = 0; i < 16; i++) fling(c.scene, c.foe.x - WHEEL_X - between(6, 20), c.home.y - between(0, 4), between(-150, -30), between(-130, -40), { r: between(1.5, 3.6), depth: c.foe.depth + 0.1 });
  await c.tween({ targets: c.foe, rotation: -0.05, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
  c.foe.setRotation(0);
}

/** Het begin van het gevecht: hij komt van rechts aangereden en remt vlak voor zijn plek. */
export async function chaserEnter(c: MachineCtx, m: MachineDef) {
  const { foe, home } = c;
  foe.play(`eb_${m.key}_spin`).setPosition(c.scene.scale.width + 110, home.y);
  audio.sfx('dash', { volume: 0.5 });
  await c.tween({ targets: foe, x: home.x, duration: 640, ease: 'Cubic.easeOut' });
  await brake(c);
  idle(c, m);
}

/**
 * Wheel Rush: hij steigert, zijn achterwiel vreet zich in de sneeuw, en dan raast hij over de held heen: links het beeld uit en rechts weer
 * binnen. Tegen een Guard stuitert hij terug. `ice` = zijn laatste schild: bevroren wielen.
 */
export async function wheelRush(c: MachineCtx, m: MachineDef, ice: boolean) {
  const { scene, foe, home } = c, depth = foe.depth, W = scene.scale.width, floor = c.heroHome.y + 2, spin = `eb_${m.key}_spin${ice ? 'ice' : ''}`, p = { t: 0 };
  foe.play(spin).setDepth(DEPTH);
  audio.sfx('spindash', { volume: 0.55, rate: ice ? 1.2 : 1 });
  await c.tween({ targets: p, t: 1, duration: 260, ease: 'Back.easeOut', onUpdate: () => rear(c, m, home.x, home.y, 0.26 * p.t) });
  await c.tween({ targets: p, t: 1.12, duration: 60, yoyo: true, repeat: 1, onUpdate: () => rear(c, m, home.x, home.y, 0.26 * p.t) });
  audio.sfx('dash', { volume: 0.65 });
  const hit: Pt = { x: c.heroC.x + (c.blocked ? 100 : 90) * m.scale, y: floor }, ms = ice ? 250 : 290;
  // (gewoon mis: de held springt over de hele machine heen)
  if (past(c)) scene.time.delayedCall(ms - 130, () => void c.tween({ targets: c.hero, y: c.heroHome.y - 94, duration: 230, yoyo: true, ease: 'Quad.easeOut' }));
  p.t = 0;
  await c.tween({ targets: p, t: 1, duration: ms, ease: 'Quad.easeIn', onUpdate: () => rear(c, m, home.x + (hit.x - home.x) * p.t, home.y + (hit.y - home.y) * p.t - Math.sin(p.t * Math.PI) * 16, 0.26 * Math.max(0, 1 - p.t * 1.5)) });
  foe.setRotation(0).setPosition(hit.x, hit.y);
  if (!c.missed) {
    c.burst(c.heroC.x, c.heroC.y, 0xffffff, 12);
    audio.sfx(c.blocked ? 'shield' : 'punch', { volume: 0.7 });
    if (!c.blocked) { snowWave(scene, c.heroC.x - 6, floor, ice ? 34 : 24); audio.sfx('freeze', { volume: 0.4, rate: 1.25 }); }
    scene.cameras.main.shake(190, 0.008);
  }
  c.strike();
  if (c.blocked) {
    // tegen een Guard aan: hij stuitert op, en rijdt achteruit terug
    await arc(c, foe, hit, { x: hit.x + 44, y: hit.y }, 240, 24, 'Quad.easeOut', t => foe.setRotation(0.16 * Math.sin(t * Math.PI)));
    foe.setRotation(0).playReverse(spin);
    await arc(c, foe, { x: foe.x, y: foe.y }, home, 520, 14, 'Sine.easeInOut');
  } else {
    await c.tween({ targets: foe, x: -110, duration: 260 });
    foe.setDepth(depth).setPosition(W + 110, home.y);
    await c.wait(120);
    audio.sfx('dash', { volume: 0.4 });
    await c.tween({ targets: foe, x: home.x, duration: 460, ease: 'Cubic.easeOut' });
    await brake(c);
  }
  foe.setRotation(0).setPosition(home.x, home.y).setDepth(depth);
}

/**
 * Spiked Ball, zoals in Sonic Advance 3: zijn cabine rolt om, de stekelbal komt boven in de klauwen, schiet aan zijn ketting naar de held en
 * wordt weer ingehaald. `ice` = zijn laatste schild: de bal en de ketting zijn bevroren.
 */
export async function maceShot(c: MachineCtx, m: MachineDef, ice: boolean) {
  const { scene, foe } = c, look = ice ? 'ice' : '', rest = at(c, m, 0, MACE_Y), root = at(c, m, 0, MACE_Y + 6);
  const show = async (name: string, ms: number) => { foe.setFrame(`eb_${m.key}_${name}`); await c.wait(ms); };
  const click = (n: number) => audio.sfx('cursormove', { volume: 0.55, rate: 0.7 + n * 0.15 });
  foe.anims.stop();
  click(0); await show(`turn${look}_0`, 85);
  click(1); await show(`turn${look}_1`, 95);
  foe.setFrame(`eb_${m.key}_claw${look}_0`);
  // (de bal ligt achter de klauwen, en komt er bij het schot voor)
  const ball = scene.add.sprite(rest.x, rest.y, 'eggbosses', ice ? 'eb_fx_iceball' : 'eb_fx_spikeball').setScale(m.scale).setDepth(foe.depth - 0.02);
  const links = Array.from({ length: 24 }, () => scene.add.sprite(0, 0, 'eggbosses', ice ? 'eb_fx_icelink' : 'eb_fx_macelink').setScale(m.scale).setVisible(false));
  // de ketting: kleine ringen tussen de klauwen en de bal (`sag` = hoe ver hij doorhangt)
  let sag = 0, frost = 0;
  const chain = () => {
    const far = Math.hypot(ball.x - root.x, ball.y - root.y), n = Math.min(links.length, Math.floor(Math.max(0, far - 14) / 11));
    links.forEach((s, i) => {
      const t = (i + 0.5) / Math.max(1, n), x = root.x + (ball.x - root.x) * t * (1 - 10 / Math.max(20, far));
      s.setVisible(i < n).setPosition(x, root.y + (ball.y - root.y) * t * (1 - 10 / Math.max(20, far)) + Math.sin(t * Math.PI) * sag).setDepth(t * far < 26 ? foe.depth - 0.03 : DEPTH - 0.1);
    });
  };
  click(2);
  await c.tween({ targets: ball, y: rest.y - 9, duration: 150, ease: 'Back.easeOut' });
  await c.tween({ targets: ball, x: rest.x + 5, y: rest.y - 5, angle: 14, duration: 120, ease: 'Quad.easeOut' });
  // (gewoon mis: de ketting is net te kort, en de bal ploft vlak voor de held in de sneeuw)
  const short = past(c), hit: Pt = { x: c.heroC.x + (short ? 44 : c.blocked ? 24 : 8), y: short ? c.heroHome.y - 9 : c.heroC.y };
  audio.sfx('spinrelease', { volume: 0.6 });
  audio.sfx('whoosh', { volume: 0.5, rate: 1.2 });
  ball.setDepth(DEPTH);
  hopLater(c, 60);
  await c.tween({ targets: ball, x: hit.x, y: hit.y, angle: -200, duration: ice ? 200 : 230, ease: 'Quad.easeIn', onUpdate: () => {
    chain();
    if (scene.time.now - frost < 18) return;
    frost = scene.time.now;
    const d = scene.add.circle(ball.x + between(-6, 6), ball.y + between(-6, 6), between(2, 4), ice ? 0x7accff : 0xffffff, 0.8).setDepth(DEPTH - 0.2);
    scene.tweens.add({ targets: d, y: d.y + between(4, 16), scale: 0.3, alpha: 0, duration: 340, onComplete: () => d.destroy() });
  } });
  if (!c.missed) {
    iceBurst(scene, hit.x, hit.y, c.blocked ? 6 : ice ? 16 : 12);
    audio.sfx(c.blocked ? 'shield' : 'punch', { volume: 0.7 });
    if (!c.blocked) audio.sfx('freeze', { volume: 0.45, rate: 1.1 });
    scene.cameras.main.shake(150, 0.007);
  } else if (short) {
    for (let i = 0; i < 16; i++) fling(scene, hit.x + between(-9, 9), hit.y + 6, between(-80, 80), between(-150, -50), { r: between(1.5, 3.6), depth: DEPTH + 1 });
    audio.sfx('rockethit', { volume: 0.4 });
  }
  c.strike();
  // de ketting staat even strak, en dan haalt hij hem weer in
  const from: Pt = { x: hit.x, y: hit.y };
  if (c.blocked) await arc(c, ball, from, { x: hit.x + 40, y: hit.y - 10 }, 200, 26, 'Quad.easeOut', () => { sag = Math.min(14, sag + 2); chain(); });
  else await c.tween({ targets: ball, x: hit.x + 3, duration: 35, yoyo: true, repeat: 1, onUpdate: chain });
  audio.sfx('speedup', { volume: 0.25, rate: 1.4 });
  await arc(c, ball, { x: ball.x, y: ball.y }, { x: rest.x, y: rest.y }, 330, 18, 'Sine.easeInOut', t => { sag = 16 * Math.sin(t * Math.PI); ball.setAngle(-200 * (1 - t)); chain(); });
  links.forEach(s => s.destroy());
  ball.setDepth(foe.depth - 0.02).setPosition(rest.x, rest.y + 2 * m.scale);
  audio.sfx('rockethit', { volume: 0.3 });
  await show(`claw${look}_1`, 70);
  ball.destroy();
  click(1); await show(`turn${look}_1`, 80);
  click(0); await show(`turn${look}_0`, 80);
}

/** Kapot: zijn wielen schieten eraf en rollen het beeld uit, het linker vlak langs de held (`look` 'ice' = bevroren wielen). */
function looseWheels(c: MachineCtx, m: MachineDef, look: string) {
  const { scene, foe } = c;
  for (const side of [-1, 1]) {
    const w = scene.add.sprite(foe.x + side * WHEEL_X * m.scale, foe.y - WHEEL_R * m.scale, 'eggbosses').setScale(m.scale).setDepth(c.hero.depth - 0.1);
    if (side < 0) w.play(`eb_fx_wheel${look}`); else w.playReverse(`eb_fx_wheel${look}`);
    const floor = (side < 0 ? c.heroHome.y - 4 : c.home.y) - WHEEL_R * m.scale, x0 = w.x, y0 = w.y, far = side < 0 ? x0 + 60 : scene.scale.width + 60 - x0, k = { t: 0 };
    // (een paar stuiters, elke keer lager)
    scene.tweens.add({ targets: k, t: 1, duration: side < 0 ? 1500 : 620, onUpdate: () => {
      const hop = Math.abs(Math.cos(Math.min(1, k.t * 1.25) * Math.PI * 2.5)) * 34 * Math.max(0, 1 - k.t * 1.25);
      w.setPosition(x0 + side * far * k.t, Math.min(floor, y0 + (floor - y0) * Math.min(1, k.t * 4)) - hop);
    }, onComplete: () => w.destroy() });
  }
}

// ------------------------------------------------------------------ Bombing Run (Aero Egg, regels in data/bossRules.ts)
/** Vanaf zijn voet (machine-pixels): het midden van zijn romp, zijn bommenruim, en het punt waar zijn staart aan vastzit. */
const AERO_MID = -23.5, BAY: Pt = { x: -24.5, y: -27 }, TAIL_ROOT: Pt = { x: -24, y: -30 };
/** Waar de drie ballen en de schedel hangen als hij stil in de lucht hangt (vanaf TAIL_ROOT), en hoe stijf elk stuk op zijn plek blijft. */
const TAIL_REST: Pt[] = [{ x: 16.5, y: 0 }, { x: 33.5, y: -2 }, { x: 50.5, y: -2 }, { x: 60.5, y: 14.5 }];
const TAIL_GAP = [16.5, 17, 17, 19.3], TAIL_FAR = [0.27, 0.54, 0.81, 1], TAIL_PULL = [24, 19, 15, 12];
/** Neergestort: zo ver zakt hij door tot zijn buik op zijn platform ligt (machine-pixels), en hoe scheef. */
const AERO_WRECK = 25;
export const AERO_TILT = -0.1;
/** Waar hij hangt als hij buiten bereik is: rechts naast zijn HP-vak, met Eggman net onder de knoppen bovenin. */
export const AERO_SKY: Pt = { x: 240, y: 102 };

/** In het gevecht vliegt hij zonder staart (die hangt er los achteraan, zie AeroTail): dus zijn eigen rust-animatie. */
const aeroIdle = (c: MachineCtx, m: MachineDef) => c.foe.play(`eb_${m.key}_idlebody`);
/** Een rookwolkje dat opstijgt en vervaagt. */
function smoke(s: Phaser.Scene, x: number, y: number, depth: number, dark = Math.random() < 0.6) {
  const p = s.add.circle(x, y, between(3, 6), dark ? 0x3a3a46 : 0x8a8a98, 0.85).setDepth(depth);
  s.tweens.add({ targets: p, x: x + between(-8, 8), y: y - between(18, 36), scale: 1.8, alpha: 0, duration: 640, ease: 'Sine.easeOut', onComplete: () => p.destroy() });
}
/** Een los stuk vliegt weg met snelheid (vx, vy) in pixels per seconde, stuitert op `floor`, en vervaagt. */
function tumble(s: Phaser.Scene, o: Spr, vx: number, vy: number, floor: number, spin: number, ms = 1300) {
  const k = { t: 0 };
  let was = 0, { x, y, rotation: rad } = o;
  s.tweens.add({ targets: k, t: 1, duration: ms, onUpdate: () => {
    for (let left = ((k.t - was) * ms) / 1000; left > 0; left -= 0.016) {
      const h = Math.min(left, 0.016);
      vy += 640 * h; x += vx * h; y += vy * h; rad += spin * h;
      if (y > floor && vy > 0) { y = floor; vy *= -0.5; vx *= 0.75; spin *= 0.6; }
    }
    was = k.t;
    o.setPosition(x, y).setRotation(rad).setAlpha(k.t < 0.75 ? 1 : (1 - k.t) * 4);
  }, onComplete: () => o.destroy() });
}

/**
 * Zijn staart elk frame: drie ballen en een schedel die achter hem aan slingeren, waar hij ook heen vliegt (in een team-move film achter zijn stand-in).
 * Elk stuk trekt naar zijn plek, het laatste het slapst, en blijft dicht bij het stuk ervoor.
 */
export class AeroTail {
  private parts: Spr[];
  private spot: Pt[] = [];
  private speed: Pt[] = TAIL_REST.map(() => ({ x: 0, y: 0 }));
  private root: Pt = { x: 0, y: 0 };
  private t = 0;
  private gone = false;
  /** een aanval zwaait hem rond zijn vaste punt: de hoek van de schedel, hoe ver weg, en hoeveel de ballen voorlopen op de schedel */
  aim?: { a: number; far: number; lead: number };
  /** neergestort: hij ligt slap op de grond, op deze hoogte */
  floor?: number;
  constructor(private s: Phaser.Scene) {
    this.parts = TAIL_REST.map((_, i) => s.add.sprite(0, 0, 'eggbosses', i < 3 ? 'eb_fx_aeroball' : 'eb_fx_aerotip').setVisible(false));
  }
  /** Waar de schedel nu hangt, gezien vanaf zijn vaste punt (daar begint een zwaai). */
  grip() {
    const p = this.spot[3] ?? { x: this.root.x + 60, y: this.root.y };
    return { a: Math.atan2(p.y - this.root.y, p.x - this.root.x), far: Math.hypot(p.x - this.root.x, p.y - this.root.y) };
  }
  update(foe: Spr, o: { show: boolean; dt: number }) {
    const kx = foe.scaleX, k = foe.scaleY, cos = Math.cos(foe.rotation), sin = Math.sin(foe.rotation), dt = Math.min(50, o.dt) / 1000;
    const turn = (x: number, y: number): Pt => ({ x: x * kx * cos - y * k * sin, y: x * kx * sin + y * k * cos });
    const r = turn(TAIL_ROOT.x, TAIL_ROOT.y), root = { x: foe.x + r.x, y: foe.y + r.y }, aim = this.aim;
    this.t += dt;
    const goal = TAIL_REST.map((p, i) => {
      if (aim) { const f = TAIL_FAR[i], a = aim.a + aim.lead * (1 - f); return { x: root.x + Math.cos(a) * aim.far * f, y: root.y + Math.sin(a) * aim.far * f }; }
      const w = 0.19 * Math.sin((this.t * Math.PI * 2) / 1.4 - (i * Math.PI) / 4), q = turn(p.x * Math.cos(w) - p.y * Math.sin(w), p.x * Math.sin(w) + p.y * Math.cos(w));
      return { x: root.x + q.x, y: root.y + q.y };
    });
    // (net verschenen, of in één sprong naar de andere kant van het beeld: meteen op zijn plek)
    const fresh = !this.spot.length || Math.hypot(root.x - this.root.x, root.y - this.root.y) > 110;
    this.root = root;
    if (fresh) { this.spot = goal; this.speed = goal.map(() => ({ x: 0, y: 0 })); }
    else if (aim) { if (dt) this.speed = goal.map((g, i) => ({ x: (g.x - this.spot[i].x) / dt, y: (g.y - this.spot[i].y) / dt })); this.spot = goal; }
    else if (dt) for (let n = Math.ceil(dt / 0.008), h = dt / n; n > 0; n--) this.swing(goal, h, k);
    const white = foe.frame.name.endsWith('hurtbody_0'), tint = foe.frame.name.includes('deadbody') ? 0x737373 : foe.frame.name.includes('kobody') ? 0xb2b2b2 : foe.tintTopLeft;
    this.parts.forEach((p, i) => {
      p.setVisible(o.show && !this.gone);
      if (!p.visible) return;
      if (i === 3) p.setFrame(aim ? 'eb_fx_aeroskull' : 'eb_fx_aerotip');
      p.setPosition(this.spot[i].x, this.spot[i].y).setScale(kx < 0 ? -k : k, k).setAlpha(foe.alpha).setDepth(foe.depth - 0.02 - i * 0.002).setTint(white ? 0xffffff : tint);
      p.tintFill = white || foe.tintFill;
    });
  }
  private swing(goal: Pt[], h: number, k: number) {
    let prev = this.root;
    goal.forEach((g, i) => {
      const p = this.spot[i], v = this.speed[i], w = TAIL_PULL[i], limp = this.floor !== undefined, slow = Math.exp(-(limp ? 3 : 0.7 * w) * h);
      v.x = (v.x + (limp ? 0 : (g.x - p.x) * w * w) * h) * slow;
      v.y = (v.y + (limp ? 900 : (g.y - p.y) * w * w) * h) * slow;
      let x = p.x + v.x * h, y = p.y + v.y * h;
      const dx = x - prev.x, dy = y - prev.y, d = Math.hypot(dx, dy) || 1, gap = TAIL_GAP[i] * k, f = Phaser.Math.Clamp(d, gap * 0.7, gap * 1.15) / d;
      x = prev.x + dx * f; y = prev.y + dy * f;
      const low = limp ? this.floor! - (i === 3 ? 13 : 9) * k : Infinity;
      if (y > low) { y = low; x = p.x + (x - p.x) * 0.6; }
      this.speed[i] = { x: (x - p.x) / h, y: (y - p.y) / h };
      prev = this.spot[i] = { x, y };
    });
  }
  /** Kapot: de ballen en de schedel breken los en stuiteren weg over de grond. */
  scatter(floor: number) {
    for (const [i, p] of this.parts.entries()) if (p.visible) {
      const o = this.s.add.sprite(p.x, p.y, 'eggbosses', p.frame.name).setScale(p.scaleX, p.scaleY).setDepth(DEPTH - 0.1).setTint(0xb2b2b2);
      tumble(this.s, o, 26 + i * 22 + between(-10, 10), -between(150, 250), floor - (i === 3 ? 13 : 9) * p.scaleY, between(4, 9));
    }
    this.gone = true;
    this.parts.forEach(p => p.setVisible(false));
  }
  destroy() { this.parts.forEach(p => p.destroy()); this.parts = []; }
}

/** Hij hangt met het midden van zijn romp op x; `way` -1 = met zijn rug naar je team (halverwege een draai zit hij ertussenin). */
const aeroPut = (c: MachineCtx, m: MachineDef, x: number, y: number, way = 1, rad = 0) => c.foe.setScale(way * m.scale, m.scale).setRotation(rad).setPosition(x - AERO_MID * way * m.scale, y);
/** Hij vliegt in een bocht van a via b naar d (dat is zijn voet); `tilt` = hoe scheef hij onderweg hangt (positief = neus omhoog). */
async function aeroCurve(c: MachineCtx, a: Pt, b: Pt, d: Pt, ms: number, ease: string, tilt: (t: number) => number) {
  const p = { t: 0 };
  await c.tween({ targets: p, t: 1, duration: ms, ease, onUpdate: () => {
    const t = p.t, u = 1 - t;
    c.foe.setPosition(u * u * a.x + 2 * u * t * b.x + t * t * d.x, u * u * a.y + 2 * u * t * b.y + t * t * d.y).setRotation(tilt(t));
  } });
  c.foe.setRotation(0).setPosition(d.x, d.y);
}
/** Witte strepen lucht achter hem aan, zolang `on` waar is. */
function slipstream(c: MachineCtx, on: () => boolean) {
  const { scene, foe } = c;
  let x = foe.x, y = foe.y;
  const ev = scene.time.addEvent({ delay: 26, loop: true, callback: () => {
    if (!on() || !foe.active) { ev.remove(); return; }
    const dx = foe.x - x, dy = foe.y - y, d = Math.hypot(dx, dy);
    x = foe.x; y = foe.y;
    if (d < 3 || d > 110) return;
    const q = scene.add.rectangle(foe.x + between(-46, 0), foe.y - between(24, 70), Math.min(34, d * 2.4), between(1, 2), 0xffffff, 0.7).setRotation(Math.atan2(dy, dx)).setDepth(foe.depth - 0.1);
    scene.tweens.add({ targets: q, alpha: 0, scaleX: 0.3, duration: 230, onComplete: () => q.destroy() });
  } });
}

/** Het begin van het gevecht: hij komt van rechts hoog binnen, duikt naar zijn plek en remt daar af (zijn staart zwiept door). */
export async function aeroEnter(c: MachineCtx, m: MachineDef) {
  const { foe, home, scene } = c, from = { x: scene.scale.width + 100, y: home.y - 70 };
  foe.setPosition(from.x, from.y);
  audio.sfx('dash', { volume: 0.5 });
  let on = true;
  slipstream(c, () => on);
  await aeroCurve(c, from, { x: home.x + 50, y: home.y + 26 }, home, 820, 'Cubic.easeOut', t => 0.16 * Math.sin(t * Math.PI * 1.5) * (1 - t));
  on = false;
  aeroIdle(c, m);
}

/**
 * Tail Swing: hij vliegt op de held af, draait zich in één keer om, en slaat zijn staart met de schedel over zich heen op hem neer. Mist hij gewoon,
 * dan ploft de schedel vlak voor de held op de grond.
 */
export async function tailSwing(c: MachineCtx, m: MachineDef, tail: AeroTail) {
  const { scene, foe, home } = c, k = m.scale, depth = foe.depth, p = { t: 0 }, mid = home.x + AERO_MID * k;
  const run = async (ms: number, ease: string, each: (t: number) => void) => { p.t = 0; await c.tween({ targets: p, t: 1, duration: ms, ease, onUpdate: () => each(p.t) }); each(1); };
  const short = past(c), hit: Pt = { x: c.heroC.x + (short ? 42 : c.blocked ? 18 : 5), y: short ? c.heroHome.y - 14 * k : c.heroC.y - 8 };
  // (zo hangt hij als de schedel raakt: zijn romp vlak naast de held, en zijn staart eroverheen)
  const stop: Pt = { x: hit.x + 62, y: hit.y - 18 - TAIL_ROOT.y * k }, high: Pt = { x: mid + 14, y: home.y - 12 }, near: Pt = { x: stop.x + 16, y: stop.y - 16 };
  foe.setDepth(DEPTH);
  audio.sfx('speedup', { volume: 0.4 });
  await run(230, 'Quad.easeOut', t => aeroPut(c, m, mid + 14 * t, home.y - 12 * t, 1, 0.12 * t));
  audio.sfx('dash', { volume: 0.5 });
  let on = true;
  slipstream(c, () => on);
  await run(330, 'Sine.easeIn', t => aeroPut(c, m, high.x + (near.x - high.x) * t, high.y + (near.y - high.y) * t + 10 * Math.sin(t * Math.PI), 1, 0.12 - 0.26 * Math.sin(Math.min(1, t * 1.2) * Math.PI / 2)));
  on = false;
  // omdraaien en uithalen: de schedel gaat in een grote boog over hem heen
  const g = tail.grip(), root: Pt = { x: stop.x + (TAIL_ROOT.x - AERO_MID) * -k, y: stop.y + TAIL_ROOT.y * k }, end = Math.atan2(hit.y - root.y, hit.x - root.x) - Math.PI * 2, far = Math.hypot(hit.x - root.x, hit.y - root.y);
  const from = g.a > 1.6 ? g.a - Math.PI * 2 : g.a;
  audio.sfx('whoosh', { volume: 0.8, rate: 0.85 });
  await run(330, 'Quad.easeIn', t => {
    aeroPut(c, m, near.x + (stop.x - near.x) * t, near.y + (stop.y - near.y) * t, Math.cos(Math.min(1, t * 1.7) * Math.PI) || 0.01, -0.14 * (1 - t));
    tail.aim = { a: from + (end - from) * t, far: g.far + (far - g.far) * t + 20 * Math.sin(t * Math.PI), lead: -0.55 * Math.sin(Math.min(1, t * 1.1) * Math.PI) };
  });
  if (!c.missed) {
    c.burst(hit.x, hit.y, 0xffffff, 14);
    fx(c, hit.x, hit.y, 'eb_fx_pop', 1.2);
    audio.sfx(c.blocked ? 'shield' : 'rockethit', { volume: 0.6 });
    scene.cameras.main.shake(180, 0.009);
  } else if (short) {
    for (let i = 0; i < 16; i++) fling(scene, hit.x + between(-12, 12), c.heroHome.y, between(-90, 90), between(-160, -50), { r: between(1.5, 3.8), depth: DEPTH + 1 });
    audio.sfx('rockethit', { volume: 0.4 });
    scene.cameras.main.shake(110, 0.005);
  }
  c.strike();
  // de schedel veert terug (van een Guard harder)
  await run(c.blocked ? 230 : 180, 'Quad.easeOut', t => { aeroPut(c, m, stop.x + 7 * t, stop.y - 3 * t, -1, 0.05 * t); tail.aim = { a: end + (c.blocked ? 1.2 : 0.65) * t, far: far - 6 * t, lead: 0.3 * t }; });
  tail.aim = undefined;
  const back: Pt = { x: stop.x + 7, y: stop.y - 3 }, bend: Pt = { x: (back.x + mid) / 2, y: back.y - 34 };
  on = true;
  slipstream(c, () => on);
  await run(480, 'Sine.easeInOut', t => {
    const u = 1 - t;
    aeroPut(c, m, u * u * back.x + 2 * u * t * bend.x + t * t * mid, u * u * back.y + 2 * u * t * bend.y + t * t * home.y, -Math.cos(Math.min(1, t * 2.2) * Math.PI) || 0.01, 0.08 * Math.sin(t * Math.PI));
  });
  on = false;
  aeroPut(c, m, mid, home.y);
  foe.setDepth(depth);
}

/** Hij klimt buiten bereik: even door de knieën, en dan in een steile bocht naar boven. */
export async function aeroClimb(c: MachineCtx, m: MachineDef, to: Pt) {
  const { scene, foe } = c, from = { x: foe.x, y: foe.y };
  foe.play(`eb_${m.key}_laughbody`);
  audio.sfx('speedup', { volume: 0.4 });
  await c.tween({ targets: foe, y: from.y + 9, rotation: -0.07, duration: 220, ease: 'Quad.easeOut' });
  audio.sfx('rocketup', { volume: 0.7 });
  for (let i = 0; i < 14; i++) fling(scene, from.x + between(-46, 26), from.y + 14, between(-120, 120), between(-90, -20), { r: between(1.5, 3.4), depth: foe.depth + 0.1 });
  let on = true;
  slipstream(c, () => on);
  await aeroCurve(c, { x: from.x, y: from.y + 9 }, { x: from.x - 6, y: to.y - 84 }, to, 700, 'Sine.easeInOut', t => 0.42 * Math.sin(Math.min(1, t * 1.5) * Math.PI) - 0.06 * t);
  on = false;
  aeroIdle(c, m);
}
/** Hij was zijn beurt daarboven kwijt: hij zweeft rustig terug naar zijn plek, zonder bommen. */
export async function aeroLand(c: MachineCtx, m: MachineDef, to: Pt) {
  const { foe } = c, from = { x: foe.x, y: foe.y };
  audio.sfx('speedup', { volume: 0.3, rate: 0.7 });
  await aeroCurve(c, from, { x: to.x - 10, y: from.y - 6 }, to, 620, 'Sine.easeInOut', t => -0.1 * Math.sin(t * Math.PI));
  aeroIdle(c, m);
}
/** Hij wordt uit de lucht geslagen: hij tolt met rook achter zich aan naar beneden en ploft op zijn platform. `to` = zijn plek daar (zie aeroWreck). */
export async function aeroCrash(c: MachineCtx, m: MachineDef, tail: AeroTail, to: Pt) {
  const { scene, foe } = c, from = { x: foe.x, y: foe.y }, p = { t: 0 }, body = () => ({ x: foe.x + AERO_MID * m.scale, y: foe.y - 44 * m.scale });
  foe.anims.stop();
  foe.setFrame(`eb_${m.key}_hurtbody_1`);
  audio.sfx('monitorbreak', { volume: 0.7 });
  const b = body();
  fx(c, b.x, b.y, 'eb_fx_boom', 1.3);
  let puff = 0;
  await c.tween({ targets: p, t: 1, duration: 640, ease: 'Quad.easeIn', onUpdate: () => {
    const t = p.t;
    foe.setPosition(from.x + (to.x - from.x) * Math.sqrt(t), from.y + (to.y - from.y) * t - 16 * Math.sin(t * Math.PI)).setRotation(Math.sin(t * Math.PI * 3) * 0.34 * (1 - t * 0.4) + AERO_TILT * t);
    if (scene.time.now - puff > 34) { puff = scene.time.now; const q = body(); smoke(scene, q.x + between(-14, 14), q.y + between(-14, 14), foe.depth + 0.1); }
  } });
  foe.setPosition(to.x, to.y).setRotation(AERO_TILT);
  tail.floor = to.y + 6;
  const q = body(), low = to.y - 8;
  audio.sfx('bigexplosion', { volume: 0.6 });
  audio.sfx('rockethit', { volume: 0.5 });
  scene.cameras.main.shake(360, 0.013);
  fx(c, q.x + 8, q.y + 12, 'eb_fx_boom', 1.7);
  for (let i = 0; i < 22; i++) fling(scene, q.x + between(-34, 40), low, between(-190, 190), between(-190, -60), { r: between(1.5, 4.4), ms: between(380, 620), depth: DEPTH });
  await c.tween({ targets: foe, y: to.y - 8, rotation: 0.05, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
  foe.setPosition(to.x, to.y).setRotation(AERO_TILT);
}
/** De plek waar hij neergestort ligt: met zijn buik op het platform onder zijn gewone plek. */
export const aeroWreck = (home: Pt, m: MachineDef): Pt => ({ x: home.x, y: home.y + AERO_WRECK * m.scale });
/** Zolang hij neergestort ligt komt er rook uit. */
export function aeroSmoke(s: Phaser.Scene, foe: Spr) { smoke(s, foe.x + (AERO_MID + between(-20, 20)) * foe.scaleY, foe.y - between(34, 62) * foe.scaleY, foe.depth + 0.1); }
/** Hij krijgt hem weer aan de praat: de motor pruttelt, en dan springt hij terug de lucht in. */
export async function aeroRestart(c: MachineCtx, m: MachineDef, tail: AeroTail, to: Pt) {
  const { scene, foe } = c, x = foe.x;
  for (let i = 0; i < 3; i++) {
    audio.sfx('spindash', { volume: 0.3 + i * 0.08, rate: 0.7 + i * 0.15 });
    aeroSmoke(scene, foe);
    await c.tween({ targets: foe, x: x + (i % 2 ? -2 : 2), y: foe.y - 1 - i, duration: 60, yoyo: true, repeat: 1 });
  }
  tail.floor = undefined;
  audio.sfx('speedup', { volume: 0.45 });
  for (let i = 0; i < 12; i++) fling(scene, x + between(-46, 26), foe.y - 8, between(-120, 120), between(-90, -20), { r: between(1.5, 3.4), depth: foe.depth + 0.1 });
  await c.tween({ targets: foe, x: to.x, y: to.y, rotation: 0, duration: 420, ease: 'Back.easeOut' });
  aeroIdle(c, m);
}

/** Boven dit punt laat hij een bom vallen: x, en de grond eronder. */
export interface BombSpot { x: number; floor: number }
/**
 * De Bombing Run: hij neemt rechts een aanloop, het ruim gaat open, en dan vliegt hij over je team en laat boven elke plek een bom vallen (van rechts
 * naar links); daarna komt hij rechts weer binnen op zijn gewone plek. `down[i]` = bom i ontploft, `home` = hij is terug, `wide(i, x)` = bom i valt zoveel ernaast.
 */
export function bombRun(c: MachineCtx, m: MachineDef, spots: BombSpot[]) {
  const { scene, foe, home } = c, k = m.scale, depth = foe.depth, W = scene.scale.width, high = 96, ahead = 24, off = spots.map(() => 0);
  const landed: Array<() => void> = [], down = spots.map(() => new Promise<void>(done => { landed.push(done); }));
  const bay = (n: number, e = 0) => foe.setFrame(`eb_${m.key}_bay${n}_${e}`);
  const drop = async (i: number) => {
    const o = spots[i], bomb = scene.add.sprite(foe.x + BAY.x * k, foe.y + BAY.y * k, 'eggbosses').setScale(k * 1.15).setDepth(DEPTH - 0.05).play('eb_fx_aerobomb'), x0 = bomb.x, y0 = bomb.y, p = { t: 0 };
    bay(0, i % 2);
    let side = 0;
    // (eerst los uit zijn ruim, en dan steeds sneller)
    await c.tween({ targets: p, t: 1, duration: 520, onUpdate: () => {
      side += (off[i] - side) * 0.2;
      bomb.setPosition(x0 + (o.x - x0) * p.t + side, y0 + (o.floor - 12 - y0) * (0.12 * p.t + 0.88 * p.t ** 2.4));
    } });
    bomb.destroy();
    bombBlast(c, o.x + side, o.floor, i);
    landed[i]();
  };
  const fly = (async () => {
    foe.setDepth(DEPTH);
    foe.anims.stop();
    audio.sfx('speedup', { volume: 0.5 });
    // een aanloop naar rechts, en zijn ruim gaat open
    bay(1);
    await aeroCurve(c, { x: foe.x, y: foe.y }, { x: foe.x + 30, y: high - 34 }, { x: W - 130, y: high - 8 }, 520, 'Sine.easeInOut', t => -0.12 * Math.sin(t * Math.PI));
    bay(2);
    audio.sfx('cursormove', { volume: 0.6, rate: 0.7 });
    await c.wait(170);
    audio.sfx('dash', { volume: 0.6 });
    let next = 0, on = true;
    slipstream(c, () => on);
    const from = foe.x, drops: Promise<void>[] = [], p = { x: from };
    // (naar links is de snelheid gelijk: dan vallen de bommen netjes na elkaar)
    await c.tween({ targets: p, x: -120, duration: (from + 120) / 0.27, onUpdate: () => {
      foe.setPosition(p.x, high - 8 + 8 * Math.min(1, (from - p.x) / 60)).setRotation(-0.05);
      if (next < spots.length && p.x + BAY.x * k <= spots[next].x + ahead) { drops.push(drop(next++)); if (next < spots.length) scene.time.delayedCall(80, () => { if (on) bay(1, next % 2); }); }
      else if (next && next < spots.length && p.x + BAY.x * k <= spots[next].x + ahead + 16) bay(2, next % 2);
    } });
    on = false;
    while (next < spots.length) drops.push(drop(next++));   // (kan niet, maar dan blijft het gevecht nooit hangen)
    await Promise.all(drops);
  })();
  return {
    down,
    wide: (i: number, x: number) => { off[i] = x; },
    home: fly.then(async () => {
      foe.setDepth(depth).setRotation(0).setPosition(W + 110, home.y - 34);
      aeroIdle(c, m);
      audio.sfx('dash', { volume: 0.4 });
      let on = true;
      slipstream(c, () => on);
      await aeroCurve(c, { x: W + 110, y: home.y - 34 }, { x: home.x + 40, y: home.y + 12 }, home, 560, 'Cubic.easeOut', t => 0.1 * Math.sin(t * Math.PI));
      on = false;
    }),
  };
}
/** Een bom van de Bombing Run slaat in: een vuurzuil, brokken steen en sneeuw. */
function bombBlast(c: MachineCtx, x: number, floor: number, i: number) {
  const { scene } = c;
  const fire = scene.add.sprite(x, floor + 3, 'eggbosses').setScale(1.35).setDepth(DEPTH + 1).play('eb_fx_aerofire');
  fire.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fire.destroy());
  const flash = scene.add.circle(x, floor - 12, 16, 0xfff6c8, 0.9).setDepth(DEPTH + 0.9).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  for (let n = 0; n < 4; n++) {
    const rock = scene.add.sprite(x + between(-8, 8), floor - 6, 'eggbosses', `eb_fx_aerorock_${n % 2}`).setDepth(DEPTH + 0.95);
    tumble(scene, rock, (n % 2 ? 1 : -1) * between(30, 95), -between(170, 270), floor + 1, between(-9, 9), 900);
  }
  for (let n = 0; n < 12; n++) fling(scene, x + between(-10, 10), floor, between(-150, 150), between(-200, -70), { r: between(1.5, 4), depth: DEPTH + 0.95 });
  audio.sfx('explosion', { volume: 0.6, rate: 1 - i * 0.06 });
  scene.cameras.main.shake(200, new Phaser.Math.Vector2(0.002, 0.012));
}
/** Verslagen: hij valt uit de lucht op zijn platform, en zijn staart breekt in stukken. */
export function aeroFall(c: MachineCtx, m: MachineDef, tail: AeroTail) {
  const to = aeroWreck(c.home, m);
  tail.scatter(to.y + 6);
  if (c.foe.y < to.y - 4) void c.tween({ targets: c.foe, y: to.y, rotation: AERO_TILT, duration: 340, ease: 'Bounce.easeOut' });
}

// ------------------------------------------------------------------ Return Fire (Egg Bomber Tank, regels in data/bossRules.ts)
/** Vanaf zijn voet (machine-pixels): de bout waar zijn kanon om draait (dezelfde plek als GUN_AT in build.py), en de hoeken waar een plaatje van is. */
const GUN_AT: Pt = { x: -10, y: -45 }, GUN_LOW = -26, GUN_HIGH = 80, GUN_STEP = 2;
const SHELLS: BombSize[] = ['small', 'big', 'huge'];
/** Per bom: hoe hoog het kanon ermee hangt en hoe hoog hij mikt (graden: 0 = recht vooruit, positief = omhoog), hoe ver het midden van de bom van de bout zit, en zijn straal. */
const SHELL: Record<BombSize, { rest: number; aim: number; far: number; r: number; anim: string }> = {
  small: { rest: 30, aim: 38, far: 36, r: 10.5, anim: 'eb_fx_bomb' },
  big: { rest: 13, aim: 52, far: 45, r: 21, anim: 'eb_fx_bombbig' },
  huge: { rest: -8, aim: 76, far: 56, r: 31.5, anim: 'eb_fx_bombhuge' },
};
/** Zijn romp zonder kanon: heel, of met het gat van zijn laatste schild. */
const tankLook = (foe: Spr) => (foe.frame.name.includes('hole') ? 'hole' : 'body');
const tankPlay = (c: MachineCtx, m: MachineDef, name: 'idle' | 'laugh' | 'soot' | 'roll') => c.foe.play(`eb_${m.key}_${name}${tankLook(c.foe)}`);

/**
 * Zijn kanon elk frame: het hangt los aan de tank en veert na als hij schiet, geraakt wordt of een nieuwe bom krijgt, en hoe zwaarder de bom hoe verder het
 * doorzakt. De bom steekt eruit, dus je ziet altijd wat er komt. Rijdt de tank weg (of staat er een stand-in in een team-move film), dan gaat het mee.
 */
export class TankGun {
  private bomb: Spr;
  private gun: Spr;
  private t = 0;
  /** hoe hoog het nu staat (graden), en hoe snel het draait */
  private deg = SHELL.small.rest;
  private turn = 0;
  /** de terugslag: zoveel machine-pixels staat het naar achteren */
  private back = 0;
  /** zo lang geleden schoot hij (ms) */
  private shot = Infinity;
  private gone = false;
  private was = false;
  /** waar de tank nu staat (voor waar de bom zit) */
  private body?: { x: number; y: number; kx: number; k: number; rad: number };
  /** de bom die erin zit, hoe ver die eruit is (1 = helemaal), en of hij roodgloeiend of wit oplicht (dan gaat hij zo af) */
  shell?: BombSize;
  grow = 1;
  glow?: 'red' | 'white';
  /** een animatie houdt het kanon op deze hoek */
  aim?: number;
  /** nog zoveel machine-pixels in de romp (een nieuw kanon schuift eruit) */
  slide = 0;
  /** opengebarsten: er ging een bom in af */
  burst = false;
  constructor(private s: Phaser.Scene) {
    this.bomb = s.add.sprite(0, 0, 'eggbosses', 'eb_fx_bomb_0').setVisible(false);
    this.gun = s.add.sprite(0, 0, 'eggbosses', 'eb_fx_gun_28').setVisible(false);
  }
  /** Een punt in de lijn van de loop, zoveel machine-pixels van de bout, op het scherm. */
  private along(far: number): Pt {
    const b = this.body, a = Phaser.Math.DegToRad(this.deg);
    if (!b) return { x: 0, y: 0 };
    const x = (GUN_AT.x - Math.cos(a) * far) * b.kx, y = (GUN_AT.y - Math.sin(a) * far) * b.k, cos = Math.cos(b.rad), sin = Math.sin(b.rad);
    return { x: b.x + x * cos - y * sin, y: b.y + x * sin + y * cos };
  }
  /** Het midden van de bom, of van waar die uit de loop zou komen. */
  mouth(): Pt { return this.along(SHELL[this.shell ?? 'small'].far); }
  update(foe: Spr, o: { show: boolean; dt: number }) {
    const dt = Math.min(50, o.dt) / 1000, n = this.shell ? SHELLS.indexOf(this.shell) : 0, w = [15, 12.5, 10][n];
    this.body = { x: foe.x, y: foe.y, kx: foe.scaleX, k: foe.scaleY, rad: foe.rotation };
    this.t += dt;
    this.shot += dt * 1000;
    // (net als in Sonic Advance 2 zwaait het langzaam op en neer; met een reusachtige bom erin trilt het van het gewicht)
    const sway = this.aim !== undefined || this.burst ? 0 : n === 2 ? 1.4 * Math.sin(this.t * 1.9) + 0.9 * Math.sin(this.t * 34) : (4.5 - n * 1.5) * Math.sin(this.t * 1.85);
    const goal = (this.aim ?? (this.burst ? 0 : SHELL[this.shell ?? 'small'].rest)) + sway;
    const white = /hurt(body|hole)_0$/.test(foe.frame.name);
    if (white && !this.was) this.turn -= 170 - n * 40;   // geraakt: het klapt even omlaag
    this.was = white;
    for (let i = Math.ceil(dt / 0.008), h = i ? dt / i : 0; i > 0; i--) {
      this.turn += ((goal - this.deg) * w * w - this.turn * 0.8 * w) * h;
      this.deg += this.turn * h;
      this.back *= Math.exp(-9 * h);
    }
    if (this.deg < GUN_LOW || this.deg > GUN_HIGH) { this.deg = Phaser.Math.Clamp(this.deg, GUN_LOW, GUN_HIGH); this.turn *= -0.3; }
    const tint = foe.frame.name.includes('_ko') ? 0xb2b2b2 : foe.tintTopLeft, on = o.show && !this.gone, way = foe.scaleX < 0 ? -1 : 1, rad = foe.rotation + way * Phaser.Math.DegToRad(this.deg);
    const place = (s: Spr, p: Pt, depth: number) => {
      s.setPosition(p.x, p.y).setAlpha(foe.alpha).setDepth(foe.depth - depth).setTint(white ? 0xffffff : tint);
      s.tintFill = white || foe.tintFill;
    };
    this.gun.setVisible(on);
    if (on) {
      const fire = Math.floor(this.shot / 45);
      if (this.burst) this.gun.setFrame('eb_fx_gunburst').setRotation(rad);
      else if (fire < 4) this.gun.setFrame(`eb_fx_gunfire_${fire}`).setRotation(rad);
      else this.gun.setFrame(`eb_fx_gun_${Math.round((this.deg - GUN_LOW) / GUN_STEP)}`).setRotation(foe.rotation);
      place(this.gun, this.along(-this.back - this.slide), 0.02);
      this.gun.setScale(foe.scaleX, foe.scaleY);
    }
    this.bomb.setVisible(on && !!this.shell);
    if (this.bomb.visible) {
      const s = SHELL[this.shell!];
      this.bomb.setFrame(`${s.anim}_0`);
      // (hij groeit uit de loop: klein zit hij er nog bijna helemaal in)
      place(this.bomb, this.along(26 + (s.far - 26) * Math.min(1, this.grow) - this.back), 0.04);
      this.bomb.setScale(foe.scaleX * this.grow, foe.scaleY * this.grow).setRotation(foe.rotation);
      if (this.glow === 'white') this.bomb.setTintFill(0xffffff);
      else if (this.glow) this.bomb.setTint(0xff6a48);
    }
  }
  /** Deze bom komt nu uit de loop, eerst nog `grow` keer zo groot. */
  put(size: BombSize, grow = 1) { this.shell = size; this.grow = grow; this.turn -= 50 + 60 * SHELLS.indexOf(size); }
  /** Vuur: het kanon klapt naar achteren en omhoog. Geeft terug waar de bom zat. */
  shoot(kick: number): Pt { const p = this.mouth(); this.shell = undefined; this.shot = 0; this.back = kick; this.turn += kick * 18; return p; }
  /** De bom ging in zijn eigen loop af. */
  blow() { this.shell = undefined; this.glow = undefined; this.aim = undefined; this.burst = true; this.back = 8; this.turn -= 260; }
  /** Kapot: het kanon breekt af en stuitert weg. */
  scatter(floor: number) {
    if (this.gun.visible) {
      const o = this.s.add.sprite(this.gun.x, this.gun.y, 'eggbosses', this.burst ? 'eb_fx_gunburst' : 'eb_fx_gun_13').setScale(this.gun.scaleX, this.gun.scaleY).setDepth(DEPTH - 0.1).setTint(0xb2b2b2);
      tumble(this.s, o, -between(60, 90), -between(210, 260), floor - 6, -between(5, 8));
    }
    this.gone = true;
    this.shell = undefined;
  }
  destroy() { this.bomb.destroy(); this.gun.destroy(); }
}

/** Stof bij zijn wielen: het waait met `vx` mee. */
function wheelDust(s: Phaser.Scene, x: number, y: number, vx: number, n: number, depth = DEPTH - 0.2) {
  for (let i = 0; i < n; i++) {
    const p = s.add.circle(x + between(-8, 8), y - between(0, 4), between(2, 4.5), Math.random() < 0.5 ? 0xd0b090 : 0xa08268, 0.8).setDepth(depth);
    s.tweens.add({ targets: p, x: p.x + vx * between(0.6, 1.3), y: p.y - between(3, 16), scale: 1.7, alpha: 0, duration: between(300, 520), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
}
/** Hij rijdt naar x: zijn wielen draaien zo hard als hij gaat (naar rechts de andere kant op), met stof erachter. */
async function tankDrive(c: MachineCtx, m: MachineDef, x: number, ms: number, ease: string) {
  const { foe, scene } = c, key = `eb_${m.key}_roll${tankLook(foe)}`, way = Math.sign(x - foe.x) || -1;
  let was = foe.x, far = 0;
  if (way < 0) foe.play(key); else foe.playReverse(key);
  await c.tween({ targets: foe, x, duration: ms, ease, onUpdate: () => {
    const d = Math.abs(foe.x - was);
    was = foe.x;
    foe.anims.timeScale = Phaser.Math.Clamp(d / 1.6, 0.05, 3);
    if ((far += d) > 13) { far = 0; wheelDust(scene, foe.x - way * 44, c.home.y, -way * 16, 2, foe.depth + 0.1); }
  } });
  foe.anims.timeScale = 1;
}

/** Het begin van het gevecht: hij komt van rechts aangedenderd en remt op zijn plek, en zijn kanon zwiept door. */
export async function tankEnter(c: MachineCtx, m: MachineDef, gun: TankGun) {
  const { foe, home, scene } = c;
  foe.setPosition(scene.scale.width + 70, home.y);
  gun.aim = -12;
  audio.sfx('dash', { volume: 0.5, rate: 0.8 });
  await tankDrive(c, m, home.x - 5, 900, 'Cubic.easeOut');
  audio.sfx('skid', { volume: 0.35 });
  gun.aim = undefined;
  wheelDust(scene, home.x - 48, home.y, -26, 7, foe.depth + 0.1);
  await c.tween({ targets: foe, rotation: -0.06, duration: 90, ease: 'Quad.easeOut' });
  await c.tween({ targets: foe, rotation: 0, x: home.x, duration: 240, ease: 'Back.easeOut' });
  tankPlay(c, m, 'idle');
}

/** Een nieuw kanon: het kapotte valt eraf, en er schuift een ander uit de romp. */
async function gunNew(c: MachineCtx, m: MachineDef, gun: TankGun) {
  const p = gun.mouth(), old = c.scene.add.sprite(c.foe.x + GUN_AT.x * m.scale, c.foe.y + GUN_AT.y * m.scale, 'eggbosses', 'eb_fx_gunburst').setScale(m.scale).setDepth(c.foe.depth + 0.1);
  tumble(c.scene, old, -between(70, 100), -between(150, 190), c.home.y - 6, -7, 900);
  gun.burst = false;
  gun.slide = 30;
  audio.sfx('monitorbreak', { volume: 0.35 });
  for (let i = 0; i < 5; i++) smoke(c.scene, p.x + between(0, 22), p.y + between(-8, 8), c.foe.depth + 0.1, false);
  tankPlay(c, m, 'idle');
  await c.tween({ targets: gun, slide: 0, duration: 300, ease: 'Back.easeOut' });
}
/**
 * Hij laadt de bom voor deze beurt. Een grote wordt opgepompt, elke pomp een maat, tot het kanon ervan doorzakt. `each` = er zit nu een bom van deze maat in.
 * Was zijn kanon opengebarsten, dan komt er eerst een nieuw.
 */
export async function tankLoad(c: MachineCtx, m: MachineDef, gun: TankGun, size: BombSize, each: (size: BombSize) => void) {
  const { foe, scene } = c, k = m.scale;
  if (gun.burst) await gunNew(c, m, gun);
  for (let i = 0; i <= SHELLS.indexOf(size); i++) {
    if (i) {
      // de pomp: hij duikt in elkaar, en veert op terwijl de bom een maat groter wordt
      await c.wait(70);
      audio.sfx('speedup', { volume: 0.45, rate: 1.25 - i * 0.2 });
      await c.tween({ targets: foe, scaleX: k * 1.06, scaleY: k * 0.86, duration: 110, ease: 'Quad.easeOut' });
      void c.tween({ targets: foe, scaleX: k, scaleY: k, duration: 260, ease: 'Back.easeOut' });
    }
    gun.put(SHELLS[i], i ? SHELL[SHELLS[i - 1]].r / SHELL[SHELLS[i]].r : 0.4);
    audio.sfx('cursormove', { volume: 0.6, rate: 0.75 - i * 0.12 });
    each(SHELLS[i]);
    await c.tween({ targets: gun, grow: 1, duration: 170 + i * 50, ease: 'Back.easeOut' });
    if (i === 2) {
      // (zo zwaar dat zijn neus de grond in gaat)
      audio.sfx('rockethit', { volume: 0.4 });
      scene.cameras.main.shake(160, 0.005);
      wheelDust(scene, foe.x - 44, c.home.y, -20, 6, foe.depth + 0.1);
      await c.tween({ targets: foe, rotation: -0.035, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
      foe.setRotation(0);
    }
  }
  foe.setScale(k);
}

/** De knal uit de loop: een flits, en rook die met het schot mee vliegt. `n` = hoe zwaar (0, 1, 2). */
function muzzle(c: MachineCtx, p: Pt, deg: number, n: number) {
  const { scene } = c, a = Phaser.Math.DegToRad(deg), dx = -Math.cos(a), dy = -Math.sin(a);
  const flash = scene.add.circle(p.x, p.y, 9 + n * 7, 0xfff2b0, 0.95).setDepth(DEPTH + 1).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scale: 2, alpha: 0, duration: 170 + n * 40, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  for (let i = 0; i < 6 + n * 5; i++) {
    const far = between(10, 30 + n * 22), side = between(-1, 1) * (8 + n * 9), q = scene.add.circle(p.x, p.y, between(3, 5 + n * 1.5), i % 3 ? 0xf4ead8 : 0xb8a890, 0.9).setDepth(DEPTH + 0.6);
    scene.tweens.add({ targets: q, x: p.x + dx * far - dy * side, y: p.y + dy * far + dx * side - 6, scale: 1.8, alpha: 0, duration: between(300, 560), ease: 'Quad.easeOut', onComplete: () => q.destroy() });
  }
}
/** Een schokgolf die over de grond uitwaaiert. */
function groundWave(s: Phaser.Scene, x: number, floor: number, wide: number, ms: number) {
  const e = s.add.ellipse(x, floor, 20, 7).setStrokeStyle(3, 0xffe9a8, 0.9).setDepth(DEPTH + 0.8);
  s.tweens.add({ targets: e, scaleX: wide / 20, scaleY: wide / 34, alpha: 0, duration: ms, ease: 'Quad.easeOut', onComplete: () => e.destroy() });
}
/** Vuurzuilen uit de grond, van het midden naar buiten: [hoe ver opzij, hoe groot, hoeveel later]. Met brokken steen eromheen. */
function firePillars(c: MachineCtx, x: number, floor: number, spots: Array<[number, number, number]>, rocks: number) {
  const { scene } = c;
  for (const [dx, size, later] of spots) scene.time.delayedCall(later, () => {
    const p = scene.add.sprite(x + dx, floor + 4, 'eggbosses').setScale(size).setDepth(DEPTH + 1 - later / 1000).play('eb_fx_pillar');
    p.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => p.destroy());
  });
  for (let i = 0; i < rocks; i++) {
    const rock = scene.add.sprite(x + between(-12, 12), floor - 8, 'eggbosses', `eb_fx_aerorock_${i % 2}`).setDepth(DEPTH + 0.95).setTint(0xd09878);
    tumble(scene, rock, (i % 2 ? 1 : -1) * between(30, 70 + rocks * 9), -between(170, 260 + rocks * 6), floor + 1, between(-9, 9), 950);
  }
}

/**
 * Small Bomb en Big Bomb. Klein: mikken, een schot met een boogje, en een ontploffing op de held. Groot: hij rijdt eerst een stuk achteruit, het kanon gaat
 * hoog de lucht in, en waar de bom neerkomt schieten er vuurzuilen uit de grond. Mist hij gewoon, dan springt de held eroverheen.
 */
export async function tankShot(c: MachineCtx, m: MachineDef, gun: TankGun, size: 'small' | 'big') {
  const { scene, foe, home } = c, big = size === 'big', s = SHELL[size], k = m.scale, floor = c.heroHome.y;
  tankPlay(c, m, 'laugh');
  gun.aim = s.aim;
  if (big) {
    audio.sfx('spindash', { volume: 0.4, rate: 0.7 });
    await tankDrive(c, m, home.x + 14, 340, 'Quad.easeOut');
    tankPlay(c, m, 'laugh');
    await c.wait(130);
  } else await c.wait(200);
  const from = gun.shoot(big ? 18 : 11);
  muzzle(c, from, s.aim, big ? 1 : 0);
  audio.sfx('explosion2', { volume: big ? 0.65 : 0.5, rate: big ? 0.8 : 1.1 });
  if (big) scene.cameras.main.shake(140, 0.005);
  // de terugslag: hij schiet naar achteren op zijn wielen, en rijdt weer naar zijn plek
  const settle = (async () => {
    await c.tween({ targets: foe, x: foe.x + (big ? 11 : 5), rotation: big ? 0.05 : 0.02, duration: 80, ease: 'Quad.easeOut' });
    void c.tween({ targets: foe, rotation: 0, duration: 200, ease: 'Back.easeOut' });
    gun.aim = undefined;
    if (big) await tankDrive(c, m, home.x, 420, 'Sine.easeInOut'); else await c.tween({ targets: foe, x: home.x, duration: 160, ease: 'Sine.easeInOut' });
    foe.setRotation(0);
    tankPlay(c, m, 'idle');
  })();
  const ms = big ? 720 : 480, to = { x: past(c) ? c.heroC.x - 46 : c.heroC.x, y: big || past(c) ? floor - s.r * k * 0.8 : c.heroC.y };
  const bomb = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(k).setDepth(DEPTH).play(s.anim);
  hopLater(c, ms - 130);
  let puff = 0;
  await arc(c, bomb, from, to, ms, big ? 88 : 52, 'Sine.easeIn', t => { if (t - puff > (big ? 0.07 : 0.12)) { puff = t; smoke(scene, bomb.x, bomb.y, DEPTH - 0.1, big); } });
  bomb.destroy();
  if (big) {
    firePillars(c, to.x, floor, [[0, 1.9, 0], [-32, 1.25, 90], [32, 1.25, 90]], 5);
    groundWave(scene, to.x, floor, 150, 380);
    audio.sfx('explosion', { volume: 0.65, rate: 0.75 });
    scene.cameras.main.shake(260, 0.01);
  } else impact(c, to.x, to.y, true);
  c.strike();
  await Promise.all([settle, c.wait(320)]);
}

/**
 * Huge Bomb: hij hijst zijn kanon in drie rukken recht omhoog en schiet de bom het beeld uit. Een schaduw groeit onder je team, en dan valt hij op iedereen.
 * `x` = het midden van je team. `down` = de inslag, `done` = de tank staat er weer rustig bij.
 */
export function tankMortar(c: MachineCtx, m: MachineDef, gun: TankGun, x: number, floor: number) {
  const { scene, foe } = c, k = m.scale, s = SHELL.huge;
  let landed = () => {};
  const down = new Promise<void>(done => { landed = done; });
  const done = (async () => {
    tankPlay(c, m, 'laugh');
    for (const [i, deg] of [20, 48, s.aim].entries()) {
      gun.aim = deg;
      audio.sfx('cursormove', { volume: 0.6, rate: 0.5 + i * 0.12 });
      await c.tween({ targets: foe, scaleY: k * 0.94, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
      await c.wait(110);
    }
    foe.setScale(k);
    await c.wait(140);
    const from = gun.shoot(20);
    muzzle(c, from, s.aim, 2);
    scene.cameras.main.flash(130, 255, 240, 200);
    scene.cameras.main.shake(260, 0.01);
    audio.sfx('explosion2', { volume: 0.7, rate: 0.7 });
    wheelDust(scene, foe.x - 40, c.home.y, -34, 7, foe.depth + 0.1);
    wheelDust(scene, foe.x + 40, c.home.y, 34, 7, foe.depth + 0.1);
    const settle = (async () => {
      await c.tween({ targets: foe, scaleX: k * 1.1, scaleY: k * 0.78, duration: 80, ease: 'Quad.easeOut' });
      gun.aim = undefined;
      await c.tween({ targets: foe, scaleX: k, scaleY: k, duration: 320, ease: 'Back.easeOut' });
      foe.setScale(k);
    })();
    const bomb = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(k).setDepth(DEPTH + 0.5).play(s.anim);
    await c.tween({ targets: bomb, x: from.x - 34, y: -60, duration: 300, ease: 'Sine.easeOut' });
    await settle;
    // even is er alleen zijn schaduw, die groeit
    const shade = scene.add.ellipse(x, floor, 30, 6, 0x000000, 0.7).setDepth(c.hero.depth - 0.5).setAlpha(0.5);
    void c.tween({ targets: shade, scaleX: 4, scaleY: 2.6, alpha: 1, duration: 560, ease: 'Sine.easeIn' });
    await c.wait(290);
    audio.sfx('whoosh', { volume: 0.7, rate: 0.55 });
    bomb.setPosition(x, -50);
    await c.tween({ targets: bomb, y: floor - s.r * k * 0.7, duration: 280, ease: 'Quad.easeIn' });
    bomb.destroy();
    shade.destroy();
    scene.cameras.main.flash(200, 255, 236, 190);
    scene.cameras.main.shake(480, 0.014);
    audio.sfx('bigexplosion', { volume: 0.9 });
    firePillars(c, x, floor, [[0, 2.3, 0], [-46, 1.8, 70], [46, 1.8, 70], [-86, 1.3, 150], [86, 1.3, 150]], 10);
    groundWave(scene, x, floor, 300, 520);
    fx(c, x, floor - 34, 'eb_fx_boom', 2.2, DEPTH + 1.2);
    landed();
    tankPlay(c, m, 'idle');
  })();
  return { down, done };
}

/** Hij kon deze beurt niks doen: de bom gloeit op, zwelt en knippert steeds sneller, en gaat in zijn eigen kanon af. `boom` = nu kost het hem HP. */
export async function tankBackfire(c: MachineCtx, m: MachineDef, gun: TankGun, boom: () => void) {
  const { scene, foe, home } = c, n = SHELLS.indexOf(gun.shell ?? 'small'), look = tankLook(foe);
  foe.anims.stop();
  foe.setFrame(`eb_${m.key}_hurt${look}_1`);
  for (let i = 0; i < 4; i++) {
    gun.glow = 'white';
    audio.sfx('timer', { volume: 0.45, rate: 1 + i * 0.15 });
    await c.wait(45);
    gun.glow = 'red';
    await c.tween({ targets: gun, grow: 1.06 + 0.07 * i, duration: 125 - i * 25, ease: 'Quad.easeOut' });
  }
  gun.glow = 'white';
  await c.wait(45);
  const p = gun.mouth();
  gun.blow();
  fx(c, p.x, p.y, 'eb_fx_boom', [1.4, 1.9, 2.7][n], DEPTH + 2);
  for (let i = 0; i < n * 2 + 1; i++) scene.time.delayedCall(60 + i * 70, () => fx(c, p.x + between(-10, 44), p.y + between(-26, 22), i % 2 ? 'eb_fx_pop' : 'eb_fx_boom', 1.1 + n * 0.2, DEPTH + 2));
  const flash = scene.add.circle(p.x, p.y, 16 + n * 10, 0xfff2b0, 0.95).setDepth(DEPTH + 1.9).setBlendMode(ADD);
  scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  if (n === 2) scene.cameras.main.flash(160, 255, 236, 190);
  scene.cameras.main.shake(220 + n * 90, 0.007 + n * 0.003);
  audio.sfx(n ? 'bigexplosion' : 'explosion', { volume: 0.55 + n * 0.15 });
  tankPlay(c, m, 'soot');
  boom();
  wheelDust(scene, foe.x + 44, home.y, 26, 4 + n * 2, foe.depth + 0.1);
  await c.tween({ targets: foe, x: home.x + 8 + n * 5, rotation: 0.05 + n * 0.02, duration: 90, ease: 'Quad.easeOut' });
  await c.tween({ targets: foe, x: home.x, rotation: 0, duration: 340, ease: 'Back.easeOut' });
  foe.setRotation(0).setPosition(home.x, home.y);
}
/** Rook uit zijn opengebarsten kanon, of (`dome`) uit het gat in zijn koepel. */
export function tankSmoke(s: Phaser.Scene, gun: TankGun, foe: Spr, dome = false) {
  const p = dome ? { x: foe.x - 12 * foe.scaleX, y: foe.y - 56 * foe.scaleY } : gun.mouth();
  smoke(s, p.x + (dome ? between(-6, 4) : between(4, 22)), p.y + between(-10, 6), foe.depth + (dome ? -0.05 : 0.1));
}
/** Verslagen: zat er nog een bom in, dan gaat die als eerste af. */
export function tankPop(c: MachineCtx, gun: TankGun) {
  if (!gun.shell) return;
  const p = gun.mouth(), n = SHELLS.indexOf(gun.shell);
  gun.blow();
  fx(c, p.x, p.y, 'eb_fx_boom', [1.3, 1.8, 2.5][n], DEPTH + 2);
}

// ------------------------------------------------------------------ The Big Hand (Egg Saucer, regels in data/bossRules.ts)
/** Vanaf zijn voet (machine-pixels, zoals in build.py): het midden van de ring, de bal waar zijn kanon om draait, en het midden van de voet waar dat op staat. */
const RING_AT: Pt = { x: 0, y: -53.5 }, SGUN_AT: Pt = { x: 32, y: -47 }, MOUNT_AT: Pt = { x: 33.5, y: -32 };
/** Vanaf het midden van de ring: de voet van zijn arm (die rijdt mee als de ring draait), en vanaf daar het gewricht. */
const ARM_FOOT: Pt = { x: 9.5, y: -47.5 }, ARM_JOINT: Pt = { x: 2, y: -8.5 };
const FULL = MACHINES.skycanyon.scale, SPIN_STEPS = 16, SGUN_FAR = 24, SGUN_STEP = 3, SGUN_LONG = 23.5;
/** Per held in zijn hurt-pose (sprite-pixels): hoe hoog zijn kin zit, en hoe ver zijn hoofd naar voren steekt. Zo komt zijn hele gezicht boven de vingers uit. */
const CHIN: Record<string, [number, number]> = { sonic: [22, 1.5], tails: [35, -2], knuckles: [20, 0], amy: [20, -1], cream: [15, -5], shadow: [12, -1], silver: [20, 0] };
/** Waar de hand uit zichzelf hangt (machine-pixels vanaf de voet van de machine), hoe groot hij is, en hoe scheef. */
export type HandMood = 'reach' | 'punch' | 'hold' | 'limp' | 'away';
const HAND_AT: Record<HandMood, { x: number; y: number; size: number; rad: number }> = {
  reach: { x: -43, y: -98, size: 1.3, rad: 0 },
  punch: { x: -41, y: -100, size: 1.35, rad: 0.12 },
  hold: { x: -105, y: -57, size: 1.875, rad: 0 },
  limp: { x: -60, y: -70, size: 1.25, rad: -0.55 },
  // (in een team-move film: de arm kort, met een dichte vuist)
  away: { x: -30, y: -112, size: 1, rad: 0.1 },
};

/**
 * De reuzenhand van de Egg Saucer elk frame, aan een arm van losse schakels, en zijn kanon (dat zit er ook los op). De hand hangt aan zijn plek te wiegen en
 * veert na als de machine beweegt; een aanval stuurt hem met `aim`. De arm buigt vanzelf: hij gaat bij de machine omhoog en komt van achteren bij de hand uit,
 * en die bocht loopt achter, dus bij een snelle zwaai zwiept hij. Wie in de vuist zit hangt erin te spartelen.
 */
export class SaucerArm {
  private links: Spr[] = [];
  private hand: Spr;
  private gun: Spr;
  private mount: Spr;
  private glow: Spr;
  private t = 0;
  private root: Pt = { x: 0, y: 0 };
  private tip?: Pt;
  private speed: Pt = { x: 0, y: 0 };
  private size = 1.3;
  private rad = 0;
  /** de twee punten die de bocht van de arm maken, en hoe snel ze gaan */
  private bend: Array<{ p: Pt; v: Pt }> = [];
  private deg = 9;
  private turn = 0;
  /** `loose` = de schaal van wat er los aan hangt (arm, hand, wie erin zit): die krimpen mee als de hele machine kleiner wordt, maar worden niet platgeslagen als hij in elkaar deukt */
  private body?: { x: number; y: number; kx: number; k: number; loose: number; rad: number };
  private gone = false;
  /** wat de hand uit zichzelf doet (dat zet de battle, uit zijn regel) */
  mood: HandMood = 'reach';
  /** een animatie houdt de hand hier: op het scherm, met zijn grootte (keer de schaal van de machine) en hoe scheef hij is */
  aim?: { x: number; y: number; size: number; rad: number };
  /** en in deze stand */
  look?: 'open' | 'grip' | 'fist';
  /** 1 = opgerold tegen de machine aan (als hij binnenkomt) */
  fold = 0;
  /** voor iedereen langs, in plaats van vlak voor de machine */
  front = false;
  /** wie er in de vuist zit */
  held: Spr[] = [];
  /** hoe hard hij spartelt (1 = gewoon) */
  struggle = 1;
  /** een animatie richt het kanon (graden, positief = omlaag); hoe ver de terugslag is; en of het eraf is */
  gunAim?: number;
  gunBack = 0;
  gunOff = false;
  /** de zelfvernietiging: hoe fel hij rood knippert (0 = niet), en hoe snel */
  alarm = 0;
  pace = 1;
  constructor(private s: Phaser.Scene) {
    const add = (frame: string) => s.add.sprite(0, 0, 'eggbosses', frame).setVisible(false);
    this.glow = add('eb_saucer_idlebody_0').setBlendMode(ADD);
    this.gun = add('eb_fx_sgun_11');
    this.mount = add('eb_fx_sgunfoot');
    this.hand = add('eb_fx_handopen');
  }
  /** Waar de hand nu is (het plaatje op zijn rug, op het scherm), hoe groot en hoe scheef. */
  now() { return { x: this.tip?.x ?? this.root.x, y: this.tip?.y ?? this.root.y, size: this.size, rad: this.rad }; }
  /** Zijn plek bij deze stemming, op het scherm. */
  spot(mood: HandMood) { const h = HAND_AT[mood], p = this.out(h.x, h.y, true); return { x: p.x, y: p.y, size: h.size, rad: h.rad }; }
  /** Het midden van de vingers, op het scherm (daar zit iemand in, en daar komt de klap van een vuist vandaan). */
  palm(): Pt { const s = this.size * (this.body?.loose ?? 1), n = this.now(); return { x: n.x - 18 * s, y: n.y }; }
  /** Het puntje van zijn kanon, op het scherm. */
  muzzle(): Pt { const a = Phaser.Math.DegToRad(this.deg), far = SGUN_LONG - this.gunBack; return this.out(SGUN_AT.x - Math.cos(a) * far, SGUN_AT.y + Math.sin(a) * far); }
  /** Een punt op de machine (machine-pixels vanaf de voet), op het scherm. `loose` = de plek van iets dat los hangt. */
  private out(x: number, y: number, loose = false): Pt {
    const b = this.body;
    if (!b) return { x: 0, y: 0 };
    const cos = Math.cos(b.rad), sin = Math.sin(b.rad), kx = loose ? (b.kx < 0 ? -b.loose : b.loose) : b.kx, k = loose ? b.loose : b.k;
    return { x: b.x + x * kx * cos - y * k * sin, y: b.y + x * kx * sin + y * k * cos };
  }
  update(foe: Spr, o: { show: boolean; film: boolean; dt: number }) {
    const dt = Math.min(50, o.dt) / 1000, k = foe.scaleY, way = foe.scaleX < 0 ? -1 : 1, on = o.show && !this.gone;
    const wide = Math.abs(foe.scaleX), loose = Phaser.Math.Clamp(FULL, Math.min(wide, k), Math.max(wide, k));
    this.body = { x: foe.x, y: foe.y, kx: foe.scaleX, k, loose, rad: foe.rotation };
    this.t += dt;
    const spin = /_spinbody_(\d+)$/.exec(foe.frame.name), round = spin ? (+spin[1] / SPIN_STEPS) * Math.PI * 2 : 0, cos = Math.cos(round), sin = Math.sin(round);
    this.root = this.out(RING_AT.x + ARM_FOOT.x * cos - ARM_FOOT.y * sin + ARM_JOINT.x, RING_AT.y + ARM_FOOT.x * sin + ARM_FOOT.y * cos + ARM_JOINT.y);
    this.moveHand(o.film ? 'away' : this.mood, dt, loose, way);
    this.moveBend(dt, way);
    const white = foe.frame.name.endsWith('hurtbody_0'), tint = foe.frame.name.includes('kobody') ? 0xb2b2b2 : foe.tintTopLeft, depth = this.front ? DEPTH : foe.depth + 0.02;
    const place = (s: Spr, p: Pt, sx: number, sy: number, z: number, rad: number) => {
      s.setVisible(on).setPosition(p.x, p.y).setScale(sx, sy).setDepth(z).setRotation(rad).setAlpha(foe.alpha).setTint(white ? 0xffffff : tint);
      s.tintFill = white || foe.tintFill;
    };
    this.drawLinks(on, loose, place, depth);
    const name = this.look ?? this.moodLook(o.film);
    this.hand.setFrame(`eb_fx_hand${name}`);
    place(this.hand, this.tip!, way * this.size * loose, this.size * loose, depth + 0.05, this.rad * way);
    this.drawHeld(on && !o.film, foe, depth);
    // het kanon: achter zijn eigen voet langs, net als op het blad (rijdt hij rond op de ring, dan zit het vast in zijn frames)
    const goal = this.gunAim ?? 9 + 7 * Math.sin(this.t * 0.95);
    for (let n = Math.ceil(dt / 0.008), h = n ? dt / n : 0; n > 0; n--) { this.turn += ((goal - this.deg) * 196 - this.turn * 17) * h; this.deg += this.turn * h; }
    this.deg = Phaser.Math.Clamp(this.deg, -SGUN_FAR, SGUN_FAR);
    this.gunBack *= Math.exp(-9 * dt);
    const gun = on && !spin && !this.gunOff, a = Phaser.Math.DegToRad(this.deg);
    this.gun.setFrame(`eb_fx_sgun_${Math.round((this.deg + SGUN_FAR) / SGUN_STEP)}`);
    place(this.gun, this.out(SGUN_AT.x + Math.cos(a) * this.gunBack, SGUN_AT.y - Math.sin(a) * this.gunBack), foe.scaleX, k, foe.depth + 0.01, foe.rotation);
    place(this.mount, this.out(MOUNT_AT.x, MOUNT_AT.y), foe.scaleX, k, foe.depth + 0.012, foe.rotation);
    this.gun.setVisible(gun);
    this.mount.setVisible(gun);
    // de zelfvernietiging: hij gloeit op, steeds op en neer
    const beat = this.alarm * (0.5 - 0.5 * Math.cos(this.t * this.pace * Math.PI * 2));
    this.glow.setVisible(on && beat > 0.02 && !white);
    if (this.glow.visible) this.glow.setFrame(foe.frame.name).setPosition(foe.x, foe.y).setScale(foe.scaleX, k).setRotation(foe.rotation).setDepth(foe.depth + 0.015).setTintFill(0xff2a12).setAlpha(0.62 * beat * foe.alpha);
  }
  /** Hangt de hand vrij, dan trekt hij naar zijn plek en veert hij na; een animatie zet hem precies neer. */
  private moveHand(mood: HandMood, dt: number, k: number, way: number) {
    const h = HAND_AT[mood], slack = mood === 'limp' ? 0.35 : 1, t = this.t;
    const sway: Pt = { x: 4.2 * Math.sin(t * 1.15) * slack, y: (mood === 'hold' ? 2.6 : 4.4) * Math.sin(t * 1.9 + 0.6) * slack };
    let goal = this.out(h.x + sway.x, h.y + sway.y, true), size = h.size, rad = h.rad + 0.05 * Math.sin(t * 1.5);
    if (this.fold > 0) { const f = this.fold; goal = { x: goal.x + (this.root.x - 7 * k * way - goal.x) * f, y: goal.y + (this.root.y - 7 * k - goal.y) * f }; size += (0.72 - size) * f; }
    const a = this.aim, was = this.tip, fresh = !was || Math.hypot(goal.x - was.x, goal.y - was.y) > 420;
    if (a) {
      if (was && dt) this.speed = { x: Phaser.Math.Clamp((a.x - was.x) / dt, -900, 900), y: Phaser.Math.Clamp((a.y - was.y) / dt, -900, 900) };
      this.tip = { x: a.x, y: a.y }; this.size = a.size; this.rad = a.rad;
      return;
    }
    if (fresh || this.fold >= 1) { this.tip = goal; this.speed = { x: 0, y: 0 }; this.size = size; this.rad = rad; return; }
    const w = mood === 'limp' ? 7 : 11;
    for (let n = Math.ceil(dt / 0.008), s = n ? dt / n : 0; n > 0; n--) {
      this.speed.x += ((goal.x - this.tip!.x) * w * w - this.speed.x * 1.15 * w) * s;
      this.speed.y += ((goal.y - this.tip!.y) * w * w - this.speed.y * 1.15 * w) * s;
      this.tip = { x: this.tip!.x + this.speed.x * s, y: this.tip!.y + this.speed.y * s };
    }
    const ease = 1 - Math.exp(-9 * dt);
    this.size += (size - this.size) * ease;
    this.rad += (rad - this.rad) * ease;
  }
  /** De bocht: bij de machine gaat de arm omhoog, en bij de hand komt hij van achteren. Die twee punten lopen achter op de hand. */
  private moveBend(dt: number, way: number) {
    const tip = this.tip!, r = this.root, far = Math.hypot(tip.x - r.x, tip.y - r.y), pull = Phaser.Math.Clamp(far * 0.42, 5, 130), a = this.rad * way, wave = 0.16 * Math.sin(this.t * 2.3);
    const goals: Pt[] = [
      { x: r.x + (-0.3 * way + wave) * pull, y: r.y - pull * 0.95 },
      { x: tip.x + (Math.cos(a) * way - 0.1 + wave) * pull * 0.8, y: tip.y + (Math.sin(a) * way - 0.42) * pull * 0.8 },
    ];
    if (this.bend.length < 2 || !dt || goals.some((g, i) => Math.hypot(g.x - this.bend[i].p.x, g.y - this.bend[i].p.y) > 420)) { this.bend = goals.map(p => ({ p, v: { x: 0, y: 0 } })); return; }
    goals.forEach((g, i) => {
      const b = this.bend[i], w = i ? 21 : 27;
      for (let n = Math.ceil(dt / 0.008), s = dt / n; n > 0; n--) {
        b.v.x += ((g.x - b.p.x) * w * w - b.v.x * 1.25 * w) * s; b.v.y += ((g.y - b.p.y) * w * w - b.v.y * 1.25 * w) * s;
        b.p = { x: b.p.x + b.v.x * s, y: b.p.y + b.v.y * s };
      }
    });
  }
  /** De schakels, met gelijke stukjes ertussen: in rust liggen ze over elkaar, hoe verder hij reikt hoe meer er uit de machine komen. */
  private drawLinks(on: boolean, k: number, place: (s: Spr, p: Pt, sx: number, sy: number, z: number, rad: number) => void, depth: number) {
    const [a, d] = [this.root, this.tip!], [b, c] = this.bend.map(x => x.p), pts: Pt[] = [], len = [0];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      pts.push({ x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y });
      if (i) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    const all = len[24], big = 0.62 * this.size, n = on ? Phaser.Math.Clamp(Math.ceil(all / (13 * k * (0.95 + big) / 2)), 6, 34) : 0;
    while (this.links.length < n) this.links.push(this.s.add.sprite(0, 0, 'eggbosses', 'eb_fx_armlink'));
    this.links.forEach((l, i) => {
      if (i >= n) { l.setVisible(false); return; }
      const f = (i + 0.35) / (n + 0.1), s = all * f, j = Math.max(1, len.findIndex(x => x >= s)), q = (s - len[j - 1]) / (len[j] - len[j - 1] || 1), size = k * (0.95 + (big - 0.95) * f);
      place(l, { x: pts[j - 1].x + (pts[j].x - pts[j - 1].x) * q, y: pts[j - 1].y + (pts[j].y - pts[j - 1].y) * q }, size, size, depth + 0.01 + f * 0.01, 0);
    });
  }
  /** Zo staat de hand als niemand hem stuurt: wil hij iemand pakken, dan knijpt hij steeds even in de lucht. */
  private moodLook(film: boolean) {
    if (film || this.mood === 'punch' || this.fold > 0.5) return 'fist';
    if (this.mood === 'hold') return 'grip';
    const beat = (this.t * 1000) % 1700;
    return this.mood === 'reach' && (beat < 150 || (beat > 300 && beat < 450)) ? 'grip' : 'open';
  }
  /** Wie erin zit steekt met zijn hoofd boven de vingers uit, en draait om zijn nek. */
  private drawHeld(show: boolean, foe: Spr, depth: number) {
    const loose = this.body?.loose ?? FULL, s = this.size * loose, tip = this.tip!, cos = Math.cos(this.rad), sin = Math.sin(this.rad), two = this.held.length > 1;
    this.held.forEach((h, i) => {
      const [up, fore] = CHIN[h.texture.key] ?? [20, 0], side = two ? (i ? 12 : -10) : 0, x = (-18.5 + side) * s, y = (-16.5 - (two && i ? 5 : 0)) * s, t = this.t * (5 + this.struggle * 3) + i * 1.9;
      const nx = tip.x + x * cos - y * sin + Math.sin(t * 1.3) * 0.7 * this.struggle, ny = tip.y + x * sin + y * cos + Math.sin(t * 2.1) * 0.6 * this.struggle;
      const a = this.rad + (0.045 + 0.02 * this.struggle) * Math.sin(t);
      // (wie erin zit krimpt mee met de hand, bijvoorbeeld als de machine een portal in valt)
      const own = (h.getData('own') as number | undefined) ?? h.scaleY, k = own * Math.min(1, loose / FULL), fx = -fore * k, fy = up * k;
      h.setData('own', own).setScale(k).setVisible(show).setPosition(nx + fx * Math.cos(a) - fy * Math.sin(a), ny + fx * Math.sin(a) + fy * Math.cos(a)).setRotation(a).setDepth(depth + 0.04 - i * 0.002).setAlpha(foe.alpha);
    });
  }
  /** Een schim van de hand op de plek waar hij nu is; die vervaagt meteen. */
  ghost() {
    const h = this.hand, g = this.s.add.sprite(h.x, h.y, 'eggbosses', h.frame.name).setScale(h.scaleX, h.scaleY).setRotation(h.rotation).setAlpha(0.42).setTint(0xffb060).setDepth(h.depth - 0.06);
    this.s.tweens.add({ targets: g, alpha: 0, duration: 230, onComplete: () => g.destroy() });
  }
  /** De hand laat los wie erin zit: hun sprites, op de plek waar ze nu hangen. */
  drop() { const out = this.held; this.held = []; this.struggle = 1; for (const h of out) h.setRotation(0).setScale((h.getData('own') as number | undefined) ?? h.scaleY); return out; }
  /** Verslagen: hand, schakels, kanon, cabine en voeten vliegen los door de lucht en stuiteren weg (alleen de ring blijft staan). */
  scatter(floor: number) {
    const k = this.body?.k ?? 1, fly = (x: number, y: number, frame: string, size: number, vx: number, vy: number, low: number) =>
      tumble(this.s, this.s.add.sprite(x, y, 'eggbosses', frame).setScale(size).setDepth(DEPTH - 0.1).setTint(0xb2b2b2), vx, vy, floor - low, between(-7, 7), 1500);
    const h = this.now(), arm = this.out(RING_AT.x + ARM_FOOT.x, RING_AT.y + ARM_FOOT.y), foot = this.out(MOUNT_AT.x, MOUNT_AT.y), pod = this.out(-35.5, -48.5), gun = this.out(SGUN_AT.x, SGUN_AT.y);
    // (de hand valt tussen de twee platforms in, niet op je helden)
    fly(h.x, h.y, 'eb_fx_handopen', h.size * k, -between(4, 20), -between(190, 240), 14);
    this.links.filter(l => l.visible).slice(0, 8).forEach((l, i) => fly(l.x, l.y, 'eb_fx_armlink', l.scaleY, between(-130, 40), -between(150, 300) - i * 6, 7));
    fly(arm.x, arm.y, 'eb_fx_sarmfoot', k, between(40, 80), -between(230, 280), 11);
    fly(foot.x, foot.y, 'eb_fx_sgunfoot', k, between(80, 120), -between(170, 210), 13);
    if (!this.gunOff) fly(gun.x, gun.y, 'eb_fx_sgun_8', k, between(20, 60), -between(250, 300), 5);
    fly(pod.x, pod.y, 'eb_fx_spod', k, -between(70, 110), -between(150, 190), 18);
    this.gone = true;
  }
  destroy() { for (const s of [...this.links, this.hand, this.gun, this.mount, this.glow, ...this.held]) s.destroy(); this.links = []; this.held = []; }
}

type HandSpot = { x: number; y: number; size: number; rad: number };
const saucerPlay = (c: MachineCtx, m: MachineDef, name: 'idle' | 'grip' | 'laugh' | 'hurt') => c.foe.play(`eb_${m.key}_${name}body`);
/** De hand in een boog van waar hij nu is naar `to` (`by` trekt de boog). `trail` = met schimmen erachteraan. */
async function handTo(c: MachineCtx, arm: SaucerArm, by: Pt, to: HandSpot, ms: number, ease: string, trail = false) {
  const a = arm.now(), p = { t: 0 };
  let last = 0.1;
  arm.aim = a;
  await c.tween({ targets: p, t: 1, duration: ms, ease, onUpdate: () => {
    const t = p.t, u = 1 - t;
    arm.aim = { x: u * u * a.x + 2 * u * t * by.x + t * t * to.x, y: u * u * a.y + 2 * u * t * by.y + t * t * to.y, size: a.size + (to.size - a.size) * t, rad: a.rad + (to.rad - a.rad) * t };
    if (trail && t > last) { last = t + 0.13; arm.ghost(); }
  } });
  arm.aim = { ...to };
}
/** De hand hangt weer uit zichzelf op zijn plek. */
function letHang(arm: SaucerArm) { arm.aim = undefined; arm.look = undefined; arm.front = false; }
/** Acht stralen vliegen uit een klap van zijn hand, zoals in Sonic Advance 2. */
function starRays(c: MachineCtx, x: number, y: number, size: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, dx = Math.round(Math.cos(a)), dy = Math.round(Math.sin(a)), s = c.scene.add.sprite(x + dx * 7 * size, y + dy * 7 * size, 'eggbosses', `eb_fx_ray_${dx && dy ? 1 : dx ? 2 : 0}`);
    s.setScale(dx > 0 ? -size : size, dy > 0 ? -size : size).setDepth(DEPTH + 1.5);
    const far = (dx && dy ? 21 : 29) * size;
    c.scene.tweens.add({ targets: s, x: x + dx * far, y: y + dy * far, alpha: { value: 0, ease: 'Quad.easeIn' }, duration: 300, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
  }
}
/** Iemand valt uit de hand op de grond: in een boog, tollend, met een stuitertje. */
async function handFall(c: MachineCtx, s: Spr, to: Pt, spin: number, later = 0) {
  const from = { x: s.x, y: s.y }, turn = s.rotation, p = { t: 0 };
  s.setDepth(c.hero.depth + 0.1);
  if (later) await c.wait(later);
  await c.tween({ targets: p, t: 1, duration: 430, ease: 'Linear', onUpdate: () => {
    const t = p.t;
    // (om zijn midden: anders zwaait hij om zijn voeten heen)
    const a = turn * (1 - t) + spin * t, h = s.displayHeight * 0.4, x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t * t - 26 * Math.sin(t * Math.PI);
    s.setRotation(a).setPosition(x - Math.sin(a) * h, y - h + Math.cos(a) * h);
  } });
  s.setRotation(0).setPosition(to.x, to.y);
  audio.sfx('rockethit', { volume: 0.25 });
  wheelDust(c.scene, to.x, to.y, 0, 5, s.depth + 0.1);
}
/** Waar iemand neerkomt die uit de hand valt: vlak voor je fighter, een tweede vlak achter hem (-1 = op de plek van je fighter zelf). */
const landing = (c: MachineCtx, i: number): Pt => ({ x: c.heroHome.x + (i < 0 ? 0 : i ? -54 : 58), y: c.heroHome.y - (i < 0 ? 0 : 1) });

/** Het begin van het gevecht: hij komt als een tol van rechts binnen, met zijn arm opgerold, remt op zijn plek, en dan springt zijn hand eruit. */
export async function saucerEnter(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  const { foe, home, scene } = c, from: Pt = { x: scene.scale.width + 90, y: home.y - 64 }, p = { t: 0 }, rounds = 3;
  arm.fold = 1;
  arm.look = 'fist';
  foe.anims.stop();
  foe.setPosition(from.x, from.y).setFrame(`eb_${m.key}_spinbody_0`);
  audio.sfx('dash', { volume: 0.5 });
  audio.sfx('spindash', { volume: 0.35, rate: 0.8 });
  await c.tween({ targets: p, t: 1, duration: 1050, ease: 'Cubic.easeOut', onUpdate: () => {
    const t = p.t, u = 1 - t, turn = rounds * u;
    foe.setPosition(u * u * from.x + 2 * u * t * (home.x + 34) + t * t * home.x, u * u * from.y + 2 * u * t * (home.y + 24) + t * t * home.y).setRotation(-0.13 * Math.sin(t * Math.PI));
    foe.setFrame(`eb_${m.key}_spinbody_${Math.floor(((SPIN_STEPS - (turn % 1) * SPIN_STEPS) % SPIN_STEPS))}`);
  } });
  foe.setPosition(home.x, home.y).setRotation(0);
  saucerPlay(c, m, 'laugh');
  audio.sfx('spring', { volume: 0.4, rate: 0.7 });
  await c.tween({ targets: arm, fold: 0, duration: 380, ease: 'Back.easeOut' });
  arm.fold = 0;
  // (even in de lucht knijpen: dit is waar je voor moet uitkijken)
  for (let i = 0; i < 2; i++) { arm.look = 'open'; await c.wait(110); arm.look = 'grip'; audio.sfx('cursormove', { volume: 0.5, rate: 0.6 }); await c.wait(90); }
  letHang(arm);
  saucerPlay(c, m, 'idle');
}

/** Zijn laatste schild: de ring draait als een tol en de arm zwiept eromheen, tot hij links bovenlangs komt. */
async function armWhirl(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  const { foe } = c, k = m.scale, a = arm.now(), p = { t: 0 }, rounds = 3;
  let whoosh = 0;
  foe.anims.stop();
  arm.look = arm.held.length ? 'grip' : 'fist';
  audio.sfx('spindash', { volume: 0.55 });
  await c.tween({ targets: p, t: 1, duration: 1150, ease: 'Quad.easeIn', onUpdate: () => {
    const turn = p.t * rounds, ang = -1.37 - turn * Math.PI * 2, far = (62 + 44 * p.t) * (k / 0.8), mid = { x: foe.x, y: foe.y + RING_AT.y * k }, mix = Math.min(1, turn * 3);
    foe.setFrame(`eb_${m.key}_spinbody_${(SPIN_STEPS - Math.floor((turn % 1) * SPIN_STEPS)) % SPIN_STEPS}`);
    const x = mid.x + Math.cos(ang) * far * 1.12, y = mid.y + Math.sin(ang) * far * 0.86;
    arm.aim = { x: a.x + (x - a.x) * mix, y: a.y + (y - a.y) * mix, size: a.size + (1.5 - a.size) * mix, rad: a.rad * (1 - mix) };
    if (turn > whoosh + 0.9) { whoosh++; audio.sfx('whoosh', { volume: 0.4 + 0.2 * whoosh, rate: 0.7 + 0.15 * whoosh }); }
    if (turn > 1) arm.ghost();
  } });
}

/**
 * De greep: hij haalt uit, zijn hand schiet over je fighter heen het beeld uit, daar rammelt het even, en dan komt hij terug met wie hij te pakken heeft.
 * `take` = hun sprites (nog buiten beeld), `got` = nu komt hij met ze in beeld. `all` = zijn laatste schild: eerst zwiept de arm een paar keer rond (en zat er
 * al iemand in de vuist, dan gaat die mee).
 */
export async function armGrab(c: MachineCtx, m: MachineDef, arm: SaucerArm, take: Spr[], got: () => void, all = false) {
  const { scene, foe, heroHome, home } = c, k = m.scale, full = arm.held.length > 0;
  arm.front = true;
  if (all) await armWhirl(c, m, arm);
  else {
    saucerPlay(c, m, 'laugh');
    const a = arm.now();
    arm.look = 'open';
    audio.sfx('speedup', { volume: 0.4 });
    await handTo(c, arm, { x: a.x + 18, y: a.y - 18 }, { x: home.x + 22, y: home.y - 112 * k, size: 1.15, rad: 0.45 }, 330, 'Quad.easeOut');
    await c.wait(110);
  }
  // (niemand meer om te pakken: dan blijft het bij zwaaien)
  if (!take.length) {
    got();
    saucerPlay(c, m, 'grip');
    await handTo(c, arm, { x: foe.x - 30, y: foe.y - 170 * k }, arm.spot(full ? 'hold' : 'punch'), 420, 'Sine.easeOut');
    letHang(arm);
    return;
  }
  arm.look = full ? 'grip' : 'open';
  audio.sfx('whoosh', { volume: 0.85, rate: 0.75 });
  await handTo(c, arm, { x: 196, y: -6 }, { x: -78, y: heroHome.y - 40, size: 2.7, rad: -0.35 }, all ? 300 : 370, 'Quad.easeIn', true);
  saucerPlay(c, m, all ? 'grip' : 'laugh');
  // (buiten beeld: hij graait naar wie daar staat)
  arm.look = 'grip';
  for (let i = 0; i < 2 + take.length; i++) {
    audio.sfx('punch', { volume: 0.4, rate: 0.85 + i * 0.12 });
    scene.cameras.main.shake(90, 0.005);
    wheelDust(scene, 2, heroHome.y - 6 - i * 9, 26, 5, DEPTH);
    await c.wait(95);
  }
  audio.sfx('bosshit', { volume: 0.55 });
  c.burst(4, heroHome.y - 40, 0xffffff, 10);
  arm.held = [...arm.held, ...take];
  arm.struggle = 2;
  got();
  await c.wait(130);
  audio.sfx('whoosh', { volume: 0.6, rate: 0.95 });
  const to = arm.spot('hold');
  await handTo(c, arm, { x: 120, y: 2 }, to, 600, 'Sine.easeInOut');
  await c.tween({ targets: arm.aim, y: to.y + 7, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
  arm.struggle = 1;
  letHang(arm);
}

/** Zijn zelfvernietiging gaat aan: de sirene loeit, en vanaf nu knippert hij rood. */
export async function saucerAlarm(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  saucerPlay(c, m, 'grip');
  arm.alarm = 1;
  arm.pace = 1.1;
  for (let i = 0; i < 3; i++) {
    audio.sfx('timer', { volume: 0.55, rate: 0.8 });
    c.scene.cameras.main.shake(120, 0.004);
    await c.wait(300);
  }
}

/** De tijd is om: hij schudt wie hij vast heeft steeds harder door elkaar, en knijpt dan dicht. `crush` = nu is die held KO, `down` = nu ligt hij op de grond. */
export async function armSqueeze(c: MachineCtx, m: MachineDef, arm: SaucerArm, crush: () => void, down: (who: Spr) => void) {
  const { scene } = c, s = arm.spot('hold');
  saucerPlay(c, m, 'laugh');
  arm.front = true;
  audio.sfx('speedup', { volume: 0.45, rate: 0.8 });
  await handTo(c, arm, { x: s.x, y: s.y - 16 }, { x: s.x - 6, y: s.y - 9, size: 2.1, rad: 0.08 }, 260, 'Back.easeOut');
  const aim = arm.aim!, x = aim.x;
  for (let i = 0; i < 5; i++) {
    arm.struggle = 2 + i * 0.6;
    audio.sfx('timer', { volume: 0.4, rate: 0.9 + i * 0.2 });
    await c.tween({ targets: aim, x: x + (i % 2 ? -1 : 1) * (2 + i * 0.7), size: 2.1 + i * 0.03, duration: 58 - i * 4, yoyo: true, ease: 'Sine.easeInOut' });
  }
  const p = arm.palm(), who = arm.drop();
  arm.look = 'fist';
  aim.x = x;
  starRays(c, p.x, p.y - 10, 1.8);
  fx(c, p.x, p.y - 12, 'eb_fx_pop', 1.5);
  audio.sfx('rockethit', { volume: 0.6 });
  audio.sfx('monitorbreak', { volume: 0.45 });
  scene.cameras.main.shake(260, 0.011);
  crush();
  // (de vuist klapt dicht, en wie erin zat schiet er als een kurk uit)
  void c.tween({ targets: aim, size: 1.75, y: aim.y + 6, duration: 110, ease: 'Back.easeOut' });
  await Promise.all(who.map(async (h, i) => { const to = landing(c, i); await handFall(c, h, to, -Math.PI * 2); down(h); }));
  await c.wait(260);
  letHang(arm);
}

/** De hand schrikt, springt open en laat vallen wie erin zit; ze komen op hun voeten terecht (`land`). */
export async function armFree(c: MachineCtx, arm: SaucerArm, land: (who: Spr) => void) {
  arm.aim = arm.now();
  arm.look = 'grip';
  audio.sfx('spring', { volume: 0.45, rate: 0.8 });
  await c.tween({ targets: arm.aim, x: arm.aim.x + 7, y: arm.aim.y - 10, rad: 0.3, size: 2, duration: 110, ease: 'Quad.easeOut' });
  const who = arm.drop(), p = arm.palm();
  arm.look = 'open';
  c.burst(p.x, p.y, 0xffffff, 12);
  c.burst(p.x, p.y, 0x7cf07c, 8);
  arm.aim = undefined;
  await Promise.all(who.map(async (h, i) => { await handFall(c, h, landing(c, i), i ? -Math.PI * 2 : Math.PI * 2, i * 90); land(h); }));
  arm.look = undefined;
}
/** Een windstoot: de hand waait open. Geeft terug wie eruit vliegt, op de plek waar ze nu zijn (de battle laat ze landen). */
export async function armGust(c: MachineCtx, arm: SaucerArm) {
  arm.aim = arm.now();
  arm.struggle = 3;
  for (let i = 0; i < 3; i++) await c.tween({ targets: arm.aim, x: arm.aim.x - 3 - i, rad: -0.12 * (i + 1), duration: 70, yoyo: true, ease: 'Sine.easeInOut' });
  const who = arm.drop(), p = arm.palm();
  arm.look = 'open';
  audio.sfx('spring', { volume: 0.4, rate: 0.9 });
  c.burst(p.x, p.y, 0xe8f4ff, 14);
  c.scene.time.delayedCall(500, () => { arm.look = undefined; });
  arm.aim = undefined;
  return who;
}
/** Wie uit de hand waaide (of eruit geblazen werd) komt naast je fighter neer, of op zijn plek (-1). */
export const armLand = (c: MachineCtx, s: Spr, i: number) => handFall(c, s, landing(c, i), -Math.PI * 2);

/** Big Punch: niemand meer om te pakken, dus dan slaat hij je fighter: uithalen, en met een zwiep neer, met de acht stralen uit Sonic Advance 2. */
export async function armPunch(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  const { scene, home } = c, k = m.scale, short = past(c), hit: Pt = { x: c.heroC.x + (short ? 54 : c.blocked ? 18 : 6), y: short ? c.heroHome.y - 20 : c.heroC.y - 6 };
  const big = 2.3, a = arm.now();
  saucerPlay(c, m, 'laugh');
  arm.front = true;
  arm.look = 'fist';
  audio.sfx('speedup', { volume: 0.45 });
  await handTo(c, arm, { x: a.x + 22, y: a.y - 26 }, { x: home.x + 30, y: home.y - 114 * k, size: 1.45, rad: 0.6 }, 380, 'Back.easeOut');
  await c.wait(150);
  hopLater(c, 90);
  audio.sfx('whoosh', { volume: 0.9, rate: 0.85 });
  await handTo(c, arm, { x: 236, y: 6 }, { x: hit.x + 20 * big * k, y: hit.y - 2, size: big, rad: -0.18 }, 250, 'Quad.easeIn', true);
  if (!c.missed || short) {
    starRays(c, hit.x, hit.y, 1.9);
    fx(c, hit.x, hit.y, 'eb_fx_pop', 1.5);
    audio.sfx(c.blocked ? 'shield' : 'rockethit', { volume: short ? 0.45 : 0.7 });
    scene.cameras.main.shake(short ? 130 : 240, short ? 0.006 : 0.012);
    if (short) wheelDust(scene, hit.x, c.heroHome.y, 0, 9, DEPTH - 0.1);
  }
  c.strike();
  const now = arm.aim!;
  if (c.missed && c.dodged) await handTo(c, arm, { x: now.x - 40, y: now.y + 10 }, { x: now.x - 52, y: now.y - 22, size: big, rad: 0.1 }, 170, 'Quad.easeOut');
  else await c.tween({ targets: now, x: now.x + (c.blocked ? 22 : 5), y: now.y - (c.blocked ? 12 : 3), rad: c.blocked ? 0.25 : -0.1, duration: 130, ease: 'Quad.easeOut' });
  await c.wait(90);
  const rest = arm.spot('punch');
  await handTo(c, arm, { x: 210, y: 20 }, rest, 430, 'Sine.easeInOut');
  letHang(arm);
  saucerPlay(c, m, 'idle');
}

/** Laser Gun: zijn kanon draait naar de held, laadt op terwijl het beeld donker wordt, en schiet één dikke straal. */
export async function saucerBeam(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  const { scene, foe } = c, short = past(c), W = scene.scale.width, H = scene.scale.height;
  const aimAt: Pt = { x: c.heroC.x + (short ? 56 : 0), y: short ? c.heroHome.y - 2 : c.heroC.y - 4 };
  const ball = { x: foe.x + SGUN_AT.x * m.scale, y: foe.y + SGUN_AT.y * m.scale };
  arm.gunAim = Phaser.Math.RadToDeg(Math.atan2(aimAt.y - ball.y, ball.x - aimAt.x));
  audio.sfx('cursormove', { volume: 0.5, rate: 0.7 });
  await c.wait(200);
  audio.sfx('beamcharge', { volume: 0.5 });
  // (alles wordt donker, behalve hij zelf en wat er licht geeft)
  const dark = scene.add.rectangle(0, 0, W, H, 0x05061a, 0).setOrigin(0).setDepth(3.5), glow = scene.add.circle(0, 0, 4, 0xffa040, 0.9).setDepth(DEPTH + 1).setBlendMode(ADD), core = scene.add.circle(0, 0, 2, 0xffffff).setDepth(DEPTH + 1.1);
  void c.tween({ targets: dark, fillAlpha: 0.62, duration: 420, ease: 'Sine.easeOut' });
  const p = { t: 0 };
  let spark = 0;
  await c.tween({ targets: p, t: 1, duration: 620, ease: 'Sine.easeIn', onUpdate: () => {
    const q = arm.muzzle(), t = p.t;
    glow.setPosition(q.x, q.y).setRadius(3 + 9 * t + Math.sin(t * 60));
    core.setPosition(q.x, q.y).setRadius(1 + 4 * t);
    if (t > spark) {
      // (vonkjes die de loop in gezogen worden)
      spark = t + 0.05;
      const a = between(0, Math.PI * 2), far = between(16, 30), s = scene.add.rectangle(q.x + Math.cos(a) * far, q.y + Math.sin(a) * far, between(3, 6), 1.5, 0xffd080).setRotation(a).setDepth(DEPTH + 1);
      scene.tweens.add({ targets: s, x: q.x, y: q.y, scaleX: 0.3, duration: 170, ease: 'Quad.easeIn', onComplete: () => s.destroy() });
    }
  } });
  hopLater(c, 0);
  // vuur
  const from = arm.muzzle(), way = Math.atan2(aimAt.y - from.y, aimAt.x - from.x), blocked = c.blocked && !c.missed, stop = c.missed && c.dodged ? 420 : Math.hypot(aimAt.x - from.x, aimAt.y - from.y) - (blocked ? 24 : 0);
  const end: Pt = { x: from.x + Math.cos(way) * stop, y: from.y + Math.sin(way) * stop }, g = scene.add.graphics().setDepth(DEPTH + 0.9), hot = scene.add.graphics().setDepth(DEPTH + 0.8).setBlendMode(ADD);
  audio.sfx('laser', { volume: 0.7, rate: 0.85 });
  arm.gunBack = 7;
  scene.cameras.main.shake(300, 0.007);
  if (!(c.missed && c.dodged)) {
    fx(c, end.x, end.y, 'eb_fx_pop', 1.5);
    c.burst(end.x, end.y, 0xffc060, 14);
    if (short) wheelDust(scene, end.x, c.heroHome.y, 0, 8, DEPTH - 0.1);
    else if (blocked) audio.sfx('shield', { volume: 0.5 });
  }
  let bit = 0;
  const draw = () => {
    const t = p.t, q = arm.muzzle(), w = (t < 0.1 ? t * 10 : t > 0.68 ? (1 - t) / 0.32 : 1) * (1 + 0.16 * Math.sin(t * 70));
    g.clear(); hot.clear();
    for (const [gg, col, wide, al] of [[hot, 0xff6a20, 19, 0.5], [hot, 0xff9a30, 13, 0.75], [g, 0xffe060, 8, 1], [g, 0xffffff, 4, 1]] as Array<[Phaser.GameObjects.Graphics, number, number, number]>) {
      gg.lineStyle(wide * w, col, al).lineBetween(q.x, q.y, end.x, end.y);
      gg.fillStyle(col, al).fillCircle(q.x, q.y, wide * w * 0.62).fillCircle(end.x, end.y, wide * w * 0.75);
    }
    glow.setPosition(q.x, q.y).setRadius(12 * w); core.setPosition(q.x, q.y).setRadius(5 * w);
    if (!(c.missed && c.dodged) && t > bit && t < 0.75) { bit = t + 0.09; const a = way + Math.PI + between(-1.1, 1.1); fling(scene, end.x, end.y, Math.cos(a) * between(60, 170), Math.sin(a) * between(60, 170) - 40, { r: between(1, 2.4), ms: 320, depth: DEPTH + 1 }); }
  };
  // (de straal staat er al op het moment van de klap: daarna staat het beeld even stil)
  p.t = 0.09;
  draw();
  c.strike();
  await c.tween({ targets: p, t: 1, duration: 400, onUpdate: draw });
  for (const o of [g, hot, glow, core]) o.destroy();
  void c.tween({ targets: dark, fillAlpha: 0, duration: 260 }).then(() => dark.destroy());
  await c.wait(140);
  arm.gunAim = undefined;
}

/** Zijn laatste schild: zijn kanon breekt af, net als in Sonic Advance 2 als je het kapot slaat. */
export function gunPop(c: MachineCtx, m: MachineDef, arm: SaucerArm) {
  if (arm.gunOff) return;
  const p = { x: c.foe.x + SGUN_AT.x * m.scale, y: c.foe.y + SGUN_AT.y * m.scale };
  arm.gunOff = true;
  fx(c, p.x - 4, p.y, 'eb_fx_boom', 1.1);
  audio.sfx('explosion', { volume: 0.5 });
  tumble(c.scene, c.scene.add.sprite(p.x, p.y, 'eggbosses', 'eb_fx_sgun_8').setScale(m.scale).setDepth(DEPTH - 0.1), -between(70, 100), -between(230, 270), c.home.y + 8, -between(6, 9));
}
/** En daarna rookt het gat waar het zat. */
export function saucerSmoke(s: Phaser.Scene, foe: Spr) { smoke(s, foe.x + (SGUN_AT.x + between(-3, 3)) * foe.scaleX, foe.y + (SGUN_AT.y + 2) * foe.scaleY, foe.depth + 0.1); }

/** De zelfvernietiging: hij trilt en knippert steeds sneller, en dan is alles wit. `boom` = het beeld is helemaal wit (nu wordt hij een wrak, en vliegt alles eraf). */
export async function saucerBlast(c: MachineCtx, m: MachineDef, arm: SaucerArm, boom: () => void) {
  const { scene, foe, home } = c, k = m.scale, soft = settings.flashes !== 0;
  saucerPlay(c, m, 'laugh');
  arm.struggle = 3;
  for (let i = 0; i < 8; i++) {
    arm.pace = 2 + i * 0.9;
    arm.alarm = 1 + i * 0.09;
    audio.sfx('timer', { volume: 0.5, rate: 0.9 + i * 0.13 });
    foe.setScale(k * (1 + i * 0.016));
    await c.tween({ targets: foe, x: home.x + (i % 2 ? 1 : -1) * (1.6 + i * 0.8), duration: 118 - i * 9, yoyo: true, ease: 'Sine.easeInOut' });
  }
  const x = foe.x, y = foe.y + RING_AT.y * k, ball = scene.add.circle(x, y, 20, soft ? 0xffb060 : 0xffffff, soft ? 0.55 : 1).setDepth(DEPTH + 4), wave = scene.add.circle(x, y, 20).setStrokeStyle(6, 0xffe08a, 0.9).setDepth(DEPTH + 4.1);
  audio.sfx('bigexplosion', { volume: 0.95 });
  audio.sfx('explosion2', { volume: 0.6 });
  scene.cameras.main.shake(1000, 0.018);
  scene.tweens.add({ targets: wave, scale: 24, alpha: 0, duration: 620, ease: 'Quad.easeOut', onComplete: () => wave.destroy() });
  await c.tween({ targets: ball, scale: 25, duration: 260, ease: 'Quad.easeIn' });
  arm.alarm = 0;
  foe.setScale(k).setPosition(home.x, home.y);
  boom();
  await c.wait(130);
  c.strike();
  for (let i = 0; i < 9; i++) scene.time.delayedCall(i * 85, () => { fx(c, between(150, 440), between(40, 200), i % 3 ? 'eb_fx_pop' : 'eb_fx_boom', between(1.1, 1.8), DEPTH + 2); if (i % 2 === 0) audio.sfx('explosion', { volume: 0.4 }); });
  void c.tween({ targets: ball, alpha: 0, duration: 620, ease: 'Sine.easeIn' }).then(() => ball.destroy());
  await c.wait(520);
}

/**
 * Verslagen: ontploffingen over de hele machine, die steeds donkerder wordt, en dan vliegt Eggman weg
 * in zijn Egg Mobile (de machine blijft leeg en kapot achter en vervaagt). `look` = de kant waar de Egg Cube op lag, de bevroren wielen van de Egg Chaser,
 * of de romp van de Aero Egg, de Egg Bomber Tank en de Egg Saucer zonder wat er los aan hangt; `loose` = nu breekt dat eraf.
 */
export async function machineDefeat(c: MachineCtx, m: MachineDef, pose = 0, look = '', loose?: () => void) {
  const { scene, foe } = c;
  // (Hammer Down: hing de hamer nog in de lucht, dan stort die eerst op zijn voet)
  if (pose > 0) await hammerMove(c, m, pose, 0);
  foe.setFrame(`eb_${m.key}_ko${look}_0`);
  foe.anims.stop();
  const w = foe.displayWidth, h = foe.displayHeight;
  const left = foe.x - w * foe.originX, top = foe.y - h * foe.originY;
  audio.voice('eggmandefeat');
  scene.cameras.main.shake(900, 0.008);
  for (let i = 0; i < 10; i++) {
    scene.time.delayedCall(i * 110, () => {
      fx(c, left + Phaser.Math.Between(6, Math.max(8, w - 6)), top + Phaser.Math.Between(6, Math.max(8, h - 6)), i % 3 ? 'eb_fx_pop' : 'eb_fx_boom', 1.1, DEPTH + 2);
      if (i % 2 === 0) audio.sfx('explosion', { volume: 0.45 });
      if (i % 4 === 0) foe.setTintFill(0xffffff);
      else foe.clearTint();
    });
  }
  await c.wait(1150);
  foe.clearTint();
  audio.sfx('bigexplosion');
  fx(c, left + w / 2, top + h / 2, 'eb_fx_boom', 1.8, DEPTH + 2);
  foe.setFrame(`eb_${m.key}_dead${look}_0`);
  if (m.key === 'chaser') looseWheels(c, m, look);
  loose?.();
  await eggmanFlees(c, m, { x: left + w * 0.45, y: top + Math.min(30, h * 0.3) });
}
/** Eggman ontsnapt uit wat er van zijn machine over is, en die vervaagt. */
export async function eggmanFlees(c: MachineCtx, m: MachineDef, from: Pt) {
  const { scene, foe } = c, pod = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(1).setDepth(DEPTH + 3).play(m.sa3 ? 'eb_fx_pod3' : 'eb_fx_pod2');
  await arc(c, pod, from, { x: scene.scale.width + 60, y: -50 }, 900, 30, 'Quad.easeIn');
  pod.destroy();
  await c.tween({ targets: foe, alpha: 0, duration: 400 });
}
