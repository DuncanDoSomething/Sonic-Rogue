// De gids voor beginners: de teksten staan in content/guide.ts, hier de plaatjes en tabellen erbij.
import { MAX_BOOST, MOVES, START_BOOST } from '../../src/data/fighters';
import { RANKS, RANK_POINTS, type Rank } from '../../src/data/ranks';
import { MAIN_BOSS_SHIELDS } from '../../src/data/zones';
import { matchups, setCards } from '../cards';
import { GUIDE, TEN_TIPS, type GuideBlock } from '../content/guide';
import { STRETCHES, UPDATED, wavesOf, zoneById } from '../data';
import { crumbs, heading, pageHead, rich, sprite } from '../html';
import type { Page } from '../layout';

const RANK_TEXT: Record<Rank, string> = {
  SS: 'Duo battles only: win without getting hit', S: 'Win in a few turns, and never get hurt', A: 'Win in a few turns', B: 'Win in more turns', C: 'Someone on your team was KO',
};
const blocks = (n: number, of: number) => '<i class="full"></i>'.repeat(n) + '<i></i>'.repeat(of - n);

const BLOCKS: Record<GuideBlock, () => string> = {
  run: () => `<div class="timeline">${STRETCHES.map(s => `<div style="--n:${s.zones.length}"><span>${s.zones.map(z => `<i class="scene z-${z}"></i>`).join('')}</span><b>${wavesOf(s)}</b><small>${s.zones.length > 1 ? 'You choose' : zoneById[s.zones[0]].name}</small></div>`).join('')}</div>`,
  boost: () => `<div class="boost"><div><small>Start</small><span>${blocks(START_BOOST, MAX_BOOST)}</span></div><div><small>After an Attack</small><span>${blocks(START_BOOST + MOVES.spinAttack.boostGain!, MAX_BOOST)}</span></div><div><small>Ready for an ultimate</small><span class="gold">${blocks(MAX_BOOST, MAX_BOOST)}</span></div></div>`,
  types: () => matchups(),
  ranks: () => `<table class="ranks"><thead><tr><th>Rank</th><th>When</th><th>Points</th></tr></thead><tbody>${RANKS.map(r => `<tr><td><b class="rank rank-${r}">${r}</b></td><td>${rich(RANK_TEXT[r])}</td><td><span class="num">${RANK_POINTS[r]}</span></td></tr>`).join('')}</tbody></table>`,
  sets: () => setCards(false),
  shields: () => `<div class="shields"><span><i class="gone"></i><i class="gone"></i><i class="half"></i>${'<i></i>'.repeat(MAIN_BOSS_SHIELDS - 3)}</span><small>${rich(`${MAIN_BOSS_SHIELDS} shields: 2 are broken, the third is almost gone.`)}</small></div>`,
  ten: () => `<ol class="ten">${TEN_TIPS.map(t => `<li><p>${rich(t)}</p></li>`).join('')}</ol>`,
};

export const guidePage = (): Page => ({
  path: 'guide/', nav: 'guide/', title: 'Beginner guide',
  desc: 'New to Sonic Rogue? How a run works, Boost, types, ranks, rings, relics and bosses, with ten quick tips.',
  body: `${crumbs(['Beginner guide'])}${pageHead(sprite('heroes', 'guide_tails', 2), 'Beginner guide', 'New here? Tails explains how Sonic Rogue works, and how to survive your first run.', UPDATED)}
<div class="guide"><nav class="toc" aria-label="On this page"><b>On this page</b>${GUIDE.map(g => `<a href="#${g.id}">${g.title}</a>`).join('')}</nav>
<div class="text">${GUIDE.map(g => `<section>${heading(g.title, '', g.id)}${g.text.map(t => `<p>${rich(t)}</p>`).join('')}${g.block ? BLOCKS[g.block]() : ''}${g.tails ? `<blockquote class="says tails">${sprite('heroes', 'talk_tails_happy', 1.5)}<p>${rich(g.tails)}</p></blockquote>` : ''}</section>`).join('\n')}</div></div>`,
});
