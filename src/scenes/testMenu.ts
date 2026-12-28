// ---------------------------------------------------------------------------
// Testmenu (alleen met ?test): T opent het in een gevecht. Tabs links, knoppen rechts.
// Relics aan/uit, team, moves en statussen instellen, een wave/vijand/rival kiezen, items en rings, en de oude sneltoetsen.
// Muis of toetsen: pijltjes bewegen, Z drukt, X terug (naar de tabs, dan dicht).
// ---------------------------------------------------------------------------
import { BALL_INFO, type Ball } from '../data/zoneFx';
import { ZONES } from '../data/zones';
import Phaser from 'phaser';
import { KIT, relicColors, bold, text, titleBanner, bottomBar, centerIn } from './uiKit';
import { markHud } from './battleCamera';
import { keyBar } from './keyBar';
import { audio } from '../audio';
import { FIGHTERS, HEROES, MOVES, RIVAL_HEROES, EXTRA_HEROES, MAX_BOOST, ULTIMATE_LEVEL, Fighter, type StageKey } from '../data/fighters';
import { ALTS, ROLE_LABEL } from '../data/moveAlts';
import { RELIC_LIST, TIER_LABEL, type RelicDef } from '../data/relics';
import { ITEMS } from '../data/items';

export type Luck = 'normal' | 'always' | 'never';
/** zone = deze zone op de plek van de wave; ball = Toy Kingdom: deze gacha-bal */
export interface WaveCfg { wave: number; rival: boolean; rivalId?: string; duo: boolean; foe?: string; zone?: string; ball?: Ball; wild?: boolean }

/** Wat het testmenu van de battle nodig heeft. */
export interface TestHost {
  scene: Phaser.Scene;
  party: () => Fighter[];
  active: () => Fighter[];
  relics: () => string[];
  toggleRelic: (id: string) => void;
  addMember: (id: string) => void;
  wave: () => number;
  luck: () => Luck;
  setLuck: (l: Luck) => void;
  rings: () => number;
  addRings: (n: number) => void;
  bag: () => Record<string, number>;
  setBag: (id: string, n: number) => void;
  gauge: (full: boolean) => void;
  resetItemsUsed: () => void;
  foe: () => Fighter | undefined;
  /** na een verandering: HP-boxen, hoofdjes, relic-rij en statussen bijwerken */
  refresh: () => void;
  /** het menu is dicht; start deze wave */
  start: (cfg: WaveCfg) => void;
  /** het menu is dicht; doe deze oude sneltoets (1-9, 0, r, e) */
  hotkey: (k: string) => void;
  close: () => void;
}

interface Btn { x: number; y: number; w: number; h: number; act: () => void; info?: string; on?: boolean }

const W = 480, H = 270;
const TABS = ['RELICS', 'TEAM', 'MOVES', 'STATUS', 'WAVE', 'ENEMY', 'ITEMS', 'CHEATS'] as const;
/** afstand tussen de tabs */
const TAB_H = 22;
const PX = 112, PY = 40, PW = 360, PH = 186;
const TYPE_FILTERS: Array<[string, string, number]> = [
  ['ALL', 'all', 0x6a7090], ['SPD', 'speed', 0x1a4ad8], ['FLY', 'fly', 0xe8b020], ['PWR', 'power', 0xe8443a],
  ['NEU', 'neutral', 0x8a94b4], ['EGG', 'eggman', 0x9a2a8a], ['START', 'starter', 0x2aa84a],
];
const darker = (c: number, n = 40) => Phaser.Display.Color.ValueToColor(c).darken(n).color;

export class TestMenu {
  private s: Phaser.Scene;
  private root: Phaser.GameObjects.Container;
  private body?: Phaser.GameObjects.Container;
  private tabG: Phaser.GameObjects.Graphics[] = [];
  private tabT: Phaser.GameObjects.Text[] = [];
  private sel: Phaser.GameObjects.Graphics;
  private info: Phaser.GameObjects.Text;
  private btns: Btn[] = [];
  private tab = 0;
  private cursor = 0;
  private focus: 'tabs' | 'panel' = 'tabs';
  private filter = 'all';
  private cfg: WaveCfg;
  /** MOVES: van wie, en welke plek */
  private moveHero = 0;
  private moveSlot = 0;

  constructor(private host: TestHost) {
    const s = this.s = host.scene;
    this.cfg = { wave: host.wave(), rival: false, duo: false };
    this.root = markHud(s.add.container(0, 0).setDepth(70));
    this.root.add(s.add.rectangle(0, 0, W, H, 0x05061a, 0.85).setOrigin(0).setInteractive());
    const ban = titleBanner(s, 'TEST MENU', KIT.green, KIT.greenDark);
    this.root.add([ban.g, ban.t]);
    this.root.add(text(s, W - 10, 14, '?test', '#8af0a0', 8, '#000000', 3).setOrigin(1, 0));
    TABS.forEach((t, i) => {
      const g = s.add.graphics();
      const tt = centerIn(text(s, 0, 0, t, KIT.text, 8, '#000000', 3), 8, 42 + i * TAB_H, 92, 18, 8);
      const z = s.add.zone(8, 42 + i * TAB_H, 96, 19).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerover', () => { if (this.tab !== i || this.focus !== 'tabs') { this.focus = 'tabs'; this.setTab(i); } });
      z.on('pointerdown', () => { this.focus = 'tabs'; this.setTab(i); });
      this.tabG.push(g); this.tabT.push(tt);
      this.root.add([g, tt, z]);
    });
    const panel = s.add.graphics();
    bold(panel, PX, PY, PW, PH, 0x1a2a6a, 0x0a1040, 10);
    this.root.add(panel);
    this.sel = s.add.graphics();
    this.info = text(s, PX + 16, PY + PH - 24, '', KIT.text, 8, '#000000', 3).setWordWrapWidth(PW - 30);
    this.root.add([this.sel, this.info]);
    const bar = bottomBar(s, '> PICK A TAB', '', 232);
    this.root.add([bar.g, bar.l, bar.r, keyBar(s, W - 14, 245, [{ k: 'z', label: 'PICK', not: ['touch'] }, { k: 't', label: 'CLOSE', col: 'red', act: () => host.close() }], { align: 'right', up: 8, down: 12 })]);
    this.root.setData('bar', bar.l);
    this.setTab(0);
    audio.sfx('whoosh', { volume: 0.35 });
  }

  destroy() { this.root.destroy(); }

  // ------------------------------------------------------------ toetsen
  key(k: string) {
    const up = ['arrowup', 'w'].includes(k), down = ['arrowdown', 's'].includes(k);
    const left = ['arrowleft', 'a'].includes(k), right = ['arrowright', 'd'].includes(k);
    const ok = ['z', 'enter', ' '].includes(k), back = ['x', 'escape', 'backspace'].includes(k);
    if (k === 't') { this.host.close(); return; }
    if (this.focus === 'tabs') {
      if (up || down) { this.setTab((this.tab + (up ? -1 : 1) + TABS.length) % TABS.length); audio.sfx('cursormove'); }
      else if ((ok || right) && this.btns.length) { this.focus = 'panel'; this.cursor = Math.min(this.cursor, this.btns.length - 1); this.draw(); audio.sfx('cursormove'); }
      else if (back) this.host.close();
      return;
    }
    if (back) { this.focus = 'tabs'; this.draw(); audio.sfx('back'); return; }
    if (ok) { this.press(this.cursor); return; }
    const dir = up ? [0, -1] : down ? [0, 1] : left ? [-1, 0] : right ? [1, 0] : undefined;
    if (!dir) return;
    const cur = this.btns[this.cursor];
    if (!cur) return;
    const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
    let best = -1, bestScore = Infinity;
    this.btns.forEach((b, i) => {
      if (i === this.cursor) return;
      const dx = b.x + b.w / 2 - cx, dy = b.y + b.h / 2 - cy;
      const along = dx * dir[0] + dy * dir[1];
      if (along <= 2) return;
      const side = Math.abs(dx * dir[1] - dy * dir[0]);
      const score = along + side * 2.5;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) { this.cursor = best; audio.sfx('cursormove'); this.draw(); }
    else if (left) { this.focus = 'tabs'; this.draw(); }
  }

  private press(i: number) {
    const b = this.btns[i];
    if (!b) return;
    audio.sfx('confirm');
    b.act();
    if (this.root.active) { this.render(); this.host.refresh(); }
  }

  // ------------------------------------------------------------ tekenen
  private setTab(i: number) {
    if (this.tab !== i) this.cursor = 0;
    this.tab = i;
    this.render();
  }

  private render() {
    this.body?.destroy();
    this.body = this.s.add.container(0, 0);
    this.root.add(this.body);
    this.btns = [];
    [this.relicsTab, this.teamTab, this.movesTab, this.statusTab, this.waveTab, this.foeTab, this.itemsTab, this.cheatsTab][this.tab].call(this);
    this.root.bringToTop(this.sel);
    this.root.bringToTop(this.info);
    this.cursor = Math.max(0, Math.min(this.cursor, this.btns.length - 1));
    this.draw();
  }

  private draw() {
    TABS.forEach((_, i) => {
      const on = i === this.tab;
      const g = this.tabG[i];
      g.clear();
      bold(g, 8, 42 + i * TAB_H, 92, 18, on ? KIT.gold : 0x2a3a8a, on ? KIT.goldDark : 0x10184a, 8, on && this.focus === 'tabs' ? KIT.paper : KIT.ink);
      this.tabT[i].setColor(on ? '#000000' : KIT.text).setStroke(on ? '#ffe680' : '#000000', 3);
    });
    this.sel.clear();
    const b = this.btns[this.cursor];
    if (this.focus === 'panel' && b) this.sel.lineStyle(2, KIT.paper).strokeRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    this.info.setText(this.focus === 'panel' && b?.info ? b.info : this.tabHelp());
    // (een lange uitleg groeit naar boven)
    this.info.setY(PY + PH - 6 - Math.max(18, this.info.height));
    const l = this.root.getData('bar') as Phaser.GameObjects.Text;
    l.setText(this.focus === 'tabs' ? '> PICK A TAB' : `> ${TABS[this.tab]}`);
  }

  private tabHelp() {
    return ['Click a relic to add or remove it (no card, no set pop-up).', 'Levels, HP and Boost per teammate.', 'Pick a teammate and a move, then what it should be.', 'Statuses and stat stages per teammate.',
      'Pick a wave and what comes next, then START.', 'Pick the enemy of the next wave, or change the current one.', 'Rings, bag items and the team gauge.',
      'The old hotkeys (1-9, 0, R, E) still work in a fight.'][this.tab];
  }

  /** Knop: tekst op een bold-vlak. `on` = goud (aan / gekozen). */
  private btn(x: number, y: number, label: string, act: () => void, o: { on?: boolean; col?: number; w?: number; info?: string; h?: number } = {}) {
    const w = o.w ?? label.length * 8 + 12, h = o.h ?? 15;
    const g = this.s.add.graphics();
    const col = o.on ? KIT.gold : o.col ?? 0x2a3a8a;
    bold(g, x, y, w, h, col, o.on ? KIT.goldDark : darker(col), 5);
    const t = centerIn(text(this.s, 0, 0, label, o.on ? '#000000' : KIT.text, 8, o.on ? '#ffe680' : '#000000', 3), x, y, w, h, 5);
    this.body!.add([g, t]);
    this.zone(x, y, w, h, act, o.info, o.on);
    return w;
  }
  private zone(x: number, y: number, w: number, h: number, act: () => void, info?: string, on?: boolean) {
    const i = this.btns.length;
    this.btns.push({ x, y, w, h, act, info, on });
    const z = this.s.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerover', () => { this.focus = 'panel'; this.cursor = i; this.draw(); });
    z.on('pointerdown', () => { this.focus = 'panel'; this.cursor = i; this.press(i); });
    this.body!.add(z);
  }
  private label(x: number, y: number, t: string, col = '#8a94c8') { this.body!.add(text(this.s, x, y, t, col, 8, '#000000', 3)); }
  private icon(key: string, frame: string | undefined, x: number, y: number, size: number) {
    const s = this.s;
    let img: Phaser.GameObjects.Image;
    if (key === 'shard') img = s.add.image(x, y, 'emeralds', 'emerald_green_0');
    else if (frame && s.textures.exists(key) && s.textures.get(key).has(frame)) img = s.add.image(x, y, key, frame);
    else if (!frame && s.textures.exists(key)) img = s.add.image(x, y, key);
    else return undefined;
    img.setScale(size / Math.max(img.width, img.height, 1));
    this.body!.add(img);
    return img;
  }

  // ------------------------------------------------------------ tabs
  private relicsTab() {
    TYPE_FILTERS.forEach(([n, t, col], i) => this.btn(PX + 10 + i * 49, PY + 8, n, () => { this.filter = t; }, { on: this.filter === t, col, w: 46 }));
    const owned = new Set(this.host.relics());
    const list = RELIC_LIST.filter(r => this.filter === 'all' || (this.filter === 'starter' ? r.tier === 'starter' : r.type === this.filter && r.tier !== 'starter'));
    const cols = 14, cs = 24;
    list.forEach((r: RelicDef, i) => {
      const x = PX + 14 + (i % cols) * cs, y = PY + 30 + Math.floor(i / cols) * cs;
      const has = owned.has(r.id);
      const g = this.s.add.graphics();
      g.fillStyle(has ? KIT.gold : 0x000000).fillRoundedRect(x - 1, y - 1, 22, 22, 4);
      g.fillStyle(relicColors(r)[0]).fillRoundedRect(x, y, 20, 20, 3);
      g.fillStyle(0xffffff, has ? 0.95 : 0.55).fillRoundedRect(x + 2, y + 2, 16, 16, 3);
      this.body!.add(g);
      this.icon(r.icon[0], r.icon[1], x + 10, y + 10, 14)?.setAlpha(has ? 1 : 0.5);
      const who = r.hero ? `, ${r.hero}` : '';
      this.zone(x - 1, y - 1, 22, 22, () => this.host.toggleRelic(r.id),
        `${r.name.toUpperCase()} (${TIER_LABEL[r.tier].toLowerCase()}${who})${has ? '  OWNED' : ''}\n${r.desc}${r.catch ? ` / ${r.catch}` : ''}`, has);
    });
  }

  private teamTab() {
    const party = this.host.party();
    party.forEach((f, i) => {
      const y = PY + 8 + i * 46;
      this.body!.add(this.s.add.image(PX + 22, y + 16, 'ui', `head_${f.def.id}`).setScale(1.5));
      this.label(PX + 38, y + 2, `${f.name.toUpperCase()}  LV ${f.level}  ${f.hp}/${f.maxHp}  B${f.boost}`, KIT.text);
      let x = PX + 38;
      const lv = (n: number) => () => { const before = f.maxHp; f.level = Math.max(1, f.level + n); f.exp = 0; if (!f.fainted) f.hp = Math.max(1, Math.min(f.maxHp, f.hp + f.maxHp - before)); };
      x += this.btn(x, y + 14, 'LV-1', lv(-1)) + 2;
      x += this.btn(x, y + 14, 'LV+1', lv(1)) + 2;
      x += this.btn(x, y + 14, 'LV+10', lv(10)) + 6;
      x += this.btn(x, y + 14, 'FULL', () => { f.hp = f.maxHp; }, { col: 0x2aa84a }) + 2;
      x += this.btn(x, y + 14, '50%', () => { f.hp = Math.max(1, Math.ceil(f.maxHp / 2)); }) + 2;
      x += this.btn(x, y + 14, '1HP', () => { f.hp = 1; }) + 2;
      this.btn(x, y + 14, 'KO', () => { f.hp = 0; }, { col: 0x6a7090 });
      x = PX + 38;
      x += this.btn(x, y + 30, 'BOOST 0', () => { f.boost = 0; }) + 2;
      this.btn(x, y + 30, 'BOOST MAX', () => { f.boost = MAX_BOOST; }, { col: KIT.blue });
    });
    const free = [...HEROES, ...EXTRA_HEROES].filter(h => !party.some(f => f.def.id === h));
    if (party.length < 3) {
      this.label(PX + 14, PY + 8 + party.length * 46 + 4, 'ADD:');
      let x = PX + 50;
      for (const h of free) x += this.btn(x, PY + 8 + party.length * 46, h.toUpperCase(), () => this.host.addMember(h), { col: 0x2aa84a }) + 3;
    }
  }

  /** Wat elke teamgenoot kan: links zijn moves (de basis en zijn ultimate), rechts alles wat op die plek past. */
  private movesTab() {
    const party = this.host.party();
    this.moveHero = Math.min(this.moveHero, party.length - 1);
    let x = PX + 14;
    party.forEach((f, i) => { x += this.btn(x, PY + 8, f.name.toUpperCase(), () => { this.moveHero = i; this.moveSlot = 0; }, { on: i === this.moveHero, info: `The moves of ${f.name}.` }) + 3; });
    const f = party[this.moveHero];
    this.btn(PX + PW - 66, PY + 8, 'RESET', () => { for (const k of Object.keys(f.swaps)) delete f.swaps[k]; }, { col: 0x6a7090, w: 52, info: `${f.name} gets all original moves back.` });
    const slots = [...f.def.moves, ...(f.def.ultimate ? [f.def.ultimate] : [])];
    this.moveSlot = Math.min(this.moveSlot, slots.length - 1);
    const about = (id: string) => {
      const m = MOVES[id], alt = ALTS[id], late = id === f.def.ultimate || alt?.of === f.def.ultimate;
      const num = [m.power ? `PWR ${m.power}` : 'STATUS', m.cost ? `${m.cost} BOOST` : 'FREE', alt ? ROLE_LABEL[alt.role][0] : 'ORIGINAL', ...(late && f.level < ULTIMATE_LEVEL ? [`FROM LV ${ULTIMATE_LEVEL}`] : [])];
      return `${m.name.toUpperCase()}  ${num.join('  ')}\n${m.info ?? m.desc}`;
    };
    const L = PX + 12, R = PX + 186, y0 = PY + 42, cw = 160;
    this.label(L, PY + 29, 'HAS NOW'); this.label(R, PY + 29, 'CHANGE TO');
    slots.forEach((of, i) => {
      const id = f.swaps[of] ?? of;
      this.btn(L, y0 + i * 18, MOVES[id].name, () => { this.moveSlot = i; }, { on: i === this.moveSlot, w: cw, info: about(id), col: id === of ? undefined : 0x9a2a8a });
    });
    const of = slots[this.moveSlot], now = f.swaps[of] ?? of;
    [of, ...Object.keys(ALTS).filter(a => ALTS[a].hero === f.def.id && ALTS[a].of === of)].forEach((id, i) => {
      this.btn(R, y0 + i * 18, MOVES[id].name, () => { if (id === of) delete f.swaps[of]; else f.swaps[of] = id; }, { on: id === now, w: cw, info: about(id) });
    });
  }

  private statusTab() {
    const active = this.host.active();
    this.host.party().forEach((f, i) => {
      const y = PY + 8 + i * 46;
      this.body!.add(this.s.add.image(PX + 22, y + 16, 'ui', `head_${f.def.id}`).setScale(1.5));
      this.label(PX + 38, y + 2, `${f.name.toUpperCase()}${active.includes(f) ? '  (on the field)' : '  (bench)'}`, KIT.text);
      let x = PX + 38;
      x += this.btn(x, y + 14, `STN ${f.stun}`, () => { f.stun = f.stun ? 0 : 2; }, { on: f.stun > 0, info: 'Stun: toggles 2 turns.' }) + 2;
      x += this.btn(x, y + 14, `FRZ ${f.frozen}`, () => { f.frozen = f.frozen ? 0 : 3; }, { on: f.frozen > 0, info: 'Freeze: toggles 3 turns (SPD -3, 25% less damage).' }) + 2;
      x += this.btn(x, y + 14, `PSN ${f.poison}`, () => { f.poison = f.poison ? 0 : 3; }, { on: f.poison > 0, info: 'Poison: toggles 3 turns.' }) + 2;
      x += this.btn(x, y + 14, `ICE ${f.iced}`, () => { f.iced = f.iced ? 0 : 2; }, { on: f.iced > 0, info: 'Ice block of the Egg Chaser: toggles 2 lost turns.' }) + 2;
      this.btn(x, y + 14, 'CURE', () => { f.cleanse(); f.stages = { atk: 0, def: 0, spd: 0, acc: 0 }; }, { col: 0x2aa84a, info: 'Clears statuses and all stat stages.' });
      (['atk', 'def', 'spd', 'acc'] as StageKey[]).forEach((k, j) => {
        const sx = PX + 38 + j * 78;
        const v = f.stages[k];
        this.btn(sx, y + 30, '-', () => { f.stages[k] = Math.max(-6, f.stages[k] - 1); }, { w: 14 });
        // (zonder spatie bij +2 of -2: anders schuift het cijfer achter de knop)
        this.label(sx + 17, y + 33, `${k.toUpperCase()}${v ? (v > 0 ? '+' : '') + v : ' 0'}`, v > 0 ? '#7cf07c' : v < 0 ? '#ff8a7a' : KIT.text);
        this.btn(sx + 60, y + 30, '+', () => { f.stages[k] = Math.min(6, f.stages[k] + 1); }, { w: 14 });
      });
    });
  }

  private waveTab() {
    const c = this.cfg;
    const row = (y: number, label: string) => { this.label(PX + 14, y + 3, label); return PX + 66; };
    let x = row(PY + 8, 'WAVE');
    for (const n of [-10, -1]) x += this.btn(x, PY + 8, `${n}`, () => { c.wave = Math.max(1, c.wave + n); }) + 3;
    this.label(x + 6, PY + 11, `${c.wave}`, KIT.textGold); x += 34;
    for (const n of [1, 10]) x += this.btn(x, PY + 8, `+${n}`, () => { c.wave = Math.min(90, c.wave + n); }) + 3;
    x = row(PY + 30, 'JUMP');
    const nextBoss = (main: boolean) => { let w = c.wave + 1; while (!(w % 10 === 0 && ((w / 10) % 2 === 0) === main)) w++; return Math.min(w, 90); };
    x += this.btn(x, PY + 30, 'ZONE BOSS', () => { c.wave = nextBoss(false); }, { info: 'Next zone boss (wave 10, 30, 50, 70).' }) + 3;
    x += this.btn(x, PY + 30, 'MAIN BOSS', () => { c.wave = nextBoss(true); }, { info: 'Next main boss (wave 20, 40, 60, 80).' }) + 3;
    this.btn(x, PY + 30, 'FINAL', () => { c.wave = 90; });
    x = row(PY + 52, 'NEXT');
    x += this.btn(x, PY + 52, 'RIVAL', () => { c.rival = !c.rival; }, { on: c.rival }) + 3;
    x += this.btn(x, PY + 52, 'DUO', () => { c.duo = !c.duo; }, { on: c.duo, info: 'A duo battle (if this wave can be one).' }) + 3;
    this.btn(x, PY + 52, 'WILD', () => { c.wild = !c.wild; }, { on: !!c.wild, info: 'Make the zone of this wave a Wild zone (tougher enemies, more rewards).' });
    this.btn(PX + PW - 92, PY + 49, 'START!', () => this.start(), { col: KIT.green, w: 78, h: 22, info: c.rivalId ? `Next: rival ${c.rivalId}. Close the menu and start this wave.` : c.foe ? `Next enemy: ${FIGHTERS[c.foe]?.name}. Close the menu and start this wave.` : 'Close the menu and start this wave.' });
    x = row(PY + 74, 'RIVAL');
    x += this.btn(x, PY + 74, 'ANY', () => { c.rivalId = undefined; }, { on: !c.rivalId }) + 3;
    for (const h of RIVAL_HEROES.filter(r => !this.host.party().some(f => f.def.id === r))) x += this.btn(x, PY + 74, h.slice(0, 5).toUpperCase(), () => { c.rivalId = h; c.rival = true; }, { on: c.rivalId === h }) + 3;
    x = row(PY + 96, 'LUCK');
    const luck = this.host.luck();
    for (const l of ['normal', 'always', 'never'] as Luck[]) x += this.btn(x, PY + 96, l.toUpperCase(), () => this.host.setLuck(l), { on: luck === l,
      info: l === 'always' ? 'Every chance that helps you hits: crits, stuns, dodges, extra hits, relic chances.' : l === 'never' ? 'None of your chances hit.' : 'Normal chances.' }) + 3;
    x = row(PY + 118, 'ZONE');
    const zones: Array<[string | undefined, string]> = [[undefined, 'ANY'], ['sunset', 'SUN'], ['toy', 'TOY'], ['musicplant', 'MUS'], ['twinkle', 'SNOW'], ['iceparadise', 'ICE'], ['skycanyon', 'SKY'], ['hotcrater', 'HOT']];
    for (const [id, l] of zones) x += this.btn(x, PY + 118, l, () => { c.zone = id; }, { w: l.length * 8 + 8, on: c.zone === id, info: id ? `Play this wave in ${ZONES.find(z => z.id === id)?.name}. A main boss is then always Eggman, not Shadow.` : 'The zone this wave normally is in.' }) + 2;
    x = row(PY + 140, 'GACHA');
    const balls: Array<[Ball | undefined, string]> = [[undefined, 'ANY'], ['rings', 'RING'], ['sonic', 'SON'], ['egg1', 'E1'], ['egg2', 'E2'], ['chao', 'CHAO'], ['egg3', 'E3']];
    for (const [b, l] of balls) x += this.btn(x, PY + 140, l, () => { c.ball = b; }, { on: c.ball === b, info: b ? `Toy Kingdom: ${BALL_INFO[b].name}, ${BALL_INFO[b].line}.` : 'Toy Kingdom: a random ball.' }) + 3;

  }

  private foeTab() {
    const c = this.cfg;
    // (de vuisten en Eggman in zijn cockpit zijn deel 2 en 3 van Super Egg Robo Z: los kunnen ze niet vechten)
    const ids = Object.keys(FIGHTERS).filter(i => !HEROES.includes(i) && !EXTRA_HEROES.includes(i) && !FIGHTERS[i].part && FIGHTERS[i].atlas !== 'hyperrobo');
    const cols = 14, cs = 24;
    ids.forEach((id, i) => {
      const d = FIGHTERS[id];
      const x = PX + 14 + (i % cols) * cs, y = PY + 8 + Math.floor(i / cols) * cs;
      const on = c.foe === id;
      const g = this.s.add.graphics();
      g.fillStyle(on ? KIT.gold : 0x000000).fillRoundedRect(x - 1, y - 1, 22, 22, 4);
      g.fillStyle(0x2a3a8a).fillRoundedRect(x, y, 20, 20, 3);
      this.body!.add(g);
      if (!this.icon(d.atlas, `${d.animPrefix}_idle_0`, x + 10, y + 10, 18)) this.body!.add(text(this.s, x + 10, y + 6, d.name.slice(0, 2), KIT.text, 8, '#000000', 3).setOrigin(0.5, 0));
      this.zone(x - 1, y - 1, 22, 22, () => { c.foe = on ? undefined : id; c.rival = false; c.rivalId = undefined; }, `${d.name.toUpperCase()}  (${d.type})${on ? '  NEXT' : ''}`, on);
    });
    const f = this.host.foe();
    const y = PY + 112;
    this.label(PX + 14, y + 3, 'NOW');
    let x = PX + 50;
    if (f && !f.fainted) {
      x += this.btn(x, y, 'HP 1', () => { f.hp = 1; }) + 3;
      x += this.btn(x, y, 'FULL HP', () => { f.hp = f.maxHp; }) + 3;
      this.btn(x, y, 'STUN 2', () => { f.stun = 2; });
    }
    this.btn(PX + PW - 100, PY + 116, 'START!', () => this.start(), { col: KIT.green, w: 86, h: 22, info: 'Close the menu and fight the picked enemy (wave from the WAVE tab).' });
  }

  private itemsTab() {
    let x = PX + 66;
    this.label(PX + 14, PY + 11, 'RINGS');
    this.label(PX + 14, PY + 24, `${this.host.rings()}`, KIT.textGold);
    for (const n of [100, 1000, 10000]) x += this.btn(x, PY + 8, `+${n}`, () => this.host.addRings(n)) + 3;
    this.btn(x, PY + 8, '0', () => this.host.addRings(-this.host.rings()));
    const bag = this.host.bag();
    Object.values(ITEMS).forEach((it, i) => {
      const y = PY + 36 + i * 16;
      this.label(PX + 14, y + 3, `${it.name.toUpperCase()}  x${bag[it.id] ?? 0}`, KIT.text);
      this.btn(PX + 170, y, '+1', () => this.host.setBag(it.id, (bag[it.id] ?? 0) + 1));
      this.btn(PX + 202, y, '-1', () => this.host.setBag(it.id, Math.max(0, (bag[it.id] ?? 0) - 1)));
    });
    const y = PY + 36 + Object.keys(ITEMS).length * 16 + 4;
    let x2 = PX + 14;
    x2 += this.btn(x2, y, 'ITEMS USED: 0', () => this.host.resetItemsUsed(), { info: 'Lets you use items again this fight.' }) + 3;
    x2 += this.btn(x2, y, 'GAUGE FULL', () => this.host.gauge(true), { col: KIT.blue }) + 3;
    this.btn(x2, y, 'GAUGE 0', () => this.host.gauge(false));
  }

  private cheatsTab() {
    const list: Array<[string, string, string]> = [
      ['3', 'WIN THIS WAVE', ''], ['4', 'HEAL + REVIVE TEAM', ''], ['7', 'KO ACTIVE', ''], ['2', 'TEAM +10 LEVELS', ''],
      ['1', 'FULL BOOST + GAUGE', ''], ['r', 'RELIC CHOICE (1 OF 2)', ''], ['e', 'EGGMAN RELIC CHOICE', ''], ['u', 'MOVE UPGRADE (1 OF 3)', ''], ['5', 'JUMP TO ZONE BOSS', ''], ['9', 'NEXT ZONE', ''],
    ];
    list.forEach(([k, label], i) => {
      const x = PX + 14 + (i % 2) * 172, y = PY + 8 + Math.floor(i / 2) * 22;
      this.btn(x, y, label, () => this.host.hotkey(k), { w: 164, info: `Hotkey ${k.toUpperCase()} in a fight.` });
    });
    this.btn(PX + 14, PY + 8 + 5 * 22, 'CLEAR ALL RELICS', () => { for (const id of [...this.host.relics()]) this.host.toggleRelic(id); }, { w: 164, col: 0x9a2a8a });
  }

  private start() { this.host.start({ ...this.cfg }); }
}
