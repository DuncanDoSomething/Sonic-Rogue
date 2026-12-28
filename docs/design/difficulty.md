# Difficulty

How hard the game is, and why. Status: **built and balanced** (last round: [27 Dec 2026](#the-balance-round-27-dec-2026), with every Eggman machine and the final boss in the game). The first part of this page is the original design from 11 Dec 2026, further down come the measurements in the order they were made. Duncan's notes are worked in.

## Summary

- **Now:** fights are short (3-4 turns) and each costs little HP. Runs end through slow wear over 60 waves, not because one fight was a wall.
- **Goal:** zone 1 is easy, until wave 5 it's a walk in the park. The first rival may be a bit hard. **The real difficulty starts at wave 10.** From there fights feel more like a Slay the Spire hallway fight than a Pokémon battle.
- **No intent icons.** Like PokéRogue: the "!" we already show before a big hit is enough.
- **What changes:**
  1. more variety: new badniks, new zone bosses, Rouge as a rival;
  2. badniks get move patterns;
  3. counter traits, mainly for rivals and bosses;
  4. stronger stats (the sim tries the numbers);
  5. rivals and zone bosses become the walls.
- **Order:** first the new sprites in the game (badniks, zone bosses, Rouge), then the rest.

## Where we are now

From the balance sim, 27 Dec 2026 (3,600 runs, [the whole story](#the-balance-round-27-dec-2026)):

| | Now |
|---|---|
| Average run ends at | wave 54 (median 50) |
| Runs that end in zone 1 / 2-4 / 5-8 / the final zone | 4% / 38% / 34% / 10% |
| Runs that win (wave 90) | 14% |
| Turns against a rival / a zone boss / a machine / the final boss | 5 / 8 / 8-13 / 14 |

Before the design on this page (early December 2026) fights took ~3.4 turns and cost ~7.7% HP, and this is what made it easy back then:

- **Almost every badnik has one move** and always just attacks.
- **Enemies pick moves at random.** Rivals don't save Boost for their ultimate; only boss Shadow uses his, once, below half HP.
- **Enemies are slower than you** in most matchups, so you nearly always hit first.
- **Every zone boss is Shell Tank.**
- **The elites** only have a label and don't play differently (they are removed, see `relics.md`).

## Goal

| Fight | Turns | HP lost (no relics, decent play) | Feel |
|---|---|---|---|
| Waves 1-4 | 2-4 | little | Walk in the park, learn the game |
| First rival (wave 5) | 5-8 | a fair bit | A bit hard, rarely ends a run |
| Normal wave from zone 2 | 4-6 | 15-25% of the active fighter | You think about every turn; a bad turn costs |
| Rival from zone 2 (the "elite") | 6-10 | 40-70%, sometimes someone goes down | A real wall |
| Zone boss (wave 10 / 30 / 50 / 70) | 8-12 | a lot | Unique, has to be learned; the first one is where it starts |
| Main boss (wave 20 / 40 / 60 / 80) | 10-15 | a lot | The act boss |

Where runs end, as a first target (without relics; relics come on top):

| Zone 1 | Zone 2-4 | Zone 5-8 | Final boss | Win |
|---|---|---|---|---|
| ~0-5% | ~40% | ~35% | ~10% | ~10% |

## 1. Variety (first)

Before tuning, there has to be more to fight. Sprites Duncan sent (saved in `.dashtmp/refs/sheets/`):

- **Badniks** from Sonic Advance 1, 2 and 3: many of them are still unused. A few new ones per zone.
- **Zone bosses:** Chaos 0 and Chaos Gamma (Sonic Battle), Gemerl (Sonic Advance 3). Each with its own pattern, instead of Shell Tank everywhere.
- **Rouge** (Sonic Battle) as a rival. Not playable yet.
- **Later:** more Eggman robots, so the main bosses (wave 20 / 40 / 60 / 80) vary too.

**Built (not committed yet):**
- 39 new badniks (Sonic Advance 1-3), placed in their own zone where possible; otherwise the closest match (Ocean Base -> Ice Paradise, Casino Paradise -> Toy Kingdom, Cyber Track / Techno Base -> Music Plant, Chaos Angel / Egg Utopia / space -> Sky Canyon, Neo Green Hill / Angel Island -> Leaf Forest). Near-duplicates of badniks we already had are left out.
- Zone bosses Chaos 0, Chaos Gamma and Gemerl, each with three moves and their own animations. Random order per run, never the same one twice in a row. Shell Tank is now a normal badnik in Hot Crater.
- Rouge as a rival (Treasure Hunter: every hit steals 1 Boost). She can't be recruited or unlocked yet.
- Sprite tools: `tools/build_badniks.py` (badniks), `tools/build_badnik_fx.py` (their projectiles and extra poses), `tools/build_sb_char.py` with `tools/specs/*.json` (bosses and Rouge).
- **Badnik attacks (2026-12-16):** every badnik has its own short attack (about 1.3 seconds) in `src/scenes/badnikMoves.ts`, also when badniks share a move (Cannon Shot is a grenade for Dome Turret and a rocket tree for Pine Tank). Official Sonic Advance art only. Mogu digs, Shell Tank launches its own dome, Leon turns invisible, Star Bot throws its points, Hanabii fires real fireworks. The enemy HP card fades for a moment when something flies behind it. Record them with `tools/record_badniks.mjs`, make overview videos with `tools/badnik_videos.py`. Zone bosses and Eggman's machines still have the older, simpler attacks.

## 2. Move patterns

Every badnik gets 2-3 moves in a fixed or semi-fixed rhythm. Big hits keep the "!" warning. Examples:

- **Buzz Cannon:** Sting Shot → Body Check → Body Check → repeat.
- **Copter Octo:** Drill Ram → Charge Up (!) → big Drill Ram.
- **Top Hat Pengu:** Belly Slide (always first) → Belly Slide → Ice Wall (DEF +2).

Rivals and bosses get a real AI:

- they save Boost and use their ultimate at the right moment;
- they heal when they are low;
- they switch targets in duo battles.

**Built (not committed yet).** Every badnik (except the ones whose trait already sets the rhythm: Kiki, Hanabii, Piggy Bank, Slot, Top Hat Pengu, Mirror) and every zone boss has a rhythm. Two new status moves make them readable: **Harden** (DEF +2) and **Rev Up** (ATK and SPD +1). Charge Up shows the "!" as before. Harden is skipped once its DEF is maxed.

Zone bosses break their rhythm to finish you off when one of their attacks can KO you (after a Charge Up that counts double). Rivals (and boss Shadow) now pick with a small AI instead of at random: go for the KO when a move can finish you, use their stat moves early in the fight, heal when low (Cream), and otherwise prefer their strongest move. Rival ultimates are not in yet (their animations still need an enemy-side version).

<details><summary>All rhythms</summary>

**Route 99**

| Badnik | Rhythm (loops) |
|---|---|
| Buzz Beetle | Body Check → Body Check → Harden |
| Kitty Copter | Spike Thrust → Rev Up → Spike Thrust |
| Raven Jet | Laser Shot → Laser Shot → Dive Bomb |

**Leaf Forest**

| Badnik | Rhythm (loops) |
|---|---|
| Kiki | Bomb Toss every turn (its trait does the rest) |
| Leon | Tongue Lash → Body Check → Body Check |
| Tentou | Fire Shot → Rev Up → Fire Shot |
| Gamigami | Claw Pinch → Harden → Claw Pinch |
| Rhinotank | Drill Ram → Charge Up (!) → Drill Ram |

**Sunset Hill**

| Badnik | Rhythm (loops) |
|---|---|
| Ribbit Bot | Body Check → Tongue Lash → Body Check |
| Buzz Cannon | Sting Shot → Body Check → Body Check |
| Mogu | Body Check → Harden → Body Check |

**Hot Crater**

| Badnik | Rhythm (loops) |
|---|---|
| Shell Tank | Shell Cannon → Harden → Tank Slam |
| Fire Wisp | Fire Shot → Fire Shot → Rev Up |
| Dome Turret | Harden → Cannon Shot → Cannon Shot |
| Hanabii | Fire Shot every turn (its trait does the rest) |
| Lava Jelly | Zap → Body Check → Body Check |

**Toy Kingdom**

| Badnik | Rhythm (loops) |
|---|---|
| Piggy Bank | Body Check every turn (its trait does the rest) |
| Toy Trooper | Trumpet Blast → Body Check → Body Check |
| Toy Racer | Roll Out → Rev Up → Roll Out |
| Pierrot | Body Check → Body Check or Rev Up |
| Slot | Ring Snatch every turn (its trait does the rest) |

**Music Plant**

| Badnik | Rhythm (loops) |
|---|---|
| Bell Bot | Bell Toll → Body Check → Body Check |
| Bun-Bun | Bunny Hop → Bunny Hop → Rev Up |
| Hermit Mole | Harden → Body Check → Body Check |
| Robo Rat | Body Check → Body Check → Rev Up |
| Clam Cannon | Laser Shot → Harden → Laser Shot |
| Crane Claw | Claw Pinch → Claw Pinch → Rev Up |
| Mantis | Claw Pinch → Rev Up → Claw Pinch |

**Twinkle Snow**

| Badnik | Rhythm (loops) |
|---|---|
| Top Hat Pengu | Belly Slide every turn (its trait does the rest) |
| Snow Bot | Snowball → Body Check → Snowball |
| Spike Mine | Spike Burst → Harden |
| Pine Tank | Cannon Shot → Charge Up (!) → Cannon Shot |

**Ice Paradise**

| Badnik | Rhythm (loops) |
|---|---|
| Hammerhead | Drill Ram → Rev Up → Drill Ram |
| Slider Seal | Belly Slide → Body Check → Belly Slide |
| Dome Diver | Body Check → Harden → Body Check |
| Kuraa | Zap → Body Check |
| Senbon | Spike Burst → Harden |
| Shark Jet | Drill Ram → Body Check |
| Copter Octo | Drill Ram → Charge Up (!) → Drill Ram |
| Kelp Jet | Drill Ram → Drill Ram → Rev Up |

**Sky Canyon**

| Badnik | Rhythm (loops) |
|---|---|
| Star Bot | Spike Burst → Rev Up → Spike Burst |
| Stealth Bat | Dive Bomb → Dive Bomb → Rev Up |
| Spike Orb | Spike Burst → Harden |
| Mirror | Prism Beam every turn (its trait does the rest) |
| Roller Shell | Roll Out → Harden → Roll Out |
| Mosqui | Tail Sting → Dive Bomb → Dive Bomb |

**Zone bosses**

| Boss | Rhythm (loops) |
|---|---|
| Chaos 0 | Chaos Shot → Stretch Chaos → Chaos Dolphin |
| Chaos Gamma | Solid Knuckle → Charge Up (!) → Devastator → Buster Drill |
| Gemerl | Copy Punch → Energy Blast → Warp Blast |

</details>

## 3. Counter traits

Enemies that punish one-sided builds. **Mainly for rivals and bosses.** Badniks only get the milder ones (marked "badnik ok"). Each one is visible on the info box.

| Counter trait | Effect | Counters | Badnik ok |
|---|---|---|---|
| Lock-On | Can't be dodged; its attacks never miss | Sonic, Speed set, Spring | yes |
| Hardening | Every 3 hits on it give it DEF +1 (until 17 Dec 2026: every hit) | Knuckle Punch, Homing Attack's double hit, multi-hit | yes |
| Steady | Can't be stunned or frozen | Tails (Glove Punch), Air Necklace stun chances | yes |
| Quick | Always goes first | Speed advantage | yes |
| Crit Armor | Immune to crits | Amy, Air Shoes, Hammer Gloves | |
| Null Field | At the start of its turn, every raised stat of yours goes down by 1 | Knuckles (Guardian), Amy (Lucky Swing), stage stacking | |
| Boost Jammer | While it lives, your moves cost 1 Boost more (not the basic Attack) | Boost-heavy turns | |
| Anti-Heal | Heals on your team are halved while it lives | Cream, heal items | |
| Enrage | Below 50% HP: ATK +2 and it acts twice | "chip it down slowly" play | |

The existing traits (Hard Shell, Spikes, Mirror Shine, Ring Thief, Bomb Toss, Charge, Piggy Bank) stay. The old elite buffs (Armored, Enraged, Regenerating, Swift) are removed; counter traits replace them. Elite waves still exist for now (+2 levels, better loot) until the rival wall replaces them.

**Built (not committed yet).** All nine counter traits work in the game and the sim (`COUNTERS` in `fighters.ts`).

- Badniks with a counter trait: Lock-On (Dome Turret, Clam Cannon, Kuraa, Mosqui), Hardening (Mogu, Pine Tank, Dome Diver), Steady (Shell Tank, Pierrot, Bell Bot, Roller Shell), Quick (Leon, Toy Racer, Mantis, Hammerhead, Stealth Bat). Zone 1 has none.
- Zone bosses: Chaos 0 (Crit Armor + Steady), Chaos Gamma (Lock-On + Hardening), Gemerl (Null Field + Boost Jammer). Eggman: Enrage (ATK +2 below half HP; acting twice comes later).
- Rivals: one counter trait against a random character in your team (Sonic → Lock-On, Tails → Steady, Knuckles → Hardening, Amy → Crit Armor, Cream → Anti-Heal, Shadow → Boost Jammer), never the same as the previous rival.
- On screen: one small purple icon per trait next to the BOSS / RIVAL tag (`trait_*`, made by `tools/build_type_icons.py`); point at it or tap it to read what it does. A boss or rival shows a card with every icon, its name and what it does at the start of the fight; a normal badnik only does that the first time you meet the trait in a run.
- Normal badniks (18 Dec 2026): no more labels like ATK DOWN or HARD SHELL. They get one teal TRAITS tag (point at it: everything on one list) and an icon per thing they do: their trait (Hard Shell, Charge, Spikes, Piggy Bank, Shell Up, Bomb Toss, Mirror Shine, Ring Thief) and every move with a side effect (ATK/DEF/SPD/ACC DOWN, POISON, FREEZE, BOOST DRAIN, FIRST STRIKE) in teal, counter traits in purple. Bomb and thief count down on their icon, a cracked shell goes dim, a shining mirror gets a gold square. The first time you meet each one in a run, a card explains it.
- Sim, NORMAL difficulty: with counter traits runs end at wave 54 on average (63 without) and 5.5% win (11% without).

## 4. Stats and scaling

- Badniks get more HP, ATK and above all **SPD**, so a normal enemy goes first more often. Sonic's speed should feel like an advantage, not a guarantee.
- Zone scaling starts from zone 2 instead of zone 3, and grows faster. Zone 1 stays as it is.
- Numbers for the sim to try:

| Setting | Now | Try |
|---|---|---|
| Badnik HP | x1.3 | x1.6 - x2.0 |
| Badnik ATK | x1.5 | x1.6 - x1.9 |
| Badnik SPD | x1 | x1.2 - x1.4 |
| Zone scaling | +8% per zone from zone 3 | +10-12% per zone from zone 2 |

**Built (not committed yet): the HARD profile.** All knobs live in `src/data/zones.ts` (`NORMAL`, `HARD`, `foeMods`). The live game stays on NORMAL; HARD is on with `?hard` in the URL (e.g. `?test&hard`) and goes live together with the relics. Waves 1-9 always use NORMAL; HARD starts with the zone boss on wave 10.

| Knob | NORMAL (live) | HARD |
|---|---|---|
| Badnik HP / ATK / SPD | x1.3 / x1.5 / x1 | x2.3 / x1.1 / x1.25 |
| Zone scaling | +8% per zone from zone 3 | +1.5% per zone from zone 2 |
| Zone + main bosses HP / ATK | x1 / x1 | x1.8 / x1.3 (since 27 Dec 2026 x2.4 / x1.5) |
| Rivals HP / ATK | x1 / x1 | x1.2 / x1 (since 27 Dec 2026 x1.7 / x1, and +8% per zone) |

Sim results (4000 runs each, no relics):

| | NORMAL | HARD | Goal |
|---|---|---|---|
| Runs that end in zone 1 | 0.1% | 1.9% (the wave-10 boss) | 0-5% |
| ... in zone 2-4 | 20% | 41% | ~40% |
| ... in zone 5-8 | 59% | 42% | ~35% |
| ... in zone 9 / final boss | 9% | 4% | ~10% |
| Win | 12% | 12% | ~10% |
| Turns: normal / rival / zone boss / main boss | 3.1 / 4.7 / 5.8 / 7.5 | 3.7 / 5.6 / 8.1 / 9.9 | 4-6 / 6-10 / 8-12 / 10-15 |

What the sim showed:

- Raising badnik ATK mostly made runs shorter, not tenser: HP was the better knob. Steep zone scaling killed everyone in the middle, so HARD grows only a little per zone and puts the walls at bosses instead.
- Normal fights are still short (3.7 turns): the heroes kill badniks fast. Counter traits (next step) are the tool to make normal fights longer without making them deadlier.
- Zone bosses still lose 93-99% of the time; most runs end at main bosses and rivals. Counter traits on zone bosses should shift that.
- Boss Shadow (the rare main boss) only loses ~25-30% of the time on HARD: his boss HP (x2) stacks with the boss knob. Worth a look later.
- Rival Rouge is too easy (lost 99%); Amy is the hardest rival (75%).

## 5. The walls

**Rivals (wave 5 of every zone).** Always a rival, never a badnik.

- From zone 2: 3 shields instead of 2, level +2 above your team, the real AI, their rival trait plus a counter trait. The first rival (zone 1) stays milder.
- Rouge and Shadow join the rival pool. On rival waves there is a small chance that Shadow (later Rouge) is a boss instead.

**Zone bosses (wave 10 / 30 / 50 / 70).** Every zone boss has its own pattern and two counter traits. The zone effect can play a part in the fight.

**Main bosses** stay Eggman (sometimes Shadow) for now, with a better AI. More Eggman robots come later.

## Healing

Harder hits with the same heals become a death spiral. The bag stays small (2 slots), but:

- The patch-up after zone bosses (to 50%) and the full heal after main bosses stay. (19 Dec 2026, Duncan: now every boss heals the team fully, since you go to the Sonic Factory after every zone; the Calm heal on arrival is gone.)
- Heal prices in the shop are checked again in the sim.
- Rest stops come with route forks later; events can heal too.

## Tuning with the sim

The sim (`sim/`) has to learn the new badniks, bosses, patterns and counter traits first. Then:

- run experiments for the numbers in section 4, until the table under "Goal" is reached;
- measure per run: turns and HP per fight type, and **where runs end** (normal wave, rival, zone boss, main boss);
- once relics exist, add a policy that picks relics, to find broken combos.

### Sim with relics (2026-12-11)

The sim now plays relics and set bonuses too: a start relic (1 of 4), 1 of 2 after rivals and elites, 1 of 3 Eggman relics after main bosses. The sim player picks by rarity and goes for sets. Experiments: `noRelics`, `noEggman`, `noStartRelic`, `randomRelics`, `give=a+b`, `egg=<id>`. 4000 runs each (200 per team):

| Variant | Mean wave | Win | Deaths zone 1 / 2-4 / 5-8 / 9 | Relics per run |
|---|---|---|---|---|
| NORMAL, no relics | 53.6 | 4.3% | 0.6 / 31 / 59.4 / 4.8 | 0 |
| NORMAL, relics | 67 | 28.7% | 0.3 / 20.1 / 39.6 / 11.4 | 10.4 |
| HARD, no relics | 38 | 3.4% | 12.2 / 52.7 / 30.1 / 1.6 | 0 |
| HARD, relics | 46 | 15.4% | 8.8 / 45.2 / 27.3 / 3.2 | 7.2 |
| HARD, relics without Eggman | 53.6 | 31.2% | 8.8 / 37.3 / 21 / 1.7 | 6.4 |
| HARD, random relic picks | 43.8 | 13.5% | 9.4 / 47.7 / 26.5 / 2.9 | 6.9 |

Each Eggman relic on HARD, taken at wave 20 (baseline without Eggman relics: 31.2% win):

| Eggman relic | Mean wave | Win |
|---|---|---|
| Egg Mobile Core | 56.9 | 39.8% |
| Chaos Emerald Replica | 55.5 | 38% |
| Death Egg Blueprint | 53.6 | 31.1% |
| Phantom Ruby | 46.6 | 21.1% |
| Badnik Battery | 48.5 | 20.8% |
| Egg Engine | 43.5 | 11.5% |

What this says:
- Relics are worth a lot: about +13 waves and 4x to 7x the win rate.
- Egg Engine (all healing halved), Phantom Ruby and Badnik Battery cost more than they give; Egg Mobile Core and the Replica are clearly good. The Eggman relics need tuning.
- Zone 1 on HARD: 9-12% of runs die at the wave-10 zone boss (its two counter traits). That breaks "zone 1 can't be lost".
- Sets: on NORMAL 26-44% of runs reach a 3-set, only 1-2.5% a 5-set.

### HARD with NORMAL's badnik ATK (2026-12-11)

Decided: on HARD badniks are tanky *and* hit hard. They keep HARD's HP (2.3) and speed (1.25) but use NORMAL's ATK (1.5, +8% per zone from zone 3; `badnikAtkScaling` in zones.ts). 4000 runs each:

| Variant | Mean wave | Win | Deaths zone 1 / 2-4 / 5-8 / 9 |
|---|---|---|---|
| HARD, no relics | 33.3 | 1% | 12.2 / 62.1 / 24 / 0.7 |
| HARD, relics | 42.9 | 10.1% | 8.8 / 49.1 / 29 / 3 |
| HARD, relics without Eggman | 49 | 19.3% | 8.8 / 41.3 / 28.6 / 2 |

Each Eggman relic (taken at wave 20) vs. 19.3% without: Egg Mobile Core 29.4%, Replica 27.3%, Blueprint 17.5%, Phantom Ruby 15.5%, Badnik Battery 10.7%, Egg Engine 4.3%.

### Eggman relics, round 1 (2026-12-11)

Changes: Phantom Ruby +35% damage and 20% zone-boss chance; Egg Engine healing -25% (was -50%); Badnik Battery gets Boost from every second hit; Death Egg Blueprint 60% one / 20% two Eggman Monitors; Eggman relics can't be skipped.

The sim player also got smarter: it no longer counts Boost above a full meter (it used to spam Basic Attack with Badnik Battery). That alone lifts HARD with relics to 25.4% wins, so compare only within this table. HARD, 4000 runs each, Eggman relic taken at wave 20:

| Eggman relic | Mean wave | Win | vs none (23.9%) |
|---|---|---|---|
| Egg Mobile Core | 57.4 | 33.6% | +9.7 |
| Chaos Emerald Replica | 55.3 | 32.3% | +8.4 |
| Phantom Ruby | 51.8 | 25.1% | +1.2 |
| Death Egg Blueprint | 52.7 | 23.2% | -0.7 |
| Badnik Battery | 51.7 | 21.7% | -2.2 |
| Egg Engine | 49.5 | 16.4% | -7.5 |

Badnik Battery without its catch scores 24% (+0.1): its bonus is worth almost nothing. Egg Engine without its catch scores ~22-25%: the bonus is small and -25% healing still costs a lot.

### Eggman relics, round 2 (2026-12-11)

Reworked: Badnik Battery = Basic Attack +1 extra Boost and all moves (not ultimates) 1 Boost cheaper, but getting hit gives no Boost. Egg Engine = every 2 waves a 50% chance your Boost meter starts full, all healing 25% weaker. HARD, 4000 runs, vs 23.9% without Eggman relic:

| Eggman relic | Mean wave | Win | vs none |
|---|---|---|---|
| Badnik Battery | 58.1 | 33.7% | +9.8 |
| Egg Engine | 48.9 | 15.8% | -8.1 |

Overall with all relics (sim player as of round 1): NORMAL 76.3 mean / 61.3% win, HARD 55.5 / 32.9%, HARD without relics 37 / 1.8%. Far too easy with relics: the next balance pass has to be tuned with relics on.

### HARD tuned with relics (2026-12-11)

Target: the sim player wins 5-10% on HARD with relics.
- Zone 1 is NORMAL including the wave-10 boss (Chaos Gamma there took 17.5 turns and won 22% of the time on HARD). Deaths in zone 1: 8.8% -> 0.3%.
- HARD: HP/DEF (and boss ATK) grow 12% per zone from zone 4 (`zoneScaling 0.12, scalingFrom 4`; was 1.5% from zone 2).

| Variant (HARD, relics, 4000 runs) | Mean wave | Win | Deaths zone 2-4 / 5-8 / 9 |
|---|---|---|---|
| Before (zone 1 fixed) | 59.4 | 36.9% | 37.6 / 23.1 / 2.1 |
| zoneScaling 0.07 from zone 2 | 44.3 | 7.4% | 52.5 / 37.5 / 2.3 |
| 0.08 from zone 3 | 48.5 | 10.6% | 44.8 / 41.5 / 2.8 |
| 0.09 from zone 3, badnik HP 2.0 | 48.4 | 9% | 45.1 / 42.2 / 3.4 |
| **0.12 from zone 4 (chosen)** | 49.6 | 8% | 39 / 49 / 3.6 |
| 0.10 from zone 3 | 45.1 | 4.7% | 49.1 / 43.3 / 2.6 |

With the chosen profile, deaths come from normal badniks 36%, main bosses 23%, rivals 20%, zone bosses 10%. Fights take 3.5 / 4.4 / 7.1 / 8.2 turns (normal / rival / zone boss / main boss).

**Decision (2026-12-11): HARD is the default.** The game must not get easy; `?normal` (game) / `--normal` (sim) still plays the old NORMAL. HARD uses +8% per zone from zone 3 for now (10.6% win, deaths zone 2-4 45% / zone 5-8 42%). Re-check once the remaining relics are in: they will make runs easier.

High and low rolls (HARD, 4000 runs) are something to keep watching:
- By start relic (the placeholder start choices): from 8.8% win (Bounce Bracelet) to 13.9% (Mystic Melody).
- A character relic in your first 3 relics: 9.7% vs 10.8% without, so no big effect on average. Long Hammer (Amy) early: 12.9% win and 8 waves further.
- To measure this better later, the sim should log the wave each relic was picked up.

### Rivals instead of elites (2026-12-11)

- Elites are gone. Wave 5, 15, 25, ... is always a rival (`FIRST_RIVAL_WAVE 5`, `RIVAL_CHANCE 1`).
- Eggman Alarm (now super rare) makes the next normal wave a zone-boss fight with boss loot; on a rival or boss wave it waits a wave.
- An extra zone boss (Alarm or Phantom Ruby) is never the same as the last zone boss you saw, nor the one still waiting at the end of the zone. It gets the Chaos Angel backdrop, boss music and the BOSS tag.
- Sim (HARD, relics, random start pick): 15% win (was 11.3%, one more relic per run from the zone-1 rival). Zone 1 deaths went from 0.3% to 3.3%: the wave-5 rival can now end a run, which goes against "zone 1 can't be lost". Decided: a softer zone-1 rival. It gets no counter trait and is 2 levels lower (`FIRST_RIVAL_LEVEL_DOWN`), but keeps its shields and its own trick. Tested variants (deaths on wave 5): as is 2.65%, no counter 1.45%, + 1 shield 0.72%, + no trick 0.78%, + 2 levels lower 0.23% (chosen), no counter + 1 shield + no trick 0.2%. Result: zone 1 deaths 0.4%, HARD win 14.7% (mean wave 51.3).

### Emerl, the intro rival (2026-12-11)

- Wave 5 is always Emerl. He copies your leader (type, stats, moves, no ultimate or passive) in his own Sonic Battle sprites (`emerl_<hero>` atlases, `tools/specs/emerl_*.json`). His trick is Copycat: he learns up to 2 moves you use on him.
- Since 21 Dec 2026 (Duncan) losing to him ends your run, like any other fight. Before, he couldn't: your last teammate stayed at 1 HP and Emerl shut down (no drop).
- Beat him: he drops the Exp. Share (50% for the bench, 30% before 21 Dec) instead of a relic. It is the only way to get the Exp. Share: there is no step after wave 10 or 20 any more.
- Gemerl (zone boss) remembers the move Emerl used most and uses it every 3rd turn.
- Sim: HARD with relics 11.3% win (was 14.7%: no relic on wave 5), deaths on wave 5 0.1%.
- Wave 85: Emerl rematch. He copies a random teammate (not your leader if possible), still knows the move from wave 5, and is a full rival (counter trait, shields, Copycat). He drops the Gizoid Core: pick Speed, Fly or Power; it counts as a relic of that type (`gizoidSpeed/Fly/Power`, tier GIZOID). Can't be skipped. Sim: 11.2% win, Emerl at 85 won 99.8%.

## Order of work

1. **New sprites in the game:** badniks, zone bosses (Chaos 0, Chaos Gamma, Gemerl), Rouge as a rival.
2. **Move patterns** for badniks, a real AI for rivals and bosses.
3. **Stats and scaling** via the sim.
4. **Counter traits.**
5. **Rivals as the wave-5 wall** (and removing elites).
6. Then relics.

## Decided

- No intent icons; the "!" before a big hit stays.
- No Guard for everyone for now (maybe later).
- Zone 1 is not where you lose; the difficulty starts at wave 10.

## Open questions

1. **Counter traits on rivals and bosses:** always picked against your team (Amy in your team → Crit Armor), or random?

## Level cap (december 2026)

- Cap = hoogste vijand-level van de zone (de zone-boss) + 3: zone 1 → 14, zone 2 → 21, … zone 9 → 66 (`levelCap` in zones.ts).
- Op de cap vervalt EXP (zoals PokeRogue); Exp. Share geeft de bank nog steeds EXP, behalve wie al op de cap zit.
- Level-up items gaan over de cap heen: de enige manier om erboven te komen.
- In het C-scherm staat `Lv.14/14` (rood op de cap); de eerste keer geeft Tails een tip.
- Sim (300 runs per team, HARD): met en zonder cap 1,5% winst, gemiddelde wave 35 → een normaal verdeeld team raakt de cap niet; hij remt alleen één overgeleveld carry-character af.

## Vaste seed per run

- Elke run heeft een seed (in de save). Vijand, rival, Phantom Ruby/Alarm, duo, Emerl-kopie, counter trait, relic-kansjes aan het begin/eind van een wave, relic-keuzes en rewards komen uit seed + wave (`src/data/rng.ts`).
- Save & Quit en terugkomen geeft dus dezelfde wave en dezelfde rewards. Geluk in het gevecht (crits, ontwijken) blijft vrij.

## Shorter badnik fights (2026-12-16)

Duncan's test run: normal badnik waves took 4-5 turns in the early game. Goal: **1 to 3 turns**. They stay a threat because they hit harder, and the shop got more expensive.

| Knob | Before | Now |
|---|---|---|
| Badnik HP | x2.3 from zone 2 | x1.3, +0.04 per zone from zone 5 (`badnikHpGrow`, `badnikHpFrom`) |
| Badnik ATK | x1.5 | x1.9 from zone 2 |
| Shop items | x1 | x1.4 (`PRICES.shop` in items.ts; rerolls stay the same) |

Sim (5000 runs, HARD, with relics and team moves in solo battles): 8.8% wins, mean wave 47. Before: 9.9% and 48. With only the lower HP it was 18%.

| Zone | Turns before | Turns now | Longer than 3 turns: before | Now |
|---|---|---|---|---|
| 1 | 1.7 | 1.7 | 5% | 5% |
| 2 | 3.4 | 2.3 | 36% | 15% |
| 3 | 2.9 | 2.0 | 25% | 8% |
| 4 | 3.1 | 2.2 | 28% | 13% |
| 5 | 2.9 | 2.1 | 27% | 11% |
| 6 | 3.5 | 2.6 | 37% | 20% |
| 7 | 3.6 | 2.7 | 37% | 21% |
| 8 | 4.2 | 3.2 | 44% | 32% |
| 9 | 4.3 | 3.3 | 43% | 33% |

## The game got easier on 17 Dec 2026

> **Read this with care:** these win rates come from a sim that broke boss shields too easily, see [below](#the-sim-broke-shields-too-easily-found-21-dec-2026).

Found on 19 Dec while balancing the training ([shop.md](shop.md#balance-sim-19-dec-2026)). `npm run sim` on HARD, 1200 runs per line.

| Version | Mean wave | Wins |
|---|---|---|
| c54a449, c2f2fa5 and 78d50a9 | 46 | 7.6% (the goal is 5-10%) |
| 452829d (live since 17 Dec), a4487e3 and 393d275 | 68 | 34% |
| Now, with the training | 75 | 45% |

What in 452829d did it (each change put back on its own, on top of 393d275):

| Put back | Wins | Mean wave |
|---|---|---|
| Nothing (393d275) | 34% | 68 |
| Level Capsule rare and Emerald Shard super rare again | 28.3% | 64.6 |
| Hardening on every hit again | 32.6% | 66.9 |
| Master Emerald Shard +6% per emerald again | 33.7% | 68.1 |
| Emerald Replica +3% per emerald again | 31.1% | 67.4 |
| Those four together | 24.3% | 63 |
| Shields come back when the enemy heals, plus Hardening and Replica | 11.8% | 49.8 |
| All balance changes of 452829d | 7.6% | 46 |

- **The biggest cause is the shield rule.** Since 452829d a broken shield stays broken when a boss or rival heals above it. Before, the shield came back and you had to break it again. The new rule is fairer, so rather than undoing it, the difficulty has to come back somewhere else.
- **More boss and rival HP alone is not enough** (tried on the version with the training): bossHp 2.2 and rivalHp 1.45 give 36% wins; 2.5 and 1.6 give 33%; with bossAtk 1.45 and rivalAtk 1.1 on top, 26%.
- **Next:** a balance pass with Duncan, tuned with relics and the training on (ROADMAP).
- **Done on 27 Dec 2026**, see [the balance round](#the-balance-round-27-dec-2026). It was postponed (Duncan, 19 Dec 2026): in the next version every enemy gets its own kit, which changes all of this, so the big balance pass comes after that. Until then the sim is for comparisons (does a change make the game easier or harder than before?) and for the ring economy. Every new enemy kit must also go into `sim/engine.ts`, or the sim stops matching the game.

## The sim broke shields too easily (found 21 Dec 2026)

Found while tuning the Egg Ball. When the sim player worked out how much damage a move would do, `shieldCap` already counted the shields as broken on the real boss. So he "thought" shields away: hits no longer stopped at them, and the boss didn't get its raise for a broken shield. The game itself never had this, only the sim. Fixed in `sim/policy.ts` (`capped`).

- **It was in the sim from 17 to 21 Dec**, since a broken shield stays broken (`shieldsBroken`). So every number from those days about bosses and rivals is too rosy, and so are the win rates in the section above.
- **The game is not as easy as that section says:** 23% wins and wave 58 on average (before the Eggman rules), not 45% and wave 75. Still above the goal of 5-10%, but much closer. "The biggest cause is the shield rule" was mostly this fault.
- **The pars for ranks came from the same sim** and were too strict: rivals 2, zone bosses 5, main bosses 6. Now 3, 7 and 8, so again about 3 out of 4 won fights make it ([rings.md](rings.md)).
- **The sim also never met Sunset Hill on wave 40**, because it didn't choose between two zones like you do in the Sonic Factory. Now it picks one of the two at random.

## Eggman's machines with their own rule (from 21 Dec 2026)

Each machine is measured when it goes in ([enemy-kits.md](enemy-kits.md)). `npm run sim -- --exp noBossRules` plays them the old way.

**Egg Hammer 3, wave 10 (Hammer Down).** All 20 teams of 3, 60 fights each, HARD, with the repaired sim:

| Version | Wins | With Knuckles | Without | Turns (won) | KOs per fight |
|---|---|---|---|---|---|
| Before (Egg Missile, Egg Bomb, Evil Laugh, +25% HP) | 99% | 99.7% | 99% | 5.1 | 0.07 |
| Hammer Down, relics and shields soften the slam (what Duncan first played) | 86% | 99.7% | 72% | 11.1 | 0.80 |
| **Hammer Down, the slam is an insta-kill (in the game)** | **83%** | **98%** | **68%** | **11.0** | **0.90** |
| The same with -15% HP | 90% | 99% | 81% | 9.6 | 0.74 |
| The same with -30% HP | 95% | 99.7% | 90% | 8.6 | 0.61 |

- **Per team:** Sonic, Tails and Amy (what you start with) 87%, with -15% HP 92.5%. Hardest: Sonic, Cream and Shadow, 31% (51% with -15% HP).
- Saving more Boost for the 150% turn makes no difference for the sim player.
- Duncan played it and it feels good to him, so the HP stayed until he asked for the balance round. Since 27 Dec 2026 it has 0.65x this HP, because 1 in 6 runs ended here ([the balance round](#the-balance-round-27-dec-2026)). The rule and the insta-kill are the same.

**Egg Hammer Tank II, wave 20 (Knock Off the Hammer).** All 20 teams of 3, 50 fights each, HARD, with the repaired sim:

| Version | Wins | Turns (won) | Hammer swings | A swing does | KOs per fight |
|---|---|---|---|---|---|
| Before (1 vs 1) | 93% | 8.4 | | | 0.27 |
| The hammer hits one hero for 50 power (what Duncan first played) | 95.4% | 8.5 | 3.2 | 37% of one hero | 0.22 |
| Both heroes, 50 power | (94.7% in the old sim, against 97.3%) | | | | |
| **Both heroes, 35 power (in the game)** | **94.8%** | **8.1** | **3.0** | **27% of each** | **0.21** |
| Both heroes, 30 power | 95.5% | 8.1 | 3.0 | 24% of each | 0.19 |

- **With one hero left** (full HP): 52%, it was 60% against the old boss.

**Egg Ball No.2, wave 40 in Sunset Hill (Momentum).** All 20 teams of 3, 24 to 60 runs each, HARD:

| Version | Wins | Turns (won) | A roll does | SPD ahead |
|---|---|---|---|---|
| Before (random type, Quick) | 83% | 6.3 | 28% of max HP | |
| 45 power, 1.2x HP | 93% | 5.6 | 19% | 3.2 |
| 45 power, 1.3x HP, a broken shield gives DEF instead of SPD | 90% | 7.0 | 18% | 2.4 |
| **45 power, 1.4x HP, a broken shield gives SPD (in the game)** | **93%** | **6.2** | **19%** | **3.3** |
| 45 power, 1.5x HP | 91% | 6.6 | 20% | 3.4 |
| 50 power, 1.4x HP | 89% | 6.2 | 21% | 3.3 |

- The sim player only halves 8% of the rolls, because it doesn't switch to Tails or Cream for it. With Tails in front it is 65%, with Cream 37%.
- **Hardest:** teams without POWER, like Sonic, Tails and Shadow.

<a id="egg-totem-wave-40-in-music-plant-feedback"></a>
**Egg Totem, wave 40 in Music Plant (Feedback).** 22 Dec 2026, all 20 teams of 3, HARD. First the numbers for its HP and its own attack, 100 to 200 runs per team, still without the Groove notes:

| Version | Wins | Turns (won) |
|---|---|---|
| Before (random type, Boost Jammer) | 92% | 6.9 |
| 45 power, 1.2x HP | 85% | 8.1 |
| 45 power, 1.0x HP | 88% | 6.9 |
| 40 power, 1.1x HP | 88% | 7.3 |
| 35 power, 1.1x HP | 92% | 7.1 |
| **35 power, 1.2x HP (in the game)** | **91%** | **7.6** |

**The sim now plays with the Groove notes** in 1 vs 1 fights (it didn't know them before), because a Wrong Note is part of this rule. That shows how often the strike really comes, 120 to 150 runs per team (450 for the version in the game):

| Version | Wins | Fights with a strike | Strikes per fight |
|---|---|---|---|
| Before (random type, Boost Jammer) | 89% | | |
| Every Boost move lights one disc (the first version) | 89% | 16% | 0.2 |
| The first version, but a Wrong Note turns off one disc, not all three | 89% | 18% | 0.2 |
| The first version with two discs, one at the last shield | 88% | 35% | 0.6 |
| The first version, and a broken shield lights a disc too | 88% | 57% | 0.8 |
| **Every Boost you spend lights a disc (in the game since 23 Dec 2026)** | **86%** | **48%** | **1.0** |
| The same, the player ignores the discs | 85% | 51% | 1.1 |

- A won fight takes 6 turns or less half of the time, and 9 or less three out of four times (73%), so the par is 9.
- Three out of four strikes come from a move of 3 Boost or more, with no disc lit before it. Per fight 3.6 discs light up, and a Wrong Note turns the lit ones dark 0.4 times.
- A team that arrives with full Boost gets it in 57% of the fights, and wins just as often (87%).
- **For the balance pass:** with 1.1x HP instead of 1.2x it would be 88%. A harder strike doesn't change much: with 35% or 50% of max HP the wins went down by 1 to 3 points (measured with the first version).
- **Hardest:** Tails, Knuckles and Amy (two POWER heroes against a FLY machine), 64%. Teams with Sonic win 92% of the time.

**Whole runs with the Egg Totem and the Groove notes** (23 Dec 2026, 6400 runs): 16% wins and wave 49 on average. Eggman on wave 40 is won 90% of the time.

<a id="egg-cube-wave-40-in-toy-kingdom-roll-the-dice"></a>
**Egg Cube, wave 40 in Toy Kingdom (Roll the Dice).** 23 Dec 2026, all 20 teams of 3, HARD, 100 to 150 runs per team:

| Version | Wins | Turns (won) | KOs per fight |
|---|---|---|---|
| Before (random type, Null Field) | 90% (only 114 fights) | 7.1 | 0.32 |
| 35 power, 1.2x HP, the bomb goes off after 1 turn | 89% | 9.6 | 0.55 |
| 35 power, 1.2x HP, the bomb goes off after 2 turns | 89% | 9.6 | 0.56 |
| 35 power, 1.4x HP, 2 turns | 86% | 10.9 | 0.67 |
| **40 power, 1.2x HP, 2 turns (in the game)** | **87%** | **9.8** | **0.65** |
| The same, the player doesn't look at the sides | 83% | 10.0 | 0.94 |
| The same, with Silver in the team | 89% | 9.7 | 0.63 |

- **How often the rule matters:** a hit does 5% of its HP on Shield, 12% on Spikes and 15% on Eggman. The sim player saves Boost on Shield (0.55 per move against 1.7 on the other sides), and still pricks itself 1.4 times per fight, together 42% of an HP bar (2 times and 59% when it doesn't look).
- **The bomb** is thrown in half of the fights (49%) and goes off in 13%, the other fights are over by then. It hits 87% of the time (Guard and dodges take the rest) and KOs your fighter 13% of the time.
- Its own attack does 18% of a hero's max HP. It loses 11% of its turns.
- 77% of the won fights take 12 turns or less, so the par is 12.
- **Hardest:** Sonic, Amy and Shadow, 61%. **Easiest:** teams with Cream, 94%.
- **For the balance pass:** HP is the best knob (1.4x HP is 3 points harder), the fuse of the bomb hardly matters.

**Whole runs with the Egg Cube** (23 Dec 2026, 6480 runs): 16% wins and wave 49 on average, the same as before. Eggman on wave 40 is won 88% of the time.

<a id="egg-chaser-wave-60-in-twinkle-snow-frost-wheels"></a>
**Egg Chaser, wave 60 in Twinkle Snow (Frost Wheels).** 24 Dec 2026, all 20 teams of 3, HARD, 1700 fights per line for the version in the game. The sim now knows Frostbite in the whole of Twinkle Snow (the count, the warm bench, the Winter Scarf, the Weather Machine), and like in the game a new turn starts right away when your fighter is KO'd by a hit. The sim player looks at the cold and switches in time, and in the Blizzard it picks moves by how often they still hit.

| Version | Wins | Turns (won) | KOs per fight | Of which frozen |
|---|---|---|---|---|
| Before (random type, Steady), no Frostbite in the sim | 91% | | | |
| Before, with Frostbite | 86% | | | |
| First version (1 off per hit, 2 at the last shield, 1.4x HP) | 77% | 8.7 | 0.86 | 0.34 |
| Duncan's rule, normal HP | 84% | | | |
| Duncan's rule, 1.2x HP (the version he played) | 78% | 8.1 | 0.68 | 0.12 |
| **Duncan's rule, 1.4x HP (in the game since 25 Dec)** | **75%** | **8.8** | **0.79** | **0.15** |
| The same, the player ignores the cold | 73% | 8.1 | 0.95 | 0.41 |

- **Back to 1.4x HP (25 Dec 2026):** Duncan played it with 1.2x: the mechanics work well, but it was a bit too easy.
- **How often the rule matters:** its hit lands 5.8 times per fight for 19% of a hero's max HP. Someone sits in an ice block in 45% of the fights (69% of those are won), and the Blizzard starts in 70% (78% of those are won: after it, the player needs 4 more moves on average, at ACC -2.8).
- **The cold itself is milder than in the first version:** someone freezes in 14% of the fights (29% when the player ignores it). The start with 7 and the warmth of the shields do that. The difference between looking at the cold and ignoring it is now 2 points, it was 9.
- 75% of the won fights take 11 turns or less, so the par stays 11.
- **Hardest:** Shadow with Sonic and Tails, 58%, or with two of Sonic, Tails and Knuckles, 60%. **Easiest:** Cream and Amy with Tails, 93%, or with Shadow or Knuckles, 90%.
- **For the balance pass:** HP is the best knob (0.1x HP is 2 to 3 points). To make the cold count more: a lower maximum, less at the start, or 2 off per hit.

**Whole runs with the Egg Chaser and Frostbite** (24 Dec 2026, 6480 runs): 15% wins and wave 49 on average (13.5% and wave 48 with the Egg Chaser's first version). Eggman on wave 60 is won 86% of the time, the Egg Chaser and the Aero Egg (still without its own rule) together.

<a id="aero-egg-wave-60-in-ice-paradise-bombing-run"></a>
**Aero Egg, wave 60 in Ice Paradise (Bombing Run).** 25 Dec 2026, all 20 teams of 3, HARD, 450 fights for the version in the game and 230 per other line. The sim now knows Mirror Ice in the whole of Ice Paradise (no move twice in a row, mirrored stat changes, the Sunglasses, the Weather Machine). The sim player looks a turn ahead: it saves a move that reaches the machine, and guards or heals when it has none.

| Version | Wins | Turns (won) | KOs per fight |
|---|---|---|---|
| Before (random type, Lock-On), no Mirror Ice in the sim | 91% | | |
| Before, with Mirror Ice | 93% | 6.8 | |
| Bombing Run, tail 65, bombs 85, 1.3x HP | 78% | | |
| Bombing Run, tail 60, bombs 80, 1.3x HP | 78% | | |
| Bombing Run, tail 60, bombs 85, 1.2x HP | 79% | | |
| **Bombing Run, tail 60, bombs 85, 1.3x HP (in the game)** | **80%** | **10.1** | **0.80** |
| The same, the player ignores the rule | 73% | 8.6 | 1.12 |

- **How often the rule matters:** it climbs 2.4 times per fight (in 95% of the fights). It is knocked down 1.5 times (in 76%) and the bombs fall 0.7 times (in 42%, or in 63% when the player ignores the rule). A bomb costs a hero 40% of their max HP, its tail 30%.
- **Half of the KOs are from the bombs**, and most of those on the bench.
- **A Fly hero helps, but you don't need one:** 83% with Tails or Cream in the team, 72% without. An ultimate or a team move knocks it down too.
- **Hardest:** Knuckles, Amy and Shadow, 53%, and Tails, Knuckles and Shadow, 68%. **Easiest:** Sonic, Cream and Amy, 100%, and Sonic, Tails and Knuckles, 93%.
- **At the last shield it attacks before it climbs.** On Duncan's card it only climbs, every other turn. In the sim that gave a loop: a team with a Fly move knocked it down every time and it never attacked again.
- 75% of the won fights take 13 turns or less, so the par is 13.
- **For the balance pass:** the power of the bombs and its HP both change little (0.1x HP is about 1 point), so to make it harder, let it climb more often.

**Whole runs with the Aero Egg and the Egg Chaser at 1.4x HP** (25 Dec 2026, 6480 runs): 14% wins and wave 48 on average (15% and wave 49 before). Eggman on wave 60 is won 79% of the time (86% before), the Egg Chaser and the Aero Egg together.

<a id="egg-bomber-tank-wave-80-in-hot-crater-return-fire"></a>
**Egg Bomber Tank, wave 80 in Hot Crater (Return Fire).** 25 Dec 2026, HARD, teams of 3. A run that gets to wave 80 is rare, so the sim saved 1143 whole runs right before this fight (team, moves, relics, buffs and levels), and every version plays the same 1143 fights, 2 to 4 times each. The sim player looks a turn ahead: for every move it knows how big the next bomb gets, guards or switches when a big one is loaded, and knows what a stun does to it. "Ignores the rule" = it thinks every bomb is a small one.

| Version (power of a small bomb / a big or huge one) | Wins | The player ignores the rule |
|---|---|---|
| Before (random type, Anti-Heal) | 85%, in 6.5 turns | |
| 45 / 90, double like on Duncan's card | 74% | 73% |
| 36 / 90, 2.5 times | 77% | 75% |
| 30 / 90, three times | 78% | 75% |
| **35 / 105, three times (in the game)** | **75%, in 10.3 turns, 1.0 KOs per fight** | **71%** |
| 40 / 120, three times | 72% | 68% |
| 25 / 100, four times | 77% | 74% |
| In the game, with 1.2x HP | 75% | |
| In the game, with 1.4x HP | 74% | |
| In the game, without the heat | 79% (measured at 45 / 90) | |

- **Three times instead of double.** With double damage holding back is worth 1 point, so always going all in was the best plan. With three times it is worth 4, and both ways win. It is one number (`tankBig` and `tankHuge` in `fighters.ts`, `RETURN.times` for the texts).
- **How often the rule matters:** per fight 4.6 small bombs (14% of a hero's max HP each), 1.9 big ones (34%) and 0.4 huge ones (44%). A big one in 77% of the fights, a huge one in 34%.
- **It backfires 1.7 times per fight** (in 79% of the fights), and in 1 out of 10 fights that is what beats it. Losing a turn is the strongest answer to this machine.
- **At the last shield** the fight takes 2 more rounds. A huge bomb KOs someone on the bench 0.2 times per fight.
- **Hardest:** Sonic, Knuckles and Shadow, 53%, and Sonic, Amy and Shadow, 56%: Speed takes more from it, and nobody there hits it with Fly. **Easiest:** with Cream, 91 to 94%.
- 75% of the won fights take 13 turns or less, so the par is 13.
- **For the balance pass:** its HP changes almost nothing (0.1x is less than 1 point), the power of the bombs does (5 power on the small one, 15 on the others, is 3 points).

**Whole runs with the Egg Bomber Tank** (25 Dec 2026, 6480 runs): 13% wins and wave 48 on average (14% before). Eggman on wave 80 is won 82% of the time (87% before), the tank and the Egg Saucer (without its own rule back then) together.

<a id="egg-saucer-wave-80-in-sky-canyon-the-big-hand"></a>
**Egg Saucer, wave 80 in Sky Canyon (The Big Hand).** 26 Dec 2026, HARD, teams of 3. Measured like the tank: 1180 runs saved right before this fight, and every version plays the same fights twice. The sim now knows the wind in the whole of Sky Canyon (a gust swaps your fighter for a random teammate). The sim player looks ahead: when someone is in the fist it puts everything on those two shields (unless a gust is about to free them), it switches in a hero who can break them while the hand is busy grabbing, and for the blast it guards, heals or puts in a fighter who survives it. "Ignores the hand" = it plays as if nobody is in there.

| Version | Wins | Turns (won) | KOs per fight |
|---|---|---|---|
| Before (random type, Hardening) | 85% | 8.4 | 0.5 |
| The Big Hand, 5 shields, 1.3x HP | 80% | 8.6 | 0.8 |
| The Big Hand, 7 shields, 1.2x HP | 77% | 9.2 | 0.9 |
| **The Big Hand, 7 shields, 1.3x HP (in the game)** | **76%** | **9.7** | **0.9** |
| The same, the player ignores the hand | 75% | 9.1 | 0.9 |
| The same, without the wind | 74% | 8.6 | 0.9 |
| The Big Hand, 7 shields, 1.4x HP | 73% | 10.1 | 1.0 |
| The Big Hand, gun and punch 10 power stronger | 73% | 9.7 | 1.0 |

- **Seven shields instead of five.** In the first version (5 shields, and the hand waited a turn after it let go) the wind did almost all the rescuing: 48% of the grabbed heroes were freed by a gust and only 18% by shields. With 7 thinner shields and a hand that grabs again right away it is 33% by shields and 34% by the wind.
- **How often the rule matters:** it grabs 2.2 times per fight, and 1 in 5 of them is KO'd in the fist. In 45% of the fights nobody is KO'd at all.
- **Who can break 2 shields in 2 turns?** On average 53% at the moment of the grab: Shadow 88%, Amy 83%, Sonic 82%, Silver 66%, Tails 31%, Cream 16% and Knuckles 8%. So the type matters most here: SPEED heroes save their friends, the others need an ultimate, a team move or the wind.
- **The last shield** comes in 48% of the fights. The player beats it before the blast in 55% of those, survives the blast in 26%, blocks it in 13%, and is KO'd by it in 5%.
- **Ignoring the hand costs only 1 point**, because this machine wants what the sim player does anyway: hit as hard as it can. That is on purpose, it is the other half of the choice on wave 80 (the tank punishes it).
- **Hardest:** Knuckles, Amy and Silver, 50%, and Tails, Knuckles and Cream, 60%. **Easiest:** Sonic, Cream and Shadow, 94%.
- 75% of the won fights take 12 turns or less, so the par is 12.
- **For the balance pass:** 0.1x HP is 1 to 3 points, 10 power on the gun and the punch is 3 points.

**Whole runs with the Egg Saucer and the wind** (26 Dec 2026, 6480 runs): 12% wins and wave 48 on average (13% before). Eggman on wave 80 is won 76% of the time (82% before), the tank and the Egg Saucer together. **Every Eggman machine has its own rule now.**

<a id="final-boss-wave-90"></a>
**Final boss, wave 90 (It Learns, Two Fists, Last Stand).** 26 Dec 2026, HARD, teams of 3. Measured like the Egg Saucer: 869 runs saved right before this fight, and every version plays the same fights two or three times. The sim player looks at the fist it wants to break, turns so the hard hitter isn't behind him, and saves nothing in Eggman's last 3 turns. "Doesn't think" = it looks at a random fist, or it doesn't know about the clock.

| Version | Wins | Turns (won) | KOs per fight |
|---|---|---|---|
| Before (Super Egg Robo Z alone, Power, Speed, Fly) | 91% | 4.8 | 0.6 |
| Super Egg Robo Z alone, It Learns | 89% | 5.0 | 0.7 |
| **All three parts (in the game)** | **60%** | **10.7** | **1.3** |
| The same, a random fist | 57% | 10.5 | 1.4 |
| The same, doesn't know the clock | 59% | 10.4 | 1.3 |
| Eggman with 0.7x HP (0.9x in the game) | 64% | 10.6 | 1.3 |
| Eggman with 1.1x HP | 55% | 10.7 | 1.4 |
| 2 turns for Eggman | 51% | 10.1 | 1.3 |
| 4 turns for Eggman | 62% | 10.9 | 1.4 |
| Fists with 0.3x HP (0.4x in the game) | 62% | 10.1 | 1.3 |
| Fists with 0.5x HP | 57% | 10.9 | 1.4 |
| All its punches and mines 10 power stronger | 54% | 10.4 | 1.5 |
| All its punches and mines 10 power weaker (the Jammer Fist 6) | 61% | 10.7 | 1.2 |

- **Where it ends:** 11% at Super Egg Robo Z, 15% at the fists, 7% KO'd by Eggman, and 8% in the explosion. He still has 39% of his HP then.
- **How long the parts take:** Super Egg Robo Z 5 turns, the fists 4.4 and Eggman 2. 37% of the wins have all 3 turns left, 38% two and 24% win in the very last turn, so the clock really is tight.
- **It is long because nobody heals.** Your team reaches the fists with 56% of its HP and 2.3 heroes, and Eggman with 48% and 2.2.
- **It learns costs only 2 points**, because most teams have more than one hero who does damage. It turned FLY and SPEED far more often than POWER.
- **The sim player almost always breaks the Smash Fist first**, and looks at it from the start. A random fist costs 3 points. If players find that too obvious, make the Jammer Fist worse to keep, for example 2 stats per hit.
- **The back attack is worth 1 to 2 points** in each direction (no bonus 61%, double damage 58%), because turning is free. It is there to make you look around, not to make the fight hard.
- **With Silver in the team:** 56% (1374 fights). With Shadow 63%.
- **Hardest:** Cream, Amy and Tails, 35%, and Cream, Knuckles and Tails, 42%: not enough damage for the clock. **Easiest:** Knuckles, Amy and Shadow, 80%.
- 75% of the won fights take 13 turns or less, so the par is 13.
- **For the balance pass:** Eggman's HP (0.2x is 4 to 5 points) and the number of turns on his clock (1 turn less is 8 points) change the most, the HP and the shields of the fists only a little.

**Whole runs with the new final boss** (26 Dec 2026, 6480 runs): **7% wins** and wave 47 on average. Without the Hyper Eggrobo the same runs win 11%. The final boss itself is won 59% of the time (88% before). So with every Eggman rule in the game the sim player is back inside the goal of 5-10%.

**Whole runs** (1200 per line, repaired sim): 23% wins and wave 58 on average with the old Eggman, **18% and wave 49** with these three rules (20% and wave 53 with -15% HP on wave 10). Wave 10 now ends 19% of the runs, it was 1%.

## The balance round (27 Dec 2026)

Duncan asked for it once every Eggman machine and the final boss were in and approved. All numbers here are the sim player with a random team of 3 out of the six normal heroes, HARD, relics and training on.

**The sim was wrong again, in the other direction.** Since 13 Dec the sim player always took the **Mimic Chip** (and the Egg Anchor) first when it could choose an Eggman relic. The Mimic Chip halved the HP of the whole team, and since the machines have no counter traits left to copy it gave nothing back: 0.8% wins instead of 23%. So **every win rate of whole runs between 13 and 27 Dec is far too low**. The game looked like 7% wins and was really 35%. The tables per boss above are not touched by this: they compare the same saved runs with each other.

| | Before (35% wins) | **Now (3,600 runs)** | Goal |
|---|---|---|---|
| Runs that win | 34.7% | **14.2%** (+-1.1) | ~10% |
| Run ends at, on average | wave 62 | **wave 54** | |
| Ends in zone 1 | 15.6% | **4.5%** | 0-5% |
| Ends in zones 2-4 | 16.7% | **37.6%** | ~40% |
| Ends in zones 5-8 | 23.0% | **33.5%** | ~35% |
| Ends in the final zone | 10.0% | **10.2%** | ~10% |

So three things were off: wave 10 was the hardest fight of the first half, everything after it was too easy, and rivals were no wall at all (98-100% won in 2 to 4 turns, for 5-15% of your HP).

**What changed:**

| | Was | Is now | Why |
|---|---|---|---|
| Egg Hammer 3, wave 10 | HP x1 | **x0.65** | ended 1 in 6 runs. Its rule and the slam are the same |
| All other bosses | HP x1.8, ATK x1.3 | **x2.4, x1.5** | |
| Rivals | HP x1.2, no growth | **x1.7, and +8% per zone from zone 3** | |
| Emerl, wave 5 | HP x1 | **x1.7** | he was gone in 2 turns, before he had copied anything |
| Extra HP of a machine | Ball 1.4, Chaser 1.4, Tank 1.3, Saucer 1.3 | **1.5, 1.15, 1.15, 1.2** | they were the outliers with the new boss numbers. The other four stayed |
| Bombs of the Egg Bomber Tank | 35 / 105 / 105 | **30 / 90 / 90** | |
| Boss Shadow | HP x2 | **HP x1.4, ATK x0.7, wave 20 both x0.75 again**, grows per zone | on wave 20 he won 4 out of 10 fights, while Eggman won 1 out of 20 |
| Super Egg Robo Z | HP x0.55 | **x0.9** (the fists and Eggman get a part of it, so they grow along) | |
| Enemies that heal with an attack | the same as you | **40% of it** | rival Amy healed 25% per Hammer Twirl and pays no Boost for it |
| Enemy moves of 4+ Boost | every turn | **never twice in a row** | only boss Shadow's Chaos Control |
| Tails | HP 26, growth 3.4 / DEF growth 1.3 | **28, 3.7 / 1.4** | he and Shadow won least often |
| Shadow (hero) | HP 20, growth 2.6 | **22, 2.8** | |

**Bosses, per fight** (won, and the turns of a won fight; "before" is the same sim with the old numbers):

| Wave | Boss | Before | Now |
|---|---|---|---|
| 10 | Egg Hammer 3 | 84%, 11 turns | **96%, 8** |
| 20 | Egg Hammer Tank II | 95%, 8 | **88%, 10** |
| 20 / 40 / 60 / 80 | Shadow | 59% / 78% / 91% / 89%, 3-4 | **85% / 83% / 84% / 81%, 4-6** |
| 30 / 50 / 70 | Chaos 0 | 97% / 98% / 94%, 5 | **91% / 91% / 89%, 6-8** |
| 30 / 50 / 70 | Chaos Gamma | 98% / 95% / 94%, 8 | **92% / 91% / 87%, 11** |
| 30 / 50 / 70 | Gemerl | 94% / 94% / 93%, 6 | **88% / 87% / 90%, 7** |
| 40 | Egg Ball No.2 | 97%, 6 | **88%, 8** |
| 40 | Egg Cube | 94%, 10 | **83%, 13** |
| 40 | Egg Totem | 94%, 9 | **85%, 11** |
| 60 | Aero Egg | 94%, 10 | **88%, 13** |
| 60 | Egg Chaser | 87%, 10 | **79%, 10** |
| 80 | Egg Bomber Tank | 84%, 10 | **84%, 10** |
| 80 | Egg Saucer | 88%, 9 | **84%, 11** |
| 90 | Final boss | 78%, 11 | **60%, 14** |

**Rivals:** Emerl on wave 5 still can't be lost (99.9%), but takes 3 turns instead of 2. From wave 15 on they are won 96-98% of the time in 5 to 6 turns, for about 20% of the HP of the whole team (it was 98-100% in 2 to 4 turns, for 5-15%). Hardest are Amy (93%), Knuckles and Sonic (94%). They end 16% of the runs, it was 6%.

**Heroes** (wins of the runs with that hero, all +-1.7): Sonic 17%, Cream 16%, Knuckles 15%, Amy 15%, Shadow 12%, Tails 11%. Silver, measured apart in his own teams, 12%. Without their extra HP Tails and Shadow were at 8% and 10%.

**Eggman relics.** Four of them cost more than they gave with the new numbers, so their catch got lighter, and the Mimic Chip got something to copy. Wins when it is the only Eggman relic of the whole run, taken at wave 20 (a normal run gets one from every main boss, so these are lower than the 12-14% above). All with the final numbers, 1,200 runs each, +-1.5; no Eggman relic and the Mimic Chip 2,400 runs, +-1:

| Relic | What changed | Wins |
|---|---|---|
| Phantom Ruby | nothing | 9.7% |
| Badnik Battery | nothing | 7.8% |
| Egg Mobile Core | bosses heal to 75% HP (was no healing) | 7.3% |
| Egg Engine | your whole team, healing -15% (was only your fighter, -25%) | 6.5% |
| **Mimic Chip** | **copies stat raises too**, max HP -15% (was only traits, -50%) | **6.5%** |
| Chaos Emerald Replica | +10% damage per emerald (was +8%) | 5.9% |
| Death Egg Blueprint | nothing | 5.4% |
| *No Eggman relic* | | *5.4%* |
| Egg Anchor | nothing | 4.9% |

The four old versions were at 1-6% when they were compared (with 8% for no Eggman relic at that moment).

**The Mimic Chip and stat raises.** Copying traits alone was worth nothing: only rivals from wave 15 on still have them, and with -15% HP it won 3.1%, less than no relic at all. On 27 Dec Duncan said yes to copying the stat raises of rivals and bosses too, with one condition: no endless loop with Mirror Ice. With it the chip is at 6.5%, in the middle of the group. It helps against rivals (Knuckles 88% -> 93% won, Amy 90% -> 93%) and against bosses (Egg Cube 73% -> 82%, Aero Egg 71% -> 82%, final boss 40% -> 48%). Each raise goes to the other side once at most ([mechanics.md](mechanics.md#ice-paradise-slippery-mirror-ice-decided-by-duncan)).

The game as a whole did not get easier from it: 12.0% wins (+-1.3, 2,400 runs, with the chip in its new place in the sim player's order), and 13.1% for the same 2,400 runs before it. That is within the noise.

**Start relics** (average 13%): Training Weights 21%, Time Attack and Master Emerald Shard 18%, most of the others 9-15%, Tails' Toolbox 6% (11% when every run gets it). **Rival's Challenge** dropped to the last place (10%, and wave 39 on average) because the tougher rivals came on top of its extra shield. Without that shield it is back at 15%, so the shield is gone.

**Pars** follow from this: 3 out of 4 won fights again ([rings.md](rings.md)).

**14% is a bit above the goal, on purpose.** This is already a big step (35% to 14%), bosses have to be fun first (Duncan, 22 Dec 2026), and the sim is not a human: it knows every rule from the first fight and never forgets a type, but it plans less far ahead. So Duncan plays this version first. The two knobs to turn after that are `bossHp` and `rivalHp` in `HARD` (`src/data/zones.ts`):

| | Wins | Run ends at, on average |
|---|---|---|
| **In the game: bossHp 2.4, rivalHp 1.7** | **14.2%** | **wave 54** |
| bossHp 2.6 | 12.0% | wave 52 |
| rivalHp 1.9 | 12.6% | wave 51 |

**How to measure again:** `npm run sim`, with `--with tails` for the teams of one hero and `--set DIFF.bossHp:2.6,FISTS.hp:0.5` to try a number without changing the game (`sim/tune.ts` lists what you can set).
