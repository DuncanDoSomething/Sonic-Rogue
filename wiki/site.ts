// ---------------------------------------------------------------------------
// De hele wiki: alle pagina's, waar je op kunt zoeken, en de css van de sprites. Hier komt niks van het web of van schijf bij kijken,
// dus plugin.mjs (npm run dev en npm run build) en de tests gebruiken allebei precies dit.
// ---------------------------------------------------------------------------
import { FIGHTERS, MOVES } from '../src/data/fighters';
import { BOSS_GUIDES } from './content/bosses';
import { HERO_GUIDES } from './content/heroes';
import { GAME, HERO_IDS, PATCH_NAME, RELIC_ROWS, ZONE_IDS, bossPath, heroMoves, heroPath, newVersions, relicIcon, zoneById, zonePath } from './data';
import { sprite, spriteCss, type Secret } from './html';
import { renderPage, type Build, type Page } from './layout';
import { bossPage, bossesPage } from './pages/bosses';
import { creditsPage } from './pages/credits';
import { guidePage } from './pages/guide';
import { heroPage, heroesPage } from './pages/heroes';
import { homePage } from './pages/home';
import { newsPage } from './pages/news';
import { relicsPage } from './pages/relics';
import { zonePage, zonesPage } from './pages/zones';

export { spriteCss };

export const wikiPages = (): Page[] => [
  homePage(), heroesPage(), ...HERO_IDS.map(heroPage), relicsPage(), zonesPage(), ...ZONE_IDS.map(zonePage),
  bossesPage(), ...BOSS_GUIDES.map(bossPage), guidePage(), newsPage(), creditsPage(),
];

/** Voor een adres dat niet bestaat. GitHub Pages heeft er één voor de hele site, dus hij moet vanaf elk pad werken (vandaar een vast adres). */
const lostPage = (): Page => ({
  path: '', nav: '404', title: 'Page not found', desc: 'This page does not exist.',
  body: `<div class="lost"><div class="says eggman">${sprite('heroes', 'talk_eggman_smug', 1.5)}<p>Hohoho! There is nothing here, hedgehog!</p></div>
<h1>Page not found</h1><p>This page does not exist, or it has a new address.</p><div class="buttons"><a class="btn" href="@/">Go to the wiki</a><a class="btn play" href="${GAME}">Play the game</a></div></div>`,
});
export const LIVE_ROOT = '/Sonic-Rogue/wiki/';

/** Een regel waar je op kunt zoeken: [naam, wat het is, adres, geheim, plaatje]. */
export type SearchRow = [string, string, string, Secret | '', string];
export function searchRows(): SearchRow[] {
  const rows: SearchRow[] = [];
  for (const h of HERO_IDS) rows.push([FIGHTERS[h].name, 'Hero', heroPath(h), HERO_GUIDES[h].secret ?? '', sprite('icons', `head_${h}`, 1.5)]);
  for (const b of BOSS_GUIDES) {
    rows.push([b.name, 'Boss', bossPath(b), b.secret ?? '', sprite('icons', 'head_eggman', 1.5)]);
    if (b.part2) rows.push([b.part2.name, 'Boss', bossPath(b), b.secret ?? '', sprite('icons', 'head_eggman', 1.5)]);
  }
  for (const z of ZONE_IDS) rows.push([zoneById[z].name, 'Zone', zonePath(z), '', sprite('icons', 'em_green')]);
  for (const h of HERO_IDS) {
    for (const id of heroMoves(h).flatMap(m => [m, ...newVersions(h, m).map(([alt]) => alt)])) {
      if (id !== 'spinAttack') rows.push([MOVES[id].name, `Move, ${FIGHTERS[h].name}`, `${heroPath(h)}#${id}`, HERO_GUIDES[h].secret ?? '', sprite('moves', id, 0.5)]);
    }
  }
  for (const r of RELIC_ROWS) rows.push([r.name, 'Relic', `relics/#${r.id}`, (r.hero && HERO_GUIDES[r.hero].secret) || '', sprite('icons', relicIcon(r))]);
  for (const z of ZONE_IDS) for (const b of zoneById[z].enemies) rows.push([FIGHTERS[b].name, `Badnik, ${zoneById[z].name}`, `${zonePath(z)}#${b}`, '', sprite('badniks', b, 0.75, '', true)]);
  rows.push(['Beginner guide', 'Guide', 'guide/', '', sprite('icons', 'head_tails', 1.5)], [PATCH_NAME, 'Patch notes', 'patch-notes/', '', sprite('icons', 'trait_quick', 1.5)]);
  return rows;
}

/** Elk bestand van de wiki dat we zelf schrijven: adres binnen /wiki/ -> inhoud. (`style.css` en `wiki.js` maakt plugin.mjs.) */
export function wikiFiles(build: Build): Record<string, string> {
  const files: Record<string, string> = {};
  for (const page of wikiPages()) files[`${page.path}index.html`] = renderPage(page, build);
  files['search.json'] = JSON.stringify(searchRows());
  return files;
}
export const lostHtml = (build: Build) => renderPage(lostPage(), build, LIVE_ROOT);
