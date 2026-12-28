# Silver

**Status (2026-12-19): phases 1 and 2 built; he goes into the game with the Sonic Factory version.** Phase 1: sprites, debris, his Attack, two moves and ultimate. Phase 2: ten move upgrades (with ESP Silver) and his relic. Also his own type CHAOS, with a type for most upgrades. Everything works in solo and duo battles, in saves and in the sim. He is in `EXTRA_HEROES` (was `WIP_HEROES`), not in `HEROES`: he is no rival (Duncan, 19 Dec 2026: not for now), and Emerl copies Shadow instead. Still open: see the end.

**Where to play him:** beat the final boss once (Super Egg Robo Z and the Hyper Eggrobo): an UNLOCKED! card comes before the ending, and from then on he is in team select (`FINAL_UNLOCKS` in `src/data/unlocks.ts`). Before that, team select shows him locked: ??? and BEAT THE GAME TO UNLOCK. With `?test` everyone is unlocked (and nothing is saved). He has no talks with rivals yet, but he has his own lines in the ending (20 Dec 2026). The "IN PROGRESS" label in team select is gone.

## Idea

Silver lifts pieces of the battlefield with his mind. They float around him. Every turn you choose: keep them (they protect him) or throw them (big damage).

## Stats

A hedgehog: fast and hard hitting, little HP. Type **CHAOS** (see below).

| At Lv.5 | HP | ATK | DEF | SPD |
|---|---|---|---|---|
| **Silver** | **30** (lowest, with Shadow) | **24** (only Amy has more) | **11** | **27** (only Sonic is faster) |
| Sonic | 31 | 20 | 11 | 32 |
| Shadow | 30 | 22 | 12 | 25 |
| Amy | 38 | 25 | 13 | 17 |

Base 20 / 15 / 7 / 18, growth 2.6 / 2.4 / 1.1 / 2.3.

## Type: CHAOS

Duncan's idea (2026-12-17). Silver has a type of his own, with a Chaos Emerald as its icon. He hits everyone for 1x, and everyone hits him for 1x. His upgrades give a move a normal type, so the player builds his matchups:

| Slot | Base (CHAOS) | Speed | Fly | Power | Stays CHAOS |
|---|---|---|---|---|---|
| Attack | Attack | Teleport Dash | | Psychic Knife | |
| Move 1 | Grab All | Psychoshock | Scrap Magnet | | Storm Front |
| Move 2 | Psycho Smash | It's No Use! | Debris Storm | Hold Smash | |
| Ultimate | Meteor Smash | | | | Grand Meteor, ESP Silver (and its 3 moves) |

- A typed move does 1.5x or 0.67x like every other attack, also the throw of It's No Use! and the later hits of Debris Storm. What he takes is always 1x.
- In the fight menu every move of Silver sits on a slanted bar in the colour of its type (C2, Duncan's pick, 19 Dec 2026), always all four. The chosen bar is bright with a gold edge, the others are dimmer, and a move you can't use is darker still. Later on 19 Dec (Duncan: you couldn't really see the gold): the chosen bar is drawn last, so its gold edge shows all the way round (the rows are 2 px apart and the next bar used to cover it), bright gold top to bottom with a dark rim, the bar a little lighter and the others darker; a gold FLY bar gets a white edge instead, like a gold button. In the training each of his options sits in a bar in its type colour too, and the explanation starts with the type and what it beats ("SPEED: strong vs FLY.", "CHAOS: even vs all types."). The green or orange arrow follows the name, like for everyone. The type chart has a CHAOS line when he is in the team.
- That is 3 Speed, 2 Fly and 2 Power, and every slot has a choice between types.

## Debris

- At most **6** pieces, always visible around him, with a small counter (`DEBRIS 4/6`).
- **Passive, Psychokinesis:** every attack he lands lifts 1 piece. His first hit of every wave also gives him something: SPD +1 from a Speed enemy, ATK +1 from a Power enemy, and **+10% crit chance** from a Fly enemy (Duncan, 21 Dec 2026; it was a random stat). No limit below the normal +6, the crit chance keeps adding up, and he keeps all of it when he switches out (until the zone boss is beaten or he is KO'd, like everyone's raises). His tab above the HP box only shows the debris (DEBRIS 4/6): with the crit chance next to it, it got too busy (Duncan, 22 Dec 2026). The total has its own row on his stat card (hold C), under SPD, his pick from two mock-ups, and it is in the BUFFS window.
- This is Duncan's second version. The first one gave a raise on every hit; in the sim that made Silver the second strongest of the team. Once per wave puts him in the middle without any other change.
- **Shield:** if he has debris and gets hit, 1 piece breaks and that hit does half damage.
- He keeps his debris between waves and when he switches out (badnik fights are only 1-3 turns, so starting from zero every wave would never pay off).
- The debris is the rock from his own sheet, with a light tint per zone (`debrisTint`). Own debris per zone (ice, toy blocks, notes) is a later idea.

## Moves

| Slot | Move | Boost | Effect | Animation |
|---|---|---|---|---|
| Attack | **Attack** | +1 | 40 power. Lifts 1 (passive). | Pulls a rock out of the ground and launches it: a psychic push, a flip kick or an axe kick. |
| Move 1 | **Grab All** | 1 | 60 power. Lifts 3 in total. | Dive kick, punch, kick, sweep, upward kick and an air wheel kick. Then he holds the enemy with his mind, the ground breaks open and he slams it down. |
| Move 2 | **Psycho Smash** | 2 | Throws everything: 50 power +30 per piece (230 with 6). | The debris fans out, he teleports from rock to rock and kicks each one into the enemy, faster and faster, with an axe kick as finisher. |
| Ultimate | **Meteor Smash** | 6 | 120 power +25 per piece (270 with 6). The enemy skips its next turn (once per fight). Starts over with 3 pieces. Hits both enemies in a duo. | The sky goes dark, 12 teleport hits from all sides, a dive into the ground, and then everything loose becomes one giant meteor. "IT'S NO USE!" |

A missed Psycho Smash keeps the debris.

The choice: with Grab All you build and stay safe, with Psycho Smash you cash in and stand there without a shield.

## Move upgrades

All built. "Sim" = how many waves further a team with Silver gets with this upgrade from wave 1 (HARD, 450 runs, give or take 1.3).

| Code | Replaces | Move | Role | Effect | Sim |
|---|---|---|---|---|---|
| Si1a | Attack | **Teleport Dash** (Speed) | damage | 40 power, +5 per piece he has (he keeps them), always first, +1 Boost. | +3.3 |
| Si1b | Attack | **Psychic Knife** (Power) | utility | Two hits of 22 power, each lifts 1, +1 Boost. | +0.5 |
| Si2a | Grab All | **Psychoshock** (Speed) | utility | 1 Boost. 60 power, lifts 1. The enemy loses its next turn (once per fight). | +0.8 |
| Si2b | Grab All | **Scrap Magnet** (Fly) | damage | 1 Boost. 60 power, lifts 2. Enemy DEF -1. | +2.2 |
| Si2c | Grab All | **Storm Front** (CHAOS) | style | 2 Boost, goes first. 65 power, straight to 6 pieces, and no piece breaks this turn. | +0.6 |
| Si3a | Psycho Smash | **Hold Smash** (Power) | damage | 2 Boost. 50 power +35 per piece, throws at most 3 (155) and keeps the rest. | -2.4 |
| Si3b | Psycho Smash | **It's No Use!** (Speed) | style | 2 Boost, goes first. Catches the next hit completely and throws the enemy back with up to 2 pieces: 80 power +30 per piece. Not twice in a row. | +0.1 |
| Si3c | Psycho Smash | **Debris Storm** (Fly) | utility | 2 Boost. 60 power, then 3 turns 30 power +8 per piece at the end of the turn (78 with 6), also when Silver is on the bench. | -1.9 |
| Si4a | Meteor Smash | **Grand Meteor** (CHAOS) | damage | 120 power +40 per piece (360 with 6). No hold. Hits both enemies in a duo. | +0.5 |
| Si4b | Meteor Smash | **ESP Silver** (CHAOS) | style | A form for 3 turns, see below. | +0.6 |

Decisions:

- **The shield never adds up.** One hit breaks one piece and does half damage, whether he has 1 piece or 6. Storm Front only stops pieces from breaking that turn; it does not make the shield stronger.
- Storm Front and Debris Storm first did no damage on the turn you used them. In the sim that cost 7 to 9 and 2 to 4 waves, so both now hit right away.
- Emerl can't copy Storm Front, Debris Storm or It's No Use!.

### ESP Silver

Duncan's idea, instead of a Super Silver (there are no sprites for that): his whole body glows in the colour of his debris. An extra turn right away, then 3 turns: always crits, all 6 pieces back every turn, ATK +1 every turn. No dodging (Super Sonic and Super Shadow have 50%); the debris shield takes that place. He ends the form with 6 pieces. He has one move, like Super Sonic and Super Shadow: **Mind Crush**. It is free, always crits, never misses, and gets harder and bigger every turn:

| Turn | Power | What you see |
|---|---|---|
| 1 | 80 | Time stands still. Nine hits hang in the air, then they all land at once and he crushes the enemy. |
| 2 | 100 | Gravity off: the enemy and the rocks fall up through the clouds. Gravity on, ten times as heavy. |
| 3 | 150 | In space. Asteroids from all sides become a moon with the enemy inside, and he crushes the moon. |

He first had two more moves, Zero Gravity (DEF -2) and Stasis (a lost turn). Duncan wanted only Mind Crush (December 2026), so their animations are now part of turns 1 and 2. Sim: +0.1 (it was +0.6).

The sprites are his normal ones in other colours (`silveresp`, made by `tools/build_silver.py`).

## Relic

**Cyan Sigil** (uncommon, Silver only): +5% damage for every piece of debris he has (max +30%), and he gets 1 piece at the start of every turn he fights (Duncan's change, December 2026; first it was 3 pieces at the start of a zone). Sim: +5.3. The relics of the others, same sim: Inhibitor Rings +4.4, Fighting Gloves +4.2, Chili Dog +2.5, Glove Spring +0.4, Long Hammer +0.1, Chocola's Ribbon -0.9. So it is the strongest, but close to two others. If it turns out too strong: 4% per piece.

## Balance (sim, HARD, teams of 3, 40 runs per team)

Impact = how many waves further teams with him get than teams without him.

| Run | Knuckles | Amy | Sonic | Shadow | Cream | Tails | **Silver** |
|---|---|---|---|---|---|---|---|
| Everything on | +9.7 | +1.8 | -3.9 | -4.9 | +0.6 | -2.8 | **-0.5** |
| No team moves | +9.5 | +2.5 | -1.5 | -5.3 | +0.3 | -4.6 | **-0.9** |

The first numbers (19 HP, 15 ATK, 25% shield, +20 per piece) were far too weak: -10. In both runs he finds upgrades and relics like the rest of the team. The others also have team moves in the first run and he doesn't yet, so check again after those. Try numbers with `npx vite-node sim/run.ts -- --wip --exp "sv=psychoSmash.perDebris:25;base.atk:15"`.

## Art: official sprites first

Duncan's rule: use the sprite sheets as much as possible, draw as little as possible, and ask him when something is missing.

- Grand Meteor: space, the moon and the Earth are X-Zone; the fall through the sky, the clouds and the falling lines are the ending of Sonic Advance (`sa1_ending`).
- Effects (atlas `silverfx`, made by `tools/build_silver.py`): tornado, wind rings, crescent, slash, energy ball, rune shield, star flash, ground blasts and sparks come from Sonic Battle and the Advance games, recoloured to the glow of his debris. The big explosion is Super Shadow's, the fire is from the badniks.
- Hits, shock waves and lightning come from "Sonic Battle - Miscellaneous Effects" (QuadFactor): the light, heavy and wall hits, the Guard ring (it grows, so it is a shock wave) and pieces of the One-shot K.O. lightning, put together into a bolt from A to B. The electric ball and the sparks around a shocked enemy are from "Sonic Advance 2 - All Effects" (Spitfya).
- The same hits, shock waves and lightning now belong to the whole team: atlas `battlefx` (`tools/build_battle_fx.py`, code in `src/scenes/battleFx.ts`). The grey ones (`btg_`) get their colour in the game. Small flames, sparks, hearts and stars come from the Advance 2 sheet.
- The trip to space (`src/scenes/voyage.ts`) is shared by ESP Silver, Super Sonic and Super Shadow: the zone, the sky that fits it (Hub Skies from Sonic Advance 3), low orbit, and True Area 53 from Sonic Advance 2. Made by `tools/build_skies.py`.
- Meteor Smash plays in the zone itself, only darker. The stars of X-Zone are for Grand Meteor.
- Still made in code: only the glow around debris and ESP Silver (copies of his own sprites) and plain dark overlays.
- His icon (23 Dec 2026) is drawn pixel by pixel, after a drawing by JustASonicFan (DeviantArt) and his own sprite, with the rules of the Sonic Battle life icons. One letter in the map in `tools/build_silver_icon.py` is one pixel; the script puts it in the fight (`head_silver`), in the monitor (`oneup_silver`) and on the character select screen. Duncan picked the version from the side with one eye, looking ahead. Before this he had a recoloured Super Sonic icon.
- His voice line "It's no use!" (Sonic the Hedgehog, 2006) plays only in the move It's No Use!, when he throws the enemy back.

## Still to do

- Talks with the rivals and Eggman, and a kit for Silver as a rival (if he ever becomes one). Unlocking is done: beat the game (19 Dec 2026). Ending lines are done (20 Dec 2026, `EndingScene`): "It's over. Eggman's machine won't ruin anyone's future now.", as a teammate "In my time, this battle was only a legend. Now I was part of it.", and the last line "...The past is strange. But I think I like it here."
- AretMaw and AndreiRei (Duncan wrote to them on 2026-12-17) have not answered. Duncan, 19 Dec 2026: he goes live anyway; if they answer later and don't want it, the art comes out of the game. All artists are in the credits.

## Team moves: six films

All six have their real film (the last five built 19 Dec 2026, Duncan: "kijk goed naar de styles van de andere team moves"): `src/scenes/films/silver.ts`, and Lone Wolf with Silver in `shadow.ts` (a Silver partner in the shared Lone Wolf film). Like the others: a short talk with story panels and close-ups (his own is the AretMaw art), the title card, a set piece in a decor, the hit on the field and a joke to end. Only grunts, no spoken lines (Silver has none). Recordings: `node tools/record_team.mjs <dir> silver+tails` (with `AUDIO=1` for the sound).

Every team move with Silver gives him 3 pieces of debris.

Silver has no sprites that match the others, but he doesn't need them: **he never has to touch anyone.** His power lifts people and things, so each teammate keeps their own sprites and gets his cyan glow. That is also what makes his team moves different from all the others.

Who he is: he comes from a ruined future and travels back to save it. Honest, serious, a bit naive, and he really tries. His best friend is Blaze.

| With | Idea | In the film | Effect idea |
|---|---|---|---|
| Sonic | **Psycho Pinball** (built) | Silver hangs rocks in the air, Sonic bounces between them as a ball, faster every time, and then through the enemies. Silver has never heard of pinball. | 75 power, hits both. Sonic SPD +1, Silver +3 debris |
| Tails | **Scrap Cannon** (built) | Tails asks for "some scrap", Silver lifts the whole junkyard, Tails builds a cannon from it (and stands on it), finds the weak spot and fires every piece. A mouse robot drops on Tails' head at the end. | 140 power, DEF -2 |
| Knuckles | **Meteor Punch** (built) | "The bigger, the better": Silver lifts a mountain, Knuckles punches it apart, Silver catches every piece and they rain down as meteors, Knuckles last. | 160 power, ignores DEF raises, Knuckles ATK +1 |
| Amy | **Home Run** (built) | "Is that a weapon?" Silver pitches, Amy hits: a pebble far too slow, a hit, a home run; then he pitches the enemy itself. | 130 power, always crits |
| Cream | **Flower Orbit** (built) | Cream and Cheese float in his glow in a ring of flowers (drawn in code, like Cream's Flower Toss). He smiles and denies it: "Please do not tell Blaze." | Heals both 20%, the next hit does half |
| Shadow | **Lone Wolf, interrupted** (built) | Shadow stops time, but Silver still moves: in the 2006 game they both use Chaos Control. He floats back onto the title card, hangs rocks around the frozen enemies, and Shadow finishes it annoyed. | 75 power, hits both, enemies skip a turn |

## Where it lives

- Rules: `src/data/fighters.ts` (`MAX_DEBRIS`, `DEBRIS_TAKEN`, `liftDebris`, `perDebris`, `throwDebris`, `lift`), shield and counter in `BattleScene.ts`, the same rules in `sim/engine.ts`.
- Pictures: `src/scenes/silverMoves.ts` (base moves), `silverAlts.ts` (upgrades), `silverEsp.ts` (ESP Silver), `debris.ts` (the floating rocks), atlases `silver`, `silveresp` and `silverfx` from `tools/build_silver.py`.
- Tests: "Silver: puin verzamelen" (unit); "Silver: his moves hit once and end tidy" and "Silver: every move upgrade hits once" (e2e).
