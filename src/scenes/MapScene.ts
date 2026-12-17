import Phaser from 'phaser';
import { audio } from '../audio';
import { EMERALDS, ZONES } from '../data/zones';
import { MAP_SCALE, MAP_SPOTS } from '../data/worldMap';
import type { RouteOption } from '../data/routes';
import { addMapDetails } from './mapDetails';
import { heroesCover } from './waveCards';
import { battleTimeScale } from '../data/settings';
import { onlyPicks } from '../controls';
import { CARD, zoneBar, zoneCard, zoneWindow } from './zoneCards';

const W = 480;
const H = 270;
const FONT = '"Press Start 2P", monospace';
const HEADER_H = 44;
/** markers en het hoofdje blijven 2x (net zo groot als voorheen), ook nu de kaart zelf 1x is */
const MARKER_SCALE = 2;
/** het hoofdje staat óp de marker: zijn onderkant net onder het midden van het rondje */
const HEAD_FOOT = 3;
/** het vak met de twee zones: bovenkant op het scherm, en hoeveel de camera daarvoor mag zakken */
const PANEL_TOP = H - 82;
const PANEL_DROP = 72;

export interface MapSceneData {
  /** scène die gepauzeerd is en daarna verder gaat (krijgt het event 'mapdone', met de gekozen optie) */
  from: string;
  /** de zone-volgorde van deze run */
  order: string[];
  /** van welke zone naar welke ('final' = het ruimtestation van de eindbaas) */
  fromZone: string;
  toZone: string;
  /** hoeveelste zone je ingaat (0 = de eerste) */
  step: number;
  /** character dat de boss versloeg: zijn hoofdje loopt over de kaart */
  hero: string;
  /** aantal verzamelde Chaos Emeralds */
  emeralds: number;
  /** routekeuze: 2 zones (1 Calm, 1 Wild) om uit te kiezen; anders loopt hij gewoon naar toZone */
  options?: RouteOption[];
}

type Pt = { x: number; y: number };

/**
 * Wereldkaart in de stijl van Sonic Advance 2: na een zone-boss schuift het beeld naar de kaart en loopt het hoofdje
 * van je character over een stippellijn naar de volgende zone. Bovenin de zone, onderin je Chaos Emeralds.
 * Met een routekeuze (docs/design/routes.md): eerst kies je een van de twee zones (links/rechts). Z of een klik opent het
 * venster met alles over die zone (pijltjes = de tabs); READY (nog een keer Z) = gaan, het pijltje op de rand (X) = terug.
 * Een toets of klik slaat het lopen over; daarna gaat de kaart vanzelf (of met een toets) weer weg.
 */
export class MapScene extends Phaser.Scene {
  private d!: MapSceneData;
  private done = false;
  private arrived = false;
  private travel?: Phaser.Tweens.Tween;
  private finishArrive?: () => void;
  private choice = 0;
  private markers = new Map<string, Phaser.GameObjects.Image>();
  private head!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Ellipse;
  private hud!: { show: (name: string) => void; right: Phaser.GameObjects.Text };

  constructor() { super('Map'); }

  init(data: MapSceneData) {
    this.d = data;
    this.done = false;
    this.arrived = false;
    this.travel = undefined;
    this.finishArrive = undefined;
    this.choice = 0;
    this.markers = new Map();
  }

  /** plek op het scherm (in wereldcoördinaten van de camera); de kaart begint onder de band bovenin */
  private spot(id: string): Pt {
    const [x, y] = MAP_SPOTS[id] ?? MAP_SPOTS.route99;
    return { x: x * MAP_SCALE, y: HEADER_H + y * MAP_SCALE };
  }

  /** punten van een licht gebogen route van a naar b (zoals de rode puntjes in SA2) */
  private route(a: Pt, b: Pt, spacing = 9): Pt[] {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * 0.25) };
    const len = Math.hypot(b.x - a.x, b.y - a.y) * 1.1;
    const n = Math.max(2, Math.round(len / spacing));
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push({
        x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x,
        y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y,
      });
    }
    return pts;
  }

  create() {
    const { d } = this;
    // de kaart staat onder de band (niet erachter), zodat je hem helemaal ziet
    this.add.rectangle(0, 0, 2000, H + PANEL_DROP, 0x0080f8).setOrigin(0);
    const map = this.add.image(0, HEADER_H, 'world_map').setOrigin(0).setScale(MAP_SCALE);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.displayWidth, H);
    cam.fadeIn(300, 0, 0, 0);

    // per zone één bewegend detail (waterval, sneeuw, schijnwerpers, rook, ...)
    addMapDetails(this, (x, y) => ({ x: x * MAP_SCALE, y: HEADER_H + y * MAP_SCALE }));

    // al afgelegde route (van de eerste zone tot hier), wat vager
    const visited = d.order.slice(0, Math.min(d.step, d.order.length));
    const trail = this.add.graphics().setDepth(2);
    for (let i = 0; i + 1 < visited.length; i++) {
      for (const p of this.route(this.spot(visited[i]), this.spot(visited[i + 1]))) this.dot(trail, p, 0.45);
    }

    // markers (SA2-stijl): gehaalde zones goud, de rest wit, de eindbaas rood; het doel knippert straks cyaan
    for (const id of [...d.order, 'final']) {
      const p = this.spot(id);
      const kind = visited.includes(id) ? 'cleared' : id === 'final' ? 'final' : 'open';
      this.markers.set(id, this.add.image(p.x, p.y, `map_marker_${kind}`).setScale(MARKER_SCALE).setDepth(3));
    }

    // het hoofdje van je character, met een schaduwtje
    const from = this.spot(d.fromZone);
    this.shadow = this.add.ellipse(from.x, from.y + 10, 22, 7, 0x000000, 0.3).setDepth(2.5);   // schaduwtje net onder de marker
    this.head = this.add.image(from.x, from.y + HEAD_FOOT, 'ui', `head_${d.hero}`).setOrigin(0.5, 1).setScale(2).setDepth(5);
    if (!this.head.frame || this.head.frame.name === '__BASE') this.head.setTexture('ui', 'head_sonic');

    // bovenin: zone + naam (SA2-stijl)
    this.hud = this.drawHeader();
    if (d.options && d.options.length > 1) { this.chooseRoute(d.options); return; }
    this.drawEmeralds();
    cam.centerOn(from.x, from.y);
    cam.startFollow(this.head, true, 0.12, 0.12);
    this.walk(d.toZone);
  }

  // ---------------------------------------------------------------- routekeuze
  private chooseRoute(options: RouteOption[]) {
    const { d } = this;
    const cam = this.cameras.main;
    const from = this.spot(d.fromZone);
    // de camera tussen jou en de twee zones in
    const pts = [from, ...options.map(o => this.spot(o.zone))];
    // het info-vak onderin bedekt de onderste rij van de kaart: tijdens het kiezen mag de camera iets zakken, zodat
    // een zone onderaan (Music Plant, Hot Crater) boven het vak blijft (onder de kaart is het vak toch dicht)
    const mapW = this.textures.get('world_map').getSourceImage().width * MAP_SCALE;
    cam.setBounds(0, 0, mapW, H + PANEL_DROP);
    cam.centerOn(pts.reduce((n, p) => n + p.x, 0) / pts.length, H / 2);
    // (jijzelf blijft ook in beeld, zolang de zone niet onder de band bovenin verdwijnt)
    const aimY = () => { const y = this.spot(options[this.choice].zone).y, drop = (v: number) => v - PANEL_TOP + 16; return Phaser.Math.Clamp(Math.max(drop(y), Math.min(drop(from.y), y - HEADER_H - 22)), 0, PANEL_DROP); };
    cam.scrollY = aimY();
    this.hud.right.setText('CHOOSE YOUR ZONE').setAlpha(1);
    const lines = this.add.graphics().setDepth(2);
    // rood bolletje met ! op de marker van de Wild zone
    for (const o of options) {
      if (!o.wild) continue;
      const p = this.spot(o.zone);
      const g = this.add.graphics().setDepth(4);
      g.fillStyle(0x10131c).fillCircle(p.x + 9, p.y - 9, 6);
      g.fillStyle(0xe8302a).fillCircle(p.x + 9, p.y - 9, 5);
      this.add.text(p.x + 9.5, p.y - 8.5, '!', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setOrigin(0.5).setDepth(4);
    }
    let blink: Phaser.Time.TimerEvent | undefined;
    let win: ReturnType<typeof zoneWindow> | undefined;
    // onderin: het vak met de twee zones, elk met zijn eigen achtergrond
    const box = this.add.container(0, 0).setDepth(22), bg = this.add.graphics();
    zoneBar(bg, PANEL_TOP);
    box.add(bg);
    const gap = Math.round((W - 2 * CARD.w) / 3);
    const cards = options.map((o, i) => zoneCard(this, gap + i * (CARD.w + gap), PANEL_TOP + 16, o, {
      over: () => { if (!win && this.choice !== i) { this.choice = i; audio.sfx('cursormove'); draw(); } },
      tap: () => { if (win || performance.now() < readyAt) return; this.choice = i; draw(); open(); },
    }));
    cards.forEach(c => box.add(c.c));
    box.setScrollFactor(0, 0, true);
    cards.forEach(c => c.c.each((q: Phaser.GameObjects.GameObject) => (q as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor?.(0)));
    const draw = () => {
      lines.clear();
      options.forEach((o, i) => {
        const on = i === this.choice;
        for (const p of this.route(from, this.spot(o.zone)).slice(1, -1)) this.dot(lines, p, on ? 1 : 0.4, on ? 0xe8302a : 0xffffff);
        cards[i].set(on);
      });
      // de gekozen zone knippert
      blink?.remove();
      for (const o of options) this.markers.get(o.zone)?.setTexture('map_marker_open');
      const target = this.markers.get(options[this.choice].zone)!;
      let lit = true;
      target.setTexture('map_marker_target');
      blink = this.time.addEvent({ delay: 220, loop: true, callback: () => { lit = !lit; target.setTexture(lit ? 'map_marker_target' : 'map_marker_open'); } });
      this.tweens.killTweensOf(cam);
      this.tweens.add({ targets: cam, scrollY: aimY(), duration: 260, ease: 'Sine.easeOut' });
    };
    const still = (c: Phaser.GameObjects.Container) => { c.setScrollFactor(0); c.each((q: Phaser.GameObjects.GameObject) => { if (q instanceof Phaser.GameObjects.Container) still(q); else (q as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor?.(0); }); };
    const close = () => { if (!win) return; win.c.destroy(); win = undefined; audio.sfx('back'); };
    const open = () => {
      if (win) return;
      // (wat er in het venster bijgetekend wordt, moet ook stil blijven staan)
      win = zoneWindow(this, options[this.choice], { ready: () => go(), back: close, redraw: () => { if (win) still(win.c); } });
      win.c.setDepth(30).setAlpha(0);
      still(win.c);
      this.tweens.add({ targets: win.c, alpha: 1, duration: 140 });
      audio.sfx('confirm', { volume: 0.6 });
    };
    const move = (dir: number) => { if (win) { win.move(dir); return; } this.choice = Phaser.Math.Wrap(this.choice + dir, 0, options.length); audio.sfx('cursormove'); draw(); };
    const go = () => {
      if (!win) return;
      audio.sfx('confirm2');
      this.input.keyboard!.off('keydown', onKey);
      blink?.remove();
      win.c.destroy();
      box.destroy();
      lines.clear();
      this.hud.right.setAlpha(0);
      const o = options[this.choice];
      this.d.toZone = o.zone;
      this.drawEmeralds();
      // camera terug omhoog (de kaart past dan weer precies), dan lopen
      this.tweens.killTweensOf(cam);
      this.tweens.add({ targets: cam, scrollY: 0, duration: 200, ease: 'Sine.easeOut', onComplete: () => {
        cam.setBounds(0, 0, cam.getBounds().width, H);
        cam.startFollow(this.head, true, 0.12, 0.12);
        this.walk(o.zone);
      } });
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowup', 'a', 'w'].includes(k)) move(-1);
      else if (['arrowright', 'arrowdown', 'd', 's'].includes(k)) move(1);
      else if (['x', 'escape', 'backspace'].includes(k)) close();
      else if (['z', 'enter', ' ', 'i'].includes(k) && !e.repeat) { if (!win) open(); else if (k === 'i') close(); else go(); }
    };
    draw();
    const readyAt = performance.now() + 400;
    // ook de zones op de kaart zelf: aanwijzen en openen
    options.forEach((o, i) => {
      const p = this.spot(o.zone);
      const z = this.add.zone(p.x, p.y, 34, 34).setInteractive({ useHandCursor: true }).setDepth(6);
      z.on('pointerdown', (q: Phaser.Input.Pointer) => { if (win || performance.now() < readyAt) return; const was = this.choice === i; this.choice = i; draw(); if (onlyPicks(q, was)) audio.sfx('cursormove'); else open(); });
    });
    // even wachten, zodat de Z die de boss versloeg niet meteen kiest
    this.time.delayedCall(400, () => this.input.keyboard!.on('keydown', onKey));
  }

  // ---------------------------------------------------------------- lopen naar de zone
  private walk(toZone: string) {
    const { d, head, shadow } = this;
    const cam = this.cameras.main;
    const from = this.spot(d.fromZone), to = this.spot(toZone);
    // de nieuwe route verschijnt puntje voor puntje, daarna loopt het hoofdje erover
    const pts = this.route(from, to);
    const path = this.add.graphics().setDepth(2);
    let shown = 0;
    const dotTimer = this.time.addEvent({
      delay: 45, repeat: pts.length - 1, callback: () => {
        this.dot(path, pts[shown++], 1);
        if (shown % 3 === 0) audio.sfx('cursormove', { volume: 0.35, throttle: 40 });
      },
    });

    const arrive = () => {
      if (this.arrived) return;
      this.arrived = true;
      dotTimer.remove();
      path.clear();
      pts.forEach(p => this.dot(path, p, 1));
      this.travel?.stop();
      head.setPosition(to.x, to.y + HEAD_FOOT);
      shadow.setPosition(to.x, to.y + 10);
      cam.centerOn(to.x, to.y);
      const target = this.markers.get(toZone)!;
      const on = toZone === 'final' ? 'map_marker_final' : 'map_marker_target';
      let lit = true;
      target.setTexture(on);
      this.time.addEvent({ delay: 220, loop: true, callback: () => { lit = !lit; target.setTexture(lit ? on : 'map_marker_open'); } });
      this.tweens.add({ targets: head, y: to.y + HEAD_FOOT - 8, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
      audio.sfx('confirm', { volume: 0.7 });
      const zone = ZONES.find(z => z.id === toZone);
      this.hud.show(toZone === 'final' ? 'FINAL BATTLE' : (zone?.name ?? '').toUpperCase());
      // na een tijdje vanzelf verder (of eerder met een toets)
      this.time.delayedCall(1600, () => this.finish());
    };
    this.finishArrive = arrive;

    // even de kaart laten zien, dan lopen
    this.time.delayedCall(pts.length * 45 + 250, () => {
      if (this.arrived) return;
      audio.sfx('mapmove', { volume: 0.8 });
      const prog = { t: 0 };
      const hops = Math.max(2, Math.round(pts.length / 6));
      this.travel = this.tweens.add({
        targets: prog, t: 1, duration: Math.min(1600, 260 + pts.length * 55), ease: 'Sine.easeInOut',
        onUpdate: () => {
          const f = prog.t * (pts.length - 1);
          const i = Math.min(pts.length - 2, Math.floor(f));
          const k = f - i;
          const x = pts[i].x + (pts[i + 1].x - pts[i].x) * k;
          const y = pts[i].y + (pts[i + 1].y - pts[i].y) * k;
          const hop = Math.abs(Math.sin(prog.t * Math.PI * hops)) * 7;
          head.setPosition(x, y + HEAD_FOOT - hop);
          shadow.setPosition(x, y + 10).setScale(1 - hop / 20);
          if (head.x > 0) head.setFlipX(to.x < from.x);
        },
        onComplete: arrive,
      });
    });

    // toets of klik: lopen overslaan, of (als je er al bent) verder
    const skip = () => { if (this.arrived) this.finish(); else this.finishArrive?.(); };
    this.time.delayedCall(150, () => {
      this.input.keyboard!.on('keydown', skip);
      this.input.on('pointerdown', skip);
    });
  }

  private dot(g: Phaser.GameObjects.Graphics, p: Pt, alpha: number, color = 0xe8302a) {
    g.fillStyle(0x10131c, alpha).fillCircle(p.x, p.y, 3);
    g.fillStyle(color, alpha).fillCircle(p.x, p.y, 2);
  }

  /** band bovenin: blauw vlak met "ZONE n" en een donker raster met de naam van de zone, gekartelde onderrand */
  private drawHeader() {
    const { d } = this;
    const g = this.add.graphics().setScrollFactor(0).setDepth(20);
    g.fillStyle(0x10131c, 1).fillRect(0, 0, W, HEADER_H);
    g.lineStyle(1, 0x2a4fd0, 0.6);
    for (let x = 0; x < W; x += 10) g.lineBetween(x + 0.5, 0, x + 0.5, HEADER_H);
    for (let y = 0; y < HEADER_H; y += 10) g.lineBetween(0, y + 0.5, W, y + 0.5);
    g.fillStyle(0x1e3ff0, 1).beginPath();
    g.moveTo(0, 0).lineTo(170, 0).lineTo(150, HEADER_H).lineTo(0, HEADER_H).closePath().fillPath();
    // gekartelde onderrand (zoals SA2)
    g.fillStyle(0x10131c, 1);
    for (let x = 0; x < W; x += 12) g.fillTriangle(x, HEADER_H, x + 12, HEADER_H, x + 6, HEADER_H + 6);

    const final = d.toZone === 'final';
    const label = final ? 'FINAL ZONE' : `ZONE ${d.step + 1}`;
    const style = { fontFamily: FONT, color: '#ffffff', stroke: '#10131c', strokeThickness: 4 };
    this.add.text(14, 16, label, { ...style, fontSize: '12px' }).setScrollFactor(0).setDepth(21);
    const title = this.add.text(W - 14, 14, '', { ...style, fontSize: '16px' })
      .setOrigin(1, 0).setScrollFactor(0).setDepth(21).setAlpha(0);
    // tijdens het kiezen: "CHOOSE YOUR ZONE" rechts
    const right = this.add.text(W - 14, 16, '', { ...style, fontSize: '12px' }).setOrigin(1, 0).setScrollFactor(0).setDepth(21).setAlpha(0);
    return {
      right,
      show: (name: string) => {
        title.setText(name).setX(W + 40).setAlpha(1);
        this.tweens.add({ targets: title, x: W - 14, duration: 260, ease: 'Back.easeOut' });
      },
    };
  }

  /** onderin: de zeven Chaos Emeralds, de gevonden in kleur */
  private drawEmeralds() {
    const gap = 26;
    const x0 = W / 2 - ((EMERALDS.length - 1) * gap) / 2;
    EMERALDS.forEach((c, i) => {
      const e = this.add.sprite(x0 + i * gap, H - 17, 'emeralds', `emerald_${c}_0`).setScrollFactor(0).setDepth(21);
      if (i < this.d.emeralds) e.play(`emerald_${c}`);
      else e.setTint(0x30344a).setAlpha(0.8);
    });
  }

  /** kaart weg: terug naar het gevecht (met de gekozen route) */
  private finish() {
    if (this.done) return;
    this.done = true;
    // de Sonic Heroes-panelen vegen dicht over de kaart; achter het dichte scherm wisselt het naar het gevecht,
    // dat de zone-titel laat zien en de panelen weer openveegt (zoneIntro met covered)
    void heroesCover(this, battleTimeScale()).then(() => {
      const from = this.scene.get(this.d.from);
      this.scene.stop();
      this.scene.resume(this.d.from);
      from.events.emit('mapdone', this.d.options?.[this.choice]);
    });
  }
}
