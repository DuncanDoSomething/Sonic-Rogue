# The shop in the Sonic Factory: the training (Dec 2026)

**Status (19 Dec 2026): the training is built** (layout B, chosen by Duncan), with fixed prices. Code: `src/data/training.ts` (rules and prices) and `src/scenes/training.ts` (the screen). Ideas for more Factory things are further down.

## The training in the pipe (decided by Duncan, 18 Dec 2026)

- **Two places to spend rings.**
  - The quick shop after every wave stays, for staying healthy: heals, Revive, Cure Ring. Heals may get a little more expensive later ("let's see").
  - The pipe in the Factory is the **training**, where you buy moves.
- **Moves left the reward pool.** There are no more move cards (Attack, move and ultimate upgrades) after a wave, and no Memory Chip: in the training, a move you had before is free to take back. What replaced them is in [rewards.md](rewards.md#higher-odds-and-what-replaces-the-moves-built-19-dec-2026).
- **Expensive, with a fixed price per slot** (Duncan, 19 Dec 2026: you save up for a move, so its price must never go up while you save):

  | Slot | Price |
  |---|---|
  | Attack | 260 rings |
  | Move 1 (the cheap move) | 300 rings |
  | Move 2 (the big move) | 450 rings |
  | Ultimate | 800 rings |

  The first version grew with the wave (2x / 3x / 6x / 10x the base value). For scale: you start with 100 rings, and a won wave pays about 35 rings on wave 11 and 70 on wave 51. The Eggman Monitor (4x rings, team -25% HP) stays out of the normal reward pool for now (Duncan).
- **The pace** (Duncan's goal, checked in the sim):

  | Hub visit | Duncan's goal | Rings (p25 / median / p75 / p90) | What that buys |
  |---|---|---|---|
  | Before wave 1 | no move yet | 100 | nothing: the cheapest move is 260 |
  | Wave 11 | 1 Attack, 2 with luck | 240 / 244 / 270 / 333 | the zone boss's Training Ticket pays the first Attack; about 1 in 4 runs can buy a second one |
  | Wave 21 | 1 or 2 Move 1 | 371 / 454 / 497 / 550 | 1 Move 1; a second one with a Move Ticket (a Golden Ticket before 21 Dec 2026) |
  | Wave 31 | at least 1 Move 2 | 453 / 547 / 665 / 816 | 1 Move 2 for 3 in 4 runs |
  | Wave 41 | about 2 Move 2s | 451 / 613 / 772 / 925 | the second Move 2 |

  The rings are what the sim player has when it walks in, after buying at the visits before (600 runs on HARD). It uses its tickets first, then buys the most expensive slot it can pay while it keeps some rings for heals.
- **Tickets:**
  - A **Training Ticket** pays an Attack. It is a rare reward, and the zone bosses of waves 10, 30 and 70 give one, so everyone gets a new Attack after wave 10.
  - A **Move Ticket** (purple, since 21 Dec 2026, Duncan) pays Move 1 or Move 2. It is a rare reward.
  - A **Golden Ticket** pays the ultimate. It is a super rare reward, and the zone boss of wave 50 gives one, so every run can get an ultimate. (Until 21 Dec 2026 it paid Move 1 and Move 2 too.)
  - The colours match the slots in the training: ATTACK green, MOVE 1 and MOVE 2 purple, ULTIMATE gold.
  - At first a Training Ticket also paid Move 1, a Golden Ticket only Move 2 or the ultimate, and both showed up more often (weight 2 and 1.5 in their tier, now 1). In the sim they piled up (5 by wave 41), so rings hardly mattered.
- **The training opens after zone 1** (Duncan, 19 Dec 2026): with 100 rings and no tickets you can't buy anything before wave 1 anyway, so on the first visit it is shut. The little screen above the pipe shows static with CLOSED (like a locked monitor), the banner under it says "Opens after zone 1", TRAIN is not in the top bar, jumping in bonks with CLOSED! and V says OPENS AFTER ZONE 1. Tails tells you it opens after your first zone. On the visit after zone 1 the screen is the machine's own blinking SA3 arrow again, the banner says "Now open!", and the chao starts with "The TRAINING is open now!" (an OPEN! caption and a gold arrow under the pipe were tried; Duncan had them removed). The sim only trains from wave 11 too.
- **A ticket shows:** while you have a ticket (green, purple or gold), TRAIN has a gold border that breathes (a soft gold glow going slowly up and down) and a white arrow bobs under the pipe, so you don't leave the hub without using it (Duncan, 19 Dec 2026).
- **Silver's types:** in the training each of his options sits in a bar in its type colour, and the explanation starts with "SPEED: strong vs FLY." (or CHAOS: even vs all types), because his bought moves can have another type than his own.
- **Rules:**
  - The ultimate slot opens at level 25 (Duncan, 21 Dec 2026, was 30).
  - Your own move and moves you bought before are free to take back (`Fighter.owned`, kept in the save).
  - Training something that costs rings or a ticket asks first ("TRAIN HOMING CHAIN? Costs 300 rings. You can switch back for free.").
  - **Ticket or rings** (Duncan, 21 Dec 2026): with a ticket for that slot, the price shows both, the ring price OR the ticket (the ring price grey when you have too few rings). With enough rings too, a small window opens in the middle (`payWindow` in training.ts): "TRAIN HOMING CHAIN? TICKET OR RINGS?" with two buttons, USE YOUR MOVE TICKET and PAY 300 RINGS. The arrows pick one (the ticket first), Z pays, X or a tap beside the window goes back, and a click or tap on a button pays straight away. Without enough rings it just uses the ticket ("Uses a Move Ticket."), and without a ticket it only shows the ring price, like before. (The first version, the same day, asked in the text box with Z = ticket and C = rings: not clear enough.)

### The screen (layout B)

- **Getting there:** TRAIN (V, or the left shoulder button) at the top of the Factory, or jump into the red pipe from below. The banner under the pipe says "TRAINING: Jump in: new moves for rings".
- **Top:**
  - TRAINING as a green title.
  - Your rings, and next to them all three tickets with how many you have, always (Duncan, 21 Dec 2026). With none, the counter says 0 and the ticket is dimmed.
  - Your team as tabs with their portrait and level. V and B (the shoulder buttons) switch between them, or tap one.
  - The whole window takes the colour of the character you train (Duncan, 19 Dec 2026): Sonic blue, Tails orange, Knuckles red, Amy pink, Cream tan, Shadow almost black, Silver teal (`heroTone` in training.ts, the same brightness per part as the blue window).
  - The portrait sits in a small slanted window with a light background, with the face in the middle (`FACE_AT` in training.ts). Silver's white portrait gets a dark window in his own colour. A tab that is not chosen is a little darker, never see-through (Duncan, 19 Dec 2026: Shadow almost disappeared).
- **The window:**
  - On the left, the 4 slots (ATTACK, MOVE 1, MOVE 2, ULTIMATE) with what is in them now, each in the colour of the ticket that pays it (green, purple, purple, gold; before 21 Dec 2026 the colour of the rarity it had as a reward).
  - On the right, what you can learn in that slot. Each line has a role stripe (red = more damage, green = more utility, purple = a new style, grey = your own move) and its price: rings, rings OR a ticket, FREE, EQUIPPED, or LV 25. Too expensive shows a grey price.
  - At the bottom, the role (ORIGINAL for your own move), power, Boost cost and the explanation of the move you point at.
- **Text:** every word sits in the middle of its box and on its own line (Duncan, 19 Dec 2026). The slots on the left are wide enough for the longest move name (Light Speed Combo). With 4 or 5 choices the lines are a little lower, so the explanation still fits below them. This is checked for every hero, slot and choice.
- **Controls:**
  - Arrows or WASD move; Z picks, then trains; X goes back.
  - Mouse: point to choose, click to train. Touch: the first tap chooses, the second trains.
  - After training, LEARNED! (or SWAPPED! for a free swap) pops up, and the ring counter counts down.
  - Can't train it: the page shakes, and the text box at the bottom (where "TRAIN ...?" asks) says NOT ENOUGH RINGS with the price, your rings and how many you still need (or NEEDS LV 25 for an ultimate, with your level). It stays until you move the cursor (Duncan, 20 Dec 2026: before, only the page shook).
- **The run:** the battle passes your team, rings and tickets to the Factory and reads them back after it. It saves straight away if you spent something.

### Balance (sim, 19 Dec 2026)

`npm run sim` on HARD, 1200 runs each:

| Version | Mean wave | Wins (wave 90) |
|---|---|---|
| Before the training: moves as rewards, PokéRogue's odds (commit 393d275) | 68 | 34% |
| Training, first idea: prices grow with the wave, higher odds, tickets weight 2 / 1.5 | 77 | 54% (300 runs) |
| Training now: fixed prices, odds in between, tickets weight 1, a Training Ticket only for an Attack | 75 | 45% |

Buying the move you want makes a run stronger than a random move card, so the game got a bit easier. The bigger gap to the goal (5-10% wins) is older, see [difficulty.md](difficulty.md#the-game-got-easier-on-17-dec-2026).

### First design (mock-ups, `tools/mock/trainingMock.ts`)

- **A, board:** your whole team on one screen. Per character its goal post sign and 4 slot cards; at the bottom the choices for the chosen slot, with the explanation.
- **B, window (chosen):** like the zone window. Your team as three tabs on top, the 4 slots on the left, and on the right what you can learn there.
- **C, offer:** like the reward cards. Every visit, 6 random moves for your team, in their rarity colour, with a reroll. More luck, less planning.

Related: the hub in [hub.md](hub.md), today's shop in [mechanics.md §14](mechanics.md#14-rewards-rings-shop-and-items), rewards in [rewards.md](rewards.md), Calm / Wild in [routes.md](routes.md).

---

## The problem

- Today a shop sits next to the reward cards after **every wave**: Health / Super / Hyper Ring, Chili Dog, Revive (from wave 30), Cure Ring and the reward reroll. The difficulty and the ring curve are tuned around buying heals between fights.
- The red pipe in the Sonic Factory is meant to become "the shop", with a SHOP button on top (for now both say "SHOP: SOON!").
- You are only in the Factory between zones (every 10 waves). If the Factory were the only shop, you would play 9 waves in a row without buying a heal, and the game would get much harder.
- Duncan's wish: make it something unique, not just the same shop in a different place.

## Ideas

1. **Two shops (the base).** The quick shop after every wave stays for what keeps you alive: heals, revives, Cure Rings. The pipe becomes the big shop, with things you can only buy there: Chaos Drives, extra bag slots, move upgrades. Saving rings for the next Factory visit becomes a real decision.
   - Difficulty: unchanged.
2. **Tails' Workshop.** The start relic is already called a "gadget". In the pipe, Tails upgrades your gadgets for rings (a stronger version), swaps them, or buys them back.
   - Unique: your relics grow with the run.
3. **Chao delivery.** In the Factory you order supplies for the next zone, cheaper than in the quick shop. The mechanical chao flies them to you during the zone, for example at waves 3, 6 and 9.
   - Planning pays off, and you can still heal without a shop after every wave.
4. **Ring bank.** Rings you put in the pipe come back at the next Factory visit with interest, for example +20%.
   - Every 10 waves you decide: spend now, or save and grow.
5. **A different shopkeeper every visit.** Each visit someone else stands at the counter:
   - Tails: gadgets.
   - Amy: heals.
   - Knuckles: power.
   - Rouge: rare things, expensive.
   - Big: a gamble.

   This brings personality, like the team-move films.
6. **Shop by route.** After a Calm zone the shop is cheap with lots of heals. After a Wild zone it is a black market with rare relics.
   - Ties into the Calm / Wild choice.
7. **Zone preparation.** In the Factory you see which zones you can pick next, so the shop sells counters to their effects:
   - a heat shield for Hot Crater;
   - hand warmers against Frostbite;
   - a metronome for Music Plant's Groove.

   Shopping and picking your route belong together.
8. **Gacha machine.** Rings go into a capsule machine: usually a heal, sometimes a relic, now and then an Eggman trap.
   - Fits Toy Kingdom.

## Claude's suggestion

- **Idea 1** as the base, so the difficulty stays where it is.
- **Idea 2, Tails' Workshop**, as the unique part.
- Maybe **idea 3 or 6** on top.
- **New (18 Dec):** the pipe can also be where you train moves: you pick who learns what, for rings. This is idea 2 in [move-upgrades.md](move-upgrades.md#ideas-other-ways-to-get-moves-brainstorm-18-dec-2026). Then every Factory visit is the moment you shape your team: relics at Tails, moves at the training spot. The quick shop after every wave stays for heals.

Whatever we pick, the balance simulation (`npm run sim`) can check afterwards that the difficulty still holds.

## Open questions

- The quick shop after every wave: keep it as it is, slim it down (heals only), or drop it?
- What can you only buy in the Factory?
- One shopkeeper, or a different one every visit?
- Should SHOP (V, or the button on top) open the shop from anywhere in the Factory, like ZONES does for the monitors?
