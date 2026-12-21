# Move upgrades

**Status (Dec 2026): approved by Duncan, and all of them are in the game (✔).** Codes (S1a, ...) are there to talk about them. Numbers are tuned with the sim (see [Every upgrade is an upgrade](#every-upgrade-is-an-upgrade)). The other rewards are in [rewards.md](rewards.md).

## Goal

You slowly build your own version of each character, so two runs with the same team play differently. Rewards are choices about your build, not "half damage next wave".

## How move upgrades work

- Every character has 4 slots: Attack, move 1, move 2, ultimate. Every slot has 2-3 alternatives.
- Taking one **replaces** the move in that slot. One slot holds one move.
- Rough roles: **more damage**, **more utility**, **plays different**. Carries like Amy and Shadow get ways to help the team, supports like Tails and Cream get ways to carry.
- Every alternative still feeds the passive and the ultimate of that character.
- Only offered for characters in your party. The card shows the old and the new move side by side.
- Rarity: Attack = uncommon, moves = rare, ultimates = super rare.
- **Where you get them (since 19 Dec 2026): the training in the Sonic Factory** (`src/data/training.ts`, `src/scenes/training.ts`, design in [shop.md](shop.md)).
  - You pick the character, the slot and the move, and pay a fixed price in rings: Attack 260, Move 1 300, Move 2 450 and an ultimate 800 (Duncan, 19 Dec 2026; the first version grew with the wave).
  - A move you had before is free to take back.
  - Ultimates open at level 25 (Duncan, 21 Dec 2026, was 30).
  - Training Tickets (green, an Attack), Move Tickets (purple, Move 1 or Move 2, since 21 Dec 2026) and Golden Tickets (the ultimate) come from rewards and zone bosses; wave 50 gives a Golden Ticket.
- **Before that:** moves were reward cards (one random move for a random teammate), and after a zone boss you picked 1 of 3 (wave 50: ultimates). Both are gone.
- Rivals and Emerl keep their fixed kits.
- **Animations, per character:** Sonic is done (all 10 moves, Dec 2026): official sprites from Sonic Battle and Advance 1-3, in `src/scenes/sonicBasics.ts` (his four base moves), `sonicMoves.ts` and `superSonic.ts`, atlas `sonicfx` (`tools/build_sonic_moves.py`). Tails is done too (all 13 moves, Dec 2026): `src/scenes/tailsMoves.ts`, atlas `tailsfx` (`tools/build_tails_moves.py`, helpers for the next characters in `tools/_moveatlas.py`). Everything comes from his own Sonic Battle set: the glove on a chain, the glove on a spring, the hand cannon, the big hand and the robot mice. Amy is done too (all 15 moves, Dec 2026): `src/scenes/amyMoves.ts`, atlas `amyfx` (`tools/build_amy_moves.py`), with sprites from Sonic Battle, Advance 2 and Advance 3; only the small playing cards are drawn. Helpers that every character can use (afterimages, stars, dimming) are in `src/scenes/moveFx.ts`. Shadow is done as well (all 14 moves, Dec 2026): `src/scenes/chaosMoves.ts` and `superShadow.ts` (his ultimates and the Super Shadow form), atlas `shadowkit` (`tools/build_shadow_moves.py`), from his Sonic Battle set and the Super Shadow battle style of the Pixeltendo project. His clock, the rift, the dome of Chaos Blast and the Inhibitor Rings are drawn in code. Emerl copying Shadow still uses `shadowMoves.ts`. Knuckles (all 14 moves) and Cream (all 14 moves) are done too: `src/scenes/knucklesMoves.ts` and `creamMoves.ts`, atlases `knuxkit` and `creamkit` (`tools/build_knuckles_moves.py`, `tools/build_cream_moves.py`), from their Sonic Battle and Advance 3 sets, with the Chao in four colours. Drawn in code: the spikes, the cracks in the ground, the hearts and notes, the moon, the rainbow, and the halo and wings of the Guardian Chao. When Super Sonic or Super Shadow change back, the 7 Chaos Emeralds fly out of them (`scatterEmeralds` in `superSonic.ts`). A KO in their Super form has its own scene (`superKO` in `superTurns.ts`): the gold breaks out of them and they fall as their normal self. Super Sonic's transformation follows the true ending of Advance 2 (emeralds, white blink, the big artwork), then he flashes across the screen three times and his afterimages snap together. Super Dash looks different every turn (`src/scenes/superTurns.ts`, atlas `superkit`, `tools/build_super_moves.py`, fan sprites by Joe T.E., who must stay in the credits): turn 1 a combo, Chaos Field and Flare Burst, turn 2 a tornado, three bombs and Bomb Kick, turn 3 the afterimages and the laser. Super Combo also ends with the big laser (`superLaser`). Record new ones with `tools/record_moves.mjs` and `tools/moves_overview.py`.
- **The Super forms go to space (Dec 2026):** every turn of Super Dash (Super Sonic) and Chaos Nightmare (Super Shadow) is a trip through the clouds, and from there into space, with the sky of the zone you are in (`src/scenes/voyage.ts`). Super Sonic: a comet around the Earth, then a tornado with bombs above the clouds, then the eight dashes and his big laser in space (the laser itself is unchanged, it is Duncan's favourite). Super Shadow: a buzz saw from the clouds, then six Shadows and frozen spears under the Earth, then Chaos Blast, seen from space. If he misses, or hits a second target, you see the short version on the ground.
- A `*` means the move needs a new rule in the engine; the others only need numbers.

### Sonic

Faster = more damage and dodging. Ultimate: SPD +3 and 2 sure dodges.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| S1a ✔ | Attack (uncommon) | **Quick Step** | more utility | 40 power, always goes first, SPD +1, +1 Boost. |
| S1b ✔ | Attack (uncommon) | **Bounce Attack** | plays different | 50 power, +1 Boost. If Sonic dodged since his last turn: 2x damage. * |
| S2a ✔ | Homing Attack (rare) | **Homing Chain** | more damage | 1 Boost. Like Homing Attack (first, SPD +1, 40-80 power by speed), but every hit has a 60% chance of another (max 4). * |
| S2b ✔ | Homing Attack (rare) | **Blue Tornado** | plays different | 1 Boost. A full Homing Attack, and SPD -1 for the enemy: the gap grows twice as fast. |
| S2c ✔ | Homing Attack (rare) | **Homing Mark** | more utility | 1 Boost. A full Homing Attack, and it marks the enemy: your team's next attack on it (his own too) does +40%. * |
| S3a ✔ | Light Speed Combo (rare) | **Mirage Dash** | more utility | 2 Boost. 70 power. The enemy's next attack on Sonic misses. |
| S3b ✔ | Light Speed Combo (rare) | **Sonic Wind** | more utility | 2 Boost. A full Light Speed Combo (50-150 power by speed), and it blows away all stat raises of the enemy. * |
| S3c ✔ | Light Speed Combo (rare) | **Baton Dash** | more utility | 2 Boost. A full Light Speed Combo, then Sonic swaps out and hands his stat raises to the teammate. * |
| S4a ✔ | Super Combo (super rare) | **Super Sonic** | plays different | No damage, but he transforms for 3 turns and gets an extra turn right away. Always crits, a flat 70% chance to dodge (was 50% until 19 Dec 2026; his passive doesn't add up with it, the Speed Set's +15% does), SPD +2 and ATK +1 now and after every turn. He only has Super Dash: 80 power, then 100, then 150, free, never misses. The form goes on over waves, but switching, a KO or a new zone ends it. * |
| S4b ✔ | Super Combo (super rare) | **Super Tempo** | plays different | 120 power, SPD +2, +2 Boost, and Sonic gets another turn right away. * |

### Tails

Every hit lowers a random enemy stat. Ultimate: DEF down, or 2x below half HP.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| T1a ✔ | Attack (uncommon) | **Twin Tails** | plays different | Hits twice for 18 power, +1 Boost. Two hits = two lowered stats. |
| T1b ✔ | Attack (uncommon) | **Spare Battery** | more utility | 40 power, +1 Boost for Tails and +1 for a random benched teammate (who still has room), also on a miss. * |
| T2a ✔ | Copter Dive (rare) | **Copter Drill** | more damage | 1 Boost. 80 power, first, +20 for every stat step the enemy is down (max +160). |
| T2b ✔ | Copter Dive (rare) | **Air Lift** | more utility | 1 Boost. 50 power, first, 2x on a lowered enemy (like Copter Dive). Tails swaps out; the teammate comes in with SPD +1. |
| T3a ✔ | Glove Punch (rare) | **Power Glove** | more damage | 2 Boost. 120 power. No stun, and Tails stays in. |
| T3b ✔ | Glove Punch (rare) | **Dummy Ring** | more utility | 2 Boost. 70 power, 100% stun for 1 turn (once per fight). Tails stays in. |
| T3c ✔ | Glove Punch (rare) | **Magic Hand** | plays different | 3 Boost. 50 power. Tails swaps out right away, like with Glove Punch, and takes all stat raises of the enemy with him for the teammate who comes in. * |
| T4a ✔ | Thunder Shoot (super rare) | **Thunder Cannon** | more damage | 150 power, 2x below half HP. No DEF drop. |
| T4b ✔ | Thunder Shoot (super rare) | **Thunder Field** | more utility | 80 power, 2x below half HP. For 4 turns (SHK) the enemy loses a random stat at the end of every turn and cannot raise any, not even by a shield break. Hits both enemies. * |

### Knuckles

ATK +1 for every hit he lands or takes, and he hits back. Ultimate scales with ATK.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| K1a ✔ | Attack (uncommon) | **One-Two** | plays different | Hits twice for 18 power, +1 Boost. Two hits = ATK +2. |
| K1b ✔ | Attack (uncommon) | **Iron Jab** | more utility | 30 power, +1 Boost, DEF +1 (up to +3). |
| K2a ✔ | Guard (rare) | **Tag Guard** | more utility | Duncan's idea. 2 Boost. Blocks and counters like Guard, then Knuckles swaps out; the teammate gets a free hit with a random move. * |
| K2b ✔ | Guard (rare) | **Spike Guard** | more damage | 2 Boost. Takes 35% of the hit instead of none, but counters with 150 power. * |
| K2c ✔ | Guard (rare) | **Team Guard** | more utility | 3 Boost. Blocks the next 2 hits on your team, also after a switch. Only his small counter, no hard one. * |
| K3a ✔ | Knuckle Punch (rare) | **Megaton Hook** | more damage | 3 Boost. One punch of 100 power, first, ignores DEF raises. |
| K3b ✔ | Knuckle Punch (rare) | **Deep Impact** | more utility | 3 Boost. 20 power x2-5, first. Every hit has a 50% chance of DEF -1. * |
| K3c ✔ | Knuckle Punch (rare) | **Treasure Dig** | plays different | 2 Boost. 80 power, first. If it KOs the enemy: a bag of rings (was 2x rings from the wave, until 19 Dec 2026). * |
| K4a ✔ | Maximum Heat (super rare) | **Instant Heat** | plays different | No charge turn. 80 power +20 per ATK raise. |
| K4b ✔ | Maximum Heat (super rare) | **Shared Heat** | more utility | A full Maximum Heat (100 power, +25 per ATK raise), and his ATK raises go to the next teammate who comes in (max +4). * |

### Amy

ATK raises = crits (ATK +2 is 100%). Keeps her ATK when she switches. Ultimate costs 50% HP.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| A1a ✔ | Attack (uncommon) | **Heart Throb** | more utility | 45 power, +1 Boost. 20% chance the enemy flinches. |
| A1b ✔ | Attack (uncommon) | **Lucky Card** | plays different | 35 power, +1 Boost. Draws a card: ATK +1, heal 10%, or +2 Boost. Never one she cannot use (no heal at full HP, no ATK at +6), and also on a miss. * |
| A2a ✔ | Piko Hammer (rare) | **Heavy Hammer** | more damage | Duncan's idea. 2 Boost. 80 power, ATK +2: guaranteed crits after one swing. |
| A2b ✔ | Piko Hammer (rare) | **Cheer Hammer** | more utility | 1 Boost. 60 power. ATK +1 for Amy, and a gift box next to her: the next teammate who comes in this fight gets ATK +1 too (max +2). In a duo her partner gets it right away. * |
| A2c ✔ | Piko Hammer (rare) | **Rose Barrage** | plays different | 1 Boost. Hits 3 times for 22 power, every hit can crit. ATK +1 after the first hit. |
| A3a ✔ | Hammer Twirl (rare) | **Hammer Storm** | more damage | 2 Boost. 120 power, heals 20%. A crit gives 1 Boost back. * |
| A3b ✔ | Hammer Twirl (rare) | **Team Twirl** | more utility | 2 Boost. 80 power, heals the whole team 20%. * |
| A3c ✔ | Hammer Twirl (rare) | **Dizzy Twirl** | more utility | 2 Boost. 90 power, heals 20%, 50% chance to stun for 1 turn (once per fight). |
| A3d ✔ | Hammer Twirl (rare) | **Rising Twirl** | plays different | 2 Boost. 80 power, ATK +1, heals 10%. |
| A4a ✔ | Tornado Hammer (super rare) | **Rose Typhoon** | more utility | 100 power, always crits, 2x at ATK +2, hits both enemies and lowers their DEF by 3. Costs no HP. |
| A4b ✔ | Tornado Hammer (super rare) | **All In** | more damage | 180 power, crits, 2x at ATK +2. Leaves Amy at 1 HP; a KO heals her 50%. * |

### Cream

Heals the team at the start of waves. Ultimate: full heal, revive, team +50% damage.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| C1a ✔ | Attack (uncommon) | **Flower Toss** | more utility | 40 power, +1 Boost, heals the most hurt teammate 8%, bench too. * |
| C1b ✔ | Attack (uncommon) | **Ear Whip** | more damage | 60 power, +1 Boost. |
| C2a ✔ | Chao Attack (rare) | **Cheese Missile** | more damage | 1 Boost. 45 power, ATK -1, +10 power for every time Cream healed someone this zone (max +100). * |
| C2b ✔ | Chao Attack (rare) | **Chao Swarm** | plays different | 1 Boost. Hits 3 times for 22 power, every hit lowers a random stat 50% of the time. * |
| C2c ✔ | Chao Attack (rare) | **Lullaby** | more utility | 1 Boost. 45 power, ATK -1. The enemy's next attack does half damage. * |
| C3a ✔ | Chao Cheer (rare) | **Pep Rally** | more utility | 3 Boost. Heals 20% and gives a teammate 4 Boost: ready for an ultimate. |
| C3b ✔ | Chao Cheer (rare) | **Brave Cheer** | plays different | 2 Boost. Heals 30%, ATK +1 and DEF +1 for who you pick. * |
| C3c ✔ | Chao Cheer (rare) | **Big Hug** | more utility | 2 Boost. Heals 45% and gives 1 Boost. Whatever is too much becomes a shield (max half of max HP, lasts until the next zone). * |
| C4a ✔ | Chao Blessing (super rare) | **Chao Army** | more damage | 180 power, hits both enemies. Heals the whole team 40%, and zone effects stop for 3 turns. No revive. * |
| C4b ✔ | Chao Blessing (super rare) | **Guardian Chao** | more utility | Full heal. For 5 turns: half damage for the team, and every teammate survives one KO with 1 HP. No revive, no damage bonus. * |

### Shadow

KOs give Boost and free Chaos Controls. Ultimate spends all his Boost.

| Code | Replaces | New move | Role | Effect |
|---|---|---|---|---|
| Sh1a ✔ | Attack (uncommon) | **Chaos Upper** | more damage | 60 power, +2 Boost. |
| Sh1b ✔ | Attack (uncommon) | **Chaos Drain** | more utility | 40 power, +2 Boost, heals Shadow for 30% of the damage. |
| Sh2a ✔ | Chaos Boost (rare) | **Blood Chaos** | more damage | Full Boost and ATK +2, but costs 10% of his HP. |
| Sh2b ✔ | Chaos Boost (rare) | **Shared Chaos** | more utility | +3 to 6 Boost for Shadow (like Chaos Boost), and +2 for everyone else on the team, bench too. * |
| Sh2c ✔ | Chaos Boost (rare) | **Chaos Focus** | plays different | +4 to 6 Boost. His next attack always crits. * |
| Sh3a ✔ | Chaos Control (rare) | **Chaos Spear** | plays different | 2 Boost. 100 power, DEF -2 on the enemy. Also free after a KO. |
| Sh3b ✔ | Chaos Control (rare) | **Chaos Snap** | more utility | 4 Boost. 140 power. The enemy loses its next turn (once per fight). Also free after a KO. |
| Sh3c ✔ | Chaos Control (rare) | **Chaos Rift** | more utility | 3 Boost. 120 power, then he swaps out. The team's next attack on this enemy does +40%. Also free after a KO. * |
| Sh4a ✔ | Super Barrage (super rare) | **Chaos Rampage** | more damage | 150 power, always crits, free again after a KO (max 2 times). 3 turns Super: 100% crit, but he takes 2x damage. |
| Sh4b ✔ | Super Barrage (super rare) | **Super Shadow** | plays different | Transforms for 3 turns and gets an extra turn right away. Always crits, a flat 70% chance to dodge (was 50% until 19 Dec 2026; the Speed Set adds +15%), ATK +2 now and after every turn. He only has Chaos Nightmare: 80 power, then 100, then 150, free, never misses. A berserk mode. The form goes on over waves, but switching, a KO or a new zone ends it. * |

## Moves and relics of the same type

Sonic and Shadow are Speed, Tails and Cream are Fly, Knuckles and Amy are Power. A new move should make a relic of that type better, and the other way around.

| Type | Relic | Moves that like it |
|---|---|---|
| Speed | Bounce Bracelet (+1 Boost per dodge) | Mirage Dash (a sure dodge), Super Sonic and Super Shadow |
| Speed | Chili Dog (Sonic counters when he dodges) | Mirage Dash: the dodge becomes an 80 power hit |
| Speed | Air Shoes (+5% crit per SPD raise) | Blue Tornado, Super Tempo |
| Speed | Speed Shoes (first attack goes first) | Light Speed moves and Chaos Spear, which have no priority |
| Fly | Rhythm Badge (30% per hit: enemy stat -1) | Twin Tails and Chao Swarm (more hits), Copter Drill (+20 power per step) |
| Fly | Air Necklace (chances x1.5) | Chao Swarm, and for teammates Dizzy Twirl (40% > 60%) and Heart Throb (20% > 30%) |
| Fly | Mystic Melody, Glove Spring | Air Lift and Magic Hand: Tails as a switch specialist |
| Fly | Jet Anklet, Healing Ring | Flower Toss, Big Hug, Chao Army |
| Power | Hammer Gloves (+10% on crits and multi-hits) | One-Two, Deep Impact, Rose Barrage |
| Power | Warrior Feather (crits heal 10%) | Rose Barrage: up to 3 crits in one move |
| Power | Life Belt (+1% DMG per HP change) | Rising Twirl, Team Twirl, All In, Spike Guard |
| Power | Flame Ring (+20% DMG, costs HP) | Chaos Drain and Rising Twirl heal it back |

## Every upgrade is an upgrade

Decided with Duncan (Dec 2026), after the first version had about 15 moves that were worse than the move they replaced.

1. **Keep the engine.** A new move keeps what the passive needs from that slot: Amy's hammer raises ATK, Sonic's homing move goes first and raises SPD, Copter Dive rewards lowered stats, a new Attack gives as much Boost as the old one.
2. **Never worse for everyone.** It is at least worth the old move, plus one thing the old move cannot do.
3. **Luck is which one you get, not whether it is any good.** You only see about 3 rare move cards and 9 Attack cards in 50 waves, each for a random teammate, so a dud hurts twice.
4. **Risk is fine, weak is not.** All In, Blood Chaos and Chaos Rampage may cost something, if the payoff is big.

If something turns out to be broken we nerf it later. Strongest in the sim: Team Guard (+5.5 waves, already without a hard counter), Iron Jab (already capped at DEF +3), Megaton Hook, Treasure Dig, Lucky Card and Heavy Hammer. Cream's three ultimates are equally strong in runs that get past wave 50 (about 25% of those win). Whole runs with every card in the pool: wave 42 on average, 7% win (goal 5-10%).

## Build order

1. ✔ Engine: a character can hold replaced moves (save, sim, HUD, summary), plus the New Move screen.
2. ✔ The upgrades that only need numbers or a tiny rule.
3. ✔ The new normal rewards.
4. ✔ The upgrades that need new rules (`*`).
5. ✔ Super Sonic (`FORMS` in fighters.ts). ✔ Super Shadow uses the same system.
6. ✔ Own animations, per character: Sonic, Tails, Amy, Shadow, Knuckles and Cream.
7. ✔ Balance with the sim; by hand goes on after feedback.

## Ideas: other ways to get moves (brainstorm, 18 Dec 2026)

**Status:** Duncan chose **idea 2** (18 Dec): you buy moves in a training in the Sonic Factory, and moves leave the reward pool. They are expensive, and the price scales with the slot. Built on 19 Dec 2026, with a fixed price per slot: [shop.md](shop.md#the-training-in-the-pipe-decided-by-duncan-18-dec-2026).

**What we know about the current system:** an upgrade card is one fixed, random move for a random teammate. In 50 waves you only see about 3 rare move cards and 9 Attack cards. They compete with heals and relics. You can't aim for the build you want.

1. **You pick who gets it.** A move card opens 1 of 3, one per teammate, like after a zone boss.
   - Small change, same pace, less luck.
2. **Training in the Sonic Factory.** Every 10 waves, in the pipe, you buy the upgrade you want for rings: character, slot, alternative.
   - Moves become a plan, not a lottery.
   - It fits the shop question (see [shop.md](shop.md)).
3. **Moves by level, like Pokémon.** At set levels (for example 10, 20, 30) a character can learn one of its alternatives; you keep the old move or swap.
   - Clear progress.
   - Less variety between runs, unless the offer is random.
4. **Mastery.** A move gets stronger the more you use it (Polish on its own), and a mastered move opens its alternatives.
   - Your play style decides your build.
5. **Learn from rivals.** Beat a rival and you may take one of their moves, in a slot or as a fifth move. This is the old "Fifth Slot" idea.

**Claude's suggestion:** 1 now; it is small and takes away the worst luck. Then 2, together with the Factory shop, so every Factory visit is the moment you shape your team. 4 is a nice extra for later.
