import Phaser from 'phaser';
import { BATTLE_SPEEDS, BATTLE_STYLES, FLASH_OPTIONS, TALK_OPTIONS, TEXT_SPEEDS, TIP_OPTIONS, VOLUMES, saveSettings, settings } from '../data/settings';
import { audio } from '../audio';
import { KIT, checker, glass, outline, slant, text } from './uiKit';
import { BACK, keyBar, liveText } from './keyBar';
import { by } from '../controls';

const W = 480;
const H = 270;

const ROWS = [
  { label: 'Text Speed', key: 'textSpeed' as const, options: TEXT_SPEEDS },
  { label: 'Battle Speed', key: 'battleSpeed' as const, options: BATTLE_SPEEDS },
  { label: 'Battle Style', key: 'battleStyle' as const, options: BATTLE_STYLES },
  { label: 'Tails Tips', key: 'tips' as const, options: TIP_OPTIONS },
  { label: 'Rival Talk', key: 'talk' as const, options: TALK_OPTIONS },
  { label: 'Screen Flashes', key: 'flashes' as const, options: FLASH_OPTIONS },
  { label: 'Music', key: 'musicVolume' as const, options: VOLUMES },
  { label: 'Sound FX', key: 'sfxVolume' as const, options: VOLUMES },
  { label: 'Voices', key: 'voiceVolume' as const, options: VOLUMES },
];

const VOLUME_KEYS = ['musicVolume', 'sfxVolume', 'voiceVolume'];

const ROW_Y = 46, ROW_STEP = 21, ROW_X = 40, ROW_W = 390, ROW_H = 17;
/** waarde-vak in de regel: links-pijl, venster, rechts-pijl */
const VAL = { x: 236, w: 124 };

/**
 * Options (Sonic Advance-stijl): glanzend blauwe schuine regels onder elkaar, de gekozen regel wordt goud en
 * schuift iets naar rechts. Rechts in elke regel een donker venster met de waarde (volume als blokjes).
 * Wordt boven een andere scene gestart en pauzeert die zolang.
 */
export class SettingsScene extends Phaser.Scene {
  private from = '';
  private row = 0;
  private rows: Array<{ c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; lab: Phaser.GameObjects.Text; val: Phaser.GameObjects.Text; arrows: Phaser.GameObjects.Text[] }> = [];

  constructor() { super('Settings'); }

  init(data: { from: string }) {
    this.from = data.from;
    this.row = 0;
    this.rows = [];
  }

  /** regels plus Close onderaan */
  private get count() { return ROWS.length + 1; }

  create() {
    this.add.rectangle(0, 0, W, H, 0x05061a, 0.75).setOrigin(0).setInteractive();
    const tg = this.add.graphics();
    glass(tg, -10, 10, 186, 24);
    checker(tg, 0, 36, 176);
    text(this, 16, 14, 'OPTIONS', KIT.text, 16, '#0a0a30', 5);
    liveText(text(this, W - 88, ROW_Y + ROWS.length * ROW_STEP + 5, '', '#8a94e0').setOrigin(1, 0), () => by('< > CHANGE', '< > CHANGE', ''));

    [...ROWS.map(r => r.label), 'Close'].forEach((label, i) => {
      const y = ROW_Y + i * ROW_STEP;
      const c = this.add.container(ROW_X - i * 2, y);
      const g = this.add.graphics();
      const isClose = i === ROWS.length;
      const lab = text(this, isClose ? ROW_W / 2 - 56 : 20, 5, label, KIT.text, 8, '#0a0a30', 3).setOrigin(isClose ? 0.5 : 0, 0);
      const hit = this.add.zone(isClose ? ROW_W / 2 - 130 : 0, -2, isClose ? 150 : ROW_W, ROW_H + 4).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.row !== i) { this.row = i; audio.sfx('cursormove'); this.refresh(); } });
      c.add([g, lab]);
      let val = lab, arrows: Phaser.GameObjects.Text[] = [];
      if (isClose) { hit.on('pointerdown', () => this.close()); hit.setSize(150, ROW_H + 16); }
      else {
        // volume: tik of sleep over de blokjes; andere regels: volgende keuze
        const vol = VOLUME_KEYS.includes(ROWS[i].key);
        const slide = (p: Phaser.Input.Pointer) => {
          const n = Phaser.Math.Clamp(Math.ceil((p.worldX - c.x - VAL.x - 12) / 10), 0, 10);
          this.row = i;
          if (n !== settings[ROWS[i].key]) this.change(n - settings[ROWS[i].key]); else this.refresh();
        };
        const inBar = (p: Phaser.Input.Pointer) => vol && p.worldX - c.x > VAL.x - 2 && p.worldX - c.x < VAL.x + VAL.w;
        hit.on('pointerdown', (p: Phaser.Input.Pointer) => { if (inBar(p)) slide(p); else { this.row = i; this.change(1); } });
        hit.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown && this.row === i && inBar(p)) slide(p); });
        val = text(this, VAL.x + VAL.w / 2, 5, '', KIT.text).setOrigin(0.5, 0);
        // (de pijltjes zijn klein, dus het raakvlak steekt er ruim omheen)
        const wide = { hitArea: new Phaser.Geom.Rectangle(-14, -6, 34, ROW_STEP), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true };
        const left = text(this, VAL.x - 12, 5, '<', '#8a94e0').setInteractive({ ...wide });
        const right = text(this, VAL.x + VAL.w + 6, 5, '>', '#8a94e0').setInteractive({ ...wide, hitArea: new Phaser.Geom.Rectangle(-4, -6, 34, ROW_STEP) });
        left.on('pointerdown', () => { this.row = i; this.change(-1); });
        right.on('pointerdown', () => { this.row = i; this.change(1); });
        arrows = [left, right];
        c.add([hit, val, left, right]);
      }
      if (isClose) c.add(hit);
      this.rows.push({ c, g, lab, val, arrows });
      // binnenkomen: regels schuiven er kort na elkaar in
      const x = c.x;
      c.x = x - 30; c.setAlpha(0);
      this.tweens.add({ targets: c, x, alpha: 1, duration: 160, delay: i * 22, ease: 'Cubic.easeOut', onComplete: () => this.refresh() });
    });

    keyBar(this, W - 12, ROW_Y + ROWS.length * ROW_STEP + 1, [{ ...BACK, act: () => this.close() }], { align: 'right', down: 20 });

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const onClose = this.row === ROWS.length;
      if (['arrowup', 'w'].includes(k)) { this.row = Phaser.Math.Wrap(this.row - 1, 0, this.count); audio.sfx('cursormove'); }
      else if (['arrowdown', 's'].includes(k)) { this.row = Phaser.Math.Wrap(this.row + 1, 0, this.count); audio.sfx('cursormove'); }
      else if (['z', 'enter', ' '].includes(k) && onClose) { this.close(); return; }
      else if (['arrowleft', 'a'].includes(k)) { if (!onClose) this.change(-1); }
      else if (['arrowright', 'd', 'z', 'enter', ' '].includes(k)) { if (!onClose) this.change(1); }
      else if (['x', 'escape', 'm', 'backspace'].includes(k)) { this.close(); return; }
      this.refresh();
    });
    this.refresh();
  }

  private change(dir: number) {
    const r = ROWS[this.row];
    if (VOLUME_KEYS.includes(r.key)) {
      settings[r.key] = Phaser.Math.Clamp(settings[r.key] + dir, 0, r.options.length - 1);
    } else {
      settings[r.key] = Phaser.Math.Wrap(settings[r.key] + dir, 0, r.options.length);
    }
    saveSettings();
    audio.refreshVolume();
    if (r.key === 'sfxVolume') audio.sfx('ringcollect');
    else if (r.key === 'voiceVolume') audio.voice('sonicyeah');
    else audio.sfx('cursormove');
    this.refresh();
  }

  private refresh() {
    this.rows.forEach((r, i) => {
      const sel = i === this.row, isClose = i === ROWS.length;
      r.g.clear();
      if (isClose) glass(r.g, ROW_W / 2 - 130, 0, 140, ROW_H, sel, 8);
      else {
        glass(r.g, 0, 0, ROW_W, ROW_H, sel, 8);
        // donker venster voor de waarde
        slant(r.g, VAL.x, 2, VAL.w, ROW_H - 4, 4, KIT.empty);
        const key = ROWS[i].key, v = settings[key];
        if (VOLUME_KEYS.includes(key)) {
          // volume als blokjes: cyaan, en goud als hij op vol staat
          r.val.setText(v === 0 ? 'Off' : '');
          for (let k = 0; k < 10; k++) {
            const bx = VAL.x + 14 + k * 10;
            r.g.fillStyle(k < v ? (v === 10 ? KIT.gold : KIT.cyan) : 0x20286a).fillRect(bx, 5, 7, ROW_H - 10);
          }
          if (v === 0) r.g.fillStyle(KIT.empty).fillRect(VAL.x + 12, 4, VAL.w - 18, ROW_H - 8);
        } else r.val.setText(ROWS[i].options[v]);
        r.arrows.forEach(a => a.setColor(sel ? KIT.textNavy : '#8a94e0'));
      }
      outline(r.lab.setColor(sel ? KIT.textNavy : KIT.text), '#0a0a30', sel ? 0 : 3);
      const base = ROW_X - i * 2;
      (r.c.getData('xt') as Phaser.Tweens.Tween | undefined)?.stop();
      if (r.c.alpha === 1) r.c.setData('xt', this.tweens.add({ targets: r.c, x: base + (sel ? 8 : 0), duration: 90, ease: 'Cubic.easeOut' }));
    });
  }

  private close() {
    audio.sfx('back');
    this.input.keyboard!.removeAllListeners();
    this.scene.resume(this.from);
    this.scene.get(this.from).events.emit('settings-changed');
    this.scene.stop();
  }
}
