import Phaser from 'phaser';
import { settings } from './data/settings';

// ---------------------------------------------------------------------------
// Geluid. Muziek streamt via <audio> (snel starten, niet alles vooraf decoderen);
// korte geluiden (SFX en stemmen) gaan via Phaser en worden in de BootScene geladen.
// Alle bestanden staan in public/audio/ en worden met een relatief pad geladen.
// ---------------------------------------------------------------------------

const BASE = 'audio/';

/** Muziek per scherm/zone. Ontbrekende tracks vallen terug op 'fallback'. */
export const MUSIC = {
  title: 'music/title.mp3',
  charselect: 'music/charselect.mp3',
  charselect2: 'music/charselect2.mp3',
  route99: 'music/route99.mp3',
  sunset: 'music/sunset.mp3',
  toy: 'music/toy.mp3',
  twinkle: 'music/twinkle.mp3',
  leafforest: 'music/leafforest.mp3',
  hotcrater: 'music/hotcrater.mp3',
  musicplant: 'music/musicplant.mp3',
  iceparadise: 'music/iceparadise.mp3',
  skycanyon: 'music/skycanyon.mp3',
  boss: 'music/boss.mp3',
  eggman: 'music/eggman.mp3',
  // Sonic Advance 2: Boss - Pinch (Eggman's machine is enraged)
  eggmanpinch: 'music/eggmanpinch.mp3',
  victory: 'music/victory.mp3',
  finalboss: 'music/finalboss.mp3',
  ending: 'music/ending.mp3',
} as const;
export type MusicKey = keyof typeof MUSIC;

export const SFX_FILES = [
  'back', 'bigexplosion', 'bosshit', 'confirm', 'confirm2', 'cursormove', 'enemyhit', 'errorclick',
  'explosion', 'explosion2', 'heal1', 'hurtrings', 'jump', 'levelup', 'monitorbreak', 'ringchime',
  'ringcollect', 'spindash', 'statup', 'statdown', 'whoosh', 'punch',
  // Sonic Advance 3 (tools/build_sa3_sfx.py)
  'spinrelease', 'dash', 'cheese', 'creamfly', 'shield', 'spikes', 'speedup', 'freeze', 'skid',
  // Super Sonics laser (Super Combo)
  'beamcharge', 'laser',
  // gekozen op de luisterpagina (tools/build_voices.py)
  'countdone', 'mapmove', 'rocketup', 'rockethit', 'tailstip', 'relicget', 'emeraldget', 'timer', 'spring', 'note1', 'note2', 'note3', 'note4',
  // crit van jouw team (Pokémon Gen 3 "super effective"-klap, stilte vooraan eraf)
  'crit',
] as const;
export type SfxKey = typeof SFX_FILES[number];

// Even hard maken: de bestanden die van zichzelf harder zijn dan de rest gaan omlaag (gemeten met ffmpeg, dec 2026:
// geluiden naar gemiddeld -18,5 dB, muziek naar -17,5 LUFS). Nooit iemand omhoog.
const LOUD_SFX: Partial<Record<SfxKey, number>> = { bigexplosion: 0.5, confirm: 0.89, errorclick: 0.72, freeze: 0.49, jump: 0.91, punch: 0.87, rockethit: 0.91, statdown: 0.52, statup: 0.56, whoosh: 0.53 };
const LOUD_MUSIC: Partial<Record<MusicKey, number>> = { boss: 0.9, charselect2: 0.73, eggman: 0.78, eggmanpinch: 0.67, ending: 0.94, finalboss: 0.78, hotcrater: 0.93, iceparadise: 0.78, leafforest: 0.81, route99: 0.9, sunset: 0.92, title: 0.76, victory: 0.52 };
/** Alles samen: op vol volume is de game nog steeds niet oorverdovend. */
const MASTER = { music: 0.32, sfx: 0.5, voice: 0.42 };
/** Het streepje in de instellingen (0-10) loopt niet recht op: zo zit er ook onderin verschil tussen de standen. */
const level = (v: number) => Math.pow(v / 10, 1.4);

export const VOICE_FILES = [
  'sonicalright', 'sonicyeah', 'tailsalright', 'tailsyeah', 'knucklesalright', 'knucklescool',
  'creamalright', 'creamyeah', 'amywohoo', 'amyyeah', 'eggmanow',
  'shadowhah', 'shadowhmph', 'shadowhuh', 'shadowlaugh', 'shadowsweat', 'shadowult',
  'sonicult', 'tailsult', 'knucklesult', 'amyult', 'creamult', 'tailsbosswin', 'amybosswin', 'creambosswin',
  'eggmanlaugh', 'eggmantake', 'eggmanhows', 'eggmandefeat',
  'call_sonic', 'call_tails', 'call_knuckles', 'call_cream', 'call_amy',
  // iemand gaat KO, en iemand komt erin
  'ko_sonic', 'ko_tails', 'ko_knuckles', 'ko_amy', 'ko_cream', 'in_sonic', 'in_tails', 'in_knuckles', 'in_amy', 'in_cream',
  // de omroeper: begin van de run, en gewonnen
  'count3', 'count2', 'count1', 'countgo', 'congrats',
  'eggmanlittle', 'eggmanpay', 'rougehi', 'rougesee', 'rougegiggle', 'rougewell', 'rougehmm', 'tailshehe', 'knucklesha', 'chaohappy', 'chaohuh',
  // Silver heeft er maar een (en wat voor een)
  'silvernouse',
] as const;
export type VoiceKey = typeof VOICE_FILES[number];

/** Laadt alle korte geluiden in de BootScene. */
export function preloadSounds(scene: Phaser.Scene) {
  for (const k of SFX_FILES) scene.load.audio(`sfx_${k}`, `${BASE}sfx/${k}.mp3`);
  for (const k of VOICE_FILES) scene.load.audio(`voice_${k}`, `${BASE}voice/${k}.mp3`);
}

class AudioManager {
  private game?: Phaser.Game;
  private music?: HTMLAudioElement;
  private musicKey?: MusicKey;
  /** welke track er nu loopt (of net gestart is) */
  get track() { return this.musicKey; }
  private fadeTimer?: number;
  private pending = false;
  private lastPlayed: Record<string, number> = {};
  private jingle?: HTMLAudioElement;

  init(game: Phaser.Game) {
    this.game = game;
    // eerste klik/toets: muziek die nog niet mocht starten alsnog starten
    const unlock = () => { if (this.pending) this.music?.play().then(() => { this.pending = false; }).catch(() => {}); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    // (eerst wij, dan de schermen: het geluid van de knop waar je op drukt mag wel meteen mee)
    const wake = () => { const c = this.context; if (c && c.state !== 'running') { this.wokeAt = performance.now(); void c.resume().catch(() => {}); } };
    for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, true);
    this.limit();
    // ander venster: wat er nog klinkt stopt, anders gaat het verder als je terugkomt
    game.events.on(Phaser.Core.Events.BLUR, () => this.stopSounds());
    // telefoon of tablet: naar een andere app of tab (of het scherm op slot) = de muziek op pauze, terug = verder.
    // (op een pc speelt hij gewoon door als je een andere tab opent; de game zelf staat dan al stil, dat doet Phaser)
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      const check = () => this.setAway(document.hidden);
      document.addEventListener('visibilitychange', check);
      // (iOS zegt het soms alleen met pagehide/pageshow)
      window.addEventListener('pagehide', () => this.setAway(true));
      window.addEventListener('pageshow', check);
    }
  }

  /** telefoon: de game is niet in beeld (andere app of tab), de muziek staat stil tot je terug bent */
  private away = false;
  private setAway(away: boolean) {
    if (away === this.away) return;
    this.away = away;
    for (const el of [this.music, this.jingle]) {
      if (!el) continue;
      if (away) el.pause();
      // (mag het niet zonder tik, dan start hij bij de eerste tik, net als aan het begin)
      else el.play().catch(() => { if (el === this.music) this.pending = true; });
    }
    if (away) this.stopSounds();
  }

  /** Veel klappen tegelijk tellen bij elkaar op: een begrenzer houdt de pieken laag. */
  private limit() {
    const sm = this.game?.sound as Phaser.Sound.WebAudioSoundManager | undefined, c = this.context, out = sm?.masterVolumeNode;
    if (!c || !out) return;
    try {
      const comp = c.createDynamicsCompressor(), trim = c.createGain();
      comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.18;
      out.disconnect();
      // (de browser maakt alles na een compressor zelf harder, hier 2,17 keer: dat gaat er weer af)
      trim.gain.value = 0.46;
      out.connect(comp).connect(trim).connect(c.destination);
    } catch { /* dan maar zonder */ }
  }
  /**
   * Staat het geluid van de browser stil (nog nergens op geklikt, of je bent naar een ander venster), dan wachten geluiden
   * die je start allemaal, om later tegelijk en keihard af te gaan. Dus die starten we dan niet.
   */
  private get awake() { const c = this.context; return !c || c.state === 'running' || performance.now() - this.wokeAt < 250; }
  private get context() { return (this.game?.sound as Phaser.Sound.WebAudioSoundManager | undefined)?.context; }
  private wokeAt = -Infinity;
  /** Alle korte geluiden en stemmen houden op (de muziek niet). */
  stopSounds() { try { this.game?.sound.removeAll(); } catch { /* negeren */ } this.lastVoice = undefined; }

  private get musicVol() { return level(settings.musicVolume) * MASTER.music * (LOUD_MUSIC[this.playing ?? 'title'] ?? 1); }
  private get sfxVol() { return level(settings.sfxVolume) * MASTER.sfx; }
  private get voiceVol() { return level(settings.voiceVolume) * MASTER.voice; }
  /** welke track (of jingle) er nu klinkt, voor zijn eigen volume */
  private playing?: MusicKey;

  /** Start een track (met korte crossfade). Zelfde track = niks doen. */
  playMusic(key: MusicKey, loop = true) {
    if (this.musicKey === key && this.music && (!this.music.paused || this.pending)) return;
    this.stopJingle();
    this.stopMusic(250);
    const el = new Audio(BASE + MUSIC[key]);
    el.loop = loop;
    el.volume = 0;
    this.music = el;
    this.musicKey = key;
    this.playing = key;
    // (telefoon, game niet in beeld: pas spelen als je terug bent, zie setAway)
    if (!this.away) el.play().catch(() => { this.pending = true; });
    this.fadeTo(el, this.musicVol, 300);
  }

  stopMusic(fadeMs = 300) {
    const el = this.music;
    if (!el) return;
    this.music = undefined;
    this.musicKey = undefined;
    this.fadeTo(el, 0, fadeMs, () => { el.pause(); el.src = ''; });
  }

  /** Jingle (bijv. victory) en daarna de vorige track weer verder. */
  playJingle(key: MusicKey, then?: MusicKey) {
    const resume = then ?? this.musicKey;
    this.stopMusic(150);
    this.stopJingle();
    const el = new Audio(BASE + MUSIC[key]);
    this.playing = key;
    el.volume = this.musicVol;
    this.jingle = el;
    if (!this.away) el.play().catch(() => {});
    el.onended = () => {
      if (this.jingle === el) this.jingle = undefined;
      // alleen verder spelen als er intussen niet al een nieuwe track is gestart
      if (resume && !this.music) this.playMusic(resume);
    };
  }

  private stopJingle() {
    if (!this.jingle) return;
    this.jingle.pause();
    this.jingle.src = '';
    this.jingle = undefined;
  }

  /** Springt in de lopende track naar `seconds` (alleen vooruit), bijv. bij het skippen van de intro. */
  seekMusic(key: MusicKey, seconds: number) {
    const el = this.music;
    if (!el || this.musicKey !== key) return;
    const go = () => { if (el.currentTime < seconds) el.currentTime = Math.min(seconds, (el.duration || seconds) - 0.1); };
    if (el.readyState >= 1) go();
    else el.addEventListener('loadedmetadata', go, { once: true });
  }

  /** Volume van de lopende muziek bijwerken (na Settings). */
  refreshVolume() {
    if (this.fadeTimer) window.clearInterval(this.fadeTimer);
    if (this.music) this.music.volume = this.musicVol;
    if (this.jingle) this.jingle.volume = this.musicVol;
  }

  private fadeTo(el: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    if (this.fadeTimer && el === this.music) window.clearInterval(this.fadeTimer);
    const from = el.volume;
    const steps = Math.max(1, Math.round(ms / 30));
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      el.volume = Math.max(0, Math.min(1, from + (to - from) * (i / steps)));
      if (i >= steps) { window.clearInterval(t); done?.(); }
    }, 30);
    if (el === this.music) this.fadeTimer = t;
  }

  /** Kort geluid. `throttle` voorkomt dat hetzelfde geluid tientallen keren tegelijk speelt. */
  sfx(key: SfxKey, opts: { volume?: number; rate?: number; throttle?: number } = {}) {
    this.playKey(`sfx_${key}`, opts);
  }

  /** Stemmen onderbreken elkaar (snel door het select-scherm scrollen = geen koor). */
  voice(key: VoiceKey, volume = 1) {
    const k = `voice_${key}`;
    if (!this.game || !this.game.cache.audio.exists(k) || this.voiceVol <= 0 || !this.awake) return;
    try {
      this.lastVoice?.stop();
      this.lastVoice?.destroy();
      this.lastVoice = this.game.sound.add(k, { volume: volume * this.voiceVol });
      this.lastVoice.play();
    } catch { /* negeren */ }
  }
  /** Een paar stemmen achter elkaar (de omroeper, en dan het character zelf). Praat iemand anders ertussendoor, dan stopt de rest. */
  voices(keys: VoiceKey[], volume = 1) {
    const [first, ...rest] = keys;
    if (!first) return;
    this.voice(first, volume);
    const mine = this.lastVoice;
    if (rest.length && this.voiceVol > 0) mine?.once('complete', () => { if (this.lastVoice === mine) this.voices(rest, volume); });
  }
  private lastVoice?: Phaser.Sound.BaseSound;

  private playKey(key: string, opts: { volume?: number; rate?: number; throttle?: number }) {
    if (!this.game || !this.game.cache.audio.exists(key) || this.sfxVol <= 0 || !this.awake) return;
    const now = performance.now();
    if (opts.throttle && now - (this.lastPlayed[key] ?? 0) < opts.throttle) return;
    this.lastPlayed[key] = now;
    try {
      this.game.sound.play(key, { volume: (opts.volume ?? 1) * this.sfxVol * (LOUD_SFX[key.slice(4) as SfxKey] ?? 1), rate: opts.rate ?? 1 });
    } catch { /* geluid mag nooit de game laten crashen */ }
  }
}

export const audio = new AudioManager();
