# The wiki

A wiki for players, on the same site as the game: `/wiki/`. Built on 29 December 2026.

## What Duncan decided

- **Our own wiki**, no Fandom and no community wiki for now. Heavily inspired by the [Star Rail wiki of Prydwen](https://www.prydwen.gg/star-rail/): a menu on the left, a search over everything, cards with filters, and a page per hero with tabs.
- **Version B** of the two mock-ups: the look of the game itself. Navy glass with a black edge, slanted plates, gold for what you pick, a red plate with a gold checkered line above every part. `Press Start 2P` for headings and buttons, `Barlow` for text, because long texts are hard to read in pixel letters.
- **A spoiler warning** only before the final boss, Silver and Shadow. All other bosses are open.
- **The text at the bottom of every page** uses the same words as the card in the intro of the game: a non-commercial fan game, not affiliated with SEGA, and whose characters they are. Below that "Last updated" with the date of the patch notes, so it changes by itself (Duncan, 29 Dec 2026).
- **The first pages:** heroes and moves, relics, zones and bosses, and a beginner guide. Rivals, badniks and the zone bosses (Chaos 0, Chaos Gamma, Gemerl) say SOON, and get their pages with the update that gives them their own rules.
- **The explanations and tips are ours**, in English, in plain words. The same rules as in the game ([ui-consistency.md](ui-consistency.md)): "enemy", commas instead of semicolons, keywords in their colour.
- **The WIKI button** stands on its own at the bottom left of the title screen, because the menu got too full with a sixth button. How it works: [ui-consistency.md](ui-consistency.md#patch-notes-28-dec-2026).

## Where everything comes from

| From the game, always right | Written by us (`wiki/content/`) |
|---|---|
| Stats on every level, types, passives, moves and their new versions | How to play a hero, strong and weak, why a relic fits |
| Relics, rarities and set bonuses | |
| Zone effects, badniks and their traits, when a zone comes | One line and the tips for every zone |
| The type, shields and wave of a boss, and the turns for an S or A rank | How its rule works, what you see, how to beat it |
| Patch notes and credits | The beginner guide and the ten tips |

Numbers in our own texts come from the constants of the game where that is possible (`${pct(HAMMER.heal)}`), so they change along.

## Files

```
wiki/
  site.ts        all pages, the search list, and 404.html
  data.ts        what the pages take from src/data
  content/       our own texts: heroes, bosses, zones, guide
  pages/         one file per kind of page
  cards.ts       cards that are used on more than one page
  layout.ts      the frame around a page: head, menu, search, footer, spoiler warning
  html.ts        helpers: keywords in colour, sprites, spoilers
  layout.css     where everything is and how big it is
  look.css       colours, lines and letters
  wiki.js        what happens when you click (plain browser JavaScript)
  facts.ts       what the game says now about every subject we write about
  checked.json   the same, from the last time our texts were read
  plugin.mjs     puts it all next to the game
  img/           sprite sheets, made by tools/build_wiki_art.py
```

`plugin.mjs` is a Vite plugin. With `npm run dev` the wiki is at http://localhost:5173/wiki/ and follows every change after a refresh. `npm run build` writes `dist/wiki/`, and `dist/404.html` for addresses that don't exist (GitHub Pages has one for the whole site). Every file has `?v=<hash>` behind it, so nobody sees an old picture on a new page. The single-file build has no wiki, its WIKI button goes to the site (the address is in `src/data/links.ts`).

The pages are plain HTML, so without JavaScript everything can still be read, and only a spoiler stays closed.

## Spoilers

- `secret(id, shut, open)` in `html.ts` puts both versions on the page: a `???` card, and the real one. The class `show-shadow`, `show-silver` or `show-final` on `<html>` decides which one you see. A tiny script in the `<head>` sets it before anything is drawn, so nothing flashes by.
- A secret page has an address and a title that say nothing (`heroes/secret-1/`, "Secret hero 1"), and search engines skip it.
- "Show me" opens one secret, "Don't warn me about spoilers again" opens all three. The browser remembers it, "Hide spoilers again" in the menu closes them.
- The search, the filters and their counters leave out what is still closed.
- In our own texts: never name Shadow, Silver or the final boss outside their own pages. The test finds it if you do.

## With every push

The live wiki is always up to date (Duncan, 29 Dec 2026: "dat zou awesome zijn"). It is built from the same data as the game and goes live together with it, so a push updates both. What we do ourselves, in that same push:

1. **A number, a description, a type:** the wiki has it at the next build. If one of our texts is about it, `tests/wiki.test.ts` fails and says which page and what changed ("bosses/egg-ball-no-2/ stats: par 9 > par 10"). Read the text of that page in `wiki/content/`, change what is wrong, and run `npm run wiki:checked`.
2. **A new hero, move, relic, badnik, boss or zone:** its page goes live together with it, not later. The build stops when a picture is missing, and the test says what has no page yet. Give a new move a pose in `POSE` (`tools/build_wiki_art.py`), write the texts in `wiki/content/`, and run `npm run wiki:art` (it needs Python with Pillow).
3. **New patch notes:** a new `id`, the date of that day ("Last updated" on the wiki is the same date) and `intro` in `src/data/patchNotes.ts`, that is the line at the top of the wiki page. The NEW stickers and the first part of the home page follow the list of new bosses.
4. **A main boss that gets another wave** (Shadow, next update): check the guide and the note under the boss on the zone pages.
5. **After the deploy:** open the live wiki once, with the new pages, the search and the WIKI button of the game.

A push with a text that is no longer right does not go live: the unit tests also run on GitHub, and they stop the deploy.

## Tests

- `tests/wiki.test.ts`: every hero, zone, boss and relic has its place, every link, picture and id is right, no page gives away a spoiler, our texts were read since the last change, no "foe", no semicolons, and all credits are there.
- `e2e/wiki.spec.ts`: opens every page on a phone, and uses the spoilers, search, filters, tabs, level slider and phone menu in a real browser, and the WIKI button on the title screen with the keys, the mouse and a finger.

## Ideas

- Pages for rivals and badniks, with the update that gives them their own rules. The badniks are already on the page of their zone.
- Shadow as the rare main boss is not on the wiki yet, because the next update changes when he comes.
- A tier list, like on Prydwen.
