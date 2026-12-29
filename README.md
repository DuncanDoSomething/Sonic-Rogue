# Sonic Rogue

[![Test & deploy](https://github.com/DuncanDoSomething/Sonic-Rogue/actions/workflows/deploy.yml/badge.svg)](https://github.com/DuncanDoSomething/Sonic-Rogue/actions/workflows/deploy.yml)

A turn-based roguelite in the style of PokéRogue, set in the world of the Sonic Advance games.
Pick a team of three, fight your way through nine zones and see how far you get.

**[Play it in your browser](https://duncandosomething.github.io/Sonic-Rogue/)** | **[Read the wiki](https://duncandosomething.github.io/Sonic-Rogue/wiki/)**

Non-commercial fan project. Not affiliated with SEGA or Sonic Team.

| | |
|---|---|
| ![Title screen](docs/title.png) | ![Character select](docs/character-select.png) |
| ![Battle in Music Plant](docs/battle.png) | ![Switching characters: HP and Boost per teammate](docs/team.png) |
| ![The battle log](docs/battle-log.png) | ![Rewards and shop](docs/rewards.png) |
| ![Ultimate cut-in](docs/cut-in.png) | ![Super Sonic's Super Combo](docs/super-sonic.png) |
| ![Knuckles' Maximum Heat](docs/maximum-heat.png) | ![Character kits (I)](docs/kits.png) |
| ![Practice fight with Tails](docs/tutorial.png) | ![How to Play, by topic](docs/how-to-play.png) |
| ![Shadow's Chaos Control: time stops](docs/chaos-control.png) | ![Super Shadow's Chaos Blast](docs/super-shadow.png) |
| ![Dr. Eggman at the Death Egg, with boss shields](docs/eggman.png) | ![Shadow as the wave 40 boss](docs/shadow-boss.png) |
| ![The wiki](docs/wiki.png) | ![A hero on the wiki](docs/wiki-hero.png) |

## Gameplay

- **Team of three.** Sonic, Tails and Amy are available from the start. Knuckles and Cream show up as rivals and Shadow as a rare boss; beat them to unlock them, and they can join your current run. Beat the final boss once to unlock Silver, who lifts debris with his psychokinesis (he is no rival yet). Rivals have 2 shields and their own trick: Sonic attacks before you can move, Tails ambushes you, Knuckles hangs on once with Iron Will, Cream revives with Chao Blessing, Amy starts warmed up. Before and after the fight they trade a few lines with whoever you have on the field, Sonic Battle-style with portraits (turn it off with Rival Talk in Settings).
- **Duo battles.** Sometimes a wave is 2 vs 2, like double battles in Pokémon (more often the further you get). You pick a move and a target for both of your fighters, and every pair has its own team move, a free bonus once the team gauge is full. In normal battles every attack fills the same gauge, and you pick which teammate joins in (that takes your turn). Team moves are little cutscenes about how those two get along (skip with Z or Space), and each one does something that fits both characters (every team move with Cream also gives your team 50% more damage for 4 turns). Design notes: [docs/design/duo-battles.md](docs/design/duo-battles.md).
- **Old-school Sonic presentation.** A new zone opens with a Sonic Heroes-style wipe (straight from the Sonic Factory), and bosses, rivals and elites get a classic title card. Crits and super effective hits land with an anime impact frame and a Sonic Advance 3 shockwave (crits add speed lines, gold rings and a slamming CRITICAL!). HP bars leave a damage trail, a full Boost meter sparkles, reward cards flip over with a shine by rarity, and every zone has its own ambience (embers, snow, music notes, a flowing waterfall in Sunset Hill). Screen flashes can be turned off in Settings.
- **Boost meter instead of PP.** The basic Attack is free and builds Boost. Stronger moves cost Boost and never miss. Every character learns an ultimate at level 25 that uses the full meter.
- **Stuns and flinches.** Some moves stop the enemy from acting for a turn or more.
- **Ultimate cut-ins.** Every ultimate opens with a Persona-style cut-in and has its own animation: Sonic turns Super Sonic, Tails calls down lightning, Knuckles hits like a meteor, Amy whips up a tornado, Cream calls in the Chao and Shadow goes Super Shadow for a Chaos Blast.
- **Types.** Speed, Fly and Power, based on the team types from Sonic Advance 3 and Heroes. Fly beats Power, Power beats Speed, Speed beats Fly.
- **Passives and ultimates.** Every character has a passive and an ultimate with its own effect: Sonic gets faster with every KO and can make the enemy miss, Tails weakens the enemy with every hit and swaps out after Glove Punch, Knuckles raises his ATK with every hit he takes or lands and always hits back (Guard blocks a hit and counters hard), Amy builds up to guaranteed and double critical hits, Cream heals the team, and Shadow charges up with Chaos Boost and spends all his Boost on one Super Barrage; every KO makes Chaos Control free again. Press **I** in battle or character select to see everything a character can do.
- **Build your own version of each character.** There are 60 alternative moves, and you buy them at the training in the Sonic Factory between zones, for a fixed price in rings or with tickets: green for an Attack, purple for Move 1 or 2, gold for the ultimate (zone bosses give one). Each one replaces your Attack, a normal move or your ultimate, and a move you had before is free to take back. The ultimates include the Super Sonic and Super Shadow transformations. Every one of the 80+ hero moves has its own animation, made from official Sonic Battle and Sonic Advance sprites. Design notes: [docs/design/move-upgrades.md](docs/design/move-upgrades.md).
- **Badniks that play differently.** Buzz Beetles shrug off the first hit, Copter Octo charges up a double hit (watch for the **!**), Spike Mines hurt to touch, Piggy Banks harden every turn but drop double rings, Buzz Cannons poison, Snow Bots freeze, Shark Jets steal Boost. Elites get a random trait on top: Armored, Enraged, Regenerating or Swift. Hover the label under an enemy's HP bar to see what it does.
- **Stat stages.** Some moves and passives raise ATK, DEF or SPD by a stage (+25% each, up to +6). Stages reset after every zone boss.
- **Nine zones** from Sonic Advance 2 and 3, each with its own music. Every run starts in Route 99 and Leaf Forest; after that you pick the next zone from two in the same group (Sunset Hill, Music Plant and Toy Kingdom, then the snow zones, then Hot Crater and Sky Canyon): one Calm (normal enemies), one Wild (tougher, but x1.5 rings from your zone rank and better rewards). So every run feels different but the hardest zones stay at the end. Some zones affect your team, like the heat in Hot Crater or the cold in Twinkle Snow. Design notes: [docs/design/routes.md](docs/design/routes.md).
- **The Sonic Factory.** Between zones you walk around the hub from Sonic Advance 3 as Sonic, with the same running, jumping, rolling and spin dash as the real game, and jump into a monitor to go to the next zone. A run starts there too: Tails waits on your path with a few gadgets, and you pick your start relic while the hub stays in view. Your team is fully healed when you get there, and M opens the pause menu. Design notes: [docs/design/hub.md](docs/design/hub.md).
- **Bosses and Chaos Emeralds.** Every tenth wave is a boss. Beat it to collect a Chaos Emerald, and the whole team is fully healed (KOs too); after waves 20, 40, 60 and 80 also with at least 3 Boost. Boss shields stop a hit at the next shield, but a team move breaks straight through. A boss's DEF goes up to +2 at most, so it never turns into a wall. Eggman's machines get their own rule, one by one: the Egg Hammer 3 on wave 10 charges for two turns and then slams your fighter for a KO, unless you dodge it, block it or stun the machine first. The Egg Hammer Tank II on wave 20 is a 2 vs 2: knock off the hammer that covers the tank and hits both your heroes, before Eggman makes it too strong. The Egg Ball No.2 in Sunset Hill rolls faster every turn and hits harder the faster it is than you, so slow it down with debuffs or finish it in time. The Egg Totem in Music Plant lights a disc for every Boost you spend, and strikes back at the third. The Egg Cube in Toy Kingdom is a die that rolls to a new side every turn: a shield, spikes that hurt whoever hits them, or Eggman himself in an open cockpit, so wait for the right side. The Egg Chaser in Twinkle Snow makes your fighter colder with every hit and can trap them in a block of ice, so keep your team warm by switching and breaking its shields. At its last shield it is repaired and a blizzard makes your team miss more every turn. The Aero Egg in Ice Paradise climbs out of reach every third turn and then bombs your whole team, the bench too, so keep a Fly move, an ultimate or a team move ready to knock it out of the air. The Egg Bomber Tank in Hot Crater turns your own hits against you: the harder you hit it in a turn, the bigger the bomb it fires back, so hold back, finish it in one go, or stun it and let the bomb explode in its own cannon. The Egg Saucer in Sky Canyon grabs a teammate from your bench with its giant hand: break two shields in two turns, or wait for a gust of wind, and it lets go. At its last shield it takes your whole bench and blows itself up a turn later. The final boss on wave 90 comes in three parts, and nobody heals in between. Super Egg Robo Z learns from you: every phase it turns into the type that beats your best hero. Then the Hyper Eggrobo rises, with your fighter in the middle and a fist on each side: turn around for free, because the fist behind you hits 50% harder. With both fists down Eggman sits in the open cockpit right above you, and you have three turns to beat him before the robot explodes.
- **Sonic-style battle HUD** based on the Tiny Chao Garden UI: a ring counter and your bag always on screen, coloured buttons for your relics, your buffs and a **battle log** that shows every move with its damage in percent, and every teammate's HP and Boost in the party menu.
- **A rank for every wave** (S, A, B or C), shown live on a Sonic Rush-style meter: win within a few turns without getting hit for an S, or clear a duo battle without a single hit for an SS. Your ranks pay out rings in a Sonic Advance 2 "GOT THROUGH" tally when you reach the Sonic Factory, with 10% interest on your savings.
- **Rewards and a shop** after every wave. Rewards come in five rarities, a bit more generous than PokéRogue's: Cores and rings, permanent Chaos Drives, Training, Move and Golden Tickets, Relic Capsules, relic trades with Rouge, and the ultra rare Chaos Fusion and Chaos Echo. Healing mostly costs rings, your bag only holds two items, and income and prices follow one money curve, like PokéRogue. Design notes: [docs/design/rewards.md](docs/design/rewards.md).
- **Exp. Share:** beat Emerl on wave 5 and your bench gets 50% of the EXP (lose to him and your run is over). The rare EXP Share Up reward adds 25%, twice at most. The character in the fight always levels fastest.
- **KOs last.** A teammate who goes down stays down until you beat the zone boss. The shop only sells Revives after wave 30.
- **Auto-save** after every wave. Use Save & Quit in the pause menu (also in the Sonic Factory), or just close the tab, and continue later: in the Sonic Factory if you quit there, otherwise straight back into the fight.
- **Patch Notes** on the title screen show what is new since the last version on the site: every new boss, alive in its own zone, what changed (with the numbers), and what was fixed. A NEW! sticker hangs on the button until you have read them.
- **A wiki for players**, on the same site as the game and behind the WIKI button on the title screen: heroes and their moves, relics, zones, bosses and a beginner guide, with a search over everything. The numbers come straight from the game, so they are right after every update, and Shadow, Silver and the final boss stay behind a spoiler warning (see [docs/design/wiki.md](docs/design/wiki.md)).
- **Learn as you go.** How to Play (on the title screen, or **H** / **?** in game) is split into topics. From the title screen you can also start a short practice fight where Tails walks you through attacking, Boost, items, switching and rewards; your first GAME START offers it too. During your first runs Tails pops up with a tip the first time something new happens: your card and the rank meter, a hero low on HP, a passive, your first zone rank, duo battles, TEAM ULT, relic sets, a zone effect, a rival, a boss, a KO. Turn the tips off in Settings. After a lost run, PLAY AGAIN takes you straight back to team select.

### Controls

| Key | Action |
|---|---|
| Arrow keys / WASD | Move |
| Z / Enter / Space | Confirm |
| X / Esc | Back |
| C | Your stats / move info |
| I | Character kits: passive, moves and ultimate (arrows switch teammates), also while picking a reward |
| V | Enemy: HP, stat stages, traits, type matchup |
| B | Zone: what the zone effect does and how it stands now. Between the two fists of the final boss: turn around |
| J / K / L | Your relics / buffs / the battle log (also buttons at the top left) |
| P | The SCORE window: every rank and your ranks this zone (or click the rank meter) |
| T | Type matchups |
| H | How to play |
| M | Pause menu: settings, how to play, save & quit |

**In the Sonic Factory:** arrows / WASD to walk, down to crouch (or roll while running), up to look up, Space / Z to jump; crouch + jump charges a spin dash. B opens ZONES, M / Esc the pause menu, V the training (or jump into the red pipe; it opens after zone 1): buy new moves there for rings or tickets.

**Mouse:** hover to read, click to take, right click to go back. **Touch:** tap a card to read it, tap it again to take it. Full screens have a BACK button, and in a battle you tap the field to close whatever is open. In a duo battle you tap the enemy you want to hit. On a phone or tablet the music pauses when you switch to another app or tab (or lock the screen) and picks up where it was when you come back; on a computer it keeps playing.

## Tech & Testing

- **Phaser 3** and **TypeScript**, bundled with **Vite**.
- **Vitest** unit tests for the battle rules: damage, stat stages, types, Boost, shop prices, zones, passives, saves and unlocks.
- **Playwright** end-to-end tests that start the real build in Chromium and play it with the keyboard (plus a run with touch only): picking a team, taking turns, winning a wave, switching, KOs, saving and continuing, menus, plus regression tests for bugs found during development. The game is drawn on a canvas, so the tests check the game state instead of pixels; that keeps them stable while the UI changes.
- **GitHub Actions** runs both test suites on every push to `main`, then builds the game and deploys it to GitHub Pages. A failing test blocks the deploy, and the Playwright report (screenshots and traces) is uploaded when something breaks.
- A **balance simulation** (`npm run sim`) plays whole runs without graphics, with the same rules as the game: every team of 3, a few hundred runs each, and writes the results to `sim/results.json`. `npm run sim -- --exp gloveOnce` tries a balance change first (see `sim/run.ts`), and `npm run sim -- --set DIFF.bossHp:2.6` tries a single number (see `sim/tune.ts`).
- An **asset pipeline in Python** (Pillow, NumPy, SciPy) that cuts sprites out of ripped sprite sheets, aligns animation frames on the character's body and builds Phaser texture atlases. Idles that need pixel-perfect alignment are rebuilt from upscaled reference GIFs by sampling the pixel grid back to sprite resolution, also from web GIFs with an uneven scale and compression noise (`tools/build_gif_anim.py`: median per cell, background removed from the edges, a clean palette).
- Layered idles like the Advance games (stand, get impatient, then sit or nap), run-ups, anticipation, knockback and landing dust on attacks, upgraded move animations (lock-on Homing Attack, Sonic's Light Speed Combo, fire-blast Knuckle Punch, spinning discs), ultimates and hit effects are built from sprite animations plus code-drawn effects (lightning, flames, shockwaves, masked cut-in bands), with a short hit-stop on every hit.
- The intro recreates the Mode 7 ocean from Sonic Advance 2 by drawing the water line by line on a canvas, with perspective and distance blending.
- Game data (characters, moves, zones, items) is kept apart from the scenes, so balance changes don't touch battle code.
- The **wiki** is plain HTML and CSS, written by a small Vite plugin (`wiki/plugin.mjs`) from that same game data, at every build and live in the dev server. A unit test checks every link and picture, that no page gives away a spoiler, and it fails when the game changes something that our own tips are about, with the page we have to read again.

## Running locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev      # dev server with hot reload at http://localhost:5173, with the wiki at /wiki/
npm test         # unit tests
npm run e2e      # end-to-end tests (builds the game first; 4 browsers at a time, at a lower priority so the PC stays usable)
npm run sim      # balance simulation (whole runs, every team)
npm run build    # production build in dist/ (the wiki in dist/wiki/)
npm run wiki:checked   # after a change in the game: the texts of the wiki are read again and still right
npm run wiki:art       # new pictures for the wiki (needs Python with Pillow)
```

Add `?test` to the URL (locally or on the live site) for test mode: every character is unlocked, nothing is saved, and in battle the number keys give you full Boost, +10 levels, a skip to the zone boss (your team gets the level it normally has there), the next zone and more (press **T** for the test menu: relics, levels, moves, statuses, waves, enemies and items).

## Project structure

```
src/
  data/          characters, moves, passives, zones, items, saves, settings, unlocks
  scenes/        title/intro, character select, battle, help, settings, credits
  assets/        sprite atlases, backgrounds and menu graphics
  audio.ts       music (streamed, with crossfades) and sound effects
public/audio/    music, sound effects and voices
wiki/            the wiki: its texts, pages, style and pictures
tests/           unit tests (Vitest)
e2e/             end-to-end tests (Playwright)
tools/           Python asset pipeline and the balance simulation
```

## Roadmap

See [ROADMAP.md](ROADMAP.md).

## Credits

Sonic the Hedgehog and all related characters, sprites and music are owned by SEGA and Sonic Team.
This project uses community sprite rips from [The Spriters Resource](https://www.spriters-resource.com/):

- **Characters:** Ren "Foxx" Ramos (Sonic Advance 3, Cheese and the Chao), Bonzai (Super Sonic), Ice (Sonic Advance 2 Sonic, Super Sonic and Tails), AsuharaMoon (Super Sonic, Sonic Advance), Daniel Sidney (Amy, Sonic Advance 2), QuadFactor (Shadow and the team's big moves, Sonic Battle), Shadow Mastah (Super Shadow, Pixeltendo Sonic Battle Project), Joe T.E. (Super Sonic's attacks, fan sprites "Super Sonic: Battle Style Version 3", based on rips by Arsenic)
- **Portraits:** Bacon (Sonic Battle story portraits)
- **Super Sonic artwork (transformation):** SkyLights (Sonic Advance 2 Story Scenes)
- **Eggman:** SkyLights (rip), Dinoshi 64 (organization), QuadFactor (palette)
- **Eggman's machines (the Sonic Advance 2 and 3 bosses):** Flare, raidlandguy, SkyLights, Yo-Yo Boy, Sonikku (`tools/eggbosses/build.py`); how the Aero Egg flies and swings its tail, how the cannon of the Egg Bomber Tank swings and kicks back, and how the hand and the gun of the Egg Saucer move, comes from the [SAT-R Sonic Advance 2 decompilation](https://github.com/SAT-R/sa2)
- **X-Zone and XX backgrounds:** Παρατηρητής
- **Power type icon:** based on the POW icon ripped by Taels (Sonic Battle)
- **Cut-in art and effects:** QuadFactor (Sonic Battle)
- **Badniks:** SkyLights (Sonic Advance 3), Fatazz / Turtle474 (Sonic Advance 2), Spitfya and Techokami (Sonic Advance)
- **Super Egg Robo Z (final boss):** SkyLights (Sonic Advance 3)
- **Hyper Eggrobo (final boss, the two fists and the cockpit):** raidlandguy (Sonic Advance 3) (`tools/build_hyperrobo.py`)
- **Ending art (run win):** EternalLight (Sonic Advance 3)
- **Backgrounds:** Παρατηρητής, Ice
- **Title, menus and intro:** raidlandguy
- **Character select:** Random Talking Bush, EternalLight
- **Objects, monitors and shields:** Spitfya, Roj, Flare, Techokami, Gussprint
- **Sonic Factory (hub):** Spitfya (level map and screens), Techokami (tiles), Ice (springs, Sonic Advance 2 Sonic), Flare (mechanical chao); movement and animation timing from the [SAT-R Sonic Advance 3 decompilation](https://github.com/SAT-R/sa3)
- **Silver:** Moe Mac Cornick (fan sprites, Sonic Battle style), AndreiRei (portrait, goal sign), AretMaw (cut-in art), JustASonicFan (drawing behind his icon)
- **Life icons:** Cyb (Sonic Battle)
- **The trip to space (Super forms, ESP Silver):** Spitfya and Sciz (Hub Skies, Sonic Advance 3), raidlandguy (True Area 53, Sonic Advance 2)
- **Ranks, rank meter and zone results:** Flare (Sonic Rush misc items; Sonic Advance 2 HUD, rearranged by Stonie), tsukiru (Sonic Rush tension bars), Spitfya (Sonic Rush goal rings), riders940 (Sonic Rush rank letters, on the Sonic fandom wiki) (`tools/build_rankfx.py`)
- **Sound effects:** Mr Lange ("Sonic Sounds Complete", Sonic Advance 1, 2 and 3 rips); the names of the numbered sounds come from the [SAT-R Sonic Advance 3 decompilation](https://github.com/SAT-R/sa3) (`tools/build_sa3_sfx.py`)

Gameplay inspired by [PokéRogue](https://pokerogue.net). The layout of the wiki is inspired by the Star Rail wiki of [Prydwen](https://www.prydwen.gg/star-rail/).
Fonts: Press Start 2P by CodeMan38 and, on the wiki, Barlow by Jeremy Tribby (Google Fonts, SIL Open Font License).

Design and development by Duncan, with Claude (Anthropic) as a coding assistant.
