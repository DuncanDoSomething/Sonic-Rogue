import Phaser from 'phaser';
import { audio } from '../audio';
import { FISTS, type FistKind } from '../data/bossRules';
import { settings } from '../data/settings';
import { startAmbience } from './ambience';
import { markHud, type BattleCamera } from './battleCamera';
import { plainTag } from './callouts';
import type { MachineCtx } from './eggBosses';
import { bold, text } from './uiKit';

/**
 * De Hyper Eggrobo, deel 2 en 3 van de eindbaas (regels: Two Fists en Last Stand in data/bossRules.ts). Zijn veld is vier keer zo groot
 * als het scherm: je held staat in het midden (MID) tussen twee vuisten, met de reuzenrobot erachter.
 *
 * Alle moves in de game gaan van links naar rechts. Daarom staat de vuist waar je naar kijkt altijd op dezelfde plek in het veld (FRONT,
 * net als een gewone vijand) en de andere achter je (BACK). Draait je held zich om, dan gaat het hele veld in spiegelbeeld
 * (BattleCamera.mirror) en wisselen de vuisten van plek: in beeld blijft alles hangen waar het hing, alleen je held kijkt de andere kant op.
 *
 * De camera (Duncan koos 2A en 3A, 26 dec 2026): van ver als je kiest, dichtbij zodra er iemand aanvalt; en in deel 3 dichtbij, met
 * Eggman in zijn kapotte cockpit recht boven je held. Daar neemt je held een aanloop van twee platforms, zodat elke move gewoon werkt.
 */
type Spr = Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };
export type StageView = 'far' | 'front' | 'back' | 'close';

/** Waar je held staat (dezelfde plek als in elk gevecht), en waar het midden van alles is. */
const MID = 118, FLOOR = 208;
/** De voet van de vuist waar je naar kijkt, en van die achter je: allebei 250 px van je held (hun midden zit 47 px hoger). */
const FRONT: Pt = { x: MID + 250, y: 155 }, BACK: Pt = { x: MID - 250, y: 155 };
/** Van de ene plek op de platforms naar de volgende. */
const STEP = 118;
/** Deel 3: alles schuift twee platforms op, zodat Eggman hangt waar een gewone vijand ook ongeveer is. */
const SHIFT = STEP * 2;
/** Waar je held dan staat, en waar Eggman's cockpit hangt. */
export const UNDER: Pt = { x: MID + SHIFT, y: FLOOR }, COCKPIT: Pt = { x: MID + SHIFT, y: 144 };
/** De bovenkant van het lijf: de hele robot in beeld, en gezakt tot zijn hoofd boven je held hangt. De cockpit zit 164 px lager (tot de onderkant van zijn frame). */
const HIGH = -134, LOW = COCKPIT.y - 164;
const WORLD = { x: MID - 480, y: -164, w: 960, h: 540 };
/** De aarde en de sterren schuiven langzamer mee; hun spiegel-as ligt daardoor ergens anders dan MID. */
const PAR = 0.45, AXIS = 240 - (240 - MID) * PAR;
const SLIM = { w: 112, h: 21 };
const clamp = Phaser.Math.Clamp, between = Phaser.Math.Between, lerp = Phaser.Math.Linear;

/** Wat het podium van een kaartje moet weten (de HP en de schilden tekent de battle zelf). */
interface Card { root: Phaser.GameObjects.Container; slim?: { w: number; h: number }; baseX?: number }
/** Een vuist op het podium: zijn sprite, zijn plek (gedeeld met de battle) en zijn kaartje. */
export interface StageFist { kind: FistKind; spr: Spr; home: Pt; box: Card; up: () => boolean }

/** Kaartje van een vuist: type, naam en een HP-balk met zijn schilden. Zelfde velden als een gewone HP-box, dus setBox werkt er ook op. */
export function slimBox(s: Phaser.Scene) {
  const { w, h } = SLIM, barW = w - 10;
  const root = markHud(s.add.container(0, 0).setDepth(20)), g = s.add.graphics();
  bold(g, 0, 0, w, h, 0xc8343a, 0x4a0a18, 6);
  g.fillStyle(0x05061a).fillRect(6, 13, w - 8, 6);
  g.fillStyle(0x2a2f55).fillRect(7, 14, barW, 4);
  const bar = s.add.rectangle(7, 14, barW, 4, 0x4ade5a).setOrigin(0, 0), segments = s.add.graphics();
  const typeIcon = s.add.image(8, 1, 'type_power_s').setOrigin(0, 0), name = text(s, typeIcon.width + 12, 3, '', '#ffffff', 8);
  const level = text(s, 0, 0, '').setVisible(false);
  const hit = s.add.zone(-4, -4, w + 8, h + 8).setOrigin(0).setInteractive({ useHandCursor: true });
  root.add([hit, g, bar, segments, typeIcon, name, level]);
  return { root, name, level, bar, barW, shownHp: 0, typeIcon, segments, slim: { w, h, hit } };
}

/** Een explosie (de poef van de badniks, zoals bij elke Eggman-boss), op zijn midden. */
export function stageBoom(s: Phaser.Scene, x: number, y: number, scale = 1.6, depth = 16) {
  const b = s.add.sprite(x, y, 'badniks', 'explosion_idle_0').setScale(scale).setDepth(depth).play('explosion');
  b.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => b.destroy());
  return b;
}
const flash = (s: Phaser.Scene, ms: number, color = 0xffffff) => { const c = Phaser.Display.Color.IntegerToColor(color); s.cameras.main.flash(ms, c.red, c.green, c.blue); };

export class HyperStage {
  /** deel 2 (de twee vuisten) of deel 3 (Eggman in zijn open cockpit) */
  part: 'fists' | 'egg' = 'fists';
  view: StageView = 'far';
  fists: StageFist[] = [];
  readonly body: Phaser.GameObjects.Image;
  /** waar zijn bovenkant hangt (hij deint daar een beetje omheen) */
  top = HIGH;
  private t = 0;
  private off = 0;
  private lit = 0;
  private shakeX = 0;
  private sky: Phaser.GameObjects.Container;
  private plats: Phaser.GameObjects.Image[] = [];
  private shade: Phaser.GameObjects.Ellipse;
  private stopStars: (now?: boolean) => void;
  // wat er bij het kiezen over de vuisten heen komt: een gouden rand om je doelwit, een oranje om de vuist achter je
  private rims: { gold: Phaser.GameObjects.Image; warn: Phaser.GameObjects.Image };
  private glow: Phaser.GameObjects.Graphics;
  private arrow: Phaser.GameObjects.Triangle;
  private tags: { behind: Phaser.GameObjects.Container; last: Phaser.GameObjects.Container };
  private clock?: { root: Phaser.GameObjects.Container; dial: Phaser.GameObjects.Graphics; num: Phaser.GameObjects.Text; left: number };
  private nextBoom = 900;
  /** het lege hoofd onder Eggman (deel 3): als een move hem even verstopt, is zijn cockpit gewoon leeg */
  private empty?: Phaser.GameObjects.Image;
  /** de robot valt om: Eggman's plek hoort dan bij het lijf, en niet meer bij de battle */
  private loose = false;
  /** kaartjes en labels doorzichtig: er gaat net iemand slaan */
  dim = false;
  private dimmed = 0;
  /** in een team-move film staat het beeld nooit in spiegelbeeld (de film zelf ook niet) */
  private filmFlip = false;

  constructor(private scene: Phaser.Scene, private cam: BattleCamera) {
    cam.setWorld({ ...WORLD });
    // de aarde uit de ruimte (dezelfde als bij Super Egg Robo Z), zij aan zij gespiegeld, met extra sterren erboven
    const sky = this.sky = scene.add.container(0, 0).setDepth(0.1).setScrollFactor(PAR, 1), stars = scene.add.container(0, 0);
    sky.add(scene.add.rectangle(AXIS, 0, 4000, 1600, 0x000000));
    for (let j = 2; j >= 0; j--) for (let i = -3; i <= 3; i++) {
      const im = scene.add.image(AXIS + 512 * i, -40 - 160 * j, 'space_final').setOrigin(0.5, 0).setScale(2).setFlipX((i + 8) % 2 !== 0);
      if (j) im.setCrop(0, 0, 256, 80);
      sky.add(im);
    }
    sky.add(stars);
    this.stopStars = startAmbience(scene, 'finalspace', { into: stars, x: AXIS - 490, y: WORLD.y, w: 980, h: 386 });
    this.body = scene.add.image(MID, this.top, 'hyperrobo', 'hr_body').setOrigin(0.5, 0).setScale(2).setDepth(1.5);
    for (let k = -2; k <= 2; k++) this.plats.push(this.plat(MID + STEP * k));
    this.shade = scene.add.ellipse(MID, FLOOR, 54, 8, 0x05061a, 0.45).setDepth(3.5);
    const rim = (f: string) => scene.add.image(0, 0, 'hyperrobo', `hr_smash_${f}`).setOrigin(0.5, 1).setScale(2).setDepth(3.9).setVisible(false);
    this.rims = { gold: rim('gold'), warn: rim('warn') };
    this.glow = markHud(scene.add.graphics().setDepth(20.5)).setVisible(false);
    const W = SLIM.w + 6, H = SLIM.h + 6, pts = [{ x: 6, y: 0 }, { x: 6 + W, y: 0 }, { x: W, y: H }, { x: 0, y: H }] as Phaser.Math.Vector2[];
    this.glow.lineStyle(4, 0xffd23a, 0.35).strokePoints(pts, true, true).lineStyle(2, 0xfff6b0, 1).strokePoints(pts, true, true);
    this.arrow = markHud(scene.add.triangle(0, 0, 0, 0, 0, 16, 11, 8, 0xffd23a).setStrokeStyle(2, 0x05061a).setDepth(22)).setVisible(false);
    const tag = (word: string, top: number, bottom: number) => markHud(plainTag(scene, word, top, bottom).setDepth(21)).setVisible(false);
    this.tags = { behind: tag(`BEHIND YOU +${Math.round((FISTS.behind - 1) * 100)}%`, 0xff7a3a, 0xa02a00), last: tag(`LAST FIST +${Math.round((FISTS.alone - 1) * 100)}%`, 0xff5a4a, 0x8a0a1a) };
  }
  private plat(x: number) { return this.scene.add.image(x, FLOOR - 6, 'hyperrobo', 'hr_plat').setOrigin(0.5, 0).setScale(2).setDepth(3).setFlipX(this.cam.flip); }

  /** Alles weg, en de camera weer op het gewone veld. */
  destroy() {
    this.stopStars(true);
    this.cam.setWorld();
    this.cam.reset(1);
    this.cam.snap();
    for (const o of [this.sky, this.body, this.empty, ...this.plats, this.shade, this.rims.gold, this.rims.warn, this.glow, this.arrow, this.tags.behind, this.tags.last, this.clock?.root]) o?.destroy();
  }

  // ------------------------------------------------------------------ camera en omdraaien
  /** Waar elke stand van de camera naar kijkt. */
  private at(view: StageView) {
    const x = this.off;
    return view === 'far' ? { x: MID + x, y: 106, z: 0.5 } : view === 'front' ? { x: 240, y: 135, z: 1 } : view === 'back' ? { x: MID * 2 - 240, y: 135, z: 1 } : { x: MID + x, y: 135, z: 1 };
  }
  /** De camera naar een andere stand (`reset()` van de camera gaat daar voortaan ook heen). */
  go(view: StageView, ms = 450) {
    this.view = view;
    this.cam.home = this.at(view);
    this.cam.reset(ms);
  }
  /** Staat je held nu rechts in beeld? (dan gaat zijn HP-box naar links, anders staat hij erachter) */
  get heroRight() { return this.part === 'fists' && this.view !== 'far' && (this.view === 'back') !== this.cam.flip; }
  /** Een nieuwe vuist op zijn plek: hij komt eerst nog aanvliegen (`arrive`). */
  addFist(f: StageFist) { this.fists.push(f); }
  /** De thuisplek van een vuist: `front` = waar je held naar kijkt. */
  static home(front: boolean): Pt { return { ...(front ? FRONT : BACK) }; }

  /** Je held draait zich om: het veld in spiegelbeeld, en de vuisten wisselen van plek. In beeld blijft alles hangen waar het hing, alleen je held kijkt de andere kant op. */
  turn() {
    this.cam.mirror(MID);
    if (this.view === 'front') this.view = 'back'; else if (this.view === 'back') this.view = 'front';
    const flip = this.cam.flip;
    this.sky.setScale(flip ? -1 : 1, 1).setX(flip ? AXIS * 2 : 0);
    for (const p of [this.body, ...this.plats]) p.setFlipX(flip);
    for (const f of this.fists) { f.spr.x = MID * 2 - f.spr.x; f.home.x = MID * 2 - f.home.x; f.spr.setFlipX(flip); }
    this.go(this.view);
  }
  /** Een team-move film begint of is klaar. Het veld blijft zoals het is, alleen de camera staat niet meer in spiegelbeeld (de film begint en eindigt met een beeldwissel). */
  film(on: boolean) {
    if (on) { this.filmFlip = this.cam.flip; this.cam.flip = false; this.go('front', 1); this.cam.snap(); }
    else this.cam.flip = this.filmFlip;
  }
  /** Deel 3 begint: niet meer in spiegelbeeld, en alles twee platforms verderop. In beeld zie je daar niks van. */
  shift() {
    if (this.cam.flip) this.turn();
    this.part = 'egg';
    this.off = SHIFT;
    this.cam.setWorld({ ...WORLD, x: WORLD.x + SHIFT });
    this.cam.nudge(SHIFT);
    this.sky.x += SHIFT * PAR;
    for (const p of [this.body, ...this.plats, this.shade]) p.x += SHIFT;
    // (links nog twee platforms erbij, voor de aanloop)
    this.plats.push(this.plat(MID - STEP), this.plat(MID - STEP * 2));
    this.go(this.view, 1);
  }

  // ------------------------------------------------------------------ elke frame
  /**
   * `pick`: je kiest nu (randen, pijl en gloed aan). `front`: de vuist waar je held naar kijkt. `egg`: Eggman in zijn cockpit (deel 3),
   * die zit aan het lijf vast: een move mag hem hooguit een stukje verplaatsen, en het lijf gaat mee.
   */
  tick(dt: number, o: { pick: boolean; front?: Spr; hero: Spr; egg?: { spr: Spr; home: Pt }; hud: number }) {
    const { cam, body } = this;
    this.t += dt / 1000;
    this.shakeX = this.lit > 0 ? Math.round(Math.sin(this.t * 90) * 3) : 0;
    this.lit = Math.max(0, this.lit - dt);
    body.setFrame(this.lit > 0 && settings.flashes === 0 && Math.floor(this.lit / 45) % 2 === 0 ? 'hr_body_lit' : 'hr_body', false, false);
    body.setPosition(MID + this.off + this.shakeX, this.top + Math.sin(this.t * 2.2) * 3);
    if (o.egg && this.empty && !this.loose) this.hold(o.egg);
    else if (o.egg) o.egg.spr.setPosition(body.x, body.y + 164);
    this.empty?.setPosition(body.x, body.y + 164);
    this.dimmed = clamp(this.dimmed + (this.dim ? dt : -dt) / 130, 0, 1);
    // (van dichtbij wordt het lijf een tint donkerder, zodat je held er goed voor staat)
    const near = this.part === 'fists' ? clamp((cam.zoom - 0.5) * 2, 0, 1) : 0;
    body.setTint(Phaser.Display.Color.GetColor(lerp(255, 0x9a, near), lerp(255, 0xa4, near), lerp(255, 0xc8, near)));
    const h = o.hero;
    this.shade.setPosition(h.x, FLOOR).setVisible(h.visible && h.alpha > 0.3).setAlpha(clamp(1 - (FLOOR - h.y) / 120, 0.2, 1) * 0.9);
    this.cards(o);
    if (this.clock) this.clock.root.setAlpha(o.hud);
    // de robot valt uit elkaar: af en toe een knal op zijn lijf
    if (this.part === 'egg' && this.top < 200 && (this.nextBoom -= dt) <= 0) {
      this.nextBoom = between(700, 1500);
      const [x, y] = Phaser.Utils.Array.GetRandom([[-150, 120], [170, 100], [-90, 210], [-186, 204], [112, 150], [-120, 140], [150, 190], [60, 250]]) as [number, number];
      stageBoom(this.scene, body.x + x, body.y + y, 1.6, 2);
    }
  }
  /** Eggman zit vast in de robot: hij wiebelt hooguit een paar pixels mee met een klap. */
  private hold({ spr, home }: { spr: Spr; home: Pt }) {
    const dx = clamp(spr.x - home.x, -10, 10), dy = clamp(spr.y - home.y, -10, 6);
    spr.setPosition(home.x + dx, home.y + dy).setRotation(0).setScale(2);
    this.body.setPosition(spr.x + this.shakeX, spr.y - 164);
    if (spr.isTinted && !spr.tintFill) this.body.setTint(spr.tintTopLeft); else this.body.clearTint();
  }
  /** De kaartjes hangen boven hun vuist, waar de camera ook staat. */
  private cards(o: { pick: boolean; front?: Spr; hud: number }) {
    const { cam } = this, z = cam.zoom, near = clamp((z - 0.5) * 2, 0, 1), up = this.fists.filter(f => f.up()), alone = up.length === 1;
    for (const r of Object.values(this.rims)) r.setVisible(false);
    let behind = false, target = false, last = false;
    for (const f of this.fists) {
      const { root } = f.box, slim = SLIM, p = cam.toScreen(f.home.x, f.home.y - 47);
      // (rechtsboven hangen de ringen en de tas, links de meter)
      const y = Math.round(p.y - 47 * z - 27.5), x = Math.round(clamp(p.x - slim.w / 2 - 3, 40, (y < 72 ? 376 : 440) - slim.w - 6));
      root.x += x - (f.box.baseX ?? 0);
      f.box.baseX = x;
      root.y = y;
      // buiten beeld: dan zijn kaartje ook weg
      root.setAlpha(o.hud * clamp(Math.min(p.x + 40, 520 - p.x) / 60, 0, 1) * (1 - 0.84 * this.dimmed));
      if (!f.up()) continue;
      const front = f.spr === o.front, word = alone ? this.tags.last : front ? undefined : this.tags.behind;
      if (word) {
        const tw = word.getData('w') as number, right = p.x > 240, beside = near > 0.5;
        // (van dichtbij is er boven het kaartje geen plek: dan ernaast, aan de kant van je held; onderweg wisselt hij van plek terwijl je hem niet ziet)
        word.setPosition(Math.round(!beside ? p.x - tw / 2 + 9 : right ? x - tw + 2 : x + slim.w + 18), beside ? y + 5 : y - 16)
          .setAlpha(root.visible ? root.alpha * root.scaleX * clamp(Math.abs(near - 0.5) * 4 - 1, 0, 1) : 0);
        if (alone) last = true; else behind = true;
      }
      if (!o.pick || !f.spr.visible) continue;
      this.rims[front ? 'gold' : 'warn'].setFrame(`hr_${f.kind}_${front ? 'gold' : 'warn'}`, false, false).setPosition(f.spr.x, f.spr.y).setFlipX(cam.flip).setVisible(true);
      if (!front) continue;
      target = true;
      const dir = p.x > 240 ? 1 : -1, wip = Math.round((Math.sin(this.t * 10) + 1) * 2);
      this.glow.setPosition(root.x - 3, root.y - 3).setAlpha(root.alpha);
      this.arrow.setPosition(p.x - dir * (27 * 2 * z + 17 - wip), p.y).setScale(dir, 1).setAlpha(root.alpha);
    }
    this.tags.behind.setVisible(behind);
    this.tags.last.setVisible(last);
    this.glow.setVisible(target);
    this.arrow.setVisible(target && up.length > 0);
  }

  // ------------------------------------------------------------------ de robot
  /** De robot krijgt een dreun (een vuist kapot, een explosie): hij licht op en schudt. */
  flinch(ms = 380) { this.lit = ms; }
  /** Een reeks knallen op zijn lijf. */
  booms(n: number, every: number, scale = 1.8) {
    for (let i = 0; i < n; i++) this.scene.time.delayedCall(i * every, () => {
      stageBoom(this.scene, this.body.x + between(-170, 170), this.body.y + between(60, 270), scale * Phaser.Math.FloatBetween(0.8, 1.2), 16);
      audio.sfx(i % 3 ? 'explosion' : 'explosion2', { volume: 0.4 });
    });
  }

  /** Hij stijgt op achter de platforms, en zijn vuisten vliegen links en rechts het veld in. */
  async rise(tween: MachineCtx['tween'], wait: MachineCtx['wait']) {
    const { scene } = this;
    this.top = 320;
    for (const f of this.fists) { f.spr.setX(MID + (f.home.x > MID ? 640 : -640)).setY(f.home.y).setVisible(true); f.box.root.setVisible(false); }
    this.go('far', 1500);
    audio.sfx('rocketup', { volume: 0.7, rate: 0.6 });
    scene.cameras.main.shake(1300, 0.006);
    await tween({ targets: this, top: HIGH, duration: 1350, ease: 'Cubic.easeOut' });
    audio.voice('eggmanlaugh');
    await wait(120);
    await Promise.all(this.fists.map(async (f, i) => {
      await wait(i * 160);
      audio.sfx('whoosh', { volume: 0.8, rate: 0.8 });
      f.spr.play(`hr_${f.kind}_spin`);
      await tween({ targets: f.spr, x: f.home.x, duration: 520, ease: 'Back.easeOut', easeParams: [1.4] });
      f.spr.play(`hr_${f.kind}_close`).chain(`hr_${f.kind}_idle`);
      audio.sfx('rockethit', { volume: 0.4 });
      scene.cameras.main.shake(120, 0.004);
    }));
    await wait(180);
    for (const f of this.fists) { f.box.root.setVisible(true).setScale(0); scene.tweens.add({ targets: f.box.root, scale: 1, duration: 220, ease: 'Back.easeOut' }); }
    await wait(240);
  }

  /** Een vuist gaat kapot: knallen, een grote klap, en hij is weg. */
  async breakFist(f: StageFist, wait: MachineCtx['wait']) {
    const { scene } = this, c = () => ({ x: f.spr.x, y: f.spr.y - 47 });
    f.spr.play(`hr_${f.kind}_ko`);
    for (let i = 0; i < 6; i++) {
      const p = c();
      stageBoom(scene, p.x + between(-40, 40), p.y + between(-36, 36), 1.8);
      audio.sfx(i % 3 ? 'explosion' : 'explosion2', { volume: 0.45 });
      f.spr.x += i % 2 ? 4 : -4;
      await wait(100);
    }
    const p = c();
    audio.sfx('bigexplosion', { volume: 0.8 });
    stageBoom(scene, p.x, p.y, 4.4);
    flash(scene, 200);
    scene.cameras.main.shake(380, 0.012);
    f.spr.setVisible(false);
    this.flinch(500);
    scene.tweens.add({ targets: f.box.root, scaleX: 0, duration: 220, ease: 'Back.easeIn', onComplete: () => f.box.root.setVisible(false) });
    await wait(420);
  }

  /** Allebei de vuisten kapot: de robot zakt door tot zijn hoofd boven je held hangt, en het glas van zijn cockpit breekt. */
  async openUp(egg: Spr, tween: MachineCtx['tween'], wait: MachineCtx['wait']) {
    const { scene } = this;
    this.booms(9, 130);
    this.flinch(500);
    this.go('close', 1300);
    scene.cameras.main.shake(1100, 0.007);
    await tween({ targets: this, top: LOW, duration: 1200, ease: 'Sine.easeInOut' });
    audio.sfx('monitorbreak', { volume: 0.9 });
    audio.sfx('rockethit', { volume: 0.6 });
    flash(scene, 260);
    this.empty = scene.add.image(COCKPIT.x, COCKPIT.y, 'hyperrobo', 'hr_egg_empty_0').setOrigin(0.5, 1).setScale(2).setDepth(1.6);
    egg.setPosition(COCKPIT.x, COCKPIT.y).setVisible(true).play('hr_egg_scare');
    // het glas vliegt eruit
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, v = between(80, 170), g = scene.add.graphics().setDepth(15), p = { t: 0 };
      g.fillStyle(i % 3 ? 0x219cff : 0xbdffff).fillTriangle(0, -5 - (i % 4) * 2, 6, 5, -5, 3).setPosition(COCKPIT.x, COCKPIT.y - 44);
      scene.tweens.add({ targets: p, t: 0.9, duration: 900, onUpdate: () => g.setPosition(COCKPIT.x + Math.cos(a) * v * p.t * 1.5, COCKPIT.y - 44 + Math.sin(a) * v * p.t - 60 * p.t + 420 * p.t * p.t).setRotation(p.t * 9 + a), onComplete: () => g.destroy() });
    }
    scene.cameras.main.shake(260, 0.01);
    await wait(650);
  }

  /** De robot stort neer (gewonnen), of blaast zichzelf op (de tijd is om: dan blijft het beeld wit). */
  async explode(tween: MachineCtx['tween'], wait: MachineCtx['wait'], won: boolean) {
    const { scene } = this;
    this.countdown();
    this.loose = true;
    this.nextBoom = Infinity;
    this.booms(won ? 14 : 16, won ? 110 : 90, 2.2);
    scene.cameras.main.shake(won ? 1700 : 1500, 0.012);
    for (let i = 0; i < 5; i++) { this.flinch(180); await wait(won ? 300 : 260); }
    audio.sfx('bigexplosion');
    flash(scene, won ? 500 : 1100);
    if (won) { await tween({ targets: this, top: 420, duration: 900, ease: 'Quad.easeIn' }); return; }
    // (de hele robot is weg, en overal in beeld knallen nog de laatste stukken)
    this.body.setVisible(false); this.empty?.setVisible(false);
    for (let i = 0; i < 9; i++) scene.time.delayedCall(i * 90, () => stageBoom(scene, this.body.x + between(-190, 190), this.top + between(80, 330), Phaser.Math.FloatBetween(2.6, 4.6), 16));
    scene.cameras.main.shake(900, 0.014);
  }

  // ------------------------------------------------------------------ aftellen (deel 3)
  /** Het klokje links: nog `left` beurten (zonder getal: weg). */
  countdown(left?: number) {
    const old = this.clock;
    if (left === undefined) { this.clock = undefined; if (old) this.scene.tweens.add({ targets: old.root, scale: 0, duration: 200, ease: 'Back.easeIn', onComplete: () => old.root.destroy() }); return; }
    if (old?.left === left) return;
    const s = this.scene, first = !old;
    if (!old) {
      const root = markHud(s.add.container(38, 78).setDepth(20)), g = s.add.graphics(), dial = s.add.graphics();
      bold(g, 0, 0, 118, 34, 0xff5a4a, 0x7a0a18, 8);
      g.fillStyle(0x05061a).fillCircle(24, 17, 15).fillStyle(0x3a0610).fillCircle(24, 17, 13);
      const num = text(s, 25, 18, '', '#ffffff', 8, '#000000', 4).setOrigin(0.5).setScale(2);
      root.add([g, dial, num, text(s, 46, 6, '', '#ffffff', 8, '#000000', 3).setName('word'), text(s, 46, 18, 'LEFT', '#ffe14a', 8, '#000000', 3)]);
      this.clock = { root, dial, num, left };
    }
    const c = this.clock!;
    c.left = left;
    c.num.setText(String(left));
    (c.root.getByName('word') as Phaser.GameObjects.Text).setText(left === 1 ? 'TURN' : 'TURNS');
    c.dial.clear().lineStyle(3, left === 1 ? 0xff3a2a : 0xffd23a, 1).beginPath().arc(24, 17, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left / FISTS.turns).strokePath();
    audio.sfx('timer', { volume: 0.7 });
    s.tweens.add({ targets: c.root, scale: { from: first ? 2 : 1.35, to: 1 }, duration: 260, ease: 'Back.easeOut' });
  }
}

// ------------------------------------------------------------------ zijn aanvallen
/** Nabeelden achter een vuist die stoot. */
function streak(c: MachineCtx, tint: number) {
  const { scene, foe } = c;
  return scene.time.addEvent({ delay: 24, loop: true, callback: () => {
    const g = scene.add.image(foe.x, foe.y, 'hyperrobo', foe.frame.name).setOrigin(0.5, 1).setScale(2).setFlipX(foe.flipX).setTint(tint).setAlpha(0.5).setDepth(foe.depth - 0.2);
    scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  } });
}
/** Gele vonken om de Jammer Fist. */
function sparks(c: MachineCtx, x: number, y: number, n: number, r = 46) {
  for (let i = 0; i < n; i++) c.scene.time.delayedCall(i * 45, () => {
    const s = c.scene.add.sprite(x + between(-r, r), y + between(-r, r), 'eggbosses').setScale(1.2).setAngle(between(0, 359)).setTint(0xffe04a).setDepth(17).play('eb_fx_zap');
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  });
}

/**
 * Een stoot van een vuist. `dir` is de kant waar hij heen stoot in het veld: -1 = van voren, 1 = van achteren.
 * Hij gaat open, haalt uit, klapt dicht en stoot dwars over het platform; mist hij, dan suist hij over je held heen.
 */
export async function fistPunch(c: MachineCtx, o: { kind: FistKind; dir: 1 | -1 }) {
  const { scene, foe, home, hero, heroC } = c, { kind, dir: d } = o, jam = kind === 'jam', pre = `hr_${kind}`, mid = () => foe.y - 47;
  const over = c.missed && !c.blocked;
  foe.play(`${pre}_open`);
  audio.sfx('speedup', { volume: 0.4 });
  if (jam) sparks(c, home.x - d * 40, mid(), 8);
  await c.tween({ targets: foe, x: home.x - d * 48, y: home.y - 10, duration: 300, ease: 'Back.easeOut' });
  foe.play(`${pre}_close`);
  await c.wait(230);
  if (jam) sparks(c, foe.x, mid(), 5);
  await c.wait(70);
  const trail = streak(c, jam ? 0xffd23a : 0xff5a4a);
  audio.sfx('whoosh', { volume: 0.9, rate: jam ? 1.05 : 0.85 });
  // (hij duikt eronderdoor; ontwijkt hij zelf, dan schiet hij al weg)
  if (over && !c.dodged) scene.tweens.add({ targets: hero, scaleY: hero.scaleY * 0.62, duration: 110, yoyo: true, hold: 120, ease: 'Quad.easeOut' });
  const to = over ? { x: heroC.x + d * 40, y: heroC.y - 52 } : { x: heroC.x - d * 46, y: heroC.y + 45 };
  await c.tween({ targets: foe, ...to, duration: over ? 190 : 150, ease: 'Quad.easeIn' });
  if (!over) {
    const p = { x: heroC.x - d * 8, y: heroC.y };
    c.burst(p.x, p.y, jam ? 0xffe04a : 0xff8a5a, 12);
    if (jam && !c.blocked) sparks(c, p.x, p.y, 6, 26);
    audio.sfx(c.blocked ? 'shield' : 'rockethit', { volume: 0.7 });
    scene.cameras.main.shake(c.blocked ? 130 : 240, c.blocked ? 0.006 : 0.011);
  }
  c.strike();
  if (over) await c.tween({ targets: foe, x: foe.x + d * 70, y: foe.y - 14, duration: 170, ease: 'Quad.easeOut' });
  else await c.tween({ targets: foe, x: foe.x - d * (c.blocked ? 34 : 8), duration: 130, ease: 'Quad.easeOut' });
  trail.remove();
  await c.wait(over ? 60 : 110);
  foe.play(`${pre}_idle`);
  await c.tween({ targets: foe, x: home.x, y: home.y, duration: 380, ease: 'Sine.easeInOut' });
}

/** Egg Mines: Eggman gooit drie mijnen uit de zijkanten van zijn robot, ze stuiteren naar je held en knallen. */
export async function dropMines(c: MachineCtx) {
  const { scene, foe, home, hero, heroHome, heroC } = c, over = c.missed && !c.blocked;
  foe.play('hr_egg_laugh');
  audio.sfx('speedup', { volume: 0.4 });
  await c.wait(260);
  const aim = heroC.x - (over ? 74 : 0);
  if (over && !c.dodged) scene.time.delayedCall(430, () => scene.tweens.add({ targets: hero, x: heroHome.x + 40, y: heroHome.y - 20, duration: 170, yoyo: true, hold: 160, ease: 'Quad.easeOut' }));
  await Promise.all([-1, 1, 0].map(async (side, i) => {
    await c.wait(i * 150);
    const from = { x: home.x + (side || 1) * 92, y: home.y - 66 + (side ? 0 : -20) }, to = { x: aim + side * 26, y: heroC.y + (side ? 14 : 0) };
    const m = scene.add.sprite(from.x, from.y, 'hyperrobo').setScale(1.6).setDepth(15).play('hr_mine'), p = { t: 0 };
    audio.sfx('spring', { volume: 0.4, rate: 0.8 });
    stageBoom(scene, from.x, from.y, 0.9, 14);
    await c.tween({ targets: p, t: 1, duration: 520, ease: 'Sine.easeIn', onUpdate: () => m.setPosition(lerp(from.x, to.x, p.t), lerp(from.y, to.y, p.t) - Math.sin(p.t * Math.PI) * 46).setAngle(p.t * 300 * (side || 1)) });
    m.destroy();
    stageBoom(scene, to.x, to.y, side ? 1.4 : 2);
    c.burst(to.x, to.y, 0xffa040, side ? 6 : 12);
    audio.sfx(side ? 'explosion' : 'rockethit', { volume: 0.6 });
    scene.cameras.main.shake(side ? 110 : 240, side ? 0.004 : 0.01);
    if (!side) c.strike();
  }));
  await c.wait(200);
  foe.play('hr_egg_idle');
}
