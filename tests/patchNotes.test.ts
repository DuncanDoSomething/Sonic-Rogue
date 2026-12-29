import { describe, expect, it } from 'vitest';
import ui from '../src/assets/ui/ui.json';
import { Fighter } from '../src/data/fighters';
import { PATCH, type PatchNumber } from '../src/data/patchNotes';
import { EGGMAN, RELICS } from '../src/data/relics';
import { HARD, INTRO_BOSS_MODS, ZONES, foeMods, isBossWave, shadowBossMods } from '../src/data/zones';
import { textWidth, wrapColors } from '../src/scenes/richText';

const cards = PATCH.changed.flatMap(c => c.cards), lines = PATCH.fixed.flatMap(c => c.lines);
/** breedte van "HP -50% > -15%" in pixels (zie PatchNotesScene.number) */
const wide = (n: PatchNumber, label = n.label) => (label ? textWidth(label) + 6 : 0) + (n.was ? textWidth(n.was) + 12 : 0) + textWidth(n.now);

describe('patch notes', () => {
  it('elke boss hoort bij een zone en een boss-wave, op volgorde (dezelfde waves staan samen boven één streepje), en de laatste is een raadsel', () => {
    for (const b of PATCH.bosses) {
      expect(b.zone === 'final' || ZONES.some(z => z.id === b.zone), b.name).toBe(true);
      expect(isBossWave(b.wave), b.name).toBe(true);
    }
    const waves = PATCH.bosses.map(b => b.wave);
    expect(waves).toEqual([...waves].sort((a, b) => a - b));
    expect(new Set(PATCH.bosses.map(b => b.zone)).size).toBe(PATCH.bosses.length);
    // (Duncan, 28 dec 2026: niet verklappen wie de eindbaas is)
    const last = PATCH.bosses.find(b => b.zone === 'final');
    if (last) { expect(last.name).toBe('???'); expect(last.text).not.toMatch(/robo/i); }
  });

  it('elk kaartje heeft een bestaand hoofd of een bestaande relic', () => {
    for (const c of cards) {
      if (c.relic) expect(RELICS[c.relic], c.name).toBeTruthy(); else expect(Object.keys(ui.frames), c.name).toContain(`head_${c.head}`);
    }
  });

  it('alles past in zijn vak', () => {
    expect(PATCH.bosses.length).toBeLessThanOrEqual(10);
    for (const b of PATCH.bosses) {
      expect(wrapColors(b.text, 21).length, b.name).toBeLessThanOrEqual(7);
      expect(b.name.length, b.name).toBeLessThanOrEqual(26);
      const zone = ZONES.find(z => z.id === b.zone)?.name;
      expect(textWidth(`WAVE ${b.wave}${zone ? `, ${zone}` : ''}`), b.name).toBeLessThanOrEqual(178);
    }
    expect(PATCH.changed.length).toBe(3);
    PATCH.changed.forEach(({ cards }, i) => {
      // (de ruimte naast het icoon)
      const room = [139, 151, 155][i] - 28;
      expect(cards.length).toBeLessThanOrEqual(5);
      for (const c of cards) {
        for (const t of c.numbers ? [c.name] : c.name.split(' ')) expect(textWidth(t), c.name).toBeLessThanOrEqual(room);
        const shown = (c.numbers ?? []).slice(0, c.numbers?.[0].was ? 1 : 2);
        expect(shown.reduce((w, n) => w + wide(n, n.short ?? n.label) + 8, -8), c.name).toBeLessThanOrEqual(room);
        // de uitleg onderaan is één regel, met de getallen rechts naast de naam
        expect(c.text.length, c.text).toBeLessThanOrEqual(54);
        expect(textWidth(c.name) + (c.numbers ?? []).reduce((w, n) => w + wide(n) + 14, 0), c.name).toBeLessThanOrEqual(430);
      }
    });
    for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(52);
    // twee vakken met een kop, tot boven de balk met BACK
    expect(PATCH.fixed.reduce((h, f) => h + 25 + f.lines.length * 13 + 6, -6)).toBeLessThanOrEqual(201);
  });

  it('gewone woorden: "enemy" en geen "foe", komma\'s en geen puntkomma\'s, en een punt aan het eind', () => {
    for (const t of [...PATCH.bosses.map(b => b.text), ...cards.map(c => c.text), ...lines]) {
      expect(t).not.toMatch(/\bfoes?\b/i);
      expect(t).not.toContain(';');
      expect(t).toMatch(/\.$/);
    }
  });
});

/**
 * De getallen van de Eggman update, nagerekend: wat er op de site stond toen de notes gemaakt werden (c1d1188, nagemeten in de live game) tegen de code van nu.
 * Verandert de balans nog voor de push, dan valt dit om en moeten de notes mee. Met de volgende update (een nieuwe id) doet het niks meer en mag het weg.
 */
describe.runIf(PATCH.id.startsWith('eggman'))('patch notes van de Eggman update: de getallen kloppen met de code', () => {
  const LIVE = { introHp: 1.25, bossHp: 1.8, bossAtk: 1.3, shadowHp: 2 * 1.8, shadowAtk: 1, rivalHp: 1.2, hp50: { tails: 192, shadow: 147 }, tailsDef: 8 + 1.3 * 49 };
  const said = (name: string, label: string) => {
    const n = cards.find(c => c.name === name)!.numbers!.find(x => x.label === label)!;
    return parseInt(n.now, 10);
  };
  const close = (got: number, was: number, now: number, what: string) => expect(Math.abs(got - (now / was - 1) * 100), what).toBeLessThanOrEqual(1);

  it('helden', () => {
    close(said('TAILS', 'HP'), LIVE.hp50.tails, new Fighter('tails', 50).maxHp, 'Tails HP');
    const d = new Fighter('tails', 50).def;
    close(said('TAILS', 'DEF'), LIVE.tailsDef, d.base.def + d.growth.def * 49, 'Tails DEF');
    close(said('SHADOW', 'HP'), LIVE.hp50.shadow, new Fighter('shadow', 50).maxHp, 'Shadow HP');
  });

  it('bosses en rivals', () => {
    // (op wave 10 telt de moeilijkheid van de andere bosses niet mee)
    expect(foeMods(10, 'boss').hp).toBe(1);
    close(said('WAVE 10 BOSS', 'HP'), LIVE.introHp, INTRO_BOSS_MODS.hp, 'wave 10');
    close(said('ZONE BOSSES', 'HP'), LIVE.bossHp, HARD.bossHp, 'zone boss HP');
    close(said('ZONE BOSSES', 'ATK'), LIVE.bossAtk, HARD.bossAtk, 'zone boss ATK');
    close(said('RIVALS', 'HP'), LIVE.rivalHp, HARD.rivalHp, 'rival HP');
    // Shadow heeft zelf ook meer HP gekregen, en die telt als boss mee (op wave 20 is hij level 18)
    const at20 = shadowBossMods(20), own = new Fighter('shadow', 18).maxHp / (Math.floor(20 + 2.6 * 17));
    close(said('BOSS SHADOW', 'HP'), LIVE.shadowHp, at20.hp * foeMods(20, 'boss').hp * own, 'Shadow HP');
    close(said('BOSS SHADOW', 'ATK'), LIVE.shadowAtk, at20.atk, 'Shadow ATK');
  });

  it('relics', () => {
    const now = (name: string) => cards.find(c => c.name === name)!.numbers![0].now;
    expect(now('MIMIC CHIP')).toBe(`-${Math.round((1 - EGGMAN.mimicHp) * 100)}%`);
    expect(now('EGG ENGINE')).toBe(`-${Math.round((1 - EGGMAN.engineHeal) * 100)}%`);
    expect(now('EGG MOBILE CORE')).toBe(`${Math.round(EGGMAN.coreHeal * 100)}%`);
    expect(now('EMERALD REPLICA')).toBe(`+${Math.round(EGGMAN.replicaPer * 100)}%`);
  });
});
