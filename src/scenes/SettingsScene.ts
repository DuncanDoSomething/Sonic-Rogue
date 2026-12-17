import Phaser from 'phaser';
import { BATTLE_SPEEDS, BATTLE_STYLES, FLASH_OPTIONS, TALK_OPTIONS, TEXT_SPEEDS, TIP_OPTIONS, VOLUMES, saveSettings, settings, type Settings } from '../data/settings';
import { audio } from '../audio';
import { KIT, centerIn, glass, outline, slant, text, glassTitle } from './uiKit';
import { BACK, keyBar, liveText } from './keyBar';
import { by } from '../controls';

const W = 480;
const H = 270;

type SettingKey = Exclude<keyof Settings, 'scale'>;
/** een regel: een instelling, of het volledige scherm (dat bewaart de browser zelf niet, dus dat staat niet in settings) */
interface Row { label: string; key: SettingKey | 'fullscreen'; options: readonly string[] }
/** Drie tabs, zodat er ruimte is voor nieuwe instellingen. */
const TABS: Array<{ name: string; rows: Row[] }> = [
  { name: 'GAME', rows: [
    { label: 'Text Speed', key: 'textSpeed', options: TEXT_SPEEDS },
    { label: 'Battle Speed', key: 'battleSpeed', options: BATTLE_SPEEDS },
    { label: 'Battle Style', key: 'battleStyle', options: BATTLE_STYLES },
    { label: 'Tails Tips', key: 'tips', options: TIP_OPTIONS },
    { label: 'Rival Talk', key: 'talk', options: TALK_OPTIONS },
  ] },
  { name: 'SOUND', rows: [
    { label: 'Music', key: 'musicVolume', options: VOLUMES },
    { label: 'Sound FX', key: 'sfxVolume', options: VOLUMES },
    { label: 'Voices', key: 'voiceVolume', options: VOLUMES },
  ] },
  { name: 'SCREEN', rows: [
    { label: 'Full Screen', key: 'fullscreen', options: ['Off', 'On'] },
    { label: 'Screen Flashes', key: 'flashes', options: FLASH_OPTIONS },
  ] },
];

const VOLUME_KEYS: Array<Row['key']> = ['musicVolume', 'sfxVolume', 'voiceVolume'];

const ROW_Y = 50, ROW_STEP = 22, ROW_X = 40, ROW_W = 390, ROW_H = 17;
/** waarde-vak in de regel: links-pijl, venster, rechts-pijl */
const VAL = { x: 236, w: 124 };
/** de tabs rechts van de titel */
const TAB = { x: 178, y: 13, w: 82, h: 18, step: 96 };

/**
 * Options (Sonic Advance-stijl): bovenaan tabs (GAME, SOUND, SCREEN), daaronder glanzend blauwe schuine regels; de gekozen
 * regel wordt goud en schuift iets naar rechts. Rechts in elke regel een donker venster met de waarde (volume als blokjes).
 * Toetsen: omhoog vanaf de eerste regel = de tabs, daar wisselen links/rechts van tab. Wordt boven een andere scene gestart
 * en pauzeert die zolang.
 */
export class SettingsScene extends Phaser.Scene {
  private from = '';
  private tab = 0;
  /** -1 = de tabs, daarna de regels van de tab, en als laatste Close */
  private row = -1;
  private rows: Array<{ c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; lab: Phaser.GameObjects.Text; val: Phaser.GameObjects.Text; arrows: Phaser.GameObjects.Text[] }> = [];
  private body!: Phaser.GameObjects.Container;
  private tabs: Array<{ g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text }> = [];

  constructor() { super('Settings'); }

  init(data: { from: string }) {
    this.from = data.from;
    this.row = -1;
    this.rows = [];
    this.tabs = [];
  }

  private get list() { return TABS[this.tab].rows; }
  /** regels plus Close onderaan */
  private get count() { return this.list.length + 1; }

  create() {
    this.add.rectangle(0, 0, W, H, 0x05061a, 0.75).setOrigin(0).setInteractive();
    glassTitle(this, 'OPTIONS', 10);
    TABS.forEach((tb, i) => {
      const x = TAB.x + i * TAB.step, g = this.add.graphics(), t = text(this, 0, 0, tb.name, KIT.text, 8, '#0a0a30', 3);
      const hit = this.add.zone(x - 4, TAB.y - 6, TAB.w + 14, TAB.h + 12).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { this.row = -1; this.setTab(i); });
      this.tabs.push({ g, t });
    });
    this.body = this.add.container(0, 0);
    liveText(text(this, W - 88, H - 24, '', '#8a94e0').setOrigin(1, 0), () => by('< > CHANGE', '< > CHANGE', ''));
    keyBar(this, W - 12, H - 28, [{ ...BACK, act: () => this.close() }], { align: 'right', down: 20 });
    this.buildRows(true);

    // volledig scherm kan ook buiten het menu veranderen (Esc in de browser)
    const onFull = () => this.refresh();
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, onFull).on(Phaser.Scale.Events.LEAVE_FULLSCREEN, onFull);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, onFull).off(Phaser.Scale.Events.LEAVE_FULLSCREEN, onFull));

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const onTabs = this.row === -1, onClose = this.row === this.list.length;
      if (['arrowup', 'w'].includes(k)) { this.row = this.row <= -1 ? this.list.length : this.row - 1; audio.sfx('cursormove'); }
      else if (['arrowdown', 's'].includes(k)) { this.row = this.row >= this.list.length ? -1 : this.row + 1; audio.sfx('cursormove'); }
      else if (['z', 'enter', ' '].includes(k) && onClose) { this.close(); return; }
      else if (['z', 'enter', ' '].includes(k) && onTabs) { this.row = 0; audio.sfx('cursormove'); }
      else if (['arrowleft', 'a'].includes(k)) { if (onTabs) { this.setTab(this.tab - 1); return; } if (!onClose) this.change(-1); }
      else if (['arrowright', 'd'].includes(k)) { if (onTabs) { this.setTab(this.tab + 1); return; } if (!onClose) this.change(1); }
      else if (['z', 'enter', ' '].includes(k)) this.change(1);
      else if (['x', 'escape', 'm', 'backspace'].includes(k)) { this.close(); return; }
      this.refresh();
    });
  }

  /** Een andere tab: zijn regels komen er kort na elkaar in. */
  private setTab(i: number) {
    const n = Phaser.Math.Wrap(i, 0, TABS.length);
    if (n === this.tab) { this.refresh(); return; }
    this.tab = n;
    audio.sfx('cursormove');
    this.buildRows(false);
  }

  private buildRows(first: boolean) {
    this.body.removeAll(true);
    this.rows = [];
    [...this.list.map(r => r.label), 'Close'].forEach((label, i) => {
      const y = ROW_Y + i * ROW_STEP;
      const c = this.add.container(ROW_X - i * 2, y);
      const g = this.add.graphics();
      const isClose = i === this.list.length;
      const lab = text(this, isClose ? ROW_W / 2 - 56 : 20, 5, label, KIT.text, 8, '#0a0a30', 3).setOrigin(isClose ? 0.5 : 0, 0);
      const hit = this.add.zone(isClose ? ROW_W / 2 - 130 : 0, -2, isClose ? 150 : ROW_W, ROW_H + 4).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (this.row !== i) { this.row = i; audio.sfx('cursormove'); this.refresh(); } });
      c.add([g, lab]);
      let val = lab, arrows: Phaser.GameObjects.Text[] = [];
      if (isClose) { hit.on('pointerdown', () => this.close()); hit.setSize(150, ROW_H + 16); }
      else {
        const row = this.list[i];
        // volume: tik of sleep over de blokjes; andere regels: volgende keuze
        const vol = VOLUME_KEYS.includes(row.key);
        const slide = (p: Phaser.Input.Pointer) => {
          const n = Phaser.Math.Clamp(Math.ceil((p.worldX - c.x - VAL.x - 12) / 10), 0, 10);
          this.row = i;
          const now = this.value(row);
          if (n !== now) this.change(n - now); else this.refresh();
        };
        const inBar = (p: Phaser.Input.Pointer) => vol && p.worldX - c.x > VAL.x - 2 && p.worldX - c.x < VAL.x + VAL.w;
        // (volledig scherm mag de browser alleen aanzetten bij het loslaten van een tik of klik)
        const full = row.key === 'fullscreen';
        hit.on(full ? 'pointerup' : 'pointerdown', (p: Phaser.Input.Pointer) => { if (inBar(p)) slide(p); else { this.row = i; this.change(1); } });
        hit.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown && this.row === i && inBar(p)) slide(p); });
        val = text(this, VAL.x + VAL.w / 2 + 2.5, 5, '', KIT.text).setOrigin(0.5, 0);
        // (de pijltjes zijn klein, dus het raakvlak steekt er ruim omheen)
        const wide = { hitArea: new Phaser.Geom.Rectangle(-14, -6, 34, ROW_STEP), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true };
        const left = text(this, VAL.x - 12, 5, '<', '#8a94e0').setInteractive({ ...wide });
        const right = text(this, VAL.x + VAL.w + 9, 5, '>', '#8a94e0').setInteractive({ ...wide, hitArea: new Phaser.Geom.Rectangle(-4, -6, 34, ROW_STEP) });
        left.on(full ? 'pointerup' : 'pointerdown', () => { this.row = i; this.change(-1); });
        right.on(full ? 'pointerup' : 'pointerdown', () => { this.row = i; this.change(1); });
        arrows = [left, right];
        c.add([hit, val, left, right]);
      }
      if (isClose) c.add(hit);
      this.body.add(c);
      this.rows.push({ c, g, lab, val, arrows });
      // binnenkomen: regels schuiven er kort na elkaar in
      const x = c.x;
      c.x = x - 30; c.setAlpha(0);
      this.tweens.add({ targets: c, x, alpha: 1, duration: first ? 160 : 120, delay: i * (first ? 22 : 16), ease: 'Cubic.easeOut', onComplete: () => this.refresh() });
    });
    this.row = Math.min(this.row, this.list.length);
    this.refresh();
  }

  /** De stand van een regel (volledig scherm: wat de browser nu doet). */
  private value(r: Row) {
    return r.key === 'fullscreen' ? (this.scale.isFullscreen ? 1 : 0) : settings[r.key];
  }

  private change(dir: number) {
    const r = this.list[this.row];
    if (!r) return;
    if (r.key === 'fullscreen') {
      // (een telefoon die het niet kan, bijvoorbeeld een iPhone: niks doen)
      if (!this.scale.fullscreen.available) { audio.sfx('errorclick'); return; }
      this.scale.toggleFullscreen();
      audio.sfx('cursormove');
      this.refresh();
      return;
    }
    if (VOLUME_KEYS.includes(r.key)) settings[r.key] = Phaser.Math.Clamp(settings[r.key] + dir, 0, r.options.length - 1);
    else settings[r.key] = Phaser.Math.Wrap(settings[r.key] + dir, 0, r.options.length);
    saveSettings();
    audio.refreshVolume();
    if (r.key === 'sfxVolume') audio.sfx('ringcollect');
    else if (r.key === 'voiceVolume') audio.voice('sonicyeah');
    else audio.sfx('cursormove');
    this.refresh();
  }

  private refresh() {
    // de tabs: de gekozen tab goud; staan de toetsen op de tabs, dan krijgt hij een witte rand
    this.tabs.forEach(({ g, t }, i) => {
      const x = TAB.x + i * TAB.step, sel = i === this.tab;
      g.clear();
      if (sel && this.row === -1) slant(g, x - 4, TAB.y - 4, TAB.w + 8, TAB.h + 8, 8, KIT.paper);
      glass(g, x, TAB.y, TAB.w, TAB.h, sel, 8);
      centerIn(outline(t.setColor(sel ? KIT.textNavy : KIT.text), '#0a0a30', sel ? 0 : 3), x, TAB.y, TAB.w, TAB.h, 8);
    });
    this.rows.forEach((r, i) => {
      const sel = i === this.row, isClose = i === this.list.length;
      r.g.clear();
      if (isClose) glass(r.g, ROW_W / 2 - 130, 0, 140, ROW_H, sel, 8);
      else {
        glass(r.g, 0, 0, ROW_W, ROW_H, sel, 8);
        // donker venster voor de waarde
        slant(r.g, VAL.x, 2, VAL.w, ROW_H - 4, 4, KIT.empty);
        const row = this.list[i], v = this.value(row);
        if (VOLUME_KEYS.includes(row.key)) {
          // volume als blokjes: cyaan, en goud als hij op vol staat
          r.val.setText(v === 0 ? 'Off' : '');
          for (let k = 0; k < 10; k++) {
            const bx = VAL.x + 15 + k * 10;
            r.g.fillStyle(k < v ? (v === 10 ? KIT.gold : KIT.cyan) : 0x20286a).fillRect(bx, 5, 7, ROW_H - 10);
          }
          if (v === 0) r.g.fillStyle(KIT.empty).fillRect(VAL.x + 12, 4, VAL.w - 18, ROW_H - 8);
        } else r.val.setText(row.key === 'fullscreen' && !this.scale.fullscreen.available ? 'Not here' : row.options[v]);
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
