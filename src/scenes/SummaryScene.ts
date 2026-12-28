// ---------------------------------------------------------------------------
// Run summary in Heroes bold-stijl. Na een game over en na de overwinning (na de ending).
// - Gewonnen: links een kolom met de run, rechts een brede kaart per teamlid met zijn portret.
// - Game over: bovenin een strook met de run, daaronder een staande kaart per teamlid met hun KO-sprite.
// Op allebei: relics, emeralds en een MVP-tag voor wie de meeste schade deed.
// Z / klik = terug naar het titelscherm.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { FIGHTERS } from '../data/fighters';
import { RELICS } from '../data/relics';
import { EMERALDS } from '../data/zones';
import { formatRunTime, type RunSummary, type SummaryFighter } from '../data/summary';
import { KIT, HERO_COLORS, bold, slab, text, titleBanner, bottomBar } from './uiKit';
import { RICH } from './richText';
import { keyBar } from './keyBar';

const W = 480;
const H = 270;
/** stat-kleuren: ATK rood, DEF groen, SPD blauw */
const STAT_COL: Record<string, string> = { ATK: '#ff6a5a', DEF: '#7cf07c', SPD: '#6ab8ff' };
/** het blauwe vlak van de run-info */
const RUN_TOP = 0x24308a, RUN_BOTTOM = 0x0c1048;

const stroke = (s: Phaser.Scene, x: number, y: number, t: string, color: string, size = 8) => text(s, x, y, t, color, size, '#000000', size > 8 ? 5 : 3);
/** grote getallen kort: 18420 -> 18.4K, 123456 -> 123K (met een cijfer achter de punt erbij past het niet naast DMG) */
const short = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 100_000 ? `${Math.floor(n / 1000)}K` : n >= 10_000 ? `${(n / 1000).toFixed(1)}K` : `${n}`);

export class SummaryScene extends Phaser.Scene {
  private data_!: RunSummary;
  private leaving = false;

  constructor() { super('Summary'); }

  init(data: RunSummary) { this.data_ = data; this.leaving = false; this.ready = false; }

  create() {
    const d = this.data_;
    // achtergrond: de ending-art (gewonnen) of de sepia-versie (game over), gedimd
    const bg = this.add.image(W / 2, H / 2, d.victory ? 'ending_group' : 'ending_sepia');
    bg.setScale(Math.max(W / bg.width, H / bg.height));
    this.add.rectangle(0, 0, W, H, 0x05060c, d.victory ? 0.4 : 0.55).setOrigin(0);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    // na de ending loopt de ending-muziek door; bij game over wordt het stil
    if (!d.victory) audio.stopMusic(600);

    const [top, bottom] = d.victory ? [KIT.gold, KIT.goldDark] : [KIT.red, KIT.redDark];
    titleBanner(this, d.victory ? 'VICTORY!' : 'GAME OVER', top, bottom, -16, 8);
    const mvp = d.party.length > 1 ? d.party.reduce((a, b) => (b.dmg > a.dmg ? b : a)) : undefined;
    if (d.victory) this.victoryLayout(d, mvp); else this.gameOverLayout(d, mvp);
    bottomBar(this, '', `${d.mode.toUpperCase()} MODE${d.test ? ' (TEST)' : ''}`, 246);

    // PLAY AGAIN = meteen een nieuwe run (team kiezen), of terug naar het titelscherm (Duncan, 19 dec 2026)
    keyBar(this, 12, 252, [
      { k: 'z', label: 'PLAY AGAIN', col: 'gold', act: () => this.leave(true) },
      { k: 'x', label: 'TITLE SCREEN', col: 'dark', act: () => this.leave(false) },
    ]);

    // even wachten zodat een Z die nog van het gevecht komt het scherm niet meteen wegklikt
    this.time.delayedCall(600, () => { this.ready = true; });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) this.leave(true);
      else if (['x', 'X', 'Escape', 'Backspace'].includes(e.key)) this.leave(false);
    });
  }

  private relicIcon(id: string, x: number, y: number, size: number) {
    const r = RELICS[id];
    if (!r) return;
    const [key, frame] = r.icon;
    const img = key === 'shard' ? this.add.image(x, y, 'emeralds', 'emerald_green_0') : frame ? this.add.image(x, y, key, frame) : this.add.image(x, y, key);
    img.setScale(size / Math.max(img.width, img.height));
  }

  private emerald(i: number, x: number, y: number, scale: number, have: number) {
    const c = EMERALDS[i];
    const e = this.add.sprite(x, y, 'emeralds', `emerald_${c}_0`).setScale(scale);
    if (i >= have) e.setTint(0x30344a).setAlpha(0.8);
    else e.play(`emerald_${c}`);
  }

  // ---------------------------------------------------------------- gewonnen
  private victoryLayout(d: RunSummary, mvp?: SummaryFighter) {
    // links: de run
    const x = 6, y = 50, w = 148, h = 190;
    const g = this.add.graphics();
    bold(g, x, y, w, h, RUN_TOP, RUN_BOTTOM, 8);
    let ty = y + 8;
    const row = (label: string, val: string, col = KIT.textGold) => { stroke(this, x + 14, ty, label, KIT.textCyan); stroke(this, x + w - 6, ty, val, col).setOrigin(1, 0); ty += 13; };
    row('WAVE', `${d.wave}`);
    row('TIME', formatRunTime(d.timeMs), '#ffffff');
    row('RINGS', short(d.rings));
    ty += 2;
    stroke(this, x + 14, ty, 'EMERALDS', KIT.textCyan); ty += 12;
    EMERALDS.forEach((_, i) => this.emerald(i, x + 20 + i * 17, ty + 5, 0.75, d.emeralds));
    ty += 16;
    const relics = d.relics ?? [];
    stroke(this, x + 14, ty, `RELICS ${relics.length}`, KIT.textCyan); ty += 12;
    relics.slice(0, 24).forEach((id, i) => this.relicIcon(id, x + 22 + (i % 6) * 20, ty + 7 + Math.floor(i / 6) * 20, 16));
    // rechts: een brede kaart per teamlid
    d.party.forEach((f, i) => this.wideCard(f, 166, 50 + i * 64, f === mvp, i));
  }

  private wideCard(f: SummaryFighter, x: number, y: number, mvp: boolean, i: number) {
    const w = 300, h = 58;
    const c = this.add.container(W + 20, 0);
    const [c1, c2] = HERO_COLORS[f.id] ?? [KIT.blue, KIT.blueDark];
    const g = this.add.graphics();
    bold(g, x, y, w, h, c1, c2, 10);
    c.add(g);
    // alleen het portret (geen kader)
    if (this.textures.exists(`portrait_${f.id}`)) {
      const p = this.add.image(x + 32, y + 29, `portrait_${f.id}`);
      p.setScale(Math.min(44 / p.width, 50 / p.height));
      c.add(p);
    } else c.add(this.add.image(x + 32, y + 29, 'ui', `head_${f.id}`).setScale(2));
    c.add(stroke(this, x + 58, y + 6, f.name.toUpperCase(), '#ffffff', 16));
    // (rechts tegen de schuine rand aan: ULTIMATE LIFEFORM past dan net naast SHADOW)
    c.add(stroke(this, x + w - 4, y + 6, `LV ${f.level}`, KIT.textGold).setOrigin(1, 0));
    if (f.passive) c.add(stroke(this, x + w - 4, y + 17, f.passive.toUpperCase(), KIT.textCyan).setOrigin(1, 0));
    const sx = x + 58, sy = y + 28;
    ([['ATK', f.atk], ['DEF', f.def], ['SPD', f.spd]] as const).forEach(([l, v], j) => {
      c.add(stroke(this, sx + j * 62, sy, l, STAT_COL[l]));
      c.add(stroke(this, sx + j * 62 + 28, sy, `${v}`, '#ffffff'));
    });
    // wat ze deze run deden: witte chips onderaan
    const chip = (dx: number, l: string, v: string, col: string) => {
      const cg = this.add.graphics(); slab(cg, sx + dx, y + 40, 74, 12, false, 6);
      c.add([cg, text(this, sx + dx + 8, y + 42, l, KIT.textNavy), text(this, sx + dx + 73, y + 42, v, col).setOrigin(1, 0)]);
    };
    chip(0, 'DMG', short(f.dmg), '#b86a00'); chip(80, 'KOS', `${f.kos}`, '#1a8a2a'); chip(160, 'DOWN', `${f.downs}`, '#c8401a');
    if (mvp) {
      // op de bovenrand van de kaart, tussen de naam en het level (net als bij game over): nooit over de passive
      const nx = x + 196;
      const mg = this.add.graphics(); slab(mg, nx, y - 6, 44, 13, true, 6);
      c.add([mg, text(this, nx + 25.5, y - 3, 'MVP', KIT.textNavy).setOrigin(0.5, 0)]);
    }
    c.x = W + 20;
    this.tweens.add({ targets: c, x: 0, duration: 380, delay: 150 + i * 110, ease: 'Cubic.easeOut' });
  }

  // ---------------------------------------------------------------- game over
  private gameOverLayout(d: RunSummary, mvp?: SummaryFighter) {
    // rechts van de titel: wie je versloeg
    const dg = this.add.graphics();
    bold(dg, 262, 12, 206, 28, RUN_TOP, RUN_BOTTOM, 8);
    stroke(this, 276, 15, 'DEFEATED BY', KIT.textCyan);
    stroke(this, 276, 26, (d.defeatedBy ?? '???').toUpperCase().slice(0, 22), RICH.bad);
    // de run in één strook
    const g = this.add.graphics();
    bold(g, 6, 46, 462, 26, RUN_TOP, RUN_BOTTOM, 8);
    const cell = (x: number, l: string, v: string, col = KIT.textGold) => { stroke(this, x, 49, l, KIT.textCyan); stroke(this, x, 60, v, col); };
    cell(22, 'WAVE', `${d.wave}`);
    cell(68, 'TIME', formatRunTime(d.timeMs), '#ffffff');
    cell(146, 'RINGS', short(d.rings));
    EMERALDS.forEach((_, i) => this.emerald(i, 204 + i * 12, 59, 0.6, d.emeralds));
    (d.relics ?? []).slice(0, 8).forEach((id, i) => this.relicIcon(id, 300 + i * 20, 59, 16));
    // een staande kaart per teamlid
    const n = d.party.length;
    const cw = 146, gap = 10, x0 = Math.round((W - (n * cw + (n - 1) * gap)) / 2);
    d.party.forEach((f, i) => this.standCard(f, x0 + i * (cw + gap), 80, cw, f === mvp, i));
  }

  private standCard(f: SummaryFighter, x: number, y: number, w: number, mvp: boolean, i: number) {
    const h = 160;
    const c = this.add.container(0, H + 20);
    const [c1, c2] = HERO_COLORS[f.id] ?? [KIT.blue, KIT.blueDark];
    const g = this.add.graphics();
    bold(g, x, y, w, h, c1, c2, 10);
    c.add(g);
    const def = FIGHTERS[f.id];
    if (def) {
      // ze liggen er neer: het laatste frame van de KO-animatie (wie nog staat: de idle)
      const key = `${def.animPrefix}_${f.fainted ? 'ko' : 'idle'}`;
      const spr = this.add.sprite(x + w / 2 + 12, y + 67, def.atlas).setScale(def.scale).setOrigin(0.5, 1);
      const anim = this.anims.get(key);
      if (f.fainted && anim) spr.setFrame(anim.frames[anim.frames.length - 1].frame.name);
      else if (anim) spr.play(key);
      c.add(spr);
    }
    const ng = this.add.graphics(); slab(ng, x + 8, y + 68, w - 22, 14, false, 6);
    c.add([ng, text(this, x + w / 2, y + 71, f.name.toUpperCase(), KIT.textNavy).setOrigin(0.5, 0)]);
    c.add(stroke(this, x + 14, y + 8, `LV ${f.level}`, KIT.textGold));
    ([['ATK', f.atk], ['DEF', f.def], ['SPD', f.spd]] as const).forEach(([l, v], j) => {
      c.add(stroke(this, x + 14 + j * 42, y + 88, l, STAT_COL[l]));
      c.add(stroke(this, x + 14 + j * 42, y + 99, `${v}`, '#ffffff'));
    });
    if (f.passive) {
      // lange namen (ULTIMATE LIFEFORM) iets kleiner, zodat ze in de kaart passen
      const pt = stroke(this, x + 14, y + 112, f.passive.toUpperCase(), KIT.textCyan);
      if (pt.width > w - 26) pt.setScale((w - 26) / pt.width);
      c.add(pt);
    }
    const line = (dy: number, l: string, v: string, col: string) => {
      c.add([stroke(this, x + 14, y + dy, l, '#ffffff'), stroke(this, x + w - 16, y + dy, v, col).setOrigin(1, 0)]);
    };
    line(126, 'DAMAGE', short(f.dmg), KIT.textGold);
    line(137, 'KOS', `${f.kos}`, RICH.good);
    line(148, 'DOWNS', `${f.downs}`, RICH.bad);
    if (mvp) {
      // MVP op de bovenrand van de kaart, rechts: nooit over de sprite
      const mg = this.add.graphics(); slab(mg, x + w - 44, y - 6, 46, 13, true, 6);
      c.add([mg, text(this, x + w - 17.5, y - 3, 'MVP', KIT.textNavy).setOrigin(0.5, 0)]);
    }
    this.tweens.add({ targets: c, y: 0, duration: 380, delay: 150 + i * 110, ease: 'Cubic.easeOut' });
  }

  /** wacht even (een Z uit het gevecht telt niet), dan mag je kiezen */
  private ready = false;
  private leave(again: boolean) {
    if (this.leaving || !this.ready) return;
    this.leaving = true;
    audio.sfx(again ? 'confirm2' : 'confirm', { volume: 0.7 });
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.input.keyboard?.removeAllListeners();
      if (again) this.scene.start('CharSelect');
      else this.scene.start('Title', { toMenu: true });
    });
  }
}
