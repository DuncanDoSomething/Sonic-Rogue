# UI consistency: old textboxes and plain white text (audit Dec 2026)

**Rule from now on (Duncan):** every text in a textbox, tooltip, card or panel uses the game's keyword colours, and where possible a Heroes bold style box.

- **Colours** (`RICH` in `src/scenes/richText.ts`): numbers gold, stats cyan, good things green, bad things orange, tiers in their tier colour.
- **Markup:** `{n}…{/}` gold, `{s}…{/}` cyan, `{g}…{/}` green, `{b}…{/}` orange. It works in the textbox (`richMsg`) and now also in tooltips (`richTip` / `richText`).
- **Boxes:** `bold` and `slab` in `src/scenes/uiKit.ts` (Heroes); `glass` / `plate` for the HUD during a fight (Advance).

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

## Order proposal

1. **#1, #2 and #3** together: these are the texts you see in every run; the first one is a single change.
2. **#4, #5 and #6:** small, the same kind of work.
3. **#7:** the summary gets its own small redesign (mock-up first).
