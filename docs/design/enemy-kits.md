# Enemy kits, next version (draft, 20 Dec 2026, Eggman decided 21 Dec)

A first draft for the unique enemies of the next version. The Eggman bosses are decided (21 Dec 2026), the rest is still a draft for Duncan to pick from. The study behind it (what other games do and why) is in [enemy-study.md](enemy-study.md), and the current numbers and rules are in [difficulty.md](difficulty.md).

## Where we are

- **46 badniks** in 9 zones, **3 zone bosses** (Chaos 0, Chaos Gamma, Gemerl), Eggman's machines (main bosses), and the rivals (the heroes, Rouge and Emerl).
- **They play alike:** 18 of the 46 badniks use Body Check, 25 have Harden or Rev Up, and 16 have no trait or counter trait at all. Most rhythms are "attack, attack, buff".
- **What you see:** the orange "!" above an enemy that charged up (the next hit does double) or whose bomb is about to go off. Traits and counter traits sit in the TRAITS tag and small icons.

<details><summary>All badniks today (made with tools/mock/enemy_inventory.ts)</summary>

| Zone | Badniks (rhythm; trait or counter) |
|---|---|
| Route 99 | Buzz Beetle (Body Check, Body Check, Harden; Hard Shell), Kitty Copter (Spike Thrust, Rev Up, Spike Thrust), Raven Jet (Laser Shot x2, Dive Bomb) |
| Leaf Forest | Kiki (Bomb Toss), Leon (Tongue Lash, Body Check x2; Quick), Tentou (Fire Shot, Rev Up, Fire Shot), Gamigami (Claw Pinch, Harden, Claw Pinch; Hard Shell), Rhinotank (Drill Ram, Charge Up, Drill Ram; Charge) |
| Sunset Hill | Ribbit Bot (Body Check, Tongue Lash, Body Check), Buzz Cannon (Sting Shot, Body Check x2), Mogu (Body Check, Harden, Body Check; Hardening) |
| Hot Crater | Shell Tank (Shell Cannon, Harden, Tank Slam; Hard Shell, Steady), Fire Wisp (Fire Shot x2, Rev Up), Dome Turret (Harden, Cannon Shot x2; Lock-On), Hanabii (Fire Shot; Bomb Toss), Lava Jelly (Zap, Body Check x2) |
| Toy Kingdom | Piggy Bank (Body Check; Piggy Bank), Toy Trooper (Trumpet Blast, Body Check x2), Toy Racer (Roll Out, Rev Up, Roll Out; Quick), Pierrot (Body Check, Body Check or Rev Up; Steady), Slot (Ring Snatch; Ring Thief) |
| Music Plant | Bell Bot (Bell Toll, Body Check x2; Steady), Bun-Bun (Bunny Hop x2, Rev Up), Hermit Mole (Harden, Body Check x2; Hard Shell), Robo Rat (Body Check x2, Rev Up), Clam Cannon (Laser Shot, Harden, Laser Shot; Hard Shell, Lock-On), Crane Claw (Claw Pinch x2, Rev Up), Mantis (Claw Pinch, Rev Up, Claw Pinch; Quick) |
| Twinkle Snow | Top Hat Pengu (Belly Slide), Snow Bot (Snowball, Body Check, Snowball), Spike Mine (Spike Burst, Harden; Spikes), Pine Tank (Cannon Shot, Charge Up, Cannon Shot; Charge, Hardening) |
| Ice Paradise | Hammerhead (Drill Ram, Rev Up, Drill Ram; Quick), Slider Seal (Belly Slide, Body Check, Belly Slide), Dome Diver (Body Check, Harden, Body Check; Hardening), Kuraa (Zap, Body Check; Lock-On), Senbon (Spike Burst, Harden; Spikes), Shark Jet (Drill Ram, Body Check), Copter Octo (Drill Ram, Charge Up, Drill Ram; Charge), Kelp Jet (Drill Ram x2, Rev Up) |
| Sky Canyon | Star Bot (Spike Burst, Rev Up, Spike Burst; Spikes), Stealth Bat (Dive Bomb x2, Rev Up; Quick), Spike Orb (Spike Burst, Harden; Spikes), Mirror (Prism Beam; Mirror Shine), Roller Shell (Roll Out, Harden, Roll Out; Hard Shell, Steady), Mosqui (Tail Sting, Dive Bomb x2; Lock-On) |
| Zone bosses | Chaos 0 (Chaos Shot, Stretch Chaos, Chaos Dolphin; Crit Armor, Steady), Chaos Gamma (Solid Knuckle, Charge Up, Devastator, Buster Drill; Charge, Lock-On, Hardening), Gemerl (Copy Punch, Energy Blast, Warp Blast; Null Field, Boost Jammer) |

</details>

## Three choices first (Duncan)

1. **How does an enemy show what's coming?** Mock-ups of the three options: [telegraph-options.png](telegraph-options.png).
   - **Decided (Duncan, 20 Dec 2026): A, as now.** The kits below read from the enemy's look, its card and what it says, plus the "!".
   - **A. As now:** only the "!" before a double hit or a bomb.
   - **B. Signature only (my pick):** normal attacks stay hidden, like PokéRogue. The signature move announces itself one turn early, above the enemy: its name, and a countdown or type locks. The screen stays calm, and the one thing that matters is readable.
   - **C. Everything, like Slay the Spire:** every enemy always shows its next move and roughly how hard it hits. The most puzzle, but a busier screen, and it goes against the choice of 11 Dec 2026 (no intent icons).
2. **One signature per badnik,** on top of its rhythm. Rivals and zone bosses get one headline rule, plus phases at most. (StS2 removed its Doormaker boss because it was "over the complexity threshold".)
3. **Type locks for charged attacks (from Sea of Stars)?** A Charge Up shows one to three type icons. Hit the enemy with those types before it attacks and it falls over: the double hit is gone. This one system would make every Charge enemy unique by its locks, and give team building a reason to bring different types.

## Rules for a signature

- It fits in **one sentence** on the enemy's card.
- It matters **within 1-3 turns** (badnik fights are short on purpose).
- It has **at least two answers**, so every team can deal with it: a type, a switch, a stun, a strong hit, or just waiting a turn.
- You can read it from the **sprite or an icon**, not only from text.
- **Route 99 stays easy:** it teaches the reading, it doesn't punish.
- Every kit also goes into **`sim/engine.ts`**, or the sim stops matching the game.

## First draft: Route 99 and Leaf Forest

Every run goes through these two zones, so they come first. Route 99 teaches one idea per badnik, and Leaf Forest asks the first real questions.

| Badnik | Signature | The question | Answers |
|---|---|---|---|
| Buzz Beetle (Route 99) | **Hard Shell**, as now: the first hit on it does half. The shell on its back shows it. | Do you open with a small hit? | A cheap Attack first, or a double hit |
| Kitty Copter (Route 99) | **Rev Up announces itself:** "SPINNING UP". Its next Spike Thrust hits twice. | Do you finish it before it hits twice? | KO it first, stun it, or switch in a teammate who can take it |
| Raven Jet (Route 99) | **Flies high** one turn (its sprite goes up), then dives next turn for a big Dive Bomb. While it is up, only FLY moves and moves that never miss reach it. | Do you have something that reaches the sky? | A FLY move, a never-miss move, or a sturdy teammate for the dive |
| Rhinotank (Leaf Forest) | **Charge Up with a SPEED lock.** One SPEED hit knocks it over: no Drill Ram. | Do you bring speed? | A SPEED move, a stun, or a KO before it rams |
| Kiki (Leaf Forest) | **The bomb lands on your bench:** "BOOM IN 2" above the teammate on the bench. | Do you race it? | Knock Kiki out within 2 turns and the bomb is a dud, or that teammate takes the blast (a full HP bar survives it) |
| Leon (Leaf Forest) | **Invisible every other turn** (it fades). Normal hits miss then. | Do you wait or hit now? | A never-miss move, waiting a turn, or a Boost move on the visible turn |
| Gamigami (Leaf Forest) | **Claws up every other turn:** contact hits on it get pinched for 25% of the damage back. | When do you hit? | Hit on the claws-down turn, use a ranged move, or accept the pinch |
| Tentou (Leaf Forest) | **Calls a friend:** if it is still standing after 2 turns, another badnik joins (in a duo it powers up its partner). | Are you fast enough? | A strong opening, or kill it first in a duo |

## First draft: zone bosses

One headline rule each, on a banner when the fight starts, and one phase change at half HP. Shadow can show up on these waves too: for now he is a chance boss here, no longer on Eggman's waves (Duncan, 21 Dec 2026).

| Boss | Headline rule | At half HP |
|---|---|---|
| Chaos 0 | **Liquid body:** the same type twice in a row does half, so switch types between hits. | It splits into two puddles: a duo for the rest of the fight |
| Chaos Gamma | **Target lock:** it marks one hero, and next turn fires a big shot at the marked one. Switch them out or shield them. | It marks two heroes, one after the other |
| Gemerl | **Copy:** it copies the last move you hit it with and uses it on you next turn. Your best move comes back at you. | It copies two moves and picks the strongest |

## Eggman's bosses (decided 21 Dec 2026)

Duncan started with the Eggman fights. The full write-up is in his GDD (the Word file, under "Enemy revamp"): a study of how other games make their bosses unique, and a card per machine (the rule, the type, the question, how you see it, the answers, the last shield, the zone, what inspired it). On 21 Dec he reacted to the first draft with his own notes and answered the questions on the second, so the cards now follow his choices. The short version:

- **One rule per machine**, on a big banner when the fight starts, and one change at the last shield (the ENRAGE! moment). Intent stays as now: you read the rule from the machine and from what Eggman says, plus the "!". The rule is not on the route card: you go in blind.
- **Every machine has a fixed type** (my picks are in the table), and **counter traits go away for all enemies**. They may come back as an extra in Wild zones.
- **Every fight asks something else.** Wave 40 now also picks a type (SPEED, FLY or POWER), and wave 80 is a real choice: the Egg Saucer wants fast damage, the Egg Bomber Tank punishes it.
- **The final boss has two parts:** Super Egg Robo Z (It learns), then the Hyper Eggrobo (two fists, then Eggman himself with 3 turns to win).
- **Shadow** no longer replaces an Eggman fight. For now he is a chance boss on the zone boss waves (30, 50, 70), still with a 10% chance, and beating him still unlocks him.
- **The Chaos Emerald Replica** still adds a counter trait (and a shield) to bosses and rivals. With no counter traits left on Eggman and the zone bosses, that catch is now really heavy, next to its big upside.
- **Only in the docs for now.** Duncan builds a few other things first.

| Wave | Machine | Type | The rule | The question |
|---|---|---|---|---|
| 10 | Egg Hammer 3 (Route 99) | POWER | **Hammer down:** charges for 2 turns (takes 50%), then a slam that KOs your fighter but can be dodged (takes 150% that turn), then heals 25% of its max HP, one shield's worth (a broken shield stays broken). A stun resets the cycle. Last shield: one charge turn less. | Can you dodge or stop the slam? |
| 20 | Egg Hammer Tank II (Leaf Forest) | hammer POWER, tank SPEED | **Knock off the hammer:** a 2v2. Only the hammer attacks: it starts at ATK +3, moves before Eggman and gets ATK +1 every turn. The tank takes 80% less while the hammer is up. The hammer has 2 shields of its own (more only with a relic, like the Chaos Emerald Replica). Hammer down: 2 weak turns, then Eggman rebuilds it (last shield: after 1 turn). | Hammer first, every time? |
| 40 | Egg Ball No.2 (Sunset Hill) | SPEED | **Momentum:** SPD +1 every turn, +10% damage for every SPD raise it is ahead of your fighter. Its roll comes after your move, so a debuff in your turn counts for that roll: 50%, without the speed bonus. The next turn it is back to normal. Last shield, its last stand: its rolls get priority and come before your normal moves, but your priority moves still go first. Its momentum is the idea of Sunset Hill. | Can you keep it debuffed? |
| 40 | Egg Totem (Music Plant) | FLY | **Feedback:** every Boost move lights one of three discs. At three, Eggman strikes right away for 25% of that hero's max HP. Shield breaks don't turn the discs dark. Last shield: two discs. | Can you win with fewer Boost moves? |
| 40 | Egg Cube (Toy Kingdom) | POWER | **Roll the dice:** Shield (half damage), Spikes (25% of max HP per hit, multi-hit moves too, never a KO) or the open cockpit (+50%). The faces come out of a bag, so every 3 turns show every face once. Last shield: a Bomb face. | Can you wait for the right face? |
| 60 | Egg Chaser (Twinkle Snow) | SPEED | **Frost wheels:** every hit takes 1 extra off your Frostbite count (2 at the last shield). Very hard on purpose, so it is the first to playtest. | Can you keep your team warm? |
| 60 | Aero Egg (Ice Paradise) | FLY | **Bombing run:** every third turn it climbs, then bombs the whole team, bench too, like Pokémon's Fly. One FLY hit knocks it down. Last shield: every other turn. | Is your FLY answer ready? |
| 80 | Egg Bomber Tank (Hot Crater) | POWER | **Return fire** (picked on 21 Dec): the harder you hit it in a turn, the bigger the bomb it fires back next turn: small (a normal attack), big (double), huge (double on the whole team). A stun blows the loaded bomb up in its own cannon. Last shield: every bomb one size bigger. Hard on purpose, with the heat of Hot Crater. | Hold back, or go all in? |
| 80 | Egg Saucer (Sky Canyon) | FLY | **The big hand:** grabs a bench hero on turn 1. Break 2 shields in 2 turns or that hero is KO'd, then it grabs again. A gust frees them. Last shield: it grabs both, and you get one turn to win, or a self-destruct hits for 50% of max HP. Survive it and you win, a KO ends the run. | Can you break shields fast enough? |
| 90 | Super Egg Robo Z (final, part 1) | it learns | **It learns:** every phase it takes the type that beats your top damage dealer. Nothing extra at the last shield, and no heal before part 2. | Is your whole team ready? |
| 90 | Hyper Eggrobo (final, part 2) | fists POWER and FLY, Eggman SPEED | **Two fists:** you stand between two fists with their own shields, one hits hard, one lowers your stats. The fist behind you hits 50% harder (a back attack). One down: the other hits harder and resets one of your stat raises. Both down: Eggman with a boss bar, and he still attacks: 3 turns to win or the run is lost. Needs a left/right camera and HP bars above the fists. Duncan sent the sprite sheet (rip by raidlandguy, saved as `tools/eggbosses/sheets/hyper_eggrobo.png`; credit him when it is in the game). | Which fist first? |

Every rule starts from the machine's own fight in Sonic Advance 2 or 3.

No open questions left for the Eggman fights (21 Dec 2026).

## What comes after this draft

1. All Eggman fights go into the game (and the sim), and we test them.
2. Then the zone bosses and the rivals in the same style, then the badniks of the other zones.
3. Build per zone, with the sim, and the balance pass after that ([difficulty.md](difficulty.md)).
