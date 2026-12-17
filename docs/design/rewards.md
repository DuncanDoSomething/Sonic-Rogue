# Rewards, money and bosses

Rewards make your team stronger for the whole run; healing mostly comes from the shop and costs rings. Reworked in Dec 2026 (the old pool was mostly "half damage next wave"). Everything here is **built**, unless it says otherwise.

## Reward tiers

After every wave you pick 1 of 3 free rewards. Each card rolls a tier first, then a reward from that tier (by weight). If nothing in that tier fits, it falls back to a lower tier.

| Tier | Chance | After a boss, and in Wild zones | Boss of a Wild zone |
|---|---|---|---|
| Common | 75% | 60% | 50% |
| Uncommon | 19.04% | 26% | 28% |
| Rare | 4.69% | 10% | 15% |
| Super rare | 1.17% | 3.4% | 5.5% |
| Ultra rare | 0.10% | 0.6% | 1.5% |

The normal odds are exactly PokéRogue's.

## Rewards

| Tier | Reward | Effect |
|---|---|---|
| Common | Power / Speed / Guard Core | Whole team +20% ATK / SPD / DEF for 5 waves (PokéRogue's X items). The same Core again only resets its counter to 5; different stats work together. |
| Common | Ring Monitor | Rings (1x base value) |
| Common | Boost Ring | +3 Boost for a teammate you pick |
| Common | Ring Bundle | Heal 25 HP or 25% (pick a teammate) |
| Common | Radio Signal | 2x duo battles for 10 waves |
| Uncommon | Attack upgrade | One random new Attack for someone in your team, see [move-upgrades.md](move-upgrades.md) |
| Uncommon | Chaos Drive | Red ATK +2, purple SPD +2, green DEF +2, yellow HP +4 for a teammate you pick. Flat points on top of the level stats. Max 5 per stat per character. |
| Uncommon | Move Polish | +8 power (+3 per hit for multi-hits) for one move. Max 3 per move. |
| Uncommon | 1-Up | Heal 60 HP or 50% (pick a teammate) |
| Uncommon | Level Capsule | +1 level for a teammate you pick (was rare until 17 Dec 2026) |
| Uncommon | Double or Nothing | Bet 25%, 50% or all your rings on a coin |
| Rare | Move upgrade | One random new move |
| Rare | Rouge's Trade | Swap a relic for a random one of the same rarity (never an Eggman relic) |
| Rare | Memory Chip | Get back a move you replaced (only offered when you replaced one) |
| Rare | EXP Charm | +20% EXP, once per run |
| Rare | Critical Lens | Team +10% crit chance, max 2 |
| Rare | Weather Machine | Only in zones with an effect. Frostbite: everyone warm again. Winds: the clock back to 0. Heat and Mirror Ice: off for 5 turns. |
| Rare | Emerald Shard | Whole team +1 level (was super rare until 17 Dec 2026) |
| Super rare | Ultimate upgrade | One random new ultimate, only for characters of level 30 or higher |
| Super rare | Super EXP Charm | +50% EXP, once per run (adds up with the EXP Charm) |
| Super rare | Impact Ring | All attacks +5% chance to flinch, max 3. Not on moves that already flinch. |
| Ultra rare | Chaos Fusion | One of your new moves gets 1.5x power. Once per move, not on normal moves. |
| Ultra rare | Chaos Echo | Every attack hits again for 25%, damage only. Not for ultimates and multi-hits. |

- **Upgrade cards** are one fixed, random move for a random teammate, not a choice. Clicking one shows the old and the new move; BACK keeps the card.
- **After a zone boss** (waves 10, 30, 50, 70) the cards are new moves instead of rewards: one for each teammate. Waves 10, 30 and 70: one card is always a normal move, the others are 75% an Attack, 20% a move, 5% an ultimate (level 30+). Wave 50: every card is a new **ultimate**, and a reroll shows the other ones. SKIP keeps your moves and gives a Ring Monitor's rings instead. The shop and the reroll work as usual.
- **Four cards** (Death Egg Blueprint) show the name and one short line.
- **Only via the Death Egg Blueprint:** Eggman Monitor (4x rings, team -25% HP).
- **PokéRogue's vitamin cap** is the Pokémon's IV for that stat (0-31) at +10% each; ours is a flat 5. We tried +3% and +2 points per Drive: in the sim both reach wave 50 equally often (20% and 19%), so the clearer flat points won.
- **Left the pool:** Speed Shoes, Super Boost, Magnet Shield, Invincibility, Invincibility+, Amy's Hammer, Shield+, Move Chip, Eggman Alarm.
- **Idea for later:** learn a move of a character who is not in your team (was "Fifth Slot").

## The screen (17 Dec 2026)

Full screen: the text box and the team panel at the bottom are gone while you pick.

- **Left:** the shop. Every item shows what it does below its name (`short` in `src/data/items.ts`, max 18 characters). With few items Tails stands at the counter.
- **Right:** the reward cards, with **REROLL** (and its price) and **SKIP** below them. SKIP takes nothing; after a zone boss it keeps your moves and pays rings. X points at SKIP, it never skips by itself.
- **Top right:** TEAM (I) opens the team screen, TOSS (C) the bag.
- **Messages:** what you can't do is a red label above the button (`refuse`), what happened is a green note (`rewardNote`).

## Money

One base value per wave, like PokéRogue (`(10 * wave + 175) ^ (1 + 0.005 * waveSet)`), on our own scale:

```
B(wave) = (2 * wave + 35) ^ (1 + 0.005 * zone)      zone = ceil(wave / 10) - 1
```

Everything is a multiple of B, rounded down to 5, so income and prices can't drift apart.

| | x B | wave 1 | wave 20 | wave 50 | wave 90 |
|---|---|---|---|---|---|
| Rings for winning a wave | 0.35 (elite x1.5, boss x2) | 10 | 25 | 50 | 90 |
| Ring Monitor | 1 | 35 | 75 | 145 | 265 |
| Eggman Monitor | 4 | 145 | 305 | 595 | 1065 |
| Health Ring (20 HP or 10%) | 0.35 | 10 | 25 | 50 | 90 |
| Super Ring (50 HP or 25%) | 0.8 | — | 60 | 115 | 210 |
| Hyper Ring (100 HP or 50%) | 1.6 | — | — | 235 | 425 |
| Chili Dog (100%) | 3 | — | — | — | 795 |
| Revive (50%), in the shop after wave 30 | 4 | — | — | 595 | 1065 |
| Cure Ring | 1 | 35 | 75 | 145 | 265 |
| Reroll | 0.5, doubles every reroll | 15 | 35 | 70 | 130 |

Heal prices sit between our old prices and PokéRogue's (Dec 2026). Balancing an item is one number. Heals bought in the shop or taken as a reward can go to any teammate, and in battle you can use one item per fight without losing your turn.

## Boss schedule (next update)

- Waves 10 / 30 / 50 / 70: zone bosses (as now). Afterwards KO'd teammates get back up with 50% HP, and anyone below 50% is patched up to 50%. **Built.**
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
