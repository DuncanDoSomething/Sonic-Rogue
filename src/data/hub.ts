// ---------------------------------------------------------------------------
// De Sonic Factory (hub tussen de zones): Sonic bewegen zoals in Sonic Advance 3, en welke monitors er staan.
// De getallen komen uit de SA3-decompilatie (github.com/SAT-R/sa3, src/game/sa3/stage/player.c, commit 5387e28):
// optrekken, remmen, springen, rollen, hurken en de spin dash, in pixels per frame (60 per seconde).
// De kamer (vloer, muren, de machine, de pipe en de veer) staat in room.json (tools/build_factory.py).
// Puur (geen Phaser), zodat het te testen is.
// ---------------------------------------------------------------------------
import type { RouteOption } from './routes';

export const HUB_PHYS = {
  /** optrekken op de grond; in SA3 sneller met meer rings (0-10, 11-49, 50-99, 100-149, 150+) */
  accByRings: [0.03125, 0.046875, 0.0546875, 0.0625, 0.0703125],
  /** remmen: de andere kant op duwen */
  brake: 0.25,
  /** uitrollen zonder knoppen (ook als bal); onder 1/32 staat hij stil */
  frc: 0.03125,
  /** tot hier trek je op; harder houdt hij zijn vaart */
  top: 7.5,
  /** nooit harder dan dit op de grond (opgerold: 12) */
  cap: 9.5, ballCap: 12,
  /** vanaf deze snelheid remt hij (met de rem-animatie); langzamer draait hij meteen om */
  skid: 2.25,
  /** springen, en knop los tijdens de sprong: niet sneller omhoog dan dit (een kleiner sprongetje) */
  jump: 4.875, jumpCut: 3,
  gravity: 0.1640625, maxFall: 15,
  /** sturen in de lucht (2x optrekken) gaat tot hier; in een spin jump tot 10 */
  airTop: 7.5, airTopBall: 10,
  /** rollen: omlaag (zonder links/rechts) vanaf deze snelheid; langzamer staat hij weer op */
  rollMin: 0.5,
  /** spin dash: de lading bij het begin, erbij per keer springen (minstens tot 8), en de snelheid bij loslaten: 6 + 0,375 per punt (max 9) */
  dashStart: 2, dashAdd: 2, dashFull: 8, dashBase: 6, dashStep: 0.375,
  /** de veer in de Factory (een SA3-veer met sterkte 1): hij stijgt zo'n 240 px, hoog genoeg voor de machine */
  spring: 9,
  /** helft van de breedte, en de hoogte staand en opgerold (SA3: het midden zit 14 / 9 px boven de vloer) */
  halfW: 9, h: 28, ballH: 18,
};

/** Hoe snel Sonic optrekt met zoveel rings (zoals SA3). */
export const accFor = (rings: number) => HUB_PHYS.accByRings[rings >= 150 ? 4 : rings >= 100 ? 3 : rings >= 50 ? 2 : rings >= 11 ? 1 : 0];

export interface HubBody {
  /** midden onderaan (voeten) */
  x: number; y: number;
  vx: number; vy: number;
  ground: boolean;
  /** opgerold (springen, rollen, spin dash) */
  ball: boolean;
  /** 1 = naar rechts, -1 = naar links */
  face: 1 | -1;
  /** op de grond aan het rollen (links/rechts doet dan niks) */
  roll: boolean;
  crouch: boolean;
  /** de spin dash wordt opgeladen (de lading; 0 = niet) */
  dash: number;
  /** aan het remmen (de andere kant op, nog snel genoeg) */
  braking: boolean;
  /** zelf gesprongen (dan maakt knop los de sprong korter) */
  jumped: boolean;
  /** uit een rol gesprongen: in de lucht sturen kan dan niet (SA3) */
  noAir: boolean;
  /** door de veer omhoog (de veer-pose; die sprong is niet af te breken) */
  sprung: boolean;
  /** omhoog kijken (stilstaan en omhoog houden) */
  look: boolean;
  /** tegen een muur duwen: aan welke kant (0 = niet) */
  push: number;
  /** op een randje: aan welke kant het naar beneden gaat (0 = niet; hij balanceert dan) */
  edge: number;
}
export interface HubInput { left: boolean; right: boolean; up?: boolean; down?: boolean; jump: boolean; jumpPressed: boolean }
/** Een rechthoek in de kamer. */
export interface HubRect { x: number; y: number; w: number; h: number }
export interface HubRoom {
  floor: number; wallLeft: number; wallRight: number;
  /** onderkant van het plafond (0 = de bovenkant van de kamer) */
  ceiling?: number;
  /** vaste blokken: bovenop kun je staan, de onderkant is een plafond, de zijkanten zijn muren (de machine, de muur rechtsonder) */
  blocks?: HubRect[];
  /** veren (midden onderaan, breedte en hoogte): erop landen = omhoog */
  springs?: Array<{ x: number; y: number; w: number; h: number }>;
}

/**
 * De kamer uit room.json (tools/build_factory.py): de machine is een blok (erop staan, eronder je hoofd stoten), net als de
 * muur rechtsonder. Links: de kast met het groene scherm (een plafond), de kartelmuur, en de kast met de oranje buis: op die
 * richel kun je staan. (De schaduwen rechts van de kasten vallen op de muur erachter: daar sta je gewoon voor.)
 * De monitors en de pipe komen er in de scène bij (`tvBlocks`), want welke monitors er hangen hangt van de run af.
 */
export function factoryRoom(r: {
  w: number; top: number; floor: number; wallLeft: number; wallRight: number; wallRightLow: number;
  machine: { x: number; top: number; bottom: number }; spring: { x: number; y: number; w: number; h: number };
  left: { boxBottom: number; boxRight: number; jag: number; ledge: number; ledgeRight: number };
}): HubRoom {
  const L = r.left, far = -100;
  return {
    floor: r.floor, wallLeft: far, wallRight: r.wallRight, ceiling: r.top,
    blocks: [
      { x: r.machine.x, y: r.machine.top, w: r.w - r.machine.x, h: r.machine.bottom - r.machine.top },
      { x: r.wallRightLow, y: r.machine.bottom, w: r.w - r.wallRightLow, h: r.floor - r.machine.bottom },
      { x: far, y: far, w: L.boxRight - far, h: L.boxBottom - far },
      { x: far, y: L.boxBottom, w: L.jag - far, h: L.ledge - L.boxBottom },
      { x: far, y: L.ledge, w: L.ledgeRight - far, h: r.floor - L.ledge + 50 },
    ],
    springs: [{ ...r.spring }],
  };
}

export const newBody = (x: number, y: number): HubBody => ({ x, y, vx: 0, vy: 0, ground: true, ball: false, face: 1, roll: false, crouch: false, dash: 0, braking: false, jumped: false, noAir: false, sprung: false, look: false, push: 0, edge: 0 });
/** hoe hoog het lijf is (staand of opgerold) */
export const bodyH = (b: HubBody, P = HUB_PHYS) => (b.ball ? P.ballH : P.h);
/** bovenkant van Sonic */
export const bodyTop = (b: HubBody) => b.y - bodyH(b);

/** Wat er deze frame gebeurde (voor geluid, stof en animaties). */
export interface HubEvents {
  jumped: boolean; landed: boolean; rolled: boolean; rev: boolean; released: boolean; turned: boolean; sprung: boolean; bonked: boolean;
  /** waar hij met zijn hoofd tegenaan stootte (een blok uit room.blocks, bijv. een monitor; niet het plafond) */
  bonkedOn?: HubRect;
}

const BIG = 100000;
const hits = (a: HubRect, x0: number, y0: number, x1: number, y1: number) => x0 < a.x + a.w && x1 > a.x && y0 < a.y + a.h && y1 > a.y;
const springRect = (s: { x: number; y: number; w: number; h: number }): HubRect => ({ x: s.x - s.w / 2, y: s.y - s.h, w: s.w, h: s.h });

/** Eén frame (zoals SA3: eerst de knoppen en de snelheid, dan bewegen en botsen). `rings` = hoe snel hij optrekt. */
export function hubStep(b: HubBody, inp: HubInput, room: HubRoom, rings = 0, P = HUB_PHYS): HubEvents {
  const ev: HubEvents = { jumped: false, landed: false, rolled: false, rev: false, released: false, turned: false, sprung: false, bonked: false };
  const acc = accFor(rings), dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), onlyDown = !!inp.down && dir === 0;
  // omhoog kijken: stilstaan op de grond en alleen omhoog (springen kan gewoon)
  b.look = b.ground && b.vx === 0 && !!inp.up && !inp.down && dir === 0 && !b.crouch && b.dash === 0 && !b.roll;
  if (b.ground) {
    if (b.dash > 0) {
      // spin dash: omlaag houden en springen = opladen; omlaag loslaten = wegschieten als bal
      if (inp.down) {
        b.dash -= b.dash / 32;
        if (inp.jumpPressed) { b.dash = Math.max(b.dash + P.dashAdd, P.dashFull); ev.rev = true; }
      } else {
        b.vx = b.face * (P.dashBase + P.dashStep * Math.min(Math.floor(b.dash), 8));
        b.dash = 0; b.roll = true; b.ball = true; ev.released = true;
      }
    } else if (b.crouch) {
      // hurken: springen = de spin dash; iets anders dan alleen omlaag = opstaan
      if (!onlyDown) b.crouch = false;
      else if (inp.jumpPressed) { b.crouch = false; b.dash = P.dashStart; b.ball = true; ev.rev = true; }
    } else if (b.roll) {
      // rollen: links en rechts doen niks, alleen wrijving; te langzaam = opstaan. Springen kan wel (maar dan niet sturen)
      b.vx -= Math.min(Math.abs(b.vx), P.frc) * Math.sign(b.vx);
      if (Math.abs(b.vx) < P.rollMin) { b.vx = 0; b.roll = false; b.ball = false; }
    } else if (onlyDown && Math.abs(b.vx) >= P.rollMin) {
      b.roll = true; b.ball = true; b.braking = false; ev.rolled = true;
    } else if (onlyDown && b.vx === 0 && !inp.jumpPressed) {
      b.crouch = true; b.braking = false;
    } else if (dir !== 0) {
      if (b.vx !== 0 && Math.sign(b.vx) === -dir) {
        // tegen je vaart in: remmen (snel) of meteen omdraaien (langzaam)
        if (Math.abs(b.vx) >= P.skid) { b.vx += dir * P.brake; b.braking = true; }
        else { b.vx = 0; b.face = dir as 1 | -1; b.braking = false; ev.turned = true; }
      } else {
        b.braking = false;
        // (stilstaan en de andere kant op: eerst omdraaien, zoals SA3)
        if (b.vx === 0 && dir === -b.face) ev.turned = true;
        if (Math.abs(b.vx) < P.top) b.vx = Math.max(-P.top, Math.min(P.top, b.vx + dir * acc));
        b.face = dir as 1 | -1;
      }
    } else {
      b.braking = false;
      b.vx -= Math.min(Math.abs(b.vx), P.frc) * Math.sign(b.vx);
      if (Math.abs(b.vx) < 1 / 32) b.vx = 0;
    }
    const cap = b.ball ? P.ballCap : P.cap;
    b.vx = Math.max(-cap, Math.min(cap, b.vx));
    // springen (niet tijdens hurken of de spin dash: dan is springen opladen)
    if (inp.jumpPressed && !b.crouch && b.dash === 0 && !ev.rev) {
      b.noAir = b.roll;
      b.vy = -P.jump; b.ground = false; b.ball = true; b.roll = false; b.braking = false; b.jumped = true; ev.jumped = true;
    }
  } else {
    // in de lucht sturen (niet na een sprong uit een rol): 2x optrekken, tot de cap
    if (dir !== 0 && !b.noAir) {
      const cap = b.ball ? P.airTopBall : P.airTop, v = b.vx + dir * acc * 2;
      if (dir * b.vx < cap) b.vx = dir > 0 ? Math.min(v, cap) : Math.max(v, -cap);
      b.face = dir as 1 | -1;
    }
    // knop los tijdens een sprong: een kleiner sprongetje (een veer kun je niet afbreken)
    if (b.jumped && !inp.jump && b.vy < -P.jumpCut) b.vy = -P.jumpCut;
    b.vy = Math.min(P.maxFall, b.vy + P.gravity);
  }

  // ---- bewegen en botsen: eerst opzij (muren en de zijkant van blokken), dan omhoog/omlaag (vloer, plafond, bovenop blokken)
  const hw = P.halfW;
  const sides: HubRect[] = [{ x: -BIG, y: -BIG, w: BIG + room.wallLeft, h: BIG * 2 }, { x: room.wallRight, y: -BIG, w: BIG, h: BIG * 2 }, ...(room.blocks ?? [])];
  const flats: HubRect[] = [{ x: -BIG, y: room.floor, w: BIG * 2, h: BIG }, { x: -BIG, y: -BIG, w: BIG * 2, h: BIG + (room.ceiling ?? 0) }, ...(room.blocks ?? [])];
  const springs = (room.springs ?? []).map(springRect);
  b.x += b.vx;
  let H = bodyH(b, P);
  for (const r of sides) {
    if (!hits(r, b.x - hw, b.y - H, b.x + hw, b.y - 1)) continue;
    // (terugzetten aan de kant waar hij vandaan kwam)
    if (b.x - b.vx <= r.x + r.w / 2) b.x = r.x - hw; else b.x = r.x + r.w + hw;
    b.vx = 0; b.braking = false;
  }
  // duwen: op de grond tegen een muur aan, en die kant op drukken
  b.push = b.ground && !b.ball && dir !== 0 && sides.some(r => hits(r, b.x - hw + dir, b.y - H, b.x + hw + dir, b.y - 1)) ? dir : 0;
  const prevY = b.y;
  // (SA3: in het frame van de sprong zelf gaat hij nog niet omhoog; daardoor is een tikje zo'n 26 px en een hele sprong 70)
  if (!ev.jumped) b.y += b.vy;
  H = bodyH(b, P);
  for (const r of flats) {
    if (!hits(r, b.x - hw + 1, b.y - H, b.x + hw - 1, b.y)) continue;
    if (b.vy >= 0 && prevY <= r.y + 0.001) {
      // landen (op de vloer of de machine)
      b.y = r.y;
      if (!b.ground) ev.landed = true;
      b.vy = 0; b.ground = true;
      if (!b.roll) b.ball = false;
      b.jumped = false; b.noAir = false; b.sprung = false;
    } else if (b.vy < 0 && prevY - H >= r.y + r.h - 0.001) {
      // je hoofd stoten (de onderkant van de machine, het plafond)
      b.y = r.y + r.h + H; b.vy = 0; ev.bonked = true;
      if (room.blocks?.includes(r)) ev.bonkedOn = r;
    }
  }
  // op de grond: staat hij nog ergens op? (een van de twee voeten, 8 px links en rechts van het midden, zoals SA3)
  const on = (x: number) => flats.some(r => Math.abs(r.y - b.y) < 0.5 && x >= r.x && x <= r.x + r.w);
  if (b.ground) {
    const under = flats.some(r => Math.abs(r.y - b.y) < 0.5 && b.x + 8 > r.x && b.x - 8 < r.x + r.w);
    if (!under) { b.ground = false; b.vy = 0; b.crouch = false; b.dash = 0; b.braking = false; }
  }
  // op een randje (stil, het midden boven de leegte, een voet nog op de rand): balanceren (SA3)
  b.edge = b.ground && Math.abs(b.vx) < 0.5 && !b.ball && !b.crouch && !on(b.x) ? (on(b.x - 8) ? 1 : -1) : 0;
  // een veer is in SA3 geen muur maar iets om aan te raken: van boven, van opzij, hoe dan ook = omhoog (zijn vaart opzij blijft)
  H = bodyH(b, P);
  if (springs.some(r => hits(r, b.x - hw, b.y - H, b.x + hw, b.y + 1))) { launch(b, P); ev.sprung = true; }
  return ev;
}

/** De veer: recht omhoog (de vaart opzij blijft), niet opgerold, met de veer-pose; sturen kan, afbreken niet (SA3). */
function launch(b: HubBody, P = HUB_PHYS) {
  b.vy = -P.spring; b.ground = false; b.ball = false; b.roll = false; b.crouch = false; b.dash = 0;
  b.braking = false; b.jumped = false; b.noAir = false; b.sprung = true; b.look = false; b.push = 0; b.edge = 0;
}

/** Hoe ver de grond onder Sonic is (de vloer of bovenop de machine), voor het uitrollen vlak voor de landing. */
export function floorBelow(b: HubBody, room: HubRoom) {
  let best = room.floor - b.y;
  for (const r of room.blocks ?? []) if (r.y >= b.y && b.x + 8 > r.x && b.x - 8 < r.x + r.w) best = Math.min(best, r.y - b.y);
  return best;
}

// ---------------------------------------------------------------- de monitors
/** De zones in hun vaste plek op de rij monitors (de volgorde van de route: 1 en 2 vast, dan de niveaus); daarna de eindbaas. */
export const HUB_ZONES = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon'];

export type MonitorState = 'open' | 'locked' | 'clear';
export interface HubMonitor {
  /** zone-id, of 'final' (de eindbaas) */
  zone: string;
  state: MonitorState;
  /** plek in de rij (room.json: row; 0-8 de zones, 9 de eindbaas) */
  slot: number;
  /** routekeuze: de optie die je met deze monitor kiest (Calm of Wild) */
  option?: RouteOption;
}
export interface HubPlan { monitors: HubMonitor[] }

/**
 * Welke monitors er hangen: altijd de hele rij, de 9 zones en als laatste de eindbaas (Duncan: het voelt goed om bij die
 * laatste monitor te komen). Gespeeld = clear, de volgende = open, de rest zit nog dicht; de eindbaas gaat pas open als
 * alles gehaald is. Bij een routekeuze (2 opties, een Calm en een Wild) zijn die twee open, met hun optie.
 */
export function hubPlan(d: { order: string[]; step: number; toZone: string; options?: RouteOption[] }): HubPlan {
  const opts = d.options ?? [], pick = opts.length > 1;
  const done = d.order.slice(0, d.step), next = opts[0]?.zone ?? d.toZone;
  const monitors: HubMonitor[] = HUB_ZONES.map((zone, slot) => {
    const option = pick ? opts.find(o => o.zone === zone) : zone === next ? opts[0] : undefined;
    const open = pick ? !!option : zone === next;
    return { zone, slot, state: done.includes(zone) ? 'clear' : open ? 'open' : 'locked', option };
  });
  monitors.push({ zone: 'final', slot: HUB_ZONES.length, state: d.toZone === 'final' ? 'open' : 'locked' });
  return { monitors };
}

/**
 * Sprong je deze frame een monitor (of de pipe) in? Alleen omhoog, met je kop door de onderkant, en met je midden eronder.
 * `prevTop` = je bovenkant van de frame ervoor.
 */
export function hitFromBelow(b: HubBody, prevTop: number, tv: HubRect) {
  const top = bodyTop(b), bottom = tv.y + tv.h;
  return b.vy <= 0 && prevTop >= bottom - 1 && top < bottom && b.x > tv.x + 2 && b.x < tv.x + tv.w - 2;
}
/**
 * Een monitor als blok, zoals in SA3 (je stoot er je hoofd tegen en kunt er niet doorheen): de kast tot onder het scherm, en
 * de smallere voet eronder. `at` = linksboven van de monitor; de maten staan in room.json (tv).
 */
export function tvBlocks(at: { x: number; y: number }, tv: { body: number; neck: number; foot: number; stand: { x: number; w: number } }): HubRect[] {
  return [{ x: at.x, y: at.y, w: tv.body, h: tv.neck }, { x: at.x + tv.stand.x, y: at.y + tv.neck, w: tv.stand.w, h: tv.foot - tv.neck }];
}
/** Staat Sonic onder deze monitor (voor de banner)? */
export const underTv = (b: HubBody, tv: HubRect) => b.x > tv.x - 6 && b.x < tv.x + tv.w + 6;
