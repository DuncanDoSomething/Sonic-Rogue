// ---------------------------------------------------------------------------
// Lone Wolf: Shadow doet niet aan samenwerken. Hij zet de tijd stil met de groene Chaos Emerald,
// doet een combo waar niemand bij is, en loopt weg.
// De film is voor alle zes zijn partners dezelfde, maar wat ze hem vragen, wat hij met ze doet terwijl de tijd
// stilstaat en hoe ze daarna reageren is elke keer anders.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { HERO_COLORS, KIT, bold, slab, text } from '../uiKit';
import { H, W, artOf, lerp, mid, rnd, type Film, type FilmScript, type Pt, type Spr } from './film';

const CHAOS = 0xff4a9a, RED = 0xe8203a, EMERALD = 0x4aff7a, GLOW = 0xb8ffc8;

/** Wie Shadow vraagt, en wat er met hem gebeurt. */
interface Partner {
  ask(f: Film): Promise<void>;
  /** op het veld: hij wil toch meedoen (`go` loopt alleen zolang de tijd loopt, dt in ms) */
  start(f: Film, w: World): Promise<void>;
  /** de tijd staat stil en Shadow komt langs */
  frozen(f: Film, w: World): Promise<void>;
  /** de tijd loopt weer */
  resume?(f: Film, w: World): void;
  outro(f: Film, w: World): Promise<void>;
}
/** Alles wat op het veld staat terwijl Shadow bezig is. */
interface World { p: Spr; home: Pt; sh: Spr; shHome: Pt; foes: Spr[]; go?: (dt: number) => void; extra?: Spr; paper?: Phaser.GameObjects.Graphics; /** Silver: zijn rotsen */ rocks?: Spr[] }

const face = (f: Film, frame: string, who: string) => { f.stripes(who); f.img('filmart', frame, W / 2, 132, 4, 'film', 66); f.punch(1.15); };

/** Tails' grafieken: een blaadje met een lijntje erop (en later een cijfer). */
function paper(f: Film, x: number, y: number, k: number, where: 'field' | 'over', grade = '') {
  const g = f.add(f.scene.add.graphics().setDepth(where === 'field' ? 14 : 78), where);
  g.fillStyle(0x000000).fillRect(-9, -7, 18, 14).fillStyle(0xfffdf0).fillRect(-8, -6, 16, 12).fillStyle(0x7a90c0).fillRect(-6, -4, 1, 8).fillRect(-6, 4, 12, 1);
  g.lineStyle(1, RED).beginPath().moveTo(-5, 3).lineTo(-2, 0).lineTo(1, 1).lineTo(5, -4).strokePath();
  g.setPosition(x, y).setScale(k);
  if (grade) { const t = f.add(text(f.scene, x + 3.4 * k, y + 2 * k, grade, '#e8203a', 24, '#ffffff', 6).setOrigin(0.5).setRotation(-0.25).setDepth(79).setScale(0), 'over'); f.bg(async () => { await f.wait(260); f.sfx('confirm2', 0.6); await f.tween(t, { scale: 1.2, duration: 160, ease: 'Back.easeOut' }); }); }
  return g;
}

const PARTNERS: Record<string, Partner> = {
  // Silver (Duncan, 19 dec 2026): in hun eigen game kunnen ze allebei Chaos Control, dus als Shadow de tijd stilzet, beweegt Silver gewoon
  // door. Hij "helpt" (rotsen om de vijanden), en Shadow maakt het geïrriteerd af.
  silver: {
    async ask(f) {
      f.stripes('silver'); f.img('cutin_silver', undefined, 236, 276, 2, 'film', 66).setOrigin(0.5, 1); f.punch(1.12);
      await f.say('silver', null, 'Shadow. The future *depends* on this. We fight *together*.', { ms: 2100 });
    },
    async start(f, w) {
      // hij gaat alvast puin optillen, om toch te helpen
      f.act(w.p, 'slv_gatherloop', 1);
      const rocks = w.rocks = [0, 1, 2].map(i => f.spr(i === 1 ? 'dbr_big' : 'dbr_rock', w.p.x - 26 + i * 26, w.p.y + 16, { field: true, ground: false, scale: 1.3, hold: true, depth: 12 }));
      let t = 0;
      w.go = dt => { t += dt; rocks.forEach((r, i) => { const top = w.p.y - 76 - (i % 2) * 12; r.y = r.y > top ? r.y - dt * 0.14 : top + Math.sin(t / 200 + i) * 2; }); };
      await f.say('silver', 'normal', 'Then I will *help* from here.', { ms: 1300, right: true });
    },
    async frozen(f, w) {
      // ...maar Silver staat niet stil: hij gaat over naar de filmcamera, dus hij blijft in kleur (zoals Shadow)
      const sv = w.extra = f.spr('silver_idle', w.p.x, w.p.y, { depth: 71, dir: 1 });
      w.p.setVisible(false);
      const lifted = (w.rocks ?? []).map(r => { const c = f.spr(r.anims.currentAnim?.key ?? 'dbr_rock', r.x, r.y, { ground: false, scale: r.scaleX, hold: true, depth: 71 }); r.setVisible(false); return c; });
      await f.wait(300);
      f.act(sv, 'slv_turn', 1, { once: true }); f.emote(sv, '?', 600);
      await f.wait(240);
      await f.say('silver', 'normal', '...Why did everything *stop*?', { ms: 1250 });
      f.emote(w.sh, '!', 500);
      await f.say('shadow', 'angry', 'You can still *move*?!', { ms: 1150, right: true });
      f.act(sv, 'slv_pose', 1, { once: true });
      await f.say('silver', 'smug', 'Chaos Control. I know it *too*.', { ms: 1300 });
      f.hush(); f.voice('shadowhmph'); f.emote(w.sh, '...', 500);
      await f.wait(420);
      // hij helpt toch: zijn rotsen gaan om de vijanden heen hangen, en er komen er nog wat bij
      f.act(sv, 'slv_gatherloop', 1); f.sfx('rocketup', 0.45, 1.3);
      const more = w.foes.flatMap((x, i) => [0, 1].map(j => {
        const m = mid(x), r = f.spr(j ? 'dbr_rock' : 'dbr_big', sv.x, sv.y - 60, { ground: false, scale: 1.2, hold: true, depth: 71 });
        f.bg(() => f.tween(r, { x: m.x + (j ? 46 : -44), y: m.y - 30 + j * 10, duration: 420, delay: (i * 2 + j) * 60, ease: 'Back.easeOut' }));
        return r;
      }));
      lifted.forEach((r, i) => { const m = mid(w.foes[i % w.foes.length]); f.bg(() => f.tween(r, { x: m.x + rnd(-30, 30), y: m.y - 48 - i * 6, duration: 460, ease: 'Back.easeOut' })); });
      w.rocks = [...lifted, ...more];
      await f.wait(560);
    },
    resume(f, w) {
      // de tijd loopt weer: Silver hoort weer bij het veld, en zijn rotsen slaan meteen in
      const sv = w.extra;
      if (sv) { w.p.setPosition(sv.x, sv.y).setVisible(true); f.act(w.p, 'slv_push', 1, { once: true }); f.drop(sv); w.extra = undefined; }
      const rocks = (w.rocks ?? []).map(r => { const c = f.spr('dbr_rock', r.x, r.y, { field: true, ground: false, scale: r.scaleX, hold: true, depth: 14 }); f.drop(r); return c; });
      w.rocks = undefined;
      rocks.forEach((r, i) => f.bg(async () => {
        const x = w.foes[i % w.foes.length];
        await f.wait(i * 45);
        const m = mid(x);
        await f.tween(r, { x: m.x, y: m.y, rotation: 6, duration: 130, ease: 'Quad.easeIn' });
        f.drop(r); f.tap(x, { burst: 'kfx_boom' });
      }));
    },
    async outro(f, w) {
      const d = side(w), s = f.spr('silver_idle', w.home.x, w.home.y, { field: true, dir: d });
      await f.say('shadow', 'angry', 'I said I work *ALONE*.', { voice: 'shadowhuh', ms: 1300, right: w.home.x < w.shHome.x });
      await f.say('silver', 'normal', 'You did. I did not *listen*.', { ms: 1400, right: w.home.x > w.shHome.x });
      f.hush();
      f.act(w.sh, 'shd_turnaway', -d as 1 | -1, { once: true }); f.voice('shadowhmph');
      f.emote(s, '...', 500);
      await f.wait(480);
      await f.say('silver', 'happy', '...I think he *likes* me.', { ms: 1400, right: w.home.x > w.shHome.x });
    },
  },
  sonic: {
    async ask(f) { face(f, 'face_sonic_point', 'sonic'); await f.say('sonic', null, 'Hey, Shadow! Time for a *team move!*', { ms: 1700 }); },
    async start(f, w) {
      await f.say('sonic', 'smug', "Fine! Then I'll get there *first!*", { ms: 1250, right: true });
      f.act(w.p, 'sonic_run', 1, { rate: 1.5 }); f.sfx('dash', 0.7);
      w.go = dt => { w.p.x += dt * 0.17; w.p.y -= dt * 0.02; };
    },
    async frozen(f, w) {
      await skate(f, w.sh, w.p.x - 52, w.p.y, 420);
      await f.say('shadow', 'smug', '...*Too slow.*', { ms: 1000, right: true });
      // hij draait Sonic om, en loopt door
      f.act(w.sh, 'shd_point', 1); f.sfx('cursormove', 0.6); await f.wait(160);
      w.p.setFlipX(!w.p.flipX); f.sfx('confirm', 0.5); await f.wait(380);
    },
    resume(f, w) { w.go = dt => { w.p.x -= dt * 0.5; w.p.y += dt * 0.06; }; f.bg(async () => { await f.wait(160); f.emote(w.p, '?', 300); }); },
    async outro(f, w) {
      const s = f.spr('sonic_run', -60, w.home.y, { field: true, rate: 1.5 }); f.sfx('dash', 0.6);
      await f.tween(s, { x: w.home.x, duration: 420, ease: 'Quad.easeOut' });
      f.puff(s.x + 16, s.y, 6, { where: 'field', dir: 1 }); f.act(s, 'sonic_ready', side(w)); f.bg(() => f.hop(s, 12));
      await f.say('sonic', 'angry', 'Hey! That was *CHEATING!*', { ms: 1200, right: w.home.x > w.shHome.x });
      await f.say('shadow', 'smug', 'No. That was *faster*.', { voice: 'shadowhmph', ms: 1300, right: w.home.x < w.shHome.x });
      f.emote(s, '...', 600);
    },
  },
  tails: {
    async ask(f) { f.story('tails_hi', { ms: 2000 }); await f.say('tails', null, 'Shadow! I made a team plan! With *charts!*', { voice: 'tailshehe', ms: 1850 }); },
    async start(f, w) {
      f.act(w.p, 'tails_call', 1, { loop: true });
      w.paper = paper(f, w.p.x + 30, w.p.y - 40, 2, 'field');
      let t = 0; w.go = dt => { t += dt; w.paper!.setY(w.p.y - 42 + Math.sin(t / 110) * 4); };
      await f.say('tails', 'happy', 'See? This line goes *up!*', { ms: 1150, right: true });
    },
    async frozen(f, w) {
      await skate(f, w.sh, w.p.x + 64, w.p.y, 420);
      f.act(w.sh, 'shadow_idle', -1);
      await f.wait(260);
      await f.say('shadow', 'normal', '...', { ms: 620 });
      // hij haalt een rode pen tevoorschijn
      f.act(w.sh, 'shd_point', -1); for (let i = 0; i < 3; i++) { f.sfx('cursormove', 0.5, 1.5); await f.wait(130); }
      const mark = f.add(text(f.scene, w.paper!.x + 6, w.paper!.y, 'B-', '#e8203a', 8, '#ffffff', 3).setOrigin(0.5).setDepth(15), 'field');
      f.bg(() => f.tween(mark, { scale: { from: 2.4, to: 1 }, duration: 160 }));
      await f.wait(420);
    },
    async outro(f, w) {
      const t = f.spr('tails_idle', w.home.x, w.home.y, { field: true, dir: side(w) });
      f.emote(t, '!', 500);
      await f.say('tails', 'normal', 'Huh? Someone *graded* my charts!', { ms: 900, right: w.home.x > w.shHome.x });
      const big = paper(f, W / 2, 78, 8, 'over', 'B-');
      big.setScale(0); f.bg(() => f.tween(big, { scale: 8, duration: 220, ease: 'Back.easeOut' })); f.sfx('relicget', 0.5);
      await f.wait(1150);
      await f.say('shadow', 'normal', 'Page two needs *work*.', { voice: 'shadowhmph', ms: 1300, right: w.home.x < w.shHome.x });
      f.act(t, 'teamtails_cheer', side(w), { loop: true });
      await f.say('tails', 'happy', 'He *READ* them!', { voice: 'tailshehe', ms: 1000, right: w.home.x > w.shHome.x });
    },
  },
  knuckles: {
    async ask(f) { face(f, 'face_knux_fist', 'knuckles'); await f.say('knuckles', null, 'Listen up, Shadow! We go *TOGETHER*, on *three!*', { voice: 'knucklesha', ms: 1900 }); },
    async start(f, w) {
      f.act(w.p, 'knx_windup', 1);
      await f.say('knuckles', 'angry', 'One...', { ms: 520, right: true });
      await f.say('knuckles', 'angry', 'Two...', { ms: 520, right: true });
    },
    async frozen(f, w) {
      await skate(f, w.sh, w.p.x - 46, w.p.y, 420);
      await f.say('shadow', 'normal', 'You are *in the way*.', { ms: 1050, right: true });
      f.act(w.sh, 'shd_magic', 1, { rate: 1.6 }); f.sfx('cursormove', 0.6);
      // hij schuift hem als een kast aan de kant
      await f.tween(w.p, { x: w.p.x - 92, y: w.p.y + 8, duration: 620, ease: 'Sine.easeInOut' });
      f.sfx('confirm', 0.4); await f.wait(160);
    },
    resume(f, w) { f.act(w.p, 'knx_straight', 1, { once: true }); f.bg(async () => { f.voice('knucklesha'); await f.wait(420); f.emote(w.p, '?', 420); }); },
    async outro(f, w) {
      const k = f.spr('knx_straight', w.home.x, w.home.y, { field: true, dir: 1, once: true });
      f.sfx('punch', 0.5); f.bg(() => f.hop(k, 14));
      await f.say('knuckles', 'angry', '*THREE!!*', { voice: 'knucklesha', ms: 800, right: w.home.x > w.shHome.x });
      f.act(k, 'knuckles_idle', 1); f.emote(k, '?', 700);
      await f.say('knuckles', 'sad', '...Wait. Did I *miss* it?', { ms: 1200, right: w.home.x > w.shHome.x });
      await f.say('shadow', 'smug', 'You count too *slowly*.', { voice: 'shadowhmph', ms: 1200, right: w.home.x < w.shHome.x });
      f.act(k, 'knuckles_hurt', side(w), { loop: true }); f.shake(120, 0.005); f.voice('ko_knuckles');
      await f.say('knuckles', 'angry', '*GRRR!* Next time *I* count to one!', { ms: 1300, right: w.home.x > w.shHome.x });
    },
  },
  amy: {
    async ask(f) { face(f, 'face_amy_fist', 'amy'); await f.say('amy', null, 'Shadow! You and me, a *team!* Pretty please?', { ms: 1850 }); },
    async start(f, w) {
      f.act(w.p, 'amy_wink', 1);
      await f.say('amy', 'happy', 'Aww, he is just *shy!* Group *hug!*', { voice: 'amywohoo', ms: 1400, right: true });
      f.act(w.p, 'amy_sprint', 1, { rate: 1.2 });
      w.go = dt => { if (w.p.x < w.sh.x - 34) w.p.x += dt * 0.26; };
    },
    async frozen(f, w) {
      // ze hangt al bijna om zijn nek
      f.act(w.sh, 'shadow_idle', -1); f.emote(w.sh, '!', 420);
      await f.wait(560);
      await f.say('shadow', 'normal', '...That was *close*.', { ms: 1100, right: true });
      f.act(w.sh, 'shd_slider', 1); await f.tween(w.sh, { x: w.p.x + 74, y: w.p.y - 22, duration: 340, ease: 'Sine.easeOut' });
      f.act(w.sh, 'shadow_idle', -1); await f.wait(180);
    },
    resume(f, w) { w.go = undefined; f.act(w.p, 'amy_hug', 1); f.emote(w.p, 'heart', 420); f.bg(async () => { await f.wait(700); f.emote(w.p, '?', 420); }); },
    async outro(f, w) {
      const sh = w.sh, d = side(w), a = f.spr('amy_wait', w.home.x, w.home.y, { field: true, dir: d, depth: 11 });
      f.emote(a, 'heart', 420); await f.wait(420);
      f.act(a, 'amy_sprint', d, { rate: 1.3 });
      await f.tween(a, { x: sh.x - d * 22, duration: 320, ease: 'Quad.easeIn' });
      f.act(a, 'amy_hug', d); f.spray(sh.x, sh.y - 60, 'heart', 6, 34); f.sfx('heal1', 0.4);
      f.act(sh, 'shadow_hurt', -d as 1 | -1, { hold: true });
      await f.say('amy', 'happy', 'Oh *Sonic*, you were so *COOL!*', { voice: 'amywohoo', ms: 1500, right: d < 0 });
      f.act(sh, 'shd_front', 1);
      await f.say('shadow', 'angry', '...Wrong *hedgehog*.', { voice: 'shadowhuh', ms: 1250, right: d > 0 });
      f.emote(a, '!', 400); f.act(a, 'amy_hurt', d, { loop: true });
      await f.say('amy', 'sad', 'Eh? Eep! *Not again!*', { ms: 1000, right: d < 0 });
    },
  },
  cream: {
    async ask(f) { f.story('cream_wow', { ms: 2000 }); await f.say('cream', null, 'Mr. Shadow, may Cheese and I *help* you?', { voice: 'chaohappy', ms: 1850 }); },
    async start(f, w) {
      const z = w.extra = f.spr('chz_fly', w.p.x + 30, w.p.y - 46, { field: true, depth: 12 });
      f.voice('chaohappy');
      w.go = dt => { if (z.x < w.foes[0].x - 40) { z.x += dt * 0.13; z.y -= dt * 0.045; } };
      f.act(w.p, 'crm_summon', 1, { once: true });
      await f.say('cream', 'sad', 'Cheese, *wait!* It is dangerous there!', { ms: 1350, right: true });
    },
    async frozen(f, w) {
      const z = w.extra!;
      await skate(f, w.sh, z.x - 34, z.y + 62, 460);
      await f.say('shadow', 'normal', '...', { ms: 560 });
      // hij pakt Cheese op en zet hem terug bij Cream
      f.act(w.sh, 'shd_armsup', -1); z.setDepth(16);
      await f.tween(z, { x: w.sh.x, y: w.sh.y - 74, duration: 260, ease: 'Sine.easeOut' });
      const carry = f.frame(() => z.setPosition(w.sh.x, w.sh.y - 74));
      f.act(w.sh, 'shd_skate', -1); f.sfx('whoosh', 0.4);
      await f.tween(w.sh, { x: w.p.x + 46, y: w.p.y, duration: 480, ease: 'Sine.easeInOut' });
      carry(); f.act(w.sh, 'shadow_idle', -1);
      await f.tween(z, { x: w.p.x + 18, y: w.p.y - 40, duration: 240, ease: 'Sine.easeInOut' });
      await f.say('shadow', 'sad', 'Stay out of *danger*.', { ms: 1200, right: true });
    },
    resume(f, w) { w.go = undefined; f.act(w.extra!, 'chz_spin', 1); f.voice('chaohuh'); f.emote(w.extra!, '?', 420); f.emote(w.p, '!', 420); },
    async outro(f, w) {
      const d = side(w), c = f.spr('cream_victory', w.home.x, w.home.y, { field: true, dir: d }), z = f.spr('chz_cheer', w.home.x + d * 26, w.home.y - 46, { field: true, depth: 12, dir: d });
      await f.say('cream', 'happy', 'You *saved* Cheese! Thank you, Mr. Shadow!', { voice: 'chaohappy', ms: 1700, right: d < 0 });
      await f.say('shadow', 'normal', 'I did no such thing.', { voice: 'shadowhmph', ms: 1100, right: d > 0 });
      // Cheese weet wel beter
      f.hush(); f.act(z, 'chz_fly', d); f.sfx('cheese', 0.7);
      await f.arc(z, w.sh.x, w.sh.y - 70, 460, 34, 'Sine.easeInOut');
      f.act(z, 'chz_cheer', d); f.voice('chaohappy'); f.emote(w.sh, 'sweat', 420);
      await f.wait(420);
      await f.say('shadow', 'sad', '...Get it *off*.', { ms: 1150, right: d > 0 });
    },
  },
};
/** Welke kant Shadow staat, gezien vanaf zijn partner. */
const side = (w: World) => (w.shHome.x > w.home.x ? 1 : -1) as 1 | -1;

/** Op zijn schaatsen ergens heen, en stoppen. */
async function skate(f: Film, s: Spr, x: number, y: number, ms: number) {
  const dir = (x >= s.x ? 1 : -1) as 1 | -1;
  f.act(s, 'shd_skate', dir); f.sfx('whoosh', 0.35);
  await f.tween(s, { x, y, duration: ms, ease: 'Sine.easeInOut' });
  f.act(s, 'shadow_idle', dir);
}
/** Weg op de ene plek, en meteen op de andere. */
async function blink(f: Film, s: Spr, x: number, y: number, dir: 1 | -1, ms = 90) {
  const g = f.spr('shd_vanish', s.x, s.y, { depth: s.depth, once: true, rate: 2.2, dir });
  f.bg(async () => { await f.acted(g, 400); f.drop(g); });
  s.setVisible(false); f.sfx('whoosh', 0.22, 1.5);
  await f.wait(ms);
  s.setVisible(true).setPosition(x, y); f.act(s, 'shd_appear', dir, { once: true, rate: 2.2 });
}

/** De titelkaart: hij begint als een gewone duo-kaart, tot Shadow zijn partner eraf duwt. */
async function loneCard(f: Film, who: string, chips: Array<[string, string]>, next: () => void) {
  f.hush();
  const D = 84, s = f.scene, all: Phaser.GameObjects.GameObject[] = [];
  const over = <T extends Phaser.GameObjects.GameObject>(o: T) => { all.push(o); return f.add(o, 'over', true); };
  const dim = over(s.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(D));
  const panel = (id: string, x: number, w: number, from: number) => { const c = over(s.add.container(from, 0).setDepth(D + 1)), g = s.add.graphics(); bold(g, x, 36, w, 144, ...HERO_COLORS[id], 40); c.add(g); return c; };
  const pp = panel(who, -60, 660, 0).setAlpha(0);
  const mate = over(s.add.image(330, 180, ...artOf(who)).setOrigin(0.5, 1).setAlpha(0).setDepth(D + 2));
  mate.setScale(mate.height < 90 ? 2 : 132 / mate.height);
  f.sfx('confirm2', 0.6);
  f.bg(() => f.tween(dim, { fillAlpha: 0.6, duration: 150 }));
  await f.all(f.tween(pp, { alpha: 1, duration: 120 }), f.tween(mate, { alpha: 1, x: 250, duration: 260, ease: 'Back.easeOut' }));
  await f.wait(420);
  // daar is hij
  const ps = panel('shadow', -60, 660, -W - 180); ps.setDepth(D + 3);
  const edge = s.add.graphics(); edge.fillStyle(0xe8203a).fillPoints([{ x: 640, y: 36 }, { x: 652, y: 36 }, { x: 612, y: 180 }, { x: 600, y: 180 }], true); ps.add(edge);
  const art = over(s.add.image(-260, 180, 'cutin_shadowbase').setOrigin(0.5, 1).setDepth(D + 4));
  f.sfx('dash', 1);
  f.bg(() => f.tween(ps, { x: 0, duration: 240, ease: 'Quad.easeIn' }));
  f.bg(() => f.tween(art, { x: 240, duration: 300, ease: 'Cubic.easeOut' }));
  await f.wait(150);
  f.sfx('punch', 0.9); f.flash(110, 0xe8203a, 0.5); f.cam.over!.shake(200, 0.012);
  mate.setDepth(D + 5);
  f.bg(() => f.tween(mate, { x: W + 160, y: 60, angle: 400, duration: 520, ease: 'Quad.easeOut' }));
  // Silver laat zich niet wegduwen: hij zweeft terug, in zijn eigen gloed (en Shadow vindt dat niks)
  if (who === 'silver') f.bg(async () => {
    await f.wait(600);
    mate.setPosition(W + 120, 100).setAngle(0);
    const glow = over(s.add.image(mate.x, mate.y, ...artOf(who)).setOrigin(0.5, 1).setScale(mate.scale * 1.08).setTintFill(0x40f0d8).setAlpha(0.5).setDepth(D + 4.9));
    const stick = f.frame((_, t) => glow.setPosition(mate.x, mate.y + 3).setAlpha(0.42 + Math.sin(t / 90) * 0.12));
    f.sfx('beamcharge', 0.5, 1.6);
    await f.tween(mate, { x: 382, y: 184, duration: 560, ease: 'Back.easeOut' });
    f.sfx('shield', 0.5); f.flash(80, 0x40f0d8, 0.3);
    await f.tween(art, { angle: 3, duration: 60, yoyo: true, repeat: 2 });
    stick();
  });
  const plate = over(s.add.container(0, 80).setDepth(D + 6)), sg = s.add.graphics(), title = 'LONE WOLF!', sw = 220;
  slab(sg, W / 2 - sw / 2 - 7, 190, sw, 26, true, 14);
  plate.add([sg, text(s, W / 2, 197, title, KIT.textNavy, 16).setOrigin(0.5, 0)]);
  f.voice('shadowhah');
  await f.tween(plate, { y: 0, duration: 240, ease: 'Back.easeOut' });
  for (const [i, [id, what]] of chips.entries()) {
    const c = over(s.add.container(i ? 80 : -80, 0).setAlpha(0).setDepth(D + 6)), g = s.add.graphics(), t = text(s, 0, 0, what, KIT.text, 8, '#000000', 3), w = t.width + 20, x = i ? W / 2 + 6 : W / 2 - 8 - w;
    bold(g, x - 4, 228, w, 18, ...HERO_COLORS[id], 8); t.setPosition(x + 9, 233); c.add([g, t]);
    f.bg(() => f.tween(c, { x: 0, alpha: 1, duration: 200, delay: i * 110, ease: 'Quad.easeOut' }));
  }
  f.bg(() => f.tween(art, { x: 246, duration: 1500 }));
  await f.wait(1450);
  f.cut(); f.flash(170); next();
  f.bg(() => f.tween([pp, ps], { x: -W - 180, duration: 200, ease: 'Cubic.easeIn' }));
  f.tween(all.filter(o => o !== pp && o !== ps), { alpha: 0, duration: 200 }).then(() => f.drop(...all)).catch(() => {});
}

/** De groene Chaos Emerald, met een gloed eromheen. `out` laat hem weer verdwijnen. */
function emerald(f: Film, x: number, y: number, where: 'field' | 'film' | 'over', k = 1) {
  const depth = where === 'field' ? 15 : where === 'film' ? 73 : 78.7;
  const glow = f.add(f.scene.add.circle(x, y, 17 * k, EMERALD, 0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth - 0.1), where);
  const s = f.img('emeralds', 'emerald_green_0', x, y, 0, where, depth);
  const stop = f.frame((_, t) => { s.setFrame(`emerald_green_${Math.floor(t / 80) % 8}`); glow.setPosition(s.x, s.y).setScale((1 + Math.sin(t / 90) * 0.25) * Math.min(1, s.scale / k)); });
  f.bg(() => f.tween(s, { scale: k, duration: 220, ease: 'Back.easeOut' }));
  return { s, out: () => { stop(); f.drop(s, glow); } };
}

type Pose = [anim: string, at: number, ms: number];
/**
 * De combo in de stilstaande tijd: Shadow verschijnt steeds aan een andere kant en slaat of schopt. De vijanden schuiven bij elke klap
 * een stukje op en blijven daar hangen; op elk raakpunt blijft een flits staan die pas afgaat als de tijd weer loopt.
 */
async function combo(f: Film, w: World) {
  const marks: Array<{ s: Spr; foe: number }> = [], last = w.foes.length - 1;
  const mark = (i: number, dx = 0, dy = 0) => {
    // (verspreid over de rand van de vijand, anders zie je hem zelf niet meer)
    const c = mid(w.foes[i]), n = marks.filter(m => m.foe === i).length, a = n * 2.4 + i, r = n ? 0.42 : 0.2, box = w.foes[i];
    const s = f.spr('sh_burst', c.x + dx * 0.4 + Math.cos(a) * Math.min(70, box.displayWidth) * r, c.y + dy * 0.4 + Math.sin(a) * Math.min(60, box.displayHeight) * r, { ground: false, depth: 71, scale: 0.2, hold: true, rot: rnd(0, 3), tint: marks.length % 2 ? GLOW : 0xffc0dc });
    f.bg(async () => { await f.tween(s, { scale: 1.5, duration: 70 }); await f.tween(s, { scale: 0.62, duration: 130 }); });
    marks.push({ s, foe: i });
  };
  // grote bazen gaan minder hoog, anders vliegen ze boven het beeld uit
  const room = w.foes.map(x => Phaser.Math.Clamp((x.y - x.displayHeight - 26) / 60, 0.05, 1));
  const push = (i: number, dx: number, dy0: number) => { const x = w.foes[i], dy = dy0 < 0 ? dy0 * room[i] : dy0; for (const m of marks) if (m.foe === i) f.bg(() => f.tween(m.s, { x: `+=${dx}`, y: `+=${dy}`, duration: 90, ease: 'Quad.easeOut' })); f.bg(() => f.tween(x, { x: x.x + dx, y: x.y + dy, duration: 90, ease: 'Quad.easeOut' })); };
  /** `side`: aan welke kant van de vijand hij staat. De klap valt op de pose met index `hit`. */
  const blow = async (i: number, side: 1 | -1, poses: Pose[], hit: number, dx: number, dy: number, o: { up?: number; gap?: number } = {}) => {
    const c = mid(w.foes[i]), gap = Math.min(46, w.foes[i].displayWidth * 0.3) + (o.gap ?? 26), dir = -side as 1 | -1;
    await blink(f, w.sh, c.x + side * gap, c.y + 36 - (o.up ?? 0), dir, 40);
    for (const [n, [anim, at, ms]] of poses.entries()) {
      f.act(w.sh, anim, dir, { hold: true, at });
      if (n === hit) { mark(i, side * 8, rnd(-10, 10)); push(i, dx, dy); f.sfx('punch', 0.55, 0.8); f.shake(50, 0.003); }
      await f.wait(ms);
    }
  };
  const c0 = mid(w.foes[0]), c1 = mid(w.foes[last]);
  f.look({ x: (c0.x + c1.x) / 2, y: (c0.y + c1.y) / 2 - 8 }, w.foes[0].displayHeight > 90 ? 1.3 : last ? 1.5 : 1.8, 420);
  f.voice('shadowlaugh');
  await blow(0, -1, [['shd_chop', 1, 60], ['shd_chop', 2, 90], ['shd_chop', 3, 60]], 1, 5, 0);
  await blow(0, -1, [['shd_kick', 0, 50], ['shd_kick', 1, 50], ['shd_kick', 2, 110]], 1, 4, -26);
  await blow(last, 1, [['shd_backkick', 1, 50], ['shd_backkick', 2, 70], ['shd_backkick', 3, 90]], 1, -5, -8);
  await blow(last, -1, [['shd_upper', 2, 50], ['shd_upper', 3, 60], ['shd_upper', 4, 100]], 1, 4, -22);
  await blow(0, 1, [['shd_rocket', 1, 40], ['shd_rocket', 2, 40], ['shd_rocket', 3, 60], ['shd_rocket', 4, 70]], 2, -6, -10, { up: 8 });
  await blow(last, 1, [['shd_chop', 1, 40], ['shd_chop', 2, 70]], 1, -4, -4, { up: 8 });
  await blow(0, -1, [['shd_backkick', 2, 60], ['shd_backkick', 3, 60]], 0, 5, -4, { up: 8 });
  // als bal dwars door allebei, steeds sneller
  const red = f.trail(w.sh, RED, 18);
  f.act(w.sh, 'shadow_spin', 1, { rate: 1.8 }); f.sfx('spindash', 0.8);
  for (let n = 0; n < 6; n++) {
    const dir = (n % 2 ? -1 : 1) as 1 | -1, a = mid(w.foes[0]), b = mid(w.foes[last]), to = dir > 0 ? b : a, from = dir > 0 ? a : b;
    f.act(w.sh, 'shadow_spin', dir, { rate: 1.8 });
    w.sh.setPosition(from.x - dir * 86, from.y + 18 + (n % 3 - 1) * 20);
    const ms = Math.max(70, 150 - n * 16);
    f.bg(async () => { await f.wait(ms * 0.35); mark(dir > 0 ? 0 : last, rnd(-8, 8), rnd(-10, 10)); f.sfx('punch', 0.35, 0.9 + n * 0.06); if (last) { await f.wait(ms * 0.3); mark(dir > 0 ? last : 0, rnd(-8, 8), rnd(-10, 10)); } });
    await f.tween(w.sh, { x: to.x + dir * 86, y: to.y + 18 - (n % 3 - 1) * 20, duration: ms });
  }
  red();
  // en als laatste een duik van boven
  const t = mid(w.foes[0]);
  await blink(f, w.sh, t.x - 92, t.y - 40, 1, 60);
  f.act(w.sh, 'shd_eagle', 1, { hold: true });
  await f.wait(150);
  const pink = f.trail(w.sh, CHAOS, 16);
  f.sfx('dash', 0.8);
  f.bg(async () => { await f.wait(70); mark(0); push(0, 6, 6); if (last) { await f.wait(50); mark(last); push(last, 6, 6); } f.sfx('crit', 0.5); f.shake(120, 0.006); });
  await f.tween(w.sh, { x: c1.x + 70, y: c1.y + 60, duration: 190, ease: 'Quad.easeIn' });
  pink();
  f.act(w.sh, 'shd_land', 1, { once: true });
  await f.wait(220);
  return marks;
}

/** Een stilstaande klok achter het veld. */
function clock(f: Film, x: number, y: number) {
  const g = f.add(f.scene.add.graphics().setDepth(63).setAlpha(0), 'film'), R = 74;
  const draw = (m: number) => {
    g.clear().lineStyle(3, EMERALD, 0.8).strokeCircle(0, 0, R).lineStyle(1, 0xffffff, 0.6).strokeCircle(0, 0, R - 6);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 3 ? R - 14 : R - 20; g.lineStyle(i % 3 ? 1 : 3, 0xffffff, 0.8).lineBetween(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (R - 9), Math.sin(a) * (R - 9)); }
    g.lineStyle(4, 0xffffff, 0.9).lineBetween(0, 0, Math.cos(m / 12 - 1.2) * 34, Math.sin(m / 12 - 1.2) * 34).lineStyle(2, EMERALD, 1).lineBetween(0, 0, Math.cos(m - 1.57) * 54, Math.sin(m - 1.57) * 54);
  };
  g.setPosition(x, y); draw(0);
  const t = { v: 0 };
  f.bg(() => f.tween(g, { alpha: 0.75, duration: 200 }));
  // de wijzer tikt steeds langzamer, en stopt
  f.bg(async () => { for (const ms of [90, 120, 170, 240, 360]) { t.v += 0.52; draw(t.v); f.sfx('cursormove', 0.5, 0.8); await f.wait(ms); } });
  return g;
}

function loneWolf(id: string): FilmScript {
  const P = PARTNERS[id];
  let w!: World;
  return {
    async play(f, strike) {
      await f.wipe(id, 'shadow', () => { f.hideHeroes(); });
      await P.ask(f);
      // --- nee dus
      f.cut(); f.stripes('shadow'); f.img('cutin_shadowbase', undefined, 236, 276, 2, 'film', 66).setOrigin(0.5, 1); f.punch(1.12);
      await f.say('shadow', null, '...', { ms: 620 });
      f.focusLines({ x: 270, y: 110 }, 0xe8203a, 0.35, 130); f.punch(1.1);
      await f.say('shadow', null, '*Hmph.* I work *alone*.', { voice: 'shadowhmph', ms: 1350 });
      await loneCard(f, id, f.parts, () => {
        f.wide(); f.cam.snap();
        const shHome = { x: 214, y: 190 }, home = { x: 110, y: 204 };
        w = { home, shHome, p: f.spr(`${id}_idle`, home.x, home.y, { field: true }), sh: f.spr('shadow_idle', shHome.x, shHome.y, { field: true, depth: 11 }), foes: f.foes.slice(0, 2).map((_, i) => f.foe(i)) };
      });

      // --- op het veld: zijn partner geeft het nog niet op
      const flow = { v: 1 };
      f.frame(dt => { if (flow.v) w.go?.(dt * flow.v); });
      f.look({ x: 180, y: 150 }, 1.4, 500);
      await f.wait(260);
      await P.start(f, w);
      f.hush();

      // --- de groene Chaos Emerald. Terwijl hij hem pakt gaat alles om hem heen al langzamer
      flow.v = 0.35; w.p.anims.timeScale *= 0.35;
      f.act(w.sh, 'shd_point', 1, { hold: true, at: 1 });
      const gem = emerald(f, w.sh.x + 27, w.sh.y - 46, 'field');
      f.look({ x: w.sh.x, y: w.sh.y - 40 }, 1.8, 400); f.sfx('emeraldget', 0.8);
      await f.wait(520);
      const close = await f.panel('', { key: 'cutin_shadowbase', x: 84, y: 34, w: 306, h: 158, scale: 3, ox: -44, oy: 34, who: 'shadow', ms: 170 });
      const big = emerald(f, 352, 118, 'over', 3); f.sfx('beamcharge', 0.8);
      const shine = f.every(150, () => { const r = f.add(f.scene.add.circle(352, 118, 30).setStrokeStyle(3, GLOW).setDepth(78.6), 'over'); f.bg(async () => { await f.tween(r, { scale: 4, alpha: 0, duration: 420 }); f.drop(r); }); });
      await f.say('shadow', null, '*CHAOS...*', { ms: 950 });
      shine(); f.hush(); big.out(); await close.out(130);
      // hoog boven zijn hoofd
      f.act(w.sh, 'shd_windup', 1, { once: true, rate: 1.5 });
      f.bg(() => f.tween(gem.s, { x: w.sh.x + 4, y: w.sh.y - 92, duration: 240, ease: 'Back.easeOut' }));
      const rays = f.every(60, () => f.ring(gem.s.x, gem.s.y, rnd(0, 1) < 0.5 ? EMERALD : 0xffffff, rnd(60, 130), 320));
      f.voice('shadowhuh');
      await f.wait(420);
      rays();

      // --- de tijd staat stil
      const stopSh = w.sh;
      flow.v = 0; w.p.anims.pause(); w.extra?.anims.pause();
      const color = f.gray();
      w.sh = f.spr('shd_armsup', stopSh.x, stopSh.y, { depth: 72 }); f.drop(stopSh); gem.out();
      const held = emerald(f, w.sh.x + 4, w.sh.y - 92, 'film', 1);
      f.flash(180, EMERALD, 0.85); f.shake(220, 0.009); f.sfx('freeze', 0.9); f.sfx('bigexplosion', 0.35);
      for (const [i, c] of [EMERALD, 0xffffff, GLOW].entries()) f.ring(held.s.x, held.s.y, c, 560 + i * 90, 520 + i * 130, 'film');
      const tick = clock(f, 250, 92);
      await f.say('shadow', 'angry', '*...CONTROL!*', { ms: 900 });
      f.hush();
      f.act(w.sh, 'shd_point', 1, { hold: true, at: 1 });
      await f.tween(held.s, { x: w.sh.x + 27, y: w.sh.y - 46, duration: 180, ease: 'Sine.easeInOut' });
      held.out(); await f.wait(160);
      f.look({ x: w.p.x + 50, y: 150 }, 1.6, 600);
      await P.frozen(f, w);
      f.hush();

      // --- een combo tegen vijanden die stilstaan: elke klap blijft als een lichtflits in de lucht hangen
      const base = w.foes.map(x => ({ x: x.x, y: x.y }));
      f.bg(() => f.tween(tick, { alpha: 0.25, duration: 300 }));
      const marks = await combo(f, w);
      f.wide(400);
      const back = { x: lerp(w.p.x, w.foes[0].x, 0.62), y: 196 };
      await blink(f, w.sh, back.x, back.y, -1, 160);
      await f.wait(200);
      f.act(w.sh, 'shd_turnaway', -1, { once: true });
      const eyes = await f.panel('', { key: 'cutin_shadowbase', x: 50, y: 58, w: 356, h: 112, scale: 4, ox: -60, oy: 46, who: 'shadow', ms: 170 });
      await f.say('shadow', null, 'Your time... is *UP*.', { ms: 1300 });
      f.hush(); await eyes.out(120);
      // --- de emerald nog één keer omhoog: de tijd loopt weer, en alles wat hij deed gebeurt nu tegelijk
      f.act(w.sh, 'shd_armsup', -1, { hold: true, at: 1 });
      const last = emerald(f, w.sh.x - 4, w.sh.y - 92, 'film'); f.sfx('emeraldget', 0.7);
      await f.wait(360);
      f.sfx('confirm', 0.9, 0.8); f.ring(last.s.x, last.s.y, EMERALD, 420, 360, 'film');
      await f.wait(120);
      color(); f.flash(130, EMERALD, 0.7); f.drop(tick); last.out();
      flow.v = 1; w.p.anims.timeScale = 1; w.p.anims.resume(); w.extra?.anims.resume();
      P.resume?.(f, w);
      // Shadow hoort nu weer bij het veld
      const sh = w.sh; w.sh = f.spr('shadow_idle', sh.x, sh.y, { field: true, depth: 12, dir: -1 }); f.drop(sh);
      const spots = marks.map(m => { const q = { x: m.s.x, y: m.s.y, foe: m.foe }; f.drop(m.s); return q; });
      f.look({ x: base.reduce((n, q) => n + q.x, 0) / base.length, y: 92 }, 1.45, 260);
      const air = w.foes.map(x => ({ x: x.x, y: x.y })), rattle = f.frame((_, t) => w.foes.forEach((x, i) => x.setPosition(air[i].x + Math.sin(t / 15 + i) * 4, air[i].y + Math.cos(t / 19) * 3)));
      for (const [i, q] of spots.entries()) {
        f.fx(i % 3 ? 'fx_burst' : 'sh_spear_hit', q.x, q.y, { field: true, scale: i % 3 ? 1.1 : 1.2 }); f.tap(w.foes[q.foe], { n: 2, burst: 'sh_spear_hit' });
        await f.wait(Math.max(34, 80 - i * 5));
      }
      rattle();
      // de lucht in, en dan hard naar beneden
      f.sfx('rocketup', 0.6);
      await f.all(...w.foes.map((x, i) => f.tween(x, { x: base[i].x, y: 24, angle: i ? -200 : 200, duration: 220, ease: 'Quad.easeOut' })));
      await f.all(...w.foes.map((x, i) => f.tween(x, { y: base[i].y, angle: i ? -360 : 360, duration: 170, ease: 'Quad.easeIn' })));
      f.hitsDone(); f.foesBack(...w.foes);
      const a0 = mid(f.foes[0]);
      f.fx('sdx_boom', a0.x, f.foes[0].y + 8, { field: true, ground: true, scale: 2.2 });
      f.boom(a0, [EMERALD, CHAOS], { size: 1.1, anim: 'sh_spear_hit' });
      strike();
      // hij loopt weg en kijkt niet om
      f.act(w.sh, 'shd_skate', -1, { rate: 0.7 });
      f.bg(() => f.tween(w.sh, { x: w.sh.x - 70, y: 204, duration: 1500, ease: 'Sine.easeOut' }));
    },
    async second(f, strike) {
      const b = f.foes[1], p = mid(b);
      f.fx('sdx_boom', p.x, b.y + 8, { field: true, ground: true, scale: 2.2 });
      f.boom(p, [CHAOS, EMERALD], { size: 0.9, anim: 'sh_spear_hit' });
      strike();
    },
    async outro(f) {
      const h = f.hero(id).home, sh = f.hero('shadow').home;
      await f.wait(200);
      await f.wipe('shadow', id, () => {
        f.look({ x: (h.x + sh.x) / 2, y: 160 }, 1.7); f.cam.snap();
        w = { ...w, home: h, shHome: sh, foes: [], extra: undefined, paper: undefined, go: undefined, p: w.p, sh: f.spr('shadow_idle', sh.x, sh.y, { field: true, dir: (h.x < sh.x ? 1 : -1) as 1 | -1 }) };
      });
      await P.outro(f, w);
      f.hush();
    },
  };
}

export const SHADOW_FILMS = { loneSonic: loneWolf('sonic'), loneTails: loneWolf('tails'), loneKnuckles: loneWolf('knuckles'), loneAmy: loneWolf('amy'), loneCream: loneWolf('cream'), loneSilver: loneWolf('silver') };
