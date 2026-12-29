# Mechanics

Reference list of every mechanic and interaction in the game, as the code works on `main` (December 2026). Numbers come from the code, not from comments; where they disagree, the code wins (see [Known gaps](#known-gaps-and-dead-code)). The Neon OC is not on `main` and is not in here.

Where things live: rules and numbers in `src/data/` (`fighters.ts`, `zones.ts`, `duo.ts`, `relics.ts`, `rewards.ts`, `items.ts`), the battle flow in `src/scenes/BattleScene.ts`. The `heroMoves`/`ultimates`/`shadowMoves`/`teamMoves` scenes only play animations.

## Contents

1. [Run structure](#1-run-structure)
2. [Stats, types and damage](#2-stats-types-and-damage)
3. [Turn order, accuracy, crits, dodge](#3-turn-order-accuracy-crits-dodge)
4. [Boost, Guard and ultimates](#4-boost-guard-and-ultimates)
5. [Statuses](#5-statuses)
6. [Switching, KO, healing](#6-switching-ko-healing)
7. [EXP, levels and the level cap](#7-exp-levels-and-the-level-cap)
8. [Heroes](#8-heroes)
9. [Badniks and traits](#9-badniks-and-traits)
10. [Counter traits](#10-counter-traits)
11. [Rivals, Emerl and bosses](#11-rivals-emerl-and-bosses)
12. [Zones](#12-zones)
13. [Duo battles](#13-duo-battles)
14. [Rewards, rings, shop and items](#14-rewards-rings-shop-and-items)
15. [Relics](#15-relics)
16. [Emeralds, Exp Share, unlocks](#16-emeralds-exp-share-unlocks)
17. [Difficulty](#17-difficulty)
18. [Interaction cheat sheet](#18-interaction-cheat-sheet)
19. [Known gaps and dead code](#known-gaps-and-dead-code)

---

## 1. Run structure

- **Start:** pick up to 3 characters (the first is the leader). The party starts at **Lv 5** with **100 rings**. A new run starts in the **Sonic Factory**: Tails waits on your path next to the Sonic Rush goal ring and gives you your start relic (1 of 4, or RANDOM; you can't skip it) and tells you the way before he flies off (the chao does that from the next visit), then the zones open (only Route 99's monitor) and you go to wave 1 (`src/scenes/tailsGift.ts`, docs/design/hub.md).
- **Length:** Classic mode, **90 waves**: 9 zones of 10 waves.
- **Zone order:** Route 99, Leaf Forest, then you choose: after every zone the Sonic Factory opens 2 monitors (in its row of 9) with open zones of the lowest tier that still has open zones ({Sunset Hill, Music Plant, Toy Kingdom}, {Twinkle Snow, Ice Paradise}, {Hot Crater, Sky Canyon}). One is Calm (normal enemies; until 19 Dec 2026 the team also healed 25% on arrival, now every boss heals fully), one is Wild (tougher, but ×1.5 rings from the zone rank and better rewards). With 1 open zone there is no choice. See [routes.md](routes.md).
- **Special waves:**
  - wave 5 of each zone: **rival** (waves 5 and 85 are always **Emerl**);
  - wave 10: the **intro boss**, Eggman in the Egg Hammer 3 (counts as a zone boss);
  - waves 30 / 50 / 70: **zone boss** (Chaos 0, Gamma, Gemerl);
  - waves 20 / 40 / 60 / 80: **main boss** (Eggman, 10% Shadow if he is not in your party);
  - wave 90: **final boss**, Super Egg Robo Z, and right after it the Hyper Eggrobo.
  - An extra zone-boss fight can be added by the Eggman Alarm (currently not in the reward pool).
  - Elites are switched off in the code.
- **Duo battles (2v2)** can happen on normal waves from wave 2 (see [13](#13-duo-battles)).
- **Sonic Factory (the hub; the old AI world map is gone):** at the start of the run, at the start of every zone after the first, and before wave 90. You walk around as Sonic (movement and animations 1:1 with Sonic Advance 3) and jump into a monitor to go to a zone; ZONES does the same with the mouse or on touch. From zone 3 it is where you pick the next zone. The last monitor in the row is the final zone; it opens before wave 90. **M / Esc** (or the menu button top right) opens the pause menu there too. See [hub.md](hub.md) and [routes.md](routes.md).
- **Saving:** the run auto-saves at the start of every wave, after a win before the rewards (as wave + 1), and once you leave the Sonic Factory. Save & Quit goes back to the title. **Continue** puts you where you were (Duncan, 19 Dec 2026): Save & Quit in the Factory = back in the Factory (at the start of a run: Tails waits there again if you had not taken the start relic yet, `startHub`); Save & Quit in a fight = straight back into that fight, also the first fight of a zone, without the Factory again (`hubDone`). The run has a seed: the enemy, rival, duo roll and rewards of a wave are the same after reloading. In-fight luck (damage roll, crits, accuracy, dodges, multi-hit counts) is not seeded.
- **End:** losing (nobody left alive) deletes the save and shows the Summary. Winning wave 90 shows the Ending, then the Summary. The Ending has one SKIP, top right: it (or X) skips all of it, also during the talk.
  - **Summary:** **Z PLAY AGAIN** goes straight to team select for a new run, **X TITLE SCREEN** back to the title (Duncan, 19 Dec 2026).
- **First GAME START:** with no saved run, a FIRST TIME? window asks once (Tails peeks over its edge): **PRACTICE** starts the practice fight from How to Play, **PLAY** goes to team select. BACK closes it and it asks again next time; doing the practice fight from How to Play also counts (`sonicrogue_tutorial_offered`).
- **Patch Notes** (28 Dec 2026): PATCH NOTES in the title menu, under HOW TO PLAY, shows what is new since the last version on the site. The button carries a **NEW!** sticker until you open it. What you have read is remembered with the `id` of that update (`sonicrogue_notes_seen`), so the sticker comes back for everybody with the next update. With `?test` nothing is saved. How the screen works, and how to write the notes: [ui-consistency.md](ui-consistency.md#patch-notes-28-dec-2026).
- **Wiki** (29 Dec 2026): the WIKI button at the bottom left of the title screen opens the wiki for players in a new tab ([wiki.md](wiki.md)).
- **Tails' tips** (each once, on by default, off in Settings; `src/data/tips.ts`):
  - **Start of your first fight, in this order:** your **card** (bottom right: HP, BOOST and what fills it, the EXP line), the **rank meter**, and then what is on the field: a hero under **30% HP** (also later, the first time it happens) and the **passive tab** above the card (Sonic Speed, Lucky Swing, Psychokinesis: only when that tab shows, so also when such a hero comes in later by a switch or after a KO).
  - **Later, the first time:** your first rank, the **zone rank** after GOT THROUGH (rank bonus, and the Ring Bank in plain words: 10% of the rings you have, max 100), **Emerl** on wave 5 (he copies one of your team and can't join you; the normal rival tip, "beat them to unlock them", comes with the first rival you can unlock), the first **duo** (a move for each hero, then which enemy to hit) followed by the gold SS glow, **TEAM ULT** full (pick Team), the first **relic choice** (relic types in their colours, SPEED blue, FLY yellow, POWER red, and set bonuses, the bar bottom left), and the older ones (shop, switch, rival, boss, KO, zone effect, level cap).
  - The field tips (low HP, passive, TEAM ULT) come at the end of a round, after a switch and after a KO, before your menu opens.
  - The tip box sits under the label below the enemy's card (TRAITS / RIVAL / BOSS), and the first-fight tips are at most 4 lines so the box stays above your team heads.
- **Battle Style "Switch"** (default): before every wave after wave 1 the game asks whether you want to switch characters (free). While that question is up, the little team heads above your HP box fade out and come back after it (Duncan: they looked awkward next to it).

## 2. Stats, types and damage

- **Stats:** HP, ATK, DEF, SPD. Each stat = `floor((base + growth × (level − 1)) × multipliers)`.
- **Types:** Speed, Fly, Power. **Speed beats Fly, Fly beats Power, Power beats Speed.**
  - Advantage ×**1.5**, disadvantage ×**0.67**, same type ×1.
  - A crit turns a disadvantage into ×1.
  - There is no same-type bonus.
  - Eggman gets a random type each fight, except in a machine with its own rule (a fixed type, see [Main bosses](#machines-with-their-own-rule)). Super Egg Robo Z takes the type that beats your best hero in every new phase, and the fists and the cockpit of the Hyper Eggrobo each have their own type.
- **Stat stages:** ATK / DEF / SPD / ACC, from −6 to +6.
  - Positive stages: ×(1 + 0.25 per stage), so +1 = ×1.25 and +6 = ×2.5.
  - Negative stages: ÷(1 + 0.25 per stage), so −1 = ×0.8 and −6 = ×0.4.
  - ACC multiplies the move's accuracy. There is no EVA stat; dodging comes from separate rules (see [3](#3-turn-order-accuracy-crits-dodge)).
  - Zone effects are separate "field" stages on top of these, still capped at ±6.
- **What resets stages:**
  - **switching out:** everything back to 0, raised and lowered (Amy keeps her ATK unless she fainted);
  - **wave start:** nothing, except Knuckles' Guardian ATK from last wave. So lowered stages carry over to the next wave as long as that character stays in;
  - **Cure Ring:** clears lowered stages (and statuses);
  - **after every boss wave:** all stages go back to 0;
  - **Maximum Heat:** the dive resets ATK to 0;
  - **Null Field** (counter trait): drops your raised stages by 1 every turn.
- **Damage formula:**
  1. `base = ((2 × level / 5 + 2) × power × ATK / DEF) / 50 + 2`
  2. × random roll 0.85–1.00
  3. × type multiplier
  4. × Sonic Speed bonus
  5. × Weak Spot bonus
  6. × "exposed" (Super ×1.5)
  7. × frozen attacker ×0.75
  8. × damage multipliers (Chao Blessing ×1.5, duo team bless ×1.25, Charge ×2, relics and sets, see [15](#15-relics))
  9. × crit 1.5
  10. Result: at least 1.
- **After the formula, in order:**
  1. Spring (rival/boss fights) / Light Shield miss
  2. Power set (3) ×0.7 (15%)
  3. Hammer Gloves ×1.1 on your crits and multi-hits
  4. Bubble Shield ×0.6
  5. Invincibility miss
  6. Guardian Chao ×0.5, Half Damage ×0.5 (Bubble Shield relic, Guardian Cheer, Shield+)
  7. Super Combo evade
  8. Sonic Speed / Speed set dodge
  9. Guard block, then the Shield relic ×0.7
  10. Hard Shell ×0.5
  11. boss shield cap
  12. survive checks ("HUNG ON")
- **Fixed-fraction hits** (Kiki's bomb, 35% of max HP) skip all of this. They ignore DEF and type, and cannot miss or crit.

## 3. Turn order, accuracy, crits, dodge

- **1v1 order:**
  1. Speed Shoes relic: your first attack of the wave goes first (in a duo battle: the first attack you pick; a switch still goes before it)
  2. a **Quick** enemy always goes first, even before Guard (with Mimic Chip you can be Quick too)
  3. higher priority goes first
  4. higher SPD goes first; **you win speed ties**
- **Duo order:** switches first, then Quick enemies, then priority, then SPD. Ties are random.
- **Priorities:** Guard 3. Priority 1: Homing Attack, Knuckle Punch, Copter Dive, Super Combo, Chao Blessing, Belly Slide, Chaos Dolphin, Bunny Hop. Everything else 0.
- **Accuracy:** a hit lands if `random × 100 < accuracy × ACC-stage multiplier`. Ultimates and enemies with **Lock-On** never miss.
- **Crits:**
  - **Chance:** base **6.25%** (1/16). On top of that: Critical Lens, Air Shoes, and Silver's +10% for every Fly enemy he hit first (`Fighter.critUp`, until the zone boss). What someone has on top of the base is a **CRIT row on their stat card** (hold C), only when there is something (`extraCrit`, 22 Dec 2026). Amy's Lucky Swing is not in it, that has its own tab.
    - Amy's Hammer buff: +20% for 3 turns.
    - Amy's Lucky Swing: see [Amy](#amy-power).
    - Super Shadow: 100%.
    - Air Shoes: +5% per raised SPD stage.
    - Air Necklace: the whole chance ×1.5.
    - Some moves always crit.
  - **Multiplier:** ×**1.5**. Amy at ATK ≥ +4: ×2.
  - **Crit Armor** blocks every crit, even always-crit moves.
- **Dodge:**
  - **Sonic Speed:** `0.15 × (your SPD / foe SPD − 1)`, max **35%**.
  - **Speed set (3 relics):** +15% dodge (also on top of Super Sonic's and Super Shadow's 70%, since 19 Dec 2026).
  - Neither works against Lock-On, ultimates, status moves or "sure" moves.
- **Evade (Super Combo):** the next 2 attacks on Sonic miss automatically. Lock-On does not stop this.

## 4. Boost, Guard and ultimates

- **Boost:** max **6**, start **3**. It carries over between waves.
- **Gaining Boost:**
  - basic **Attack**: +1 (Shadow +2), plus relic bonuses;
  - **getting hit** by an enemy: +1. Not if the hit misses or is blocked, not for status or Boost-drain moves, and not with Badnik Battery. Landing hits does not give Boost;
  - Chaos Boost: +3 to +6. Chao Cheer: +1. Shadow: +1 per KO;
  - after a main boss: everyone has at least 3.
- **Costs:**
  - **Ultimates:** 6 (Crystal Ring −1).
  - **Other moves:** their cost, with these changes:
    - Boost Jammer: +1;
    - Badnik Battery: −1.
  - **Enemies:** never pay Boost.
- **Free uses:** Chaos Control becomes free once after any KO Shadow lands.
- **Guard** (Knuckles): cost 2, priority 3.
  - It fully blocks the next hit that turn: 0 damage, no crit, no Boost.
  - It also blocks the bomb.
  - It cannot be used twice in a row.
  - In a duo, a guarding Knuckles jumps in front of his partner, but only for a real attack: not when that enemy raises its stats, or loses its turn (a stun, a flinch, stopped time). Then his Guard stays up for the next one (22 Dec 2026).
  - Move upgrades: **Tag Guard** swaps him out after the counter and gives the teammate a free hit, **Spike Guard** takes 35% of the hit, **Team Guard** blocks the next 2 hits on the whole team. See [move-upgrades.md](move-upgrades.md).
- **Super Sonic and Super Shadow** (move upgrades of their ultimates): 3 turns. The turns go on in the next wave. Switching out, a KO or a new zone ends the form.
  - Both always crit, dodge a flat **70%** (Duncan, 19 Dec 2026; was 50%) plus the Speed Set's +15% (not moves that can't miss, and not enemies with Lock-On) and have one free attack that hits harder every turn: **80, 100, then 150 power**.
  - Every turn Sonic gets SPD +2 and ATK +1, Shadow ATK +2. That makes them equally strong (level 50: 626 and 617 damage over three turns).
- **Ultimates:** learned at **Lv 25** (Duncan, 21 Dec 2026, was Lv 30) and cost a full Boost meter.
  - They never miss and cannot be dodged.
  - Lucky Swing gives no extra hit after an ultimate.
- **Extra-attack pop-ups:**
  - **AGAIN!:** Homing Attack's second hit.
  - **LUCKY!:** Amy at ATK +6.
  - **COUNTER! / HARD COUNTER!:** Knuckles' counters.
  - **COUNTER!** in blue: Sonic's counter after a dodge (Chili Dog relic).

## 5. Statuses

On the HUD, enemies and your fighters show one status tag (priority STN > FRZ > PSN > SHK). The party screen shows **every** status and lowered stat of each character as tags on its card, bench included. In Twinkle Snow the snowflake with the Frostbite count is the first of those tags (22 Dec 2026: it used to cover the HP number).

- **Statuses stick to the character.** Stun, freeze and poison stay when you switch out and carry over to the next wave. They only tick down while that character is on the field, one step per turn, **the winning turn included** (so one-shotting wave after wave doesn't keep you poisoned forever). On a winning turn poison and Frostbite can KO, but never your last standing hero. Stat stages do reset on a switch (see [2](#2-stats-types-and-damage)), but carry over to the next wave if you don't switch.
  - **Cleared by:** a **Cure Ring** (shop item, any teammate, also from the bench), beating the **zone boss** (every 10th wave), or a Revive / Chao Blessing revive.
- **Stun (STN)**
  - The stunned fighter skips its turns while the counter runs.
  - A player move with "once" stuns only once per fight, and any enemy can stun you only once per fight.
  - **Glove Punch** (Tails, also rival Tails): only a **50%** chance to stun. A failed roll does not use up the once-per-fight stun.
  - Air Necklace: your stun chances ×1.5.
  - Steady makes a fighter immune.
  - Rival Tails: Glove Punch 50% for 1 turn (once per fight), and his Overcharge ultimate for that turn only.
- **Freeze (FRZ):** Snow Bot's Snowball, 25% chance, once per fight.
  - **3 turns:** SPD −3 (counts as a stage, still capped at −6) and the frozen fighter does **25% less damage**. It does **not** lose its turn.
  - The sprite turns ice blue; THAWED pops when it ends. Steady blocks it.
- **Shocked (SHK)**, only on enemies
  - From Tails' Thunder Field: 4 turns. At the end of every turn a random stat (ATK, DEF or SPD) goes down by 1, and none of its stats can go up.
- **Poison (PSN)**
  - 3 turns. Reapplying it refreshes the timer, it does not stack.
  - At the end of each turn the active hero loses **1/16** of max HP. Poison can KO.
- **Flinch:** 20% per hit, only from rival Knuckles (Iron Fists). The target loses its action if it has not acted yet.
- **Charged** (badniks with Charge): the next attack does ×2.
  - The charge is used up even on a miss ("WASTED").
- **Shell** (Hard Shell): the first hit on the enemy does 50%.
- **From Cream's move upgrades** (Lullaby, Big Hug, Guardian Chao)
  - **Sleepy:** the next attack of that enemy does 50%.
  - **Shield:** soaks up damage before HP, max half of max HP. It stays with the character until the next zone.
  - **Guardian Chao:** 5 turns (the turn of the ultimate doesn't count; carries over waves, but not to a new zone). Your team takes 50% damage, and everyone who was standing survives one KO with 1 HP.
- **Super** (Shadow's Super Barrage): 2 turns of 100% crit, but he takes +50% damage.
- **A new wave clears** only evade, windup and Guard on your team.
- **Switching out clears** windup, Guard and all stat stages (Amy keeps her ATK).
- **Removed:** Shocked and Pierced. Thunder Shoot, Chaos Spear and Thunder Spear now lower the enemy's DEF by 1 instead (same ×1.5 damage, but for the rest of the fight).

## 6. Switching, KO, healing

- **Switching in battle** (Party):
  - It costs your turn and the enemy gets a free hit.
  - The Mystic Melody relic makes this free once per fight, for 5 fights. In a duo battle the switch then happens at once, and the new fighter still picks a move this turn (22 Dec 2026).
  - Glove Punch swaps Tails out for free when it lands.
- **KO:** you pick the next fighter. KO'd members stay down until the next zone boss is beaten, or until a Revive or Chao Blessing.
- **Losing:** nobody left alive. In a duo, a slot without a bench replacement stays empty.
- **Items:** do not cost a turn. 1 per fight (2 with Tails' Toolbox).
- **Healing:** there is no automatic healing between normal waves, except Chao Care (Cream).
  - **After every boss** (Duncan, 19 Dec 2026: you go to the Sonic Factory after every zone anyway): the whole team is fully healed, KO'd members included. Until then a zone boss only got everyone to 50%.
  - **After a main boss** also at least 3 Boost each.
  - With the Egg Mobile Core your team only heals to 75% of its max HP (whoever has more keeps it, a KO'd hero comes back at 75% too). Until 27 Dec 2026 it turned the healing off. Calm zones no longer heal on arrival.
- **Survive at 1 HP ("HUNG ON"):**
  - Knuckles' Guardian: 50%, once per zone.
  - Rival Knuckles' Iron Fists: once per zone, if he was above 50% HP. As a rival this is replaced by Iron Will: once, always.
  - Tutorial: your team never drops below 1 HP.

## 7. EXP, levels and the level cap

- **EXP per enemy:** `round((expYield + foe level × 3) × multipliers)`.
  - Training Weights: ×1.5 until wave 30.
  - A Ring Thief that fled gives 0.
  - The second duo enemy gives 25%.
- **Next level:** `6 + level × 5` EXP. A level-up adds the growth per stat; HP goes up by the max-HP increase.
- **Who gets EXP:**
  - everyone who was on the field this wave gets the full EXP;
  - the bench gets `exp × (Exp Share + 25% per EXP Share Up + 5% per emerald)`, max 100%;
  - KO'd members get nothing.
- **Level cap:** zone boss level + **3**.
  - Per zone: **14, 21, 27, 34, 40, 47, 53, 60, 66**.
  - EXP at the cap is lost, but Exp Share still feeds the bench.
  - Level-up rewards (Level Capsule, Emerald Shard) go past the cap.
  - The tutorial has no cap.

## 8. Heroes

Unlocked from the start: Sonic, Tails, Amy. Knuckles and Cream unlock when you beat them as a rival; Shadow unlocks when you beat him as a main boss; **Silver** unlocks when you beat the final boss (Duncan, 19 Dec 2026: he is no rival for now; team select shows him locked with BEAT THE GAME TO UNLOCK). When you beat a playable rival who is not in your party, they offer to join at their level; with a full party you pick who leaves. Rouge and Emerl are enemies only.

Every hero has the basic **Attack**: 40 power, 95 accuracy, free, +1 Boost (Shadow +2). Move Chip adds +30 power.

### Sonic (Speed)
- **Passive: Sonic Speed**
  - +1 SPD after each won wave, if he is the active fighter.
  - Damage ×(1 + 0.25 × (SPD ratio − 1)), max ×1.5.
  - Dodge chance up to 35% (not against Lock-On).
- **Homing Attack**
  - Power 40/50/60/70/80 by SPD ratio (<1 / ≥1 / ≥2 / ≥3 / ≥4).
  - Cost 1, priority 1, SPD +1.
  - 50% chance of a second hit (no extra SPD); 100% with Chili Dog.
- **Light Speed Combo:** power 50/70/90/120/150 by SPD ratio. Cost 2. Ignores the enemy's DEF boosts.
- **Ultimate: Super Combo:** 150 power, priority 1, SPD +3. The next 2 attacks on Sonic miss. Hits both enemies in a duo.

### Tails (Fly)
- **Passive: Sabotage:** every landed hit lowers a random enemy stat (ATK/DEF/SPD) by 1.
- **Copter Dive:** 50 power, cost 1, priority 1. Double power if the enemy has a lowered stat, poison, freeze or shock.
- **Glove Punch:** 70 power, cost 3.
  - Stuns for 2 turns, once per fight.
  - If it lands, Tails swaps out for a teammate you pick, without giving the enemy a free hit.
- **Ultimate: Thunder Shoot:** 80 power. Enemy at or above 50% HP: DEF −1. Below 50%: double power. Hits both enemies in a duo.

### Knuckles (Power)
- **Passive: Guardian**
  - +1 ATK per hit he lands or takes, max +6. It resets every wave.
  - When hit, he counters with 20 power, or 70 after Guard. Fighting Gloves: the counter after a block does 2x.
  - 50% chance to survive a KO hit at 1 HP, once per zone.
- **Guard:** see [4](#4-boost-guard-and-ultimates).
- **Knuckle Punch:** 20 power per hit, cost 3, priority 1.
  - 2/3/4/5 hits (35/35/15/15%).
  - Stops on a miss or a KO.
- **Ultimate: Maximum Heat:** two turns.
  - Turn 1: windup. He can be hit, so ATK keeps building.
  - Turn 2: an automatic dive of 100 + 25 per ATK stage (max 300). It can't be dodged and resets ATK.

### Amy (Power)
- **Passive: Lucky Swing**
  - Crit chance is 6.25% + 33% per ATK stage, so 100% from ATK +2.
  - ATK ≥ +4: crits do ×2.
  - ATK +6: 30% chance to attack again with the same move (50% with Long Hammer).
  - Keeps her ATK when she switches out.
- **Piko Hammer:** 60 power, cost 1, ATK +1 (Long Hammer: +2).
- **Hammer Twirl:** 80 power, cost 2. Heals her 25% when it lands.
- **Ultimate: Tornado Hammer:** 120 power, always crits.
  - Double power if her crit chance is already 100%.
  - Costs her 50% of max HP afterwards; this can KO her.

### Cream (Fly)
- **Passive: Chao Care:** at the start of every wave, hurt teammates heal **5%** if Cream is on the field, or a random **1–5%** if she is on the bench. Chocola's Ribbon: +1 Boost for the active fighter.
- **Chao Attack:** 45 power, cost 1, enemy ATK −1.
- **Chao Cheer:** heals 30% and gives +1 Boost to any teammate (bench too). Cost 2.
- **Ultimate: Chao Blessing:** priority 1.
  - Everyone who is still standing is healed to full, and **one** KO'd teammate revives at 50%. With two down, you pick who comes back.
  - +50% team damage for 5 turns.
  - It no longer stops zone effects (Dec 2026); of her ultimates only Chao Army does.
- **Chao Army** (move upgrade) **stops bad zone effects for 3 turns:** Heat, Frostbite, Mirror Ice and Winds (the turn of the ultimate doesn't count; using it again restarts the count). Then the effect comes back with fresh counters. Gachapop and Groove are not affected, and against the Egg Chaser the cold stays.

### Shadow (Speed)
- **Passive: Ultimate Lifeform**
  - **Chaos Spear:** in duo battles every hit he lands also strikes the other enemy for 50% of the full hit (not on moves that already hit both). The full hit counts, also the part past the first enemy's last HP (Duncan, 20 Dec 2026: a 150 hit on an enemy with 100 HP left sends a 75 spear, not 50). A KO with the spear also gives +1 Boost.
  - **Chaos Control:** the zone clocks stop for him, and only for him (his duo partner gets the zone as usual):
    - Twinkle Snow: his Frostbite counter doesn't go down on the field.
    - Sky Canyon: the wind can't blow him out. Alone on the field (1v1), the wind clock stands still; in a duo it only targets his partner. Against the [Egg Saucer](#machines-with-their-own-rule) the clock always runs, because a gust opens its hand: he stays, and whoever was in it is free.
    - Music Plant: Wrong Note can't stun him. He still gets notes and Encore.
  - The rest of the zone works on him as normal: Heat burns him, gacha buffs and Mirror Ice count, and his stats can be lowered.
  - +1 Boost per KO.
- **Chaos Boost:** free, +3 to +6 Boost.
- **Chaos Control:** 100 power, cost 4, ATK +1 and SPD +1. Free once after every KO Shadow lands.
- **Ultimate: Super Barrage:** spends all Boost (min 2).
  - 50 + 25 power per Boost spent, always crits.
  - Then Super for 2 turns: 100% crit, +50% damage taken. Not refreshed while active.

## 9. Badniks and traits

- **Level:** `4 + floor(0.65 × (wave − 1))`.
- **Move patterns:** badniks use a fixed, repeating move pattern. They skip Charge Up while already charged, and skip a buff when that stat is maxed.
- **Badnik traits:**
  - **Hard Shell:** the first hit on it does 50%.
  - **Charge:** after Charge Up, the next attack does ×2. Used up even on a miss.
  - **Spikes:** you take back 1/8 of the damage you deal (min 1). Never a KO.
  - **Piggy Bank:** DEF +1 per turn (max +2). Drops ×2 rings.
  - **Bomb Toss** (Kiki, Hanabii):
    - The fuse starts at 3 and ticks every enemy turn.
    - At 0 the bomb deals **35%** of your max HP, ignoring DEF and type, then the fuse resets.
    - Guard blocks it.
  - **Mirror Shine:** shines every other turn. While it shines, 50% of your damage bounces back to you. Never a KO.
  - **Ring Thief** (Slot):
    - Steals max(10, 10% of your rings) per turn.
    - Flees after 3 turns: no EXP, no rings.
    - Beat it first and you get the stolen rings back ×1.5.
- **Move side effects:**
  - **Sting Shot / Tail Sting:** poison.
  - **Snowball:** 25% freeze (3 turns of SPD −3 and −25% damage).
  - **Drill Ram** (Shark Jet / Kelp Jet): drains 1 Boost, and you get no Boost for that hit.
  - **Debuff moves:** Tongue Lash (ATK −1); Trumpet Blast, Zap and Bell Toll (50% chance of a −1).
  - **Self-buffs:** Harden (DEF +2), Rev Up (ATK +1, SPD +1).
- **Badnik counters:** some badniks also carry a counter trait (Quick, Lock-On, Steady, Hardening).
- **Badniks per zone:**
  - Route 99: Buzz Beetle, Kitty Copter, Raven Jet
  - Leaf Forest: Kiki, Leon, Tentou, Gamigami, Rhinotank
  - Sunset Hill: Ribbit Bot, Buzz Cannon, Mogu
  - Hot Crater: Shell Tank, Fire Wisp, Dome Turret, Hanabii, Lava Jelly
  - Toy Kingdom: Piggy Bank, Toy Trooper, Toy Racer, Pierrot, Slot
  - Music Plant: Bell Bot, Bun-Bun, Hermit Mole, Robo Rat, Clam Cannon, Crane Claw, Mantis
  - Twinkle Snow: Top Hat Pengu, Snow Bot, Spike Mine, Pine Tank
  - Ice Paradise: Hammerhead, Slider Seal, Dome Diver, Kuraa, Senbon, Shark Jet, Copter Octo, Kelp Jet
  - Sky Canyon: Star Bot, Stealth Bat, Spike Orb, Mirror, Roller Shell, Mosqui

## 10. Counter traits

Purple icons under the enemy's HP box, explained on a card at the start of the fight. Rivals from zone 2 get one, aimed at a random hero in your party, never the same as the previous rival's.

| Counter | Effect | Who has it (rival: aimed at) |
|---|---|---|
| **Lock-On** | Never misses; Sonic Speed and the Speed set can't dodge it | Dome Turret, Clam Cannon, Kuraa, Mosqui, Gamma (rival vs Sonic) |
| **Hardening** | Every 3 hits you land raise its DEF by 1 (max +6). The icon counts the hits | Mogu, Pine Tank, Dome Diver, Gamma (rival vs Knuckles) |
| **Steady** | Can't be stunned or frozen (team-move stuns and Chaos Meteor included) | Pierrot, Bell Bot, Roller Shell, Shell Tank, Chaos 0 (rival vs Tails) |
| **Quick** | Always goes first (above every priority) | Leon, Toy Racer, Mantis, Hammerhead, Stealth Bat |
| **Crit Armor** | Can never be crit | Chaos 0 (rival vs Amy) |
| **Null Field** | Your raised stats drop 1 at the end of each of its turns | Gemerl |
| **Boost Jammer** | Your moves costing 1–5 Boost cost +1 | Gemerl (rival vs Shadow) |
| **Anti-Heal** | Healing on your team ×0.5 | rival vs Cream |

## 11. Rivals, Emerl and bosses

- **Rivals** (wave 5 of each zone)
  - **Who:** Sonic, Tails, Knuckles, Cream, Amy or Rouge, picked from those not in your party. Never the same as the last rival; the game prefers ones not met this run, then ones still locked.
  - **Level and shields:** same level as badniks. Zone 1 rivals are 2 levels lower and have no counter. **2 shields** (+1 with the Chaos Emerald Replica). **×1.7 HP**, Emerl on wave 5 too, and from zone 3 they grow 8% per zone like the badniks (27 Dec 2026; it was ×1.2 without growth, and they were gone in 2-4 turns).
  - **Talk:** a short chat before the fight and after the win (Talk setting).
  - **AI:**
    - heals when low;
    - goes for a KO when it can;
    - sets up in its first turns;
    - otherwise usually picks its strongest move.
    - It never uses an ultimate, except Tails once (Overcharge).
    - A move that costs you 4 Boost or more never comes twice in a row (`FOE_REST_COST`): an enemy pays no Boost, so boss Shadow could use Chaos Control every turn.
    - An attack that also heals (Amy's Hammer Twirl) heals an enemy only 40% of what it heals you (`FOE_SELF_HEAL`), or she got up to 25% back every turn.
  - **Rival traits:**
    - Sonic **Head Start**: a free attack before the fight.
    - Tails **Overcharge**: once he ends a turn below half HP he charges up (a card warns you). On the next turn he strikes first with Thunder Shoot and stuns you for that turn. Once per fight. Guard still blocks it, and a teammate you switch in can act normally the turn after.
    - Knuckles **Iron Will**: survives one KO hit.
    - Cream **Chao Revival**: revives once at 50% and gives your team ATK −2.
    - Amy **Warmed Up**: starts at ATK +1.
    - Emerl **Copycat**: learns up to 2 of your moves.
    - Rouge **Boost Bandit**: steals 3 Boost from your active fighter when the fight starts (or all of it, if there is less). After that every hit has a 50% chance to steal 1 more; a hit that steals gives you no Boost. She keeps what she steals (shown as x/3). At 3 she charges up at the end of the turn (a card warns you) and her next attack does ×2 damage.
  - **Reward:** choose 1 of 3 relics (SKIP allowed), plus the recruit offer.
- **Rival kits.** Rivals never spend Boost and never use their ultimate (except Tails, see Overcharge), so only the passive and the three moves matter.
  - **Tails (rival)** has a different kit from playable Tails:
    - **Passive: Sabotage**, but each hit only has a **50%** chance to lower a random stat (ATK, DEF or SPD) by 1. The playable Tails always does it.
    - **Attack:** 40 power, 95 accuracy.
    - **Copter Dive:** 50 power, priority 1, lowers your **SPD by 1**. No double power.
    - **Glove Punch:** 70 power, **50%** chance to stun for 1 turn (once per fight), **no swap** (he has no bench).
    - **Thunder Shoot** (only through Overcharge): 80 power, priority 2, stuns for that turn.
  - **Knuckles (rival)** has a different kit from playable Knuckles:
    - **Passive: Iron Fists** (instead of Guardian):
      - his stat raises are doubled;
      - his hits have a **20%** chance to make you flinch (you lose your action if you haven't moved yet).
      - The once-per-zone survive is switched off for rivals; his rival trait **Iron Will** replaces it.
    - **Attack:** 40 power, 95 accuracy.
    - **Glide Attack:** 45 power, ATK **+1** and DEF −1 on himself. Iron Fists only doubles raises, so that becomes ATK **+2** and DEF −1.
    - **Knuckle Punch:** one hit of **80** power, priority 1 (not multi-hit).
    - **Maximum Heat** (unused ultimate): 100 power, +25 per stat stage up or down, then all stages reset.
    - No Guard and no counters.
  - **Sonic, Amy and Cream (rivals)** use their playable kits, with their rival trait on top.
  - **Rouge (rival only):** Fly. Attack; **Beauty Shock** (45 power, your SPD −1); **Secret Kick** (65 power). Rival trait **Boost Bandit** (see above). No passive. Stats raised in Dec 2026 (base 26/14/9/17), she was by far the easiest rival.
  - **Boss Shadow** uses an enemy kit too; see Main bosses below.
- **Emerl** copies a hero's type, stats and moves (no passive, no ultimate).
  - **Wave 5:** copies your leader. Beat him and he drops the Exp Share: **50%** for the bench right away, and the only way to get it. Losing to him ends your run, like any other fight (Duncan, 21 Dec 2026: before, he shut down instead of ending your run, and the Exp Share also came after wave 10 and 20).
  - **Wave 85:** copies a random non-leader teammate and keeps the move he learned on wave 5.
  - **Gemerl:** uses Emerl's most-used move every 3rd turn.
- **Zone bosses** (waves 10/30/50/70)
  - **Wave 10 (intro boss):** always Dr. Eggman in the **Egg Hammer 3**, in Route 99 itself. Since 21 Dec 2026 he has his own rule, **Hammer Down** (see [below](#machines-with-their-own-rule)): POWER, no counter trait, the zone-1 numbers with **×0.65 HP** (`INTRO_BOSS_MODS`; ×1 until 27 Dec 2026), zone-boss shields (4), rewards and recovery. Sim, whole runs: 96% of the fights won in 8 turns, 98% with Sonic, Tails and Amy, 98-100% with Knuckles. With ×1 HP it was 84% in 11 turns, and 1 in 6 runs ended here ([difficulty.md](difficulty.md#the-balance-round-27-dec-2026)).
  - **Waves 30 / 50 / 70:** Chaos 0, Gamma and Gemerl in a random order, one each.
  - **Level and shields:** level +2, **4 shields**.
  - **Bosses:**
    - **Chaos 0** (Speed): Crit Armor + Steady. Stats raised in Dec 2026 (he was the weakest). Chaos Shot can lower your SPD; Chaos Dolphin has priority.
    - **Chaos Gamma** (Power): Charge + Lock-On + Hardening.
    - **Gemerl** (Fly): Null Field + Boost Jammer. Energy Blast can lower your ATK.
  - **Rewards:** better reward odds, ×2 rings, a Chaos Emerald and the zone-boss recovery.
- **Main bosses** (waves 20/40/60/80): **5 shields**.
  - **The boss is called after his machine** (Duncan, 21 Dec 2026): Egg Hammer Tank II, Egg Totem and so on, not "Dr. Eggman" every time (`Fighter.nameAs`). Eggman still talks ("Dr. Eggman attacks in the Egg Totem!"). Where there is little room (the HP box, the INFO card) a long name is shorter (`MachineDef.boxName`): Hammer Tank, Egg Ball, Bomber Tank, like Super Egg Robo Z is Egg Robo Z there.
  - **Eggman:** every machine has a fixed type and its own rule, and no counter trait anymore (26 Dec 2026: the Egg Saucer was the last one). Before that he had a random type per fight, the counter trait of his machine, and the moves Egg Missile, Egg Bomb and Evil Laugh. Those are only left in the sim, to compare with (`MACHINE_COUNTER`, the option `noBossRules`).
    - **His machine depends on the zone** (Sonic Advance 2/3 bosses, `src/scenes/eggBosses.ts`, atlas from `tools/eggbosses/build.py`):

      | Zone | Machine | Type | Its own rule |
      |---|---|---|---|
      | Route 99 (wave 10) | Egg Hammer 3 | POWER | [Hammer Down](#machines-with-their-own-rule) |
      | Leaf Forest (wave 20) | Egg Hammer Tank II | SPEED, its hammer POWER | [Knock Off the Hammer](#machines-with-their-own-rule) |
      | Sunset Hill | Egg Ball No.2 | SPEED | [Momentum](#machines-with-their-own-rule) |
      | Toy Kingdom | Egg Cube | POWER | [Roll the Dice](#machines-with-their-own-rule) |
      | Music Plant | Egg Totem | FLY | [Feedback](#machines-with-their-own-rule) |
      | Twinkle Snow | Egg Chaser | SPEED | [Frost Wheels](#machines-with-their-own-rule) |
      | Ice Paradise | Aero Egg | FLY | [Bombing Run](#machines-with-their-own-rule) |
      | Hot Crater | Egg Bomber Tank | POWER | [Return Fire](#machines-with-their-own-rule) |
      | Sky Canyon | Egg Saucer | FLY | [The Big Hand](#machines-with-their-own-rule) |

    - **He fights in the zone itself** (its own backdrop), not in X-Zone/XX. Shadow as main boss still fights in XX.
    - **Below 50% HP** the music switches to the Sonic Advance 2 pinch theme.
    - **Defeat:** explosions over the machine, it goes dark and empty, and Eggman flees in his Egg Mobile.
<a id="machines-with-their-own-rule"></a>
  - **Machines with their own rule** (from 21 Dec 2026, `src/data/bossRules.ts`, used by the game and the sim; the design of all of them is in [enemy-kits.md](enemy-kits.md)). Such a machine has **one rule** on a big banner at the start, a **fixed type** and no counter trait, and **one thing changes at its last shield** (on the ENRAGE! banner). A broken shield only raises stats that matter for the rule. INFO (V) says what it does this turn and explains the whole rule, and so does its orange icon under the HP bar, with the turns until the big hit. The rule is not on the route card: you go in blind.
    - **Egg Hammer 3 (wave 10, POWER): Hammer Down.**

      | Turn | What it does | Damage it takes | What you see |
      |---|---|---|---|
      | 1 | Charges, no attack | 50% | the hammer hangs on 1 chain ball |
      | 2 | Charges, no attack | 50% | 2 balls, swinging; Eggman: "Hold still, hedgehog!" |
      | 3 | **Slam: KOs your fighter**, always after your move | 150% | 3 balls, swinging hard, and the orange "!" |
      | 4 | Repairs: heals 25% of its max HP (a broken shield stays broken) | 100% | the hammer lies on its base and smokes, Eggman climbs out to fix it |

      - **Last shield:** charges only 1 turn.
      - **It loses a turn** (a stun, a flinch, stopped time, a wrong note): the hammer drops and it starts charging again. While it is stunned it takes normal damage.
      - **The slam is an insta-kill** (Duncan, 21 Dec 2026: with a relic you could survive it). It does 100% of your max HP, and nothing makes it softer: not your type or DEF, no relic (Bubble Shield, Shield, Phantom Ruby), no shield on your team, no Guardian Chao, no debris, no Big Hug, no Lullaby or ice, and Knuckles doesn't hang on with 1 HP either. None of those are used up by it. What does work is not getting hit: a dodge (Sonic Speed, the Speed Set, Light Speed, Invincibility, Light Shield, Spring), a miss (a lower ACC), Guard, or stopping it with a stun. Spike Guard still lets 35% through. In the code: `isKo(move)` (a move with `fixedFrac: 1`).
      - A broken shield raises its DEF or SPD, not its ATK. The par for a rank is 10 turns.
      - The Chaos Emerald Replica still adds a shield and a counter trait, but never Quick (the slam has to come after your move).
      - Playtested by Duncan (21 Dec 2026, with Amy): it feels good, and with good preparation you should never have to lose.
    - **Egg Hammer Tank II (wave 20): Knock Off the Hammer.** The first boss fight of **2 vs 2**: two of your heroes against the **hammer** (POWER, its own HP bar and 2 shields) and the **tank** (SPEED, the boss bar with 5 shields). It plays like a duo battle: a move and a target per hero, the free team move, moves that hit both.

      | The hammer is | The hammer | Eggman in the tank |
      |---|---|---|
      | up | hits **both your heroes** in one swing (Hammer Swing, 35 power each), from ATK +3 | takes **80% less** damage, and after the hammer he gives it **ATK +1** |
      | off | lies on the ground with BACK IN 2 under it | takes full damage. First he only panics ("My hammer!"), then 2 very weak bumps (15 power), and then the hammer is back |

      - **The tank falls = you win**, also while the hammer is up. A new hammer has full HP, both shields and ATK +3 again.
      - **Last shield:** the next rebuild takes 1 turn.
      - **If Eggman loses his turn** (stun, stopped time) he gives no ATK, or doesn't build that turn.
      - Shadow's Chaos Spear on the tank behind the hammer also does 80% less.
      - The tank has 30% more HP than a normal main boss (you are with two), the hammer 40% of that. Arrive with **one hero left** and both have 45% of their HP; that hero fights alone.
      - A broken shield raises the tank's DEF or SPD, the hammer gets nothing. The Chaos Emerald Replica gives both of them a shield. The rank is that of a boss, not of a duo, with a par of 11 turns.
      - **You always pick who fights**, also when wave 19 was a 2 vs 2 (22 Dec 2026: the two of wave 19 used to just stay).
      - **The hammer hits both heroes** (Duncan, 21 Dec 2026): first the one in front, and in the same swing the other. Each has their own chance to dodge or be missed, and each hit fills the team meter. Someone with **Guard** up steps in front and stops it for both. With one hero left it hits only that one.
      - Sim, team of 3: 95% of fights won in 8.1 turns (the same as when it hit one hero for 50 power), about 3 swings per fight at 27% of a hero's max HP each, and the hammer comes off 1.9 times. With one hero left (full HP) 52%, it was 60% against the old boss.
    - **Egg Ball No.2 (Sunset Hill, wave 40, SPEED): Momentum.** You only meet it when you choose Sunset Hill for waves 31-40.

      | | Its roll (Egg Roll, 45 power) | What you see |
      |---|---|---|
      | Every turn | comes **after your move**, and then it gains **SPD +1** | its wheel spins faster, with stripes, dust and sparks; the tag ROLL +30% under it |
      | It is ahead of your fighter in SPD | **+10% damage for every SPD raise** it is ahead (up to +60% against a fighter at 0) | the stripes go from white to yellow to red; from 2 ahead it rolls out of the screen on the left and comes back on the right |
      | One of its stats dropped this turn, before the roll | **50% damage**, without the SPD bonus. The next turn it is back to normal | it wobbles, ROLL -50%, and it bounces off you |

      - **Last shield, its last stand:** the roll now comes before your normal moves. Your priority moves and Guard still go first, so only those can slow it down or finish it in time. The orange "!" is next to it.
      - **What counts as a debuff:** anything that really lowers a stat of the ball: Sabotage (every attack Tails lands, and Copter Dive has priority, so also at the last shield), Blue Tornado (priority too), Chao Attack, a team move, the Rhythm Badge, blowing its raises away (Sonic Wind) or stealing them (Magic Hand). A stat that is already at its lowest doesn't count, and neither does being frozen (that does take 3 SPD off its lead).
      - **Your own SPD raises count too:** the bonus is the difference. So Sonic keeps up with it, and switching to someone without raises makes the roll harder.
      - **A lost turn** (a stun, stopped time): no roll and no SPD.
      - A broken shield always gives it SPD, like in Sonic Advance 3, where it rolls faster the more you hit it. It has 1.5x the HP of a normal main boss, or the fight is over before it gets going. The par is 9 turns.
      - After its third roll Eggman says: "Rolling, rolling... you can't stop me now!"
      - Guard: it bounces back off him. A miss: your fighter jumps over it.
      - Sim, team of 3: 93% of fights won in 6.2 turns. On average it is 3 SPD ahead, and a roll does 19% of a hero's max HP. With Tails in front two out of three rolls are halved.
    - **Egg Totem (Music Plant, wave 40, FLY): Feedback.** You only meet it when you choose Music Plant for waves 31-40. Its three spiked discs start dark.

      | | What happens | What you see |
      |---|---|---|
      | **Every Boost you spend** on a move | lights **one disc** after the move, from the bottom up: a 1-Boost move lights one, a 2-Boost move two, and a move of 3 Boost or more (every ultimate) all three at once | a spark per Boost flies from your fighter into a disc, it glows orange, DISCS 2/3 next to it, and the number at its orange icon |
      | The third disc | it **strikes back right away** for **25% of the max HP** of the fighter who lit it, then all discs go dark. What the move cost on top of that is not saved up. Its normal turn still comes | the "!" at two lit discs, because now every Boost move sets it off; then FEEDBACK!, the discs fly at you one by one, and come back dark |
      | Its own turn | Disc Throw (35 power), with its top disc | |
      | It loses a turn (a stun, a flinch, stopped time, a **Wrong Note**) | all discs go **dark**, and nothing lights until it can act again | DISCS OFF |

      - **Per Boost, not per move (Duncan, 23 Dec 2026).** First every Boost move lit one disc, whatever it cost, but then the strike hardly ever came (1 of 6 fights in the sim).
      - **Last shield:** two lit discs are enough, so a 2-Boost move sets it off at once. The limit from before your move counts: when your move breaks that shield with two discs lit, the next Boost move sets off the strike. What the Fight menu says is always what happens.
      - **What lights nothing:** a normal Attack, items, team moves, switching, counters, and a move that happens to be free (Shadow after a KO). The Rhythm Badge makes a move 1 Boost cheaper, so it also lights one disc less.
      - **The strike is a hit like any other:** you can dodge it, it can miss with a lower ACC, shields and relics soften it, it gives Boost, and it can KO. It never crits, and your type and DEF don't matter. **Guard** that lights the last disc blocks that same strike and counters it; with Tag Guard your teammate comes in for a free hit. Sonic's Chili Dog hits back after a dodge.
      - A Boost move that beats it, or that KOs your own fighter, sets nothing off. A broken shield never turns the discs dark.
      - **Groove stays on** in this fight. The notes are rolled before you choose, so when it has the Wrong Note, your Boost moves light nothing that turn.
      - The Fight menu says what a move does to it: DISCS +1, DISCS +2, or STRIKES BACK.
      - Dr. Eggman, at the first disc: "Every trick you pull just powers up my Totem!"
      - A broken shield gives it ATK or DEF. It has 1.2x the HP of a normal main boss. The par is 12 turns.
      - The Totem is so tall that its head reaches the ring counter and the item slots, so its words, the "!" and the big comic words come to the left of it, and damage numbers to the right (`MachineDef.tall`).
      - Sim, team of 3, with the Groove notes: 86% of fights won, half of them within 6 turns (the old Eggman there: 89%). It strikes back in half of the fights, about once per fight ([difficulty.md](difficulty.md#egg-totem-wave-40-in-music-plant-feedback)).
    - **Egg Cube (Toy Kingdom, wave 40, POWER): Roll the Dice.** You only meet it when you choose Toy Kingdom for waves 31-40. At the start of every turn, before you choose, the cube tumbles to a new side. The side that lies on top counts for that whole turn.

      | Side | Your hits on it | Its attack that turn | What you see |
      |---|---|---|---|
      | **Shield** | do **half** the damage | Egg Rocket | a grey shield, the box stays closed, SHIELD -50% DMG under it |
      | **Spikes** | **cost your fighter 25% of their max HP** each, but never KO | Spiked Ball (a spiked ball on a spring) | spikes on the front, SPIKES -25% HP |
      | **Eggman** | do **50% more** damage, the cockpit is open | Toy Plane | Eggman hangs out of the side, EGGMAN +50% DMG |
      | **Bomb** (only at the last shield) | normal damage | Bomb Toss: a bomb that stays at your feet and goes off **2 turns later** | a bomb on the spring, BOMB; later the bomb at your feet with the number of turns next to it |

      - **The sides come out of a bag** (`rollDice`), so every 3 turns show every side once, and it never lies on the same side twice in a row. Bad luck doesn't exist here, waiting for the right side always works.
      - **It attacks every turn, equally hard on every side** (40 power). The sides only change what your own hits do.
      - **Spikes:** every hit counts, so a multi-hit move costs 25% per hit. A blow that beats it costs nothing. Counters are safe, a super form doesn't feel the spikes, a team move counts as one hit (you see it after the film), and a miss costs nothing.
      - **It loses a turn** (a stun, a flinch, stopped time): next turn it does **not** roll (NO ROLL), once for every turn it lost. So you can keep it on its Eggman side.
      - **Last shield:** the bag starts over with a fourth side, and the Bomb always comes first. The bomb hits for **35% of the max HP** of whoever stands there, also if you switched, instead of its normal attack that turn. It never misses by itself, but you can dodge it, **Guard** blocks and counters it, and if Eggman loses that turn the bomb is off (BOMB OFF). It never throws a second bomb while one is lit.
      - The Fight menu says what the side does to each move: HALF DAMAGE, COSTS 25% HP, 25% HP A HIT or +50% DAMAGE. INFO (V) says which side is up, and how long the bomb still takes.
      - The Gachapop ball still drops at the start, after its first roll.
      - Dr. Eggman: "Roll the dice, hedgehog!" A broken shield gives it ATK or DEF. It has 1.2x the HP of a normal main boss. The par is 14 turns, because waiting for a side costs time.
      - Sim, team of 3: 87% of fights won in 10 turns. A player who doesn't look at the sides wins 83% and loses 40% more HP to the spikes ([difficulty.md](difficulty.md#egg-cube-wave-40-in-toy-kingdom-roll-the-dice)).
    - **Egg Chaser (Twinkle Snow, wave 60, SPEED): Frost Wheels.** You only meet it when you choose Twinkle Snow for waves 51-60. It attacks every turn, and the whole fight is about the [Frostbite](#twinkle-snow-frostbite-decided-by-duncan) count of your team. This is the second version, Duncan's own rule after playing the first one (24 Dec 2026).

      | | What happens | What you see |
      |---|---|---|
      | **The start** | your whole team gets **+3 Frostbite**, up to **7**, the maximum in this fight only (9 with the Winter Scarf). A rested team goes from 5 to 7 | FROSTBITE +2 in green (what you really get), and a line that explains it |
      | **Every hit** | **-1** off the count of the fighter it hits, on top of the 1 every turn: 7, 5, 3, 1, frozen in the 4th turn if every hit lands | FROSTBITE -1, snowflakes, and the count next to the name drops right away |
      | **15% per hit** | your fighter is **trapped in an ice block for 2 turns**. After that it can't happen again for 4 turns | the ice grows around your fighter, ICE BLOCK, the tag ICE 2 |
      | **You break a shield** | the fighter in the field gets **+1 at the start of the next turn** | FROSTBITE +1 in green |
      | **Last shield: Blizzard** | Eggman repairs the machine to **50% of its max HP** and a blizzard starts: **ACC -1 for your whole team at the start of every turn**, down to -6 | the BLIZZARD! banner, a snow storm that gets worse every turn, BLIZZARD -1 under the wave name, and its wheels freeze to blue ice |

      - **Its attacks**, in turn, both 35 power: **Wheel Rush** (it rears up on its back wheel, races over your fighter, off the left side of the screen and back in from the right) and **Spiked Ball** (the cockpit rolls over like in Sonic Advance 3 and shoots the spiked ball on its chain).
      - **The order in a turn:** the hit takes 1 off, the KO comes at the end of the turn as always in Twinkle Snow, and the +1 of a broken shield only comes at the start of the next turn. So a fighter on 1 who breaks a shield still freezes, and whoever comes in gets the +1.
      - **In the ice block** a fighter can't attack, dodge or do a team move: the button Fight says **Wait**, and Knuckles doesn't hit back (he does get his ATK +1). You can still switch, and on the bench the ice melts by itself, 1 turn per round. Items work too, and a Cure Ring breaks the block. If the machine moved first, that turn already counts as the first of the two. In the last turn the block has cracks, then BROKE FREE! The Frostbite count goes on in the block.
      - **Who can't be trapped:** a fighter with Steady and a super form (the word IMMUNE, and its 4 turns of rest don't start). Antidote makes it 1 turn. A dodge, a miss or Guard is no hit, so no cold and no ice. Shadow and a team with the Sunglasses don't get cold, but the ice block and the Blizzard do work on them.
      - **The Blizzard** counts for the bench too, and a switch doesn't get rid of it. **Ultimates never miss** (the Fight menu shows ACC 100), like always. The repair doesn't bring shields back, so the last half is one long HP bar.
      - **What keeps you warm:** switching in time (+2 per turn on the bench), breaking shields, a dodge, a miss or Guard, Shadow (he never gets cold on the field), the Sunglasses, the Winter Scarf, and a quick win. Super forms do get cold.
      - **Frostbite stays on for the whole fight.** Chao Army still hits, but doesn't stop the cold ("The Egg Chaser keeps it freezing!"), and if the zone was still calm from the wave before, he brings the cold back at the start. After the fight the maximum is 5 again.
      - **The sign under it** says what the next hit means for the fighter in the field: HIT: FROSTBITE -1, NEXT HIT = KO! (orange) or KO THIS TURN! (red). It is gone while the machine is stunned, and for a fighter who doesn't get cold. INFO (V) counts the turns and says if the ice block can come now, the ZONE panel (B) has a row for the machine and one for the Blizzard, and BUFFS shows the ice block and the Blizzard.
      - Dr. Eggman: "Feeling a little cold? Hohoho!", at the first ice block "Chill out, hedgehog! Hohoho!", and at the first frozen fighter "Hohoho! One frozen hedgehog!"
      - A broken shield gives it ATK or SPD, not DEF. It has 1.15x the HP of a normal main boss and hits a bit softer, so the cold is the danger, not the damage. (That is still a bit more than the 1.4x Duncan chose on 25 Dec 2026: a normal main boss got a third more HP on 27 Dec.) The par is 12 turns, because switching and the repair cost time.
      - A miss: your fighter jumps over the whole machine, or the chain is just too short and the ball lands in the snow in front of you. Guard: the machine or the ball bounces back.
      - Beaten: the ice breaks, the storm dies down, and the wheels come off and roll out of the screen, past your fighter.
      - Sim, team of 3: 75% of fights won in 9 turns, an ice block in 4 or 5 out of 10 fights, and someone freezes in 1 out of 7. A player who ignores the cold wins 73%, and someone freezes in 3 out of 10 ([difficulty.md](difficulty.md#egg-chaser-wave-60-in-twinkle-snow-frost-wheels)).
    - **Aero Egg (Ice Paradise, wave 60, FLY): Bombing Run.** You only meet it when you choose Ice Paradise for waves 51-60. Every third turn it climbs out of reach, and the turn after it bombs your whole team, the bench too.

      | Turn | What it does | What you can do | What you see |
      |---|---|---|---|
      | 1 | **Tail Swing** (60 power): it swings the skull ball at the end of its tail | everything hits it | CLIMBS NEXT TURN on the edge of its platform |
      | 2 | **climbs**, always after your move, and doesn't attack | everything still hits it, and a switch costs you no damage | CLIMBS THIS TURN in orange, then it flies to the top of the screen and gets the orange "!" |
      | 3 | **Bombing Run** (85 power), always after your move: a bomb on every hero who can still fight | **knock it down: one hit is enough**, but only some moves reach it | BOMBS THIS TURN! in red. The bench jumps into the field, and it flies over all of you |

      Then it starts over: tail, climb, bombs.

      - **What reaches it up there:** Fly moves (every attack of Tails and Cream, Silver's Scrap Magnet and Debris Storm, and a tick of that storm too) and everything that never misses: ultimates (also the dive of Maximum Heat), the attacks of a super form, team moves, and an attack aimed by the Riders Goggles (your first attack of the wave). All other attacks go under it: OUT OF REACH!. Poison and Thunder Field still hurt it, but don't knock it down.
      - **The Fight menu says it:** KNOCKS DOWN or OUT OF REACH. A move that costs Boost and can't reach it is locked, except Mirage Dash and Storm Front, which also do something on a miss. The normal Attack always works: it misses, but still gives its Boost. Guard, healing, Chaos Boost, super forms, items and switching work like always.
      - **Knocked down:** it crashes on its own platform and loses that turn, so no bombs. After that it counts from the start: two turns with its tail, and then it climbs again.
      - **It loses a turn** (a stun, a flinch, stopped time): on the ground it climbs a turn later, up there it comes back down without dropping its bombs.
      - **The bombs:** every bomb is a normal attack, so type, DEF, Guard, dodging, shields and relics count, and everyone who is hit gets the usual Boost. The bench has a small HP bar above their heads. Someone on the bench can be KO'd (that is a C, and the boss heals everyone after the fight, like always).
      - **Last shield:** the quiet turn is gone. It attacks and climbs in the same turn, and bombs the turn after: every other turn.
      - **[Mirror Ice](#ice-paradise-slippery-mirror-ice-decided-by-duncan) joins in:** the move you use while it climbs can't be used the turn after. So save your Fly move for when it is up there, bring a second one, or switch.
      - Dr. Eggman: "Catch me if you can, hedgehog!", "Bombs away!", and when it is knocked down "My Aero Egg! You'll pay for that!"
      - A broken shield gives it ATK or DEF, not SPD (it climbs and bombs after you anyway). It has 1.3x the HP of a normal main boss. The par is 16 turns, because it is out of reach for most teams in one of the three turns.
      - It is the machine of Sonic Advance 2, with its tail on loose joints that swings along with every move, like in the real game. It drops the same bombs, with the same fire.
      - Sim, team of 3: 80% of fights won in 10 turns. It is knocked down 1.5 times per fight, and the bombs fall in 4 out of 10 fights. A player who ignores the rule wins 73% and gets bombed in 6 out of 10 ([difficulty.md](difficulty.md#aero-egg-wave-60-in-ice-paradise-bombing-run)).
    - **Egg Bomber Tank (Hot Crater, wave 80, POWER): Return Fire.** You only meet it when you choose Hot Crater for waves 71-80. The harder you hit it in a turn, the bigger the bomb it fires back the turn after.

      | HP it lost in your turn | Its next bomb | What you see |
      |---|---|---|
      | less than half a shield, or nothing | **Small Bomb** (30 power): a normal attack | it slides into the cannon while you choose, with SMALL BOMB on the edge of its platform |
      | half a shield or more | **Big Bomb** (90 power): three times the damage | it is pumped up in the cannon, BIG BOMB! and the orange "!" |
      | more than a whole shield | **Huge Bomb** (90 power): three times the damage on your whole team, the bench too | pumped up twice, so heavy that the cannon sinks, HUGE BOMB! and the orange "!" |

      - **You always know what is coming:** it loads at the start of the turn, before you choose, and fires after your move, at whoever is in the field then. So you can still guard, heal or switch in someone sturdy.
      - **Everything from your turn counts together:** every hit of a multi-hit, a counter, a team move, a tick of Debris Storm and the Healing Ring. A normal hit stops at the next shield, so one blow is almost always a big bomb at most. A huge one takes more: two hard hits, a team move, or a blow that breaks two shields. Poison and Thunder Field don't load it.
      - **The Fight menu says what the move loads** for the turn after: LOADS SMALL, LOADS BIG or LOADS HUGE, or for example SMALL OR BIG when it depends on the roll. Nothing when that move beats it for sure.
      - **It loses a turn** (a stun, a flinch, stopped time): the bomb goes off in its own cannon. A small one costs it a quarter of a shield, a big one half a shield and a huge one a whole shield, so it can break a shield or even beat it. BACKFIRES! in green under the tank says it is going to happen. That damage doesn't load the next bomb. Eggman is black with soot, and the turn after he has a new cannon.
      - **Last shield:** every bomb is a size bigger, so it always fires at least a big one, also when you don't hit it.
      - **The bombs** are normal attacks, so type, DEF, Guard, dodging, shields and relics count, and everyone who is hit gets the usual Boost. For the huge one the bench jumps into the field, like with the Aero Egg, and someone on the bench can be KO'd (that is a C, and the boss heals everyone after the fight, like always).
      - **The heat of Hot Crater joins in:** it burns your fighter every turn, so holding back costs HP too. The zone wants a fast fight, the tank a slow one.
      - Dr. Eggman: "Go on, hedgehog, hit me as hard as you can!", "Thanks for the ammo, hedgehog!" (the first big or huge bomb), "This one is big enough for all of you!" (huge) and "That one was for you, not for me!" (the first time it backfires).
      - A broken shield gives it ATK or DEF, not SPD (it fires after you anyway). It has 1.15x the HP of a normal main boss. The par is 12 turns.
      - It is the machine of Sonic Advance 2. Its cannon hangs on a bolt, like in the real game: it swings slowly up and down, kicks back when it fires, and breaks off when the tank is beaten. The skull bomb is the official one, drawn two and three times as big for the other two sizes. The burst cannon and the soot are our own pixels, in the colours of the tank.
      - Sim, team of 3: 75% of fights won in 10 turns. A big bomb in 8 out of 10 fights, a huge one in 3 or 4 out of 10, and it backfires in 8 out of 10. A player who ignores the rule wins 71% ([difficulty.md](difficulty.md#egg-bomber-tank-wave-80-in-hot-crater-return-fire)).
    - **Egg Saucer (Sky Canyon, wave 80, FLY): The Big Hand.** You only meet it when you choose Sky Canyon for waves 71-80. Its giant hand grabs someone from your bench, and you have two turns to break two shields and get them back.

      | Turn | What it does (always after your move) | What you see |
      |---|---|---|
      | 1 | The hand grabs a random teammate on your bench. That is its whole turn, your fighter feels nothing | the hand hangs open next to the machine, GRABS THIS TURN on the edge of its platform |
      | 2 | Laser Gun: a normal attack on your fighter | your teammate hangs in its fist, with SHIELDS 0/2 and 2 TURNS under it |
      | 3 | The hand squeezes: your teammate is KO'd | KO THIS TURN! in red, and the orange "!" |
      | after that | It grabs again, and again | |

      - **Break 2 shields and the hand lets go.** Only shields you break after the grab count, and the counter shows how many you have. Your teammate lands next to your fighter and hops back to the bench. If it still has to act that turn, it only fires its gun, and the turn after that it can grab again.
      - **A gust of [Strong Winds](#sky-canyon-strong-winds-decided-by-duncan) opens the hand too.** Whoever was in it is the one who lands in the field, in the place of your fighter. In this fight the wind always blows: with Shadow in the field or with the Sunglasses the clock runs as well. Then your fighter stays, and your teammate goes back to the bench. The ZONE panel and the WINDS chip say it.
      - **In the fist** you can't be switched in, and you don't join a team move or a move that swaps you in (Air Lift, Baton Dash). Healing them works. The party menu shows GRABBED, and their small head above your card turns red.
      - **Nobody left to grab:** the hand punches your fighter (PUNCHES THIS TURN).
      - **Your fighter is KO'd and the only one left is in the fist:** the hand drops them, and they fight on.
      - **It loses a turn** (a stun, a flinch, stopped time): the countdown waits a turn.
      - **The Fight menu says what the move does for the hand:** NO SHIELD, SHIELDS 1/2, IT LETS GO, or MAYBE when it depends on the roll.
      - **Last shield:** the hand grabs your whole bench and the self-destruct goes on. You have exactly one turn to beat it. Otherwise it blows itself up, for 50% of your fighter's max HP. That can't be dodged by luck, but Guard and Mirage Dash work. **Survive the blast and you win the fight**, and everyone is free. If it KOs your fighter while the rest is in the fist, the run is over. A gust frees your bench, but the self-destruct goes on. The Fight menu says BEATS IT or MAY BEAT IT.
      - Dr. Eggman: "Need a hand, hedgehog? Hohoho!", "I'll just borrow your friend for a while!", "Hey! I wasn't done with that one!" (the first time you free someone), "Time's up! Say goodbye to Tails!", "Fine! Then I'll take ALL of you!" and "If I can't win, nobody wins!"
      - It has 1.2x the HP of a normal main boss, in **7 shields instead of 5**: enough for three rescues and then the last one. A broken shield gives it ATK or DEF, not SPD (it moves after you anyway). The par is 12 turns.
      - It is the machine of Sonic Advance 2: the ring with Eggman's pod and a gun, and the hand on an arm that locks on to you and then smacks. The open hand, the fist, the links and the gun are the official sprites. Here the arm hangs loose, so it swings along with every hit, and the gun follows you.
      - Sim, team of 3: 76% of fights won in 10 turns. It grabs 2.2 times per fight: 1 in 3 is freed by breaking shields, 1 in 3 by the wind, and 1 in 5 is KO'd. A player who ignores the rule wins 75% ([difficulty.md](difficulty.md#egg-saucer-wave-80-in-sky-canyon-the-big-hand)).
  - **Boss Shadow** (10% if Shadow is not in your party): ×1.4 HP and ×0.7 ATK on top of the boss numbers, on wave 20 both ×0.75 again, and he grows per zone like the rivals (`SHADOW_BOSS`; 27 Dec 2026, it was ×2 HP, and on wave 20 he won 4 out of 10 fights). Chaos Spear lowers your DEF (until you switch out, a Cure Ring or the zone boss); he uses Super Barrage once below 50%. Beating him unlocks Shadow.
  - **Rewards:** full team heal, at least 3 Boost each, and a choice of 1 of 3 Eggman relics (no skip).
- **Final boss** (wave 90, 26 Dec 2026): two robots in a row, in space, so without a zone effect. Nobody heals in between: your team fights on with the HP it has left. Its three rules live in `src/data/bossRules.ts`, with the same banner, signs and INFO text as the machines above. The whole fight counts as one for your rank, with a par of 16 turns.
  - **Part 1, Super Egg Robo Z: It Learns.** Every phase it turns into the type that beats your best hero.
    - **6 shields in three phases of two.** It starts as POWER. Every new phase gives it ATK +1 and the type that beats the hero who did the most damage in the phase before.
    - **All the damage your team does counts:** moves, team moves, counters and Debris Storm. A hit stops at the shield line, and only the HP it really lost counts.
    - **Silver is CHAOS**, and no type beats that, so then it looks at your second-best hero. If nobody else did any damage, it takes a fixed order (Power, Speed, Fly).
    - **You can see it coming:** INFO (V) says who it is studying now, which type beats that hero and how many shields are left. The new phase comes with a banner (FLY TYPE! It learned from Knuckles, ATK rose!), and Eggman says it out loud: "I've seen every move your Knuckles made!"
    - **Its moves get heavier:** Robo Missile (45 power) and Robo Punch (70), from phase 2 also Missile Barrage (85) every third turn, and in phase 3, with its head broken, every second turn.
    - A broken shield also raises its ATK, DEF or SPD, like with every boss. Nothing extra happens at its last shield, because the Hyper Eggrobo comes right after.
    - Dr. Eggman: "My robot studies every move you make!"
  - **Part 2, the Hyper Eggrobo: Two Fists.** It rises behind the wreck ("You haven't won yet! Behold, the Hyper Eggrobo!") and your fighter stands in the middle, with a fist on each side. One hero against two enemies, so it is no duo battle and you have no partner in the field.

    | | Smash Fist (POWER) | Jammer Fist (FLY) |
    |---|---|---|
    | HP | 0.4x that of Super Egg Robo Z, 4 shields | the same |
    | Every turn | Mega Punch (50 power) | Jammer Punch (30 power), and every hit lowers a random stat of yours |
    | Behind you | 50% more damage | 50% more damage |
    | The last one left | 30% more damage, and every hit resets one of your raised stats | the same |

    - **Turning around is free:** B, a click or a tap on the other fist, or on its card. The view turns with you, and the other fist is then the one behind you.
    - **The fist in front of you strikes first**, then the one behind you. So Guard blocks the fist you look at. Whoever goes down to the first fist doesn't get hit by the second, and neither does the next hero.
    - **Moves that hit both enemies** also reach the fist behind you, and so does Shadow's Chaos Spear (half damage), like in a duo battle.
    - **A stun or a flinch** stops the fist you hit. A move that gives you an extra turn stops both. After a switch or a team move both fists still attack, except after the free switch of Mystic Melody.
    - **A broken shield gives a fist nothing.** When a fist breaks, your fighter turns to the other one and a banner says what changes: LAST FIST! Hits 30% harder, resets raised stats.
    - A tag under the fist behind you says BEHIND YOU +50%, and under the last one LAST FIST +30%. When a fist hits harder, that shows next to your fighter too (BACK ATTACK +50%). INFO (V) shows a card for each fist, with the rule once next to them.
    - Dr. Eggman: "You can't watch both of my fists! Hohoho!"
  - **Part 3, Dr. Eggman: Last Stand.** Both fists down, and the cockpit breaks open: Eggman himself (SPEED), right above your fighter.
    - **You have 3 turns to beat him.** After that the robot explodes and the run is over, whatever HP you have left: "Time's up! We go down together!"
    - **The clock always runs:** also in a turn where you switch, someone is KO'd or he is stunned. Only a free switch and an item cost no turn. Thunder Field, Debris Storm or a counter can still beat him at the end of the last turn, before the explosion.
    - **A normal boss HP bar without shields:** 0.9x the HP of Super Egg Robo Z. So one big hit can take all of it, and this is the moment for your Boost, your ultimate and a team move.
    - **He keeps attacking:** Egg Mines (65 power) every turn.
    - Dr. Eggman: "If I go down, you're coming with me!"
  - **Between the parts** nothing resets in your team: KO'd heroes stay down, stat raises, Boost and poison stay, and you don't get a new item. What was on the last enemy (a stun, Thunder Field, Debris Storm) is gone.
  - **The camera** (Duncan chose 2A and 3A from the mock-ups, 26 Dec 2026): with the two fists you see everything from far, and it dives in as soon as somebody attacks, so the moves are as big as in any fight. When you look left the whole field is mirrored (`BattleCamera.mirror`): the fist you look at always hangs in the same spot of the field, so every move works on both sides. In the last part the camera is close, with Eggman in his cockpit above your fighter, who takes a run-up over two platforms for every move.
  - **The Chaos Emerald Replica** gives both fists 1 extra shield, but no counter traits.
  - **The art:** the official sheet of the Hyper Eggrobo from Sonic Advance 3, ripped by raidlandguy (`tools/build_hyperrobo.py`). The field is in `src/scenes/hyperStage.ts`, the camera in `src/scenes/battleCamera.ts`.
  - Sim, whole runs: whoever gets here wins 60% of these fights, in 14 turns ([difficulty.md](difficulty.md#the-balance-round-27-dec-2026)).
- **Shields** (bosses and rivals): a single hit stops at the next shield line. **A team move goes straight through** (Duncan, 19 Dec 2026: a team ult that stopped on a shield sometimes did almost nothing): its whole damage lands, and every shield line it crosses breaks (`shieldCap(..., pierce)`, for every move with `team`). A big hit can break extra shields only if its leftover damage is large enough: 2x / 4x / 8x / 16x a shield's HP for 1 / 2 / 3 / 4 extra (same formula as PokéRogue).
  - **Every broken shield** raises ATK, DEF or SPD of that boss or rival by 1 at random (not a maxed stat). **A boss's DEF stops at +2** (Duncan, 19 Dec 2026: some bosses got far too tanky), from rage and from its own moves (`BOSS_DEF_MAX`, `Fighter.stageCap`); ATK and SPD still go to +6. Rivals keep the normal +6. Replaces the old Enrage trait. The last shield of a boss gets the ENRAGE! banner. This also counts when Silver's Debris Storm or Shadow's Chaos Spear breaks the shield (`shieldBroke`, 22 Dec 2026). Super Egg Robo Z gets it too, on top of its phases; the fists of the Hyper Eggrobo don't. Bosses are clearly harder because of it (Duncan wants to play it first); boss HP ×1.6 instead of ×1.8 would make them about as hard as before.
  - **Broken stays broken** (18 Dec 2026): a shield breaks once. If the enemy heals above its line (Cream's Chao Revival, a heal move), it does not come back, so it gives no new stat raise and no second ENRAGE!. The bar only draws the lines of the shields that are still there (`shieldsBroken` on the fighter, counted in `shieldCap`). Super Egg Robo Z's phase follows the broken shields too.
- **Extra zone bosses**
  - **Source:** Eggman Alarm (the next eligible wave).
  - **Fight:** 4 shields, boss stats, level +2. Never the last zone boss, and never the one at the end of this zone.
  - **Rewards:** boss reward odds (Alarm: at least uncommon), but no emerald, no boss recovery and normal rings.

## 12. Zones

| Zone | Effect |
|---|---|
| Route 99, Leaf Forest, Sunset Hill | none |
| Hot Crater | **HEAT**: the active fighter loses 1/16 max HP every turn |
| Toy Kingdom | **GACHAPOP**: a gacha ball every wave (see 12.1) |
| Music Plant | **GROOVE**: a note every turn, all 4 = Encore (see 12.1) |
| Twinkle Snow | **FROSTBITE**: 5 turns on the field = KO, warm up on the bench (see 12.1) |
| Ice Paradise | **MIRROR ICE**: no move twice in a row, stat changes from moves mirror (see 12.1) |
| Sky Canyon | **WINDS**: a gust swaps your fighter out every 3-4 turns (see 12.1) |

- **Ways around a zone effect:**
  - the **Sunglasses** relic (your team ignores Heat, Frostbite, Mirror Ice and Winds; Groove and Gachapop stay);
  - **Shadow** (immune: no notes, no frostbite, the wind can't move him, no mirror);
  - **Chao Army**, one of Cream's new ultimates (Heat, Frostbite, Mirror Ice and Winds stop for 3 turns).
- **When it comes back:** the effect returns after every boss wave.
- **HUD:** the chip under the wave title shows the effect (and the wind clock); hover it for a short summary. In Toy Kingdom the chip always just says **GACHAPOP**, and its hover only says what the ball did this wave (Duncan, 19 Dec 2026: "GACHA: 3x BAGS" ran into the text at the top). In a Wild zone the red **WILD!** tab sits right under the chip (in a duo next to it, as the chip is lower there). The **ZONE panel (B**, next to V enemy, `src/scenes/zonePanel.ts`) explains every rule of the effect and shows the live state (notes, frostbite counters, wind clock, gacha ball, Wild area). Music Plant shows a note box above every fighter, Twinkle Snow a snowflake with the turns left.
- **Counters reset** when you enter a zone with another effect (frostbite, notes, wind clock).
- **The winning turn** counts too: Frostbite (bench warm-up included), Heat, the wind clock and the Guardian Chao and Chao Army timers all tick. Heat and Frostbite never take your last standing hero. If the wind clock reaches a gust on that turn it stays at 4/4 and the gust comes at the start of the next wave. Exception: beating the zone boss ends the zone, so nothing ticks. Breather doesn't heal.
- **Party screen:** in Twinkle Snow every card shows that character's Frostbite counter, bench included.
- **Code:** rules and numbers in `src/data/zoneFx.ts`, the HUD in `src/scenes/zoneHud.ts`. The sim knows the Groove notes and Frostbite, the other effects not yet.
- **Test menu (?test, T):** WAVE tab, ZONE row (play the wave in that zone) and GACHA row (force a ball).

### 12.1 Zone effect rework (built Dec 2026)

**Goal:** every zone feels unique. Its effect changes a *rule* of the fight, not just one stat. Where possible it works for both sides and shows on the HUD (a counter, an icon), so you play around it. Later, route forks will let you pick a zone; harsh zones can then be the high-risk, high-reward path.

- **Stays:** Hot Crater, **Burn** (1/16 max HP per turn).
- **Goes:** JOY (DEF −1), FREEZING (SPD −1) and CLOUDS (ACC −1). They are too simple.
- **No effect (for now):** Route 99, Leaf Forest and Sunset Hill stay calm as learning zones.

#### Toy Kingdom: Gachapop (decided by Duncan)

At the start of every wave (also rival and boss waves) the gacha machine is played and a gachapop ball rolls out with one effect for that fight:

| Ball | Effect | Rarity |
|---|---|---|
| Rings | 3 bags of rings if you win | common |
| Sonic | Team +1 ATK, SPD and DEF | common |
| Eggman 1 | Remove all stat changes | common |
| Eggman 2 | The whole team (bench included) takes 10% max HP damage; it can't KO | common |
| Chao (jackpot) | A random common relic, or a lot of rings (scales with zone/wave) | rare |
| Eggman 3 (worst) | Reverse the stat changes of every character on the field, enemies included (+2 becomes −2), and you can't switch for 3 turns | rare |

- **Odds:** common 90%, rare 10% (so 22.5% per common ball, 5% per rare ball).
- **Eggman 2 and Eggman 3** can't roll on the first wave of Toy Kingdom (decided by Duncan: you shouldn't lose HP the moment you arrive). That wave rolls from Rings, Sonic and Eggman 1 (30% each) and the Chao (10%).
- Eggman 1 and 3 matter because stat stages carry over between waves when you don't switch.
- Against the Egg Cube (wave 40) the ball drops after the cube's first roll. With Eggman 3 you can't switch away from a bomb.

#### Twinkle Snow: Frostbite (decided by Duncan)

Your active character is cold and gets a countdown of 5. If they are still on the field after the 5th turn, they are KO'd by frostbite. Counter it by switching out before the counter reaches zero. The count goes up by 2 for every turn the character sits on the bench, to a max of 5: a character needs at least 2 turns on the bench to warm up again. (If this turns out too hard, Duncan nerfs it.)

- **The count carries over** to the next wave, on the field and on the bench.
- **Your last character standing** is KO'd too: the run is lost. Keep a second fighter alive in Twinkle Snow.
- **Only your side:** rivals and bosses don't get it, because they can't switch.
- **HUD:** the counter shows next to the info box (5 snowflakes or a number), with a warning at 1.
- **The Egg Chaser** (wave 60) takes 1 extra off the count with every hit. In that fight the count goes up to 7, your team starts with +3, every shield you break gives 1 back, and Frostbite can't be stopped ([its rule](#machines-with-their-own-rule)).

- **Huddle (2v2):** you can switch only one character per turn, so in a duo battle the two actives keep each other warm: their counters go down only every other turn.

#### Music Plant: Feel the Groove (decided by Duncan)

At the start of every turn you gain 1 of 4 notes, and so does the enemy. Each note lasts that turn:

| Note | Effect (this turn) |
|---|---|
| **Staccato!** | Your attack splits into 2 hits of 60% power |
| **Syncope!** | Turn order is flipped for you: the slower one goes first ("Trick Room") |
| **Breather!** | Heal 1/8 of your max HP |
| **Wrong Note!** | You are stunned (can't roll this note twice in a row) |

- **Encore!** After getting every note at least once without switching, you gain an extra turn. This works for the enemy too. You get no note during the Encore turn. Encore uses up all your notes at once: the box is empty from the Encore turn on, so a new Encore needs 4 fresh notes (at least 4 turns).
- **Harmony!** You and the enemy roll the same note: they cancel each other out. Cancelled notes don't count toward Encore.
- **Collected notes carry over** to the next wave (collecting all 4 takes ~8 turns on average).
- **2v2:** both characters on the field get notes and have their own note box.
- **HUD:** a rectangular box above each character with all 4 notes, greyed out / see-through. When you gain a note a little effect plays and that note fills in. All 4 filled: "ENCORE!". The note of this turn has a white line under it. Hovering over a box shows only that fighter's note right now and what it does. The full rules (all notes, Harmony, Encore) are in the ZONE panel (B).

Staccato details:
- **Works on ultimates too:** timing Staccato with your ultimate is rewarded (two crit rolls, two on-hit effects, two shield breaks).
- **Once per move:** costs and side effects happen once: Boost cost, Amy's Tornado Hammer recoil (50% HP), Maximum Heat spending ATK, damage scaling (calculated once, then split).
- **Per hit:** crit rolls and on-hit effects (Chaos Spear DEF −1 ×2, Chao Attack ATK −1 ×2, Thunder Shoot DEF −1 ×2).
- Knuckle Punch (2-5 hits) becomes 4-10 hits.
- In the way: both hits count for an enemy with Hardening; Crit Armor blocks both crit rolls.

Syncope details:
- Helps slow hitters (Knuckles, Amy, Cream) and anyone hit by Freeze or SPD drops.
- Sonic and Shadow lose their speed edge. Priority moves still go first.

Kit interactions of Breather and Wrong Note:
- **Breather** triggers healing relics (Healing Ring, onHealed set bonuses) and is halved by the Anti-Heal counter trait.
- **Wrong Note** would cancel a Guard turn and could break Maximum Heat's charge turn (to decide). An enemy with Steady can't be stunned, so Wrong Note does nothing to it. You must eat one Wrong Note to reach Encore.

Backup notes (not picked, kept for later, e.g. relics or other zones):
- **Crescendo:** +20% damage for every note collected toward Encore (up to +60%).
- **Fermata:** Boost spent this turn comes back at the end of the turn.
- **Da Capo:** reuse last turn's move for free (no Boost).

#### Ice Paradise: Slippery Mirror Ice (decided by Duncan)

- **Slippery:** you can't use the same move twice in a row.
- **Mirror:** only stat changes from moves are mirrored. When a move changes the user's own stats, the other side gets the same change, drops included (Glide Attack: the enemy gets ATK +1 and DEF −1).
- **Both sides:** enemies follow both rules too, so an enemy's Harden or Rev Up gives you the raise.
- **Basic Attack:** stays usable twice in a row when the character has no Boost, so nobody gets stuck.
- **The Aero Egg** (wave 60) makes it count double: the move you use while it climbs can't knock it down the turn after ([its rule](#machines-with-their-own-rule)).
- **No loops:** only stat changes from a move's own self-effect are mirrored. A mirrored change is never mirrored back, and changes from passives, counter traits (Hardening), relics, items and the gacha are not mirrored.
  - **With the Mimic Chip** (it copies the enemy's stat raises, 27 Dec 2026) every raise still goes to the other side once at most. Your own raise that the ice gives to the enemy is a copy, so the chip doesn't take it back. A raise from the enemy's move already reaches you through the ice, so the chip doesn't add it a second time. What the ice doesn't mirror (a broken shield, Hardening) the chip copies as usual. In the code: `mirrors`, `mirrorStage` and `mimicRaise` in `BattleScene.ts`, and the same rule in `sim/engine.ts`.
- Counters setup stackers like Amy and Shadow hard.
- Shadow's passive (immune to zone effects) needs a change later.

#### Sky Canyon: Strong Winds (decided by Duncan)

Every 3-4 turns the wind blows very hard and forcefully switches your character for a random character from the bench: on the 3rd turn a 50% chance, on the 4th turn guaranteed.

- **The wind clock** counts turns of the fight, not of the character: your own switch doesn't reset it (otherwise it would be a soft Frostbite). After a gust it starts again at 0.
- **No bench left** (last character standing, or everyone else KO'd): no switch.
- **2v2:** the gust blows one of your two characters out.
- **Only your side:** rivals and bosses can't switch.
- **HUD:** to be worked out; the gust must be telegraphed (e.g. a windsock that starts flapping on turn 3).
- **The wind clock carries over** to the next wave, like the other zone counters (it's the zone's effect, not the fight's).
- **Against the [Egg Saucer](#machines-with-their-own-rule)** the wind is on your side: a gust also opens its giant hand, and whoever was in it is the one who lands in the field. In that fight the clock always runs, also with Shadow in the field or with the Sunglasses (your fighter stays, only the hand opens).
- **The mountains stand still and only the clouds move** (26 Dec 2026), like in Sonic Advance 2. They used to scroll, but their picture doesn't repeat, so a seam moved through the screen.

**Setup counterplay:** a forced switch resets stat changes (Amy keeps her ATK), so Sky Canyon, Ice Paradise and the gacha's Eggman balls all punish free stacking. That's on purpose: setup (especially Amy) is too strong right now. More counterplay comes with the item/reward revamp.

## 13. Duo battles

- **When:** from wave 2, with a chance of **10%** that rises to **30%** at wave 90.
  - Only with 2 or more living party members.
  - Never on boss, extra-boss, rival or tutorial waves.
- **Enemies:**
  - both have ×**0.75** HP;
  - the second enemy is from the zone pool at the same level;
  - the second enemy gives 25% of its EXP and rings.
- **Setup:** you pick the partner (with 3 in the party you can switch your leader first).
  - Each enemy attacks a random hero.
  - You pick targets for single-target moves.
  - Super Combo and Thunder Shoot hit both enemies.
- **Team gauge:**
  - +1 per landed hit your duo deals or takes (not status or team moves), full at **12**;
  - it carries over between duos and is saved;
  - it resets when you use a team move.
- **Team move:**
  - needs a full gauge and both heroes alive;
  - it is a free bonus action;
  - it never misses and can't be dodged;
  - the hero with the higher ATK attacks.
  - The Team button glows gold and blinks when it is ready. It is greyed out in 1v1.
- **Team moves:**
  - (the full table with what each of the two adds is in [duo-battles.md](duo-battles.md#team-moves))
  - Sonic + Tails **Tornado Toss**: 70 to both enemies, a random stat of each −1, team SPD +1.
  - Sonic + Knuckles **Double Spin Dash**: 160, ignores DEF boosts, Sonic SPD +1, Knuckles ATK +1.
  - Sonic + Amy **Hammer Launch**: 140, always crits, Sonic dodges the next attack.
  - Sonic + Cream **Cheese Dash**: 80, both heroes heal 20% and get +2 Boost.
  - Tails + Knuckles **Sky Drop**: 150, the enemy's DEF −2, Knuckles ATK +1.
  - Tails + Amy **Copter Hammer**: 70 to both enemies, a random stat of each −1, 40% stun each.
  - Tails + Cream **Flight Formation**: enemies ACC −1, both heroes heal 15% and get +2 Boost.
  - Knuckles + Amy **Power Smash**: 170, both ATK +1, both heroes lose 15% HP (this can KO them).
  - Knuckles + Cream **Guardian Cheer**: the next hit on your team does 50%, Knuckles ATK +2, both heal 15%.
  - Amy + Cream **Friendship Heart**: both heroes heal 30%, both ATK +1.
  - With Shadow, **Lone Wolf**: 75 to both enemies; once per fight both enemies skip a turn (Steady blocks it); plus the partner's part (Sonic SPD +2, the enemies' DEF −1 from Tails, Knuckles ATK +2, both ATK +1 from Amy, Cream's heal 20%, Silver +3 debris).
  - With Silver: **Psycho Pinball** (75 to both, Sonic SPD +1), **Scrap Cannon** (140, DEF −2), **Meteor Punch** (160, ignores DEF boosts, Knuckles ATK +1), **Home Run** (130, always crits), **Flower Orbit** (heal 20% and the next hit does 50%); Silver always gets +3 debris.
  - **Every team move with Cream** also gives your team **+50% damage for 4 rounds** (Duncan, 20 Dec 2026; `CREAM_BLESS`). A new bonus replaces the old one.
- **After the duo:**
  - a KO'd hero is replaced from the bench;
  - the surviving partner stays for the next wave if it is also a duo;
  - otherwise the partner hops out and their stat stages are dropped.

## 14. Rewards, rings, shop and items

- **Reward cards**
  - **Choice:** 3 cards (4 with Death Egg Blueprint); pick 1. The full list with effects is in [rewards.md](rewards.md).
  - **Tier odds:** common 70 / uncommon 21.5 / rare 6.5 / super rare 1.7 / ultra rare 0.3 % (until 19 Dec 2026 PokéRogue's 75 / 19.04 / 4.69 / 1.17 / 0.1).
    - After a boss or extra-boss fight, and in Wild zones: 55 / 28 / 12 / 4.2 / 0.8; the boss of a Wild zone 45 / 30 / 17 / 6.2 / 1.8.
  - **After a zone boss:** normal boss rewards plus a Training Ticket (wave 50: a Golden Ticket), see rewards.md. Moves are not rewards any more: you buy them at the **training** (open from the visit after zone 1) in the Sonic Factory (see [shop.md](shop.md)), for a fixed price: Attack 260, Move 1 300, Move 2 450, ultimate 800 rings. A Training Ticket pays an Attack, a Golden Ticket any other slot.
  - **Order:** running Cores and the Radio Signal count down when you take your reward, before the new one is added. So a fresh Core lasts 5 full waves.
  - **Stats:** (level stat + 2 per Chaos Drive, 4 for HP) × 1.2 with a Core.
  - **Power:** (move power + Move Polish) × 1.5 with Chaos Fusion. The fight menu shows the total, and what Polish added.
  - **Chaos Echo:** a second hit with 25% of the damage multiplier and no side effects of the move. It can crit, and passives that react to hits (Sabotage, Guardian) do trigger.
- **Rings** (since 19 Dec 2026, design in [rings.md](rings.md); rules in `src/data/ranks.ts`)
  - **No rings after a wave.** Every won wave gets a rank: S (within a number of turns, the enemy never hurt you), A (within those turns), B (in more turns), C (someone on your team was KO'd). Duo battles: SS (the enemies never hit you, 5 points), S (within 2 turns), A (within 3), B, C. Using an item does not cost the S. Only real damage from the enemy counts as being hit (its attacks, its spikes, a reflection); statuses such as poison and zone effects such as the gachapop or the heat do not (Duncan, 19 Dec 2026). A KO is always a C, also from frostbite.
  - **How many turns** (in the code and in these docs that is the *par*, a word players never see since 29 Dec 2026, because one of them asked what it means): badniks, elites and duos 2 turns; rivals 6 (Emerl on wave 5: 3); zone boss 9; Shadow as a main boss 6; the final boss 16; a machine has its own (Egg Hammer 3: 10, Egg Hammer Tank II: 11, Egg Ball No.2: 9, Egg Totem: 12, Egg Cube: 14, Egg Chaser: 12, Aero Egg: 16, Egg Bomber Tank: 12, Egg Saucer: 12). Time Attack: +1 turn. About 3 out of 4 won fights make the par. (New on 27 Dec 2026, because bosses and rivals got more HP; rivals were 3, zone bosses 7, the final boss 13.)
  - **Rank meter:** on the left of the field, like Sonic Rush's tension gauge: red (S), yellow (A), blue (B) drain as you lose a rank. In a duo battle a soft gold glow with slowly rising sparkles shows that SS is still possible; the first hit ends it with a short burst. The clock shows the coming turn: yellow on the last turn within the par, red after it. Nothing blinks. A won wave flashes its rank letter.
  - **Zone payout:** when you walk into the Sonic Factory: points (SS 5, S 3, A 2, B 1, C 0) × (10 + 3 per zone) rings, plus the Ring Bank: 10% of what you bring (max 100). Wild ×1.5, Shovel Claw ×1.2, Light Shield ×1.1 (after zone 1); on the "GOT THROUGH" screen they are tabs on top of the RANK BONUS row (red WILD x1.5, a relic in its own colour, short names if they don't fit side by side; 20 Dec 2026: inside the row they ran over the numbers). The "GOT THROUGH" screen shows every wave, RANK BONUS, RING BANK (with what it is: "10% OF 340", or "10%, MAX 100"), TOTAL and the zone rank (the average: S from 2.6, A from 1.8, B from 1). With many SS waves (wider letters) the row of ranks slides together, so it never runs under ZONE RANK. While it is up, the battle keys do nothing (T, M, Z went to the fight behind it). SS ranks are kept in a save too (until 19 Dec 2026 Continue dropped them). After a boss the victory jingle goes back to the music of the zone you just cleared, until you reach the Sonic Factory (it played the next zone's music, which you only pick there).
  - **Ring bags** (half a Ring Monitor): a beaten Piggy Bank, a KO with Treasure Dig, and 3 from the Gachapop's ring ball.
  - **Ring Monitor:** 45 rings in zone 1, +7 per zone; Eggman Monitor 4×.
  - **SCORE window:** click the meter (or press P): a window like RELICS and BUFFS with a slanted Rush bar per rank (the rank letter + what you need, with this fight's par; the rank the meter is on now lit up with NOW), and YOUR SCORES below: this zone's ranks so far (`src/scenes/scoreWindow.ts`). Tails' tips: the meter (and that you can click it) before your first turn, the payout after your first rank, the gold glow in your first duo.
  - **Ring Thief:** steals rings, and you get them back ×1.5 if you beat it.
- **Shop** (left of the reward cards)
  - **Price:** fixed, like gold in Slay the Spire (Duncan, 19 Dec 2026; about what they cost in zone 3 before).
  - **Items:**

    | Item | Price | From wave | Effect |
    |---|---|---|---|
    | Health Ring | 45 | 1 | heal 10% HP, at least 20 HP |
    | Super Ring | 100 | 11 | heal 25% HP, at least 50 HP |
    | Hyper Ring | 200 | 31 | heal 50% HP, at least 100 HP |
    | Chili Dog | 380 | 51 | full heal |
    | Revive | 500 | 30 | bring a KO'd teammate back at 50%. Before that, a KO lasts until the zone boss is beaten |
    | Cure Ring | 125 | 1 | clears stun, freeze, poison and lowered stats of one teammate (bench too) |

    - Amounts are PokéRogue's potions and revive, with the waves scaled from 200 to 90. Prices are a middle ground between PokéRogue's and our old ones (Dec 2026). Only the Hyper Ring heals at least 100 HP instead of 200, because our characters have about half the HP.
    - Nothing leaves the shop anymore: later waves only add items.
  - **Reroll:** 45 rings, doubling with every reroll on the same screen. Magic Gloves make the first one free.
  - **Buying:** you first pick who gets it (or your bag) and can still go back; you pay when you pick. It does not close the screen. Egg Mobile Core halves item prices.
  - **Heal strength:** heals in battle are ×0.5 against Anti-Heal, ×0.85 with Egg Engine and ×1.2 with Jet Anklet.
- **Bag:** 2 slots and 1 item per fight. Tails' Toolbox: +1 slot (+2 after wave 20) and 2 items per fight.
  - Using an item costs no turn.
  - Toss an item with C.

## 15. Relics

- **Getting relics:**
  - starter screen (wave 1);
  - rival (waves 15, 25, ... 75): 1 of 3, can skip. With Rival's Challenge: never common, and extra rivals drop one too;
  - main boss (waves 20, 40, 60, 80): 1 of 3 Eggman relics, no skip;
  - boss of a Wild zone (zone boss or main boss): an extra 1 of 3 (rival pool), can skip. Comes on top of the Eggman relic;
  - Gachapop Chao ball (Toy Kingdom): 50% a random common relic;
  - Chao Egg / Mystery Chao Egg;
  - Gizoid Core from wave-85 Emerl.
  - **No relic:** wave-5 Emerl (Exp. Share), normal zone bosses, and the Eggman Alarm boss (better reward cards only).
- **Card colours:** Speed / Fly / Power / neutral / Eggman colour; a character relic uses the colour of its character.
- **Rival relic pool:** common 60 / uncommon 30 / rare 10 %. It never offers relics you already own.
- **Set bonuses** count your Speed / Fly / Power relics, starters and the Gizoid Core included. The column on the left of the HUD shows the counts: grey = inactive, green = 3–4, gold = 5.
  - **Speed 3:** the whole team +15% dodge (not against Lock-On, ultimates or "sure" moves).
  - **Speed 5:** at the start of a turn, if one of your fighters is faster than the enemy: 10% chance of an extra turn (the enemies skip their next action). Max 3 times per zone.
  - **Fly 3:** a healed teammate does +10% damage for 2 turns (refreshes, does not stack).
  - **Fly 5:** at the start of every turn each fighter on the field gets a random stat −1 (ATK/DEF/SPD/ACC, not past −6). Every drop gives the team **+2% damage for the rest of the run**. The drops stick like any other debuff.
  - **Power 3:** every attack on your team has a 15% chance to do 30% less damage ("-30%" pops).
  - **Power 5:** heal 5% of the damage you deal (each hit).
- **Speed relics:**
  - Spring (common): in rival and boss fights, the first attack on your team has a 30% chance to miss.
  - Bounce Bracelet (common): +1 Boost per dodge.
  - Air Shoes (uncommon): +5% crit chance per raised SPD stage.
  - Speed Shoes (uncommon): your first attack each wave goes first and gives +1 Boost. In a duo battle that is the first attack you pick.
  - Time Stone (rare): once per fight, when a hit leaves you below 30% HP: an extra turn (all enemies skip their next action).
- **Fly relics:**
  - Rhythm Badge (common): each of your hits has a 30% chance to lower a random enemy stat by 1.
  - Jet Anklet (common): healing on your team ×1.2.
  - Mystic Melody (uncommon): once per fight a switch gives the enemy no free turn. Works in 5 fights, then it is used up (it still counts for the Fly set). In a duo battle the new fighter still picks a move.
  - Air Necklace (uncommon): your chances ×1.5: crits, stat drops (Rhythm Badge, Trumpet-style chances), stuns (Glove Punch 75%, team moves), Homing Attack's second hit, Lucky Swing. Not dodge.
  - Thunder Shield (rare): at the start of every turn, the lowered stats of your fighters jump to the enemy (yours go back to 0).
- **Power relics:**
  - Power Gloves (common): the first time your team takes damage each wave, 25% of that damage is healed back.
  - Hammer Gloves (common): your crits and every hit of a multi-hit do +10%, but each such hit costs the attacker 2% max HP (never a KO).
  - Flame Ring (uncommon): +20% damage, but every attack of yours that does not KO costs 5% max HP (never a KO).
  - Warrior Feather (uncommon): crits heal the attacker 10% max HP.
  - Life Belt (rare): every HP change on your team (damage, heals, poison, recoil, relic self-damage) gives +1% damage, max +50%. Resets after the zone boss.
- **Neutral relics:**
  - Shovel Claw (common): +20% zone payout, 15% chance to dig up a Health Ring, only if your bag has room (like the Fishing Rod; 20 Dec 2026: it used to dig past the bag size).
  - Magic Gloves (common): first reroll free.
  - Small "nice to have" commons (added Dec 2026 so the pool isn't seen in full every run):
    - Star Post: after every rival fight the team heals 15%.
    - Dash Panel: rival and boss fights start with +1 Boost for who is on the field (in a 2 vs 2 boss fight both). Like Egg Engine and Ancient Light it works after you chose who fights (`relicFieldStart`, 22 Dec 2026), so it never goes to someone who leaves.
    - Fake Emerald: rings worth 4 Ring Monitors when you get it (265 on wave 15, 885 on wave 75; the card shows the number), then nothing. Not a Chaos Emerald (Master Emerald Shard ignores it).
    - Discount Card: shop prices ×0.8 (multiplies with Egg Mobile Core).
    - Winter Scarf: Frostbite counter 7 instead of 5, Heat burns 1/32 instead of 1/16.
    - Antidote: poison and freeze on your team last 1 turn less (at least 1).
  - Riders Goggles (uncommon): your first attack each wave can't miss or be dodged and does +15% DMG.
  - Big's Fishing Rod (uncommon): a random item from the current shop after every boss, if the bag has room.
  - EXP Scope (uncommon): +1% EXP per 10 rings you hold, max +50% (replaces Treasure Scope; numbers still to balance).
  - Chao Egg (uncommon): hatches into a rare relic after 10 wins.
  - Shield (uncommon): a move you pay 3 or more Boost for puts up a shield; the next hit that lands on your team this fight does 30% less damage. Doesn't stack. A free Chaos Control doesn't count; a dodged or blocked hit doesn't use it up. Replaces the old Shield reward card.
  - Sunglasses (rare): no Heat, Frostbite, Winds or Mirror Ice.
  - Crystal Ring (rare): ultimates −1 Boost.
  - Ancient Light (rare): at the start of a rival or boss fight, pick a stance on two big cards (STANCE screen) for the fighter(s) on the field: Attack (ATK +3) or Defend (DEF +3).
  - Healing Ring (rare): every heal on your team in a fight hits the enemy for 2% of your rings (needs 50+ rings) (never a KO; replaces Emerald Radar).
- **Character relics** (only offered with that hero in the party):
  - Chili Dog (Sonic): when Sonic dodges, he counterattacks with 80 power (a blue "COUNTER!").
  - Glove Spring (Tails): after Glove Punch the incoming teammate's next attack +30%.
  - Fighting Gloves (Knuckles): after Guard his counter does 2x, and his next attack ignores the enemy's DEF boosts and half its DEF.
  - Long Hammer (Amy): LUCKY! 30% → 50%.
  - Chocola's Ribbon (Cream): Chao Care gives +1 Boost.
  - Inhibitor Rings (Shadow): he keeps his raised stats when he switches out (not when KO'd), and every Boost he gains, spends or gets free (a free Chaos Control counts 4) gives him +2% DMG, max +50%. Both reset after the zone boss. Boost gained above the max doesn't count, stolen Boost neither.
- **Eggman relics** (effect → side effect; hold C on the card to see the side effect):
  - Egg Engine: even waves 50% chance of a full Boost meter for your whole team, the bench too → healing ×0.85.
  - Phantom Ruby: every raised stat step (+1 ATK, DEF or SPD) of a fighter gives that fighter +5% DMG and −3% damage taken. No cap; lowered stats and accuracy don't count → at the start of a wave 25% chance that it strikes: 1 of the 3 stats at random, and all changes of that stat (raised and lowered) are reset for the whole team. It can hit a stat without changes, then nothing happens.
  - Death Egg Blueprint: 4 monitors → 30% two Eggman Monitors, 50% one, 20% none.
  - Egg Mobile Core: shop −50% → after bosses your team only heals to 75% HP.
  - Chaos Emerald Replica: counts as +1 emerald, +10% damage per emerald → bosses and rivals +1 shield and +1 random counter trait.
  - Mimic Chip: in rival and boss fights your team copies their counter traits (a purple MIMIC CHIP! cut-in shows which) (Lock-On, Hardening, Steady, Quick, Crit Armor, Null Field, ...) → the team's max HP ×0.85.
    - **And their stat raises** (Duncan's yes on 27 Dec 2026): every time a stat of a rival or boss goes up, whoever is on the field for you gets the same amount. A small MIMIC CHIP bar says COPIED ATK +1, and the battle log has it too. It counts for moves (Rev Up, Harden), broken shields, Hardening and Guardian, the Egg Ball's SPD every turn, the hammer of the Egg Hammer Tank II (every new hammer starts at ATK +3, so you get +3 as well) and the ATK of every new phase of Super Egg Robo Z. Raises the enemy starts the fight with count as well (Warmed Up of rival Amy).
    - Not copied: drops, raises of your own team, and what [Mirror Ice](#ice-paradise-slippery-mirror-ice-decided-by-duncan) already copied. So the two can never keep copying each other. You get what the enemy really got (rival Knuckles' raises are doubled, so yours are too). Copied raises are normal raises: they are gone when you switch out.
  - Egg Anchor: +10% damage per SPD stage you are below the enemy → priority moves lower your SPD by 1 (and that sticks).
  - Badnik Battery: Attack +1 Boost, other moves −1 cost → getting hit gives no Boost.
- **Starter relics** (Tails' guide)
  - **The screen:** one random Speed, Fly and Power starter, plus one random Eggman relic, plus RANDOM (any of the 12 starters). No skip.
  - **Speed:**
    - Light Shield: waves 1–10 dodge the first hit each wave; after that +10% zone payout.
    - Time Attack: 1 more turn for an S or A rank; every 10 waves with an A or better, SPD +1 at wave start (max +3).
    - Ring Energy: +1% damage per 25 rings, max +50%.
    - Training Weights: until wave 30 SPD −1 and +50% EXP; after that SPD ≥ +1.
  - **Fly:**
    - Bubble Shield: waves 1–10 damage ×0.6; after that 50% chance per wave to halve the next hit.
    - Master Emerald Shard: at 0 emeralds −20% DMG and +20% damage taken; then +10% DMG per emerald.
    - Tails' Toolbox: bag +1 (+2 after wave 20), 2 items per fight.
    - Mystery Chao Egg: after wave 25 pick 1 of 3 rare relics.
  - **Power:**
    - Flame Shield: waves 1–10 the first attack each wave does ×2; after that +25% damage.
    - Animal Capsule: +3% damage per 10 badniks beaten.
    - Dark Gaia Shard: +30% damage, max HP ×0.85.
    - Rival's Challenge: 10% extra rival chance after wave 10; rivals drop a 1-of-3 non-common relic. (No extra shield any more since 27 Dec 2026: rivals got tougher themselves, and with the shield on top it was the weakest start relic.)
- **Gizoid Core** (wave-85 Emerl): you choose whether it counts as Speed, Fly or Power.

## 16. Emeralds, Exp Share, unlocks

- **Chaos Emeralds:** one per boss-wave win while you have fewer than 7 (in practice waves 10–70).
  - Each emerald: +5% bench EXP.
  - Relics that use emeralds: Chaos Emerald Replica, Master Emerald Shard.
  - All 7 only shows a message.
- **Exp Share** (bench EXP, Duncan 21 Dec 2026):
  - only from Emerl on wave 5: beat him and the bench gets **50%** right away (losing to him ends the run);
  - **EXP Share Up** (a rare reward, at most 2): +25% each, for the whole run. It replaced the EXP Charm and the Super EXP Charm (old saves: each charm became one EXP Share Up);
  - with the emeralds (+5% each) the bench can reach 100%. Before 21 Dec it was 30% after wave 10 and 50% after wave 20, and Emerl gave 30% early.
- **Unlocks:** Sonic, Tails, Amy from the start. Knuckles and Cream: beat them as a rival. Shadow: beat him as a main boss. Silver: beat the final boss, the Hyper Eggrobo included (an UNLOCKED! card before the ending; `FINAL_UNLOCKS` in `unlocks.ts`). Test mode (`?test`) unlocks everything and never saves. In a fight, **T** opens the test menu: relics on/off, team levels/HP/Boost, statuses and stat stages, wave/rival/duo/enemy for the next fight, LUCK (always/never: all your chances hit or miss), rings, bag items and the old hotkeys (1-9, 0, R, E still work).

## 17. Difficulty

- **HARD is the default.** `?normal` in the URL switches to NORMAL.
- **Zone 1** (waves 1–10, including the first zone boss) always uses NORMAL numbers.

| | HARD | NORMAL |
|---|---|---|
| Badnik HP | ×1.3, from zone 5 +0.04 per zone | ×1.3 |
| Badnik ATK | ×1.9 | ×1.5 |
| Badnik SPD | ×1.25 | ×1 |
| Boss HP / ATK | ×2.4 / ×1.5 | ×1 / ×1 |
| Rival HP | ×1.7 (on wave 5 too) | ×1.7 on wave 5, then ×1 |
| Per zone from zone 3 | +8% HP/ATK/DEF, rivals too | the same, but not for rivals |

- **Special cases:**
  - Wave 10 (Egg Hammer 3): HP ×0.65.
  - Boss Shadow: HP ×1.4 and ATK ×0.7 on top of the boss numbers, on wave 20 both ×0.75 again.
  - Final boss: Super Egg Robo Z has HP ×0.9 and ATK ×1.3. The Hyper Eggrobo has the same ATK, with 0.4x of that HP in each fist and 0.9x for Eggman.
  - Duo enemies: HP ×0.75.

## 18. Interaction cheat sheet

**What gets around your defences**
- **Lock-On** goes through accuracy drops, Sonic Speed dodge and the Speed set. It does not get through Super Combo's evade, Guard, Shield buffs, Invincibility, Spring or Light Shield.
- **Ultimates** can't miss or be dodged, but can be blocked by Guard and halved by Hard Shell.
- **Bomb** (fixed 35%) ignores DEF, type and crits. Guard blocks it.

**What blocks your effects**
- **Steady** blocks stun from Glove Punch, Copter Hammer and Chaos Meteor, and freeze.
- **Crit Armor** blocks Amy's crits, Tornado Hammer, Hammer Launch, Chaos Hammer, Super Barrage crits, Air Shoes crits and the crit side of Hammer Gloves and Warrior Feather.
- **Boost Jammer** does not touch the basic Attack or ultimates.
- **Anti-Heal** halves item heals in battle, Chao Care, Chao Cheer, Hammer Twirl and Chao Blessing, but not team-move heals.
- **Hardening** punishes multi-hits (Knuckle Punch: every third hit raises its DEF).

**Hits that hurt you back**
- **Spikes and Mirror** hurt you for each hit, but never KO you.
- **Flame Ring and Hammer Gloves** cost your own HP (never a KO). With Life Belt every one of those HP changes also adds +1% damage.

**Stat stages**
- **Null Field** undoes Knuckles' Guardian ATK, Amy's ATK and Shadow's Chaos Control buffs every turn.
- **Lifeform** (Shadow) no longer ignores zone effects or stat drops; only the zone clocks stop for him (see Shadow).

**Damage combos**
- **Statuses stick, stat drops don't survive a switch.** Poison, freeze and stun stay on the bench and into the next wave; a stat drop lasts until you switch out, a Cure Ring or the zone boss. Thunder Shield turns that around: your drops jump to the enemy every turn. Fly 5 + Thunder Shield = a free debuff on the enemy every turn, and +2% run damage each time.
- **Copter Dive** doubles against any lowered stat, poison or freeze (Rhythm Badge and Thunder Shield set it up).
- **Heal chains:** one heal can trigger Fly 3 (+10% for 2 turns), Life Belt (+1%) and Healing Ring (a ring hit) at once. Power 5 lifesteal and Power Gloves count as heals.
- **Chao Blessing** (×1.5) and the damage bonus of **a team move with Cream** (×1.5, 4 rounds) stack.
- Relic damage bonuses **add up** into one DMG% (+35% and +50% = +85%), and that total multiplies the hit. Only a real "2x" (Flame Shield, waves 1-10) multiplies on its own.

**Boost**
- **Getting hit** gives Boost; landing hits does not. Badnik Battery turns the getting-hit gain off.
- **Drill Ram** drains and gives no Boost.

**KOs and healing**
- **KO'd teammates** stay down until a zone boss, a Revive or Chao Blessing. A revive also clears their statuses.
- **Egg Mobile Core** limits the boss recovery to 75% HP.

## Known gaps and dead code

Things that exist in the code but do nothing at the moment, and comments that disagree with the code:
- `refundOnKo` (Boost back on a KO) is handled, but no move uses it.
- The Shadow free-ultimate chain (`resets: 'ownKo'`, `ULT_CHAIN_MAX`) is only used by Chaos Rampage (a move upgrade). Super Barrage is never free.
- `Fighter.basicPlus` and `critPlus` (old Power Gloves / Hammer Gloves) are always 0 now.
- Mimic Chip: of the counter traits, Boost Jammer and Anti-Heal do nothing on your side (enemies don't pay Boost and rarely heal).
- The `shellUp` trait (Tank Slam) exists, but no badnik has it; Shell Tank has Hard Shell.
- Elites are off (`elite = false`); the elite ring and relic branches are dead.
- The Chao Care comment says 10%; the code uses 5% (field) and 1–5% (bench).
- A comment in `zones.ts` mentions `?hard`; HARD is the default and `?normal` is the flag.
