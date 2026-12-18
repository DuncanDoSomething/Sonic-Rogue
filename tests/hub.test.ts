import { describe, expect, it } from 'vitest';
import { HUB_PHYS, HUB_ZONES, accFor, bodyTop, factoryRoom, hubPlan, hubStep, newBody, tvBlocks, type HubBody, type HubInput, type HubRect, type HubRoom } from '../src/data/hub';
import room from '../src/assets/factory/room.json';
import { ZONES } from '../src/data/zones';

// een lege vloer om de bewegingen te meten, en de echte kamer
const OPEN: HubRoom = { floor: 500, wallLeft: -1e6, wallRight: 1e6 };
const R = factoryRoom(room);
const idle: HubInput = { left: false, right: false, down: false, jump: false, jumpPressed: false };
const run = (b: HubBody, inp: Partial<HubInput>, n: number, r: HubRoom = OPEN, rings = 0) => { for (let i = 0; i < n; i++) hubStep(b, { ...idle, ...inp }, r, rings); };
const close = (a: number, b: number, d = 0.001) => expect(Math.abs(a - b)).toBeLessThan(d);

describe('Sonic Factory: bewegen zoals Sonic Advance 3', () => {
  it('trekt op tot 7,5 px per frame: 240 frames zonder rings, sneller met meer rings', () => {
    const b = newBody(0, OPEN.floor);
    run(b, { right: true }, 239);
    expect(b.vx).toBeLessThan(HUB_PHYS.top);
    run(b, { right: true }, 1);
    close(b.vx, 7.5);
    const r = newBody(0, OPEN.floor);
    run(r, { right: true }, 120, OPEN, 100);
    close(r.vx, 7.5);
    expect(accFor(0)).toBe(0.03125);
    expect(accFor(150)).toBe(0.0703125);
  });

  it('remt met 0,25 per frame en draait onder 2,25 meteen om; zonder knoppen rolt hij uit met 1/32', () => {
    const b = newBody(0, OPEN.floor);
    b.vx = 7.5;
    hubStep(b, { ...idle, left: true }, OPEN);
    close(b.vx, 7.25);
    expect(b.braking).toBe(true);
    expect(b.face).toBe(1);
    let turned = false;
    for (let i = 0; i < 40 && !turned; i++) turned = hubStep(b, { ...idle, left: true }, OPEN).turned;
    expect(turned).toBe(true);
    expect(b.vx).toBe(0);
    expect(b.face).toBe(-1);
    const c = newBody(0, OPEN.floor);
    c.vx = 1;
    run(c, {}, 1);
    close(c.vx, 1 - 1 / 32);
    run(c, {}, 40);
    expect(c.vx).toBe(0);
  });

  it('springt zo\'n 72 px hoog; een tikje is een klein sprongetje van zo\'n 26 px; hij landt weer op de vloer', () => {
    const peak = (hold: number) => {
      const b = newBody(0, OPEN.floor);
      hubStep(b, { ...idle, jump: true, jumpPressed: true }, OPEN);
      let top = b.y;
      for (let i = 1; i < 120; i++) { hubStep(b, { ...idle, jump: i < hold }, OPEN); top = Math.min(top, b.y); }
      expect(b.ground).toBe(true);
      expect(b.ball).toBe(false);
      return OPEN.floor - top;
    };
    expect(peak(999)).toBeGreaterThan(68);
    expect(peak(999)).toBeLessThan(76);
    expect(peak(1)).toBeGreaterThan(22);
    expect(peak(1)).toBeLessThan(30);
  });

  it('rollen: omlaag als hij vaart heeft; links en rechts doen dan niks, en onder 0,5 staat hij weer op', () => {
    const b = newBody(0, OPEN.floor);
    b.vx = 4;
    expect(hubStep(b, { ...idle, down: true }, OPEN).rolled).toBe(true);
    expect(b.roll && b.ball).toBe(true);
    const v = b.vx;
    hubStep(b, { ...idle, left: true }, OPEN);
    close(b.vx, v - 1 / 32);
    run(b, {}, 200);
    expect(b.roll).toBe(false);
    expect(b.vx).toBe(0);
  });

  it('hurken + springen = spin dash: meteen los 6,75, na een keer opladen 9; de lading zakt als je wacht', () => {
    const dash = (revs: number, wait = 0) => {
      const b = newBody(0, OPEN.floor);
      b.face = -1;
      run(b, { down: true }, 2);
      expect(b.crouch).toBe(true);
      hubStep(b, { ...idle, down: true, jump: true, jumpPressed: true }, OPEN);
      expect(b.dash).toBe(HUB_PHYS.dashStart);
      for (let i = 0; i < revs; i++) { run(b, { down: true }, 3); hubStep(b, { ...idle, down: true, jump: true, jumpPressed: true }, OPEN); }
      run(b, { down: true }, wait);
      expect(hubStep(b, idle, OPEN).released).toBe(true);
      expect(b.roll).toBe(true);
      return b.vx;
    };
    close(dash(0), -6.75, 0.01);
    close(dash(1), -9, 0.01);
    // (SA3: elke frame zakt de lading 1/32; na een seconde wachten is hij bijna leeg)
    expect(-dash(1, 60)).toBeLessThan(7.2);
  });

  it('de kamer: muren, op de machine staan, eronder je hoofd stoten en van de linkerkant af vallen', () => {
    const b = newBody(room.spawn.x, R.floor);
    run(b, { right: true }, 300, R);
    expect(b.x + HUB_PHYS.halfW).toBe(room.wallRightLow);
    // op de machine
    const m = newBody(room.machine.x + 100, room.machine.top);
    run(m, {}, 10, R);
    expect(m.ground).toBe(true);
    expect(m.y).toBe(room.machine.top);
    // links eraf (en links blijven drukken): hij landt op de richel van de oranje kast
    run(m, { left: true }, 200, R);
    expect(m.y).toBe(room.left.ledge);
    // recht naar beneden in het gat: daar staat de veer, die hem weer omhoog stuurt
    const g = { ...newBody(room.spring.x, room.machine.top), ground: false };
    let sprung = false;
    for (let i = 0; i < 80 && !sprung; i++) sprung = hubStep(g, idle, R).sprung;
    expect(sprung).toBe(true);
    // eronder springen: hoofd stoten tegen de onderkant van de machine
    const u = newBody(room.machine.x + 60, R.floor);
    hubStep(u, { ...idle, jump: true, jumpPressed: true }, R);
    let bonk = false;
    for (let i = 0; i < 60 && !bonk; i++) bonk = hubStep(u, { ...idle, jump: true }, R).bonked;
    expect(bonk).toBe(true);
    expect(bodyTop(u)).toBeGreaterThanOrEqual(room.machine.bottom);
  });

  it('de veer linksonder: er gewoon tegenaan lopen (van opzij) is genoeg, en dan naar rechts sturen = op de machine', () => {
    const b = newBody(room.spring.x + 60, R.floor);
    b.face = -1;
    let sprung = false;
    for (let i = 0; i < 120 && !sprung; i++) sprung = hubStep(b, { ...idle, left: true }, R).sprung;
    expect(sprung).toBe(true);
    expect(b.vy).toBe(-HUB_PHYS.spring);
    run(b, { right: true }, 200, R);
    expect(b.ground).toBe(true);
    expect(b.y).toBe(room.machine.top);
    // en erop springen werkt ook
    const c = newBody(room.spring.x + 30, R.floor);
    hubStep(c, { ...idle, left: true, jump: true, jumpPressed: true }, R);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) up = hubStep(c, { ...idle, left: true, jump: true }, R).sprung;
    expect(up).toBe(true);
  });

  it('de monitors zijn blokken (zoals SA3): vanaf de machine stoot je je hoofd ertegen (ook naast de voet), de pipe vanaf de vloer', () => {
    const pipe: HubRect = { x: room.pipe.x + 10, y: room.machine.bottom, w: room.pipe.w - 20, h: room.pipe.y + room.pipe.h - room.machine.bottom };
    for (const layout of [room.row]) {
      const tvs = layout.map(p => tvBlocks(p, room.tv));
      const RT: HubRoom = { ...R, blocks: [...(R.blocks ?? []), ...tvs.flat(), pipe] };
      const jumpInto = (x: number, y: number) => {
        const b = newBody(x, y);
        hubStep(b, { ...idle, jump: true, jumpPressed: true }, RT);
        for (let i = 0; i < 60; i++) { const ev = hubStep(b, { ...idle, jump: true }, RT); if (ev.bonkedOn) return { on: ev.bonkedOn, top: bodyTop(b) }; }
        return undefined;
      };
      layout.forEach((p, i) => {
        // onder het midden: tegen de voet; onder de rand van de kast: tegen de kast (en nooit erdoorheen)
        const mid = jumpInto(p.x + room.tv.body / 2, room.machine.top), side = jumpInto(p.x - 2, room.machine.top);
        expect(mid?.on).toBe(tvs[i][1]);
        expect(mid?.top).toBe(p.y + room.tv.foot);
        expect(side?.on).toBe(tvs[i][0]);
        expect(side?.top).toBe(p.y + room.tv.neck);
      });
      expect(jumpInto(pipe.x + pipe.w / 2, R.floor)?.on).toBe(pipe);
      // vanaf de vloer haal je geen monitor (de machine zit ertussen)
      expect(jumpInto(room.row[1].x + 24, R.floor)?.on).toBe(R.blocks![0]);
    }
  });
});

describe('Sonic Factory: de richel links', () => {
  it('vanaf de machine naar links loop je op de oranje kast (de veer staat er nu tegenaan), en daar kun je staan en balanceren', () => {
    expect(room.spring.x - room.spring.w / 2).toBe(room.left.ledgeRight);
    const b = newBody(room.machine.x + 100, room.machine.top);
    run(b, { left: true }, 140, R);
    expect(b.ground).toBe(true);
    expect(b.y).toBe(room.left.ledge);
    // rechts van de richel balanceer je op het randje
    const e = newBody(room.left.ledgeRight + 3, room.left.ledge);
    run(e, {}, 2, R);
    expect(e.edge).toBe(1);
  });
});

describe('Sonic Factory: duwen, balanceren en omhoog kijken (voor de animaties)', () => {
  it('tegen een muur aan drukken = duwen; op het randje van de machine = balanceren; stil + omhoog = omhoog kijken', () => {
    const b = newBody(room.spawn.x, R.floor);
    run(b, { right: true }, 200, R);
    expect(b.push).toBe(1);
    run(b, {}, 1, R);
    expect(b.push).toBe(0);
    // links op de machine: het midden boven de leegte, de rechtervoet nog erop
    const e = newBody(room.machine.x - 4, room.machine.top);
    run(e, {}, 2, R);
    expect(e.ground).toBe(true);
    expect(e.edge).toBe(-1);
    const u = newBody(400, R.floor);
    run(u, { up: true }, 3, R);
    expect(u.look).toBe(true);
    // omhoog kijken en springen kan gewoon
    hubStep(u, { ...idle, up: true, jump: true, jumpPressed: true }, R);
    expect(u.ground).toBe(false);
  });
});

describe('Sonic Factory: de monitors', () => {
  const order = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon'];
  it('begin van de run: de rij van 9 zones en de eindbaas, alleen Route 99 open', () => {
    const p = hubPlan({ order, step: 0, toZone: 'route99' });
    expect(p.monitors.map(m => m.zone)).toEqual([...HUB_ZONES, 'final']);
    expect(p.monitors.filter(m => m.state === 'open').map(m => m.zone)).toEqual(['route99']);
    expect(p.monitors.filter(m => m.state === 'locked')).toHaveLength(9);
  });
  it('na Route 99: Route 99 clear en Leaf Forest open', () => {
    const p = hubPlan({ order, step: 1, toZone: 'leafforest' });
    expect(p.monitors.find(m => m.zone === 'route99')!.state).toBe('clear');
    expect(p.monitors.find(m => m.zone === 'leafforest')!.state).toBe('open');
  });
  it('een routekeuze: altijd de hele rij, de twee opties open (met hun optie), gespeeld = clear, de rest dicht', () => {
    const p = hubPlan({ order, step: 3, toZone: 'musicplant', options: [{ zone: 'toy', wild: true }, { zone: 'musicplant', wild: false }] });
    expect(p.monitors.filter(m => m.state === 'open').map(m => `${m.zone}:${m.option?.wild}`)).toEqual(['musicplant:false', 'toy:true']);
    expect(p.monitors.filter(m => m.state === 'clear').map(m => m.zone)).toEqual(['route99', 'leafforest', 'sunset']);
    expect(p.monitors.filter(m => m.state === 'locked').map(m => m.zone)).toEqual(['twinkle', 'iceparadise', 'hotcrater', 'skycanyon', 'final']);
  });
  it('de eindbaas: alle 9 zones gehaald, de laatste monitor (FINAL) is open', () => {
    const p = hubPlan({ order, step: 9, toZone: 'final' });
    expect(p.monitors.map(m => m.state)).toEqual([...Array(9).fill('clear'), 'open']);
    expect(p.monitors[9]).toMatchObject({ zone: 'final', slot: 9, state: 'open' });
  });
  it('elke zone van de game heeft een plek; room.json: alles op de machine en in de kamer', () => {
    for (const z of ZONES.map(q => q.id).filter(id => !['ocean', 'cyber', 'chaosangel'].includes(id))) expect(HUB_ZONES).toContain(z);
    expect(room.row).toHaveLength(10);
    for (const p of room.row) {
      expect(p.x).toBeGreaterThanOrEqual(room.machine.x);
      expect(p.x + room.tv.body).toBeLessThanOrEqual(room.w);
      expect(p.y + room.tv.h).toBeLessThan(room.machine.top);
    }
    // je begint rechtsonder op de vloer, rechts van de pipe
    expect(room.spawn.x).toBeGreaterThan(room.pipe.x + room.pipe.w);
    expect(room.spawn.x).toBeLessThan(room.wallRightLow);
  });
});
