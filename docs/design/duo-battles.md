# Duo battles

Design for 2-vs-2 battles. Status: **designed, nothing built yet**. The numbers are first guesses for the simulation to check.

## In short

Sometimes a wave is a duo battle: two of your team on the field against two enemies, like double battles in Pokémon. Every pair of characters has its own **team move**: a combo attack that both of them do together.

## When

| Kind | When | What |
|---|---|---|
| Random duo | Normal waves from wave 2 (wave 1 is always 1 vs 1). The chance grows from 10% at wave 2 to 30% at wave 90 | Two badniks from the zone |
| Never | Rivals, elites, the tutorial | Rival fights stay 1 vs 1 |
| Always | Wave 20, the Egg Hammer Tank II (since 21 Dec 2026) | A 2 vs 2 boss: the hammer and the tank ([mechanics.md](mechanics.md#machines-with-their-own-rule)). It has the rank and the rewards of a boss, and you can also fight it with one hero left. Its hammer hits both your heroes in one swing; Guard steps in front and stops it for both |
| Never (for now) | Other zone bosses, Eggman/Shadow, Super Egg Robo Z | These bosses stay 1 vs 1 |
| Something else | Wave 90, the two fists of the Hyper Eggrobo (since 26 Dec 2026) | One hero against two enemies, one on each side. No partner, no second set of commands and no free team move: you fight like in a 1 vs 1 and turn around for free ([mechanics.md](mechanics.md#11-rivals-emerl-and-bosses)). Moves that hit both enemies hit both fists, and so does Shadow's Chaos Spear |

A duo only happens when you have at least 2 teammates who can fight. With one left standing it's a normal wave.

The "Eggman Alarm" reward could get a sister: a monitor that makes the next wave a duo (more EXP and rings).

## The field

- **Your side:** the first two of your team (the leader and the partner). The team stays at 3, so the third is the whole bench.
- **Their side:** two enemies. Each one has **75% of its normal HP**, so a duo isn't twice as long as a normal wave. EXP and rings: the first enemy in full, the second **25%** (full EXP for both made the game far too easy, see the simulation below).
- **Switching:** Party swaps one of your two with the bench and costs that character's turn. Before a duo wave you choose which two start (like the free switch before a wave now). The boss of wave 20 is a 2 vs 2 as well: if wave 19 was one too, you still get to pick again who fights him (22 Dec 2026).
- **KO:** if one of yours goes down, the bench comes in. With an empty bench, you fight on with one.

## A turn

1. For each of your two: pick a move, then a target (enemy left or right; heals pick a teammate).
2. The enemies each pick a move and a target.
3. All four act in order of priority, then speed.
4. Is the target already down? The move goes to the other enemy.
5. Knuckles' Guard steps in front of his partner, but only for a real attack (22 Dec 2026). An enemy that charges, raises a stat or loses its turn does not make him jump.

Enemies target mostly at random, with a preference for type advantage and low HP.

**Boost** stays per character. Getting hit still gives Boost.

## Team gauge

Team moves don't cost Boost: some characters need their Boost to do well, and spending it on a duo attack would feel bad. They also **go straight through boss and rival shields** (Duncan, 19 Dec 2026, after a friend found it unsatisfying that a team ult sometimes did almost nothing): the whole hit lands and every shield it crosses breaks. If that makes them too strong, Duncan tunes it later. Instead there's a **team gauge**, shared by your whole team.

- It fills by **1 for every hit your duo lands or takes** (counters and multi-hit punches count per hit). Full at **12**.
- Full = the team move of the duo on the field is ready. You release it **whenever you like, as a free bonus**: it costs no turn, it goes off right away, and then both still pick their own move. Using it empties the gauge.
- It **stays between battles** (and in the save), so a full gauge can open the next duo or wait for a boss.

### In a solo battle

- The same gauge fills by **1 for every attack you do**. Getting hit gives nothing.
- When it is full, **Team** opens a pick screen: one card per teammate, with their duo art, the move and what it does. The teammate comes from the bench for the film and goes back afterwards.
- It **takes your turn** (after the film the enemy acts). As a free bonus it made the game far too easy: 13-16% wins instead of 7%. Taking the turn lands at about 10%, and you still see about 9 team moves per run.
- There is only one fighter on the field, so **all stat changes go to them**. HP and Boost go to both.
- Blasts (70-75 power on each enemy in a duo) put all their power on the one enemy: x1.6.
- The gauge sits between your HP box and the buttons, and shows as soon as you have a teammate.

Rough count: a round in a duo is about 4 hits (2 yours, 2 theirs), so about one team move every 3 rounds, or about every other duo battle.

## Kits in duos

Most moves work the same. Some get a duo twist, so the characters feel different side by side:

| Who | In a duo |
|---|---|
| Sonic | Homing Attack's second hit can go to the other enemy. |
| Tails | Glove Punch swaps him with the bench (no bench = no swap). Sabotage works on whoever he hits. |
| Knuckles | **Guard also catches a hit aimed at his partner** and counters it. A real bodyguard. |
| Cream | Chao Cheer can already heal a teammate. Chao Care heals the whole team, bench included. |
| Amy | Unchanged: she hits hard. |
| Shadow | Chaos Control's free use after a KO counts both enemies, so a duo is great for him. Chaos Spear: every hit also strikes the other enemy for 50% of the full hit, also the part past a KO (20 Dec 2026). |

While a hero attacks, the HP cards of the enemies are see-through (they hang in front of the action); they come back at the moment the hit lands.

Ultimates that hit **both enemies**: Super Combo (Sonic) and Thunder Shoot (Tails). The others hit one target, or help the team (Chao Blessing).

## Team moves

Every pair has its own team move. It is available right away (no unlock), needs a **full team gauge**, and is a **free bonus**: it costs no turn. It can only be used in a duo battle, and only when both are on the field.

There are 15 pairs. Three kinds, so the pairs feel different:

- **Blast:** hits both enemies.
- **Finisher:** one very hard hit on one enemy.
- **Support:** heals, shields or buffs, plus a hit.

Every team move has something of **both** characters: Sonic is speed and Boost, Tails sabotages and finds weak spots, Knuckles is strength and protection, Amy is crits and stuns, and Cream takes care of the team.

**Cream's part (Duncan, 20 Dec 2026):** a small heal alone was too weak, so you always picked another team move. In every team move with Cream, the heroes on the field now also do **50% more damage for 4 turns**, on top of her heal (`CREAM_BLESS` in `src/data/duo.ts`). Duncan said the damage could also replace the heal; for now she does both. A new damage bonus replaces the old one (they don't stack), and in a solo battle it is the hero you have on the field. The effect chip at the top shows it with Cream's head and the name of the team move.

| Pair | Team move | Kind | Power | First character | Second character |
|---|---|---|---|---|---|
| Sonic + Tails | Tornado Toss | Blast | 70 each | Team SPD +1 | Lowers a random stat of both enemies |
| Sonic + Knuckles | Double Spin Dash | Finisher | 160 | Sonic SPD +1 | Ignores DEF raises, Knuckles ATK +1 |
| Sonic + Amy | Hammer Launch | Finisher | 140 | Sonic dodges the next attack (he runs from her hug) | Always crits |
| Sonic + Cream | Cheese Dash | Support | 80 | Both +2 Boost | Heals both 20%, team +50% damage for 4 turns |
| Sonic + Silver | Psycho Pinball | Blast | 75 each | Sonic SPD +1 | Silver +3 debris |
| Tails + Silver | Scrap Cannon | Finisher | 140 | Finds the weak spot: the enemy's DEF -2 | Silver +3 debris |
| Knuckles + Silver | Meteor Punch | Finisher | 160 | Knuckles ATK +1 | Ignores DEF raises, Silver +3 debris |
| Amy + Silver | Home Run | Finisher | 130 | Always crits | Silver +3 debris |
| Cream + Silver | Flower Orbit | Support | - | Heals both 20%, team +50% damage for 4 turns | The next hit deals half damage, Silver +3 debris |
| Tails + Knuckles | Sky Drop | Finisher | 150 | Finds the weak spot: the enemy's DEF -2 | Knuckles ATK +1 |
| Tails + Amy | Copter Hammer | Blast | 70 each | Lowers a random stat of both enemies | 40% chance to stun each enemy |
| Tails + Cream | Flight Formation | Support | - | Both enemies' ACC -1, both +2 Boost | Heals both 15%, team +50% damage for 4 turns |
| Knuckles + Amy | Power Smash | Finisher | 170 | Knuckles ATK +1 | Amy ATK +1 (both lose 15% HP) |
| Knuckles + Cream | Guardian Cheer | Support | - | The next hit deals half damage, Knuckles ATK +2 | Heals both 15%, team +50% damage for 4 turns |
| Amy + Cream | Friendship Heart | Support | - | Both ATK +1 (was +25% team damage for 3 turns; Cream does that now, stronger) | Heals both 30%, team +50% damage for 4 turns |
| Sonic + Shadow | Lone Wolf | Blast | 75 each | Sonic SPD +2 (he wants to outdo him) | Both enemies skip a turn (once per fight) |
| Tails + Shadow | Lone Wolf | Blast | 75 each | Both enemies' DEF -1 (he takes notes) | Both enemies skip a turn |
| Knuckles + Shadow | Lone Wolf | Blast | 75 each | Knuckles ATK +2 (he is furious) | Both enemies skip a turn |
| Amy + Shadow | Lone Wolf | Blast | 75 each | Both ATK +1 (she cheers him on anyway) | Both enemies skip a turn |
| Cream + Shadow | Lone Wolf | Blast | 75 each | Heals both 20%, team +50% damage for 4 turns | Both enemies skip a turn |
| Silver + Shadow | Lone Wolf | Blast | 75 each | Silver +3 debris | Both enemies skip a turn |

With the cursor on **Team**, the text box shows the move, its power and what each of the two adds, in their own colour. The same two lines are on the title card.

### Cutscenes

All twenty-one pairs have their own cutscene of about 20 to 30 seconds (`src/scenes/films/`; Silver's six in `silver.ts`, the last five built 19 Dec 2026). Every film is about how those two get along, with a joke that ends it:

| Pair | The film |
|---|---|
| Sonic + Tails | Tails has a plan in three steps: hit Sonic like a baseball, make a tornado together, sit down dizzy. |
| Sonic + Knuckles | Not teamwork but a race. Nobody gives in, and afterwards they argue about who hit first. |
| Sonic + Amy | Amy chases Sonic, he hides in a ball, and she sees a golf ball. She hugs his dust cloud at the end. |
| Sonic + Cream | Cream and Cheese may run along. Cheese rides on Sonic's head, and Cream thanks him very politely. |
| Tails + Knuckles | "Do NOT drop me." Tails drops him. Knuckles comes down burning with anger. |
| Tails + Amy | Tails is the helicopter, Amy's hammer is the rotor blade. Amy wants to go again, Tails does not. |
| Tails + Cream | Flying lessons: a looping, a heart in the sky, and Cheese who goes the wrong way. |
| Knuckles + Amy | Who hits harder? First on a high striker, then with the enemy as the puck. Then their hands hurt. |
| Knuckles + Cream | Cream and a Chao choir made a cheer for Knuckles. He is not crying, there is dust in here. |
| Amy + Cream | A dance on stage with a Chao audience that ends in one big heart. |
| Shadow + anyone | **Lone Wolf.** His partner asks for a team move, he says no and pushes them off the title card. He raises the green Chaos Emerald, stops time, and does a whole combo on enemies that stand still. Every blow stays in the air as a flash, and when he raises the emerald again they all go off at once. He walks away without looking back. |
| ... + Sonic | Sonic wants to get there first. Shadow turns him around while time stands still. |
| ... + Tails | Tails shows his charts. Shadow grades them: B-. |
| ... + Knuckles | Knuckles counts to three. Shadow moves him out of the way at two. |
| ... + Amy | She wants to hug him, and later hugs him because she thinks he is Sonic. "Wrong hedgehog." |
| ... + Cream | Cheese flies into danger. Shadow brings him back and denies it. |
| ... + Silver | **Lone Wolf, interrupted.** Silver floats back onto the title card after the push. When time stops, he can still move (in their own game both use Chaos Control): "...Why did everything stop?" He hangs his rocks around the frozen enemies, and they slam in with Shadow's combo. "I said I work ALONE." "You did. I did not listen." |
| Silver + anyone | Silver never touches anyone: his glow lifts things (and people), and everyone keeps their own sprites. He is dead serious and doesn't know the fun things of now. |
| ... + Sonic | **Psycho Pinball.** "Stand still, I will lift you." Sonic can't, so Silver hangs rocks in the sky and Sonic becomes a pinball, through the enemies. "The past is strange. Again?" |
| ... + Tails | **Scrap Cannon.** Tails asks for "some scrap"; Silver ("my whole future is scrap") lifts the whole junkyard. Tails builds a cannon from it, stands on it, finds the weak spot and fires every piece, the biggest last. "In my time, nothing works. ...Thank you, Tails." A leftover mouse robot drops on Tails' head: "...Some things never change." |
| ... + Knuckles | **Meteor Punch.** "The bigger, the better!" Silver lifts a mountain. Knuckles punches it apart anyway, Silver catches every piece ("Show-off."), and they rain down as meteors, with Knuckles as the last one. One rock he forgot lands on Knuckles' head. |
| ... + Amy | **Home Run.** "Base... ball? Is that a weapon?" Three pitches: a pebble that floats far too slowly (STRIKE ONE!), a hit, a home run. "Then I have a better ball": he pitches the enemy itself. "We should play with Sonic too!" "He was the ball last time." |
| ... + Cream | **Flower Orbit.** "My power is for fighting, not for floating." He tries anyway: Cream and Cheese float in a ring of flowers and rocks, and he smiles (he says he doesn't). On the field the ring heals both and closes into a shield. "Please do not tell Blaze." |

- **Z, Enter, Space or a click on "Z: SKIP" skips the film at any moment:** the damage and effects happen right away.
- **Feet on the grass (Duncan, 20 Dec 2026):** in the Leaf Forest scenes everyone stands on the grass line, like in the hub (they floated a few pixels above it). Every sprite cell has 2 px of empty space under the feet, so a standing sprite goes at `onGrass(scale)` = `FOREST_Y + 2 * scale + 1` (215 + 3 = 219 at scale 3): the soles sink 1 px into the grass edge, like the back foot on the platform line in the hub. The Home Run diamond uses the same rule on its mound and sand.
- A film always plays at normal speed, also with battle speed 2x or 3x.
- The art is official: story scenes, the sky and the Leaf Forest level tiles from Sonic Advance 2, portraits from Sonic Advance 3 and Sonic Battle (`tools/build_film_art.py`).
- `tools/record_team.mjs` films a team move (`SKIP=3000` presses Z after 3 seconds, `SOLO=1 WAVE=20` films it in a solo battle, `AUDIO=1` records the sounds and grunts too, not the music).

Power is a first guess; the simulation decides.

## HUD

![Duo battle HUD mockup](duo-hud.png)

- **Both sides on one big platform:** your two on the left (the leader a bit further back), the two enemies on the right.
- **Enemies:** two compact boxes top-left (name, level, type, HP bar).
- **Your side:** two compact boxes bottom-right (head, name, level, HP, Boost, HP numbers). The big Advance 3 portraits don't fit in a duo.
- **Team gauge:** a strip right above your two boxes, 10 gold blocks.
- **Portraits on the cards** (`cardFaceKey`): your characters show their portrait, a bust 40 px high with the face at the top; a taller one (Silver, 57) loses the tips of his quills, not his face. Enemies show their idle sprite, framed by the pixels that are really there (empty space in the frame doesn't count): it stands in the middle at the bottom; if it's too wide, its front stays in view (enemies look left) and the back is cut; if it's too high, the head stays. Each picture is made once per sprite, the exact size of the slot.
- **No team heads:** the little heads of your team only show in a solo battle (above the goal post). In a duo they are hidden; your two cards already show who is fighting.
- **Test mode:** 9 (next zone), 5 (zone boss) and START in the test menu also work in the middle of a duo. The duo ends first, as after a win (back to the solo HUD); before, the duo cards stayed up and your own HP box was gone.
- **Choosing a target:** a gold ring pulses under the target's feet and an arrow points at it from the left, well away from the bag slots top-right. The text box says what you're aiming ("Homing Attack: which enemy?").
- **Later (polish):** a small zoom towards the character whose turn it is.

## What changes elsewhere

- **Simulation:** the sim must play duo waves too before we can balance team moves.
- **Tips:** ✅ the first duo explains a move for each hero and then which enemy to hit, then the gold SS glow; TEAM ULT gets a tip the first time it is full (solo and duo).
- **Run summary:** team moves used.

## Decided

- **Team size stays at 3.** In a duo the bench is one character, so switching and KOs are tighter choices.
- **Random duos grow with the run:** 10% at wave 2 up to 30% at wave 90. Wave 1 is always 1 vs 1.
- **Team moves are available right away** for every pair.
- **Team moves use a separate team gauge**, not Boost: +1 per hit landed or taken, full at 12, kept between duo battles.
- **Team moves are a free bonus:** they cost no turn and you release them whenever you like.
- **Duo bosses: later**, after duos with badniks and rivals are built and balanced.
- **Duo rewards:** the second enemy gives 25% of its EXP and rings. That keeps the difficulty where it is now.
- **Rival fights stay 1 vs 1.** No duo rivals.

- **HUD:** layout A, see the mockup above.

## Simulation, first pass (9 December)

The sim plays duo waves now (`sim/engine.ts`, data in `src/data/duo.ts`): random duos, the team gauge, all 15 team moves, Guard covering the partner, Homing Attack's second hit on the other enemy, Super Combo and Thunder Shoot hitting both enemies, and Glove Punch swapping with the bench. 1,000 runs per team (20,000 runs) per line:

| Version | Mean wave | Wins classic | Spread | Duo battles won | Team moves per duo |
|---|---|---|---|---|---|
| No duos (live now) | 63.2 | 10.1% | 11.1 | | |
| Duos, 2nd enemy gives full EXP and rings | 71.6 | 23.6% | 16.2 | 96.9% | 0.58 |
| Duos, 2nd enemy gives 50% | 66.1 | 14.3% | 15.3 | 96.7% | 0.59 |
| Duos, 2nd enemy gives 25% | 63.2 | 10.1% | 14.2 | 96.5% | 0.59 |
| Duos, 2nd enemy gives nothing | 60.1 | 7.4% | 13.0 | 96.4% | 0.59 |

- **EXP is the big lever.** Two enemies with full EXP makes the team about 5 levels higher by wave 90, and the game much easier.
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

**Built (branch `duo-battles`):** random duo waves, both sides on one big platform, the compact boxes and the team gauge, choosing a move and then a target for each of your two, everything acting in order of priority and speed, Guard covering the partner, Super Combo and Thunder Shoot hitting both enemies, Glove Punch swapping with the bench, KOs (the bench comes in, or you fight on with one), winning with 25% extra from the second enemy, and team moves as a free bonus (Team in the command menu, with a cutscene for every pair). Test mode: key 0 makes the next wave a duo.

**Still to do:**
2. ✅ Tips the first time you meet a duo battle and a full TEAM ULT (19 Dec 2026).
3. Smooth transitions between the 1 vs 1 and the duo layout (platforms, sprites).

Done since: unit and e2e tests, the picker highlight (a small zoom, the other one dimmed, a gold outline on the box), the charge warning above every enemy, a type hint when you pick a target, shields on both heroes, both heroes cheering, and the partner staying on the field between back-to-back duos.
