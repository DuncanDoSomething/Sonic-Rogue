# Duo battles

Design for 2-vs-2 battles. Status: **designed, nothing built yet**. The numbers are first guesses for the simulation to check.

## In short

Sometimes a wave is a duo battle: two of your team on the field against two foes, like double battles in Pokémon. Every pair of characters has its own **team move**: a combo attack that both of them do together.

## When

| Kind | When | What |
|---|---|---|
| Random duo | Normal waves from wave 2 (wave 1 is always 1 vs 1). The chance grows from 10% at wave 2 to 30% at wave 90 | Two badniks from the zone |
| Never | Rivals, elites, the tutorial | Rival fights stay 1 vs 1 |
| Never (for now) | Zone bosses, Eggman/Shadow, Super Egg Robo Z | Bosses stay 1 vs 1. Duo bosses (e.g. Eggman with an Egg Robo) may come later, once duos are built and balanced |

A duo only happens when you have at least 2 teammates who can fight. With one left standing it's a normal wave.

The "Eggman Alarm" reward could get a sister: a monitor that makes the next wave a duo (more EXP and rings).

## The field

- **Your side:** the first two of your team (the leader and the partner). The team stays at 3, so the third is the whole bench.
- **Their side:** two foes. Each one has **75% of its normal HP**, so a duo isn't twice as long as a normal wave. EXP and rings: the first foe in full, the second **25%** (full EXP for both made the game far too easy, see the simulation below).
- **Switching:** Party swaps one of your two with the bench and costs that character's turn. Before a duo wave you choose which two start (like the free switch before a wave now).
- **KO:** if one of yours goes down, the bench comes in. With an empty bench, you fight on with one.

## A turn

1. For each of your two: pick a move, then a target (foe left or right; heals pick a teammate).
2. The foes each pick a move and a target.
3. All four act in order of priority, then speed.
4. Is the target already down? The move goes to the other foe.

Foes target mostly at random, with a preference for type advantage and low HP.

**Boost** stays per character. Getting hit still gives Boost.

## Team gauge

Team moves don't cost Boost: some characters need their Boost to do well, and spending it on a duo attack would feel bad. Instead there's a **team gauge**, shared by your whole team.

- It fills by **1 for every hit your duo lands or takes** (counters and multi-hit punches count per hit). Full at **12**.
- Full = the team move of the duo on the field is ready. You release it **whenever you like, as a free bonus**: it costs no turn, it goes off right away, and then both still pick their own move. Using it empties the gauge.
- It only fills in duo battles, and it **stays between duo battles** (and in the save), so a full gauge can open the next duo.
- It shows only in duo battles, between the two HP boxes of your side.

Rough count: a round in a duo is about 4 hits (2 yours, 2 theirs), so about one team move every 3 rounds, or about every other duo battle.

## Kits in duos

Most moves work the same. Some get a duo twist, so the characters feel different side by side:

| Who | In a duo |
|---|---|
| Sonic | Homing Attack's second hit can go to the other foe. |
| Tails | Glove Punch swaps him with the bench (no bench = no swap). Sabotage works on whoever he hits. |
| Knuckles | **Guard also catches a hit aimed at his partner** and counters it. A real bodyguard. |
| Cream | Chao Cheer can already heal a teammate. Chao Care heals the whole team, bench included. |
| Amy | Unchanged: she hits hard. |
| Shadow | Chaos Control's free use after a KO counts both foes, so a duo is great for him. |

While a hero attacks, the HP cards of the foes are see-through (they hang in front of the action); they come back at the moment the hit lands.

Ultimates that hit **both foes**: Super Combo (Sonic) and Thunder Shoot (Tails). The others hit one target, or help the team (Chao Blessing).

## Team moves

Every pair has its own team move. It is available right away (no unlock), needs a **full team gauge**, and is a **free bonus**: it costs no turn. It can only be used in a duo battle, and only when both are on the field.

There are 15 pairs. Three kinds, so the pairs feel different:

- **Blast:** hits both foes.
- **Finisher:** one very hard hit on one foe.
- **Support:** heals, shields or buffs, plus a hit.

| Pair | Team move | Kind | Effect (draft) |
|---|---|---|---|
| Sonic + Tails | Tornado Toss | Blast | Tails throws Sonic, who homes in on both foes. 70 power each. |
| Sonic + Knuckles | Double Spin Dash | Finisher | Two spin dashes at the same time. 160 power, ignores DEF boosts. |
| Sonic + Amy | Hammer Launch | Finisher | Amy's hammer launches Sonic. 140 power, always crits. |
| Sonic + Cream | Cheese Dash | Support | Cheese heals both 20%, then Sonic dashes in. 80 power. |
| Sonic + Shadow | Rival Rush | Blast | Blue and black, hit after hit. 80 power each, the foes' DEF -1. |
| Tails + Knuckles | Sky Drop | Finisher | Tails flies Knuckles up, Knuckles meteor-dives. 150 power. |
| Tails + Amy | Copter Hammer | Blast | Amy rides along and hammers down from above. 70 each, 30% stun. |
| Tails + Cream | Flight Formation | Support | Both foes ACC -1, and both teammates heal 15%. |
| Tails + Shadow | Thunder Spear | Finisher | Tails charges a chaos spear with lightning. 130 power, lowers the foe's DEF by 1. |
| Knuckles + Amy | Power Smash | Finisher | Fist and hammer at once. 170 power, recoil 15% for both. |
| Knuckles + Cream | Guardian Cheer | Support | Shield on both (next hit half damage), Knuckles ATK +2. |
| Knuckles + Shadow | Chaos Meteor | Blast | Knuckles slams, Shadow freezes time. 75 each, both foes skip 1 turn (once per fight). |
| Amy + Cream | Friendship Heart | Support | Heals both 30%, and the team does 25% more damage for 3 turns. |
| Amy + Shadow | Chaos Hammer | Finisher | Shadow holds the foe in place, Amy swings. 150 power, crit doubles like Tornado Hammer. |
| Cream + Shadow | Chao Control | Support | Chaos energy and Chao: both teammates +3 Boost, the foes SPD -1. |

Power is a first guess; the simulation decides.

## HUD

![Duo battle HUD mockup](duo-hud.png)

- **Both sides on one big platform:** your two on the left (the leader a bit further back), the two foes on the right.
- **Foes:** two compact boxes top-left (name, level, type, HP bar).
- **Your side:** two compact boxes bottom-right (head, name, level, HP, Boost, HP numbers). The big Advance 3 portraits don't fit in a duo.
- **Team gauge:** a strip right above your two boxes, 10 gold blocks.
- **Choosing a target:** a gold ring pulses under the target's feet and an arrow points at it from the left, well away from the bag slots top-right. The text box says what you're aiming ("Homing Attack: which foe?").
- **Later (polish):** a small zoom towards the character whose turn it is.

## What changes elsewhere

- **Simulation:** the sim must play duo waves too before we can balance team moves.
- **Tips:** a first-time tip for duo battles and one for team moves.
- **Run summary:** team moves used.

## Decided

- **Team size stays at 3.** In a duo the bench is one character, so switching and KOs are tighter choices.
- **Random duos grow with the run:** 10% at wave 2 up to 30% at wave 90. Wave 1 is always 1 vs 1.
- **Team moves are available right away** for every pair.
- **Team moves use a separate team gauge**, not Boost: +1 per hit landed or taken, full at 12, kept between duo battles.
- **Team moves are a free bonus:** they cost no turn and you release them whenever you like.
- **Duo bosses: later**, after duos with badniks and rivals are built and balanced.
- **Duo rewards:** the second foe gives 25% of its EXP and rings. That keeps the difficulty where it is now.
- **Rival fights stay 1 vs 1.** No duo rivals.

- **HUD:** layout A, see the mockup above.

## Simulation, first pass (9 December)

The sim plays duo waves now (`sim/engine.ts`, data in `src/data/duo.ts`): random duos, the team gauge, all 15 team moves, Guard covering the partner, Homing Attack's second hit on the other foe, Super Combo and Thunder Shoot hitting both foes, and Glove Punch swapping with the bench. 1,000 runs per team (20,000 runs) per line:

| Version | Mean wave | Wins classic | Spread | Duo battles won | Team moves per duo |
|---|---|---|---|---|---|
| No duos (live now) | 63.2 | 10.1% | 11.1 | | |
| Duos, 2nd foe gives full EXP and rings | 71.6 | 23.6% | 16.2 | 96.9% | 0.58 |
| Duos, 2nd foe gives 50% | 66.1 | 14.3% | 15.3 | 96.7% | 0.59 |
| Duos, 2nd foe gives 25% | 63.2 | 10.1% | 14.2 | 96.5% | 0.59 |
| Duos, 2nd foe gives nothing | 60.1 | 7.4% | 13.0 | 96.4% | 0.59 |

- **EXP is the big lever.** Two foes with full EXP makes the team about 5 levels higher by wave 90, and the game much easier.
- **A duo is about twice as heavy as a normal wave** (14% HP lost against 7%), and about 9% of runs end in one.
- **Team moves that cost both turns hardly changed the outcome**, even at 2x power. So they became a free bonus instead (below).
- **Cream gets stronger in duos** (Chao Care at full strength when she is one of the two on the field, Chao Cheer on her partner), **Amy weaker**.

### Team moves as a free bonus

Team moves cost no turn: they go off at the start of the round, and both still attack. With the 25% duo reward:

| Version | Mean wave | Wins classic | Spread | Team moves per duo |
|---|---|---|---|---|
| No duos (live now) | 63.2 | 10.1% | 11.1 | |
| Duos, no team moves | 64.0 | 10.9% | 14.2 | 0 |
| **Duos, free team moves, gauge 10** | 65.7 | 13.5% | 15.2 | 0.58 |
| **Gauge 12 (chosen)** | 65.7 | 13.5% | 15.4 | 0.49 |
| Gauge 14 | 65.4 | 12.8% | 15.0 | 0.43 |
| Gauge 20 | 65.1 | 12.1% | 14.9 | 0.31 |
| Team moves at 1.5x power | 66.0 | 13.9% | 15.6 | 0.56 |

- Free team moves make the game a little easier (about 2 waves), and duo battles shorter and safer (lost in a duo: 8% → 6% of runs).
- Their power hardly matters for the outcome, so it can be tuned for feel.
- A slower gauge is the lever if it gets too easy.

## Build status

**Built (branch `duo-battles`):** random duo waves, both sides on one big platform, the compact boxes and the team gauge, choosing a move and then a target for each of your two, everything acting in order of priority and speed, Guard covering the partner, Super Combo and Thunder Shoot hitting both foes, Glove Punch swapping with the bench, KOs (the bench comes in, or you fight on with one), winning with 25% extra from the second foe, and team moves as a free bonus (Team in the command menu, with a generic animation for now). Test mode: key 0 makes the next wave a duo.

**Still to do:**
1. An own animation for each of the 15 team moves.
2. Tips the first time you meet a duo battle and a team move.
3. Smooth transitions between the 1 vs 1 and the duo layout (platforms, sprites).

Done since: unit and e2e tests, the picker highlight (a small zoom, the other one dimmed, a gold outline on the box), the charge warning above every foe, a type hint when you pick a target, shields on both heroes, both heroes cheering, and the partner staying on the field between back-to-back duos.
