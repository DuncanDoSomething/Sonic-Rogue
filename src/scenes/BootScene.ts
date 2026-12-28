import Phaser from 'phaser';
import sonicPng from '../assets/sonic.png';
import sonicAtlas from '../assets/sonic.json';
import sonicAnims from '../assets/sonic_anims.json';
import tailsPng from '../assets/tails.png';
// extra Sonic- en Tails-frames voor de team-move cutscenes (tools/build_team_frames.py)
import teamSonicPng from '../assets/teamsonic.png';
import teamSonicAtlas from '../assets/teamsonic.json';
import teamSonicAnims from '../assets/teamsonic_anims.json';
import teamTailsPng from '../assets/teamtails.png';
import teamTailsAtlas from '../assets/teamtails.json';
import teamTailsAnims from '../assets/teamtails_anims.json';
import tailsAtlas from '../assets/tails.json';
import tailsAnims from '../assets/tails_anims.json';
import knucklesPng from '../assets/knuckles.png';
import knucklesAtlas from '../assets/knuckles.json';
import knucklesAnims from '../assets/knuckles_anims.json';
import creamPng from '../assets/cream.png';
import creamAtlas from '../assets/cream.json';
import creamAnims from '../assets/cream_anims.json';
import amyPng from '../assets/amy.png';
import amyAtlas from '../assets/amy.json';
import amyAnims from '../assets/amy_anims.json';
import shadowPng from '../assets/shadow.png';
import shadowAtlas from '../assets/shadow.json';
import shadowAnims from '../assets/shadow_anims.json';
import chaos0Png from '../assets/chaos0.png';
import chaos0Atlas from '../assets/chaos0.json';
import chaos0Anims from '../assets/chaos0_anims.json';
import gammaPng from '../assets/gamma.png';
import gammaAtlas from '../assets/gamma.json';
import gammaAnims from '../assets/gamma_anims.json';
import gemerlPng from '../assets/gemerl.png';
import gemerlAtlas from '../assets/gemerl.json';
import gemerlAnims from '../assets/gemerl_anims.json';
import rougePng from '../assets/rouge.png';
import rougeAtlas from '../assets/rouge.json';
import rougeAnims from '../assets/rouge_anims.json';
import emerlSonicPng from '../assets/emerl_sonic.png';
import emerlSonicAtlas from '../assets/emerl_sonic.json';
import emerlSonicAnims from '../assets/emerl_sonic_anims.json';
import emerlTailsPng from '../assets/emerl_tails.png';
import emerlTailsAtlas from '../assets/emerl_tails.json';
import emerlTailsAnims from '../assets/emerl_tails_anims.json';
import emerlKnucklesPng from '../assets/emerl_knuckles.png';
import emerlKnucklesAtlas from '../assets/emerl_knuckles.json';
import emerlKnucklesAnims from '../assets/emerl_knuckles_anims.json';
import emerlAmyPng from '../assets/emerl_amy.png';
import emerlAmyAtlas from '../assets/emerl_amy.json';
import emerlAmyAnims from '../assets/emerl_amy_anims.json';
import emerlCreamPng from '../assets/emerl_cream.png';
import emerlCreamAtlas from '../assets/emerl_cream.json';
import emerlCreamAnims from '../assets/emerl_cream_anims.json';
import emerlShadowPng from '../assets/emerl_shadow.png';
import emerlShadowAtlas from '../assets/emerl_shadow.json';
import emerlShadowAnims from '../assets/emerl_shadow_anims.json';
import eggmanPng from '../assets/eggman.png';
import eggmanAtlas from '../assets/eggman.json';
import eggmanAnims from '../assets/eggman_anims.json';
import eggBossesPng from '../assets/eggbosses.png';
import eggBossesAtlas from '../assets/eggbosses.json';
import eggBossesAnims from '../assets/eggbosses_anims.json';
import eggroboPng from '../assets/eggrobo.png';
import eggroboAtlas from '../assets/eggrobo.json';
import eggroboAnims from '../assets/eggrobo_anims.json';
// de Hyper Eggrobo: twee vuisten, de reuzenrobot en Eggman in de open cockpit (tools/build_hyperrobo.py)
import hyperRoboPng from '../assets/hyperrobo.png';
import hyperRoboAtlas from '../assets/hyperrobo.json';
import hyperRoboAnims from '../assets/hyperrobo_anims.json';
import sonicFxPng from '../assets/sonicfx.png';
import sonicFxAtlas from '../assets/sonicfx.json';
import sonicFxAnims from '../assets/sonicfx_anims.json';
import tailsFxPng from '../assets/tailsfx.png';
import tailsFxAtlas from '../assets/tailsfx.json';
import tailsFxAnims from '../assets/tailsfx_anims.json';
import amyFxPng from '../assets/amyfx.png';
import amyFxAtlas from '../assets/amyfx.json';
import amyFxAnims from '../assets/amyfx_anims.json';
import shadowKitPng from '../assets/shadowkit.png';
import shadowKitAtlas from '../assets/shadowkit.json';
import shadowKitAnims from '../assets/shadowkit_anims.json';
import knuxKitPng from '../assets/knuxkit.png';
import knuxKitAtlas from '../assets/knuxkit.json';
import knuxKitAnims from '../assets/knuxkit_anims.json';
import superKitPng from '../assets/superkit.png';
import superKitAtlas from '../assets/superkit.json';
import superKitAnims from '../assets/superkit_anims.json';
import creamKitPng from '../assets/creamkit.png';
import creamKitAtlas from '../assets/creamkit.json';
import creamKitAnims from '../assets/creamkit_anims.json';
import sbMovesPng from '../assets/sbmoves.png';
import sbMovesAtlas from '../assets/sbmoves.json';
import sbMovesAnims from '../assets/sbmoves_anims.json';
import knucklesBallPng from '../assets/knuckles_ball.png';
import knucklesBallAtlas from '../assets/knuckles_ball.json';
import knucklesBallAnim from '../assets/knuckles_ball_anim.json';
import shadowBallPng from '../assets/shadow_ball.png';
import shadowBallAtlas from '../assets/shadow_ball.json';
import shadowBallAnim from '../assets/shadow_ball_anim.json';
import shadowFxPng from '../assets/shadowfx.png';
import shadowFxAtlas from '../assets/shadowfx.json';
import shadowFxAnims from '../assets/shadowfx_anims.json';
import badniksPng from '../assets/badniks.png';
import badniksAtlas from '../assets/badniks.json';
// ranks, de rank-meter en de zone-uitslag (Sonic Rush + Sonic Advance 2, zie tools/build_rankfx.py)
import rankfxPng from '../assets/rankfx.png';
import rankfxAtlas from '../assets/rankfx.json';
import badnikAnims from '../assets/badnik_anims.json';
// Silver: al zijn poses en zijn puin (tools/build_silver.py)
import silverPng from '../assets/silver.png';
import silverAtlas from '../assets/silver.json';
import silverAnims from '../assets/silver_anims.json';
import silverEspPng from '../assets/silveresp.png';
import silverEspAtlas from '../assets/silveresp.json';
import silverEspAnims from '../assets/silveresp_anims.json';
import silverFxPng from '../assets/silverfx.png';
// de Sonic Factory (hub): Sonic en de schermen (tools/build_factory.py)
import factoryPng from '../assets/factory/factory.png';
import factoryAtlas from '../assets/factory/factory.json';
import factoryAnims from '../assets/factory/factory_anims.json';
// Tails in de Sonic Factory (de start-relic): staan, juichen en vliegen, elk frame op dezelfde plek (tools/build_tails_hub.py)
import tailsHubPng from '../assets/factory/tails_hub.png';
import tailsHubAtlas from '../assets/factory/tails_hub.json';
import tailsHubAnims from '../assets/factory/tails_hub_anims.json';
import battleFxPng from '../assets/battlefx.png';
import battleFxAtlas from '../assets/battlefx.json';
import battleFxAnims from '../assets/battlefx_anims.json';
import silverFxAtlas from '../assets/silverfx.json';
import silverFxAnims from '../assets/silverfx_anims.json';
// kogels, vlammen en losse poses van de badniks (tools/build_badnik_fx.py)
import badnikFxPng from '../assets/badnikfx.png';
import badnikFxAtlas from '../assets/badnikfx.json';
import badnikFxAnims from '../assets/badnikfx_anims.json';
import uiPng from '../assets/ui/ui.png';
import uiAtlas from '../assets/ui/ui.json';
import emeraldsPng from '../assets/bg/emeralds.png';
import emeraldsAtlas from '../assets/bg/emeralds.json';
import fxPng from '../assets/fx.png';
import fxAtlas from '../assets/fx.json';
// Sonic Advance 3: schokgolf-ring (32x32), voor het impact-frame bij crits en super effective klappen; rij 2 = goud (crits)
import saFxPng from '../assets/sa_fx.png';
// Sunset Hill: de waterval op de achtergrond in 7 frames (uit een opname van het echte spel; in de rip staat hij stil)
import sunsetFallsPng from '../assets/sunset_falls.png';
// platte hoofdjes (Sonic Advance 3, met hun witte rand) voor het naamtabje boven het tekstvak; Shadow is een omgekleurde Super Sonic
import tabIconsPng from '../assets/ui/tab_icons.png';
import fxAnims from '../assets/fx_anims.json';
import sonicIdlePng from '../assets/sonic_idle.png';
import sonicIdleAtlas from '../assets/sonic_idle.json';
import sonicIdleAnim from '../assets/sonic_idle_anim.json';
import amyIdlePng from '../assets/amy_idle.png';
import amyIdleAtlas from '../assets/amy_idle.json';
import amyIdleAnim from '../assets/amy_idle_anim.json';
import tailsSitPng from '../assets/tails_sit.png';
import tailsSitAtlas from '../assets/tails_sit.json';
import tailsSitAnim from '../assets/tails_sit_anim.json';
import amyVictoryPng from '../assets/amy_victory.png';
import amyVictoryAtlas from '../assets/amy_victory.json';
import amyVictoryAnim from '../assets/amy_victory_anim.json';
import sonicBossWinPng from '../assets/sonic_bosswin.png';
import sonicBossWinAtlas from '../assets/sonic_bosswin.json';
import sonicBossWinAnim from '../assets/sonic_bosswin_anim.json';
// Cream's idle uit Sonic Advance 2 (tools/build_cream_idle.py)
import creamIdlePng from '../assets/cream_idle.png';
import creamIdleAtlas from '../assets/cream_idle.json';
import creamIdleAnim from '../assets/cream_idle_anim.json';
// Tails: een nieuwe victory (duim omhoog) en zwaaien in de lucht voor de Sonic Factory (tools/build_gif_anim.py, uit Duncans GIF's)
import tailsVictoryPng from '../assets/tails_victory.png';
import tailsVictoryAtlas from '../assets/tails_victory.json';
import tailsVictoryAnim from '../assets/tails_victory_anim.json';
import tailsWavePng from '../assets/tails_wave.png';
import tailsWaveAtlas from '../assets/tails_wave.json';
import tailsWaveAnim from '../assets/tails_wave_anim.json';

/**
 * Animaties uit een referentie-GIF (tools/build_idle_gif.py): eigen atlas met de originele uitlijning en timing.
 * Ze vervangen een animatie met dezelfde naam uit de sheet-atlas (zoals tails_sit en amy_victory).
 */
const GIF_IDLES: Array<[string, unknown, { key: string; texture: string; repeat?: number; frames: Array<{ frame: string; duration: number }> }]> = [
  [sonicIdlePng, sonicIdleAtlas, sonicIdleAnim],
  [amyIdlePng, amyIdleAtlas, amyIdleAnim],
  [tailsSitPng, tailsSitAtlas, tailsSitAnim],
  [amyVictoryPng, amyVictoryAtlas, amyVictoryAnim],
  [sonicBossWinPng, sonicBossWinAtlas, sonicBossWinAnim],
  [creamIdlePng, creamIdleAtlas, creamIdleAnim],
  [tailsVictoryPng, tailsVictoryAtlas, tailsVictoryAnim],
  [tailsWavePng, tailsWaveAtlas, tailsWaveAnim],
  // spin-bal voor Knuckles en Shadow (tools/build_balls.py)
  [knucklesBallPng, knucklesBallAtlas, knucklesBallAnim],
  [shadowBallPng, shadowBallAtlas, shadowBallAnim],
];
// films van de team moves: verhaalscènes, portretten en de lucht uit Advance 2 en 3 (tools/build_film_art.py)
import filmArtPng from '../assets/filmart.png';
import filmArtAtlas from '../assets/filmart.json';
import filmSkyPng from '../assets/filmsky.png';
import filmLeafPng from '../assets/filmleaf.png';
import { EMERALDS } from '../data/zones';
import { preloadSounds } from '../audio';

// alle losse plaatjes uit assets/bg en assets/menu (key = bestandsnaam zonder .png)
const BG_IMAGES = {
  ...import.meta.glob('../assets/bg/*.png', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../assets/menu/*.png', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../assets/factory/factory_*.png', { eager: true, query: '?url', import: 'default' }),
} as Record<string, string>;
// grote artworks voor de ultimate cut-in (key = cutin_<id>)
const CUTINS = import.meta.glob('../assets/cutin/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
// SA3-duo-art voor de team-move cut-in (key = duo_<a>_<b>, zie tools/build_duo_art.py)
const DUOS = import.meta.glob('../assets/duo/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

type AnimFrame = string | { frame: string; duration: number };
interface CharAnim { key: string; frames: AnimFrame[]; frameRate: number; repeat: number; }

const CHARACTERS: Array<[string, string, unknown, Record<string, CharAnim>]> = [
  ['sonic', sonicPng, sonicAtlas, sonicAnims as Record<string, CharAnim>],
  ['tails', tailsPng, tailsAtlas, tailsAnims as Record<string, CharAnim>],
  ['knuckles', knucklesPng, knucklesAtlas, knucklesAnims as Record<string, CharAnim>],
  ['cream', creamPng, creamAtlas, creamAnims as Record<string, CharAnim>],
  ['amy', amyPng, amyAtlas, amyAnims as Record<string, CharAnim>],
  ['shadow', shadowPng, shadowAtlas, shadowAnims as Record<string, CharAnim>],
  // Eggman (main boss): zelfde opzet als de characters
  ['eggman', eggmanPng, eggmanAtlas, eggmanAnims as Record<string, CharAnim>],
  ['eggrobo', eggroboPng, eggroboAtlas, eggroboAnims as Record<string, CharAnim>],
  ['hyperrobo', hyperRoboPng, hyperRoboAtlas, hyperRoboAnims as Record<string, CharAnim>],
  // Eggman's machines per zone (tools/eggbosses/build.py): elke frame met een anker op de voet
  ['eggbosses', eggBossesPng, eggBossesAtlas, eggBossesAnims as Record<string, CharAnim>],
  // zone bosses (wave 10 / 30 / 50 / 70) en Rouge (rival): tools/build_sb_char.py + tools/specs/*.json
  ['chaos0', chaos0Png, chaos0Atlas, chaos0Anims as Record<string, CharAnim>],
  ['gamma', gammaPng, gammaAtlas, gammaAnims as Record<string, CharAnim>],
  ['gemerl', gemerlPng, gemerlAtlas, gemerlAnims as Record<string, CharAnim>],
  ['rouge', rougePng, rougeAtlas, rougeAnims as Record<string, CharAnim>],
  // Emerl (wave 5): een atlas per character dat hij kopieert (tools/specs/emerl_*.json)
  ['emerl_sonic', emerlSonicPng, emerlSonicAtlas, emerlSonicAnims as Record<string, CharAnim>],
  ['emerl_tails', emerlTailsPng, emerlTailsAtlas, emerlTailsAnims as Record<string, CharAnim>],
  ['emerl_knuckles', emerlKnucklesPng, emerlKnucklesAtlas, emerlKnucklesAnims as Record<string, CharAnim>],
  ['emerl_amy', emerlAmyPng, emerlAmyAtlas, emerlAmyAnims as Record<string, CharAnim>],
  ['emerl_cream', emerlCreamPng, emerlCreamAtlas, emerlCreamAnims as Record<string, CharAnim>],
  ['emerl_shadow', emerlShadowPng, emerlShadowAtlas, emerlShadowAnims as Record<string, CharAnim>],
  // Sonic Battle-moves van het team en hun effecten ('knuckles_windmill', 'sbfx_kboom', ...; tools/build_sb_moves.py)
  ['sbmoves', sbMovesPng, sbMovesAtlas, sbMovesAnims as Record<string, CharAnim>],
  ['sonicfx', sonicFxPng, sonicFxAtlas, sonicFxAnims as Record<string, CharAnim>],
  ['tailsfx', tailsFxPng, tailsFxAtlas, tailsFxAnims as Record<string, CharAnim>],
  ['amyfx', amyFxPng, amyFxAtlas, amyFxAnims as Record<string, CharAnim>],
  ['shadowkit', shadowKitPng, shadowKitAtlas, shadowKitAnims as Record<string, CharAnim>],
  ['knuxkit', knuxKitPng, knuxKitAtlas, knuxKitAnims as Record<string, CharAnim>],
  ['superkit', superKitPng, superKitAtlas, superKitAnims as Record<string, CharAnim>],
  ['silver', silverPng, silverAtlas, silverAnims as Record<string, CharAnim>],
  ['silveresp', silverEspPng, silverEspAtlas, silverEspAnims as Record<string, CharAnim>],
  ['battlefx', battleFxPng, battleFxAtlas, battleFxAnims as Record<string, CharAnim>],
  ['silverfx', silverFxPng, silverFxAtlas, silverFxAnims as Record<string, CharAnim>],
  ['creamkit', creamKitPng, creamKitAtlas, creamKitAnims as Record<string, CharAnim>],
  ['teamsonic', teamSonicPng, teamSonicAtlas, teamSonicAnims as Record<string, CharAnim>],
  ['teamtails', teamTailsPng, teamTailsAtlas, teamTailsAnims as Record<string, CharAnim>],
  ['factory', factoryPng, factoryAtlas, factoryAnims as Record<string, CharAnim>],
  ['tailshub', tailsHubPng, tailsHubAtlas, tailsHubAnims as Record<string, CharAnim>],
];

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    // atlas JSON wordt direct als object meegegeven (geen extra request nodig)
    for (const [key, png, json] of CHARACTERS) this.load.atlas(key, png, json as string);
    this.load.atlas('badniks', badniksPng, badniksAtlas as unknown as string);
    this.load.atlas('rankfx', rankfxPng, rankfxAtlas as unknown as string);
    this.load.atlas('badnikfx', badnikFxPng, badnikFxAtlas as unknown as string);
    this.load.atlas('emeralds', emeraldsPng, emeraldsAtlas as unknown as string);
    this.load.atlas('ui', uiPng, uiAtlas as unknown as string);
    this.load.atlas('fx', fxPng, fxAtlas as unknown as string);
    this.load.spritesheet('safx', saFxPng, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('sunset_falls', sunsetFallsPng, { frameWidth: 60, frameHeight: 54 });
    this.load.spritesheet('tabicons', tabIconsPng, { frameWidth: 16, frameHeight: 16 });
    this.load.atlas('shadowfx', shadowFxPng, shadowFxAtlas as unknown as string);
    this.load.atlas('filmart', filmArtPng, filmArtAtlas as unknown as string);
    this.load.image('filmsky', filmSkyPng);
    this.load.image('filmleaf', filmLeafPng);
    for (const [png, json, anim] of GIF_IDLES) this.load.atlas(anim.texture, png, json as string);
    for (const [path, url] of Object.entries(CUTINS)) this.load.image(`cutin_${path.split('/').pop()!.replace('.png', '')}`, url);
    for (const [path, url] of Object.entries(DUOS)) this.load.image(`duo_${path.split('/').pop()!.replace('.png', '')}`, url);
    preloadSounds(this);
    for (const [path, url] of Object.entries(BG_IMAGES)) {
      const key = path.split('/').pop()!.replace('.png', '');
      if (key !== 'emeralds') this.load.image(key, url);
    }
  }

  create() {
    // Cheese' hoofdje (12x12), voor de statussen van Cream in de HUD
    const kit = this.textures.get('creamkit'), cheese = kit.get('chz_stand_0');
    kit.add('cheese_icon', 0, cheese.cutX + 2, cheese.cutY + 3, 12, 12);
    // Character-animaties: 'sonic_idle', 'tails_punch', ...
    for (const [key, , , anims] of CHARACTERS) {
      for (const a of Object.values(anims)) {
        this.anims.create({
          key: a.key,
          frames: a.frames.map(f => (typeof f === 'string' ? { key, frame: f } : { key, frame: f.frame, duration: f.duration })),
          frameRate: a.frameRate,
          repeat: a.repeat,
        });
      }
    }
    // animaties uit een referentie-GIF (idles van Sonic en Amy, Tails na lang wachten, Amy's victory, Sonic's boss-overwinning)
    for (const [, , anim] of GIF_IDLES) {
      if (this.anims.exists(anim.key)) this.anims.remove(anim.key);
      this.anims.create({
        key: anim.key,
        frames: anim.frames.map(f => ({ key: anim.texture, frame: f.frame, duration: f.duration - 1 })),
        frameRate: 1000,
        repeat: anim.repeat ?? -1,
      });
    }
    // Super Sonic en effecten: 'ss_dash', 'fx_burst', 'cheese_fly', ...
    for (const a of Object.values(fxAnims as Record<string, CharAnim>)) {
      this.anims.create({ key: a.key, frames: a.frames.map(f => ({ key: 'fx', frame: f as string })), frameRate: a.frameRate, repeat: a.repeat });
    }
    // Shadow: Super Shadow en zijn chaos-effecten ('ssh_idle', 'sh_spear', ...)
    for (const a of Object.values(shadowFxAnims as Record<string, CharAnim>)) {
      this.anims.create({ key: a.key, frames: a.frames.map(f => ({ key: 'shadowfx', frame: f as string })), frameRate: a.frameRate, repeat: a.repeat });
    }
    // Badnik-animaties: '<id>_idle' loopt, '<id>_attack' speelt één keer
    for (const [name, frames] of Object.entries(badnikAnims as Record<string, string[]>)) {
      const isIdle = name.endsWith('_idle') && !name.startsWith('explosion');
      this.anims.create({
        key: name.startsWith('explosion') ? 'explosion' : name,
        frames: frames.map(f => ({ key: 'badniks', frame: f })),
        frameRate: isIdle ? 8 : 12,
        repeat: isIdle ? -1 : 0,
      });
    }
    for (const [key, frames] of Object.entries(badnikFxAnims as Record<string, string[]>)) this.anims.create({ key, frames: frames.map(f => ({ key: 'badnikfx', frame: f })), frameRate: 14, repeat: 0 });
    // Chaos Emeralds: korte glim, dan even rust
    for (const c of EMERALDS) {
      this.anims.create({
        key: `emerald_${c}`,
        frames: Array.from({ length: 8 }, (_, i) => ({ key: 'emeralds', frame: `emerald_${c}_${i}` })),
        frameRate: 12, repeat: -1, repeatDelay: 1600,
      });
    }
    // rings, glinsters en monitor-rook
    const strip = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => ({ key: 'ui', frame: `${prefix}_${i}` }));
    this.anims.create({ key: 'ring_spin', frames: strip('ring', 4), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'sparkle', frames: strip('sparkle', 4), frameRate: 14, repeat: 0 });
    this.anims.create({ key: 'smoke', frames: strip('smoke', 4), frameRate: 12, repeat: 0 });
    this.anims.create({ key: 'bigring_spin', frames: strip('bigring', 7), frameRate: 10, repeat: -1 });
    // schokgolf van het impact-frame (crits en super effective klappen)
    this.anims.create({ key: 'sa_ring', frames: this.anims.generateFrameNumbers('safx', { start: 0, end: 7 }), frameRate: 22, repeat: 0 });
    this.anims.create({ key: 'sunset_falls', frames: this.anims.generateFrameNumbers('sunset_falls', { start: 0, end: 6 }), frameRate: 12.5, repeat: -1 });
    // goud-witte versie voor crits (tweede rij van de sheet)
    this.anims.create({ key: 'sa_ring_gold', frames: this.anims.generateFrameNumbers('safx', { start: 8, end: 15 }), frameRate: 22, repeat: 0 });
    // shield-bubbel en Toy Kingdom-ballonnen (losse plaatjes uit assets/menu)
    this.anims.create({ key: 'shield', frames: Array.from({ length: 6 }, (_, i) => ({ key: `fx_shield_${i}` })), frameRate: 12, repeat: -1 });
    // zeemeeuw uit de Advance 2-intro
    this.anims.create({ key: 'intro_bird', frames: [{ key: 'intro_bird_0' }, { key: 'intro_bird_1' }], frameRate: 5, repeat: -1 });
    for (const c of ['blue', 'yellow', 'red', 'green']) {
      this.anims.create({ key: `balloon_${c}`, frames: [0, 1, 2, 1].map(i => ({ key: `fx_balloon_${c}_${i}` })), frameRate: 4, repeat: -1 });
    }
    this.makeSmallTextures();
    this.scene.start('Title');
  }

  private makeSmallTextures() {
    const g = this.add.graphics();
    // ring-icoon
    g.lineStyle(2, 0xf2c230).strokeCircle(6, 6, 4);
    g.fillStyle(0xfff1a8).fillRect(3, 3, 2, 2);
    g.generateTexture('ring', 12, 12);
    g.clear();
    // chili dog (shop-icoon), 16x10 pixels, wordt op 2x getekend
    g.fillStyle(0x3a1a08).fillRoundedRect(0, 3, 16, 7, 3);
    g.fillStyle(0xe8b060).fillRoundedRect(1, 4, 14, 5, 2);
    g.fillStyle(0x3a1a08).fillRoundedRect(0, 1, 16, 5, 2);
    g.fillStyle(0xc0503a).fillRoundedRect(1, 2, 14, 3, 1);
    g.fillStyle(0x7a2010);
    for (const [x, y] of [[2, 1], [5, 0], [8, 1], [11, 0], [13, 1], [4, 2], [9, 2]]) g.fillRect(x, y, 2, 1);
    g.fillStyle(0xf2d030).fillRect(3, 3, 3, 1).fillRect(8, 3, 4, 1);
    g.generateTexture('chilidog', 16, 10);
    g.clear();
    // projectiel (wordt per move getint)
    g.fillStyle(0xffffff).fillCircle(5, 5, 5);
    g.fillStyle(0xffffff, 0.6).fillCircle(5, 5, 3);
    g.generateTexture('spark', 10, 10);
    g.clear();
    // wit pixel-deeltje
    g.fillStyle(0xffffff).fillRect(0, 0, 3, 3);
    g.generateTexture('px', 3, 3);
    g.clear();
    // bewegende achtergrondlijnen (PokéRogue-stijl)
    g.fillStyle(0xffffff, 0.05);
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 96 + ((y * 37) % 60), 2);
    g.generateTexture('streaks', 256, 64);
    g.clear();
    // ('heart' en 'star' zijn plaatjes uit Sonic Advance 2: assets/menu, tools/build_battle_fx.py)
    // Chaos Drives (Sonic Adventure 2): glazen capsule met energie, 14x24; rood = ATK, paars = SPD, groen = DEF, geel = HP
    for (const [key, col, light] of [['chaosdrive', 0x2ed85a, 0x9affb0], ['drive_atk', 0xf03a2a, 0xffa08a], ['drive_spd', 0x9a4af0, 0xd8b0ff], ['drive_hp', 0xf2c230, 0xfff0a0]] as const) {
      g.fillStyle(0x10131c).fillRoundedRect(1, 0, 12, 24, 5);
      g.fillStyle(0xd8f0ff).fillRoundedRect(2, 1, 10, 22, 4);
      g.fillStyle(col).fillRoundedRect(3, 7, 8, 15, 3);
      g.fillStyle(light).fillRect(4, 8, 2, 10);
      g.fillStyle(0x7a8090).fillRect(2, 2, 10, 4);
      g.fillStyle(0xffffff).fillRect(3, 2, 2, 2);
      g.generateTexture(key, 14, 24);
      g.clear();
    }
    // Cores (Sonic Heroes): een gloeiende bol in de kleur van Speed, Power of Fly, 20x20
    for (const [key, dark, col, light] of [['core_spd', 0x0a2a9a, 0x2a7aff, 0x9ad0ff], ['core_atk', 0x8a1408, 0xf04a2a, 0xffb08a], ['core_def', 0x8a5a00, 0xf2c230, 0xfff0a0]] as const) {
      g.fillStyle(0x10131c).fillCircle(10, 10, 10);
      g.fillStyle(dark).fillCircle(10, 10, 9);
      g.fillStyle(col).fillCircle(10, 9, 7);
      g.fillStyle(light).fillCircle(8, 7, 4);
      g.fillStyle(0xffffff).fillCircle(7, 6, 2);
      g.generateTexture(key, 20, 20);
      g.clear();
    }
    // Move Chip: printplaatje met pootjes, 22x22
    g.fillStyle(0xb0b8c8);
    for (let i = 0; i < 4; i++) { g.fillRect(5 + i * 4, 0, 2, 3); g.fillRect(5 + i * 4, 19, 2, 3); g.fillRect(0, 5 + i * 4, 3, 2); g.fillRect(19, 5 + i * 4, 3, 2); }
    g.fillStyle(0x10131c).fillRect(3, 3, 16, 16);
    g.fillStyle(0x1f7a3a).fillRect(4, 4, 14, 14);
    g.fillStyle(0xf2c230).fillRect(7, 7, 8, 8);
    g.fillStyle(0xfff3a0).fillRect(8, 8, 3, 3);
    g.generateTexture('movechip', 22, 22);
    g.clear();
    // Training Ticket (groen), Move Ticket (paars) en Golden Ticket (goud): een kaartje met gaatjes opzij, een ster en een perforatie, 24x16
    for (const [key, fill, light, dark] of [['ticket_train', 0x2aa84a, 0x9af0a8, 0x0a5a20], ['ticket_move', 0x9a4ae0, 0xd8aaff, 0x4a1a7a], ['ticket_gold', 0xf2c230, 0xfff3a0, 0x9a5a00]] as const) {
      g.fillStyle(0x10131c).fillRect(0, 1, 24, 14);
      g.fillStyle(fill).fillRect(1, 2, 22, 12);
      g.fillStyle(light).fillRect(1, 2, 22, 2);
      g.fillStyle(dark).fillRect(1, 12, 22, 2);
      g.fillStyle(0x10131c).fillRect(0, 6, 2, 4).fillRect(22, 6, 2, 4);
      g.fillStyle(0xffffff);
      for (let y = 4; y < 12; y += 2) g.fillRect(16, y, 1, 1);
      g.fillRect(7, 4, 2, 7).fillRect(5, 6, 6, 3).fillRect(6, 5, 1, 1).fillRect(9, 5, 1, 1).fillRect(6, 9, 1, 1).fillRect(9, 9, 1, 1);
      g.generateTexture(key, 24, 16);
      g.clear();
    }
    // type-voordeel in het Fight-menu: een pijl met een steel, zwarte rand en een lichtrandje (groen omhoog, oranje omlaag), 9x9
    const ARROW = ['....#....', '...#L#...', '..#LLG#..', '.#LLGGG#.', '#LGGGGGD#', '###GGD###', '..#GGD#..', '..#GDD#..', '..#####..'];
    for (const [key, up, pal] of [['arrow_up', true, { L: 0xb8ffc0, G: 0x3cd85a, D: 0x14802a }], ['arrow_down', false, { L: 0xffd0a0, G: 0xff8a2a, D: 0xa03a00 }]] as const) {
      ARROW.forEach((row, ry) => [...row].forEach((ch, rx) => {
        if (ch === '.') return;
        g.fillStyle(ch === '#' ? 0x000000 : pal[ch as 'L' | 'G' | 'D']).fillRect(rx, up ? ry : 8 - ry, 1, 1);
      }));
      g.generateTexture(key, 9, 9);
      g.clear();
    }
    // Relic Capsule: een capsule uit de gacha-machine, bovenkant paars, onderkant wit, 20x20
    g.fillStyle(0x10131c).fillCircle(10, 10, 10);
    g.fillStyle(0xf0f0f8).fillCircle(10, 10, 9);
    g.fillStyle(0x9a4ae0).slice(10, 10, 9, Math.PI, 0, false).fillPath();
    g.fillStyle(0x10131c).fillRect(1, 9, 18, 2);
    g.fillStyle(0xd8b0ff).fillCircle(6, 6, 2);
    g.fillStyle(0xffffff).fillRect(5, 5, 1, 1);
    g.generateTexture('capsule', 20, 20);
    g.clear();
    // shop-heals: een hartje dat van onderen voor 25/50/75/100% gevuld is (hoeveel het geneest)
    const HEART = [
      '..XXX...XXX..',
      '.XXXXX.XXXXX.',
      'XXXXXXXXXXXXX',
      'XXXXXXXXXXXXX',
      'XXXXXXXXXXXXX',
      '.XXXXXXXXXXX.',
      '..XXXXXXXXX..',
      '...XXXXXXX...',
      '....XXXXX....',
      '.....XXX.....',
      '......X......',
    ];
    const at = (x: number, y: number) => HEART[y]?.[x] === 'X';
    for (const level of [25, 50, 75, 100]) {
      g.clear();
      const fillFrom = HEART.length - Math.round((HEART.length - 1) * level / 100) - 1; // rij waar de vulling begint
      HEART.forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== 'X') return;
        const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
        const filled = y >= fillFrom;
        const color = edge ? 0x10131c : filled ? (y === fillFrom && level < 100 ? 0xff8a9a : 0xe8243a) : 0x3a2836;
        g.fillStyle(color).fillRect(x + 1, y + 1, 1, 1);
      }));
      g.fillStyle(0xffffff).fillRect(3, 3, 2, 1).fillRect(3, 4, 1, 1); // glimlichtje
      g.generateTexture(`heart_${level}`, 15, 13);
    }
    g.destroy();
  }
}
