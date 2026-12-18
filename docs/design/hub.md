# The Sonic Factory hub (built Dec 2026, branch `factory-hub`)

**Goal:** the world map is replaced by a place you walk around in. Between zones you play as Sonic in the Sonic Factory from Sonic Advance 3, and you pick the next zone by jumping into one of its monitors, like the zone select in SA3. It should feel like the real game: Duncan asked for movement "1:1 with SA3".

Related: route choices (Calm / Wild) in [routes.md](routes.md), the run structure in [mechanics.md §1](mechanics.md#1-run-structure).

**Duncan's picks (Dec 2026):**
- The real SA3 room, with Sonic only for now.
- Movement and animations taken from the SA3 decompilation; no click-to-walk (it didn't feel good).
- The red pipe is the shop (coming later). A spring brings you up to the monitors.
- A banner on top in the zone-card style.
- Cleared monitors get a CLEAR caption (mock-up D).
- No marker on the one open monitor: its bright picture is enough.
- Always the whole row: the 9 zones and, as the last monitor, the final. It feels satisfying to finally reach that last monitor. The 2 choices on a route choice get a blinking CALM / WILD! caption and a bobbing SA3 arrow under them (mock-up C); the final gets FINAL and a red arrow.
- A run starts with character select, then Tails' starter relic, then the hub, then the first fight.
- A mechanical chao explains the room, because the Sonic Advance sheets have no arrow sign.
- The music is one of the two character select themes.
- Round 5 feedback: "the movement feels super good, Sonic is perfect in the hub".

---

## 1. When you are here

- **Start of a run** (after character select and Tails' starter relic): only Route 99's monitor is open. GO starts wave 1.
- **After every zone boss / main boss** (waves 10, 20, ..., 80), before the next zone. From zone 3 this is where you pick the next zone (see [routes.md](routes.md)).
- **Before wave 90:** all 9 zones are cleared, and the last monitor at the end of the row opens: FINAL, with a red arrow.

`BattleScene.showMap` pauses the fight and launches `Factory` with the same data the old `MapScene` got. The hub answers with `mapdone` and the chosen route option.

## 2. The room

The room is SA3's own Sonic Factory, from Spitfya's level map (two layers). It is widened by 192 px so the row of monitors fits: 768 x 316 GBA pixels, drawn twice as big, so the view is 240 x 135 GBA pixels.

- **Spawn:** bottom right, as a ball facing left, like SA3.
- **Floor:**
  - The red pipe under the machine is the **shop**. For now it is a "SHOP: SOON!" bump.
  - A **spring** against the left wall launches you up (an SA3 spring, strength 9). You can touch it from any side.
- **The machine:** you stand on top of it, under the monitors. The SELECT A ZONE marquee and the blinking up arrow are its screens.
- **Left:** the box with the orange tube is a **ledge**. Run off the machine to the left to land on it. At its edge Sonic teeters.
- **Collision:**
  - Solid: the floor, the walls, the machine, the left boxes, the monitors and the pipe. You bump your head on the monitors and the pipe.
  - Not solid: the drop shadows next to the boxes, because they fall on the wall behind them. That is why the spring can stand right against the wall.
- **The mechanical chao:** a propeller chao from SA3 floats between the pipe and the spawn. When you walk up to it, a talk box at the top types out two pages:
  1. The shop is to the left, and the spring takes you up to the monitors.
  2. ZONES and SHOP at the top work from anywhere.

  The box is a Heroes bold box with keyword colours. Tap it to skip ahead. It closes when you walk far away or go up onto the machine.
- **Music:** one of the two character select themes. When you come straight from character select, that track keeps playing.

## 3. The monitors

- **The row:** 10 monitors, every 60 px (SA3 spaces them 64 px apart; this way a tenth fits). There is one per zone, always in the same order (`HUB_ZONES`): Route 99, Leaf Forest, Sunset Hill, Music Plant, Toy Kingdom, Twinkle Snow, Ice Paradise, Hot Crater, Sky Canyon. The last one is the final, locked until all 9 zones are cleared.
- **States:**
  - **Open:** the zone's picture, nothing else.
  - **Cleared:** a dimmed picture with a green **CLEAR** caption bar at the bottom of the screen.
  - **Locked:** grey static.
- **Pictures:** SA3 zones use their SA3 zone-select icon. Zones from Advance 1 and 2 show a crop of their own battle backdrop (`ART_CROP`), the same art as the banner and the zone cards.
  - Ice Paradise, Hot Crater and Sky Canyon show it at half size (every other pixel, so it stays on the GBA grid). That fits more of the level in the screen: the searchlights over the ice-blue city, the rock above the clouds, and the misty mountains.
  - Hot Crater also gets the embers from its battles, rising through the screen.
- **Route choice (2 options):** the whole row stays. The 2 choices are open in their own spots, so you see your whole run: what you cleared, where you can go, and what is still locked.
  - Each choice has a blinking **CALM** (blue) or **WILD!** (red) caption.
  - Under it bobs the up arrow from SA3's screens, in the same colour.
  - The 2 choices always come from the same tier, so they hang close together.
  - ZONES shows their zone cards with Calm on the left and Wild on the right, as on the old map.
- **Final zone:** the last monitor shows the Altar Emerald, with a blinking **FINAL** caption and a red arrow under it, like the Calm / Wild monitors. While it is still locked, the banner says "Clear all 9 zones to open this one".
- **Jumping in:** jump against an open monitor from below. Sonic gets pulled into the screen, then the zone card opens. A locked or cleared monitor bounces you back with a word (LOCKED / CLEAR!).
- **The zone card:**
  - **Contents:** the zone banner (art, name, ZONE n, CALM / WILD! tag), the zone effect and, on a choice, what Calm or Wild does.
  - **Buttons:** **GO!** (Z) goes to the zone, **INFO** (I) opens the zone window, **BACK** (X) closes the card.
  - **Keyboard:** A/D or the arrow keys move between the buttons, and Z / Enter / Space presses the chosen one. It starts on GO!. The chosen button gets a gold edge (white on the gold GO!), the same as with the mouse. Each button's own key works too.
  - **The zone window** is the same one as on the zone cards: tabs for every part of the effect, Calm / Wild on a choice, and the badniks. READY goes to the zone.
  - **Leaving the card:** if Sonic jumped in, he jumps back out of the screen.
- **Mouse and touch:**
  - **ZONES** (B) opens the card of the open zone. On a choice it opens the two zone cards with the zone window, like the old map.
  - **SHOP** (V) shows "SHOP: SOON!" for now.
  - Tapping an open monitor opens its card.
  - On a controller, SHOP and ZONES are the left and right shoulder buttons.

## 4. The banner

- **Layout:**
  - Along the top runs a banner in the zone-card style: a picture of where you are, the name, and a sub line under the name.
  - Only a route choice gets a tag, CALM or WILD!, next to the name; the name and the line under it say the rest. (ZONE n, CLEAR, LOCKED, JUMP IN! and SOON were dropped, Duncan's call.)
  - SHOP and ZONES sit on the right; the sub line can run up to the SHOP button.
  - On the zone card the CALM / WILD! tag sits on the right instead. The final's card adds the Altar Emerald.
  - The Factory's own picture is rendered live from the room, so its monitors show their real state.
- **When it changes:** when Sonic stands under a monitor (or under the pipe) for 12 frames. The old banner fades out, and the name and sub line slide in.
- **What it says:**
  - The Factory itself shows just its name, centred: the chao, the monitors and ZONES already explain the room. The zone number is on the zone card (ZONE n).
  - Under a monitor, the banner shows the zone and its effect, plus CALM / WILD! on a choice.
  - A cleared zone says "Cleared!"; a locked one shows ??? and what you have to clear first.
- **Control hints** at the bottom fade out after your first move, or after 6 seconds. On touch they stay ("TAP ZONES TO PICK A ZONE").

## 5. Movement (1:1 with SA3)

The numbers come from the SAT-R/sa3 decompilation (github.com/SAT-R/sa3, commit 5387e28, `src/game/sa3/stage/player.c`). They are in pixels per frame at 60 frames per second (`HUB_PHYS` in `src/data/hub.ts`).

| | |
|---|---|
| Acceleration | 0.03125 / 0.046875 / 0.0546875 / 0.0625 / 0.0703125 with 0-10 / 11-49 / 50-99 / 100-149 / 150+ rings (your rings from the run) |
| Brake (pushing against your speed) | 0.25; from 2.25 and up with the brake animation and skid dust, slower = turn on the spot |
| Friction (no buttons) | 0.03125 |
| Top speed (running) / cap | 7.5 / 9.5 (rolling 12) |
| Jump | 4.875 up; let go early = cut to 3 (a tap is about 26 px, a full jump about 70 px). No movement on the jump frame itself, like SA3 |
| Gravity / max fall | 42/256 per frame / 15 |
| Air control | 2x acceleration, up to 7.5 (spin jump 10); none after jumping out of a roll |
| Roll | down while running (0.5 and up); left/right do nothing, you stand up under 0.5 |
| Crouch, look up | down / up while standing still; after 40 frames the camera pans (up 70, down 60) |
| Spin dash | crouch + jump. Charge starts at 2; every press = max(charge + 2, 8); it fades by 1/32 per frame. Release speed 6 + 0.375 per whole point (max 9) |
| Spring | 9 up; keeps your sideways speed; the jump can't be cut short |
| Size | 18 wide, 28 tall standing, 18 rolled up; feet sensors 8 px left and right of the middle |

- **Smooth on every screen:** the physics runs in fixed steps of 1/60 s, and drawing happens between the last two steps. Everything sits on whole GBA pixels.
- **Camera (like SA3):**
  - It locks to Sonic sideways, with a look-ahead of up to 40 px that moves 1 px per frame.
  - Vertically it moves only when it has to: on the ground it eases to the right height, and in the air only near the edge of the screen.
- **Keys:**
  - A/D or the arrows to move; S/down to crouch or roll; W/up to look up.
  - Space or Z to jump.
  - B = ZONES, V = SHOP.

## 6. Animations

The frames come from Ren "Foxx" Ramos' SA3 Sonic sheet. Their order and timing come from the decomp's animation scripts (`src/data/sa3/animations/animations.c`). The idle is the same as in battle. The spring jump comes from the Sonic Advance 2 sheet (Ice, row 18), because the SA3 sheet doesn't have it.

- **Standing:**
  - **Idle** is the battle idle.
  - After 6 seconds of standing still comes the **long wait**.
  - **Look up** and **crouch**.
- **Running:**
  - **Run** has 5 phases. The legs speed up with your speed (0.75 x the speed), and a new phase starts at its first frame.
  - **Turn** and **skid turn**.
  - **Brake**, with a top-speed version (from above 7: the hand on the ground).
  - A dust cloud comes off the feet when braking.
- **Rolling:**
  - **Spin dash** squeezes on every press, with its dust cloud.
  - **Roll** and the **jump ball**.
  - **Uncurl** just before landing.
- **Spring:** rise, turn at the top, fall.
- **Walls and edges:**
  - **Push** (frames 8.0-8.6): the hands stay on the wall.
  - **Teetering** on an edge, facing it or with your back to it.
- **Alignment rules:**
  - In a cycle the body and face stay still.
  - Anchor on whatever touches something: the hands on a wall, the feet on the floor.
  - The back foot stands on the platform line.
  - Check every frame range against the decomp: an edge frame in the push loop made it glitch.
- **Overview GIF:** `python tools/factory_overview.py` (to `.dashtmp/rec`).

Sounds (SA3): jump, spin dash charge, release, spring and skid (SE_STOPPING, 115).

## 7. Code, tools and tests

- **Rules:** `src/data/hub.ts`, with no Phaser so it can be tested. It holds `HUB_PHYS`, `hubStep` (one frame: input, speed, then collision), `factoryRoom` (the room's blocks), `tvBlocks` (a monitor as two blocks: the case and its stand), `hubPlan` (which monitors hang, and in what state) and `HUB_ZONES`.
- **Scene:** `src/scenes/FactoryScene.ts`. It holds the room, Sonic, the monitors, the chao, the banner, the card with INFO and the ZONES menu.
- **Assets:** `python tools/build_factory.py "../Sonic Factory" src/assets` builds `src/assets/factory/`:
  - `factory_room.png` and `factory_pipe.png`;
  - `room.json`, which holds the floor, walls, machine, ledge, spring, monitor size, spots and spawn;
  - the monitor (`factory_tv.png`);
  - the zone icons and the tiles;
  - the atlas `factory.png/json/_anims.json` with Sonic, the spring, dust, screens, static, the chao and the arrow.
- **Sources** (outside the repo, in `Sonic Factory/origineel`):

  | File | What | Ripped by |
  |---|---|---|
  | `sonic_factory_spitfya.png` | the level map and screens | Spitfya |
  | `tileset/sfcg/3.png` | the monitor | Techokami |
  | `sa3_Sonic_the_Hedgehog.png` | Sonic | Ren "Foxx" Ramos |
  | `sa3_springs_ice.png` | springs | Ice |
  | `sa3_common_objects_flare.png` | the mechanical chao | Flare |
  | `sa2_Sonic_ice.png` | the spring jump | Ice |
  | `sa2_effects_spitfya.png` | dust | Spitfya |

  All of them are credited in the Credits screen.
- **Tests:**
  - `tests/hub.test.ts`: SA3 acceleration, braking, jump heights, roll, spin dash, the room, the spring from the side, the ledge, push and teeter, solid monitors, and the monitor plans (the full row, also on a choice).
  - e2e: `sonic factory: all nine monitors, the calm and wild ones open; ZONES opens the zone cards and window, READY takes you there`.
  - The boss tests walk through the hub with `throughFactory`.

## Open

- **The shop** in the pipe (and behind the SHOP button): ideas in [shop.md](shop.md).
- **More characters** than Sonic in the hub.
- **`MapScene`** and the world map art are no longer used. Delete them if the hub stays.
