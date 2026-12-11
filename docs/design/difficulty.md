# Difficulty

Design for making the game hard enough for relics. Status: **design, nothing built**. Comes before relics (see `relics.md`): relics may be broken, so foes have to push back. Duncan's notes are worked in.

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
- **Foes pick moves at random.** Rivals don't save Boost for their ultimate; only boss Shadow uses his, once, below half HP.
- **Foes are slower than you** in most matchups, so you nearly always hit first.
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
- Sprite tools: `tools/build_badniks.py` (badniks), `tools/build_sb_char.py` with `tools/specs/*.json` (bosses and Rouge).

## 2. Move patterns

Every badnik gets 2-3 moves in a fixed or semi-fixed rhythm. Big hits keep the "!" warning. Examples:

- **Buzz Cannon:** Sting Shot → Body Check → Body Check → repeat.
- **Copter Octo:** Drill Ram → Charge Up (!) → big Drill Ram.
- **Top Hat Pengu:** Belly Slide (always first) → Belly Slide → Ice Wall (DEF +2).

Rivals and bosses get a real AI:

- they save Boost and use their ultimate at the right moment;
- they heal when they are low;
- they switch targets in duo battles.

## 3. Counter traits

Foes that punish one-sided builds. **Mainly for rivals and bosses.** Badniks only get the milder ones (marked "badnik ok"). Each one is visible on the info box.

| Counter trait | Effect | Counters | Badnik ok |
|---|---|---|---|
| Lock-On | Can't be dodged; its attacks never miss | Sonic, Speed set, Air Shoes | yes |
| Hardening | Every hit on it gives it DEF +1 | Knuckle Punch, Homing Attack's double hit, multi-hit | yes |
| Steady | Can't be stunned or frozen | Tails (Glove Punch), Thunder Shield | yes |
| Quick | Always goes first | Speed advantage | yes |
| Crit Armor | Immune to crits | Amy, Hammer Gloves, Power set | |
| Null Field | At the start of its turn, every raised stat of yours goes down by 1 | Knuckles (Guardian), Amy (Lucky Swing), stage stacking | |
| Boost Jammer | While it lives, your moves cost 1 Boost more (not the basic Attack) | Boost-heavy turns | |
| Anti-Heal | Heals on your team are halved while it lives | Cream, heal items | |
| Enrage | Below 50% HP: ATK +2 and it acts twice | "chip it down slowly" play | |

The existing traits (Hard Shell, Spikes, Mirror Shine, Ring Thief, Bomb Toss, Charge, Piggy Bank) stay.

## 4. Stats and scaling

- Badniks get more HP, ATK and above all **SPD**, so a normal foe goes first more often. Sonic's speed should feel like an advantage, not a guarantee.
- Zone scaling starts from zone 2 instead of zone 3, and grows faster. Zone 1 stays as it is.
- Numbers for the sim to try:

| Setting | Now | Try |
|---|---|---|
| Badnik HP | x1.3 | x1.6 - x2.0 |
| Badnik ATK | x1.5 | x1.6 - x1.9 |
| Badnik SPD | x1 | x1.2 - x1.4 |
| Zone scaling | +8% per zone from zone 3 | +10-12% per zone from zone 2 |

## 5. The walls

**Rivals (wave 5 of every zone).** Always a rival, never a badnik.

- From zone 2: 3 shields instead of 2, level +2 above your team, the real AI, their rival trait plus a counter trait. The first rival (zone 1) stays milder.
- Rouge and Shadow join the rival pool. On rival waves there is a small chance that Shadow (later Rouge) is a boss instead.

**Zone bosses (wave 10 / 30 / 50 / 70).** Every zone boss has its own pattern and two counter traits. The zone effect can play a part in the fight.

**Main bosses** stay Eggman (sometimes Shadow) for now, with a better AI. More Eggman robots come later.

## Healing

Harder hits with the same heals become a death spiral. The bag stays small (2 slots), but:

- The patch-up after zone bosses (to 50%) and the full heal after main bosses stay.
- Heal prices in the shop are checked again in the sim.
- Rest stops come with route forks later; events can heal too.

## Tuning with the sim

The sim (`sim/`) has to learn the new badniks, bosses, patterns and counter traits first. Then:

- run experiments for the numbers in section 4, until the table under "Goal" is reached;
- measure per run: turns and HP per fight type, and **where runs end** (normal wave, rival, zone boss, main boss);
- once relics exist, add a policy that picks relics, to find broken combos.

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
