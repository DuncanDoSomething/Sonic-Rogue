// ---------------------------------------------------------------------------
// De Sonic Factory (Sonic Advance 3) als hub tussen de zones, ingedeeld zoals in SA3: je begint rechtsonder, onder de
// machine hangt de rode pipe (bij ons de shop), links brengt een veer tegen de muur je naar boven, en vanaf de machine spring
// je een monitor in (de monitors zijn blokken, zoals in SA3). Een mechanische chao vertelt waar alles is.
// Sonic beweegt zoals in SA3 (src/data/hub.ts): lopen, remmen, springen, rollen, hurken en de spin dash.
// Muis en touch: ZONES (de zonekaarten en het zone-venster), SHOP, of tik op een open monitor.
// Aan het begin van een run wacht Tails op je pad met de start-relic (tailsGift.ts); de chao, ZONES en TRAIN wachten tot
// je er een gekozen hebt. De training gaat pas open na zone 1 (Duncan, 19 dec 2026): dan vertelt de chao het.
// Muziek: een van de twee character select-thema's.
// Vervangt de wereldkaart (MapScene): zelfde gegevens erin, en hij stuurt 'mapdone' met de gekozen optie terug.
// De kamer en de sprites komen uit tools/build_factory.py.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import room from '../assets/factory/room.json';
import { audio } from '../audio';
import { by, controls, onlyPicks } from '../controls';
import { battleTimeScale, charDelay, holdFactor } from '../data/settings';
import { HUB_PHYS, bodyTop, factoryRoom, floorBelow, hubPlan, hubStep, newBody, tvBlocks, underTv, type HubEvents, type HubBody, type HubMonitor, type HubPlan, type HubRect, type HubRoom } from '../data/hub';
import { WILD, type RouteOption } from '../data/routes';
import { FINAL_WAVE, ZONES, ZONE_HELP, ZONE_TIP } from '../data/zones';
import { zoneTopics } from '../data/zoneGuide';
import { BACK, keyBar, liveText, type KeyBar, type KeyBtn } from './keyBar';
import { richText, wrapChars } from './richText';
import { KIT, bold, checker, centerIn, text } from './uiKit';
import { heroesCover } from './waveCards';
import { addMenuButton } from './ui';
import { liveZone, zoneArt, zoneWindow } from './zoneCards';
import { Training, type TrainData } from './training';
import { TAILS_REACH, TAILS_X, TailsGift, type StartRelic } from './tailsGift';

const W = 480, H = 270;
/** de hub is in GBA-pixels; op het scherm 2x zo groot */
const S = 2;
const VIEW_W = W / S, VIEW_H = H / S;
/** de voeten net over de bovenrand van de vloer, zoals in SA3 (de achterste voet staat óp de vloer) */
const SINK = 1;
/** de banner bovenin (hoogte, op het scherm; eronder nog een zwarte lijn en de gouden vlag) en de tips onderin */
const BANNER_H = 38, EDGE = 6, HINT_Y = H - 16;
/** rechterkant van TRAIN en ZONES (daarnaast, helemaal rechts, het pauzeknopje) */
const KEYS_RIGHT = W - 28;
/** waar Sonic's voeten in beeld staan (GBA-pixels): op de machine zie je dan de monitors en de rand waar hij op staat */
const FEET_Y = 120;
/** het scherm in een tv (in de tv), en de tv zelf: de kast met de voet eronder (om op te tikken; botsen: tvBlocks) */
const SCR = room.tv.screen;
const TV_HIT = { w: room.tv.body, h: room.tv.foot };
/** de pipe: het smalle stuk dat onder de machine uitsteekt; daar stoot je je hoofd tegen */
const PIPE_HIT: HubRect = { x: room.pipe.x + 10, y: room.machine.bottom, w: room.pipe.w - 20, h: room.pipe.y + room.pipe.h - room.machine.bottom };
/** het cyaan schermpje in de machine boven de pipe (gemeten in factory_room.png): daarop zie je of de training open is */
const PIPE_SCR = { x: 452, y: 206, w: 32, h: 17 };
/** de mechanische chao (in SA3 zweven die door de Factory en geven ze tips): rechtsonder, tussen de pipe en het begin */
const CHAO = { x: 600, y: room.floor - 21 };
/** Calm, Wild en de eindbaas: de kleur van het pijltje en van de tekst */
const PICK = { calm: { tint: 0x7ab0ff, text: '#6ab8ff', label: 'CALM' }, wild: { tint: 0xff7a6a, text: '#ff6a5a', label: 'WILD!' }, final: { tint: 0xff5a4a, text: '#ff6a5a', label: 'FINAL' } };
/**
 * Zones die niet in SA3 zitten (dus geen SA3-plaatje hebben): in de monitor een stuk van hun eigen achtergrond (zoneArt, op
 * GBA-formaat, net als in de banner en de zonekaarten). Linksboven van het stuk dat je ziet (in pixels van zoneArt), en of
 * het op halve grootte staat (2): dan zie je meer van het level (Ice Paradise de zoeklichten boven de ijsblauwe stad, Sky
 * Canyon de rots boven de wolken, Hot Crater de bergen en de rotsen).
 */
const ART_CROP: Record<string, [number, number, number?]> = { leafforest: [80, 58], musicplant: [58, 40], iceparadise: [76, 48, 2], hotcrater: [50, 40, 2], skycanyon: [150, 4, 2] };
/** welk stuk van het zone-plaatje de banner laat zien (bovenkant) */
const BANNER_Y: Record<string, number> = { leafforest: 40, musicplant: 36, iceparadise: 52, hotcrater: 36, skycanyon: 10, route99: 30, sunset: 34, toy: 40, twinkle: 30 };
/** waar je tegenaan botst: de vloer, de muren, de machine (bovenop sta je), de muur rechtsonder en de veer */
const ROOM: HubRoom = factoryRoom(room);

/** Wat het gevecht aan de Sonic Factory meegeeft (vroeger aan de wereldkaart, die is weg). */
export interface FactoryData {
  /** scène die gepauzeerd is en daarna verder gaat (krijgt het event 'mapdone', met de gekozen optie) */
  from: string;
  /** de zone-volgorde van deze run */
  order: string[];
  /** van welke zone naar welke ('final' = de eindbaas) */
  fromZone: string;
  toZone: string;
  /** hoeveelste zone je ingaat (0 = de eerste) */
  step: number;
  /** wie er voorop loopt */
  hero: string;
  /** aantal verzamelde Chaos Emeralds (voor het pauzemenu) */
  emeralds: number;
  /** routekeuze: 2 zones (1 Calm, 1 Wild) om uit te kiezen; anders is toZone de enige */
  options?: RouteOption[];
  /** het begin van de run (na character select en de start-relic): daarna wave 1 */
  first?: boolean;
  /** je rings: zoals in SA3 trekt Sonic sneller op met meer rings */
  rings?: number;
  /** de training in de pipe: je team, de wave en je rings en tickets (die past de training aan; het gevecht leest ze terug) */
  train?: TrainData;
  /** het begin van een run: Tails wacht op je pad met de start-relic */
  startRelic?: StartRelic;
}
interface Tv { m: HubMonitor; rect: HubRect; solids: HubRect[] }
/** de band met de twee zones in het keuzescherm (ZONES): boven- en onderkant, en waar de schuine scheiding boven en onder zit */
const BAND = { y0: 74, y1: 192, top: 264, bottom: 216 };
/** een zone in het keuzescherm (ZONES): `set(true)` = deze wijs je aan */
type Pick = { c: Phaser.GameObjects.Container; set: (sel: boolean) => void };
type PickOn = (i: number) => { over: () => void; tap: (p: Phaser.Input.Pointer) => void };
/** waar Sonic is, voor de banner: gewoon in de Factory, onder een monitor, of onder de pipe */
type Spot = { kind: 'factory' } | { kind: 'tv'; tv: Tv } | { kind: 'pipe' };
interface BannerInfo { art: 'factory' | string; dim?: number; name: string; sub: string; subColor: string; tag?: { label: string; top: number; bottom: number; ink?: boolean } }

export class FactoryScene extends Phaser.Scene {
  private d!: FactoryData;
  private plan!: HubPlan;
  private world!: Phaser.GameObjects.Container;
  private bg!: Phaser.GameObjects.TileSprite;
  private sonic!: Phaser.GameObjects.Sprite;
  private spring!: Phaser.GameObjects.Sprite;
  private dashDust!: Phaser.GameObjects.Sprite;
  private body!: HubBody;
  /** waar je tegenaan botst: de kamer plus de monitors die nu hangen en de pipe */
  private hub!: HubRoom;
  private chao!: Phaser.GameObjects.Sprite;
  /** Sonic was de vorige frame bij de chao (die begint pas te praten als je aankomt) */
  private chaoNear = false;
  /** het tekstvak van de chao, als hij praat */
  private talk?: Phaser.GameObjects.Container;
  private tvs: Tv[] = [];
  private camX = 0;
  private camY = 0;
  /** het vooruitkijk-stukje van de camera (hele pixels; schuift 1 px per frame, zoals SA3) */
  private lead = 0;
  /** waar Sonic en de camera de frame ervoor waren: daartussen tekenen we (een scherm van 144 Hz ziet dan geen schokjes) */
  private prev = { x: 0, y: 0, cx: 0, cy: 0 };
  private acc = 0;
  private held = new Set<string>();
  private jumpWas = false;
  /** springen ingedrukt sinds de vorige frame (ook een heel korte tik, of een knop op het scherm, telt) */
  private jumpTap = false;
  /** lopen, of een kaartje / menu open, bij Tails de start-relic kiezen, of klaar */
  private mode: 'walk' | 'card' | 'menu' | 'relic' | 'done' = 'walk';
  /** Tails met de start-relic (alleen aan het begin van een run, tot hij weg is) */
  private gift?: TailsGift;
  private banner!: Phaser.GameObjects.Container;
  private bannerEdge!: Phaser.GameObjects.Graphics;
  private bannerNow?: Phaser.GameObjects.Container;
  private bannerFor?: string;
  private hints!: Phaser.GameObjects.Text;
  /** rechtsboven: TRAIN en ZONES */
  private zones!: KeyBar;
  /** helemaal rechtsboven: het pauzemenu (M) */
  private menuBtn!: Phaser.GameObjects.Container;
  /** de plek waar Sonic nu is (de banner wisselt pas als hij er even is) */
  private spotKey = '';
  private spotT = 0;
  private wasBraking = false;
  private ticks = 0;
  /** hoe lang hij al stilstaat (na 360 frames gaat hij liggen, zoals SA3) */
  private stillT = 0;
  /** een korte animatie die voorgaat (omdraaien), nog zoveel frames */
  private lockT = 0;
  /** remt hij vanaf boven 7 px per frame (dan de glij-rem met de hand op de grond) */
  private slideBrake = false;
  /** de camera kijkt mee omhoog (omhoog kijken) of omlaag (hurken), na 40 frames, 2 px per frame */
  private camLook = 0;
  private lookT = 0;
  private overlay?: Phaser.GameObjects.Container;
  /** de training, als die open is */
  private training?: Training;
  /** het witte pijltje onder de pipe zolang je een ticket hebt (en zijn wip) */
  private ticketArrow?: { img: Phaser.GameObjects.Image; tween: Phaser.Tweens.Tween };

  constructor() { super('Factory'); }

  init(data: FactoryData) {
    this.d = data;
    this.plan = hubPlan(data);
    this.tvs = [];
    this.held = new Set();
    this.jumpWas = false;
    this.mode = 'walk';
    this.bannerNow = undefined;
    this.bannerFor = undefined;
    this.spotKey = '';
    this.spotT = 0;
    this.wasBraking = false;
    this.stillT = 0;
    this.lockT = 0;
    this.camLook = 0;
    this.lookT = 0;
    this.acc = 0;
    this.ticks = 0;
    this.overlay = undefined;
    this.chaoNear = false;
    this.talk = undefined;
    this.gift = undefined;
    this.ticketArrow = undefined;
  }

  // ---------------------------------------------------------------- opbouw
  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    // achtergrond: de geblokte tegels van de Sonic Factory, iets langzamer dan de kamer (diepte)
    this.bg = this.add.tileSprite(0, 0, W, H, 'factory_bg').setOrigin(0).setTileScale(S);
    this.world = this.add.container(0, 0).setScale(S);
    this.world.add(this.add.image(0, 0, 'factory_room').setOrigin(0));
    // de schermen op de machine: SELECT A ZONE loopt voorbij, het pijltje knippert
    this.world.add(this.add.sprite(room.select.x + 56, room.select.y + 8.5, 'factory', 'fac_select_0').play('fac_select'));
    this.world.add(this.add.sprite(room.arrow.x + 16, room.arrow.y + 8.5, 'factory', 'fac_arrow_0').play('fac_arrow'));
    // de veer linksonder (alles met de voet onderaan: de cellen hebben 2 px rand)
    this.spring = this.add.sprite(room.spring.x, room.spring.y + 2, 'factory', 'fac_spring_idle_0').setOrigin(0.5, 1);
    this.dashDust = this.add.sprite(0, 0, 'factory', 'fac_dust_dash_0').setOrigin(0.5, 1).setVisible(false);
    this.world.add([this.spring, this.dashDust]);
    // de mechanische chao met zijn propeller (SA3): hij zweeft op en neer (zie draw) en vertelt waar alles is
    this.chao = this.add.sprite(CHAO.x, CHAO.y, 'factory', 'fac_chao_0').play('fac_chao');
    this.world.add(this.chao);

    // Sonic: zoals in SA3 rechtsonder, opgerold en naar links kijkend; hij valt de kamer in
    this.body = { ...newBody(room.spawn.x, room.spawn.y - 28), ground: false, ball: true, face: -1, jumped: true };
    this.sonic = this.add.sprite(this.body.x, this.body.y, 'factory', 'fac_ball_0').setOrigin(0.5, 1).play('fac_ball');
    this.world.add(this.sonic);
    // voor Sonic (zoals de voorste laag in SA3): de monitors en de pipe, dus hij springt erin
    for (const m of this.plan.monitors) this.tvs.push(this.makeTv(m));
    this.world.add(this.add.image(room.pipe.x, room.pipe.y, 'factory_pipe').setOrigin(0));
    this.pipeSign();
    this.hub = { ...ROOM, blocks: [...(ROOM.blocks ?? []), ...this.tvs.flatMap(t => t.solids), PIPE_HIT] };
    this.factoryArt();
    // de muziek: een van de twee character select-thema's (komt hij net van character select, dan loopt dat gewoon door)
    const now = audio.track;
    audio.playMusic(now === 'charselect' || now === 'charselect2' ? now : Math.random() < 0.5 ? 'charselect' : 'charselect2');
    this.lead = 0;
    this.camX = Phaser.Math.Clamp(this.body.x - VIEW_W / 2, 0, room.w - VIEW_W);
    this.camY = Phaser.Math.Clamp(Math.round(this.body.y - FEET_Y), 0, room.h - VIEW_H);
    this.prev = { x: this.body.x, y: this.body.y, cx: this.camX, cy: this.camY };

    this.drawHud();
    this.ticketMark();
    if (this.d.startRelic) this.makeGift(this.d.startRelic);
    this.setBanner({ kind: 'factory' });
    this.bindInput();
    this.face();
    this.draw(1);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.removeAllListeners());
    // het pauzemenu: Save & Quit laat het gevecht eronder de run opslaan (hier, in de Factory); terug = geen toetsen meer ingedrukt
    const saveQuit = () => this.scene.get(this.d.from).events.emit('hubquit');
    const back = () => { this.held.clear(); this.jumpTap = false; this.jumpWas = false; };
    this.events.on('savequit', saveQuit);
    this.events.on(Phaser.Scenes.Events.RESUME, back);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.events.off('savequit', saveQuit); this.events.off(Phaser.Scenes.Events.RESUME, back); });
  }

  /**
   * Het pauzemenu (M of Esc, of het knopje), net als in een gevecht (Duncan, 19 dec 2026). Save & Quit bewaart de run hier:
   * Continue zet je weer in de Sonic Factory (nog geen start-relic gekozen: Tails wacht er weer). Alleen als je rondloopt
   * (niet bij Tails' keuze, een kaartje, de training of ZONES).
   */
  private openPause() {
    if (this.mode !== 'walk' || !this.d.train) return;
    const t = this.d.train;
    this.held.clear();
    this.jumpTap = false;
    audio.sfx('confirm', { volume: 0.6 });
    this.scene.pause();
    this.scene.launch('Pause', {
      from: this.scene.key, alsoStop: this.d.from,
      info: { zone: 'Sonic Factory', rings: t.wallet.rings, emeralds: this.d.emeralds, team: t.party.map(f => ({ id: f.def.id, level: f.level, fainted: f.fainted })) },
    });
    // (de Factory staat als laatste in de lijst met scènes en tekent dus bovenop: het pauzemenu moet daar weer boven)
    this.scene.bringToTop('Pause');
  }

  /**
   * Een monitor: de tv, met in het scherm de zone (of ruis als hij nog dicht zit). Gehaald: CLEAR onderin het scherm. Bij een
   * routekeuze zie je aan de twee open monitors dat je daar kunt kiezen (Calm of Wild, zie pickMark).
   */
  private makeTv(m: HubMonitor): Tv {
    const p = room.row[m.slot];
    const c = this.add.container(p.x, p.y), body = this.add.image(0, 0, 'factory_tv').setOrigin(0);
    c.add(body);
    if (m.state === 'locked') {
      c.add(this.add.sprite(SCR.x + SCR.w / 2, SCR.y + SCR.h / 2, 'factory', 'fac_static_0').play({ key: 'fac_static', startFrame: m.slot % 4 }));
    } else if (ART_CROP[m.zone]) {
      // een zone uit Advance 1 of 2: een stuk van zijn eigen achtergrond (soms op halve grootte)
      const [ax, ay, k = 1] = ART_CROP[m.zone], key = k === 2 ? this.halfArt(m.zone) : zoneArt(this, m.zone);
      const img = this.add.image(SCR.x - ax / k, SCR.y - ay / k, key).setOrigin(0).setCrop(ax / k, ay / k, SCR.w, SCR.h);
      if (m.state === 'clear') img.setTint(0xb8b8c8);
      c.add(img);
      // Hot Crater: de vonkjes uit het gevecht dwarrelen omhoog (anders lijkt het gewoon een berg)
      if (m.zone === 'hotcrater') this.embers(c, m.state === 'clear' ? 0.55 : 1);
    } else {
      // een SA3-zone: het SA3-plaatje is 96 breed (met de groene punt rechts): het midden van de zone in het scherm
      const key = `factory_icon_${m.zone}`;
      const cx = m.zone === 'final' ? 27 : 21;
      const img = this.add.image(SCR.x - cx, SCR.y, this.textures.exists(key) ? key : 'factory_icon_route99').setOrigin(0).setCrop(cx, 0, SCR.w, SCR.h);
      if (m.state === 'clear') img.setTint(0xb8b8c8);
      c.add(img);
    }
    const tv: Tv = { m, rect: { x: p.x, y: p.y, w: TV_HIT.w, h: TV_HIT.h }, solids: tvBlocks(p, room.tv) };
    // (de open monitor zonder keuze heeft niks extra: hij is de enige met een fel plaatje zonder CLEAR)
    if (m.state === 'clear') this.caption(c, 'CLEAR', '#7cf07c');
    else if (m.state === 'open' && m.zone === 'final') this.pickMark(c, PICK.final);
    else if (m.state === 'open' && m.option) this.pickMark(c, m.option.wild ? PICK.wild : PICK.calm);
    // muis en touch: op een open monitor tikken = het kaartje (Sonic loopt er niet heen)
    if (m.state === 'open') {
      const z = this.add.zone(TV_HIT.w / 2, TV_HIT.h / 2, TV_HIT.w + 8, TV_HIT.h + 8).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { if (this.mode === 'walk' && !this.gift?.waiting) this.openCard(tv, false); });
      c.add(z);
    }
    this.world.add(c);
    return tv;
  }

  /**
   * Het zone-plaatje op halve grootte, op het GBA-raster (elke tweede pixel, zoals de GBA zou verkleinen): zo past er meer van
   * het level in het scherm zonder halve pixels.
   */
  private halfArt(zone: string) {
    const key = `factory_half_${zone}`;
    if (this.textures.exists(key)) return key;
    const src = zoneArt(this, zone), f = this.textures.getFrame(src);
    const dt = this.textures.addDynamicTexture(key, Math.ceil(f.width / 2), Math.ceil(f.height / 2))!;
    const img = this.make.image({ key: src }, false).setOrigin(0).setScale(0.5);
    dt.draw(img, 0, 0);
    img.destroy();
    return key;
  }

  /** Vonkjes die in het scherm omhoog dwarrelen (het vonkje van de Hot Crater-sfeer), op hele pixels. */
  private embers(c: Phaser.GameObjects.Container, alpha: number) {
    if (!this.textures.exists('fac_ember')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xff8a2a).fillRect(1, 0, 1, 1).fillRect(0, 1, 1, 1).fillRect(2, 1, 1, 1).fillRect(1, 2, 1, 1).fillStyle(0xfff2a0).fillRect(1, 1, 1, 1);
      g.generateTexture('fac_ember', 3, 3);
      g.destroy();
    }
    for (let i = 0; i < 5; i++) {
      // (gewoon over het plaatje, niet oplichtend: anders worden ze wit op de lichte bergen)
      const e = this.add.image(0, 0, 'fac_ember').setAlpha(alpha);
      c.add(e);
      const fly = (first: boolean) => {
        const x0 = SCR.x + 3 + Math.floor(Math.random() * (SCR.w - 6)), sway = Math.random() * Math.PI * 2;
        const from = first ? Math.random() : 0;
        this.tweens.addCounter({
          from, to: 1, duration: (1 - from) * Phaser.Math.Between(1400, 2400), delay: first ? 0 : Phaser.Math.Between(0, 600),
          onUpdate: t => { const v = t.getValue() ?? 0; e.setPosition(x0 + Math.round(Math.sin(sway + v * 5) * 2), SCR.y + SCR.h - 2 - Math.round(v * (SCR.h - 4))); },
          onComplete: () => { if (e.active) fly(false); },
        });
      };
      fly(true);
    }
  }

  /** Een balk onderin het scherm van een monitor, zoals een ondertitel op tv (CLEAR, CALM, WILD!); in schermpixels, dus scherp. */
  private caption(c: Phaser.GameObjects.Container, label: string, color: string, blink = false, scr: { x: number; y: number; w: number; h: number } = SCR) {
    const k = this.add.container(scr.x + scr.w / 2, scr.y + scr.h - 3.5).setScale(1 / S), g = this.add.graphics();
    const t = text(this, 0, 0, label, color, 8, '#000000', 3).setOrigin(0.5);
    g.fillStyle(0x000000, 0.65).fillRect(-scr.w, -7, scr.w * 2, 14);
    k.add([g, t]);
    c.add(k);
    if (blink) this.tweens.add({ targets: t, alpha: 0.3, duration: 450, hold: 350, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /**
   * Een monitor waar je kunt kiezen (Duncan koos mock-up C), en de eindbaas: CALM, WILD! of FINAL knipperend onderin het
   * scherm, en eronder het pijltje van het SA3-scherm in blauw of rood, dat op en neer wipt (op hele pixels).
   */
  private pickMark(c: Phaser.GameObjects.Container, k: (typeof PICK)[keyof typeof PICK]) {
    const a = this.add.image(TV_HIT.w / 2, room.tv.foot + 13, 'factory', 'fac_uparrow_0').setTint(k.tint), y0 = a.y;
    c.add(a);
    this.tweens.addCounter({ from: 0, to: 4, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: t => a.setY(y0 - Math.round(t.getValue() ?? 0)) });
    this.caption(c, k.label, k.text, true);
  }

  /**
   * Het plaatje voor de banner van de Factory: de monitors zoals ze nu in de kamer hangen (dicht = ruis, gehaald = CLEAR),
   * met de geblokte achtergrond erachter. Op ware grootte (1 GBA-pixel = 1 pixel), net als de zone-plaatjes.
   */
  private factoryArt() {
    const key = 'factory_live_art';
    if (this.textures.exists(key)) this.textures.remove(key);
    const dt = this.textures.addDynamicTexture(key, W, 111)!;
    const x0 = room.select.x + 56 - W / 2, y0 = room.top - 6;
    const tile = this.make.tileSprite({ x: 0, y: 0, width: W, height: 111, key: 'factory_bg' }, false).setOrigin(0).setTilePosition(x0 * 0.5, y0 * 0.5);
    dt.draw(tile, 0, 0);
    this.world.setScale(1);
    dt.draw(this.world, -x0, -y0);
    this.world.setScale(S);
    tile.destroy();
  }

  /** Bovenin de banner (de plek waar je bent, met een plaatje erachter) met rechts ZONES; onderin even hoe je beweegt. */
  private drawHud() {
    this.banner = this.add.container(0, 0).setDepth(20);
    // onder de banner: een zwarte lijn en de gouden finish-vlag (de inhoud erboven wisselt)
    this.bannerEdge = this.add.graphics().setDepth(21);
    this.bannerEdge.fillStyle(KIT.ink).fillRect(0, BANNER_H, W, 2);
    checker(this.bannerEdge, 0, BANNER_H + 2, W, 6, 3);
    this.bannerEdge.fillStyle(KIT.ink).fillRect(0, BANNER_H + 5, W, 1);
    // (V en B: op een controller de linker en rechter schouderknop)
    // (helemaal rechts het pauzeknopje, zoals in een gevecht; TRAIN en ZONES ernaast)
    this.zones = keyBar(this, KEYS_RIGHT, (BANNER_H - 15) / 2, this.hudBtns(), { align: 'right' }).setDepth(22);
    this.menuBtn = addMenuButton(this, W - 12, Math.round(BANNER_H / 2), () => this.openPause()).setDepth(22);
    // hoe je beweegt: alleen in het begin (met touch blijft de tip staan: daar kies je met ZONES)
    this.hints = liveText(text(this, 10, HINT_Y, '', '#ffffff', 8, '#000000', 3), () => by('WASD  MOVE    SPACE  JUMP', 'STICK  MOVE    A  JUMP', 'TAP ZONES TO PICK A ZONE')).setDepth(20);
  }

  /** De tips onderin weg (na een paar seconden, of zodra je beweegt). */
  private hideHints() {
    if (controls.look === 'touch' || this.hints.alpha < 1 || this.tweens.isTweening(this.hints)) return;
    this.tweens.add({ targets: this.hints, alpha: 0, duration: 600 });
  }

  /** De HUD weg (een kaartje of het ZONES-menu is open) of weer terug. */
  private hud(on: boolean) {
    for (const o of [this.banner, this.bannerEdge, this.zones, this.menuBtn, this.hints, this.talk]) o?.setVisible(on);
  }

  // ---------------------------------------------------------------- de banner
  private zoneName(zone: string) { return zone === 'final' ? 'FINAL ZONE' : (ZONES.find(z => z.id === zone)?.name ?? zone).toUpperCase(); }

  /** Wat er in de banner staat voor een monitor (of de Factory zelf, of de pipe). */
  private infoFor(spot: Spot): BannerInfo {
    // (alleen CALM en WILD! krijgen een label; de rest zegt de naam en de regel eronder al)
    if (spot.kind === 'pipe') {
      if (this.trainShut) return { art: 'factory', dim: 0x50506a, name: 'TRAINING', sub: 'Opens after zone 1', subColor: '#c8cee8' };
      // (kort genoeg voor de ruimte links van TRAIN, ZONES en het pauzeknopje)
      if (this.trainNew) return { art: 'factory', dim: 0x9a8aa0, name: 'TRAINING', sub: 'Now open! Jump in for new moves', subColor: KIT.textGold };
      return { art: 'factory', dim: 0x9a8aa0, name: 'TRAINING', sub: 'Jump in: new moves for rings', subColor: KIT.textGold };
    }
    if (spot.kind === 'factory') {
      // (geen regel eronder: de chao, de monitors en ZONES vertellen het al)
      return { art: 'factory', name: 'SONIC FACTORY', sub: '', subColor: '#ffffff' };
    }
    const m = spot.tv.m;
    if (m.state === 'locked') return { art: 'factory', dim: 0x50506a, name: '???', sub: m.zone === 'final' ? 'Clear all 9 zones to open this one' : 'Clear the zones before this one', subColor: '#c8cee8' };
    if (m.state === 'clear') return { art: m.zone, dim: 0x8a8aa0, name: this.zoneName(m.zone), sub: 'Cleared!', subColor: '#7cf07c' };
    const fx = ZONES.find(z => z.id === m.zone)?.effect;
    const sub = m.zone === 'final' ? 'The last fight. No way back!' : fx ? `${fx.name}: ${ZONE_HELP[fx.kind]}` : 'No zone effect';
    const tag = m.option?.wild ? { label: 'WILD!', top: KIT.red, bottom: KIT.redDark } : m.option ? { label: 'CALM', top: KIT.blue, bottom: KIT.blueDark } : undefined;
    return { art: m.zone === 'final' ? 'factory' : m.zone, name: this.zoneName(m.zone), sub, subColor: fx ? fx.color : '#ffffff', tag };
  }

  /**
   * De banner (zoals de zonekaarten): het plaatje van de plek over de hele breedte, links donker verloop met de naam groot en
   * eronder een regel, en een label. Bovenin het scherm staat het label naast de naam (dan loopt de regel eronder door tot
   * SHOP en ZONES), op het kaartje rechts (`beside` = false). Zonder regel staat de naam in het midden. Geeft de delen terug
   * om te laten inschuiven.
   */
  private drawBanner(c: Phaser.GameObjects.Container, info: BannerInfo, right = KEYS_RIGHT - 8 - this.zones.span, beside = true) {
    // (het plaatje is net zo breed als het scherm; eronder donker, voor de zekerheid geen gat aan de rand)
    const cy = BANNER_Y[info.art] ?? 36;
    const art = info.art === 'factory'
      ? this.add.image(0, -4, 'factory_live_art').setOrigin(0).setCrop(0, 4, W, BANNER_H)
      : this.add.image(0, -cy, zoneArt(this, info.art)).setOrigin(0).setCrop(0, cy, W, BANNER_H);
    if (info.dim) art.setTint(info.dim);
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.85, 0, 0.85, 0).fillRect(0, 0, 340, BANNER_H);
    c.add([this.add.rectangle(0, 0, W, BANNER_H, 0x0a0a30).setOrigin(0), art, shade]);
    // de eindbaas: de Altar Emerald in een hoekje (op het kaartje; in de rij zie je hem op de monitor zelf)
    if (info.name === 'FINAL ZONE' && !beside) c.add(this.add.image(right - 200, -9, 'factory_icon_final').setOrigin(0).setScale(2).setCrop(0, 5, 72, 19));
    const top = info.sub ? 3 : 8;
    const name = text(this, 12, top, info.name, KIT.text, 16, '#000000', 5);
    const sub = text(this, 12, 24, info.sub, info.subColor, 8, '#000000', 3);
    c.add([name, sub]);
    let tag: Phaser.GameObjects.Container | undefined;
    if (info.tag) {
      const t = text(this, 0, 0, info.tag.label, info.tag.ink ? KIT.textInk : KIT.text, 8, info.tag.ink ? undefined : '#000000', info.tag.ink ? 0 : 3);
      const w = t.width + 20, g = this.add.graphics();
      bold(g, -w / 2, -8, w, 16, info.tag.top, info.tag.bottom, 5);
      const at = beside ? { x: 12 + name.width + 6 + w / 2, y: top + 10 } : { x: right - w / 2, y: BANNER_H / 2 };
      tag = this.add.container(at.x, at.y, [g, centerIn(t, -w / 2, -8, w, 16, 5)]);
      c.add(tag);
    }
    return { art, name, sub, tag };
  }

  /** De banner bijwerken als Sonic ergens anders staat: het nieuwe plaatje komt erover, de naam schuift in. */
  private setBanner(spot: Spot) {
    const key = spot.kind === 'tv' ? `tv:${spot.tv.m.slot}` : spot.kind;
    if (key === this.bannerFor) return;
    this.bannerFor = key;
    const old = this.bannerNow, c = this.add.container(0, 0);
    this.banner.add(c);
    const els = this.drawBanner(c, this.infoFor(spot));
    this.bannerNow = c;
    // de oude gaat weg terwijl de nieuwe erover komt (niet allebei tegelijk leesbaar)
    if (old) { this.tweens.killTweensOf(old); this.tweens.add({ targets: old, alpha: 0, duration: 90, onComplete: () => old.destroy() }); }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 150, delay: old ? 60 : 0, ease: 'Sine.easeOut' });
    els.name.x -= 24; els.sub.x -= 24; els.sub.setAlpha(0);
    this.tweens.add({ targets: els.name, x: '+=24', duration: 240, ease: 'Back.easeOut' });
    this.tweens.add({ targets: els.sub, x: '+=24', alpha: 1, duration: 220, delay: 60, ease: 'Cubic.easeOut' });
    if (els.tag) { els.tag.setScale(0.5); this.tweens.add({ targets: els.tag, scale: 1, duration: 220, delay: 80, ease: 'Back.easeOut' }); }
  }

  /** Waar is Sonic: op (of boven) de machine onder een monitor, onderin onder de pipe, of gewoon in de Factory. */
  private spot(): Spot {
    const b = this.body;
    if (b.y <= room.machine.top + 1) {
      const tv = this.tvs.find(t => underTv(b, t.rect));
      if (tv) return { kind: 'tv', tv };
    }
    if (b.y >= room.machine.bottom && b.x > room.pipe.x - 6 && b.x < room.pipe.x + room.pipe.w + 6) return { kind: 'pipe' };
    return { kind: 'factory' };
  }

  // ---------------------------------------------------------------- invoer
  private bindInput() {
    const kb = this.input.keyboard!;
    kb.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    kb.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      // (bij Tails: de toetsen kiezen een relic; ingedrukt houden telt daarna niet als lopen)
      if (this.mode === 'relic') { if (!e.repeat) this.gift?.key(k); return; }
      // een praatje (de chao, Tails): Z of Enter = verder of de tekst meteen af, X of Esc = weg (Duncan, 20 dec 2026: eerst sprong
      // Sonic bij Z). Spatie blijft springen, dus lopen en springen kan gewoon door. Alleen tijdens het lopen: staat ZONES of de
      // training open (dat kan terwijl Tails nog praat), dan zijn de toetsen van dat venster
      if (this.mode === 'walk' && this.talk && !this.talk.getData('closing') && ['z', 'enter', 'x', 'escape', 'backspace'].includes(k)) {
        if (!e.repeat) { if (k === 'z' || k === 'enter') (this.talk.getData('tap') as (() => void) | undefined)?.(); else this.talk.emit('close'); }
        return;
      }
      this.held.add(k);
      if ((k === ' ' || k === 'z') && !e.repeat) this.jumpTap = true;
      if (this.mode === 'walk' && k === 'b' && !e.repeat) this.openMenu();
      if (this.mode === 'walk' && k === 'v' && !e.repeat) this.openShop();
      if (this.mode === 'walk' && (k === 'm' || k === 'escape') && !e.repeat) this.openPause();
    });
    kb.on('keyup', (e: KeyboardEvent) => { this.held.delete(e.key.toLowerCase()); });
    // venster kwijt: geen toetsen meer ingedrukt
    const blur = () => this.held.clear();
    window.addEventListener('blur', blur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('blur', blur));
  }

  private input0() {
    const h = (...ks: string[]) => ks.some(k => this.held.has(k));
    // (zoals SA3: omhoog = omhoog kijken, springen met spatie of Z)
    const held = h(' ', 'z'), pressed = (held && !this.jumpWas) || this.jumpTap;
    this.jumpTap = false;
    const inp = { left: h('a', 'arrowleft'), right: h('d', 'arrowright'), up: h('w', 'arrowup'), down: h('s', 'arrowdown'), jump: held || pressed, jumpPressed: pressed };
    this.jumpWas = held;
    return inp;
  }

  // ---------------------------------------------------------------- elke frame
  update(_t: number, dt: number) {
    const STEP = 1000 / 60;
    if (this.mode === 'walk') {
      // vaste stapjes van 1/60 s (zoals op de GBA), ook als de browser hapert
      this.acc = Math.min(this.acc + dt, 100);
      while (this.acc >= STEP) {
        this.acc -= STEP;
        this.prev = { x: this.body.x, y: this.body.y, cx: this.camX, cy: this.camY };
        this.tick();
        this.camStep();
        if (this.mode !== 'walk') break;
      }
      this.face();
    }
    this.draw(this.mode === 'walk' ? this.acc / STEP : 1);
  }

  private tick() {
    const b = this.body;
    // (zelf bewegen of springen: dan pas gaat de uitleg onderin weg)
    const moving = this.jumpTap || ['a', 'd', 'arrowleft', 'arrowright', 's', 'arrowdown', ' ', 'z'].some(k => this.held.has(k));
    const ev = hubStep(b, this.input0(), this.hub, this.d.rings ?? 0);
    this.ticks++;
    // geluid (de geluiden van SA3) en de veer
    if (ev.jumped) audio.sfx('jump', { volume: 0.55 });
    if (ev.rolled || ev.rev) audio.sfx('spindash', { volume: 0.5 });
    if (ev.released) audio.sfx('spinrelease', { volume: 0.6 });
    if (ev.sprung) { audio.sfx('spring', { volume: 0.6 }); this.spring.play('fac_spring_go'); }
    if (b.braking && !this.wasBraking) audio.sfx('skid', { volume: 0.6 });
    this.animate(ev);
    this.wasBraking = b.braking;
    // remmen: stofwolkjes bij de voeten
    if (b.braking && this.ticks % 4 === 0) this.skidPuff();
    // met je hoofd tegen een monitor: een open monitor spring je in, anders kaats je terug; tegen de pipe: de training
    const hit = ev.bonkedOn, tv = hit && this.tvs.find(t => t.solids.includes(hit));
    if (tv) {
      if (tv.m.state === 'open') { this.enterTv(tv); return; }
      this.bonk(tv.rect, tv.m.state === 'locked' ? 'LOCKED' : 'CLEAR!', tv.m.state === 'locked' ? '#c8cee8' : '#7cf07c');
    } else if (hit === PIPE_HIT) {
      if (this.trainShut) this.bonk(PIPE_HIT, 'CLOSED!', '#c8cee8');
      else if (this.d.train) { this.bonk(PIPE_HIT, 'TRAINING!', KIT.textGold); this.openShop(); }
      else this.bonk(PIPE_HIT, 'SOON!', KIT.textGold);
    }
    // Tails wacht op je (begin van een run): bij hem blijft Sonic staan, ook als hij erover springt (dan als hij landt).
    // Met aanraken loop je niet: dan begint het vanzelf, kort nadat Sonic geland is.
    if (this.gift?.waiting && b.ground && (b.x <= TAILS_REACH || (controls.look === 'touch' && this.ticks > 60))) { this.beginGift(); return; }
    // de chao begint te praten als je bij hem aankomt (niet bij het eerste bezoek: dan vertelt Tails het)
    const near = Math.abs(b.x - CHAO.x) < 40 && Math.abs(b.y - room.floor) < 30;
    if (near && !this.chaoNear && !this.talk && !this.gift && this.chao.visible) this.chaoTalk();
    this.chaoNear = near;
    if (this.talk && !this.talk.getData('closing') && (Math.abs(b.x - CHAO.x) > 170 || b.y < room.machine.bottom)) this.talk.emit('close');
    // de banner: pas wisselen als hij er even is (niet bij elke monitor waar hij langs rent)
    const s = this.spot(), key = s.kind === 'tv' ? `tv:${s.tv.m.slot}` : s.kind;
    if (key !== this.spotKey) { this.spotKey = key; this.spotT = 0; }
    else if (++this.spotT === 12) this.setBanner(s);
    // de uitleg onderin weg zodra je zelf beweegt (Duncan: niet na een paar seconden, en niet al bij de val van de spawn)
    if (moving) this.hideHints();
  }

  /** Ergens tegenaan van onderen dat (nog) niet open is: hij kaatst terug, met een woordje erbij. */
  private bonk(r: HubRect, word: string, color: string) {
    this.body.vy = 1.5;
    audio.sfx(word === 'LOCKED' || word === 'CLOSED!' ? 'errorclick' : 'cursormove', { volume: 0.6 });
    this.cameras.main.shake(80, 0.003);
    const x = (r.x + r.w / 2 - this.camX) * S, y = (r.y + r.h - this.camY) * S + 6;
    const t = text(this, x, y, word, color, 8, '#000000', 3).setOrigin(0.5, 0).setDepth(19);
    this.tweens.add({ targets: t, y: y + 14, alpha: 0, duration: 700, delay: 250, onComplete: () => t.destroy() });
  }

  /** Een stofwolkje bij de voorste voet (remmen), dat wegwaait. */
  private skidPuff() {
    const b = this.body, p = this.add.sprite(b.x + b.face * 8, b.y + 2, 'factory', 'fac_dust_skid_0').setFlipX(b.face === 1);
    this.world.addAt(p, this.world.getIndex(this.sonic));
    p.play('fac_dust_skid').once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => p.destroy());
    this.tweens.add({ targets: p, x: p.x - b.face * 6, y: p.y - 5, duration: 240 });
  }

  /**
   * De animatie kiezen, elke frame, zoals SA3 (de frames en hun duur komen uit de decompilatie, zie tools/build_factory.py):
   * per toestand een begin-animatie die doorloopt in een lus (remmen, de veer, omhoog kijken, duwen, balanceren, liggen).
   * Rennen heeft 5 fases; hoe harder, hoe sneller de benen (0,75 x de snelheid), en een nieuwe fase begint bij zijn eerste frame.
   */
  private animate(ev: HubEvents) {
    const b = this.body, s = this.sonic, sp = Math.abs(b.vx), cur = s.anims.currentAnim?.key ?? '';
    const is = (...k: string[]) => k.includes(cur);
    // omdraaien gaat even voor: kort (2 frames), of na het remmen de slip-draai (8 frames)
    if (ev.turned && b.ground) { this.lockT = this.wasBraking ? 8 : 2; this.start(this.wasBraking ? 'fac_skidturn' : 'fac_turn'); return; }
    if (this.lockT > 0) { this.lockT--; if (b.ground && !b.ball && !ev.jumped && b.vx * b.face >= 0) return; this.lockT = 0; }
    const still = b.ground && sp === 0 && !b.crouch && !b.look && b.dash === 0 && !b.push && !b.edge;
    // (praat Tails of de chao met hem, of staat het relic-venster open: dan let hij op en gaat hij niet liggen)
    this.stillT = still && !this.gift && !this.talk ? this.stillT + 1 : 0;
    let key: string, then: string | undefined, rate = 1;
    if (b.dash > 0) {
      // spin dash: elke keer opladen knijpt de bal samen (de rev-frames), daarna weer de gewone draai
      if (ev.rev && is('fac_dash', 'fac_dash_rev')) { this.start('fac_dash_rev', 'fac_dash'); return; }
      key = is('fac_dash_rev') ? cur : 'fac_dash';
    } else if (b.crouch) key = 'fac_crouch';
    else if (b.look) { key = is('fac_lookup_loop') ? cur : 'fac_lookup'; then = 'fac_lookup_loop'; }
    else if (!b.ground) {
      if (b.ball) {
        // vlak voor de landing komen de benen eruit (SA3: vallend, de grond minder dan 32 px onder hem)
        if (b.vy > 0 && b.jumped && floorBelow(b, this.hub) <= 32) { key = is('fac_uncurl') ? cur : 'fac_uncurl_in'; then = 'fac_uncurl'; }
        else key = 'fac_ball';
      } else if (b.sprung) {
        // de veer: omhoog, op het hoogste punt draait hij om, en dan vallen
        if (b.vy < 0) { key = is('fac_spring') ? cur : 'fac_spring_in'; then = 'fac_spring'; }
        else { key = is('fac_fall') ? cur : 'fac_apex'; then = 'fac_fall'; }
      } else { key = cur.startsWith('fac_run') ? cur : 'fac_run0'; rate = s.anims.timeScale; }   // (van een rand gelopen: hij blijft rennen, zoals SA3)
    }
    else if (b.roll) key = 'fac_roll';
    else if (b.braking) {
      if (!is('fac_brake', 'fac_brake_in', 'fac_slide', 'fac_slide_in')) this.slideBrake = sp > 7;
      const [inn, loop] = this.slideBrake ? ['fac_slide_in', 'fac_slide'] : ['fac_brake_in', 'fac_brake'];
      key = is(loop) ? loop : inn; then = loop;
    } else if (b.push) { key = is('fac_push') ? cur : 'fac_push_in'; then = 'fac_push'; }
    else if (b.edge) {
      // balanceren: met zijn gezicht naar de rand, of met zijn rug ernaartoe
      const [inn, loop] = b.edge === b.face ? ['fac_edgef_in', 'fac_edgef'] : ['fac_edgeb_in', 'fac_edgeb'];
      key = is(loop) ? loop : inn; then = loop;
    } else if (sp > 0) {
      key = `fac_run${sp <= 1.25 ? 0 : sp <= 2.5 ? 1 : sp <= 4 ? 2 : sp <= 7 ? 3 : 4}`;
      rate = Phaser.Math.Clamp(0.75 * sp, 0.5, 8);
    } else if (this.stillT > 360) { key = is('fac_wait_loop') ? cur : 'fac_wait'; then = 'fac_wait_loop'; }
    else if (is('fac_crouch', 'fac_crouch_up')) { key = 'fac_crouch_up'; then = 'fac_idle'; }
    else if (is('fac_lookup', 'fac_lookup_loop', 'fac_lookup_back')) { key = 'fac_lookup_back'; then = 'fac_idle'; }
    else key = 'fac_idle';
    if (cur !== key) this.start(key, then);
    s.anims.timeScale = rate;
  }

  /** Een animatie beginnen (en wat er daarna komt). */
  private start(key: string, then?: string) {
    const s = this.sonic;
    s.anims.chain();
    s.play(key);
    if (then && then !== key) s.anims.chain(then);
    s.anims.timeScale = 1;
  }

  /** Welke kant Sonic op kijkt, en de stofwolk achter de spin dash. */
  private face() {
    const b = this.body;
    this.sonic.setFlipX(b.face === 1);
    this.dashDust.setVisible(b.dash > 0).setFlipX(b.face === 1);
    if (b.dash > 0 && (this.dashDust.anims.currentAnim?.key !== 'fac_dust_dash' || !this.dashDust.anims.isPlaying)) this.dashDust.play('fac_dust_dash');
  }

  /**
   * De camera (elke frame, zoals SA3): opzij loopt hij precies met Sonic mee, met een stukje vooruit dat 1 px per frame
   * verschuift. Omhoog/omlaag alleen als het moet: op de grond rustig naar de goede hoogte, in de lucht pas als hij bijna uit
   * beeld gaat (bij een gewone sprong blijft de camera dus stil staan).
   */
  private camStep() {
    const b = this.body;
    this.lead += Math.sign(Phaser.Math.Clamp(Math.round(b.vx * 6), -40, 40) - this.lead);
    this.camX = Phaser.Math.Clamp(b.x - VIEW_W / 2 + this.lead, 0, room.w - VIEW_W);
    // omhoog kijken of hurken: na 40 frames kijkt de camera mee (2 px per frame, tot 70 omhoog of 60 omlaag)
    this.lookT = b.look || b.crouch ? this.lookT + 1 : 0;
    const want = this.lookT > 40 ? (b.look ? -70 : 60) : 0;
    this.camLook += Phaser.Math.Clamp(want - this.camLook, -2, 2);
    let cy = this.camY;
    if (b.ground) cy += Phaser.Math.Clamp(b.y - FEET_Y + this.camLook - cy, -4, 4);
    else {
      if (bodyTop(b) < cy + 30) cy = bodyTop(b) - 30;
      if (b.y > cy + FEET_Y + 8) cy = b.y - FEET_Y - 8;
    }
    this.camY = Phaser.Math.Clamp(Math.round(cy), 0, room.h - VIEW_H);
  }

  /**
   * Tekenen, tussen de vorige en deze frame in (`a` = hoe ver): zo beweegt alles even vloeiend op elk scherm. Alles op hele
   * GBA-pixels, en Sonic precies even ver van de camera als in het spel (dan trilt hij niet tegen de achtergrond).
   */
  private draw(a: number) {
    const p = this.prev, b = this.body, L = Phaser.Math.Linear;
    const cx = L(p.cx, this.camX, a), cy = L(p.cy, this.camY, a), rx = Math.round(cx), ry = Math.round(cy);
    this.world.setPosition(-rx * S, -ry * S);
    this.bg.setTilePosition(rx * 0.5, ry * 0.5);
    this.chao.y = CHAO.y + Math.round(Math.sin(this.time.now / 320) * 2);
    if (this.mode !== 'walk') return;
    const sx = rx + Math.round(L(p.x, b.x, a) - cx), sy = ry + Math.round(L(p.y, b.y, a) - cy);
    this.sonic.setPosition(sx, sy + SINK + 2);
    this.dashDust.setPosition(sx - b.face * 18, sy + 2);
  }

  // ---------------------------------------------------------------- de training: pas na zone 1
  /** Rechtsboven: TRAIN (pas na zone 1; met een gouden rand als je een ticket hebt) en ZONES. */
  private hudBtns(): KeyBtn[] {
    return [
      ...(this.trainShut ? [] : [{ k: 'v', label: 'TRAIN', col: 'blue' as const, act: () => this.openShop(), mark: this.hasTicket }]),
      { k: 'b', label: 'ZONES', col: 'gold', act: () => this.openMenu() },
    ];
  }
  /** Een ticket (groen, paars of goud) dat je nog kunt gebruiken (de training is open). */
  private get hasTicket() {
    const t = this.d.train?.wallet.tickets;
    return !this.trainShut && !!t && t.train + t.move + t.gold > 0;
  }
  /**
   * Een ticket voor de training (Duncan, 19 dec 2026): TRAIN krijgt een gouden rand en onder de pipe wipt het witte
   * SA3-pijltje (zoals onder een open monitor: hier spring je in). Weg zodra je je tickets gebruikt hebt.
   */
  private ticketMark() {
    this.zones.set(this.hudBtns());
    if (this.hasTicket && !this.ticketArrow) {
      const img = this.add.image(room.pipe.x + room.pipe.w / 2, room.pipe.y + room.pipe.h + 10, 'factory', 'fac_uparrow_0'), y0 = img.y;
      this.world.add(img);
      const tween = this.tweens.addCounter({ from: 0, to: 4, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: t => img.setY(y0 - Math.round(t.getValue() ?? 0)) });
      this.ticketArrow = { img, tween };
    } else if (!this.hasTicket && this.ticketArrow) {
      this.ticketArrow.tween.remove();
      this.ticketArrow.img.destroy();
      this.ticketArrow = undefined;
    }
  }
  /** Het eerste bezoek (het begin van de run) is de training nog dicht: met 100 rings koop je daar toch nog niks. */
  private get trainShut() { return !!this.d.train && !!this.d.first; }
  /** Het bezoek na zone 1: de training is net open. */
  private get trainNew() { return !!this.d.train && !this.d.first && this.d.step === 1; }

  /**
   * Het schermpje boven de pipe: zolang de training dicht is ruis met CLOSED (net als een dichte monitor). Open: het gewone
   * scherm van de machine (Duncan haalde OPEN! en het pijltje eronder weer weg; de chao en de banner zeggen het al).
   */
  private pipeSign() {
    if (!this.trainShut) return;
    const c = this.add.container(0, 0);
    this.world.add(c);
    // (de ruis-frames zijn 46 x 28 met de ruis in het midden; een stuk ter grootte van het schermpje)
    c.add(this.add.sprite(PIPE_SCR.x - 7, PIPE_SCR.y - 5, 'factory', 'fac_static_0').setOrigin(0).setCrop(7, 5, PIPE_SCR.w, PIPE_SCR.h).play('fac_static'));
    this.caption(c, 'CLOSED', '#c8cee8', false, PIPE_SCR);
  }

  // ---------------------------------------------------------------- Tails en de start-relic
  /** Tails en de goal ring op je pad (achter Sonic); de chao, ZONES en TRAIN wachten tot je gekozen hebt. */
  private makeGift(o: StartRelic) {
    this.chao.setVisible(false);
    this.zones.setVisible(false);
    this.gift = new TailsGift(this, o, {
      behind: objs => objs.forEach(obj => this.world.addAt(obj, this.world.getIndex(this.sonic))),
      front: objs => this.world.add(objs),
      tapped: () => { if (this.mode === 'walk' && this.body.ground) this.beginGift(); },
      picked: () => this.giftPicked(),
      near: () => Math.abs(this.body.x - CHAO.x) <= 170 && this.body.y >= room.machine.bottom,
      talk: (pages, onEnd) => { this.talk?.emit('close'); this.talkBox('tails', pages, onEnd); },
      done: () => this.giftDone(),
    });
  }

  /** Sonic is bij Tails (of je klikte hem aan): hij blijft staan en kijkt naar hem, en Tails begint. */
  private beginGift() {
    if (!this.gift?.waiting) return;
    this.mode = 'relic';
    const b = this.body;
    Object.assign(b, { vx: 0, braking: false, dash: 0, roll: false, ball: false, crouch: false, look: false, push: 0, edge: 0 });
    b.face = b.x >= TAILS_X ? -1 : 1;
    // (lag hij al, dan staat hij op voor Tails en blijft hij daarna niet meteen weer liggen)
    this.stillT = 0;
    this.held.clear();
    this.jumpTap = false;
    this.jumpWas = true;
    this.dashDust.setVisible(false);
    this.start('fac_idle');
    this.face();
    this.hints.setVisible(false);
    this.gift.begin(b.x);
  }

  /** Gekozen: weer lopen, en ZONES en TRAIN komen terug. */
  private giftPicked() {
    this.held.clear();
    this.jumpTap = false;
    this.jumpWas = true;
    this.mode = 'walk';
    this.hints.setVisible(true);
    this.zones.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.zones, alpha: 1, duration: 300 });
  }

  /**
   * Tails is weg. De chao komt deze keer niet (Duncan): Tails heeft al verteld waar alles is; vanaf het volgende bezoek
   * (na zone 1) zweeft de chao hier en vertelt hij het.
   */
  private giftDone() {
    this.gift = undefined;
  }

  // ---------------------------------------------------------------- de chao en de shop
  /** De chao praat (vanaf het tweede bezoek; het eerste keer vertelt Tails dit, voor hij wegvliegt). */
  private chaoTalk() {
    // (na zone 1 is de training net open: dat zegt hij eerst)
    this.talkBox('chao', this.trainNew ? [
      'Hi Sonic! The {n}TRAINING{/} is open now! Jump into the red {s}pipe{/} to the {g}left{/} for new moves.',
      `Then take the {s}spring{/} up to the {n}zone monitors{/}. In a hurry? ${by('Click', 'Press', 'Tap')} {n}ZONES{/} or {n}TRAIN{/} up top!`,
    ] : [
      'Hi Sonic! The {n}TRAINING{/} is just to the {g}left{/}. Keep going and take the {s}spring{/} up to the {n}zone monitors{/}!',
      `In a hurry? ${by('Click', 'Press', 'Tap')} {n}ZONES{/} or {n}TRAIN{/} up top. No walking needed!`,
    ]);
  }

  /**
   * Iemand praat (zoals de tips in SA3: een tekstvak bovenin, de tekst wordt getypt), in onze stijl: een vak met de chao of
   * Tails erin en de belangrijke woorden in kleur. De stukjes na elkaar, dan weer weg; tikken = verder. Loopt Sonic ver weg
   * of gaat hij de machine op, dan gaat het vak meteen dicht. `onEnd`: als het vak dicht is (Tails vliegt dan weg).
   */
  private talkBox(who: 'chao' | 'tails', pages: string[], onEnd?: () => void) {
    const X = 12, Y = BANNER_H + 16, BW = 304, TX = X + 58, COLS = Math.floor((BW - 58 - 14) / 8) - 2, LH = 11;
    const plain = pages.map(p => p.replace(/\{[a-z]\}|\{\/\}/g, ''));
    const lines = Math.max(...plain.map(p => wrapChars(p, COLS).length));
    const BH = Math.max(52, lines * LH + 18);
    const c = this.add.container(0, 0).setDepth(23), g = this.add.graphics();
    this.talk = c;
    bold(g, X, Y, BW, BH, 0x1a2a6a, 0x0a1040, 8);
    const name = text(this, 0, 0, who === 'tails' ? 'TAILS' : 'CHAO', KIT.textInk, 8), nw = name.width + 14, tag = this.add.graphics();
    bold(tag, X + 14, Y - 8, nw, 14, KIT.gold, KIT.goldDark, 4);
    // de chao zoals hij in de kamer zweeft; Tails met zijn portret (op ware grootte, naar de tekst toe, onderin het vak)
    const icon = who === 'tails' && this.textures.exists('portrait_tails')
      ? this.add.image(X + 32, Y + BH, 'portrait_tails').setOrigin(0.5, 1).setFlipX(true)
      : this.add.sprite(X + 32, Y + BH / 2, 'factory', 'fac_chao_0').setScale(S).play('fac_chao');
    const body = this.add.container(0, 0), mask = this.make.graphics({}, false);
    body.setMask(mask.createGeometryMask());
    const hit = this.add.zone(X, Y - 8, BW, BH + 8).setOrigin(0).setInteractive({ useHandCursor: true });
    c.add([g, tag, centerIn(name, X + 14, Y - 8, nw, 14, 4), icon, body, hit]);
    c.setAlpha(0).setY(-6);
    this.tweens.add({ targets: c, alpha: 1, y: 0, duration: 180, ease: 'Cubic.easeOut' });
    let page = -1, typing: Phaser.Tweens.Tween | undefined, wait: Phaser.Time.TimerEvent | undefined, finish: (() => void) | undefined;
    const close = () => {
      if (c.getData('closing')) return;
      c.setData('closing', true);
      wait?.remove(); typing?.stop(); finish = undefined;
      this.tweens.add({ targets: c, alpha: 0, y: -6, duration: 160, onComplete: () => { c.destroy(); mask.destroy(); if (this.talk === c) this.talk = undefined; onEnd?.(); } });
    };
    // (Sonic loopt ver weg of gaat de machine op: dan meteen dicht)
    c.once('close', close);
    const next = () => {
      wait?.remove();
      if (++page >= pages.length) { close(); return; }
      body.removeAll(true);
      const ls = wrapChars(plain[page], COLS).map(l => l.length), all = ls.reduce((a, n) => a + n, 0);
      const ty = Y + Math.round((BH - ls.length * LH) / 2) + 1;
      richText(this, TX, ty, pages[page], COLS, LH, '#ffffff', body, undefined, '#000000');
      // typen: per regel van links naar rechts zichtbaar maken (hoe breed een regel echt is: de rand om de letters telt mee)
      const parts = body.list as Phaser.GameObjects.Text[];
      const wide = ls.map((_, i) => Math.max(8, ...parts.filter(o => Math.abs(o.y - (ty + i * LH)) < 1).map(o => o.x + o.width - TX)));
      const show = (n: number) => {
        mask.clear().fillStyle(0xffffff);
        let left = n;
        // (een regel: de letters beginnen 2 px onder zijn y, met de g en de rand eronder is hij een hele regel hoog)
        ls.forEach((len, i) => { const k = Math.max(0, Math.min(len, left)); left -= len; if (k > 0) mask.fillRect(TX - 3, ty + i * LH - 1, (wide[i] * k) / len + 4, LH + 1); });
      };
      show(0);
      const done = () => { finish = typing = undefined; show(all); wait = this.time.delayedCall((1000 + all * 35) * holdFactor(), next); };
      typing = this.tweens.addCounter({ from: 0, to: all, duration: all * charDelay(), onUpdate: t => show(Math.floor(t.getValue() ?? 0)), onComplete: done });
      finish = () => { typing?.stop(); done(); };
    };
    // tikken (of Z): de tekst meteen af, of het volgende stukje
    const tap = () => { if (c.getData('closing')) return; if (finish) finish(); else next(); };
    c.setData('tap', tap);
    hit.on('pointerdown', tap);
    next();
  }

  /** TRAIN (V, de knop, of tegen de pipe springen): de training (training.ts). Zonder team (een test) alleen een woordje. */
  private openShop() {
    if (this.mode !== 'walk' || this.gift?.waiting) return;
    if (this.trainShut) {
      audio.sfx('errorclick', { volume: 0.5 });
      const t = text(this, KEYS_RIGHT, BANNER_H + 12, 'OPENS AFTER ZONE 1', '#c8cee8', 8, '#000000', 3).setOrigin(1, 0).setDepth(23);
      this.tweens.add({ targets: t, y: t.y + 10, alpha: 0, duration: 700, delay: 700, onComplete: () => t.destroy() });
      return;
    }
    const d = this.d.train;
    if (d) {
      this.mode = 'menu';
      this.hud(false);
      audio.sfx('confirm', { volume: 0.6 });
      this.training = new Training(this, d, () => { this.training = undefined; this.held.clear(); this.jumpTap = false; this.hud(true); this.ticketMark(); this.mode = 'walk'; });
      return;
    }
    audio.sfx('errorclick', { volume: 0.5 });
    const t = text(this, KEYS_RIGHT - this.zones.span / 2, BANNER_H + 12, 'SOON!', KIT.textGold, 8, '#000000', 3).setOrigin(0.5, 0).setDepth(23);
    this.tweens.add({ targets: t, y: t.y + 10, alpha: 0, duration: 700, delay: 500, onComplete: () => t.destroy() });
  }

  // ---------------------------------------------------------------- een monitor in
  /** Sonic wordt het scherm in gezogen (achter de tv), dan het kaartje met de zone. */
  private enterTv(tv: Tv) {
    this.mode = 'card';
    this.dashDust.setVisible(false);
    audio.sfx('spindash', { volume: 0.6 });
    const cx = tv.rect.x + SCR.x + SCR.w / 2, cy = tv.rect.y + SCR.y + SCR.h / 2;
    this.sonic.play('fac_ball');
    this.tweens.add({ targets: this.sonic, x: cx, y: cy + 10, scale: 0.2, alpha: 0, duration: 260, ease: 'Cubic.easeIn', onComplete: () => this.openCard(tv, true) });
  }

  /**
   * Het kaartje: bovenin de banner van de zone (plaatje, naam, ZONE n en Calm / Wild), dan wat het zone-effect doet en wat
   * Calm of Wild betekent. GO = naar de zone; INFO = het zone-venster (alles over de zone, zoals bij de zonekaarten);
   * BACK = Sonic springt het scherm weer uit (`inside`) of je loopt gewoon verder. Kiezen met A/D of de pijltjes, of de
   * toets van de knop.
   */
  private openCard(tv: Tv, inside: boolean) {
    this.mode = 'card';
    this.hud(false);
    const m = tv.m, o = m.option, c = this.add.container(0, 0).setDepth(40);
    this.overlay = c;
    c.add(this.add.rectangle(0, 0, W, H, 0x05061a, 0.72).setOrigin(0).setInteractive());
    // de banner van de zone, met ZONE n eronder
    const TOP = 26, head = this.add.container(0, TOP), info = this.infoFor({ kind: 'tv', tv });
    info.sub = m.zone === 'final' ? `WAVE ${FINAL_WAVE}` : `ZONE ${Math.min(9, this.d.step + 1)}`;
    info.subColor = KIT.textGold;
    this.drawBanner(head, info, W - 12, false);
    const edge = this.add.graphics();
    edge.fillStyle(KIT.ink).fillRect(0, TOP - 2, W, 2).fillRect(0, TOP + BANNER_H, W, 2);
    checker(edge, 0, TOP + BANNER_H + 2, W, 6, 3);
    edge.fillStyle(KIT.ink).fillRect(0, TOP + BANNER_H + 5, W, 1);
    c.add([head, edge]);
    // wat je daar te wachten staat
    const fx = ZONES.find(z => z.id === m.zone)?.effect;
    const [top, bottom] = o?.wild ? [0x8a1a2a, 0x3a0a14] : o ? [0x1a3a9a, 0x0a1448] : [0x1a2a6a, 0x0a1040];
    const panel = this.add.container(0, 0), pg = this.add.graphics();
    panel.add(pg);
    let y = TOP + BANNER_H + 26;
    const line = (label: string, col: string, body: string) => {
      panel.add(text(this, 42, y, label, col, 8, '#000000', 3));
      y += 12 + richText(this, 42, y + 12, body, 50, 11, '#ffffff', panel, undefined, '#000000') * 11 + 6;
    };
    if (m.zone === 'final') line('FINAL BOSS', '#ff8a7a', "{b}Dr. Eggman's{/} last machine waits here. There is {b}no way back{/}.");
    else if (fx) line(fx.name, fx.color, ZONE_TIP[fx.kind]);
    else line('NO ZONE EFFECT', '#c8cee8', 'Just you and the badniks.');
    // (de een-na-laatste tab van het zone-venster is altijd Calm of Wild)
    if (o) { const ts = zoneTopics(m.zone, o.wild), t = ts[ts.length - 2]; line(t.title ?? t.name, t.col, t.text.join(' ')); }
    // het vak zo breed als de tekst (minstens zo breed als GO!), en met zijn schuine rand meegerekend precies in het midden
    const words = panel.list.filter(o => o !== pg) as Phaser.GameObjects.Text[];
    const PAD = 16, LEAN = 10, pw = Math.max(240, Math.ceil(Math.max(...words.map(o => o.x + o.width)) - 42) + 2 * PAD);
    const px = Math.round(W / 2 - (pw + LEAN) / 2);
    words.forEach(o => { o.x += px + PAD - 42; });
    bold(pg, px, TOP + BANNER_H + 18, pw, y - (TOP + BANNER_H + 12), top, bottom, LEAN);
    c.add(panel);
    // GO / INFO / BACK (INFO: het zone-venster, met tabs; bij een keuze ook wat Calm of Wild doet. Niet bij de eindbaas)
    let win: ReturnType<typeof zoneWindow> | undefined;
    const hasInfo = m.zone !== 'final';
    const openInfo = () => {
      if (win || this.mode !== 'card') return;
      win = zoneWindow(this, o ?? { zone: m.zone }, { ready: () => this.go(tv), back: () => shut(), redraw: () => undefined });
      win.c.setDepth(41);
      audio.sfx('confirm', { volume: 0.6 });
    };
    const shut = () => { if (!win) return; win.c.destroy(); win = undefined; audio.sfx('back'); };
    // INFO en BACK naast elkaar, daaronder een grote GO! (zoals READY in het zone-venster)
    const btns: KeyBtn[] = [
      ...(hasInfo ? [{ k: 'i', label: 'INFO', col: 'dark' as const, act: () => openInfo() }] : []),
      { ...BACK, act: () => close() },
    ];
    const keys = keyBar(this, W / 2, y + 12, btns, { align: 'center', up: 6, down: 4 });
    const goBtn = this.bigButton(W / 2, y + 36, 'GO!', () => this.go(tv));
    c.add([keys, goBtn.c]);
    // kiezen met de pijltjes of WASD: GO! (-1) of een knop in de rij erboven; Z / Enter / spatie drukt hem in. Begint op GO!
    let pick = -1;
    const show = () => { keys.focus(pick); goBtn.set(pick < 0); };
    show();
    const move = (to: number) => { if (to === pick) return; pick = to; show(); audio.sfx('cursormove'); };
    const last = btns.length - 1;
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 160 });
    audio.sfx('confirm', { volume: 0.6 });
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.repeat) return;
      if (win) {
        // in het venster: links/rechts (of omhoog/omlaag) = een andere tab, Z = naar de zone, X of I = terug naar het kaartje
        if (['arrowleft', 'a', 'arrowup', 'w'].includes(k)) win.move(-1);
        else if (['arrowright', 'd', 'arrowdown', 's'].includes(k)) win.move(1);
        else if (['z', 'enter', ' '].includes(k)) this.go(tv);
        else if (['x', 'escape', 'backspace', 'b', 'i'].includes(k)) shut();
        return;
      }
      if (['arrowup', 'w'].includes(k)) move(pick < 0 ? 0 : pick);
      else if (['arrowdown', 's'].includes(k)) move(-1);
      else if (['arrowleft', 'a'].includes(k)) move(pick < 0 ? 0 : Phaser.Math.Wrap(pick - 1, 0, last + 1));
      else if (['arrowright', 'd'].includes(k)) move(pick < 0 ? last : Phaser.Math.Wrap(pick + 1, 0, last + 1));
      else if (['z', 'enter', ' '].includes(k)) { if (pick < 0) this.go(tv); else keys.pressFocused(); }
      else if (k === 'i' && hasInfo) openInfo();
      else if (['x', 'escape', 'backspace', 'b'].includes(k)) close();
    };
    // (even wachten: de spatie van de sprong telt niet als GO)
    const readyAt = this.time.now + ((window as unknown as { __noInputLock?: boolean }).__noInputLock ? 0 : 350);
    const guard = (e: KeyboardEvent) => { if (this.time.now >= readyAt) onKey(e); };
    this.input.keyboard!.on('keydown', guard);
    const close = () => {
      if (this.mode !== 'card') return;
      this.input.keyboard!.off('keydown', guard);
      audio.sfx('back');
      win?.c.destroy();
      win = undefined;
      c.destroy();
      this.overlay = undefined;
      this.held.clear();
      this.jumpWas = true;
      this.jumpTap = false;
      this.hud(true);
      // uit het scherm springen (als hij erin zat), dan weer lopen
      if (inside) {
        const b = this.body;
        Object.assign(b, newBody(tv.rect.x + tv.rect.w / 2, tv.rect.y + tv.rect.h + HUB_PHYS.ballH + 1), { ground: false, ball: true, vy: 1, face: b.face, jumped: true });
        this.sonic.setScale(1).setAlpha(1);
        audio.sfx('spring', { volume: 0.5 });
      }
      this.mode = 'walk';
    };
  }

  /**
   * Een grote gouden knop, zoals READY in het zone-venster: het woord groot in het midden, de toets klein rechts. Gekozen of
   * de muis erop: lichter goud met een witte rand. `x` is het midden, `y` de bovenkant.
   */
  private bigButton(x: number, y: number, label: string, act: () => void) {
    // (de knop loopt schuin: met die 8 px erbij staat hij precies in het midden)
    const w = 208, h = 23, c = this.add.container(Math.round(x - (w + 8) / 2), y), g = this.add.graphics();
    const t = text(this, w / 2, 4, label, KIT.textInk, 16).setOrigin(0.5, 0);
    const key = controls.look !== 'touch' ? [text(this, w - 14, 8, controls.name('z'), '#8a4a00', 8)] : [];
    let chosen = false;
    const paint = (on: boolean) => { g.clear(); bold(g, 0, 0, w, h, on ? 0xfff27a : KIT.gold, on ? 0xffb000 : KIT.goldDark, 8, on ? KIT.paper : KIT.ink); };
    const z = this.add.zone(-6, -4, w + 12, h + 8).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerover', () => paint(true)).on('pointerout', () => paint(chosen)).on('pointerdown', act);
    c.add([g, t, ...key, z]);
    paint(false);
    return { c, set: (on: boolean) => { chosen = on; paint(on); } };
  }

  // ---------------------------------------------------------------- ZONES: de keuze (muis, touch)
  /**
   * ZONES: de zone(s) waar je nu heen kunt, in een brede band in het midden van het scherm (Duncan, 19 dec).
   * - Twee (een routekeuze): schuin in tweeën met OR, Calm links en Wild rechts; aanklikken of Z = daarheen.
   * - Eén (zone 1 en 2, of als er maar één open is, en de eindbaas): NEXT ZONE, de hele band, en een grote GO!.
   * INFO (links van BACK) opent het zone-venster; bij een keuze staan beide zones in de kop, de andere donker met een pijltje.
   * Wat je aanwijst licht op en beweegt: de echte achtergrond uit het gevecht, met zijn sfeer (zoeklichten, vonkjes, ...).
   */
  private openMenu() {
    if (this.mode !== 'walk' || this.gift?.waiting) return;
    // (Calm links, Wild rechts, zoals op de zonekaarten altijd; in de rij hangen ze op hun eigen plek)
    const open = this.tvs.filter(t => t.m.state === 'open').sort((a, b) => Number(!!a.m.option?.wild) - Number(!!b.m.option?.wild));
    if (!open.length) return;
    this.mode = 'menu';
    this.hud(false);
    const one = open.length === 1, final = open[0].m.zone === 'final';
    // (zonder keuze geen Calm of Wild)
    const items = open.map(t => ({ zone: t.m.zone, wild: open.length > 1 ? t.m.option?.wild : undefined }));
    const c = this.add.container(0, 0).setDepth(40);
    c.add(this.add.rectangle(0, 0, W, H, 0x05061a, 0.72).setOrigin(0).setInteractive());
    c.add(centerIn(text(this, 0, 0, one ? 'NEXT ZONE' : 'CHOOSE YOUR ZONE', KIT.text, 16, '#000000', 5), 0, 30, W, 16));
    let choice = 0, win: ReturnType<typeof zoneWindow> | undefined;
    const draw = () => cards.forEach((k, i) => k.set(i === choice));
    const pick = (i: number) => { const tv = open[i]; done(); this.go(tv); };
    const cards = this.zoneBand(c, items, i => ({
      over: () => { if (!win && choice !== i) { choice = i; audio.sfx('cursormove'); draw(); } },
      // (aanraken: de eerste tik kiest hem alleen, de tweede gaat erheen; met de muis is een klik meteen raak)
      tap: (p: Phaser.Input.Pointer) => { if (win) return; const was = choice === i; choice = i; draw(); if (!onlyPicks(p, was)) pick(i); },
    }));
    const keys = keyBar(this, W / 2, BAND.y1 + 16, [
      ...(final ? [] : [{ k: 'i', label: 'INFO', col: 'dark' as const, act: () => openInfo() }]),
      { ...BACK, act: () => close() },
    ], { align: 'center', up: 6, down: 8 });
    c.add(keys);
    // één zone: daaronder een grote GO! (zoals op het kaartje)
    if (one) { const go = this.bigButton(W / 2, BAND.y1 + 40, 'GO!', () => pick(0)); go.set(true); c.add(go.c); }
    // het zone-venster van zone i; bij een keuze staat de andere ernaast in de kop (aanklikken, of links/rechts = daarheen)
    const showWin = (i: number) => {
      win?.c.destroy();
      win = zoneWindow(this, items[i], { ready: () => pick(i), back: () => closeWin(), redraw: () => undefined }, one ? undefined : { other: items[1 - i], left: i === 0, swap: () => swap() });
      win.c.setDepth(41);
    };
    const swap = () => { if (!win || one) return; choice = 1 - choice; draw(); showWin(choice); audio.sfx('cursormove'); };
    const openInfo = () => { if (win || final) return; showWin(choice); audio.sfx('confirm', { volume: 0.6 }); };
    const closeWin = () => { if (!win) return; win.c.destroy(); win = undefined; audio.sfx('back'); };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (win) {
        // in het venster: omhoog/omlaag = een andere tab, links/rechts = de andere zone (de kant van de pijl), Z = erheen
        if (['arrowup', 'w'].includes(k)) win.move(-1);
        else if (['arrowdown', 's'].includes(k)) win.move(1);
        else if ((['arrowleft', 'a'].includes(k) && choice === 1) || (['arrowright', 'd'].includes(k) && choice === 0 && !one)) swap();
        else if (['z', 'enter', ' '].includes(k) && !e.repeat) pick(choice);
        else if (['x', 'escape', 'backspace', 'b', 'i'].includes(k) && !e.repeat) closeWin();
        return;
      }
      // (links = de linker zone (Calm), rechts = de rechter (Wild); eerst wisselde elke pijl, dus links op Calm koos Wild)
      const want = ['arrowleft', 'a'].includes(k) ? 0 : ['arrowright', 'd'].includes(k) ? 1 : -1;
      if (!one && want >= 0) { if (want !== choice) { choice = want; audio.sfx('cursormove'); draw(); } }
      else if (['z', 'enter', ' '].includes(k) && !e.repeat) pick(choice);
      else if (k === 'i' && !e.repeat) openInfo();
      else if (['x', 'escape', 'backspace', 'b'].includes(k) && !e.repeat) close();
    };
    this.input.keyboard!.on('keydown', onKey);
    const done = () => { this.input.keyboard!.off('keydown', onKey); win?.c.destroy(); win = undefined; cards.forEach(k => k.set(false)); c.destroy(); };
    const close = () => { done(); audio.sfx('back'); this.held.clear(); this.jumpTap = false; this.hud(true); this.mode = 'walk'; };
    draw();
  }

  /**
   * De zones in een brede band in het midden van het scherm: één over de hele breedte, of twee schuin in tweeën (Calm links,
   * Wild rechts) met OR op de scheiding. In elk deel het level (de achtergrond uit het gevecht), de naam, het zone-effect in
   * zijn kleur en wat Calm of Wild doet, en bovenop het CALM / WILD!-label. Wat je aanwijst is fel met een witte rand en
   * beweegt: de echte achtergrond met zijn sfeer (de zoeklichten van Ice Paradise, de vonkjes van Hot Crater, ...); de ander
   * staat stil en is donker.
   */
  private zoneBand(c: Phaser.GameObjects.Container, items: Array<{ zone: string; wild?: boolean }>, on: PickOn): Pick[] {
    const { y0, y1, top: T, bottom: B } = BAND, bh = y1 - y0, two = items.length > 1;
    const polys = two ? [[[0, y0], [T, y0], [B, y1], [0, y1]], [[T, y0], [W, y0], [W, y1], [B, y1]]] : [[[0, y0], [W, y0], [W, y1], [0, y1]]];
    // (de labels liggen over de rand van de band: een eigen laag bovenop)
    const tags = this.add.container(0, 0);
    const cards = items.map((o, i): Pick => {
      const k = this.add.container(0, 0), pts = polys[i].map(([x, y]) => new Phaser.Geom.Point(x, y)), mg = this.make.graphics({}, false);
      mg.fillStyle(0xffffff).fillPoints(pts, true);
      const mask = mg.createGeometryMask(), final = o.zone === 'final', z = ZONES.find(q => q.id === o.zone), fx = z?.effect;
      // het level op 2x (zoals in het gevecht): het stuk dat ook in de banner staat, iets ruimer
      const ay = Phaser.Math.Clamp((BANNER_Y[o.zone] ?? 36) - 14, 0, 111 - bh / 2), ax = !two ? 0 : i === 0 ? -100 : 170, art = this.add.image(ax, y0 - ay * 2, zoneArt(this, o.zone)).setOrigin(0).setScale(2).setMask(mask);
      const sh = this.add.graphics().setMask(mask);
      sh.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.9, 0.9).fillRect(0, y0 + 18, W, bh - 18);
      // (midden van het deel onderaan, waar de tekst staat: dan raakt die de schuine scheiding niet)
      const cx = !two ? W / 2 : i === 0 ? B / 2 : (B + W) / 2;
      const lines: Phaser.GameObjects.Text[] = [text(this, cx, y1 - 52, final ? 'FINAL ZONE' : (z?.name ?? o.zone).toUpperCase(), KIT.text, 16, '#000000', 5).setOrigin(0.5, 0),
        text(this, cx, y1 - 30, final ? 'FINAL BOSS' : fx ? fx.name.toUpperCase() : 'NO ZONE EFFECT', final ? '#ff8a7a' : fx ? fx.color : '#c8cee8', 8, '#000000', 3).setOrigin(0.5, 0)];
      // (Calm heelde eerst 25%: nu ben je na elke zone toch weer vol; Wild zegt nu ook hoeveel meer rings)
      if (o.wild !== undefined) lines.push(text(this, cx, y1 - 17, o.wild ? `Tougher enemies, x${WILD.rings} rings` : 'Normal enemies', o.wild ? '#ff8a7a' : '#7cd0ff', 8, '#000000', 3).setOrigin(0.5, 0));
      else lines.forEach(l => { l.y += 7; });
      const tagBits: Phaser.GameObjects.GameObject[] = [];
      if (o.wild !== undefined) {
        const tw = o.wild ? 72 : 64, tg = this.add.graphics();
        bold(tg, cx - tw / 2, y0 - 9, tw, 18, o.wild ? KIT.red : KIT.blue, o.wild ? KIT.redDark : KIT.blueDark, 5);
        tagBits.push(tg, centerIn(text(this, 0, 0, o.wild ? 'WILD!' : 'CALM', KIT.text, 8, '#000000', 3), cx - tw / 2, y0 - 9, tw, 18, 5));
        tags.add(tagBits);
      }
      const dim = this.add.graphics(), edge = this.add.graphics();
      dim.fillStyle(0x05061a, 0.6).fillPoints(pts, true);
      edge.lineStyle(3, 0xffffff).strokePoints(pts, true);
      const xs = polys[i].map(q => q[0]), hit = this.add.zone(Math.min(...xs), y0, Math.max(...xs) - Math.min(...xs), bh).setOrigin(0).setInteractive({ useHandCursor: true });
      const h = on(i);
      hit.on('pointerover', h.over).on('pointerdown', h.tap);
      // (het bewegende level komt tussen het plaatje en het donkere verloop)
      const liveAt = this.add.container(0, 0);
      k.add([art, liveAt, sh, ...lines, dim, edge, hit]);
      c.add(k);
      let live: (() => void) | undefined;
      const alive = (on: boolean) => {
        if (on && !live) { live = liveZone(this, o.zone, liveAt, polys[i], ax, y0 - ay * 2); art.setVisible(false); }
        else if (!on && live) { live(); live = undefined; liveAt.removeAll(true); art.setVisible(true); }
      };
      return { c: k, set: sel => { dim.setVisible(!sel); edge.setVisible(sel); tagBits.forEach(t => (t as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(sel ? 1 : 0.6)); alive(sel); } };
    });
    // de randen van de band, en bij twee de scheiding met OR in het midden
    const g = this.add.graphics(), mx = (T + B) / 2, my = (y0 + y1) / 2;
    g.fillStyle(KIT.ink).fillRect(0, y0 - 2, W, 2).fillRect(0, y1, W, 2);
    c.add([g, tags]);
    if (two) {
      g.lineStyle(7, KIT.ink).lineBetween(T, y0, B, y1).lineStyle(2, KIT.gold).lineBetween(T, y0, B, y1);
      g.fillStyle(KIT.ink).fillCircle(mx, my, 17).fillStyle(KIT.gold).fillCircle(mx, my, 15).fillStyle(KIT.goldDark).slice(mx, my, 15, 0, Math.PI, false).fillPath();
      c.add(centerIn(text(this, 0, 0, 'OR', KIT.textInk, 8), mx - 15, my - 7, 30, 14));
    }
    return cards;
  }

  // ---------------------------------------------------------------- weg
  /** Naar de zone van deze monitor: de Heroes-panelen vegen dicht, dan gaat het gevecht verder (met de gekozen optie). */
  private go(tv: Tv) {
    if (this.mode === 'done') return;
    this.mode = 'done';
    audio.sfx('confirm2');
    void heroesCover(this, battleTimeScale()).then(() => {
      const from = this.scene.get(this.d.from);
      this.scene.stop();
      this.scene.resume(this.d.from);
      from.events.emit('mapdone', tv.m.option);
    });
  }
}

/** (voor tests en de console) */
export const FACTORY = { room, S, VIEW_W, VIEW_H, ROOM, controls };
