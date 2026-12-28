// ---------------------------------------------------------------------------
// Bediening: toetsenbord, muis, aanraken en controller.
// De hele game luistert naar toetsen. Een controller drukt hier gewoon diezelfde toetsen in (A = Z, B = X, ...), en een
// knop op het scherm (zie scenes/keyBar.ts) ook. Zo hoeft geen enkel scherm te weten waarmee je speelt.
// `look` is waar je het laatst mee speelde; daaraan passen de knoppen en teksten in beeld zich aan.
// ---------------------------------------------------------------------------
import type Phaser from 'phaser';
import { TEST_MODE } from './data/testMode';

/** Controllers zijn nog in de testfase: ze werken alleen met ?test in de URL. */
export const PADS = TEST_MODE;

export type Look = 'keys' | 'pad' | 'touch';
export type PadKind = 'xbox' | 'ps' | 'nintendo';

/** knop op de controller (standaard-indeling van de browser) -> toets */
const BUTTONS = ['z', 'x', 'c', 'i', 'v', 'b', 't', '', 'h', 'm', '', '', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
/** Switch-controllers: A zit rechts en B onder, dus die twee om (A blijft "ja") */
const BUTTONS_NINTENDO = ['x', 'z', ...BUTTONS.slice(2)];
const KEY_CODES: Record<string, number> = { z: 90, x: 88, c: 67, i: 73, v: 86, b: 66, t: 84, h: 72, m: 77, r: 82, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

/** hoe een toets heet op elke controller */
export const PAD_NAMES: Record<PadKind, Record<string, string>> = {
  xbox: { z: 'A', x: 'B', c: 'X', i: 'Y', v: 'LB', b: 'RB', t: 'LT', h: 'Select', m: 'Start' },
  ps: { z: 'Cross', x: 'Circle', c: 'Square', i: 'Triangle', v: 'L1', b: 'R1', t: 'L2', h: 'Share', m: 'Options' },
  nintendo: { z: 'A', x: 'B', c: 'Y', i: 'X', v: 'L', b: 'R', t: 'ZL', h: 'Minus', m: 'Plus' },
};

/** vasthouden van een richting: eerst even wachten, dan snel achter elkaar (ms) */
const REPEAT_FIRST = 380, REPEAT_NEXT = 110;

class Controls {
  look: Look = 'keys';
  pad: PadKind = 'xbox';
  private game?: Phaser.Game;
  private subs = new Set<() => void>();
  /** toetsen die de controller nu ingedrukt houdt, en wanneer ze herhalen */
  private held = new Map<string, number>();
  private polling = false;
  private padAt = -1000;

  init(game: Phaser.Game) {
    this.game = game;
    if (window.matchMedia?.('(pointer: coarse)').matches) this.look = 'touch';

    // waarmee speel je? (na de klik zelf pas omzetten, dan verschuift er niks onder je vinger)
    window.addEventListener('pointerdown', e => {
      const look: Look = e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'keys';
      setTimeout(() => this.set(look), 0);
    }, true);
    // (voor elke toets eerst de wachtrij van Phaser leeg, zie clearQueue)
    for (const type of ['keydown', 'keyup'] as const) window.addEventListener(type, () => this.clearQueue(), true);
    window.addEventListener('keydown', e => {
      if (!e.isTrusted) return;
      // ingedrukt houden herhaalt alleen de richting (pijltjes en WASD), net als op een controller: anders gaat een venster steeds open en dicht
      if (e.repeat && !/^(arrow\w+|[wasd])$/i.test(e.key)) { e.stopImmediatePropagation(); if (e.key === ' ') e.preventDefault(); return; }
      const pad = performance.now() - this.padAt < 150;
      // sommige handhelds sturen bij een knop ook nog een gewone toets: niet dubbel laten tellen
      if (pad && (e.key.startsWith('Arrow') || ['Enter', 'Escape', 'GoBack', 'BrowserBack'].includes(e.key))) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      if (!pad && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key) && !/^F\d+$/.test(e.key)) this.set('keys');
    }, true);

    // rechtermuisknop = terug (de game zelf krijgt die klik niet te zien)
    for (const type of ['mousedown', 'mouseup'] as const) {
      window.addEventListener(type, e => {
        if (e.button !== 2) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (type === 'mousedown') this.press('x');
      }, true);
    }
    window.addEventListener('contextmenu', e => e.preventDefault());

    if (!PADS) return;
    window.addEventListener('gamepadconnected', () => this.startPolling());
    if (navigator.getGamepads?.().some(p => p)) this.startPolling();
  }

  /** Iets bijwerken als je met iets anders gaat spelen. Geeft een functie terug om daarmee te stoppen. */
  onChange(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  set(look: Look, pad = this.pad) {
    if (look === this.look && pad === this.pad) return;
    this.look = look;
    this.pad = pad;
    // (de een kan de ander opruimen, bijvoorbeeld een scherm dat zichzelf opnieuw tekent: die slaan we dan over)
    for (const fn of [...this.subs]) if (this.subs.has(fn)) fn();
  }

  /** Hoe een toets heet in een zin: "C", op een controller "X" of "Square". */
  name(k: string) { return this.look === 'pad' ? PAD_NAMES[this.pad][k] ?? k.toUpperCase() : k.toUpperCase(); }
  /** De browser laat pas geluid horen na een tik of toets; niet elke browser telt een controller mee. */
  get muted() { return navigator.userActivation?.hasBeenActive === false; }

  /** Een toets kort indrukken (voor knoppen op het scherm). */
  press(k: string) { this.send('keydown', k); this.send('keyup', k); }
  private send(type: 'keydown' | 'keyup', key: string, repeat = false) {
    const e = new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true });
    // (Phaser kijkt voor sommige toetsen naar keyCode, en die kun je niet in elke browser meegeven)
    Object.defineProperty(e, 'keyCode', { get: () => KEY_CODES[key] ?? 0 });
    document.body.dispatchEvent(e);
    this.clearQueue();
  }
  /**
   * Phaser geeft een toets meteen door, maar loopt daarbij de hele wachtrij van dit beeldje opnieuw langs. Druk je twee keer snel terwijl
   * het spel even hapert (er gaat een scherm open), dan telde de eerste druk zo drie keer. Alles wat er al in staat is verwerkt: weg ermee.
   */
  private clearQueue() {
    const kb = this.game?.input.keyboard as unknown as { queue: KeyboardEvent[] } | null | undefined;
    if (kb) kb.queue = [];
  }

  // ------------------------------------------------------------------ controller
  private startPolling() {
    if (this.polling) return;
    this.polling = true;
    requestAnimationFrame(this.poll);
  }
  private poll = () => {
    const pads = [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p?.connected);
    const now = performance.now(), want = new Map<string, Gamepad>();
    for (const pad of pads) {
      const map = kindOf(pad) === 'nintendo' ? BUTTONS_NINTENDO : BUTTONS;
      pad.buttons.forEach((b, i) => { if (map[i] && (b.pressed || b.value > 0.5)) want.set(map[i], pad); });
      const dir = this.direction(pad);
      if (dir) want.set(dir, pad);
    }
    for (const k of [...this.held.keys()]) if (!want.has(k)) { this.held.delete(k); this.send('keyup', k); }
    for (const [k, pad] of want) {
      this.padAt = now;
      const next = this.held.get(k);
      if (next === undefined) {
        this.held.set(k, now + REPEAT_FIRST);
        this.set('pad', kindOf(pad));
        this.send('keydown', k);
      } else if (k.startsWith('Arrow') && now >= next) {
        this.held.set(k, now + REPEAT_NEXT);
        this.send('keydown', k, true);
      }
    }
    if (pads.length) requestAnimationFrame(this.poll); else this.polling = false;
  };

  /** De linkerstick (en op sommige controllers het kruisje, als dat als stick binnenkomt) als pijltjestoets. */
  private direction(pad: Gamepad) {
    const axes = pad.mapping === 'standard' ? [[0, 1]] : [[0, 1], [6, 7]];
    for (const [ax, ay] of axes) {
      const x = pad.axes[ax] ?? 0, y = pad.axes[ay] ?? 0;
      const side = Math.abs(x) >= Math.abs(y), k = side ? (x < 0 ? 'ArrowLeft' : 'ArrowRight') : y < 0 ? 'ArrowUp' : 'ArrowDown';
      // (loslaten mag pas wat verder terug, anders trilt hij op de grens)
      if (Math.abs(side ? x : y) > (this.held.has(k) ? 0.35 : 0.55)) return k;
    }
    return undefined;
  }
}

function kindOf(pad: Gamepad): PadKind {
  const id = pad.id.toLowerCase();
  if (/054c|dualshock|dualsense|playstation/.test(id)) return 'ps';
  if (/057e|nintendo|switch pro|joy-con/.test(id)) return 'nintendo';
  return 'xbox';
}

export const controls = new Controls();

/** Een tekst per soort bediening. */
export const by = (keys: string, pad: string, touch: string) => ({ keys, pad, touch })[controls.look];
/**
 * Aanraken kent geen "eroverheen gaan": de eerste tik op een kaart kiest hem alleen (dan zie je wat hij doet), een tik op de
 * gekozen kaart neemt hem. Met de muis is een klik meteen raak.
 */
export const onlyPicks = (p: Phaser.Input.Pointer, picked: boolean) => p.wasTouch && !picked;
