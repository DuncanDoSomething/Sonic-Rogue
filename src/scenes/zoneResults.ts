// De zone-uitslag als je de Sonic Factory in komt: "SONIC GOT THROUGH" uit Sonic Advance 2, de rank van elke wave,
// RANK BONUS + RING BANK die optellen in TOTAL (zoals de tally aan het eind van een Sonic-act), en de zone-rank.
// Ontwerp: docs/design/rings.md (Duncans keuzes, 19 dec 2026). Sprites: atlas 'rankfx' (tools/build_rankfx.py).
import Phaser from 'phaser';
import { audio } from '../audio';
import { RING_BANK, type Rank, type ZonePay } from '../data/ranks';
import { markHud } from './battleCamera';
import { KIT, bold, centerIn, slant, text } from './uiKit';

const W = 480, H = 270;
/** namen die Sonic Advance 2 in kleur heeft; de rest in de witte SA2-letters */
const SA2_NAMES = new Set(['sonic', 'cream', 'tails', 'knuckles', 'amy']);

export interface ZoneResultsData {
  /** wie er voorop loopt (de naam in de titel) */
  leader: string;
  zoneName: string;
  firstWave: number;
  ranks: Rank[];
  pay: ZonePay;
  /**
   * Wat de rank bonus vermenigvuldigt (WILD x1.5, Shovel Claw, Light Shield): tabjes bovenop de RANK BONUS-regel, in hun eigen kleur.
   * `short` is de korte naam, voor als ze met de lange namen niet naast elkaar passen.
   */
  mults: Array<{ label: string; short: string; top: number; bottom: number }>;
}

const t8 = (s: Phaser.Scene, v: string, c = '#ffffff') => text(s, 0, 0, v, c, 8, '#000000', 3);

/** Een woord in een SA2-lettertype (y = geel van TIME BONUS, w = wit); geeft de x achter het woord. */
function sa2Word(s: Phaser.Scene, c: Phaser.GameObjects.Container, x: number, y: number, word: string, font: 'y' | 'w' = 'y') {
  const tex = s.textures.get('rankfx');
  let cx = x;
  for (const ch of word.toUpperCase()) {
    if (ch === ' ') { cx += font === 'y' ? 6 : 8; continue; }
    if (!tex.has(`${font}_${ch}`)) continue;
    const im = s.add.image(cx, y, 'rankfx', `${font}_${ch}`).setOrigin(0);
    c.add(im);
    cx += im.width + (font === 'y' ? 2 : 1);
  }
  return cx;
}
/** Hoe breed een woord in de SA2-letters wordt (zonder het te tekenen). */
function sa2Width(s: Phaser.Scene, word: string, font: 'y' | 'w' = 'y') {
  const tex = s.textures.get('rankfx');
  let w = 0;
  for (const ch of word.toUpperCase()) {
    if (ch === ' ') { w += font === 'y' ? 6 : 8; continue; }
    if (tex.has(`${font}_${ch}`)) w += tex.get(`${font}_${ch}`).width + (font === 'y' ? 2 : 1);
  }
  return Math.max(0, w - (font === 'y' ? 2 : 1));
}

/** Een getal in Rush-cijfers, rechts uitgelijnd op `right`. */
function digits(s: Phaser.Scene, c: Phaser.GameObjects.Container, right: number, top: number, n: number) {
  let x = right;
  for (const ch of String(Math.max(0, Math.round(n))).split('').reverse()) {
    const d = s.add.image(x, top, 'rankfx', `rd${ch}`).setOrigin(1, 0);
    c.add(d);
    x -= d.width + 1;
  }
}

/** Laat de uitslag zien en wacht op Z (of een tik). Z tijdens het tellen springt naar het eind. */
export function zoneResults(s: Phaser.Scene, d: ZoneResultsData): Promise<void> {
  // (de naam: zodat de e2e-tests weten dat de uitslag in beeld staat)
  const c = markHud(s.add.container(0, 0).setDepth(70)).setAlpha(0).setName('zoneResults');
  c.add(s.add.rectangle(0, 0, W, H, 0x000010, 0.92).setOrigin(0).setInteractive());
  const bg = s.add.graphics();
  slant(bg, -40, 112, W + 80, 72, 40, 0x10207a, 0x081040, 0.8);
  slant(bg, -40, 186, W + 80, 6, 6, KIT.gold, KIT.goldDark, 0.9);
  c.add(bg);

  // titel: NAAM GOT THROUGH, met de onderkanten op één lijn
  const title = s.add.container(-W, 0);
  c.add(title);
  let x = 20;
  if (SA2_NAMES.has(d.leader)) {
    const n = s.add.image(x, 32, 'rankfx', `name_${d.leader}`).setOrigin(0, 1);
    title.add(n);
    x += n.width + 6;
  } else x = sa2Word(s, title, x, 18, d.leader, 'w') + 7;
  title.add(s.add.image(x, 32, 'rankfx', 'got_through').setOrigin(0, 1));
  const lastWave = d.firstWave + d.ranks.length - 1;
  const sub = t8(s, d.zoneName.toUpperCase()).setPosition(22, 40).setAlpha(0);
  const subW = t8(s, `WAVES ${d.firstWave}-${lastWave}`, '#8a94c8').setPosition(30 + sub.width, 40).setAlpha(0);
  c.add([sub, subW]);

  // de waves: een rank-letter per wave, met het nummer eronder. SS is breder: passen ze niet meer in de rij, dan schuiven ze
  // een stukje over elkaar (zoals een waaier kaarten), zodat ze nooit onder ZONE RANK en de grote letter lopen
  const ROW_W = 310, widths = d.ranks.map(r => s.textures.getFrame('rankfx', `rank_${r}`).width);
  const gap = d.ranks.length > 1 ? Math.min(3, Math.floor((ROW_W - widths.reduce((a, b) => a + b, 0)) / (d.ranks.length - 1))) : 3;
  let left = 20;
  const icons = d.ranks.map((r, i) => {
    const iw = widths[i], cx = left + iw / 2;
    left += iw + gap;
    const im = s.add.image(cx, 70, 'rankfx', `rank_${r}`).setScale(0);
    const nr = centerIn(t8(s, String(d.firstWave + i), '#8a94c8'), cx - 12, 86, 24, 10).setAlpha(0);
    c.add([im, nr]);
    return [im, nr] as const;
  });

  // de tally: drie regels (SA2-letters), bedragen in Rush-cijfers
  const lines: Phaser.GameObjects.Container[] = [];
  const nums: Phaser.GameObjects.Container[] = [];
  const row = (y: number, dx: number, label: string, note: string, gold = false) => {
    const l = s.add.container(-W, 0);
    const g = s.add.graphics();
    slant(g, 28 - dx - 1, y - 1, 292, 20, 8, KIT.ink);
    slant(g, 28 - dx, y, 290, 18, 8, gold ? 0x3a3a10 : 0x1c2a8a, gold ? 0x141400 : 0x0c1450);
    l.add(g);
    const end = sa2Word(s, l, 28 - dx + 14, y + 3, label);
    if (note) l.add(centerIn(t8(s, note, '#9aa8e0'), end + 8, y, note.length * 8, 18));
    const n = s.add.container(0, 0);
    l.add(n);
    c.add(l);
    lines.push(l);
    nums.push(n);
  };
  row(118, 0, 'RANK BONUS', `${d.pay.points} PTS`);
  // (wat de Ring Bank is, in de regel zelf: 10% van wat je meebracht; op het maximum MAX 100)
  const pct = `${Math.round(RING_BANK.rate * 100)}%`;
  row(140, 4, 'RING BANK', d.pay.carried * RING_BANK.rate > RING_BANK.max ? `${pct}, MAX ${RING_BANK.max}` : `${pct} OF ${d.pay.carried}`);
  row(162, 8, 'TOTAL', '', true);
  // de vermenigvuldigers: tabjes op de rechterkant van de RANK BONUS-regel, boven het bedrag (Duncan, 20 dec 2026: "x1.5 WILD" stond
  // eerst in de regel zelf en liep over de cijfers). Passen de lange namen niet naast elkaar, dan de korte
  const TAB_RIGHT = 312, TAB_ROOM = 284;
  const tabW = (label: string) => label.length * 8 + 12;
  const long = d.mults.reduce((n, m) => n + tabW(m.label) + 3, 0) <= TAB_ROOM;
  let tabRight = TAB_RIGHT;
  for (const m of [...d.mults].reverse()) {
    const t = t8(s, long ? m.label : m.short);
    const w = Math.ceil(t.width) + 12, g = s.add.graphics();
    bold(g, tabRight - w, 105, w, 13, m.top, m.bottom, 5);
    lines[0].add([g, centerIn(t, tabRight - w, 105, w, 13, 5)]);
    tabRight -= w + 3;
  }
  const show = (bonus: number, bank: number, total: number) => {
    nums.forEach(n => n.removeAll(true));
    digits(s, nums[0], 304, 121, bonus);
    digits(s, nums[1], 300, 143, bank);
    digits(s, nums[2], 296, 165, total);
  };
  show(d.pay.bonus, d.pay.bank, 0);

  // de zone-rank rechts
  const zr = s.add.container(0, 0).setAlpha(0);
  sa2Word(s, zr, 392 - Math.round(sa2Width(s, 'ZONE RANK') / 2), 62, 'ZONE RANK');
  const big = s.add.image(392, 126, 'rankfx', `rank_${d.pay.letter}`).setScale(3);
  zr.add(big);
  c.add(zr);

  // CONTINUE zoals in het pauzemenu van Sonic Rush, met de Z ervoor
  const cont = s.add.container(0, 0).setAlpha(0);
  cont.add([s.add.image(396, 222, 'rankfx', 'bracket_top').setOrigin(0), s.add.image(401, 226, 'rankfx', 'continue_on').setOrigin(0),
    s.add.image(396, 237, 'rankfx', 'bracket_bottom').setOrigin(0)]);
  const k = s.add.graphics();
  bold(k, 372, 224, 20, 16, KIT.gold, KIT.goldDark, 4);
  cont.add([k, centerIn(t8(s, 'Z'), 372, 224, 20, 16, 4)]);
  c.add(cont);

  return new Promise(res => {
    let stage: 'count' | 'done' = 'count';
    const timers: Phaser.Time.TimerEvent[] = [];
    const after = (ms: number, f: () => void) => timers.push(s.time.delayedCall(ms, f));
    let counter: Phaser.Tweens.Tween | undefined;
    const finish = () => {
      if (stage === 'done') return;
      stage = 'done';
      timers.forEach(t => t.remove());
      counter?.stop();
      title.x = 0; sub.setAlpha(1); subW.setAlpha(1);
      icons.forEach(([im, nr]) => { im.setScale(1); nr.setAlpha(1); });
      lines.forEach(l => { l.x = 0; });
      show(0, 0, d.pay.total);
      zr.setAlpha(1); big.setScale(3);
      cont.setAlpha(1);
    };
    const close = () => {
      s.input.keyboard?.off('keydown', onKey);
      s.tweens.add({ targets: c, alpha: 0, duration: 160, onComplete: () => { c.destroy(); res(); } });
    };
    const next = () => {
      if (stage === 'count') { finish(); audio.sfx('countdone', { volume: 0.5 }); return; }
      audio.sfx('confirm');
      close();
    };
    const onKey = (e: KeyboardEvent) => { if (['z', 'enter', ' '].includes(e.key.toLowerCase())) next(); };
    s.input.keyboard?.on('keydown', onKey);
    (c.list[0] as Phaser.GameObjects.Rectangle).on('pointerdown', next);

    // de volgorde: binnenkomen, de waves, de regels, tellen, de grote letter
    s.tweens.add({ targets: c, alpha: 1, duration: 150 });
    s.tweens.add({ targets: title, x: 0, duration: 220, ease: 'Cubic.Out' });
    after(160, () => { sub.setAlpha(1); subW.setAlpha(1); });
    icons.forEach(([im, nr], i) => after(260 + i * 70, () => {
      audio.sfx('cursormove', { volume: 0.35 });
      s.tweens.add({ targets: im, scale: 1, duration: 140, ease: 'Back.Out' });
      nr.setAlpha(1);
    }));
    const t0 = 300 + d.ranks.length * 70;
    lines.forEach((l, i) => after(t0 + i * 110, () => s.tweens.add({ targets: l, x: 0, duration: 200, ease: 'Cubic.Out' })));
    after(t0 + 520, () => {
      const total = d.pay.bonus + d.pay.bank;
      let ticks = 0;
      counter = s.tweens.addCounter({
        from: 0, to: 1, duration: Math.min(1400, 400 + total * 2), onUpdate: tw => {
          const v = tw.getValue() ?? 0;
          show(d.pay.bonus * (1 - v), d.pay.bank * (1 - v), total * v);
          if (++ticks % 4 === 0) audio.sfx('timer', { volume: 0.25 });
        },
        onComplete: () => {
          audio.sfx('countdone', { volume: 0.5 });
          zr.setAlpha(1);
          big.setScale(4.5);
          s.tweens.add({ targets: big, scale: 3, duration: 200, ease: 'Back.Out' });
          audio.sfx(d.pay.letter === 'S' || d.pay.letter === 'SS' ? 'relicget' : 'ringchime', { volume: 0.55 });
          s.tweens.add({ targets: cont, alpha: 1, duration: 200 });
          stage = 'done';
        },
      });
    });
  });
}
