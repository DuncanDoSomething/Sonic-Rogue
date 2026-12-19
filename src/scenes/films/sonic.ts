// ---------------------------------------------------------------------------
// De films van Sonic's duo's: met Tails, Knuckles, Amy en Cream. Elke film draait om hoe die twee met elkaar omgaan.
// Posities op het veld: helden rond (86,198) en (174,208), vijanden rond (296,114) en (380,122); y = de voeten.
// ---------------------------------------------------------------------------
import { H, W, lerp, mid, onGrass, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const BLUE = 0x3a6aff, ORANGE = 0xffa030, RED = 0xff3a2a, PINK = 0xff6fb5, SKY = 0x7ae0ff;

/** Midden tussen de vijanden die er staan. */
const between = (f: Film): Pt => {
  const a = f.foes[0], b = f.foes[1] ?? a;
  return { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) };
};
/** Met salto's terug naar zijn plek. */
async function homeFlip(f: Film, s: Spr, id: string, ms = 720) {
  const h = f.hero(id).home;
  f.act(s, 'teamsonic_trick', h.x > s.x ? 1 : -1);
  f.bg(async () => { await f.wait(ms * 0.62); f.act(s, 'sonic_ball'); });
  await f.arc(s, h.x, h.y, ms, 90, 'Sine.easeInOut');
  f.puff(h.x, h.y, 6, { where: 'field' });
  f.sfx('jump', 0.4);
}

// ------------------------------------------------------------------------------------------ Sonic + Tails

/**
 * Tornado Toss: Tails heeft een plan in stappen. Stap één: hij slaat Sonic weg als een honkbal. Stap twee: samen een tornado.
 * Stap drie: even zitten, want hij is duizelig.
 */
export const tornadoToss: FilmScript = {
  async play(f, strike) {
    // --- het plan
    await f.wipe('tails', 'sonic', () => { f.hideHeroes(); f.story('tails_hi', { ms: 2300 }); });
    await f.say('tails', null, "I've got a plan! Step one: I *hit* you.", { voice: 'tailshehe', ms: 1900 });
    f.cut(); f.story('tails_plan', { from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 }, ms: 2000 });
    await f.say('sonic', null, '...And *step two*?', { ms: 1350 });
    await f.titleCard('sonic', 'tails', 'TORNADO TOSS!', f.parts,
      () => { f.look({ x: 168, y: 160 }, 1.75); f.cam.snap(); });

    // --- stap één: Tails als slagman
    const t = f.spr('teamtails_swing', 128, 204, { field: true, hold: true });
    const s = f.spr('sonic_ready', 196, 208, { field: true, dir: -1, depth: 11 });
    // proefzwaai: Sonic twijfelt even
    await f.wait(260);
    f.act(t, 'teamtails_swing', 1, { rate: 1.5 }); f.sfx('whoosh', 0.5);
    f.emote(s, 'sweat', 420);
    await f.wait(620);
    const bat: Pt = { x: t.x + 42, y: t.y - 8 };
    f.act(t, 'teamtails_swing', 1, { hold: true });
    f.sfx('jump', 0.7);
    f.act(s, 'sonic_ball', -1);
    await f.arc(s, bat.x, bat.y, 420, 52, 'Sine.easeInOut');
    const foes = [f.foe(0), f.foes[1] ? f.foe(1) : undefined], CONTACT = 150;
    const swing = () => { f.act(t, 'teamtails_swing'); };
    swing(); await f.wait(CONTACT);
    for (const n of [0, 1]) {
      const foe = foes[n] ?? foes[0]!, c = mid(foe);
      f.sfx('punch', 0.8); f.sfx('spinrelease', 0.6);
      f.ring(bat.x, bat.y - 16, ORANGE, 60, 260); f.shake(90, 0.005);
      f.wide(260);
      await f.dash(s, c.x, c.y + 18, 210, BLUE, 'Quad.easeIn');
      f.tap(foe);
      f.bg(async () => { await f.wait(380 - CONTACT); swing(); });
      f.look({ x: 180, y: 150 }, 1.5, 420);
      await f.arc(s, bat.x, bat.y, 380, 66, 'Sine.easeInOut');
    }
    // de derde mep: recht omhoog
    await f.impact([s, t], { x: bat.x - 6, y: bat.y - 22 }, [BLUE, ORANGE], 260);
    f.sfx('rocketup', 0.8); f.shake(220, 0.01); f.voice('ko_sonic');
    f.act(s, 'teamsonic_flare');
    f.puff(bat.x, bat.y, 10, { where: 'field', r: 46 });
    await f.dash(s, bat.x + 26, -50, 300, BLUE, 'Quad.easeIn');
    f.fx('sparkle', bat.x + 26, 16, { field: true, scale: 2 }); f.sfx('ringchime', 0.5);
    f.act(t, 'tails_leap', 1);
    await f.wait(180);
    f.act(t, 'tails_sbfly', 1, { rate: 1.6 }); f.sfx('creamfly', 0.6);
    await f.dash(t, bat.x + 10, -40, 420, ORANGE, 'Quad.easeIn');

    // --- boven de wolken: Tails vangt hem op
    f.cut();
    const sky = f.sky(0.96);
    f.bg(() => sky.to(0.1, 1500, 'Sine.easeOut'));
    let wind = f.wind(90, 18);
    const s2 = f.spr('teamsonic_flare', W / 2, H + 90, { scale: 3 });
    const tr = f.trail(s2, BLUE, 30);
    f.flash(160); f.sfx('whoosh', 0.8);
    await f.tween(s2, { y: 170, duration: 700, ease: 'Quad.easeOut' });
    await f.wait(420);
    tr(); wind();
    f.act(s2, 'sonic_jumpup', 1);
    await f.tween(s2, { y: 150, duration: 300, ease: 'Sine.easeOut' });
    f.act(s2, 'sonic_fall'); f.emote(s2, '!', 380);
    await f.tween(s2, { y: 172, duration: 340, ease: 'Sine.easeIn' });
    const t2 = f.spr('teamtails_carry', -70, 190, { scale: 3 });
    f.sfx('creamfly', 0.7);
    await f.tween(t2, { x: W / 2 - 8, y: 112, duration: 420, ease: 'Sine.easeOut' });
    f.act(s2, 'teamsonic_hang');
    s2.setPosition(t2.x - 6, t2.y + 104); s2.setDepth(t2.depth - 0.1);
    f.sfx('confirm2', 0.6); f.punch(1.08);
    const bob = f.frame((_, ms) => { const d = Math.sin(ms / 170) * 5; t2.y = 112 + d; s2.y = 216 + d; });
    await f.say('tails', 'happy', 'Step two: the *TORNADO*!', { ms: 1250 });
    f.hush(); bob();
    // samen draaien, steeds sneller
    f.act(t2, 'teamtails_whirl', 1, { rate: 1.4 }); f.act(s2, 'teamsonic_swirl');
    f.sfx('spindash', 0.9);
    wind = f.wind(0, 26, 0xffffff, 0.5);
    const rings = [0, 1, 2].map(i => f.spr('sfx_windring', W / 2, 130 + i * 34, { scale: 3 - i * 0.6, ground: false, rate: 1.4 + i * 0.3, depth: 69 }).setTintFill([ORANGE, 0xffffff, BLUE][i]));
    f.trail(s2, BLUE, 24);
    await f.run(760, v => {
      const a = v * v * Math.PI * 7;
      s2.setPosition(W / 2 + Math.cos(a) * 74, 190 + Math.sin(a) * 18).setDepth(Math.sin(a) > 0 ? 70 : 64);
      t2.setPosition(W / 2, 200).setScale(3 + v * 0.8);
      rings.forEach((r, i) => r.setScale((3.2 - i * 0.5) * (0.7 + v * 0.6)));
    });
    f.bg(() => sky.to(1, 620, 'Quad.easeIn'));
    wind(); f.wind(-90, 10, 0xffffff, 0.8);
    f.sfx('rocketup', 0.7);
    await f.tween([t2, s2, ...rings], { y: '+=40', duration: 240, ease: 'Quad.easeOut' });
    await f.tween([t2, s2, ...rings], { y: `+=${H + 80}`, duration: 280, ease: 'Quad.easeIn' });

    // --- de tornado landt tussen de vijanden
    f.cut(); f.flash(150);
    f.wide(); f.cam.snap();
    const c = between(f), gy = c.y + 8;
    const st = [f.foe(0), ...(f.foes[1] ? [f.foe(1)] : [])];
    st.forEach(x => f.emote(x, '!', 300));
    await f.wait(330);
    const twist = new Twister(f, c.x, gy, [BLUE, SKY, ORANGE, 0xffffff]);
    const tails = f.spr('teamtails_whirl', c.x, -60, { field: true, scale: 2.2, depth: 12, rate: 1.6 });
    const ball = f.spr('teamsonic_swirl', c.x, -40, { field: true, depth: 13 });
    f.trail(ball, BLUE, 22);
    f.sfx('bigexplosion', 0.35);
    f.bg(() => f.tween(tails, { y: gy - 70, duration: 260, ease: 'Quad.easeIn' }));
    await f.tween(ball, { y: gy - 30, duration: 260, ease: 'Quad.easeIn' });
    f.shake(260, 0.01); f.puff(c.x, gy, 12, { where: 'field', r: 70 });
    f.look({ x: c.x, y: 96 }, 1.55, 500);
    twist.grow(1, 300);
    const start = st.map(x => ({ x: x.x, y: x.y }));
    let last = 0, n = 0;
    const gust = f.every(260, () => f.sfx('whoosh', 0.35));
    await f.run(1900, v => {
      const a = v * Math.PI * 9, up = Math.min(1, v * 5);
      st.forEach((x, i) => {
        const b = a + i * Math.PI, r = 62 - v * 14;
        x.setPosition(lerp(start[i].x, c.x + Math.cos(b) * r, up), lerp(start[i].y, gy - 22 - v * 46 + Math.sin(b) * 12, up));
        x.setDepth(Math.sin(b) > 0 ? 14 : 8).setRotation(Math.sin(b * 0.7) * 0.5);
      });
      const q = -a * 1.6;
      ball.setPosition(c.x + Math.cos(q) * 46, gy - 40 - v * 40 + Math.sin(q) * 22).setDepth(Math.sin(q) > 0 ? 15 : 7);
      if (v * 1900 - last > 170) { last = v * 1900; f.tap(st[n++ % st.length], { big: n % 4 === 0 }); }
    });
    gust();
    // iedereen omhoog, en dan hard naar beneden
    twist.grow(0, 320);
    f.sfx('rocketup', 0.6);
    f.bg(() => f.tween(tails, { y: -90, duration: 360, ease: 'Quad.easeIn' }));
    f.bg(() => f.tween(ball, { x: f.foes[0].x, y: -30, duration: 320, ease: 'Quad.easeOut' }));
    await f.all(...st.map((x, i) => f.tween(x, { x: start[i].x, y: 20, rotation: 0, duration: 320, ease: 'Quad.easeOut' })));
    f.wide(200);
    await f.all(...st.map((x, i) => f.tween(x, { y: start[i].y, duration: 200, ease: 'Quad.easeIn' })));
    f.foesBack(...st); f.hitsDone();
    f.foes.forEach(x => f.puff(x.x, x.y, 6, { where: 'field', r: 34 }));
    f.shake(160, 0.008); f.sfx('explosion', 0.5);
    // de laatste klap komt van boven
    const a0 = mid(f.foes[0]);
    ball.setScale(2.6).setDepth(15);
    await f.dash(ball, a0.x, a0.y + 26, 210, BLUE, 'Quad.easeIn');
    f.boom(a0, [BLUE, ORANGE]);
    strike();
    ball.setScale(2);
    f.bg(() => f.arc(ball, a0.x + 20, a0.y - 50, 320, 10, 'Quad.easeOut'));
    tornadoBall = ball;
  },
  async second(f, strike) {
    const b = mid(f.foes[1]), ball = tornadoBall!;
    f.act(ball, 'teamsonic_fireball'); f.sfx('dash', 0.8);
    await f.dash(ball, b.x, b.y + 18, 190, BLUE, 'Quad.easeIn');
    f.boom(b, [ORANGE, BLUE], { size: 0.8 });
    strike();
    f.act(ball, 'teamsonic_swirl');
    f.bg(() => f.arc(ball, b.x - 30, b.y - 60, 360, 10, 'Quad.easeOut'));
  },
  async outro(f) {
    const ball = tornadoBall!, th = f.hero('tails').home, sh = f.hero('sonic').home;
    f.look({ x: (th.x + sh.x) / 2, y: 160 }, 1.6, 800);
    const t = f.spr('teamtails_whirl', th.x + 60, -60, { field: true, rate: 1.1 });
    f.bg(() => homeFlip(f, ball, 'sonic'));
    // Tails komt wiebelend naar beneden en is nog duizelig
    await f.run(900, v => { t.setPosition(th.x + Math.sin(v * 9) * 26 * (1 - v), lerp(-60, th.y, v)); t.anims.timeScale = 1.1 - v * 0.6; }, 'Sine.easeOut');
    f.act(ball, 'sonic_victory', 1);
    f.act(t, 'film_dizzy', 1);
    f.puff(t.x, t.y, 6, { where: 'field' });
    const stars = [0, 1, 2].map(() => f.img('star', undefined, t.x, t.y, 2, 'field', 12).setTint(0xfff27a));
    f.frame((_, ms) => stars.forEach((x, i) => { const a = ms / 190 + i * 2.1; x.setPosition(t.x + Math.cos(a) * 20, t.y - 50 + Math.sin(a) * 6).setDepth(Math.sin(a) > 0 ? 12 : 9); }));
    await f.say('tails', 'sad', 'Step three... *sit down*.', { voice: 'ko_tails', ms: 1500, right: true });
    await f.say('sonic', 'happy', 'Best plan *ever*, buddy!', { ms: 1300 });
  },
};
let tornadoBall: Spr | undefined;

/** Een wervelwind op het veld: draaiende ringen op elkaar, in de kleuren van het duo. */
class Twister {
  private k = { v: 0.02 };
  constructor(private f: Film, x: number, y: number, cols: number[], n = 7) {
    const rs = Array.from({ length: n }, (_, i) => f.spr('sfx_windring', x, y - i * 15, { field: true, ground: false, rate: 1.3 + (i % 3) * 0.35, depth: 12.5 + i * 0.01, dir: i % 2 ? 1 : -1 }).setTintFill(cols[i % cols.length]));
    f.frame((_, t) => rs.forEach((r, i) => r.setScale((1 + i * 0.36) * this.k.v, (1.1 + i * 0.16) * this.k.v).setPosition(x + Math.sin(t / 130 + i * 0.7) * (2 + i * 1.4), y - 8 - i * 17 * this.k.v)));
  }
  grow(v: number, ms: number) { const f = this.f; f.bg(() => f.tween(this.k, { v: Math.max(0.01, v), duration: ms, ease: 'Back.easeOut' })); }
}

// ------------------------------------------------------------------------------------------ Sonic + Knuckles

/** Double Spin Dash: het is geen samenwerking, het is een wedstrijd. Wie raakt hem het eerst? */
export const doubleSpinDash: FilmScript = {
  async play(f, strike) {
    await f.wipe('sonic', 'knuckles', () => { f.hideHeroes(); f.story('knux_talk', { ms: 2300 }); });
    await f.say('knuckles', null, 'Stand back, Sonic. This one is *mine*.', { ms: 1800 });
    f.cut(); f.story('knux_joke', { ms: 1900, from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } });
    await f.say('sonic', null, 'Ha! You\'ll have to *catch up* first!', { ms: 1600 });
    f.cut(); f.story('knux_grr', { ms: 1500 }); f.focusLines({ x: 290, y: 110 }, 0xffffff, 0.5, 130);
    await f.say('knuckles', null, "Then it's a *RACE*!", { voice: 'knucklesha', ms: 1250 });
    let land!: { v: number };
    await f.titleCard('sonic', 'knuckles', 'DOUBLE SPIN DASH!', f.parts, () => { land = f.forest(0.75); });

    // --- de race
    f.wind(180, 34, 0xffffff, 0.45);
    // (Sonic met zijn voeten op het gras; Knuckles loopt een baan ervoor)
    const k = f.spr('knuckles_run', -80, 224, { scale: 3, depth: 67, rate: 1.3 }), s = f.spr('sonic_run', -40, onGrass(), { scale: 3, depth: 66, rate: 1.4 });
    const dust = f.every(90, () => { f.puff(s.x - 30, onGrass(), 1, { dir: -1 }); f.puff(k.x - 30, 224, 1, { dir: -1 }); });
    f.sfx('dash', 0.7);
    await f.all(f.tween(s, { x: 300, duration: 620, ease: 'Quad.easeOut' }), f.tween(k, { x: 170, duration: 620, ease: 'Quad.easeOut' }));
    const ps = await f.panel('face_sonic_point', { x: 16, y: 14, w: 168, h: 92, who: 'sonic', oy: -8 });
    await f.say('sonic', null, '*Too slow!*', { ms: 800 });
    // Knuckles zweeft hem voorbij
    f.act(k, 'knuckles_glide'); const red = f.trail(k, RED, 30);
    f.sfx('whoosh', 0.8); f.voice('knucklesha');
    f.bg(() => f.tween(s, { x: 210, duration: 520, ease: 'Sine.easeInOut' }));
    await f.tween(k, { x: 340, y: 212, duration: 420, ease: 'Quad.easeOut' });
    f.emote(s, '!', 350);
    const pk = await f.panel('face_knux_laugh', { x: 282, y: 14, w: 168, h: 92, who: 'knuckles', from: 'right', oy: -4 });
    await f.say('knuckles', null, 'Who is slow *now*?', { ms: 950 });
    f.hush();
    f.bg(() => ps.out()); f.bg(() => pk.out());
    // allebei een bal, schouder aan schouder
    f.act(s, 'sonic_ball'); f.act(k, 'knuckles_spin', 1, { rate: 1.6 });
    k.setY(220); f.trail(s, BLUE, 24);
    f.sfx('spindash', 1);
    f.bg(() => f.tween(land, { v: 2.1, duration: 500 }));
    f.focusLines({ x: 330, y: 190 }, 0xffffff, 0.35, 150);
    for (const [a, b] of [[300, 300], [256, 330], [332, 262], [300, 296]]) {
      await f.all(f.tween(s, { x: a, duration: 170, ease: 'Sine.easeInOut' }), f.tween(k, { x: b, duration: 170, ease: 'Sine.easeInOut' }));
      f.sfx('punch', 0.35, 1.3); f.shake(70, 0.004); f.spray((s.x + k.x) / 2, 206, 'star', 4, 34, 'film');
    }
    dust(); red();
    await f.tween([s, k], { x: W + 120, duration: 260, ease: 'Quad.easeIn' });

    // --- kruiselings door de vijand heen
    f.cut(); f.flash(150);
    f.wide(); f.cam.snap();
    const foe = f.foe(0), home = { x: foe.x, y: foe.y }, p = mid(foe), R = 96;
    f.emote(foe, '!', 260);
    const s2 = f.spr('sonic_ball', -20, 150, { field: true, depth: 13 }), k2 = f.spr('knuckles_spin', -60, 230, { field: true, depth: 12, rate: 1.6 });
    f.trail(s2, BLUE, 20); f.trail(k2, RED, 20);
    f.look(p, 1.6, 700);
    const cross = [[1, -0.5], [-1, -0.3], [1, 0.5], [-1, -0.6], [1, 0], [-1, 0]];
    for (const [i, [dx, dy]] of cross.entries()) {
      const ms = Math.max(90, 220 - i * 28);
      await f.all(f.tween(s2, { x: p.x, y: p.y + 20, duration: ms, ease: 'Quad.easeIn' }), f.tween(k2, { x: p.x, y: p.y + 24, duration: ms, ease: 'Quad.easeIn' }));
      f.tap(foe, { n: 2 }); foe.setX(home.x + dx * 4);
      await f.all(f.tween(s2, { x: p.x + dx * R, y: p.y + 20 + dy * 60, duration: ms, ease: 'Quad.easeOut' }), f.tween(k2, { x: p.x - dx * R, y: p.y + 24 - dy * 60, duration: ms, ease: 'Quad.easeOut' }));
    }
    // van twee kanten tegelijk: niemand geeft toe
    f.sfx('spindash', 1);
    await f.all(f.tween(s2, { x: p.x - 34, y: home.y, duration: 120 }), f.tween(k2, { x: p.x + 34, y: home.y, duration: 120 }));
    f.look(p, 2.1, 300);
    const push = { v: 0 };
    const grind = f.frame((_, t) => { const x = push.v + Math.sin(t / 22) * 2; foe.setX(home.x + x); s2.setX(p.x - 32 + x); k2.setX(p.x + 32 + x); });
    const sparks = f.every(70, () => {
      f.hit(); f.sfx('enemyhit', 0.25, rnd(0.9, 1.4));
      f.fx('fx_burst', p.x + (Math.random() < 0.5 ? -16 : 16) + push.v, p.y + rnd(-14, 14), { field: true, scale: 0.55 });
      f.shake(60, 0.003);
    });
    f.bg(() => f.tween(push, { v: 12, duration: 500, ease: 'Sine.easeInOut' }));
    await f.say('sonic', 'angry', "He's *mine*!", { ms: 620 });
    f.bg(() => f.tween(push, { v: -12, duration: 500, ease: 'Sine.easeInOut' }));
    await f.say('knuckles', 'angry', 'No, *MINE*!', { ms: 620, right: true });
    f.hush(); grind(); sparks();
    // allebei omhoog, en op hetzelfde moment raak
    f.look({ x: p.x, y: p.y - 14 }, 1.6, 260);
    f.sfx('jump', 0.8);
    await f.all(f.arc(s2, p.x - 104, p.y - 26, 260, 40), f.arc(k2, p.x + 104, p.y - 26, 260, 40));
    f.act(s2, 'sonic_kick', 1, { hold: true, at: 2 }); f.act(k2, 'knx_straight', -1, { hold: true, at: 2 });
    await f.wait(90);
    f.sfx('dash', 0.9);
    await f.all(f.tween(s2, { x: p.x - 40, y: p.y + 40, duration: 110, ease: 'Quad.easeIn' }), f.tween(k2, { x: p.x + 40, y: p.y + 40, duration: 110, ease: 'Quad.easeIn' }));
    f.hitsDone();
    await f.impact([s2, k2, foe], p, [BLUE, RED], 300);
    f.foesBack(foe);
    f.boom(p, [BLUE, RED], { size: 1.2 });
    strike();
    // en weer weg, met een sprong naar hun eigen plek
    f.wide(500);
    f.act(s2, 'sonic_balldown', -1); f.act(k2, 'knuckles_spin', -1);
    const sh = f.hero('sonic').home, kh = f.hero('knuckles').home;
    await f.all(f.arc(s2, sh.x, sh.y, 640, 70, 'Sine.easeInOut'), f.arc(k2, kh.x, kh.y, 640, 50, 'Sine.easeInOut'));
    f.sfx('punch', 0.4);
    f.puff(sh.x, sh.y, 5, { where: 'field' }); f.puff(kh.x, kh.y, 5, { where: 'field' });
    const dir = sh.x < kh.x ? 1 : -1;
    f.act(s2, 'sonic_ready', dir as 1 | -1); f.act(k2, 'knuckles_idle', -dir as 1 | -1);
    race = [s2, k2];
  },
  async outro(f) {
    const [s, k] = race!, d = s.x < k.x ? 1 : -1;
    f.look({ x: (s.x + k.x) / 2, y: 160 }, 1.7, 500);
    await f.wait(260);
    f.bg(() => f.hop(s, 12));
    await f.say('sonic', 'smug', 'I hit him *first*.', { ms: 1050 });
    f.act(k, 'knx_taunt', -d as 1 | -1); f.bg(() => f.hop(k, 16));
    await f.say('knuckles', 'angry', 'No, *I* did!', { right: true, ms: 900 });
    f.bg(() => f.hop(s, 18)); await f.say('sonic', 'angry', '*Me!*', { ms: 380 });
    f.bg(() => f.hop(k, 20)); await f.say('knuckles', 'angry', '*ME!*', { right: true, ms: 380 });
    f.hush();
    // allebei beledigd de andere kant op
    f.act(s, 'sonic_ready', -d as 1 | -1); f.act(k, 'knuckles_idle', d as 1 | -1);
    f.sfx('errorclick', 0.4); f.emote(s, '...', 800); f.emote(k, '...', 800);
    await f.wait(900);
  },
};
let race: [Spr, Spr] | undefined;

// ------------------------------------------------------------------------------------------ Sonic + Amy

/** Hammer Launch: Amy wil een knuffel, Sonic rent weg, en voor ze het weet slaat ze hem de lucht in. */
export const hammerLaunch: FilmScript = {
  async play(f, strike) {
    await f.wipe('amy', 'sonic', () => { f.hideHeroes(); f.stripes('amy'); const im = f.img('filmart', 'beach_hug', W / 2, 98, 3, 'film', 63); f.bg(() => f.tween(im, { scale: 3.15, duration: 2400 })); });
    await f.say('amy', null, 'Just you and me, Sonic! So *romantic*!', { voice: 'amywohoo', ms: 1900 });
    f.cut(); f.stripes('sonic'); f.focusLines({ x: 240, y: 110 }, 0xffffff, 0.25, 130);
    const face = f.img('filmart', 'face_sonic_sweat', W / 2, 136, 4, 'film', 66);
    f.punch(1.15); f.frame((_, t) => face.setX(W / 2 + Math.round(Math.sin(t / 30) * 2)));
    await f.say('sonic', null, 'Uh... do I get a *say* in this?', { ms: 1500 });
    await f.titleCard('sonic', 'amy', 'HAMMER LAUNCH!', f.parts, () => { f.wide(); f.cam.snap(); });

    // --- rennen!
    const s = f.spr('sonic_run', 60, 200, { field: true, rate: 1.4, depth: 11 }), a = f.spr('amy_sprint', -40, 204, { field: true, depth: 10, rate: 1.2 });
    const hearts = f.every(110, () => { const h = f.still('afx_heart', a.x - 10, a.y - rnd(30, 70), 1, 'field'); f.bg(async () => { await f.tween(h, { y: h.y - 24, alpha: 0, duration: 520 }); f.drop(h); }); });
    const dust = f.every(80, () => { f.puff(s.x, s.y, 1, { where: 'field' }); });
    f.sfx('dash', 0.6);
    const lap = async (x: number, y: number, dir: 1 | -1, ms: number) => {
      f.act(s, 'sonic_run', dir, { rate: 1.5 }); f.act(a, 'amy_sprint', dir, { rate: 1.3 });
      await f.all(f.tween(s, { x, y, duration: ms }), f.tween(a, { x: x - dir * 76, y: y + 3, duration: ms }));
    };
    await lap(480, 204, 1, 620);
    // langs de vijanden, die er niks van snappen
    const st = f.foes.map((_, i) => f.foe(i));
    st.forEach(x => f.emote(x, '?', 900));
    s.setY(150); a.setY(153); a.setX(560);
    await lap(20, 150, -1, 640);
    s.setY(202); a.setY(205); a.setX(-50);
    await lap(190, 204, 1, 360);
    dust(); hearts();
    // Sonic remt, krult zich op en hoopt dat ze hem niet ziet
    f.foesBack(...st);
    f.puff(s.x + 16, s.y, 8, { where: 'field', dir: 1, r: 34 }); f.sfx('whoosh', 0.5);
    f.look({ x: 165, y: 160 }, 1.8, 380);
    f.act(s, 'sonic_ball', 1, { hold: true });
    const shiver = f.frame((_, t) => s.setX(190 + Math.sin(t / 18) * 1.5));
    f.act(a, 'amy_landing', 1); await f.tween(a, { x: 138, duration: 220, ease: 'Quad.easeOut' });
    f.emote(s, 'sweat', 420);
    await f.wait(420);
    f.act(a, 'amy_wink', 1); f.emote(a, '!', 420);
    await f.say('amy', 'happy', 'A *ball*? What a great idea!', { ms: 1250 });
    f.act(a, 'amy_biglift', 1, { rate: 1.4 }); f.sfx('confirm2', 0.7);
    f.fx('sparkle', a.x - 14, a.y - 92, { field: true, scale: 2 });
    f.emote(s, '!', 360);
    await f.say('sonic', 'sad', 'Wait, Amy, *NO*-', { ms: 720 });
    f.hush();
    // twee keer rond met de grote hamer, en dan vol erop
    f.act(a, 'amy_bigspin', 1, { loop: true, rate: 1.3 });
    for (let i = 0; i < 3; i++) { f.sfx('whoosh', 0.5 + i * 0.15, 1 + i * 0.12); f.shake(80, 0.002 + i * 0.002); await f.wait(210); }
    shiver();
    await f.impact([a, s], { x: s.x - 10, y: s.y - 22 }, [PINK, BLUE], 280);
    f.sfx('rocketup', 0.9); f.shake(260, 0.012); f.voice('ko_sonic');
    f.act(a, 'film_amy_cheer', 1);
    f.act(s, 'teamsonic_flare');
    f.spray(s.x, s.y - 20, 'heart', 10, 60);
    f.wide(260);
    await f.dash(s, 250, -60, 300, PINK, 'Quad.easeIn');

    // --- in de lucht: stiekem vindt hij het geweldig
    f.cut(); f.flash(150);
    const sky = f.sky(0.95);
    f.bg(() => sky.to(0.08, 1500, 'Sine.easeOut'));
    const wind = f.wind(90, 18);
    const s2 = f.spr('teamsonic_flare', W / 2, H + 90, { scale: 3 }), tr = f.trail(s2, PINK, 30);
    const ht = f.every(90, () => { const h = f.still('afx_heart', s2.x + rnd(-24, 24), s2.y, 2); f.bg(async () => { await f.tween(h, { y: h.y + 120, alpha: 0, duration: 520 }); f.drop(h); }); });
    f.sfx('whoosh', 0.8);
    await f.tween(s2, { y: 180, duration: 620, ease: 'Quad.easeOut' });
    await f.wait(380);
    tr(); wind(); ht();
    f.act(s2, 'sonic_updraft', 1, { rate: 0.8 });
    await f.tween(s2, { y: 150, duration: 420, ease: 'Sine.easeOut' });
    f.act(s2, 'sonic_fall');
    const float = f.frame((_, t) => s2.setY(158 + Math.sin(t / 200) * 5));
    f.look({ x: 0, y: 0 }, 1);
    await f.say('sonic', 'happy', "...Okay, that's actually *awesome*!", { ms: 1400 });
    f.hush(); float();
    f.act(s2, 'teamsonic_dive', 1); f.bg(() => sky.to(1, 560, 'Quad.easeIn')); f.wind(-90, 10, 0xffffff, 0.8);
    f.sfx('dash', 0.9);
    await f.tween(s2, { y: 130, duration: 160 });
    await f.tween(s2, { y: H + 130, duration: 300, ease: 'Quad.easeIn' });

    // --- tegelijk: hij van boven, zij met de hamer
    f.cut(); f.flash(120);
    f.wide(); f.cam.snap();
    const foe = f.foe(0), p = mid(foe);
    const a3 = f.spr('amy_leap', 130, 206, { field: true, depth: 13 });
    f.emote(foe, '!', 300);
    f.sfx('jump', 0.8);
    f.look({ x: p.x - 20, y: p.y - 10 }, 1.7, 480);
    const s3 = f.spr('teamsonic_fireball', p.x + 150, -50, { field: true, depth: 12, dir: -1 });
    f.bg(async () => { await f.wait(190); f.act(a3, 'amy_bigspin', 1, { loop: true, rate: 1.5 }); });
    await f.arc(a3, p.x - 58, p.y - 8, 440, 70, 'Sine.easeInOut');
    f.act(a3, 'amy_bigslam', 1, { once: true, rate: 1.3 });
    f.bg(() => f.dash(s3, p.x + 22, p.y + 22, 210, BLUE, 'Quad.easeIn'));
    await f.tween(a3, { y: foe.y, duration: 200, ease: 'Quad.easeIn' });
    await f.impact([a3, s3, foe], p, [PINK, BLUE], 300);
    f.foesBack(foe);
    f.boom(p, [PINK, BLUE], { size: 1.2 });
    f.fx('afx_quake', p.x, foe.y + 4, { field: true, ground: true, scale: 2, depth: 16 });
    f.spray(p.x, p.y, 'heart', 14, 96);
    strike();
    f.act(s3, 'sonic_balldown', -1);
    f.wide(500);
    const sh = f.hero('sonic').home, ah = f.hero('amy').home;
    f.act(a3, 'amy_airturn', -1);
    await f.all(f.arc(s3, sh.x, sh.y, 640, 80, 'Sine.easeInOut'), f.arc(a3, ah.x, ah.y, 640, 60, 'Sine.easeInOut'));
    f.puff(sh.x, sh.y, 5, { where: 'field' });
    const d = sh.x < ah.x ? 1 : -1;
    f.act(s3, 'sonic_victory', 1); f.act(a3, 'amy_victory', -d as 1 | -1);
    hug = [s3, a3];
  },
  async outro(f) {
    const [s, a] = hug!, d = (s.x < a.x ? -1 : 1) as 1 | -1;
    f.look({ x: (s.x + a.x) / 2, y: 160 }, 1.7, 450);
    await f.say('amy', 'happy', 'We did it! Come *here*, you!', { voice: 'amywohoo', ms: 1150, right: true });
    f.hush(); f.emote(s, '!', 260);
    f.act(a, 'amy_sprint', d, { rate: 1.3 });
    f.bg(() => f.tween(a, { x: s.x - d * 10, duration: 300, ease: 'Quad.easeIn' }));
    await f.wait(230);
    // weg is hij: ze knuffelt alleen nog zijn stofwolk
    const ghost = f.img(s.texture.key, s.frame.name as string, s.x, s.y, 2, 'field', 9).setOrigin(0.5, 1).setFlipX(s.flipX).setTint(BLUE).setAlpha(0.7);
    f.act(s, 'sonic_run', -1, { rate: 1.8 }); f.sfx('dash', 1); f.puff(s.x, s.y, 10, { where: 'field', r: 40 });
    f.bg(() => f.dash(s, -70, s.y, 240, BLUE, 'Quad.easeIn'));
    await f.wait(90);
    f.act(a, 'amy_hug', d); f.bg(() => f.tween(ghost, { alpha: 0, duration: 520 }));
    f.emote(a, 'heart', 420);
    await f.wait(640);
    f.emote(a, '?', 420);
    await f.wait(480);
    f.act(a, 'amy_tired', d);
    await f.say('amy', 'angry', '*SONIC!!* Get back here!', { ms: 1250, right: true });
  },
};
let hug: [Spr, Spr] | undefined;

// ------------------------------------------------------------------------------------------ Sonic + Cream

/** Cheese Dash: Cream en Cheese mogen meerennen met hun held. Bijhouden is het probleem, beleefd zijn nooit. */
export const cheeseDash: FilmScript = {
  async play(f, strike) {
    await f.wipe('cream', 'sonic', () => { f.hideHeroes(); f.story('cream_wow', { ms: 2300 }); });
    await f.say('cream', null, 'May we run with you, *Mr. Sonic*?', { voice: 'chaohappy', ms: 1850 });
    // Sonic zet af, recht langs de camera
    f.cut();
    const bg = f.img('filmart', 'run_0', W / 2, 130, 3, 'film', 62);
    await f.say('sonic', 'smug', 'Sure! Just try to *keep up*!', { ms: 1150 });
    f.hush();
    f.sfx('spinrelease', 0.8);
    for (let i = 1; i <= 7; i++) { bg.setFrame(`run_${i}`); if (i === 4) { f.sfx('dash', 0.9); f.shake(120, 0.006); } await f.wait(i > 5 ? 110 : 75); }
    f.flash(120);
    f.cut(); f.story('cream_wave', { ms: 1700 });
    await f.say('cream', null, 'Eep! Please *wait* for us!', { ms: 1350 });
    let land!: { v: number };
    await f.titleCard('sonic', 'cream', 'CHEESE DASH!', f.parts, () => { land = f.forest(0.7); });

    // --- met z'n drieën over de heuvels
    const w = f.wind(180, 40, 0xffffff, 0.4);
    const s = f.spr('sonic_run', -60, onGrass(), { scale: 3, depth: 67, rate: 1.3 }), c = f.spr('cream_fly', -160, 180, { scale: 3, depth: 66, rate: 1.4 });
    const ch = f.spr('chz_fly', -200, 120, { scale: 3, depth: 68 });
    f.every(90, () => f.puff(s.x - 30, onGrass(), 1, { dir: -1 }));
    f.bg(() => f.tween(s, { x: 320, duration: 620, ease: 'Quad.easeOut' }));
    f.bg(() => f.tween(c, { x: 130, duration: 1000, ease: 'Sine.easeOut' }));
    await f.tween(ch, { x: 60, duration: 1100, ease: 'Sine.easeOut' });
    f.sfx('creamfly', 0.6); f.emote(c, 'sweat', 420); f.emote(ch, 'sweat', 420);
    await f.wait(420);
    // Cheese heeft het gehad en gaat op Sonic zijn hoofd zitten
    f.sfx('cheese', 0.8); f.act(ch, 'chz_spin');
    await f.arc(ch, s.x + 4, s.y - 96, 520, 60, 'Sine.easeInOut');
    f.act(ch, 'chz_cheer');
    const ride = f.frame((_, t) => ch.setPosition(s.x + 4, s.y - 92 + Math.abs(Math.sin(t / 70)) * -5));
    f.emote(s, '?', 520); f.voice('chaohappy');
    await f.wait(620);
    await f.say('sonic', 'happy', 'Heh! *Hold on tight*, little guy!', { ms: 1350 });
    f.hush();
    // Cream geeft alles, en dan gaat het hard
    f.act(c, 'cream_spin', 1, { rate: 1.5 }); f.sfx('spindash', 0.9);
    f.bg(() => f.tween(land, { v: 2.3, duration: 500 }));
    w(); f.wind(180, 12, 0xffffff, 0.7);
    f.trail(s, BLUE, 24); f.trail(c, ORANGE, 24);
    f.act(s, 'teamsonic_boost');
    f.focusLines({ x: 320, y: 170 }, 0xffffff, 0.3, 150);
    await f.tween(c, { x: 210, y: 210, duration: 420, ease: 'Quad.easeOut' });
    f.ring(s.x, s.y - 40, SKY, 200, 420, 'film'); f.shake(160, 0.007); f.sfx('bigexplosion', 0.35);
    await f.wait(380);
    await f.tween([s, c], { x: '+=420', duration: 320, ease: 'Quad.easeIn' });
    ride();

    // --- het veld op, nog midden in hun sprint: Cheese op Sonics hoofd en Cream vlak achter hem
    f.cut(); f.flash(120);
    f.wide(); f.cam.snap();
    const foe = f.foe(0), p = mid(foe), hx = { x: foe.x, y: foe.y };
    const b = f.spr('teamsonic_boost', -30, 206, { field: true, depth: 13 }), cr = f.spr('cream_spin', -86, 206, { field: true, depth: 12.5, rate: 1.5 }), z = f.spr('chz_cheer', 0, 0, { field: true, depth: 14 });
    const hold = f.frame((_, t) => z.setPosition(b.x + 3, b.y - 60 - Math.abs(Math.sin(t / 60)) * 4)); z.setPosition(b.x + 3, b.y - 60);
    f.trail(b, BLUE, 20); f.trail(z, SKY, 20); const heat = f.trail(cr, ORANGE, 24);
    const dirt = f.every(45, () => f.puff(b.x - 24, b.y, 1, { where: 'field', dir: -1 }));
    f.look({ x: 180, y: 150 }, 1.45, 500); f.sfx('dash', 0.9);
    await f.all(f.tween(b, { x: 190, duration: 460, ease: 'Sine.easeOut' }), f.tween(cr, { x: 128, duration: 500, ease: 'Sine.easeOut' }));
    dirt(); heat(); hold();
    f.emote(foe, '!', 300);
    // Cream laat los en vliegt omhoog; Sonic springt af en rolt zich pas in de lucht op
    f.act(cr, 'crm_flap', 1, { rate: 1.2 }); f.bg(() => f.tween(cr, { x: 112, y: 132, duration: 620, ease: 'Sine.easeOut' }));
    f.puff(b.x, b.y, 8, { where: 'field', r: 34 }); f.sfx('jump', 0.8); f.sfx('cheese', 0.7);
    f.act(b, 'sonic_jumpup', 1, { once: true, rate: 1.5 }); f.act(z, 'chz_spin', 1);
    f.bg(() => f.arc(z, 236, 92, 340, 34, 'Sine.easeOut'));
    await f.arc(b, 222, 140, 340, 34, 'Sine.easeOut');
    f.act(b, 'sonic_ball', 1); f.sfx('spindash', 0.9); f.ring(b.x, b.y - 16, BLUE, 70, 240);
    await f.wait(130);
    f.act(z, 'chz_comet', 1); z.setOrigin(0.5, 0.5);
    f.look(p, 1.5, 500);
    // dubbele spiraal naar de vijand toe
    const from = { x: b.x, y: 118 };
    await f.run(480, v => {
      const x = lerp(from.x, p.x, v), y = lerp(from.y, p.y, v), a = v * Math.PI * 5, r = 30 * Math.sin(v * Math.PI);
      z.setPosition(x, y + Math.sin(a) * r); b.setPosition(x, y + 20 - Math.sin(a) * r);
      z.setDepth(Math.cos(a) > 0 ? 14 : 12);
    }, 'Quad.easeIn');
    f.tap(foe, { n: 2, big: true });
    // Cheese blijft op zijn gezicht zitten
    f.act(z, 'chz_cheer', -1); z.setOrigin(0.5, 1); f.voice('chaohappy');
    f.bg(() => f.arc(b, p.x + 130, p.y + 10, 260, 30));
    const blind = f.frame((_, t) => { foe.setX(hx.x + Math.sin(t / 34) * 5); z.setPosition(foe.x - 4, p.y + 6); });
    f.emote(foe, '?', 640);
    await f.wait(260);
    for (const [i, side] of [-1, 1, -1, 1].entries()) {
      f.sfx('dash', 0.5);
      await f.dash(b, p.x, p.y + 20, 120, BLUE, 'Quad.easeIn');
      f.tap(foe);
      await f.tween(b, { x: p.x + side * 130, y: p.y + [-40, 10, 46, -20][i], duration: 130, ease: 'Quad.easeOut' });
    }
    // Cream roept, en Cheese en Sonic worden samen één komeet
    f.bg(() => f.tween(cr, { x: 176, y: 128, duration: 400, ease: 'Sine.easeOut' }));
    f.look({ x: 230, y: 110 }, 1.4, 360);
    await f.say('cream', 'happy', 'Cheese, Mr. Sonic... *together!*', { ms: 1150 });
    f.hush(); blind(); foe.setX(hx.x);
    const top = { x: 190, y: 34 };
    f.act(z, 'chz_spin'); z.setOrigin(0.5, 0.5); f.act(b, 'sonic_ball');
    await f.all(f.arc(z, top.x, top.y, 300, 20), f.arc(b, top.x, top.y + 20, 300, 20));
    f.ring(top.x, top.y, SKY, 120, 320); f.sfx('emeraldget', 0.5);
    z.setVisible(false); f.act(b, 'teamsonic_swirl');
    const comet = f.spr('chz_slant', top.x, top.y, { field: true, ground: false, scale: 3.4, depth: 14, rate: 1.4 });
    b.setScale(2.2).setDepth(13.5).setPosition(top.x + 6, top.y + 30);
    f.trail(comet, SKY, 26, 0.4);
    await f.wait(200);
    f.sfx('rocketup', 0.8); f.look(p, 1.6, 260);
    f.hitsDone();
    await f.all(f.tween(comet, { x: p.x - 10, y: p.y - 10, duration: 260, ease: 'Quad.easeIn' }), f.tween(b, { x: p.x - 4, y: p.y + 24, duration: 260, ease: 'Quad.easeIn' }));
    await f.impact([b, foe], p, [SKY, BLUE], 240);
    f.foesBack(foe); f.drop(comet);
    f.boom(p, [SKY, BLUE], { size: 1.2, anim: 'sbfx_kboom' });
    f.fx('omo_burst', p.x, p.y, { field: true, scale: 3 });
    strike();
    z.setVisible(true).setPosition(p.x, p.y - 40).setOrigin(0.5, 1); f.act(z, 'chz_fly', -1);
    f.act(b, 'sonic_balldown', -1); b.setScale(2);
    f.wide(500);
    const sh = f.hero('sonic').home, chm = f.hero('cream').home;
    f.act(cr, 'cream_fly', -1);
    await f.all(f.arc(b, sh.x, sh.y, 620, 70, 'Sine.easeInOut'), f.tween(cr, { x: chm.x, y: chm.y, duration: 620, ease: 'Sine.easeInOut' }), f.tween(z, { x: chm.x + 26, y: chm.y - 46, duration: 700, ease: 'Sine.easeInOut' }));
    f.act(b, 'sonic_victory', 1); f.act(cr, 'cream_victory', 1); f.act(z, 'chz_cheer', 1);
  },
  async outro(f) {
    await f.wait(350);
    // zo hoort dat: netjes bedanken
    await f.wipe('cream', 'sonic', () => f.story('cream_thanks', { ms: 2200 }));
    await f.say('cream', null, 'Thank you *very much*, Mr. Sonic!', { voice: 'chaohappy', ms: 1500 });
    await f.say('sonic', null, 'Heh... what a *polite* kid.', { ms: 1250 });
    f.hush();
  },
};
