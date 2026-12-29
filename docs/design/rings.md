# Rings: our money, and what other roguelikes do (Dec 2026)

**Status: ring economy v2 is live** since 20 Dec 2026: fixed prices, no rings after a wave, a rank per wave with the Sonic Rush meter, and the zone payout with the Ring Bank on a Sonic Advance 2 "GOT THROUGH" screen. See [Built](#built-19-dec-2026) below. Ideas C to F are not built.

Duncan asked: "Is our ring system good like this? Look at how other games in this genre do it (Slay the Spire 2, Hades, PokéRogue and more) and whether we can use that."

## Our rings before v2

One currency for everything. All amounts grow with the base value B of the wave (see [rewards.md](rewards.md#money)), except the training, which has fixed prices.

**Income** (real numbers from the code, rounded to 5):

| Wave | B | Won wave | Elite | Boss | Ring Monitor (reward) |
|---|---|---|---|---|---|
| 1 | 37 | 10 | 15 | 25 | 35 |
| 11 | 58 | 20 | 30 | 40 | 55 |
| 31 | 104 | 35 | 50 | 70 | 100 |
| 51 | 155 | 50 | 80 | 105 | 150 |
| 89 | 264 | 90 | 135 | 180 | 260 |

Also:
- You start with 100.
- Double or Nothing (uncommon reward) is a coin flip for 25%, 50% or all your rings.
- Piggy Banks drop double rings; Slots steal rings and fly off.
- Wild zones pay 1.5x rings per won wave (and are 15% tougher).
- Relics that pay more: Shovel Claw +20% from waves, Light Shield +10% after wave 10, Time Attack 2x for a win in 3 turns, and Fake Emerald gives a pile once.

**Spending:**

| Wave | Health Ring | Super Ring | Hyper Ring | Chili Dog | Revive | Cure Ring | Reroll |
|---|---|---|---|---|---|---|---|
| 11 | 25 | 65 | - | - | - | 80 | 0.5 B, doubles each time |
| 31 | 50 | 115 | 230 | - | 580 | 145 | |
| 51 | 75 | 170 | 345 | 650 | 865 | 215 | |
| 89 | 125 | 295 | 590 | 1105 | 1475 | 365 | |

- **The training** in the Sonic Factory (every 10 waves): Attack 260, Move 1 300, Move 2 450, ultimate 800 ([shop.md](shop.md)).
- **Discounts:** Discount Card -20%, Egg Mobile Core (Eggman relic) halves item prices, Magic Gloves make the first reroll free.

**Holding rings pays off with some relics:** Ring Energy (+1% DMG per 25 rings, max +50%), EXP Scope (+1% EXP per 10 rings, max +50%) and Healing Ring (every heal hits the enemy for 2% of your rings).

## What works, and what doesn't

**Good as it is:**
- One currency, and every amount is a multiple of the wave's base value, like PokéRogue. Income and prices can't drift apart.
- Since the training there is something big to save for, and the prices never change while you save.
- Relics already play with rings in different ways: holding them (Ring Energy, EXP Scope), earning more (Shovel Claw, Time Attack) and spending less (Discount Card).

**What is missing:**
1. **Most rings go to the same thing every wave.** The shop after a wave sells heals, so rings mostly pay for not dying: a tax, not a choice. A won wave on wave 11 pays 20 rings, about one Health Ring.
2. **Income ignores how you played.** A sloppy 6-turn win pays the same as a clean 1-turn win (except with the Time Attack relic, or Elites, bosses and Wild zones).
3. **Saving pays off only with a relic.** Without Ring Energy or EXP Scope, a big pile does nothing until you spend it.
4. **Nothing about it feels like Sonic.** In Sonic, rings are your life (get hit and they scatter), 100 rings give a 1-Up, and a Star Post with 50 rings opens a Special Stage. None of that is in our game.
5. **Few ways to turn things into rings.** You can toss a bag item, but not sell it. You can't sell a relic you no longer want.

## How other games do it

Checked on 19 Dec 2026 (sources at the bottom). Slay the Spire 2 is in early access, so its numbers can still change.

**Slay the Spire 2** (gold only, start 99)
- A normal fight pays 10-20, an elite 35-45 (more than in the first game), a boss 100. Chests always give 42-53 gold plus a relic.
- The Merchant is like the first game: cards 48-158 by rarity (one at 50% off), relics 149-316, removing a card 75 (+25 every time).
- A patch (17 Apr 2026) made shop relics cheaper but stopped the Merchant selling relics that make gold: the designers didn't want money to snowball. A badge at the end of a run points out unspent gold.
- New: gold as power (a card that hits harder the more gold you hold, a relic that trades gold for energy), an enemy that steals gold, a curse that costs gold, and gold events (a secret fight with a fake Merchant pays 300 plus relics).

**Slay the Spire** (gold only, start 99)
- Normal 10-20, elite 25-35, boss 95-105, the same in every act: income does not grow.
- The shop is rare and exciting: cards, potions, relics, and removing a card (75, +25 each time). The real choice is "remove a card or buy a relic".
- Gold relics: Golden Idol +25%, Maw Bank +12 per floor until you spend in a shop, Membership Card -50%, Ectoplasm (+1 energy, but no more gold).
- Events trade gold for risk: the Joust is a bet, the Golden Shrine pays more with a curse, the Knowing Skull sells gold for HP.

**Hades / Hades II** (Charon's Obols / gold, lost when you die)
- Every exit door shows its reward, so a money room competes with a boon, a Pom or a Hammer: you choose money or power up front.
- Charon's shop sells power (a boon 150, a Hammer 200, a Centaur Heart 125) and healing (food 50).
- Troves pay less the slower you clear them. The Wells of Charon trade HP and money both ways.
- Interest: the Mirror talent Golden Touch pays 5% of your obols per rank (max 15%) for every region you clear.

**PokéRogue** (money, start 1000)
- One formula per wave sets both income and prices (we copied the idea). Only trainer fights pay money; wild fights pay nothing. Gym leaders pay 2.5x, the Champion 10x.
- Money also comes from Nugget cards in the pick-1-of-3 (1x, 2.5x, 10x) and from moves like Pay Day.
- The shop sells only heals and revives; better ones unlock every 30 waves. Rerolls double every time and reset every wave.
- Amulet Coin +20% per stack. The Coin Case pays 10% of the money you hold at every new biome (every 10 waves): interest.

**Balatro** (dollars, start $4)
- A blind pays $3-5, plus $1 for every hand you didn't need: playing efficiently pays.
- Interest: $1 for every $5 you hold at the end of a round, max $5. So the rhythm is "bank to $25, spend the rest". Vouchers raise the cap.
- Selling a Joker gives half its price back. Rerolls cost $5, +$1 each, reset every shop. Some Jokers grow with your money.

**Teamfight Tactics** (gold)
- 5 gold a round, +1 for a win, interest 1 per 10 gold (max 5), and bonus gold for a streak of wins *or* losses.
- Selling units refunds (almost) all of it.

**Others**
- **FTL:** scrap buys store goods *and* permanent ship upgrades, so every purchase competes with getting stronger for good. Our training creates the same tension with heals.
- **Monster Train 2:** one clan stores a "hoard" (max 8) and cashes it in after a fight: save it or use it.
- **Risk of Rain 2:** prices grow faster than income, so stalling makes gold worth less; leftover gold turns into EXP. The Brittle Crown gives gold when you hit and takes it when you get hit.

### What keeps coming back

| Pattern | Who does it | Us today |
|---|---|---|
| Harder fights pay more | all of them | yes: elite 1.5x, boss 2x, Wild 1.5x |
| Playing well pays more | Balatro (unused hands), Hades (fast troves), TFT (streaks) | only with the Time Attack relic |
| Saving pays, with a cap | Balatro, TFT, Hades, PokéRogue (interest) | only with the Ring Energy / EXP Scope relics |
| Money or power, chosen up front | Hades doors, PokéRogue Nuggets, StS's Neow | yes: the Ring Monitor card, Wild zones |
| The shop sells power, not only heals | StS, Hades, Balatro | only the training, every 10 waves |
| Repeat purchases get dearer, then reset | StS removal, rerolls everywhere | yes: our reroll doubles |
| Selling back for less | Balatro, Hades, TFT, FTL | no (you can only toss an item) |
| HP for money, gambles | StS events, Hades wells, RoR2 shrines | Double or Nothing; the Eggman Monitor is out of the pool |
| Against snowballing | StS2 (no gold relics in the shop), RoR2 | the shop has no ring relics either |

## Ideas for us (pick what you like)

**Answer to "is it good like this?"** The base is good: one currency, PokéRogue's scaling, fixed training prices, and a real FTL-like choice between heals and moves. What is missing is what the others have: playing well pays (Balatro, Hades), saving pays a little (interest), the shop is exciting, and rings feel like Sonic rings.

The sim already shows the game is too easy ([difficulty.md](difficulty.md#the-game-got-easier-on-17-dec-2026)), so new income should **replace** part of the flat payout, not come on top. Slay the Spire 2 even took gold relics out of its shop for that reason.

### A. A rank for every wave, paid out per zone ★ (Duncan's version, 19 Dec 2026)

My first idea was a Sonic tally after every wave (RING / TIME / PERFECT BONUS). Duncan turned it into ranks: every won wave gets a rank, and the score of the whole zone pays the rings at the end.

| Rank | Bonus | When | Points |
|---|---|---|---|
| SS | | duo battle only: the enemies never hit you (Duncan, 19 Dec 2026) | 5 |
| S | PERFECT BONUS | within the par, and nobody on your team took damage | 3 |
| A | TIME BONUS | won within the par (below) | 2 |
| B | RING BONUS | you won the wave | 1 |
| C | | someone on your team was KO'd (Duncan) | 0 |

**Decided (Duncan, 19 Dec 2026):**
- **No more rings after every wave.** Rings come from the zone payout (plus rewards like the Ring Monitor). So you must keep rings for heals during the zone and can't blow everything on moves.
- **A KO gives a C.**
- **Using an item does not cost the S**, for now.
- **We write "turns" for players, never "par"** (Duncan, 29 Dec 2026: a player asked what par means). It comes from golf, and the SCORE window already said "Win within 2 turns". So How to Play, Time Attack and the wiki now say it the same way. In the code and in these docs par is still our own word for it.
- **The par is shown as a rank meter like Sonic Rush's tension gauge** (his idea). It starts full and drains when you lose a rank, with the Rush flash.

**How it works (my proposal):**
- **Points stack** over the 10 waves of a zone (0 to 30). The zone rank is the average as a letter (S from 2.6, A from 1.8, B from 1.0, otherwise C), for the feel. The rings follow the points, so every wave counts the same.
- **Paid out when you walk into the Sonic Factory**, as a Sonic tally: RANK BONUS, RING BANK (idea B), TOTAL. The rings for a good zone arrive right where you buy moves.
- **The rank meter** (mock-up `tools/mock/rushMock.ts`, sprites from Duncan's Sonic Rush sheets):
  - Vertical on the left of the battlefield: the Rush star on top, then 9 segments: 3 red (S), 3 yellow (A), 3 blue (B).
  - Getting hit drains the red part (A), passing the par drains the yellow part too (B), a KO drains everything (C). The segments flash white as they go, like in Rush.
  - The star sparkles at S (Rush's overcharge), spins at A, turns slowly at B and is grey at C. (The letter next to it and the PAR text were dropped: Duncan wanted the meter clean.)
  - Under the meter: the clock and the coming turn in Rush digits: yellow on the last turn within the par, red after it, like TIME in the classic games. Nothing blinks (Duncan, 19 Dec 2026: blinking is annoying).
  - When the wave is won, the letter pops; that replaces a separate card after the wave.
- **A par per kind of fight**, so a boss can give an A too. What the sim player reaches now (Dec 2026):

  | Fight | Par | Within the par | Within the par, no damage |
  |---|---|---|---|
  | Badniks | 2 turns | zone 1: 88%, zones 2-4: 74%, 5-8: 66%, 9: 54% | 52%, 37%, 28%, 18% |
  | Duo battle | 2 turns | 74% | 20% |
  | Rival | 6 turns (3 before) | 76% | |
  | Emerl on wave 5 | 3 turns | 79% | |
  | Zone boss | 9 turns (7 before) | 72% | |
  | Egg Hammer 3 (wave 10) | 10 turns (12 before) | 82% | |
  | Egg Hammer Tank II (wave 20) | 11 turns (9 before) | 74% | |
  | Shadow as a main boss | 6 turns (8 before) | 79% | |
  | Egg Ball No.2 (wave 40) | 9 turns (7 before) | 72% | |
  | Egg Totem (wave 40) | 12 turns (9 before) | 75% | |
  | Egg Cube (wave 40) | 14 turns (12 before) | 73% | |
  | Egg Chaser (wave 60) | 12 turns (11 before) | 73% | |
  | Aero Egg (wave 60) | 16 turns (13 before) | 74% | |
  | Egg Bomber Tank (wave 80) | 12 turns (13 before) | 71% | |
  | Egg Saucer (wave 80) | 12 turns | 72% | |
  | Final boss (wave 90: Super Egg Robo Z, the two fists and Eggman count as one fight) | 16 turns (13 before) | 74% | |

  The pars for rivals and bosses are from 27 Dec 2026, measured in the 3,600 runs of the balance round ([difficulty.md](difficulty.md#the-balance-round-27-dec-2026)): rivals and bosses got more HP, so their fights take longer. "Before" in the table is the par of 21-26 Dec. A human gets fewer A's and S's than the sim. With the unique enemies (next version), every enemy can get its own par. An Eggman machine with its own rule has one already (`par` in `src/data/bossRules.ts`).
- **Mock-ups:** first round `tools/mock/rankMock.ts` (W1, W2, Z1, Z2); Duncan wanted them more Sonic-like, so the second round uses Sonic Rush parts: `rush_gauge.gif`, `rush_gauge_states.png`, `rush_results.png`.

### Fixed prices, like gold in Slay the Spire (Duncan's question, 19 Dec 2026)

Duncan: shop and training prices no longer grow with the wave; income grows a little, but much less than now. Rings work like gold in Slay the Spire.

**My take: yes, better for us.**
- Prices you can learn ("a Super Ring is 100"), and savings never lose value. That fits the training (already fixed) and the Ring Bank.
- One knob for the whole economy (the payout per point), so it is easier to balance.
- Our heals heal a part of max HP ("10% HP, at least 20"), so a fixed price stays fair: the heal grows with your team, the price doesn't. PokéRogue needs growing prices because its potions heal a fixed amount of HP.
- Late zones get tighter, because enemies hit harder while income grows slowly. That is more difficulty where the game is now too easy.
- Watch out: it must not snowball (Slay the Spire 2 even took gold relics out of its shop). Relics and rewards that pay "x B" need fixed amounts.

**Where rings go now** (sim, good player, per zone):

| Zone | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| From won waves | 167 | 258 | 375 | 510 | 634 | 685 | 796 | 859 | 1096 |
| From rewards | 10 | 11 | 15 | 16 | 22 | 19 | 17 | 23 | 35 |
| Spent on heals | 22 | 93 | 97 | 218 | 286 | 559 | 601 | 872 | 984 |
| Spent on training (Factory after it) | 12 | 174 | 231 | 251 | 299 | 168 | 158 | 92 | 0 |

**Proposal to start with** (tuned later in the sim):
- **Shop, fixed** (about today's price in zone 3): Health Ring 45, Super Ring 100, Hyper Ring 200 (from wave 31), Chili Dog 380 (from wave 51), Revive 500 (from wave 31), Cure Ring 125, reroll 45 (doubles, resets every wave).
- **Training:** stays 260 / 300 / 450 / 800.
- **Zone payout:** points x (15 + 3 per zone): 15 rings a point after zone 1, 18 after zone 2, up to 39 after zone 9. A good zone (21 points) pays 315 after zone 1 and 819 after zone 9; an average zone (16 points) 240 and 624.
- **Start:** 100 rings, because zone 1 pays nothing until the Factory (today zone 1 costs about 22 rings of heals).
- **Estimate:** after heals, a 21-point player keeps about 250-470 rings per zone, so by wave 41 roughly an Attack, a Move 1 and a Move 2 plus some savings, about today's pace. A 16-point player keeps about 160-270 per zone, so fewer moves: skill pays.

**What has to change with it:**
- Shovel Claw (+20% rings from waves) and Light Shield (+10% rings) become +20% / +10% zone payout. Time Attack (2x rings for a win in 3 turns) becomes "par +1 turn".
- Wild zones (1.5x rings) pay 1.5x points. Elites and bosses (1.5x / 2x rings) can count double points, or nothing extra.
- Piggy Banks drop a fixed bag of rings when beaten; Slots still steal from your wallet.
- The Ring Monitor gives a fixed amount (about 75, a bit more per zone). Fake Emerald and the Eggman Monitor get fixed amounts too.
- Ring Energy (+1% DMG per 25 rings) and EXP Scope (+1% EXP per 10 rings) stay, but the caps need a check with smaller wallets.

### B. Interest: the Ring Bank

Balatro and Teamfight Tactics pay interest every round, with a cap. Hades (Golden Touch) and PokéRogue (Coin Case) pay it once per region, and that fits us best: our region is the zone, and you arrive in the Sonic Factory with your savings.
- Ours: when you walk into the Sonic Factory, +10% of the rings you bring, at most 100. The cap keeps it small (Balatro: "bank to the cap, spend the rest").
- Shown as what it is (Duncan, 19 Dec 2026: "10%" alone didn't tell him what it meant): the RING BANK line says "10% OF 340" (or "10%, MAX 100"), and Tails' zone-rank tip says "saving pays: the Ring Bank adds 10% of the rings you have (max 100)".
- It fits the training: saving for a Move 2 pays a little extra, but skipping heals for it is a risk.
- Could start as a relic, to test it before it becomes a rule.

### C. Sell for rings

Balatro sells Jokers for half their price, TFT refunds units, Hades lets you trade away boons, FTL sells for half.
- Bag items: TOSS becomes SELL, for half the shop price.
- Relics: sell one in the relic window for a fixed amount by rarity. An unwanted relic becomes part of a move.

### D. A Special Stage at the Star Post (Sonic 2 and 3)

In Sonic, a Star Post opens a Special Stage when you hold 50 rings, and that is where the Chaos Emeralds are.
- Ours: in the middle of a zone (wave 5), a Star Post appears when you hold at least 2 B rings. You may jump in: a short bonus challenge for a Chaos Emerald or a relic.
- The rings are not spent, only needed. It gives a reason to keep some rings mid-zone, and ties rings to the emerald hunt.
- Bigger job: it needs its own challenge and art (official Special Stage sprites from Sonic Advance 1-3 exist). A good fit for the next version, together with the unique enemies.
- **Noted for later (Duncan, 19 Dec 2026):** he loves it; maybe as an event.

### E. Rings protect you (the oldest Sonic rule)

In Sonic, a hit with rings makes them scatter instead of killing you.
- Ours: when a teammate would be KO'd and you hold rings, that teammate stays up with 1 HP and **all** your rings scatter. Win the fight and you pick up a quarter of them.
- None of the games we looked at does this (Risk of Rain 2's Brittle Crown comes closest: you lose gold when you get hit). Every ring you hold becomes a safety net, so saving becomes a real choice.
- It makes runs easier, so only together with the balance pass; or first as a relic.

### F. Something exciting in the shop after a wave

In Slay the Spire, Hades and Balatro the shop sells power, not only heals. PokéRogue's sells only heals, like ours (heals, Revive and Cure Ring).
- One extra slot that changes every wave: a Core, Chaos Drive, Move Polish or Boost Ring for about 2-3 B. Sometimes ON SALE (-50%), like the one cheap card at Slay the Spire's Merchant.
- Then rings have a fun use every wave, not only every 10 waves.

## Built (19 Dec 2026)

Duncan agreed to fixed prices ("I'll start testing your proposal as soon as it's built") and changed the screens:
- **The meter is clean:** no PAR text and no letter next to it. The rank of a won wave flashes past instead: the letter comes in from the right with streaks, slams down (sparkles for an S) and shoots to the meter. About a second.
- **Real sprites wherever possible** (Duncan): rank letters S / A / B / C, Sonic Rush digits, clock, ring, tension segments, star frames and CONTINUE, Sonic Advance 2 "GOT THROUGH", character names and both letter fonts. All cut by `tools/build_rankfx.py` into the atlas `rankfx`.

**Code:**
- `src/data/ranks.ts`: ranks, par, points, the zone letter, payout and Ring Bank (shared with the sim).
- `src/data/items.ts`: fixed prices, `rewardRings` (Ring Monitor 45 + 7 per zone), `ringBag`.
- `src/scenes/rankMeter.ts`: the meter and the rank flash.
- `src/scenes/zoneResults.ts`: the GOT THROUGH screen.
- `BattleScene`:
  - `parNow`, `rankTick` (every command menu), `rankHurt` (an enemy hit, spikes or a reflection; not poison or other statuses, and not zone effects) and `rankKO` (in `goDown`);
  - the rank in `finishWin`, and `payZone` in `startWave` before the Factory;
  - `zoneRanks` in the save.
- `sim/engine.ts` follows the same rules.

**The payout (first round):** first 15 + 3 per zone a point; then the sim player had 470 rings at the first Factory visit (was 244). Then 10 + 3 (later 8.5 + 2.5, see round 2):

| Sim, good player, 300 runs | Factory after zone 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Points in the zone | 23 | 19 | 21 | 20 | 21 |
| Payout with Ring Bank | 240 | 270 | 359 | 406 | 497 |
| Rings at the Factory (median) | 350 | 448 | 568 | 587 | 740 |
| Before v2 (median) | 244 | 454 | 547 | 613 | 727 |

- Ranks of the sim player: S 29%, A 44%, B 24%, C 3%.
- Difficulty is the same: 43.6% wins over 1200 runs (44.8% before v2).
- So a good player keeps Duncan's pace (an Attack after zone 1 plus a second one with good play, a Move 1 around wave 20, a Move 2 around 30 and the second one around 40). Weaker zones pay less.

**Round 2 (19 Dec 2026, after Duncan played it):**
- **Duo battles have their own ranks:** SS (5 points) when the enemies never hit you, S within 2 turns, A within 3, B won, C a KO. So picking duos pays off in points too, not only in EXP. The SS sprite is the S tile made wider with two S letters on top of each other (Duncan's example, but only the letters). In a duo the meter has the same 9 segments (they show the duo pars), and as long as the enemies have not hit you, a soft gold glow sits behind it with sparkles slowly rising (Duncan's pick E1 of three mock-ups: "super clean, takes no extra space"). The first hit ends it with one short burst. Before that: a purple SS band on top, and at first the whole meter flashing red and yellow like Rush's overcharge (Duncan found the blinking annoying).
- **The meter explains itself:** hover or click it for a small window: one row per rank with a coloured tag and what you need for it (with the par of this fight), and the ranks of this zone so far as tags. No points and no "pays rings" line (Duncan: clearer and more organised). Tails explains the meter before your first turn, what ranks pay after your first rank, and the gold glow in your first duo.
- **Ring reward cards are cheaper:** Duncan meant the reward cards with rings: without rings after every wave they were worth too much. The Ring Monitor went from 60 + 10 per zone to 45 + 7 (about 25% less; ring bags are half of it). The zone payout stays 10 + 3 a point (for a while it was 8.5 + 2.5 by mistake). The sim player keeps 1.5 Super Rings for heals when it trains (it used to keep 2 Ring Monitors, which shrank along). Good sim player, rings at the Factory: 350, 464, 573, 598, 711 (zones 1-5); 41.7% wins (1200 runs).
- **The star no longer stutters:** the Rush star frames are cut as whole 23x24 cells, so the medal stays in the same spot in every frame.

**Round 4 (19 Dec 2026): only enemy damage costs the S.** Poison stays on a character into the next wave (until the zone boss), so a poison tick cost you the S in a wave where no enemy touched you. Duncan: the meter only goes down when the enemy really damages you; statuses don't count, and neither do zone effects like the gachapop. What does count: a KO (frostbite too) is straight a C. Spikes and reflections still count (they are the enemy's own damage). The sim follows the same rule. Duncan also confirmed the ring design itself: he likes that you can't blow all your rings on moves and must keep some for the zone.

**Round 3 (19 Dec 2026): the SCORE window.** Duncan: a click instead of a hover, and a window like RELICS and BUFFS (his paint sketch), with the Sonic Rush rank letters. Click the meter (or press P) and the SCORE window opens (`src/scenes/scoreWindow.ts`): the gold SCORE tab and the back arrow like the other windows (plus an orange DUO tab in a duo), above a box with one slanted Rush bar per rank, the rank letter over its left end and what you need for it in the middle (with this fight's par), and the rank the meter is on now lit up with a gold edge and NOW. Below that, YOUR SCORES: the rank letters of this zone so far (smaller when a zone has many). X, Esc, Z, P or a click outside closes it. The old hover window is gone, and Tails' meter tip now says you can click it.

**Still open:**
- The source of the rank letters, for the credits.
- Shadow and Silver have no Sonic Advance 2 name, so their GOT THROUGH uses the white SA2 letters.

## My pick

1. **A, ranks per wave, paid per zone** (Duncan's version, with fixed prices): it rewards good play, looks and sounds like Sonic, and gives the Factory visit a payday. Tune it in the sim so a good zone keeps today's training pace.
2. **B, Ring Bank at the Factory:** a small, capped reward for saving, at the moment you go shopping for moves.
3. **C, selling:** small and clear; an unwanted relic becomes part of a move.

D (Special Stage) and E (rings protect you) are the most "Sonic" ideas and none of the games we looked at has them, but they are bigger and change the balance. They fit the next version, together with the unique enemies and the balance pass.

## Sources

- Slay the Spire 2: https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:Gold , https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:The_Merchant , patch notes v0.103.2: https://store.steampowered.com/news/app/2868840/view/526499614836130064
- Slay the Spire: https://slaythespire.wiki.gg/wiki/Shop , https://slaythespire.wiki.gg/wiki/Gold
- Hades: https://hades.wiki.fextralife.com/Charon+(NPC) , https://hades.wiki.fextralife.com/Mirror+of+the+Night
- PokéRogue: `src/battle-scene.ts` (money per wave), `select-modifier-phase.ts` (reroll), `modifier-type.ts` (shop) in https://github.com/pagefaultgames/pokerogue
- Balatro: https://balatrowiki.org/w/Interest , https://balatrowiki.org/w/The_Shop
- Teamfight Tactics: https://wiki.leagueoflegends.com/en-us/TFT:Gold
- Risk of Rain 2: https://riskofrain2.wiki.gg/wiki/Gold
- Sonic Rush sheets (Duncan, 19 Dec 2026): "misc items" ripped by Flare, tension bars ripped by tsukiru; kept in `Sonic rogue + OC/SonicRush` with `credits.txt`. Both rippers go in the credits before anything from them goes live.
