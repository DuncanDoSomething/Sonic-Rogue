# Relics and the starting choice

Design for the roguelite update. Status: **built** (see the implementation notes at the bottom). Duncan's notes (documents "Sonic rogue relics" and the updated "Sonic rogue rogelikelements") are worked in. Relic names can still change if there is no good sprite for them.

## Summary

- **Relics** are permanent effects for the whole run, like Slay the Spire's relics and PokéRogue's held items. Each relic once per run, you keep everything.
- **You get them** at the start (1 of 4, plus a Random button), from rivals (wave 5 of every zone), from main bosses (Eggman relics with a catch) and later from shop events.
- **Elites are removed for now.** A rival takes their place on wave 5 of every zone. The zone bosses (wave 10 / 30 / 50 / 70) are the real "elites".
- **Every relic is Speed, Fly, Power or neutral.** 3 or 5 of one type give a set bonus.
- **Relics are allowed to be broken**: a high roll should feel great. That only works if **the game gets a lot harder**: faster enemies that hit harder, last longer and counter your build. That is a separate design (see "Difficulty" below) and has to come with relics.
- **On screen:** a RELICS button top left behind the emerald counter (since 17 Dec 2026; first a row of icons). It opens a window with every relic and your set progress, and opens up for a moment when a relic does something. Heroes cards for new relics and set bonuses, a flash when a relic triggers.

## Where relics come from

| When | What | Per run |
|---|---|---|
| Start of the run | Pick 1 of 4, can't skip (see "The start of a run") | 1 |
| Rival (wave 5 of every zone) | After you beat the rival: pick 1 of 3 relics, or skip | 9 |
| Main boss (wave 20 / 40 / 60 / 80) | Pick 1 of 3 Eggman relics, or skip | 0-4 |
| Shop event (comes with events) | One or more relics for sale, very expensive, price by tier | — |

- The normal shop on the reward screen does **not** sell relics.
- Later, random rival fights come back into the rotation. Open: do those drop relics too?
- Rivals are always heroes who are **not** in your team, and you never fight the same rival twice in a run. To keep it from getting repetitive, **Shadow** joins the rival pool (and later **Rouge**).
- On rival waves there is a small chance that Shadow shows up as a **boss** instead (not only on the Eggman waves). Later Rouge too.
- Relic odds after a rival: common 60%, uncommon 30%, rare 10%. Character relics count as uncommon and only show up while that character is in your party.

## Type set bonuses

| Set | 3 relics | 5 relics |
|---|---|---|
| Speed | The whole team gets +15% chance to dodge attacks | If you are faster than the enemy: 10% chance of an extra turn (max 3 times per zone) |
| Fly | When a character gets healed: +10% damage for 2 turns (doesn't stack) | Every turn a random stat of yours drops by 1. Every drop: +2% damage for the rest of the run |
| Power | Every attack on your team has a 15% chance to do 30% less damage | Heal 5% of the damage you deal |

- Only relics count, not the types of your party.
- When a set activates, a Heroes card pops up: "SPEED SET ACTIVATED".
- The type icon of every active set is shown next to the player HP box: the passive tab (SPEED +22%) and the zone label are now bold plates above the box, and there is room for the set icons to the right of the passive tab, under the zone label. At 5 relics the icon gets an effect (shine, sparkle or pulse, to be decided) so you can tell it apart from the 3-set.

## The relics

Reworked 2026-12-13 from Duncan's updated document ("Sonic rogue rogelikelements"): mostly the type relics, plus a few neutral, character and Eggman relics. Zone-effect changes and character move upgrades come later.

### Speed

| Tier | Relic | Effect |
|---|---|---|
| Common | Spring | In rival and boss fights, the first attack that targets you has a 30% chance to miss |
| Common | Bounce Bracelet | Every time you dodge, +1 Boost |
| Uncommon | Air Shoes | +5% crit chance for every SPD raise |
| Uncommon | Speed Shoes | Your first attack each wave goes first and gives +1 Boost |
| Rare | Time Stone | Once per fight, when you fall below 30% HP, you get an extra turn |

### Fly

| Tier | Relic | Effect |
|---|---|---|
| Common | Rhythm Badge | Your attacks have a 30% chance to lower a random enemy stat by 1 |
| Common | Jet Anklet | Healing on your team is 20% stronger |
| Uncommon | Mystic Melody | Once per fight, switching doesn't give the enemy a free turn. Works in 5 fights, then it is used up |
| Uncommon | Air Necklace | Your chances ×1.5: crits, stat drops, stuns, extra attacks. Not dodge |
| Rare | Thunder Shield | Your lowered stats jump to the enemy on the next turn |

### Power

| Tier | Relic | Effect |
|---|---|---|
| Common | Power Gloves | The first time you take damage each wave, 25% of it is healed back |
| Common | Hammer Gloves | Crits and multi-hits do +10% damage, but each costs 2% HP |
| Uncommon | Flame Ring | +20% damage, but you lose 5% HP every time your attack does not KO |
| Uncommon | Warrior Feather | Crits heal the attacker 10% of their max HP |
| Rare | Life Belt | Every HP change on your team (up or down): +1% damage, max +50%. Resets every zone |

### Neutral

| Tier | Relic | Effect |
|---|---|---|
| Common | Shovel Claw | +20% rings from your zone rank, and a 15% chance per wave to dig up a Health Ring (only with room in your bag) |
| Common | Magic Gloves | Your first reroll on every reward screen is free |
| Common | Star Post | After every rival fight your team heals 15% |
| Common | Dash Panel | Rival and boss fights start with +1 Boost |
| Common | Fake Emerald | A big pile of rings right away (4 Ring Monitors), then nothing |
| Common | Discount Card | Shop prices -20% |
| Common | Winter Scarf | Frostbite takes 2 turns longer, Heat burns half as much |
| Common | Antidote | Poison and Freeze on your team last 1 turn less |
| Uncommon | Riders Goggles | Your first attack each wave can't miss and does +15% DMG |
| Uncommon | Big's Fishing Rod | After every boss a free shop item, if your bag has room |
| Uncommon | EXP Scope | +1% EXP for every 10 rings you hold (max +50%). Replaces Treasure Scope; still needs balancing |
| Uncommon | Chao Egg | Hatches after 10 waves into a random rare relic |
| Uncommon | Shield | Use 3+ Boost on a move: the next hit you take this fight does 30% less damage (doesn't stack) |
| Rare | Sunglasses | Heat, Frostbite, Winds and Mirror Ice don't affect your team (was uncommon). Groove and Gachapop stay, they can help you (17 Dec 2026). Against the Egg Saucer the wind still blows its hand open, and your fighter stays (26 Dec 2026) |
| Rare | Crystal Ring | Ultimates cost 1 Boost less |
| Rare | Ancient Light | At the start of a rival or boss fight, pick a stance: Attack (ATK +3) or Defend (DEF +3) |
| Rare | Healing Ring | Every heal on your team hits the enemy for 2% of your rings (was 20%: far too strong). Replaces Emerald Radar |

### Character relics

Only offered while that character is in your party.

| Character | Relic | Effect |
|---|---|---|
| Sonic | Chili Dog | When Sonic dodges, he counterattacks (80 power) |
| Tails | Glove Spring | After Glove Punch, the next attack of the teammate who comes in does +30% damage |
| Knuckles | Fighting Gloves | After Guard, his counter does 2x and his next attack ignores the enemy's DEF boosts and half its DEF |
| Amy | Long Hammer | The extra attack at ATK +6: 30% → 50% (Piko Hammer ATK +2 moves to the move upgrades later) |
| Cream | Chocola's Ribbon | When Chao Care heals the team, the active character also gets +1 Boost |
| Shadow | Inhibitor Rings | Shadow keeps his raised stats when he switches; +2% DMG per Boost gained, spent or free (max +50%, per zone) |

The shop item Chili Dog gets a new name (e.g. **Ultra Ring** or **Full Ring**), so Sonic keeps the Chili Dog relic.

### Eggman relics (after main bosses)

Pick 1 of 3. Very strong, always with a catch.

| Relic | Upside | Downside |
|---|---|---|
| Egg Engine | Every 2 waves, 50% chance that your whole team starts with full Boost (only your fighter until 27 Dec 2026) | All healing is 15% weaker (was 25%) |
| Phantom Ruby | +5% damage and −3% damage taken per raised stat step (was +35% damage) | Start of a wave: 25% chance to reset all changes of 1 random stat (was: 20% of waves become a zone boss) |
| Death Egg Blueprint | 4 reward monitors instead of 3 | 80% chance at least one is an Eggman Monitor, 30% chance two are |
| Egg Mobile Core | Shop prices -50% | After bosses, your team only heals to 75% HP (no healing at all until 27 Dec 2026) |
| Chaos Emerald Replica | Counts as an extra Chaos Emerald, and +10% damage per Chaos Emerald (was +3%, and +8% until 27 Dec 2026) | Bosses and rivals have 1 extra shield and 1 extra trait |
| Mimic Chip (new, name open) | Your team copies the traits and stat raises of rivals and bosses (only the traits until 27 Dec 2026) | Your team has 15% less max HP (was 50% until 27 Dec 2026) |
| Egg Anchor (new, name open) | +10% damage for every SPD stage you are slower than the enemy | Priority moves lower your SPD by 1 |
| Badnik Battery | Basic Attack gives +1 extra Boost, and moves cost 1 Boost less (not ultimates) | Getting hit gives no Boost |

### Statuses stick (2026-12-13)

Statuses (stun, freeze, poison) are now bound to the character: they stay when you switch out, show on the bench (party screen tags) and carry over to the next wave. Stat stages (buffs and debuffs) still reset when you switch out (Amy keeps her ATK), but they no longer reset at the start of a wave. Both go away with a **Cure Ring** (shop item, always in stock) or when you beat the zone boss. Freeze is no longer a lost turn: 3 turns of SPD -3 and 25% less damage. Shocked and Pierced are gone. That makes Thunder Shield, Copter Dive and the Fly 5-set much stronger, and enemy debuffs scarier.

## The start of a run

A full screen of its own right after character select, like Neow in Slay the Spire 2. Pick 1 of 4, you can't skip:

1. A random Speed relic
2. A random Fly relic
3. A random Power relic
4. A random Eggman relic

Below the 4 options there is a **Random** button: if you don't like any of them, you get a random starter relic instead.

### Starter relics (built 2026-12-11)

The text under a starter relic on the start screen must sum up what it does as short as possible (one line where it can); the current placeholder options show too much text.

Built: the start choice (since 19 Dec 2026 with Tails in the Sonic Factory, see [hub.md](hub.md)) shows a random Speed, Fly and Power starter relic plus a random Eggman relic; RANDOM gives a random starter relic (any of the 12). Starter relics count for sets but only come at the start, never after rivals. Duncan wanted dedicated starter relics eventually, like Neow's: a big effect on your run, either a strong start or a weak start that scales hard. Until there are enough, the 4 options above use the normal relic pools. The first set:

| Type | Relic | Effect |
|---|---|---|
| Speed | Light Shield | Waves 1-10: dodge the first attack each wave. After wave 10: +10% rings from your zone rank |
| Speed | Time Attack | You get 1 more turn for an S or A rank (was: double rings for a win in 3 turns, 19 Dec 2026). Every 10 waves with an A or better the whole team starts waves with SPD +1 (up to +3) |
| Speed | Ring Energy | +1% damage per 25 rings you hold (up to +50%) |
| Speed | Training Weights | Until wave 30, start each wave at SPD -1 (doesn't lower SPD that is already raised, so Sonic and Shadow can work around it), but gain 50% more EXP. From wave 31, start each wave at SPD +1 (unless higher) |
| Fly | Bubble Shield | Waves 1-10: 40% less damage. After that: 50% chance every wave to halve the next hit |
| Fly | Master Emerald Shard | -20% damage and +20% damage taken until your first Chaos Emerald, then +10% damage per emerald (was +6%, before that -15% / +8%) (the +5% max HP per emerald was removed) |
| Fly | Tails' Toolbox | One extra bag slot right away, and one more after the first main boss. You can use 2 items per fight. Must not break the bag UI |
| Fly | Mystery Chao Egg | After wave 25, choose 1 of 3 rare relics |
| Power | Flame Shield | Waves 1-10: your first attack each wave does double damage. After wave 10: +25% |
| Power | Animal Capsule | Every 10 badniks you defeat: +3% DMG for the team, permanently, no cap. May need a buff once events are in |
| Power | Dark Gaia Shard | -15% max HP for the whole team, +30% damage (was -25%) |
| Power | Rival's Challenge | Rivals can show up on random waves (they also had an extra shield until 27 Dec 2026, when rivals got tougher themselves). Beating one always gives an uncommon or rare relic choice (1 of 3) |

## Difficulty (needed for relics)

Relics make the player a lot stronger, so the game has to push back. The target is the Slay the Spire feeling: you regularly lose to the first or second big fight of act 1. Fights should feel like a Slay the Spire hallway fight, not a Pokémon battle.

- Enemies are faster, hit harder and don't go down in 1-2 turns.
- Enemies get mechanics that counter builds, for example:
  - dodge doesn't work on them;
  - every hit on them gives them DEF +1;
  - immune to crits.
- Zone bosses (wave 10 / 30 / 50 / 70) play the role of elites.

This needs its own design doc before relics are built.

## On screen

- **New relic:** the Heroes-style card ("NEW RELIC!", relic icon in the medallion, effect in the black bar).
- **Set bonus:** a Heroes card ("SPEED SET ACTIVATED") and the type icon above the player HP box (see the set bonuses).
- **Choosing:** the reward-screen layout with relic cards instead of monitors, the card border in the type's colour.
- **Top left (mockup B):** the relic row goes where the emeralds are now, with a tooltip per relic and the set counters.
  - The emeralds shrink to one emerald icon with a counter (3/7) at the start of the row. The icon takes the colour of the last emerald you got (grey before the first one).
  - The row keeps growing with every relic, so you see yourself getting stronger. At 18 px per relic there is room for about 15 before it reaches the zone/wave text.
  - If the row runs into other things in real runs, switch to mockup C: after 7 relics the rest folds into "+N".
  - Mockups: `.dashtmp/uilab/relics/relic_hud_mockups.png` (lab code in `.dashtmp/uilab/RelicLab.ts`).
- **No relic row in the pause menu.**
- **In battle:** a short flash of the relic icon when one triggers (like the Lucky Swing tab).

## Icon plan

1. **Look first:** The Spriters Resource for Sonic item sprites (SA2 upgrades, Sonic Battle, Advance-series items, Chao items, the Sonic 3 shields).
2. **Fill the gaps:** PixelLab, using the icons found as a style reference, so new ones match.
3. **Hold the set together:** every icon in the same small frame with the border in its type's colour (blue / yellow / red / grey).
4. **Build in batches:** start with ~15 relics; the rest come later.

## Code sketch

- `src/data/relics.ts`: `RelicDef { id, name, type?, tier, hero?, desc, ... }` and small hook functions that the battle calls (`onWaveStart`, `onHit`, `onKo`, `damageMult`, `costMod`, ...). The numbers stay in data, like `fighters.ts` and `rewards.ts`.
- **Currently (19 Dec 2026, Duncan):** a relic that grows with something shows what it does now after its text, for example "(Currently: +13% DMG)": EXP Scope, Ring Energy, Life Belt, Healing Ring, Master Emerald Shard, Chaos Emerald Replica, Animal Capsule, Time Attack and Inhibitor Rings (`BattleScene.relicNow`). Only for relics you have, so not on the choice screens.
- Run state: `relics: string[]` plus a few counters (Chao Egg waves, Life Belt this zone, Time Attack waves, Animal Capsule KOs) in the save.
- The balance sim (`sim/`) can play runs with random relics to catch combos that break the game.
- Removing elites touches: `isEliteWave`, the elite traits and the reward odds after an elite.
- **Eggman Alarm** now makes the next wave a zone-boss fight: you really go to the zone-boss area and get zone-boss rewards. That makes it much stronger, so it moves up in rarity (super rare or ultra rare).

## The starting screen

- The look: Duncan likes the Sonic Advance ending image with the whole cast seen from behind (Knuckles, Tails, Amy, Cream, Flickies) as the background for the choice. Pixel art, fits the game.
- Ideally Tails (or Omochao) has a short conversation first, like Neow in Slay the Spire 2, then the relic choice. With the cast image nobody talks, which is fine too. Possible middle way: the cast image as background, with a few dialogue lines from Tails (existing talk portraits) before the cards come up.

## Open questions

1. Starting screen: cast image only, or a short Tails conversation first?
2. Eggman Alarm: super rare or ultra rare?

## Implementation status (2026-12-13)

The reworked relics and sets above are in the game and in the sim. Choices made while building:
- **Air relics:** the table version (Air Shoes = crit per SPD raise, Air Necklace = chances ×1.5). There is no status-immunity relic any more.
- **Mystic Melody:** one free switch per fight, in 5 fights, then used up. It stays in your row (and counts for the Fly set).
- **Fly 5-set:** the +2% per drop lasts the whole run.
- **Hammer Gloves:** that hit only (+10%, 2% HP), per crit or per hit of a multi-hit.
- **Time Stone / Speed 5-set:** "an extra turn" = all enemies skip their next action.
- **Thunder Shield:** stat drops only (not stun, freeze or poison), at the start of every turn.
- **Healing Ring, Flame Ring, Hammer Gloves:** never KO (like Spikes).
- **Ancient Light:** the stance goes to the fighter(s) on the field at the start of the fight.
- **Mimic Chip:** copies counter traits (Lock-On, Hardening, Steady, Quick, Crit Armor, Null Field, Enrage); Boost Jammer and Anti-Heal do nothing on your side. Eggman's machines and the zone bosses have no counter traits any more, so it only finds those at rivals (from wave 15). Since 27 Dec 2026 it **also copies every stat raise of a rival or boss** for whoever is on the field (Duncan's yes). A raise goes round once at most: what Mirror Ice already copied it leaves alone, so the two can't keep copying each other. All the cases are in [mechanics.md](mechanics.md).
- **Egg Anchor:** compares SPD stages (yours vs the enemy's), not raw SPD.
- **EXP Scope:** +1% per 10 rings, max +50% (placeholder numbers).
- Saves with Treasure Scope / Emerald Radar load as EXP Scope / Healing Ring.
- **In a 2 vs 2 (22 Dec 2026):**
  - Relics that do something when the fight starts (Egg Engine, Dash Panel, Ancient Light) wait until you chose who fights, and then work for **everyone on the field** (`relicFieldStart`). Before, they went to whoever stood there before the choice.
  - Speed Shoes: the first attack **you** pick goes first, also when a partner or a guard comes before it.
  - Mystic Melody: the free switch works here too. The one who comes in still picks a move, and the enemies don't get a turn.

## Implementation status (2026-12-11, first version)

All relic effects are in the game (BattleScene: `hasRelic`, `relicDamage`, `applyRelicStats`, `relicWaveStart`, `relicWaveEnd`, `relicRewards`). Choices made while building:
- Egg Engine's catch makes all healing 15% weaker (moves too), matching the card text. The numbers on the cards of the Eggman relics come from `EGGMAN` in `src/data/relics.ts`, and a test checks that the texts say the same.
- Eggman relics can't be skipped: after a main boss you must take one.
- Flame Ring never KOs (like Spikes); Time Stone skips the turn of the enemy that hit you.
- (Old version, replaced in Dec 2026; still true for the Eggman Alarm.) Phantom Ruby waves use the zone's own boss with zone-boss shields, level and loot odds, but they don't count as boss waves (no emerald, no recovery).
- Treasure Scope and Death Egg Blueprint together still give 4 monitors.
- Still open: relics in the sim; the relic row overflows past ~20 relics.

### Starter relics in the sim (HARD, 4000 runs each, `give=<id>`)

| Starter relic | Win | Mean wave |
|---|---|---|
| Master Emerald Shard | 38.7% | 61.4 |
| Training Weights | 20.7% | 62.4 |
| Rival's Challenge | 18.2% | 42.9 |
| Flame Shield | 14.7% | 54.8 |
| Ring Energy | 14% | 52.4 |
| Time Attack | 12.3% | 50.2 |
| Animal Capsule | 10.5% | 48.4 |
| Bubble Shield | 10.2% | 48.4 |
| Mystery Chao Egg | 8.9% | 46.8 |
| Light Shield | 7.4% | 46.2 |
| Tails' Toolbox | 6.8% | 44.7 |
| (no start relic) | 5.3% | 43.7 |
| Dark Gaia Shard | 3% | 40.9 |

The normal start choice (the sim picks one of the 4) wins 13.3%. Master Emerald Shard is far too strong (+8% damage and +5% HP per emerald stacks to +56% / +35%); Dark Gaia Shard is worse than nothing (-25% HP hurts more than +30% damage helps). Rival's Challenge is high-risk: fewer waves on average but more wins.

Choices made while building: Mystery Chao Egg disappears when it hatches (like the Chao Egg); Animal Capsule counts badniks only (not bosses or rivals; a duo counts 2); Time Attack counts fight turns (switching doesn't count); Rival's Challenge adds a 10% rival chance on every normal wave after zone 1.

Round 2: Master Emerald Shard without the HP bonus: 21% win (was 38.7%), now about level with Training Weights. Dark Gaia Shard at -15% HP: 7.2% (was 3%), a bit better than no start relic.

The sim now picks its start relic at random (it couldn't compare starters and always took the Speed one). With a random pick out of the 4, HARD wins 11.3% (mean wave 49.3; deaths zone 2-4 44%, zone 5-8 41%). Eggman relics as a *start* pick are weak (Egg Engine 3.7%, Death Egg Blueprint 4.1%, Replica 6.1%): their bonuses grow with emeralds and waves.

## Emerald relics (17 Dec 2026)

Damage bonuses add up since 16 Dec, so the emerald relics got more. Sim, 1600 runs per row, every run starts with that relic (a normal start wins 14.5%):

| Relic | Per emerald | Wins | Average wave |
|---|---|---|---|
| Master Emerald Shard | +6% (old) | 16.1% | 53.3 |
| Master Emerald Shard | +8% | 19.6% | 55.2 |
| Master Emerald Shard | **+10%** | 20.6% | 55.7 |
| Chaos Emerald Replica | +3% (old) | 3.1% | 36.9 |
| Chaos Emerald Replica | +6% | 4.6% | 39.7 |
| Chaos Emerald Replica | **+8%** | 6.9% | 41.6 |
| Chaos Emerald Replica | +10% | 7.3% | 42.3 |

For comparison, also from wave 1: Phantom Ruby 11.6%, Egg Anchor 9.6%. The extra shield and trait of the Replica cost more than its damage gives, also at +10%.
