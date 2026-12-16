// ---------------------------------------------------------------------------
// De films van Tails met Knuckles, Amy en Cream. Tails vliegt, en wie er aan hem hangt bepaalt hoe dat afloopt.
// ---------------------------------------------------------------------------
import { H, W, lerp, mid, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const ORANGE = 0xffa030, RED = 0xff3a2a, PINK = 0xff6fb5, SKY = 0x7ae0ff, CREAM = 0xffd9a0;

/** Tails draagt iemand: die hangt onder hem en zwaait mee. Geeft een functie terug om los te laten. */
function carry(f: Film, t: Spr, s: Spr, dy: number, at: () => Pt, sway = 5) {
  return f.frame((_, ms) => {
    const p = at(), d = Math.sin(ms / 150) * sway;
    t.setPosition(p.x, p.y + d); s.setPosition(p.x + Math.sin(ms / 260) * 3, p.y + dy + d);
  });
}

/** Vuurwolkjes om iemand die als een meteoor naar beneden komt. */
function blaze(f: Film, s: Spr, k: number) {
  return f.every(45, () => {
    const a = s.rotation, dx = Math.cos(a), dy = Math.sin(a), side = rnd(-16, 16) * k, front = rnd(4, 16) * k;
    f.fx('kfx_boom', s.x + dx * front - dy * side, s.y + dy * front + dx * side, { field: s.depth < 30, scale: k * rnd(0.5, 0.8), rate: 1.6, depth: s.depth + (Math.random() < 0.6 ? 0.1 : -0.1) });
  });
}

// ------------------------------------------------------------------------------------------ Tails + Knuckles

/** Sky Drop: Knuckles wil niet vallen. Tails laat hem precies op het goede moment vallen. */
export const skyDrop: FilmScript = {
  async play(f, strike) {
    await f.wipe('tails', 'knuckles', () => { f.hideHeroes(); f.story('tails_wait', { ms: 2000 }); });
    await f.say('tails', null, 'Grab my hands, Knuckles! *Up we go!*', { ms: 1700 });
    f.cut(); f.stripes('knuckles'); f.focusLines({ x: 240, y: 110 }, 0xffffff, 0.25, 130);
    f.img('filmart', 'face_knux_fist', W / 2, 136, 4, 'film', 66); f.punch(1.15);
    await f.say('knuckles', null, 'Fine. But do *NOT* drop me.', { voice: 'ko_knuckles', ms: 1400 });
    let sky!: ReturnType<Film['sky']>;
    await f.titleCard('tails', 'knuckles', 'SKY DROP!', f.parts, () => { sky = f.sky(0.98); });

    // --- omhoog, met heel veel moeite
    const at = { x: W / 2, y: 330 };
    const k = f.spr('knx_jump', at.x, at.y, { scale: 3, hold: true, depth: 65 }), t = f.spr('teamtails_carry', at.x, at.y, { scale: 3, rate: 1.8 });
    const stop = carry(f, t, k, 96, () => at, 7);
    f.sfx('creamfly', 0.7);
    f.bg(() => sky.to(0.72, 2600, 'Sine.easeInOut'));
    await f.tween(at, { y: 128, duration: 900, ease: 'Sine.easeOut' });
    const sweat = f.every(420, () => f.emote(t, 'sweat', 380));
    f.bg(() => f.tween(at, { y: 146, duration: 600, yoyo: true, ease: 'Sine.easeInOut' }));
    await f.say('tails', 'sad', 'Ngh... why are you so *HEAVY*?!', { ms: 1400 });
    await f.say('knuckles', 'angry', "It's all *MUSCLE!* Now *higher!*", { right: true, ms: 1250, voice: 'knucklesha' });
    f.hush(); sweat();
    const wind = f.wind(90, 24);
    f.bg(() => f.tween(at, { y: 112, duration: 500 }));
    await sky.to(0.08, 900, 'Sine.easeInOut');
    wind();

    // --- Tails zoekt de zwakke plek
    await f.wipe('tails', 'knuckles', () => { f.look(mid(f.foes[0]), 2.3); f.cam.snap(); });
    const p = mid(f.foes[0]);
    const scope = f.add(f.scene.add.graphics().setDepth(27), 'field');
    let lock = 0;
    f.frame((_, ms) => {
      const r = lerp(52, 22, lock), x = p.x + Math.sin(ms / 210) * 26 * (1 - lock), y = p.y + Math.cos(ms / 160) * 14 * (1 - lock), c = lock > 0.95 ? 0xff3a2a : 0x50f8f8;
      scope.clear().lineStyle(2, c).strokeCircle(x, y, r).lineStyle(1, c);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + ms / 600; scope.lineBetween(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8)); }
    });
    const beep = f.every(130, () => f.sfx('cursormove', 0.4, 1.4));
    await f.say('tails', 'normal', 'Scanning... scanning...', { ms: 750 });
    await f.run(260, v => { lock = v; });
    beep(); f.sfx('confirm2', 0.8); f.flash(90, 0xff3a2a, 0.35);
    await f.say('tails', 'happy', 'Weak spot: *right there!*', { voice: 'tailshehe', ms: 950 });

    // --- en dan laat hij los
    f.cut();
    const sky2 = f.sky(0.08), at2 = { x: W / 2, y: 112 };
    const k2 = f.spr('knx_jump', 0, 0, { scale: 3, hold: true, depth: 65 }), t2 = f.spr('teamtails_carry', 0, 0, { scale: 3 });
    const stop2 = carry(f, t2, k2, 96, () => at2); stop();
    await f.say('tails', 'happy', 'Okay! *Dropping* you now!', { ms: 1000 });
    f.emote(k2, '!', 400);
    await f.say('knuckles', 'sad', 'Wait, *WHAT?!* I said do NOT-', { right: true, ms: 850 });
    f.hush(); stop2();
    f.act(t2, 'tails_cheer', 1, { once: true });
    f.act(k2, 'knx_fall', 1, { rate: 2 }); f.voice('ko_knuckles'); f.sfx('mapmove', 0.5);
    f.wind(-90, 12, 0xffffff, 0.8);
    f.bg(() => f.tween(t2, { y: -60, duration: 420, ease: 'Quad.easeIn' }));
    f.bg(() => sky2.to(0.8, 1500, 'Quad.easeIn'));
    await f.tween(k2, { y: 170, duration: 420, ease: 'Sine.easeOut' });
    await f.wait(260);
    // van schrik naar woede: hij vliegt in brand
    await f.say('knuckles', 'angry', 'Oh, someone is gonna *PAY* for this!', { ms: 1000,  });
    f.hush();
    k2.setOrigin(0.5, 0.5).setPosition(W / 2, 130).setRotation(Math.PI / 2);
    f.act(k2, 'knx_fireglide', 1); f.trail(k2, 0xff7a20, 24);
    f.flash(110, 0xffa030, 0.7); f.sfx('explosion', 0.6); f.punch(1.15);
    f.focusLines({ x: W / 2, y: 190 }, 0xffe0a0, 0.45, 90);
    blaze(f, k2, 3);
    await f.wait(420);
    await f.tween(k2, { y: H + 120, duration: 260, ease: 'Quad.easeIn' });

    // --- inslag: de grond in, en er van onderen weer uit
    f.cut(); f.flash(110);
    f.wide(); f.cam.snap();
    const foe = f.foe(0), gy = foe.y, home = foe.x;
    f.emote(foe, '!', 260);
    f.look({ x: p.x, y: p.y }, 1.7, 300);
    const m = f.spr('knx_fireglide', p.x - 150, -70, { field: true, ground: false, rot: 0.75, depth: 14 });
    f.trail(m, 0xff7a20, 20); const fire = blaze(f, m, 2);
    await f.wait(120);
    await f.tween(m, { x: p.x - 8, y: p.y + 10, duration: 230, ease: 'Quad.easeIn' });
    f.tap(foe, { big: true, sound: 'explosion' }); f.hit(4);
    fire(); f.drop(m); f.shake(240, 0.012); f.puff(p.x, gy, 10, { where: 'field', r: 56 });
    f.fx('kfx_rubble', p.x, gy - 14, { field: true, scale: 2 });
    f.sfx('rockethit', 0.6);
    const rumble = f.frame((_, ms) => foe.setX(home + Math.sin(ms / 20) * 2));
    f.emote(foe, '?', 520);
    const dirt = f.every(90, () => { f.fx('kfx_dirt', p.x + rnd(-34, 34), gy - 4, { field: true, scale: 2, depth: 13 }); f.shake(80, 0.003); f.sfx('punch', 0.25, 0.7); });
    await f.wait(620);
    dirt(); rumble(); foe.setX(home);
    const up = f.spr('knx_erupt', p.x - 12, gy + 4, { field: true, depth: 14, rate: 1.5, once: true });
    f.fx('kfx_rubble', p.x, gy - 20, { field: true, scale: 2.6 });
    await f.wait(110);
    f.bg(() => f.tween(up, { y: gy - 26, duration: 160, ease: 'Quad.easeOut' }));
    f.bg(() => f.tween(foe, { y: gy - 46, duration: 160, ease: 'Quad.easeOut' }));
    f.hitsDone();
    await f.wait(90);
    await f.impact([up, foe], { x: p.x, y: p.y - 20 }, [RED, ORANGE], 280);
    f.foesBack(foe);
    f.boom(p, [RED, ORANGE], { size: 1.25 });
    strike();
    const kh = f.hero('knuckles').home;
    f.wide(500);
    f.act(up, 'knuckles_spin', -1, { rate: 1.5 });
    await f.arc(up, kh.x, kh.y, 620, 80, 'Sine.easeInOut');
    f.puff(kh.x, kh.y, 6, { where: 'field' }); f.sfx('punch', 0.4);
    f.act(up, 'knuckles_idle', 1);
    dropped = up;
  },
  async outro(f) {
    const k = dropped!, th = f.hero('tails').home, d = (k.x < th.x ? 1 : -1) as 1 | -1;
    f.look({ x: (k.x + th.x) / 2, y: 160 }, 1.7, 500);
    const t = f.spr('tails_sbfly', th.x + 40, -30, { field: true, dir: -d as 1 | -1 });
    f.sfx('creamfly', 0.5);
    await f.tween(t, { x: th.x, y: th.y, duration: 800, ease: 'Sine.easeOut' });
    f.act(t, 'tails_idle', -d as 1 | -1); f.act(k, 'knx_taunt', d);
    f.bg(() => f.hop(k, 14));
    await f.say('knuckles', 'angry', 'You *DROPPED* me!', { ms: 1100, right: d < 0 });
    f.act(t, 'teamtails_cheer', -d as 1 | -1, { loop: true }); f.bg(() => f.hop(t, 12));
    await f.say('tails', 'happy', "It's called *Sky Drop!*", { voice: 'tailshehe', ms: 1300, right: d > 0 });
    f.act(k, 'knuckles_idle', -d as 1 | -1); f.emote(k, '...', 700);
    f.hush();
    await f.wait(700);
  },
};
let dropped: Spr | undefined;

// ------------------------------------------------------------------------------------------ Tails + Amy

/** Copter Hammer: Tails is de helikopter, Amy's hamer is het rotorblad. Amy vindt het geweldig, Tails wat minder. */
export const copterHammer: FilmScript = {
  async play(f, strike) {
    await f.wipe('amy', 'tails', () => { f.hideHeroes(); f.stripes('amy'); f.img('filmart', 'face_amy_fist', W / 2, 128, 4, 'film', 66); f.punch(1.15); });
    await f.say('amy', null, 'Tails! Can you give me a *lift?*', { ms: 1450 });
    f.cut(); f.story('tails_hi', { ms: 1600 });
    await f.say('tails', null, 'Sure, Amy! Hop on!', { ms: 1150 });
    f.cut(); f.stripes('amy'); f.focusLines({ x: 200, y: 110 }, 0xffffff, 0.35, 150);
    // ze komt groot van links het beeld in, met de hamer over haar schouder
    const amy = f.img('filmart', 'face_amy_hammer', -300, 276, 4, 'film', 66).setOrigin(0, 1);
    f.sfx('whoosh', 0.7); await f.tween(amy, { x: -6, duration: 190, ease: 'Back.easeOut' }); f.sfx('confirm2', 0.7); f.shake(120, 0.006);
    await f.say('amy', null, 'Great! This is coming *too!*', { ms: 1250 });
    f.cut(); f.story('tails_wait', { ms: 900 }); f.focusLines({ x: 220, y: 100 }, 0xffffff, 0.5, 120);
    await f.say('tails', null, '*THAT?!*', { ms: 750 });
    await f.titleCard('tails', 'amy', 'COPTER HAMMER!', f.parts, () => { f.wide(); f.cam.snap(); });

    // --- opstijgen: het gaat maar net
    const at = { x: 60, y: 240 };
    const a = f.spr('amy_biglift', 0, 0, { field: true, depth: 12 }), t = f.spr('tails_sbfly', 0, 0, { field: true, depth: 13, rate: 2 });
    let spin = false;
    const hang = { v: 46 }, off = f.frame((_, ms) => { const d = Math.sin(ms / 150) * 5; t.setPosition(at.x, at.y + d); a.setPosition(at.x + Math.sin(ms / 260) * 3, at.y + hang.v + d); });
    f.sfx('creamfly', 0.8);
    f.look({ x: 130, y: 150 }, 1.5, 400);
    const sweat = f.every(380, () => f.emote(t, 'sweat', 340));
    await f.tween(at, { x: 110, y: 160, duration: 700, ease: 'Sine.easeOut' });
    f.bg(() => f.tween(at, { y: 178, duration: 420, yoyo: true, ease: 'Sine.easeInOut' }));
    await f.say('tails', 'sad', 'Too... much... *HAMMER!*', { ms: 1150, right: true });
    f.bg(() => f.tween(at, { y: 128, x: 130, duration: 800, ease: 'Sine.easeInOut' }));
    await f.say('amy', 'happy', 'Just spin *faster*, silly!', { voice: 'amywohoo', ms: 1150, right: true });
    f.hush(); sweat();
    // sneller en sneller, tot de hamer een rotorblad is
    f.act(a, 'amy_bigspin', 1, { loop: true, rate: 1 }); f.act(t, 'teamtails_whirl', 1, { rate: 0.8 });
    for (let i = 0; i < 5; i++) { f.sfx('whoosh', 0.35 + i * 0.1, 0.9 + i * 0.12); a.anims.timeScale = 1 + i * 0.35; t.anims.timeScale = 0.8 + i * 0.3; await f.wait(190 - i * 18); }
    spin = true; hang.v = 30;
    const rotor = f.spr('sfx_windring', 0, 0, { field: true, ground: false, scale: 2.2, depth: 12.5, rate: 2 }).setTintFill(PINK);
    f.frame(() => rotor.setPosition(a.x, a.y - 44).setVisible(spin));
    f.trail(a, PINK, 24, 0.4);
    f.wide(300);

    // --- de vijanden een voor een de grond in
    const st = [f.foe(0), ...(f.foes[1] ? [f.foe(1)] : [])], base = st.map(s => ({ x: s.x, y: s.y, sy: s.scaleY, sx: s.scaleX }));
    st.forEach(s => f.emote(s, '!', 260));
    const squash = (i: number) => {
      const s = st[i], b = base[i];
      f.tap(s, { big: true, sound: 'punch' }); f.spray(b.x, b.y - s.displayHeight, 'star', 5, 34);
      s.setScale(b.sx * 1.35, b.sy * 0.4);
      f.bg(() => f.tween(s, { scaleX: b.sx, scaleY: b.sy, duration: 260, ease: 'Back.easeOut' }));
    };
    const over = (i: number): Pt => ({ x: base[i].x - 6, y: base[i].y - 34 });
    const order = st.length > 1 ? [0, 1, 0, 1, 0, 1] : [0, 0, 0, 0, 0, 0];
    for (const [n, i] of order.entries()) {
      const ms = 300 - n * 34, q = over(i);
      await f.tween(at, { x: q.x, y: q.y - 44, duration: ms * 0.6, ease: 'Sine.easeInOut' });
      await f.tween(at, { y: q.y, duration: ms * 0.4, ease: 'Quad.easeIn' });
      squash(i);
    }
    // recht omhoog, en dan laat Tails haar los
    f.sfx('rocketup', 0.6);
    const c = { x: st.length > 1 ? (base[0].x + base[1].x) / 2 : base[0].x - 30, y: Math.max(...base.map(b => b.y)) };
    await f.tween(at, { x: c.x, y: -40, duration: 340, ease: 'Quad.easeOut' });
    off(); spin = false;
    f.act(a, 'amy_bigslam', 1, { hold: true, at: 1 });
    a.setPosition(c.x - 30, -20);
    f.look({ x: c.x, y: c.y - 30 }, 1.5, 240);
    await f.wait(160);
    f.act(a, 'amy_bigslam', 1, { once: true, rate: 1.7 });
    await f.tween(a, { y: c.y + 6, duration: 190, ease: 'Quad.easeIn' });
    f.hitsDone();
    await f.impact([a, ...st], { x: c.x, y: c.y - 16 }, [PINK, ORANGE], 260);
    st.forEach((s, i) => s.setPosition(base[i].x, base[i].y));
    f.foesBack(...st);
    f.fx('afx_quake', c.x, c.y + 8, { field: true, ground: true, scale: 2.4, depth: 16 });
    f.boom(mid(f.foes[0]), [PINK, ORANGE], { size: 1.1 });
    f.spray(c.x, c.y - 20, 'heart', 10, 80);
    strike();
    copter = { a, t };
    t.setPosition(c.x, -60); f.act(t, 'tails_sbfly', -1);
  },
  async second(f, strike) {
    const p = mid(f.foes[1]);
    f.fx('afx_bounce', p.x, f.foes[1].y + 8, { field: true, ground: true, scale: 2, depth: 16 });
    f.sfx('explosion', 0.6);
    await f.wait(120);
    f.boom(p, [ORANGE, PINK], { size: 0.8 });
    strike();
  },
  async outro(f) {
    const { a, t } = copter!, ah = f.hero('amy').home, th = f.hero('tails').home, d = (ah.x < th.x ? 1 : -1) as 1 | -1;
    f.look({ x: (ah.x + th.x) / 2, y: 160 }, 1.6, 700);
    f.act(a, 'amy_airturn', -1);
    f.bg(async () => { await f.arc(a, ah.x, ah.y, 620, 90, 'Sine.easeInOut'); f.act(a, 'film_amy_yay', d); });
    await f.tween(t, { x: th.x, y: th.y, duration: 760, ease: 'Sine.easeIn' });
    f.puff(t.x, t.y, 7, { where: 'field' }); f.sfx('punch', 0.4);
    f.act(t, 'film_dizzy', -d as 1 | -1);
    await f.say('amy', 'happy', 'That was so fun! *Again! Again!*', { voice: 'amywohoo', ms: 1450, right: d < 0 });
    await f.say('tails', 'sad', 'Please... *no*...', { voice: 'ko_tails', ms: 1200, right: d > 0 });
  },
};
let copter: { a: Spr; t: Spr } | undefined;

// ------------------------------------------------------------------------------------------ Tails + Cream

/** Flight Formation: vliegles. Samen schrijven ze een hart in de lucht, en Cheese vliegt natuurlijk de verkeerde kant op. */
export const flightFormation: FilmScript = {
  async play(f) {
    await f.wipe('cream', 'tails', () => { f.hideHeroes(); f.story('cream_wow', { ms: 2000 }); });
    await f.say('cream', null, 'Tails, will you teach us a *trick*, please?', { voice: 'chaohappy', ms: 1850 });
    f.cut(); f.story('tails_hi', { ms: 1600 });
    await f.say('tails', null, 'Sure! Just do what *I* do!', { ms: 1300 });
    await f.titleCard('tails', 'cream', 'FLIGHT FORMATION!', f.parts, () => { f.sky(0.1); });

    // --- een looping, netjes achter elkaar
    const R = 72, loop = (v: number): Pt & { r: number } => {
      if (v < 0.35) return { x: lerp(-80, W / 2, v / 0.35), y: 216, r: 0 };
      if (v > 0.65) return { x: lerp(W / 2, W + 90, (v - 0.65) / 0.35), y: 216, r: 0 };
      const a = (v - 0.35) / 0.3 * Math.PI * 2;
      return { x: W / 2 + Math.sin(a) * R, y: 216 - R + Math.cos(a) * R, r: -a };
    };
    const smoke = (x: number, y: number, tint: number, life = 900) => {
      const p = f.img('film_puff', undefined, x + rnd(-2, 2), y + rnd(-2, 2), rnd(1.6, 2.4), 'film', 64).setTint(tint);
      f.bg(async () => { await f.tween(p, { alpha: 0, scale: 3, duration: life }); f.drop(p); });
    };
    const t = f.spr('tails_fly', -80, 216, { depth: 68, ground: false }), c = f.spr('cream_fly', -80, 216, { depth: 67, ground: false }), z = f.spr('chz_fly', -80, 216, { depth: 69, ground: false });
    f.wind(180, 60, 0xffffff, 0.35);
    f.sfx('creamfly', 0.8); f.voice('tailshehe');
    let puffs = 0;
    const go = (s: Spr, v: number, tint: number, emit: boolean) => {
      const p = loop(Math.min(1, Math.max(0, v)));
      s.setPosition(p.x, p.y).setRotation(p.r);
      if (emit && v > 0 && v < 1) smoke(p.x, p.y, tint);
    };
    let lost = false;
    await f.run(2300, v => {
      const e = ++puffs % 2 === 0, k = v * 1.3;
      go(t, k, ORANGE, e); go(c, k - 0.1, CREAM, e);
      // Cheese volgt tot halverwege de looping, en gaat dan vrolijk rechtdoor
      if (k - 0.2 < 0.42) go(z, k - 0.2, SKY, e);
      else if (!lost) {
        lost = true; z.setRotation(0); f.act(z, 'chz_spin'); f.emote(z, '?', 420); f.voice('chaohuh');
        f.bg(async () => { await f.wait(240); await f.tween(z, { x: 120, y: -40, duration: 700, ease: 'Sine.easeIn' }); });
      }
    });
    t.setRotation(0).setPosition(W + 60, 150); c.setRotation(0).setPosition(W + 60, 130);
    f.act(t, 'tails_fly', -1); f.act(c, 'cream_fly', -1); z.setPosition(W + 20, 44).setScale(2); f.act(z, 'chz_fly', -1);
    f.bg(() => f.run(1900, v => z.setPosition(lerp(W + 20, -40, v), 48 + Math.sin(v * 16) * 16)));
    await f.all(f.tween(c, { x: 250, y: 140, duration: 480, ease: 'Sine.easeOut' }), f.tween(t, { x: 350, y: 156, duration: 480, ease: 'Sine.easeOut' }));
    f.emote(c, '!', 420);
    await f.say('cream', 'sad', 'Cheese? Not *that* way!', { ms: 1150 });
    f.hush(); z.setScale(2);
    f.act(t, 'tails_fly', 1); f.act(c, 'cream_fly', -1);
    await f.all(f.tween(t, { x: W + 60, y: 40, duration: 300, ease: 'Sine.easeIn' }), f.tween(c, { x: -60, y: 40, duration: 300, ease: 'Sine.easeIn' }));

    // --- het hart: ieder een helft
    const P = (a: number, side: number): Pt => ({ x: W / 2 + side * 16 * Math.sin(a) ** 3 * 6.4, y: 116 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 6.4 });
    t.setRotation(0); c.setRotation(0);
    const s0 = P(0, 1);
    f.act(t, 'tails_fly', -1); f.act(c, 'cream_fly', 1);
    t.setPosition(W + 60, 40); c.setPosition(-60, 40);
    f.sfx('creamfly', 0.6);
    await f.all(f.tween(t, { x: s0.x + 10, y: s0.y, duration: 420, ease: 'Sine.easeOut' }), f.tween(c, { x: s0.x - 10, y: s0.y, duration: 420, ease: 'Sine.easeOut' }));
    f.act(t, 'tails_fly', 1); f.act(c, 'cream_fly', -1);
    const heart: ReturnType<Film['img']>[] = [];
    let last = 0;
    const draw = (from: number, to: number) => {
      for (let a = from; a < to; a += 0.045) for (const [side, tint] of [[1, 0xffc070], [-1, 0xffb0d0]]) {
        const p = P(a, side);
        for (let i = 0; i < 2; i++) heart.push(f.img('film_puff', undefined, p.x + rnd(-4, 4), p.y + rnd(-4, 4), rnd(1.6, 2.6), 'film', 64).setTint(i ? 0xffffff : tint));
      }
    };
    const notes = ['note1', 'note2', 'note3', 'note4'] as const;
    let n = 0;
    await f.run(1500, v => {
      const a = v * Math.PI, r = P(a, 1), l = P(a, -1);
      t.setPosition(r.x, r.y); c.setPosition(l.x, l.y);
      if (v > 0.5) { t.setFlipX(false); c.setFlipX(true); }
      draw(last, a); last = a;
      if (v * 8 > n) f.sfx(notes[n++ % 4], 0.5);
    }, 'Sine.easeInOut');
    f.sfx('emeraldget', 0.6);
    f.bg(() => f.tween(t, { x: W / 2 + 130, y: 190, duration: 420, ease: 'Sine.easeOut' }));
    f.bg(() => f.tween(c, { x: W / 2 - 130, y: 190, duration: 420, ease: 'Sine.easeOut' }));
    // Cheese komt er als een pijl doorheen
    z.setPosition(-40, 40).setRotation(0); f.act(z, 'chz_comet', 1);
    f.trail(z, SKY, 20);
    f.sfx('cheese', 0.9); f.voice('chaohappy');
    await f.tween(z, { x: W / 2, y: 128, duration: 320, ease: 'Quad.easeIn' });
    f.flash(140); f.ring(W / 2, 128, PINK, 320, 600, 'film'); f.spray(W / 2, 128, 'heart', 16, 150, 'film'); f.shake(120, 0.005);
    f.act(z, 'chz_cheer', 1); z.setScale(3);
    f.act(t, 'tails_fly', -1); f.act(c, 'cream_fly', 1);
    f.bg(() => f.tween(heart, { scale: 3, duration: 240, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' }));
    await f.say('cream', 'happy', 'It\'s *beautiful!* Well done, Cheese!', { ms: 1700 });
    f.hush();

    // --- rondjes om de vijanden, tot ze sterretjes zien
    await f.wipe('tails', 'cream', () => { f.wide(); f.cam.snap(); });
    const st = f.foes.slice(0, 2).map((_, i) => f.foe(i)), mx = st.reduce((s, x) => s + x.x, 0) / st.length, my = Math.max(...st.map(s => s.y)) - 26;
    const fl = [f.spr('tails_fly', 0, 0, { field: true, ground: false }), f.spr('cream_fly', 0, 0, { field: true, ground: false }), f.spr('chz_fly', 0, 0, { field: true, ground: false })];
    const tint = [ORANGE, CREAM, SKY];
    fl.forEach((s, i) => f.trail(s, tint[i], 26, 0.45));
    f.look({ x: mx, y: my }, 1.6, 600);
    const hx = st.map(s => s.x);
    let k = 0;
    await f.run(2000, v => {
      const rx = lerp(250, 96, Math.min(1, v * 3));
      fl.forEach((s, i) => {
        const a = v * Math.PI * 8 + i * 2.1;
        s.setPosition(mx + Math.cos(a) * rx, my + Math.sin(a) * 26 - 14).setDepth(Math.sin(a) > 0 ? 14 : 3.5).setFlipX(Math.sin(a) < 0);
      });
      st.forEach((s, i) => s.setX(hx[i] + Math.sin(v * 60 + i) * 3 * v));
      if (v * 12 > k) { k++; f.sfx('whoosh', 0.3, 1.2); if (k > 4) st.forEach(s => f.puff(s.x, s.y, 2, { where: 'field', r: 30, color: 0xffffff })); }
    });
    st.forEach(s => { f.emote(s, '?', 900); });
    f.foesBack(...st);
    const th = f.hero('tails').home, ch = f.hero('cream').home;
    f.wide(500);
    f.act(fl[0], 'tails_sbfly', -1); f.act(fl[1], 'cream_fly', -1); f.act(fl[2], 'chz_fly', -1);
    fl[0].setOrigin(0.5, 1); fl[1].setOrigin(0.5, 1);
    await f.all(f.tween(fl[0], { x: th.x, y: th.y, duration: 620, ease: 'Sine.easeInOut' }), f.tween(fl[1], { x: ch.x, y: ch.y, duration: 620, ease: 'Sine.easeInOut' }), f.tween(fl[2], { x: th.x, y: th.y - 104, duration: 620, ease: 'Sine.easeInOut' }));
    crew = fl;
  },
  async outro(f) {
    const [t, c, z] = crew!, th = f.hero('tails').home, ch = f.hero('cream').home;
    f.look({ x: (th.x + ch.x) / 2, y: 160 }, 1.7, 450);
    f.act(t, 'teamtails_cheer', 1, { loop: true, rate: 0.6 }); f.act(c, 'cream_victory', 1);
    await f.say('tails', 'happy', 'And a *perfect* landing!', { voice: 'tailshehe', ms: 1050 });
    // behalve Cheese, die landt op zijn hoofd
    z.setOrigin(0.5, 1); f.act(z, 'chz_spin', 1);
    await f.tween(z, { y: th.y - 62, duration: 240, ease: 'Bounce.easeOut' });
    f.sfx('punch', 0.5); f.spray(th.x, th.y - 66, 'star', 5, 30);
    f.act(z, 'chz_cheer', 1); f.act(t, 'tails_hurt', 1, { loop: true }); f.voice('chaohappy');
    f.hush();
    await f.wait(850);
  },
};
let crew: Spr[] | undefined;
