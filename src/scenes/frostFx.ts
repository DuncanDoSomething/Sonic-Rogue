// ---------------------------------------------------------------------------
// De kou van de Egg Chaser (Frost Wheels, zie data/bossRules.ts): het blok ijs waar je character in vast kan zitten, en de Blizzard na zijn
// laatste schild. Alleen wat je ziet: wat het doet staat in BattleScene. Het blok en de scherven zijn eigen pixels (tools/eggbosses/build.py).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import type { Fighter } from '../data/fighters';
import { audio } from '../audio';
import { markField } from './battleCamera';

type Spr = Phaser.GameObjects.Sprite;
const between = Phaser.Math.FloatBetween;
/** de hoogte van het veld: daaronder begint het tekstvak */
const FIELD_H = 222;

// ---------------------------------------------------------------- het blok ijs
/** Cream is klein, Tails en Silver zijn lang: die hebben een eigen maat blok. */
const SIZE: Record<string, 's' | 'm' | 'l'> = { cream: 's', tails: 'l', silver: 'l' };
/** Hoe hoog een blok is (op schaal 1), zodat de losse woorden erboven staan en niet over de sneeuw erop. */
export const blockHeight = (f: Fighter) => ({ s: 42, m: 50, l: 60 })[SIZE[f.def.id] ?? 'm'];
/** Zo'n tint heeft wie erin zit (het blok zelf maakt hem al blauw). */
const INSIDE = 0xd0ecff;

/** Het blok ijs om een fighter heen. Het gaat overal met hem mee, ook als hij wisselt, en hij staat er stil in met zijn klap-pose. */
export class IceBlock {
  private s: Spr;
  private pose?: { key: string; frame: string | number };
  private key: string;
  private glint = 1600;
  private jolt = 0;
  /** `grow`: hij komt er nu net in, dus het ijs groeit van de grond omhoog (anders staat het er meteen: hij kwam er al mee van de bank). */
  constructor(private scene: Phaser.Scene, readonly f: Fighter, grow: boolean) {
    this.key = `eb_fx_block${SIZE[f.def.id] ?? 'm'}`;
    this.s = scene.add.sprite(0, 0, 'eggbosses', `${this.key}_${grow ? 'grow0' : '0'}`).setVisible(false);
    if (grow) this.s.play(`${this.key}_grow`);
    const hurt = scene.anims.get(f.anim('hurt'))?.frames, last = hurt?.[hurt.length - 1];
    if (last) this.pose = { key: last.textureKey, frame: last.textureFrame };
  }
  /** Elk frame. `turns` = zoveel beurten zit hij nog vast (bij de laatste zitten er barsten in). */
  update(spr: Spr, turns: number, dt: number) {
    const { s, key } = this, growing = s.anims.isPlaying && s.anims.currentAnim?.key === `${key}_grow`, white = spr.tintFill;
    // (de animatie van zijn sprite loopt gewoon door, maar je ziet alleen deze pose)
    if (this.pose) spr.setTexture(this.pose.key, this.pose.frame);
    if (!white && spr.tintTopLeft !== INSIDE) spr.setTint(INSIDE);
    this.jolt = Math.max(0, this.jolt - dt);
    const shake = this.jolt > 0 ? Math.sign(Math.sin(this.jolt / 14)) * 2 : 0;
    s.setVisible(spr.visible).setAlpha(spr.alpha).setScale(spr.scaleY).setPosition(spr.x + shake, spr.y + 2).setAngle(spr.angle).setDepth(spr.depth + 0.1);
    if (white) s.setTintFill(0xffffff); else s.clearTint();
    if (growing) return;
    if (turns <= 1) { s.anims.stop(); s.setFrame(`${key}_crack`); return; }
    this.glint -= dt;
    if (this.glint <= 0) { this.glint = 2400; s.play(`${key}_shine`); }
  }
  /** Er gaat een beurt voorbij: hij duwt ertegen, en het ijs kraakt. */
  shake() {
    this.jolt = 420;
    audio.sfx('monitorbreak', { volume: 0.25, rate: 1.9 });
    const { s } = this;
    for (let i = 0; i < 5; i++) this.bit(s.x + between(-26, 26), s.y - between(20, s.displayHeight - 10), between(-50, 50), between(-90, -30), 0.5);
  }
  /** Weg. `broke`: het blok breekt om hem heen (anders ging hij er gewoon mee van het veld). */
  end(broke: boolean) {
    const { s, scene } = this;
    if (broke && s.visible && s.active) {
      const h = s.displayHeight, x = s.x, y = s.y;
      audio.sfx('monitorbreak', { volume: 0.7, rate: 1.5 });
      audio.sfx('freeze', { volume: 0.35, rate: 1.7 });
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, far = between(70, 190);
        this.bit(x + Math.cos(a) * 26, y - h * 0.5 + Math.sin(a) * h * 0.36, Math.cos(a) * far, Math.sin(a) * far - 90, between(0.8, 1.3));
      }
      const flash = markField(scene.add.sprite(x, y, 'eggbosses', `${this.key}_0`).setScale(s.scaleX).setDepth(s.depth + 0.1).setTintFill(0xffffff));
      scene.tweens.add({ targets: flash, alpha: 0, scaleX: s.scaleX * 1.12, duration: 200, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    }
    s.destroy();
  }
  /** Eén scherf die wegvliegt en valt. */
  private bit(x: number, y: number, vx: number, vy: number, k: number) {
    const p = markField(this.scene.add.image(x, y, 'eggbosses', `eb_fx_shard_${Phaser.Math.Between(0, 4)}`).setScale(1.5 * k).setAngle(Phaser.Math.Between(0, 359)).setDepth(16));
    const m = { t: 0 }, ms = between(460, 700), turn = between(-260, 260), a0 = p.angle;
    this.scene.tweens.add({ targets: m, t: 1, duration: ms, onUpdate: () => {
      const s = (m.t * ms) / 1000;
      p.setPosition(x + vx * s, y + vy * s + 260 * s * s).setAngle(a0 + turn * m.t).setAlpha(m.t < 0.65 ? 1 : (1 - m.t) / 0.35);
    }, onComplete: () => p.destroy() });
  }
}

// ---------------------------------------------------------------- de Blizzard
interface Flake { o: Phaser.GameObjects.Image; x: number; y: number; v: number; sway: number; spin: boolean }
/** zoveel vlokken er hooguit zijn, en zoveel daarvan zijn snelle vegen (hoe erger de storm, hoe meer je er ziet) */
const FLAKES = 150;
/** de sneeuw waait schuin naar links: zo veel naar beneden per pixel opzij */
const SLOPE = 0.3;

/** De sneeuw zelf, in eigen pixels (één keer gemaakt): vlokken, een snelle veeg, en stuifsneeuw met hetzelfde stippelpatroon als het decor. */
function snowTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('snowmist')) return;
  const make = (key: string, w: number, h: number, at: (x: number, y: number) => [string, number] | undefined) => {
    const t = scene.textures.createCanvas(key, w, h)!, c = t.getContext();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = at(x, y); if (v) { c.globalAlpha = v[1]; c.fillStyle = v[0]; c.fillRect(x, y, 1, 1); } }
    t.refresh();
  };
  const W1 = '#ffffff', B1 = '#b8dcff';
  make('snow2', 2, 2, () => [W1, 1]);
  make('snow3', 3, 3, (x, y) => (x === 1 || y === 1 ? [y === 2 ? B1 : W1, 1] : undefined));
  make('snow5', 5, 5, (x, y) => ((x === 0 || x === 4) && (y === 0 || y === 4) ? undefined : [y === 4 || (y === 3 && x === 4) ? B1 : W1, 1]));
  // (de kop zit rechts, daarachter steeds doorzichtiger)
  make('snowdash', 18, 2, x => [x > 13 ? W1 : B1, [0.2, 0.4, 0.7, 1][Math.min(3, Math.floor(x / 5))]]);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], turn = (Math.PI * 2) / 240;
  make('snowmist', 240, 40, (x, y) => {
    const top = 13 + Math.sin(x * turn * 2) * 6 + Math.sin(x * turn * 5 + 1) * 4 + Math.sin(x * turn * 9 + 2) * 2, d = (y - top) / 20;
    return d > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? [d > 0.8 ? W1 : '#e4f2ff', 1] : undefined;
  });
}

/**
 * De Blizzard: sneeuw die over het hele veld jaagt, achter en voor de vechters langs, met stuifsneeuw over de grond en een witte waas.
 * Elke stap (`level`, 0 tot 6) wordt het erger. Loopt zelf door tot `fade()`.
 */
export class Blizzard {
  private back: Phaser.GameObjects.Container;
  private front: Phaser.GameObjects.Container;
  private haze: Phaser.GameObjects.Rectangle;
  /** stuifsneeuw: elke baan heeft zijn eigen snelheid en hoeveel hij meedoet per stap */
  private mist: Array<{ o: Phaser.GameObjects.TileSprite; at: number; v: number; a0: number; a: number }> = [];
  private flakes: Flake[] = [];
  /** loopt langzaam naar de stand die bij `level` hoort, zodat de storm aanzwelt */
  private power = -1;
  private level = 0;
  private blow = 0;
  private t = 0;
  private gone = false;
  private tick = (_: number, dt: number) => this.step(Math.min(50, dt) / 1000);

  constructor(private scene: Phaser.Scene) {
    const W = scene.scale.width;
    snowTextures(scene);
    this.back = markField(scene.add.container(0, 0).setDepth(1.5));
    this.front = markField(scene.add.container(0, 0).setDepth(17));
    this.haze = scene.add.rectangle(0, 0, W, FIELD_H, 0xdcecff, 0).setOrigin(0);
    this.front.add(this.haze);
    for (const [y, v, a0, a, near] of [[92, 90, 0.1, 0.1, 0], [128, 150, 0.16, 0.1, 0], [168, 250, 0.1, 0.09, 1]]) {
      const o = scene.add.tileSprite(0, y, W / 2, 40, 'snowmist').setOrigin(0).setScale(2).setAlpha(0);
      (near ? this.front : this.back).add(o);
      this.mist.push({ o, at: between(0, 240), v, a0, a });
    }
    for (let i = 0; i < FLAKES; i++) {
      // (verweg klein en langzaam, dichtbij groot en snel; een op de vier is zo snel dat je alleen een veeg ziet)
      const z = i / FLAKES, dash = i % 4 === 1 && z > 0.25, star = i % 13 === 6 && z > 0.4, key = star ? 'snowflake' : dash ? 'snowdash' : z < 0.3 ? 'snow2' : z < 0.75 ? 'snow3' : 'snow5';
      const o = scene.add.image(0, 0, key).setVisible(false);
      if (dash) o.setRotation(Math.atan2(SLOPE, -1)).setScale(z < 0.6 ? 1 : 1.6, z < 0.6 ? 1 : 1.5).setAlpha(0.85);
      else if (!star && z >= 0.75 && i % 3 === 0) o.setScale(1.4);
      (z < 0.4 ? this.back : this.front).add(o);
      this.flakes.push({ o, x: between(0, W), y: between(-10, FIELD_H), v: dash ? 420 + z * 340 : 110 + z * 210, sway: dash ? 0 : between(0, 6), spin: star });
    }
    scene.events.on('update', this.tick);
    scene.events.once('shutdown', this.stop);
  }
  private stop = () => { this.gone = true; this.scene.events.off('update', this.tick); this.scene.events.off('shutdown', this.stop); };
  /** De stand van nu. `show` uit: even weg (tijdens de film van een team move). */
  set(level: number, show: boolean) {
    this.level = level;
    this.back.setVisible(show);
    this.front.setVisible(show);
  }
  /** Een vlaag: heel even veel harder (als de storm een stap erger wordt). */
  gust() { this.blow = 1; }
  private step(dt: number) {
    if (this.gone) return;
    const W = this.scene.scale.width;
    this.t += dt;
    this.power += (this.level - this.power) * Math.min(1, dt * 1.6);
    this.blow = Math.max(0, this.blow - dt * 0.9);
    const p = Math.max(0, this.power), start = Math.min(1, this.power + 1), hard = 1 + p * 0.12 + this.blow * 1.3;
    const on = Math.round(Phaser.Math.Clamp((46 + p * 18 + this.blow * 30) * start, 0, FLAKES));
    this.haze.setFillStyle(0xdcecff, Math.min(0.4, (0.05 + p * 0.032) * start * (0.88 + 0.12 * Math.sin(this.t * 1.7)) + this.blow * 0.14));
    for (const m of this.mist) {
      m.at += m.v * hard * dt;
      m.o.tilePositionX = Math.round(m.at / 2);
      m.o.setAlpha(Math.min(0.8, (m.a0 + p * m.a + this.blow * 0.12) * start));
    }
    this.flakes.forEach((f, i) => {
      // (door elkaar: elke vlok heeft een vaste plek in de rij, en hoe erger de storm hoe verder de rij gaat)
      const seen = (i * 53) % FLAKES < on;
      if (f.o.visible !== seen) f.o.setVisible(seen);
      if (!seen) return;
      const v = f.v * hard;
      f.x -= v * dt;
      f.y += (v * SLOPE + (f.sway ? Math.sin(this.t * 2.6 + f.sway) * 26 : 0)) * dt;
      if (f.x < -30 || f.y > FIELD_H + 8) { if (Math.random() < 0.72) { f.x = W + between(4, 70); f.y = between(-60, FIELD_H - 20); } else { f.x = between(0, W + 60); f.y = -10; } }
      f.o.setPosition(Math.round(f.x), Math.round(f.y));
      if (f.spin) f.o.setAngle(this.t * 120 + f.sway * 60);
    });
  }
  /** De storm gaat liggen. */
  fade() {
    if (this.gone) return;
    this.scene.tweens.add({ targets: [this.back, this.front], alpha: 0, duration: 900, onComplete: () => { this.stop(); this.back.destroy(); this.front.destroy(); } });
  }
}
