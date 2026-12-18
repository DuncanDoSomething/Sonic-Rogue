# The shop in the Sonic Factory (ideas, Dec 2026)

**Status:** brainstorm. Duncan picks a direction later; nothing here is built.

Related: the hub in [hub.md](hub.md), today's shop in [mechanics.md §14](mechanics.md#14-rewards-rings-shop-and-items), rewards in [rewards.md](rewards.md), Calm / Wild in [routes.md](routes.md).

---

## The problem

- Today a shop sits next to the reward cards after **every wave**: Health / Super / Hyper Ring, Chili Dog, Revive (from wave 30), Cure Ring and the reward reroll. The difficulty and the ring curve are tuned around buying heals between fights.
- The red pipe in the Sonic Factory is meant to become "the shop", with a SHOP button on top (for now both say "SHOP: SOON!").
- You are only in the Factory between zones (every 10 waves). If the Factory were the only shop, you would play 9 waves in a row without buying a heal, and the game would get much harder.
- Duncan's wish: make it something unique, not just the same shop in a different place.

## Ideas

1. **Two shops (the base).** The quick shop after every wave stays for what keeps you alive: heals, revives, Cure Rings. The pipe becomes the big shop, with things you can only buy there: Chaos Drives, extra bag slots, move upgrades. Saving rings for the next Factory visit becomes a real decision.
   - Difficulty: unchanged.
2. **Tails' Workshop.** The start relic is already called a "gadget". In the pipe, Tails upgrades your gadgets for rings (a stronger version), swaps them, or buys them back.
   - Unique: your relics grow with the run.
3. **Chao delivery.** In the Factory you order supplies for the next zone, cheaper than in the quick shop. The mechanical chao flies them to you during the zone, for example at waves 3, 6 and 9.
   - Planning pays off, and you can still heal without a shop after every wave.
4. **Ring bank.** Rings you put in the pipe come back at the next Factory visit with interest, for example +20%.
   - Every 10 waves you decide: spend now, or save and grow.
5. **A different shopkeeper every visit.** Each visit someone else stands at the counter:
   - Tails: gadgets.
   - Amy: heals.
   - Knuckles: power.
   - Rouge: rare things, expensive.
   - Big: a gamble.

   This brings personality, like the team-move films.
6. **Shop by route.** After a Calm zone the shop is cheap with lots of heals. After a Wild zone it is a black market with rare relics.
   - Ties into the Calm / Wild choice.
7. **Zone preparation.** In the Factory you see which zones you can pick next, so the shop sells counters to their effects:
   - a heat shield for Hot Crater;
   - hand warmers against Frostbite;
   - a metronome for Music Plant's Groove.

   Shopping and picking your route belong together.
8. **Gacha machine.** Rings go into a capsule machine: usually a heal, sometimes a relic, now and then an Eggman trap.
   - Fits Toy Kingdom.

## Claude's suggestion

- **Idea 1** as the base, so the difficulty stays where it is.
- **Idea 2, Tails' Workshop**, as the unique part.
- Maybe **idea 3 or 6** on top.

Whatever we pick, the balance simulation (`npm run sim`) can check afterwards that the difficulty still holds.

## Open questions

- The quick shop after every wave: keep it as it is, slim it down (heals only), or drop it?
- What can you only buy in the Factory?
- One shopkeeper, or a different one every visit?
- Should SHOP (V, or the button on top) open the shop from anywhere in the Factory, like ZONES does for the monitors?
