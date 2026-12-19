import Phaser from 'phaser';

// ---------------------------------------------------------------------------
// Sfeer per zone: kleine deeltjes achter de vechters en voor de achtergrond (blaadjes in Leaf Forest,
// vonkjes in Hot Crater, sneeuw in Twinkle Snow...). Twee lagen: ver weg klein, langzaam en doffer,
// dichtbij groter en sneller; dat geeft diepte. Alles loopt op echte tijd (niet op de battle-snelheid
// en niet stil tijdens de hit-stop), zodat de achtergrond rustig blijft wat er ook gebeurt.
// ---------------------------------------------------------------------------

const FIELD_W = 480;

/** Pixel-sprites als tekst: elk teken een kleur uit het palet, '.' is leeg. */
const SPRITES: Record<string, { rows: string[][]; pal: Record<string, number> }> = {
  // muzieknootje (wit, krijgt per deeltje een kleur)
  note: { pal: { w: 0xffffff, o: 0x281060 }, rows: [['...o..', '...oo.', '...owo', '...o..', '.ooo..', 'owwo..', '.oo...']] },
  snowS: { pal: { w: 0xffffff }, rows: [['w']] },
  snowM: { pal: { w: 0xffffff, c: 0xcfe8ff }, rows: [['.c.', 'cwc', '.c.']] },
  snowL: { pal: { w: 0xffffff, c: 0xcfe8ff }, rows: [['..c..', 'c.w.c', '.www.', 'c.w.c', '..c..']] },
  ember: { pal: { y: 0xfff2a0, o: 0xff8a2a }, rows: [['.o.', 'oyo', '.o.']] },
  ash: { pal: { a: 0x8a8090 }, rows: [['aa']] },
  glow: { pal: { y: 0xfff6c0, o: 0xffc860 }, rows: [['.o.', 'oyo', '.o.']] },
  sparkS: { pal: { w: 0xffffff, c: 0xbfefff }, rows: [['.c.', 'cwc', '.c.']] },
  sparkL: { pal: { w: 0xffffff, c: 0xbfefff }, rows: [['..c..', '..c..', 'ccwcc', '..c..', '..c..']] },
  bird: { pal: { b: 0x28305a }, rows: [['b...b', '.b.b.', '..b..'], ['.....', 'bb.bb', '..b..']] },
  rock: { pal: { b: 0xb8a8c8, B: 0xe8e0f0, d: 0x6a5a80 }, rows: [['.bb.', 'bBBb', 'bBbd', '.bd.']] },
  mote: { pal: { w: 0xfff6ff }, rows: [['w']] },
  star: { pal: { w: 0xffffff, c: 0xa8c8ff }, rows: [['.c.', 'cwc', '.c.']] },
};

/** Alle pixel-sprites één keer als texture maken (frames heten amb_<naam>_<i>). */
function ensureTextures(scene: Phaser.Scene) {
  for (const [name, def] of Object.entries(SPRITES)) {
    def.rows.forEach((rows, i) => {
      const key = `amb_${name}_${i}`;
      if (scene.textures.exists(key)) return;
      const w = Math.max(...rows.map(r => r.length)), h = rows.length;
      const g = scene.make.graphics({}, false);
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') g.fillStyle(def.pal[ch]).fillRect(x, y, 1, 1); }));
      g.generateTexture(key, w, h);
      g.destroy();
    });
  }
  if (!scene.textures.exists('amb_wisp_0')) {
    const g = scene.make.graphics({}, false);
    g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 44, 3, 1.5);
    g.generateTexture('amb_wisp_0', 44, 3);
    g.destroy();
  }
}

type Range = [number, number];
interface Layer {
  /** sprite(s): pixel-sprite uit SPRITES, of een eigen texture/frame (de ballonnen) */
  sprite: string;
  /** meerdere frames die rondgaan (ronddraaiend blaadje, vogel die klapwiekt) */
  frames?: number;
  frameMs?: number;
  /** Phaser-animatie op het deeltje (ballonnen) */
  anim?: string;
  /** deeltjes per seconde */
  rate: number;
  /** waar ze ontstaan: boven, onder, links, rechts of overal in het veld */
  from: 'top' | 'bottom' | 'left' | 'right' | 'anywhere';
  vx: Range; vy: Range;
  /** heen-en-weer wiegen: px en keer per seconde */
  sway?: Range; swayHz?: Range;
  scale: Range;
  alpha: Range;
  /** hoe lang (s); bij 'anywhere' ook in- en uitfaden */
  life: Range;
  depth: number;
  add?: boolean;
  /** kleuren (tint) waar er per deeltje één uit gekozen wordt */
  tints?: number[];
  /** knipperen/fonkelen: keer per seconde */
  twinkle?: number;
  /** een groepje tegelijk (vogels) */
  group?: Range;
  /** hoogte waartussen ze ontstaan bij 'left'/'right' */
  band?: Range;
  max?: number;
}

/** Het veld boven het paneel (onder de y van het paneel ligt de HUD). */
const FIELD_HEIGHT = 222;

const ZONES: Record<string, Layer[]> = {
  // Route 99: af en toe een zwermpje vogels ver weg in de lucht
  route99: [
    { sprite: 'bird', frames: 2, frameMs: 220, rate: 0.16, from: 'left', band: [18, 70], group: [3, 5], vx: [22, 30], vy: [-2, 2], scale: [1, 1], alpha: [0.75, 0.9], life: [30, 30], depth: 0.4 },
  ],
  // Sunset Hill: warme lichtjes en pluisjes die opstijgen in het avondlicht
  sunset: [
    { sprite: 'glow', rate: 1.2, from: 'bottom', vx: [-4, 4], vy: [-10, -18], sway: [4, 10], swayHz: [0.2, 0.4], scale: [1, 1], alpha: [0.5, 0.9], life: [14, 20], depth: 0.4, add: true, twinkle: 0.8 },
    { sprite: 'glow', rate: 0.4, from: 'bottom', vx: [-6, 6], vy: [-16, -24], sway: [8, 14], swayHz: [0.2, 0.4], scale: [2, 2], alpha: [0.7, 1], life: [12, 14], depth: 1.5, add: true, twinkle: 0.6 },
  ],
  // Hot Crater: opstijgende vonkjes en neerdwarrelende as
  hotcrater: [
    { sprite: 'ember', rate: 3, from: 'bottom', vx: [-8, 8], vy: [-24, -44], sway: [3, 8], swayHz: [0.5, 1.2], scale: [1, 1], alpha: [0.6, 1], life: [6, 9], depth: 0.4, add: true, twinkle: 3, tints: [0xffffff, 0xffd0a0, 0xffa080] },
    { sprite: 'ember', rate: 0.9, from: 'bottom', vx: [-10, 10], vy: [-40, -60], sway: [6, 12], swayHz: [0.6, 1.2], scale: [2, 2], alpha: [0.8, 1], life: [4, 6], depth: 1.5, add: true, twinkle: 4 },
    { sprite: 'ash', rate: 1.2, from: 'top', vx: [-6, 6], vy: [8, 14], sway: [4, 8], swayHz: [0.3, 0.6], scale: [1, 1], alpha: [0.4, 0.7], life: [25, 25], depth: 0.4 },
  ],
  // Toy Kingdom: de ballonnen die er al waren
  toy: [
    { sprite: 'fx_balloon_blue_0', anim: 'balloon_', rate: 0.38, from: 'bottom', vx: [0, 0], vy: [-32, -46], sway: [12, 30], swayHz: [0.2, 0.3], scale: [1, 1], alpha: [0.9, 0.9], life: [14, 14], depth: 0.5 },
  ],
  // Music Plant: muzieknootjes in de zone-kleuren die omhoog dobberen
  musicplant: [
    { sprite: 'note', rate: 0.9, from: 'bottom', vx: [-4, 4], vy: [-14, -22], sway: [6, 12], swayHz: [0.3, 0.5], scale: [1, 1], alpha: [0.6, 0.8], life: [14, 18], depth: 0.4, tints: [0xff8ad0, 0x8ad8ff, 0xffe070, 0x9cff8a] },
    { sprite: 'note', rate: 0.35, from: 'bottom', vx: [-6, 6], vy: [-22, -30], sway: [10, 16], swayHz: [0.3, 0.5], scale: [2, 2], alpha: [0.9, 1], life: [10, 12], depth: 1.5, tints: [0xff8ad0, 0x8ad8ff, 0xffe070, 0x9cff8a] },
  ],
  // Twinkle Snow: sneeuw; klein en langzaam ver weg, grote vlokken dichtbij
  twinkle: [
    { sprite: 'snowS', rate: 7, from: 'top', vx: [-4, 2], vy: [12, 20], sway: [2, 5], swayHz: [0.3, 0.6], scale: [1, 1], alpha: [0.5, 0.8], life: [20, 20], depth: 0.4 },
    { sprite: 'snowM', rate: 2.2, from: 'top', vx: [-8, 2], vy: [24, 34], sway: [4, 8], swayHz: [0.3, 0.6], scale: [1, 1], alpha: [0.8, 1], life: [12, 12], depth: 0.6 },
    { sprite: 'snowL', rate: 0.5, from: 'top', vx: [-12, 2], vy: [40, 52], sway: [6, 10], swayHz: [0.3, 0.5], scale: [1, 1], alpha: [0.9, 1], life: [8, 8], depth: 1.5 },
  ],
  // Ice Paradise: diamond dust, fonkelende ijsglinsters die langzaam zakken
  iceparadise: [
    { sprite: 'sparkS', rate: 3, from: 'anywhere', vx: [-3, 3], vy: [3, 8], scale: [1, 1], alpha: [0.6, 1], life: [1.6, 2.6], depth: 0.4, add: true, twinkle: 1.5 },
    { sprite: 'sparkL', rate: 0.8, from: 'anywhere', vx: [-3, 3], vy: [4, 10], scale: [1, 1], alpha: [0.8, 1], life: [1.4, 2], depth: 1.5, add: true, twinkle: 1 },
  ],
  // Sky Canyon: wolkenslierten en windstrepen die voorbij schieten
  skycanyon: [
    { sprite: 'wisp', rate: 1.2, from: 'right', band: [10, 200], vx: [-140, -200], vy: [0, 0], scale: [1, 1], alpha: [0.18, 0.3], life: [6, 6], depth: 0.4 },
    { sprite: 'wisp', rate: 0.5, from: 'right', band: [30, 210], vx: [-260, -340], vy: [0, 0], scale: [2, 2], alpha: [0.3, 0.45], life: [4, 4], depth: 1.5 },
  ],
  // ruimte-arena's: fonkelende sterren en langzaam drijvend ruimtestof
  xzone: [
    { sprite: 'star', rate: 1.6, from: 'anywhere', vx: [0, 0], vy: [0, 0], scale: [1, 1], alpha: [0.6, 1], life: [2, 3.5], depth: 0.4, add: true, twinkle: 1.2 },
    { sprite: 'mote', rate: 1.2, from: 'right', band: [0, 210], vx: [-10, -18], vy: [-2, 2], scale: [1, 2], alpha: [0.3, 0.6], life: [40, 40], depth: 0.4 },
  ],
  // Chaos Angel: zwevende stukjes steen en stofjes die langzaam opstijgen
  chaosangel: [
    { sprite: 'rock', rate: 0.5, from: 'bottom', vx: [-4, 4], vy: [-8, -14], sway: [3, 6], swayHz: [0.2, 0.3], scale: [1, 1], alpha: [0.6, 0.8], life: [25, 25], depth: 0.4 },
    { sprite: 'rock', rate: 0.2, from: 'bottom', vx: [-6, 6], vy: [-14, -20], sway: [4, 8], swayHz: [0.2, 0.3], scale: [2, 2], alpha: [0.9, 1], life: [18, 18], depth: 1.5 },
    { sprite: 'mote', rate: 1.5, from: 'bottom', vx: [-3, 3], vy: [-6, -12], sway: [2, 5], swayHz: [0.3, 0.6], scale: [1, 1], alpha: [0.4, 0.7], life: [25, 25], depth: 0.4 },
  ],
};
ZONES.xx = ZONES.xzone;
ZONES.finalspace = ZONES.xzone;

const BALLOONS = ['blue', 'yellow', 'red', 'green'];

interface Particle {
  spr: Phaser.GameObjects.Sprite;
  layer: Layer;
  x: number; y: number; vx: number; vy: number;
  sway: number; swayHz: number; phase: number;
  age: number; life: number; alpha: number;
  frame: number; frameT: number;
}

const R = (r: Range) => r[0] + Math.random() * (r[1] - r[0]);

/** Sfeer in een vak in plaats van over het hele veld (de keuze in de Sonic Factory): de deeltjes in `into`, met `mask`. */
export interface AmbienceBox { into: Phaser.GameObjects.Container; mask?: Phaser.Display.Masks.GeometryMask; x: number; y: number; w: number; h: number }

/**
 * Start de sfeer van een achtergrond (de key uit BACKDROPS). Geeft een stop-functie terug die de deeltjes
 * rustig laat vervagen (`now` = meteen weg). Zonder sfeer voor die key: niets. Met `box` in dat vak.
 */
export function startAmbience(scene: Phaser.Scene, key: string, box?: AmbienceBox): (now?: boolean) => void {
  const layers = ZONES[key];
  if (!layers) return () => {};
  const W = box?.w ?? FIELD_W, FIELD_H = box?.h ?? FIELD_HEIGHT, OX = box?.x ?? 0, OY = box?.y ?? 0;
  ensureTextures(scene);
  const parts: Particle[] = [];
  const debt = layers.map(() => 0);

  const spawn = (layer: Layer, prewarm = false) => {
    const n = layer.group ? Math.round(R(layer.group)) : 1;
    const gx = Math.random(), gy = layer.band ? R(layer.band) : 0;
    for (let i = 0; i < n; i++) {
      if (layer.max && parts.filter(p => p.layer === layer).length >= layer.max) return;
      const scale = Math.round(R(layer.scale));
      const isPixel = !!SPRITES[layer.sprite] || layer.sprite === 'wisp';
      const tex = isPixel ? `amb_${layer.sprite}_0` : layer.sprite;
      const spr = scene.add.sprite(0, 0, tex).setScale(scale).setDepth(layer.depth);
      if (box) { box.into.add(spr); if (box.mask) spr.setMask(box.mask); }
      if (layer.add) spr.setBlendMode(Phaser.BlendModes.ADD);
      if (layer.tints) spr.setTint(layer.tints[Math.floor(Math.random() * layer.tints.length)]);
      if (layer.anim) { const c = BALLOONS[Math.floor(Math.random() * BALLOONS.length)]; spr.setTexture(`fx_balloon_${c}_0`).play(`${layer.anim}${c}`); }
      let x = 0, y = 0;
      const m = 12;
      if (layer.from === 'top') { x = Math.random() * (W + 60) - 30; y = -m; }
      else if (layer.from === 'bottom') { x = Math.random() * W; y = FIELD_H + m + (layer.anim ? 30 : 0); }
      else if (layer.from === 'left') { x = -m - i * 14 - gx * 10; y = gy + (i % 2) * 6 + Math.random() * 4; }
      else if (layer.from === 'right') { x = W + m + Math.random() * 30; y = R(layer.band ?? [0, FIELD_H]); }
      else { x = Math.random() * W; y = Math.random() * (FIELD_H - 20); }
      const p: Particle = {
        spr, layer, x, y,
        // een groepje (vogels) vliegt even snel, anders valt het uit elkaar
        vx: layer.group ? (layer.vx[0] + layer.vx[1]) / 2 : R(layer.vx), vy: R(layer.vy),
        sway: layer.sway ? R(layer.sway) : 0, swayHz: layer.swayHz ? R(layer.swayHz) : 0, phase: Math.random() * Math.PI * 2,
        age: 0, life: R(layer.life), alpha: R(layer.alpha), frame: Math.floor(Math.random() * (layer.frames ?? 1)), frameT: 0,
      };
      // al een tijdje bezig (bij het begin van een gevecht staat het veld meteen vol)
      if (prewarm && layer.from !== 'left') {
        const t = Math.random() * Math.min(p.life, 14);
        p.x += p.vx * t; p.y += p.vy * t; p.age = layer.from === 'anywhere' ? Math.random() * p.life : t;
      }
      parts.push(p);
    }
  };

  // veld meteen gevuld
  layers.forEach(layer => {
    // een zwermpje vogels al halverwege, zodat je niet eerst een halve minuut op de eerste wacht
    if (layer.from === 'left') { const before = parts.length; spawn(layer); parts.slice(before).forEach(p => { p.x += W * (0.25 + Math.random() * 0.3); }); return; }
    const n = Math.round(layer.rate * Math.min(10, R(layer.life)));
    for (let i = 0; i < n; i++) spawn(layer, true);
  });

  let fading = false;
  const update = () => {
    const dt = Math.min(scene.game.loop.delta, 60) / 1000;
    if (!fading) layers.forEach((layer, i) => {
      debt[i] += layer.rate * dt;
      while (debt[i] >= 1) { debt[i] -= 1; spawn(layer); }
    });
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], L = p.layer;
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const sx = p.sway ? Math.sin(p.phase + p.age * p.swayHz * Math.PI * 2) * p.sway : 0;
      p.spr.setPosition(OX + Math.round(p.x + sx), OY + Math.round(p.y));
      if (L.frames && L.frames > 1) {
        p.frameT += dt * 1000;
        if (p.frameT >= (L.frameMs ?? 200)) { p.frameT = 0; p.frame = (p.frame + 1) % L.frames; p.spr.setTexture(`amb_${L.sprite}_${p.frame}`); }
      }
      let a = p.alpha;
      if (L.from === 'anywhere') a *= Math.sin(Math.min(1, p.age / p.life) * Math.PI);   // in- en uitfaden op zijn plek
      if (L.twinkle) a *= 0.55 + 0.45 * Math.sin(p.phase * 3 + p.age * L.twinkle * Math.PI * 2);
      if (fading) p.alpha = Math.max(0, p.alpha - dt * 2.5);
      p.spr.setAlpha(Math.max(0, a));
      const out = p.y < -40 || p.y > FIELD_H + 60 || p.x < -80 || p.x > W + 80;
      if (p.age >= p.life || (out && p.age > 0.5) || (fading && p.alpha <= 0)) { p.spr.destroy(); parts.splice(i, 1); }
    }
    if (fading && !parts.length) scene.events.off(Phaser.Scenes.Events.UPDATE, update);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  const kill = () => { scene.events.off(Phaser.Scenes.Events.UPDATE, update); parts.forEach(p => p.spr.destroy()); parts.length = 0; };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, kill);
  return (now = false) => { if (now) kill(); else fading = true; };
}
