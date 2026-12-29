// ---------------------------------------------------------------------------
// De rand om elke pagina: de <head>, het menu links, de balk boven, de voet, en de waarschuwing voor een spoiler.
// ---------------------------------------------------------------------------
import { FINAL_WAVE } from '../src/data/zones';
import { WIKI_SITE } from '../src/data/links';
import { GAME, UPDATED } from './data';
import { LENS, esc, sprite, type Secret } from './html';

export interface Page {
  /** het adres: '' = home, 'heroes/sonic/' */
  path: string;
  /** in het tabblad en bij een link. Bij een spoiler verklapt hij niks: de echte titel staat in `realTitle`. */
  title: string;
  realTitle?: string;
  /** voor zoekmachines en het voorbeeldje bij een link */
  desc: string;
  /** welk stukje van het menu oplicht */
  nav: string;
  body: string;
  secret?: Secret;
}

const FONTS = 'https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=Press+Start+2P&display=swap';

// ---------------------------------------------------------------- het menu
const NAV: Array<[string | undefined, Array<{ to?: string; name: string; icon: string }>]> = [
  [undefined, [{ to: '', name: 'Home', icon: sprite('icons', 'ui__ring_0') }]],
  ['Database', [
    { to: 'heroes/', name: 'Heroes', icon: sprite('icons', 'head_sonic') },
    { to: 'relics/', name: 'Relics', icon: sprite('icons', 'type_speed') },
    { to: 'zones/', name: 'Zones', icon: sprite('icons', 'em_green') },
    { to: 'bosses/', name: 'Bosses', icon: sprite('icons', 'head_eggman') },
    // (nog zonder pagina: die komen met de update waarin ze hun eigen regels krijgen)
    { name: 'Rivals', icon: sprite('icons', 'head_emerl') },
    { name: 'Badniks', icon: sprite('icons', 'trait_hardShell') },
  ]],
  ['Guides', [{ to: 'guide/', name: 'Beginner guide', icon: sprite('icons', 'head_tails') }]],
  ['News', [{ to: 'patch-notes/', name: 'Patch notes', icon: sprite('icons', 'trait_quick') }]],
];
const navItem = (active: string) => ({ to, name, icon }: { to?: string; name: string; icon: string }) => (to === undefined
  ? `<span class="nav-soon"><span class="nav-icon">${icon}</span><span>${name}</span><em class="tag soon">SOON</em></span>`
  : `<a href="@/${to}"${to === active ? ' class="active" aria-current="page"' : ''}><span class="nav-icon">${icon}</span><span>${name}</span></a>`);
const side = (active: string) => `<aside class="side" id="menu"><a class="brand" href="@/" aria-label="Sonic Rogue Wiki, home"><img src="@/img/logo.png" width="330" height="100" alt="Sonic Rogue"><span>WIKI</span></a>
<nav aria-label="Pages">${NAV.map(([head, items]) => (head ? `<h2>${head}</h2>` : '') + items.map(navItem(active)).join('')).join('\n')}</nav>
<button class="hide-spoilers" type="button" data-hide hidden>Hide spoilers again</button></aside>`;
const top = `<header class="top"><button class="burger" type="button" aria-label="Open the menu" aria-controls="menu" aria-expanded="false"><i></i><i></i><i></i></button><a class="brand" href="@/" aria-label="Home"><img src="@/img/logo.png" width="330" height="100" alt="Sonic Rogue Wiki"></a>
<label class="search search-all">${LENS}<input type="search" id="q" placeholder="Search the wiki" aria-label="Search the wiki" autocomplete="off"><div class="hits" hidden></div></label><a class="btn play" href="${GAME}"><span>Play the game</span></a></header>`;
/** Dezelfde woorden als op de rechten-kaart in de intro van de game (TitleScene.makeRightsCard). */
const footer = `<footer><p>Sonic Rogue is a non-commercial fan game, not affiliated with or endorsed by SEGA.<br>Sonic the Hedgehog and all related characters ©\u00a0SEGA\u00a0/\u00a0Sonic\u00a0Team.</p><p>Last updated: ${UPDATED} · <a href="@/credits/">Credits</a></p></footer>`;

// ---------------------------------------------------------------- spoilers
const WARNING: Record<Secret, { what: string; pic: string; why: string }> = {
  shadow: { what: 'a <b>secret hero</b>', pic: sprite('heroes', 'por_shadow_x', 4), why: 'It is more fun to find out in the game who it is.' },
  silver: { what: 'a <b>secret hero</b>', pic: sprite('heroes', 'por_silver_x', 4), why: 'It is more fun to find out in the game who it is.' },
  final: { what: 'the <b>final boss</b>', pic: sprite('heroes', 'patch_secret_glow', 2, 'glow') + sprite('heroes', 'patch_secret', 2), why: `It is more fun to see it for yourself on wave ${FINAL_WAVE}.` },
};
const warning = (s: Secret) => `<div class="warn shut-${s}"><div class="warn-pic">${WARNING[s].pic}<b>?</b></div>
<h1>Spoiler warning</h1><p>This page shows ${WARNING[s].what} of Sonic Rogue. ${WARNING[s].why}</p><p>Do you still want to look?</p>
<div class="buttons"><button class="btn" data-back type="button">Go back</button><button class="btn red" data-show="${s}" type="button">Show me</button></div>
<label class="check"><input type="checkbox" class="always"> <span>Don't warn me about spoilers again</span></label><noscript><p>Turn on JavaScript to open this page.</p></noscript></div>`;

/** Vóór de eerste pixel: welke spoilers mag deze bezoeker zien? (anders flitst een geheim even in beeld) */
const EARLY = "try{JSON.parse(localStorage.getItem('sonicrogue_wiki_spoilers')||'[]').forEach(function(s){document.documentElement.classList.add('show-'+s)})}catch(e){}";

export interface Build {
  /** achter elk bestand (?v=...), dan krijgt niemand na een update nog een oude versie */
  version: string;
}

/** Een hele pagina. `@/` wordt het pad naar de wiki vanaf deze pagina; met `root` een vast adres (voor 404.html, die overal kan staan). */
export function renderPage(page: Page, { version }: Build, root = '../'.repeat(page.path.split('/').length - 1) || './'): string {
  const title = page.path ? `${page.title} - Sonic Rogue Wiki` : page.title, url = WIKI_SITE + page.path, v = `?v=${version}`;
  const body = page.secret ? `${warning(page.secret)}<div class="open-${page.secret}">${page.body}</div>` : page.body;
  return `<!doctype html>
<html lang="en" data-root="${root}" data-v="${version}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.desc)}">
${page.secret ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Sonic Rogue Wiki">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${WIKI_SITE}img/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1250">
<link rel="icon" href="@/img/icon.png${v}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS.replace(/&/g, '&amp;')}">
<link rel="stylesheet" href="@/style.css${v}">
<script>document.documentElement.classList.add('js');${EARLY}</script>
<script src="@/wiki.js${v}" defer></script>
</head>
<body${page.secret ? ` data-secret="${page.secret}" data-title="${esc(page.realTitle ?? page.title)}"` : ''}>
<a class="skip" href="#main">Skip to the page</a>
${side(page.nav)}
<div class="column">
${top}
<main id="main">
${body}
</main>
${footer}
</div>
<div class="scrim" hidden></div>
</body>
</html>
`.replace(/@\//g, root).replace(/(src="[^"?]+\.png)"/g, `$1${v}"`);
}
