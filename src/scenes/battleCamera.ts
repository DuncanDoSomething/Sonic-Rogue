import Phaser from 'phaser';
import { settings } from '../data/settings';

/**
 * Twee camera's in het gevecht: de veld-camera (cameras.main) kan in- en uitzoomen en meebewegen,
 * de HUD-camera staat altijd stil. Zo schuift het veld naar wie er kiest in een duo, terwijl de boxen, menu's en
 * het paneel gewoon op hun plek blijven.
 *
 * Welk object bij wie hoort: alles met depth >= HUD_DEPTH is HUD, de rest is veld. Uitzonderingen
 * markeer je met markHud() (bijv. de HP-boxen op depth 20) of markField() (bijv. "CRITICAL!" boven een vijand).
 */
export const HUD_DEPTH = 30;
/** Hoe snel de camera hooguit schuift (wereld-pixels per seconde, op 1x). */
const MAX_SPEED = 520;

type CamKind = 'hud' | 'field' | 'film' | 'over';
type Tagged = Phaser.GameObjects.GameObject & { __cam?: CamKind; depth?: number };

export function markHud<T extends Phaser.GameObjects.GameObject>(o: T): T { (o as Tagged).__cam = 'hud'; return o; }
export function markField<T extends Phaser.GameObjects.GameObject>(o: T): T { (o as Tagged).__cam = 'field'; return o; }

/** Beelden van een team move-film (zie films/film.ts): 'film' kan zoomen en schuiven, 'over' staat stil (ondertitels). */
export function markFilm<T extends Phaser.GameObjects.GameObject>(o: T, over = false): T { (o as Tagged).__cam = over ? 'over' : 'film'; return o; }

export class BattleCamera {
  readonly main: Phaser.Cameras.Scene2D.Camera;
  readonly hud: Phaser.Cameras.Scene2D.Camera;
  /** Alleen tijdens een team move-film: het decor (kan zoomen) en daarboven de ondertitels. */
  film?: Phaser.Cameras.Scene2D.Camera;
  /** De filmcamera beweegt mee met het veld (voor wie tijdens een time-stop in kleur blijft). */
  filmFollows = false;
  over?: Phaser.Cameras.Scene2D.Camera;
  /** Waar de camera nu naar kijkt (midden) en hoe ver hij is ingezoomd, plus hoe snel dat nu verandert. */
  private view = { x: 0, y: 0, z: 1 };
  private vel = { x: 0, y: 0, z: 0 };
  /**
   * Waar hij heen wil en hoe snel hij er komt (smooth-tijd in s). Alles loopt via een veer (smooth damp):
   * optrekken en afremmen gaan altijd vloeiend, ook als de camera halverwege een andere kant op moet.
   */
  private aim: { get: () => { x: number; y: number }; z: number; t: number; tz: number; offset: boolean } =
    { get: () => ({ x: 0, y: 0 }), z: 1, t: 0.2, tz: 0.2, offset: false };
  /** Battle-snelheid (2x/3x): de camera beweegt mee zo snel als de animaties. */
  speed = 1;
  /** Hoe ver het midden van de camera hooguit omlaag mag (in een duo, zodat de vijanden niet achter de HUD verdwijnen). */
  capY?: number;
  /**
   * Een veld dat groter is dan het scherm (de Hyper Eggrobo, zie hyperStage.ts): tot waar de camera mag kijken.
   * Zonder dit is het veld precies het scherm.
   */
  private world?: { x: number; y: number; w: number; h: number };
  /** Het veld staat in spiegelbeeld: je held kijkt de andere kant op, terwijl in het veld alle moves gewoon naar rechts gaan. */
  flip = false;
  /** Waar `reset()` naartoe gaat (het midden en hoe ver ingezoomd): normaal het hele veld. */
  home: { x: number; y: number; z: number };

  /** `fieldH`: hoe hoog het veld is boven het paneel; een punt waar je op focust komt in het midden daarvan. */
  constructor(private scene: Phaser.Scene, private w: number, private h: number, private fieldH = h) {
    this.main = scene.cameras.main;
    this.main.setBounds(0, 0, w, h);
    this.hud = scene.cameras.add(0, 0, w, h, false, 'hud');
    this.view = { x: w / 2, y: h / 2, z: 1 };
    this.home = { x: w / 2, y: h / 2, z: 1 };
    this.aim.get = () => ({ x: w / 2, y: h / 2 });
    // (Phaser neemt het gemiddelde van zoomX en zoomY: in spiegelbeeld is dat 0, en dan schudt het beeld bijvoorbeeld niet meer)
    Object.defineProperty(this.main, 'zoom', { configurable: true, get: () => (Math.abs(this.main.zoomX) + Math.abs(this.main.zoomY)) / 2, set: (v: number) => this.main.setZoom(v) });
    // flitsen over het hele beeld (de HUD-camera ligt bovenop); faden op allebei, de fade-events blijven op main
    const main = this.main, hud = this.hud;
    const orig = { flash: main.flash, fadeIn: main.fadeIn, fadeOut: main.fadeOut };
    // Screen Flashes uit (Settings): geen witte schermflitsen
    main.flash = ((...a: Parameters<typeof main.flash>) => { if (settings.flashes === 0) hud.flash(...a); return main; }) as typeof main.flash;
    main.fadeIn = ((...a: Parameters<typeof main.fadeIn>) => { hud.fadeIn(...a); return orig.fadeIn.apply(main, a); }) as typeof main.fadeIn;
    main.fadeOut = ((...a: Parameters<typeof main.fadeOut>) => { hud.fadeOut(...a); return orig.fadeOut.apply(main, a); }) as typeof main.fadeOut;
    scene.events.on(Phaser.Scenes.Events.PRE_RENDER, this.sort, this);
    // bij het verlaten van de scene alles terugzetten, anders stapelen de camera's zich op bij een herstart
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.PRE_RENDER, this.sort, this);
      // meestal heeft Phaser de camera's dan al opgeruimd (die worden bij de volgende start opnieuw gemaakt)
      if (!scene.cameras.cameras.includes(main)) return;
      Object.assign(main, orig);
      Reflect.deleteProperty(main, 'zoom');
      main.setZoom(1).setScroll(0, 0).removeBounds();
      scene.cameras.remove(hud);
    });
  }

  get zoom() { return this.view.z; }

  openFilm() {
    this.film ??= this.scene.cameras.add(0, 0, this.w, this.h, false, 'film');
    this.over ??= this.scene.cameras.add(0, 0, this.w, this.h, false, 'over');
    this.film.setZoom(1).setScroll(0, 0);
    return { film: this.film, over: this.over };
  }
  closeFilm() {
    for (const c of [this.film, this.over]) if (c && this.scene.cameras.cameras.includes(c)) this.scene.cameras.remove(c);
    this.film = this.over = undefined;
    this.filmFollows = false;
  }
  /** Tijdens een film is de HUD weg: de camera blijft dan boven het paneel (daaronder is geen achtergrond), met een randje over voor als het beeld schokt. */
  private get bottom() { return this.film ? this.fieldH : this.h; }
  private get edge() { return this.film ? 4 : 0; }
  private get minZoom() { return this.film ? (this.world ? 1 : this.h / (this.fieldH - 8)) : 0; }

  /** Een groter veld aan (of weer uit: dan staat ook het spiegelbeeld uit en gaat `reset()` weer naar het hele scherm). */
  setWorld(world?: { x: number; y: number; w: number; h: number }) {
    this.world = world;
    // (Phaser's eigen grenzen rekenen verkeerd in spiegelbeeld; clampCenter houdt de camera al binnen de rand)
    if (world) { this.main.removeBounds(); return; }
    this.main.setBounds(0, 0, this.w, this.h);
    this.flip = false;
    this.home = { x: this.w / 2, y: this.h / 2, z: 1 };
  }
  /** Het veld omdraaien rond `x`: als alles in het veld ook van kant wisselt, verandert er in beeld niks (behalve je held, die staat precies op `x`). */
  mirror(x: number) {
    this.flip = !this.flip;
    this.view.x = 2 * x - this.view.x;
    this.vel.x = -this.vel.x;
  }
  /** Alles in het veld schoof net `dx` op: de camera gaat meteen mee, dus in beeld verandert er niks. */
  nudge(dx: number) { this.view.x += dx; }
  /** Waar een punt van het veld nu op het scherm staat (voor woorden en kaartjes op de HUD-camera). */
  toScreen(x: number, y: number) {
    const { view: v } = this;
    return { x: this.w / 2 + (x - v.x) * (this.flip ? -v.z : v.z), y: this.h / 2 + (y - v.y) * v.z };
  }
  /** Andersom: welke plek in het veld onder een punt op het scherm ligt, zodra de camera staat waar `reset()` hem heen stuurt (een heal vliegt naar een hoofdje op de HUD). */
  toField(x: number, y: number) {
    const v = this.home;
    return { x: v.x + (x - this.w / 2) / (this.flip ? -v.z : v.z), y: v.y + (y - this.h / 2) / v.z };
  }
  /** Het stuk van het veld dat nu in beeld is. */
  get area() { const w = this.w / this.view.z, h = this.h / this.view.z; return { x: this.view.x - w / 2, y: this.view.y - h / 2, w, h }; }
  /** Meteen staan waar hij heen wilde (na een beeldwissel, zodat je de camera niet ziet schuiven). */
  snap() {
    this.view.z = Math.max(this.aim.z, this.minZoom);
    let p = this.aim.get();
    if (this.aim.offset) p = this.lookPoint(p, this.view.z);
    p = this.clampCenter(p, this.view.z);
    this.view.x = p.x; this.view.y = p.y;
    this.vel = { x: 0, y: 0, z: 0 };
    this.apply();
  }

  /** Elke frame: elk object naar de juiste camera. */
  private sort() {
    const id: Record<CamKind, number> = { field: this.main.id, hud: this.hud.id, film: this.film?.id ?? 0, over: this.over?.id ?? 0 };
    const all = id.field | id.hud | id.film | id.over;
    const set = (o: Tagged, cam: CamKind) => {
      o.cameraFilter = all & ~id[cam];
      // (tekst in het veld moet je ook in spiegelbeeld kunnen lezen)
      if (this.world && o instanceof Phaser.GameObjects.Text) o.setFlipX(this.flip && (cam === 'field' || (cam === 'film' && this.filmFollows)));
      if (o instanceof Phaser.GameObjects.Container) for (const c of o.list) set(c as Tagged, cam);
    };
    for (const o of this.scene.children.list as Tagged[]) set(o, o.__cam ?? ((o.depth ?? 0) >= HUD_DEPTH ? 'hud' : 'field'));
    this.step(Math.min(this.scene.game.loop.delta, 50) / 1000);
    this.apply();
  }

  /** Eén frame veer-beweging, op echte tijd (dus ook tijdens de slow-motion op normale snelheid). */
  private step(dt: number) {
    // op 2x/3x iets vlotter, maar niet evenredig: anders zwiept de camera achter elke sprite aan
    const sp = Math.sqrt(Math.max(1, this.speed));
    this.view.z = this.damp('z', this.view.z, Math.max(this.aim.z, this.minZoom), this.aim.tz / sp, dt);
    let p = this.aim.get();
    if (this.aim.offset) p = this.lookPoint(p, this.view.z);
    p = this.clampCenter(p, this.view.z);
    this.view.x = this.damp('x', this.view.x, p.x, this.aim.t / sp, dt, MAX_SPEED * sp);
    this.view.y = this.damp('y', this.view.y, p.y, this.aim.t / sp, dt, MAX_SPEED * sp);
  }

  /** Critically damped veer (zoals Unity's SmoothDamp). */
  private damp(k: 'x' | 'y' | 'z', cur: number, target: number, smooth: number, dt: number, maxSpeed = Infinity) {
    const omega = 2 / Math.max(0.01, smooth);
    const x = omega * dt;
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    // nooit sneller dan maxSpeed (het doel ligt dan tijdelijk iets dichterbij)
    const maxChange = maxSpeed * smooth;
    const change = Phaser.Math.Clamp(cur - target, -maxChange, maxChange);
    target = cur - change;
    const temp = (this.vel[k] + omega * change) * dt;
    this.vel[k] = (this.vel[k] - omega * temp) * e;
    return target + (change + temp) * e;
  }

  /** Waar het midden van de camera moet staan om `p` midden in het veld (boven het paneel) te hebben. */
  private lookPoint(p: { x: number; y: number }, zoom: number) {
    if (this.film) return p;
    const y = p.y + (this.h - this.fieldH) / 2 / zoom;
    return { x: p.x, y: this.capY === undefined ? y : Math.min(y, this.capY) };
  }

  /** Binnen de rand van de achtergrond houden (anders loopt de camera achter een punt aan dat hij nooit haalt). */
  private clampCenter(p: { x: number; y: number }, zoom: number) {
    const hx = this.w / 2 / zoom, hy = this.h / 2 / zoom;
    const e = this.edge;
    // (tijdens een film op een groter veld: alleen het stuk waar de moves zich afspelen)
    const { x, y, w, h } = this.world && !this.film ? this.world : { x: 0, y: 0, w: this.w, h: this.world ? this.h : this.bottom };
    return { x: Phaser.Math.Clamp(p.x, x + hx + e, x + w - hx - e), y: Phaser.Math.Clamp(p.y, y + hy + e, Math.max(y + hy + e, y + h - hy - e)) };
  }

  private apply() {
    const z = this.view.z, zx = this.flip ? -z : z;
    this.main.setZoom(zx, z);
    this.main.centerOn(this.view.x, this.view.y);
    if (this.film && this.filmFollows) this.film.setZoom(zx, z).centerOn(this.view.x, this.view.y);
  }

  /** `ms` is ongeveer hoe lang de beweging duurt; de veer heeft een smooth-tijd van ongeveer een derde daarvan. */
  private static smooth(ms: number) { return Math.max(0.03, ms / 1000 / 3); }

  /** Rustig naar een vast punt (het midden van de camera) toe bewegen en inzoomen. */
  focus(x: number, y: number, zoom: number, ms = 450) {
    const t = BattleCamera.smooth(ms);
    this.aim = { get: () => ({ x, y }), z: zoom, t, tz: t, offset: false };
  }

  /**
   * Op één punt focussen (zoals de camera in Pokémon Black/White naar wie er aan de beurt is zwaait).
   * Het punt komt in het midden van het veld boven het paneel, voor zover de rand van de achtergrond dat toelaat.
   */
  look(p: { x: number; y: number }, zoom: number, ms = 420) {
    const t = BattleCamera.smooth(ms);
    this.aim = { get: () => p, z: zoom, t, tz: t, offset: true };
  }

  /** Terug naar het hele veld (of naar het vaste beeld van een groter veld). */
  reset(ms = 500) { this.focus(this.home.x, this.home.y, this.home.z, ms); }
}
