// ---------------------------------------------------------------------------
// Overzicht van een character: type, passive, moves en ultimate.
// Gebruikt in character select (C of I) en midden in een run (I in het gevecht, met tabjes voor je team).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { richLine } from './richText';
import { BACK, keyBar, liveText } from './keyBar';
import { by } from '../controls';
import { moveTypeIcon, type FighterType, BOSS_HEROES, CHAIN_MAX, FIGHTERS, Fighter, MAX_BOOST, MAX_DEBRIS, MOVES, SPEED_POWER, ULTIMATE_LEVEL, fusionOf, polishStep, type MoveDef } from '../data/fighters';
import { HERO_COLORS, KIT, bold, boldBar, bottomBar, medallion, slab, slant, text, centerIn } from './uiKit';

const W = 480;
const H = 270;

export interface InfoOptions {
  /** het echte character uit je team: dan ook zijn level (en of hij KO is) */
  fighter?: Fighter;
  /** nog op slot: alleen "???" */
  locked?: boolean;
  /** tabjes met hoofdjes bovenin (je team), `index` is de geselecteerde */
  tabs?: { ids: string[]; index: number; fainted?: boolean[]; onPick?: (i: number) => void };
  /** links/rechts gaat naar een ander ("TEAMMATE", "CHARACTER") */
  others?: string;
  onClose: () => void;
  /** welke regel geselecteerd is (passive, moves, ultimate); blijft staan als je van teammate wisselt */
  row?: number;
}

/** Het overzicht, plus pijltjes omhoog/omlaag door de regels. */
export type InfoView = Phaser.GameObjects.Container & { row: number; moveRow(d: number): void };

export function wrap(text: string, n: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/** "PWR 55", "PWR 50-150", "HEAL 30%" ... */
export function powerLabel(m: MoveDef, f?: Fighter) {
  const s = plainPower(m), add = f && m.power > 0 ? (f.polish[m.id] ?? 0) * polishStep(m) : 0, k = f ? fusionOf(f, m) : 1;
  // (Move Polish en Chaos Fusion tellen mee in het getal)
  if (!(add || k > 1) || !s.startsWith('PWR')) return s;
  const [pw, hits] = s.split(' x');
  return pw.replace(/(PWR |\/|-)(\d+)/g, (_all, a, n) => `${a}${Math.round((Number(n) + add) * k)}`) + (hits ? ` x${hits}` : '');
}
/** Hoe vaak een multi-hit slaat ("2-5", "3"); Homing Chain 1 tot CHAIN_MAX. */
export const hitsLabel = (m: MoveDef) => m.chain ? `1-${CHAIN_MAX}` : `${m.hits ?? '2-5'}`;
function plainPower(m: MoveDef) {
  if (m.teamHeal) return `HEAL ${Math.round(m.teamHeal * 100)}%`;
  if (m.heal) return `HEAL ${Math.round(m.heal * 100)}%`;
  if (m.boostAll) return `PWR ${m.boostAll.base + m.boostAll.per * m.boostAll.min}-${m.boostAll.base + m.boostAll.per * MAX_BOOST}`;
  if (m.multiHit && m.scaling !== 'speed') return `PWR ${m.power} x${hitsLabel(m)}`;
  if (m.perDebuff) return `PWR ${m.power}+`;
  if (m.perDebris) return `PWR ${m.power}-${m.power + m.perDebris * (m.throwMax ?? MAX_DEBRIS)}`;
  if (m.debuffDouble || m.thunder) return `PWR ${m.power}/${m.power * 2}`;
  if (m.boostRange) return 'STATUS';
  if (m.power === 0) return 'STATUS';
  if (m.scaling === 'speed') { const t = m.speedTable ?? SPEED_POWER; return `PWR ${t[t.length - 1][1]}-${t[0][1]}${m.multiHit ? ` x${hitsLabel(m)}` : ''}`; }
  if (m.scaling === 'stages' || m.scaling === 'atk') return `PWR ${m.power}+`;
  return `PWR ${m.power}`;
}

/** "+1 BOOST" voor gratis moves, anders wat hij kost. */
export function costLabel(m: MoveDef, spinGain?: number) {
  if (m.boostRange) return m.boostRange[0] === m.boostRange[1] ? 'FULL BOOST' : `+${m.boostRange[0]}-${m.boostRange[1]} BOOST`;
  if (m.boostAll) return 'ALL BOOST';
  if (!m.cost) return `+${m.id === 'spinAttack' && spinGain ? spinGain : m.boostGain ?? 0} BOOST`;
  return m.cost >= MAX_BOOST ? 'ALL BOOST' : `${m.cost} BOOST`;
}

/**
 * Bouwt het overzicht als één container (bovenop alles), in Sonic Heroes-stijl: links een grote schuine kaart in de
 * kleur van het character met hem erin, zijn naam, level, type en stats; rechts de passive, moves en ultimate als
 * schuine vlakken (gekozen = goud) en daaronder de volledige uitleg van de regel waar je cursor (of muis) op staat.
 */
export function buildCharacterInfo(scene: Phaser.Scene, id: string, o: InfoOptions): InfoView {
  const def = FIGHTERS[id];
  const c = scene.add.container(0, 0).setDepth(50) as InfoView;
  c.row = 0;
  c.moveRow = () => {};
  c.add(scene.add.rectangle(0, 0, W, H, 0x05061a, 0.82).setOrigin(0).setInteractive().on('pointerdown', o.onClose));
  const f = o.fighter;
  const locked = !def || !!o.locked;
  const [c1, c2] = locked ? [0x3a3a4a, 0x101018] : HERO_COLORS[id] ?? [KIT.blue, KIT.blueDark];

  // ---- links: de kaart
  const CX = 8, CY = 8, CW = 150, CH = 228, CL = 18;
  const g = scene.add.graphics();
  bold(g, CX, CY, CW, CH, c1, c2, CL);
  // (klikken naast de kaarten sluit; op de kaarten zelf niet)
  c.add([scene.add.zone(0, 0, W, 240).setOrigin(0).setInteractive(), g]);
  // tabjes: hoofdjes van je team in medaillons bovenop de kaart
  if (o.tabs) {
    o.tabs.ids.forEach((tid, i) => {
      const hx = CX + CL + 22 + i * 32, hy = CY + 18, sel = i === o.tabs!.index;
      const mg = scene.add.graphics();
      medallion(mg, hx, hy, 11, sel, o.tabs!.fainted?.[i] && !sel ? 0x8088a0 : undefined);
      const head = scene.add.image(hx, hy, 'ui', `head_${tid}`);
      if (o.tabs!.fainted?.[i]) head.setTint(0x30344a);
      const hit = scene.add.zone(hx, hy, 32, 32).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => o.tabs!.onPick?.(i));
      c.add([mg, head, hit]);
    });
  }
  const sx = CX + CL / 2 + CW / 2;
  if (def) {
    const spr = scene.add.sprite(sx, CY + 129, def.atlas).setOrigin(0.5, 1).setScale(def.scale * 1.3).setFlipX(true);
    spr.play(new Fighter(id, f?.level ?? 1).anim(f?.fainted ? 'hurt' : 'idle'));
    if (locked) spr.setTintFill(0x000000);
    else if (f?.fainted) spr.setTint(0x6a7090);
    c.add(spr);
  }
  const nb = scene.add.graphics();
  // naambalk: witte Heroes-plaat met de naam in de kleur van het character (geen zwarte balken)
  bold(nb, CX + 2, CY + 132, CW + 6, 18, KIT.paper, KIT.paperDark, 6);
  c.add(nb);
  const nameCol = locked ? '#e8443a' : Phaser.Display.Color.ValueToColor((HERO_COLORS[def.id] ?? [KIT.blue])[0]).darken(15).rgba;
  c.add(centerIn(text(scene, 0, 0, locked ? '???' : def.name.toUpperCase(), nameCol, 8, '#ffffff', 3), CX + 2, CY + 132, CW + 6, 18, 6));
  if (!locked) {
    c.add(text(scene, sx, CY + 156, `${f ? `LV ${f.level}  ` : ''}${def.type.toUpperCase()}`, KIT.textGold, 8, '#000000', 3).setOrigin(0.5, 0));
    // stats: echte waarden van je teamgenoot, of de basis (level 1) in character select
    const st: Array<[string, number, number]> = f
      ? [['HP', f.maxHp, 0x4ade5a], ['ATK', f.atk, KIT.red], ['DEF', f.dfn, 0x3a9aff], ['SPD', f.spd, KIT.gold]]
      : [['HP', def.base.hp, 0x4ade5a], ['ATK', def.base.atk, KIT.red], ['DEF', def.base.def, 0x3a9aff], ['SPD', def.base.spd, KIT.gold]];
    const top = Math.max(...st.map(x => x[1])) * 1.1;
    const sg = scene.add.graphics();
    c.add(sg);
    st.forEach(([k, v, col], i) => {
      const y = CY + 174 + i * 13;
      const lx = CX + 14 - Math.round((y - CY) * CL / CH) + CL;
      c.add(text(scene, lx, y, k, KIT.text, 8, '#000000', 3));
      boldBar(sg, lx + 30, y + 1, 62, v / top, col);
      c.add(text(scene, lx + 124, y, String(v), KIT.text, 8, '#000000', 3).setOrigin(1, 0));
    });
  }
  if (f?.fainted) c.add(text(scene, sx, CY + 60, 'KO', '#ff8a8a', 16, '#000000', 4).setOrigin(0.5, 0));

  // ---- onderbalk met de knoppen
  const bar = bottomBar(scene, '', '', 240);
  c.add([bar.g, bar.l, bar.r]);
  if (o.others) c.add(keyBar(scene, 12, 249, [{ k: 'ArrowLeft', label: 'PREV', col: 'dark' }, { k: 'ArrowRight', label: 'NEXT', col: 'dark' }]));
  if (o.others) c.add(liveText(text(scene, 166, 253, '', KIT.textBlue), () => by(`${o.others}   UP/DOWN: DETAILS`, `${o.others}   UP/DOWN: DETAILS`, o.others!)));
  else c.add(liveText(text(scene, 14, 253, '', KIT.textBlue), () => by('UP/DOWN: DETAILS', 'UP/DOWN: DETAILS', 'TAP A LINE FOR DETAILS')));
  c.add(keyBar(scene, 468, 249, [{ ...BACK, act: o.onClose }], { align: 'right' }));

  const RX = 176, RW = 292;
  if (locked) {
    const pg = scene.add.graphics();
    bold(pg, RX, 60, RW - 10, 80, KIT.blueDark, 0x05061a, 12);
    c.add(pg);
    const asBoss = BOSS_HEROES.includes(id);
    c.add(text(scene, RX + 24, 78, 'STILL LOCKED', KIT.textGold, 8, '#000000', 3));
    c.add(text(scene, RX + 24, 98, 'Beat this character as a', '#cfd6ee'));
    c.add(text(scene, RX + 24, 110, `${asBoss ? 'boss' : 'rival'} to find out what`, '#cfd6ee'));
    c.add(text(scene, RX + 24, 122, 'they can do.', '#cfd6ee'));
    return c;
  }

  // de regels: passive, moves, ultimate
  type Row = { tag: string; tagCol: number; name: string; meta: string; desc: string; learned: boolean; ult?: boolean; type?: FighterType };
  const rows: Row[] = [];
  if (def.passive) rows.push({ tag: 'PASSIVE', tagCol: 0x4ade5a, name: def.passive.name, meta: '', desc: def.passive.desc, learned: true });
  for (const mid of f?.kit ?? def.moves) {
    const m = MOVES[mid];
    rows.push({ tag: 'MOVE', tagCol: f && !def.moves.includes(mid) ? 0xffd23a : 0x4aa8ff, name: m.name, meta: `${powerLabel(m, f)}  ${costLabel(m, def.spinGain)}`, desc: m.desc, learned: true, type: moveTypeIcon({ def }, m) });
  }
  const ult = f?.ultId ?? def.ultimate;
  if (ult) {
    const m = MOVES[ult];
    const learned = !f || f.level >= ULTIMATE_LEVEL;
    rows.push({ tag: 'ULT', tagCol: KIT.gold, name: m.name, ult: true,
      meta: `${powerLabel(m, f)}  ${costLabel(m, def.spinGain)}  Lv.${ULTIMATE_LEVEL}`,
      desc: m.desc.replace(/ Uses all Boost\.$/, '') + (learned ? '' : ` Learned at level ${ULTIMATE_LEVEL}.`), learned, type: moveTypeIcon({ def }, m) });
  }

  const ROW_H = 22, rowsTop = 10;
  const rowObjs = rows.map((r, i) => {
    const rc = scene.add.container(RX + 6 - i * 3, rowsTop + i * ROW_H);
    const rg = scene.add.graphics();
    const tag = centerIn(text(scene, 0, 0, r.tag, '#000000'), 14, 3, 62, ROW_H - 10, 4);
    const name = text(scene, 22 + 70, 5, r.name, r.learned ? KIT.textInk : '#6b7080');
    rc.add([rg, tag, name]);
    if (r.type) rc.add(scene.add.image(RW - 42, 8, `type_${r.type}_s`).setAlpha(r.learned ? 1 : 0.5));
    const hit = scene.add.zone(0, 0, RW, ROW_H - 2).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => select(i));
    hit.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); select(i); });
    rc.add(hit);
    c.add(rc);
    return { rc, rg, x: rc.x };
  });

  // onderin: de volledige uitleg van de geselecteerde regel, op een donker vlak (de kleuren in de tekst zijn daarvoor)
  const dy = rowsTop + rows.length * ROW_H + 4;
  const detailBg = scene.add.graphics();
  bold(detailBg, RX - 12, dy, RW + 2, 238 - dy, 0x16206a, 0x080c30, 12);
  c.add(detailBg);
  const detail = scene.add.container(0, 0);
  c.add(detail);

  const select = (i: number) => {
    if (!rows.length) return;
    c.row = Phaser.Math.Wrap(i, 0, rows.length);
    rows.forEach((r, k) => {
      const sel = k === c.row, ro = rowObjs[k];
      ro.rg.clear();
      slab(ro.rg, 0, 0, RW - 20, ROW_H - 6, sel, 8);
      // tag als gekleurd schuin blokje links in het vlak
      slant(ro.rg, 14, 2, 62, ROW_H - 10, 4, r.learned ? r.tagCol : 0x8088a0);
      ro.rc.x = ro.x - (sel ? 6 : 0);
    });
    const r = rows[c.row];
    detail.removeAll(true);
    const x = RX + 6;
    let ty = dy + 8;
    detail.add(text(scene, x, ty, r.name, r.ult ? (r.learned ? KIT.textGold : '#8a7a40') : KIT.text));
    if (r.meta) detail.add(text(scene, RX + RW - 18, ty + 11, r.meta, '#9aa4c4').setOrigin(1, 0));
    ty += r.meta ? 24 : 14;
    // nog niet geleerd: grijs zonder kleuren; anders getallen, stats en effecten in kleur
    for (const line of wrap(r.desc, 34)) {
      if (r.learned) richLine(scene, x, ty, line, '#cfd6ee', detail); else detail.add(text(scene, x, ty, line, '#6b7493'));
      ty += 10;
    }
  };
  c.moveRow = (d: number) => select(c.row + d);
  select(Math.min(o.row ?? 0, rows.length - 1));
  return c;
}
