// De rank-meter links in het veld (de tension-meter van Sonic Rush) en de korte rank-flits na een gewonnen wave.
// Regels in data/ranks.ts; ontwerp en keuzes van Duncan in docs/design/rings.md. Sprites: atlas 'rankfx' (tools/build_rankfx.py).
import Phaser from 'phaser';
import { audio } from '../audio';
import type { Rank } from '../data/ranks';
import { markHud } from './battleCamera';
import { text } from './uiKit';

const W = 480;
/**
 * Hoeveel van de 9 segmenten nog branden: rood (S) bovenin, geel (A), blauw (B) onderin; wat weg is, wordt wit.
 * In een duo betekenen de banden de duo-pars, en zolang de vijanden je niet raakten (SS) staat er een gouden gloed
 * achter de meter met fonkels die langzaam omhoog drijven (Duncans keuze E1: "super clean en neemt niet meer ruimte").
 * Niks knippert (Duncan: dat is irritant).
 */
const LIT: Record<Rank, number> = { SS: 9, S: 9, A: 6, B: 3, C: 0 };
const range = (n: number, p: string) => [...Array(n).keys()].map(i => `${p}${i}`);
/** De ster bovenop: S en SS fonkelen (Rush' overcharge), A draait (200-300 tension), B (0-200), C is grijs. */
const STAR: Record<Rank, { frames: string[]; ms: number; tint?: number }> = {
  SS: { frames: range(7, 'star_c'), ms: 80 },
  S: { frames: range(7, 'star_c'), ms: 80 },
  A: { frames: range(14, 'star_b'), ms: 70 },
  B: { frames: range(3, 'star_a'), ms: 220 },
  C: { frames: ['star_a0'], ms: 1000, tint: 0x5a5a72 },
};
const STEP = 6;

export class RankMeter {
  readonly root: Phaser.GameObjects.Container;
  private star: Phaser.GameObjects.Image;
  private pills: Phaser.GameObjects.Image[] = [];
  private clock: Phaser.GameObjects.Image;
  private digits: Phaser.GameObjects.Container;
  private rank: Rank = 'S';
  private frame = 0;
  private acc = 0;
  private timer: Phaser.Time.TimerEvent;
  /** SS (duo, nog geen klap): de gloed en de fonkels */
  private glow?: Phaser.GameObjects.Image;
  private sparks?: Phaser.GameObjects.Particles.ParticleEmitter;

  /** (x, y): linkerbovenhoek van het bovenste segment; de ster staat erboven. */
  constructor(private s: Phaser.Scene, x: number, y: number) {
    this.root = markHud(s.add.container(x, y).setDepth(19));
    // (elk ster-frame is een hele cel van 23x24 uit de Rush-sheet, met de medaille steeds op dezelfde plek: zo hapert hij niet)
    this.star = s.add.image(-2, -22, 'rankfx', 'star_c0').setOrigin(0);
    this.clock = s.add.image(0, 0, 'rankfx', 'clock').setOrigin(0);
    this.digits = s.add.container(19, 0);
    this.root.add([this.star, this.clock, this.digits]);
    this.build(9);
    this.timer = s.time.addEvent({ delay: 40, loop: true, callback: () => this.tick(40) });
    this.paint();
  }

  get current() { return this.rank; }

  /** 9 segmenten (solo) of 12 (duo); het klokje schuift mee naar onder de meter. */
  private build(n: number) {
    if (this.pills.length === n) return;
    this.pills.forEach(p => p.destroy());
    this.pills = [];
    for (let i = 0; i < n; i++) this.pills.push(this.s.add.image(0, i * STEP, 'rankfx', 'pill_red').setOrigin(0));
    this.root.addAt(this.pills, 0);
    const by = (n - 1) * STEP + 12;
    this.clock.setY(by);
    this.digits.setY(by + 2);
  }

  private tick(ms: number) {
    const st = STAR[this.rank];
    this.acc += ms;
    if (this.acc < st.ms) return;
    this.acc = 0;
    this.frame = (this.frame + 1) % st.frames.length;
    this.star.setFrame(st.frames[this.frame]);
  }

  /** De kleur van segment i als hij brandt: rood, geel, blauw. */
  private light(p: Phaser.GameObjects.Image, i: number) {
    p.clearTint().setFrame(i < 3 ? 'pill_red' : i < 6 ? 'pill_yellow' : 'pill_blue');
  }

  /** SS aan: een zachte gouden gloed achter de meter en fonkels die langzaam omhoog drijven (geen knipperen). */
  private ssOn() {
    if (this.glow) return;
    const key = 'rank_ssglow';
    if (!this.s.textures.exists(key)) {
      // (een ovaal dat naar alle kanten helemaal uitdooft: van een cirkel in een smal plaatje zag je op een lichte lucht de rechte rand)
      const t = this.s.textures.createCanvas(key, 60, 112)!;
      const ctx = t.getContext();
      ctx.scale(60 / 112, 1);
      const g = ctx.createRadialGradient(56, 56, 2, 56, 56, 56);
      g.addColorStop(0, 'rgba(255,214,60,0.95)');
      g.addColorStop(0.45, 'rgba(255,196,40,0.55)');
      g.addColorStop(1, 'rgba(255,180,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 112, 112);
      t.refresh();
    }
    // (gewoon mengen en niet optellen: dan is hij op een lichte lucht ook goud, en niet wit)
    this.glow = this.s.add.image(9.5, 22, key).setAlpha(0);
    this.root.addAt(this.glow, 0);
    this.s.tweens.add({ targets: this.glow, alpha: 1, duration: 300 });
    this.sparks = this.s.add.particles(0, 0, 'ui', {
      frame: 'sparkle_0', x: { min: -3, max: 22 }, y: { min: 10, max: 52 },
      speedY: { min: -26, max: -14 }, speedX: { min: -4, max: 4 }, lifespan: 1300, frequency: 170, quantity: 1,
      scale: { start: 0.7, end: 0.15 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD',
    });
    this.root.add(this.sparks);
  }

  /** SS weg (geraakt): de gloed dooft en een paar fonkels schieten één keer naar buiten. */
  private ssOff(burst: boolean) {
    const glow = this.glow, sparks = this.sparks;
    this.glow = undefined;
    this.sparks = undefined;
    sparks?.stop();
    if (sparks) this.s.time.delayedCall(1400, () => sparks.destroy());
    if (glow) {
      if (burst) this.s.tweens.add({ targets: glow, alpha: 0, scaleX: 1.5, scaleY: 1.3, duration: 260, ease: 'Quad.In', onComplete: () => glow.destroy() });
      else glow.destroy();
    }
    if (!burst) return;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = this.s.add.image(9.6, 14, 'ui', 'sparkle_0').setScale(0.8).setBlendMode(Phaser.BlendModes.ADD);
      this.root.add(sp);
      this.s.tweens.add({ targets: sp, x: sp.x + Math.cos(a) * 22, y: sp.y + Math.sin(a) * 22, alpha: 0, scale: 0.2, duration: 360, ease: 'Cubic.Out', onComplete: () => sp.destroy() });
    }
  }

  private paint() {
    const n = this.pills.length, lit = Math.min(n, LIT[this.rank]);
    this.pills.forEach((p, i) => { if (i < n - lit) p.clearTint().setFrame('pill_white'); else this.light(p, i); });
    const st = STAR[this.rank];
    this.star.setFrame(st.frames[this.frame % st.frames.length]);
    if (st.tint) this.star.setTint(st.tint); else this.star.clearTint();
  }

  /** Nieuwe rank. Omlaag: de segmenten die weg gaan flitsen één keer wit, van boven naar beneden (zoals in Rush). */
  set(rank: Rank, animate = true) {
    if (rank === this.rank) return;
    const n = this.pills.length, from = Math.min(n, LIT[this.rank]), to = Math.min(n, LIT[rank]);
    if (this.rank === 'SS') { this.ssOff(animate); if (animate && to === from) audio.sfx('statdown', { volume: 0.45 }); }
    this.rank = rank;
    this.frame = 0;
    if (!animate || to >= from) { this.paint(); return; }
    audio.sfx(rank === 'C' ? 'hurtrings' : 'statdown', { volume: 0.45 });
    const st = STAR[rank];
    this.star.setFrame(st.frames[0]);
    if (st.tint) this.star.setTint(st.tint); else this.star.clearTint();
    for (let k = 0; k < from - to; k++) {
      const p = this.pills[n - from + k];
      this.s.time.delayedCall(k * 55, () => {
        if (!p.active) return;
        p.setTintFill(0xffffff);
        this.s.time.delayedCall(70, () => { if (p.active) p.clearTint().setFrame('pill_white'); });
      });
    }
  }

  /** De beurt die eraan komt, in Rush-cijfers: wit, geel op de laatste beurt binnen de par, daarna rood (zoals TIME in Sonic). Knippert niet. */
  turn(n: number, par: number) {
    this.digits.removeAll(true);
    let x = 0;
    for (const ch of String(Math.min(99, n))) {
      const d = this.s.add.image(x, 0, 'rankfx', `rd${ch}`).setOrigin(0);
      if (n > par) d.setTint(0xff4a3a);
      else if (n === par) d.setTint(0xffd23a);
      this.digits.add(d);
      x += d.width + 1;
    }
  }

  /** Nieuwe wave: weer vol; in een duo met de SS-gloed erbij. */
  reset(par: number, duo = false) {
    this.build(9);
    this.ssOff(false);
    this.rank = duo ? 'SS' : 'S';
    this.frame = 0;
    this.paint();
    if (duo) this.ssOn();
    this.turn(1, par);
  }

  setVisible(v: boolean) { this.root.setVisible(v); return this; }
  /** (voor tests en mock-ups) staat het SS-effect aan? */
  get ssShown() { return !!this.glow; }

  destroy() {
    this.timer.remove();
    this.root.destroy();
  }
}

/**
 * De rank van een gewonnen wave: de letter komt met strepen van rechts het scherm in, klapt neer (met fonkels bij een S)
 * en schiet dan naar de meter links. Kort, ongeveer een seconde (Duncan: "gewoon een snel iets").
 */
export function rankFlash(s: Phaser.Scene, rank: Rank, x: number, y: number, to = { x: 16, y: 96 }, speed = 1): Promise<void> {
  const c = markHud(s.add.container(0, 0).setDepth(60));
  const icon = s.add.image(W + 40, y, 'rankfx', `rank_${rank}`).setScale(2);
  const lines = [-16, -4, 10].map((dy, i) => s.add.rectangle(W + 20 + i * 12, y + dy, 70 - i * 14, 2, 0xffffff, 0.85).setOrigin(0, 0.5));
  c.add([...lines, icon]);
  audio.sfx('whoosh', { volume: 0.45 });
  const t = (ms: number) => ms / speed;
  return new Promise(res => {
    s.tweens.add({ targets: lines, x: x - 30, alpha: 0, duration: t(240), ease: 'Cubic.Out' });
    s.tweens.add({
      targets: icon, x, duration: t(170), ease: 'Cubic.Out',
      onComplete: () => {
        audio.sfx(rank === 'S' || rank === 'SS' ? 'relicget' : rank === 'C' ? 'statdown' : 'ringchime', { volume: 0.55 });
        icon.setScale(2.6);
        s.tweens.add({ targets: icon, scale: 2, duration: t(110), ease: 'Back.Out' });
        // een ring die openklapt, en bij een S fonkels eromheen
        const burst = s.add.graphics();
        c.add(burst);
        s.tweens.addCounter({ from: 0, to: 1, duration: t(300), onUpdate: tw => {
          const v = tw.getValue() ?? 0;
          burst.clear().lineStyle(3 - 2 * v, 0xffffff, 1 - v).strokeCircle(x, y, 18 + 26 * v);
        } });
        if (rank === 'S' || rank === 'SS') for (const [dx, dy] of rank === 'SS' ? [[-40, -22], [38, -26], [-36, 24], [40, 20], [0, -34], [0, 32]] : [[-30, -22], [28, -26], [-26, 24], [30, 20]]) {
          const sp = s.add.sprite(x + dx, y + dy, 'ui', 'sparkle_0').setScale(1.5).play('sparkle');
          c.add(sp);
        }
        s.time.delayedCall(t(430), () => {
          s.tweens.add({
            targets: icon, x: to.x, y: to.y, scale: 0.6, alpha: 0, duration: t(230), ease: 'Cubic.In',
            onComplete: () => { c.destroy(); res(); },
          });
        });
      },
    });
  });
}
