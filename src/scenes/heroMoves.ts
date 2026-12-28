// ---------------------------------------------------------------------------
// Gedeeld gereedschap van de moves: HeroCtx, aanlopen, klappen, vonken. De moves zelf staan per character in
// sonicBasics/sonicMoves/superSonic, tailsMoves, knucklesMoves, amyMoves, creamMoves en chaosMoves/superShadow.
// Alleen beeld en geluid; de schade gaat via `strike()` uit de BattleScene.
// Hier staat nog een move: Glide Attack (Knuckles als rival).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { hitStar } from './battleFx';
import { audio } from '../audio';
import type { Card } from '../data/fighters';
import type { DebrisOrbit, Rock } from './debris';
import { shockwave, type UltCtx } from './ultimates';

const W = 480;
const H = 270;
const ADD = Phaser.BlendModes.ADD;
const rnd = Phaser.Math.Between;
const rndF = Phaser.Math.FloatBetween;

type Sprite = Phaser.GameObjects.Sprite;
/** Wat deze moves extra nodig hebben: mist hij, stofwolkjes en hoe hoog een character is. */
export interface HeroCtx extends UltCtx {
  missed: boolean;
  /** Multi-hit (Knuckle Punch): de eerste klap is de grote aanloop, daarna snelle klappen ter plekke; pas na de laatste naar huis. */
  combo?: 'first' | 'mid' | 'last';
  dust: (x: number, y: number, n: number) => void;
  bodyHeight: (s: Sprite) => number;
  /** Vizier dat zich vastklikt op het doelwit (Homing Attack). */
  lockOn: (target: Sprite) => Promise<void>;
  /** Bounce Attack: hij ontweek net, dus de klap telt dubbel. */
  boosted?: boolean;
  /** De grond onder het doelwit (ook als het zweeft). */
  floor: number;
  /** Hoger mag hij niet komen: de Aero Egg hangt buiten bereik en hij gaat eronderdoor. */
  ceiling?: number;
  /** In welke zone ze vechten (voor de lucht erboven, zie voyage.ts). */
  zone?: string;
  /** Ultimate van Shadow: een gratis vervolg na een KO (korter), en hoeveel Boost hij erin stopte. */
  quick?: boolean;
  boost?: number;
  /** Cheese Missile: hoe vol Cheese zit (0 tot 1). */
  charge?: number;
  /** Super-vorm: hoeveel beurten nog (Chaos Nightmare is elke beurt anders). */
  turns?: number;
  /** Lucky Card: welke kaart ze trekt. */
  card?: Card;
  /** Spare Battery: waar het hoofdje staat van de teamgenoot die de batterij krijgt. */
  mate?: { x: number; y: number };
  /** Silver: zijn zwevende puin. `echo` = de tweede vijand bij een ultimate in een duo (kort houden). */
  debris?: DebrisOrbit;
  echo?: boolean;
  /** Debris Storm: zijn brokstukken gaan om het doelwit draaien. */
  storm?: (rocks: Rock[]) => void;
  /** Windringetje onder iemand die vliegt (Copter Dive). */
  rotorWash: (x: number, y: number) => void;
}

/** Bewegen en wachten tot het klaar is. Ook als iemand hem halverwege stopt (stopMoving): anders blijft het spel voor altijd wachten. */
export const tween = (scene: Phaser.Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig) =>
  new Promise<void>(r => scene.tweens.add({ ...cfg, onComplete: () => r(), onStop: () => r() }));
export const sleep = (scene: Phaser.Scene, ms: number) => new Promise<void>(r => scene.time.delayedCall(ms, () => r()));

/** Animatie afspelen en wachten tot hij klaar is (met vangnet). */
export function playDone(scene: Phaser.Scene, s: Sprite, key: string, max = 1500) {
  return new Promise<void>(r => {
    let done = false;
    const fin = () => { if (!done) { done = true; r(); } };
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, fin);
    s.play(key);
    scene.time.delayedCall(max, fin);
  });
}

/** Wacht tot een animatie bij een bepaald frame is (bijv. het moment dat de vuist raakt). */
export function playUntil(scene: Phaser.Scene, s: Sprite, key: string, frameSuffix: string, max = 1200) {
  return new Promise<void>(r => {
    let done = false;
    const fin = () => { if (done) return; done = true; s.off(Phaser.Animations.Events.ANIMATION_UPDATE, chk); r(); };
    const chk = (_a: unknown, f: Phaser.Animations.AnimationFrame) => { if (f.textureFrame.toString().endsWith(frameSuffix)) fin(); };
    s.on(Phaser.Animations.Events.ANIMATION_UPDATE, chk);
    s.play(key);
    scene.time.delayedCall(max, fin);
  });
}

/** Effect uit de sbmoves-atlas dat één keer afspeelt. */
export function sbfx(scene: Phaser.Scene, x: number, y: number, anim: string, scale = 1, depth = 18, flip = false) {
  const sp = scene.add.sprite(x, y, 'sbmoves').setScale(scale).setDepth(depth).setFlipX(flip).play({ key: anim, repeat: 0 });
  sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  scene.time.delayedCall(3000, () => { if (sp.active) sp.destroy(); });
  return sp;
}

/** Waar je staat als je het doelwit van dichtbij raakt (`gap` = afstand tot het midden). */
export function closeIn(c: HeroCtx, gap: number) {
  const tc = c.center(c.target);
  return { x: tc.x - c.dir * (gap + (c.missed ? -18 : 0)), y: tc.y + c.bodyHeight(c.s) * 0.45, tc };
}

/** Snelheidslijnen over het hele scherm (achter de characters), in de looprichting. */
export function speedLines(scene: Phaser.Scene, dir: number, ms: number, color = 0xffffff) {
  const ev = scene.time.addEvent({
    delay: 24, repeat: Math.floor(ms / 24), callback: () => {
      const y = rnd(30, H - 70), len = rnd(40, 110);
      const l = scene.add.rectangle(dir > 0 ? -len : W + len, y, len, rnd(1, 2), color, rndF(0.35, 0.7)).setDepth(3).setBlendMode(ADD);
      scene.tweens.add({ targets: l, x: dir > 0 ? W + len : -len, duration: rnd(160, 240), onComplete: () => l.destroy() });
    },
  });
  return () => ev.remove();
}

/** Terug naar huis met een salto (zoals de andere aanvallen). */
async function hopHome(c: HeroCtx) {
  const { scene, s, home } = c;
  s.play(c.p.anim('spin'));
  await tween(scene, { targets: s, x: (home.x + s.x) / 2, y: home.y - 60, duration: 240, ease: 'Quad.easeOut' });
  await tween(scene, { targets: s, x: home.x, y: home.y, duration: 220, ease: 'Quad.easeIn' });
  s.play(c.p.anim('idle'));
  c.dust(s.x, s.y, 4);
}

// ---------------------------------------------------------------- klappen (ook voor Sonic: sonicBasics.ts en sonicMoves.ts)
/** Een klap (Sonic Battle, zie battleFx.ts). */
export function impact(scene: Phaser.Scene, x: number, y: number, dir: number, color: number, size = 1) { hitStar(scene, x, y, dir, color, size); }

/**
 * Even opzij en weer terug: een schokje of een echte klap (`home`: zijn vaste plek, als je die weet). Loopt de vorige nog, dan telt de plek van
 * voor die klap, anders schuift hij bij elke klap een stukje op. Is de vorige weggehaald voordat hij klaar was, dan telt zijn plek niet meer
 * (vroeger bleef die bewaard: dan sprong elke volgende vijand bij een klap naar de plek van een oude).
 */
export function nudge(scene: Phaser.Scene, t: Sprite, dx: number, cfg: { duration: number; hold?: number; ease?: string }, home?: number) {
  const old = nudged(t), x = home ?? old?.x ?? t.x;
  old?.tw.remove();
  t.x = x;
  const tw = scene.tweens.add({ targets: t, x: x + dx, yoyo: true, ...cfg, onComplete: () => { if (t.active) t.setX(x).setData('nudge', undefined); } });
  t.setData('nudge', { x, tw });
}
/** Het schokje dat nu loopt, met de plek van ervoor. */
export function nudged(t: Sprite) {
  const n = t.getData('nudge') as { x: number; tw: Phaser.Tweens.Tween } | undefined;
  return n && !n.tw.isPendingRemove() && !n.tw.isRemoved() && !n.tw.isFinished() && !n.tw.isDestroyed() ? n : undefined;
}
/** Het doelwit schokt even mee met een klap (alleen x, zodat het zweven gewoon doorloopt). */
export function jolt(scene: Phaser.Scene, t: Sprite, dir: number, px = 3) { nudge(scene, t, dir * px, { duration: 35 }); }
/** De tweens die een sprite verplaatsen of draaien (zijn kleur, grootte en doorzichtigheid tellen niet). */
export const movers = (scene: Phaser.Scene, t: Sprite) =>
  scene.tweens.getTweensOf(t).filter(tw => (tw.data as Array<{ key?: string }>).some(d => ['x', 'y', 'angle', 'rotation'].includes(d.key ?? '')));
/** (stop en niet remove: wie op zo'n beweging wacht, moet verder kunnen. Een rivaal die Grab All ontweek liet het spel zo hangen.) */
export function stopMoving(scene: Phaser.Scene, t: Sprite) { movers(scene, t).forEach(tw => (tw as Phaser.Tweens.Tween).stop()); }
/** Loopt deze tween eindeloos door (zweven, knipperen)? */
export const endless = (tw: Phaser.Tweens.BaseTween) => ((tw.data ?? []) as Array<{ repeat?: number }>).some(d => d.repeat === -1);

/** Blauwe schim van Sonic die vanuit een andere hoek uithaalt (de "te snel om te zien"-klappen). */
export function afterimage(c: HeroCtx, x: number, y: number, frame: string, faceRight: boolean) {
  const g = c.scene.add.sprite(x, y, 'sbmoves', frame).setOrigin(0.5, 1).setScale(c.s.scaleX)
    .setFlipX(faceRight).setTint(0x6ab0ff).setAlpha(0.9).setDepth(c.s.depth + 1);
  c.scene.tweens.add({ targets: g, alpha: 0, duration: 200, delay: 60, onComplete: () => g.destroy() });
}

/** Kleine opkikker na een stat-boost: gekleurde gloed en pijltjes omhoog rond de sprite. */
export function powerUp(scene: Phaser.Scene, s: Sprite, color: number) {
  const glow = scene.add.circle(s.x, s.y - 22, 18, color, 0.35).setDepth(s.depth - 1).setBlendMode(ADD);
  scene.tweens.add({ targets: glow, scale: 2.2, alpha: 0, duration: 380, onComplete: () => glow.destroy() });
  for (let i = 0; i < 6; i++) {
    const l = scene.add.rectangle(s.x + rnd(-16, 16), s.y - rnd(0, 20), 2, rnd(6, 12), color, 0.9).setDepth(s.depth + 1).setBlendMode(ADD);
    scene.tweens.add({ targets: l, y: l.y - rnd(24, 40), alpha: 0, duration: rnd(300, 460), delay: i * 30, onComplete: () => l.destroy() });
  }
}

// ---------------------------------------------------------------- Knuckles: Glide Attack
/** Opspringen en met de vuisten vooruit het doelwit in glijden (ATK omhoog, DEF omlaag: hij gooit alles erin). */
export async function glideAttack(c: HeroCtx) {
  const { scene, s, home, dir } = c;
  const tc = c.center(c.target);
  // 1. sprong
  audio.sfx('jump', { volume: 0.8 });
  const jump = playDone(scene, s, 'knuckles_sbjump', 400);
  await tween(scene, { targets: s, y: home.y - 64, x: home.x + dir * 12, duration: 260, ease: 'Quad.easeOut' });
  await jump;
  // 2. glijden: licht dalend, met windstreepjes langs zijn lijf
  s.play('knuckles_grind');
  audio.sfx('whoosh', { volume: 0.7 });
  const wind = scene.time.addEvent({
    delay: 26, loop: true, callback: () => {
      const l = scene.add.rectangle(s.x - dir * 10, s.y - rnd(8, 30), rnd(14, 28), 1, 0xffffff, 0.85).setDepth(s.depth - 1);
      scene.tweens.add({ targets: l, x: l.x - dir * 36, alpha: 0, duration: 200, onComplete: () => l.destroy() });
    },
  });
  const hitX = tc.x - dir * (c.missed ? -30 : 24);
  await tween(scene, { targets: s, x: hitX, y: tc.y + c.bodyHeight(s) * 0.3, duration: 340, ease: 'Sine.easeIn' });
  wind.remove();
  // 3. vuisten erin
  c.strike();
  if (!c.missed) {
    audio.sfx('punch');
    const fist = { x: s.x + dir * 22, y: s.y - c.bodyHeight(s) * 0.45 };
    const pow = scene.add.star(fist.x, fist.y, 6, 5, 16, 0xffffff).setDepth(19).setStrokeStyle(2, 0xff4a2a).setScale(0.3);
    scene.tweens.add({ targets: pow, scale: 1.3, alpha: 0, angle: 40, duration: 260, ease: 'Back.easeOut', onComplete: () => pow.destroy() });
    shockwave(scene, fist.x, fist.y, 0xff6a3a, 40, 220);
  }
  // 4. landen, ATK-gloed, terug
  await playDone(scene, s, 'knuckles_grindend', 400);
  if (!c.missed) powerUp(scene, s, 0xff5a3a);
  await hopHome(c);
}
