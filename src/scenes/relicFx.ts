// ---------------------------------------------------------------------------
// Grote relic-momenten: de Ancient Light-houding (2 Heroes-kaarten) en de Mimic Chip-cut-in.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { KIT, bold, slant, text, titleBanner, bottomBar, medallion } from './uiKit';
import { markHud } from './battleCamera';
import { audio } from '../audio';

const W = 480, H = 270;

/** Ancient Light: kies Attack (ATK +3) of Defend (DEF +3) op twee grote kaarten. Geeft 0 (attack) of 1 (defend). */
export function stanceCards(s: Phaser.Scene, fight: string, wait: number): { key: (k: string) => void; done: Promise<number> } {
  const c = markHud(s.add.container(0, 0).setDepth(60));
  c.add(s.add.rectangle(0, 0, W, H, 0x05061a, 0.78).setOrigin(0).setInteractive());
  const ban = titleBanner(s, 'STANCE', KIT.gold, KIT.goldDark);
  c.add([ban.g, ban.t]);
  c.add(text(s, W - 12, 14, 'ANCIENT LIGHT', KIT.textGold, 8, '#000000', 3).setOrigin(1, 0));
  c.add(text(s, W - 12, 26, fight, '#ff8a7a', 8, '#000000', 3).setOrigin(1, 0));
  const defs: Array<[string, string, number, number, string, string, string]> = [
    ['ATTACK', 'ATK +3', KIT.red, KIT.redDark, '#c02a20', 'Hit harder:', 'ATK +3 this fight'],
    ['DEFEND', 'DEF +3', KIT.blue, KIT.blueDark, '#1a4ad8', 'Take less:', 'DEF +3 this fight'],
  ];
  const cw = 168, ch = 162, gap = 34, x0 = (W - (2 * cw + gap)) / 2 - 8, y0 = 58;
  let sel = 0;
  let resolve!: (n: number) => void;
  const done = new Promise<number>(r => { resolve = r; });
  const readyAt = performance.now() + wait;
  let picked = false;
  const cards = defs.map(([name, stat, top, bottom, ink, l1, l2], i) => {
    const k = s.add.container(x0 + i * (cw + gap), y0);
    const frame = s.add.graphics();
    const med = s.add.graphics();
    const ic = s.add.image(cw / 2 + 10, 50, 'ui', 'sparkle_1').setScale(2.2);
    const st = text(s, cw / 2 + 10, 66, stat, ink, 8, '#ffffff', 3).setOrigin(0.5, 0);
    const nb = s.add.graphics();
    bold(nb, 14, 104, cw - 8, 22, KIT.paper, KIT.paperDark, 8);
    const nt = text(s, cw / 2 + 10, 110, name, ink, 8, '#ffffff', 3).setOrigin(0.5, 0).setScale(1.25);
    const d1 = text(s, cw / 2 + 6, 134, l1, KIT.text, 8, '#000000', 3).setOrigin(0.5, 0);
    const d2 = text(s, cw / 2 + 4, 147, l2, KIT.textGold, 8, '#000000', 3).setOrigin(0.5, 0);
    const hit = s.add.zone(0, 0, cw + 20, ch).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => { if (sel !== i) { sel = i; audio.sfx('cursormove'); draw(); } });
    hit.on('pointerdown', () => { sel = i; pick(); });
    k.add([frame, med, ic, st, nb, nt, d1, d2, hit]);
    c.add(k);
    k.setAlpha(0); k.y = y0 + 30;
    s.tweens.add({ targets: k, y: y0, alpha: 1, duration: 220, delay: i * 70, ease: 'Back.easeOut' });
    return { k, frame, med, top, bottom };
  });
  const draw = () => cards.forEach((cd, i) => {
    const on = i === sel;
    cd.frame.clear();
    slant(cd.frame, -3, -3, cw + 6, ch + 6, 20, on ? KIT.gold : KIT.ink);
    slant(cd.frame, 0, 0, cw, ch, 20, cd.top, cd.bottom);
    cd.frame.fillStyle(0xffffff, 0.08);
    for (let x = 0; x < cw + 20; x += 12) cd.frame.fillTriangle(x + 20, 0, x + 26, 0, x + 6, ch);
    cd.frame.fillStyle(0xffffff, 0.3).fillRect(21, 1, cw - 4, 1);
    cd.med.clear();
    medallion(cd.med, cw / 2 + 10, 58, 34, on);
    (cd.k.getData('lift') as Phaser.Tweens.Tween | undefined)?.stop();
    cd.k.setData('lift', s.tweens.add({ targets: cd.k, y: y0 - (on ? 8 : 0), alpha: on ? 1 : 0.75, duration: 120, ease: 'Cubic.easeOut' }));
  });
  const bar = bottomBar(s, '> PICK A STANCE', '< > CHOOSE   Z PICK', 232);
  c.add([bar.g, bar.l, bar.r]);
  draw();
  audio.sfx('whoosh', { volume: 0.35 });
  const pick = () => {
    if (picked || performance.now() < readyAt) return;
    picked = true;
    audio.sfx('confirm');
    const cd = cards[sel];
    s.tweens.add({ targets: cd.k, scale: 1.06, duration: 120, yoyo: true });
    s.tweens.add({ targets: c, alpha: 0, delay: 260, duration: 200, onComplete: () => { c.destroy(); resolve(sel); } });
  };
  const key = (k: string) => {
    if (picked) return;
    if (['arrowleft', 'a', 'arrowright', 'd', 'arrowup', 'arrowdown', 'w', 's'].includes(k)) { sel = 1 - sel; audio.sfx('cursormove'); draw(); }
    else if (['z', 'enter', ' '].includes(k)) pick();
  };
  return { key, done };
}

/** Mimic Chip: paarse cut-in-balk over het midden met de gekopieerde traits. */
export async function mimicCutIn(s: Phaser.Scene, traits: string[], icon: (x: number, y: number) => Phaser.GameObjects.Image, timeScale = 1) {
  const c = markHud(s.add.container(W, 0).setDepth(55));
  const g = s.add.graphics();
  const y = 92, h = 54, purple: [number, number] = [0x9a4ae0, 0x3a1470];
  const dim = s.add.rectangle(-W, 0, W, H, 0x000000, 0.35).setOrigin(0);
  bold(g, -20, y, W + 40, h, purple[0], purple[1], 16);
  g.fillStyle(0xffffff, 0.12);
  for (let x = -20; x < W + 40; x += 14) g.fillTriangle(x + 16, y, x + 22, y, x + 2, y + h);
  const title = text(s, W / 2, y + 8, 'MIMIC CHIP!', KIT.text, 8, '#2a0a50', 4).setOrigin(0.5, 0).setScale(2);
  const sub = text(s, W / 2, y + 34, `YOUR TEAM COPIED: ${traits.join(' + ')}`, '#e0b0ff', 8, '#000000', 3).setOrigin(0.5, 0);
  if (sub.width > W - 90) sub.setText(`COPIED: ${traits.join(' + ')}`);
  c.add([dim, g, icon(46, y + h / 2), title, sub]);
  // het dim-vlak staat los van de balk (die schuift in), dus apart in beeld zetten
  dim.setPosition(-W, 0);
  audio.sfx('whoosh', { volume: 0.5 });
  await new Promise<void>(r => s.tweens.add({ targets: c, x: 0, duration: 260 * timeScale, ease: 'Back.easeOut', onComplete: () => r() }));
  dim.setPosition(0, 0);
  await new Promise<void>(r => s.time.delayedCall(1300 * timeScale, () => r()));
  await new Promise<void>(r => s.tweens.add({ targets: c, x: -W, duration: 220 * timeScale, ease: 'Cubic.easeIn', onComplete: () => r() }));
  c.destroy();
}
