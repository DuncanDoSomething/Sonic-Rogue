# Difficulty

Design for making the game hard enough for relics. Status: **design, nothing built**. Comes before relics (see `relics.md`): relics may be broken, so enemies have to push back. Duncan's notes are worked in.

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

From the balance sim (comments in `src/data/zones.ts`, 1,000 runs per team):

| | Now |
|---|---|
| Turns per normal fight | ~3.4 |
| HP lost per normal fight | ~7.7% |
| Average run ends at | wave 62 (median 59) |
| Runs that win (wave 90) | ~10% |

What makes it easy:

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
| Zone + main bosses HP / ATK | x1 / x1 | x1.8 / x1.3 |
| Rivals HP / ATK | x1 / x1 | x1.2 / x1 |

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
- **Postponed (Duncan, 19 Dec 2026):** in the next version every enemy gets its own kit, which changes all of this, so the big balance pass comes after that. Until then the sim is for comparisons (does a change make the game easier or harder than before?) and for the ring economy. Every new enemy kit must also go into `sim/engine.ts`, or the sim stops matching the game.
