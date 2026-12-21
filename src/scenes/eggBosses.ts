import Phaser from 'phaser';
import { audio } from '../audio';

/**
 * Eggman's machines (main boss): per zone een eigen machine uit Sonic Advance 2/3, gebakken in de atlas 'eggbosses'
 * (tools/eggbosses/build.py). Elke frame heeft een anker op de voet van de machine.
 *
 * Alle offsets hieronder zijn in machine-pixels vanaf die voet (negatief y = omhoog) en worden met de schaal
 * van de machine vermenigvuldigd. De machines kijken naar links (naar je team).
 */
export type MachineAttack = 'hammer' | 'slam' | 'cannon' | 'disc' | 'bombs' | 'saucer' | 'roll' | 'chaser' | 'rocket';
/** Eggman's machines staan op een lager en groter platform dan een gewone vijand (ze zijn zo groot als Egg Robo Z). */
export const BOSS_PLATFORM = { dy: 12, w: 148, h: 22 };
export interface MachineDef {
  key: string;
  name: string;
  /** korter voor het HP-vakje en de INFO-kaart als de naam te lang is (daar passen 12 tekens ruim naast het type-icoon en het level) */
  boxName?: string;
  /** schaal in het gevecht (de rips zijn 1x; Egg Robo Z staat ook op 1x) */
  scale: number;
  /** de voet staat zoveel pixels lager dan het midden van zijn platform (negatief = zweeft erboven) */
  dy: number;
  /** en zoveel naar links (de brede Egg Chaser) */
  dx?: number;
  hover?: number;
  /** Sonic Advance 3: een andere Egg Mobile om mee te vluchten */
  sa3?: boolean;
  attack: MachineAttack;
}

export const MACHINES: Record<string, MachineDef> = {
  // (de intro-boss op wave 10)
  route99: { key: 'hammer3', name: 'Egg Hammer 3', scale: 0.85, dy: 3, sa3: true, attack: 'slam' },
  leafforest: { key: 'hammer2', name: 'Egg Hammer Tank II', boxName: 'Hammer Tank', scale: 1, dy: 2, attack: 'hammer' },
  hotcrater: { key: 'bomber', name: 'Egg Bomber Tank', boxName: 'Bomber Tank', scale: 1, dy: 2, attack: 'cannon' },
  musicplant: { key: 'totem', name: 'Egg Totem', scale: 0.92, dy: 2, attack: 'disc' },
  iceparadise: { key: 'aero', name: 'Aero Egg', scale: 0.95, dy: -12, hover: 1, attack: 'bombs' },
  skycanyon: { key: 'saucer', name: 'Egg Saucer', scale: 0.8, dy: 3, attack: 'saucer' },
  sunset: { key: 'ball', name: 'Egg Ball No.2', boxName: 'Egg Ball', scale: 1, dy: 2, sa3: true, attack: 'roll' },
  twinkle: { key: 'chaser', name: 'Egg Chaser', scale: 0.8, dy: -18, dx: 10, sa3: true, attack: 'chaser' },
  toy: { key: 'cube', name: 'Egg Cube', scale: 0.8, dy: 3, sa3: true, attack: 'rocket' },
};
export const machineFor = (zoneId: string): MachineDef | undefined => MACHINES[zoneId];

export interface MachineCtx {
  scene: Phaser.Scene;
  foe: Phaser.GameObjects.Sprite;
  home: { x: number; y: number };
  hero: Phaser.GameObjects.Sprite;
  heroHome: { x: number; y: number };
  heroC: { x: number; y: number };
  missed: boolean;
  strike: () => void;
  tween: (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  burst: (x: number, y: number, color: number, n: number) => void;
}

const DEPTH = 15;
/** Punt op de machine (machine-pixels vanaf de voet) in de wereld. */
function at(c: MachineCtx, m: MachineDef, x: number, y: number) {
  return { x: c.foe.x + x * m.scale, y: c.foe.y + y * m.scale };
}
function fx(c: MachineCtx, x: number, y: number, anim: string, scale = 1, depth = DEPTH + 1) {
  const s = c.scene.add.sprite(x, y, 'eggbosses').setScale(scale).setDepth(depth).play(anim);
  s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  return s;
}
function playOnce(s: Phaser.GameObjects.Sprite, key: string) {
  return new Promise<void>(done => {
    s.play(key);
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => done());
  });
}
const idle = (c: MachineCtx, m: MachineDef) => c.foe.play(`eb_${m.key}_idle`);
/** Een boog van a naar b; geeft een promise die klaar is als hij er is. */
function arc(c: MachineCtx, obj: Phaser.GameObjects.Sprite, from: { x: number; y: number }, to: { x: number; y: number }, ms: number, lift: number,
  ease = 'Sine.easeIn', each?: (t: number) => void) {
  const p = { t: 0 };
  return c.tween({
    targets: p, t: 1, duration: ms, ease,
    onUpdate: () => {
      obj.setPosition(from.x + (to.x - from.x) * p.t, from.y + (to.y - from.y) * p.t - Math.sin(p.t * Math.PI) * lift);
      each?.(p.t);
    },
  });
}
/** Waar de klap landt: op de held, of ernaast als hij mist (dan springt de held weg). */
function target(c: MachineCtx, ground = false) {
  const y = ground ? c.heroHome.y - 4 : c.heroC.y;
  if (!c.missed) return { x: c.heroC.x, y };
  void c.tween({ targets: c.hero, y: c.heroHome.y - 34, duration: 170, yoyo: true, ease: 'Quad.easeOut' });
  return { x: c.heroC.x - 46, y };
}
function impact(c: MachineCtx, x: number, y: number, big = false, sound: 'explosion' | 'rockethit' = 'explosion') {
  fx(c, x, y, big ? 'eb_fx_boom' : 'eb_fx_pop', big ? 1.2 : 1.4);
  audio.sfx(sound, { volume: big ? 0.6 : 0.45 });
  c.scene.cameras.main.shake(big ? 220 : 140, big ? 0.008 : 0.005);
}

/** Evil Laugh: lachen in de machine. */
export async function machineLaugh(c: MachineCtx, m: MachineDef) {
  await playOnce(c.foe, `eb_${m.key}_laugh`);
  idle(c, m);
}

/** Egg Missile / Egg Bomb: de eigen aanval van de machine. `heavy` = Egg Bomb (de grotere klap). */
export async function machineAttack(c: MachineCtx, m: MachineDef, heavy: boolean) {
  const { scene, foe } = c;
  switch (m.attack) {
    case 'hammer': {
      // de hamer zwaait aan zijn kettingarm omhoog en dan op de held
      foe.play(`eb_${m.key}_swing`);
      const shoulder = () => at(c, m, -18, -45);
      const ham = scene.add.sprite(0, 0, 'eggbosses', 'eb_fx_hammer').setScale(m.scale).setDepth(DEPTH);
      const links = Array.from({ length: 6 }, () => scene.add.sprite(0, 0, 'eggbosses', 'eb_fx_chain').setScale(m.scale).setDepth(DEPTH - 1));
      const chain = () => {
        const s = shoulder();
        links.forEach((l, i) => l.setPosition(s.x + (ham.x - s.x) * (i + 1) / 7, s.y + (ham.y - s.y) * (i + 1) / 7));
      };
      const start = at(c, m, -10, -63);
      ham.setPosition(start.x, start.y);
      chain();
      audio.sfx('whoosh', { volume: 0.6 });
      const hit = target(c, true);
      const land = { x: hit.x, y: c.heroHome.y - 22 * m.scale };
      await arc(c, ham, start, land, 420, 70, 'Quad.easeIn', chain);
      impact(c, land.x, c.heroHome.y - 8, heavy);
      c.strike();
      await c.wait(380);
      await arc(c, ham, land, start, 420, 40, 'Sine.easeInOut', chain);
      ham.destroy(); links.forEach(l => l.destroy());
      idle(c, m);
      return;
    }
    case 'slam': {
      // de hele hamerkop (met Eggman erin) zwaait aan zijn ketting over het veld en slaat op de held; de voet blijft staan
      foe.play(`eb_${m.key}_swing`);
      const hinge = at(c, m, 3, -20);
      const start = at(c, m, 3, -88);
      const links = Array.from({ length: 11 }, () => scene.add.sprite(0, 0, 'eggbosses', 'eb_fx_h3link').setScale(m.scale).setDepth(DEPTH - 1));
      const head = scene.add.sprite(start.x, start.y, 'eggbosses', 'eb_fx_h3head').setScale(m.scale).setDepth(DEPTH);
      const chain = () => links.forEach((l, i) => l.setPosition(hinge.x + (head.x - hinge.x) * i / links.length, hinge.y + (head.y - hinge.y) * i / links.length));
      chain();
      // uithalen: naar achteren leunen
      const back = { x: start.x + 16, y: start.y - 4 };
      await c.tween({ targets: head, x: back.x, y: back.y, angle: 16, duration: 260, ease: 'Quad.easeOut', onUpdate: chain });
      audio.sfx('whoosh', { volume: 0.7 });
      const hit = target(c, true);
      const land = { x: hit.x + 10, y: c.heroHome.y - 46 * m.scale };
      await arc(c, head, back, land, 400, 60, 'Quad.easeIn', t => { head.setAngle(16 - 106 * t); chain(); });
      impact(c, land.x - 10, c.heroHome.y - 8, heavy);
      c.strike();
      if (heavy) {
        // Egg Bomb: hij stuitert op en slaat nog een keer
        await c.wait(120);
        await arc(c, head, land, land, 380, 44, 'Linear', chain);
        impact(c, land.x - 24, c.heroHome.y - 6, true);
      }
      await c.wait(320);
      await arc(c, head, land, start, 460, 46, 'Sine.easeInOut', t => { head.setAngle(-90 * (1 - t)); chain(); });
      head.destroy(); links.forEach(l => l.destroy());
      idle(c, m);
      return;
    }
    case 'cannon': {
      // het kanon vuurt een bom in een boog; waar hij landt schiet een vuurzuil op
      void playOnce(foe, `eb_${m.key}_fire`).then(() => idle(c, m));
      audio.sfx('explosion2', { volume: 0.5 });
      await c.wait(80);
      const shots = heavy ? 2 : 1;
      const flights: Promise<void>[] = [];
      for (let i = 0; i < shots; i++) {
        flights.push(c.wait(i * 260).then(async () => {
          const from = at(c, m, -47, -66);
          const bomb = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(1.2).setDepth(DEPTH).play('eb_fx_bomb');
          const hit = target(c, true);
          const to = { x: hit.x + (i ? -14 : 0), y: c.heroHome.y - 8 };
          await arc(c, bomb, from, to, 560, 80);
          bomb.destroy();
          const p = scene.add.sprite(to.x, c.heroHome.y + 4, 'eggbosses').setScale(1.3).setDepth(DEPTH + 1).play('eb_fx_pillar');
          p.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => p.destroy());
          audio.sfx('explosion', { volume: 0.55 });
          scene.cameras.main.shake(160, 0.006);
          if (i === 0) c.strike();
        }));
      }
      await Promise.all(flights);
      await c.wait(300);
      return;
    }
    case 'disc': {
      // de bovenste stekelschijf schiet los, raakt de held en draait terug op zijn plek (de veer vonkt in het gat)
      foe.play(`eb_${m.key}_throw`);
      const slot = at(c, m, 0, -67);
      const disc = scene.add.sprite(slot.x, slot.y, 'eggbosses').setScale(m.scale).setDepth(DEPTH).play('eb_fx_disc');
      audio.sfx('spindash', { volume: 0.5 });
      const hit = target(c);
      await c.tween({ targets: disc, x: hit.x, y: hit.y, duration: 380, ease: 'Quad.easeIn' });
      c.burst(hit.x, hit.y, 0xffa040, 10);
      audio.sfx('punch', { volume: 0.6 });
      c.strike();
      if (heavy) {
        // Egg Bomb: hij kaatst terug en raakt nog een keer
        await c.tween({ targets: disc, x: hit.x + 50, y: hit.y - 30, duration: 200, ease: 'Quad.easeOut' });
        await c.tween({ targets: disc, x: hit.x, y: hit.y, duration: 160, ease: 'Quad.easeIn' });
        c.burst(hit.x, hit.y, 0xffa040, 8);
        audio.sfx('punch', { volume: 0.5 });
      }
      await c.tween({ targets: disc, x: slot.x, y: slot.y, duration: 480, ease: 'Sine.easeInOut' });
      disc.destroy();
      idle(c, m);
      return;
    }
    case 'bombs': {
      // over de held vliegen en drie bommen laten vallen
      foe.play(`eb_${m.key}_drop`);
      // (laag genoeg dat hij niet achter de HP-box van de vijand verdwijnt)
      await c.tween({ targets: foe, x: c.heroC.x + 24, y: c.heroHome.y - 66, duration: 560, ease: 'Sine.easeInOut' });
      for (let i = 0; i < 3; i++) {
        const from = at(c, m, -26 + i * 4, -22);
        const bomb = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(1.2).setDepth(DEPTH).play('eb_fx_aerobomb');
        const tx = c.missed ? c.heroC.x + 60 + i * 12 : c.heroC.x + (i - 1) * 14;
        audio.sfx('cursormove', { volume: 0.5 });
        scene.tweens.add({
          targets: bomb, x: tx, y: c.heroHome.y - 8, duration: 380, ease: 'Quad.easeIn', onComplete: () => {
            bomb.destroy();
            impact(c, tx, c.heroHome.y - 14, i === 1);
            if (i === 1) c.strike();
          },
        });
        await c.wait(160);
      }
      if (c.missed) void c.tween({ targets: c.hero, x: c.heroHome.x - 30, duration: 160, yoyo: true });
      await c.wait(460);
      idle(c, m);
      await c.tween({ targets: foe, x: c.home.x, y: c.home.y, duration: 520, ease: 'Sine.easeInOut' });
      return;
    }
    case 'saucer': {
      if (!heavy) {
        // Egg Missile: de laserkanon vuurt drie stralen
        const from = at(c, m, -26, -46);
        const hit = target(c);
        for (let i = 0; i < 3; i++) {
          const beam = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(1.3).setDepth(DEPTH).play('eb_fx_laser');
          beam.setRotation(Math.atan2(hit.y - from.y, hit.x - from.x) + Math.PI);
          audio.sfx('cursormove', { volume: 0.5 });
          scene.tweens.add({
            targets: beam, x: hit.x, y: hit.y + (i - 1) * 6, duration: 300, onComplete: () => {
              beam.destroy();
              c.burst(hit.x, hit.y, 0xffc060, 6);
              if (i === 0) c.strike();
            },
          });
          await c.wait(110);
        }
        await c.wait(400);
        return;
      }
      // Egg Bomb: de reuzenvuist schiet los, stompt de held en komt terug
      foe.play(`eb_${m.key}_punch`);
      const home = at(c, m, 27, -120);
      const fist = scene.add.sprite(home.x, home.y, 'eggbosses', 'eb_fx_fist').setScale(m.scale * 1.1).setDepth(DEPTH);
      audio.sfx('whoosh', { volume: 0.6 });
      const hit = target(c);
      await arc(c, fist, home, hit, 430, 30, 'Quad.easeIn');
      impact(c, hit.x, hit.y, true);
      c.strike();
      await c.wait(300);
      await arc(c, fist, hit, home, 460, 20, 'Sine.easeInOut');
      fist.destroy();
      idle(c, m);
      return;
    }
    case 'roll': {
      // de bal rolt over de held heen en weer terug
      foe.play(`eb_${m.key}_roll`);
      audio.sfx('spindash', { volume: 0.6 });
      await c.tween({ targets: foe, x: foe.x + 10, duration: 160, ease: 'Quad.easeOut' });
      const hit = target(c);
      await c.tween({ targets: foe, x: hit.x + 10, y: c.heroHome.y + 2, duration: 360, ease: 'Quad.easeIn' });
      c.burst(hit.x, hit.y, 0xffffff, 10);
      audio.sfx('punch', { volume: 0.7 });
      scene.cameras.main.shake(150, 0.006);
      c.strike();
      await c.tween({ targets: foe, x: hit.x - 30, duration: 200, ease: 'Quad.easeOut' });
      await c.tween({ targets: foe, x: c.home.x, y: c.home.y, duration: 620, ease: 'Sine.easeInOut' });
      idle(c, m);
      return;
    }
    case 'chaser': {
      if (heavy) {
        // Egg Bomb: met draaiende wielen naar voren stormen
        foe.play(`eb_${m.key}_spin`);
        audio.sfx('dash', { volume: 0.6 });
        const hit = target(c);
        await c.tween({ targets: foe, x: hit.x + 112 * m.scale, duration: 380, ease: 'Quad.easeIn' });
        c.burst(hit.x, hit.y, 0xffffff, 12);
        audio.sfx('punch', { volume: 0.7 });
        scene.cameras.main.shake(160, 0.007);
        c.strike();
        await c.wait(200);
        await c.tween({ targets: foe, x: c.home.x, duration: 560, ease: 'Sine.easeInOut' });
        idle(c, m);
        return;
      }
      // Egg Missile: een stekelbal in een boog
      foe.play(`eb_${m.key}_spin`);
      const from = at(c, m, 0, -12);
      const ball = scene.add.sprite(from.x, from.y, 'eggbosses', 'eb_fx_spikeball').setScale(m.scale * 1.2).setDepth(DEPTH);
      const hit = target(c, true);
      const to = { x: hit.x, y: c.heroHome.y - 14 };
      audio.sfx('jump', { volume: 0.5 });
      await arc(c, ball, from, to, 520, 70, 'Sine.easeIn', t => ball.setAngle(-t * 540));
      impact(c, to.x, to.y);
      c.strike();
      ball.destroy();
      await c.wait(250);
      idle(c, m);
      return;
    }
    case 'rocket': {
      // de doos klapt open, een raket schiet omhoog, een pijl wijst waar hij valt, dan BOEM
      foe.play(`eb_${m.key}_open`);
      const from = at(c, m, 0, -70);
      const up = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(m.scale * 1.1).setDepth(DEPTH).play('eb_fx_rocketup');
      audio.sfx('rocketup', { volume: 0.8 });
      await c.tween({ targets: up, y: -40, duration: 420, ease: 'Quad.easeIn' });
      up.destroy();
      idle(c, m);
      const hit = target(c, true);
      const arrow = scene.add.sprite(hit.x, c.heroHome.y - 4, 'eggbosses', 'eb_fx_arrow').setDepth(DEPTH);
      scene.tweens.add({ targets: arrow, alpha: 0, duration: 120, yoyo: true, repeat: 3 });
      audio.sfx('errorclick', { volume: 0.4 });
      await c.wait(560);
      arrow.destroy();
      const down = scene.add.sprite(hit.x, -40, 'eggbosses').setScale(m.scale * 1.1).setDepth(DEPTH).play('eb_fx_rocket');
      await c.tween({ targets: down, y: c.heroHome.y - 10, duration: 300, ease: 'Quad.easeIn' });
      down.destroy();
      impact(c, hit.x, c.heroHome.y - 22, true, 'rockethit');
      c.strike();
      if (heavy) { await c.wait(160); impact(c, hit.x - 18, c.heroHome.y - 12, false, 'rockethit'); }
      await c.wait(350);
      return;
    }
  }
}

/**
 * Verslagen: ontploffingen over de hele machine, die steeds donkerder wordt, en dan vliegt Eggman weg
 * in zijn Egg Mobile (de machine blijft leeg en kapot achter en vervaagt).
 */
export async function machineDefeat(c: MachineCtx, m: MachineDef) {
  const { scene, foe } = c;
  foe.setFrame(`eb_${m.key}_ko_0`);
  foe.anims.stop();
  const w = foe.displayWidth, h = foe.displayHeight;
  const left = foe.x - w * foe.originX, top = foe.y - h * foe.originY;
  audio.voice('eggmandefeat');
  scene.cameras.main.shake(900, 0.008);
  for (let i = 0; i < 10; i++) {
    scene.time.delayedCall(i * 110, () => {
      fx(c, left + Phaser.Math.Between(6, Math.max(8, w - 6)), top + Phaser.Math.Between(6, Math.max(8, h - 6)), i % 3 ? 'eb_fx_pop' : 'eb_fx_boom', 1.1, DEPTH + 2);
      if (i % 2 === 0) audio.sfx('explosion', { volume: 0.45 });
      if (i % 4 === 0) foe.setTintFill(0xffffff);
      else foe.clearTint();
    });
  }
  await c.wait(1150);
  foe.clearTint();
  audio.sfx('bigexplosion');
  fx(c, left + w / 2, top + h / 2, 'eb_fx_boom', 1.8, DEPTH + 2);
  foe.setFrame(`eb_${m.key}_dead_0`);
  // Eggman ontsnapt
  const from = { x: left + w * 0.45, y: top + Math.min(30, h * 0.3) };
  const pod = scene.add.sprite(from.x, from.y, 'eggbosses').setScale(1).setDepth(DEPTH + 3).play(m.sa3 ? 'eb_fx_pod3' : 'eb_fx_pod2');
  await arc(c, pod, from, { x: scene.scale.width + 60, y: -50 }, 900, 30, 'Quad.easeIn');
  pod.destroy();
  await c.tween({ targets: foe, alpha: 0, duration: 400 });
}
