// ---------------------------------------------------------------------------
// Het filmpje van een team move: een echte cutscene met verhaalscènes, gesprekjes, decors en actie.
// Een film werkt met stand-ins (de echte sprites staan al die tijd stil op hun plek), en alles loopt via deze klasse.
// Daardoor kan hij op elk moment stoppen: met Z / Enter / spatie gooit elke `await` SKIP en ruimt de film zichzelf op.
// Drie lagen: het veld (de gewone camera), het decor (eigen camera, kan zoomen) en de ondertitels (staan stil).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio, type SfxKey, type VoiceKey } from '../../audio';
import { settings } from '../../data/settings';
import { HERO_COLORS, KIT, bold, slab, slant, text } from '../uiKit';
import { markFilm, type BattleCamera } from '../battleCamera';
import { keyBar } from '../keyBar';

export const W = 480, H = 270;
/** depth van alles op de filmcamera's (het veld zit onder de 30) */
const SET = 62, CAST = 66, OVER = 80;
/** het gras in forest() */
export const FOREST_Y = 212;
/**
 * Waar een staande sprite (origin onderaan) moet staan om met zijn voeten óp het gras van forest() te staan, zoals in de hub: elke cel
 * heeft 2 px rand onder de voeten, en de zolen zakken 1 px in de grasrand (Duncan, 20 dec 2026: op 214 zweefden ze er net boven).
 */
export const onGrass = (scale = 3) => FOREST_Y + 2 * scale + 1;
export const SKIP = Symbol('skip');

/**
 * In een film maken ze alleen kreten (hmph, ha, whoa, gelach): gesproken woorden passen niet bij de ondertitels.
 * Daarom staan alleen deze stemmen hier in de lijst.
 */
export type FilmVoice = Extract<VoiceKey, 'shadowhmph' | 'shadowhah' | 'shadowhuh' | 'shadowlaugh' | 'knucklesha' | 'ko_knuckles' | 'ko_sonic' | 'ko_tails' | 'ko_cream' | 'tailshehe' | 'amywohoo' | 'chaohappy' | 'chaohuh'>;
export type Pt = { x: number; y: number };
export type Spr = Phaser.GameObjects.Sprite;
export type Mood = 'normal' | 'happy' | 'angry' | 'sad' | 'smug';
/** `spr` ontbreekt als een teamgenoot van de bank komt meedoen (solo-gevecht). */
export interface FilmHero { id: string; spr?: Spr; home: Pt }
export interface FilmStage { scene: Phaser.Scene; cam: BattleCamera; heroes: FilmHero[]; foes: Spr[]; /** wat elk van de twee toevoegt (op de titelkaart) */ parts?: Array<[string, string]> }
/** Eén team move in beeld: `play` tot en met de klap op het eerste doelwit, `second` de klap op het tweede, `outro` na de schade. */
export interface FilmScript {
  play(f: Film, strike: () => void): Promise<void>;
  second?(f: Film, strike: () => void): Promise<void>;
  outro?(f: Film): Promise<void>;
}
type Where = 'field' | 'film' | 'over';

export interface SprOpts {
  scale?: number; dir?: 1 | -1; depth?: number; field?: boolean; over?: boolean; ground?: boolean; rate?: number; once?: boolean;
  tint?: number; add?: boolean; rot?: number; alpha?: number; hold?: boolean;
}
/** Deze animaties kijken in de atlas al naar rechts (de rest kijkt naar links). */
const FACES_RIGHT = new Set(['teamtails_swing', 'teamtails_carry']);
type Obj = Phaser.GameObjects.GameObject & { x: number; y: number };
type Cfg = Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'onComplete' | 'targets'>;

export const mid = (s: Spr): Pt => ({ x: s.x, y: s.y - s.displayHeight * (s.originY - 0.5) });
/** Vijanden zonder lucht boven hun frame. */
const BIG = new Set(['badniks', 'eggbosses', 'eggrobo', 'hyperrobo', 'eggman', 'chaos0', 'gamma', 'gemerl']);
/** Waar zijn hoofd zit (de frames van de helden hebben lucht boven zich). */
const headY = (s: Spr) => s.y - (s.originY < 1 ? s.displayHeight / 2 : BIG.has(s.texture.key) ? s.displayHeight : Math.min(s.displayHeight, 42 * s.scaleY));
export const lerp = Phaser.Math.Linear;
export const rnd = Phaser.Math.FloatBetween;

export class Film {
  readonly scene: Phaser.Scene;
  readonly cam: BattleCamera;
  readonly foes: Spr[];
  /** de camera van het decor */
  readonly lens: Phaser.Cameras.Scene2D.Camera;
  skipped = false;
  done = false;
  /** wat bij dit beeld hoort, en wat over een beeldwissel heen blijft staan */
  private hidden = new Set<Spr>();
  private objs = new Set<Phaser.GameObjects.GameObject>();
  private keep = new Set<Phaser.GameObjects.GameObject>();
  private tweens = new Set<Phaser.Tweens.Tween>();
  private timers = new Set<Phaser.Time.TimerEvent>();
  private stops = new Set<() => void>();
  private rejects = new Set<(why: unknown) => void>();
  private speed: { tweens: number; time: number };
  private onKey = (e: KeyboardEvent) => { if (['z', 'Z', 'Enter', ' '].includes(e.key) && !e.repeat) this.skip(); };

  constructor(private stage: FilmStage) {
    this.scene = stage.scene; this.cam = stage.cam; this.foes = stage.foes;
    this.lens = stage.cam.openFilm().film;
    this.speed = { tweens: this.scene.tweens.timeScale, time: this.scene.time.timeScale };
    ensureTextures(this.scene);
    this.scene.input.keyboard?.on('keydown', this.onKey);
    this.hint();
  }

  get parts() { return this.stage.parts ?? []; }
  hero(id: string) { return this.stage.heroes.find(h => h.id === id)!; }
  /** Een film loopt altijd op normale snelheid (de stemmen en de ondertitels lopen mee). */
  realTime() { this.scene.tweens.timeScale = 1; this.scene.time.timeScale = 1; }

  // ------------------------------------------------------------------ tijd (alles stopt bij overslaan)

  private guard<T>(run: (ok: (v: T) => void) => void): Promise<T> {
    const p = new Promise<T>((ok, no) => {
      if (this.skipped) { no(SKIP); return; }
      this.rejects.add(no);
      run(v => { this.rejects.delete(no); ok(v); });
    });
    p.catch(() => {});
    return p;
  }
  wait(ms: number) {
    return this.guard<void>(ok => {
      const t = this.scene.time.delayedCall(ms, () => { this.timers.delete(t); ok(); });
      this.timers.add(t);
    });
  }
  tween(targets: unknown, cfg: Cfg) {
    return this.guard<void>(ok => {
      const t = this.scene.tweens.add({ ...cfg, targets: targets as object, onComplete: () => { this.tweens.delete(t); ok(); } });
      this.tweens.add(t);
    });
  }
  /** Van 0 naar 1 in `ms`, met elke frame een stap (voor eigen banen). */
  async run(ms: number, step: (v: number) => void, ease = 'Linear') {
    const p = { v: 0 };
    await this.tween(p, { v: 1, duration: ms, ease, onUpdate: () => step(p.v) });
    step(1);
  }
  /** Elke `ms` iets doen tot je de teruggegeven functie aanroept. */
  every(ms: number, fn: () => void) {
    const t = this.scene.time.addEvent({ delay: ms, loop: true, callback: fn });
    this.timers.add(t);
    return () => { t.remove(); this.timers.delete(t); };
  }
  /** Elke frame iets doen (dt en t in ms). */
  frame(fn: (dt: number, t: number) => void) {
    let t = 0;
    const cb = (_: number, dt: number) => { t += dt; fn(dt, t); };
    const stop = () => { this.scene.events.off(Phaser.Scenes.Events.UPDATE, cb); this.stops.delete(stop); };
    this.scene.events.on(Phaser.Scenes.Events.UPDATE, cb);
    this.stops.add(stop);
    return stop;
  }
  /** Iets wat naast de rest doorloopt. */
  bg(fn: () => Promise<unknown>) { const p = fn(); p.catch(e => { if (e !== SKIP) console.error(e); }); return p; }
  all(...p: Promise<unknown>[]) { return Promise.all(p); }
  private fade(o: Phaser.GameObjects.GameObject, cfg: Cfg) { this.bg(async () => { await this.tween(o, cfg); this.drop(o); }); }

  // ------------------------------------------------------------------ geluid

  sfx(key: SfxKey, volume = 0.7, rate = 1) { if (!this.skipped) audio.sfx(key, { volume, rate }); }
  voice(...keys: FilmVoice[]) { if (!this.skipped) audio.voices(keys, 0.95); }

  // ------------------------------------------------------------------ dingen in beeld

  add<T extends Phaser.GameObjects.GameObject>(o: T, where: Where = 'film', keep = false): T {
    if (where !== 'field') markFilm(o, where === 'over');
    (keep ? this.keep : this.objs).add(o);
    return o;
  }
  drop(...os: Phaser.GameObjects.GameObject[]) { for (const o of os) { this.objs.delete(o); this.keep.delete(o); o.destroy(); } }
  private whereIs(o: unknown): Where { return (o as { __cam?: Where }).__cam ?? 'field'; }

  /** Een sprite met deze animatie. `field`: op het slagveld, anders in het decor. Kijkt standaard naar rechts. */
  spr(anim: string, x: number, y: number, o: SprOpts = {}): Spr {
    const a = this.scene.anims.get(anim), f = a.frames[0];
    const s = this.scene.add.sprite(x, y, f.textureKey, f.textureFrame).setOrigin(0.5, o.ground === false ? 0.5 : 1).setScale(o.scale ?? 2)
      .setDepth(o.depth ?? (o.over ? OVER : o.field ? 10 : CAST)).setRotation(o.rot ?? 0).setAlpha(o.alpha ?? 1);
    if (o.tint !== undefined) s.setTint(o.tint);
    if (o.add) s.setBlendMode(Phaser.BlendModes.ADD);
    this.add(s, o.over ? 'over' : o.field ? 'field' : 'film');
    return this.act(s, anim, o.dir ?? 1, { rate: o.rate, once: o.once, hold: o.hold });
  }
  /** Een held doet iets anders (en kijkt die kant op). `hold` = stilstaan op frame `at`. */
  act(s: Spr, anim: string, dir: 1 | -1 = 1, o: { rate?: number; once?: boolean; hold?: boolean; at?: number; loop?: boolean } = {}) {
    s.setFlipX(FACES_RIGHT.has(anim) ? dir < 0 : dir > 0);
    s.play({ key: anim, timeScale: o.rate ?? 1, startFrame: o.at ?? 0, ...(o.once ? { repeat: 0 } : o.loop ? { repeat: -1 } : {}) });
    if (o.hold) s.anims.pause();
    return s;
  }
  /** Wachten tot de animatie klaar is. */
  acted(s: Spr, max = 1600) {
    return this.guard<void>(ok => {
      let ready = false;
      const end = () => { if (ready) return; ready = true; s.off(Phaser.Animations.Events.ANIMATION_COMPLETE, end); t.remove(); this.timers.delete(t); ok(); };
      const t = this.scene.time.delayedCall(max, end);
      this.timers.add(t);
      s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, end);
    });
  }
  /** Een effect dat één keer speelt en dan weg is. */
  fx(anim: string, x: number, y: number, o: SprOpts = {}) {
    const s = this.spr(anim, x, y, { ground: false, ...o, once: true, depth: o.depth ?? (o.field ? 18 : CAST + 4) });
    this.bg(async () => { await this.acted(s, 2600); this.drop(s); });
    return s;
  }
  img(key: string, frame: string | undefined, x: number, y: number, scale = 1, where: Where = 'film', depth = where === 'over' ? OVER : where === 'film' ? CAST : 12) {
    return this.add(this.scene.add.image(x, y, key, frame).setScale(scale).setDepth(depth), where);
  }
  /** Eén frame uit een animatie als los plaatje (een hartje, een hamer). */
  still(anim: string, x: number, y: number, scale = 2, where: Where = 'film', i = 0) {
    const f = this.scene.anims.get(anim).frames[i];
    return this.img(f.textureKey, f.textureFrame as string, x, y, scale, where);
  }

  // ------------------------------------------------------------------ beweging

  /** In een boog springen. */
  arc(s: Obj, x: number, y: number, ms: number, h: number, ease = 'Linear') {
    const from = { x: s.x, y: s.y };
    return this.run(ms, v => { s.x = lerp(from.x, x, v); s.y = lerp(from.y, y, v) - Math.sin(v * Math.PI) * h; }, ease);
  }
  hop(s: Spr, h = 14, ms = 240) { return this.arc(s, s.x, s.y, ms, h); }
  /** Nabeelden achter iemand die snel beweegt (geeft een functie om te stoppen). */
  trail(s: Spr, tint: number, every = 28, alpha = 0.55, fade = 240) {
    const where = this.whereIs(s);
    return this.every(every, () => {
      if (!s.active || !s.visible) return;
      const g = this.add(this.scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY)
        .setFlipX(s.flipX).setRotation(s.rotation).setDepth(s.depth - 0.2).setTint(tint).setAlpha(alpha), where);
      this.fade(g, { alpha: 0, duration: fade });
    });
  }
  /** Snel ergens heen, met nabeelden. */
  async dash(s: Spr, x: number, y: number, ms: number, tint: number, ease = 'Linear') {
    const stop = this.trail(s, tint);
    await this.tween(s, { x, y, duration: ms, ease });
    stop();
  }

  // ------------------------------------------------------------------ camera en beeld

  /** De camera op het veld: `p` mag een sprite zijn die beweegt. */
  look(p: Pt, zoom: number, ms = 400) { this.cam.look(p, zoom, ms); }
  /** Het hele veld, net genoeg ingezoomd dat je niet onder de achtergrond kijkt. */
  wide(ms = 400) { this.cam.focus(W / 2, 0, 1, ms); }
  shake(ms = 120, force = 0.006) { for (const c of [this.scene.cameras.main, this.lens]) c.shake(ms, force, true); }
  /** Een felle flits over het hele beeld (staat uit als Screen Flashes uit staat). */
  flash(ms = 180, color = 0xffffff, alpha = 0.85) {
    if (settings.flashes !== 0 || this.skipped) return;
    const r = this.add(this.scene.add.rectangle(0, 0, W, H, color).setOrigin(0).setAlpha(alpha).setDepth(OVER - 1), 'over');
    this.fade(r, { alpha: 0, duration: ms });
  }
  /** Nieuw beeld: alles van het vorige beeld weg. */
  cut() {
    this.tweens.forEach(t => t.remove()); this.tweens.clear();
    this.timers.forEach(t => t.remove()); this.timers.clear();
    [...this.stops].forEach(s => s());
    this.objs.forEach(o => o.destroy()); this.objs.clear();
    this.box = undefined;
    this.cam.filmFollows = false;
    this.lens.setZoom(1).setScroll(0, 0);
    this.unhide();
  }
  private unhide() { this.hidden.forEach(x => x.setVisible(true)); this.hidden.clear(); }
  /** Iets wat bij het volgende beeld (of bij overslaan) weer terug moet. */
  undo(fn: () => void) {
    const stop = () => { this.stops.delete(stop); fn(); };
    this.stops.add(stop);
    return stop;
  }
  /** Het veld verliest zijn kleur (de tijd staat stil). Alles op de filmcamera blijft in kleur en beweegt mee met het veld. */
  gray() {
    const main = this.scene.cameras.main;
    this.cam.filmFollows = true;
    // (zonder WebGL is er geen kleurfilter: dan alleen een donker doek)
    if (this.scene.game.renderer.type === Phaser.WEBGL) main.postFX.addColorMatrix().grayscale(0.92);
    const dim = this.add(this.scene.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x2a0a3a, 0.3).setDepth(27), 'field');
    const back = this.undo(() => { if (main.postFX) main.postFX.clear(); this.cam.filmFollows = false; });
    return () => { back(); this.drop(dim); };
  }
  /** Schuine banen in de kleuren van het duo vegen over het beeld; als alles bedekt is wisselt het beeld (`next`). */
  async wipe(a: string, b: string, next: () => void, dir: 1 | -1 = 1) {
    const cols = [0xffffff, HERO_COLORS[a][0], HERO_COLORS[b][0], 0xffffff];
    const c = this.add(this.scene.add.container(dir > 0 ? -980 : 700, 0).setDepth(OVER + 6), 'over', true), g = this.scene.add.graphics();
    let x = 0;
    for (const [i, col] of cols.entries()) { const w = i % 3 === 0 ? 24 : 340; slant(g, x, -2, w + 1, H + 4, 70, col); x += w; }
    c.add(g);
    this.sfx('whoosh', 0.6);
    await this.tween(c, { x: -150, duration: 200, ease: 'Quad.easeIn' });
    this.cut();
    next();
    this.bg(async () => { await this.tween(c, { x: dir > 0 ? 600 : -980, duration: 240, ease: 'Quad.easeOut' }); this.drop(c); });
  }

  // ------------------------------------------------------------------ decors

  /** Verhaalplaatje uit Advance 2 / 3 over het hele scherm, dat rustig doorschuift (from en to: 0..1 over wat er buiten beeld valt). */
  story(frame: string, o: { from?: Pt; to?: Pt; ms?: number; scale?: number } = {}) {
    const f = this.scene.textures.getFrame('filmart', frame);
    const k = o.scale ?? Math.max(Math.ceil(W / f.width), Math.ceil(H / f.height));
    const im = this.img('filmart', frame, 0, 0, k, 'film', SET).setOrigin(0);
    const px = (p: Pt) => ({ x: Math.round(-p.x * (f.width * k - W)), y: Math.round(-p.y * (f.height * k - H)) });
    const a = px(o.from ?? { x: 0.5, y: 0 }), b = px(o.to ?? { x: 0.5, y: 1 });
    im.setPosition(a.x, a.y);
    this.bg(() => this.tween(im, { ...b, duration: o.ms ?? 2200, ease: 'Sine.easeInOut' }));
    this.punch(1.1);
    return im;
  }
  /** Het decor komt met een klein schokje dichterbij en zakt terug. */
  punch(k = 1.1, ms = 220) {
    this.lens.setZoom(k);
    this.bg(() => this.tween(this.lens, { zoom: 1, duration: ms, ease: 'Quad.easeOut' }));
  }
  /** De wolkenlucht uit de intro van Advance 2. `y` 0 = boven de wolken, 1 = bij het eiland. */
  sky(y = 1) {
    const t = this.add(this.scene.add.image(-12, 0, 'filmsky').setOrigin(0).setScale(2).setDepth(SET), 'film');
    const range = 1020 - H, at = { v: y };
    const put = () => t.setY(-Math.round(at.v * range));
    put();
    return { to: (v: number, ms: number, ease = 'Linear') => this.tween(at, { v, duration: ms, ease, onUpdate: put }) };
  }
  /** Windstrepen die voorbij schieten. `ang` is de richting waarin ze gaan (graden, 0 = naar rechts). */
  wind(ang: number, every = 22, color = 0xffffff, alpha = 0.6, depth = SET + 1, speed = 1400) {
    const r = Phaser.Math.DegToRad(ang), dx = Math.cos(r), dy = Math.sin(r);
    return this.every(every, () => {
      const side = rnd(-300, 300), len = rnd(50, 150);
      const x0 = W / 2 - dx * 330 - dy * side, y0 = H / 2 - dy * 330 + dx * side;
      const l = this.add(this.scene.add.rectangle(x0, y0, len, rnd(0, 1) < 0.3 ? 2 : 1, color, alpha * rnd(0.4, 1)).setRotation(r).setDepth(depth), 'film');
      this.fade(l, { x: x0 + dx * 760, y: y0 + dy * 760, duration: 760 / speed * 1000 * rnd(0.8, 1.3) });
    });
  }
  /** Een of twee kleurvlakken met strepen die schuin doorschuiven, voor een close-up. */
  stripes(a: string, b = a, speed = 0.18) {
    const g = this.add(this.scene.add.graphics().setDepth(SET), 'film'), [a1, a2] = HERO_COLORS[a], [b1, b2] = HERO_COLORS[b];
    const tile = this.add(this.scene.add.tileSprite(0, 0, W, H, 'film_stripes').setOrigin(0).setAlpha(0.12).setDepth(SET + 0.1), 'film');
    g.fillGradientStyle(a1, a1, a2, a2).fillRect(-16, -16, W + 32, H + 32);
    if (b !== a) { slant(g, 206, -16, 340, H + 32, 74, b1, b2); g.fillStyle(0xffffff).fillPoints([{ x: 276, y: -16 }, { x: 283, y: -16 }, { x: 209, y: H + 16 }, { x: 202, y: H + 16 }], true); }
    this.frame(dt => { tile.tilePositionX -= dt * speed; });
  }
  /** Flikkerende lijnen naar één punt toe (manga). */
  focusLines(p: Pt, color = 0xffffff, alpha = 0.7, r = 90, over = false) {
    const g = this.add(this.scene.add.graphics().setDepth(over ? OVER - 2 : SET + 2), over ? 'over' : 'film');
    const draw = () => {
      g.clear().fillStyle(color, alpha);
      for (let i = 0; i < 34; i++) {
        const a = (i + rnd(0, 0.8)) / 34 * Math.PI * 2, r0 = r * rnd(0.9, 1.5), w = rnd(0.006, 0.024);
        g.fillTriangle(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0 * 0.75, p.x + Math.cos(a - w) * 420, p.y + Math.sin(a - w) * 420, p.x + Math.cos(a + w) * 420, p.y + Math.sin(a + w) * 420);
      }
    };
    draw();
    const stop = this.every(55, draw);
    return () => { stop(); this.drop(g); };
  }
  /**
   * Rennen door Leaf Forest: de wolken schuiven langzaam, de heuvels wat sneller en de grond (echte blokken uit het level)
   * raast voorbij. Het gras ligt op y = FOREST_Y.
   */
  forest(speed = 0.9) {
    const s = { v: speed }, k = 3;
    const layers = ([['leafforest_back', -26, 0.07], ['leafforest_front', 22, 0.22], ['filmleaf', FOREST_Y - 96 * k, 1]] as const).map(([key, y, rate], i) => {
      const w = this.scene.textures.get(key).getSourceImage().width * k;
      return { w, rate, x: 0, ims: [0, 1].map(() => this.img(key, undefined, 0, y, k, 'film', SET + i * 0.1).setOrigin(0)) };
    });
    const put = () => layers.forEach(l => l.ims.forEach((im, i) => im.setX(Math.round(i * l.w - (l.x % l.w)))));
    put();
    this.frame(dt => { layers.forEach(l => { l.x += dt * s.v * l.rate; }); put(); });
    return s;
  }
  /** Een stripvakje met een schuine witte rand dat het beeld in schuift. `where`: in het decor of boven alles. */
  async panel(frame: string, o: { x: number; y: number; w: number; h: number; scale?: number; ox?: number; oy?: number; from?: 'left' | 'right'; ms?: number; who?: string; key?: string }) {
    const lean = 18, from = (o.from ?? 'left') === 'left' ? -W : W, depth = OVER - 1.5;
    const pts = (pad: number) => [{ x: lean - pad, y: -pad }, { x: lean + o.w + pad, y: -pad }, { x: o.w + pad, y: o.h + pad }, { x: -pad, y: o.h + pad }];
    const border = this.add(this.scene.add.graphics().setDepth(depth), 'over');
    border.fillStyle(0x000000).fillPoints(pts(6), true).fillStyle(0xffffff).fillPoints(pts(4), true);
    slant(border, 0, 0, o.w, o.h, lean, ...(HERO_COLORS[o.who ?? 'sonic']));
    const art = this.img(o.key ?? 'filmart', frame || undefined, 0, 0, o.scale ?? 2, 'over', depth + 0.1);
    const shape = this.scene.make.graphics({}, false);
    this.objs.add(shape);
    shape.fillStyle(0xffffff).fillPoints(pts(0), true);
    art.setMask(shape.createGeometryMask());
    const at = { x: o.x + from };
    const put = () => { border.setPosition(at.x, o.y); shape.setPosition(at.x, o.y); art.setPosition(at.x + (o.w + lean) / 2 + (o.ox ?? 0), o.y + o.h / 2 + (o.oy ?? 0)); };
    put();
    this.sfx('whoosh', 0.5);
    await this.tween(at, { x: o.x, duration: o.ms ?? 220, ease: 'Cubic.easeOut', onUpdate: put });
    return { art, out: async (ms = 180) => { await this.tween(at, { x: o.x - from, duration: ms, ease: 'Cubic.easeIn', onUpdate: put }); this.drop(border, art, shape); } };
  }

  // ------------------------------------------------------------------ gesprekjes

  private box?: Phaser.GameObjects.Container;
  /**
   * Iemand zegt iets: een Heroes-vlak in zijn kleur, met zijn naam en (met een mood) zijn gezicht erbij.
   * *Woorden* tussen sterretjes zijn goud. Wacht tot je het gelezen hebt (wait: false = meteen door).
   */
  async say(who: string, mood: Mood | null, line: string, o: { ms?: number; voice?: FilmVoice; right?: boolean; wait?: boolean } = {}) {
    this.hush();
    const [top, bottom] = HERO_COLORS[who], right = !!o.right;
    const c = this.add(this.scene.add.container(right ? 60 : -60, 0).setAlpha(0).setDepth(OVER + 2), 'over');
    this.box = c;
    const g = this.scene.add.graphics();
    bold(g, 12, 234, W - 34, 26, top, bottom, 10);
    const name = text(this.scene, 0, 0, who.toUpperCase(), KIT.textNavy, 8), pw = mood ? 100 : 24, nx = right ? W - pw - name.width : pw;
    slab(g, nx - 9, 222, name.width + 11, 13, true, 6);
    if (mood) c.add(this.scene.add.image(right ? W - 14 : 14, 233, `talk_${who}_${mood}`).setOrigin(right ? 1 : 0, 1).setFlipX(right));
    name.setPosition(nx, 225);
    c.add([g, name]);
    // de regel, met de gouden woorden
    const parts = line.split('*').flatMap((t, i) => t ? [text(this.scene, 0, 243, t, i % 2 ? KIT.textGold : KIT.text, 8, '#000000', 3)] : []);
    let x = 30;
    for (const p of parts) { p.setX(x); x += p.width - 3; }
    c.add(parts);
    this.bg(() => this.tween(c, { x: 0, alpha: 1, duration: 130, ease: 'Quad.easeOut' }));
    if (o.voice) this.voice(o.voice); else this.sfx('cursormove', 0.4);
    if (o.wait !== false) await this.wait(o.ms ?? 620 + line.length * 34);
  }
  hush() { if (this.box?.active) this.drop(this.box); this.box = undefined; }

  /** Een tekentje boven iemands hoofd: "!", "?", "...", een zweetdruppel of een hartje. */
  emote(s: Spr, what: '!' | '?' | 'sweat' | 'heart' | '...', ms = 600) {
    const where = this.whereIs(s), y = headY(s) - 8, depth = where === 'field' ? 28 : CAST + 8;
    const o = what === 'sweat' ? this.img('film_drop', undefined, s.x - 16, y + 14, 2, where, depth)
      : what === 'heart' ? this.still('afx_heart', s.x, y - 2, 2, where).setDepth(depth)
      : this.add(text(this.scene, s.x, y - 2, what, KIT.textGold, 16, '#000000', 5).setOrigin(0.5).setDepth(depth), where);
    if (what === '!') this.sfx('countdone', 0.35);
    const k = o.type === 'Image' ? 2 : 1;
    o.setScale(0);
    this.bg(async () => {
      await this.tween(o, { scale: k, duration: 140, ease: 'Back.easeOut' });
      if (what === 'sweat') await this.tween(o, { y: y + 28, alpha: 0.2, duration: ms, ease: 'Quad.easeIn' });
      else await this.wait(ms);
      this.drop(o);
    });
  }

  // ------------------------------------------------------------------ actie

  /** Wolkje stof. */
  puff(x: number, y: number, n = 5, o: { where?: Where; color?: number; r?: number; dir?: number } = {}) {
    const where = o.where ?? 'film';
    for (let i = 0; i < n; i++) {
      const s = this.img('film_puff', undefined, x + rnd(-6, 6), y + rnd(-5, 2), rnd(1, 2), where, where === 'field' ? 9.5 : CAST - 1).setTint(o.color ?? 0xf6ead0);
      const a = o.dir === undefined ? rnd(-Math.PI, 0) : (o.dir > 0 ? 0 : Math.PI) + rnd(-0.6, 0.6), r = (o.r ?? 22) * rnd(0.5, 1.2);
      this.fade(s, { x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.7 - 4, scale: 0.2, alpha: 0, duration: rnd(260, 520), ease: 'Quad.easeOut' });
    }
  }
  ring(x: number, y: number, color = 0xffffff, size = 90, ms = 420, where: Where = 'field') {
    // (de Guard-ring uit Sonic Battle, zie battleFx.ts)
    const k = Math.min(7, size / 2 / 29), c = this.add(this.scene.add.sprite(x, y, 'battlefx').setTint(color).setScale(k * 0.6).setDepth(where === 'field' ? 17 : CAST + 3).play({ key: 'btg_ring', timeScale: 435 / ms }), where);
    this.fade(c, { scale: k, duration: ms, ease: 'Cubic.easeOut' });
  }
  /** Sterretjes of hartjes die alle kanten op vliegen. */
  spray(x: number, y: number, kind: 'star' | 'heart', n = 8, r = 50, where: Where = 'field') {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd(-0.2, 0.2), d = r * rnd(0.7, 1.2);
      const o = kind === 'star' ? this.img('star', undefined, x, y, 2, where).setTint(i % 2 ? 0xfff27a : 0xffffff) : this.still('afx_heart', x, y, i % 2 ? 1 : 2, where);
      o.setDepth(where === 'field' ? 19 : CAST + 5);
      this.fade(o, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, angle: kind === 'star' ? 260 : rnd(-40, 40), alpha: 0, duration: rnd(420, 680), ease: 'Quad.easeOut' });
    }
  }
  /** Tik op een vijand in een combo (de echte schade komt in de finale). */
  tap(s: Spr, o: { sound?: SfxKey; big?: boolean; burst?: string; n?: number } = {}) {
    const c = mid(s);
    this.hit(o.n);
    this.fx(o.burst ?? 'fx_burst', c.x, c.y, { field: true, scale: o.big ? 1.5 : 0.9 });
    this.sfx(o.sound ?? 'enemyhit', 0.5);
    s.setTintFill(0xffffff);
    this.bg(async () => { await this.wait(60); if (s.active) s.clearTint(); });
    this.shake(70, o.big ? 0.007 : 0.004);
  }
  private count = 0;
  private counter?: Phaser.GameObjects.Text;
  /** De teller "3 HITS!" bovenin. */
  hit(n = 1) {
    this.count += n;
    if (!this.counter?.active) this.counter = this.add(text(this.scene, W / 2, 26, '', KIT.textGold, 16, '#000000', 6).setOrigin(0.5).setDepth(OVER), 'over');
    const c = this.counter.setText(`${this.count} HIT${this.count > 1 ? 'S' : ''}!`).setScale(1.45);
    this.bg(() => this.tween(c, { scale: 1, duration: 130, ease: 'Back.easeOut' }));
  }
  /** De teller is klaar (vlak voor de grote klap). */
  hitsDone() { const c = this.counter; this.counter = undefined; if (c?.active) this.fade(c, { alpha: 0, y: 14, duration: 200 }); }
  /** Het beeld slaat om naar zwart, met iedereen als witte schim en lijnen vanaf het raakpunt. */
  async impact(bodies: Spr[], p: Pt, colors: [number, number] = [0xffffff, 0xffffff], ms = 190) {
    const where = bodies[0] ? this.whereIs(bodies[0]) : 'film', d = where === 'field' ? 24 : CAST + 12;
    const black = this.add(this.scene.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x000000).setDepth(d), where);
    const g = this.add(this.scene.add.graphics().setDepth(d + 1), where);
    for (let i = 0; i < 40; i++) {
      const a = rnd(0, Math.PI * 2), r0 = rnd(34, 70), r1 = r0 + rnd(90, 300), w = rnd(0.008, 0.03);
      g.fillStyle(i % 5 === 0 ? colors[0] : i % 5 === 1 ? colors[1] : 0xffffff, 0.95)
        .fillTriangle(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0, p.x + Math.cos(a - w) * r1, p.y + Math.sin(a - w) * r1, p.x + Math.cos(a + w) * r1, p.y + Math.sin(a + w) * r1);
    }
    const copies = bodies.map(b => this.add(this.scene.add.sprite(b.x, b.y, b.texture.key, b.frame.name).setOrigin(b.originX, b.originY).setScale(b.scaleX, b.scaleY)
      .setFlipX(b.flipX).setRotation(b.rotation).setDepth(d + 2).setTintFill(0xffffff), where));
    this.sfx('crit', 0.8);
    await this.wait(ms);
    this.drop(black, g, ...copies);
    this.flash(110, 0xffffff, 0.6);
  }
  /** De grote klap op het veld: schokgolven, ontploffing en een schok door het beeld. */
  boom(p: Pt, colors: [number, number], o: { size?: number; anim?: string } = {}) {
    const k = o.size ?? 1;
    this.ring(p.x, p.y, 0xffffff, 90 * k, 380);
    this.ring(p.x, p.y, colors[0], 130 * k, 520);
    this.ring(p.x, p.y, colors[1], 170 * k, 660);
    this.fx(o.anim ?? 'kfx_boom', p.x, p.y, { field: true, scale: 2 * k });
    this.spray(p.x, p.y, 'star', 10, 70 * k);
    this.shake(340, 0.013);
    this.flash(200, 0xffffff, 0.45);
    this.sfx('bigexplosion', 0.65);
  }
  /** Een stand-in voor een vijand op het veld, zodat de echte op zijn plek blijft. */
  foe(i: number) {
    const f = this.foes[i];
    const s = this.add(this.scene.add.sprite(f.x, f.y, f.texture.key, f.frame.name).setOrigin(f.originX, f.originY).setScale(f.scaleX, f.scaleY).setFlipX(f.flipX).setDepth(f.depth + 0.1), 'field');
    f.setVisible(false); this.hidden.add(f);
    f.setData('standIn', s);   // (de ketting van de Hammer Tank loopt mee met de stand-ins)
    return s;
  }
  /** De echte vijanden weer in beeld (vlak voor de schade), en de stand-ins weg. */
  foesBack(...stand: Spr[]) { this.drop(...stand); this.unhide(); }
  /** Stand-in voor een held, op zijn eigen plek op het veld. */
  cast(id: string, anim: string, o: SprOpts = {}) { const h = this.hero(id); return this.spr(anim, h.home.x, h.home.y, { field: true, ...o }); }

  // ------------------------------------------------------------------ titelkaart

  /** Twee schuine vlakken in hun kleuren, de Advance 3-art ertussen en de naam van de move eronder. `chips`: wat elk van de twee doet.
   * Daarna schuiven de vlakken open op het volgende beeld (`next`). */
  async titleCard(a: string, b: string, title: string, chips: Array<[string, string]> = [], next?: () => void) {
    this.hush();
    const key = [a, b].sort().join('_'), left = DUO_LEFT[key] ?? a, right = left === a ? b : a, D = OVER + 4;
    const all: Phaser.GameObjects.GameObject[] = [];
    const over = <T extends Phaser.GameObjects.GameObject>(o: T) => { all.push(o); return this.add(o, 'over', true); };
    const dim = over(this.scene.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(D));
    const side = (id: string, x: number, w: number, from: number) => {
      const c = over(this.scene.add.container(from, 0).setDepth(D + 1)), g = this.scene.add.graphics(), [top, bottom] = HERO_COLORS[id] ?? [KIT.blue, KIT.blueDark];
      bold(g, x, 36, w, 144, top, bottom, 40);
      c.add(g);
      // snelheidslijnen die blijven doorschuiven
      for (let i = 0; i < 7; i++) {
        const l = this.scene.add.rectangle(x + 40 + rnd(0, w - 90), 46 + i * 18 + rnd(0, 8), rnd(30, 90), 1, 0xffffff, 0.3);
        c.add(l);
        this.bg(() => this.tween(l, { x: l.x + (from > 0 ? -60 : 60), duration: 1900 }));
      }
      return c;
    };
    const pr = side(right, 230, 290, W), pl = side(left, -60, 320, -W);
    const seam = over(this.scene.add.graphics().setDepth(D + 2).setAlpha(0));
    seam.fillStyle(0xffffff).fillPoints([{ x: 298, y: 36 }, { x: 304, y: 36 }, { x: 264, y: 180 }, { x: 258, y: 180 }], true);
    // geen duo-art (de duo's met Shadow): hun eigen artworks naast elkaar
    const solo = (id: string, x: number, flip: boolean) => { const im = this.scene.add.image(x, 0, ...artOf(id)).setOrigin(0.5, 1).setFlipX(flip); return im.setScale(84 / im.height); };
    const art = over(this.scene.textures.exists(`duo_${key}`) ? this.scene.add.image(250, 190, `duo_${key}`).setOrigin(0.5, 1) : this.scene.add.container(250, 190, [solo(left, -62, false), solo(right, 46, true)]))
      .setScale(1.2).setAlpha(0).setDepth(D + 3);
    const plate = over(this.scene.add.container(0, 70).setDepth(D + 4)), sg = this.scene.add.graphics(), sw = Math.max(240, title.length * 16 + 36);
    slab(sg, W / 2 - sw / 2 - 7, 190, sw, 26, true, 14);
    plate.add([sg, text(this.scene, W / 2, 197, title, KIT.textNavy, 16).setOrigin(0.5, 0)]);
    this.sfx('spindash', 0.9);
    this.bg(() => this.tween(dim, { fillAlpha: 0.6, duration: 150 }));
    this.bg(() => this.tween(pl, { x: 0, duration: 220, ease: 'Cubic.easeOut' }));
    await this.tween(pr, { x: 0, duration: 220, ease: 'Cubic.easeOut' });
    seam.setAlpha(1);
    this.cam.over!.shake(120, 0.005);
    this.flash(120, 0xffffff, 0.7);
    this.sfx('confirm2', 0.8);
    this.bg(() => this.tween(art, { y: 180, scale: 1.55, alpha: 1, duration: 260, ease: 'Back.easeOut' }));
    this.bg(() => this.tween(plate, { y: 0, duration: 220, delay: 80, ease: 'Back.easeOut' }));
    this.bg(() => this.tween(pl, { x: 10, duration: 1900, ease: 'Sine.easeOut' }));
    this.bg(() => this.tween(pr, { x: -10, duration: 1900, ease: 'Sine.easeOut' }));
    // wat elk van de twee toevoegt, in zijn eigen kleur
    const order = [...chips].sort((x, y) => Number(y[0] === left) - Number(x[0] === left));
    for (const [i, [who, what]] of order.entries()) {
      const c = over(this.scene.add.container(i ? 80 : -80, 0).setAlpha(0).setDepth(D + 4)), g = this.scene.add.graphics();
      const t = text(this.scene, 0, 0, what, KIT.text, 8, '#000000', 3), w = t.width + 20, x = i ? W / 2 + 6 : W / 2 - 8 - w;
      bold(g, x - 4, 228, w, 18, ...HERO_COLORS[who], 8);
      t.setPosition(x + 9, 233);
      c.add([g, t]);
      this.bg(() => this.tween(c, { x: 0, alpha: 1, duration: 200, delay: 260 + i * 110, ease: 'Quad.easeOut' }));
    }
    await this.wait(chips.length ? 1600 : 1050);
    if (next) { this.cut(); this.flash(170); next(); }
    this.bg(() => this.tween(pl, { x: -W, duration: 180, ease: 'Cubic.easeIn' }));
    this.bg(() => this.tween(pr, { x: W, duration: 180, ease: 'Cubic.easeIn' }));
    const gone = this.tween(all.filter(o => o !== pl && o !== pr), { alpha: 0, duration: 170 }).then(() => this.drop(...all));
    if (next) gone.catch(() => {}); else await gone;
  }

  // ------------------------------------------------------------------ overslaan en afsluiten

  /** "Z SKIP" rechtsboven (ook om op te klikken). */
  private hint() {
    this.add(keyBar(this.scene, W - 8, 6, [{ k: 'z', label: 'SKIP', col: 'dark', act: () => this.skip() }], { align: 'right', down: 16 }).setDepth(OVER + 8).setAlpha(0.85), 'over', true);
  }
  skip() {
    if (this.skipped || this.done) return;
    this.skipped = true;
    audio.stopSounds();
    const no = [...this.rejects];
    this.rejects.clear();
    no.forEach(r => r(SKIP));
  }
  /** Een stuk van de film spelen; overslaan is geen fout. Is hij overgeslagen, dan staat alles meteen weer gewoon op het veld. */
  async part(fn: () => Promise<void>) {
    if (!this.skipped) {
      this.realTime();
      try { await fn(); } catch (e) { if (e !== SKIP) console.error(e); this.skipped = true; }
      if (this.skipped) this.clear();
    }
    return !this.skipped;
  }
  private clear() {
    this.cut();
    this.keep.forEach(o => o.destroy()); this.keep.clear();
    this.stage.heroes.forEach(h => h.spr?.setVisible(true));
    this.wide(); this.cam.snap();
    this.scene.tweens.timeScale = this.speed.tweens; this.scene.time.timeScale = this.speed.time;
  }
  /** De echte helden uit beeld (stand-ins nemen het over). */
  hideHeroes() { this.stage.heroes.forEach(h => h.spr?.setVisible(false)); }
  end() {
    if (this.done) return;
    this.done = true;
    this.scene.input.keyboard?.off('keydown', this.onKey);
    this.clear();
    this.cam.closeFilm();
  }
}

/**
 * Een los artwork van iemand, voor een kaart met twee losse helften. De grote cut-ins van Sonic, Knuckles, Amy en Cream zijn aan
 * een kant recht afgesneden; daar komt het portret uit Advance 3 voor in de plaats.
 */
export const artOf = (id: string): [string, string | undefined] => ({ sonic: ['filmart', 'face_sonic_smile'], knuckles: ['filmart', 'face_knux_laugh'], amy: ['filmart', 'face_amy_fist'], cream: ['filmart', 'face_cream_happy'],
  shadow: ['cutin_shadowbase', undefined] } as Record<string, [string, string | undefined]>)[id] ?? [`cutin_${id}`, undefined];

/** Wie er links staat op de art van het duo (het linker vlak krijgt zijn kleur). */
const DUO_LEFT: Record<string, string> = {
  sonic_tails: 'sonic', knuckles_sonic: 'sonic', amy_sonic: 'sonic', cream_sonic: 'sonic',
  amy_cream: 'cream', knuckles_tails: 'tails', amy_tails: 'tails', cream_tails: 'tails',
  amy_knuckles: 'knuckles', cream_knuckles: 'knuckles',
};

/** Kleine plaatjes die de films zelf tekenen (stof, strepen, zweetdruppel). */
function ensureTextures(scene: Phaser.Scene) {
  // Tails is duizelig: alleen de frames waarop hij zit (zijn KO begint met de val)
  if (!scene.anims.exists('film_dizzy')) scene.anims.create({ key: 'film_dizzy', frames: scene.anims.get('tails_ko').frames.slice(1).map(x => ({ key: x.textureKey, frame: x.textureFrame as string })), frameRate: 7, repeat: -1 });
  // Amy juicht met haar armen omhoog (het laatste frame van amy_hooray, met haar armen wijd, gebruiken we hier niet)
  const yay = scene.anims.get('amy_hooray').frames, shot = (i: number, duration: number) => ({ key: yay[i].textureKey, frame: yay[i].textureFrame as string, duration });
  if (!scene.anims.exists('film_amy_cheer')) scene.anims.create({ key: 'film_amy_cheer', frames: [shot(0, 70), shot(1, 90), shot(2, 200), shot(3, 260)], frameRate: 1000, repeat: 0 });
  if (!scene.anims.exists('film_amy_yay')) scene.anims.create({ key: 'film_amy_yay', frames: [shot(1, 120), shot(2, 170), shot(3, 170), shot(2, 120)], frameRate: 1000, repeat: -1 });
  if (scene.textures.exists('film_puff')) return;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff).fillRect(2, 0, 4, 8).fillRect(0, 2, 8, 4).fillRect(1, 1, 6, 6).generateTexture('film_puff', 8, 8);
  g.clear().fillStyle(0xffffff);
  for (let i = -1; i < 2; i++) g.fillPoints([{ x: i * 48 + 48, y: 0 }, { x: i * 48 + 72, y: 0 }, { x: i * 48 + 24, y: 48 }, { x: i * 48, y: 48 }], true);
  g.generateTexture('film_stripes', 48, 48);
  // zweetdruppel: donkere rand, lichtblauw, wit glimpje
  g.clear().fillStyle(0x10204a).fillRect(3, 0, 2, 2).fillRect(2, 2, 4, 2).fillRect(1, 4, 6, 4).fillRect(2, 8, 4, 1)
    .fillStyle(0x9ae0ff).fillRect(3, 2, 2, 2).fillRect(2, 4, 4, 4).fillStyle(0xffffff).fillRect(2, 5, 1, 2).generateTexture('film_drop', 8, 9);
  g.destroy();
}
