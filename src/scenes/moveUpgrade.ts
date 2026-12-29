// ---------------------------------------------------------------------------
// Keuzescherm voor Move Upgrades: 2-3 kaarten met een nieuwe move, en onderin de oude en de nieuwe naast elkaar,
// zodat je precies ziet wat je inruilt.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { HERO_COLORS, KIT, bold, medallion, slant, text, titleBanner, centerIn } from './uiKit';
import { richText, RICH } from './richText';
import { costLabel, powerLabel } from '../data/moveLabels';
import { markHud } from './battleCamera';
import { audio } from '../audio';
import { onlyPicks } from '../controls';
import { moveTypeIcon, MOVES, type Fighter, type MoveDef } from '../data/fighters';
import { ROLE_LABEL, ALTS, altTier, type MoveUpgrade } from '../data/moveAlts';
import { TIER_COLOR, TIER_NAME } from '../data/rewards';

const W = 480, H = 270;

/** Geeft de gekozen upgrade, of undefined bij SKIP (of BACK). `wait` = zo lang telt een druk op Z nog niet. */
export function moveUpgradeScreen(s: Phaser.Scene, options: MoveUpgrade[], wait: number, skipLabel = 'SKIP'): { key: (k: string) => void; done: Promise<MoveUpgrade | undefined> } {
  const c = markHud(s.add.container(0, 0).setDepth(60));
  c.add(s.add.rectangle(0, 0, W, H, 0x05061a, 0.82).setOrigin(0).setInteractive());
  const ban = titleBanner(s, 'NEW MOVE', KIT.gold, KIT.goldDark);
  c.add([ban.g, ban.t]);
  c.add(text(s, W - 10, 12, options.length > 1 ? 'PICK A MOVE TO LEARN' : 'LEARN THIS MOVE?', KIT.textGold, 8, '#000000', 3).setOrigin(1, 0));
  c.add(text(s, W - 10, 25, 'IT REPLACES THE OLD ONE', '#ffffff', 8, '#000000', 3).setOrigin(1, 0));

  let resolve!: (u: MoveUpgrade | undefined) => void;
  const done = new Promise<MoveUpgrade | undefined>(r => { resolve = r; });
  const readyAt = performance.now() + wait;
  const n = options.length, SKIP = n;
  let sel = 0, picked = false;
  const cw = 136, ch = 96, gap = 152, y0 = 58;

  // ---- de kaarten: wie, de nieuwe move, welke hij vervangt en wat voor soort verandering het is
  const cards = options.map((u, i) => {
    const m = MOVES[u.to], [top, bottom] = HERO_COLORS[u.f.def.id] ?? [KIT.blue, KIT.blueDark];
    const k = s.add.container(W / 2 + (i - (n - 1) / 2) * gap, y0);
    const on = s.add.graphics().setVisible(false);
    slant(on, -cw / 2 - 5, -4, cw + 10, ch + 8, 8, KIT.gold);
    const g = s.add.graphics();
    bold(g, -cw / 2, 0, cw, ch, top, bottom, 8);
    medallion(g, 6, 24, 14);
    const head = s.add.image(6, 24, 'ui', `head_${u.f.def.id}`);
    // naambalk
    bold(g, -cw / 2 - 1, 43, cw + 6, 16, KIT.paper, KIT.paperDark, 4);
    const ink = Phaser.Display.Color.ValueToColor(top);
    const name = centerIn(text(s, 0, 0, m.name.toUpperCase(), ink.clone().darken(ink.v > 0.8 ? 40 : 10).rgba, 8, '#ffffff', 3), -cw / 2 - 1, 43, cw + 6, 16, 4);
    const [role, roleCol] = ROLE_LABEL[ALTS[u.to].role];
    const kind = text(s, 3, 64, role, roleCol, 8, '#000000', 3).setOrigin(0.5, 0);
    // de oude move die hij vervangt: gedimd
    const old = text(s, 2, 79, MOVES[u.from].name.toUpperCase(), '#b4bce4', 8, '#000000', 3).setOrigin(0.5, 0);
    // tabje met de zeldzaamheid
    const tier = altTier(u.to), tc = TIER_COLOR[tier];
    const tab = s.add.graphics(), tt = text(s, 8, -5, TIER_NAME[tier], KIT.text, 8, '#000000', 3).setOrigin(0.5, 0);
    const tx = Math.round(8 - tt.width / 2 - 11);
    bold(tab, tx, -9, tt.width + 18, 15, tc, Phaser.Display.Color.ValueToColor(tc).darken(40).color, 5);
    centerIn(tt, tx, -9, tt.width + 18, 15, 5);
    k.add([on, g, head, name, kind, old, tab, tt]);
    k.setSize(cw, ch * 2).setInteractive(new Phaser.Geom.Rectangle(0, ch, cw, ch), Phaser.Geom.Rectangle.Contains);
    k.on('pointerover', () => { if (sel !== i) { sel = i; audio.sfx('cursormove'); draw(); } });
    k.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (onlyPicks(p, sel === i)) { sel = i; audio.sfx('cursormove'); draw(); return; }
      sel = i; draw(); pick();
    });
    c.add(k);
    return { k, on };
  });

  // ---- onderin: NOW tegenover NEW
  const cmp = s.add.container(0, 0);
  c.add(cmp);
  const side = (m: MoveDef, label: string, x: number, w: number, colors: [number, number], f: Fighter, fresh: boolean) => {
    const spinGain = f.def.spinGain;
    const y = 168, h = 77;
    cmp.add(bold(s.add.graphics(), x, y, w, h, colors[0], colors[1], 8));
    const tab = s.add.graphics(), tl = text(s, x + 26, y - 6, label, fresh ? KIT.textGold : '#c8d0f0', 8, '#000000', 3);
    bold(tab, x + 16, y - 10, tl.width + 20, 15, fresh ? 0xb06a00 : 0x3a4470, fresh ? 0x5a3000 : 0x161c3a, 5);
    centerIn(tl, x + 16, y - 10, tl.width + 20, 15, 5);
    cmp.add([tab, tl]);
    const nm = text(s, x + 18, y + 11, m.name.toUpperCase(), '#ffffff', 8, '#000000', 3), type = moveTypeIcon(f, m);
    cmp.add(nm);
    if (type) cmp.add(s.add.image(nm.x + nm.width + 6, y + 14, `type_${type}`).setOrigin(0, 0.5));
    cmp.add(text(s, x + 17, y + 23, `${powerLabel(m, f)}  ${costLabel(m, spinGain)}`, RICH.num, 8, '#000000', 3));
    richText(s, x + 15, y + 36, m.info ?? m.desc, Math.floor((w - 24) / 8), 10, '#ffffff', cmp, undefined, '#000000');
  };
  const skip = s.add.container(W / 2, 253);
  const sg = s.add.graphics(), so = s.add.graphics().setVisible(false);
  slant(so, -41, -3, 82, 20, 6, KIT.gold);
  bold(sg, -36, 0, 72, 14, KIT.red, KIT.redDark, 5);
  skip.add([so, sg, text(s, 3, 2, skipLabel, KIT.text, 8, '#000000', 3).setOrigin(0.5, 0)]);
  skip.setSize(80, 34).setInteractive(new Phaser.Geom.Rectangle(-14, 10, 108, 30), Phaser.Geom.Rectangle.Contains);
  skip.on('pointerover', () => { if (sel !== SKIP) { sel = SKIP; audio.sfx('cursormove'); draw(); } });
  skip.on('pointerdown', () => { sel = SKIP; draw(); pick(); });
  c.add(skip);

  const draw = () => {
    cards.forEach((cd, i) => { cd.on.setVisible(i === sel); cd.k.setY(y0 - (i === sel ? 3 : 0)); });
    so.setVisible(sel === SKIP);
    cmp.removeAll(true);
    const u = options[sel];
    if (!u) {
      cmp.add(bold(s.add.graphics(), 100, 180, 272, 44, KIT.blue, KIT.blueDark, 8));
      richText(s, 122, 192, 'Keep your moves as they are.', 30, 11, '#ffffff', cmp, undefined, '#000000');
      return;
    }
    side(MOVES[u.from], 'NOW', 8, 220, [0x38447a, 0x141a38], u.f, false);
    side(MOVES[u.to], 'NEW', 244, 220, HERO_COLORS[u.f.def.id] ?? [KIT.blue, KIT.blueDark], u.f, true);
    cmp.add(text(s, 240, 198, '>', KIT.textGold, 16, '#000000', 5).setOrigin(0.5, 0));
  };
  const pick = () => {
    if (picked || performance.now() < readyAt) return;
    picked = true;
    audio.sfx(sel === SKIP ? 'back' : 'confirm2');
    s.tweens.add({ targets: c, alpha: 0, delay: sel === SKIP ? 0 : 160, duration: 180, onComplete: () => { c.destroy(); resolve(options[sel]); } });
  };
  const key = (k: string) => {
    if (picked) return;
    const go = (to: number) => { if (to !== sel) { sel = to; audio.sfx('cursormove'); draw(); } };
    if (['arrowleft', 'a'].includes(k)) go(sel === SKIP ? n - 1 : (sel + n - 1) % n);
    else if (['arrowright', 'd'].includes(k)) go(sel === SKIP ? 0 : (sel + 1) % n);
    else if (n === 1 && ['x', 'escape', 'backspace'].includes(k)) { sel = SKIP; draw(); pick(); }
    else if (['arrowdown', 's', 'x', 'escape', 'backspace'].includes(k)) go(SKIP);
    else if (['arrowup', 'w'].includes(k)) go(sel === SKIP ? Math.floor(n / 2) : sel);
    else if (['z', 'enter', ' '].includes(k)) pick();
  };
  draw();
  c.setAlpha(0);
  s.tweens.add({ targets: c, alpha: 1, duration: 180 });
  return { key, done };
}
