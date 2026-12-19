# Routes: choosing your path (built Dec 2026)

**Goal:** the run is not one fixed line any more. After every zone you choose where to go next and how hard you want it. Choices lead to more relaxed or to high-risk, high-reward areas (Duncan's note in the zone doc).

**Picked (Duncan, Dec 2026):** A + B, Hades style.
- **A. Choose the order:** after every zone you pick the next zone out of 2 open zones.
- **B. Wild zones:** some zones are **Wild** at that moment (like a Chaos gate in Hades): tougher fights in exchange for more rewards. A zone is Wild or Calm when it's offered; you don't pick that per zone. Picking the Wild zone *is* the choice.
- **C. Real forks** (pick a zone and skip the other) come later, once there are more zones than zone slots. Right now there are 9 zones for 9 zone slots (90 waves), so skipping a zone would leave the run short.

Related: zone effects in [mechanics.md §12.1](mechanics.md), rewards in [rewards.md](rewards.md), difficulty in [difficulty.md](difficulty.md).

---

## 1. When you choose

- In the **Sonic Factory** (the hub, [hub.md](hub.md); before that the world map), after every zone boss / main boss (waves 10, 20, ..., 80), before the next zone starts.
- **Route 99** is always the first zone (no choice; the tutorial zone).
- **Leaf Forest** is always zone 2 and never Wild (no choice).
- From zone 3 on you choose the next zone out of 2. One of them can be Wild.
- When only one zone is open (the last zone of a tier), there is no choice: the hub shows the row of 9 monitors with only that zone open, and that zone is never Wild.
- Wave 90 (final boss) has no choice.

## 2. Which zones are offered (A)

The 7 zones after Leaf Forest are in 3 tiers, so the heavy zones still come late:

| Tier | Zones |
|---|---|
| 1 (middle) | Sunset Hill, Music Plant, Toy Kingdom |
| 2 (middle-late) | Twinkle Snow, Ice Paradise |
| 3 (end) | Hot Crater, Sky Canyon |

- **Offer:** 2 open zones from the lowest tier that still has open zones. You can never jump to a higher tier early: if the tier has only 1 open zone left, that zone is the only option (e.g. after Sunset Hill and Music Plant you go to Toy Kingdom).
- **Order matters:** enemies get 8% stronger per zone *slot* (not per zone), so a hard zone early is harder for your weaker team, but gives its rewards sooner.
- **Zone effects make it a real choice:** they counter certain teams.
  - Twinkle Snow (Frostbite) is rough with a small team.
  - Ice Paradise and Sky Canyon punish stat stacking.
  - Toy Kingdom (Gachapop) is a gamble.
  - Pick the zone that suits your team now, or build up first.
- Music Plant and Toy Kingdom no longer have to be next to each other.

## 3. Wild zones (B)

- **Only on maps with 2 options** (in a normal run: zones 3, 4, 6 and 8, so 4 maps).
- **Every map with 2 options has 1 Calm and 1 Wild zone** (which one is Wild is random). So you always choose: the Wild area, or the Calm one.
- That makes **4 Wild offers per run**; you decide how many you take (0-4).
- What makes it interesting: the zone that suits your team isn't always the Calm one. A Wild Sunset Hill (no zone effect) against a Calm Twinkle Snow (Frostbite) is a real trade-off.
- Balance: Wild must not be the obvious pick every time. If the sim shows good players always take Wild, the Wild rewards go down (or the risks up).
- A Wild zone counts for all 10 waves (rival and zone boss included). You're locked in until you beat the zone boss or Eggman.

| | 🔵 Calm | 🔴 Wild |
|---|---|---|
| Enemies | normal | +15% HP and ATK |
| 2v2 duo battles | normal chance | 2x chance |
| Rival (wave 5) | normal | +1 shield |
| Rings | normal | x1.5 |
| Reward cards | normal | a better chance at a higher tier |
| On arrival | the team heals 25% max HP | nothing |
| Zone boss | normal rewards | also drops a relic (pick 1 of 3) |

Duncan: these rewards are fine for now (tune with the sim later).

## 4. Stops on the routes (later)

(Written when Calm/Wild was a route choice; with Wild zones the stops can simply depend on the zone you walk to.)

When events, the shop and the campfire are built, they become **stops on the routes** between two zones (an icon on the dotted line that the character walks past):
- **Calm routes:** campfire (heal / train) or shop.
- **Wild routes:** event (high risk, high reward) or a treasure chest (relic).

This gives events/shop/campfire a natural place without a separate map screen.

## 5. Map screen

(This was the world map. Since Dec 2026 the choice happens in the Sonic Factory hub: the row of 9 monitors stays, and the 2 choices are open with a blinking CALM / WILD! caption and a blue or red arrow under them. ZONES shows the zones in a band, and INFO opens the zone window (now one slanted Heroes bold box with both zones in its header). See [hub.md](hub.md).)


- Like now: the character's head stands on the zone it just cleared; the visited trail is faded.
- **One line per zone:** a single dotted line (SA2 style) leads to each offered zone. The selected zone blinks. A Wild zone has a red badge on its marker.
- **Choosing:** left/right picks a zone, confirm walks there (like now). No second prompt.
- **Info box at the bottom** (instead of the emeralds while choosing), in the Heroes bold style: zone name and its zone effect in one line, with a CALM / WILD! tag. Red for Wild, blue for Calm.
- **I: Info** (bottom right of the box): opens a bigger box about the selected zone: the full zone effect, and what Calm / Wild does (risks and rewards). I or X closes it. Keywords get the usual text colours (numbers gold, good things green, bad things orange, mechanics cyan), so you can read it at a glance instead of a wall of text.
- **Header:** "ZONE n" on the left, "CHOOSE YOUR ZONE" on the right.

## 6. Saving and the rest of the game

- The run save gets the chosen zone order so far (`zoneOrder` grows step by step instead of being rolled at the start) and the route per zone (`routes`).
- A reload on the map screen shows the same 2 options (seeded).
- The sim needs a route policy (e.g. always Calm, always Wild, Wild when HP is high) to tune the numbers.
- Wild has to be worth it: the target is that a good player takes Wild most of the time, and Calm is the right call when the team is hurt.

## Open questions

- Relics can change this later (e.g. an Eggman relic: both zones Wild, or a Wild zone on single-option maps too).
- **The Calm heal (25% on arrival):** with 1 Calm + 1 Wild per choice map, the heal fits the Calm zone you pick there. Proposal: zones without a choice (5, 7, 9) don't heal, so it doesn't buff the base game.
- **Wild relic:** from any rarity, or common/uncommon only?
- Does the route also change the zone effect (e.g. Wild = stronger zone effect)? Proposal: no, keep the zone effect the same so it stays readable.

## Built (Dec 2026)

- **Code:** rules in `src/data/routes.ts` (`ZONE_TIERS`, `routeOptions`, `applyRouteChoice`, `WILD`, `CALM_HEAL`, `WILD_TIER_ODDS`, `WILD_BOSS_TIER_ODDS`), the map in `src/scenes/MapScene.ts` (choose mode), hooks in `BattleScene.startWave`, `calmRest`, `isWild`, `refreshWildTag`, `offerRelics` and the ring and reward code.
- **Map:** one dotted line per offered zone, the selected one red, a red ! on the Wild zone's marker. The bottom box has a picture of both zones (their own background, the name and a CALM / WILD! tag, `src/scenes/zoneCards.ts`). Left/right picks; Z or a click opens a window with tabs like How to Play (`src/data/zoneGuide.ts`): the zone effect, every part of it, what Calm / Wild does and the badniks (up/down or a click picks a tab). On its edge: the WILD / CALM tag, the arrow back (X) and READY (Z again) to walk there. The band behind the two zones is blue with the finish flag on top, slightly see-through (`zoneBar`).
- **Hub (Dec 2026, branch `factory-hub`):** the Sonic Factory replaces the map. All 9 monitors stay; the two options are open, with a CALM / WILD! caption and a blue or red arrow. Jumping into one opens its card (GO / INFO / BACK). ZONES shows both zones in a band split by OR (Calm left, Wild right); the one you point at moves. A click or Z goes there, and INFO opens the zone window, with both zones in its header (click the other one, or left/right, to switch). With one open zone, ZONES shows NEXT ZONE with a big GO!. See [hub.md](hub.md).
- **Seeded:** the two options come from the run seed (`STREAM.route`), so a reload shows the same choice; after choosing, the save remembers it (`routeStep`) and you don't choose again.
- **Save:** `zoneOrder` (the chosen zone is swapped into its slot), `wild` (the Wild zone ids) and `routeStep`.
- **During a Wild zone:** a red WILD! tab below the wave title (hover: what Wild does).
- **Wild boss:** after its normal rewards (and after the Eggman relic on a main boss), a "WILD BONUS" pick of 3 relics (skippable).
- **Test menu (?test, T):** WAVE tab, the WILD button makes the zone of that wave Wild.
- **Not yet:** the sim doesn't choose routes (it plays the rolled order, all Calm).

## Art

The world map (v2, Dec 2026) is a ChatGPT image in Sonic Rush style (one land, every zone its own region, Sky Canyon floating, Eggman's station in space), converted to real pixel art with `tools/build_world_map2.py` (source: `tools/map_ref/world_map_v2_ai.webp`). A commission (about €250) was too expensive for a non-commercial game. Zone spots are `MAP_SPOTS` in `src/data/worldMap.ts`; the moving details (waterfalls, snow, searchlights, crater smoke, clouds, stars) are in `src/scenes/mapDetails.ts`.
