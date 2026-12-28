// ---------------------------------------------------------------------------
// V: het ENEMY-paneel. Alles wat je over de vijand(en) moet weten, op één plek.
// De HP-boxen linksboven klappen uit tot kaarten: HP, status, stages, wat er nu speelt, traits en hoe hard
// je elkaar raakt; het veld blijft zichtbaar. In een duo koppelen nummertjes kaart en vijand.
// Past de uitleg niet (duo, of veel traits), dan staan alleen de namen er; de uitleg komt bij hover/tik,
// of met de pijltjes (die lopen langs de regels).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { KIT, bold, text, glassBar } from './uiKit';
import { richText, RICH } from './richText';
import { statusTag, STATUS_COL, type StatusCode } from './callouts';
import { markHud } from './battleCamera';
import {
  MOVES, typeMultiplier, chargeMult, onLastShield, SHELL_FACTOR, BOMB_DAMAGE, type Fighter,
} from '../data/fighters';
import { DICE, KNOCK, ruleNow, spdAhead } from '../data/bossRules';

/** onderkant van het veld (daaronder begint het tekstvak) */
const BOTTOM = 218;
const STAGE_COL: Record<string, [string, string]> = { atk: ['#ff6a5a', '#d0544a'], def: ['#5ad87a', '#3aa85a'], spd: ['#6aa8ff', '#4a7ad8'], acc: ['#ffc23a', '#d0962a'] };
const PLATE: [number, number] = [0xa83a3a, 0x4a1018];

export interface EnemyFoe { f: Fighter; spr: Phaser.GameObjects.Sprite; root?: Phaser.GameObjects.Container }
export interface EnemyHost {
  duo(): boolean;
  foes(): EnemyFoe[];
  team(): Fighter[];
  mech(f: Fighter): Array<{ name: string; color: string; desc: string }>;
  rank(): { text: string; color: string } | undefined;
  popTop(spr: Phaser.GameObjects.Sprite): { x: number; y: number };
  /** waar een punt van het veld op het scherm staat (de HUD-camera zoomt niet mee) */
  toScreen(x: number, y: number): { x: number; y: number };
  foeBless(): number;
  /** de Frostbite-teller van deze fighter (undefined = hij krijgt het niet koud) */
  cold(f: Fighter): number | undefined;
}
type Entry = { name: string; col: string; desc: string };

const pct = (m: number) => `${Math.round((m - 1) * 100)}%`;
const mult = (m: number) => (m > 1 ? '1.5x' : m < 1 ? '0.67x' : '1x');
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Naam voor smalle koppen: Super Egg Robo Z past daar niet naast zijn rank en level. */
/** (Eggman's machines met een lange naam hebben een korte: Hammer Tank, Bomber Tank) */
export const shortName = (f: Fighter) => (f.boxAs ?? f.name).toUpperCase().replace('SUPER EGG ROBO', 'EGG ROBO');

export class EnemyPanel {
  private layer?: Phaser.GameObjects.Container;
  private hidden: Array<[Phaser.GameObjects.Container, boolean]> = [];
  /** regels met een uitleg-tooltip (alleen als de uitleg niet op de kaart past) */
  private lines: Array<{ e: Entry; x: number; y: number }> = [];
  private sel = -1;
  private cursor?: Phaser.GameObjects.Text;
  private tip?: Phaser.GameObjects.Container;
  /** in dit gevecht al eens geopend (dan hoeft de V-toets niet meer te gloeien) */
  seen = false;

  constructor(private s: Phaser.Scene, private host: EnemyHost) {}

  get open() { return !!this.layer; }
  /** Is dit een regel op de kaarten waar je uitleg bij krijgt? (dan sluit een tik het paneel niet) */
  owns(o: Phaser.GameObjects.GameObject) { return this.hits.includes(o); }
  private hits: Phaser.GameObjects.GameObject[] = [];

  toggle(force?: boolean) {
    const show = force ?? !this.open;
    if (!show) { this.close(); return; }
    if (!this.host.foes().length) return;
    this.seen = true;
    this.build();
  }

  close() {
    this.layer?.destroy();
    this.layer = undefined;
    this.tip = undefined;
    this.cursor = undefined;
    this.lines = [];
    for (const [root, vis] of this.hidden) if (root.active) root.setVisible(vis);
    this.hidden = [];
  }

  /** nieuw gevecht: de V-toets mag weer gloeien */
  reset() { this.close(); this.seen = false; }

  /** Toetsen terwijl het paneel open is. true = afgehandeld. */
  key(k: string): boolean {
    if (!this.open) return false;
    const n = this.lines.length;
    const step = (d: number) => { if (n) this.select(this.sel < 0 ? (d > 0 ? 0 : n - 1) : (this.sel + d + n) % n); return true; };
    if (['arrowleft', 'a', 'arrowup', 'w'].includes(k)) return step(-1);
    if (['arrowright', 'd', 'arrowdown', 's'].includes(k)) return step(1);
    if (['z', 'enter', ' '].includes(k)) { if (n && this.sel < 0) this.select(0); return true; }
    if (['x', 'escape', 'backspace'].includes(k)) { this.close(); return true; }
    return false;
  }

  private build() {
    this.layer?.destroy();
    this.sel = -1;
    this.lines = [];
    this.hits = [];
    const c = this.layer = markHud(this.s.add.container(0, 0).setDepth(44));
    // de HP-boxen van de vijanden maken plaats voor de kaarten (en komen bij het sluiten terug zoals ze waren)
    if (!this.hidden.length) for (const fo of this.host.foes()) if (fo.root) { this.hidden.push([fo.root, fo.root.visible]); fo.root.setVisible(false); }
    // eerst met alle uitleg op de kaart; past dat niet, dan alleen bij wat er deze beurt speelt, en anders alleen de namen
    // (de uitleg van een naam komt ernaast, bij hover/pijltjes)
    for (const mode of this.host.foes().length === 1 ? ['full', 'now', 'names'] as const : this.fists() ? ['now', 'names'] as const : ['names'] as const) {
      const card = this.s.add.container(0, 0);
      c.add(card);
      if (this.buildCards(card, mode) || mode === 'names') { if (mode === 'full') return; if (this.fists()) this.bothRule(c, mode === 'now'); break; }
      card.destroy();
      this.hits = []; this.lines = [];
    }
    this.cursor = this.t(c, 0, 0, '>', '#ffd23a').setVisible(false);
    this.s.tweens.add({ targets: this.cursor, alpha: 0.4, duration: 350, yoyo: true, repeat: -1 });
  }

  /** De twee vuisten van de Hyper Eggrobo: op de kaarten staat wat elke vuist nu doet, en hun regel staat er één keer naast. */
  private fists() { const foes = this.host.foes(); return foes.length > 1 && foes.every(fo => fo.f.rule?.id === 'twoFists'); }
  private bothRule(c: Phaser.GameObjects.Container, fits: boolean) { const e = fits && this.info(this.host.foes()[0].f).traits[0]; if (e) c.add(this.note(e, 4)); }

  /** regel `i` kiezen: pijltje ervoor en de uitleg ernaast (-1 = niks) */
  private select(i: number) {
    this.sel = i;
    this.tip?.destroy();
    this.tip = undefined;
    const l = this.lines[i];
    this.cursor?.setVisible(!!l);
    if (!l || !this.layer) return;
    this.cursor?.setPosition(l.x - 9, l.y);
    this.layer.add(this.tip = this.note(l.e, l.y - 6));
  }
  /** Een blauw vak met uitleg, rechts naast de kaarten. */
  private note(e: Entry, y: number) {
    const s = this.s, w = 212, x = 250;
    const tip = s.add.container(x, 0);
    const g = s.add.graphics();
    tip.add(g);
    tip.add(text(s, 12, 7, e.name.toUpperCase(), e.col, 8, '#000000', 3));
    const n = richText(s, 12, 19, e.desc, Math.floor((w - 24) / 8), 10, '#ffffff', tip);
    const h = 19 + n * 10 + 6;
    bold(g, 0, 0, w, h, KIT.blue, KIT.blueDark, 8);
    tip.y = Math.max(4, Math.min(BOTTOM - h, y));
    return tip;
  }

  // ------------------------------------------------------------------ wat we weten
  private info(f: Fighter) {
    const now: Entry[] = [];
    const trait = f.def.trait;
    // (de bom van Kiki, of die van de Egg Cube)
    const fuse = trait === 'bomber' ? f.fuse : f.rule?.bomb;
    if (fuse !== undefined) now.push({ name: fuse === 0 ? 'BOMB: NEXT TURN!' : `BOMB IN ${fuse}`, col: '#ff9a3a', desc: `Explodes for ${Math.round((trait === 'bomber' ? BOMB_DAMAGE : DICE.blast) * 100)}% of your fighter's max HP. Guard blocks it${trait === 'bomber' ? '' : ', and a stun on that turn stops it'}.` });
    if (trait === 'thief') now.push({ name: `THIEF: ${f.stolen} RINGS`, col: '#ffd23a', desc: `Flees in ${plural(f.thiefTurns, 'turn')}. Beat it first to get them back!` });
    if (trait === 'mirror') now.push(f.shining
      ? { name: 'SHINING!', col: '#ffffff', desc: 'Attackers take half of the damage they deal this turn.' }
      : { name: 'MIRROR', col: '#c0c8e8', desc: 'Shines every other turn. While it shines, attackers take half of the damage they deal.' });
    // Eggman's boss met een eigen regel: wat hij deze beurt doet
    const hero = this.host.team()[0], rule = ruleNow(f, onLastShield(f), hero ? spdAhead(f, hero) : 0, hero && this.host.cold(hero));
    if (rule) now.push({ ...rule, col: '#ff9a3a' });
    if (f.def.part) now.push({ name: `Power up`, col: '#ff9a3a', desc: `Gains ATK +${KNOCK.atkUp} every turn.` });
    if (f.shell) now.push({ name: 'SHELL', col: '#8ad8ff', desc: `The next hit on it deals ${Math.round(SHELL_FACTOR * 100)}% damage.` });
    if (f.charged) now.push({ name: 'CHARGED', col: '#ff9a3a', desc: `Its next attack deals ${chargeMult(f)}x damage.` });
    const bless = this.host.foeBless();
    if (bless > 0) now.push({ name: `BLESSED ${bless}`, col: '#ffb8e0', desc: 'Deals more damage for a few turns.' });
    if (f.shocked > 0) now.push({ name: 'THUNDER FIELD', col: '#a8f04a', desc: `Loses a random stat every turn and cannot raise any. ${plural(f.shocked, 'turn')} left.` });
    const status: [StatusCode, number] | undefined = f.stun > 0 ? ['STN', f.stun] : f.frozen > 0 ? ['FRZ', f.frozen] : f.poison > 0 ? ['PSN', f.poison] : f.shocked > 0 ? ['SHK', f.shocked] : undefined;
    const stages = (['atk', 'def', 'spd', 'acc'] as const).map(k => [k, f.stage(k)] as [string, number]).filter(([, v]) => v);
    // bom, dief en spiegel staan al bij RIGHT NOW (met de teller): niet nog eens als trait
    const live = trait === 'bomber' || trait === 'thief' || trait === 'mirror';
    // (Hard Shell: zolang de schaal er nog is staat SHELL al bij RIGHT NOW)
    const shellShown = trait === 'hardShell' && f.shell;
    const moveNames = new Set(f.moves.map(id => MOVES[id]?.name));
    const traits: Entry[] = this.host.mech(f)
      .filter(m => !(live && (moveNames.has(m.name) || m.name === f.trait?.name)) && !(shellShown && m.name === f.trait?.name))
      .map(m => ({ name: m.name, col: m.color, desc: m.desc }));
    const vs = this.host.team().map(h => ({ h, deal: typeMultiplier(h.type, f.type), take: typeMultiplier(f.type, h.type) }));
    return { now, status, stages, traits, vs };
  }

  // ------------------------------------------------------------------ bouwstenen
  private t(c: Phaser.GameObjects.Container, x: number, y: number, s: string, col: string) {
    const o = text(this.s, x, y, s, col, 8, '#000000', 3); c.add(o); return o;
  }
  /** kop: type, naam, rank, level, HP-balk, status + stages. Geeft de y eronder terug. */
  private head(c: Phaser.GameObjects.Container, f: Fighter, x: number, y: number, w: number) {
    const s = this.s;
    c.add(s.add.image(x + 8, y + 5, `type_${f.type}_s`));
    this.t(c, x + 17, y, shortName(f), KIT.textGold);
    const lv = this.t(c, x + w - 2, y, `Lv.${f.level}`, '#ffffff').setOrigin(1, 0);
    const rank = this.host.rank();
    if (rank) this.t(c, lv.x - lv.width - 8, y, rank.text, rank.color).setOrigin(1, 0);
    const g = s.add.graphics();
    const frac = Math.max(0, f.hp / f.maxHp);
    glassBar(g, x + 2, y + 13, w - 64, frac, frac > 0.5 ? 0x3cd86a : frac > 0.2 ? 0xf2c230 : 0xe8443a);
    c.add(g);
    this.t(c, x + w - 2, y + 11, `${f.hp}/${f.maxHp}`, '#ffffff').setOrigin(1, 0);
    const I = this.info(f);
    let cx = x + 2;
    const cy = y + 23;
    if (I.status) {
      const tag = statusTag(s, I.status[0], I.status[1]);
      tag.setPosition(cx + 6, cy + 1); c.add(tag); cx += (tag.getData('w') as number) + 6;
    }
    for (const [k, v] of I.stages) cx += this.t(c, cx, cy + 1, `${k.toUpperCase()}${v > 0 ? '+' : ''}${v}`, STAGE_COL[k][v > 0 ? 0 : 1]).width + 8;
    if (!I.status && !I.stages.length) this.t(c, cx, cy + 1, 'no status changes', '#8a92b8');
    return y + 37;
  }

  private entries(c: Phaser.GameObjects.Container, x: number, y: number, list: Entry[], cols: number) {
    for (const e of list) {
      this.t(c, x, y, e.name.toUpperCase(), e.col);
      y += 11 + richText(this.s, x + 6, y + 11, e.desc, cols - 1, 10, '#d8def8', c) * 10 + 2;
    }
    return y;
  }

  /** per teamgenoot: hoe hard jij hem raakt en hij jou (type) */
  private vsBlock(c: Phaser.GameObjects.Container, x: number, y: number, w: number, f: Fighter, hint?: string, hintCol = '#ffd23a') {
    const dx = x + w - 64, tx = x + w;
    if (hint) this.t(c, x, y, hint, hintCol);
    this.t(c, dx, y, 'YOU HIT', '#8a94e0').setOrigin(1, 0);
    this.t(c, tx, y, 'IT HITS', '#8a94e0').setOrigin(1, 0);
    y += 11;
    for (const v of this.info(f).vs) {
      c.add(this.s.add.image(x + 6, y + 5, `type_${v.h.type}_core`));
      this.t(c, x + 13, y, v.h.name.toUpperCase(), '#ffffff');
      // (midden onder hun kopje)
      this.t(c, dx - 29.5, y, mult(v.deal), v.deal > 1 ? RICH.good : v.deal < 1 ? '#ff6a5a' : '#c0c8e8').setOrigin(0.5, 0);
      // (Hammer Down: zijn klap is altijd een KO, welk type je ook hebt)
      this.t(c, tx - 29.5, y, f.rule?.id === 'hammerDown' ? 'KO' : mult(v.take), f.rule?.id === 'hammerDown' || v.take > 1 ? '#ff6a5a' : v.take < 1 ? RICH.good : '#c0c8e8').setOrigin(0.5, 0);
      y += 11;
    }
    return y;
  }
  /** plek boven een vijand, in beeld-coördinaten */
  private above(spr: Phaser.GameObjects.Sprite) {
    const top = this.host.popTop(spr), { x, y } = this.host.toScreen(top.x, top.y);
    // (niet over de items en ringen rechtsboven: een grote boss komt daar tot aan)
    return { x, y: Math.max(x > 280 ? 46 : 12, y) };
  }
  private marker(c: Phaser.GameObjects.Container, x: number, y: number, n: number, bob = false) {
    const m = this.s.add.container(x, y);
    const g = this.s.add.graphics();
    g.fillStyle(0x000000).fillCircle(0, 0, 7);
    g.fillStyle(0xffd23a).fillCircle(0, 0, 6);
    m.add([g, text(this.s, 0, 0, String(n), '#1a1030', 8).setOrigin(0.5)]);
    c.add(m);
    if (bob) this.s.tweens.add({ targets: m, y: y - 3, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return m;
  }

  // ------------------------------------------------------------------ de kaarten
  /** Eén kaart per vijand, onder elkaar linksboven. 'now' = traits alleen met naam, 'names' = alles alleen met naam. false = past niet. */
  private buildCards(c: Phaser.GameObjects.Container, mode: 'full' | 'now' | 'names') {
    const foes = this.host.foes(), duo = foes.length > 1, own = this.fists() ? 'now' : '';
    let y = 4;
    foes.forEach((fo, i) => {
      const x = 6, w = 238;
      const g = this.s.add.graphics(); c.add(g);
      const inner = this.s.add.container(0, 0); c.add(inner);
      let ty = this.head(inner, fo.f, x + 12, y + 7, w - 22);
      const I = this.info(fo.f);
      const told = mode === 'full' ? [...I.now, ...I.traits] : mode === 'now' ? I.now : [], names = mode === 'full' || mode === own ? [] : mode === 'now' ? I.traits : [...I.now, ...I.traits];
      if (told.length) ty = this.entries(inner, x + 12, ty, told, 27);
      if (names.length) {
        for (const e of names) {
          this.t(inner, x + 12, ty, e.name.toUpperCase(), e.col);
          const idx = this.lines.length;
          this.lines.push({ e, x: x + 12, y: ty });
          const hit = this.s.add.zone(x + 8, ty - 1, w - 16, 11).setOrigin(0).setInteractive({ useHandCursor: true });
          hit.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.select(idx); });
          hit.on('pointerout', (p: Phaser.Input.Pointer) => { if (!p.wasTouch && this.sel === idx) this.select(-1); });
          hit.on('pointerdown', (p: Phaser.Input.Pointer) => this.select(p.wasTouch && this.sel === idx ? -1 : idx));
          this.hits.push(hit);
          c.add(hit);
          ty += 11;
        }
      }
      ty = this.vsBlock(inner, x + 12, ty + 2, w - 24, fo.f, this.host.team().length > 1 ? 'VS DUO' : 'VS YOU', '#8a94e0');
      const h = ty - y + 4;
      bold(g, x, y, w, h, PLATE[0], PLATE[1], 8);
      // (bij de twee vuisten staat er al wie voor en wie achter je staat, daar zijn geen nummers nodig)
      if (duo && !own) {
        this.marker(c, x + w - 6, y + 2, i + 1);
        const a = this.above(fo.spr);
        this.marker(c, a.x, a.y + 4, i + 1, true);
      }
      y += h + 6;
    });
    return y - 6 <= BOTTOM;
  }
}
