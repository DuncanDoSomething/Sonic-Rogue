# Relics and the starting choice

Design for the roguelite update. Status: **design, nothing built**. Duncan's notes (document "Sonic rogue relics") are worked in. Relic names can still change if there is no good sprite for them.

## Summary

- **Relics** are permanent effects for the whole run, like Slay the Spire's relics and PokéRogue's held items. Each relic once per run, you keep everything.
- **You get them** at the start (1 of 4, plus a Random button), from rivals (wave 5 of every zone), from main bosses (Eggman relics with a catch) and later from shop events.
- **Elites are removed for now.** A rival takes their place on wave 5 of every zone. The zone bosses (wave 10 / 30 / 50 / 70) are the real "elites".
- **Every relic is Speed, Fly, Power or neutral.** 3 or 5 of one type give a set bonus.
- **Relics are allowed to be broken**: a high roll should feel great. That only works if **the game gets a lot harder**: faster foes that hit harder, last longer and counter your build. That is a separate design (see "Difficulty" below) and has to come with relics.
- **On screen:** relic row top left behind an emerald counter, Heroes cards for new relics and set bonuses, a flash when a relic triggers.

## Where relics come from

| When | What | Per run |
|---|---|---|
| Start of the run | Pick 1 of 4, can't skip (see "The start of a run") | 1 |
| Rival (wave 5 of every zone) | After you beat the rival: pick 1 of 2 relics, or skip | 9 |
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
| Speed | Every wave, the team starts with SPD +1 | The whole team gets +20% chance to dodge attacks |
| Fly | 20% chance per hit to lower a random foe stat by 1 | Foes with a lowered stat take +25% damage |
| Power | Stat raises from moves are doubled | A critical hit gives an extra attack (once per turn; not on multi-hits like Knuckle Punch) |

- Only relics count, not the types of your party.
- When a set activates, a Heroes card pops up: "SPEED SET ACTIVATED".
- The type icon of every active set is shown next to the player HP box: the passive tab (SPEED +22%) and the zone label are now bold plates above the box, and there is room for the set icons to the right of the passive tab, under the zone label. At 5 relics the icon gets an effect (shine, sparkle or pulse, to be decided) so you can tell it apart from the 3-set.

## The relics

### Speed

| Tier | Relic | Effect |
|---|---|---|
| Common | Spring | Once per fight, switching doesn't give the foe a free turn |
| Common | Bounce Bracelet | Every time you dodge, +1 Boost |
| Uncommon | Air Shoes | The first attack that targets you each wave has a 50% chance to miss |
| Uncommon | Speed Shoes | Your first attack each wave goes first and gives +1 Boost |
| Rare | Time Stone | Once per fight, when you fall below 30% HP, the foe loses its next turn |

### Fly

| Tier | Relic | Effect |
|---|---|---|
| Common | Air Necklace | Your team can't be poisoned or frozen |
| Common | Jet Anklet | Priority moves (always first) do +25% damage |
| Uncommon | Mystic Melody | At the start of every wave, a random foe stat goes down by 1 |
| Uncommon | Rhythm Badge | Every 3rd turn in a fight, your move costs 1 Boost less (not ultimates) |
| Rare | Thunder Shield | Stuns last 1 turn longer, and stunned foes take +25% damage |

### Power

| Tier | Relic | Effect |
|---|---|---|
| Common | Power Gloves | Basic Attack +10 power |
| Common | Hammer Gloves | Crits do 1.75x instead of 1.5x |
| Uncommon | Flame Ring | Foes take 10% of the damage they deal back |
| Uncommon | Warrior Feather | Crits heal the attacker 10% of their max HP |
| Rare | Life Belt | Once per zone, the first teammate who would go down survives with 1 HP |

### Neutral

| Tier | Relic | Effect |
|---|---|---|
| Common | Shovel Claw | +20% rings from waves, and a 15% chance per wave to dig up a Health Ring |
| Common | Magic Gloves | Your first reroll on every reward screen is free |
| Uncommon | Treasure Scope | The reward screen shows 4 monitors instead of 3 |
| Uncommon | Chao Egg | Hatches after 5 waves into a random rare relic |
| Uncommon | Sunglasses | Zone effects don't affect your team |
| Rare | Crystal Ring | Ultimates cost 1 Boost less |
| Rare | Ancient Light | After every KO, a random stat goes up by 1 |
| Rare | Emerald Radar | Every Chaos Emerald you hold gives your team +4% damage |

### Character relics

Only offered while that character is in your party.

| Character | Relic | Effect |
|---|---|---|
| Sonic | Chili Dog | Homing Attack's second hit: 50% → 100% chance |
| Tails | Glove Spring | After Glove Punch, the next attack of the teammate who comes in does +30% damage |
| Knuckles | Fighting Gloves | Counters hit harder: 20 → 35 power, after Guard 70 → 90 |
| Amy | Long Hammer | The extra attack at ATK +6: 30% → 50%, and Piko Hammer raises ATK by 2 instead of 1 |
| Cream | Chocola's Ribbon | When Chao Care heals the team, the active character also gets +1 Boost |
| Shadow | Inhibitor Rings | In duo battles Shadow does +50% damage |

The shop item Chili Dog gets a new name (e.g. **Ultra Ring** or **Full Ring**), so Sonic keeps the Chili Dog relic.

### Eggman relics (after main bosses)

Pick 1 of 3 or skip. Very strong, always with a catch.

| Relic | Upside | Downside |
|---|---|---|
| Egg Engine | +1 Boost at the start of every wave | Heals from items, relics and rewards are 50% weaker |
| Phantom Ruby | +30% damage for your team | 25% chance every wave is a zone-boss fight instead (never twice in a row). They drop zone-boss loot |
| Death Egg Blueprint | 4 reward monitors instead of 3 | 80% chance one of them is an Eggman Monitor, 40% chance two are |
| Egg Mobile Core | Shop prices -50% | You no longer heal after bosses |
| Chaos Emerald Replica | Counts as an extra Chaos Emerald, and +3% damage per Chaos Emerald | Bosses and rivals have 1 extra shield |
| Badnik Battery | Basic Attack gives +2 Boost | Getting hit no longer gives Boost |

## The start of a run

A full screen of its own right after character select, like Neow in Slay the Spire 2. Pick 1 of 4, you can't skip:

1. A random Speed relic
2. A random Fly relic
3. A random Power relic
4. A random Eggman relic

Below the 4 options there is a **Random** button: if you don't like any of them, you get a random starter relic instead.

### Starter relics (later)

The Random button does nothing for now. Duncan wants dedicated starter relics eventually, like Neow's: a big effect on your run, either a strong start or a weak start that scales hard. Until there are enough, the 4 options above use the normal relic pools. The first set:

| Type | Relic | Effect |
|---|---|---|
| Speed | Light Shield | Waves 1-10: dodge the first attack each wave. After wave 10: +10% rings |
| Speed | Time Attack | Win a wave in 3 turns or less: double rings. Every 10 such waves the whole team starts waves with SPD +1 (up to +3) |
| Speed | Ring Energy | +1% damage per 25 rings you hold (up to +50%) |
| Speed | Training Weights | Until wave 30, start each wave at SPD -1 (doesn't lower SPD that is already raised, so Sonic and Shadow can work around it), but gain 50% more EXP. From wave 31, start each wave at SPD +1 (unless higher) |
| Fly | Bubble Shield | Waves 1-10: 40% less damage. After that: 50% chance to get a Shield every wave |
| Fly | Master Emerald Shard | -15% damage until your first Chaos Emerald, then +8% damage and +5% max HP per emerald |
| Fly | Tails' Toolbox | One extra bag slot right away, and one more after the first main boss. You can use 2 items per fight. Must not break the bag UI |
| Fly | Mystery Chao Egg | After wave 25, choose 1 of 3 rare relics |
| Power | Flame Shield | Waves 1-10: your first attack each wave does double damage. After wave 10: +25% |
| Power | Animal Capsule | Every 10 badniks you defeat: +3% ATK for the team, permanently, no cap. May need a buff once events are in |
| Power | Dark Gaia Shard | -25% max HP for the whole team, +30% damage |
| Power | Rival's Challenge | Rivals have an extra shield and can show up on random waves. Beating one always gives an uncommon or rare relic choice (1 of 3) |

## Difficulty (needed for relics)

Relics make the player a lot stronger, so the game has to push back. The target is the Slay the Spire feeling: you regularly lose to the first or second big fight of act 1. Fights should feel like a Slay the Spire hallway fight, not a Pokémon battle.

- Foes are faster, hit harder and don't go down in 1-2 turns.
- Foes get mechanics that counter builds, for example:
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
