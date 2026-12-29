# UI consistency: old textboxes and plain white text (audit Dec 2026)

**Rule from now on (Duncan):** every text in a textbox, tooltip, card or panel uses the game's keyword colours, and where possible a Heroes bold style box.

- **Colours** (`RICH` in `src/scenes/richText.ts`): numbers gold, stats cyan, good things green, bad things orange, tiers in their tier colour. Only the word or number itself gets the colour, not the brackets and punctuation around it: "(3 times per zone)" has a gold 3 and a white bracket (Duncan, 21 Dec 2026; `charColors`, tested in `tests/richText.test.ts`).
- **An amount that heals is green**, not gold, also the HP after it and the minimum: "+10% HP (min 20)", "Heals 25% HP" (Duncan, 21 Dec 2026). What it costs in the same text keeps its own colour.
- **The EXP bar is neon orange** (`HUD.exp`), not cyan: right under it is the cyan edge of the HP box, and it disappeared against that (Duncan, 21 Dec 2026).
- **"fi" and "fl" are one letter wide** in our font (Press Start 2P joins them), so the width of a piece of coloured text comes from `textWidth` in `richText.ts`. Before, there was a gap after every green "first".
- **Word pops (ATK, +40%, CRITICAL!) disappear when the party screen opens**, they used to float over the cards.
- **Eggman's machines take a while to go back to their place,** so MISS appears at the moment they strike next to you, and DODGE! only once.
- **Markup:** `{n}…{/}` gold, `{s}…{/}` cyan, `{g}…{/}` green, `{b}…{/}` orange. It works in the textbox (`richMsg`) and now also in tooltips (`richTip` / `richText`).
- **Boxes:** `bold` and `slab` in `src/scenes/uiKit.ts` (Heroes); `glass` / `plate` for the HUD during a fight (Advance).
- **Goal post** (the sign with your character left of your HP box): round corners, option C from the mock-ups (Duncan, 18 Dec 2026). All signs (every character, win, KO, the back and the half-turned frames) come from `tools/build_goalposts.py`; the corner is one row profile (`CORNER`) there. Silver's portrait comes from `tools/build_silver.py`, so run `build_goalposts.py` after it.

The screenshots are local only: `.dashtmp/uiaudit/` (sheet_0 … sheet_4).

## Writing effect texts (21 Dec 2026)

Duncan: descriptions of moves, relics, traits, rewards and zones should read like Pokémon or Slay the Spire: short, and only what it does. Casual is fine for characters who talk (Tails' tips, rival talk, the jokes in team moves), not for the explanation itself. He checked and approved the whole rewrite (152 texts).

- **One or two short sentences: the effect, nothing else.** No tips ("Wait it out, switch, or hit it anyway"), no jokes, and nothing it doesn't do ("Tails stays in", "Costs no HP", "Not dodge").
- **Fixed words:** "deals 2x damage" (never "does"), "damage dealt", "damage taken", "heals 10% HP (at least 20 HP)", "50% chance to hit again", "lowers its DEF by 1", "+25 power per ATK raise", "once per fight", "costs no Boost after a KO".
- **"damage" in full sentences,** "DMG" only on tags and toasts ("+15% DMG").
- **Brackets only for limits and conditions:** "(max 4)", "(3 times per zone)", "(if your bag has space)".
- Commas, no semicolons, and "enemy", never "foe".
- **"turns", never "par"** (29 Dec 2026: a player asked what par means): "within 2 turns", "1 more turn for an S or A rank".
- **It has to fit:** a move's short text is at most 3 lines of 38 characters in FIGHT, 4 lines of 28 in the training and 4 of 24 on a move card; a relic text 8 lines of 15 on its card; a reward 2 lines of 25. Check with the local scripts `tools/mock/_textcheck.ts` (all texts) and `tools/mock/_textwalk.mjs` (walks through the screens and reports text that overlaps or leaves the screen).

## Already consistent

These screens already use the colours and bold/glass boxes:
- **Textbox** in battle (auto colours + markup).
- **Reward cards**, the **shop row** and the reward textbox.
- **Character info** (Team screen): bold rows, coloured passive text. A type named in a text gets its own colour with a code in the text itself (`{a}Speed{/}` blue, `{x}Power{/}` red, `{o}Fly{/}` yellow), here and on the HOW TO PLAY pages (Silver's passive, 22 Dec 2026).
- **How to Play** pages, **Pause**, **Party**, **Items**, **Type chart**.
- **Relic list**, and the relic, set and zone tooltips (`richTip`).
- **Gachapop** cards and the **test menu**.
- **Patch Notes** (28 Dec 2026, see [below](#patch-notes-28-dec-2026)).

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
| 9 | **Credits**, **Title** | plain | fine as it is (the title menu got PATCH NOTES on 28 Dec, and WIKI on its own at the bottom left on 29 Dec) | none |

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
- **A key counts once** (22 Dec 2026). Holding a key only repeats the directions (arrows and WASD), so a window never flickers open and closed. Phaser hands out every key of the current frame again with each new key, so a quick double press while the game stutters used to count more often: `clearQueue()` in controls.ts empties that list before each key.
- **Hints that are not a `keyBar`:** a key on its own plate next to a button (the Z at CONTINUE) is `goldKey(...)`, and a loose word is `liveText(text, () => ...)`. Both change along when you switch between keyboard, controller and touch. On touch the hint is **the word itself** on the button (stats, info, enemy, zone), never a letter you can't press.
- **Controller** is still in testing: it only works with `?test` in the URL (`PADS` in controls.ts).
- **Sentences that name a key** use `by(keys, pad, touch)` and `controls.name('c')`.
- **Cards and lists with an explanation:** on touch the first tap only picks (so you can read it), a tap on the gold one takes it. Use `onlyPicks(pointer, wasPicked)`. Plain buttons (Fight, Yes/No, menus) react to the first tap.
- **Tap areas** are bigger than the drawing and touch each other where possible; a phone needs about 28 game pixels.
- **Explanations on hover** go through `tipOn(...)` in BattleScene: on touch they stay until you tap somewhere else.

## Cards with a lot on them (22 Dec 2026)

- **Party cards:** everything that is wrong with a character is a tag below the HP bar, and the Frostbite snowflake is the first one. The IN BATTLE / KO plate goes below the last row of tags, so it never covers one.
- **Run summary:** the level and the passive share a line that ends inside the card, damage from 100,000 is written as 123K, and the MVP plate sits on the top edge of the card.

## Animations that wait (22 Dec 2026)

`updateIdle` lets a character tap a foot or sit down while you think. It only uses animations a character **really has**: `Fighter.anim` gives Emerl his punch and a super form its hover for a name they don't have, and that made every punch of Emerl stop after one frame and Super Sonic freeze during the enemy's turn. Test: "animations keep running while it is not your turn" in e2e/smoke.spec.ts.

## Windows at the top left (17 Dec 2026)

- **RELICS, BUFFS and BATTLE LOG** (`src/scenes/hudTabs.ts`, keys J / K / L) are Heroes bold buttons on the same line as the emerald counter, each in its own colour (orange, green, purple), without a count. A button lights up when something in it changes. There are no loose buff, relic or set icons on the battlefield any more.
- **Third line of the move info** (Fight menu, bottom right: Move Polish, or what the rule of this boss does to the move, `ruleHint`): at most 12 characters, because the back button sits right next to it. So `DISCS +2`, not `LIGHTS 2 DISCS`, and `COSTS 25% HP` on the spikes of the Egg Cube.
- **Words above a fighter never run over each other** (24 Dec 2026). Every small word (FROSTBITE -1, FREEZING!) and every status word (ICE BLOCK, STUNNED) looks for a free spot by itself (`popSpot`): above the words that are already there, and if that doesn't fit, below them. A word only floats up when it fades if nothing is above it, or it would slide through another word or the HP box. Above an ice block they start above the block, but never over the HP box of the enemy. A small word that belongs to the hit itself waits until the big SUPER! or CRITICAL! is gone (`popAbove(..., wait)`).
- **The sign on the front edge of a boss's platform** (ROLL +30%, SHIELD -50% DMG, HIT: FROSTBITE -1) says what the next hit does. It only changes when it is your turn, after a switch, a KO or a shield, so it doesn't flicker halfway through a turn. With someone in the fist of the Egg Saucer the signs hang under that fist instead: the shields you broke (SHIELDS 1/2) and the time you have left (KO THIS TURN! in red). These signs belong to the field, but they fade out and in together with the interface, or they would float through space during Super Dash or Grand Meteor.
- **Relics and buffs** share one window (`gridWindow.ts`): icons in a grid, the text of the selected one below. Red = it works against you. The relic window also shows your sets (`setBar.ts`), the same bar as on the relic pick screen. Point at a set (or arrow down to it) and the same text box explains both bonuses; on the pick screen they show in a tooltip (hover, tap, or hold C).
- **The Hyper Eggrobo's field is wider than the screen** (`hyperStage.ts`) and its camera zooms, moves and mirrors. So everything that covers the whole screen in the field (a dark layer, a flash) is 3x the screen, and everything of the HUD is marked with `markHud`, or it moves along with the field.
- **INFO on an enemy** (`enemyPanel.ts`, V) shows everything with its text. Doesn't that fit, then what counts **this turn** (a lit bomb, the side of the Egg Cube, CHARGED) keeps its text and the traits are names only, with their text next to it when you point at one. A boss that loses its turn also says what that does to its rule, when it matters (the countdown of the Egg Saucer stands still). In a duo both cards only have names. For the two fists of the Hyper Eggrobo each card says what that fist does now, their rule stands once in a blue box next to them, and there are no number markers above the fists. Loose words (HALF, STUNNED) hide while this panel or your stats are open, so they never float over the text. The text of a machine's rule plus what it does this turn fit together as long as they take at most 11 lines of 26 characters (25 Dec 2026: the Aero Egg took 12 when it was out of reach, and then its rule was only a name; `tests/bossRules.test.ts` checks this for it). A text without numbers or stats gets its colours with codes in the text itself: `{b}` for what hurts you, `{g}` for your answer, `{o}Fly{/}` for the type.
- **Battle log** (`battleLog.ts`): one row per action, grouped per turn, blue = your team, red = the enemy. Damage and healing in % of max HP between brackets. New effects show up by themselves when they use `popWord`, `changeStage`, `relicToast` or change HP; use `log.zone(...)` for something the zone does.
- **During a team move film** the HUD is hidden. Anything the player has to see (a banner, stat arrows) goes into `afterFilm` and plays after it; otherwise the picture stands still for seconds.
- **Back arrow:** `backArrow(..., flat = true)` inside a glass box; `wide` on the edge of a window (battle log, relics, zones).
- **Faces:** `head_*` in the ui atlas are the Sonic Battle life icons (ripped by Cyb, `tools/build_life_icons.py`), everywhere except the character select screen. Silver was not in Sonic Battle, so his is drawn by hand in the same style (`tools/build_silver_icon.py`, 23 Dec 2026): hair in three shades without black gaps, a dark edge, 1 px of shadow to the right and below, and the nose as a bite of two black pixels. Draw them at 1x or 2x, never in between.
- **Rival fights use cards, bosses use the big banner.** `foeBanner(...)` picks: in a rival fight `foeCard` shows the rival's face, a title and what it does (with colour markup) below his HP box. Always write what it does to the player, not only the name. The banner always shows the whole machine, also the parts that hang loose in the fight (a tail, a cannon, a hand). An Eggman machine with its own rule starts with that rule on the big banner (HAMMER DOWN!, 2.4 seconds), and its last shield says what changes; keep the line under the title at 37 characters or less, or it runs into the machine on the left (a unit test checks it). The big banner stays as long on every battle speed (26 Dec 2026): on 2x and 3x it used to stay two or three times too long when it came outside an attack.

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

## Patch notes (28 Dec 2026)

Duncan chose mock-up C, then the zone pictures (strip 1) and the NEW! sticker with PATCH NOTES right under HOW TO PLAY. The screen is `src/scenes/PatchNotesScene.ts`, its content `src/data/patchNotes.ts`.

- **With every push to the site** the content is replaced by what is in that push, with a new `id` (so the NEW! sticker comes back for everybody) and the date of that day. A small push right after a big one only adds a line (the wiki, 29 Dec 2026), or the notes of the big one are gone after a day.
  - Numbers compare with **what is on the site now**, not with a version in between. Measure them in both versions, a number from a balance table can be about something else (the first notes said boss Shadow has 7% less HP: on wave 20 it is 25% less, and from wave 40 on he has more).
  - `tests/patchNotes.test.ts` checks that every boss belongs to a zone and a boss wave, that every relic and face exists, and that every text fits. The numbers of the update of 28 Dec are checked against the code: change the balance, and the test tells you which card is wrong.
- **Three tabs**, with the keys of OPTIONS (up to the tabs, left and right there): **NEW**, **CHANGED** and **FIXED**. Z shows the next boss, X closes.
- **NEW:** one boss at a time, big, in its own moving zone and on its own platform, exactly as in the fight. Only the Egg Hammer Tank II gets a normal platform here, with the tank in the middle of it (Duncan, 28 Dec): in the fight it shares a wide one with its hammer, and on the photo that looked like it stood on the edge. Next to it its name, its wave and what makes it different, in at most 7 lines of 21 characters. Below it a row with a picture of every zone: a row of Eggman faces did not tell which boss was which. Zones that share a wave (40, 60 and 80, you meet one of them) share one number, with a line over them.
- **The final boss is never shown or named:** a dark shape with glowing glass behind the horizon, and ??? for a name (`tools/build_patch_art.py` makes the shape from his own sprite). Duncan loves this, so keep it for a boss that players should discover themselves.
- **CHANGED:** cards in three columns, each with a face or a relic icon and the number itself, green when it helps the player and orange when it makes the game harder. The bar at the bottom explains the chosen card in one line (54 characters).
- **FIXED:** two lists, at most 52 characters a line.
- **The title menu has five buttons** since then: 24 px high, one every 36 px, GAME START at the top. The button with the sticker gives its text less room and moves the ring in, so the two never touch.
- **WIKI stands on its own, bottom left** (Duncan, 29 Dec 2026: a sixth button in the row made the right side too full). The same plate, 84 px wide, with a small arrow out of a box behind the word, because this button opens a new tab. The game stays where it is.
  - Up and down walk past all six buttons, left goes straight to WIKI, and right goes back to where you were.
  - It opens when you let go of the mouse or the screen, because a browser refuses a new tab while your finger is still down. If the browser blocks it anyway (it can with a controller), the wiki opens in the same tab.

## Options (18 Dec 2026)

- Three tabs right of the OPTIONS title: **GAME** (text speed, battle speed, battle style, Tails' tips, rival talk), **SOUND** (music, sound FX, voices) and **SCREEN** (full screen, screen flashes). New settings go in the tab they belong to, so the list never gets too long.
- Keys: up from the first row reaches the tabs, left/right there switches tab; Z on a tab goes to its first row. Tabs can be clicked or tapped.
- **Full screen** uses the browser (`scale.toggleFullscreen`): a key press or the release of a click/tap, because browsers only allow it then. It is not saved; the browser leaves full screen with Esc, and the row follows that. Where the browser can't (iPhone), the row says "Not here".

