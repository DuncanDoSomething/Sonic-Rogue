import Phaser from 'phaser';
import { BOSS_HEROES, FIGHTERS, Fighter, MAX_PARTY } from '../data/fighters';
import { buildCharacterInfo, type InfoView } from './characterInfo';
import { addMenuButton } from './ui';
import { audio } from '../audio';
import { isUnlocked } from '../data/unlocks';
import { HERO_COLORS, KIT, boldBar, bottomBar, medallion, slab, slant, text, titleBanner } from './uiKit';

const W = 480;
const H = 270;

/** Volgorde in het select-scherm. Alleen Sonic is open; de rest unlock je door ze als rival te verslaan. */
const ROSTER = ['sonic', 'tails', 'knuckles', 'cream', 'amy', 'shadow'];
/** platte hoofdjes (tab_icons.png); characters zonder eigen hoofdje krijgen het gewone uit de ui-atlas */
const TAB_ICONS = ['sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow'];
/** het portret links */
const ART = { x: 112, y: 156 };
/** de rijen rechts: ze worden lager als er meer characters bij komen (Silver...), zodat alles blijft passen */
const ROWS_TOP = 50, ROWS_SPACE = 164;
const ROW_STEP = Math.min(27, Math.floor(ROWS_SPACE / ROSTER.length));
const ROW_H = Math.max(14, ROW_STEP - 7);
const ROW_X = 262, ROW_W = 210;
/** team-medaillons rechtsboven */
const SLOT = { x: 360, y: 26, step: 38, r: 14 };
/** kleur voor characters die (nog) geen eigen kleur hebben */
const DEFAULT_COLOR: [number, number] = [KIT.blue, KIT.blueDark];
const LOCKED_COLOR: [number, number] = [0x3a3a4a, 0x16161e];

/**
 * Character select in Sonic Heroes-stijl: links een schuin vlak in de kleur van het character met zijn portret en
 * zijn naam groot, rechts de characters als dikke vlakken in hun eigen kleur, bovenin je team als medaillons.
 */
export class CharSelectScene extends Phaser.Scene {
  private cursor = 0;
  private leaving = false;
  private ring!: Phaser.GameObjects.Image;
  private art!: Phaser.GameObjects.Image;
  private panel!: Phaser.GameObjects.Graphics;
  private nameText!: Phaser.GameObjects.Text;
  private typeText!: Phaser.GameObjects.Text;
  private statsG!: Phaser.GameObjects.Graphics;
  private rows: Array<{ c: Phaser.GameObjects.Container; g: Phaser.GameObjects.Graphics; badge: Phaser.GameObjects.Container; x: number }> = [];
  /** gekozen team, in volgorde (de eerste begint) */
  private picked: string[] = [];
  /** team-medaillons: een per plek, met het hoofdje van wie erin zit */
  private slots: Array<{ x: number; y: number; g: Phaser.GameObjects.Graphics; num: Phaser.GameObjects.Text; head: Phaser.GameObjects.Image }> = [];
  /** gouden ring om het volgende lege medaillon */
  private slotGlow!: Phaser.GameObjects.Graphics;
  /** C: overzicht van alles wat het character kan (passive, moves, ultimate) */
  private detail?: InfoView;

  constructor() { super('CharSelect'); }

  private unlocked(id: string) { return !!FIGHTERS[id] && isUnlocked(id); }
  private colorOf(id: string): [number, number] { return this.unlocked(id) ? HERO_COLORS[id] ?? DEFAULT_COLOR : LOCKED_COLOR; }
  /** plat hoofdje als dat er is, anders het hoofdje uit de ui-atlas */
  private headImage(x: number, y: number, id: string) {
    const i = TAB_ICONS.indexOf(id);
    return i >= 0 ? this.add.image(x, y, 'tabicons', i) : this.add.image(x, y, 'ui', `head_${id}`);
  }
  private setHead(img: Phaser.GameObjects.Image, id: string) {
    const i = TAB_ICONS.indexOf(id);
    if (i >= 0) img.setTexture('tabicons', i); else img.setTexture('ui', `head_${id}`);
  }

  create() {
    this.cursor = 0;
    this.leaving = false;
    this.rows = [];
    this.picked = [];
    this.slots = [];
    this.detail = undefined;
    this.cameras.main.fadeIn(300, 255, 255, 255);
    // twee character select-tracks, elke keer willekeurig één (loopt door als hij al speelt)
    audio.playMusic(Math.random() < 0.5 ? 'charselect' : 'charselect2');

    // blauwe S-tegels (Advance 2) die schuin wegscrollen, wat gedimd
    const tile = this.add.tileSprite(0, 0, W, H, 'cs_tile').setOrigin(0).setAlpha(0.5);
    this.tweens.add({ targets: tile, tilePositionX: 256, tilePositionY: 256, duration: 12000, repeat: -1 });
    this.add.rectangle(0, 0, W, H, 0x05061a, 0.4).setOrigin(0);

    // links: schuin kleurvlak (kleurt mee met het character), witte naamring en het portret
    this.panel = this.add.graphics();
    this.ring = this.add.image(ART.x, ART.y - 38, 'cs_ring_sonic').setScale(2.2).setAlpha(0.35).setTintFill(0xffffff);
    this.tweens.add({ targets: this.ring, angle: 360, duration: 9000, repeat: -1 });
    this.art = this.add.image(ART.x, ART.y, 'cs_art_sonic').setScale(2.1).setOrigin(0.5, 0.75);
    this.tweens.add({ targets: this.art, y: ART.y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.nameText = text(this, 20, 190, '', KIT.text, 24, '#000000', 6);
    this.typeText = text(this, 22, 218, '', KIT.textGold, 8, '#000000', 3);

    titleBanner(this, 'TEAM SELECT', KIT.ink, 0x202028, -16, 8).t.setFontSize(16).setY(16);
    this.buildTeamTray();

    // rechts: een dik schuin vlak per character, in zijn eigen kleur
    ROSTER.forEach((id, i) => {
      const open = this.unlocked(id);
      const x = ROW_X - i * 4, y = ROWS_TOP + i * ROW_STEP;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      const head = this.headImage(26, ROW_H / 2, id);
      if (!open) head.setTintFill(0x101018);
      const name = text(this, 44, ROW_H / 2 - 4, open ? FIGHTERS[id].name.toUpperCase() : '???', KIT.text, 8, '#000000', 3);
      // nummer 1/2/3 als hij in je team zit
      const badge = this.add.container(192, ROW_H / 2).setVisible(false);
      const bg = this.add.graphics();
      medallion(bg, 0, 0, 7, true);
      badge.add([bg, text(this, 0, -4, '', KIT.textInk).setOrigin(0.5, 0)]);
      const hit = this.add.zone(0, -3, ROW_W + 10, ROW_H + 6).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (!this.leaving && this.cursor !== i) { this.cursor = i; this.moved(); } });
      hit.on('pointerdown', () => { if (!this.leaving) { this.cursor = i; this.confirm(); } });
      c.add([g, head, name, badge, hit]);
      this.rows.push({ c, g, badge, x });
    });

    // stats onderin rechts, in een wit vlak
    const sg = this.add.graphics();
    slab(sg, 236, 218, 228, 26, false, 10);
    ['HP', 'ATK', 'DEF', 'SPD'].forEach((k, i) => text(this, 252 + (i % 2) * 108, 221 + Math.floor(i / 2) * 11, k, KIT.textInk));
    this.statsG = this.add.graphics();

    bottomBar(this, '> Z ADD TO TEAM   X UNDO   I INFO', '', 250);
    addMenuButton(this, W - 12, H - 10, () => this.openSettings());

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (this.leaving) return;
      const k = e.key.toLowerCase();
      // kit open: omhoog/omlaag door de regels, links/rechts naar een ander character
      if (this.detail && ['arrowup', 'w', 'arrowdown', 's'].includes(k)) { audio.sfx('cursormove'); this.detail.moveRow(['arrowup', 'w'].includes(k) ? -1 : 1); }
      else if (this.detail && ['arrowleft', 'a', 'arrowright', 'd'].includes(k)) { this.cursor = Phaser.Math.Wrap(this.cursor + (['arrowleft', 'a'].includes(k) ? -1 : 1), 0, ROSTER.length); this.moved(); }
      else if (['arrowup', 'w'].includes(k)) { this.cursor = Phaser.Math.Wrap(this.cursor - 1, 0, ROSTER.length); this.moved(); }
      else if (['arrowdown', 's'].includes(k)) { this.cursor = Phaser.Math.Wrap(this.cursor + 1, 0, ROSTER.length); this.moved(); }
      else if (k === 'c' || k === 'i') this.toggleDetail();
      else if (['x', 'escape', 'backspace'].includes(k) && this.detail) this.toggleDetail(false);
      else if (['z', 'enter', ' '].includes(k)) { this.toggleDetail(false); this.confirm(); }
      else if (['x', 'escape', 'backspace'].includes(k)) this.back();
      else if (k === 'm') this.openSettings();
    });
    // binnenkomen: rijen schuiven er kort na elkaar in
    this.rows.forEach((r, i) => { r.c.x = W + 20; this.tweens.add({ targets: r.c, x: r.x, duration: 220, delay: 60 + i * 35, ease: 'Cubic.easeOut', onComplete: () => this.refreshRows() }); });
    this.refresh();
    this.refreshTeam();
  }

  /** Het kleurvlak links, in de kleur van het character onder de cursor. */
  private drawPanel(id: string) {
    const [c1, c2] = this.colorOf(id);
    const g = this.panel.clear();
    slant(g, -60, 0, 300, H, 70, KIT.ink);
    slant(g, -60, 0, 294, H, 70, c1, c2);
    g.fillStyle(0xffffff, 0.08);
    for (let i = -320; i < 300; i += 10) g.fillTriangle(i + 70, 0, i + 75, 0, i, H);
  }

  /** Rijen: de gekozen schuift naar links en krijgt een witte rand. */
  private refreshRows() {
    this.rows.forEach((r, i) => {
      const id = ROSTER[i], sel = i === this.cursor;
      const [a, b] = this.colorOf(id);
      const g = r.g.clear();
      slant(g, -3, -3, ROW_W + 6, ROW_H + 6, 10, sel ? KIT.paper : KIT.ink);
      slant(g, 0, 0, ROW_W, ROW_H, 10, a, b);
      g.fillStyle(0xffffff, 0.08);
      for (let k = 0; k < ROW_W + 10; k += 10) g.fillTriangle(k + 10, 0, k + 15, 0, k, ROW_H);
      g.fillStyle(0xffffff, 0.3).fillRect(11, 1, ROW_W - 4, 1);
      if (this.tweens.isTweening(r.c) && r.c.x > r.x + 30) return; // nog aan het binnenkomen
      (r.c.getData('xt') as Phaser.Tweens.Tween | undefined)?.stop();
      r.c.setData('xt', this.tweens.add({ targets: r.c, x: r.x - (sel ? 16 : 0), duration: 120, ease: 'Cubic.easeOut' }));
    });
  }

  private refresh() {
    const id = ROSTER[this.cursor];
    const open = this.unlocked(id);
    this.drawPanel(id);
    this.refreshRows();
    this.ring.setTexture(open ? `cs_ring_${id}` : 'cs_ring_unknown').setTintFill(0xffffff);
    this.art.setTexture(`cs_art_${id}`);
    if (open) this.art.clearTint().setAlpha(1); else this.art.setTint(0x000000).setAlpha(0.85);
    // klein "pop"-effect bij wisselen
    this.art.setScale(1.9);
    this.tweens.add({ targets: this.art, scale: 2.1, duration: 140, ease: 'Back.easeOut' });
    const def = FIGHTERS[id];
    this.nameText.setText(open && def ? def.name.toUpperCase() : '???');
    // lange namen (later: Silver, Blaze...) iets kleiner, zodat ze in het kleurvlak blijven
    this.nameText.setFontSize(this.nameText.text.length > 8 ? 16 : 24);
    if (!open) {
      const how = BOSS_HEROES.includes(id) ? 'BEAT AS BOSS TO UNLOCK' : 'BEAT AS RIVAL TO UNLOCK';
      this.typeText.setText(how);
    } else this.typeText.setText(`${def.type.toUpperCase()} TYPE`);
    // stats: balken (locked = leeg)
    const g = this.statsG.clear();
    const f = open ? new Fighter(id, 5) : undefined;
    const vals: Array<[number, number]> = [[f?.maxHp ?? 0, 0x4ade5a], [f?.atk ?? 0, KIT.red], [f?.dfn ?? 0, 0x3a9aff], [f?.spd ?? 0, KIT.gold]];
    vals.forEach(([v, c], i) => boldBar(g, 282 + (i % 2) * 108, 222 + Math.floor(i / 2) * 11, 56, Math.min(1, v / 40), c));
  }

  /** Team-medaillons rechtsboven: een per plek (meestal 3), zodat je meteen ziet hoeveel je er kiest. */
  private buildTeamTray() {
    const n = this.teamSize;
    for (let i = 0; i < n; i++) {
      const x = SLOT.x + (MAX_PARTY - n) * SLOT.step / 2 + i * SLOT.step, y = SLOT.y;
      const g = this.add.graphics();
      const num = text(this, x, y - 4, `${i + 1}`, KIT.textInk).setOrigin(0.5, 0);
      const head = this.headImage(x, y, 'sonic').setVisible(false);
      this.slots.push({ x, y, g, num, head });
    }
    this.slotGlow = this.add.graphics();
    this.tweens.add({ targets: this.slotGlow, alpha: 0.25, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private refreshTeam() {
    this.rows.forEach((r, i) => {
      const n = this.picked.indexOf(ROSTER[i]);
      r.badge.setVisible(n >= 0);
      if (n >= 0) (r.badge.list[1] as Phaser.GameObjects.Text).setText(`${n + 1}`);
    });
    this.slots.forEach((sl, i) => {
      const id = this.picked[i], next = i === this.picked.length;
      sl.g.clear();
      medallion(sl.g, sl.x, sl.y, SLOT.r, next && !id, id ? KIT.paper : next ? undefined : 0x8088a0);
      sl.head.setVisible(!!id);
      if (id) this.setHead(sl.head, id);
      sl.num.setVisible(!id).setColor(next ? KIT.textInk : '#40465a');
    });
    this.slotGlow.clear();
    const next = this.slots[this.picked.length];
    if (next) this.slotGlow.lineStyle(2, KIT.gold).strokeCircle(next.x, next.y, SLOT.r + 5);
  }

  /** cursor verplaatst: tikje + de narrator roept de naam (alleen unlocked characters) */
  private moved() {
    audio.sfx('cursormove');
    const id = ROSTER[this.cursor];
    if (this.unlocked(id)) audio.voice(`call_${id}` as Parameters<typeof audio.voice>[0], 0.8);
    this.refresh();
    if (this.detail) this.buildDetail();
  }

  /** Hoeveel je er moet kiezen: 3, of minder als je nog niet zoveel characters hebt. */
  private get teamSize() { return Math.min(MAX_PARTY, ROSTER.filter(id => this.unlocked(id)).length); }

  /** Het hoofdje vliegt van de rij naar zijn medaillon. */
  private flyToSlot(id: string, slot: number) {
    const sl = this.slots[slot];
    const row = this.rows[ROSTER.indexOf(id)];
    if (!sl || !row) return;
    sl.head.setVisible(false);
    const fly = this.headImage(row.c.x + 26, row.c.y + ROW_H / 2, id).setDepth(5).setScale(1.5);
    this.tweens.add({
      targets: fly, x: sl.x, y: sl.y, scale: 1, duration: 260, ease: 'Cubic.easeInOut',
      onComplete: () => {
        fly.destroy();
        if (this.picked[slot] !== id) return;
        sl.head.setVisible(true).setScale(1.5);
        this.tweens.add({ targets: sl.head, scale: 1, duration: 160, ease: 'Back.easeOut' });
      },
    });
  }

  /** Z: character in je team zetten (of eruit halen). Is het team vol, dan begint de run. */
  private confirm() {
    const id = ROSTER[this.cursor];
    if (!this.unlocked(id)) {
      this.cameras.main.shake(120, 0.004);
      audio.sfx('errorclick');
      return;
    }
    const at = this.picked.indexOf(id);
    if (at >= 0) { this.picked.splice(at, 1); audio.sfx('back'); this.refreshTeam(); return; }
    this.picked.push(id);
    this.refreshTeam();
    this.flyToSlot(id, this.picked.length - 1);
    if (this.picked.length < this.teamSize) {
      audio.sfx('confirm');
      const lines: Record<string, string> = { sonic: 'sonicalright', tails: 'tailsalright', knuckles: 'knucklesalright', cream: 'creamalright', amy: 'amywohoo', shadow: 'shadowhuh' };
      if (lines[id]) audio.voice(lines[id] as Parameters<typeof audio.voice>[0]);
      this.tweens.add({ targets: this.art, y: ART.y - 12, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
      return;
    }
    this.leaving = true;
    audio.sfx('confirm2');
    // "Alright!" (Amy: "Woohoo!") zoals in Advance 2
    const lines: Record<string, string> = { sonic: 'sonicalright', tails: 'tailsalright', knuckles: 'knucklesalright', cream: 'creamalright', amy: 'amywohoo', shadow: 'shadowhah' };
    if (lines[id]) this.time.delayedCall(120, () => audio.voice(lines[id] as Parameters<typeof audio.voice>[0]));
    // ring wordt "OK" en draait snel, portret springt
    this.ring.setTexture('cs_ring_ok').setTintFill(0xffffff).setAlpha(0.7);
    this.tweens.add({ targets: this.ring, angle: this.ring.angle + 720, duration: 700, ease: 'Cubic.easeIn' });
    this.tweens.add({ targets: this.art, y: ART.y - 24, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    const s = this.add.sprite(ART.x, ART.y - 60, 'ui', 'sparkle_0').setScale(3).play('sparkle');
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    this.time.delayedCall(550, () => {
      this.cameras.main.fadeOut(300, 255, 255, 255);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.input.keyboard!.removeAllListeners();
        this.scene.start('Battle', { party: [...this.picked] });
      });
    });
  }

  private back() {
    if (this.picked.length) { this.picked.pop(); audio.sfx('back'); this.refreshTeam(); return; }
    this.leaving = true;
    audio.sfx('back');
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.input.keyboard!.removeAllListeners();
      this.scene.start('Title');
    });
  }

  /** C: het overzicht open/dicht. */
  private toggleDetail(show = !this.detail) {
    if (!show) {
      if (this.detail) audio.sfx('back');
      this.detail?.destroy();
      this.detail = undefined;
      return;
    }
    audio.sfx('confirm');
    this.buildDetail();
  }

  /** Passive, moves en ultimate van het character waar de cursor op staat. */
  private buildDetail() {
    const row = this.detail?.row ?? 0;
    this.detail?.destroy();
    const id = ROSTER[this.cursor];
    this.detail = buildCharacterInfo(this, id, {
      row,
      locked: !this.unlocked(id),
      footer: 'Up/Down: details  Left/Right: characters  X: close',
      onClose: () => this.toggleDetail(false),
    });
  }

  private openSettings() {
    this.scene.pause();
    this.scene.launch('Settings', { from: this.scene.key });
  }
}

