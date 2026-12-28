# Rewards, money and bosses

Rewards make your team stronger for the whole run; healing mostly comes from the shop and costs rings. Reworked in Dec 2026 (the old pool was mostly "half damage next wave"). Everything here is **built**, unless it says otherwise.

## Reward tiers

After every wave you pick 1 of 3 free rewards. Each card rolls a tier first, then a reward from that tier (by weight). If nothing in that tier fits, it falls back to a lower tier.

| Tier | Chance | After a boss, and in Wild zones | Boss of a Wild zone |
|---|---|---|---|
| Common | 70% | 55% | 45% |
| Uncommon | 21.5% | 28% | 30% |
| Rare | 6.5% | 12% | 17% |
| Super rare | 1.7% | 4.2% | 6.2% |
| Ultra rare | 0.3% | 0.8% | 1.8% |

Until 19 Dec 2026 the normal odds were exactly PokéRogue's (75 / 19.04 / 4.69 / 1.17 / 0.1). Players found rare too rare. The first raise (65 / 24 / 8 / 2.5 / 0.5) made the game a lot easier in the sim, so the odds now sit in between: a normal wave has a 23% chance of at least one rare card (PokéRogue 17%, the first raise 30%).

## Rewards

| Tier | Reward | Effect |
|---|---|---|
| Common | Power / Speed / Guard Core | Whole team +20% ATK / SPD / DEF for 5 waves (PokéRogue's X items). The same Core again only resets its counter to 5; different stats work together. |
| Common | Ring Monitor | Rings (45 in zone 1, +7 per zone) |
| Common | Boost Ring | +3 Boost for a teammate you pick |
| Common | Ring Bundle | Heal 25% HP, at least 25 HP (pick a teammate) |
| Common | Radio Signal | 2x duo battles for 10 waves |
| Uncommon | Chaos Drive | Red ATK +2, purple SPD +2, green DEF +2, yellow HP +4 for a teammate you pick. Flat points on top of the level stats. Max 5 per stat per character. |
| Uncommon | Move Polish | +8 power (+3 per hit for multi-hits) for one move. Max 3 per move. |
| Uncommon | 1-Up | Heal 50% HP, at least 60 HP (pick a teammate) |
| Uncommon | Level Capsule | +1 level for a teammate you pick (was rare until 17 Dec 2026) |
| Uncommon | Double or Nothing | Bet 25%, 50% or all your rings on a coin |
| Rare | Training Ticket | One free Attack at the training in the Sonic Factory ([shop.md](shop.md)) |
| Rare | Move Ticket | One free Move 1 or Move 2 at the training (purple, since 21 Dec 2026) |
| Rare | Rouge's Trade | Swap a relic for a random one of the same rarity (never an Eggman relic) |
| Rare | EXP Share Up | Your bench gets +25% EXP for the whole run, up to 2 times (since 21 Dec 2026, in place of the two EXP Charms) |
| Rare | Critical Lens | Team +10% crit chance, max 2 |
| Rare | Weather Machine | Only in zones with an effect. Frostbite: everyone warm again. Winds: the clock back to 0. Heat and Mirror Ice: off for 5 turns. |
| Rare | Emerald Shard | Whole team +1 level (was super rare until 17 Dec 2026) |
| Super rare | Golden Ticket | One free ultimate at the training (until 21 Dec 2026 also Move 1 or Move 2) |
| Super rare | Relic Capsule | Pick 1 of 2 relics (if none are left: rings) |
| Super rare | Impact Ring | All attacks +5% chance to flinch, max 3. Not on moves that already flinch. |
| Ultra rare | Chaos Fusion | One of your new moves gets 1.5x power. Once per move, not on normal moves. |
| Ultra rare | Chaos Echo | Every attack hits again for 25%, damage only. Not for ultimates and multi-hits. |

- **No move cards any more (19 Dec 2026):** you buy moves at the training in the Sonic Factory ([shop.md](shop.md)). Move Polish and Chaos Fusion stay: they make a move you have stronger.
- **After a zone boss** (waves 10, 30, 50, 70): normal boss rewards, plus a **Training Ticket** (a **Golden Ticket** after wave 50, so every run can get an ultimate). A green note in the reward screen says so; the tickets are in the BUFFS list.
- **Four cards** (Death Egg Blueprint) show the name and one short line.
- **Only via the Death Egg Blueprint:** Eggman Monitor (4x rings, team -25% HP).
- **PokéRogue's vitamin cap** is the Pokémon's IV for that stat (0-31) at +10% each; ours is a flat 5. We tried +3% and +2 points per Drive: in the sim both reach wave 50 equally often (20% and 19%), so the clearer flat points won.
- **Left the pool:** Speed Shoes, Super Boost, Magnet Shield, Invincibility, Invincibility+, Amy's Hammer, Shield+, Move Chip, Eggman Alarm.
- **Idea for later:** learn a move of a character who is not in your team (was "Fifth Slot").

## The screen (17 Dec 2026)

Full screen: the text box and the team panel at the bottom are gone while you pick.

- **Left:** the shop. Every item shows what it does below its name (`short` in `src/data/items.ts`, max 18 characters). With few items Tails stands at the counter.
- **Right:** the reward cards, with **REROLL** (and its price) and **SKIP** below them. SKIP takes nothing. X points at SKIP, it never skips by itself.
- **Top right:** TEAM (I) opens the team screen, TOSS (C) the bag. They sit left of the bag and the ring counter, with all four bottom edges on one line, and there is space between them and the RELICS / BUFFS / BATTLE LOG buttons above (Duncan's pick, 19 Dec 2026). On the reward screen the bag and the ring counter drop 2 px for this; the bag is as tall as the ring counter.
- **Messages:** what you can't do is a red label above the button (`refuse`), what happened is a green note (`rewardNote`).

## Money

**Since 19 Dec 2026 (Duncan):** prices are fixed, like gold in Slay the Spire, and there are no rings after a wave. You earn rings with your rank per wave, paid out per zone when you walk into the Sonic Factory. Everything about it: [rings.md](rings.md) and [mechanics.md §14](mechanics.md#14-rewards-rings-shop-and-items).

| | Rings |
|---|---|
| Zone payout | points (SS 5, S 3, A 2, B 1, C 0) x (10 + 3 per zone), plus Ring Bank 10% (max 100) |
| Ring Monitor | 45 in zone 1, +7 per zone |
| Eggman Monitor | 4x a Ring Monitor |
| Ring bag (Piggy Bank, Treasure Dig, ring ball) | half a Ring Monitor |
| Health Ring (10% HP, at least 20) | 45 |
| Super Ring (25% HP, at least 50) | 100 |
| Hyper Ring (50% HP, at least 100) | 200 |
| Chili Dog (100%) | 380 |
| Revive (50%), in the shop after wave 30 | 500 |
| Cure Ring | 125 |
| Reroll | 45, doubles every reroll |

Before, every amount was a multiple of a base value per wave, like PokéRogue (`B = (2 * wave + 35) ^ (1 + 0.005 * zone)`): a won wave paid 0.35 B and prices grew with B.

## Boss schedule (next update)

- Waves 10 / 30 / 50 / 70: zone bosses (as now). Afterwards KO'd teammates get back up with 50% HP, and anyone below 50% is patched up to 50%. **Built.** (Since 19 Dec 2026 a zone boss heals the whole team fully too, like a main boss.)
- Waves 20 / 40 / 60 / 80: main bosses. Eggman is the common one, with a chance of Chaos, Shadow or other bosses. Afterwards the whole team is fully healed, KO'd teammates included, and everyone has at least 3 Boost (stat stages reset as usual). **The heal is built** and already happens after the current boss on these waves.
- Wave 90: super boss, only after collecting all seven Chaos Emeralds.

## Boss charms (next update)

Permanent effects for the whole team, like relics. After a main boss you pick 1 of 2. Each charm only once per run. An ultra rare charm should feel like a god run, not something every run gets.

| Tier | Charm |
|---|---|
| Common | +10% crit chance |
| Common | Start every zone with a Shield |
| Common | Enemies drop 10% more rings |
| Common | +1 DEF stage while your bag is empty |
| Uncommon | Active character heals 5% after every wave |
| Uncommon | Active character gains 1 Boost at the start of each wave |
| Rare | Take half damage at full HP |
| Rare | Spin Attack gives +2 Boost instead of +1 |
| Super rare | Stat changes are doubled (a raise gives 2 stages, max still +6) |
| Ultra rare | Attacks hit an extra time at 20% damage (see below) |

**Extra hit (ultra rare):** only damage, no effects (no flinch, stun or Amy's crit cost). It can crit. The attack animation plays twice back to back. Not on ultimates. Stat changes from the move do apply twice (Piko Hammer: ATK +2).

## Super boss rewards (later)

Only for one character.

| Character | Reward |
|---|---|
| Sonic | Sonic Speed damage cap goes from +50% to +100% |
| Tails | The whole team deals 2x damage to stunned enemies |
| Knuckles | Can't lose more than 33% of his max HP in one turn |
| Cream | Chao Care works even when she's on the bench |
| Amy | Crits do 2x damage instead of 1.5x |

## Balance notes for after the revamp

- Check whether ring income vs prices feels right after a few runs; tune `WAVE_RINGS` and the price multipliers in `src/data/items.ts`.
- If dying is still too rare, make enemies hit harder, but only after the reward changes have been played for a while.

## Higher odds, and what replaces the moves (built 19 Dec 2026)

**Status:** built, with Duncan's changes: the Eggman Monitor stays out of the normal pool for now, and the Super Ring Monitor is dropped (too strong). It goes together with the training in the Factory ([shop.md](shop.md#the-training-in-the-pipe-decided-by-duncan-18-dec-2026)): moves leave the reward pool.

**Why:** players told Duncan the rare tiers are *too* rare. On a normal wave you now have a 17% chance of at least one rare (or better) card; in a whole run that is about 16 cards.

**New odds (first idea):**

| Tier | Now | New | After a boss / Wild: now > new | Boss of a Wild zone: now > new |
|---|---|---|---|---|
| Common | 75% | 65% | 60% > 50% | 50% > 40% |
| Uncommon | 19.04% | 24% | 26% > 30% | 28% > 32% |
| Rare | 4.69% | 8% | 10% > 14% | 15% > 19% |
| Super rare | 1.17% | 2.5% | 3.4% > 5% | 5.5% > 7% |
| Ultra rare | 0.10% | 0.5% | 0.6% > 1% | 1.5% > 2% |

On a normal wave the chance of at least one rare card goes from 17% to 30%. For super rare or better it goes from 3.8% to 8.7% per wave. In a run you would see about 30 rare-or-better cards instead of 16.

**Built (after the sim):** in between: 70 / 21.5 / 6.5 / 1.7 / 0.3; after a boss and in Wild zones 55 / 28 / 12 / 4.2 / 0.8; the boss of a Wild zone 45 / 30 / 17 / 6.2 / 1.8. With the first idea the sim player won 54% of its runs instead of 34%; with these odds and the ticket changes it is 45% ([shop.md](shop.md#balance-sim-19-dec-2026)).

**What leaves the pool:** New Move (Attack, uncommon), New Move (rare), New Move (ultimate, super rare) and the Memory Chip. Move Polish and Chaos Fusion stay: they make a move you have stronger. Without the moves, rare loses about half its weight and super rare half as well, so those tiers need new things.

**Ideas to add (pick what you like):**

- **Uncommon:** the **Eggman Monitor** back in the pool: 4x the rings of a Ring Monitor, but the team loses 25% HP (now only with the Death Egg Blueprint). This is the big ring choice for saving up for moves.
- **Rare:**
  - **Training Ticket:** one free Attack or Move 1 at the next training (built: an Attack only).
  - **Super Ring Monitor:** 3x the rings, no catch.
- **Super rare:**
  - **Golden Ticket:** one free move of any slot, the ultimate too, at the next training (built: Move 1, Move 2 or the ultimate; since 21 Dec 2026 only the ultimate, and a purple Move Ticket, rare, pays Move 1 or Move 2).
  - **Relic Capsule:** pick 1 of 2 relics.
- **Zone bosses:** their move picks (waves 10, 30, 70) become normal boss rewards plus a Training Ticket. Wave 50 (now: every card is an ultimate) gives a Golden Ticket, so every run still gets an ultimate.

**Also on the list:** heals in the quick shop may get a little more expensive (Duncan: "let's see"). The balance simulation (`npm run sim`) checks all of this once it is built.
