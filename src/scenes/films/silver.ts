// ---------------------------------------------------------------------------
// De films van Silver. Hij raakt nooit iemand aan: zijn krachten tillen alles op (een groenblauwe gloed), en iedereen houdt zijn eigen sprites.
// Wie hij is: hij komt uit een verwoeste toekomst, is bloedserieus, en kent de gewone leuke dingen van nu niet.
// Posities op het veld: helden rond (86,198) en (174,208), vijanden rond (296,114) en (380,122); y = de voeten.
// ---------------------------------------------------------------------------
import { KIT, text } from '../uiKit';
import { H, W, lerp, mid, onGrass, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const TEAL = 0x40f0d8, BLUE = 0x3a6aff, GOLD = 0xffe14a, WHITE = 0xffffff;
const SET = 62, CAST = 66;

/** Silver houdt dit vast: een gloed eromheen die meebeweegt. Geeft een functie om los te laten. */
function held(f: Film, s: Spr, where: 'field' | 'film', k = 1.16) {
  const g = f.add(f.scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setTintFill(TEAL), where);
  const stop = f.frame((_, t) => {
    if (!s.active) { stop(); if (g.active) f.drop(g); return; }
    g.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setPosition(s.x, s.y + (s.originY > 0.6 ? s.displayHeight * (k - 1) * 0.4 : 0)).setFlipX(s.flipX).setRotation(s.rotation)
      .setScale(s.scaleX * k, s.scaleY * k).setDepth(s.depth - 0.05).setVisible(s.visible).setAlpha(0.5 + Math.sin(t / 110) * 0.14);
  });
  return () => { stop(); if (g.active) f.drop(g); };
}
/** Een rots die in de lucht hangt en oplicht als er iemand tegenaan kaatst. */
class Bumper {
  readonly s: Spr;
  private k: number;
  private free: () => void;
  constructor(private f: Film, readonly at: Pt, private where: 'field' | 'film', from: Pt, scale: number, depth: number) {
    this.k = scale;
    this.s = f.spr('dbr_big', from.x, from.y, { field: where === 'field', ground: false, scale, depth });
    this.s.anims.pause();
    this.free = held(f, this.s, where, 1.2);
  }
  get r() { return this.s.displayWidth * 0.42; }
  hang(ms: number, delay = 0) {
    const { f, s, at } = this;
    f.bg(async () => { if (delay) await f.wait(delay); await f.tween(s, { x: at.x, y: at.y, rotation: rnd(-2, 2), duration: ms, ease: 'Back.easeOut' }); });
  }
  move(x: number, y: number, ms: number, ease = 'Sine.easeInOut') { this.at.x = x; this.at.y = y; return this.f.tween(this.s, { x, y, rotation: this.s.rotation + rnd(-1.5, 1.5), duration: ms, ease }); }
  bump(color: number) {
    const { f, s, where } = this;
    f.ring(s.x, s.y, color, this.r * 5, 300, where);
    s.setTintFill(WHITE).setScale(this.k * 1.4);
    f.bg(async () => { await f.wait(55); s.clearTint(); await f.tween(s, { scale: this.k, duration: 170, ease: 'Back.easeOut' }); });
  }
  break() {
    const { f, s, where } = this;
    this.free();
    f.fx('kfx_rubble', s.x, s.y, { field: where === 'field', scale: 0.9 });
    f.drop(s);
  }
}
const NOTES = ['note1', 'note2', 'note3', 'note4'] as const;

// ------------------------------------------------------------------------------------------ Sonic + Silver
/**
 * Psycho Pinball: Silver wil Sonic netjes optillen, maar Sonic kan niet stilstaan. Dus maakt Silver er, zonder te weten wat dat is, een
 * pinballmachine van: hij hangt rotsen in de lucht, en Sonic kaatst ertussen, steeds sneller, dwars door de vijanden heen.
 */
export const psychoPinball: FilmScript = {
  async play(f, strike) {
    // --- 1. "sta stil"
    await f.wipe('sonic', 'silver', () => { f.hideHeroes(); f.forest(0); });
    const silver = f.spr('silver_idle', 120, onGrass(), { scale: 3 }), sonic = f.spr('sonic_idle', 344, onGrass(), { scale: 3, dir: -1 });
    await f.say('silver', 'normal', 'Sonic, stand still. I will *lift* you.', { ms: 1700 });
    f.emote(sonic, '?', 500);
    await f.say('sonic', 'smug', 'Stand *still*? Me?', { ms: 1050, right: true });
    f.hush();
    f.act(silver, 'slv_push', 1);
    f.sfx('beamcharge', 0.5, 1.5);
    const loose = held(f, sonic, 'film');
    f.act(sonic, 'sonic_fall', -1);
    f.ring(344, 170, TEAL, 170, 460, 'film');
    f.emote(sonic, '!', 400);
    await f.tween(sonic, { y: 150, duration: 520, ease: 'Back.easeOut' });
    f.bg(async () => { for (let i = 0; i < 6; i++) await f.tween(sonic, { rotation: i % 2 ? -0.35 : 0.35, y: 150 + (i % 2) * 8, duration: 260, ease: 'Sine.easeInOut' }); });
    await f.say('sonic', 'happy', 'Whoa! I feel like a *pinball*!', { ms: 1350, right: true });
    f.emote(silver, '?', 700);
    await f.say('silver', 'sad', 'What is a... *pinball*?', { ms: 1400 });
    await f.say('sonic', 'smug', 'Hang up some *rocks*. I will show you!', { ms: 1500, right: true });
    loose();
    let score!: { add: (n: number, at: Pt) => void };
    await f.titleCard('sonic', 'silver', 'PSYCHO PINBALL!', f.parts, () => { score = table(f); });

    // --- 2. de pinballmachine, hoog boven de wolken
    const tray = f.spr('slv_gatherloop', 56, 222, { scale: 3, depth: CAST + 2 });
    held(f, tray, 'film', 1.1);
    const spots: Pt[] = [{ x: 132, y: 66 }, { x: 236, y: 48 }, { x: 350, y: 64 }, { x: 428, y: 126 }, { x: 372, y: 196 }, { x: 258, y: 150 }, { x: 176, y: 122 }, { x: 288, y: 226 }];
    f.sfx('rocketup', 0.6, 1.2);
    const bumps = spots.map((p, i) => new Bumper(f, p, 'film', { x: p.x + rnd(-40, 40), y: H + 60 }, 1.5, CAST));
    bumps.forEach((b, i) => b.hang(360, i * 45));
    await f.wait(620);
    const ball = f.spr('sonic_ball', 122, 182, { scale: 3, ground: false, depth: CAST + 3 }), grip = held(f, ball, 'film', 1.25);
    f.sfx('spindash', 0.9);
    await f.say('silver', 'normal', 'Like *this*?', { ms: 620 });
    // hij trekt hem naar achteren, als de veer van een pinballmachine
    await f.tween(ball, { x: 94, y: 200, duration: 260, ease: 'Quad.easeOut' });
    f.act(tray, 'slv_push', 1);
    grip();
    f.hush();
    f.sfx('spinrelease', 0.9); f.flash(90, TEAL, 0.5);
    const tail = f.trail(ball, BLUE, 14, 0.6, 260), order = [5, 1, 6, 0, 2, 4, 7, 3, 5, 0, 6, 1, 3, 4, 2, 5, 7, 6, 1, 2];
    for (const [i, n] of order.entries()) {
      const b = bumps[n], a = Math.atan2(ball.y - b.s.y, ball.x - b.s.x), d = b.r + 18, ms = Math.max(52, 190 - i * 11);
      await f.tween(ball, { x: b.s.x + Math.cos(a) * d, y: b.s.y + Math.sin(a) * d, duration: ms });
      b.bump(i % 3 === 0 ? GOLD : i % 3 === 1 ? TEAL : BLUE);
      f.fx('fx_burst', (ball.x + b.s.x) / 2, (ball.y + b.s.y) / 2, { scale: 1 + i * 0.05 });
      f.sfx(NOTES[i % 4], 0.5, 1 + Math.floor(i / 4) * 0.14); f.sfx('spring', 0.16, 1.2 + i * 0.03);
      score.add((i + 1) * 500, { x: b.s.x, y: b.s.y - 26 });
      f.shake(70, 0.003 + i * 0.0004);
    }
    // JACKPOT: alles licht op, en hij vliegt recht op je af
    f.act(tray, 'silver_victory', 1);
    f.spray(W / 2, 120, 'star', 18, 190, 'film');
    bumps.forEach((b, i) => f.bg(async () => { await f.wait(i * 34); b.bump(GOLD); }));
    const jack = f.add(text(f.scene, W / 2, 130, 'JACKPOT!', KIT.textGold, 24, '#000000', 8).setOrigin(0.5).setScale(0).setDepth(90), 'over');
    f.sfx('relicget', 0.8);
    f.bg(() => f.tween(jack, { scale: 1.6, rotation: -0.08, duration: 240, ease: 'Back.easeOut' }));
    await f.tween(ball, { x: W / 2, y: 60, duration: 170, ease: 'Quad.easeOut' });
    await f.wait(420);
    tail();
    f.sfx('spindash', 1, 1.2);
    await f.tween(ball, { x: W / 2, y: H / 2, scale: 24, duration: 300, ease: 'Cubic.easeIn' });

    // --- 3. en nu met vijanden ertussen
    f.cut(); f.flash(200);
    f.wide(); f.cam.snap();
    const st = f.foes.map((_, i) => f.foe(i)), home = st.map(x => ({ x: x.x, y: x.y })), c = { x: st.reduce((n, x) => n + mid(x).x, 0) / st.length, y: st.reduce((n, x) => n + mid(x).y, 0) / st.length };
    const me = f.cast('silver', 'slv_gatherloop', { depth: 11 }), glow = held(f, me, 'field', 1.12);
    for (const x of st) f.emote(x, '!', 400);
    f.look({ x: c.x - 20, y: c.y + 20 }, 1.3, 700);
    const rx = st.length > 1 ? 112 : 88, around = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; return { x: Math.max(150, Math.min(W - 22, c.x + Math.cos(a) * rx)), y: Math.max(24, Math.min(196, c.y + 8 + Math.sin(a) * 70)) }; });
    const rocks = around.map(p => new Bumper(f, p, 'field', { x: p.x, y: 250 }, 1, 9));
    f.sfx('rocketup', 0.7); f.shake(400, 0.005);
    rocks.forEach((b, i) => { f.puff(b.s.x, 214, 3, { where: 'field' }); b.hang(380, i * 36); });
    await f.wait(660);
    const hero = f.hero('sonic').home, go = f.spr('sonic_ball', hero.x, hero.y - 18, { field: true, ground: false, depth: 15 });
    f.trail(go, BLUE, 12, 0.6, 220);
    f.sfx('spinrelease', 0.9);
    // rots, vijand, rots, vijand ... en elke keer sneller
    const path = [4, 0, 6, 2, 8, 3, 7, 1, 5, 0, 4, 8, 2, 6, 3, 1, 7, 5];
    for (const [i, n] of path.entries()) {
      const b = rocks[n], x = st[i % st.length], ms = Math.max(34, 130 - i * 8), a = Math.atan2(go.y - b.s.y, go.x - b.s.x), d = b.r + 12;
      await f.tween(go, { x: b.s.x + Math.cos(a) * d, y: b.s.y + Math.sin(a) * d, duration: ms });
      b.bump(i % 2 ? TEAL : GOLD);
      f.sfx(NOTES[i % 4], 0.4, 1 + Math.floor(i / 4) * 0.14);
      const m = mid(x);
      await f.tween(go, { x: m.x, y: m.y, duration: ms });
      f.tap(x, { big: i % 4 === 3 });
      x.setX(home[i % st.length].x + (i % 2 ? 5 : -5));
    }
    st.forEach((x, i) => x.setX(home[i].x));
    // --- 4. terug in Silver's hand: nog een keer, maar dan met alles wat hij heeft
    const hand = { x: me.x + 30, y: me.y - 34 };
    await f.tween(go, { x: hand.x, y: hand.y, duration: 150, ease: 'Quad.easeOut' });
    f.act(me, 'slv_focus', 1);
    const tight = held(f, go, 'field', 1.4), m0 = mid(st[0]);
    f.look({ x: (hand.x + m0.x) / 2, y: 130 }, 1.45, 500);
    f.sfx('spindash', 1); f.sfx('beamcharge', 0.6, 1.1);
    // de rotsen vormen een baan, recht naar het doelwit
    rocks.forEach((b, i) => { const t = (Math.floor(i / 2) + 0.7) / 5, side = i % 2 ? 1 : -1; f.bg(() => b.move(lerp(hand.x, m0.x, t), lerp(hand.y, m0.y, t) + side * 34, 420)); });
    const shiver = f.frame(() => { go.x = hand.x + rnd(-2, 2); go.y = hand.y + rnd(-2, 2); });
    await f.say('silver', 'angry', 'Now, Sonic! *GO!*', { ms: 900 });
    f.hush(); shiver();
    await f.tween(go, { x: hand.x - 34, y: hand.y + 10, duration: 200, ease: 'Quad.easeOut' });
    f.act(me, 'slv_push', 1); tight();
    f.sfx('spinrelease', 1, 0.8); f.flash(90, TEAL, 0.6); f.ring(hand.x, hand.y, TEAL, 120, 300);
    rocks.forEach((b, i) => f.bg(async () => { await f.wait(20 + Math.floor(i / 2) * 26); b.bump(i % 2 ? GOLD : TEAL); }));
    await f.tween(go, { x: m0.x, y: m0.y, duration: 150, ease: 'Quad.easeIn' });
    f.hitsDone();
    await f.impact([go, ...st], m0, [BLUE, TEAL]);
    f.foesBack(...st);
    rocks.forEach(b => b.break());
    glow();
    f.boom(m0, [BLUE, TEAL], { size: 1.25 });
    f.look({ x: c.x - 40, y: 120 }, 1.15, 300);
    strike();
    f.act(me, 'slv_pose', 1);
    pinball = go; host = me;
    f.bg(() => f.arc(go, m0.x - 24, m0.y - 60, 320, 16, 'Quad.easeOut'));
  },
  async second(f, strike) {
    // hij kaatst door naar de tweede
    const b = mid(f.foes[1]), go = pinball!;
    f.sfx('spring', 0.6);
    await f.dash(go, b.x, b.y, 130, BLUE, 'Quad.easeIn');
    f.boom(b, [TEAL, BLUE], { size: 0.9 });
    strike();
    f.bg(() => f.arc(go, b.x - 40, b.y - 60, 320, 12, 'Quad.easeOut'));
  },
  async outro(f) {
    const go = pinball!, me = host!, h = f.hero('sonic').home;
    f.look({ x: (h.x + me.x) / 2, y: 160 }, 1.6, 700);
    await f.arc(go, h.x, h.y - 18, 560, 70, 'Sine.easeInOut');
    go.setOrigin(0.5, 1).setY(h.y).setRotation(0);
    f.act(go, 'sonic_victory', 1);
    f.puff(h.x, h.y, 6, { where: 'field' });
    f.act(me, 'silver_idle', h.x > me.x ? 1 : -1);
    await f.say('sonic', 'happy', 'New *high score*!', { ms: 1150 });
    f.emote(me, '...', 500);
    await f.say('silver', 'happy', 'The past is *strange*. Again?', { ms: 1600, right: true });
  },
};
let pinball: Spr | undefined, host: Spr | undefined;

/** De lucht van Sonic Advance 3 als speelveld, met de score bovenin. */
function table(f: Film) {
  const sky = f.img('hubsky_toy', undefined, W / 2, 0, 2, 'film', SET).setOrigin(0.5, 0);
  f.bg(() => f.tween(sky, { y: -150, duration: 9000, ease: 'Linear' }));
  const t = f.add(text(f.scene, W / 2, 20, '000000', KIT.textGold, 16, '#000000', 6).setOrigin(0.5).setDepth(88), 'over');
  let n = 0;
  return { add: (v: number, at: Pt) => {
    n += v;
    t.setText(String(n).padStart(6, '0')).setScale(1.4);
    f.bg(() => f.tween(t, { scale: 1, duration: 110 }));
    const p = f.add(text(f.scene, at.x, at.y, `+${v}`, KIT.text, 8, '#000000', 4).setOrigin(0.5).setDepth(CAST + 9), 'film');
    f.bg(async () => { await f.tween(p, { y: at.y - 22, alpha: 0, duration: 480, ease: 'Quad.easeIn' }); f.drop(p); });
  } };
}

// ------------------------------------------------------------------------------------------ Silver + de rest
// (Duncan, 19 dec 2026: de echte films, in de stijl van de andere; Silver blijft zoals in Psycho Pinball: bloedserieus, en de gewone dingen
// van nu kent hij niet. Alleen kreten, geen gesproken zinnen.)
const ORANGE = 0xffa030, RED = 0xff3a2a, PINK = 0xff6fb5, STEEL = 0xa8b4d0, FIRE = 0xff7a20;
const PETALS = [0xff8fc8, 0xffffff, 0xffc04a, 0xff6a6a, 0xc8a0ff];

/** Wie er aan het eind van `play` op het veld staat (de stand-ins), voor de outro: dan staat niemand er dubbel. */
let crew: Record<string, Spr> = {};
/** Silver in close-up: strepen in zijn kleuren en de art van zijn ultimate. */
function silverClose(f: Film) {
  f.stripes('silver');
  f.img('cutin_silver', undefined, 236, 276, 2, 'film', CAST).setOrigin(0.5, 1);
  f.punch(1.12);
}
/** Iemand anders in close-up: strepen in zijn kleur en een gezicht uit Advance 3. */
function faceClose(f: Film, who: string, frame: string) {
  f.stripes(who);
  f.img('filmart', frame, W / 2, 132, 4, 'film', CAST);
  f.punch(1.15);
}
/** Een groot woord dat midden in beeld klapt en weer wegzakt (STRIKE ONE!, HOME RUN!). */
function callout(f: Film, word: string, color = KIT.textGold, y = 92) {
  const t = f.add(text(f.scene, W / 2, y, word, color, 24, '#000000', 8).setOrigin(0.5).setScale(0).setDepth(88), 'over');
  f.bg(async () => {
    await f.tween(t, { scale: 1.4, rotation: -0.06, duration: 200, ease: 'Back.easeOut' });
    await f.wait(650);
    await f.tween(t, { alpha: 0, y: y - 14, duration: 200 });
    f.drop(t);
  });
}
/** Een bloemetje zoals bij Cream (vijf blaadjes en een gouden hart), in code getekend. */
function flower(f: Film, x: number, y: number, color: number, where: 'field' | 'film', depth: number) {
  const c = f.add(f.scene.add.container(x, y).setDepth(depth), where);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.add(f.scene.add.circle(Math.cos(a) * 5, Math.sin(a) * 5, 4, color).setStrokeStyle(1, 0x5a2a3a, 0.6)); }
  c.add(f.scene.add.circle(0, 0, 3, GOLD));
  return c;
}
/** Een rots (of een stuk schroot) die Silver vasthoudt: een sprite op één frame, met zijn gloed. */
function bit(f: Film, anim: string, x: number, y: number, k: number, where: 'field' | 'film', depth: number) {
  const s = f.spr(anim, x, y, { field: where === 'field', ground: false, scale: k, depth, hold: anim !== 'tfx_mouse' });
  held(f, s, where, 1.25);
  return s;
}

// ------------------------------------------------------------------------------------------ Tails + Silver
/**
 * Scrap Cannon: Tails bouwt een kanon en vraagt Silver om "wat schroot". Silver komt uit een toekomst die één grote schroothoop is, dus hij
 * tilt meteen alles op. Tails bouwt er in de lucht een kanon van, zoekt de zwakke plek (DEF -2) en schiet al het schroot erop af.
 */
const JUNK = ['dbr_big', 'dbr_rock', 'tfx_mouse', 'dbr_rock', 'dbr_chip', 'dbr_rock'];
/** Een loop van licht tussen twee rijen schroot, met een ring vooraan: zo zie je dat het een kanon is. */
function barrel(f: Film, from: Pt, to: Pt, h: number, where: 'field' | 'film', depth: number) {
  const len = Math.hypot(to.x - from.x, to.y - from.y), ang = Math.atan2(to.y - from.y, to.x - from.x);
  const tube = f.add(f.scene.add.rectangle((from.x + to.x) / 2, (from.y + to.y) / 2, len, h, TEAL, 0.22).setRotation(ang).setDepth(depth).setStrokeStyle(1, TEAL, 0.5), where);
  const ring = f.add(f.scene.add.ellipse(to.x, to.y, h * 0.42, h * 1.25).setStrokeStyle(3, TEAL, 0.95).setFillStyle(WHITE, 0.25).setRotation(ang).setDepth(depth + 2), where);
  tube.setScale(0, 1); ring.setScale(0);
  f.bg(() => f.tween(tube, { scaleX: 1, duration: 360, ease: 'Cubic.easeOut' }));
  f.bg(async () => { await f.wait(300); await f.tween(ring, { scale: 1, duration: 220, ease: 'Back.easeOut' }); });
  const pulse = f.frame((_, t) => { tube.setFillStyle(TEAL, 0.18 + Math.sin(t / 120) * 0.06); });
  return { ang, gone: () => { pulse(); f.drop(tube, ring); } };
}
export const scrapCannon: FilmScript = {
  async play(f, strike) {
    // --- 1. "wat schroot"
    await f.wipe('tails', 'silver', () => { f.hideHeroes(); f.story('tails_hi', { ms: 2100 }); });
    await f.say('tails', null, "Silver! I'm building a *cannon*. Can you get me some *scrap*?", { voice: 'tailshehe', ms: 2100 });
    f.cut(); silverClose(f);
    await f.say('silver', null, 'Scrap? I know scrap. My whole *future* is scrap.', { ms: 2000 });
    await f.titleCard('tails', 'silver', 'SCRAP CANNON!', f.parts, () => { f.forest(0); });

    // --- 2. "een beetje" schroot, volgens Silver: alles
    const me = f.spr('slv_gather', 104, onGrass(), { scale: 3, once: true }), tl = f.spr('tails_idle', 372, onGrass(), { scale: 3, dir: -1 });
    held(f, me, 'film', 1.1);
    f.bg(async () => { await f.acted(me, 700); f.act(me, 'slv_gatherloop', 1); });
    f.sfx('rocketup', 0.7); f.shake(700, 0.006);
    const C = { x: 250, y: 104 };
    const junk = Array.from({ length: 22 }, (_, i) => {
      const k = JUNK[i % JUNK.length], x0 = rnd(40, 440), y0 = H + rnd(30, 100);
      const s = bit(f, k, x0, y0, k === 'dbr_big' ? 1.7 : k === 'dbr_chip' ? 2.6 : 2, 'film', CAST - 1);
      if (k.startsWith('dbr') && i % 3 === 1) s.setTint(STEEL);
      return { s, x0, y0, a: (i / 22) * Math.PI * 6, h: rnd(0, 1), r: rnd(0.55, 1), up: 0 };
    });
    junk.forEach((b, i) => f.bg(async () => { await f.wait(i * 32); await f.tween(b, { up: 1, duration: 560, ease: 'Back.easeOut' }); }));
    const swirl = f.frame(dt => junk.forEach(b => {
      b.a += dt * 0.0024;
      const sx = C.x + Math.cos(b.a) * 170 * b.r, sy = 20 + b.h * 96 + Math.sin(b.a) * 12;
      b.s.setPosition(lerp(b.x0, sx, b.up), lerp(b.y0, sy, b.up)).setDepth(CAST + (Math.sin(b.a) > 0 ? 1 : -1)).setRotation(b.s.rotation + dt * 0.002);
    }));
    await f.wait(900);
    f.emote(tl, '!', 500);
    await f.wait(260);
    f.emote(tl, 'sweat', 700);
    await f.say('tails', 'sad', 'I said *SOME!* Not the whole *junkyard!*', { ms: 1600, right: true });
    await f.say('silver', 'normal', 'This *is* some.', { ms: 1050 });
    await f.say('tails', 'happy', 'Okay... then hold it *still!*', { voice: 'tailshehe', ms: 1200, right: true });
    f.hush();
    // Tails vliegt erlangs en bouwt er een kanon van: alles klikt op zijn plek, van achter naar voren
    swirl();
    f.act(tl, 'tails_fly', -1); f.sfx('creamfly', 0.7);
    await f.tween(tl, { x: 150, y: 70, duration: 380, ease: 'Sine.easeOut' });
    f.act(tl, 'tails_fly', 1);
    const at = (i: number): Pt => { const t = (i >> 1) / 10, side = i % 2 ? 1 : -1; return { x: lerp(160, 372, t), y: lerp(128, 100, t) + side * lerp(24, 17, t) }; };
    const bore = barrel(f, { x: 150, y: 129 }, { x: 384, y: 99 }, 40, 'film', CAST - 1.5);
    f.bg(() => f.tween(tl, { x: 392, y: 50, duration: 22 * 40, ease: 'Sine.easeInOut' }));
    for (const [i, b] of junk.entries()) {
      const p = at(i);
      f.bg(() => f.tween(b.s, { x: p.x, y: p.y, rotation: 0, duration: 200, ease: 'Back.easeOut' }));
      if (i % 2) { f.fx('fx_burst', p.x, p.y - 8, { scale: 0.7 }); f.sfx('punch', 0.32, 1.5 + (i % 4) * 0.12); }
      await f.wait(40);
    }
    await f.wait(200);
    f.fx('svx_ring', 388, 99, { scale: 1.2 });
    // hij landt bovenop zijn kanon, met zijn blaster vooruit
    f.act(tl, 'tails_fly', -1);
    await f.tween(tl, { x: 214, y: 92, duration: 460, ease: 'Sine.easeInOut' });
    f.act(tl, 'tails_gunhold', 1); f.puff(214, 92, 3);
    f.sfx('confirm2', 0.8); f.flash(100, TEAL, 0.35);
    const hum = f.frame((_, t) => junk.forEach((b, i) => b.s.setY(at(i).y + Math.sin(t / 140 + i) * 1.2)));
    await f.say('tails', 'happy', 'Ta-da! The *Scrap Cannon!*', { voice: 'tailshehe', ms: 1250, right: true });
    await f.say('silver', 'sad', 'It... *works*?', { ms: 950 });
    f.hush(); hum(); bore.gone();

    // --- 3. op het veld: de zwakke plek, en vuur!
    await f.wipe('silver', 'tails', () => { f.wide(); f.cam.snap(); });
    const st = f.foes.map((_, i) => f.foe(i)), foe = st[0], p = mid(foe), home = { x: foe.x, y: foe.y };
    const sh = f.hero('silver').home, th = f.hero('tails').home;
    const me2 = f.cast('silver', 'slv_gatherloop', { depth: 11 }), let2 = held(f, me2, 'field', 1.12);
    const B = { x: Math.max(sh.x, th.x) + 36, y: Math.min(sh.y, th.y) - 84 }, ang = Math.atan2(p.y - B.y, p.x - B.x), dx = Math.cos(ang), dy = Math.sin(ang);
    const along = (t: number, off: number): Pt => ({ x: B.x + dx * t - dy * off, y: B.y + dy * t + dx * off });
    const gun = Array.from({ length: 16 }, (_, j) => {
      const k = JUNK[j % JUNK.length], q = along(((j >> 1) / 7) * 112, (j % 2 ? 1 : -1) * lerp(15, 11, (j >> 1) / 7));
      const s = bit(f, k, q.x, B.y + 120, k === 'dbr_big' ? 1 : k === 'dbr_chip' ? 1.6 : 1.2, 'field', 13);
      if (k.startsWith('dbr') && j % 3 === 1) s.setTint(STEEL);
      f.bg(async () => { await f.wait(j * 26); await f.tween(s, { x: q.x, y: q.y, rotation: ang, duration: 260, ease: 'Back.easeOut' }); });
      return s;
    });
    const bore2 = barrel(f, along(-6, 0), along(124, 0), 26, 'field', 12.5);
    // Tails vliegt achter het kanon en richt
    const tl2 = f.spr('tails_fly', th.x, th.y, { field: true, depth: 14 });
    f.sfx('rocketup', 0.5, 1.3);
    f.look({ x: (B.x + p.x) / 2, y: (B.y + p.y) / 2 + 10 }, 1.3, 500);
    const back = along(-26, 0);
    await f.tween(tl2, { x: back.x, y: back.y + 18, duration: 520, ease: 'Sine.easeInOut' });
    f.act(tl2, 'tails_airgun', 1, { hold: true, at: 3 });
    // de zwakke plek (DEF -2): zoeken, en vast
    const scope = f.add(f.scene.add.graphics().setDepth(27), 'field');
    let lock = 0;
    f.frame((_, ms) => {
      const r = lerp(46, 18, lock), x = p.x + Math.sin(ms / 210) * 24 * (1 - lock), y = p.y + Math.cos(ms / 160) * 12 * (1 - lock), c = lock > 0.95 ? RED : 0x50f8f8;
      scope.clear().lineStyle(2, c).strokeCircle(x, y, r).lineStyle(1, c);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + ms / 600; scope.lineBetween(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8)); }
    });
    const beep = f.every(130, () => f.sfx('cursormove', 0.4, 1.4));
    await f.say('tails', 'normal', 'Scanning for a *weak spot*...', { ms: 820, right: true });
    await f.run(260, v => { lock = v; });
    beep(); f.sfx('confirm2', 0.8); f.flash(90, RED, 0.3);
    await f.say('tails', 'happy', 'Found it! *FIRE!*', { voice: 'tailshehe', ms: 700, right: true });
    f.hush();
    // al het schroot, van voren naar achteren, steeds sneller
    const muzzle = along(126, 0);
    for (let j = gun.length - 1; j >= 0; j--) {
      const s = gun[j], n = gun.length - 1 - j, ms = Math.max(46, 130 - n * 7);
      f.act(tl2, 'tails_airfire', 1, { once: true, rate: 2 });
      f.bg(async () => {
        await f.tween(s, { x: muzzle.x, y: muzzle.y, duration: 50 });
        const tr = f.trail(s, TEAL, 14, 0.5, 160);
        await f.tween(s, { x: p.x + rnd(-6, 6), y: p.y + rnd(-6, 6), rotation: s.rotation + 6, duration: ms, ease: 'Quad.easeIn' });
        tr();
        f.tap(foe, { big: n % 5 === 4 });
        foe.setX(home.x + (n % 2 ? 4 : -4));
        f.drop(s);
      });
      f.sfx('spinrelease', 0.35, 1.3 + n * 0.02); f.fx('fx_burst', muzzle.x, muzzle.y, { field: true, scale: 0.6 });
      f.bg(() => f.tween(tl2, { x: back.x - dx * 4, duration: 40, yoyo: true }));
      await f.wait(ms * 0.7);
    }
    await f.wait(260);
    foe.setX(home.x);
    bore2.gone();
    // en als laatste: het grootste brok, met alles wat Silver nog heeft
    f.act(me2, 'slv_focus', 1);
    const shell = bit(f, 'dbr_big', muzzle.x, muzzle.y, 0.2, 'field', 15);
    f.sfx('beamcharge', 0.7, 1.1); f.ring(muzzle.x, muzzle.y, TEAL, 140, 420);
    await f.tween(shell, { scale: 2.2, duration: 420, ease: 'Back.easeOut' });
    f.act(tl2, 'tails_airfire', 1, { once: true });
    f.sfx('spinrelease', 1, 0.8); f.flash(90, TEAL, 0.5); f.shake(140, 0.008);
    const tail = f.trail(shell, ORANGE, 14, 0.6, 220);
    await f.tween(shell, { x: p.x, y: p.y, rotation: 8, duration: 150, ease: 'Quad.easeIn' });
    tail();
    f.hitsDone();
    await f.impact([shell, ...st], p, [ORANGE, TEAL], 240);
    f.foesBack(...st); f.drop(shell, scope);
    f.boom(p, [ORANGE, TEAL], { size: 1.25 });
    f.fx('kfx_rubble', p.x, p.y, { field: true, scale: 2 });
    strike();
    let2(); f.act(me2, 'slv_pose', 1);
    crew = { silver: me2, tails: tl2 };
    f.wide(500);
    f.act(tl2, 'tails_fly', -1);
    await f.tween(tl2, { x: th.x, y: th.y, duration: 620, ease: 'Sine.easeInOut' });
    f.act(tl2, 'tails_idle', 1);
  },
  async outro(f) {
    const tl = crew.tails, me = crew.silver, sh = f.hero('silver').home, th = f.hero('tails').home, d = (th.x > sh.x ? 1 : -1) as 1 | -1;
    f.look({ x: (sh.x + th.x) / 2, y: 160 }, 1.7, 500);
    f.act(me, 'silver_idle', d);
    f.act(tl, 'teamtails_cheer', -d as 1 | -1, { loop: true }); f.bg(() => f.hop(tl, 12)); f.voice('tailshehe');
    await f.say('silver', 'happy', 'In my time, nothing *works*. ...Thank you, Tails.', { ms: 2100, right: sh.x > th.x });
    f.hush();
    // een muisrobotje uit het schroot hing nog in de lucht, en valt op zijn hoofd
    const bot = f.spr('tfx_mouse', th.x + 4, th.y - 170, { field: true, ground: false, scale: 1.6, depth: 13 });
    await f.tween(bot, { y: th.y - 62, rotation: 4, duration: 280, ease: 'Quad.easeIn' });
    f.sfx('punch', 0.7, 1.4); f.spray(th.x, th.y - 58, 'star', 6, 30); f.voice('ko_tails');
    f.act(tl, 'film_dizzy', -d as 1 | -1);
    f.bg(async () => { await f.arc(bot, th.x + d * 50, th.y - 6, 420, 40); f.puff(bot.x, th.y, 3, { where: 'field' }); });
    f.emote(me, '...', 600);
    await f.wait(420);
    await f.say('silver', 'normal', '...Some things never *change*.', { ms: 1450, right: sh.x > th.x });
  },
};

// ------------------------------------------------------------------------------------------ Knuckles + Silver
/**
 * Meteor Punch: Knuckles wil iets om te slaan, "hoe groter hoe beter". Silver neemt dat letterlijk en tilt een berg uit de grond. Knuckles slaat
 * hem toch kapot, Silver vangt alle brokken op, en die regenen als meteoren op de vijand, met Knuckles zelf als laatste en grootste.
 */
export const meteorPunch: FilmScript = {
  async play(f, strike) {
    await f.wipe('knuckles', 'silver', () => { f.hideHeroes(); f.story('knux_grr', { ms: 2000 }); });
    await f.say('knuckles', null, 'Silver! Give me something to *PUNCH!*', { voice: 'knucklesha', ms: 1700 });
    f.cut(); silverClose(f);
    await f.say('silver', null, 'Something... *big*?', { ms: 1250 });
    f.cut(); faceClose(f, 'knuckles', 'face_knux_laugh');
    await f.say('knuckles', null, 'The *BIGGER*, the better!', { voice: 'knucklesha', ms: 1400 });
    await f.titleCard('knuckles', 'silver', 'METEOR PUNCH!', f.parts, () => { f.forest(0); });

    // --- 2. groter dan hij bedoelde
    const me = f.spr('slv_gather', 92, onGrass(), { scale: 3, once: true }), kx = f.spr('knuckles_idle', 380, onGrass(), { scale: 3, dir: -1 });
    held(f, me, 'film', 1.1);
    f.bg(async () => { await f.acted(me, 700); f.act(me, 'slv_gatherloop', 1); });
    const quake = f.every(110, () => { f.shake(100, 0.006); f.fx('kfx_dirt', rnd(150, 330), 216, { scale: 2.4, depth: CAST + 3 }); f.sfx('punch', 0.22, 0.6); });
    await f.wait(520);
    const rock = f.spr('dbr_meteor', 240, H + 170, { ground: false, scale: 1.2, depth: CAST - 2, hold: true });
    const free = held(f, rock, 'film', 1.05);
    f.sfx('rocketup', 0.9, 0.7);
    const crumbs = f.every(140, () => f.fx('kfx_rubble', rock.x + rnd(-70, 70), rock.y + rock.displayHeight * 0.36, { scale: 1.6, depth: CAST - 1 }));
    await f.tween(rock, { y: 92, scale: 2, duration: 1400, ease: 'Cubic.easeOut' });
    quake(); crumbs();
    const bob = f.frame((_, t) => rock.setY(92 + Math.sin(t / 380) * 5));
    f.emote(kx, '!', 520);
    await f.wait(420);
    f.emote(kx, 'sweat', 700);
    await f.say('knuckles', 'sad', '...Okay. Maybe not *THAT* big.', { ms: 1500, right: true });
    await f.say('silver', 'normal', 'You said the *bigger*, the better.', { ms: 1500 });
    await f.say('knuckles', 'angry', 'Then I will just punch *HARDER!*', { voice: 'knucklesha', ms: 1250, right: true });
    f.hush();
    // --- 3. de stoot: een vuistslag van onderen, en de berg spat uit elkaar
    f.act(kx, 'knx_windup', -1); f.sfx('spindash', 0.8);
    const charge = f.every(70, () => f.ring(kx.x - 20, kx.y - 60, RED, 70, 220, 'film'));
    await f.wait(520);
    charge();
    f.act(kx, 'knx_jump', -1);
    await f.arc(kx, 318, 200, 300, 60, 'Quad.easeOut');
    f.act(kx, 'knx_firefist', -1, { once: true, rate: 1.4 }); f.voice('knucklesha');
    await f.tween(kx, { x: 300, y: 168, duration: 140, ease: 'Quad.easeOut' });
    bob();
    await f.impact([kx, rock], { x: 300, y: 150 }, [RED, TEAL], 220);
    free();
    const c = { x: rock.x, y: rock.y };
    f.drop(rock);
    f.sfx('bigexplosion', 0.8); f.shake(420, 0.014);
    f.fx('kfx_rubble', c.x, c.y, { scale: 3.4 }); f.fx('kfx_boom', c.x, c.y, { scale: 3 });
    const shards = Array.from({ length: 30 }, (_, i) => {
      const k = i % 5 === 0 ? 'dbr_big' : i % 3 ? 'dbr_rock' : 'dbr_chip', a = rnd(0, Math.PI * 2), d = rnd(70, 220);
      const s = f.spr(k, c.x + rnd(-40, 40), c.y + rnd(-40, 40), { ground: false, scale: k === 'dbr_big' ? 1.6 : 2.2, hold: true, depth: CAST + 1 });
      return { s, to: { x: c.x + Math.cos(a) * d * 1.25, y: Math.min(190, c.y + Math.sin(a) * d * 0.6) } };
    });
    f.act(kx, 'knx_fall', -1);
    f.bg(async () => { await f.tween(kx, { x: 384, y: onGrass(), duration: 520, ease: 'Quad.easeIn' }); f.act(kx, 'knx_land', -1, { once: true }); f.puff(384, onGrass() - 4, 6); f.sfx('punch', 0.4); });
    await f.all(...shards.map(x => f.tween(x.s, { x: x.to.x, y: x.to.y, rotation: rnd(-4, 4), duration: 360, ease: 'Cubic.easeOut' })));
    // ...en Silver vangt ze allemaal op
    f.act(me, 'slv_focus', 1);
    shards.forEach(x => held(f, x.s, 'film', 1.25));
    f.ring(me.x, me.y - 60, TEAL, 260, 420, 'film'); f.sfx('freeze', 0.5, 1.3); f.flash(90, TEAL, 0.3);
    const hover = f.frame((_, t) => shards.forEach((x, i) => x.s.setY(x.to.y + Math.sin(t / 260 + i) * 3)));
    await f.say('silver', 'smug', 'Got them. *All* of them.', { ms: 1250 });
    f.act(kx, 'knuckles_idle', -1);
    await f.say('knuckles', 'angry', '...*Show-off.*', { ms: 900, right: true });
    f.hush(); hover();

    // --- 4. meteorenregen op het veld, met Knuckles als laatste
    await f.wipe('knuckles', 'silver', () => { f.wide(); f.cam.snap(); });
    const st = f.foes.map((_, i) => f.foe(i)), foe = st[0], p = mid(foe);
    const me2 = f.cast('silver', 'slv_airthrow', { depth: 11 }), let2 = held(f, me2, 'field', 1.12);
    const k2 = f.cast('knuckles', 'knx_jump', { depth: 12 });
    f.sfx('rocketup', 0.6);
    f.bg(() => f.tween(k2, { y: -90, duration: 360, ease: 'Quad.easeOut' }));
    f.look({ x: p.x - 40, y: p.y - 10 }, 1.3, 500);
    for (const x of st) f.emote(x, '!', 300);
    for (let i = 0; i < 12; i++) {
      const target = st[i % st.length], m = mid(target), big = i % 4 === 3;
      const r = bit(f, big ? 'dbr_big' : 'dbr_rock', m.x - 150 + rnd(-30, 30), -30, big ? 1.3 : 1.6, 'field', 14);
      const fire = f.trail(r, FIRE, 20, 0.6, 200);
      f.bg(async () => {
        await f.tween(r, { x: m.x + rnd(-12, 12), y: m.y + rnd(-10, 10), rotation: 6, duration: 230, ease: 'Quad.easeIn' });
        fire(); f.drop(r);
        f.tap(target, { burst: 'kfx_boom', big });
        f.fx('kfx_rubble', m.x, m.y, { field: true, scale: 1.2 });
      });
      f.act(me2, i % 2 ? 'slv_push' : 'slv_airthrow', 1, { once: true });
      f.sfx('explosion', 0.3, 1 + i * 0.03);
      await f.wait(Math.max(70, 150 - i * 8));
    }
    await f.wait(260);
    // en de grootste meteoor van allemaal
    f.look({ x: p.x - 30, y: p.y - 30 }, 1.5, 300);
    const k3 = f.spr('knx_fireglide', p.x - 180, -60, { field: true, ground: false, rot: 0.7, depth: 15 }), let3 = held(f, k3, 'field', 1.12);
    f.trail(k3, FIRE, 18);
    const blaze = f.every(45, () => f.fx('kfx_boom', k3.x + rnd(-12, 12), k3.y + rnd(-12, 12), { field: true, scale: rnd(0.8, 1.3), rate: 1.6, depth: 14.9 }));
    f.voice('knucklesha'); f.sfx('dash', 0.8);
    await f.wait(140);
    await f.tween(k3, { x: p.x - 6, y: p.y + 6, duration: 240, ease: 'Quad.easeIn' });
    blaze();
    f.hitsDone();
    await f.impact([k3, ...st], p, [RED, TEAL], 260);
    f.foesBack(...st);
    f.boom(p, [RED, TEAL], { size: 1.3 });
    f.fx('kfx_rubble', p.x, p.y, { field: true, scale: 2.4 });
    strike();
    let2(); let3(); f.act(me2, 'slv_pose', 1);
    const kh = f.hero('knuckles').home;
    k3.setRotation(0).setOrigin(0.5, 1).setY(k3.y + 30);
    f.act(k3, 'knuckles_spin', -1, { rate: 1.5 });
    f.wide(500);
    await f.arc(k3, kh.x, kh.y, 620, 80, 'Sine.easeInOut');
    f.puff(kh.x, kh.y, 6, { where: 'field' }); f.sfx('punch', 0.4);
    f.act(k3, 'knuckles_idle', 1);
    crew = { silver: me2, knuckles: k3 };
  },
  async outro(f) {
    const k = crew.knuckles, me = crew.silver, sh = f.hero('silver').home, kh = f.hero('knuckles').home, d = (sh.x > kh.x ? 1 : -1) as 1 | -1;
    f.look({ x: (sh.x + kh.x) / 2, y: 160 }, 1.7, 500);
    f.act(me, 'silver_idle', -d as 1 | -1);
    f.act(k, 'knx_taunt', d); f.bg(() => f.hop(k, 14));
    await f.say('knuckles', 'smug', 'Ha! Did you see that? I *smashed* a mountain!', { voice: 'knucklesha', ms: 1700, right: kh.x > sh.x });
    await f.say('silver', 'normal', 'And I *caught* the mountain.', { ms: 1350, right: sh.x > kh.x });
    f.hush();
    // eentje was hij vergeten
    const r = f.spr('dbr_big', kh.x, kh.y - 200, { field: true, ground: false, scale: 1.3, hold: true, depth: 13 });
    await f.tween(r, { y: kh.y - 50, rotation: 3, duration: 300, ease: 'Quad.easeIn' });
    f.sfx('punch', 0.8); f.spray(kh.x, kh.y - 54, 'star', 6, 30); f.voice('ko_knuckles'); f.shake(90, 0.004);
    f.act(k, 'knuckles_hurt', d, { loop: true });
    f.bg(async () => { await f.arc(r, kh.x - d * 34, kh.y, 380, 30); f.puff(r.x, r.y, 3, { where: 'field' }); });
    f.emote(me, 'sweat', 600);
    await f.wait(380);
    await f.say('silver', 'sad', '...Except that one.', { ms: 1400, right: sh.x > kh.x });
  },
};

// ------------------------------------------------------------------------------------------ Amy + Silver
/** Een honkbalveld onder de lucht van Route 99: gestreept gras, een heuveltje voor de werper en de thuisplaat. */
function diamond(f: Film) {
  const sky = f.img('hubsky_route99', undefined, W / 2, -236, 2, 'film', SET).setOrigin(0.5, 0);
  f.bg(() => f.tween(sky, { y: -270, duration: 9000 }));
  const g = f.add(f.scene.add.graphics().setDepth(SET + 1), 'film');
  g.fillStyle(0x1e7a32).fillRect(-20, 180, W + 40, H);
  g.fillStyle(0x2a8e3e);
  for (let x = -20; x < W + 40; x += 64) g.fillRect(x, 180, 32, H);
  g.fillStyle(0x000000, 0.25).fillRect(-20, 180, W + 40, 3);
  g.fillStyle(0xc89a5a).fillEllipse(112, 220, 170, 30).fillEllipse(368, 222, 190, 32);
  g.fillStyle(0xa87a3a).fillEllipse(112, 222, 120, 16);
  g.fillStyle(0xffffff).fillPoints([{ x: 330, y: 220 }, { x: 346, y: 220 }, { x: 350, y: 225 }, { x: 338, y: 229 }, { x: 326, y: 225 }], true);
}
/**
 * Home Run: Amy wil honkballen, en Silver weet niet wat dat is ("is dat een wapen?"). Hij gooit, zij slaat: eerst veel te zacht, dan beter, dan
 * een home run. Nu snapt hij het: je slaat het zo ver mogelijk weg. En dan heeft hij een betere bal: de vijand.
 */
export const homeRun: FilmScript = {
  async play(f, strike) {
    await f.wipe('amy', 'silver', () => { f.hideHeroes(); faceClose(f, 'amy', 'face_amy_hammer'); });
    await f.say('amy', null, "Silver! Let's play *baseball!*", { voice: 'amywohoo', ms: 1500 });
    f.cut(); silverClose(f);
    await f.say('silver', null, 'Base... *ball*? Is that a *weapon*?', { ms: 1600 });
    f.cut(); faceClose(f, 'amy', 'face_amy_fist');
    await f.say('amy', null, 'Sort of! You *throw*, I *hit!*', { ms: 1350 });
    await f.titleCard('amy', 'silver', 'HOME RUN!', f.parts, () => { diamond(f); });

    // --- 2. drie worpen
    // (de voeten op het midden van het heuveltje en het zand bij de plaat: 2 px rand x3, zoals onGrass)
    const me = f.spr('slv_gatherloop', 106, 227, { scale: 3 }), amy = f.spr('amy_wait', 380, 229, { scale: 3, dir: -1 });
    held(f, me, 'film', 1.1);
    const hand = { x: 156, y: 146 }, plate = { x: 326, y: 168 };
    // 1: veel te voorzichtig
    const pebble = bit(f, 'dbr_chip', hand.x, hand.y, 3, 'film', CAST + 1);
    f.act(me, 'slv_push', 1, { once: true }); f.sfx('whoosh', 0.3, 0.6);
    f.bg(() => f.tween(pebble, { x: plate.x + 30, y: plate.y - 6, duration: 1900 }));
    await f.wait(650); f.emote(amy, '...', 600);
    await f.wait(420);
    f.act(amy, 'amy_swing', -1, { once: true }); f.sfx('whoosh', 0.7);
    await f.wait(830);
    f.sfx('punch', 0.3, 1.9); f.act(amy, 'amy_hurt', -1); f.drop(pebble);
    callout(f, 'STRIKE ONE!', '#ffffff');
    await f.wait(300);
    await f.say('amy', 'angry', '*Faster*, Silver!', { ms: 950, right: true });
    f.hush();
    // 2: beter: de lucht in
    f.act(amy, 'amy_wait', -1); f.act(me, 'slv_gatherloop', 1);
    const r2 = bit(f, 'dbr_rock', hand.x, hand.y, 2.4, 'film', CAST + 1);
    await f.wait(300);
    f.act(me, 'slv_push', 1, { once: true }); f.sfx('whoosh', 0.6);
    f.act(amy, 'amy_swing', -1, { once: true, rate: 1.2 });
    await f.tween(r2, { x: plate.x, y: plate.y, duration: 300 });
    f.sfx('punch', 0.8); f.fx('fx_burst', plate.x, plate.y, { scale: 1.4 }); f.shake(80, 0.005);
    await f.tween(r2, { x: 520, y: -40, rotation: 8, duration: 600, ease: 'Quad.easeOut' });
    f.drop(r2);
    callout(f, 'NICE HIT!');
    f.act(amy, 'amy_wait', -1);
    f.emote(me, '?', 700);
    await f.say('silver', 'normal', 'It flew *away*. Is that... *good*?', { ms: 1500 });
    await f.say('amy', 'happy', 'That is the *POINT!*', { voice: 'amywohoo', ms: 1000, right: true });
    f.hush();
    // 3: de home run
    f.act(me, 'slv_focus', 1); f.sfx('beamcharge', 0.6, 1.2);
    const r3 = bit(f, 'dbr_big', hand.x, hand.y - 6, 2.4, 'film', CAST + 1);
    f.ring(hand.x, hand.y, TEAL, 130, 380, 'film');
    await f.wait(560);
    f.act(me, 'slv_push', 1, { once: true }); f.flash(70, TEAL, 0.4); f.sfx('spinrelease', 0.8);
    f.act(amy, 'amy_swing', -1, { once: true, rate: 1.5 });
    const tr = f.trail(r3, TEAL, 16, 0.6, 200);
    await f.tween(r3, { x: plate.x, y: plate.y, duration: 170 });
    tr();
    await f.impact([amy, r3], plate, [PINK, TEAL], 200);
    f.fx('kfx_boom', plate.x, plate.y, { scale: 1.6 }); f.shake(160, 0.01);
    const tr2 = f.trail(r3, PINK, 14, 0.6, 220);
    await f.tween(r3, { x: 446, y: 6, scale: 0.6, rotation: 12, duration: 520, ease: 'Quad.easeOut' });
    tr2(); f.drop(r3);
    f.spray(446, 12, 'star', 8, 28, 'film'); f.sfx('ringchime', 0.8);
    callout(f, 'HOME RUN!');
    f.act(amy, 'amy_victory', -1, { once: true });
    await f.wait(500);
    await f.say('silver', 'happy', 'I see. You hit it *far away*.', { ms: 1400 });
    f.emote(me, '!', 400);
    await f.say('silver', 'smug', 'Then I have a *better* ball.', { ms: 1400 });
    f.hush();

    // --- 3. op het veld: de vijand als bal
    await f.wipe('silver', 'amy', () => { f.wide(); f.cam.snap(); });
    const st = f.foes.map((_, i) => f.foe(i)), foe = st[0], home = { x: foe.x, y: foe.y };
    const me2 = f.cast('silver', 'slv_gatherloop', { depth: 11 }), let2 = held(f, me2, 'field', 1.12);
    const a2 = f.cast('amy', 'amy_sprint', { depth: 12 });
    const grip = held(f, foe, 'field', 1.1);
    f.emote(foe, '!', 400);
    const lift = foe.displayHeight > 90 ? 24 : 48;
    f.look({ x: home.x - 50, y: home.y - 30 }, 1.3, 500);
    f.sfx('rocketup', 0.5, 1.2);
    await f.tween(foe, { y: home.y - lift, duration: 420, ease: 'Back.easeOut' });
    const wob = f.frame((_, t) => foe.setRotation(Math.sin(t / 90) * 0.12));
    // Amy springt tussen hen in, en wacht in de lucht op de bal
    const bat = { x: home.x - 100, y: home.y + 30 };
    f.act(a2, 'amy_leap', 1, { once: true }); f.sfx('jump', 0.5);
    await f.arc(a2, bat.x, bat.y, 420, 60, 'Sine.easeOut');
    f.act(a2, 'amy_wait', 1);
    const hang = f.frame((_, t) => a2.setY(bat.y + Math.sin(t / 160) * 3));
    await f.wait(220);
    hang();
    // de worp, en de klap
    wob(); foe.setRotation(0);
    f.act(me2, 'slv_push', 1, { once: true }); f.sfx('spinrelease', 0.8); f.flash(70, TEAL, 0.3);
    const tr3 = f.trail(foe, TEAL, 16, 0.5, 200);
    f.act(a2, 'amy_swing', 1, { once: true, rate: 1.4 });
    await f.tween(foe, { x: bat.x + 36, y: bat.y - 34, rotation: -0.5, duration: 220, ease: 'Quad.easeIn' });
    tr3();
    f.hitsDone();
    await f.impact([a2, foe], { x: bat.x + 30, y: bat.y - 40 }, [PINK, TEAL], 240);
    grip();
    callout(f, 'HOME RUN!');
    f.sfx('rocketup', 0.8); f.sfx('crit', 0.6);
    const tr4 = f.trail(foe, PINK, 18, 0.5, 220);
    await f.tween(foe, { x: home.x + 40, y: -90, angle: 540, duration: 420, ease: 'Quad.easeOut' });
    await f.wait(240);
    f.spray(home.x + 20, 16, 'star', 6, 24); f.sfx('ringchime', 0.6);
    await f.tween(foe, { x: home.x, y: home.y, angle: 900, duration: 260, ease: 'Quad.easeIn' });
    tr4(); foe.setAngle(0);
    f.foesBack(...st);
    const m = mid(f.foes[0]);
    f.boom(m, [PINK, TEAL], { size: 1.2 });
    f.fx('afx_quake', m.x, f.foes[0].y + 8, { field: true, ground: true, scale: 2, depth: 16 });
    strike();
    let2(); f.act(me2, 'slv_pose', 1);
    crew = { silver: me2, amy: a2 };
    const ah = f.hero('amy').home;
    f.wide(500);
    f.act(a2, 'amy_airturn', -1);
    await f.arc(a2, ah.x, ah.y, 560, 50, 'Sine.easeInOut');
    f.puff(ah.x, ah.y, 5, { where: 'field' });
    f.act(a2, 'amy_wait', 1);
  },
  async outro(f) {
    const a = crew.amy, me = crew.silver, sh = f.hero('silver').home, ah = f.hero('amy').home, d = (sh.x > ah.x ? 1 : -1) as 1 | -1;
    f.look({ x: (sh.x + ah.x) / 2, y: 160 }, 1.7, 500);
    f.act(me, 'silver_idle', -d as 1 | -1);
    f.act(a, 'film_amy_yay', d);
    await f.say('amy', 'happy', '*Wohoo!* Next time we play with *Sonic*, too!', { voice: 'amywohoo', ms: 1800, right: ah.x > sh.x });
    await f.say('silver', 'normal', 'He was the *ball* last time.', { ms: 1400, right: sh.x > ah.x });
    f.act(a, 'amy_wait', d); f.emote(a, '!', 500);
    f.emote(me, '...', 500);
    await f.say('amy', 'sad', '...*Eh?!*', { ms: 800, right: ah.x > sh.x });
  },
};

// ------------------------------------------------------------------------------------------ Cream + Silver
/**
 * Flower Orbit: Cream vraagt of Silver haar en Cheese wil laten zweven. Zijn krachten zijn voor vechten, zegt hij, maar hij probeert het toch:
 * een kring van bloemen en rotsen om hen heen, en hij moet er (stiekem) om lachen. Op het veld wordt de kring een heal en een schild.
 */
export const flowerOrbit: FilmScript = {
  async play(f) {
    await f.wipe('cream', 'silver', () => { f.hideHeroes(); f.story('cream_wow', { ms: 2100 }); });
    await f.say('cream', null, 'Mr. Silver, can you make Cheese and me *float*, please?', { voice: 'chaohappy', ms: 2100 });
    f.cut(); silverClose(f);
    await f.say('silver', null, 'My power is for *fighting*. Not for... *floating*.', { ms: 1900 });
    f.cut(); f.story('cream_brave', { ms: 1500 });
    await f.say('cream', null, "Then let's *try!* Pretty please?", { voice: 'chaohappy', ms: 1500 });
    await f.say('silver', 'sad', '...Just *once*.', { ms: 1000 });
    await f.titleCard('cream', 'silver', 'FLOWER ORBIT!', f.parts, () => {
      const sky = f.img('hubsky_cyber', undefined, W / 2, -30, 2, 'film', SET).setOrigin(0.5, 0);
      f.bg(() => f.tween(sky, { y: -190, duration: 9000 }));
    });

    // --- 2. ze zweven, en het bloeit
    const me = f.spr('slv_float', 100, 232, { scale: 3 }), cr = f.spr('crm_flap', 300, H + 80, { scale: 3, dir: -1 }), ch = f.spr('chz_fly', 356, H + 100, { scale: 3, dir: -1 });
    held(f, me, 'film', 1.1); held(f, cr, 'film', 1.12); held(f, ch, 'film', 1.2);
    f.bg(async () => { await f.wait(260); f.act(me, 'slv_gatherloop', 1); });
    f.sfx('rocketup', 0.4, 1.4);
    await f.all(f.tween(cr, { y: 178, duration: 1100, ease: 'Sine.easeOut' }), f.tween(ch, { y: 120, duration: 1250, ease: 'Sine.easeOut' }));
    f.voice('chaohappy');
    const bob = f.frame((_, t) => { cr.setY(178 + Math.sin(t / 420) * 5); ch.setPosition(356 + Math.cos(t / 300) * 26, 118 + Math.sin(t / 300) * 10).setFlipX(Math.sin(t / 300) > 0); });
    const C = { x: 312, y: 150 };
    const ring = Array.from({ length: 12 }, (_, i) => {
      const rock = i % 3 === 2, o = rock ? f.spr('dbr_rock', C.x, C.y, { ground: false, scale: 2, hold: true }) : flower(f, C.x, C.y, PETALS[i % PETALS.length], 'film', CAST + 1);
      o.setScale(0);
      f.bg(async () => { await f.wait(i * 90); f.sfx(NOTES[i % 4], 0.4, 1.2); await f.tween(o, { scale: rock ? 2 : 1.8, duration: 220, ease: 'Back.easeOut' }); });
      return { o, a: (i / 12) * Math.PI * 2 };
    });
    const orbit = f.frame(dt => ring.forEach(r => {
      r.a += dt * 0.0016;
      r.o.setPosition(C.x + Math.cos(r.a) * 128, C.y + Math.sin(r.a) * 46).setDepth(CAST + (Math.sin(r.a) > 0 ? 2 : -1));
    }));
    const love = f.every(280, () => f.spray(C.x + rnd(-40, 40), C.y + rnd(-20, 20), 'heart', 2, 60, 'film'));
    f.act(cr, 'crm_giggle', -1);
    await f.wait(900);
    await f.say('cream', 'happy', 'Look, Mr. Silver! *Flowers!*', { ms: 1300, right: true });
    await f.say('silver', 'happy', '...They are *nice*.', { ms: 1100 });
    f.emote(cr, '!', 400); f.act(cr, 'crm_happy', -1);
    await f.say('cream', 'happy', "Mr. Silver, you're *smiling!*", { ms: 1300, right: true });
    f.emote(me, 'sweat', 700);
    await f.say('silver', 'angry', 'I am *not*.', { ms: 900 });
    f.hush(); love(); orbit(); bob();

    // --- 3. op het veld: de kring om het team, een heal en een schild
    await f.wipe('silver', 'cream', () => { f.wide(); f.cam.snap(); });
    const sh = f.hero('silver').home, chh = f.hero('cream').home;
    const me2 = f.cast('silver', 'slv_gatherloop', { depth: 11 }), cr2 = f.cast('cream', 'crm_flap', { depth: 11 });
    const lets = [held(f, me2, 'field', 1.12), held(f, cr2, 'field', 1.14)];
    const cz = f.spr('chz_fly', chh.x + 22, chh.y - 70, { field: true, depth: 12 });
    const c = { x: (sh.x + chh.x) / 2, y: (sh.y + chh.y) / 2 - 36 };
    f.look({ x: c.x, y: c.y + 10 }, 1.6, 500);
    f.bg(() => f.tween([me2, cr2], { y: '-=10', duration: 500, ease: 'Sine.easeOut' }));
    f.sfx('rocketup', 0.4, 1.5);
    const ring2 = Array.from({ length: 14 }, (_, i) => {
      const rock = i % 3 === 2, o = rock ? f.spr('dbr_rock', c.x, c.y, { field: true, ground: false, scale: 1.3, hold: true }) : flower(f, c.x, c.y, PETALS[i % PETALS.length], 'field', 12);
      o.setScale(0);
      f.bg(async () => { await f.wait(i * 60); await f.tween(o, { scale: rock ? 1.3 : 1.2, duration: 200, ease: 'Back.easeOut' }); });
      return { o, a: (i / 14) * Math.PI * 2 };
    });
    const rx = { v: 30 };
    f.bg(() => f.tween(rx, { v: Math.abs(chh.x - sh.x) / 2 + 52, duration: 600, ease: 'Sine.easeOut' }));
    const spin = f.frame(dt => ring2.forEach(r => {
      r.a += dt * 0.0024;
      r.o.setPosition(c.x + Math.cos(r.a) * rx.v, c.y + 20 + Math.sin(r.a) * 30).setDepth(Math.sin(r.a) > 0 ? 13 : 9);
    }));
    // de heal: hartjes regenen op allebei
    const rain = f.every(110, () => { const who = Math.random() < 0.5 ? me2 : cr2; f.spray(who.x + rnd(-10, 10), who.y - 60, 'heart', 2, 26); });
    f.sfx('heal1', 0.7); f.voice('chaohappy');
    await f.wait(1300);
    rain();
    // ...en de kring trekt samen tot een schild om allebei
    await f.tween(rx, { v: 0, duration: 380, ease: 'Quad.easeIn' });
    spin(); f.drop(...ring2.map(r => r.o));
    f.flash(110, TEAL, 0.4); f.sfx('shield', 0.8);
    for (const [i, who] of [me2, cr2].entries()) {
      const m = mid(who);
      f.ring(m.x, m.y, TEAL, 120, 420); f.ring(m.x, m.y, PETALS[i], 90, 360);
      const bub = f.spr('svx_sphere', m.x, m.y, { field: true, ground: false, scale: 1.6, alpha: 0.75, depth: 13 });
      f.bg(async () => { await f.wait(900); await f.tween(bub, { alpha: 0, scale: 1.9, duration: 260 }); f.drop(bub); });
    }
    f.spray(c.x, c.y, 'heart', 10, 70);
    await f.wait(1100);
    await f.tween([me2, cr2], { y: '+=10', duration: 300 });
    lets.forEach(x => x()); f.act(me2, 'slv_pose', 1); f.act(cr2, 'cream_idle', 1);
    f.act(cz, 'chz_cheer', 1);
    crew = { silver: me2, cream: cr2, cheese: cz };
    await f.wait(320);
  },
  async outro(f) {
    const sh = f.hero('silver').home, chh = f.hero('cream').home, d = (chh.x > sh.x ? 1 : -1) as 1 | -1;
    f.look({ x: (sh.x + chh.x) / 2, y: 160 }, 1.7, 500);
    const me = crew.silver, cz = crew.cheese;
    f.act(me, 'silver_idle', d); f.act(crew.cream, 'cream_victory', -d as 1 | -1);
    f.act(cz, 'chz_cheer', -d as 1 | -1);
    f.bg(() => f.tween(cz, { x: chh.x - d * 24, y: chh.y - 50, duration: 400, ease: 'Sine.easeInOut' }));
    await f.say('cream', 'happy', 'Thank you, Mr. Silver! You are very *gentle*.', { voice: 'chaohappy', ms: 1800, right: chh.x > sh.x });
    f.emote(me, 'sweat', 700);
    await f.say('silver', 'sad', '...Please do not tell *Blaze*.', { ms: 1500, right: sh.x > chh.x });
    f.act(cz, 'chz_spin', -d as 1 | -1); f.voice('chaohuh');
    await f.wait(500);
  },
};

export const SILVER_FILMS: Record<string, FilmScript> = { psychoPinball, scrapCannon, meteorPunch, homeRun, flowerOrbit };
