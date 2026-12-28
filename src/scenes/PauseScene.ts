import Phaser from 'phaser';
import { audio } from '../audio';
import { EMERALDS } from '../data/zones';
import { BACK, keyBar } from './keyBar';
import { KIT, medallion, slab, slant, text, centerIn } from './uiKit';

const W = 480;
const H = 270;

type Action = 'resume' | 'settings' | 'help' | 'quit';
const ROWS: Array<{ label: string; act: Action }> = [
  { label: 'RESUME', act: 'resume' },
  { label: 'SETTINGS', act: 'settings' },
  { label: 'HOW TO PLAY', act: 'help' },
  { label: 'SAVE & QUIT', act: 'quit' },
];

/** Wat het gevecht meegeeft om links te laten zien. */
export interface PauseInfo {
  zone: string;
  /** (niet in de Sonic Factory) */
  wave?: number;
  rings: number;
  emeralds: number;
  team: Array<{ id: string; level: number; fainted: boolean }>;
}

/**
 * Pauzemenu (drie streepjes of M in een gevecht), in Sonic Heroes-stijl: het scherm schuin gesplitst, links rood
 * met PAUSE en je run (zone, team, rings, emeralds), rechts blauw met de opties als schuine vlakken.
 * Settings en Help openen hier bovenop; Save & Quit gaat terug naar het title screen. Ook in de Sonic Factory (M).
 */
export class PauseScene extends Phaser.Scene {
  private from = '';
  private row = 0;
  /** andere tekst voor Save & Quit (de tutorial slaat niks op) */
  private quitLabel?: string;
  private info?: PauseInfo;
  /** Save & Quit: deze scène ook stoppen (vanuit de Sonic Factory: het gevecht dat eronder gepauzeerd staat) */
  private alsoStop?: string;
  private slabs: Array<{ c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; x: number }> = [];
  private ring!: Phaser.GameObjects.Sprite;
  private left!: Phaser.GameObjects.Container;
  private right!: Phaser.GameObjects.Container;
  private closing = false;

  constructor() { super('Pause'); }

  init(data: { from: string; quitLabel?: string; info?: PauseInfo; alsoStop?: string }) {
    this.from = data.from;
    this.alsoStop = data.alsoStop;
    this.quitLabel = data.quitLabel;
    this.info = data.info;
    this.row = 0;
    this.slabs = [];
    this.closing = false;
  }

  create() {
    this.add.rectangle(0, 0, W, H, 0x000000, 0.35).setOrigin(0).setInteractive();
    this.left = this.add.container(0, 0);
    this.right = this.add.container(0, 0);

    // ---- links: rood vlak met PAUSE en je run
    const lg = this.add.graphics();
    slant(lg, -70, 0, 290, H, 60, KIT.red, KIT.redDark, 0.96);
    lg.fillStyle(0xffffff, 0.07);
    for (let i = -320; i < 260; i += 10) lg.fillTriangle(i + 60, 0, i + 65, 0, i, H);
    this.left.add(lg);
    this.left.add(text(this, 20, 22, 'PAUSE', KIT.text, 24, '#000000', 6));
    const info = this.info;
    if (info) {
      this.left.add(text(this, 22, 58, info.wave ? `${info.zone.toUpperCase()} - WAVE ${info.wave}` : info.zone.toUpperCase(), KIT.textGold, 8, '#000000', 3));
      info.team.forEach((m, i) => {
        const cx = 40 + i * 46, cy = 108;
        const mg = this.add.graphics();
        medallion(mg, cx, cy, 17, false, m.fainted ? 0x8088a0 : KIT.paper);
        const head = this.add.image(cx, cy, 'ui', `head_${m.id}`).setScale(2);
        if (m.fainted) head.setTint(0x30344a);
        const lv = text(this, cx, cy + 22, m.fainted ? 'KO' : `Lv${m.level}`, m.fainted ? '#ff8a8a' : KIT.text, 8, '#000000', 3).setOrigin(0.5, 0);
        this.left.add([mg, head, lv]);
      });
      this.left.add(this.add.sprite(32, 168, 'ui', 'ring_0').setScale(1.5).play('ring_spin'));
      this.left.add(text(this, 48, 163, info.rings.toLocaleString('en-US'), KIT.text, 8, '#000000', 3));
      EMERALDS.forEach((c, i) => {
        const e = this.add.sprite(26 + i * 20, 200, 'emeralds', `emerald_${c}_0`);
        if (i < info.emeralds) e.play(`emerald_${c}`); else e.setTint(0x30344a).setAlpha(0.8);
        this.left.add(e);
      });
    }

    // ---- rechts: blauw vlak met de opties
    const rg = this.add.graphics();
    slant(rg, 196, 0, 340, H, 60, KIT.blue, KIT.blueDark, 0.96);
    rg.fillStyle(0xffffff, 0.06);
    for (let i = 200; i < 560; i += 10) rg.fillTriangle(i + 60, 0, i + 65, 0, i, H);
    // zwarte scheidslijn
    rg.fillStyle(KIT.ink).fillTriangle(250, 0, 258, 0, 198, H).fillTriangle(258, 0, 206, H, 198, H);
    this.right.add(rg);
    ROWS.forEach((r, i) => {
      const x = 254 - i * 10, y = 44 + i * 40;
      const label = r.act === 'quit' && this.quitLabel ? this.quitLabel.toUpperCase() : r.label;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      const t = text(this, 36, 6, label, KIT.textInk, 16);
      if (t.width > 180) t.setFontSize(8);
      centerIn(t, 0, 0, 214, 26, 12);
      const hit = this.add.zone(0, -6, 226, 38).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.row !== i) { this.row = i; audio.sfx('cursormove'); this.refresh(); } });
      hit.on('pointerdown', () => { this.row = i; this.pick(); });
      c.add([g, t, hit]);
      this.right.add(c);
      this.slabs.push({ c, g, t, x });
    });
    this.right.add(keyBar(this, W - 10, H - 24, [{ k: 'z', label: 'PICK', not: ['touch'] }, { ...BACK, act: () => this.close() }], { align: 'right', up: 10, down: 10 }));
    // cursor: de draaiende ring, net als in het gevecht
    this.ring = this.add.sprite(0, 0, 'ui', 'ring_0').play('ring_spin');
    this.right.add(this.ring);

    // openen: links schuift er van links in, rechts van rechts, de opties kort na elkaar
    this.left.x = -260; this.right.x = 300;
    this.tweens.add({ targets: this.left, x: 0, duration: 220, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: this.right, x: 0, duration: 220, ease: 'Cubic.easeOut' });
    this.slabs.forEach((s, i) => { s.c.setAlpha(0); this.tweens.add({ targets: s.c, alpha: 1, duration: 140, delay: 80 + i * 40 }); });
    audio.sfx('whoosh', { volume: 0.4 });

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'w'].includes(k)) { this.row = Phaser.Math.Wrap(this.row - 1, 0, ROWS.length); audio.sfx('cursormove'); this.refresh(); }
      else if (['arrowdown', 's'].includes(k)) { this.row = Phaser.Math.Wrap(this.row + 1, 0, ROWS.length); audio.sfx('cursormove'); this.refresh(); }
      else if (['z', 'enter', ' '].includes(k)) this.pick();
      else if (['x', 'escape', 'm', 'backspace'].includes(k)) this.close();
    });
    // terug uit Settings/Help: toetsen resetten en instellingen doorgeven aan het gevecht
    const back = () => { this.scene.setVisible(true); this.input.keyboard!.resetKeys(); };
    const changed = () => { this.scene.get(this.from).events.emit('settings-changed'); };
    this.events.on('resume', back);
    this.events.on('settings-changed', changed);
    this.events.once('shutdown', () => { this.events.off('resume', back); this.events.off('settings-changed', changed); });
    this.refresh(true);
  }

  /** De gekozen optie wordt goud en schuift een stukje naar links; de ring staat ervoor. */
  private refresh(instant = false) {
    this.slabs.forEach((s, i) => {
      const sel = i === this.row;
      s.g.clear();
      slab(s.g, 0, 0, 214, 26, sel);
      const tx = s.x - (sel ? 12 : 0);
      // eigen tween voor x (de fade-in bij het openen moet blijven lopen)
      (s.c.getData('xTween') as Phaser.Tweens.Tween | undefined)?.stop();
      if (instant) s.c.x = tx; else s.c.setData('xTween', this.tweens.add({ targets: s.c, x: tx, duration: 90, ease: 'Cubic.easeOut' }));
    });
    const s = this.slabs[this.row];
    const ry = s.c.y + 13, rx = s.x - 12 + 16;
    if (instant) this.ring.setPosition(rx, ry);
    else this.tweens.add({ targets: this.ring, x: rx, y: ry, duration: 90, ease: 'Cubic.easeOut' });
  }

  private pick() {
    if (this.closing) return;
    const act = ROWS[this.row].act;
    if (act === 'resume') { this.close(); return; }
    audio.sfx('confirm');
    if (act === 'settings' || act === 'help') {
      // pauzemenu verbergen zolang Settings/Help open is (anders tekent het er doorheen)
      this.scene.pause();
      this.scene.setVisible(false);
      this.scene.launch(act === 'settings' ? 'Settings' : 'Help', { from: this.scene.key });
      // (vanuit de Sonic Factory: die tekent boven de andere scènes, dus Settings en Help weer bovenop)
      this.scene.bringToTop(act === 'settings' ? 'Settings' : 'Help');
      return;
    }
    // Save & Quit: in een gevecht staat de run al opgeslagen (auto-save); de Sonic Factory slaat nu op ('savequit')
    this.closing = true;
    this.scene.get(this.from).events.emit('savequit');
    this.input.keyboard!.removeAllListeners();
    audio.stopMusic(400);
    const black = this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setAlpha(0).setDepth(100);
    this.tweens.add({
      targets: black, alpha: 1, duration: 300,
      onComplete: () => {
        this.scene.stop(this.from);
        if (this.alsoStop) this.scene.stop(this.alsoStop);
        this.scene.start('Title', { toMenu: true });
      },
    });
  }

  /** Dicht: beide helften schuiven weer weg, dan gaat het gevecht verder. */
  private close() {
    if (this.closing) return;
    this.closing = true;
    audio.sfx('back');
    this.input.keyboard!.removeAllListeners();
    this.tweens.add({ targets: this.left, x: -260, duration: 140, ease: 'Cubic.easeIn' });
    this.tweens.add({
      targets: this.right, x: 300, duration: 140, ease: 'Cubic.easeIn',
      onComplete: () => { this.scene.resume(this.from); this.scene.stop(); },
    });
  }
}
