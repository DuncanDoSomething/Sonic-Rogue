// De helden: de lijst, en per held een pagina met zijn stats en moves, hoe je hem speelt, zijn beste relics en zijn team moves.
import { TEAM_MOVES, type TeamMoveDef } from '../../src/data/duo';
import { FIGHTERS, MAX_PARTY, MOVES } from '../../src/data/fighters';
import { ROLE_LABEL } from '../../src/data/moveAlts';
import { costLabel, powerLabel } from '../../src/data/moveLabels';
import { RELICS } from '../../src/data/relics';
import { WEAK_TEXT, heroCard, matchups, relicColor } from '../cards';
import { HERO_GUIDES } from '../content/heroes';
import { HERO_IDS, LEVEL, STATS, STAT_MAX, UPDATED, heroMoves, heroPath, newVersions, relicIcon, statsAt } from '../data';
import { LENS, SPOILER_TAG, crumbs, esc, heading, list, pageHead, rich, secret, sentenceCase, sprite, typeChip, typeIcon } from '../html';
import type { Page } from '../layout';

export const heroesPage = (): Page => ({
  path: 'heroes/', nav: 'heroes/', title: 'Heroes',
  desc: 'All heroes of Sonic Rogue, with their stats, moves, tips, best relics and team moves.',
  body: `${crumbs(['Heroes'])}${pageHead(sprite('heroes', 'por_sonic', 2), 'Heroes', `Pick a team of up to ${MAX_PARTY} heroes. Click a hero for stats, moves, tips and team moves.`, UPDATED)}
${heading('All heroes', `Showing <b data-count="hero">${HERO_IDS.length}</b> heroes`)}
<div class="filter" data-filter="hero"><label class="search">${LENS}<input type="search" placeholder="Search a hero" aria-label="Search a hero" data-find></label>
<div class="group" data-group="type"><button class="active" data-is="*" type="button" aria-label="All types">All</button>${(['speed', 'fly', 'power', 'chaos'] as const).map(t => `<button data-is="${t}" type="button" aria-label="${t.toUpperCase()}">${typeIcon(t, 1.5)}</button>`).join('')}</div></div>
<div class="grid heroes" data-list="hero">${HERO_IDS.map(heroCard).join('\n')}</div>
<p class="empty" hidden>No hero found.</p>
${heading('Types')}${matchups(WEAK_TEXT)}`,
});

// ---------------------------------------------------------------- een held
const SLOTS = ['Basic', 'Move 1', 'Move 2', 'Ultimate'];
/** Een pose bij elke move; Attack heeft er een per held. */
const pose = (h: string, id: string) => (id === 'spinAttack' ? `${h}.${id}` : id);

function moveCard(h: string, id: string, slot: number): string {
  const m = MOVES[id];
  const versions = newVersions(h, id).map(([alt, a]) => `<div class="version role-${a.role}" id="${alt}"><span class="move-pic small">${sprite('moves', alt)}</span><div><b>${esc(MOVES[alt].name)}</b><span class="role">${sentenceCase(ROLE_LABEL[a.role][0])}</span><p>${rich(MOVES[alt].info ?? '')}</p></div></div>`);
  return `<article class="move" id="${id}"><header><span class="move-pic">${sprite('moves', pose(h, id), 1.5)}</span><div><small>${SLOTS[slot]}</small><h3>${esc(m.name)}</h3><p class="chips"><span class="move-chip power-chip">${powerLabel(m)}</span><span class="move-chip cost-chip">${costLabel(m, FIGHTERS[h].spinGain)}</span></p></div></header><p class="move-text">${rich(m.info ?? '')}</p>
<div class="versions"><h4>New versions</h4>${versions.join('')}</div></article>`;
}

function stats(h: string): string {
  const all: Record<number, number[]> = {};
  for (let l = LEVEL.min; l <= LEVEL.max; l++) all[l] = statsAt(h, l);
  const now = all[LEVEL.start];
  // (de stats van elk level zitten erbij, voor het schuifje)
  return `<div class="stats h-${h}" data-stats='${JSON.stringify({ max: STAT_MAX, at: all })}'><label class="level"><span>Level <b>${LEVEL.start}</b></span><input type="range" min="${LEVEL.min}" max="${LEVEL.max}" value="${LEVEL.start}" aria-label="Level of ${FIGHTERS[h].name}"></label>${STATS.map(([name], i) => `<div class="stat-box"><small>${name}</small><b>${now[i]}</b><span class="bar"><i style="width:${Math.round((now[i] / STAT_MAX[i]) * 100)}%"></i></span></div>`).join('')}</div>`;
}

function teamCard(h: string, t: TeamMoveDef): string {
  const p = t.pair.find(x => x !== h)!, hidden = HERO_GUIDES[p].secret, power = t.power ? `${t.power} power${t.both ? ' on both enemies' : ''}. ` : '';
  const card = (cls: string, pic: string, name: string, title: string, text: string) => `<article class="team-card ${cls}"><div class="team-pic">${sprite('heroes', pic, 2)}</div><div><small>With ${name}</small><h3>${title}</h3><p>${text}</p></div></article>`;
  return secret(hidden, hidden ? card('h-secret', `por_${p}_x`, 'a secret hero', '???', `This partner is a secret. ${SPOILER_TAG}`) : '', card(`h-${p}`, `por_${p}`, FIGHTERS[p].name, esc(t.name), rich(power + t.desc)));
}

export function heroPage(h: string): Page {
  const f = FIGHTERS[h], g = HERO_GUIDES[h], secretNo = HERO_IDS.filter(x => HERO_GUIDES[x].secret).indexOf(h) + 1;
  const tabs = [['profile', 'Profile'], ['tips', 'How to play'], ['relics', 'Best relics'], ['team', 'Team moves']];
  const best = g.relics.map(([id, why], i) => { const r = RELICS[id]; return `<div class="best-relic ${relicColor(r)}"><b class="place">${i + 1}</b><span class="relic-icon">${sprite('icons', relicIcon(r))}</span><div><b>${esc(r.name)}</b><small>${rich(r.desc)}</small></div><p>${rich(why)}</p></div>`; });
  return {
    path: heroPath(h), nav: 'heroes/', secret: g.secret, realTitle: f.name,
    title: g.secret ? `Secret hero ${secretNo}` : f.name,
    desc: g.secret ? 'A secret hero of Sonic Rogue. Spoiler warning!' : `How to play ${f.name} in Sonic Rogue: stats, moves, tips, best relics and team moves.`,
    body: `${crumbs(['Heroes', 'heroes/'], [f.name])}
<div class="hero-head h-${h}"><div class="hero-text"><small>HERO</small><h1>${f.name}</h1><p class="slogan">${esc(g.short)}</p><p class="chips">${typeChip(f.type)}<span class="chip">${esc(g.get)}</span></p>
<div class="facts"><div><small>Passive</small><b>${esc(f.passive!.name)}</b></div><div><small>Ultimate</small><b>${esc(MOVES[f.ultimate!].name)}</b></div></div><p class="updated">Last updated: ${UPDATED}</p></div>
<div class="cut-in">${sprite('heroes', `cut_${h}`, 2)}</div><div class="in-battle">${sprite('idle', h, 2)}</div></div>
<p class="intro h-${h}">${rich(g.intro)}</p>
<div class="tabs h-${h}" role="tablist">${tabs.map(([id, name], i) => `<button role="tab" type="button" id="tab-${id}" aria-controls="${id}" aria-selected="${!i}"${i ? '' : ' class="active"'}>${name}</button>`).join('')}</div>
<div class="tab active" id="profile" role="tabpanel" aria-labelledby="tab-profile">
${heading('Stats')}${stats(h)}
${heading('Passive')}<div class="passive h-${h}"><span class="move-pic">${sprite('icons', `head_${h}`, 2)}</span><div><h3>${esc(f.passive!.name)}</h3><p>${rich(f.passive!.desc)}</p></div></div>
${heading('Moves', 'The new versions are for sale in the training')}<div class="moves h-${h}">${heroMoves(h).map((id, i) => moveCard(h, id, i)).join('\n')}</div>
</div>
<div class="tab" id="tips" role="tabpanel" aria-labelledby="tab-tips">
${heading(`How to play ${f.name}`)}<ol class="steps h-${h}">${g.steps.map(t => `<li><p>${rich(t)}</p></li>`).join('')}</ol>
${heading('Strong and weak')}<div class="pair"><div class="plus"><h3>Strong</h3>${list('', g.strong)}</div><div class="minus"><h3>Weak</h3>${list('', g.weak)}</div></div>
</div>
<div class="tab" id="relics" role="tabpanel" aria-labelledby="tab-relics">${heading('Best relics')}<div class="best-relics">${best.join('')}</div>${g.set ? `<p class="set-tip t-${g.set}">${typeIcon(g.set, 2)}<span>${rich(g.setText!)}</span></p>` : ''}</div>
<div class="tab" id="team" role="tabpanel" aria-labelledby="tab-team">${heading('Team moves', 'Free in a duo battle, in a 1 vs 1 it costs your turn')}<div class="grid three">${TEAM_MOVES.filter(t => t.pair.includes(h)).map(t => teamCard(h, t)).join('\n')}</div></div>`,
  };
}
