# The Sonic Factory hub (built Dec 2026, live since 20 Dec)

**Goal:** the world map is replaced by a place you walk around in. Between zones you play as Sonic in the Sonic Factory from Sonic Advance 3, and you pick the next zone by jumping into one of its monitors, like the zone select in SA3. It should feel like the real game: Duncan asked for movement "1:1 with SA3".

Related: route choices (Calm / Wild) in [routes.md](routes.md), the run structure in [mechanics.md §1](mechanics.md#1-run-structure).

**Duncan's picks (Dec 2026):**
- The real SA3 room, with Sonic only for now.
- Movement and animations taken from the SA3 decompilation; no click-to-walk (it didn't feel good).
- The red pipe is the **training**: jump into it (or press TRAIN, V) to buy moves. A spring brings you up to the monitors.
- A banner on top in the zone-card style.
- Cleared monitors get a CLEAR caption (mock-up D).
- No marker on the one open monitor: its bright picture is enough.
- Always the whole row: the 9 zones and, as the last monitor, the final. It feels satisfying to finally reach that last monitor. The 2 choices on a route choice get a blinking CALM / WILD! caption and a bobbing SA3 arrow under them (mock-up C); the final gets FINAL and a red arrow.
- A run starts with character select, then the hub, where Tails gives you your starter relic on your path, then the first fight.
- A mechanical chao explains the room, because the Sonic Advance sheets have no arrow sign.
- The music is one of the two character select themes.
- Round 5 feedback: "the movement feels super good, Sonic is perfect in the hub".

---

## 1. When you are here

- **Start of a run** (after character select): first Tails and the start relic (see the end of this page), then only Route 99's monitor is open. GO starts wave 1.
- **After every zone boss / main boss** (waves 10, 20, ..., 80), before the next zone. From zone 3 this is where you pick the next zone (see [routes.md](routes.md)).
- **Before wave 90:** all 9 zones are cleared, and the last monitor at the end of the row opens: FINAL, with a red arrow.

Before the Factory opens at the start of a new zone, `BattleScene.payZone` shows the zone results ("GOT THROUGH", the rank of every wave, RANK BONUS + RING BANK = TOTAL; see [rings.md](rings.md)) and adds the rings, so they are there for the training. `BattleScene.showMap` then pauses the fight and launches `Factory` (`FactoryData`: the zone order, from/to, the step, the route options, your team and wallet for the training). The hub answers with `mapdone` and the chosen route option. The team arrives fully healed: every boss heals everyone now (see mechanics.md, section 6), and the music of the cleared zone plays until you are here.

**Pause menu (Duncan, 19 Dec 2026):** **M** or **Esc** while you walk around, or the menu button (three stripes) at the top right next to TRAIN and ZONES, opens the same pause menu as in a fight (`PauseScene`, here with SONIC FACTORY instead of a wave). The Factory is the last scene in the list, so the pause menu, Settings and How to Play are brought on top. **Save & Quit** sends `savequit`: the fight under the Factory copies back what the training changed (rings, tickets) and saves, then both scenes stop. **Continue** puts you back in the Factory (at the start of a run with Tails if you had not taken the start relic yet, `startHub` in the save). Once you leave the Factory the run saves again with `hubDone`, so Save & Quit in that first fight of the zone continues straight in the fight. Not while Tails' choice, a card, the training or ZONES is open.

## 2. The room

The room is SA3's own Sonic Factory, from Spitfya's level map (two layers). It is widened by 192 px so the row of monitors fits: 768 x 316 GBA pixels, drawn twice as big, so the view is 240 x 135 GBA pixels.

- **Spawn:** bottom right, as a ball facing left, like SA3.
- **Floor:**
  - The red pipe under the machine is the **training** (19 Dec 2026): bump it from below and the training opens. Its banner says "TRAINING: Jump in: new moves for rings".
  - A **spring** against the left wall launches you up (an SA3 spring, strength 9). You can touch it from any side.
- **The machine:** you stand on top of it, under the monitors. The SELECT A ZONE marquee and the blinking up arrow are its screens.
- **Left:** the box with the orange tube is a **ledge**. Run off the machine to the left to land on it. At its edge Sonic teeters.
- **Collision:**
  - Solid: the floor, the walls, the machine, the left boxes, the monitors and the pipe. You bump your head on the monitors and the pipe.
  - Not solid: the drop shadows next to the boxes, because they fall on the wall behind them. That is why the spring can stand right against the wall.
- **The mechanical chao:** a propeller chao from SA3 floats between the pipe and the spawn. When you walk up to it, a talk box at the top types out two pages:
  1. The shop is to the left, and the spring takes you up to the monitors.
  2. ZONES and TRAIN at the top work from anywhere.

  The box is a Heroes bold box with keyword colours. Tap it, or press **Z** or **Enter**, to finish the text or go to the next page; **X**, **Esc** or **Backspace** closes it right away (Duncan, 20 Dec 2026; Tails' talk too, and what comes after it still happens). Esc first closes the talk; press it again for the pause menu. Space still jumps, so you can keep walking and jumping while it talks. With ZONES or the training open, the keys belong to that window. It closes when you walk far away or go up onto the machine.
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
  - The half-size picture of a zone comes from `zoneArtHalf` in `zoneCards.ts` (28 Dec 2026), because the PATCH NOTES use the same small pictures.
- **Route choice (2 options):** the whole row stays. The 2 choices are open in their own spots, so you see your whole run: what you cleared, where you can go, and what is still locked.
  - Each choice has a blinking **CALM** (blue) or **WILD!** (red) caption.
  - Under it bobs the up arrow from SA3's screens, in the same colour.
  - The 2 choices always come from the same tier, so they hang close together.
  - ZONES shows their zone cards with Calm on the left and Wild on the right, as on the old map.
- **Final zone:** the last monitor shows the Altar Emerald, with a blinking **FINAL** caption and a red arrow under it, like the Calm / Wild monitors. While it is still locked, the banner says "Clear all 9 zones to open this one".
- **Jumping in:** jump against an open monitor from below. Sonic gets pulled into the screen, then the zone card opens. A locked or cleared monitor bounces you back with a word (LOCKED / CLEAR!).
- **The zone card:**
  - **Contents:** the zone banner (art, name, ZONE n, CALM / WILD! tag), the zone effect and, on a choice, what Calm or Wild does.
  - **Buttons:** **INFO** (I) opens the zone window and **BACK** (X) closes the card; they sit side by side. Under them is a big gold **GO!** (Z) that goes to the zone, like READY in the zone window (Duncan, 19 Dec 2026).
  - **Centring:** the text box is as wide as its text, never narrower than GO!. The box, the buttons and GO! are centred on the screen, counting the slant of their edges.
  - **Keyboard:** the arrow keys or WASD pick a button: up goes to the row with INFO and BACK, down goes back to GO!, and left/right moves between INFO and BACK. Z / Enter / Space presses the chosen one, which starts as GO!. The chosen button gets a gold edge (GO! turns light gold with a white edge), the same as with the mouse. Each button's own key works too.
  - **The zone window** is the same one as on the zone cards: tabs for every part of the effect, Calm / Wild on a choice, and the badniks. READY goes to the zone.
  - **Leaving the card:** if Sonic jumped in, he jumps back out of the screen.
- **Mouse and touch:**
  - **ZONES** (B) with one open zone (Route 99 and Leaf Forest, the final zone, or a tier with one zone left) shows **NEXT ZONE**: the same band with that one zone over its full width (name and zone effect, or "NO ZONE EFFECT"), INFO and BACK under it, and a big **GO!** under those (Duncan, 19 Dec 2026). Z, Enter or a click on the band also goes there. The final zone has no INFO.
  - On a choice, ZONES shows both zones in a wide band across the middle of the screen, split by a slanted line with OR on it. Calm is on the left and Wild on the right (Duncan's mix of the VS and banner mock-ups, 19 Dec 2026).
    - Each part shows the level itself (its battle backdrop at 2x), the name, the zone effect in its colour, and what Calm or Wild means ("Normal enemies" / "Tougher enemies, x1.5 rings"; Calm healed 25% until 19 Dec 2026). The CALM / WILD! tag sits on top.
    - Left / A picks the left part (Calm), right / D the right one (Wild), or the mouse: it lights up with a white edge, and the other one darkens. (Until 19 Dec 2026 every arrow flipped the choice, so left on Calm picked Wild.)
    - **The part you point at moves:** the still picture is swapped for the real battle backdrop with its ambience, masked to that part (the spotlights of Ice Paradise sweep, snow falls on Twinkle Snow, embers in Hot Crater, ...). Pointing elsewhere puts the still picture back. `liveZone` in zoneCards.ts; `startAmbience` can run in a box for this.
    - A click or Z goes to that zone; on touch, the first tap only picks it.
    - **INFO** (I, left of BACK) opens the zone window of the chosen zone. Left/right on the keyboard switches it to the other zone, up/down goes through the tabs, and READY goes to the zone shown.
  - **TRAIN** (V) opens the training (was "SHOP: SOON!"); see [shop.md](shop.md).
  - Tapping an open monitor opens its card.
  - On a controller, TRAIN and ZONES are the left and right shoulder buttons.
- **The zone window** (Duncan picked mock-up D and asked for Heroes bold, 19 Dec 2026):
  - One slanted Heroes bold box (lean 12, thick ink edge, Heroes blue with the diagonal stripes), like the other panels in the game.
  - **The header is the band:** on a choice, both zones, split by the slanted line with OR. The zone shown moves (its real backdrop and ambience). The other one is dark, with a small white arrow that bobs towards the outside; hovering lights it up a little, and a click switches the window to it. The CALM / WILD! tags sit on top of each half. With one zone, the header is that zone over the full width (from a monitor with Calm/Wild: the effect and what Calm or Wild does on one line).
  - Under the header runs an ink line with gold in it, like the divider.
  - The tabs are bold boxes along the slanted left edge (the chosen one sticks out with a white edge).
  - The page is a dark bold box, with its title as a tab in the topic's colour on its top edge.
  - READY sits on the bottom edge in the middle; the back arrow (smaller) sits bottom right.
  - Every page fits: checked for all zones, Calm and Wild, every tab (`tools/mock/_pagefit.mjs`, not in the repo).

## 4. The banner

- **Layout:**
  - Along the top runs a banner in the zone-card style: a picture of where you are, the name, and a sub line under the name.
  - Only a route choice gets a tag, CALM or WILD!, next to the name; the name and the line under it say the rest. (ZONE n, CLEAR, LOCKED, JUMP IN! and SOON were dropped, Duncan's call.)
  - TRAIN and ZONES sit on the right; the sub line can run up to the TRAIN button.
  - On the zone card the CALM / WILD! tag sits on the right instead. The final's card adds the Altar Emerald.
  - The Factory's own picture is rendered live from the room, so its monitors show their real state.
  - The banner is wider than most backdrops, so a mirrored copy goes next to them. The mountains of Sky Canyon are a plain picture for that reason (28 Dec 2026): as a repeating strip they started over halfway, with a hard edge.
- **When it changes:** when Sonic stands under a monitor (or under the pipe) for 12 frames. The old banner fades out, and the name and sub line slide in.
- **What it says:**
  - The Factory itself shows just its name, centred: the chao, the monitors and ZONES already explain the room. The zone number is on the zone card (ZONE n).
  - Under a monitor, the banner shows the zone and its effect, plus CALM / WILD! on a choice.
  - A cleared zone says "Cleared!"; a locked one shows ??? and what you have to clear first.
- **Control hints** at the bottom stay until you move or jump yourself (not when you land from the spawn, and no timer: a new player who waits still sees them). On touch they stay ("TAP ZONES TO PICK A ZONE"). With keys they read "WASD MOVE    SPACE JUMP" (Duncan, 20 Dec 2026: shorter and clearer than "A D MOVE  S DUCK  SPACE JUMP"; W looks up and S ducks, so WASD covers it).
- While Tails or the chao talk to Sonic, or the relic window is open, he stays standing (his wait timer does not run); after the talk he lies down again after the usual 6 seconds.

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
  - B = ZONES, V = TRAIN.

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
  - The back foot stands on the platform line (Tails too: his Advance 2 sprites also have the back foot 1 px higher).
  - Lying down (the long wait): the body rests on the floor line, not the hand. Lined up on the lowest pixel (his hand), his body floated 2 px (Duncan). The lying frames are 2 px lower now (frames 4-5 of the wait 1 px), so the hand lies in front of him over the floor edge, like the front foot (`tools/build_factory.py`).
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
  - e2e: `sonic factory pause menu (M): Save & Quit there continues in the Factory; Save & Quit in the next battle continues in that battle`.

## Open

- **The training** in the pipe (and behind the TRAIN button) is built; ideas for more Factory things (Tails' Workshop, ...) are in [shop.md](shop.md).
- **More characters** than Sonic in the hub.

## Start relic in the Sonic Factory (built 19 Dec 2026)

Duncan: "character select > relic screen > hub feels a bit weird", and the separate relic screen feels out of place. His pick of four ideas, adjusted: Tails stands next to an item monitor in the Factory, and you choose your relic with him while the hub stays visible (no good workbench sprite fits the style, and no broken-monitor sprites are known).
- **Unskippable without a wall:** Sonic spawns on the right and the spring is on the far left, so you always walk past Tails. When you reach him, Sonic stops and the choice opens. The zone monitors stay dark until you have picked.
- **The choice:** a panel at the top (Tails' portrait and line, the 3 starters, the Eggman relic and RANDOM, the explanation below, Z TAKE, no BACK). Sonic and Tails stay visible on the floor below it.
- **After the pick:** "NEW RELIC!" at the top, the relic pops out of the monitor, Tails flies off. Only on the first visit of a run, so nobody thinks you get a relic every zone. The mechanical chao waits until Tails is gone (they stood on the same spot).
- Mock-ups: `tools/mock/tailsHubMock.ts`, `tails_hub_flow.png`.

**Version 2 (19 Dec 2026, Duncan's notes on the mock-up):** the three steps stay; the window had to be prettier and cleaner.
- **The Sonic Rush goal ring instead of the monitor:** the spinning ring with the star (Spitfya's Rush goal ring sheet, frames `gring_0..9` in the `rankfx` atlas), about as big next to Sonic as in Rush. After you pick, it is collected like in Rush: a white flash, the ring is gone, sparkles (`gspark_0..7`) burst around it and the relic jumps out of it.
- **Tails:** before you reach him he hovers and waves (Duncan's GIF, `tails_wave`) with a small shadow on the floor, so you can see he floats on purpose. When you reach him he lands and cheers (the old Advance 2 victory from the sheet, free now that the battle has the new one). After the pick he flies off (`tails_fly`), and only then does the chao come.
- **The window:** a Heroes window at the top like RELICS and SCORE, a gold TAILS' GADGETS tab with his face in it, his one line in the middle, the cards in the colour of their set with a tag on top (gold on the chosen card, which also rises a little), RANDOM with a wobbling "?", and the explanation in one box below in the set colour, centered. "< > PICK" and "Z TAKE IT" bottom right, no BACK. NEW RELIC! comes just below the hub's top bar.
- Mock-up: `tools/mock/tailsHubMock2.ts` and `_tailshub2.mjs`, GIF `tools/mock/tails_hub_v2.gif`. Still a proposal until Duncan says OK.

**Round 2 (19 Dec 2026):** Duncan liked the rest "for now", with three notes:
- **Tails' back foot on the floor**, the same rule as Sonic: in the Advance 2 sprites the back foot is 1 px higher than the front foot, so lining up the lowest pixel left the back foot floating. Tails now stands like Sonic (origin at the floor + 3: SINK 1 plus the 2 empty rows), so his back foot rests on the floor's top line and the front foot is 1 px over it.
- **No freeze frame while you pick:** after cheering once he plays his idle (the battle idle, tails wagging) until you take a relic, and then he flies off.
- **The ring a bit smaller:** 48 px instead of 64 (`gring48_0..9`: averaged down and snapped back to the ring's own colours, so the pixels stay clean). The ring is 42 px inside its 48 px cell, so its origin is (21/48, 42/48); it floats 4 px above the floor.
- `tools/build_tails_hub.py` builds the hub Tails (idle, cheer and fly) from the battle sheet with every frame in the same place: the standing frames on the toe of the back shoe (in the old victory his feet sat 5 to 8 px further and slid within the animation), the flying frames on his eyes. Hovering he is 4 px further, so his eyes stay in place when he lands.

**Built (19 Dec 2026, Duncan: "ja is goed!"):** one change from the mock-up: the relic no longer jumps out of the ring. You just collect the ring and it flashes away ("perfect"). In the game (`src/scenes/tailsGift.ts`, wired into `FactoryScene` and `BattleScene.showMap`):
- **When:** only at the start of a run (not in the tutorial, not when you continue a run). The old separate RELICS start screen is gone.
- **Unskippable:** Sonic stops as soon as he is on the ground left of Tails' reach (x <= 628), so jumping over him doesn't help. ZONES and TRAIN are hidden and B / V do nothing until you have picked, and the chao waits until Tails is gone. With touch you can't walk, so it starts by itself a second after Sonic lands; with the mouse you can also click Tails or the ring.
- **The window:** left / right (A / D) picks, Z takes it, R = RANDOM; the mouse points and clicks; touch: the first tap reads a card, the second takes it. No BACK. A random pick shows its real name on NEW RELIC!.
- **After:** the ring flashes away with sparkles (sound `ringcollect`), NEW RELIC! comes just under the hub's top bar (`relicget`), and TRAIN and ZONES come back. In the first fight only RELICS lights up (no second NEW RELIC! card).
- **Round 3 (19 Dec 2026, Duncan's notes on the build):**
  - **Tails tells you the way, not the chao:** once NEW RELIC! is gone, Tails says what the chao used to say (the training to the left, the spring up to the monitors, ZONES and TRAIN up top) in the same talk box, with his portrait and a TAILS tag. When the talk ends (or you walk far away or up the machine) he flies off. The chao does not come on this first visit; from the next visit (after zone 1) the chao is there instead of Tails.
  - **An arrow above Tails** while he waits: the SA3 arrow from the monitors, upside down and gold, bobbing above his head, so you know to walk or click there.
  - **The talk box no longer cuts off letters:** the mask that types the text stopped 1 px too early, so the bottom of a g, p or y (and its outline) was missing ("sprinq"). Each line's mask now runs from just above the letters to where the next line starts.
  - The chao now says TRAINING and TRAIN instead of SHOP (the pipe is the training; the button says TRAIN).
- **Round 4 (19 Dec 2026):**
  - **Tails explains the hub only once:** the first time (remembered in localStorage, `sonic-rogue-tails-intro`, apart from the Tails tips, which many players turn off); after that he just says "Good luck out there, Sonic!" and flies off. If Sonic is already far away when Tails would talk, he flies off at once and the explanation waits for the next run.
  - **A ticket for the training:** while you have a ticket, green, purple or gold (and the training is open), TRAIN has a gold border (`KeyBtn.mark`) and the white SA3 arrow bobs under the pipe. Both go away once you have used your tickets.
  - The chao stays as it is (you just run past it), and the hub keeps Sonic as the walker for now (Tails and Knuckles have their own mechanics); walking as your leader is on the list for later.
- **The training opens after zone 1** (Duncan, 19 Dec 2026; details in [shop.md](shop.md)): on the first visit it is shut (static and CLOSED on the little screen above the pipe, no TRAIN button, Tails says it opens after your first zone); on the visit after zone 1 the chao tells you it is open now and the banner says "Now open!" (OPEN! on the screen and a gold arrow under the pipe were removed again at Duncan's request). `PIPE_SCR` in FactoryScene is that little screen (the machine's blinking arrow screen, measured in factory_room.png).
- **Tests:** e2e "start relic in the sonic factory" walks to Tails, takes the second card and goes to wave 1. The other tests still skip the start (`__skipStartRelic`).


