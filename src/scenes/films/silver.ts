// ---------------------------------------------------------------------------
// De films van Silver. Hij raakt nooit iemand aan: zijn krachten tillen alles op (een groenblauwe gloed), en iedereen houdt zijn eigen sprites.
// Wie hij is: hij komt uit een verwoeste toekomst, is bloedserieus, en kent de gewone leuke dingen van nu niet.
// Posities op het veld: helden rond (86,198) en (174,208), vijanden rond (296,114) en (380,122); y = de voeten.
// ---------------------------------------------------------------------------
import { KIT, text } from '../uiKit';
import { H, W, lerp, mid, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const TEAL = 0x40f0d8, BLUE = 0x3a6aff, GOLD = 0xffe14a, WHITE = 0xffffff;
const SET = 62, CAST = 66;

/** Silver houdt dit vast: een gloed eromheen die meebeweegt. Geeft een functie om los te laten. */
function held(f: Film, s: Spr, where: 'field' | 'film', k = 1.16) {
  const g = f.add(f.scene.add.sprite(s.x, s.y, s.texture.key, s.frame.name).setTintFill(TEAL), where);
  const stop = f.frame((_, t) => {
    if (!s.active) return;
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
    const silver = f.spr('silver_idle', 120, 214, { scale: 3 }), sonic = f.spr('sonic_idle', 344, 214, { scale: 3, dir: -1 });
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

// ------------------------------------------------------------------------------------------ Silver + de rest (TIJDELIJK)
/**
 * De andere duo's van Silver hebben nog geen eigen verhaal. Tot die tijd doen ze iets korts zonder tekst: Silver laat rotsen zweven, en zijn
 * teamgenoot slaat ze weg. De laatste is de grootste. (De ideeën voor de echte films staan in docs/design/silver.md.)
 */
const BAT: Record<string, { title: string; color: number; swings: Array<[anim: string, at: number]>; last: [string, number] }> = {
  tails: { title: 'SCRAP CANNON!', color: 0xffa030, swings: [['tails_jab', 110], ['tails_swing2', 190], ['tails_hook2', 190]], last: ['tails_cyclone', 220] },
  knuckles: { title: 'METEOR PUNCH!', color: 0xff3a2a, swings: [['knx_straight', 90], ['knx_hook', 140], ['knx_upper', 170]], last: ['knuckles_heavypunch', 220] },
  amy: { title: 'HOME RUN!', color: 0xff6fb5, swings: [['amy_upswing', 220], ['amy_crush', 230], ['amy_upswing', 220]], last: ['amy_bigslam', 250] },
  shadow: { title: 'LONE WOLF!', color: 0xe8203a, swings: [['shadow_chop', 110], ['shadow_kick', 130], ['shadow_backkick', 170]], last: ['shd_rocket', 130] },
};
let batter: Spr | undefined;
function batFilm(id: string): FilmScript {
  const B = BAT[id];
  return {
    async play(f, strike) {
      f.hideHeroes();
      f.cast('silver', 'silver_idle', { depth: 11 }); f.cast(id, `${id}_idle`, { depth: 11 });
      let me!: Spr, mate!: Spr, st!: Spr[];
      await f.titleCard(id, 'silver', B.title, f.parts, () => {
        f.hideHeroes(); f.wide(); f.cam.snap();
        me = f.cast('silver', 'slv_gatherloop', { depth: 11 }); mate = f.cast(id, `${id}_idle`, { depth: 12 }); st = f.foes.map((_, i) => f.foe(i));
      });
      const glow = held(f, me, 'field', 1.12), home = st.map(x => x.x), tee = { x: mate.x + 30, y: mate.y - 34 };
      f.sfx('rocketup', 0.6); f.shake(260, 0.004);
      // de rotsen komen uit de grond en wachten op hun beurt
      const rocks = [0, 1, 2, 3].map(i => { const r = new Bumper(f, { x: me.x + (i - 1.5) * 26, y: me.y - 92 - (i % 2) * 12 }, 'field', { x: me.x + (i - 1.5) * 20, y: 250 }, i === 3 ? 2.2 : 1, 13); r.hang(340, i * 60); return r; });
      await f.wait(560);
      for (const [i, r] of rocks.entries()) {
        const big = i === 3, [anim, at] = big ? B.last : B.swings[i], foe = st[big ? 0 : i % st.length], m = mid(foe);
        f.act(me, big ? 'slv_focus' : 'slv_push', mate.x >= me.x ? 1 : -1);
        if (big) { f.look({ x: (tee.x + m.x) / 2, y: 130 }, 1.35, 320); f.sfx('beamcharge', 0.6, 1.3); }
        await r.move(tee.x, tee.y - (big ? 10 : 0), big ? 420 : 150, 'Quad.easeOut');
        f.act(mate, anim, 1, { once: true });
        await f.wait(at);
        r.bump(B.color); f.fx('fx_burst', tee.x, tee.y, { field: true, scale: big ? 2 : 1.1 });
        f.sfx('punch', 0.7, 0.9 + i * 0.1); f.shake(90, big ? 0.01 : 0.005);
        const tail = f.trail(r.s, TEAL, 14, 0.5, 200);
        await f.tween(r.s, { x: m.x, y: m.y, rotation: 9, duration: big ? 150 : 120, ease: 'Quad.easeIn' });
        tail();
        if (!big) { f.tap(foe, { big: true, burst: 'kfx_boom' }); foe.setX(home[i % st.length] + 6); r.break(); await f.wait(50); foe.setX(home[i % st.length]); continue; }
        f.hitsDone();
        await f.impact([mate, ...st], m, [B.color, TEAL]);
        f.foesBack(...st); r.break(); glow();
        f.boom(m, [B.color, TEAL], { size: 1.2 });
        strike();
        f.act(me, 'slv_pose', 1); batter = mate;
      }
      await f.wait(260);
    },
    async second(f, strike) {
      // een brokstuk vliegt door naar de tweede
      const a = mid(f.foes[0]), b = mid(f.foes[1]), r = f.spr('dbr_big', a.x, a.y, { field: true, ground: false, scale: 1.3, depth: 13 });
      held(f, r, 'field', 1.2);
      await f.tween(r, { x: b.x, y: b.y, rotation: 6, duration: 130, ease: 'Quad.easeIn' });
      f.drop(r);
      f.boom(b, [TEAL, B.color], { size: 0.9 });
      strike();
    },
    async outro(f) {
      f.wide(260);
      if (batter?.active) f.act(batter, `${id}_victory`, 1, { once: true });
      await f.wait(700);
    },
  };
}
/** Flower Orbit (tijdelijk): Cream en Silver zweven even in een kring van rotsen en hartjes. */
const flowerOrbit: FilmScript = {
  async play(f) {
    f.hideHeroes();
    f.cast('silver', 'silver_idle', { depth: 11 }); f.cast('cream', 'cream_idle', { depth: 11 });
    let me!: Spr, cr!: Spr;
    await f.titleCard('cream', 'silver', 'FLOWER ORBIT!', f.parts, () => { f.hideHeroes(); f.wide(); f.cam.snap(); me = f.cast('silver', 'slv_gatherloop', { depth: 11 }); cr = f.cast('cream', 'crm_flap', { depth: 11 }); });
    held(f, me, 'field', 1.12); held(f, cr, 'field', 1.14);
    const c = { x: (me.x + cr.x) / 2, y: (me.y + cr.y) / 2 - 40 }, from = [me, cr].map(x => x.y);
    f.look({ x: c.x, y: c.y + 20 }, 1.5, 420);
    f.sfx('rocketup', 0.5, 1.3); f.sfx('heal1', 0.6);
    const ring = Array.from({ length: 10 }, (_, i) => i % 2 ? f.spr('dbr_rock', c.x, c.y, { field: true, ground: false, scale: 1.1 }) : f.still('afx_heart', c.x, c.y, 2, 'field')), love = f.every(240, () => { f.spray(c.x, c.y, 'heart', 5, 70); f.sfx('ringchime', 0.25, 1.3); });
    await f.run(1900, v => {
      const r = Math.sin(v * Math.PI) * 92 + 10, a = v * 11;
      ring.forEach((x, i) => { const b = a + (i / ring.length) * 6.283; x.setPosition(c.x + Math.cos(b) * r, c.y + Math.sin(b) * r * 0.42).setDepth(Math.sin(b) > 0 ? 14 : 9); });
      [me, cr].forEach((x, i) => x.setY(from[i] - Math.sin(v * Math.PI) * 26));
    });
    love(); f.drop(...ring);
    f.act(cr, 'cream_victory', 1, { once: true }); f.act(me, 'slv_pose', 1);
    f.ring(c.x, c.y, TEAL, 190, 420); f.spray(c.x, c.y, 'heart', 14, 110); f.sfx('shield', 0.7);
    await f.wait(760);
  },
};
export const SILVER_FILMS: Record<string, FilmScript> = { psychoPinball, scrapCannon: batFilm('tails'), meteorPunch: batFilm('knuckles'), homeRun: batFilm('amy'), loneSilver: batFilm('shadow'), flowerOrbit };
