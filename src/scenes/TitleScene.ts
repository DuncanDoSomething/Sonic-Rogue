import Phaser from 'phaser';
import { TEST_MODE } from '../data/testMode';
import { Mode7 } from './Mode7';
import { audio } from '../audio';
import { clearRun, loadRun, markPatchNotesRead, markTutorialOffered, patchNotesRead, tutorialOffered } from '../data/save';
import { WIKI_SITE } from '../data/links';
import { PATCH } from '../data/patchNotes';
import { FIGHTERS } from '../data/fighters';
import { KIT, bold, medallion, slab, slant, text, centerIn } from './uiKit';
import { BACK, keyBar, liveText } from './keyBar';
import { richTextCentered } from './richText';
import { by, controls } from '../controls';
import { zoneForWave } from '../data/zones';

const W = 480;
/** menu rechts: het blauwe vlak, en de opties (eerste x/y, stap, maat) */
const MENU = { panelX: 302, x: 335, y: 51, step: 36, w: 150, h: 24, peek: 108 };
/**
 * WIKI staat los, linksonder (Duncan, 29 dec 2026: in het rijtje werd het te vol). `icon` staat `gap` achter het woord: een pijltje uit een
 * vakje, want deze knop opent een nieuw tabblad.
 */
const WIKI = { x: 16, y: 234, w: 84, gap: 7, icon: ['...#####', '......##', '##...#.#', '#...#..#', '#..#....', '#.....#.', '#.....#.', '#######.'] };
const WIKI_URL = import.meta.env.MODE === 'single' ? WIKI_SITE : 'wiki/';
/**
 * De NEW!-sticker op PATCH NOTES, zolang je die van deze update nog niet geopend hebt. `at` = waar hij op de knop zit, `room` = de ruimte
 * links ervan (daar staat de tekst in het midden); als de knop gekozen is schuift alles een stukje op voor de ring.
 */
const STICKER = { w: 41, h: 13, lean: 4, y: 5, off: { at: 114, room: 108 }, on: { at: 124, room: 114 } };
const H = 270;
const FONT = '"Press Start 2P", monospace';

/** Bij het skippen van de intro springt de title-muziek naar deze seconde (zoals in Advance 2). */
const TITLE_MUSIC_SKIP_TO = 14;

/** y van de lucht op het title screen (eind van de intro-kanteling) */
const SKY_END = -60;

type Phase = 'boot' | 'intro' | 'press' | 'menu' | 'continue' | 'offer' | 'leaving';

/** Na de eerste keer (geluid ontgrendeld) slaan we het "press any button"-scherm over. */
let booted = false;

/**
 * Intro + title screen, nagemaakt naar de opening van Sonic Advance 2:
 * 1. vlucht over de zee (Mode 7) terwijl de credit-kaarten verschijnen,
 * 2. de camera kantelt in één vloeiende beweging omhoog: eiland, zee en lucht bewegen samen,
 * 3. Sonic raast over het water, de camera schiet de lucht in, het logo valt erin.
 */
export class TitleScene extends Phaser.Scene {
  private phase: Phase = 'boot';
  private sky!: Phaser.GameObjects.Image;
  private sea?: Mode7;
  private logo!: Phaser.GameObjects.Container;
  /** PRESS START: een gouden menuknop met de ring (in een container, zodat finishIntro hem laat staan) */
  private press!: Phaser.GameObjects.Container;
  private pressBlink?: Phaser.Tweens.Tween;
  /** menu (Sonic Heroes): rechts een schuin blauw vlak met de opties als witte schuine vlakken onder elkaar */
  private items: Array<{
    c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; act: () => void; x: number; y: number; w: number;
    sticker?: Phaser.GameObjects.Container; icon?: Phaser.GameObjects.Graphics;
  }> = [];
  private menuLayer?: Phaser.GameObjects.Container;
  private menuRing?: Phaser.GameObjects.Sprite;
  private cursor = 0;
  /** de laatst gekozen optie in het menu rechts: daar kom je terug als je van de WIKI-knop naar rechts gaat */
  private row = 0;
  private introTimers: Phaser.Time.TimerEvent[] = [];
  private introTweens: Phaser.Tweens.Tween[] = [];
  private bootLayer?: Phaser.GameObjects.Container;
  /** zon-gloed, lens flares en zeemeeuwen boven de zee */
  private seaFx?: Phaser.GameObjects.Container;
  private flares: Phaser.GameObjects.Image[] = [];
  private fxTime = 0;

  /** true als je via Save & Quit terugkomt: dan meteen naar het menu, zonder intro */
  private toMenu = false;

  constructor() { super('Title'); }

  init(data: { toMenu?: boolean }) { this.toMenu = !!data?.toMenu; }

  create() {
    this.phase = 'boot';
    this.horizonY = 46;
    this.items = [];
    this.cursor = 0;
    this.row = 0;
    this.introTimers = [];
    this.introTweens = [];
    this.cameras.main.setBackgroundColor('#ffffff');

    // Lucht: 256x512 op 2x. De onderkant (eiland) komt straks precies op de horizon.
    this.sky = this.add.image(W / 2, 0, 'title_sky').setOrigin(0.5, 0).setScale(2).setVisible(false);
    this.sea = new Mode7(this, 'intro_water', W, H, 1);
    this.buildSeaFx();
    this.events.once('shutdown', () => { this.sea?.destroy(); this.sea = undefined; });

    this.buildLogo();
    this.press = this.add.container(0, 0).setAlpha(0).setDepth(11);
    const pg = this.add.graphics();
    slab(pg, W / 2 - 80, 198, 150, 22, true, 12);
    this.press.add([pg, liveText(text(this, W / 2 + 12, 205, '', KIT.textInk).setOrigin(0.5, 0), () => by('PRESS START', 'PRESS START', 'TAP TO START')),
      this.add.sprite(W / 2 - 47, 209, 'ui', 'ring_0').setScale(0.8).play('ring_spin')]);
    this.buildMenu();
    if (TEST_MODE) {
      this.add.text(W / 2, 4, 'TEST MODE: everyone unlocked, nothing is saved', { fontFamily: FONT, fontSize: '8px', color: '#ff6a5a', stroke: '#000000', strokeThickness: 3 })
        .setOrigin(0.5, 0).setDepth(70);
    }

    // met een controller blijft het in sommige browsers stil tot je het scherm een keer aantikt
    this.soundHint = text(this, 8, H - 14, 'TAP THE SCREEN FOR SOUND', KIT.text, 8, '#000000', 3).setDepth(70).setVisible(false);
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e.key.toLowerCase()));
    this.input.on('pointerdown', () => { if (this.phase !== 'menu') this.advance(); });
    // (terug uit Options of How to Play: geen toets die nog ingedrukt lijkt)
    const back = () => { this.input.keyboard!.resetKeys(); };
    this.events.on('resume', back);
    this.events.once('shutdown', () => { this.events.off('resume', back); });

    if (this.toMenu) { this.startIntro(); this.finishIntro(); this.toPress(); this.openMenu(); }
    else if (booted) this.startIntro();
    else this.showBoot();
  }

  private soundHint?: Phaser.GameObjects.Text;
  update(_t: number, dt: number) {
    // (in het menu staat de WIKI-knop op die plek: dan staat de regel erboven)
    this.soundHint?.setVisible(controls.look === 'pad' && controls.muted && this.phase !== 'boot').setY(this.phase === 'menu' ? WIKI.y - 16 : H - 14);
    this.sea?.update(dt);
    this.updateSeaFx(dt);
    // één camera: zee, eiland/lucht, zon en meeuwen hangen allemaal aan dezelfde horizon
    if (this.sea) this.sea.horizon = this.horizonY;
    if (this.sky.visible) this.sky.y = this.horizonY - this.sky.displayHeight + 6;
  }

  // ---------------------------------------------------------------- boot
  /** Browsers spelen pas geluid na een klik of toets; dit scherm vangt die eerste klik. */
  private showBoot() {
    const c = this.add.container(0, 0).setDepth(60);
    c.add(this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0));
    const t = liveText(this.add.text(W / 2, H / 2, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(0.5), () => by('PRESS ANY BUTTON', 'PRESS ANY BUTTON', 'TAP TO START'));
    this.tweens.add({ targets: t, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    c.add(t);
    this.bootLayer = c;
  }

  private startIntro() {
    booted = true;
    this.bootLayer?.destroy();
    this.bootLayer = undefined;
    this.phase = 'intro';
    audio.playMusic('title', false); // speelt één keer, net als in Advance 2
    this.playCards();
  }

  // ---------------------------------------------------------------- intro
  /**
   * Zon links in beeld met een rij lens flares die er schuin vanaf lopen, plus zeemeeuwen
   * die langzaam overvliegen. Alles uit de Advance 2-intro (sheet 198005).
   */
  private buildSeaFx() {
    const c = this.add.container(0, 0).setDepth(2);
    this.bloom = this.add.image(0, 70, 'intro_bloom').setOrigin(0, 0.5).setScale(2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    c.add(this.bloom);
    // volgorde langs de lijn: groot vlak bij de zon, kleine in het midden, middelgroot aan het eind
    this.flares = [0, 2, 4, 6, 1].map(i =>
      this.add.image(0, 0, `intro_flare_${i}`).setScale(1.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45));
    c.add(this.flares);
    for (let i = 0; i < 4; i++) {
      const b = this.add.sprite(W + 30 + i * 70, 0, 'intro_bird_0').setScale(2).play({ key: 'intro_bird', startFrame: i % 2 });
      b.setData('base', Phaser.Math.Between(60, 120)).setData('speed', Phaser.Math.FloatBetween(0.025, 0.04)).setData('phase', i * 1.7);
      c.add(b);
    }
    this.fxTime = 0;
    this.seaFx = c;
    this.events.once('shutdown', () => { this.seaFx = undefined; this.flares = []; });
  }

  private updateSeaFx(dt: number) {
    const c = this.seaFx;
    if (!c || !c.active) return;
    this.fxTime += dt;
    c.y = this.horizonY - 46; // zakt mee als de camera omhoog kantelt
    // de flares liggen op een lijn van de zon naar rechtsonder en zwenken een beetje mee
    const sway = Math.sin(this.fxTime / 1400) * 18;
    const sx = 10, sy = 70, ex = W * 0.86, ey = H * 0.78 + sway;
    this.flares.forEach((f, i) => {
      const t = 0.18 + (i / (this.flares.length - 1)) * 0.82;
      f.setPosition(sx + (ex - sx) * t, sy + (ey - sy) * t);
    });
    for (const o of c.list) {
      if (!(o instanceof Phaser.GameObjects.Sprite)) continue;
      o.x -= dt * (o.getData('speed') as number);
      o.y = (o.getData('base') as number) + Math.sin(this.fxTime / 500 + (o.getData('phase') as number)) * 4;
      if (o.x < -30) { o.x = W + Phaser.Math.Between(20, 140); o.setData('base', Phaser.Math.Between(56, 130)); }
    }
  }

  private clearSeaFx() {
    this.seaFx?.destroy();
    this.seaFx = undefined;
    this.flares = [];
  }

  /** Kaart in Advance 2-stijl: klein donker kopje + grote blauwe titel, boven de zee. */
  private makeCard(small: string, big: string, extra?: string) {
    const c = this.add.container(0, 0).setDepth(50);
    c.add(this.add.text(W / 2, H / 2 - 30, small, {
      fontFamily: FONT, fontSize: '8px', color: '#2a2a2a', stroke: '#ffffff', strokeThickness: 4,
    }).setOrigin(0.5));
    c.add(this.add.text(W / 2, H / 2 + 4, big, {
      fontFamily: FONT, fontSize: '32px', color: '#0f3fb8', stroke: '#ffffff', strokeThickness: 8,
    }).setOrigin(0.5));
    if (extra) {
      c.add(this.add.text(W / 2, H / 2 + 38, extra, {
        fontFamily: FONT, fontSize: '8px', color: '#2a2a2a', stroke: '#ffffff', strokeThickness: 4,
      }).setOrigin(0.5));
    }
    return c;
  }

  /** Rechten-kaart, op een licht paneel zodat hij leesbaar blijft boven het water. */
  private makeRightsCard() {
    const c = this.add.container(0, 0).setDepth(50);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.85).fillRoundedRect(W / 2 - 170, 52, 340, 172, 8);
    c.add(g);
    const lines: Array<[string, string]> = [
      ['Sonic the Hedgehog and all characters', '#0a1450'],
      ['(c) SEGA / Sonic Team', '#0a1450'],
      ['', ''],
      ['Sprites from the Sonic Advance series,', '#3a4258'],
      ['ripped by the community at', '#3a4258'],
      ['The Spriters Resource. Thank you!', '#3a4258'],
      ['', ''],
      ['Non-commercial fan game.', '#c0392b'],
      ['Not affiliated with SEGA.', '#c0392b'],
    ];
    lines.forEach(([t, col], i) => c.add(this.add.text(W / 2, 74 + i * 16, t, { fontFamily: FONT, fontSize: '8px', color: col }).setOrigin(0.5)));
    return c;
  }

  /** Kaarten na elkaar boven de zee, daarna kantelt de camera naar het eiland. */
  private playCards() {
    const cards = [
      this.makeCard('INSPIRED BY', 'POKÉROGUE'),
      this.makeCard('A FAN GAME BY', 'DUNCAN', 'thanks for playing!'),
      this.makeRightsCard(),
    ];
    const holds = [1600, 1600, 2600];
    cards.forEach(c => c.setAlpha(0));
    this.cameras.main.flash(500, 255, 255, 255);
    let t = 500;
    cards.forEach((c, i) => {
      this.introTimers.push(this.time.delayedCall(t, () => {
        this.introTweens.push(this.tweens.add({ targets: c, alpha: 1, duration: 300 }));
      }));
      t += 300 + holds[i];
      this.introTimers.push(this.time.delayedCall(t, () => {
        this.introTweens.push(this.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => c.destroy() }));
      }));
      t += 350;
    });
    this.introTimers.push(this.time.delayedCall(t, () => this.tiltToIsland()));
  }

  /**
   * Zoals in Advance 2: één doorlopende kanteling van de camera omhoog, die steeds sneller gaat.
   * Het eiland komt uit de nevel op de horizon, de zee zakt weg uit beeld en de lucht schuift
   * door tot het logo. Sonic en Tails rennen voorbij zolang er nog water onderin staat.
   */
  private tiltToIsland() {
    this.sky.setVisible(true).setAlpha(0);
    this.introTweens.push(this.tweens.add({ targets: this.sky, alpha: 1, duration: 500 }));
    // zon-gloed en flares vervagen; de meeuwen blijven en zakken mee met de wereld
    this.introTweens.push(this.tweens.add({ targets: [this.bloom, ...this.flares].filter(Boolean), alpha: 0, duration: 1400 }));
    const from = this.horizonY;
    const to = SKY_END + this.sky.displayHeight - 6; // lucht eindigt op SKY_END, zoals het title screen
    const pan = { t: 0 };
    this.introTweens.push(this.tweens.add({
      // langzaam beginnen, steeds sneller, en vlak voor het title screen zacht afremmen
      targets: pan, t: 1, duration: 4000, ease: (t: number) => t ** 4 * (5 - 4 * t),
      onUpdate: () => { this.horizonY = from + (to - from) * pan.t; },
      onComplete: () => this.showLogo(),
    }));
    this.introTimers.push(this.time.delayedCall(700, () => this.dashAcross()));
  }

  /** Sonic raast over het water met Tails erachteraan. */
  private dashAcross() {
    const sonic = this.add.sprite(-60, 258, 'sonic').setOrigin(0.5, 1).setScale(2).setFlipX(true).setDepth(5).play('sonic_run');
    const tails = this.add.sprite(-160, 214, 'tails').setOrigin(0.5, 1).setScale(2).setFlipX(true).setDepth(4).play('tails_fly');
    audio.sfx('spindash', { volume: 0.5 });
    const trail = this.time.addEvent({
      delay: 30, loop: true, callback: () => {
        const g = this.add.sprite(sonic.x, sonic.y, 'sonic', sonic.frame.name).setOrigin(0.5, 1).setScale(2).setFlipX(true)
          .setTint(0x6aa8ff).setAlpha(0.45).setDepth(4);
        this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
        // waterspetters achter Sonic
        const d = this.add.image(sonic.x - 20, sonic.y - 2, 'px').setTint(0xffffff).setDepth(4).setScale(Phaser.Math.Between(1, 2));
        this.tweens.add({ targets: d, x: d.x - 20, y: d.y - Phaser.Math.Between(6, 16), alpha: 0, duration: 300, onComplete: () => d.destroy() });
      },
    });
    this.introTimers.push(trail);
    this.introTweens.push(this.tweens.add({ targets: sonic, x: W + 80, duration: 900, ease: 'Linear' }));
    this.introTweens.push(this.tweens.add({ targets: tails, x: W + 80, y: 170, duration: 1400, delay: 200, ease: 'Sine.easeIn' }));
    for (let i = 0; i < 10; i++) {
      const y = Phaser.Math.Between(200, 262);
      const l = this.add.rectangle(W + 10, y, Phaser.Math.Between(40, 120), 2, 0xffffff, 0.8).setOrigin(0, 0.5).setDepth(3);
      this.introTweens.push(this.tweens.add({ targets: l, x: -140, duration: 380, delay: i * 60, onComplete: () => l.destroy() }));
    }
    this.introTimers.push(this.time.delayedCall(1000, () => { trail.remove(); sonic.destroy(); }));
    this.introTimers.push(this.time.delayedCall(1700, () => tails.destroy()));
  }

  /** waar de horizon nu staat (de camera-kanteling); de zee, lucht en effecten volgen deze */
  private horizonY = 46;
  private bloom?: Phaser.GameObjects.Image;

  private buildLogo() {
    const c = this.add.container(W / 2, -110).setDepth(8);
    // schuine blauwe vleugel achter het logo (eigen ontwerp, Advance-sfeer)
    const g = this.add.graphics();
    const wing = (dx: number, dy: number, color: number) => {
      g.fillStyle(color).fillPoints([
        { x: -150 + dx, y: -24 + dy }, { x: 120 + dx, y: -34 + dy }, { x: 176 + dx, y: -58 + dy },
        { x: 150 + dx, y: -14 + dy }, { x: 132 + dx, y: 26 + dy }, { x: -136 + dx, y: 30 + dy },
      ], true);
    };
    wing(4, 4, 0x0a1450);
    wing(0, 0, 0x1f4ad0);
    g.fillStyle(0x4a88ff).fillPoints([{ x: -140, y: -20 }, { x: 116, y: -29 }, { x: 150, y: -44 }, { x: 128, y: -18 }, { x: -134, y: -10 }], true);
    // Sonic en Tails (character select-art) naast het logo
    const tails = this.add.image(-150, 14, 'cs_art_tails').setScale(1.5).setFlipX(true);
    const sonic = this.add.image(150, 6, 'cs_art_sonic').setScale(1.75);
    const title = this.add.text(0, -6, 'SONIC', {
      fontFamily: FONT, fontSize: '32px', color: '#ffd23a', stroke: '#0a1450', strokeThickness: 8,
    }).setOrigin(0.5).setShadow(3, 3, '#c0392b', 0, true, false);
    const band = this.add.graphics();
    band.fillStyle(0x0a1450).fillPoints([{ x: -70, y: 16 }, { x: 82, y: 16 }, { x: 72, y: 42 }, { x: -80, y: 42 }], true);
    band.fillStyle(0xe8443a).fillPoints([{ x: -66, y: 19 }, { x: 77, y: 19 }, { x: 69, y: 39 }, { x: -75, y: 39 }], true);
    const rogue = this.add.text(0, 30, 'ROGUE', {
      fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#0a1450', strokeThickness: 4,
    }).setOrigin(0.5);
    c.add([g, tails, sonic, title, band, rogue]);
    this.logo = c;
  }

  private showLogo() {
    this.sea?.destroy();
    this.sea = undefined;
    this.clearSeaFx();
    this.introTweens.push(this.tweens.add({
      targets: this.logo, y: 100, duration: 700, ease: 'Bounce.easeOut',
      onComplete: () => {
        this.sparkle(this.logo.x - 110, this.logo.y - 20);
        this.sparkle(this.logo.x + 120, this.logo.y + 10);
        audio.sfx('ringcollect', { volume: 0.6 });
        this.toPress();
      },
    }));
  }

  private sparkle(x: number, y: number) {
    const s = this.add.sprite(x, y, 'ui', 'sparkle_0').setScale(2).setDepth(12).play('sparkle');
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  }

  /** Intro overslaan: alles meteen in de eindstand. */
  private finishIntro() {
    // net als in Advance 2: de muziek springt mee naar het stuk van het title screen
    audio.seekMusic('title', TITLE_MUSIC_SKIP_TO);
    this.introTimers.forEach(t => t.remove());
    this.introTweens.forEach(t => t.stop());
    this.children.list
      .filter(o => o instanceof Phaser.GameObjects.Sprite || (o instanceof Phaser.GameObjects.Rectangle && (o as Phaser.GameObjects.Rectangle).depth === 3))
      .forEach(o => o.destroy());
    this.children.list.filter(o => (o as unknown as { depth: number }).depth === 50).forEach(o => o.destroy());
    this.clearSeaFx();
    this.sea?.destroy();
    this.sea = undefined;
    this.sky.setVisible(true).setAlpha(1);
    this.horizonY = SKY_END + this.sky.displayHeight - 6;
    this.logo.y = 100;
  }

  private toPress() {
    if (this.phase !== 'intro') return;
    this.phase = 'press';
    this.press.setAlpha(1);
    this.pressBlink = this.tweens.add({ targets: this.press, alpha: 0.4, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // het blauwe menuvlak schuift er van rechts in en blijft als een strookje aan de rand staan
    const layer = this.menuLayer!;
    this.tweens.killTweensOf(layer);
    layer.setVisible(true).setX(W - MENU.panelX + 20);
    this.items.forEach(it => it.c.setAlpha(0));
    this.menuRing?.setVisible(false);
    this.tweens.add({ targets: layer, x: MENU.peek, duration: 420, ease: 'Back.easeOut' });
    this.time.addEvent({ delay: 1800, loop: true, callback: () => this.sparkle(this.logo.x + Phaser.Math.Between(-130, 130), this.logo.y + Phaser.Math.Between(-24, 30)) });
  }

  // ---------------------------------------------------------------- menu
  private buildMenu() {
    const entries: Array<[string, () => void]> = [
      ['GAME START', () => this.openContinue()],
      ['HOW TO PLAY', () => this.openHelp()],
      ['PATCH NOTES', () => this.openNotes()],
      ['CREDITS', () => this.openCredits()],
      ['OPTIONS', () => this.openSettings()],
      ['WIKI', () => this.openWiki()],
    ];
    // alles in één container: finishIntro ruimt losse sprites op, deze blijven staan
    const layer = this.add.container(0, 0).setDepth(10).setVisible(false);
    const g = this.add.graphics();
    slant(g, MENU.panelX - 6, 0, 260, H, 70, KIT.ink);
    slant(g, MENU.panelX, 0, 260, H, 70, KIT.blue, KIT.blueDark, 0.96);
    g.fillStyle(0xffffff, 0.07);
    for (let i = MENU.panelX; i < MENU.panelX + 330; i += 10) g.fillTriangle(i + 70, 0, i + 75, 0, i, H);
    // (geen knoppen onderin: je klikt of tikt op een optie, of kiest met de pijltjes en Z/spatie; M opent nog steeds de options)
    layer.add(g);
    entries.forEach(([label, act], i) => {
      const wiki = label === 'WIKI', w = wiki ? WIKI.w : MENU.w;
      const x = wiki ? WIKI.x : MENU.x - i * 9, y = wiki ? WIKI.y : MENU.y + i * MENU.step;
      const c = this.add.container(x, y);
      const sg = this.add.graphics();
      const t = centerIn(text(this, 0, 0, label, KIT.textInk), 0, 0, w, MENU.h, 12);
      const hit = this.add.zone(0, -4, w + 14, MENU.h + 8).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.phase === 'menu' && this.cursor !== i) { this.cursor = i; audio.sfx('cursormove'); this.refreshMenu(); } });
      if (wiki) {
        // (een nieuw tabblad mag een browser pas openen als je loslaat, net als volledig scherm)
        let down = false;
        hit.on('pointerdown', () => { down = this.phase === 'menu'; if (down) { this.cursor = i; this.refreshMenu(); } });
        hit.on('pointerout', () => { down = false; });
        hit.on('pointerup', () => { if (down) act(); down = false; });
      } else hit.on('pointerdown', () => { if (this.phase === 'menu') { this.cursor = i; act(); } });
      c.add([sg, t, hit]);
      layer.add(c);
      this.items.push({ c, g: sg, t, act, x, y, w, sticker: label === 'PATCH NOTES' && !patchNotesRead(PATCH.id) ? this.newSticker(c) : undefined, icon: wiki ? this.tabIcon(c) : undefined });
    });
    // cursor: de draaiende ring, net als in het pauzemenu
    this.menuRing = this.add.sprite(0, 0, 'ui', 'ring_0').setScale(0.8).play('ring_spin');
    layer.add(this.menuRing);
    this.menuLayer = layer;
  }

  /** Een rode NEW!-sticker die zachtjes op en neer wipt (hoort bij de knop, dus hij schuift en vervaagt mee). */
  private newSticker(on: Phaser.GameObjects.Container) {
    const { w, h, lean, y, off } = STICKER, n = this.add.container(off.at, y), g = this.add.graphics();
    slant(g, -2, -2, w + 4, h + 4, lean + 1, KIT.ink);
    slant(g, 0, 0, w, h, lean, KIT.red, KIT.redDark);
    g.fillStyle(0xffffff, 0.35).fillRect(lean + 1, 1, w - 2, 1);
    n.add([g, centerIn(text(this, 0, 0, 'NEW!'), 0, 0, w, h, lean)]);
    on.add(n);
    this.tweens.add({ targets: n, y: y - 2, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return n;
  }

  /** Het pijltje uit een vakje: deze knop opent een nieuw tabblad. */
  private tabIcon(on: Phaser.GameObjects.Container) {
    const g = this.add.graphics().fillStyle(KIT.ink);
    WIKI.icon.forEach((line, y) => [...line].forEach((p, x) => { if (p === '#') g.fillRect(x, y, 1, 1); }));
    on.add(g);
    return g;
  }

  private openMenu() {
    this.phase = 'menu';
    audio.sfx('confirm');
    // PRESS START schiet het vlak in, het logo schuift naar links en het strookje klapt open tot het hele menu
    this.pressBlink?.stop();
    this.tweens.add({ targets: this.press, x: 90, alpha: 0, duration: 200, ease: 'Cubic.easeIn', onComplete: () => this.press.setVisible(false) });
    this.tweens.add({ targets: this.logo, x: 160, y: 104, scale: 0.82, duration: 320, ease: 'Cubic.easeOut' });
    const layer = this.menuLayer!;
    this.tweens.killTweensOf(layer);
    if (!layer.visible) layer.setVisible(true).setX(MENU.peek);
    this.tweens.add({ targets: layer, x: 0, duration: 320, ease: 'Cubic.easeOut' });
    this.refreshMenu(true);
    this.menuRing?.setVisible(false);
    // de opties verschijnen kort na elkaar, daarna de ring
    this.items.forEach((it, i) => { it.c.setAlpha(0); this.tweens.add({ targets: it.c, alpha: 1, duration: 140, delay: 160 + i * 50 }); });
    this.time.delayedCall(160 + this.items.length * 50, () => { this.menuRing?.setVisible(true); });
  }

  /** De gekozen optie wordt goud en schuift iets naar links; de ring staat ervoor. */
  private refreshMenu(instant = false) {
    this.menuLayer?.setVisible(this.phase === 'menu');
    this.items.forEach((it, i) => {
      const sel = i === this.cursor;
      it.g.clear();
      slab(it.g, 0, 0, it.w, MENU.h, sel, 12);
      if (it.sticker) {
        const { at, room } = sel ? STICKER.on : STICKER.off;
        it.sticker.setX(at);
        centerIn(it.t, 0, 0, room, MENU.h, 12, sel ? 17 : 0);
      } else if (it.icon) {
        // (het woord en het pijltje samen in het midden, op de gekozen knop rechts van de ring)
        centerIn(it.t, 0, 0, it.w - WIKI.gap - 8, MENU.h, 12, sel ? 17 : 0);
        it.icon.setPosition(it.t.x + it.t.width - 1 + WIKI.gap, 8);
      } else centerIn(it.t, 0, 0, it.w, MENU.h, 12);
      const tx = it.x - (sel ? 12 : 0);
      (it.c.getData('xt') as Phaser.Tweens.Tween | undefined)?.stop();
      if (instant) it.c.x = tx;
      else it.c.setData('xt', this.tweens.add({ targets: it.c, x: tx, duration: 90, ease: 'Cubic.easeOut' }));
    });
    const it = this.items[this.cursor];
    if (!it || !this.menuRing) return;
    if (!it.icon) this.row = this.cursor;
    const rx = it.x - 12 + (it.sticker || it.icon ? 16 : 22), ry = it.y + MENU.h / 2;
    this.tweens.killTweensOf(this.menuRing);
    if (instant) this.menuRing.setPosition(rx, ry);
    else this.tweens.add({ targets: this.menuRing, x: rx, y: ry, duration: 90, ease: 'Cubic.easeOut' });
  }

  private advance() {
    if (this.phase === 'boot') this.startIntro();
    else if (this.phase === 'intro') { this.finishIntro(); this.toPress(); }
    else if (this.phase === 'press') this.openMenu();
  }

  private onKey(k: string) {
    if (this.phase === 'leaving') return;
    if (this.phase === 'continue') {
      if (['arrowup', 'w', 'arrowdown', 's', 'arrowleft', 'a', 'arrowright', 'd'].includes(k)) { this.contChoice = 1 - this.contChoice; audio.sfx('cursormove'); this.refreshContinue(); }
      else if (['z', 'enter', ' '].includes(k)) this.pickContinue(this.contChoice);
      else if (['x', 'escape', 'backspace'].includes(k)) this.closeContinue();
      return;
    }
    if (this.phase === 'offer') {
      if (['arrowup', 'w', 'arrowdown', 's', 'arrowleft', 'a', 'arrowright', 'd'].includes(k)) { this.contChoice = 1 - this.contChoice; audio.sfx('cursormove'); this.refreshContinue(); }
      else if (['z', 'enter', ' '].includes(k)) this.pickOffer(this.contChoice);
      else if (['x', 'escape', 'backspace'].includes(k)) this.closeContinue();
      return;
    }
    if (this.phase === 'boot') { this.startIntro(); return; }
    if (this.phase !== 'menu') {
      if (['z', 'enter', ' ', 'x', 'escape', 'm'].includes(k)) this.advance();
      return;
    }
    // omhoog/omlaag langs alles, links naar de losse WIKI-knop, en rechts weer terug naar waar je was
    if (['arrowup', 'w', 'arrowdown', 's', 'arrowleft', 'a', 'arrowright', 'd'].includes(k)) {
      const was = this.cursor, wiki = this.items.length - 1;
      if (['arrowleft', 'a'].includes(k)) this.cursor = wiki;
      else if (['arrowright', 'd'].includes(k)) this.cursor = this.row;
      else this.cursor = Phaser.Math.Wrap(was + (['arrowup', 'w'].includes(k) ? -1 : 1), 0, this.items.length);
      if (this.cursor === was) return;
      audio.sfx('cursormove');
      this.refreshMenu();
    } else if (['z', 'enter', ' '].includes(k)) this.items[this.cursor].act();
    else if (k === 'm') this.openSettings();
  }

  // ---------------------------------------------------------------- continue
  private contLayer?: Phaser.GameObjects.Container;
  /** de twee knoppen (Continue, New Run): vlak en tekst */
  private contBtns: Array<{ g: Phaser.GameObjects.Graphics; x: number; w: number }> = [];
  private contChoice = 0;

  /** Game Start met een opgeslagen run: verder spelen of opnieuw beginnen. */
  private openContinue() {
    const sv = loadRun();
    if (!sv) { if (tutorialOffered()) this.startGame(); else this.openOffer(); return; }
    audio.sfx('confirm');
    this.phase = 'continue';
    this.contChoice = 0;
    // Heroes-stijl: blauw vlak met je team als medaillons, de wave en de zone, en twee knoppen
    const c = this.add.container(0, 0).setDepth(40);
    const dim = this.add.rectangle(0, 0, W, H, 0x05061a, 0.55).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    bold(g, 92, 120, 290, 112, KIT.blue, KIT.blueDark, 14);
    c.add([dim, g, text(this, 116, 128, 'SAVED RUN', KIT.text, 8, '#000000', 3)]);
    sv.party.slice(0, 3).forEach((f, i) => {
      const cx = 128 + i * 32, cy = 160;
      medallion(g, cx, cy, 12, false, f.hp <= 0 ? 0x8088a0 : undefined);
      const head = this.add.image(cx, cy, 'ui', `head_${f.id}`);
      if (f.hp <= 0) head.setTint(0x30344a);
      c.add(head);
    });
    const zone = zoneForWave(sv.wave, sv.zoneOrder);
    c.add([
      text(this, 232, 150, `WAVE ${sv.wave}`, KIT.textGold, 8, '#000000', 3),
      text(this, 232, 164, zone.name.toUpperCase(), '#cfe0ff'),
    ]);
    this.contBtns = [];
    [['CONTINUE', 112, 124], ['NEW RUN', 250, 112]].forEach(([label, x, w], i) => {
      const bg = this.add.graphics();
      const t = centerIn(text(this, 0, 0, label as string, KIT.textInk), x as number, 188, w as number, 18, 8);
      const hit = this.add.zone(x as number, 186, (w as number) + 8, 22).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.contChoice !== i) { this.contChoice = i; audio.sfx('cursormove'); this.refreshContinue(); } });
      hit.on('pointerdown', () => this.pickContinue(i));
      c.add([bg, t, hit]);
      this.contBtns.push({ g: bg, x: x as number, w: w as number });
    });
    c.add(keyBar(this, 238, 211, [{ k: 'z', label: 'PICK', not: ['touch'] }, { ...BACK, act: () => this.closeContinue() }], { align: 'center', up: 2, down: 10 }));
    // binnenkomen: kort van onderen
    c.setY(16).setAlpha(0);
    this.tweens.add({ targets: c, y: 0, alpha: 1, duration: 160, ease: 'Cubic.easeOut' });
    this.contLayer = c;
    this.menuLayer?.setVisible(false);
    this.refreshContinue(188);
  }

  /** De gekozen knop wordt goud. */
  /** (de knoppen staan in SAVED RUN op y 188, in FIRST TIME? wat hoger: dat venster is lager) */
  private refreshContinue(y = this.contBtnY) {
    this.contBtnY = y;
    this.contBtns.forEach((b, i) => { b.g.clear(); slab(b.g, b.x, y, b.w, 18, i === this.contChoice, 8); });
  }
  private contBtnY = 188;

  private closeContinue() {
    audio.sfx('back');
    this.contLayer?.destroy();
    this.contLayer = undefined;
    this.phase = 'menu';
    this.refreshMenu();
  }

  private pickContinue(i: number) {
    if (i === 0) {
      const sv = loadRun();
      this.phase = 'leaving';
      audio.sfx('confirm2');
      this.cameras.main.fadeOut(350, 255, 255, 255);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.input.keyboard!.removeAllListeners();
        this.input.removeAllListeners();
        this.scene.start('Battle', { save: sv });
      });
    } else {
      clearRun();
      this.contLayer?.destroy();
      this.contLayer = undefined;
      this.startGame();
    }
  }

  /**
   * Je eerste GAME START (nog geen run, en de tutorial nog nooit aangeboden): Tails vraagt of je eerst wilt oefenen.
   * PRACTICE = de tutorial (hetzelfde oefengevecht als in How to Play), PLAY = meteen team kiezen; BACK = terug (dan vraagt
   * hij het de volgende keer weer).
   */
  private openOffer() {
    audio.sfx('confirm');
    this.phase = 'offer';
    this.contChoice = 0;
    const c = this.add.container(0, 0).setDepth(40);
    const dim = this.add.rectangle(0, 0, W, H, 0x05061a, 0.55).setOrigin(0).setInteractive();
    const g = this.add.graphics(), bx = 92, by = 118, bw = 290, bh = 106;
    bold(g, bx, by, bw, bh, KIT.blue, KIT.blueDark, 14);
    c.add(dim);
    // Tails kijkt over de rand van het venster (achter het venster, dan valt de rechte onderkant van zijn portret weg)
    if (this.textures.exists('portrait_tails')) c.add(this.add.image(bx + 40, by + 5, 'portrait_tails').setOrigin(0.5, 1).setFlipX(true));
    c.add([g, centerIn(text(this, 0, 0, 'FIRST TIME?', KIT.textGold, 8, '#000000', 3), bx, by + 6, bw, 12, 14)]);
    richTextCentered(this, bx + 16, by + 24, bw - 32, 'Practice a fight with {s}Tails{/} before you start? It takes about {n}two minutes{/}.', 30, 11, c);
    this.contBtns = [];
    const BTN_Y = 180;
    [['PRACTICE', 112, 124], ['PLAY', 250, 112]].forEach(([label, x, w], i) => {
      const bg = this.add.graphics();
      const t = centerIn(text(this, 0, 0, label as string, KIT.textInk), x as number, BTN_Y, w as number, 18, 8);
      const hit = this.add.zone(x as number, BTN_Y - 2, (w as number) + 8, 22).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.contChoice !== i) { this.contChoice = i; audio.sfx('cursormove'); this.refreshContinue(BTN_Y); } });
      hit.on('pointerdown', () => this.pickOffer(i));
      c.add([bg, t, hit]);
      this.contBtns.push({ g: bg, x: x as number, w: w as number });
    });
    c.add(keyBar(this, 238, BTN_Y + 23, [{ k: 'z', label: 'PICK', not: ['touch'] }, { ...BACK, act: () => this.closeContinue() }], { align: 'center', up: 2, down: 10 }));
    c.setY(16).setAlpha(0);
    this.tweens.add({ targets: c, y: 0, alpha: 1, duration: 160, ease: 'Cubic.easeOut' });
    this.contLayer = c;
    this.menuLayer?.setVisible(false);
    this.refreshContinue(BTN_Y);
  }

  private pickOffer(i: number) {
    markTutorialOffered();
    if (i === 1) { this.contLayer?.destroy(); this.contLayer = undefined; this.startGame(); return; }
    // de tutorial: hetzelfde oefengevecht als in How to Play
    this.phase = 'leaving';
    audio.sfx('confirm2');
    this.cameras.main.fadeOut(350, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.input.keyboard!.removeAllListeners();
      this.input.removeAllListeners();
      this.scene.start('Battle', { party: ['sonic', 'tails'], tutorial: true });
    });
  }

  private startGame() {
    this.phase = 'leaving';
    audio.sfx('confirm2');
    this.sparkle(W / 2 - 60, 196);
    this.cameras.main.fadeOut(350, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.input.keyboard!.removeAllListeners();
      this.input.removeAllListeners();
      this.scene.start('CharSelect');
    });
  }

  private openCredits() {
    audio.sfx('confirm');
    this.scene.pause();
    this.scene.launch('Credits', { from: this.scene.key });
  }

  /** Wat er nieuw is; daarna is de NEW!-sticker weg, tot de volgende update. */
  private openNotes() {
    audio.sfx('confirm');
    markPatchNotesRead(PATCH.id);
    for (const it of this.items) if (it.sticker) { this.tweens.killTweensOf(it.sticker); it.sticker.destroy(); it.sticker = undefined; }
    this.refreshMenu(true);
    this.scene.pause();
    this.scene.launch('PatchNotes', { from: this.scene.key });
  }

  private wikiAt = -Infinity;
  /** De wiki, in een nieuw tabblad: het startscherm blijft gewoon staan. Houdt de browser dat tegen (met een controller kan dat), dan in dit tabblad. */
  private openWiki() {
    const now = performance.now();
    if (now - this.wikiAt < 1000) return;   // (een toets die je vasthoudt opent er maar één)
    this.wikiAt = now;
    audio.sfx('confirm');
    if (!window.open(WIKI_URL, '_blank')) location.assign(WIKI_URL);
  }

  /** How to Play, met bovenaan de tutorial (oefengevecht met Tails). */
  private openHelp() {
    audio.sfx('confirm');
    this.scene.pause();
    this.scene.launch('Help', { from: this.scene.key, tutorial: true });
  }

  private openSettings() {
    audio.sfx('confirm');
    this.scene.pause();
    this.scene.launch('Settings', { from: this.scene.key });
  }
}
