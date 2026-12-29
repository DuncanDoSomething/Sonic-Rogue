// ---------------------------------------------------------------------------
// Kloppen onze eigen teksten nog? De getallen op de wiki komen vanzelf uit de game, maar de uitleg en de tips (content/) schrijven we zelf.
// Hier staat per pagina wat de game nu over dat onderwerp zegt. checked.json is dezelfde lijst, van de laatste keer dat de teksten zijn nagelezen.
// Verschillen ze, dan zegt tests/wiki.test.ts wat er anders is en welke teksten je even moet nalezen. Kloppen ze weer: `npm run wiki:checked`.
// ---------------------------------------------------------------------------
import { BOSS_RULES } from '../src/data/bossRules';
import { COUNTERS, FIGHTERS, MOVES, TRAITS, shieldCap, type CounterId, type Fighter, type TraitId } from '../src/data/fighters';
import { costLabel, powerLabel } from '../src/data/moveLabels';
import { PAR, waveRank } from '../src/data/ranks';
import { RELICS, SET_BONUS } from '../src/data/relics';
import { zoneTopics } from '../src/data/zoneGuide';
import { BOSS_GUIDES } from './content/bosses';
import { HERO_GUIDES } from './content/heroes';
import { HERO_IDS, LEVEL, STATS, ZONE_IDS, bossPath, heroMoves, heroPath, placeOf, shieldsOf, statsAt, typesOf, waveOf, zoneById, zonePath } from './data';

/** pagina -> onderwerp -> wat de game er nu over zegt */
export type Facts = Record<string, Record<string, string>>;

/** Hoe hoog staat deze held bij HP, ATK, DEF en SPD ("the highest ATK of all heroes")? Aan het begin, halverwege en aan het eind van een run. */
function rankOf(hero: string, stat: number): string {
  return [LEVEL.start, 45, LEVEL.max].map(l => `${1 + HERO_IDS.filter(h => statsAt(h, l)[stat] > statsAt(hero, l)[stat]).length} of ${HERO_IDS.length} at level ${l}`).join(', ');
}
const plain = (text: string) => text.replace(/\{[a-z/]\}/g, '');
const ability = (id: string) => TRAITS[id as TraitId] ?? COUNTERS[id as CounterId];

export function facts(): Facts {
  const all: Facts = {};
  for (const h of HERO_IDS) {
    const f = FIGHTERS[h], g = HERO_GUIDES[h], page: Record<string, string> = all[heroPath(h)] = { type: f.type, passive: `${f.passive!.name}: ${f.passive!.desc}` };
    for (const id of heroMoves(h)) page[`move ${id}`] = `${MOVES[id].name}, ${powerLabel(MOVES[id])}, ${costLabel(MOVES[id], f.spinGain)}: ${MOVES[id].info}`;
    STATS.forEach(([name], i) => { page[name] = rankOf(h, i); });
    for (const [id] of g.relics) page[`relic ${id}`] = [RELICS[id].name, RELICS[id].desc, RELICS[id].catch].filter(Boolean).join(': ');
    if (g.set) page.set = SET_BONUS[g.set].join(' / ');
  }
  for (const b of BOSS_GUIDES) {
    const page: Record<string, string> = all[bossPath(b)] = { stats: `${typesOf(b).join(' + ')}, ${shieldsOf(b)} shields, wave ${waveOf(b)}, par ${BOSS_RULES[b.rule].par}` };
    for (const id of [b.rule, ...(b.part2 ? [b.part2.rule, 'lastStand' as const] : [])]) {
      page[BOSS_RULES[id].name] = plain(BOSS_RULES[id].desc(false));
      if (BOSS_RULES[id].desc(true) !== BOSS_RULES[id].desc(false)) page[`${BOSS_RULES[id].name}, last shield`] = plain(BOSS_RULES[id].desc(true));
    }
  }
  for (const id of ZONE_IDS) {
    const z = zoneById[id], page: Record<string, string> = all[zonePath(id)] = { place: placeOf(id) };
    for (const t of zoneTopics(id)) if (t.text.length) page[t.name] = plain(t.text.join(' '));
    for (const b of z.enemies) page[`badnik ${b}`] = [`${FIGHTERS[b].name} (${FIGHTERS[b].type}).`, ...[FIGHTERS[b].trait, ...(FIGHTERS[b].counters ?? [])].filter(Boolean).map(t => `${ability(t!).name}: ${plain(ability(t!).short)}`)].join(' ');
  }
  const rank = (over: number, hurt: boolean, ko: boolean, duo: boolean) => waveRank({ turns: PAR.normal + over, par: PAR.normal, hurt, ko, duo });
  // (een boss met 5 schilden van 100 HP, en een klap van zoveel schilden aan schade)
  const breaks = (part: number, team = false) => shieldCap({ segments: 5, maxHp: 500, hp: 500, shieldsBroken: 0 } as Fighter, part * 100, team).broken;
  all['guide/'] = {
    ranks: `untouched ${rank(0, false, false, false)}, hurt ${rank(0, true, false, false)}, too slow ${rank(1, false, false, false)}, KO ${rank(0, true, true, false)}`,
    'ranks in a duo battle': `untouched ${rank(0, false, false, true)}, hurt ${rank(0, true, false, true)}, 1 turn later ${rank(1, true, false, true)}, too slow ${rank(2, true, false, true)}, KO ${rank(0, true, true, true)}`,
    shields: `a hit of 1.5 shields breaks ${breaks(1.5)}, of 2.5 ${breaks(2.5)}, of 3.5 ${breaks(3.5)}, and a team move of 2.5 ${breaks(2.5, true)}`,
    'Wild area': plain(zoneTopics('route99', true).find(t => t.name === 'WILD')!.text.join(' ')),
  };
  return all;
}

/** Wat er anders is dan de vorige keer: een regel per onderwerp. */
export function changes(before: Facts, now: Facts): string[] {
  const out: string[] = [];
  for (const page of new Set([...Object.keys(before), ...Object.keys(now)])) {
    const a = before[page] ?? {}, b = now[page] ?? {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[key] !== b[key]) out.push(`${page} ${key}: "${a[key] ?? '-'}" > "${b[key] ?? '-'}"`);
  }
  return out;
}
