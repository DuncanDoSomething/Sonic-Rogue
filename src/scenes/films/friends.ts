// ---------------------------------------------------------------------------
// De films van Knuckles, Amy en Cream met elkaar: een krachtmeting, een yell en een optreden.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { HERO_COLORS, KIT, bold, checker, text } from '../uiKit';
import { H, W, lerp, mid, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const RED = 0xff3a2a, PINK = 0xff6fb5, GOLD = 0xffd23a, GREEN = 0x5af08a;
const BAND = ['chao_pink', 'chao_red', 'chao_blue', 'chao_orange'];

/** Een podium: gestreepte achterwand, een vloer met blokjes en schijnwerpers die heen en weer gaan. */
function stage(f: Film, a: string, b: string, floor = 214) {
  f.stripes(a, b, 0.1);
  const g = f.add(f.scene.add.graphics().setDepth(63), 'film');
  g.fillGradientStyle(0x3a2a6a, 0x3a2a6a, 0x140c34, 0x140c34).fillRect(-20, floor, W + 40, H - floor + 20);
  checker(g, -20, floor, W + 40, 10, 5);
  const lights = [0, 1, 2, 3].map(i => {
    const l = f.add(f.scene.add.graphics().setDepth(65).setBlendMode(Phaser.BlendModes.ADD), 'film');
    l.fillStyle([HERO_COLORS[a][0], 0xffffff, HERO_COLORS[b][0], GOLD][i], 0.16).fillTriangle(0, 0, -46, 300, 46, 300);
    return l.setPosition(60 + i * 120, -10);
  });
  f.frame((_, t) => lights.forEach((l, i) => l.setRotation(Math.sin(t / 520 + i * 1.4) * 0.5)));
}
/** Confetti die naar beneden dwarrelt. */
function confetti(f: Film, every = 26) {
  return f.every(every, () => {
    const c = f.add(f.scene.add.rectangle(rnd(0, W), -8, 4, 6, [0xff6fb5, GOLD, 0x6ad8ff, GREEN, 0xffffff][Math.floor(rnd(0, 4.99))]).setDepth(76), 'film');
    f.bg(async () => { await f.tween(c, { y: H + 10, x: c.x + rnd(-40, 40), angle: rnd(-720, 720), duration: rnd(900, 1700) }); f.drop(c); });
  });
}

// ------------------------------------------------------------------------------------------ Knuckles + Amy

/** Power Smash: wie slaat er harder? Ze testen het op een kop-van-jut, en daarna op de vijand. */
export const powerSmash: FilmScript = {
  async play(f, strike) {
    await f.wipe('amy', 'knuckles', () => { f.hideHeroes(); f.stripes('amy'); f.img('filmart', 'face_amy_fist', W / 2, 128, 4, 'film', 66); f.punch(1.15); });
    await f.say('amy', null, 'I hit *way* harder than you, Knuckles!', { ms: 1650 });
    f.cut(); f.story('knux_grr', { ms: 1600 });
    await f.say('knuckles', null, 'With a *toy hammer?* Prove it!', { voice: 'knucklesha', ms: 1400 });
    await f.titleCard('knuckles', 'amy', 'POWER SMASH!', f.parts, () => { fair(f); });

    // --- de kermis: een kop-van-jut
    const T = { x: 366, top: 46, base: 206 };
    const puck = f.add(f.scene.add.graphics().setDepth(70), 'film');
    puck.fillStyle(0x000000).fillRect(-11, -6, 22, 12).fillStyle(GOLD).fillRect(-9, -4, 18, 8).fillStyle(0xffffff).fillRect(-9, -4, 18, 2);
    puck.setPosition(T.x, T.base);
    const show = f.add(text(f.scene, T.x + 62, 96, '0', KIT.textGold, 24, '#000000', 6).setOrigin(0.5).setDepth(72), 'film');
    const launch = async (to: number, ms: number) => {
      const y = lerp(T.base, T.top, to / 100);
      await f.tween(puck, { y, duration: ms, ease: 'Cubic.easeOut', onUpdate: () => show.setText(`${Math.round((T.base - puck.y) / (T.base - T.top) * 100)}`) });
      show.setText(`${to}`).setScale(1.4); f.bg(() => f.tween(show, { scale: 1, duration: 180 }));
    };
    const k = f.spr('knuckles_run', -60, 222, { scale: 3, depth: 68 }), a = f.spr('amy_run', -150, 222, { scale: 3, depth: 67 });
    f.bg(async () => { await f.tween(a, { x: 92, duration: 760 }); f.act(a, 'amy_wait', 1); });
    await f.tween(k, { x: 236, duration: 620 });
    f.act(k, 'knx_windup', 1, { rate: 0.8 }); f.sfx('spindash', 0.6);
    await f.wait(420);
    f.act(k, 'knx_slamdown', 1, { once: true, rate: 1.2 }); f.voice('ko_knuckles');
    await f.wait(160);
    f.shake(160, 0.009); f.sfx('explosion', 0.6); f.puff(300, 222, 8, { r: 40 });
    f.ring(304, 216, RED, 110, 320, 'film');
    await launch(98, 620);
    f.sfx('monitorbreak', 0.4);
    f.act(k, 'knx_taunt', -1);
    await f.say('knuckles', 'smug', '*98!* Beat that!', { ms: 950 });
    f.hush();
    f.bg(() => f.tween(puck, { y: T.base, duration: 260, ease: 'Bounce.easeOut' })); show.setText('0');
    f.act(k, 'knuckles_run', -1); f.bg(async () => { await f.tween(k, { x: 60, duration: 320 }); f.act(k, 'knuckles_idle', 1); });
    f.act(a, 'amy_sprint', 1); await f.tween(a, { x: 222, duration: 320 });
    f.act(a, 'amy_biglift', 1, { rate: 1.4 }); f.sfx('confirm2', 0.6);
    f.fx('sparkle', a.x - 20, a.y - 130, { scale: 3 });
    await f.wait(420);
    f.act(a, 'amy_bigslam', 1, { once: true, rate: 1.3 });
    await f.wait(270);
    f.shake(240, 0.013); f.sfx('bigexplosion', 0.6); f.puff(300, 222, 12, { r: 60 });
    f.ring(304, 216, PINK, 180, 380, 'film');
    await launch(100, 260);
    // DING!
    f.sfx('ringchime', 0.9); f.sfx('emeraldget', 0.5); f.flash(120, GOLD, 0.5); f.spray(T.x, 30, 'star', 14, 90, 'film');
    f.act(a, 'amy_victory', 1); f.bg(() => f.hop(a, 20, 320));
    await f.say('amy', 'happy', '*100!* And that is how it is done!', { right: true, voice: 'amywohoo', ms: 1250 });
    f.emote(k, '...', 500);
    await f.say('knuckles', 'angry', 'That thing is *broken!* I want a *real* test!', { ms: 1500, right: true });
    f.hush();

    // --- de echte test: samen, met de vijand als schijf
    await f.wipe('knuckles', 'amy', () => { f.wide(); f.cam.snap(); });
    const foe = f.foe(0), p = mid(foe), home = { x: foe.x, y: foe.y };
    f.emote(foe, '!', 420);
    const k2 = f.spr('knuckles_run', -20, 200, { field: true, rate: 1.5, depth: 13 }), a2 = f.spr('amy_sprint', -70, 206, { field: true, rate: 1.4, depth: 12 });
    f.sfx('dash', 0.7);
    f.look(p, 1.55, 700);
    f.bg(async () => { await f.arc(a2, p.x + 66, home.y + 4, 620, 130, 'Sine.easeInOut'); f.act(a2, 'amy_biglift', -1); });
    await f.tween(k2, { x: p.x - 62, y: home.y + 4, duration: 560, ease: 'Quad.easeIn' });
    f.act(k2, 'knx_windup', 1);
    f.voice('knucklesha');
    await f.wait(260);
    await f.say('amy', 'angry', 'On *three!*', { right: true, ms: 480 });
    await f.say('knuckles', 'angry', '*THREE!*', { ms: 420 });
    f.hush();
    f.act(k2, 'knx_slamdown', 1, { once: true, rate: 1.6 }); f.act(a2, 'amy_bigslam', -1, { once: true, rate: 1.8 });
    await f.wait(150);
    await f.impact([k2, a2, foe], { x: p.x, y: home.y - 10 }, [RED, PINK], 280);
    f.tap(foe, { big: true, sound: 'explosion' });
    f.fx('kfx_rubble', p.x, home.y - 10, { field: true, scale: 2.4 });
    f.fx('afx_quake', p.x, home.y + 6, { field: true, ground: true, scale: 2, depth: 16 });
    f.shake(260, 0.013); f.sfx('rocketup', 0.8);
    const tr = f.trail(foe, 0xffffff, 24, 0.4);
    await f.tween(foe, { y: -70, angle: 540, duration: 300, ease: 'Quad.easeOut' });
    tr();
    // hij raakt boven de wolken de bel
    f.cut(); f.flash(90);
    const sky = f.sky(0.2); f.bg(() => sky.to(0.06, 700, 'Quad.easeOut')); f.wind(90, 14);
    const bell = f.add(f.scene.add.graphics().setDepth(67), 'film');
    const dome = (k: number, col: number) => bell.fillStyle(col).fillCircle(0, -14, 34 - k).fillPoints([{ x: -34 + k, y: -14 }, { x: 34 - k, y: -14 }, { x: 52 - k, y: 34 - k }, { x: -52 + k, y: 34 - k }], true);
    bell.fillStyle(0x000000).fillRect(-3, -90, 6, 46).fillCircle(0, 40, 13).fillStyle(0xf0a000).fillCircle(0, 40, 9);
    dome(0, 0x000000); dome(4, 0xf0a000); dome(10, GOLD);
    bell.fillStyle(0xfff6c0).fillRect(-18, -26, 7, 34).fillStyle(0xf0a000).fillRect(-44, 20, 88, 5);
    bell.setPosition(W / 2, 62);
    const src = f.foes[0], fly = f.add(f.scene.add.sprite(W / 2, H + 80, src.texture.key, src.frame.name).setScale(src.scaleX * 1.5).setDepth(68), 'film');
    await f.tween(fly, { y: 128, angle: 720, duration: 420, ease: 'Linear' });
    f.sfx('ringchime', 1); f.sfx('emeraldget', 0.8); f.shake(260, 0.012); f.flash(120, GOLD, 0.6);
    f.ring(W / 2, 66, GOLD, 260, 520, 'film'); f.ring(W / 2, 66, 0xffffff, 380, 700, 'film'); f.spray(W / 2, 70, 'star', 16, 150, 'film');
    f.bg(() => f.tween(bell, { angle: 14, duration: 60, yoyo: true, repeat: 5 }));
    const ding = f.add(text(f.scene, W / 2 + 108, 60, 'DING!', KIT.textGold, 24, '#000000', 8).setOrigin(0.5).setRotation(0.2).setScale(0).setDepth(72), 'film');
    f.bg(() => f.tween(ding, { scale: 1.3, duration: 160, ease: 'Back.easeOut' }));
    await f.wait(620);
    await f.tween(fly, { y: H + 90, duration: 300, ease: 'Quad.easeIn' });

    f.cut(); f.look(p, 1.5); f.cam.snap();
    const k3 = f.spr('knx_taunt', p.x - 76, home.y + 4, { field: true, depth: 13 }), a3 = f.spr('amy_bigstand', p.x + 80, home.y + 4, { field: true, depth: 12, dir: -1 });
    const fall = f.foe(0);
    fall.setY(-70); f.trail(fall, 0xffffff, 24, 0.4);
    await f.wait(160);
    await f.tween(fall, { y: home.y, duration: 200, ease: 'Quad.easeIn' });
    f.foesBack(fall); f.hitsDone();
    f.boom(p, [RED, PINK], { size: 1.35 });
    f.fx('kfx_rubble', p.x, home.y - 10, { field: true, scale: 2.4 });
    strike();
    f.wide(500);
    const kh = f.hero('knuckles').home, ah = f.hero('amy').home;
    f.act(k3, 'knx_jump', -1, { once: true }); f.act(a3, 'amy_airturn', -1);
    await f.all(f.arc(k3, kh.x, kh.y, 640, 70, 'Sine.easeInOut'), f.arc(a3, ah.x, ah.y, 640, 80, 'Sine.easeInOut'));
    f.act(k3, 'knuckles_idle', 1); f.act(a3, 'amy_wait', 1);
    strong = [k3, a3];
  },
  async outro(f) {
    const [k, a] = strong!, d = (k.x < a.x ? 1 : -1) as 1 | -1;
    f.look({ x: (k.x + a.x) / 2, y: 160 }, 1.7, 450);
    await f.wait(300);
    f.act(k, 'knx_taunt', d); f.act(a, 'amy_victory', -d as 1 | -1);
    await f.say('knuckles', 'happy', 'Okay... that was a *good hit*.', { ms: 1250, right: d < 0 });
    f.act(a, 'amy_twinkle', -d as 1 | -1);
    await f.say('amy', 'happy', 'You too! High fi-', { ms: 750, right: d > 0 });
    // en dan voelen ze hun handen pas
    f.hush();
    f.act(k, 'knuckles_hurt', d, { loop: true }); f.act(a, 'amy_tired', -d as 1 | -1);
    f.sfx('spikes', 0.5); f.emote(k, '!', 300); f.emote(a, '!', 300); f.shake(90, 0.004);
    f.frame((_, t) => { k.setAngle(Math.sin(t / 24) * 2); a.setAngle(Math.sin(t / 22) * 2); });
    await f.wait(260);
    await f.say('knuckles', 'sad', '...*Ow.*', { ms: 620, voice: 'ko_knuckles', right: d < 0 });
    await f.say('amy', 'sad', '...*Ow ow ow!*', { ms: 900, right: d > 0 });
  },
};
let strong: [Spr, Spr] | undefined;

/** Kermis: strepen, vlaggetjes en de toren van de kop-van-jut. */
function fair(f: Film) {
  f.stripes('knuckles', 'amy', 0.06);
  const g = f.add(f.scene.add.graphics().setDepth(64), 'film');
  g.fillGradientStyle(0x7a4a20, 0x7a4a20, 0x3a2010, 0x3a2010).fillRect(-20, 220, W + 40, 60);
  for (let i = 0; i < 14; i++) g.fillStyle([0xff6fb5, GOLD, 0x6ad8ff, GREEN][i % 4]).fillTriangle(i * 38 - 10, 8, i * 38 + 18, 8, i * 38 + 4, 30);
  g.lineStyle(2, 0xffffff).lineBetween(-10, 8, W + 10, 8);
  // de toren, met maatstreepjes
  bold(g, 348, 34, 36, 184, 0xe8443a, 0x7a1020, 0);
  g.fillStyle(0x10102a).fillRect(358, 44, 16, 168);
  for (let i = 0; i <= 10; i++) g.fillStyle(i > 7 ? GOLD : 0xffffff).fillRect(350, 206 - i * 16, i % 5 ? 4 : 7, 2).fillRect(i % 5 ? 378 : 375, 206 - i * 16, i % 5 ? 4 : 7, 2);
  g.fillStyle(0x000000).fillCircle(366, 24, 17).fillStyle(0xf0a000).fillCircle(366, 24, 14).fillStyle(GOLD).fillCircle(364, 22, 11);
  // waar je op slaat
  g.fillStyle(0x000000).fillRect(282, 212, 48, 12).fillStyle(0xe8443a).fillRect(284, 214, 44, 8).fillStyle(0xffffff, 0.5).fillRect(284, 214, 44, 2);
  g.fillStyle(0x3a2010).fillRect(328, 218, 24, 5);
}

// ------------------------------------------------------------------------------------------ Knuckles + Cream

/** Guardian Cheer: Cream heeft een yell voor Knuckles geoefend, met een heel koor Chao. Hij wordt er stil van. */
export const guardianCheer: FilmScript = {
  async play(f) {
    await f.wipe('cream', 'knuckles', () => { f.hideHeroes(); f.story('cream_wow', { ms: 2100 }); });
    await f.say('cream', null, 'Mr. Knuckles! We made a *cheer* for you!', { voice: 'chaohappy', ms: 1900 });
    f.cut(); f.stripes('knuckles'); f.img('filmart', 'face_knux_fist', W / 2, 136, 4, 'film', 66); f.punch(1.15);
    await f.say('knuckles', null, 'A cheer? For... for *me?*', { ms: 1400 });
    await f.titleCard('knuckles', 'cream', 'GUARDIAN CHEER!', f.parts, () => { stage(f, 'cream', 'knuckles'); });

    // --- het optreden
    const k = f.spr('knuckles_idle', 372, 238, { scale: 3, dir: -1, depth: 70 });
    const c = f.spr('cream_idle', 40, 236, { scale: 3, depth: 70 }), z = f.spr('chz_stand', 88, 236, { scale: 3, depth: 70 });
    const band = BAND.map((n, i) => f.spr(`${n}run`, -40 - i * 36, 222, { scale: 3, depth: 67 }));
    f.sfx('cheese', 0.6);
    await f.all(...band.map((b, i) => f.tween(b, { x: 136 + (3 - i) * 56, duration: 900, ease: 'Sine.easeOut' })));
    band.forEach((b, i) => f.act(b, BAND[i], 1));
    await f.say('cream', 'happy', 'Ready? And a *one*, and a *two*...', { ms: 1150 });
    f.hush();
    // K! N! U! X!
    const notes = ['note1', 'note2', 'note3', 'note4'] as const, letters = ['K', 'N', 'U', 'X'];
    const big: Phaser.GameObjects.Text[] = [];
    f.act(c, 'crm_ballet', 1); f.act(z, 'chz_cheer', 1);
    for (const [i, l] of letters.entries()) {
      const b = band[3 - i];
      f.sfx(notes[i], 0.9); f.act(c, 'cream_cheer', 1, { once: true, rate: 1.6 });
      f.bg(() => f.hop(b, 34, 320)); f.bg(() => f.hop(c, 22, 300)); f.bg(() => f.hop(z, 26, 300));
      const t = f.add(text(f.scene, b.x, 136, l, KIT.textGold, 48, '#000000', 10).setOrigin(0.5).setScale(0).setDepth(69), 'film');
      big.push(t);
      f.bg(() => f.tween(t, { scale: 1, duration: 200, ease: 'Back.easeOut' }));
      f.spray(b.x, 136, 'star', 7, 44, 'film'); f.punch(1.04, 160);
      if (i === 1) f.emote(k, 'sweat', 400);
      await f.wait(360);
    }
    f.voice('chaohappy');
    const conf = confetti(f);
    const dance = f.every(340, () => { f.bg(() => f.hop(c, 20, 280)); f.bg(() => f.hop(z, 26, 280)); band.forEach((b, i) => f.bg(async () => { await f.wait(i * 40); await f.hop(b, 24, 260); })); big.forEach((t, i) => f.bg(() => f.tween(t, { angle: i % 2 ? 8 : -8, duration: 140, yoyo: true }))); });
    f.act(c, 'cream_victory', 1);
    await f.say('cream', 'happy', 'Go, go, *Knuckles!* We believe in you!', { ms: 1750 });
    f.hush();
    // iedereen kijkt naar Knuckles
    dance(); conf();
    await f.wait(300);
    f.act(k, 'knuckles_idle', 1); f.emote(k, '...', 800);
    await f.wait(850);
    await f.say('knuckles', 'sad', "I'm not crying. There's *dust* in here.", { right: true, ms: 1700 });
    f.act(c, 'crm_giggle', 1); f.voice('chaohappy');
    f.hush();
    // en dan schakelt hij om
    f.act(k, 'knx_enrage', -1, { once: true }); f.sfx('spindash', 0.9); f.emote(k, 'heart', 500);
    f.focusLines({ x: k.x, y: 170 }, 0xffc0b0, 0.35, 90);
    await f.wait(520);
    f.ring(k.x, 180, RED, 260, 500, 'film'); f.shake(220, 0.01); f.sfx('explosion', 0.6);
    f.bg(() => f.tween(band, { y: '-=16', duration: 130, yoyo: true }));
    await f.say('knuckles', 'angry', 'Nobody touches my *TEAM!*', { right: true, voice: 'knucklesha', ms: 1300 });

    // --- het veld: de muur en de groene gloed van de Master Emerald
    await f.wipe('knuckles', 'cream', () => { f.look({ x: 150, y: 150 }, 1.5); f.cam.snap(); });
    const kh = f.hero('knuckles').home, ch = f.hero('cream').home, mx = (kh.x + ch.x) / 2, gy = Math.max(kh.y, ch.y);
    const k2 = f.spr('knx_meteor', kh.x, kh.y, { field: true, depth: 11, once: true }), c2 = f.spr('cream_idle', ch.x, ch.y, { field: true, depth: 10 });
    f.act(k2, 'knx_jump', 1, { once: true });
    await f.arc(k2, kh.x, kh.y, 360, 60, 'Sine.easeInOut');
    f.act(k2, 'knx_slamdown', 1, { once: true });
    await f.wait(90);
    f.shake(260, 0.012); f.sfx('bigexplosion', 0.55); f.puff(kh.x, gy, 10, { where: 'field', r: 60 });
    f.emote(c2, '!', 400);
    const rocks = [-1, 0, 1].map((n, i) => f.spr('kfx_rockrise', mx + 122 + n * 28, gy + 6 + Math.abs(n) * -6, { field: true, scale: 1.4, depth: 9 + i * 0.1, once: true }));
    f.sfx('rockethit', 0.5);
    await f.wait(380);
    const glow = f.add(f.scene.add.ellipse(mx, gy - 34, 210, 124, GREEN, 0.22).setStrokeStyle(3, 0xd0ffe0, 0.9).setScale(0.05).setDepth(13), 'field');
    f.sfx('shield', 0.9); f.flash(120, GREEN, 0.35);
    await f.tween(glow, { scale: 1, duration: 340, ease: 'Back.easeOut' });
    f.act(k2, 'knx_taunt', 1); f.act(c2, 'cream_victory', 1);
    f.bg(() => f.tween(glow, { alpha: 0.5, duration: 260, yoyo: true, repeat: 3 }));
    await f.say('cream', 'happy', 'You are the *best*, Mr. Knuckles!', { voice: 'chaohappy', ms: 1500 });
    f.hush();
    f.act(k2, 'knuckles_victory', 1);
    f.bg(() => f.tween([...rocks, glow], { alpha: 0, duration: 420 }));
    await f.wait(650);
  },
};

// ------------------------------------------------------------------------------------------ Amy + Cream

/** Friendship Heart: een optreden van twee beste vriendinnen, met een Chao-publiek dat helemaal losgaat. */
export const friendshipHeart: FilmScript = {
  async play(f) {
    await f.wipe('amy', 'cream', () => { f.hideHeroes(); f.stripes('amy', 'cream'); const im = f.img('filmart', 'beach_girls', W / 2, 98, 3, 'film', 63); f.bg(() => f.tween(im, { scale: 3.15, duration: 2400 })); });
    await f.say('cream', null, 'Amy! Can we do our *dance?* Pretty please?', { ms: 1900 });
    f.cut(); f.stripes('amy'); f.img('filmart', 'face_amy_fist', W / 2, 128, 4, 'film', 66); f.punch(1.15);
    await f.say('amy', null, "I thought you'd *never* ask! *Lights!*", { voice: 'amywohoo', ms: 1500 });
    await f.titleCard('cream', 'amy', 'FRIENDSHIP HEART!', f.parts, () => { stage(f, 'cream', 'amy'); });

    // --- het optreden: op de maat, steeds samen
    const a = f.spr('amy_sprint', W + 60, 208, { scale: 3, depth: 70, dir: -1 }), c = f.spr('cream_fly', -60, 190, { scale: 3, depth: 70 }), z = f.spr('chz_fly', W / 2, -40, { scale: 3, depth: 71 });
    // het publiek, op de rug gezien
    const crowd = [0, 1, 2, 3, 4, 5, 6, 7].map(i => f.spr(BAND[i % 4], 26 + i * 62, H + 14, { scale: 3, depth: 74, tint: 0x6a5a9a }));
    f.frame((_, t) => crowd.forEach((x, i) => x.setY(H + 14 - Math.abs(Math.sin(t / 170 + i * 0.6)) * 12)));
    f.sfx('creamfly', 0.6);
    await f.all(f.tween(a, { x: 312, duration: 560, ease: 'Quad.easeOut' }), f.tween(c, { x: 168, y: 208, duration: 560, ease: 'Quad.easeOut' }), f.tween(z, { y: 96, duration: 560, ease: 'Quad.easeOut' }));
    const notes = ['note1', 'note2', 'note3', 'note4'] as const;
    let beat = 0;
    const onBeat = (anims: [string, string], o: { rate?: number; once?: boolean; loop?: boolean } = {}, ad: 1 | -1 = -1) => {
      f.sfx(notes[beat++ % 4], 0.8); f.punch(1.035, 150);
      f.act(a, anims[0], ad, o); f.act(c, anims[1], -ad as 1 | -1, o);
      f.spray(a.x, 130, 'heart', 3, 40, 'film'); f.spray(c.x, 130, 'heart', 3, 40, 'film');
    };
    f.act(z, 'chz_spin', 1);
    onBeat(['amy_pirouette', 'crm_ballet'], { rate: 1.2 }); await f.wait(520);
    // van plek wisselen
    onBeat(['amy_pirouette', 'crm_flap'], { rate: 1.5 });
    await f.all(f.arc(a, 168, 208, 460, 0, 'Sine.easeInOut'), f.arc(c, 312, 208, 460, 70, 'Sine.easeInOut'));
    onBeat(['film_amy_cheer', 'cream_cheer'], { once: true, rate: 1.4 }, 1); await f.all(f.hop(a, 30, 420), f.hop(c, 30, 420), f.hop(z, 20, 420));
    onBeat(['amy_wink', 'crm_wink'], { once: true }, 1); await f.wait(460);
    onBeat(['amy_pirouette', 'crm_ballet'], { rate: 1.8 }, 1);
    const conf = confetti(f, 34);
    await f.all(f.arc(a, 206, 208, 420, 24), f.arc(c, 274, 208, 420, 24));
    onBeat(['amy_victory', 'cream_victory'], {}, 1);
    await f.wait(260);

    // --- het hart: samen maken ze het groter en groter
    f.hush();
    f.bg(() => f.arc(a, 138, 208, 300, 20)); f.bg(() => f.arc(c, 342, 208, 300, 20));
    const heart = f.still('afx_heart', W / 2, 108, 1, 'film').setDepth(69);
    f.act(z, 'chz_cheer', 1); z.setDepth(72);
    f.bg(() => f.tween(z, { y: 132, duration: 300 }));
    const lines = f.focusLines({ x: W / 2, y: 96 }, 0xffc0e0, 0.45, 110);
    f.sfx('emeraldget', 0.7);
    for (const [i, s] of [4, 7, 10].entries()) {
      f.sfx(notes[i], 0.8); f.act(a, 'amy_blowkiss', 1, { once: true, rate: 1.6 }); f.act(c, 'crm_heal', -1, { rate: 1.3 });
      await f.tween(heart, { scale: s, duration: 300, ease: 'Back.easeOut' });
      f.ring(W / 2, 96, PINK, 150 + i * 70, 400, 'film');
      await f.wait(90);
    }
    await f.say('amy', 'happy', 'Best friends *forever!*', { voice: 'chaohappy', ms: 1250 });
    f.hush(); lines();
    // het publiek gaat uit zijn dak
    f.voice('chaohappy'); f.flash(160, 0xffc0e0, 0.8); f.shake(180, 0.006);
    f.spray(W / 2, 96, 'heart', 22, 210, 'film');
    f.bg(() => f.tween(heart, { scale: 26, alpha: 0, duration: 420, ease: 'Quad.easeIn' }));
    await f.wait(430);
    conf();

    // --- de hartjes regenen neer op het team (en zelfs de vijanden worden er een beetje week van)
    await f.wipe('cream', 'amy', () => { f.wide(); f.cam.snap(); });
    const ah = f.hero('amy').home, ch = f.hero('cream').home, d = (ah.x < ch.x ? 1 : -1) as 1 | -1;
    const a2 = f.spr('film_amy_yay', ah.x, ah.y, { field: true, dir: d }), c2 = f.spr('cream_victory', ch.x, ch.y, { field: true, dir: -d as 1 | -1 }), z2 = f.spr('chz_cheer', ch.x + 28, ch.y - 50, { field: true });
    const st = f.foes.map((_, i) => f.foe(i)), hx = st.map(s => s.x);
    st.forEach(s => f.emote(s, 'heart', 1300));
    f.frame((_, t) => { st.forEach((s, i) => s.setX(hx[i] + Math.sin(t / 170) * 5)); z2.setY(ch.y - 50 + Math.sin(t / 120) * 4); });
    f.look({ x: 170, y: 140 }, 1.35, 1500);
    f.sfx('heal1', 0.7);
    for (let i = 0; i < 26; i++) {
      const to: Pt = { x: (i % 2 ? ah.x : ch.x) + rnd(-26, 26), y: ah.y - rnd(10, 60) };
      const h = f.still(i % 3 ? 'afx_heart' : 'afx_healheart', to.x + rnd(-40, 40), -14, i % 2 ? 2 : 1, 'field').setDepth(14);
      f.bg(async () => { await f.tween(h, { x: to.x, y: to.y, duration: rnd(480, 760), ease: 'Sine.easeIn' }); await f.tween(h, { scale: 0, duration: 140 }); f.drop(h); });
      await f.wait(46);
    }
    f.bg(() => f.hop(a2, 16, 320)); f.act(c2, 'cream_cheer', -d as 1 | -1, { once: true });
    await f.say('cream', 'happy', 'Thank you! You were a *lovely* audience!', { ms: 1700 });
    f.hush();
    st.forEach(x => f.emote(x, '?', 420));
    await f.wait(480);
  },
};
