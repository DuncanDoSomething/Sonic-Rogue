import Phaser from 'phaser';

type Pt = { x: number; y: number };
/** zet een plek op de kaart (pixels van world_map.png) om naar een plek in de scène */
type ToWorld = (x: number, y: number) => Pt;

const DEPTH = 1;   // boven de kaart, onder de route, de markers en het hoofdje

/** kleine pixel-textures (één keer gemaakt): wit, zodat ze per detail getint kunnen worden */
function makeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('mapfx_note')) return;
  const sprite = (key: string, rows: string[], colors: Record<string, number>, outline = true) => {
    const h = rows.length, w = rows[0].length;
    const g = scene.add.graphics();
    const filled = (x: number, y: number) => rows[y]?.[x] !== undefined && rows[y][x] !== '.';
    if (outline) {
      g.fillStyle(0x10131c, 1);
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) g.fillRect(x + 1, y + 1, 1, 1);
      }
    }
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle(colors[ch], 1).fillRect(x + 1, y + 1, 1, 1);
    }));
    g.generateTexture(key, w + 2, h + 2);
    g.destroy();
  };
  sprite('mapfx_note', ['..X..', '..XX.', '..X.X', '..X..', '.XX..', 'XXX..', '.X...'], { X: 0xffffff });
  sprite('mapfx_spark', ['..X..', '..X..', 'XXXXX', '..X..', '..X..'], { X: 0xffffff }, false);
  sprite('mapfx_flake', ['.X.', 'XBX', '.X.'], { X: 0xffffff, B: 0xd8f0ff }, false);
  sprite('mapfx_spark_s', ['.X.', 'XXX', '.X.'], { X: 0xffffff }, false);
  sprite('mapfx_cloud', [
    '.....XXXX.......',
    '..XXXXXXXXX.XX..',
    '.XXXXXXXXXXXXXX.',
    'XXXXXXXXXXXXXXXX',
    '.BBBBBBBBBBBBBB.',
  ], { X: 0xffffff, B: 0xc8e0f8 }, false);
  sprite('mapfx_puff', ['..XXX..', '.XLLXX.', 'XLLXXXX', 'XLXXXXD', 'XXXXXXD', '.XXXDD.', '..DDD..'],
    { X: 0x9a94a8, L: 0xc4bece, D: 0x6e6a7c }, false);

  // aurora: een verticale streep licht die van boven fel is en naar onder uitdooft
  {
    const ah = 26;
    const ag = scene.add.graphics();
    for (let r = 0; r < ah; r++) {
      const t = r / (ah - 1);
      ag.fillStyle(0xffffff, t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75).fillRect(0, r, 2, 1);
    }
    ag.generateTexture('mapfx_aurora', 2, ah);
    ag.destroy();
  }

  // schijnwerper-bundel: smal bij de lamp, breed en vaag aan het eind
  const L = 40, top = 13;
  const g = scene.add.graphics();
  for (let r = 0; r < L; r++) {
    const t = r / (L - 1);                 // 0 = bovenkant (ver weg), 1 = bij de lamp
    const w = Math.max(1, Math.round(top - (top - 1) * t));
    g.fillStyle(0xfff6c8, 0.14 + 0.5 * t).fillRect(Math.round((top - w) / 2), r, w, 1);
  }
  g.generateTexture('mapfx_beam', top, L);
  g.destroy();
}

/**
 * Per zone één bewegend detail op de wereldkaart (puur sfeer, alles in een eigen laag boven de kaart). De plekken zijn
 * pixels van world_map.png (v2, Sonic Rush-stijl):
 * Route 99 een knipperend baken, Leaf Forest glinsteringen en twee watervallen, Sunset Hill de gouden waterval,
 * Toy Kingdom twinkelende sterretjes langs de regenboog, Music Plant muzieknootjes, Twinkle Snow sneeuw,
 * Ice Paradise twee zwaaiende schijnwerpers, Hot Crater rookwolkjes, Sky Canyon drijvende wolkjes
 * en het ruimtestation gloeiende ogen tussen twinkelende sterren.
 */
export function addMapDetails(scene: Phaser.Scene, at: ToWorld) {
  makeTextures(scene);
  const rnd = Phaser.Math.Between;
  const every = (delay: number, fn: () => void) => scene.time.addEvent({ delay, loop: true, callback: fn });

  // Route 99: rood baken bovenop de toren
  {
    const p = at(97, 16);
    const glow = scene.add.circle(p.x, p.y, 3, 0xff3030, 0.45).setDepth(DEPTH);
    const lamp = scene.add.rectangle(p.x, p.y, 2, 2, 0xff5040).setDepth(DEPTH);
    every(500, () => { const on = !lamp.visible; lamp.setVisible(on); glow.setVisible(on); });
  }

  // Leaf Forest: glinsteringen op de vijver en het water in de loop
  {
    const spots: [number, number][] = [[58, 190], [72, 193], [92, 189], [104, 192], [118, 94], [132, 90], [106, 99], [160, 92]];
    every(380, () => {
      const [x, y] = Phaser.Utils.Array.GetRandom(spots);
      const p = at(x + rnd(-2, 2), y + rnd(-1, 1));
      const s = scene.add.image(p.x, p.y, 'mapfx_spark_s').setDepth(DEPTH).setAlpha(0);
      scene.tweens.add({ targets: s, alpha: 1, duration: 220, yoyo: true, hold: 120, onComplete: () => s.destroy() });
    });
  }

  // watervallen: water dat naar beneden stroomt, met spetters onderaan (Leaf Forest blauw, Sunset Hill goud)
  {
    const fall = (x0: number, x1: number, y0: number, y1: number, rate: number, cols = [0xffffff, 0xb8ecff]) => {
      every(rate, () => {
        const a = at(rnd(x0, x1), y0), b = at(0, y1);
        const streak = scene.add.rectangle(a.x, a.y, 1, 3, Phaser.Utils.Array.GetRandom(cols)).setDepth(DEPTH).setOrigin(0.5, 0);
        scene.tweens.add({
          targets: streak, y: b.y - 3, duration: (y1 - y0) * 38, ease: 'Quad.easeIn',
          onComplete: () => {
            streak.destroy();
            const s = scene.add.rectangle(a.x + rnd(-2, 2), b.y - 1, 1, 1, 0xffffff).setDepth(DEPTH);
            scene.tweens.add({ targets: s, y: s.y - 3, alpha: 0, duration: 260, onComplete: () => s.destroy() });
          },
        });
      });
    };
    fall(77, 86, 155, 176, 110);
    fall(143, 151, 86, 99, 150);
    fall(263, 275, 50, 72, 90, [0xffffff, 0xfff0a0, 0xffd040]);
  }

  // Toy Kingdom: ballonnen die langzaam opstijgen en heen en weer wiegen (zoals in het gevecht)
  {
    const colors = ['blue', 'yellow', 'red', 'green'];
    every(1300, () => {
      const c = Phaser.Utils.Array.GetRandom(colors);
      if (!scene.textures.exists(`fx_balloon_${c}_0`)) return;
      const p = at(rnd(236, 318), rnd(118, 138));
      const b = scene.add.sprite(p.x, p.y, `fx_balloon_${c}_0`).setScale(0.3).setDepth(DEPTH).setAlpha(0);
      if (scene.anims.exists(`balloon_${c}`)) b.play(`balloon_${c}`);
      const rise = rnd(70, 95);
      scene.tweens.add({ targets: b, y: p.y - rise, duration: rise * 70, ease: 'Sine.easeIn', onComplete: () => b.destroy() });
      scene.tweens.add({ targets: b, x: p.x + rnd(-5, 5), duration: rnd(1100, 1500), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      scene.tweens.add({ targets: b, alpha: 1, duration: 500, yoyo: true, hold: rise * 70 - 1300 });
    });
  }

  // Toy Kingdom: sterretjes die oplichten langs de regenboog en de hoogste torenspits
  {
    const cx = 277, cy = 124, rx = 62, ry = 38;
    every(300, () => {
      const top = rnd(0, 5) === 0;
      const ang = Phaser.Math.DegToRad(rnd(195, 345));
      const p = top ? at(277, 84) : at(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry);
      const s = scene.add.image(Math.round(p.x), Math.round(p.y), 'mapfx_spark').setDepth(DEPTH).setAlpha(0)
        .setTint(Phaser.Utils.Array.GetRandom([0xffffff, 0xfff4a0, 0xffd0f0]));
      scene.tweens.add({ targets: s, alpha: 1, duration: 200, yoyo: true, hold: 150, onComplete: () => s.destroy() });
    });
  }

  // Music Plant: muzieknootjes die opstijgen uit de speaker, de gitaar en de piano
  {
    const from: [number, number][] = [[278, 150], [246, 162], [314, 160], [228, 182]];
    every(520, () => {
      const [x, y] = Phaser.Utils.Array.GetRandom(from);
      const p = at(x, y);
      const n = scene.add.image(p.x, p.y, 'mapfx_note').setDepth(DEPTH).setAlpha(0)
        .setTint(Phaser.Utils.Array.GetRandom([0xffffff, 0xff9ad8, 0xc8a8ff, 0xfff080]));
      const sway = rnd(0, 1) ? 1 : -1;
      scene.tweens.add({ targets: n, y: p.y - 16, duration: 1500, ease: 'Sine.easeOut', onComplete: () => n.destroy() });
      scene.tweens.add({ targets: n, x: p.x + 4 * sway, duration: 375, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
      scene.tweens.add({ targets: n, alpha: 1, duration: 250, yoyo: true, hold: 900 });
    });
  }

  // Twinkle Snow: het noorderlicht golft: verticale strepen licht (roze en groen) die zacht oplichten, langer en korter
  // worden en samen heen en weer deinen, over de aurora van de kaart heen
  {
    const curtain = scene.add.container(0, 0).setDepth(DEPTH);
    for (let i = 0; i < 26; i++) {
      const x = 362 + i * 3 + rnd(0, 1);
      const wave = Math.sin(i * 0.55) * 4;
      const p = at(x, 9 + wave);
      const ray = scene.add.image(p.x, p.y, 'mapfx_aurora').setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(i % 3 === 0 ? 0x9affd0 : i % 3 === 1 ? 0xff9ae0 : 0xc8a0ff).setAlpha(0.15);
      curtain.add(ray);
      scene.tweens.add({ targets: ray, alpha: { from: 0.08, to: 0.6 }, duration: rnd(900, 1500), yoyo: true, repeat: -1, delay: i * 110, ease: 'Sine.easeInOut' });
      scene.tweens.add({ targets: ray, scaleY: { from: 0.7, to: 1.25 }, duration: rnd(1300, 2000), yoyo: true, repeat: -1, delay: i * 80, ease: 'Sine.easeInOut' });
    }
    scene.tweens.add({ targets: curtain, x: 4, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // Twinkle Snow: sneeuwvlokjes die over het eiland dwarrelen
  {
    // ze beginnen boven het eiland (boven de zee), anders vallen witte vlokjes weg tegen de witte sneeuw
    every(90, () => {
      const p = at(rnd(348, 452), rnd(8, 40));
      const big = rnd(0, 2) === 0;
      const f = big ? scene.add.image(p.x, p.y, 'mapfx_flake') : scene.add.rectangle(p.x, p.y, 1, 1, 0xffffff);
      f.setDepth(DEPTH).setAlpha(0);
      scene.tweens.add({ targets: f, y: p.y + rnd(18, 28), duration: 2000, onComplete: () => f.destroy() });
      scene.tweens.add({ targets: f, x: p.x + rnd(-4, 4), duration: 900, yoyo: true, ease: 'Sine.easeInOut' });
      scene.tweens.add({ targets: f, alpha: 0.95, duration: 400, yoyo: true, hold: 1000 });
    });
  }

  // Ice Paradise: twee schijnwerpers die heen en weer zwaaien (de een begint links, de ander rechts)
  {
    ([[407, 136, -1], [480, 136, 1]] as const).forEach(([x, y, dir], i) => {
      const p = at(x, y);
      // (de vaste bundels zijn uit de kaart gehaald, zie build_world_map2.py)
      // (gewone menging, geen ADD: op de donkerblauwe nachtlucht werd een opgetelde bundel bijna onzichtbaar)
      const beam = scene.add.image(p.x, p.y, 'mapfx_beam').setOrigin(0.5, 1).setDepth(DEPTH).setScale(1.5, 1.1)
        .setTint(0xfff4c0).setAngle(28 * dir);
      scene.tweens.add({ targets: beam, angle: -28 * dir, duration: 1700 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      scene.add.rectangle(p.x, p.y, 2, 2, 0xfff6c8).setDepth(DEPTH);
    });
  }

  // Hot Crater: rookwolkjes uit de krater en af en toe een vonk
  {
    const c = at(470, 196);
    every(420, () => {
      const puff = scene.add.image(c.x + rnd(-3, 3), c.y, 'mapfx_puff').setDepth(DEPTH).setAlpha(0).setScale(0.7);
      scene.tweens.add({
        targets: puff, x: puff.x + rnd(4, 10), y: c.y - rnd(14, 20), scale: 1.6, duration: 2000, ease: 'Sine.easeOut',
        onComplete: () => puff.destroy(),
      });
      scene.tweens.add({ targets: puff, alpha: 0.9, duration: 300, yoyo: true, hold: 1100 });
    });
    every(700, () => {
      const e = scene.add.rectangle(c.x + rnd(-4, 4), c.y + 1, 1, 1, rnd(0, 1) ? 0xffd040 : 0xff7020).setDepth(DEPTH);
      scene.tweens.add({ targets: e, y: e.y - rnd(6, 12), x: e.x + rnd(-3, 3), alpha: 0, duration: 650, ease: 'Quad.easeOut', onComplete: () => e.destroy() });
    });
  }

  // Sky Canyon: wolkjes die langzaam voorbij drijven
  {
    const lanes = [{ y: 8, d: 0 }, { y: 22, d: 3800 }, { y: 36, d: 1500 }, { y: 50, d: 6100 }, { y: 62, d: 2700 }, { y: 74, d: 4900 }, { y: 30, d: 7600 }, { y: 58, d: 9000 }];
    lanes.forEach(({ y, d }, i) => {
      const go = () => {
        const a = at(rnd(446, 470), y + rnd(-3, 3)), b = at(rnd(575, 590), 0);
        const big = (i + rnd(0, 1)) % 2 === 0;
        const cl = scene.add.image(a.x, a.y, 'mapfx_cloud').setDepth(DEPTH).setAlpha(0).setScale(big ? 1 : 0.65);
        const dur = rnd(8000, 11500);
        scene.tweens.add({ targets: cl, x: b.x, duration: dur, onComplete: () => { cl.destroy(); go(); } });
        scene.tweens.add({ targets: cl, alpha: 0.95, duration: 1200, yoyo: true, hold: dur - 2400 });
      };
      scene.time.delayedCall(d, go);
    });
  }

  // Ruimtestation: gloeiende ogen en twinkelende sterren
  {
    ([[605, 47, 4], [619, 47, 4]] as const).forEach(([x, y, r], i) => {
      const p = at(x, y);
      const glow = scene.add.circle(p.x, p.y, r + 2, 0xff4030, 0).setDepth(DEPTH).setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.add({ targets: glow, fillAlpha: 0.55, duration: 700, yoyo: true, repeat: -1, delay: i * 350, ease: 'Sine.easeInOut' });
    });
    const stars: [number, number][] = [[593, 22], [647, 15], [664, 58], [600, 98], [640, 96], [586, 72], [670, 28], [628, 8]];
    every(450, () => {
      const [x, y] = Phaser.Utils.Array.GetRandom(stars);
      const p = at(x, y);
      const s = scene.add.image(p.x, p.y, 'mapfx_spark').setDepth(DEPTH).setAlpha(0);
      scene.tweens.add({ targets: s, alpha: 1, duration: 260, yoyo: true, hold: 120, onComplete: () => s.destroy() });
    });
  }
}
