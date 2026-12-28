import Phaser from 'phaser';
import { audio } from '../audio';

// ---------------------------------------------------------------------------
// Overgangen in de stijl van de oude Sonic-games. Liggen boven alles (ook de HUD).
// - waveCard: de klassieke titelkaart (Sonic 2/3, Advance 1) voor een speciaal gevecht (boss, rival, elite): een
//   blauw blok met zigzagrand links, wat het is in het rode blok, en de zone met de wave in de gele balk.
// - zoneIntro: de Sonic Heroes-wipe als je een nieuwe zone binnenkomt; terwijl het scherm dicht is wisselt
//   de achtergrond.
// `speed` = battle-snelheid: op 2x/3x gaat het vlotter.
// ---------------------------------------------------------------------------

const W = 480, H = 270;
const FONT = '"Press Start 2P", monospace';
const BLUE = 0x1a4ad8, BLUE_D = 0x0a1a6a, YELLOW = 0xffd23a, RED = 0xe8443a, INK = 0x0a0a28;

function tween(scene: Phaser.Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
  return new Promise<void>(res => scene.tweens.add({ ...cfg, onComplete: () => res(), onStop: () => res() }));
}
const wait = (scene: Phaser.Scene, ms: number) => new Promise<void>(res => scene.time.delayedCall(ms, () => res()));
const timing = (speed: number) => { const k = 1 / Math.sqrt(Math.max(1, speed)); return (ms: number) => Math.round(ms * k); };

/** Parallellogram (schuine band) met de linkeronderhoek op (x, y). */
function slant(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, lean: number, color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillPoints([
    new Phaser.Geom.Point(x + lean, y - h), new Phaser.Geom.Point(x + lean + w, y - h),
    new Phaser.Geom.Point(x + w, y), new Phaser.Geom.Point(x, y),
  ], true);
}

/** Grote tekst met dikke rand, zoals op de titelkaarten. */
function title(scene: Phaser.Scene, x: number, y: number, s: string, color = '#ffffff', size = 16, stroke = '#0a0a28') {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, stroke, strokeThickness: size >= 16 ? 6 : 4 }).setOrigin(0.5);
}

/**
 * Een speciaal gevecht begint: een blauw blok met zigzagrand komt van links, een gele balk met de zone en de wave
 * van onderen en een rood blok met wat het is ("BOSS!") van rechts; het veld wordt even wat donkerder. Daarna gaat
 * alles weer terug.
 */
export async function waveCard(scene: Phaser.Scene, label: string, wave: number, zone: string, speed = 1) {
  const T = timing(speed);
  const layer = scene.add.container(0, 0).setDepth(70);
  try {
    const dim = scene.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0);
    // blauw blok links met een zigzagrand
    const panel = scene.add.graphics();
    const bw = 150;
    const pts = [new Phaser.Geom.Point(0, 0), new Phaser.Geom.Point(bw, 0)];
    for (let y = 0; y <= H; y += 18) pts.push(new Phaser.Geom.Point(bw + ((y / 18) % 2 ? 14 : 0), y));
    pts.push(new Phaser.Geom.Point(0, H));
    panel.fillStyle(INK).fillPoints(pts.map(p => new Phaser.Geom.Point(p.x + 3, p.y)), true);
    panel.fillStyle(BLUE).fillPoints(pts, true);
    panel.x = -190;
    const yellow = scene.add.graphics();
    yellow.fillStyle(INK).fillRect(0, 168, W, 30).fillStyle(YELLOW).fillRect(0, 170, W, 26);
    yellow.y = 120;
    const red = scene.add.graphics();
    red.fillStyle(INK).fillRoundedRect(W - 158, 46, 162, 60, 10).fillStyle(RED).fillRoundedRect(W - 156, 48, 162, 56, 10);
    red.x = 190;
    const t1 = title(scene, W + 120, 77, label, '#ffffff', 16);
    const t2 = scene.add.text(W + 260, 183, `${zone.toUpperCase()}  WAVE ${wave}`, { fontFamily: FONT, fontSize: '8px', color: '#0a0a28' }).setOrigin(1, 0.5).setScale(2);
    if (t2.displayWidth > 290) t2.setScale(1);
    layer.add([dim, panel, yellow, red, t1, t2]);
    audio.sfx('whoosh', { volume: 0.6 });
    await Promise.all([
      tween(scene, { targets: dim, fillAlpha: 0.35, duration: T(200) }),
      tween(scene, { targets: panel, x: 0, duration: T(240), ease: 'Cubic.easeOut' }),
      tween(scene, { targets: yellow, y: 0, duration: T(240), delay: T(60), ease: 'Cubic.easeOut' }),
      tween(scene, { targets: red, x: 0, duration: T(240), delay: T(110), ease: 'Cubic.easeOut' }),
      tween(scene, { targets: t1, x: W - 78, duration: T(260), delay: T(170), ease: 'Back.easeOut' }),
      tween(scene, { targets: t2, x: W - 20, duration: T(260), delay: T(220), ease: 'Back.easeOut' }),
    ]);
    await wait(scene, T(650));
    await Promise.all([
      tween(scene, { targets: [t1, t2], x: '+=320', duration: T(200), ease: 'Cubic.easeIn' }),
      tween(scene, { targets: red, x: 230, duration: T(220), ease: 'Cubic.easeIn' }),
      tween(scene, { targets: yellow, y: 120, duration: T(220), delay: T(40), ease: 'Cubic.easeIn' }),
      tween(scene, { targets: panel, x: -190, duration: T(240), delay: T(80), ease: 'Cubic.easeIn' }),
      tween(scene, { targets: dim, fillAlpha: 0, duration: T(240), delay: T(80) }),
    ]);
  } finally { layer.destroy(); }
}

const HEROES_LEAN = 60, HEROES_PW = 150;
/** Waar Heroes-paneel i staat als het scherm dicht is (samen bedekken de vier het hele scherm). */
const coveredX = (i: number) => -HEROES_LEAN + i * (HEROES_PW - 10);

/** De vier schuine Heroes-panelen met geblokte voorrand; `covered` = meteen dicht in plaats van rechts buiten beeld. */
function heroesPanels(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, covered: boolean) {
  return [0, 1, 2, 3].map(i => {
    const g = scene.add.graphics();
    slant(g, 0, H, HEROES_PW + 2, H, HEROES_LEAN, i % 2 ? BLUE_D : BLUE);
    // geblokte rand aan de voorkant (wit/lichtblauw zoals de Heroes-menu's)
    for (let y = 0; y < H; y += 8) {
      const ex = HEROES_PW + HEROES_LEAN * (1 - y / H);
      g.fillStyle((y / 8) % 2 ? 0xffffff : 0x8ad8ff, 1).fillRect(Math.round(ex - 4), y, 4, 8);
    }
    g.x = covered ? coveredX(i) : W + 40 + i * (HEROES_PW - 10);
    layer.add(g);
    return g;
  });
}

/**
 * Alleen het dichtvegen van de Heroes-panelen (bijv. over de wereldkaart heen, voordat het gevecht terugkomt).
 * De panelen blijven staan tot de scene stopt; zoneIntro met `covered` gaat dan verder vanaf een dicht scherm.
 */
export async function heroesCover(scene: Phaser.Scene, speed = 1) {
  const T = timing(speed);
  const layer = scene.add.container(0, 0).setDepth(70).setScrollFactor(0);
  const panels = heroesPanels(scene, layer, false);
  audio.sfx('whoosh', { volume: 0.6 });
  await Promise.all(panels.map((g, i) => tween(scene, { targets: g, x: coveredX(i), duration: T(260), delay: T(i * 45), ease: 'Cubic.easeOut' })));
}

/** Het scherm is dicht (na de kaart) maar er komt geen zone-titel (de eindbaas): de panelen vegen alleen open. */
export async function heroesReveal(scene: Phaser.Scene, speed = 1) {
  const T = timing(speed);
  const layer = scene.add.container(0, 0).setDepth(70);
  try {
    const panels = heroesPanels(scene, layer, true);
    await Promise.all(panels.map((g, i) => tween(scene, { targets: g, x: g.x - W - HEROES_PW * 2, duration: T(300), delay: T(i * 45), ease: 'Cubic.easeIn' })));
  } finally { layer.destroy(); }
}

/**
 * Nieuwe zone (Sonic Heroes): schuine panelen met geblokte randen vegen het scherm dicht, in het midden staat de
 * zone groot met "ZONE n" eronder, en dan vegen ze verder weg. `onCovered` loopt als het scherm helemaal dicht is
 * (daar wisselt de achtergrond, zodat je de nieuwe zone pas ziet als de panelen weggaan). Met `covered` is het
 * scherm al dicht (de panelen zijn over de wereldkaart heen dichtgeveegd): dan begint hij meteen bij de titel.
 */
export async function zoneIntro(scene: Phaser.Scene, zone: string, act: number, wave: number, speed = 1, onCovered?: () => void, covered = false) {
  const T = timing(speed);
  const layer = scene.add.container(0, 0).setDepth(70);
  try {
    const panels = heroesPanels(scene, layer, covered);
    const center = scene.add.container(W / 2, H / 2 - 10).setAlpha(0).setScale(0.6);
    const plate = scene.add.graphics();
    slant(plate, -170, 26, 340, 52, 16, INK, 0.85);
    slant(plate, -170, 30, 340, 4, 16, YELLOW);
    const name = title(scene, 8, -2, zone.toUpperCase(), '#ffffff', 16);
    if (name.width > 300) name.setScale(300 / name.width);
    const sub = title(scene, 8, 44, `ZONE ${act}  -  WAVE ${wave}`, '#ffd23a', 8);
    center.add([plate, name, sub]);
    layer.add(center);
    if (!covered) {
      audio.sfx('whoosh', { volume: 0.6 });
      await Promise.all(panels.map((g, i) => tween(scene, { targets: g, x: coveredX(i), duration: T(260), delay: T(i * 45), ease: 'Cubic.easeOut' })));
    }
    onCovered?.();
    audio.sfx('confirm2', { volume: 0.5 });
    await tween(scene, { targets: center, alpha: 1, scale: 1, duration: T(170), ease: 'Back.easeOut' });
    await wait(scene, T(900));
    await tween(scene, { targets: center, alpha: 0, scale: 1.2, duration: T(130) });
    await Promise.all(panels.map((g, i) => tween(scene, { targets: g, x: g.x - W - HEROES_PW * 2, duration: T(300), delay: T(i * 45), ease: 'Cubic.easeIn' })));
  } finally { layer.destroy(); }
}
