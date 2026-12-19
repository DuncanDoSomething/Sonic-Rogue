# UI consistency: old textboxes and plain white text (audit Dec 2026)

**Rule from now on (Duncan):** every text in a textbox, tooltip, card or panel uses the game's keyword colours, and where possible a Heroes bold style box.

- **Colours** (`RICH` in `src/scenes/richText.ts`): numbers gold, stats cyan, good things green, bad things orange, tiers in their tier colour.
- **Markup:** `{n}…{/}` gold, `{s}…{/}` cyan, `{g}…{/}` green, `{b}…{/}` orange. It works in the textbox (`richMsg`) and now also in tooltips (`richTip` / `richText`).
- **Boxes:** `bold` and `slab` in `src/scenes/uiKit.ts` (Heroes); `glass` / `plate` for the HUD during a fight (Advance).
- **Goal post** (the sign with your character left of your HP box): round corners, option C from the mock-ups (Duncan, 18 Dec 2026). All signs (every character, win, KO, the back and the half-turned frames) come from `tools/build_goalposts.py`; the corner is one row profile (`CORNER`) there. Silver's portrait comes from `tools/build_silver.py`, so run `build_goalposts.py` after it.

The screenshots are local only: `.dashtmp/uiaudit/` (sheet_0 … sheet_4).

## Already consistent

These screens already use the colours and bold/glass boxes:
- **Textbox** in battle (auto colours + markup).
- **Reward cards**, the **shop row** and the reward textbox.
- **Character info** (Team screen): bold rows, coloured passive text.
- **How to Play** pages, **Pause**, **Party**, **Items**, **Type chart**.
- **Relic list**, and the relic, set and zone tooltips (`richTip`).
- **Gachapop** cards and the **test menu**.

## Still old: to do

| # | Where | Now | Suggestion | Priority |
|---|---|---|---|---|
| 1 ✅ | **HUD tooltips** via `showHudTip` / `hoverTip`: Rings, Chaos Emeralds, Sonic Speed / Lucky Swing, buff icons (Shield+, Magnet...), "6 RELICS" | old blue `tooltip()` with all-white text, white title | route them all through `richTip`: gold title, numbers and stats coloured. One change fixes all of them. | high |
| 2 ✅ | **Move info** in the fight menu (right panel: `PWR 40 ACC 95 BOOST +1`) and the move text in the textbox while you hover a move | white | PWR/ACC/BOOST in cyan, the numbers gold; the description with the auto colours | high |
| 3 ✅ | **Tails' tips** (`tailsTip`, cream box) | dark text without any colour | keyword colours in darker variants that read on cream, or a bold box in Tails orange | high |
| 4 ✅ | **Enemy label tooltip** (`showMechTip`: hover BOSS / RIVAL / traits) | partly coloured (names), descriptions white | descriptions through `richText` | medium |
| 5 ✅ | **Bag tooltip** (`showBagTip`) and the **Items screen** | effect lines coloured, title and footer old style | title gold like `richTip`, footer dim | medium |
| 6 | **Stats overlay** (C) and **enemy panel** (V) | bold boxes, but most values white (`ATK -`, `VS YOU 1.5x`) | stage values and multipliers in stat / number colours | medium |
| 7 | **Run summary** (game over / win) | old `sonicPanel` blue cards | bold redesign: mock-ups A (run column + 3 wide hero cards with the goal-post portrait) and B (run strip + 3 standing cards with the sprite), both with relics and an MVP tag (`tools/mock/summaryMock.ts`) | medium |
| 8 | **Rival talk / dialogue box** (`talk.ts`, cream) | plain speech text | fine for speech; only colour game terms (moves, items) if they show up | low |
| 9 | **Credits**, **Title** | plain | fine as it is | none |

**Done (Dec 2026):** #1-5. The enemy label tip, bag tip and Items screen use `richText` with the textbox's `colorize` rules (stroke on the red plate).

Earlier: `showHudTip` now draws through `richTip` (it also shrinks to short texts); the move panel and move text use `richLine` / `richText`; Tails' tips use `richText` with `RICH_ON_LIGHT` (darker colours for the cream box), and the tip texts in `tips.ts` carry markup.

**Tails' tip box (19 Dec 2026):** at y 76, under the label below the enemy's card (it used to cover TRAITS / RIVAL / BOSS). Keep a tip at 4 lines when it can come up in a normal fight, 5 at most: a 6-line box ends half over the team heads above your card. Watch the automatic keyword colours too (`first`, `heal`, `harder`... turn green): reword when that colours the wrong word ("practice with Tails first?" became "before you start?" on the FIRST TIME? window, which uses `richTextCentered`, the shared centred version from `richText.ts`). Type words on the cream box use the type colours (`{a}SPEED{/}` blue, `{o}FLY{/}` yellow, `{x}POWER{/}` red), darkened in `RICH_ON_LIGHT`.

**Top right in a fight (19 Dec 2026):** the row under the wave title holds the zone-effect chip; the red **WILD!** tab goes under that chip with the same right edge (Duncan chose mock-up A, `tools/mock/wild_tag/`; next to it, it ran over BATTLE LOG). In a duo the chip sits lower, under the ring counter, and WILD! stays next to it. Zone chips stay short: Toy Kingdom always says GACHAPOP (what the ball did is in the hover), so nothing reaches the wave title or the buttons on the left. In the Sonic Factory the menu button (three stripes, as in a fight) is at the far top right, TRAIN and ZONES next to it.

## Order proposal

1. **#1, #2 and #3** together: these are the texts you see in every run; the first one is a single change.
2. **#4, #5 and #6:** small, the same kind of work.
3. **#7:** the summary gets its own small redesign (mock-up first).

## Controls: keys, mouse, touch and controller

- **One input path.** Every screen listens to keys. A controller (`src/controls.ts`) and the on-screen buttons (`src/scenes/keyBar.ts`) press those same keys, so a new screen works with everything as soon as its keys work.
- **Key hints are buttons.** Never write "Z pick  X back" as plain text: use `keyBar(...)`. It draws the letter, the controller button or just the word, and it can be clicked. Full screens have a red `BACK` on the bottom right. In a battle there is no BACK: the move box and (for the second hero of a duo) the text box have a small arrow in their bottom right corner (`backArrow`), and panels that pop up (stats, enemy, zone, types, relics) close when you tap the field.
- **Centred.** The font is 7 x 7 px, and an outline pushes the letters 2 px right and down. Put every word on a plate with `centerIn(text, x, y, w, h, lean)` from uiKit, with the same numbers as the plate; never guess the offset by hand. Titles at the top left go through `titleBanner` or `glassTitle`, which make the plate as wide as the word. On a slanted card the middle moves to the right the higher you go. `keyBar` takes care of itself; for other buttons that gain or lose their outline use `outline(...)` from uiKit, so the word does not jump.
- **Text without a plate of its own** (a line in a list, two lines on a tab): `middleIn(text, y, h)` puts the letters in the middle of the row, `glyphTop(text, top)` puts the top of the letters on a line. Never a hand-made `y + 5`. Every text stays on its own line: make the box wide enough for the longest name, and wrap explanations with `richText` at a width that fits. Check this on every screen you touch (Duncan, 19 Dec 2026).
- **Yes / No.** A question with two answers shows as two buttons in the bottom right corner, where Fight and Party are.
- **Controller** is still in testing: it only works with `?test` in the URL (`PADS` in controls.ts).
- **Sentences that name a key** use `by(keys, pad, touch)` and `controls.name('c')`.
- **Cards and lists with an explanation:** on touch the first tap only picks (so you can read it), a tap on the gold one takes it. Use `onlyPicks(pointer, wasPicked)`. Plain buttons (Fight, Yes/No, menus) react to the first tap.
- **Tap areas** are bigger than the drawing and touch each other where possible; a phone needs about 28 game pixels.
- **Explanations on hover** go through `tipOn(...)` in BattleScene: on touch they stay until you tap somewhere else.

## Windows at the top left (17 Dec 2026)

- **RELICS, BUFFS and BATTLE LOG** (`src/scenes/hudTabs.ts`, keys J / K / L) are Heroes bold buttons on the same line as the emerald counter, each in its own colour (orange, green, purple), without a count. A button lights up when something in it changes. There are no loose buff, relic or set icons on the battlefield any more.
- **Relics and buffs** share one window (`gridWindow.ts`): icons in a grid, the text of the selected one below. Red = it works against you. The relic window also shows your sets (`setBar.ts`), the same bar as on the relic pick screen. Point at a set (or arrow down to it) and the same text box explains both bonuses; on the pick screen they show in a tooltip (hover, tap, or hold C).
- **Battle log** (`battleLog.ts`): one row per action, grouped per turn, blue = your team, red = the enemy. Damage and healing in % of max HP between brackets. New effects show up by themselves when they use `popWord`, `changeStage`, `relicToast` or change HP; use `log.zone(...)` for something the zone does.
- **During a team move film** the HUD is hidden. Anything the player has to see (a banner, stat arrows) goes into `afterFilm` and plays after it; otherwise the picture stands still for seconds.
- **Back arrow:** `backArrow(..., flat = true)` inside a glass box; `wide` on the edge of a window (battle log, relics, zones).
- **Faces:** `head_*` in the ui atlas are the Sonic Battle life icons (ripped by Cyb, `tools/build_life_icons.py`), everywhere except the character select screen. Silver keeps his own face with the same finish. Draw them at 1x or 2x, never in between.
- **Rival fights use cards, bosses use the big banner.** `foeBanner(...)` picks: in a rival fight `foeCard` shows the rival's face, a title and what it does (with colour markup) below his HP box. Always write what it does to the player, not only the name.

## Types and traits (18 Dec 2026)

- **Type icons** have a thin white edge (`tools/build_type_icons.py`): `type_x` 16 px, `type_x_s` 14 px for on a portrait, `type_x_core` 10 px without an edge for in a row of text or on a coloured plate. Never scale them.
- **Portraits in a small slot** (19 Dec 2026): crop around the face, not the middle of the picture (most portraits look to the left), and put a dark character on a light background, a white one on a dark background. Show something that is not chosen a little darker, never see-through: a dark portrait on a dark tab disappears.
- **A window for one character takes that character's colour** (19 Dec 2026): the training window uses the hue of `HERO_COLORS` with the brightness of the blue window per part, so text stays readable and a dark character (Shadow) stays dark.
- **Move arrows** (19 Dec 2026): the green up and orange down arrow after a move name are pixel images (`arrow_up` / `arrow_down`, 9x9, drawn in BootScene), for every hero.
- **Your type** is on the name bar above the text box: face on the left, the name in the middle, the type on the right, with the green or orange arrow in front of it in a 1v1. It follows whoever is choosing. The HP box has no type icon, so notes and the snowflake always fit.
- **Enemy type:** see below (small, left of the level).
- **Silver's moves** each have a type: a bar in the colour of the type (`TYPE_BAR` in uiKit), in the Fight menu and in the training; the chosen one is bright with a gold edge all round (a gold FLY bar a white edge), and in text the types are {a}SPEED{/}, {o}FLY{/}, {x}POWER{/} and {p}CHAOS{/} (`TYPE_WORD`).
- **A button with something waiting for you** (`KeyBtn.mark`, 19 Dec 2026): a gold edge and a soft gold glow around it that breathes (never blinks: it never goes fully out and changes over about a second). Used for TRAIN when you have a ticket.
- **Boss traits** are icons in the same style, see difficulty.md.
- **Enemy type** (18 Dec 2026, Duncan's picks): always the small 14 px icon (`type_x_s`, "cleaner"), directly left of the level, in the HP box and on duo cards. On a duo card a status (STN 2) takes the place of the level and the icon moves left of it. Enemy duo cards are 3 px taller than yours, so the icon fits between a two-line name and the HP bar. The enemy box is as wide as yours (178).

## Options (18 Dec 2026)

- Three tabs right of the OPTIONS title: **GAME** (text speed, battle speed, battle style, Tails' tips, rival talk), **SOUND** (music, sound FX, voices) and **SCREEN** (full screen, screen flashes). New settings go in the tab they belong to, so the list never gets too long.
- Keys: up from the first row reaches the tabs, left/right there switches tab; Z on a tab goes to its first row. Tabs can be clicked or tapped.
- **Full screen** uses the browser (`scale.toggleFullscreen`): a key press or the release of a click/tap, because browsers only allow it then. It is not saved; the browser leaves full screen with Esc, and the row follows that. Where the browser can't (iPhone), the row says "Not here".

